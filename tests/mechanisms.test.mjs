import test from 'node:test';
import assert from 'node:assert/strict';
import {exploreFixture} from './explore-fixture.mjs';
import {createCampaign} from '../public/shared.mjs';
import {saveMechanism,interact,processMechanisms,alertLevel,validateMechanisms} from '../public/mechanisms.mjs';
import {makeAccount,makeItem,editEconomy,account} from '../public/economy.mjs';
import {advanceTime} from '../public/world-clock.mjs';
import {playerView} from '../lib/players.mjs';
import {validateLibrary} from '../lib/state.mjs';

function build() {
  const x=exploreFixture(), c=Object.assign(createCampaign('World','City'),x.c);
  x.entries[0].maxHp=24;
  const make=(when,effect,props={})=>saveMechanism(c,{bid:x.plan.id,fid:x.floor.id,source:'down',name:'SECRET mechanism',when,effect,...props});
  const update=fn=>{const before=structuredClone(c);fn();processMechanisms(before,c);validateLibrary([c]);};
  return {...x,c,make,update,scout:x.floor.objects.find(o=>o.entryId==='Scout')};
}

test('crossing a pressure plate queues one private decision. Rejecting, detecting and disarming it never applies damage',()=>{
  const {c,make,update,scout,plan,floor,entries}=build();
  const r=make('plate','harm',{amount:6,dc:11,disarm:12});
  update(()=>Object.assign(scout,{x:2.5,y:11.5}));
  assert.equal(r.status,'pending');
  assert.equal(r.pendingFor,'Scout');
  const view=playerView(c,{id:'s',name:'One',characterId:'Scout'},{scene:{type:'floor',bid:plan.id,fid:floor.id},combat:false,discord:''});
  assert(!JSON.stringify(view).includes('SECRET mechanism'));
  interact(c,r.id,'skip');
  interact(c,r.id,'detect',{total:11});
  interact(c,r.id,'disarm',{total:12});
  assert(r.detected);assert.equal(r.status,'disabled');assert(!entries[0].resources);
  interact(c,r.id,'reset');
  update(()=>Object.assign(scout,{x:5.5,y:9.5}));
  interact(c,r.id,'approve');
  assert.equal(entries[0].resources.hp,18);
  assert.throws(()=>interact(c,r.id,'approve'));
});
test('puzzle sequence, locked door and single-use inventory key',()=>{
  const {c,make,door}=build();
  const combo=make('puzzle','open',{answer:'oak, sun, star',target:'door'});
  door.doorState='locked';
  const press=answer=>interact(c,combo.id,'use',{answer});
  press('oak'); press('moon'); assert.equal(combo.progress,0);
  press('Oak, Sun');assert.equal(door.doorState,'locked');
  press('star');assert.equal(door.doorState,'open');
  const lock=make('lock','lock',{answer:'Golden key',target:'door',consume:true});
  assert.throws(()=>interact(c,lock.id,'use'));
  editEconomy(c,d=>account(d,'party').items.push(makeItem('Golden key')));
  interact(c,lock.id,'use');assert.equal(door.doorState,'locked');
  assert(!account(c,'party').items.some(i=>i.quantity>0));
  validateLibrary([c]);
});
test('a plate can open a door, raise the alarm and reveal a concealed guard in one move',()=>{
  const {c,make,update,scout,floor,door}=build();
  const guard=floor.objects.find(o=>o.entryId==='Guard');
  guard.hidden=true;
  const reveal=make('alert','show',{target:guard.id,threshold:3,automatic:true,repeat:true});
  make('door','alarm',{source:'door',amount:3,automatic:true,repeat:true});
  make('plate','open',{target:'door',automatic:true});
  update(()=>Object.assign(scout,{x:5.5,y:9.5}));
  assert.equal(door.doorState,'open');assert.equal(alertLevel(c,reveal),3);
  assert.equal(guard.hidden,false);assert.equal(c.mechanismLog.length,3);
  update(()=>advanceTime(c,5));assert.equal(c.mechanismLog.length,3);
  assert.throws(()=>validateMechanisms({mechanisms:[{...reveal,remaining:'bad'}]}));
});
test('the last traveller leaving the whole dungeon can finish a quest, including a split party',()=>{
  const {c,make,update,scout,below,floor}=build();
  const quest={id:'q',type:'quest',name:'Escape',summary:'',notes:'',secret:'',visible:false,tags:[],status:'Active',objectives:[{text:'Flee',done:false}]};
  c.entries.push(quest);
  make('exit','quest',{target:'q',automatic:true});
  update(()=>below.objects.push(...floor.objects.splice(floor.objects.indexOf(scout),1)));
  update(()=>floor.objects=floor.objects.filter(o=>o.entryId!=='Guide'));
  assert.equal(quest.status,'Active');
  update(()=>below.objects.pop());
  assert.equal(quest.status,'Completed');assert(quest.objectives[0].done);
});
test('linked furniture, alerts, patrol movement and timed fuel change real map state',()=>{
  const {c,make,update,floor}=build();
  const chest=makeAccount('chest','Sunken chest',{planId:'peak',floorId:'hall',propId:'hidden-chest'});
  editEconomy(c,d=>d.economy.accounts.push(chest));
  const loot=make('search','loot',{dc:10,source:'hidden-chest'});
  interact(c,loot.id,'use',{total:4});assert(!chest.open);
  interact(c,loot.id,'use',{total:14});assert(chest.open);
  const raise=make('use','alarm',{amount:2});
  const prompt=make('alert','note',{amount:2});
  update(()=>interact(c,raise.id,'use'));
  assert.equal(prompt.status,'pending');assert.equal(alertLevel(c,raise),2);
  const guard=floor.objects.find(o=>o.entryId==='Guard');
  make('patrol','patrol',{source:guard.id,route:'14.5,7.5;12.5,7.5',interval:30,automatic:true});
  const lamp=make('fuel','fuel',{amount:3,interval:5,automatic:true});
  update(()=>advanceTime(c,10));assert.equal(guard.x,14.5);assert.equal(lamp.remaining,1);
  update(()=>advanceTime(c,5));assert.equal(lamp.remaining,0);
  assert.equal(floor.objects.find(o=>o.id==='down').unlit,true);
  interact(c,lamp.id,'reset');assert.equal(lamp.remaining,3);
  assert.throws(()=>validateMechanisms({mechanisms:[{}]}));
});
