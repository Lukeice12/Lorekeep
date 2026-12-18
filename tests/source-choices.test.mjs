import test from 'node:test';
import assert from 'node:assert/strict';
import {backgrounds,species,classes,originFeats} from '../public/creator/catalog.mjs';
import {generalRules,styleRules,boonRules,additionalFeatRules,initiates,bonusKey} from '../public/creator/feats.mjs';
import {classicPaths} from '../public/creator/classic-data.mjs';
import {earlierCore,classicSpellIndex} from '../public/creator/classic.mjs';
import {draftFrom,blankDraft,setRules,selectBackground,selectSpecies,addClass,normalizeChoices,suggest} from '../public/creator/draft.mjs';
import {classOptions} from '../public/creator/optional-classes.mjs';
import {included,validSources,toggleSource} from '../public/creator/source-groups.mjs';
import {originSource,featSource,pathSource,classSource,visibleChoices,showSpell} from '../public/creator/source-list.mjs';
import {subclassesFor,availableSpells,descriptors,featuresOf,trainedWeapon} from '../public/creator/choices.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {builderError} from '../public/creator/review.mjs';
import {configError} from '../public/creator/schema.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {sheetBackground} from '../public/sheet-background.mjs';
import {tireless} from '../public/rest-rules.mjs';
import {castEffect} from '../public/creator/scaling.mjs';

const make=(name,level=5,earlier=false)=>{
  const b=blankDraft();b.name='Marin';
  if(earlier)setRules(b,'2014');
  addClass(b,name,level);suggest(b);
  return b;
};
const optional=(name,level,values)=>{
  const b=make(name,level,true);
  b.settings.optionalFeatures=true;
  b.picks[name+'.optional']=values||classOptions(b,b.classes[0]).map(([,n])=>n);
  normalizeChoices(b);suggest(b);
  return b;
};
const find=(b,name)=>descriptors(b).find(d=>d.key===name);
const feature=(sheet,name)=>sheet.details.features.find(f=>f.name===name);
const starter=group=>included('starter',group);

test('Starter choices cover both editions, a free partner class, origin choices, distinct feats and oath lists',()=>{
  const roster=[...classes.map(name=>({name})),...Object.keys(classicPaths).map(name=>({name,edition:2014}))];
  const options=roster.filter(c=>starter(classSource(c)));
  assert.equal(options.length,25);
  assert(options.some(c=>c.name==='Blood Hunter'));
  assert(!options.some(c=>c.name==='Artificer'));
  assert.equal(Object.keys(species).filter(n=>starter(originSource('species',n))).length,31);
  assert.deepEqual(Object.keys(backgrounds).filter(n=>starter(originSource('background',n))).sort(),[
    'Acolyte','Acolyte (2014)','Criminal','Criminal / Spy','Custom Background','Folk Hero','Haunted One','Noble (2014)','Sage','Sage (2014)','Soldier','Soldier (2014)']);
  const feats=[...originFeats.flatMap(n=>n==='Magic Initiate'?initiates:[n]),
    ...[generalRules,styleRules,boonRules,additionalFeatRules].flatMap(Object.keys)].filter(n=>starter(featSource(n)));
  assert.equal(new Set(feats).size,23);
  for(const name of ['Grappler','Grappler (2014)','Firearm Specialist','Svirfneblin Magic',...initiates])assert(feats.includes(name));
  const b=make('Paladin'),c=b.classes[0];
  assert.deepEqual(subclassesFor(c.name,c).filter(n=>starter(pathSource(c,n))),['Oath of Devotion','Oath of the Open Sea']);
  b.settings.sources='starter';
  assert.equal(availableSpells(b,c).filter(s=>showSpell(b,c,s)).length,24);
});

