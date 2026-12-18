import { bounds, catalog, prop, canLink } from './model.mjs';
import { onPiece } from './construction.mjs';
import { isLightSource } from './light-sources.mjs';

export const localArt=(s,role)=>'realm-'+s.region+'-'+role;
export const craft=(s,role)=>'culture-'+s.culture+'-'+role;
export const floorSeed=name=>{
  let hash=0;
  for(const ch of name)hash=(Math.imul(31,hash)+ch.codePointAt(0))>>>0;
  return hash;
};
export const roomsOf=f=>f.objects.filter(o=>o.kind==='room' ||
  o.kind==='floor' && (o.layer==='indoor'||(!o.layer&&o.outline)) && !o.structure)
  .sort((a,b)=>b.w*b.h-a.w*a.h);
const fixed=n=>Math.round(n*1000)/1000;
const rect=(o,gap=0)=>{
  const [x,y,r,b]=bounds(o);return [x-gap,y-gap,r+gap,b+gap];
};
const meets=([x,y,r,b],[l,t,u,v])=>x<u&&r>l&&y<v&&b>t;
const inside=(room,[x,y,r,b])=>onPiece(room,{x,y})&&onPiece(room,{x:r,y})&&
  onPiece(room,{x,y:b})&&onPiece(room,{x:r,y:b})&&onPiece(room,{x:(x+r)/2,y:(y+b)/2});
const inlay=o=>o.kind==='prop'&&catalog.get(o.asset)?.layer==='rug'&&!canLink(o);
export const solid=o=>o.kind!=='floor'&&o.kind!=='room'&&!inlay(o);
export const guard=o=>o.toFloor||o.destination||o.steamLink||o.kind==='door'||o.kind==='window'||canLink(o);
export function accentLight(o,radius,color,brightness=100,bounce=76){
  o.light={radius,brightness,bounce,color};
  return o;
}

// Fit the drawing to its original place setting, without turning a tall
// cut-glass lantern into an oval. Leave door geometry and hinged edges alone.
export function changeArt(o,key){
  const next=catalog.get(key);
  if(!next || next.buildKind || next.structure || o.kind!=='prop' || o.toFloor || o.steamLink)
    throw Error('Invalid furnishing '+key);
  if (o.asset===key)return o;
  const scale=Math.min(o.w/next.w,o.h/next.h);
  if(!o.onSurface&&next.layer==='prop'&&catalog.get(o.asset)?.layer==='detail')o.onSurface=true;
  const shrink=next.layer==='rug'?.75:.55;
  o.w=fixed(Math.max(shrink*o.w,scale*next.w));
  o.h=fixed(Math.max(shrink*o.h,scale*next.h));
  o.asset=key;
  return o;
}

// Sample corners, wall bays and side aisles before the centre of a room.
// Reject window and door swings, stairs, custom outlines and loaded surfaces.
export function offer(f,room,key,phase=0,scale=1,spread=false){
  if(!room)return;
  const blocked=f.objects.filter(solid).map(o=>rect(o,guard(o)?1.05:o.kind==='wall'?.18:.10));
  const size=catalog.get(key);
  if(!size||size.buildKind||size.structure)throw Error('Invalid display '+key);
  const a=room.angle*Math.PI/180, ca=Math.cos(a),sa=Math.sin(a);
  for(const mult of [1,.77]){
    const w=fixed(size.w*scale*mult),h=fixed(size.h*scale*mult);
    for(const frac of (spread?[0,-.52,.52,-1,1]:[-1,1,0,-.47,.47])){
      for(let j=0;j<4;j++){
        const side=(phase+j)%4, wide=side%2!==0,
          u=(room.w-(wide?h:w))/2-.58,v=(room.h-(wide?w:h))/2-.58;
        if(u<=0||v<=0)continue;
        const x=wide?(side===1?u:-u):u*frac, y=wide?v*frac:(side===0?-v:v);
        const point={x:fixed(room.x+ca*x-sa*y),y:fixed(room.y+sa*x+ca*y),angle:room.angle+side*90,w,h};
        const box=rect(point,.1);
        if(!inside(room,box)||blocked.some(b=>meets(b,box)))continue;
        const item=Object.assign(prop(key,point.x,point.y),point);
        f.objects.push(item);
        return item;
      }
    }
  }
}

const stands=new Set(['table','desk','bar','long-table','round-table','writing-desk','side-table',
  'tea-table','kitchen-counter','workbench','nightstand','pantry','dresser','feast','vanity']);
