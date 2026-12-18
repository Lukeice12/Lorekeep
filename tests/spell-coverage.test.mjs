import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDice} from '../public/dice-model.mjs';
import {spells,spellIndex} from '../public/creator/spells.mjs';
import {classicSpellIndex} from '../public/creator/classic.mjs';
import {blankDraft,setRules,addClass,suggest,draftFrom,spellProblems} from '../public/creator/draft.mjs';
import {availableSpells,spellsFor} from '../public/creator/choices.mjs';
import {spellList} from '../public/creator/class-view.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {castEffect} from '../public/creator/scaling.mjs';
import {showSpell} from '../public/creator/source-list.mjs';
import {indexLibrary,searchLibrary} from '../public/creator/library-index.mjs';
import {possibleActions} from '../public/creator/library-actions.mjs';

const index=indexLibrary(),library=[...index.values()];
const xanathar='Xanathar’s Guide to Everything',tasha='Tasha’s Cauldron of Everything',elemental='Elemental Evil Player’s Companion';
const build=(name,level,earlier=false)=>{
  const b=blankDraft();b.name='Marin';
  if(earlier)setRules(b,'2014');
  addClass(b,name,level);suggest(b);
  return b;
};
function select(b,names){
  const c=b.classes[0];c.spells=[...names];
  if(c.name==='Wizard')c.book=[...new Set([...c.book,...names])];
  const rows=projectBuild(b).details.spellbook;
  return name=>rows.find(s=>s.name===name);
}
const cast=castEffect;

test('Revised PHB has 391 unique spells and 987 core class memberships at the published levels',()=>{
  // Public class tables in D&D Beyond Basic Rules and the Roll20 PHB compendium.
  const counts={
    Bard:[13,23,25,18,11,19,8,12,6,5],Cleric:[9,15,17,21,10,15,11,9,5,5],
    Druid:[13,18,23,17,21,15,10,6,8,4],Paladin:[0,16,11,10,6,8,0,0,0,0],
    Ranger:[0,14,18,16,7,6,0,0,0,0],Sorcerer:[20,22,30,21,13,13,12,8,6,5],
    Warlock:[12,15,12,14,6,9,7,4,5,7],Wizard:[20,31,39,32,29,29,22,15,13,12]
  };
  const core=spells.filter(s=>!s.source||s.source==='Player’s Handbook (2024)');
  assert.equal(core.length,391);
  assert.equal(new Set(core.map(s=>s.name)).size,391);
  for(const [name,byLevel] of Object.entries(counts))assert.deepEqual(
    byLevel.map((_,level)=>core.filter(s=>s.level===level&&s.classes.includes(name)).length),byLevel,name);
  assert.equal(spellIndex.get('Mind Sliver').duration,'1 round');
  assert.equal(spellIndex.get('Flaming Sphere').school,'Evocation');
  assert.equal(classicSpellIndex.get('Flaming Sphere').school,'Conjuration');
});

test('The earlier supplement filters find complete distinct entries and all 43 shared printings',()=>{
  const find=(source,sources)=>searchLibrary(library,{kind:'Spell',year:'14',source,sources});
  const fromXanathar=find(xanathar,['extended14']),fromTasha=find(tasha,['extended14']);
  const free=find(elemental,'starter');
  assert.equal(fromXanathar.length,95);assert.equal(fromTasha.length,21);assert.equal(free.length,43);
  assert.equal(new Set([...fromXanathar,...fromTasha].map(s=>s.name)).size,116);
  for(const entry of free)assert.ok(fromXanathar.includes(entry),entry.name);
  assert.equal(find(tasha,'starter').length,0);
  assert.equal(find(xanathar,'open').length,0);
  const owners=new Map();
  for(const name of ['Bard','Cleric','Druid','Paladin','Ranger','Sorcerer','Warlock','Wizard','Artificer']){
    const caster=build(name,20,true),cls=caster.classes[0];
    for(const s of availableSpells(caster,cls))if(s.classes.includes(name)&&!owners.has(s))owners.set(s,caster);
  }
  const b=build('Wizard',11,true),c=b.classes[0],choices=spellsFor(c);
  b.settings.sources=['extended14'];
  for(const entry of [...fromXanathar,...fromTasha]){
    const s=entry.spell;
    assert.ok(choices.includes(s)&&showSpell(b,c,s),s.name);
    assert.ok(s.note&&s.time&&s.range&&s.school&&s.components&&s.duration&&s.classes.length,s.name);
    assert.equal(s.concentration,s.duration.startsWith('Concentration'),s.name);
    assert.ok(owners.has(s),s.name+' should be learnable by an earlier caster');
    const draft=structuredClone(owners.get(s)),cls=draft.classes[0];
    cls[s.level?'spells':'cantrips']=[s.name];
    if(cls.name==='Wizard'&&s.level&&!cls.book.includes(s.name))cls.book.push(s.name);
    const sheet=projectBuild(draft),row=sheet.details.spellbook.find(v=>v.name===s.name);
    assert.equal(row.meta.range,s.range,s.name);
    assert.equal(row.meta.school,s.school,s.name);
    const reopened=projectBuild(draftFrom(sheet),sheet);
    assert.deepEqual(reopened.details.spellbook.find(v=>v.name===s.name),row,s.name);
    for(let level=s.level;level<=(s.level?9:0);level++){
      const {formula}=cast(row,level);
      if(formula)assert.doesNotThrow(()=>parseDice(formula),s.name+' '+level);
    }
  }
  assert.ok(spellList({b,r:derive(b),ui:{magicView:'available',spellSearch:'Catapult',spellSource:xanathar,spellLevel:''}},c).includes('<b>Catapult</b>'));
});

