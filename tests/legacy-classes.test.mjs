import assert from 'node:assert/strict';
import test from 'node:test';
import {core} from '../public/creator/catalog.mjs';
import {spells} from '../public/creator/spells.mjs';
import {classicPaths} from '../public/creator/classic-data.mjs';
import {subclassAt,classic,legacySpells,classicSpellIndex} from '../public/creator/classic.mjs';
import {rawScores} from '../public/creator/score-model.mjs';
import {originProblem} from '../public/creator/heritage.mjs';
import {featureKey,spellKey,ruleHtml} from '../public/creator/rules.mjs';
import * as bundle from '../public/creator/rules-text.mjs';
import {draftFrom,blankDraft,setRules,changeEdition,addClass,selectSpecies,suggest,pruneChoices} from '../public/creator/draft.mjs';
import {featuresOf,availableSpells,magicLimits,masteryLimit,slotsFor,expertiseLimit,descriptors,baseClass,trainedWeapon} from '../public/creator/choices.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {builderError} from '../public/creator/review.mjs';
import {configError,validOrigins} from '../public/creator/schema.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {castEffect} from '../public/creator/scaling.mjs';
import {recoverSheet,recoverOptional,recoveryOptions} from '../public/rest-rules.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {paladin} from './hero-custom-fixture.mjs';

