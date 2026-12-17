// DM-only planning tools. Build on a caller-owned draft and leave authored
// geometry intact. The inspector reports candidates for review, never edits.
import { bounds, catalog, floor, itemName, prop, radians, shape } from './interiors/model.mjs';
import { activeObjects, layerLocked } from './interiors/construction.mjs';
import { barriers, clearRay, withinRoom } from './interiors/explore.mjs';

export const purposes = {
  home: ['bed', 'nightstand', 'chair', 'chest', 'wardrobe', 'rug', 'plant', 'candelabra'],
  tavern: ['round-table', 'chair', 'chair', 'barrel', 'long-table', 'stool', 'stool', 'candelabra'],
  study: ['writing-desk', 'chair', 'bookcase', 'bookcase', 'rug', 'plant', 'chest', 'candelabra'],
  workshop: ['anvil', 'crate', 'barrel', 'chest', 'stool', 'workbench', 'lantern', 'strongbox'],
  shrine: ['altar', 'candles', 'bench', 'bench', 'statue', 'runner', 'candelabra', 'mosaic'],
};
export const means = ['modest', 'comfortable', 'lavish'];

function locate(c, {planId, floorId}) {
  const plan = c.interiors?.find(b => b.id === planId);
  const level = plan?.floors.find(f => f.id === floorId);
  if (!level) throw Error('Choose an existing map and floor.');
  return {plan, level};
}
const outside = (plan, [x, y, x1, y1]) =>
  x < -0.001 || y < -0.001 || x1 > plan.width + 0.001 || y1 > plan.height + 0.001;
const overlaps = ([x,y,r,b], [x1,y1,r1,b1], gap = 0.12) =>
  x < r1 + gap && y < b1 + gap && r > x1 - gap && b > y1 - gap;
const fromLocal = (room, u, v) => {
  const a = radians(room), x = Math.cos(a), y = Math.sin(a);
  return {x: room.x + u*x - v*y, y: room.y + v*x + u*y};
};
function sites(plan, level) {
  const rooms = activeObjects(level).filter(o => o.kind === 'room' && !o.hidden && !layerLocked(level, o));
  if (rooms.length || level.objects.some(o => o.kind === 'room')) return rooms;
  return [{x: plan.width / 2, y: plan.height / 2, w: plan.width, h: plan.height, angle: 0}];
}
function placement(plan, level, room, key, scale) {
  const piece = prop(key, 0, 0, room.angle, scale);
  const u = (room.w - piece.w) / 2 - .22, v = (room.h - piece.h) / 2 - .22;
  if (u < 0 || v < 0) return;
  const obstacles = level.objects.filter(o => !['room', 'floor', 'text'].includes(o.kind))
    .map(o => [bounds(o), o.kind === 'door' || o.toFloor || o.destination ? 1 : .16]);
  // Fill the perimeter first, keeping a circulation aisle through the centre.
  for (const [a,b] of [[-1,-1],[1,-1],[0,-1],[-1,1],[1,1],[0,1],[-1,0],[1,0],
    ...[-.5,.5].flatMap(x => [[x,-1],[x,1],[-1,x],[1,x]]), [0,0]]) {
    Object.assign(piece, fromLocal(room, u*a, v*b));
    const box = bounds(piece);
    if (!outside(plan, box) && !obstacles.some(([other, gap]) => overlaps(box, other, gap))) return piece;
  }
}
export function furnishBuilding(c, args) {
  const {plan, level} = locate(c, args);
  if (!Object.hasOwn(purposes,args.purpose) || !means.includes(args.wealth))
    throw Error('Choose a purpose and a level of wealth.');
  const rooms = sites(plan, level).filter(r => !args.roomId || r.id === args.roomId);
  if (!rooms.length) throw Error('Choose an available, unlocked room on this floor.');
  const tier = means.indexOf(args.wealth), added = [];
  let skipped = 0;
  for (const room of rooms) {
    if (level.objects.some(o => o.kind === 'prop' && !o.toFloor && !o.destination && withinRoom(room,o))) {
      skipped++;
      continue;
    }
    const items = purposes[args.purpose].slice(0, [3,5,8][tier]);
    if (tier === 2) {
      if (items[0] === 'bed') items[0] = 'double-bed';
      items.push('strongbox');
    }
    for (const key of items) {
      const o = placement(plan, level, room, key, tier === 0 ? .85 : 1);
      if (o) {
        level.objects.push(o);
        added.push({id:o.id, name:itemName(o), x:o.x, y:o.y, room:room.name || level.name});
      }
    }
    if (added.length >= 100) break;
  }
  if (!added.length) throw Error('No empty space fits this set. Choose a larger or unfurnished room.');
  return {planId:plan.id, floorId:level.id, purpose:args.purpose, wealth:args.wealth, added, skipped};
}