test('Earlier and revised reprints keep their own range, component, description and class restrictions',()=>{
  for(const [name,range,current] of [['Thunderclap','5 feet','Self'],['Word of Radiance','5 feet','Self'],['Mind Spike','60 feet','120 feet']]){
    assert.equal(classicSpellIndex.get(name).range,range);assert.equal(spellIndex.get(name).range,current);
  }
  assert.equal(spellIndex.get('Cause Fear').components,'V');
  assert.ok(!classicSpellIndex.get('Dragon’s Breath').classes.includes('Artificer'));
  assert.ok(spellIndex.get('Dragon’s Breath').classes.includes('Artificer'));
  const earlier=select(build('Wizard',7,true),['Mind Spike','Ice Knife','Dragon’s Breath','Vitriolic Sphere']);
  const now=select(build('Wizard',7),['Mind Spike']);
  assert.equal(earlier('Mind Spike').meta.range,'60 feet');assert.equal(now('Mind Spike').meta.range,'120 feet');
  for(const n of ['Mind Spike','Ice Knife','Dragon’s Breath','Vitriolic Sphere'])assert.ok(earlier(n).meta.description,n);
  assert.equal(cast(earlier('Mind Spike'),4).formula,'5d8');
  assert.equal(cast(earlier('Ice Knife'),4).formula,'1d10');assert.match(cast(earlier('Ice Knife'),4).note,/5d6 cold/);
  assert.equal(cast(earlier('Dragon’s Breath'),4).formula,'5d6');
  assert.equal(cast(earlier('Vitriolic Sphere'),6).formula,'14d4');
});

test('Class features give a single prepared spell without charging another choice in either picker',()=>{
  for(const [name,level,spell] of [['Paladin',2,'Divine Smite'],['Paladin',5,'Find Steed'],['Ranger',1,'Hunter’s Mark'],['Druid',1,'Speak with Animals']]){
    const b=build(name,level),c=b.classes[0],r=derive(b),entry=index.get('spell:24:'+spell);
    assert.ok(availableSpells(b,c).some(s=>s.name===spell));
    assert.ok(!c.spells.includes(spell),spell);
    const html=spellList({b,r,ui:{magicView:'granted',spellSearch:spell,spellSource:'',spellLevel:''}},c);
    assert.match(html,/Granted/);assert.doesNotMatch(html,/>Prepare</);
    assert.match(possibleActions(b,entry)[0].reason,/Already granted/);
    const sheet=projectBuild(b),rows=sheet.details.spellbook.filter(v=>v.name===spell);
    assert.equal(rows.length,1);assert.ok(rows[0].prepared&&rows[0].meta.granted);
    assert.deepEqual(draftFrom(sheet).classes[0].spells,c.spells);
  }
  const b=build('Ranger',5,true),c=b.classes[0];c.spells=[];
  const old=index.get('spell:14:Hunter’s Mark');
  const action=possibleActions(b,old)[0];assert.match(action.label,/Learn for Ranger/);action.apply();
  assert.deepEqual(c.spells,['Hunter’s Mark']);assert.deepEqual(spellProblems(b,c).spells,[]);
  assert.ok(!projectBuild(b).details.spellbook.find(v=>v.name===old.name).meta.granted);
});

