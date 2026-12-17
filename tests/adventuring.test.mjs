import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign } from '../public/shared.mjs';
import { playerView } from '../lib/players.mjs';
import { adjustHealth, activeActor, keepResources, restParty, validateResources } from '../public/adventure.mjs';
import { upsertFighter, advance } from '../public/combat.mjs';
import { mergeLibrary } from '../public/store.mjs';
import { sceneMood, soundscapes, validateAtmosphere } from '../public/ambience-state.mjs';
import { samples } from '../public/sound-bed.mjs';
import { playerAtlas } from '../public/exploration.mjs';
import { covered, validTemplate } from '../public/interiors/tactics.mjs';
import { setWeather, addMemory } from '../public/world-clock.mjs';
import { directPrompt, proposal, mapProposal } from '../public/assistant.mjs';
import { exploreFixture } from './explore-fixture.mjs';
import { walkRange, walkAllowance, chargeStep, replaySteps } from '../public/interiors/march.mjs';

const actor=(entryId,initiative=10)=>({entryId,id:entryId+'-1',hp:12,maxHp:20,ac:13,initiative,name:'SECRET alias',conditions:['SECRET']});
function setup(){
  const {plan,entries}=exploreFixture(), c=createCampaign('Road','Highlands');
  c.interiors=[plan];c.entries=entries;
  c.combat.combatants=[actor('Scout'),actor('Guard',8)];
  return c;
}
const player=c=>playerView(c,{name:'A',id:'a',characterId:'Scout'},{scene:{type:'floor',bid:'peak',fid:'hall'},combat:true});