export function extendDungeon(c, args) {
  const {plan, level} = locate(c, args);
  const next = floor((args.name?.trim() || 'Depths ' + (plan.floors.length + 1)).slice(0,300));
  const rooms = sites(plan,level);
  let link;
  for (const room of rooms.slice().reverse()) {
    link = placement(plan,level,room,'spiral-stairs',.85);
    if (link) break;
  }
  if (!link) throw Error('Clear space for a staircase before adding a floor.');
  const source = rooms.filter(r => r.id);
  const style = source.find(r => r.style)?.style || 'stone';
  const median = xs => xs.sort((a,b) => a - b)[Math.floor(xs.length/2)] || 9;
  const w = Math.max(4, Math.min(20, Math.round(median(source.map(r => r.w))), (plan.width-2)/2));
  const h = Math.max(4, Math.min(20, Math.round(median(source.map(r => r.h))), (plan.height-2)/2));
  const cx = Math.round(plan.width/2), cy = Math.round(plan.height/2);
  const door = activeObjects(level).find(o => o.kind === 'door' && !o.hidden);
  const names = ['Arrival', 'Gallery', 'Vault', 'Sanctum'];
  const coords = [[-1,-1],[1,-1],[1,1],[-1,1]];
  for (const [i,[u,v]] of coords.entries()) {
    const x = cx + u*w/2, y = cy + v*h/2;
    next.objects.push(shape('room',x,y,w,h,0,{style:source[i % source.length]?.style || style, name:names[i]}));
    if (!i) next.objects.push(Object.assign(prop('spiral-stairs', x,y,180,.85), {
      name:('Up to ' + level.name).slice(0,300), toFloor:level.id
    }));
    else if (i===2) next.objects.push(prop('chest',x,y,0,.8));
    else if (i===3) next.objects.push(prop('altar',x,y,0,.8));
    if (i < 3) next.objects.push(shape('door', i===1 ? x : cx, i===1 ? cy : y,
      Math.min(door?.w || 1.8, w*.6, h*.6), .5, i===1 ? 0 : 90, {
        doorState:'closed', ...(door?.arch ? {arch:true} : {})
      }));
  }
  Object.assign(link,{name:('Down to ' + next.name).slice(0,300), toFloor:next.id, hidden:true});
  level.objects.push(link);
  next.exploration = {mode:'manual', movement:'dm', radius:8};
  plan.floors.push(next);
  return {planId:plan.id, source:level.id, floorId:next.id, name:next.name, style, rooms:names,
    passage:{id:link.id,x:link.x,y:link.y}, note:'The new stair is hidden and the new floor is under manual fog. Reveal both when ready.'};
}