test('Optional spell-list additions are eligible choices, separate from automatic grants',()=>{
  const bard=build('Bard',5,true),ba=bard.classes[0];
  const options=()=>availableSpells(bard,ba).map(s=>s.name);
  assert.ok(options().includes('Intellect Fortress'));
  assert.ok(!options().includes('Slow'));
  bard.settings.optionalFeatures=true;bard.picks['Bard.optional']=['Additional Bard Spells'];
  assert.ok(options().includes('Slow'));
  const b=build('Ranger',9,true),c=b.classes[0];
  const offered=()=>availableSpells(b,c).some(s=>s.name==='Revivify');
  assert.equal(offered(),false);
  b.settings.optionalFeatures=true;b.picks['Ranger.optional']=['Additional Ranger Spells'];
  assert.equal(offered(),true);
  assert.ok(!derive(b).grants.some(g=>g.name==='Revivify'));
  c.spells=[];possibleActions(b,index.get('spell:14:Revivify'))[0].apply();
  assert.deepEqual(c.spells,['Revivify']);
  assert.equal(projectBuild(b).details.spellbook.find(s=>s.name==='Revivify').prepared,true);
});

test('Cast previews separate 2014 HP pools and summoning rules from revised damage and saves',()=>{
  assert.match(cast(select(build('Druid',15),['Giant Insect'])('Giant Insect'),6).note,/AC 17.*50 HP.*3 attacks/);
  assert.equal(cast(select(build('Druid',15,true),['Giant Insect'])('Giant Insect'),6).note,'');
  assert.match(cast(select(build('Paladin',13),[])('Find Steed'),4).note,/AC 14.*45 HP.*fly 60 ft/);
  const old=select(build('Wizard',17,true),['Sleep','Color Spray','Counterspell','Conjure Minor Elementals','Conjure Elemental','Magic Weapon','Major Image']);
  const now=select(build('Wizard',17),['Sleep','Color Spray','Counterspell','Conjure Minor Elementals','Conjure Elemental','Magic Weapon','Major Image']);
  assert.equal(cast(old('Sleep'),3).formula,'9d8');assert.equal(cast(old('Color Spray'),3).formula,'10d10');
  assert.match(cast(old('Sleep'),1).note,/lowest current HP/);assert.equal(cast(now('Sleep'),3).formula,'');
  assert.match(cast(old('Counterspell'),6).note,/through level 6.*ability check/);
  assert.match(cast(now('Counterspell'),6).note,/Constitution save/);
  assert.match(cast(old('Conjure Minor Elementals'),8).note,/3 ×/);
  assert.equal(cast(now('Conjure Minor Elementals'),8).formula,'6d8');
  assert.match(cast(old('Conjure Elemental'),8).note,/CR 8/);
  assert.equal(cast(now('Conjure Elemental'),8).formula,'11d8');
  assert.match(cast(old('Magic Weapon'),3).note,/^\+1/);assert.match(cast(now('Magic Weapon'),3).note,/^\+2/);
  assert.equal(cast(old('Major Image'),4).note,'');assert.match(cast(now('Major Image'),4).note,/no concentration/);
  const cleric=select(build('Cleric',17,true),['Conjure Celestial','Flame Strike','Bestow Curse']);
  const revised=select(build('Cleric',17),['Conjure Celestial','Flame Strike']);
  assert.match(cast(cleric('Conjure Celestial'),9).note,/CR 5/);
  assert.match(cast(revised('Conjure Celestial'),9).note,/6d12/);
  assert.match(cast(cleric('Bestow Curse'),5).note,/8 hours.*no concentration/);
  assert.equal(cast(cleric('Flame Strike'),7).formula,'4d6');
  assert.match(cast(cleric('Flame Strike'),7).note,/4d6 radiant.*2d6 to either/);
  assert.equal(cast(revised('Flame Strike'),7).formula,'7d6');assert.match(cast(revised('Flame Strike'),7).note,/7d6 radiant/);
});

