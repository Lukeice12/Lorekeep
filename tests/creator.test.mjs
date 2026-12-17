import test from 'node:test';
import assert from 'node:assert/strict';
import {blankDraft,addClass,removeClass,selectSpecies,selectBackground,pruneChoices,buildMark,draftFrom,suggest} from '../public/creator/draft.mjs';
import {derive,copper,buy,takePack,newItem} from '../public/creator/mechanics.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError,inspectDraft} from '../public/creator/review.mjs';
import {magicLimits,availableSpells,invocationOptions,levelOf,savantProgress} from '../public/creator/choices.mjs';
import {core,classes,xpLevels} from '../public/creator/catalog.mjs';
import {spells,spellIndex,findSpell} from '../public/creator/spells.mjs';
import {spellGuide} from '../public/creator/spell-guide.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {configError} from '../public/creator/schema.mjs';
import {castEffect} from '../public/creator/scaling.mjs';
import {rollMode,checkDetails} from '../public/check-modes.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {applySheetAction,sheetExpected} from '../public/hero-actions.mjs';
import {hitPools,slotPools,spendSlot,useDice,restSummary,recoveryOptions,recoveryPlan,recoverOptional,recoverSheet} from '../public/rest-rules.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {paladin} from './hero-custom-fixture.mjs';