export function setDown(f,top,key,max=1.1){
  if(!top||!key)return;
  const m=catalog.get(key);
  if(!m||m.structure||m.buildKind)throw Error('Invalid tabletop object '+key);
  const blocked=f.objects.filter(o=>o!==top&&solid(o)).map(o=>rect(o,guard(o)?.92:.035));
  const a=top.angle*Math.PI/180;
  const scale=Math.min(1.16,max/Math.max(m.h,m.w),top.w*.71/m.w,top.h*.72/m.h);
  if(scale<.29 || Math.max(m.w,m.h)*scale<.4)return;
  const w=fixed(m.w*scale),h=fixed(m.h*scale);
  const rest=(fx,fy)=>{
    const dx=(top.w-w)*fx,dy=(top.h-h)*fy;
    return {x:fixed(top.x+Math.cos(a)*dx-Math.sin(a)*dy),y:fixed(top.y+Math.sin(a)*dx+Math.cos(a)*dy),angle:top.angle,w,h};
  };
  const positions=[[-.39,0],[.39,0],[-.42,.29],[.42,-.29]];
  if(!top.name&&!top.note&&!top.interaction)positions.unshift([0,0]);
  for(const [x,y] of positions){
    const at=rest(x,y);
    if((top.name||top.note||top.interaction)&&Math.abs((top.w-w)*x)<w/2+.24)continue;
    if(blocked.some(b=>meets(b,bounds(at))))continue;
    const o=Object.assign(prop(key,at.x,at.y),at,{onSurface:true});
    f.objects.push(o);
    return o;
  }
}
export const isTable=o=>stands.has(o.asset) || catalog.get(o.asset)?.role==='table';

