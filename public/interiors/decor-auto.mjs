// Fit furniture in a room's own coordinates. One placement of a table with
// four chairs is a single footprint, so its place settings stay attached.
import {id,clamp} from '../shared.mjs';
import {catalog,bounds,radians} from './model.mjs';
import {isGround,isOutdoor} from './outdoors.mjs';
import {onPiece,layerLocked,layerHidden,layerKey} from './construction.mjs';
import {inContour} from './terrain.mjs';
import {roomIndex} from './decor-room-plans.mjs';
import {makeArrangement,framedPieces,rowPiece} from './decor-arrangements.mjs';
import {isLightSource} from './light-sources.mjs';

export const furnishable=o=>!!o&&['room','floor'].includes(o.kind)&&!o.artId&&!o.route&&!isGround(o)&&!isOutdoor(o);
export const furnishingLevels={sparse:'Sparse',normal:'Comfortable',dense:'Lived in',full:'Packed'};
export const furnishingLights={auto:'Natural mix',warm:'Warm chandelier',cool:'Crystalline',hearth:'Open fire',night:'Only at night',out:'All lights off',none:'No extra fixture'};
export const replaceOptions={keep:'Keep everything',placed:'Refurnish previous layout',loose:'Replace unlocked furnishings'};
const rkey=r=>r.furnishedBy;
function seeded(seed){
  let x=seed|0;
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
}
const gap=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3]);
const inside=(a,w,h,pad)=>a[0]>=-w/2+pad&&a[2]<=w/2-pad&&a[1]>=-h/2+pad&&a[3]<=h/2-pad;
function reference(room) {
  const phi=radians(room),c=Math.cos(phi),s=Math.sin(phi),w=room.w,h=room.h;
  const local=(o)=>({...o,x:(o.x-room.x)*c+(o.y-room.y)*s,y:(o.y-room.y)*c-(o.x-room.x)*s,angle:(o.angle||0)-room.angle});
  const world=(o)=>({...o,x:room.x+o.x*c-o.y*s,y:room.y+o.x*s+o.y*c,angle:(o.angle+room.angle)%360});
  const inFloor=(x,y)=>Math.abs(x)<=w/2&&Math.abs(y)<=h/2&&(!room.outline||inContour(room.outline,x/w+.5,y/h+.5));
  const accept=(rect,pad)=>{
    if(!inside(rect,w,h,pad))return false;
    if(!room.outline)return true;
    const [l,t,r,b]=rect;
    // A concave outline can enter through just one edge of the footprint.
    // Test the corners and intersect each polygon edge with that rectangle.
    if(!inFloor(l,t)||!inFloor(r,t)||!inFloor(l,b)||!inFloor(r,b))return false;
    let [u,v]=room.outline.at(-1);
    let x=(u-.5)*w,y=(v-.5)*h;
    for(const [a,d]of room.outline) {
      const px=(a-.5)*w,py=(d-.5)*h;
      if(Math.min(x,px)<r&&Math.max(x,px)>l&&Math.min(y,py)<b&&Math.max(y,py)>t){
        if(px>l&&px<r&&py>t&&py<b)return false;
        if(x!==px){
          for(const k of [l,r]){
            const f=(k-x)/(px-x);
            if(f>0&&f<1&&y+f*(py-y)>t&&y+f*(py-y)<b)return false;
          }
        }
        if(y!==py){
          for(const k of [t,b]){
            const f=(k-y)/(py-y);
            if(f>0&&f<1&&x+f*(px-x)>l&&x+f*(px-x)<r)return false;
          }
        }
      }
      x=px;y=py;
    }
    return true;
  };
  return {local,world,inFloor,accept};
}
// Keep protected, hidden, locked or linked objects even when replacing a
// layout. Repeated refurnishing only touches this room on this floor.
export function planOccupancy(level,room,{replace='keep',protectedIds=[],pinned=[]}={}){
  const frame=reference(room),existing=[],movable=[],local=[],keep=new Set(protectedIds);
  const ceiling=[...pinned];
  for(const o of level.objects){
    if(o.id===room.id||o.kind==='text'||o.kind==='floor'||o.kind==='room'&&!onPiece(room,o)){
      existing.push(o);continue;
    }
    const a=frame.local(o),box=bounds(a);
    if(gap(box,[-room.w/2,-room.h/2,room.w/2,room.h/2])>1.3){existing.push(o);continue}
    const inside=frame.accept(box,.01);
    const safe=!keep.has(o.id)&&!o.locked&&!o.hidden&&!o.note&&!o.name&&!o.entryId&&!o.artId&&!o.destination&&!o.toFloor&&
      !o.structure&&!o.interaction&&!o.durability&&!o.trigger&&!o.shop&&!o.loot&&!layerLocked(level,o)&&!layerHidden(level,o);
    if(inside&&safe&&o.kind==='prop'&&(replace==='loose'||replace==='placed'&&rkey(o)===room.id))movable.push(o);
    else {existing.push(o);local.push(a)}
  }
  // Keep the entire set when any member is locked, protected, or in a
  // different room. Refurnishing must not disassemble a saved dining table.
  const protectedGroups=new Set(existing.filter(o=>o.groupId).map(o=>o.groupId));
  for(let i=movable.length-1;i>=0;i--){
    const o=movable[i];
    if(o.groupId&&protectedGroups.has(o.groupId)){
      existing.push(o);local.push(frame.local(o));movable.splice(i,1);
    }
  }
  for(const o of ceiling)local.push(frame.local(o));
  return {frame,existing,local,movable};
}
// Flood the free part of an irregular room and reserve a person-wide route
// between its doors. Only the planning pass uses this small working grid.
export function roomAisles(room,frame,blockers,doors) {
  if(!doors.length)return [];
  const w=room.w,h=room.h,unit=Math.max(.36,w/230,h/230);
  const cols=Math.max(2,Math.ceil(w/unit)),rows=Math.max(2,Math.ceil(h/unit)),n=cols*rows;
  const dx=w/cols,dy=h/rows;
  const point=i=>[(i%cols+.5)*dx-w/2,(Math.floor(i/cols)+.5)*dy-h/2];
  const taken=new Uint8Array(n), dist=new Int32Array(n).fill(-1),fifo=new Int32Array(n);
  for(const box of blockers){
    const l=clamp(Math.floor((box[0]+w/2-.38)/dx),0,cols),r=clamp(Math.ceil((box[2]+w/2+.38)/dx),0,cols);
    const top=clamp(Math.floor((box[1]+h/2-.38)/dy),0,rows),b=clamp(Math.ceil((box[3]+h/2+.38)/dy),0,rows);
    for(let y=top;y<b;y++)taken.fill(1,y*cols+l,y*cols+r);
  }
  if(room.outline)for(let i=0;i<n;i++)if(!frame.inFloor(...point(i)))taken[i]=1;
  const nearest=o=>{
    let best=-1,score=Infinity;
    for(let i=0;i<n;i++){
      if(taken[i])continue;
      const [x,y]=point(i),d=(o.x-x)**2+(o.y-y)**2;
      if(d<score){score=d;best=i}
    }
    return best;
  };
  const landing=doors.slice(0,40).map(nearest).filter(i=>i>=0);
  const reserved=[];
  for(const o of doors) {
    const [l,t,r,b]=bounds(o);
    reserved.push([l-.59,t-.59,r+.59,b+.59]);
    const a=radians(o);
    for(const sign of [-1,1]){
      const x=o.x+Math.sin(a)*sign*1.12,y=o.y-Math.cos(a)*sign*1.12;
      if(frame.inFloor(x,y))reserved.push([x-.67,y-.67,x+.67,y+.67]);
    }
  }
  if(landing.length<=1)return reserved;
  let front=0,tail=0;
  const first=landing[0];dist[first]=first;fifo[tail++]=first;
  const visit=(v,from)=>{if(v>=0&&v<n&&!taken[v]&&dist[v]<0){dist[v]=from;fifo[tail++]=v}};
  while(front<tail){
    const i=fifo[front++];
    if(i%cols>0)visit(i-1,i);
    if(i%cols<cols-1)visit(i+1,i);
    visit(i-cols,i);visit(i+cols,i);
  }
  const done=new Set([first]);
  for(let i of landing.slice(1)){
    if(dist[i]<0)continue;
    while(!done.has(i)){
      const [x,y]=point(i),step=dist[i]-i;
      do {done.add(i);i=dist[i]}while(!done.has(i)&&dist[i]-i===step);
      const [a,b]=point(i);
      reserved.push([Math.min(x,a)-.64,Math.min(y,b)-.64,Math.max(x,a)+.64,Math.max(y,b)+.64]);
    }
  }
  return reserved;
}
const isSoft=o=>o.kind==='prop'&&layerKey(o)==='rug'&&!o.structure;
const toBed=k=>/(^|[-@])(bed|bunk|trundle|cot|sickbed|crib)(-|$)|^#suite-/.test(k);
function choicesFor(key,style,roomPlan) {
  if(key.startsWith('#'))return makeArrangement(key.slice(1),{...style,scale:1,group:false});
  const main=rowPiece([key],style),extras=[];
  const onTop=(asset,x,y,limit,turn)=>extras.push(rowPiece([asset,x,y,turn,1,limit,true],style));
  if(key==='@bar' && roomPlan.wares){
    onTop(roomPlan.wares,-main.w*.19,0,Math.min(1.3,main.w*.4),-5);
    onTop('home-loose-change',main.w*.26,.08,.56,19);
  }
  if(['@desk','writing-desk','chart-table'].includes(key))onTop('home-missive',.21,.06,.65,-13);
  if(['home-bedside','@chest'].includes(key)&&main.w>.8)onTop('home-key-tag',.03,.04,.48,-12);
  return framedPieces([main,...extras],catalog.get(main.asset).name);
}
function wallFacing(o,w,h){
  const dst=[Math.abs(o.y+h/2),Math.abs(o.x-w/2),Math.abs(o.y-h/2),Math.abs(o.x+w/2)];
  return dst.indexOf(Math.min(...dst));
}
function placeBlock(plan,room,stamp,center,angle,scale,frame) {
  const groupId=stamp.objects.length>1?id():null;
  const c=Math.round(Math.cos(angle*Math.PI/180)),s=Math.round(Math.sin(angle*Math.PI/180));
  return stamp.objects.map(item=>{
    const a=(item.x-stamp.w/2)*scale,b=(item.y-stamp.h/2)*scale;
    const o=frame.world({...item,id:id(),x:center[0]+a*c-b*s,y:center[1]+a*s+b*c,angle:item.angle+angle,
      w:item.w*scale,h:item.h*scale});
    o.furnishedBy=room.id;
    if(groupId)o.groupId=groupId;
    return o;
  });
}
export function furnish(level,room,preferences={}){
  if(!furnishable(room))throw Error('Choose an indoor room or a painted indoor floor.');
  const config=roomIndex.get(preferences.template||'bedroom');
  if(!config)throw Error('Choose a room style.');
  const random=seeded(preferences.seed||1),w=room.w,h=room.h;
  const density=preferences.density||'normal', light=preferences.light||'auto';
  const occupants=clamp(Math.trunc(preferences.occupants||config.capacity||2),1,24);
  const options={...preferences,light,household:!!preferences.wealth,local:preferences.culture==='local',
    culture:preferences.culture==='local'?'':preferences.culture||config.culture||'',
    wealth:preferences.wealth||config.wealth||'comfortable'};
  const {frame,local,existing,movable}=planOccupancy(level,room,options);
  const pinned=preferences.pinned||[],placed=pinned.slice(),groups=[];
  const solid=[],soft=[],doors=[],windows=[];
  for(const a of local) {
    if(a.kind==='door'||a.toFloor||a.destination||a.structure==='stairs'){doors.push(a);continue}
    if(a.kind==='window'){windows.push(bounds(a));continue}
    if(a.kind==='room'){
      if(a.w*a.h>=room.w*room.h*.9)continue;
      solid.push(bounds(a));continue;
    }
    if(isSoft(a)){soft.push(bounds(a));continue}
    if(a.onSurface||catalog.get(a.asset)?.fxAnchor)continue;
    solid.push(bounds(a));
  }
  const mainWall=doors.length?(wallFacing(doors[0],w,h)+2)%4:0;
  const corridor=roomAisles(room,frame,solid,doors);
  const wallMargin=room.kind==='room'?.34:.24;
  const spacing={sparse:.52,normal:.29,dense:.19,full:.12}[density]||.3;
  const maxPieces=Math.min(380,Math.ceil(w*h*.55)+16);
  const strength={sparse:.56,normal:1,dense:1.55,full:2.05}[density]||1;
  const orientation=[0,1,3,2];
  const skipped=[];
  const named=o=>catalog.get(o.asset)?.name||'Pinned item';
  const pinMap=new Map(),descriptors=new Map((preferences.pinGroups||[]).map(g=>[g.key,g]));
  for(const o of pinned){
    const key=o.groupId||o.id,meta=descriptors.get(key);
    if(!pinMap.has(key))pinMap.set(key,{name:meta?.name||named(o),items:[],key,role:meta?.role||preferences.pinnedRoles?.[pinMap.size],locked:true});
    pinMap.get(key).items.push(o);
  }
  groups.push(...pinMap.values());
  const canAdd=a=>!layerLocked(level,a)&&!layerHidden(level,a);
  function tryPart(raw,where,turn=0,required=false){
    if(placed.length>=maxPieces)return false;
    const block=choicesFor(raw,options,config),softOnly=block.objects.every(isSoft);
    if(!block.objects.every(canAdd))return false;
    const central=where==='center'||where==='island',scatter=where==='island';
    const scales=required?[1,.86,.72,.61]:[1,.86];
    const start=(mainWall+turn+4)%4;
    for(const scale of scales) {
      if(block.objects.some(o=>Math.min(o.w,o.h)*scale<.05))continue;
      const candidates=[];
      for(let d=0;d<4;d++){
        const side=(start+orientation[d])%4;
        const bw=(side%2?block.h:block.w)*scale,bh=(side%2?block.w:block.h)*scale;
        const xEnd=(w-bw)/2-wallMargin,yEnd=(h-bh)/2-wallMargin;
        if(xEnd<.001||yEnd<.001)continue;
        if(central){
          if(d>1)continue;
          if(!scatter)candidates.push([0,0,side,bw,bh]);
          const phase=random()*Math.PI*2;
          for(let band=1;band<=5;band++)for(let j=0;j<band*5;j++){
            const t=phase+j*Math.PI*2/(band*5);
            candidates.push([xEnd*Math.cos(t)*band/5,yEnd*Math.sin(t)*band/5,side,bw,bh]);
          }
        }else{
          const extent=side%2?yEnd:xEnd;
          const sign=random()<.5?1:-1;
          const edge=side===0?-yEnd:side===1?xEnd:side===2?yEnd:-xEnd;
          const n=Math.min(36,Math.max(3,Math.ceil(extent/.42)));
          const roll=random();
          for(let i=0;i<=n*2;i++){
            const u=where==='back'?(i%2?sign:-sign)*Math.ceil(i*.5)/n:
              (i===0?sign:i===1?-sign:2*((roll+i*.618033988749895)%1)-1);
            const a=u*extent;
            candidates.push(side%2?[edge,a,side,bw,bh]:[a,edge,side,bw,bh]);
          }
        }
      }
      // An irregular room may have no long walls on its bounding rectangle.
      if(room.outline || required) for(let j=0;j<80;j++){
        const side=(start+j)%4,bw=(side%2?block.h:block.w)*scale,bh=(side%2?block.w:block.h)*scale;
        candidates.push([(random()-.5)*(w-bw),(random()-.5)*(h-bh),side,bw,bh]);
      }
      for(const [x,y,side,bw,bh]of candidates){
        const rect=[x-bw/2,y-bh/2,x+bw/2,y+bh/2];
        if(!frame.accept(rect,wallMargin-.001)||corridor.some(b=>gap(rect,b)<.06))continue;
        if(softOnly?soft.some(b=>gap(rect,b)<.1):solid.some(b=>gap(rect,b)<spacing-.001))continue;
        if(!softOnly&&windows.some(b=>gap(rect,b)<.28))continue;
        const items=placeBlock(config,room,block,[x,y],side*90,scale,frame);
        const first=items[0];
        if(items.length+placed.length>maxPieces)continue;
        if(!softOnly)solid.push(rect);
        if(softOnly||block.objects.some(isSoft))soft.push(rect);
        placed.push(...items);
        groups.push({name:block.name,items,key:first.groupId||first.id,locked:false,role:raw});
        return true;
      }
    }
    if(required)skipped.push(block.name);
    return false;
  }
  const shuffle=a=>{
    a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
  };
  const initial=config.back[0];
  const focal=config.focal[0];
  const capacity=items=>items.reduce((sum,o)=>sum+(!o.asset||!toBed(o.asset)?0:/double|bunk|royal|noble|wealthy/.test(o.asset)?2:1),0);
  // Local already contains projected copies of pinned pieces.
  const count=()=>capacity(local)+capacity(placed.slice(pinned.length));
  // Reroll keeps requested pins exactly where they were placed.
  const retain=new Set([...(preferences.pinnedRoles||[]),...groups.map(g=>g.role)]);
  const addOne=(k,where,n,must=false)=>retain.has(k)?true:tryPart(k,where,n,must);
  const primary=addOne(initial,'back',0,true);
  if(!primary&&config.sleep)tryPart('@bed','back',0,true);
  if(config.sleep){
    let tries=0;
    while(count()<occupants&&tries++<occupants){
      if(!tryPart(occupants-count()>3?'home-bunk':'@bed','edge',tries%4))break;
    }
  }
  const focus=addOne(focal,'center',0,!primary||!config.sleep);
  if(!focus&&config.wares)tryPart('@counter','center',0,true);
  if(!focus&&focal.startsWith('#meal-'))tryPart('@table','center',0,true);
  if(!placed.length&&!local.length)tryPart('@table','center',0,true);
  for(const k of config.back.slice(1))addOne(k,'edge',0);
  const amount=Math.max(2,Math.min(64,Math.ceil((w+h)/4*strength)));
  const accents=shuffle(config.sides);
  const wallOrder=shuffle([1,3,2,0]);
  for(let i=0;i<Math.min(amount,accents.length);i++)addOne(accents[i],'edge',wallOrder[i%4]);
  const needSeats=Math.max(0,occupants-placed.filter(o=>/chair|stool|bench|sofa|booth|pew/.test(o.asset)).length);
  if(config.tables||config.type==='dining'||['concert','gambling','classroom','academy','temple','court'].includes(config.id)){
    const row=['classroom','academy'].includes(config.id)?'school-desk':['temple','court','concert'].includes(config.id)?'pew':focal;
    const n=Math.min(20,Math.max(Math.ceil(needSeats/3),Math.floor(w*h*strength/115)-1));
    const alternatives=config.service||[];
    const menu=alternatives.length?shuffle(alternatives):[];
    for(let i=0;i<n;i++) {
      const flavour=menu.length?'#meal-'+menu[i%menu.length]:row;
      if(!tryPart(flavour,'island',0)&&!(flavour!==row&&tryPart(row,'island',0)))break;
    }
  } else if(!config.sleep&&config.type!=='dungeon'&&config.type!=='transport'){
    for(let i=0;i<Math.min(needSeats,6);i++)if(!tryPart('@stool','edge',wallOrder[i%4]))break;
  }
  if(density!=='sparse'){
    const extra=shuffle(config.small);
    for(let i=0;i<Math.min(30,Math.ceil((w+h)/8*strength));i++)addOne(extra[i%extra.length],'edge',i%4);
  }
  if(config.trade&&!placed.some(o=>o.asset==='trade-'+config.trade+'-work'))
    tryPart('trade-'+config.trade+'-work','edge',1);
  // One coherent overhead source is usually enough. Respect visible
  // attached lights and individually disabled household appliances.
  const strong=local.concat(placed).some(o=>!o.hidden&&!layerHidden(level,o)&&isLightSource(o)&&!o.unlit&&o.light?.brightness!==0&&
    (o.light?.radius>=Math.min(w,h)*3||['chandelier','bonfire','forge','magic-crystal'].includes(catalog.get(o.asset)?.light||o.asset)));
  if(light!=='none'&&(!strong||!['auto','night'].includes(light))&&light!=='out'&&!retain.has('fixture')){
    const asset=({warm:'glow-empire',cool:'glow-crystal',hearth:'glow-hearth'})[light]||config.lamp||
      (options.culture?'culture-'+options.culture+'-lantern':config.type==='dungeon'?'glow-crypt':'chandelier');
    let lamp=rowPiece([asset,0,0,0,1,Math.min(2.4,Math.min(w,h)*.18)],options);
    const spot=[[0,0],[0,-h*.23],[w*.24,0],[-w*.24,0],[0,h*.23],...[...Array(35)].map(()=>[(random()-.5)*w,(random()-.5)*h])];
    for(const [x,y]of spot){
      const shape={...lamp,x,y},rect=bounds(shape);
      if(!frame.accept(rect,.19)||!canAdd(shape)||corridor.some(b=>gap(rect,b)<.01))continue;
      if(solid.some(b=>gap(rect,b)<.07))continue;
      lamp=frame.world(shape);
      lamp.furnishedBy=room.id;
      lamp.light={...lamp.light,radius:clamp(Math.round(Math.hypot(w,h)*3.1),15,220),
        bright:clamp(Math.round(Math.min(w,h)*1.95),6,95),bounce:82};
      placed.push(lamp);
      groups.push({name:named(lamp),items:[lamp],key:lamp.id,role:'fixture',locked:false});
      break;
    }
  }
  return {existing,movable,placed,groups,skipped,options,aisles:corridor,frame,
    occupancy:config.sleep?count():null,capacity:occupants,
    objects:existing.concat(placed)};
}
