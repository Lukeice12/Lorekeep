// Deliberately server-side. Do not send the original DM layouts to a player,
// even briefly, or run a world/session turn just to change the furniture.
import { isDeepStrictEqual as same } from 'node:util';
import { siteFor } from '../public/embersea.mjs';
import { buildSteamMap, steamDecorVersion } from '../public/steam-atlas.mjs';
import { bounds } from '../public/interiors/model.mjs';
import { insertCheckpoint } from './checkpoints.mjs';
import { MAX_TEXT_BYTES } from './assets.mjs';

const visual=['asset','style','w','h','angle','finish','fabric','wear','motion','light','onSurface','name'];
const footprint=o=>JSON.stringify([o.kind,o.asset,o.x,o.y,o.w,o.h,o.angle]);
const bySlot=items=>{
  const slots=new Map();
  for(const [i,o] of items.entries()){
    const k=footprint(o);
    if(!slots.has(k))slots.set(k,[]);
    slots.get(k).push(i);
  }
  return slots;
};

function matches(saved,stock){
  // IDs differ from one instantiation to another. Doors opening in play,
  // internal stairs, and the reciprocal tower connection aren't edits to art.
  const excluded=new Set(['id']);
  if(stock.kind==='door')excluded.add('doorState');
  if(stock.toFloor&&saved.toFloor)excluded.add('toFloor');
  if(stock.steamLink)excluded.add('destination');
  for(const k of new Set([...Object.keys(saved),...Object.keys(stock)])){
    // JSON normalizes -0 to 0. They are the same map coordinate or angle.
    if(!excluded.has(k)&&saved[k]!==stock[k]&&!same(saved[k],stock[k]))return false;
  }
  return true;
}
function overlaps(p,obstacles){
  const [x,y,a,b]=bounds(p);
  return obstacles.some(([l,t,r,d])=>r>x-.12&&l<a+.12&&d>y-.12&&t<b+.12);
}
function mergeFloor(saved,old,fresh,referenced){
  if(saved.addressKey!==old.addressKey || saved.artId || saved.layers?.length)return false;
  const slots=bySlot(old.objects);
  const pairs=[],protectedSpots=[];
  let altered=false,anchors=0;
  for(const piece of saved.objects){
    if(piece.kind==='token'){
      protectedSpots.push(bounds(piece));
      continue;
    }
    const indices=slots.get(footprint(piece));
    const i=indices?.shift();
    if(i===undefined){altered=true;continue;}
    anchors++;
    const stock=old.objects[i];
    if(referenced.has(piece.id)||!matches(piece,stock)){
      protectedSpots.push(bounds(piece));
      if(['floor','room','wall'].includes(piece.kind)||piece.hidden||piece.layerId)altered=true;
      continue;
    }
    pairs.push([piece,stock,fresh.objects[i]]);
  }
  // With major construction, a replacement map, or an ambiguous floor,
  // leave the floor exactly as the DM saved it.
  if(!anchors||anchors<old.objects.length*.65)return false;
  if(anchors!==old.objects.length)altered=true;
  let changed=false;
  for(const [piece,stock,next] of pairs){
    if(!next||next.kind!==stock.kind)continue;
    const shifted=stock.x!==next.x||stock.y!==next.y;
    if((altered||overlaps(next,protectedSpots))&&
      (shifted||next.w>stock.w||next.h>stock.h||next.angle!==stock.angle))continue;
    // Unchanged properties stay as-is, especially destinations, fog and
    // door state. Never copy a template's newly generated identifiers.
    for(const k of visual){
      if(next[k]===undefined||same(stock[k],next[k]))continue;
      piece[k]=next[k];changed=true;
    }
    if(shifted){piece.x=next.x;piece.y=next.y;changed=true;}
    if(next.structure==='roof'&&!stock.structure){
      piece.structure='roof';piece.elevation=next.elevation;
    }
    if(next.unlit===true&&!stock.unlit)piece.unlit=true;
  }
  // Never refill a deliberately emptied corner, put art over a token,
  // or make a new portal. Additional items only go on intact layouts.
  if(!altered)for(const o of fresh.objects.slice(old.objects.length)){
    if(o.kind!=='prop'||o.toFloor||o.destination||o.steamLink||overlaps(o,protectedSpots))continue;
    saved.objects.push(o);
    changed=true;
  }
  return changed;
}

