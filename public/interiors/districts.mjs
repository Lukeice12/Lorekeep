// The street grid is private to the DM. There are no paired link records to
// reconcile: neighbouring squares always lead to each other, including loops
// and the gap left by a map that was removed.
import { id } from '../shared.mjs';
import { activeObjects, isRoofPiece, onPiece, isBroken } from './construction.mjs';
import { floorRules, moveBetweenMaps } from './explore.mjs';
import { outdoorGroups } from './outdoors.mjs';

export const bearings = {
  north: { name:'North', dx:0, dy:-1, back:'south', icon:'ArrowUp' },
  east:  { name:'East', dx:1, dy:0, back:'west', icon:'ArrowRight' },
  south: { name:'South', dx:0, dy:1, back:'north', icon:'ArrowDown' },
  west:  { name:'West', dx:-1, dy:0, back:'east', icon:'ArrowLeft' },
};
export const directions=Object.keys(bearings);
// A city plan may include corners. Walking still uses the four streets.
export const corners={
  northwest:['north','west'], northeast:['north','east'],
  southwest:['south','west'], southeast:['south','east'],
};
function offset(dir) {
  if(Object.hasOwn(bearings,dir))return bearings[dir];
  if(!Object.hasOwn(corners,dir))throw Error('Choose a direction.');
  const [vertical,horizontal]=corners[dir];
  return {dx:bearings[horizontal].dx,dy:bearings[vertical].dy};
}
const legacyStreets=new Set(['Harbour and wharves','Village and smallholdings','Festival grounds',
  'Canal ward','Gate and outer approach','Caravanserai and spring','Quarry and works','Guild ward']);
export const isTown = plan => !!(plan?.district || plan?.townStreet || plan?.generation?.kind==='town' ||
  legacyStreets.has(plan?.floors[0]?.name) || plan?.floors[0]?.objects.some(isRoofPiece));
export const coord = p=>p.district || {x:0,y:0,kind:'centre'};
export const districtsOf = (c,origin)=>origin.district
  ? c.interiors.filter(p=>p.district?.townId===origin.district.townId) : [origin];
export function neighbour(c,origin,dir) {
  const {dx,dy}=offset(dir);
  if(!origin.district)return;
  const {x,y,townId}=origin.district;
  return c.interiors.find(p=>p.district?.townId===townId&&p.district.x===x+dx&&p.district.y===y+dy);
}
function getPlan(c,bid) {
  const plan=c.interiors?.find(p=>p.id===bid);
  if(!plan)throw Error('That map is no longer available.');
  return plan;
}
// Each new district starts with independent sight, with no inherited trail,
// painted areas, active requests or players. Existing maps retain their own rules.
export function districtSight(plan,origin) {
  const prev=floorRules(origin.floors[0]);
  for(const f of plan.floors) f.exploration={
    mode:prev.mode==='open'?'party':prev.mode, movement:prev.movement, radius:prev.radius,
    nightSight:!!prev.nightSight, remember:prev.remember??true,
  };
  return plan;
}
export function attachDistricts(c,bid,placements) {
  const centre=getPlan(c,bid), {x,y}=coord(centre);
  if(!placements.length)throw Error('Choose at least one new district.');
  const townId=centre.district?.townId||id(), slots=new Set(), ids=new Set([bid]);
  const additions=placements.map(({dir,plan,existingId,kind})=>{
    if(neighbour(c,centre,dir)||slots.has(dir))throw Error('There is already a district in that direction.');
    const {dx,dy}=offset(dir), next=existingId?getPlan(c,existingId):plan;
    if(!next||next.district||ids.has(next.id)||(!existingId&&c.interiors.some(p=>p.id===next.id)))
      throw Error('Choose an independent map. Detach it from its current town first.');
    ids.add(next.id);
    slots.add(dir);
    return {next,existingId,position:{townId,x:x+dx,y:y+dy,kind:existingId?'custom':kind}};
  });
  for(const dir of slots) {
    if(corners[dir]&&!corners[dir].some(d=>slots.has(d)||neighbour(c,centre,d)))
      throw Error('A corner district needs a connecting street.');
  }
  centre.district??={townId,x:0,y:0,kind:'centre'};
  for(const {next,position,existingId} of additions) {
    next.district=position;
    if(!existingId) {
      next.locationId=centre.locationId||'';
      c.interiors.push(districtSight(next,centre));
    }
  }
  return additions.map(a=>a.next);
}
export function detachDistrict(c,bid) {
  const plan=getPlan(c,bid);
  if(!plan.district)throw Error('This map is already independent.');
  const others=districtsOf(c,plan).filter(p=>p!==plan);
  delete plan.district;
  if(others.length===1)delete others[0].district;
}

const roads=outdoorGroups[1][1];
const wet=new Set(['water','deepwater','swamp','lava']);
// An old town may have a canal, roofs, or a wall across the middle of an
// edge. Favour the closest street on that side. The same test applies to
// each traveller, so a group cannot arrive inside a house or in the river.
function streetSpace(plan) {
  const objects=activeObjects(plan.floors[0]);
  const obstacles=objects.filter(o=>!isBroken(o)&&(o.kind==='room'||isRoofPiece(o)||o.blocksMove||
    o.kind==='wall'||o.kind==='window'||(o.kind==='door'&&o.doorState!=='open')));
  const ground=objects.filter(o=>!o.hidden&&o.kind==='floor').reverse();
  return p=>{
    if(obstacles.some(o=>onPiece(o,p)))return -1;
    const floor=ground.find(o=>onPiece(o,p));
    if(!floor)return 0;
    if(wet.has(floor.style))return -1;
    return floor.layer==='path'||Object.hasOwn(roads,floor.style)?1:0;
  };
}
export function arrivalAt(plan,edge,space=streetSpace(plan)) {
  const {dx,dy}=bearings[edge], {width,height}=plan;
  const depth=dx?width:height, span=dx?height:width;
  let best=-Infinity, anchor;
  for(let inset=Math.min(4,Math.floor(depth/3));inset<=Math.min(20,depth/2);inset+=2) {
    for(let offset=0;offset<span/2-1;offset+=2) {
      for(const sign of offset?[-1,1]:[1]) {
        const p={x:width/2+dx*(width/2-inset)+dy*offset*sign,
          y:height/2+dy*(height/2-inset)+dx*offset*sign};
        const surface=space(p);
        if(surface<0)continue;
        const score=surface*24-(inset-4)*1.5-offset;
        if(score>best){best=score;anchor=p;}
        if(score===24)return p;
      }
    }
  }
  if(!anchor)throw Error('No safe arrival on the '+edge+' side. Clear some space on the street first.');
  return anchor;
}
export function travelDistrict(c,bid,dir,expectedBid,travellers) {
  if(!Object.hasOwn(bearings,dir))throw Error('Choose a connecting street.');
  const from=getPlan(c,bid), plan=neighbour(c,from,dir);
  if(!plan||plan.id!==expectedBid)throw Error('The district route changed. Choose a destination again.');
  const space=streetSpace(plan), anchor=arrivalAt(plan,bearings[dir].back,space);
  const target={plan,level:plan.floors[0],anchor};
  return moveBetweenMaps(c,from.floors[0],target,travellers,p=>space(p)>=0);
}
