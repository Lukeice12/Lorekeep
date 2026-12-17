import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCampaign, defaultCombat } from '../public/shared.mjs';
import { advance, removeFighter, upsertFighter } from '../public/combat.mjs';
import { adjustHealth } from '../public/adventure.mjs';
import { applyRollEffect, createRollGroup, recordRoll, reviewRoll, rollGroups, proposedEffect, playerRolls, validateRolls } from '../public/rolls.mjs';
import { partyBudget } from '../public/encounter-budget.mjs';
import { estimateCover } from '../public/interiors/cover.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';
import { chargeStep, publicTurn, walkRange } from '../public/interiors/march.mjs';
import { openStore, validateLibrary } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { exploreFixture } from './explore-fixture.mjs';
import { recordBattle, undoBattle, undoEvent, validateBattle, savePreset, loadPreset, addCondition,
  queueReserve, releaseReserve, reserveReady, spendBoss, resolveFocus } from '../public/battle.mjs';

function fixture() {
  const {plan,entries}=exploreFixture(), c=createCampaign('Battle tests','Vale');
  c.interiors=[plan];
  c.entries=entries;
  const fighter=(e,i)=>({id:e.id+'-turn',entryId:e.id,initiative:i,hp:30,maxHp:30,ac:13,name:e.name,conditions:[]});
  Object.assign(entries[0],{speed:'15 ft.',maxHp:30,classLevel:'Bard 3 / Rogue 2'});
  Object.assign(entries[1],{speed:'15 ft.',maxHp:30,classLevel:'Fighter 4'});
  c.combat={...defaultCombat(),encounterId:'first',title:'Private hold',combatants:[fighter(entries[0],18),fighter(entries[2],13)]};
  return c;
}
const floor=c=>c.interiors[0].floors[0];
const hero=c=>c.combat.combatants[0];
const point=(c,entry)=>floor(c).objects.find(o=>o.entryId===entry);
function edit(c,action) {
  const before=structuredClone(c);
  action(c);
  recordBattle(before,c);
  validateLibrary([c]);
}
const marker=(id,shared)=>({id,shared,type:'circle',size:4,x:8,y:7,endX:9,endY:8,
  owner:'Scout-turn',name:'Private name',until:2,encounterId:'first'});

test('Queued movement is checked on request and approval and never consumes a player-facing DM override',()=>{
  const c=fixture(), b=c.combat, objects=floor(c).objects, start=point(c,'Scout');
  Object.assign(b,{strictTurn:true,strictMovement:true,dmOverride:true});
  const guest={entries:c.entries,playerId:'Scout'};
  const queue=x=>[{...start,request:{action:'move',x,y:start.y}}];
  assert.throws(()=>chargeStep(b,objects,queue(4.5),guest),/remaining/);
  chargeStep(b,objects,queue(6.5),guest);
  assert.equal(hero(c).feetMoved,undefined);
  assert.equal(b.dmOverride,true);
  const end={...start,x:6.5};
  b.turn=1;
  assert.throws(()=>chargeStep(b,objects,[end],guest),/turn/);
  chargeStep(b,objects,[end],{entries:c.entries,dm:true});
  assert.equal(b.dmOverride,undefined);
  assert.throws(()=>chargeStep(b,objects,[end],{entries:c.entries,dm:true}),/turn/);
  b.turn=0;
  chargeStep(b,objects,[end],guest);
  assert.equal(publicTurn(b,c.entries[0]).left,5);
  assert.throws(()=>chargeStep(b,[end],[start],guest),/remaining/);
  assert.equal(hero(c).feetMoved,10);
});

