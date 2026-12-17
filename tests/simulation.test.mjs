import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaign} from '../public/shared.mjs';
import {configure,preview,applySimulation,simulation,editSimulation,runScheduled,trial,sentence,validateSimulation} from '../public/simulation.mjs';
import {worldState,saveSchedule,advanceTime,setClock,day,standing} from '../public/world-clock.mjs';
import {account,makeItem,makeAccount,editEconomy} from '../public/economy.mjs';
import {validateLibrary} from '../lib/state.mjs';
import {playerView} from '../lib/players.mjs';
import {exploreFixture} from './explore-fixture.mjs';
import {kingdomsFor} from '../public/kingdoms.mjs';
import {politicalLayer} from '../public/heraldry.mjs';
import {makeSeed} from '../seed.mjs';
function setup(){
 const f=exploreFixture(), c=Object.assign(createCampaign('Test','Town'),f.c);
 for(const [id,x] of [['town',2],['post',4],['bay',60]])c.entries.push({type:'location',id,name:id,visible:false,mapId:'main',x,y:50,notes:'',secret:'',summary:'',tags:[]});
 c.world=worldState(c);
 return {...f,c};
}
function all(c){applySimulation(c,preview(c).map(r=>r.id));validateLibrary([c]);}
test('preview is pure, applies schedule stops and clock-based market changes with consent',()=>{
 const {c,plan,floor,below}=setup();
 saveSchedule(c,'Guard','',[{time:480,locationId:'town',activity:'Rests'},{time:540,locationId:'post',activity:'Watch'}]);
 configure(c,'routes',{npc:'Guard',site:'post',bid:plan.id,fid:below.id,x:6,y:5});
 configure(c,'rumours',{text:'Secret rumour',heard:['town'],hours:1,last:c.world.now});
 const item=makeItem('Bun',4,5);item.quantity=0;
 const a=makeAccount('merchant','Market',{items:[item]});
 editEconomy(c,d=>d.economy.accounts.push(a));
 configure(c,'shops',{id:a.id,start:540,end:1080,every:1,last:c.world.now,base:100,group:'',supply:'Shortage',wealth:'Modest'});
 const previous=structuredClone(c);
 assert.deepEqual(preview(c).map(r=>r.kind),['shops']); // shortage affects prices even before opening
 assert.equal(preview(c,60).length,3);assert.deepEqual(c,previous);
 advanceTime(c,60);all(c);
 assert(a.open);assert.equal(a.markup,130);
 assert(!floor.objects.some(o=>o.entryId==='Guard'));assert(below.objects.some(o=>o.entryId==='Guard'));
 assert.deepEqual(simulation(c).rumours[0].heard,['town','post']);
 const before=structuredClone(c);
 editSimulation(c).auto=['shops'];
 advanceTime(c,day);runScheduled(before,c);
 assert.equal(item.quantity,5);assert.equal(simulation(c).rumours[0].heard.length,2);
 all(c);assert.equal(simulation(c).rumours[0].heard.at(-1),'bay');
 const data=playerView(c,{id:'s',name:'One',characterId:'Scout'},{scene:null,combat:false,discord:''});
 assert(!JSON.stringify(data).includes('Secret rumour'));
});
test('outdoor seasons preserve indoor floors, construction and original materials',()=>{
 const {c,floor,plan}=setup();
 const grass={...floor.objects[0],id:'grass',style:'grass',layer:'ground'};
 const river={...grass,id:'river',style:'water',layer:'terrain'};
 floor.objects.push(grass,river);
 configure(c,'landscape',{bid:plan.id,freeze:true});
 setClock(c,day*270);all(c);
 assert.equal(grass.style,'snow');assert.equal(river.style,'ice');assert.equal(floor.objects[0].style,'stone');
 setClock(c,day*450);all(c);assert.equal(grass.style,'grass');assert.equal(river.style,'water');
 const order=kind=>configure(c,'orders',{kind,bid:plan.id,mapId:'main',detail:'',at:0,applied:false});
 order('Ruin');all(c);assert(plan.ruined);assert.equal(floor.objects[2].doorState,'broken');
 order('Rebuild');all(c);assert(!plan.ruined);assert.equal(floor.objects[2].doorState,undefined);
});
test('political decisions mirror treaties and respect capitals. Witnessed laws charge the party exactly once',()=>{
 const c=makeSeed(),[a,b]=kingdomsFor(c);
 const order=(kind,other)=>configure(c,'orders',{kind,realm:a.id,mapId:'main',detail:'Regent Linn',at:0,applied:false,...other});
 order('Treaty',{other:b.id,treaty:'At war'});order('Accession');order('Dispute',{site:b.capital});all(c);
 const get=k=>kingdomsFor(c).find(x=>x.id===k.id);
 assert.equal(get(a).ruler,'Regent Linn');assert.equal(get(b).relations.find(t=>t.id===a.id).status,'At war');
 assert.match(politicalLayer(c,'main'),/Disputed/);
 assert(!politicalLayer(c,'main',{disputes:false}).includes('Disputed'));
 const group='kingdom/main/'+a.id;
 configure(c,'laws',{id:'debt',name:'Trespass',group,fine:5,penalty:5,hours:3});
 trial(c,'debt','Party','The watch');const row=c.simulation.cases[0];
 assert.equal(standing(c,group).score,-5);
 assert.throws(()=>sentence(c,row.id,'Paid'));
 editEconomy(c,t=>account(t,'party').balance=700);
 sentence(c,row.id,'Paid');
 assert.equal(account(c,'party').balance,200);assert.throws(()=>sentence(c,row.id,'Paid'));
 trial(c,'debt','Party','The watch');const second=c.simulation.cases[0];
 sentence(c,second.id,'Jailed');advanceTime(c,180);all(c);
 assert.equal(second.status,'Released');
 assert.throws(()=>validateSimulation({simulation:{auto:['dangerous']}}));
});
test('a defeated faction loses all political overlays until a reviewed restoration',()=>{
 const c=makeSeed();
 c.entries.push({id:'guild',type:'faction',name:'Amber Guild',notes:'',secret:'',summary:'',tags:[],visible:false});
 configure(c,'influence',{group:'faction/guild',site:kingdomsFor(c)[0].capital,strength:84,contested:false});
 const order=kind=>configure(c,'orders',{kind,faction:'guild',mapId:'main',detail:'',at:0,applied:false});
 order('Defeat faction');
 assert.match(politicalLayer(c,'main'),/Amber Guild/);
 assert(preview(c).some(r=>r.text.includes('Amber Guild')));
 all(c);assert.doesNotMatch(politicalLayer(c,'main'),/Amber Guild/);
 order('Restore faction');all(c);
 assert.match(politicalLayer(c,'main'),/Amber Guild/);
});
