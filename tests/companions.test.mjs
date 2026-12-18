import assert from 'node:assert/strict';
import test from 'node:test';
import {profiles,index} from '../public/bestiary-library.mjs';
import {blankDraft,setRules,addClass,suggest,draftFrom} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {creatureIndex,availableCreatures,companionStats,creatureRolls,profileOf,createCard,shapeAvailability} from '../public/companion-profiles.mjs';
import {shapeState,formChoices} from '../public/companion-rules.mjs';
import {summonedProfiles} from '../public/companion-summons.mjs';
import {changeCompanion,companionCatalog} from '../lib/sheet-companions.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {recoverSheet} from '../public/rest-rules.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {guestModule} from '../lib/guest-assets.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {tableServer} from './table-fixture.mjs';

const book=creatureIndex(profiles);
function build(n='Druid',level=6,path='Circle of the Moon',edition=2024){
  const b=blankDraft();b.name='Marin';setRules(b,String(edition));
  const c=addClass(b,n,level);if(path)c.subclass=path;suggest(b);
  assert.ok(!builderError(b),builderError(b));
  const pc=projectBuild(b);
  pc.id='a';pc.type='character';pc.resources={hp:pc.maxHp};
  return pc;
}
const current=s=>s.details.companions?.[0];
function save(s,p,kind,name=p.name){
  const card=createCard(s,p,kind,name);delete card.formMode;
  return {action:'companion',op:'save',row:-1,value:card};
}
const change=(s,command,c={})=>changeCompanion(c,s,{row:0,...command},true);
test('All catalog and summoned cards fit the private sheet schema and reproduce their source',()=>{
  const s=build(),rows=availableCreatures(book,s,{kind:'Companion'});
  assert.ok(rows.length>765);
  for(const p of [...rows,...[2,3,4,5,6,7,8,9].flatMap(level=>summonedProfiles(s,level))]){
    const card=createCard(s,p,'Companion');
    assert.ok(!detailError({companions:[card]}),p.key);
    const found=profileOf(book,s,card);assert.equal(found?.key,p.key);
    assert.deepEqual(found.scores,p.scores);assert.equal(found.ac,p.ac);assert.equal(found.maxHp,p.maxHp);
    const stats=companionStats(s,p,'Companion');
    for(const [,entries] of p.features)for(const [,desc] of entries)creatureRolls(desc,stats);
  }
  for(const malformed of [{name:3},{name:{}},{name:'Flare',ref:1},{name:'Flare',active:'form'},
    {name:'Flare',maxHp:'0'},{name:'x',profileKey:'../secret'}])assert.ok(detailError({companions:[malformed]}));
  const repeated={name:'N',ref:'local-1'};
  assert.ok(detailError({companions:[repeated,repeated]}));
});
test('Familiar, beast training and movement filters respect class, pact, edition and level',()=>{
  const s=build('Druid',6,'Circle of the Moon',2014);
  const known=kind=>availableCreatures(book,s,{kind,year:'2014'});
  const forms=known('Wild Shape');
  assert.ok(forms.length>35);
  assert.ok(forms.every(p=>p.cr<=2&&!p.movement.includes('fly')&&!p.summon));
  assert.ok(forms.some(p=>p.name==='Giant Octopus'));
  assert.ok(!formChoices({name:'Druid',level:2,edition:2014}).includes('Frog'));
  assert.ok(formChoices({name:'Druid',level:2}).includes('Frog'));
  assert.ok(known('Familiar').some(p=>p.name==='Owl'));
  assert.ok(!known('Familiar').some(p=>p.name==='Imp'));
  s.details.features.push({name:'Pact of the Chain'});
  assert.ok(known('Familiar').some(p=>p.name==='Imp'));
  assert.ok(availableCreatures(book,s,{kind:'Familiar',year:'2024',query:'sphinx'}).length);
  assert.equal(availableCreatures(book,s,{kind:'Mount',move:'fly',query:'Steed',slot:4}).length,3);
  assert.equal(availableCreatures(book,s,{kind:'Mount',move:'fly',query:'Steed',slot:3}).length,0);
});
test('Ranger beasts, attack modifiers, spell levels and familiar restrictions are calculated for the owner',()=>{
  const s=build('Ranger',8,'Beast Master',2014),wolf=index.get('wolf');
  const stats=companionStats(s,wolf,'Beast Companion');
  assert.equal(stats.ac,16);assert.equal(stats.maxHp,32);assert.equal(stats.trained.stealth,7);
  const bite=wolf.features.find(([k])=>k==='Actions')[1][0][1];
  assert.deepEqual(creatureRolls(bite,stats),{hit:7,dice:['2d4+5']});
  assert.deepEqual(creatureRolls(bite,companionStats(s,wolf,'Familiar')),{});
  const primal=build('Ranger',10,'Beast Master');
  const sky=summonedProfiles(primal).find(p=>p.name==='Beast of the Sky');
  assert.equal(sky.maxHp,44);assert.equal(sky.ac,13+Math.floor((primal.scores[4]-10)/2));
  assert.equal(companionStats(primal,sky,'Beast Companion').saves[1],3+primal.proficiency);
  const spider=summonedProfiles(s,6).find(p=>p.name==='Giant Insect · Spider');
  assert.equal(spider.maxHp,50);
  assert.equal(spider.ac,17);
  assert.equal(creatureRolls(spider.features.find(([k])=>k==='Actions')[1][2][1],stats).hit,s.details.spellAttack+3);
  assert.equal(summonedProfiles(s,9).find(p=>p.name==='Draconic Spirit').maxHp,90);
});
test('Revised Moon Druid learns a form, spends a use, keeps better temp HP and restores on rest',()=>{
  const s=build(),p=index.get('srd24-wolf');
  change(s,save(s,p,'Wild Shape'));
  const opts=op=>change(s,{op});
  opts('assume');
  const state=shapeState(s);
  assert.equal(s.resources.temporary,18);assert.equal(state.counter.uses,1);
  assert.deepEqual(s.build.picks['Druid.forms'],['Wolf']);assert.ok(!builderError(draftFrom(s),s),builderError(draftFrom(s),s));
  assert.equal(state.active.formMode,'temporary');assert.equal(+state.active.armor,Math.max(12,13+Math.floor((s.scores[4]-10)/2)));
  assert.throws(()=>opts('assume'),/Leave/);
  assert.throws(()=>opts('remove'),/Leave/);
  assert.throws(()=>change(s,{op:'damage',value:2}),/character sheet/);
  opts('dismiss');s.resources.temporary=40;opts('assume');assert.equal(s.resources.temporary,40);
  recoverSheet(s,true);assert.equal(shapeState(s).active,undefined);assert.equal(shapeState(s).counter.uses,0);
  assert.match(shapeAvailability(s,index.get('srd24-giant-eagle')).error,/level/);
  assert.match(shapeAvailability(s,index.get('srd24-lich')).error,/level/);
});
test('Earlier Wild Shape carries excess damage over, spends both uses for an elemental and respects unlimited forms',()=>{
  const s=build('Druid',10,'Circle of the Moon',2014);
  change(s,save(s,index.get('earth-elemental'),'Wild Shape'));
  const old=s.resources.hp;
  change(s,{op:'assume'});
  assert.equal(shapeState(s).counter.uses,2);
  assert.equal(current(s).formMode,'beast');
  change(s,{op:'damage',value:5});assert.equal(+current(s).hp,+current(s).maxHp-5);
  change(s,{op:'heal',value:2});assert.equal(+current(s).hp,+current(s).maxHp-3);
  change(s,{op:'damage',value:Number(current(s).hp)+4});
  assert.equal(s.resources.hp,old-4);assert.equal(current(s).hp,'0');assert.ok(!current(s).active);
  assert.throws(()=>change(s,{op:'assume'}),/Not enough/);
  recoverSheet(s,false);change(s,{op:'assume'});
  assert.equal(current(s).hp,current(s).maxHp);
  const arch=build('Druid',20,'Circle of the Moon',2014);
  change(arch,save(arch,index.get('wolf'),'Wild Shape'));change(arch,{op:'assume'});
  assert.equal(shapeState(arch).left,Infinity);
});
test('Linked creatures keep IDs across a rename, refresh remaining stats and retain local notes and custom cards',()=>{
  const source=paladin();
  source.creatures=[{id:8801,customName:'Arrow',creatureGroup:{name:'Familiar'},removedHitPoints:2,notes:'First',
    definition:{name:'Owl',armorClass:11,averageHitPoints:9,isLegacy:false,size:{name:'Tiny'},speed:40}}];
  const sync=s=>mergeBeyond(s,mapBeyondCharacter(source),'701').next;
  let s=sync({});assert.equal(current(s).hp,'7');assert.equal(current(s).maxHp,'9');
  assert.equal(current(s).ref,'beyond-8801');assert.equal(current(s).size,'Tiny');assert.equal(current(s).speed,'40 ft.');
  current(s).notes='Local note';source.creatures[0].customName='Snow';source.creatures[0].removedHitPoints=3;
  change(s,save(s,index.get('srd24-wolf'),'Pet','Scout'));
  s=sync(s);
  assert.equal(s.details.companions.length,2);
  const linked=s.details.companions.find(c=>c.ref==='beyond-8801');
  assert.equal(linked.notes,'Local note');assert.equal(linked.name,'Snow');assert.equal(linked.hp,'6');
  assert.equal(s.details.companions.find(c=>c.name==='Scout').kind,'Pet');
});
test('Player reference access, reassignment, stale damage, custom input and DM-only profiles are checked by the host',async t=>{
  const table=await tableServer();t.after(table.close);
  const state=table.store.read(),pc=state.campaigns[0].entries[0];Object.assign(pc,build());
  table.store.write(state);await table.start({scene:null,combat:false,discord:''});
  const player=await table.joinSeat(await table.invite('Alice','a'));
  const other=await table.joinSeat(await table.invite('Bryn','b'));
  const path='/api/sheet/companions',post=(body,as=player)=>table.guest('/api/sheet/play',body,as.cookie);
  const request=async action=>{
    const v=(await table.guest('/api/table',null,player.cookie)).data;
    return {characterId:'a',...action,expected:sheetExpected(v.sheet,action,null)};
  };
  const id={characterId:'a'};
  assert.ok([401,403].includes((await table.guest(path,id)).status));
  assert.equal((await table.guest(path,id,other.cookie)).status,403);
  const found=await table.guest(path,id,player.cookie);
  assert.equal(found.status,200);assert.ok(found.data.length>170);assert.ok(found.data.some(p=>p.name==='Owl'));
  assert.ok(!found.data.some(p=>p.name==='Lich'||p.name==='Snarl'||p.name==='Old Croaker'));
  assert.doesNotMatch(found.raw,/PRIVATE LORE|Secret Ruler|GM ONLY|PRIVATE ALIAS/);
  const dm=companionCatalog(state,{...id,campaignId:state.campaigns[0].id});
  assert.ok(dm.some(p=>p.name==='Lich'));assert.doesNotMatch(JSON.stringify(dm),/PRIVATE LORE|Secret Ruler/);
  for(const file of ['bestiary-revised','bestiary-adventures','bestiary-library']){
    assert.equal(guestModule('/'+file+'.mjs'),null);
    assert.equal((await table.guest('/'+file+'.mjs',null,player.cookie)).status,403);
  }
  const pick=save(pc,index.get('srd24-wolf'),'Pet');
  const forged=structuredClone(pick);forged.value.active='form';
  assert.equal((await post(await request(forged))).status,400);
  assert.equal((await post(await request(save(pc,index.get('srd24-lich'),'Pet')))).status,400);
  const add=await request(pick);
  assert.equal((await post(add,other)).status,403);assert.equal((await post(add)).status,200);
  assert.equal((await post(add)).status,409);
  const damage=await request({action:'companion',row:0,op:'damage',value:5});
  assert.equal((await post(damage)).status,200);
  assert.equal((await post(damage)).status,409);
  assert.equal(current(table.store.read().campaigns[0].entries[0]).hp,'6');
});

