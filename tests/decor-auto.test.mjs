import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,bounds,floor,shape,prop,makePlan,token} from '../public/interiors/model.mjs';
import {checkInteriors} from '../public/interiors/schema.mjs';
import {cultures,living,dungeonThemes,settings} from '../public/interiors/decor-index.mjs';
import {trades,hospitality} from '../public/interiors/decor-themes.mjs';
import {arrangementIndex,arrangements,makeArrangement} from '../public/interiors/decor-arrangements.mjs';
import {roomPlans,roomIndex} from '../public/interiors/decor-room-plans.mjs';
import {furnish,furnishable,planOccupancy} from '../public/interiors/decor-auto.mjs';
import {isLightSource,validLight} from '../public/interiors/light-sources.mjs';

const gap=(a,b)=>Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3]);
const r=()=>shape('room',30,30,18,14,0,{style:'oak'});
function example(room=r(),extra=[]){
  const level=floor('Test room');
  level.objects=[room,shape('door',30,37,2,.56),...extra];
  return {room,level};
}
function ensureFit(label,z) {
  assert.equal(new Set(z.placed.map(o=>o.id)).size,z.placed.length,label);
  const items=z.groups.flatMap(g=>g.items);
  assert.equal(items.length,z.placed.length,label+' by group');
  assert.equal(new Set(items.map(o=>o.id)).size,z.placed.length);
  for(const o of z.placed){
    const local=bounds(z.frame.local(o));
    assert(catalog.has(o.asset),label+' '+o.asset);
    assert(z.frame.accept(local,.12),label+' inside '+o.asset);
    if(!o.onSurface)assert(!z.aisles.some(b=>gap(local,b)<-.0001),label+' aisle '+o.asset);
    if(o.light)assert(validLight(o.light),label+' fixture '+o.asset);
  }
}
test('all arrangements frame the actual rotated and scaled pieces and remain editable',()=>{
  assert.equal(arrangementIndex.size,arrangements.length);
  assert(arrangements.length>=316);
  for(const row of arrangements) {
    const normal=makeArrangement(row),loose=makeArrangement(row,{group:false,scale:.5});
    assert(normal.objects.length>=4,row.id);
    assert.equal(new Set(normal.objects.map(o=>o.groupId)).size,1,row.id);
    assert.ok(normal.objects[0].groupId,row.id);
    assert.equal(loose.objects.length,normal.objects.length);
    assert(loose.objects.every(o=>!o.groupId));
    assert.equal(loose.w,normal.w*.5);
    assert.equal(loose.h,normal.h*.5);
    for(const o of normal.objects){
      const [x,y,a,b]=bounds(o);
      assert(catalog.has(o.asset)&&x>=-1e-5&&y>=-1e-5&&a<=normal.w+1e-5&&b<=normal.h+1e-5,row.id+' '+o.asset);
    }
  }
});
test('all room plans fit a standard room and pass the server validation unchanged',()=>{
  const {room,level}=example();
  const original=structuredClone(level);
  const {plan}=makePlan('blank','Studio',70,70);
  assert.equal(roomPlans.length,roomIndex.size);
  assert(roomPlans.length>=175);
  assert.equal(Object.keys(trades).length,30);
  assert.equal(Object.keys(hospitality).length,15);
  assert.equal(Object.keys(dungeonThemes).length,30);
  assert.equal(Object.keys(settings).length,17);
  for(const row of roomPlans){
    const z=furnish(level,room,{template:row.id});
    assert(z.placed.length>=4,row.id);
    ensureFit(row.id,z);
    assert.deepEqual(z.skipped,[],row.id);
    if(row.sleep)assert(z.occupancy>=z.capacity,row.id+' sleeping places');
    plan.floors=[{...level,objects:z.objects}];
    checkInteriors({entries:[],interiors:[plan]});
  }
  assert.deepEqual(level,original);
});
test('two more doors, a blocking cabinet and a stair remain accessible across different rotations',()=>{
  for(const angle of [0,33,90,135,270]){
    const room={...r(),angle},level=floor('Crossing');
    const {frame}=planOccupancy({objects:[]},room);
    const fixed=frame.world({...prop('chest',0,0),locked:true});
    const add=(...args)=>frame.world(shape('door',...args));
    level.objects=[room,fixed,add(-9,2,2,.6,90),add(9,2,2,.6,90),add(0,7,2,.6,0),
      frame.world({...prop('stairs',2,-4.8),toFloor:'upper'})];
    const layout=furnish(level,room,{template:'inn-elven',replace:'loose',density:'full',seed:22});
    ensureFit('crossing '+angle,layout);
    assert(layout.aisles.length>4);
    assert(layout.placed.length>=5);
    assert.deepEqual(layout.existing,level.objects);
    for(const o of layout.placed.filter(o=>catalog.get(o.asset).layer!=='rug'))
      assert(gap(bounds(frame.local(o)),bounds(frame.local(fixed)))>=-.001);
  }
});
test('an L-shaped floor fits a library and rejects outdoor paint, images, and paths',()=>{
  const room=shape('floor',30,30,22,18,0,{style:'walnut',layer:'indoor',
    outline:[[0,0],[1,0],[1,.49],[.46,.49],[.46,1],[0,1]]});
  const level={objects:[room,shape('door',38,21,2.4,.4),shape('door',19,35,2.2,.4,90)]};
  for(let seed=1;seed<7;seed++){
    const z=furnish(level,room,{template:'archive',density:'full',seed});
    assert(z.placed.length>5);
    ensureFit('archive',z);
    for(const o of z.placed)assert(o.x<=29.13||o.y<=29.83);
  }
  for(const changes of [{artId:'a'},{layer:'terrain',style:'grass'},{layer:'ground'},{route:[[0,0],[1,1]]}]){
    assert.equal(furnishable({...room,...changes}),false);
    assert.throws(()=>furnish(level,{...room,...changes}),/indoors?/);
  }
});
test('refurnishing respects room identity, whole groups and every protected object',()=>{
  const {room,level}=example();
  const stool=(extra={})=>({...prop('stool',31,31),...extra});
  const loose=stool(),same=stool({furnishedBy:room.id}),prior=stool({furnishedBy:'other'});
  const shield=stool();
  const safe=[stool({toFloor:'x'}),stool({destination:{bid:'a'}}),stool({hidden:true}),
    stool({name:'Note'}),stool({note:'Test'}),stool({interaction:{kind:'read'}}),
    stool({artId:'test'}),stool({locked:true,groupId:'buddy'}),stool({groupId:'buddy'}),
    stool({groupId:'across',x:10}),stool({groupId:'across'}),token('a',32,31),shield];
  level.objects.push(loose,same,prior,...safe);
  for(const [replace,removed] of [['keep',[]],['placed',[same]],['loose',[loose,same,prior]]]){
    const z=planOccupancy(level,room,{replace,protectedIds:[shield.id]});
    for(const o of safe)assert(z.existing.includes(o),o.id);
    assert.deepEqual(z.movable,removed,replace);
  }
});
test('reroll pins remain in place and keep their original role across repeated rolls',()=>{
  const {room,level}=example();
  let current=furnish(level,room,{template:'inn-elven',light:'warm'});
  const primary=current.groups.find(g=>g.role==='#inn-elven');
  assert(primary);
  let group=primary;
  for(let seed=2;seed<6;seed++){
    current=furnish(level,room,{template:'inn-elven',seed,pinGroups:[group],pinned:group.items});
    const result=current.groups.filter(g=>g.role===primary.role);
    assert.equal(result.length,1);
    group=result[0];
    assert.equal(group.name,primary.name);
    assert.deepEqual(group.items,primary.items);
    ensureFit('pin '+seed,current);
  }
});
test('culture, wealth, placement density, population and lighting settings produce meaningful choices',()=>{
  const {room,level}=example();
  const styles=new Set();
  for(const culture of Object.keys(cultures)){
    const z=furnish(level,room,{template:'bedroom',culture,light:'cool',occupants:3});
    assert(z.occupancy>=3,culture);
    assert(z.placed.some(o=>o.asset==='culture-'+culture+'-bed'),culture);
    styles.add(z.placed.find(o=>o.asset.endsWith('-bed')).asset);
    assert(z.placed.some(o=>o.asset==='glow-crystal'&&o.light.bounce>=80));
  }
  assert.equal(styles.size,22);
  const variants=new Set();
  for(const wealth of Object.keys(living)){
    const z=furnish(level,room,{template:'bedroom',culture:'elven',wealth,light:'out'});
    variants.add(z.placed.map(o=>[o.asset,o.finish,o.fabric].join(':')).join(','));
    assert(z.placed.filter(isLightSource).every(o=>o.unlit));
  }
  assert.equal(variants.size,6);
  const local=furnish(level,room,{template:'inn-elven',culture:'local',density:'sparse'});
  assert(!local.placed.some(o=>o.asset==='culture-elven-bar'));
  const busy=furnish(level,room,{template:'inn-elven',density:'full',light:'night'});
  assert(busy.placed.length>local.placed.length);
  assert(busy.placed.filter(isLightSource).every(o=>o.light?.nightOnly));
  assert(busy.placed.some(o=>o.asset==='culture-elven-bar'));
});