const official=new Set(['court','shrine','science','school','bank','hotel','magic','stage','watch','rail']);
const publicRoom=(room,rooms)=>room===rooms[0]&&room.w*room.h>52;
// Large patterned expanses compete with small furniture and tokens.
// Keep the showier tiles in thresholds, antechambers and smaller salons.
const broadFloors={
  brassgear:'granite',goldleaf:'travertine',sunmosaic:'pavonazzo',bluefret:'limestone',
  olivetile:'limestone',aetherglass:'blueclinker',blackoctagon:'onyxhall',marquetry:'teakdeck',
  crystalgarden:'pavonazzo',prismglass:'pavonazzo',crystalglass:'pavonazzo',waveceramic:'teakdeck',
  kilim:'travertine',tartan:'driftplank',latticewood:'teakdeck',
  ironmesh:'diamondplate',crossbrace:'teakdeck',sawnlogs:'driftplank',copperpipe:'yardsteel',
  chevronwood:'teakdeck',herringbone:'teakdeck',basketparquet:'teakdeck',houndstooth:'blackwood',
  patchrug:'driftplank',windrose:'granite',obsidian:'hexbasalt',fleece:'driftplank',amberfloor:'teakdeck',
};
function roomSurface(o,s,b,rooms){
  const formal=official.has(b.type)&&publicRoom(o,rooms);
  const old=o.style;
  if(o.kind==='floor'&&!o.name){
    const weather=localGround(s,old);
    if(weather)return weather;
    // The bathhouse's oval sits inside its tiled hall, above the room
    // surface. Upstairs the same footprint is an inlaid perfume salon.
    if(old==='tile'&&rooms[0]?.name==='Warm pools')return s.region==='kana'?'seaglass':'lotuspool';
    if(old==='tile'&&rooms[0]?.name==='Perfume salon')return s.region==='kana'?'pavonazzo':'lotusporcelain';
  }
  let next=old;
  if(formal)next=s.hall;
  else if(b.type==='spa'&&publicRoom(o,rooms))next=s.region==='granda'?'seaglass':'lotusporcelain';
  else if(['factory','cells','dock','crypt'].includes(b.type)&&publicRoom(o,rooms))next=s.stone;
  else if(['marble','tile'].includes(old))next=s.hall;
  else if(['stone','night','brick','cobble','flagstone'].includes(old))next=s.stone;
  else if(['oak','walnut','ash','boardwalk','moss'].includes(old))
    next=old==='ash'||old==='walnut'?s.inner:s.floor;
  if(o.w*o.h>=112||['brassgear','goldleaf','sunmosaic','marquetry'].includes(next)&&o.w*o.h>63)
    next=broadFloors[next]||next;
  if(o.w*o.h>=82){
    if(s.region==='rain'&&next==='versailles')next='teakdeck';
    if(s.region==='rain'&&next==='blackwood')next='driftplank';
    if(s.region==='blood'&&next==='blackwood')next='vaultstone';
    if(s.region==='dashnormantica'&&next==='riveted')next='granite';
  }
  return next;
}
export function dressShell(f,style,brief,rooms){
  const type=brief.type;
  for(const o of f.objects) {
    if(o.kind==='wall'&&!o.asset&&o.w>=1.8&&o.w<=10.5&&!o.blocksMove&&!o.structure){
      // Long walls have their own tiled block pattern. A single stretched
      // image along the length of an entire hall would look like rubber.
      o.asset=style.wall;
    }else if(o.kind==='window'&&!o.asset&&!o.hidden){
      o.asset=style.glass;
    }else if(o.kind==='door'&&!o.arch&&!o.asset&&!o.hidden){
      o.asset=o.toFloor||type==='shrine'||type==='cells'?style.door:
        style.culture==='japanese'?'build-screen-door':style.grade==='poor'?'build-cottage-door':
        style.culture==='steampunk'?'build-round-hatch':'build-chamber-door';
    }else if(rooms.includes(o)){
      o.style=roomSurface(o,style,brief,rooms);
    }else if(o.kind==='floor'&&!o.structure){
      const cover=oldGround(style,o.style);
      if(cover)o.style=cover;
    }
  }
}
// An open courtyard or a visible strip of land round an address belongs
// to this city. It mustn't inherit the weather of a different catalogue map.
const cold=new Set(['satus','nym','leinum','xinagaom']);
const turf=new Set(['grass','field','meadow','needles','mossland','autumn','tundra']);
function localGround(s,base){
  if(cold.has(s.region)&&turf.has(base))return s.region==='satus'?'snow':'snowdunes';
  if(s.region==='blood'){
    if(base==='water'||base==='deepwater')return 'bloodtide';
    if(base==='mossland'||base==='pebbles')return 'graveearth';
  }
  if(s.region==='rain'&&['autumn','needles','grass','dirt'].includes(base))return base==='dirt'?'marshstones':'mossland';
  if(s.region==='vernie'&&base==='snow')return 'blackpavers';
  if(s.region==='lilium'&&base==='autumn')return 'stardust';
  if(s.region==='zenopolitan'&&['needles','autumn','field'].includes(base))return 'fernbank';
  if(s.region==='purlpurn'&&turf.has(base))return 'autumn';
  if(s.region==='akhmedella'&&['meadow','needles'].includes(base))return 'dune';
  if(s.region==='akhmedella'&&base==='trail')return 'dustroad';
  if(s.region==='graindonedain'&&base==='autumn')return 'fernbank';
  if(s.region==='granda'&&base==='deepwater')return 'coralbed';
}
function oldGround(s,base){
  const local=localGround(s,base);
  if(local)return local;
  if(base==='grass'||base==='meadow')return ({graindonedain:'fernbank',granda:'blossom',purlpurn:'orchardgrass',
    ahenia:'orchardgrass',lilium:'blossom',zenopolitan:'fernbank',xinagaom:'snowdunes'})[s.region];
  if(base==='cobble'||base==='oldroad')return ({holy:'shellbrick',kana:'tramwood',rain:'redsetts',blood:'blackpavers',
    dashnormantica:'tramwood',lilium:'oysterpath'})[s.region];
  if(base==='grassland'||base==='field')return s.region==='vernie'?'lavender':null;
  if(base==='sand'&&s.region==='granda')return 'shellbrick';
  if(base==='trail'&&s.region==='purlpurn')return 'leafpath';
  if(base==='snow'&&s.region==='nym')return 'snowdunes';
}

// Let a reading lamp serve as a reading lamp. In a large, enclosed hall
// reserve a single broad fixture for the room and let the rest pick out details.
const lightGrades=new Map([['chandelier',5],['grand-chandelier',6],['cathedral-chandelier',6],
  ['hearth',5],['fireplace',5],['forge',5],['brazier',4],['floor-lamp',4],['lantern',3],
  ['candelabra',2],['candle',1],['candles',1]]);
