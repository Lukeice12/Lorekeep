import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign } from '../public/shared.mjs';
import { legacyState, legacyFor, pedigree, today, validateLegacy } from '../public/legacy-state.mjs';
import { enact, proceeds, wages, legacyStats, legacySummary, tournamentQueue } from '../public/legacy-rules.mjs';
import { day, setClock, worldState } from '../public/world-clock.mjs';
import { account, editEconomy, makeItem, packId } from '../public/economy.mjs';
import { playerView } from '../lib/players.mjs';
import { validateLibrary } from '../lib/state.mjs';

export function longCampaign() {
  const c=createCampaign('An orchard at the ford','North');
  const character=(id,type='character')=>({id,name:id,type,summary:'',secret:'PRIVATE',notes:'',tags:[],visible:false});
  c.entries=[character('Ada'),character('Bram'),character('Chloe','npc'),character('Harbour','location'),
    {...character('Winter','session'),status:'Played'}, {...character('Hearth','quest'),status:'Completed'}];
  c.entries[0].knownLanguages='Common, Dwarvish';
  editEconomy(c,d=>{
    account(d,'party').balance=2000;
    account(d,packId('Ada')).balance=1200;
    d.economy.catalog.push(makeItem('Linen',10,1,'Material',0,{material:'Flax',required:2,fee:10}));
  });
  return c;
}
const one=(c,list)=>legacyState(c)[list][0];
const purse=(c,k='Ada')=>account(c,k?packId(k):'party');
const advance=(c,days)=>enact(c,'advance',{days});
const checkFailed=(c,fn)=>{
  const old=structuredClone(c);assert.throws(fn);assert.deepEqual(c,old);
};

test('Holdings pay construction and settle accrued materials at the correct level without double collection',()=>{
  const c=longCampaign(), {id}=enact(c,'estate',{name:'Riverside',kind:'Farm',owner:'Ada',income:100,days:2,cost:300,product:'Flax',quantity:2});
  assert.equal(purse(c).balance,900);
  checkFailed(c,()=>enact(c,'complete',{id}));
  advance(c,2);enact(c,'complete',{id});advance(c,2);
  assert.deepEqual(proceeds(c,one(c,'estates')),{days:2,income:200,quantity:4});
  enact(c,'collect',{id});assert.equal(purse(c).balance,1100);assert.equal(purse(c).items[0].quantity,4);
  checkFailed(c,()=>enact(c,'collect',{id}));
  enact(c,'improve',{id,cost:100,days:1});advance(c,1);
  checkFailed(c,()=>enact(c,'complete',{id}));
  enact(c,'collect',{id});enact(c,'complete',{id});advance(c,1);
  assert.deepEqual(proceeds(c,one(c,'estates')),{days:1,income:200,quantity:4});
  enact(c,'collect',{id});
  setClock(c,0);
  checkFailed(c,()=>enact(c,'collect',{id}));
  validateLibrary([c]);
});

test('Company wages, fleet capacity, repairs and journeys share the world clock and treasury',()=>{
  const c=longCampaign();
  const worker=enact(c,'employee',{name:'Chloe',kind:'Employee',npc:'Chloe',wage:50});
  const boat=enact(c,'vehicle',{name:'Mist',kind:'Ship',speed:24,cost:200,capacity:100});
  checkFailed(c,()=>enact(c,'outfit',{id:boat.id,load:101,integrity:100}));
  enact(c,'outfit',{id:boat.id,load:90,integrity:0});
  checkFailed(c,()=>enact(c,'journey',{id:boat.id,distance:36}));
  enact(c,'outfit',{id:boat.id,load:50,integrity:90,cost:100});
  const now=worldState(c).now;
  enact(c,'journey',{id:boat.id,distance:36,location:'Harbour',cost:50});
  assert.equal(worldState(c).now-now,day*1.5);
  assert.equal(one(c,'fleet').location,'Harbour');
  assert.equal(wages(c,one(c,'staff')).amount,50);
  checkFailed(c,()=>enact(c,'remove',{list:'staff',id:worker.id}));
  enact(c,'payroll',{id:worker.id});
  assert.equal(purse(c,'').balance,1600);
  checkFailed(c,()=>enact(c,'payroll',{id:worker.id}));
  assert.equal(legacyStats(c).miles,36);
  validateLibrary([c]);
});