test('Source filters keep previous selections and reject malformed preferences',()=>{
  const before=projectBuild(make('Wizard')),b=draftFrom(before),c=b.classes[0];
  const old=structuredClone(b.picks);
  b.settings.sources=toggleSource('open','basic24',false);
  assert.deepEqual(b.settings.sources,['basic14']);
  assert(!validSources(['free','free']));assert(!validSources(['__proto__']));assert(!validSources('unknown'));
  assert(validSources([]));
  for (const d of descriptors(b)) {
    const shown=visibleChoices(b,d);
    for(const choice of b.picks[d.key]||[])assert(shown.options.includes(choice),d.key+' '+choice);
  }
  assert.deepEqual(b.picks,old);
  assert.deepEqual(projectBuild(b,before).details.spellbook,before.details.spellbook);
  assert.deepEqual(projectBuild(b,before).details.inventory,before.details.inventory);
  b.settings.sources=['none'];
  assert.match(configError(b,true),/settings/);
  assert(c.spells.length);
});

test('Legacy handbook matches the published 361-spell class index, with 2014-only timing, dice and school',()=>{
  assert.equal(earlierCore.length,361);assert.equal(new Set(earlierCore.map(s=>s.name)).size,361);
  for(const [name,total] of Object.entries({Bard:120,Sorcerer:129,Warlock:74,Wizard:215,Cleric:106,Druid:110,Ranger:46,Paladin:45}))
    assert.equal(earlierCore.filter(s=>s.classes.includes(name)).length,total,name);
  const get=n=>classicSpellIndex.get(n);
  assert.equal(get('Revivify').school,'Necromancy');
  assert.equal(get('Mass Heal').school,'Evocation');
  assert.equal(get('Beast Sense').ritual,true);
  assert.equal(get('Phantasmal Force').roll,'1d6');
  assert.equal(get('Grasping Vine').attack,'');
  assert.equal(get('Witch Bolt').range,'30 feet');
  assert.equal(get('Armor of Agathys').time,'Action');
  const b=make('Paladin',5,true),c=b.classes[0];
  c.spells=['Searing Smite','Thunderous Smite','Wrathful Smite'];
  const sheet=projectBuild(b);
  const smites=sheet.details.spellbook.filter(s=>c.spells.includes(s.name));
  assert.equal(smites.length,3);
  assert(smites.every(v=>v.meta.legacy&&v.meta.concentration&&v.meta.description));
  assert.equal(castEffect(smites.find(s=>s.name==='Thunderous Smite'),2).formula,'2d6');
  assert.equal(castEffect(smites.find(s=>s.name==='Searing Smite'),2).formula,'2d6');
  assert.equal(smites.find(s=>s.name==='Wrathful Smite').meta.damageType,'Psychic');
});

test('Every 2014 optional class path works from 1 through 20 and is dormant on current classes',()=>{
  for(const name of Object.keys(classicPaths)) {
    for(let i=1;i<=20;i++){
      const b=optional(name,i),c=b.classes[0];
      assert.equal(builderError(b),'',name+' '+i);
      const built=projectBuild(b);
      for(const [,title] of classOptions(b,c))assert(feature(built,title),name+' '+i+' '+title);
      if(i===20){
        assert(classOptions(b,c).length>0);
        const modern=make(name,i);modern.settings.optionalFeatures=true;
        assert.deepEqual(classOptions(modern,modern.classes[0]),[]);
      }
    }
  }
});

test('Replacements remove stale training, grant the right spells and apply at the right level',()=>{
  const b=optional('Ranger',10),c=b.classes[0];
  const s=projectBuild(b);
  assert.match(s.speed,/35 ft.*Swim 35 ft.*Climb 35 ft/);
  assert.equal(s.details.skills[b.picks['Ranger.canny'][0]].rank,2);
  assert.equal(b.picks['Ranger.extraLanguages'].length,2);
  assert.equal(feature(s,'Favored Foe').meta.damage,'1d6');
  assert.equal(feature(s,'Tireless').max,4);
  assert(tireless(s));
  assert(!tireless(projectBuild(make('Ranger',10,true))));
  assert(tireless(projectBuild(make('Ranger',10))));
  for(const n of ['Natural Explorer','Primeval Awareness','Hide in Plain Sight','Favored Enemy'])assert(!feature(s,n));
  for(const name of ['Speak with Animals','Beast Sense','Speak with Plants'])assert(s.details.spellbook.some(v=>v.name===name&&v.meta.freeRef));
  assert(availableSpells(b,c).some(s=>s.name==='Revivify'));
  b.settings.optionalFeatures=false;
  assert(!availableSpells(b,c).some(s=>s.name==='Revivify'));
  assert(!featuresOf(c,false,b).some(f=>f.optional));
  assert.equal(derive(b).speed,30);
  assert(find(b,'Ranger.enemies'));
  assert(!find(b,'Ranger.canny'));
  b.settings.optionalFeatures=true;
  c.level=3;
  assert(!featuresOf(c,false,b).some(f=>f.name==='Tireless'));
  assert.equal(derive(b).speed,30);
  assert.equal(derive(b).grants.filter(g=>g.source==='Primal Awareness').length,1);
});