const rating=o=>lightGrades.get(catalog.get(o.asset)?.light||o.asset)??(o.asset.startsWith('glow-')?3:1);
// Narrow polygon rooms can have diagonal walls whose axis-aligned bounds
// consume both corners. Look inward from each wall for a small pendant,
// always keeping the actual footprint away from passages and furniture.
function pendant(f,room,s,phase){
  if(room.kind==='floor'&&!room.name&&f.objects.some(o=>o.kind==='room'&&onPiece(o,room)))return;
  const blocked=f.objects.filter(solid).map(o=>rect(o,guard(o)?.92:.035));
  const a=room.angle*Math.PI/180, ca=Math.cos(a),sa=Math.sin(a);
  for(const inset of [1.32,2.1,2.86,3.8,4.6]){
    for(const t of [-.7,.7,-.35,.35,0]){
      for(let j=0;j<4;j++){
        const side=(phase+j)%4, u=room.w/2-inset, v=room.h/2-inset;
        if(u<=0||v<=0)continue;
        const x=side%2?(side===1?u:-u):u*t, y=side%2?v*t:(side===0?-v:v);
        const point={x:fixed(room.x+ca*x-sa*y),y:fixed(room.y+sa*x+ca*y),angle:0,w:.8,h:.8};
        const box=rect(point);
        if(!inside(room,box)||blocked.some(b=>meets(b,box)))continue;
        const lamp=Object.assign(prop(s.lamp,point.x,point.y),point);
        f.objects.push(lamp);
        return lamp;
      }
    }
  }
}
export function lightRooms(f,s,rooms,seed,limit=8){
  const lamps=f.objects.filter(o=>isLightSource(o)&&!o.hidden&&!o.unlit&&!o.steamLink);
  const fixedLights=new Set(lamps.filter(o=>o.light));
  let installed=0;
  const assigned=new Set();
  for(const [index,room] of rooms.entries()){
    if(room.w<2.8 || room.h<2.8 || room.w*room.h<24)continue;
    const here=lamps.filter(o=>!assigned.has(o)&&onPiece(room,o));
    const area=room.w*room.h;
    const distance=o=>Math.hypot((room.x-o.x)/room.w,(room.y-o.y)/room.h);
    const score=o=>rating(o)-distance(o)+(fixedLights.has(o)?2:0);
    here.sort((a,b)=>score(b)-score(a));
    const cool=index>0&&index%3===2&&s.grade!=='poor';
    const colour=cool?s.cool:s.warm;
    const dim=area<75, hall=area>180;
    let key=here[0];
    const radius=Math.min(118,Math.max(28,Math.round(Math.hypot(room.w,room.h)*(dim?4.12:3.86))));
    if((!key||rating(key)<2&&!fixedLights.has(key))&&installed<limit){
      const asset=hall?s.pendant:dim?craft(s,'lantern'):s.lamp;
      const fitting=offer(f,room,asset,(seed+index)%4,hall?.94:.85,true)
        ||offer(f,room,s.lamp,(seed+index+1)%4,.83)
        ||offer(f,room,'glow-tin',(seed+index+2)%4,.77,true)
        ||offer(f,room,'glow-finger',(seed+index+3)%4,.75,false);
      if(fitting){
        installed++;
        lamps.push(fitting);here.unshift(fitting);key=fitting;
      }
    }
    if(!key){
      // A tiny dormer or a crowded shop can lack a single empty corner.
      // Set a lamp on the actual desk or a dresser instead.
      for(const top of f.objects){
        if(!onPiece(room,top)||top.kind!=='prop'||guard(top)||top.hidden||
          !['counter','desk','table','bedside','shelf'].includes(catalog.get(top.asset)?.role))continue;
        key=setDown(f,top,'glow-tin',.81);
        if(key){lamps.push(key);here.push(key);break;}
      }
      if(!key&&installed<limit){
        key=pendant(f,room,s,(seed+index)%4);
        if(key){installed++;lamps.push(key);here.push(key);}
      }
      if(!key)continue;
    }
    for(const o of here)assigned.add(o);
    if(!fixedLights.has(key))accentLight(key,radius,colour,dim?94:109,dim?70:89);
    else if(key.light.radius<radius*.72){
      // Preserve authored colours and effects without leaving an entire
      // working area dependent on a tiny ornamental accent.
      const fill=here.find(o=>!fixedLights.has(o));
      if(fill){accentLight(fill,radius,colour,97,77);fixedLights.add(fill);}
      else if(key.light.bounce>30){
        key.light.radius=Math.round(radius*.86);key.light.bounce=Math.max(70,key.light.bounce);
      }
    }
    // Filling the whole building with a wall of colour erases the lights'
    // silhouettes. Balance paired accent lamps in crowded small interiors.
    if(here.length>1){
      for(const o of here.slice(1)){
        if(fixedLights.has(o))continue;
        if(rating(o)>=4||o.asset.startsWith('glow-')&&here.length>2){
          o.light={radius:Math.min(32,Math.round(radius*.59)),brightness:83,bounce:22};
        }
      }
    }
  }
  if(!lamps.some(o=>o.light)&&lamps.length){
    const o=lamps.sort((a,b)=>rating(b)-rating(a))[0];
    accentLight(o,44,s.warm,105,rooms.length?78:24);
  }
  if(!lamps.length){
    // Several sky decks are outdoor polygons with no room walls. Their
    // permanent marker is a better housing for a beacon than a floating lamp.
    const host=f.objects.find(o=>o.kind==='prop'&&!o.hidden&&!guard(o)&&!inlay(o));
    if(host)accentLight(host,42,s.cool,100,34);
  }
}