// 0.1.15 compared rotations with Object.is semantics. An untouched -0
// becomes 0 on disk. A small number of rooms therefore kept old furniture.
// Rebuild exactly the partial design that version would have installed.
// Don't guess at a correction if the DM has changed the layout since then.
function finishRotationUpgrade(saved,old,fresh,referenced){
  const skipped=new Set(old.objects.filter(o=>Object.is(o.angle,-0)).map(o=>o.id));
  if(!skipped.size)return false;
  const previous=structuredClone(old);
  mergeFloor(previous,old,fresh,skipped);
  const placed=saved.objects.filter(o=>o.kind!=='token');
  if(placed.length!==previous.objects.length||placed.some((o,i)=>!matches(o,previous.objects[i])))return false;
  // The missing pieces can occur in the middle of a group. Match the ones
  // already installed by reference and keep their persistent IDs and order.
  const n=old.objects.length;
  const present=previous.objects.slice(n);
  const missing=fresh.objects.slice(n).filter(o=>!present.includes(o));
  const aligned={...fresh,objects:[...fresh.objects.slice(0,n),...present,...missing]};
  const changed=mergeFloor(saved,previous,aligned,referenced);
  if(changed&&missing.length){
    const order=new Map(present.map((o,i)=>[placed[n+i],fresh.objects.indexOf(o)]));
    for(const o of missing)order.set(o,fresh.objects.indexOf(o));
    const sorted=saved.objects.filter(o=>order.has(o)).sort((a,b)=>order.get(a)-order.get(b));
    let index=0;
    saved.objects=saved.objects.map(o=>order.has(o)?sorted[index++]:o);
  }
  return changed;
}

const eligible=(p,repair)=>p.atlasTemplate&&(repair?p.steamDecor===steamDecorVersion:!p.steamDecor);

function mechanisms(c){
  const refs=new Set();
  JSON.stringify(c.mechanisms||[],(key,value)=>{
    if(typeof value==='string')refs.add(value);
    return value;
  });
  return refs;
}
export function redecorateSaved(c,repair=false){
  const locations=new Map(c.entries.filter(e=>e.type==='location'&&e.atlasKey?.startsWith('steam-')).map(e=>[e.id,e]));
  if(!locations.size)return false;
  const referenced=mechanisms(c);
  let changed=false;
  for(const plan of c.interiors||[]){
    if(!eligible(plan,repair))continue;
    const place=locations.get(plan.locationId);
    const site=place&&siteFor(place);
    const key=plan.atlasTemplate;
    if(!site?.steam||!site.maps.some(t=>t.key===key))continue;
    const old=buildSteamMap(site.slug,place,key,{decorate:false});
    if(plan.width!==old.width||plan.height!==old.height)continue;
    const revised=buildSteamMap(site.slug,place,key);
    let dressed=false;
    const visited=new Set();
    for(const [index,saved] of plan.floors.entries()){
      // Reordered storeys can still be recognised by their original name
      // and address. The footprint check also applies to a renamed storey.
      let j=old.floors.findIndex((f,k)=>!visited.has(k)&&f.name===saved.name&&f.addressKey===saved.addressKey);
      if(j<0)j=index;
      if(visited.has(j)||!old.floors[j])continue;
      const apply=repair?finishRotationUpgrade:mergeFloor;
      if(apply(saved,old.floors[j],revised.floors[j],referenced)){
        visited.add(j);dressed=true;
      }
    }
    if(dressed){plan.steamDecor=steamDecorVersion;changed=true;}
  }
  return changed;
}

// Prepare outside the write lock. One revision check, backups, revision
// increment and host preference commit together, or none of them do.
// A user restoring the checkpoint must be able to keep that layout.
export function refreshSteamLibrary(db,row,save,validate,marker){
  const repair=!!db.prepare('SELECT enabled FROM host_preferences WHERE name=?').get('age-of-steam-decor-v1');
  const campaigns=JSON.parse(row.campaigns);
  const backups=[];
  for(const [i,c] of campaigns.entries()){
    // Mixed libraries can be large. Keep unrelated worlds, characters
    // and maps out of the scratch copy used while comparing the layouts.
    const locations=new Set(c.entries.filter(e=>e.type==='location'&&e.atlasKey?.startsWith('steam-')).map(e=>e.id));
    const candidateMap=p=>eligible(p,repair)&&locations.has(p.locationId);
    if(!locations.size||!c.interiors?.some(candidateMap))continue;
    const candidate={...c,interiors:c.interiors.map(p=>candidateMap(p)?structuredClone(p):p)};
    if(!redecorateSaved(candidate,repair))continue;
    campaigns[i]=candidate;
    backups.push(c);
  }
  if(!backups.length&&!repair)return;
  let json;
  if(backups.length){
    validate(campaigns);
    json=JSON.stringify(campaigns);
    if(Buffer.byteLength(json)>MAX_TEXT_BYTES-64)throw Error('Insufficient space in this campaign library');
  }
  db.exec('BEGIN IMMEDIATE');
  try{
    if(db.prepare('SELECT enabled FROM host_preferences WHERE name=?').get(marker) ||
      db.prepare('SELECT revision FROM library WHERE id=1').get().revision!==row.revision){
      db.exec('ROLLBACK');return;
    }
    if(backups.length){
      const label=repair?'Before Age of Steam furniture correction':'Before Age of Steam redecoration';
      for(const c of backups)insertCheckpoint(db,c,row.revision,label);
      if(!save.run(json,row.revision).changes)throw Error('Library changed during map upgrade');
    }
    db.prepare('INSERT INTO host_preferences VALUES (?,1)').run(marker);
    db.exec('COMMIT');
  }catch(error){
    if(db.isTransaction)db.exec('ROLLBACK');
    throw error;
  }
}