test('A one-use DM exception cannot be rearmed by undo, nor block older history or later edits',()=>{
  const c=fixture(), scout=point(c,'Scout');
  edit(c,c=>Object.assign(c.combat,{strictMovement:true,strictTurn:true,dmOverride:true}));
  assert.equal(hero(c).walkSpeed,15);
  c.entries[0].speed='99 ft.';
  assert.equal(publicTurn(c.combat,c.entries[0]).speed,15);
  edit(c,c=>{
    const level=floor(c), before=level.objects, after=before.map(o=>o===scout?{...o,x:1.5}:o);
    chargeStep(c.combat,before,after,{dm:true,entries:c.entries,level});
    level.objects=after;
  });
  assert.equal(c.combat.dmOverride,undefined);
  edit(c,c=>undoBattle(c,undoEvent(c).id));
  assert.equal(point(c,'Scout').x,8.5);
  assert.equal(c.combat.dmOverride,undefined);
  edit(c,c=>undoBattle(c,undoEvent(c).id));
  assert.equal(c.combat.strictTurn,undefined);
  edit(c,c=>adjustHealth(hero(c),-2));
  assert.match(undoEvent(c).label,/HP/);
});

test('Real host rejects over-budget repeat drags and wrong turns without changing the saved revision', async t=>{
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-strict-'));
  const store=await openStore({file:join(dir,'private.sqlite'),seed:()=>{
    const c=fixture();
    Object.assign(c.combat,{strictTurn:true,strictMovement:true});
    floor(c).exploration={mode:'open',movement:'free',radius:8};
    return c;
  }});
  const server=await createCampaignServer(store,undefined,undefined,{guestPort:0});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(async()=>{ await new Promise(resolve=>server.close(resolve));store.close();await rm(dir,{recursive:true,force:true,maxRetries:3}); });
  const base='http://127.0.0.1:'+server.address().port;
  const post=(origin,path,data,cookie='')=>fetch(origin+path,{method:'POST',
    headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});
  const room=async data=>(await post(base,'/api/room',{campaignId:store.read().campaigns[0].id,...data})).json();
  const {origin}=await room({action:'start',address:'127.0.0.1',scene:{type:'floor',bid:'peak',fid:'hall'},combat:true,discord:''});
  const {token}=await room({action:'invite',name:'Scout',role:'player',characterId:'Scout'});
  const cookie=(await post(origin,'/api/join',{token})).headers.get('set-cookie').split(';')[0];
  const move=(fromX,x)=>post(origin,'/api/move',{bid:'peak',fid:'hall',tokenId:'Scout-token',
    request:{action:'move',fromX,fromY:7.5,x,y:7.5,dm:true,dmOverride:true}},cookie);
  assert.equal((await move(8.5,6.5)).status,200);
  const first=store.read();
  assert.equal(hero(first.campaigns[0]).feetMoved,10);
  assert.equal((await move(6.5,4.5)).status,403);
  assert.equal(store.read().revision,first.revision);
  assert.equal((await move(6.5,5.5)).status,200);
  const state=store.read();
  assert.equal(hero(state.campaigns[0]).feetMoved,15);
  state.campaigns[0].combat.turn=1;
  state.campaigns[0].combat.dmOverride=true;
  store.write(state);
  assert.equal((await move(5.5,6.5)).status,403);
  assert.equal(point(store.read().campaigns[0],'Scout').x,5.5);
});

test('Turn changes refresh the acting creature, tick timed effects and areas, and can be undone after serialization',()=>{
  let c=fixture();
  const a=hero(c);
  a.spentAction=a.spentReaction=a.spentBonus=true;
  a.boss={legendary:2,maxLegendary:2,resistances:1,maxResistances:1,lair:'Thunder',lairRound:0,phases:[]};
  spendBoss(c.combat,a,'legendary');spendBoss(c.combat,a,'resistances');spendBoss(c.combat,a,'lair');
  assert.throws(()=>spendBoss(c.combat,a,'lair'));
  addCondition(c.combat,a,'Restrained',1);addCondition(c.combat,a,'Prone',0);
  floor(c).areas=[marker('one',true),{...marker('two',false),until:null}];
  edit(c,c=>advance(c.combat,1));
  assert(hero(c).spentReaction);
  edit(c,c=>advance(c.combat,1));
  assert.deepEqual(hero(c).conditions,['Prone']);
  assert.equal(hero(c).spentAction,undefined);
  assert.equal(hero(c).boss.legendary,2);
  assert.equal(hero(c).boss.resistances,0);
  assert.equal(floor(c).areas.length,1);
  c=JSON.parse(JSON.stringify(c));
  edit(c,c=>undoBattle(c,undoEvent(c).id));
  assert.equal(c.combat.round,1);
  assert.equal(c.combat.turn,1);
  assert.equal(hero(c).boss.legendary,1);
  assert.equal(floor(c).areas.length,2);
  assert.deepEqual(hero(c).conditions,['Restrained','Prone']);
  hero(c).hp=3;
  assert.throws(()=>undoBattle(c,undoEvent(c).id),/elsewhere/);
});