test('Ownership changes preserve settlement boundaries and never carry private visibility into another seat',()=>{
  const c=longCampaign(), home=enact(c,'estate',{name:'Inn',owner:'Ada',shared:true,kind:'Business',income:100});
  const hire=enact(c,'employee',{name:'Host',owner:'Ada',kind:'Employee',wage:5,station:home.id});
  const transfer=()=>enact(c,'manageEstate',{id:home.id,name:'Bram’s Inn',owner:'Bram',income:150});
  const assign=()=>enact(c,'assign',{id:hire.id,owner:'Bram',kind:'Follower',wage:0});
  advance(c,1);checkFailed(c,transfer);checkFailed(c,assign);
  enact(c,'collect',{id:home.id});enact(c,'payroll',{id:hire.id});
  transfer();assign();
  assert.equal(one(c,'estates').shared,false);
  assert.equal(one(c,'staff').owner,'Bram');
  assert.equal(purse(c).balance,1295);
  advance(c,1);enact(c,'collect',{id:home.id});
  assert.equal(purse(c,'Bram').balance,150);
  validateLibrary([c]);
});

test('Gathering and workshop crafting use real ingredients, recipe batches, fees and atomic retries',()=>{
  const c=longCampaign(), {id:station}=enact(c,'estate',{kind:'Workshop',name:'Loom'});
  const recipe=c.economy.catalog[0].id;
  const job=(kind,values={})=>enact(c,'project',{kind,owner:'Ada',name:kind,days:1,...values});
  const gather=job('Gather',{output:'Flax',quantity:4});
  checkFailed(c,()=>job('Train'));
  advance(c,1);enact(c,'finish',{id:gather.id});
  const weaving=job('Craft',{station,recipe,quantity:2});
  advance(c,1);enact(c,'finish',{id:weaving.id});
  assert.equal(purse(c).items.length,1);assert.equal(purse(c).items[0].name,'Linen');
  assert.equal(purse(c).items[0].quantity,2);assert.equal(purse(c).balance,1180);
  checkFailed(c,()=>enact(c,'finish',{id:weaving.id}));
  const again=job('Craft',{station,recipe,quantity:1});advance(c,1);
  checkFailed(c,()=>enact(c,'finish',{id:again.id}));
  checkFailed(c,()=>enact(c,'remove',{list:'estates',id:station}));
  validateLibrary([c]);
});

test('Festival bracket reserves the prize, validates the next match and pays one champion once',()=>{
  const c=longCampaign(), festival=enact(c,'festival',{name:'Bloom',repeat:'Seasonal',days:2});
  const {id}=enact(c,'tournament',{name:'Race',festival,prize:300,title:'Fleetfoot',entrants:['Ada','Bram','Chloe']});
  assert.equal(purse(c,'').balance,1700);
  const win=(match,winner)=>enact(c,'win',{id,match,winner});
  checkFailed(c,()=>win(0,'Ada'));
  advance(c,2);checkFailed(c,()=>win(0,'Chloe'));
  win(0,'Ada');checkFailed(c,()=>win(0,'Ada'));win(1,'Ada');
  assert.deepEqual(tournamentQueue(one(c,'tournaments')),['Ada']);
  assert.equal(purse(c).balance,1500);assert.equal(one(c,'titles').name,'Fleetfoot');
  checkFailed(c,()=>win(2,'Ada'));
  assert.equal(c.world.festivals[0].name,'Bloom');
  validateLibrary([c]);
});