test('Talisman prerequisites, style cantrips and level-locked metamagic change with the selected class rules',()=>{
  const warlock=optional('Warlock',12);
  warlock.picks['Warlock.boon']=['Pact of the Talisman'];
  assert(find(warlock,'Warlock.invocations').options.includes('Bond of the Talisman'));
  warlock.classes[0].level=7;
  assert(!find(warlock,'Warlock.invocations').options.includes('Bond of the Talisman'));
  const paladin=optional('Paladin',3);
  paladin.picks['Paladin.style']=['Blessed Warrior'];
  assert(find(paladin,'Paladin.cantrips').options.includes('Sacred Flame'));
  paladin.picks['Paladin.cantrips']=['Sacred Flame','Guidance'];
  assert(derive(paladin).grants.some(g=>g.name==='Sacred Flame'));
  const sorcerer=optional('Sorcerer',3);
  assert(find(sorcerer,'Sorcerer.metamagic').options.includes('Seeking Spell'));
  sorcerer.settings.optionalFeatures=false;
  assert(!find(sorcerer,'Sorcerer.metamagic').options.includes('Seeking Spell'));
});

test('Variant humans can start with firearm proficiency, and distinct Magic Initiate schools persist',()=>{
  const one=make('Wizard',1,true);
  selectSpecies(one,'Variant Human');
  one.picks['species.feat']=['Firearm Specialist'];suggest(one);
  assert(find(one,'species.feat').options.includes('Firearm Specialist'));
  assert(trainedWeapon(one,gearIndex.get('Pistol')));
  assert.equal(feature(projectBuild(one),'Firearm Specialist').max,1);
  const b=make('Fighter',5);
  b.picks['extra.feats']=initiates.slice(0,2);
  for(const [i,name] of b.picks['extra.feats'].entries()){
    const k=bonusKey(name);
    b.picks[k+'.stat']=['Wisdom'];
    b.picks[k+'.cantrips']=i?['Druidcraft','Shillelagh']:['Guidance','Sacred Flame'];
    b.picks[k+'.spell']=i?['Entangle']:['Bless'];
    assert(!find(b,k+'.school'));
  }
  const sheet=projectBuild(b);
  for(const name of ['Druidcraft','Sacred Flame','Entangle','Bless'])assert(sheet.details.spellbook.some(s=>s.name===name));
  assert.deepEqual(draftFrom(sheet).picks['extra.feats'],initiates.slice(0,2));
});

test('A custom origin keeps its own name, feature and training without adopting a same-name handbook background',()=>{
  for(const older of [true,false]){
    const b=make('Rogue',4,older);
    selectBackground(b,'Custom Background');
    b.customBackground={name:'Noble',summary:'Train station clerk',feature:'Whistle',benefit:'Ask the crew for assistance.',equipment:'Timetable'};
    suggest(b);
    const sheet=projectBuild(b);
    assert.equal(sheet.details.background,'Noble');
    assert.equal(sheetBackground(sheet).benefit,b.customBackground.benefit);
    assert.equal(feature(sheet,'Whistle').meta.description,b.customBackground.benefit);
    assert.equal(sheetBackground(sheet).feature,'Whistle');
    const d=draftFrom(sheet);
    assert.equal(d.background,'Custom Background');
    assert.deepEqual(d.customBackground,b.customBackground);
    assert.deepEqual(projectBuild(d,sheet).details.backgroundInfo,sheet.details.backgroundInfo);
    d.customBackground.feature='x'.repeat(121);
    assert(configError(d,true));
  }
});