const make=(name,level=5,earlier=true)=>{
  const b=blankDraft();b.name='Marin';
  if(earlier)setRules(b,'2014');
  addClass(b,name,level);suggest(b);
  return b;
};
const create=(...args)=>projectBuild(make(...args));
const feat=(e,name)=>e.details.features.find(f=>f.name===name);
const cast=(e,name)=>e.details.spellbook.find(s=>s.name===name);
const offered=(b,name)=>availableSpells(b,b.classes[0]).some(s=>s.name===name);
test('The 12 legacy core classes build at every level, with distinct features and valid saved configurations',()=>{
  let checked=0;
  for(const name of Object.keys(classicPaths))for(let level=1;level<=20;level++){
    const b=make(name,level),c=b.classes[0];
    assert.equal(c.edition,2014);
    assert.equal(c.subclass,level>=subclassAt(c)?classicPaths[name]:'');
    assert.equal(masteryLimit(c),0);
    assert.equal(builderError(b),'',name+' '+level);
    const e=projectBuild(b);
    assert.ok(!configError(e.build),name+' '+level);
    assert.ok(!detailError(e.details));
    assert.equal(e.details.hitRecovery,'half');
    const names=e.details.features.map(f=>f.name);
    assert.equal(names.length,new Set(names).size,name+' '+level);
    assert.ok(!names.includes('Weapon Mastery'));
    assert.ok(!names.includes('Epic Boon'));
    assert.ok(!e.details.spellbook.some(s=>s.name==='Wish'&&s.meta?.source==='Greater Divine Intervention'));
    if([1,5,11,20].includes(level)){
      const d=draftFrom(e);
      assert.equal(builderError(d,e),'');
      const repeat=projectBuild(d,e);
      assert.deepEqual(repeat.scores,e.scores);
      assert.equal(repeat.maxHp,e.maxHp);
      assert.deepEqual(repeat.details.slots,e.details.slots);
      assert.equal(repeat.build.classes[0].edition,2014);
    }
    checked++;
  }
  assert.equal(checked,240);
});
test('Every SRD class and subclass feature and spell points to reference text in the right edition',()=>{
  let count=0;
  for(const older of [true,false]){
    for(const name of Object.keys(classicPaths)){
      const c={...baseClass(name,20),...(older?{edition:2014}:{}),subclass:older?classicPaths[name]:core[name].subclass};
      for(const f of featuresOf(c)){
        const key=featureKey(f.sub?c.subclass:name,f.name,older);
        assert.ok(key&&bundle.featureText[key],name+' '+f.name);
        assert.equal(key.slice(0,2),older?'14':'24');
      }
    }
    for(const spell of older?legacySpells:spells.filter(s=>!s.source)){
      const id=spellKey(spell.name,older);
      assert.ok(bundle.spellText[id]?.[0].length>5,spell.name);
      assert.match(ruleHtml(bundle,id),older?/2014 · SRD 5\.1/:/2024 · SRD 5\.2\.1/);
      count++;
    }
  }
  assert.equal(count,658);
  assert.equal(featureKey('Wizard','X" onclick="malice',true),undefined);
  assert.equal(ruleHtml(bundle,'constructor'),'');
  assert.match(ruleHtml({spellText:{bad:['<form><script>alert()</script>', 'x & y']},featureText:{}},'bad'),/&lt;script&gt;/);
});
test('Old preparers, known casters, pacts, healing and melee spell attacks use their own lists and formulas',()=>{
  const pal=make('Paladin',1);
  assert.deepEqual(slotsFor(pal),[]);assert.ok(!offered(pal,'Cure Wounds'));
  pal.classes[0].level=5;
  assert.ok(offered(pal,'Find Steed'));assert.ok(offered(pal,'Cure Wounds'));
  assert.ok(!offered(pal,'Divine Smite'));
  assert.deepEqual(slotsFor(pal),[4,2]);
  pal.override[5]=20;
  assert.equal(magicLimits(pal,pal.classes[0]).prepared,7);
  const old=create('Cleric',1);
  const cure=cast(old,'Cure Wounds');
  assert.equal(cure.meta.legacy,true);
  assert.match(cure.meta.damage,/^1d8\+/);
  assert.match(castEffect(cure,3).formula,/^3d8\+/);
  assert.equal(cast(old,'Inflict Wounds').meta.mode,'melee');
  assert.equal(cast(old,'Inflict Wounds').meta.damage,'3d10');
  assert.equal(cast(old,'Inflict Wounds').meta.dc,undefined);
  assert.equal(classicSpellIndex.get('False Life').roll,'1d4+4');
  const current=create('Cleric',5,false);
  assert.match(castEffect(cast(current,'Cure Wounds'),3).formula,/^6d8\+/);
  const war=make('Warlock',1);assert.ok(offered(war,'Burning Hands'));
  assert.ok(!cast(projectBuild(war),'Fireball'));assert.ok(!offered(war,'Fireball'));
  assert.equal(expertiseLimit(make('Bard',2).classes[0]),0);
  assert.equal(expertiseLimit(make('Bard',3).classes[0]),2);
  assert.equal(make('Bard',10).classes[0].spells.length,12);
  const wizard=make('Wizard',5);
  assert.equal(wizard.classes[0].book.length,14);
  assert.equal(trainedWeapon(wizard,gearIndex.get('Greatclub')),false);
  assert.ok(trainedWeapon(wizard,gearIndex.get('Dagger')));
});
test('Long and short rest resources differ across editions without duplicate counters',()=>{
  const fighter=create('Fighter',17),cleric=create('Cleric',18);
  const wind=feat(fighter,'Second Wind'),surge=feat(fighter,'Action Surge'),channel=feat(cleric,'Channel Divinity');
  assert.equal(wind.max,1);assert.equal(surge.max,2);assert.equal(channel.max,3);
  assert.equal(fighter.details.features.filter(f=>f.name.endsWith('Action Surge')).length,1);
  wind.uses=1;surge.uses=2;channel.uses=3;
  recoverSheet(fighter,false);recoverSheet(cleric,false);
  assert.deepEqual([wind.uses,surge.uses,channel.uses],[0,0,0]);
  const druid=create('Druid',2);druid.details.slots[1].used=2;
  const wild=feat(druid,'Wild Shape');assert.equal(wild.max,2);wild.uses=2;
  assert.equal(recoveryOptions(druid).find(r=>r.id==='natural').limit,1);
  recoverOptional(druid,{natural:{1:1}});recoverSheet(druid,false);
  assert.equal(druid.details.slots[1].used,1);assert.equal(wild.uses,0);
  const barb=create('Barbarian',4),rage=feat(barb,'Rage');rage.uses=2;
  recoverSheet(barb,false);assert.equal(rage.uses,2);
  recoverSheet(barb,true);assert.equal(rage.uses,0);
  assert.ok(!feat(create('Barbarian',20),'Rage').max);
  const monk=create('Monk',6);
  assert.equal(feat(monk,'Ki').max,6);assert.equal(feat(monk,'Wholeness of Body').meta.damage,'18');
  assert.equal(feat(create('Paladin',3),'Lay On Hands').meta.activation,'action');
  assert.equal(feat(create('Paladin',3,false),'Lay On Hands').meta.activation,'bonus');
  const sorc=create('Sorcerer',20);feat(sorc,'Font of Magic').uses=10;
  assert.equal(recoveryOptions(sorc).find(x=>x.id==='sorcery').limit,4);
  recoverOptional(sorc,{sorcery:4});recoverSheet(sorc,false);assert.equal(feat(sorc,'Font of Magic').uses,6);
});
test('Edition selection supports mixed classes, legacy ancestry and existing saves without losing import hints',()=>{
  const b=make('Fighter',3);
  selectSpecies(b,'Human (2014)');
  assert.deepEqual(b.origin,[1,1,1,1,1,1]);
  assert.ok(!descriptors(b).some(d=>d.key==='background.feat'));
  selectSpecies(b,'Half-Elf');assert.equal(b.origin[5],2);assert.equal(b.origin.reduce((a,x)=>a+x),4);
  b.origin[4]=2;assert.ok(originProblem(b));
  selectSpecies(b,'Mountain Dwarf');assert.deepEqual(b.origin,[2,0,2,0,0,0]);
  assert.equal(rawScores(b,[])[2].total,b.base[2]+2);
  assert.match(derive(b).trained.languages,/Dwarvish/);
  changeEdition(b,b.classes[0],'2024');assert.ok(!classic(b.classes[0]));
  assert.equal(b.classes[0].subclass,'Champion');
  assert.ok(masteryLimit(b.classes[0])>0);
  changeEdition(b,b.classes[0],'2014');pruneChoices(b,b.classes[0]);
  const mix=blankDraft();setRules(mix,'2014');addClass(mix,'Paladin',5);setRules(mix,'2024');addClass(mix,'Wizard',3);
  assert.deepEqual(slotsFor(mix),[4,3,2]);
  const e=create('Fighter',6,false);
  delete e.build.settings.rules;delete e.build.settings.showUnarmed;
  assert.ok(!configError(e.build));
  assert.equal(draftFrom(e).settings.rules,'2024');
  e.build.classes[0].edition='2014';assert.ok(configError(e.build));
  e.build.classes[0].edition=2014;e.build.classes[0].name='Blood Hunter';assert.ok(configError(e.build));
  const src=paladin();src.classes[0].definition.isLegacy=true;
  const imported=mapBeyondCharacter(src);assert.equal(imported.details.origins.classes[0].edition,2014);
  assert.ok(validOrigins(imported.details.origins));
  const d=draftFrom(imported);
  assert.equal(d.settings.rules,'2014');assert.equal(d.classes[0].edition,2014);
  assert.deepEqual(derive(d).scores,imported.scores);
  src.classes[0].definition.isLegacy=false;
  assert.ok(!mapBeyondCharacter(src).details.origins?.classes[0]?.edition);
});