test('Guest projection gates delayed letters, known languages, shared titles, holdings and private rules',()=>{
  const c=longCampaign();
  enact(c,'mail',{name:'Parcel',owner:'Ada',from:'Clerk',body:'Only Ada',days:2,cost:12});
  enact(c,'inscription',{name:'Gateway',language:'DWARVISH',body:'Runes',shared:true});
  enact(c,'inscription',{name:'Hidden text',language:'Elvish',body:'PRIVATE'});
  enact(c,'rule',{name:'Camp',body:'Light a fire',shared:true});
  enact(c,'rule',{name:'PRIVATE',body:'PRIVATE'});
  enact(c,'honour',{owner:'Ada',name:'Warden',kind:'Title',shared:true,notes:'PRIVATE'});
  enact(c,'estate',{name:'Castle',owner:'Ada',kind:'Stronghold',shared:true,notes:'PRIVATE'});
  const view=id=>playerView(c,{id:'seat',role:'player',characterId:id},{scene:null,combat:false,discord:''}).legacy;
  assert.equal(view('Ada').mail.length,0);assert.equal(view('Ada').inscriptions[0].body,'Runes');
  assert.equal(view('Ada').houses[0].name,'Castle');assert.equal(view('Ada').titles[0].name,'Warden');
  assert.equal(view('Bram').inscriptions.length,0);assert.equal(view('Bram').rules.length,1);
  assert.equal(legacyFor(c,{role:'spectator',characterId:'Ada'}),null);
  assert.equal(view('Chloe'),null);
  const {id}=enact(c,'project',{name:'Lessons',kind:'Study language',owner:'Bram',days:2,output:'Dwarvish'});
  advance(c,2);enact(c,'finish',{id});
  assert.equal(view('Ada').mail[0].body,'Only Ada');
  assert.equal(view('Bram').inscriptions[0].body,'Runes');
  assert.doesNotMatch(JSON.stringify(view('Ada')),/PRIVATE|Hidden text/);
  assert.doesNotMatch(JSON.stringify(view('Bram')),/PRIVATE|Castle|Only Ada|Warden/);
  validateLibrary([c]);
});

test('Family trees preserve existing codex relationships, reject cross-house cycles and feed the historical journal',()=>{
  const c=longCampaign();c.links.push({id:'friend',from:'Ada',to:'Bram',label:'Friend'});
  const kin=(parent,child,name)=>enact(c,'kin',{parent,child,name});
  const tie=kin('Ada','Bram','Hill');kin('Bram','Chloe','Sun');
  const depths=pedigree(c.legacy.kin);
  assert.equal(depths.get('Chloe'),2);
  checkFailed(c,()=>kin('Chloe','Ada','Third'));
  checkFailed(c,()=>kin('Ada','Bram','Duplicate'));
  enact(c,'remove',{list:'kin',id:tie.id});assert(c.links.some(l=>l.id==='friend'));
  assert(!c.links.some(l=>l.id===tie.link));
  enact(c,'event',{day:today(c),name:'A new oath',record:'Winter',body:'This belongs in the journal.'});
  assert.match(legacySummary(c),/A new oath/);assert.equal(legacyStats(c).completed,1);
  validateLibrary([c]);
});

test('Reads have no side effects and imports reject malformed day ranges, references, counters and duplicate IDs',()=>{
  const c=longCampaign(),old=structuredClone(c);
  legacyState(c);legacyStats(c);legacySummary(c);assert.deepEqual(c,old);
  checkFailed(c,()=>enact(c,'estate',{name:'Manor',kind:'House',cost:2001}));
  enact(c,'mail',{name:'Notice',owner:'Ada',from:'Courier',body:'Delivery',days:5});
  for (const change of [r=>r.day=-1,r=>r.owner='../',r=>r.name='',r=>r.body=[]]) {
    const bad=structuredClone(c);change(bad.legacy.mail[0]);assert.throws(()=>validateLegacy(bad));
  }
  c.legacy.mail.push({...c.legacy.mail[0]});assert.throws(()=>validateLegacy(c));
});
