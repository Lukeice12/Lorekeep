// Selection and placement operate on real objects, so a group can always
// be taken apart. Only one small local group id is stored on each member.
import { id, clamp } from '../shared.mjs';
import { isLightSource } from './light-sources.mjs';
import { isRoof } from './large-towns.mjs';
import { canLink, catalog, bounds, radians, prop } from './model.mjs';
import { isGround } from './outdoors.mjs';
import { onPiece, layerHidden } from './construction.mjs';
import { propPaints } from './props.mjs';
import { dressObject,paintFields } from './decor-finish.mjs';

export const canGroup=o=>o.kind!=='token'&&!isGround(o);
export const groupMembers=(o,rows,individual=false)=>!individual&&canGroup(o)&&o.groupId
  ? rows.filter(m=>canGroup(m)&&m.groupId===o.groupId) : [o];
export function extendSelection(items,rows) {
  const keys=new Set(items.flatMap(o=>o.groupId&&canGroup(o)?[o.groupId]:[]));
  const result=new Set(items.map(o=>o.id));
  if(keys.size)for(const o of rows)if(keys.has(o.groupId)&&canGroup(o))result.add(o.id);
  return result;
}
export function regroup(items,selected,release,locked=()=>false) {
  const ids=new Set(selected.filter(canGroup).map(o=>o.id));
  const prior=new Set(selected.map(o=>o.groupId).filter(Boolean));
  if(!release&&ids.size<2)throw Error('Choose at least two decorations, walls or floors.');
  const groupId=release?null:id();
  return items.map(o=>{
    if(!canGroup(o)||!(release?prior.has(o.groupId):ids.has(o.id)))return o;
    if(locked(o))throw Error('Unlock the group and its layers before changing members.');
    const copy={...o};
    if(release)delete copy.groupId;
    else copy.groupId=groupId;
    return copy;
  });
}
export function detachGroups(copies,roomIds=new Map()) {
  // The new copy must never drag a different paste, even when both were
  // taken from one clipboard. Curved wall bundles have their own membership.
  const groups=new Map();
  for(const copy of copies) for(const key of ['groupId','bundleId'])if(copy[key]){
    const old=key+':'+copy[key];
    if(!groups.has(old))groups.set(old,id());
    copy[key]=groups.get(old);
  }
  // Target references are private to a map. An explicit copy should never
  // operate a switch, a shop or a chest back on the original floor.
  for(const copy of copies) {
    if(copy.furnishedBy){
      const room=roomIds.get(copy.furnishedBy);
      if(room)copy.furnishedBy=room;
      else delete copy.furnishedBy;
    }
    const job=copy.interaction;
    if(!job)continue;
    if(job.kind==='lights'&&groups.has('groupId:'+job.target))
      copy.interaction={...job,target:groups.get('groupId:'+job.target)};
    else if(['lights','use','search','puzzle','lock','shop','loot'].includes(job.kind))delete copy.interaction;
  }
  return copies;
}
export function shiftWithin(rows,plan,dx,dy) {
  let x=dx,y=dy,l=Infinity,t=l,r=-l,b=r;
  for(const o of rows){
    const [u,v,w,h]=bounds(o);
    l=Math.min(l,u);t=Math.min(t,v);r=Math.max(r,w);b=Math.max(b,h);
  }
  if(rows.length){
    x=clamp(x,Math.min(0,-l),Math.max(0,plan.width-r));
    y=clamp(y,Math.min(0,-t),Math.max(0,plan.height-b));
  }
  return {x,y};
}
export function alignRows(rows,mode) {
  const boxes=rows.map(o=>({o,b:bounds(o)}));
  const out=new Map();
  if(boxes.length<2)return out;
  const vertical=['top','middle','bottom','rows'].includes(mode);
  const a=vertical?1:0,c=vertical?'y':'x';
  const low=Math.min(...boxes.map(({b})=>b[a])),high=Math.max(...boxes.map(({b})=>b[a+2]));
  const distribute=mode==='columns'||mode==='rows';
  const length=({b})=>b[a+2]-b[a];
  const gap=(high-low-boxes.reduce((s,n)=>s+length(n),0))/(boxes.length-1);
  let edge=low;
  for(const {o,b} of boxes.sort((p,q)=>p.o[c]-q.o[c])){
    const d=(b[a+2]-b[a])/2;
    const value=distribute?edge+d:['left','top'].includes(mode)?low+d:['right','bottom'].includes(mode)?high-d:(low+high)/2;
    edge+=2*d+gap;
    out.set(o.id,{...o,[c]:value});
  }
  return out;
}
export function captureStyle(o) {
  const fields={};
  if(!o?.asset||!catalog.has(o.asset))return null;
  for(const k of Object.keys(paintFields))if(o[k])fields[k]=o[k];
  return {fields,angle:o.angle,flip:!!o.flip};
}
export function applyStyle(o,source) {
  if(!source || !catalog.has(o.asset))return o;
  const {fields,angle,flip}=source, supported=propPaints(o.asset);
  const applied={};
  for(const [k,v] of Object.entries(fields))if(k==='wear'||supported[k])applied[k]=v;
  return {...dressObject(o,applied),angle,flip};
}
export function restylePiece(o,appearance,asset,angle=0) {
  // With no replacement selected, apply only the paint that this object
  // actually supports. Keep individually sized, turned and mirrored pieces.
  const key=asset||o.asset;
  const previous=catalog.get(o.asset);
  const target=catalog.get(key);
  if(!previous||!target||o.kind!==(target.buildKind||'prop'))return null;
  const paint=propPaints(key),fields={};
  for(const [k,v] of Object.entries(appearance))if(k==='wear'||paint[k])fields[k]=v;
  const base=dressObject(o,fields);
  if(!asset)return base;
  base.angle=(o.angle+angle)%360;
  if(o.asset===asset)return base;
  const preset=prop(asset,o.x,o.y,base.angle,Math.min(o.w/previous.w,o.h/previous.h));
  if((o.destination||o.toFloor)&&(!canLink(preset)||isRoof(o)!==isRoof(preset)))return null;
  // Architecture already fits the wall or gap. Changing a door skin should
  // leave the opening the same width, including any lock and damage state.
  if(o.kind==='prop'){base.w=preset.w;base.h=preset.h}
  base.asset=asset;
  const old=prop(o.asset,o.x,o.y);
  for(const k of ['structure','blocksSight','blocksMove','cover','elevation','walkable','arch','doorState']){
    if(k==='doorState'&&o.doorState&&!preset.arch)continue;
    if(k!=='structure'&&k!=='arch'&&k!=='doorState'&&old.structure===preset.structure&&o[k]!==old[k])continue;
    if(preset[k]===undefined)delete base[k];else base[k]=preset[k];
  }
  if(!isLightSource(preset)) {delete base.light;delete base.unlit}
  return base;
}
export function hideCategories(level,rows,hidden) {
  if(!hidden?.length)return rows;
  const blocked=new Set(hidden);
  return rows.filter(o=>!blocked.has(catalog.get(o.asset)?.category)&&!layerHidden(level,o));
}
const supports=o=>{
  const t=catalog.get(o.asset);
  return t&&(/\b(desk|counter|table|bar|altar|bench|shelf|shelves|mantle|vanity|workbench|sideboard)\b/.test([t.role,t.id,t.name].join(' ').toLowerCase()));
};
function setOnFurniture(piece,rows,point) {
  const item=catalog.get(piece.asset);
  if(!item||item.layer==='rug'||piece.kind!=='prop'||piece.w>2||piece.h>2)return null;
  if(item.layer!=='detail'&&!/(candle|lantern|vase|cup|tome|plate|bread|meal|goblet|potion|coin|bottle|mug|gear|paper|note|dish|food|scroll|fruit)/.test(item.id))return null;
  for(let i=rows.length-1;i>=0;i--){
    const t=rows[i];
    if(t.id===piece.id||t.kind!=='prop'||t.hidden||!onPiece(t,point)||!supports(t))continue;
    const a=radians(t),c=Math.cos(a),s=Math.sin(a);
    const availableX=(t.w-piece.w)*.5,availableY=(t.h-piece.h)*.5;
    if(availableX<-.08||availableY<-.08)continue;
    const x=point.x-t.x,y=point.y-t.y;
    const snap=(n,m)=>m<.2?0:clamp(Math.round(n*8)/8,-m,m);
    const u=snap(x*c+y*s,availableX),v=snap(-x*s+y*c,availableY);
    return {...piece,x:t.x+u*c-v*s,y:t.y+u*s+v*c,angle:(piece.angle+t.angle)%360,onSurface:true};
  }
  return null;
}
function wallFit(piece,rows,point,always){
  const opening=['door','window'].includes(piece.kind);
  if(!opening&&(!always||!/(wall|sconce|banner|wardrobe|tapestry|shelf|bookcase|fireplace|mirror|painting|portrait|clock|antler|hearth)/.test(piece.asset||'')))return piece;
  let closest=opening?.82:Math.max(.7,piece.h/2+.38),result=piece;
  for(const o of rows){
    if(o.id===piece.id||o.hidden||o.durability?.hp===0||!['wall','room'].includes(o.kind))continue;
    const a=radians(o),c=Math.cos(a),s=Math.sin(a),x=point.x-o.x,y=point.y-o.y;
    const xLocal=x*c+y*s,yLocal=y*c-x*s;
    const trySide=(horizontal,side,len,offset)=>{
      const pos=horizontal?xLocal:yLocal,n=horizontal?yLocal:xLocal;
      const miss=Math.abs(n-offset);
      if(Math.abs(pos)>len*.5+.35||miss>=closest||len+.2<piece.w)return;
      const along=clamp(pos,-(len-piece.w)/2,(len-piece.w)/2);
      const sign=side? -side : Math.sign(n)||1;
      const onWall=opening||/banner|sconce|tapestry|wall|mirror|portrait/.test(piece.asset||'');
      const across=offset+(onWall?0:sign*(piece.h/2+.15));
      const u=horizontal?along:across,v=horizontal?across:along;
      closest=miss;
      const angle=(o.angle+(horizontal?(sign>0?0:180):(sign>0?-90:90)))%360;
      result={...piece,x:o.x+u*c-v*s,y:o.y+u*s+v*c,angle};
    };
    if(o.kind==='wall')trySide(true,0,o.w,0);
    else for(const side of [-1,1]){
      trySide(true,side,o.w,o.h*side/2);
      trySide(false,side,o.h,o.w*side/2);
    }
  }
  return result;
}
export function snapDecoration(piece,rows,settings,point=piece) {
  if(!settings.snap||settings.precise)return piece;
  const top=settings.surfaceSnap!==false && setOnFurniture(piece,rows,point);
  if(top)return top;
  if(settings.wallSnap===false)return piece;
  return wallFit(piece,rows,point,true);
}