test('Damage prompts concentration once per hit, with temporary HP and no stale saves on unconsciousness',()=>{
  const c=fixture(),a=hero(c);
  a.focus='Storm';a.temporary=30;
  adjustHealth(a,-24);adjustHealth(a,-6);
  assert.equal(a.hp,30);
  assert.deepEqual(a.focusChecks.map(x=>x.dc),[12,10]);
  resolveFocus(a,true);
  assert.equal(a.focusChecks.length,1);
  resolveFocus(a,false);
  assert.equal(a.focus,'');assert.equal(a.focusChecks,undefined);
  a.focus='Bless';adjustHealth(a,-40);assert.equal(a.focus,'');assert.equal(a.focusChecks,undefined);
});

test('Reserve triggers stay concealed, release preserves current turn, and hidden area metadata stays with the DM',()=>{
  const c=fixture(), b=c.combat, enemy=b.combatants[1];
  floor(c).areas=[marker('zone',true),marker('secret',false)];
  const r=queueReserve(b,enemy,{trigger:'hp',target:hero(c).id,hp:15,cue:'PRIVATE'});
  removeFighter(b,enemy.id);
  assert.equal(reserveReady(b,r),false);
  const view=()=>projectInterior(c,'peak','hall',{characterId:'Scout'});
  assert.doesNotMatch(JSON.stringify(view()),/Guard|Scout-turn|PRIVATE|Private name|secret|until/);
  assert.equal(floor(view()).areas.length,1);
  adjustHealth(hero(c),-16);
  assert.equal(reserveReady(b,r),true);
  releaseReserve(b,r.id,upsertFighter);
  assert.equal(b.combatants[b.turn].entryId,'Scout');
  assert.match(JSON.stringify(view()),/Guard/);
  Object.assign(b.combatants[1],{concealed:true,maskToken:true});
  assert.doesNotMatch(JSON.stringify(view()),/Guard/);
  assert.equal(reserveReady(b,{trigger:'round',round:2}),false);
  b.round=2;
  assert.equal(reserveReady(b,{trigger:'round',round:2}),true);
  validateBattle(c);
});

test('Presets restore selected positions, carried light, lamp state and day cycle without replacing terrain or records',()=>{
  const c=fixture(), level=floor(c), scout=point(c,'Scout');
  level.objects.push({id:'lamp',kind:'prop',asset:'lantern',x:3,y:3,w:1,h:1,angle:0,unlit:true});
  level.areas=[marker('timed',true)];
  level.exploration={mode:'party',radius:8,movement:'free',nightSight:true};
  scout.lightRadius=4;c.night=true;
  const p=savePreset(c,'Defend the bridge','peak','hall');
  scout.x=4.5;delete scout.lightRadius;level.objects.at(-1).unlit=false;c.night=false;
  level.exploration.nightSight=false;level.objects[0].note='Changed later';hero(c).hp=1;
  edit(c,c=>loadPreset(c,p.id));
  assert.equal(scout.x,8.5);assert.equal(scout.lightRadius,4);assert(level.objects.at(-1).unlit);
  assert.equal(level.exploration.nightSight,true);assert(c.night);assert.equal(hero(c).hp,30);
  assert.equal(level.objects[0].note,'Changed later');
  assert.notEqual(c.combat.encounterId,'first');
  assert.equal(level.areas.length,1);
  edit(c,c=>undoBattle(c,undoEvent(c).id));
  assert.equal(scout.x,4.5);assert.equal(hero(c).hp,1);assert.equal(c.night,false);
  assert.equal(scout.lightRadius,undefined);
  level.objects.pop();assert.throws(()=>loadPreset(c,p.id),/missing/);
});