import {applySheetAction} from '../public/hero-actions.mjs';
import {adjustHealth} from '../public/adventure.mjs';
import {actorSheet,displayHealth} from '../public/form-health.mjs';
import {recordBattle,undoBattle,validateBattle} from '../public/battle.mjs';
function transformed(year=2014,level=10,profile='earth-elemental'){
  const s=build('Druid',level,'Circle of the Moon',year);
  change(s,save(s,index.get(profile),'Wild Shape'));
  change(s,{op:'assume'});
  const actor={id:'fighter',entryId:s.id,name:s.name,hp:s.maxHp-3,maxHp:s.maxHp,
    temporary:s.resources.temporary||0,ac:s.ac,conditions:[],initiative:6};
  const c={id:'table',entries:[s],combat:{round:1,turn:0,combatants:[actor]}};
  return {s,actor,c,card:current(s),hit:amount=>applySheetAction(c,s,{action:'damage',amount})};
}
test('Sheet and creature-card actions share HP, temporary absorption, one concentration check and excess damage',()=>{
  const {s,c,card,actor,hit}=transformed();
  const druid=actor.hp,form=+card.hp;
  assert.equal(displayHealth(c,actor).hp,form);
  assert.equal(displayHealth(c,actor).ac,+card.armor);
  assert.equal(actorSheet(c,{...actor}),undefined);
  actor.ac+=3;
  assert.equal(displayHealth(c,actor).ac,actor.ac);
  actor.temporary=15;actor.focus='Pass without Trace';
  hit(32);
  assert.equal(actor.temporary,0);assert.equal(+card.hp,form-17);assert.equal(actor.hp,druid);
  assert.deepEqual(actor.focusChecks,[{damage:32,dc:16}]);
  change(s,{op:'heal',value:4},c);
  assert.equal(+card.hp,form-13);
  applySheetAction(c,s,{action:'heal',amount:3});
  assert.equal(+card.hp,form-10);
  const old=sheetExpected(s,{action:'damage'},actor);
  const exact=sheetExpected(s,{action:'setHp'},actor);
  applySheetAction(c,s,{action:'setHp',value:25});
  assert.equal(card.hp,'25');assert.equal(actor.hp,druid);assert.equal(actor.focusChecks.length,1);
  assert.equal(sheetExpected(s,{action:'damage'},actor),old);
  assert.notEqual(sheetExpected(s,{action:'setHp'},actor),exact);
  change(s,{op:'damage',value:31},c);
  assert.deepEqual(actor.focusChecks[1],{damage:31,dc:15});
  assert.equal(actor.hp,druid-6);assert.equal(s.resources.hp,druid-6);assert.ok(!card.active);
  assert.notEqual(sheetExpected(s,{action:'damage'},actor),old);
  assert.equal(displayHealth(c,actor).hp,druid-6);
  assert.throws(()=>change(s,{op:'heal',value:3},c),/Take this form/);
});
test('Combat Undo restores only form health, including a broken transformation, and refuses a different creature',()=>{
  const {c,actor,s,card,hit}=transformed(),hp=card.hp,druid=actor.hp;
  const before=structuredClone(c);
  adjustHealth(actor,-8,actorSheet(c,actor));recordBattle(before,c);
  validateBattle(c);
  assert.match(c.battleLog[0].label,/Wild Shape HP/);
  assert.equal(c.battleLog[0].patches.length,1);
  const second=structuredClone(c);
  hit(+card.hp+1);recordBattle(second,c);
  assert.ok(!card.active);assert.equal(actor.hp,druid-1);
  validateBattle(c);
  card.notes='Keep this';card.name='Blue hill';
  const after=structuredClone(c);
  current(after.entries[0]).profileKey='wolf';
  assert.throws(()=>undoBattle(after,after.battleLog[0].id),/changed/);
  undoBattle(c,c.battleLog[0].id);
  assert.equal(card.active,'form');assert.equal(+card.hp,+hp-8);
  assert.equal(c.combat.combatants[0].hp,druid);
  undoBattle(c,c.battleLog[1].id);
  assert.equal(card.hp,hp);assert.equal(current(s).name,'Blue hill');assert.equal(card.notes,'Keep this');
});
test('Earlier and revised HP diverge, manual zero leaves the earlier form, and going down ends the revised form',()=>{
  const older=transformed();
  older.s.resources.hp=20;
  const old=older.s;
  applySheetAction({},old,{action:'damage',amount:3});
  assert.equal(old.resources.hp,20);assert.equal(+older.card.hp,+older.card.maxHp-3);
  applySheetAction({},old,{action:'setHp',value:0});
  assert.ok(!older.card.active);assert.equal(old.resources.hp,20);
  const {actor,hit,card,c}=transformed(2024,6,'srd24-wolf'),hero=actor.hp;
  assert.equal(actor.temporary,18);hit(20);
  assert.equal(actor.hp,hero-2);assert.equal(card.active,'form');assert.equal(displayHealth(c,actor).hp,actor.hp);
  hit(hero);assert.equal(actor.hp,0);assert.ok(!card.active);
});
test('Live player actions respect the current form, absolute limits, stale reversion and actor privacy',async t=>{
  const table=await tableServer();t.after(table.close);
  const {actor,s}=transformed(),state=table.store.read(),c=state.campaigns[0];
  Object.assign(c.entries[0],s);c.combat.combatants.push(actor);
  table.store.write(state);await table.start({scene:null,combat:true,discord:''});
  const player=await table.joinSeat(await table.invite('Alice','a'));
  const post=body=>table.guest('/api/sheet/play',body,player.cookie);
  const request=async action=>{
    const v=(await table.guest('/api/table',null,player.cookie)).data;
    const visible=v.combat?.own?{...v.resources,...v.combat.own}:undefined;
    return {characterId:'a',...action,expected:sheetExpected(v.sheet,action,visible)};
  };
  const sheet=()=>table.store.read().campaigns[0].entries[0];
  const set=async value=>post(await request({action:'setHp',value}));
  assert.ok(+current(s).maxHp>s.maxHp);
  assert.equal((await set(+current(s).maxHp+1)).status,400);
  assert.equal((await set(s.maxHp+1)).status,200);
  assert.equal(+current(sheet()).hp,s.maxHp+1);
  const late=await request({action:'heal',amount:2});
  assert.equal((await set(0)).status,200);
  assert.equal((await post(late)).status,409);
  const active=table.store.read(),a=active.campaigns[0];
  a.combat.combatants[1].concealed=true;Object.assign(a.entries[0],s);table.store.write(active);
  for(const action of [{action:'damage',amount:2},{action:'companion',op:'heal',row:0,value:1},{action:'companion',op:'damage',row:0,value:1}]){
    assert.equal((await post(await request(action))).status,403);
  }
  assert.equal(current(sheet()).hp,current(s).hp);
});

import {formView} from '../public/companion-profiles.mjs';
import {walkAllowance} from '../public/interiors/march.mjs';
test('The form lends scores, senses, checks, movement and actions without replacing saved Druid data or DM limits',()=>{
  const {s,actor,card}=transformed(2014,6,'wolf'),before=structuredClone(s);
  const wolf=formView(s,book);
  assert.deepEqual(wolf.scores,[12,15,12,...s.scores.slice(3)]);
  assert.equal(wolf.speed,'40 ft.');assert.equal(wolf.initiativeBonus,2);
  assert.equal(wolf.wildShape.lines.find(a=>a.name==='Bite').hit,4);
  assert.equal(wolf.wildShape.lines.find(a=>a.name==='Bite').dice[0],'2d4+2');
  assert.equal(walkAllowance(actor,s,1).speed,40);
  actor.walkSpeed=20;assert.equal(walkAllowance(actor,s,1).speed,20);
  assert.deepEqual(s,before);
  delete card.active;assert.equal(formView(s,book),s);
  const revised=transformed(2024,6,'srd24-giant-spider');
  assert.match(formView(revised.s,book).details.senses,/darkvision/i);
});