test('Personal floor visibility gates initiative with no hidden stats, aliases or labels',()=>{
  const c=setup(),floor=c.interiors[0].floors[0];
  assert.equal(player(c).combat.order.length,2);
  floor.exploration={mode:'individual',movement:'dm',radius:8};
  assert.deepEqual(player(c).combat.order,[{name:'Scout the Brave',active:true,mine:true}]);
  assert.doesNotMatch(JSON.stringify(player(c)),/SECRET|"maxHp":37|"ac":24/);
  floor.objects.find(o=>o.kind==='door').doorState='open';
  assert.equal(player(c).combat.order.length,2);
  c.combat.combatants[1].concealed=true;
  assert.equal(player(c).combat.order.length,1);
  c.combat.combatants[0].concealed=true;
  assert.equal(player(c).combat,null);
  assert.equal(player(c).resources,null);
  c.combat.combatants[0].concealed=false;
  c.interiors=[];
  assert.equal(player(c).combat,null);
  assert.equal(player(c).resources,null);
});
test('Duplicate turns are blocked, legacy duplicates use the active turn, and resources survive combat',()=>{
  const c=setup(), pc=c.combat.combatants[0];
  const duplicate={...pc,id:'other',hp:5};
  assert.throws(()=>upsertFighter(c.combat,duplicate),/already/);
  c.combat.combatants.push(duplicate);c.combat.turn=2;
  assert.equal(activeActor(c.combat,'Scout'),duplicate);
  assert.equal(player(c).combat.own.hp,5);
  Object.assign(duplicate,{temporary:6,focus:'Shield',exhaustion:2});
  adjustHealth(duplicate,-8); assert.equal(duplicate.hp,3);
  assert.equal(duplicate.temporary,0);
  adjustHealth(duplicate,-10);assert.equal(duplicate.focus,'');
  duplicate.failure=1; adjustHealth(duplicate,2);assert.equal(duplicate.failure,0);
  keepResources(c,pc);keepResources(c,duplicate);
  c.combat.combatants=[];c.combat.turn=0;
  assert.equal(player(c).resources.hp,2);
  restParty(c,'long');assert.equal(player(c).resources.exhaustion,1);
  assert.throws(()=>validateResources({failure:4}));
  assert.throws(()=>validateResources({temporary:-3}));
});
test('Independent floor edits, HP edits and turn changes merge, conflicting floor edits do not',()=>{
  const base={campaigns:[setup()],revision:3}, a=structuredClone(base), b=structuredClone(base);
  const local=a.campaigns[0],remote=b.campaigns[0];
  local.interiors[0].floors[0].name='Sun';remote.interiors[0].floors[1].name='Moon';
  adjustHealth(local.combat.combatants[0],-2);advance(remote.combat,1);
  const merged=mergeLibrary(base,a,b).campaigns[0];
  assert.deepEqual(merged.interiors[0].floors.map(f=>f.name),['Sun','Moon']);
  assert.equal(merged.combat.turn,1);assert.equal(merged.combat.combatants[0].hp,10);
  remote.interiors[0].floors[0].name='Rain';
  assert.throws(()=>mergeLibrary(base,a,b),/Concurrent/);
});
test('Templates honor diameter, facing, width and map bounds',()=>{
  const t={type:'circle',x:10,y:15,endX:10,endY:20,size:6};
  assert(validTemplate(t));assert(!validTemplate({...t,size:NaN}));assert(!validTemplate({...t,endY:-5}));
  assert(covered(t,{x:10,y:18}));assert(!covered(t,{x:10,y:19}));
  assert(covered({...t,type:'cube'},{x:13,y:18}));
  assert(covered({...t,type:'cone'},{x:12,y:20}));
  assert(!covered({...t,type:'cone'},{x:10,y:13}));
  assert(!covered({...t,type:'line'},{x:11,y:20}));
  assert(covered({...t,type:'line'},{x:10,y:21}));
});
test('Movement budgets respect a closed door, rough surfaces, overlay paths and new rounds',()=>{
  const c=setup(),plan=c.interiors[0],level=plan.floors[0],token=level.objects.find(o=>o.entryId==='Scout');
  const guard=level.objects.find(o=>o.entryId==='Guard');
  const route=()=>walkRange(plan,level,token,30);
  assert(!route().at(guard.x,guard.y));
  level.objects.find(o=>o.kind==='door').doorState='open';
  assert.equal(route().at(guard.x,guard.y).cost,20);
  level.objects.unshift({kind:'floor',x:10,y:7,angle:0,w:20,h:14,style:'swamp',layer:'ground'});
  const tile=level.objects.find(o=>o.id==='full-layout');
  assert.equal(route().at(guard.x,guard.y).cost,20);
  level.objects.splice(level.objects.indexOf(tile),1);
  assert(!route().at(guard.x,guard.y));
  assert.equal(route().at(9.5,7.5).cost,10);
  assert.equal(walkRange(plan,level,token,30,false).at(guard.x,guard.y).cost,20);
  const end={...token,x:token.x+2};
  const undo=chargeStep(c.combat,level.objects,[end]);
  const pc=c.combat.combatants[0], who={speed:'35 ft.'};
  assert.equal(walkAllowance(pc,who,1).left,15);
  const redo=replaySteps(c.combat,undo);
  assert.equal(walkAllowance(pc,who,1).left,35);
  replaySteps(c.combat,redo);
  assert.equal(walkAllowance(pc,who,1).left,15);
  c.combat.round++;
  assert.equal(replaySteps(c.combat,undo),undefined);
  assert.equal(walkAllowance(pc,who,2).left,35);
});
test('Only public clock and active card cross both map boundaries, all ambient tracks are finite',()=>{
  const c=setup();
  assert.equal(sceneMood(c),undefined);
  setWeather(c,'Snow');addMemory(c,'Guard','SECRET history',-4);
  c.atmosphere={effects:true,sound:'birds',cue:{id:'outdoors',art:2,title:'Arrival',body:'Hello',secret:'NEVER'}};
  validateAtmosphere(c);
  const mood=player(c).scene.mood;
  assert.deepEqual(playerAtlas(c,'main').mood,mood);
  assert.equal(mood.weather,'Snow');assert.equal(mood.cue.title,'Arrival');
  assert.doesNotMatch(JSON.stringify(mood),/SECRET|NEVER|history|Guard/);
  c.atmosphere.cue.art=9;assert.throws(()=>validateAtmosphere(c));
  for (const track of Object.keys(soundscapes).filter(s=>s!=='quiet')){
    const b=samples(track);
    assert(b.length<=400000 && b.every(n=>Number.isFinite(n)&&Math.abs(n)<1) && b.some(n=>Math.abs(n)>.01),track);
  }
});
test('Only DM prompts use memories and private events. AI replies only fill private fields in a fresh draft',()=>{
  const c=setup();addMemory(c,'Guard','Followed by owls',-12);
  const prompt=safe=>directPrompt(c,{focus:'Guard',question:'What happens?',safe});
  assert.match(prompt(false),/Followed by owls/);
  assert.doesNotMatch(prompt(true),/Followed by owls|SECRET|politics|maxHp|clock|encounter/);
  const answer=JSON.stringify({name:'Owl',id:'Guard',visible:true,notes:'Private',objectives:['One',null],portrait:'/bad'});
  assert.deepEqual(proposal(answer,'quest'),{type:'quest',visible:false,name:'Owl',notes:'Private',summary:'',secret:'',objectives:[{text:'One',done:false}]});
  assert.equal(proposal('Plain response','npc').notes,'Plain response');
  const plan={name:'Light',seed:'Day',kind:'town',theme:'river',density:'sparse',size:'small',notes:'Private',staff:true,locationId:'Guard',fog:false};
  const drafted=mapProposal(JSON.stringify(plan));
  assert.equal(drafted.locationId,'');assert.equal(drafted.staff,false);assert.equal(drafted.fog,true);
  assert.equal(drafted.brief,'Private');
  assert.equal(mapProposal(JSON.stringify({...plan,levels:20})),null);
});