// Traverse the same wall segments used by the movement check. Bucket edges
// spatially so a 512 × 512 floor does not scan every wall for every step.
function reachable(plan, objects, rooms) {
  const {width:w, height:h} = plan;
  const open = objects.map(o => o.kind === 'door' ? {...o,doorState:'open',hidden:false} : o);
  const blocks = new Map(), bucket = (x,y) => Math.floor(x/8) + 128 * Math.floor(y/8);
  for (const edge of barriers(open,'move')) {
    const [x,y,a,b] = edge;
    for (let j = Math.floor(Math.max(0,Math.min(y,b)-1)/8); j <= Math.min(h,Math.max(y,b)+1)/8; j++)
      for (let i = Math.floor(Math.max(0,Math.min(x,a)-1)/8); i <= Math.min(w,Math.max(x,a)+1)/8; i++) {
        const key = i + 128*j;
        if (!blocks.has(key)) blocks.set(key,[]);
        blocks.get(key).push(edge);
      }
  }
  const seen = new Uint8Array(w*h), queue = new Int32Array(w*h);
  let count = 0;
  function seed(x,y,exterior) {
    const k = x + w*y;
    if (seen[k] || x<0 || y<0 || x>=w || y>=h) return;
    if (exterior && rooms.some(r => withinRoom(r,{x:x+.5, y:y+.5}))) return;
    seen[k]=1;
    queue[count++]=k;
  }
  for (let x=0;x<w;x++) {seed(x,0,true); seed(x,h-1,true);}
  for (let y=1;y<h-1;y++) {seed(0,y,true); seed(w-1,y,true);}
  for (const o of objects)
    if (o.toFloor || o.destination) seed(Math.floor(o.x),Math.floor(o.y),false);
  for (let i=0;i<count;i++) {
    const k=queue[i], x=k%w, y=Math.floor(k/w);
    const walls=blocks.get(bucket(x,y));
    for (const step of [1,-1,w,-w]) {
      const n=k+step, a=n%w, b=Math.floor(n/w);
      if (n<0 || n>=seen.length || seen[n] || Math.abs(a-x)>1) continue;
      if (walls && !clearRay(walls,{x:x+.5,y:y+.5},{x:a+.5,y:b+.5},true)) continue;
      seen[n]=1;
      queue[count++]=n;
    }
  }
  return room => {
    const [x,y,r,b]=bounds(room);
    for(let j=Math.max(0,Math.floor(y));j<Math.min(h,b);j++)
      for(let i=Math.max(0,Math.floor(x));i<Math.min(w,r);i++)
        if (seen[j*w+i] && withinRoom(room,{x:i+.5,y:j+.5})) return true;
    return false;
  };
}

export function inspectMap(c, args) {
  const {plan,level}=locate(c,args), objects=activeObjects(level);
  const rooms=objects.filter(o => o.kind==='room');
  const walls=barriers(objects.filter(o => ['wall','room'].includes(o.kind)),'move');
  const entered=reachable(plan,objects,rooms), issues=[];
  const issue=(o,code,message) => issues.push({
    code,objectId:o.id,subject:itemName(o,id=>c.entries.find(e=>e.id===id)),x:o.x,y:o.y,message,
  });
  const doorFits = o => walls.some(([x,y,a,b]) => {
    const n=Math.hypot(a-x,b-y), dx=(a-x)/n, dy=(b-y)/n;
    const dist=(o.x-x)*dx+(o.y-y)*dy;
    return Math.abs(dx*Math.sin(radians(o))-dy*Math.cos(radians(o)))<=.1 &&
      Math.abs((o.x-x)*dy-(o.y-y)*dx)<=.28 && dist>=0 && dist<=n;
  });
  for (const o of objects) {
    if (outside(plan,bounds(o))) issue(o,'bounds','Part of this object extends outside the map.');
    if (o.kind==='room' && !entered(o))
      issue(o,'inaccessible','No grid route from the map edge or linked stairs, even with doors open.');
    if (o.kind==='door' && !doorFits(o) && !o.destination && !o.toFloor)
      issue(o,'orphan-door','The opening does not line up with a room edge or wall.');
    if (o.kind==='door' && objects.some(p => p.kind==='prop' && !p.hidden && overlaps(bounds(o),bounds(p),0)))
      issue(o,'blocked','An object overlaps this doorway. Check clearance.');
    if (o.kind==='prop' && !o.artId && !catalog.has(o.asset)) issue(o,'art','No matching artwork is installed.');
    if (o.toFloor && !plan.floors.some(f=>f.id===o.toFloor)) issue(o,'link','The destination floor is missing.');
    if (o.destination) {
      const d=o.destination, target=c.interiors?.find(p=>p.id===d.bid), f=target?.floors.find(f=>f.id===d.fid);
      if (!f || (d.anchorId ? !f.objects.some(p=>p.id===d.anchorId) : d.x>target.width || d.y>target.height))
        issue(o,'link','The map exit does not have a usable landing.');
    }
  }
  return {name:plan.name, floor:level.name, rooms:rooms.length, inspected:objects.length,
    total:issues.length, issues:issues.slice(0,120), method:'Grid-centre estimate with doors open. Check narrow, raised or intentionally sealed areas by hand.'};
}