test('Cover respects open doors, rotated furniture, explicit ratings, destroyed barriers and climbable terrain',()=>{
  const c=fixture(), level=floor(c), start=point(c,'Scout'), end=point(c,'Guard');
  const cover=()=>estimateCover(level.objects,start,end).cover;
  assert.equal(cover(),'total');
  level.objects.find(o=>o.kind==='door').doorState='open';assert.equal(cover(),'none');
  const table={id:'desk',kind:'prop',asset:'desk',x:10,y:7.5,w:2,h:1,angle:90};
  level.objects.push(table);assert.equal(cover(),'half');table.cover='three-quarters';assert.equal(cover(),'three-quarters');
  table.durability={hp:0,max:10};assert.equal(cover(),'none');
  const cliff={kind:'floor',style:'stone',x:9.5,y:7.5,w:1,h:1,angle:0,structure:'cliff',elevation:15};
  level.objects.push(cliff);
  const route=()=>walkRange(c.interiors[0],level,start,5);
  assert.equal(route().at(9.5,7.5),undefined);
  cliff.structure='stairs';assert.equal(route().at(9.5,7.5).cost,5);
});

test('Group saves stay character-scoped, require explicit approval, reject reuse and reverse the linked effect only',()=>{
  const c=fixture();
  const [first,second]=createRollGroup(c,['Scout','Guide','Scout'],{kind:'save',arg:'dexterity',dc:16,
    plan:{damage:15,condition:'Blinded',rounds:2,onPass:'half'}});
  recordRoll(c,first,13,'Discord bot','999');
  assert.deepEqual(rollGroups(c.rolls)[0].waiting,['Guide the Brave']);
  // A random UUID can contain "16" or "999". Check the exact public fields instead.
  assert.deepEqual(playerRolls(c,{characterId:'Scout'}),[
    {id:first,kind:'save',command:'!save dexterity',prompt:'',status:'Submitted',total:13},
  ]);
  assert.throws(()=>applyRollEffect(c,first,{damage:5}));
  reviewRoll(c,first,'Accepted');
  assert.equal(hero(c).hp,30);
  edit(c,c=>applyRollEffect(c,first,proposedEffect(c.rolls.find(r=>r.id===first))));
  assert.equal(hero(c).hp,15);assert.equal(hero(c).timed[0].until,3);
  assert.throws(()=>applyRollEffect(c,first,{damage:5}));
  recordRoll(c,second,16);reviewRoll(c,second,'Accepted');
  assert.deepEqual(proposedEffect(c.rolls[0]),{damage:7,condition:'',rounds:2});
  edit(c,c=>undoBattle(c,undoEvent(c).id));
  assert.equal(hero(c).hp,30);assert.equal(hero(c).conditions.length,0);
  assert.equal(c.rolls[0].status,'Accepted');assert.equal(c.rolls[1].applied,false);
  c.combat.encounterId='other';
  assert.throws(()=>applyRollEffect(c,first,{damage:5}),/encounter/);
  c.rolls[0].plan.damage=-1;assert.throws(()=>validateRolls(c));
});

test('Readiness responds to multiclass levels, active HP, exhaustion and remaining abilities',()=>{
  const c=fixture(), full=partyBudget(c);
  assert.equal(full.members[0].level,5);
  assert(partyBudget(c,10).target<full.target);
  hero(c).exhaustion=2;assert(partyBudget(c).target<full.target);
  hero(c).hp=0;assert.equal(partyBudget(c).members[0].xp,0);
});

test('Validation rejects malformed counters, flags, area metadata, forged undo targets and invalid presets',()=>{
  const c=fixture();edit(c,c=>adjustHealth(hero(c),-2));
  for (const bad of [d=>d.combat.strictTurn='yes',d=>hero(d).spentReaction=1,d=>floor(d).areas=[{...marker('x',true),until:-1}],
    d=>d.battleLog[0].patches[0].field='entries',d=>d.battlePresets=[{id:'xx',combat:{}}]]) {
    const broken=structuredClone(c);bad(broken);assert.throws(()=>validateBattle(broken));
  }
});