test('Supplement damage scales by pulse or weapon hit and preserves imported custom rolls',()=>{
  const rows=select(build('Wizard',17,true),['Tasha’s Caustic Brew','Shadow Blade','Spirit Shroud','Summon Shadowspawn','Summon Lesser Demons']);
  assert.equal(cast(rows('Tasha’s Caustic Brew'),4).formula,'8d4');
  assert.equal(rows('Shadow Blade').meta.damage,'2d8');assert.equal(cast(rows('Shadow Blade'),7).formula,'5d8');
  assert.equal(rows('Spirit Shroud').meta.damage,'1d8');assert.equal(cast(rows('Spirit Shroud'),7).formula,'3d8');
  assert.match(cast(rows('Summon Shadowspawn'),6).note,/3 attacks/);
  for(const [level,count] of [[5,1],[6,2],[8,3],[9,3]])assert.ok(cast(rows('Summon Lesser Demons'),level).note.startsWith(String(count)));
  const ranger=select(build('Ranger',9,true),['Healing Spirit','Zephyr Strike']);
  assert.equal(cast(ranger('Zephyr Strike'),3).formula,'1d8');
  assert.equal(cast(ranger('Healing Spirit'),3).formula,'2d6');assert.match(cast(ranger('Healing Spirit'),3).note,/minimum 2/);
  for(const meta of [{managed:true,customized:true,legacy:true},{legacy:true,ref:'spell-sleep'}])
    assert.deepEqual(cast({name:'Sleep',level:1,meta:{...meta,damage:'3d12'}},4),{formula:'3d12',note:''});
});

test('Weapon cantrip rolls separate the hit, movement and leap and use total level for range and dice',()=>{
  const cantrips=(name,level,earlier,choices)=>{
    const b=build(name,level,earlier),c=b.classes[0];c.cantrips=choices;
    const sheet=projectBuild(b),rows=sheet.details.spellbook;
    assert.deepEqual(projectBuild(draftFrom(sheet),sheet).details.spellbook,rows);
    return n=>rows.find(s=>s.name===n);
  };
  for(const [level,tier,die,range] of [[1,0,'1d8',15],[5,1,'1d10',30],[11,2,'1d12',60],[17,3,'2d6',120]]){
    const wizard=cantrips('Wizard',level,false,['True Strike','Booming Blade','Green-Flame Blade']);
    const strike=wizard('True Strike'),boom=wizard('Booming Blade'),flame=wizard('Green-Flame Blade');
    assert.equal(strike.meta.damage,tier?tier+'d6':undefined);
    assert.equal(boom.meta.damage,(tier||1)+'d8');assert.equal(boom.meta.damageType,'Thunder');
    assert.match(boom.notes,tier?new RegExp((tier+1)+'d8 thunder'):/Only on willing movement/);
    if(tier)assert.equal(flame.meta.damage,tier+'d8');
    assert.match(flame.notes,tier?new RegExp(tier+'d8.*second creature'):/Second creature only/);
    const druid=cantrips('Druid',level,false,['Shillelagh','Spare the Dying']);
    assert.ok(druid('Shillelagh').meta.damage.startsWith(die));
    assert.equal(druid('Spare the Dying').meta.range,range+' feet');
  }
  assert.equal(cantrips('Wizard',17,true,['True Strike'])('True Strike').meta.damage,undefined);
  assert.equal(cantrips('Cleric',17,true,['Spare the Dying'])('Spare the Dying').meta.range,'Touch');
  assert.ok(cantrips('Druid',17,true,['Shillelagh'])('Shillelagh').meta.damage.startsWith('1d8'));
  const b=build('Wizard',4);b.classes[0].cantrips=['True Strike','Toll the Dead'];addClass(b,'Artificer',1);suggest(b);
  const sheet=projectBuild(b),strike=sheet.details.spellbook.find(s=>s.name==='True Strike');
  assert.equal(strike.meta.damage,'1d6');
  assert.match(sheet.details.spellbook.find(s=>s.name==='Toll the Dead').notes,/2d12 instead/);
  const lower=build('Wizard',4);lower.classes[0].cantrips=['True Strike'];
  assert.equal(projectBuild(lower,sheet).details.spellbook.find(s=>s.name===strike.name).meta.damage,undefined);
  strike.meta.customized=true;strike.meta.damage='4d12';
  assert.equal(projectBuild(lower,sheet).details.spellbook.find(s=>s.name===strike.name).meta.damage,'4d12');
});