function build(name,level=1,race='Human') {
  const b=blankDraft();
  b.name='Test hero';
  addClass(b,name,level);
  selectSpecies(b,race);
  suggest(b);
  return b;
}
const named=(s,k,name)=>s.details[k].find(row=>row.name===name);
const feat=(s,n)=>named(s,'features',n);
const spell=(s,n)=>named(s,'spellbook',n);
test('A quick character without a class can take its first class in Manage',()=>{
  for (const classLevel of ['',undefined,'Adventurer']) {
    const sheet={name:'Quick sheet',classLevel,maxHp:29,details:{},attacks:[{name:'Torchlight',hit:3,damage:'',range:'',notes:'',dc:null}]};
    const b=draftFrom(sheet);
    addClass(b,'Paladin',5);suggest(b);
    const next=projectBuild(b,sheet);
    assert.equal(next.classLevel,'Paladin 5');
    assert.equal(next.details.saves.wisdom.rank,1);
    assert.equal(next.details.hitDice,'5/5 d10');
    assert.equal(next.attacks.find(a=>a.name==='Torchlight').hit,3);
    assert.equal(projectBuild(draftFrom(next),next).maxHp,next.maxHp);
  }
});
test('Every built-in spell has a short play note, casting details and its own rules source',()=>{
  assert.equal(spellGuide.size,spells.length);
  assert.equal(spells.filter(s=>s.page).length,339);
  assert.equal(spells.filter(s=>s.source==='Player’s Handbook (2024)').length,52);
  for (const s of spells) {
    assert.ok(spellGuide.get(s.name)?.length>20,s.name);
    if (s.source) assert.ok(s.source.length>=3,s.name);
    else assert.ok(s.page>=107&&s.page<=175,s.name);
    assert.ok(s.time&&s.range&&s.school&&s.components&&s.duration&&s.classes.length,s.name);
    assert.equal(findSpell(s.name.replaceAll('’',"'").toLowerCase()),s);
    if (s.alias) assert.equal(findSpell(s.alias.replaceAll('’',"'")),s);
  }
});
test('Casting previews the selected slot with separate modifiers, per-hit effects, and custom dice',()=>{
  const at=(name,base,level,damage,customized=false)=>castEffect({name,level:base,meta:{managed:true,damage,customized}},level);
  assert.equal(at('Cure Wounds',1,3,'2d8+4').formula,'6d8+4');
  assert.equal(at("Melf's Acid Arrow",2,4,'4d4').formula,'6d4');
  assert.equal(at('Cloud of Daggers',2,5,'4d4').formula,'10d4');
  assert.equal(at('Armor of Agathys',1,4,'5').formula,'20');
  assert.equal(at('Thunderous Smite',1,3,'2d6').formula,'4d6');
  assert.equal(at('Fireball',3,5,'8d6').formula,'10d6');
  assert.equal(at('Divine Smite',1,2,'2d8').formula,'3d8');
  assert.equal(at('Disintegrate',6,9,'10d6+40').formula,'19d6+40');
  assert.equal(at('Scorching Ray',2,5,'2d6').formula,'2d6');
  assert.match(at('Scorching Ray',2,5,'2d6').note,/6 rays/);
  assert.equal(at('Divine Smite',1,2,'2d12+4',true).formula,'2d12+4');
});
const full=[[],[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],
  [4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],
  [4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
test('All 14 classes, levels 1–20, use the right dice, proficiency and slot table and can reopen without drift',()=>{
  assert.equal(classes.length,14);
  assert.ok(new Set(spells.map(s=>s.name)).size>=599);
  assert.equal(spellIndex.size,spells.length);
  assert(gearIndex.size>=180);
  for (const n of classes) for (let l=1;l<=20;l++) {
    const b=build(n,l),message=n+' '+l;
    assert.equal(builderError(b,{}),'',message);
    const s=projectBuild(b),d=draftFrom(s),again=projectBuild(d,s);
    assert.equal(configError(s.build),'',message);
    assert.equal(s.classLevel,message);
    assert.equal(s.proficiency,2+Math.floor((l-1)/4),message);
    assert.equal(hitPools(s)[0].max,l,message);
    assert.equal(hitPools(s)[0].sides,core[n].die,message);
    const slots=slotPools(s);
    if (n==='Warlock') {
      assert.deepEqual(slots,[{level:Math.min(5,Math.ceil(l/2)),max:l===1?1:l<=10?2:l<=16?3:4,used:0,pact:true}],message);
    } else {
      const caster=['Ranger','Paladin','Artificer'].includes(n)?Math.ceil(l/2):['Bard','Cleric','Druid','Sorcerer','Wizard'].includes(n)?l:0;
      assert.deepEqual(slots.map(s=>s.max),full[caster],message);
    }
    for (const key of ['maxHp','ac','passive','speed','initiativeBonus','proficiency','scores','attacks'])
      assert.deepEqual(s[key],again[key],message+' '+key);
    for (const key of ['features','spellbook','inventory']) {
      const refs=s.details[key].map(r=>r.meta.ref);
      assert.equal(new Set(refs).size,refs.length,message+' unique '+key);
      assert.deepEqual(again.details[key].map(r=>r.meta.ref),refs,message+' '+key);
    }
    assert.equal(s.details.features.some(x=>x.name===core[n].subclass),l>=3,message);
  }
});

test('Level changes preserve damage, spent Hit Dice, spell slots, use counts, bonus overrides and distinct granted spells',()=>{
  const b=build('Paladin',5,'Goliath');
  b.method='manual';b.base=[17,11,15,5,13,16];b.origin=[2,0,1,0,0,0];b.override[3]=6;
  b.picks['giant.power']=['Fire’s Burn (Fire Giant)'];
  b.picks['Paladin.feat4']=['Defense'];b.picks['Paladin.style']=['Great Weapon Fighting'];
  b.classes[0].masteries=['Greatsword','Javelin'];
  b.items.find(i=>i.name==='Shield').equipped=false;
  b.items.push(newItem('Greatsword',1,true));
  const s=projectBuild(b);
  assert.equal(s.maxHp,49);
  assert.equal(derive(b).health.average,47);
  assert.equal(derive(b).health.possible,65);
  assert.equal(s.scores[3],6);
  assert.equal(s.details.attacksPerAction,2);
  assert.equal(spell(s,'Zone of Truth').meta.granted,true);
  assert.equal(spell(s,'Divine Smite').meta.freeRef,feat(s,'Divine Smite · Free cast').meta.ref);
  assert.equal(feat(s,'Lay On Hands').max,25);
  assert.equal(feat(s,'Fire’s Burn (Fire Giant)').max,3);
  assert.equal(s.attacks.find(a=>a.name==='Greatsword').damage,'2d6+4');
  assert.equal(s.attacks.find(a=>a.name==='Greatsword').hit,7);
  assert(!s.attacks.some(a=>['Command','Zone of Truth','Divine Smite'].includes(a.name)));
  s.details.hitDice='3/5 d10';s.details.slots[2].used=1;
  feat(s,'Lay On Hands').uses=9;
  feat(s,'Divine Smite · Free cast').uses=1;
  const d=draftFrom(s);d.classes[0].level=6;
  const next=projectBuild(d,s);
  assert.equal(next.maxHp,58);
  assert.equal(next.details.hitDice,'4/6 d10');
  assert.equal(next.details.slots[2].used,1);
  assert.equal(next.details.saves.dexterity.bonus,3);
  assert.equal(feat(next,'Lay On Hands').max,30);
  assert.equal(feat(next,'Lay On Hands').uses,9);
  assert.equal(feat(next,'Divine Smite · Free cast').uses,1);
  recoverSheet(next,false);
  assert.equal(feat(next,'Divine Smite · Free cast').uses,1);
  recoverSheet(next,true);
  assert.equal(feat(next,'Divine Smite · Free cast').uses,0);
  assert.equal(next.details.hitDice,'6/6 d10');
});

test('XP, rolled HP, point buy, array swapping, custom origins, quotas and prerequisites use the same host checks as the preview',()=>{
  const b=build('Paladin',5);
  b.settings.advancement='xp';b.xp=xpLevels[4]-1;
  assert.match(builderError(b,{}),/requires 6500 XP/);
  b.xp++;assert.equal(builderError(b,{}),'');
  b.settings.hp='rolled';
  assert.match(builderError(b,{}),/Manage HP/);
  for(let i=2;i<=5;i++) b.hitRolls['Paladin.'+i]=7;
  assert.equal(derive(b).health.max,derive(b).health.fixed+4);
  b.hitRolls['Paladin.5']=11;assert.match(builderError(b,{}),/d10/);
  b.settings.hp='fixed';b.base[0]=b.base[1];assert.match(builderError(b,{}),/standard array/);
  b.method='points';b.base.fill(15);assert.match(builderError(b,{}),/27 points/);
  b.base=[15,8,15,8,8,15];assert.equal(builderError(b,{}),'');
  b.classes[0].spells=['Fireball'];assert.match(builderError(b,{}),/unavailable spells/);
  b.classes[0].spells=[];
  const c=addClass(b,'Wizard',1);b.xp=20000;
  assert.match(builderError(b,{}),/INT 13/);
  b.settings.multiclass=false;
  assert.equal(magicLimits(b,c).max,1);
  // 3 caster levels for Paladin 5 plus 1 Wizard level.
  assert.deepEqual(derive(b).slots,[4,3]);
  assert(!availableSpells(b,c).some(s=>s.name==='Fireball'));
  assert.equal(addClass(b,'Paladin',2),undefined);
  assert.equal(addClass(b,'Fighter',15),undefined);
  removeClass(b,1);
  selectSpecies(b,'Orchid folk');selectBackground(b,'Traveling singer');b.origin=[1,1,1,0,0,0];
  b.picks['species.traits']=['Echoing voice'];
  assert(feat(projectBuild(b),'Echoing voice'));
  b.settings.homebrew=false;
  assert.match(builderError(b,{}),/homebrew/);
});

test('Spellbooks, invocations and leveling down all enforce class access',()=>{
  const b=build('Wizard',5),c=b.classes[0];
  assert.equal(magicLimits(b,c).book,14);
  assert.equal(c.book.length,17);
  assert.equal(savantProgress(c).earned.length,3);
  assert.deepEqual(savantProgress({...c,book:['Fireball','Lightning Bolt','Magic Missile']}),{earned:['Magic Missile','Fireball'],open:[2]});
  assert.equal(savantProgress({...c,level:2}).earned.length,0);
  assert.equal(savantProgress(build('Wizard',20).classes[0]).earned.length,9);
  assert(!availableSpells(b,c).some(s=>s.name==='Eldritch Blast'));
  assert(availableSpells(b,c).some(s=>s.name==='Fireball'));
  c.book=c.book.filter(k=>k!=='Fireball');c.spells=['Fireball'];
  assert.match(builderError(b,{}),/Fireball/);
  c.book.push('Fireball');assert.equal(builderError(b,{}),'');
  c.level=1;assert(inspectDraft(b,{}).some(i=>i.block&&i.text.includes('unavailable')));
  pruneChoices(b,c);assert.equal(builderError(b,{}),'');
  assert(!c.book.includes('Fireball'));
  const w=build('Warlock',5),wc=w.classes[0];
  w.picks['Warlock.invocations']=[];
  assert(!invocationOptions(w,wc).includes('Thirsting Blade'));
  w.picks['Warlock.invocations']=['Pact of the Blade','Agonizing Blast'];
  wc.cantrips=['Eldritch Blast'];
  w.picks['Warlock.agonizing']=['Eldritch Blast'];
  assert(invocationOptions(w,wc).includes('Thirsting Blade'));
  const out=projectBuild(w);
  assert.equal(spell(out,'Eldritch Blast').meta.damage,'1d10+'+derive(w).mods[5]);
  assert(spell(out,'Eldritch Blast').meta.hit>0);
  assert.equal(levelOf(out.build,'Warlock'),5);
});

test('Ability increases account for earlier feats at the same cap',()=>{
  const b=build('Fighter',6);
  b.method='manual';b.base[0]=18-b.origin[0];
  for (const level of [4,6]) {
    const key='Fighter.feat'+level;
    b.picks[key]=['Ability Score Improvement'];
    b.picks[key+'.first']=['Strength'];b.picks[key+'.second']=['Strength'];
  }
  assert.equal(derive(b).scores[0],20);
  assert.match(builderError(b,{}),/Fighter level 6 .*cap of 20/);
  b.picks['Fighter.feat6.first']=['Constitution'];
  b.picks['Fighter.feat6.second']=['Dexterity'];
  assert.equal(builderError(b,{}),'');
});

test('Previously linked sheets can display known roll effects before reconnecting',()=>{
  const sheet={details:{features:[{name:'Giant Ancestry'},{name:'Powerful Build'}],inventory:[{name:'Chain Mail',equipped:true}]}};
  const details=checkDetails(sheet);
  assert.equal(rollMode(details,'athletics').mode,'normal');
  assert.equal(rollMode(details,'athletics').badge,'advantage');
  assert.equal(rollMode(details,'acrobatics').conditional,true);
  assert.equal(rollMode(details,'stealth').mode,'disadvantage');
  assert.equal(sheet.details.rollSources,undefined);
  sheet.details.inventory[0].equipped=false;
  assert.equal(rollMode(checkDetails(sheet),'stealth').mode,'normal');
  sheet.details.rollSources=[];
  assert.equal(rollMode(checkDetails(sheet),'athletics').badge,'normal');
});

test('Armor, encumbrance, species, manual choice and conditional advantage remain distinct',()=>{
  const b=build('Paladin',5,'Goliath'),s=projectBuild(b);
  const a=rollMode(s.details,'athletics');
  assert.equal(a.badge,'advantage');assert.equal(a.mode,'normal');assert.match(a.explanation,/Grappled/);
  assert.equal(rollMode(s.details,'stealth').mode,'disadvantage');
  const i=s.details.inventory.findIndex(r=>r.name==='Chain Mail'), item=s.details.inventory[i];
  const change=equipped=>customize(s,{action:'custom',list:'inventory',row:i,value:{...item,equipped},pin:false});
  const ac=s.ac;change(false);
  assert.equal(s.ac,12);
  assert.equal(rollMode(s.details,'stealth').mode,'normal');
  assert.equal(derive(draftFrom(s),s).ac,12);
  change(true);assert.equal(s.ac,ac);
  assert.equal(rollMode(s.details,'stealth').mode,'disadvantage');
  s.details.rollSources.push({name:'stealth',mode:'advantage',source:'A blessing'});
  assert.equal(rollMode(s.details,'stealth').mode,'normal');
  s.details.rollChoices={stealth:'advantage'};
  assert.equal(rollMode(s.details,'stealth').mode,'advantage');
  b.settings.weight='variant';b.coins.cp=30000;
  assert.equal(derive(b).penalty,20);
  b.settings.ignoreCoins=true;assert.equal(derive(b).penalty,0);
  const cash={pp:1,cp:2};
  assert.equal(buy(cash,201),true);assert.equal(copper(cash),801);
  assert.equal(buy(cash,802),false);assert.equal(copper(cash),801);
  const count=b.items.length;takePack(b,'class',0);assert.equal(b.items.length,count);
});

test('Short rest dice, mixed Pact Magic, channel uses and long-rest recovery have independent counters',()=>{
  const b=build('Paladin',5);
  addClass(b,'Warlock',3);suggest(b);
  const s=projectBuild(b);
  s.type='character';s.id='hero';s.resources={hp:1,exhaustion:2,temporary:6};
  assert.deepEqual(slotPools(s),[{level:1,max:4,used:0},{level:2,max:2,used:0},{level:2,max:2,used:0,pact:true}]);
  spendSlot(s,2,false,2);spendSlot(s,2,true,1);
  assert.equal(s.details.slots[2].used,3);
  feat(s,'Channel Divinity').uses=2;
  feat(s,'Lay On Hands').uses=10;
  const rolls=[{index:0,face:2},{index:1,face:6}];
  const rest={action:'shortRest',amount:0,rolls,autoHeal:true};
  const mark=sheetExpected(s,rest);
  const healing=useDice(s,rolls).healing;
  assert.equal(healing,8+2*derive(b).mods[2]);
  assert.throws(()=>useDice(s,[{index:1,face:9}]),/d8/);
  assert.throws(()=>useDice(s,Array(4).fill(rolls[1])),/No more dice/);
  applySheetAction({},s,rest);
  assert.notEqual(sheetExpected(s,rest),mark);
  assert.equal(s.resources.hp,1+healing);
  assert.equal(s.resources.temporary,6);
  assert.equal(s.details.hitDice,'4/5 d10, 2/3 d8');
  assert.equal(feat(s,'Channel Divinity').uses,1);
  assert.equal(feat(s,'Lay On Hands').uses,10);
  assert.equal(s.details.slots[2].used,2);
  assert.equal(s.details.pact.used,0);
  applySheetAction({},s,{...rest,rolls:[{index:1,face:4}],autoHeal:false});
  assert.equal(s.resources.hp,1+healing);
  s.details.hitDice='0/5 d10, 0/3 d8';
  assert.equal(restSummary(s,true,'half').regained,4);
  applySheetAction({},s,{action:'longRest',recovery:'half'});
  assert.equal(s.details.hitDice,'4/5 d10, 0/3 d8');
  assert.equal(s.resources.exhaustion,1);
  assert.equal(s.resources.temporary,0);
  assert.equal(s.resources.hp,s.maxHp);
  assert.equal(s.details.inspiration,true);
  assert.equal(feat(s,'Lay On Hands').uses,0);
  assert.equal(s.details.slots[2].used,0);
  applySheetAction({},s,{action:'longRest',recovery:'all'});
  assert.equal(s.details.hitDice,'5/5 d10, 3/3 d8');
});
test('Optional spell and point recovery is limited by class, usage and spent slots, with no double counting',()=>{
  const b=build('Wizard',5);
  addClass(b,'Druid',6);addClass(b,'Sorcerer',5);
  b.settings.multiclass=false;
  suggest(b);
  const s=projectBuild(b);
  for (const i of [1,2,3,6]) spendSlot(s,i,false,1);
  feat(s,'Font of Magic').uses=4;
  assert.deepEqual(recoveryOptions(s).map(r=>[r.id,r.limit]),[['arcane',3],['natural',3],['sorcery',2]]);
  assert.throws(()=>recoveryPlan(s,{arcane:{6:1}}),/spent/);
  assert.throws(()=>recoveryPlan(s,{arcane:{2:1,3:1}}),/combined/);
  assert.throws(()=>recoveryPlan(s,{arcane:{2:1},natural:{2:1}}),/once/);
  assert.throws(()=>recoveryPlan(s,{sorcery:3}),/Sorcery/);
  assert.throws(()=>recoveryPlan(s,{arcane:{1:-1}}),/spent/);
  assert.throws(()=>recoveryPlan(s,{unrelated:1}),/unavailable/);
  assert.throws(()=>recoveryPlan(s,[1]),/Choose/);
  recoverOptional(s,{arcane:{1:1,2:1},natural:{3:1},sorcery:2});
  assert.equal(feat(s,'Font of Magic').uses,2);
  for (const n of ['Natural Recovery','Arcane Recovery','Sorcerous Restoration']) assert.equal(feat(s,n).uses,1);
  for (const i of [1,2,3]) assert.equal(s.details.slots[i].used,0);
  assert.equal(s.details.slots[6].used,1);
  assert.throws(()=>recoverOptional(s,{sorcery:1}),/unavailable/);
  recoverSheet(s,true);
  assert.equal(feat(s,'Arcane Recovery').uses,0);
  assert.equal(feat(s,'Font of Magic').uses,0);
  const d=projectBuild(build('Druid',6));
  const free=feat(d,'Natural Recovery · Free cast');
  assert(free);
  assert(d.details.spellbook.filter(r=>r.meta.freeRef===free.meta.ref).length>=3);
  const ranger=projectBuild(build('Ranger',10));
  ranger.type='character';ranger.resources={hp:20,exhaustion:2};
  applySheetAction({},ranger,{action:'shortRest',amount:0});
  assert.equal(ranger.resources.exhaustion,1);
  assert.equal(spell(ranger,'Hunter’s Mark').meta.freeRef,feat(ranger,'Favored Enemy').meta.ref);
});
test('Resettable maximum HP, current damage and slot use are kept distinct from changes to the build',()=>{
  const s=projectBuild(build('Wizard',3));
  s.type='character';s.resources={hp:5,temporary:3};
  const max=s.maxHp, fingerprint=buildMark(s);
  applySheetAction({},s,{action:'changeMax',value:max+8});
  assert.equal(s.details.restMax,max);
  assert.notEqual(buildMark(s),fingerprint);
  const next=projectBuild(draftFrom(s),s);
  assert.equal(next.maxHp,max+8);
  assert.equal(next.details.restMax,max);
  applySheetAction({},s,{action:'longRest',resetMax:true});
  assert.equal(s.resources.hp,max);
  assert.equal(s.maxHp,max);
  assert(!('restMax' in s.details));
  const saved=buildMark(s);
  applySheetAction({},s,{action:'damage',amount:3});
  applySheetAction({},s,{action:'slot',level:1,value:1});
  assert.equal(buildMark(s),saved);
  s.details.spellbook[0].notes='Changed by a second sheet';
  assert.notEqual(buildMark(s),saved);
});
test('Managing an import keeps the customized weapon, manual actions, private notes and local roll sources across refreshes',()=>{
  const src=paladin(),remote=mapBeyondCharacter(src);
  const first=mergeBeyond({},remote,'701').next;
  const before=structuredClone(first);
  const b=draftFrom(first);
  assert.equal(b.classes[0].subclass,'Oath of Devotion');
  b.classes[0].level=6;
  b.story.notes='Lorekeep only';
  b.picks['giant.power']=['Fire’s Burn (Fire Giant)'];
  const projected=projectBuild(b,first);
  assert.deepEqual(first,before);
  let current={...first,...projected};
  for(let i=0;i<2;i++) current=mergeBeyond(current,remote,'701').next;
  assert.equal(current.classLevel,'Paladin 6');
  assert.equal(current.details.notes,'Lorekeep only');
  assert.equal(current.attacks.find(a=>a.name==='Lionheart').damage,'2d6+4');
  assert.equal(current.attacks.filter(a=>a.name==='Create flowers').length,1);
  assert.equal(current.attacks.filter(a=>a.name==='Remove doors and windows').length,1);
  assert(!current.attacks.some(a=>['Command','Zone of Truth','Searing Smite'].includes(a.name)));
  assert.equal(rollMode(current.details,'acrobatics').badge,'advantage');
  assert.equal(draftFrom(current).classes[0].level,6);
  const replaced=mergeBeyond(current,remote,'701',{replace:true}).next;
  assert.equal(draftFrom(replaced).classes[0].level,5);
});
