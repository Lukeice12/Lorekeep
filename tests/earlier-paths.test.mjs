import test from 'node:test';
import assert from 'node:assert/strict';
import {classicPaths} from '../public/creator/classic-data.mjs';
import {classicSpellIndex,subclassAt} from '../public/creator/classic.mjs';
import {availableSpells,featuresOf,descriptors,subclassesFor,pathFor,trainedWeapon} from '../public/creator/choices.mjs';
import {pathSource} from '../public/creator/source-list.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {blankDraft,setRules,draftFrom,addClass,changeEdition,suggest,pruneChoices,spellProblems} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';

const build=(name,subclass,level)=>{
  const b=blankDraft();b.name='Marin';setRules(b,'2014');
  const c=addClass(b,name,level);c.subclass=subclass;suggest(b);
  return b;
};
const power=(s,n)=>s.details.features.find(f=>f.name===n);
const grant=(s,n)=>s.details.spellbook.find(x=>x.name===n)?.meta.granted;
const available=(b,n)=>availableSpells(b,b.classes[0]).some(s=>s.name===n);
const sheet=(...args)=>projectBuild(build(...args));

test('The forty 2014 handbook subclasses and two DM options start at the correct level, with real spell grants and functional saves',()=>{
  let checked=0;
  for(const name of Object.keys(classicPaths)){
    const c={name,edition:2014},start=subclassAt(c);
    for(const sub of subclassesFor(name,c)){
      if(!['basic14','core14'].includes(pathSource(c,sub)))continue;
      checked++;
      const path=pathFor({...c,level:20,subclass:sub});
      for(const grant of [...Object.values(path?.spells||{}).flat(),...path?.expanded||[]])assert.ok(classicSpellIndex.has(grant),sub+' '+grant);
      for(const n of [start,8,20]){
        const b=build(name,sub,n);
        assert.equal(builderError(b),'',sub+' '+n);
        const first=featuresOf(b.classes[0]).find(f=>f.sub);
        assert.equal(first?.level,start,sub);
        const s=projectBuild(b);
        assert.ok(!detailError(s.details),sub);
        const d=draftFrom(s);
        assert.equal(d.classes[0].subclass,sub);
        assert.equal(builderError(d,s),'',sub);
      }
    }
  }
  assert.equal(checked,42);
});
test('Domains during levels one to three grant the right training, spells, Channel Divinity options and counters',()=>{
  const b=build('Cleric','Tempest Domain',1);
  let s=projectBuild(b);
  assert.ok(power(s,'Wrath of the Storm').max>0);
  assert.ok(grant(s,'Fog Cloud')&&grant(s,'Thunderwave'));
  assert.ok(!grant(s,'Gust of Wind')&&!power(s,'Destructive Wrath'));
  assert.ok(power(sheet('Cleric','Tempest Domain',2),'Destructive Wrath'));
  s=sheet('Cleric','Tempest Domain',14);
  assert.ok(grant(s,'Shatter'));
  assert.equal(power(s,'Divine Strike').meta.damageType,'Thunder');
  assert.equal(power(s,'Divine Strike').meta.damage,'2d8');
  assert.ok(trainedWeapon(build('Cleric','War Domain',1),gearIndex.get('Greatsword')));
  assert.equal(power(sheet('Cleric','War Domain',1),'War Priest').meta.recovery,'long');
  const light=build('Cleric','Light Domain',8);light.classes[0].cantrips=['Sacred Flame'];
  s=projectBuild(light);
  assert.equal(power(s,'Warding Flare').meta.recovery,'long');
  assert.ok(grant(s,'Light'));
  assert.equal(s.details.spellbook.find(x=>x.name==='Sacred Flame').meta.damage,'2d8+'+derive(light).mods[4]);
  const knowledge=build('Cleric','Knowledge Domain',1);
  for(const k of knowledge.picks['Cleric.learning'])assert.equal(derive(knowledge).ranks[k],2);
});
test('Patron options expand the learnable list rather than creating free spells',()=>{
  const b=build('Warlock','The Archfey',1);
  assert.ok(available(b,'Sleep')&&!available(b,'Calm Emotions'));
  assert.ok(available(build('Warlock','The Archfey',3),'Calm Emotions'));
  assert.ok(available(build('Warlock','The Great Old One',1),'Dissonant Whispers'));
  assert.ok(available(build('Warlock','The Hexblade',1),'Shield'));
  const s=projectBuild(b);
  assert.ok(!grant(s,'Sleep'));
  assert.equal(power(s,'Fey Presence').meta.recovery,'short');
  assert.equal(power(sheet('Warlock','The Archfey',10),'Misty Escape').meta.recovery,'short');
  assert.ok(!power(sheet('Warlock','The Great Old One',1),'Entropic Ward'));
  assert.ok(power(sheet('Warlock','The Great Old One',6),'Entropic Ward'));
});
test('Earlier third-casters share limits on cross-school choices, with no restriction on cantrip schools',()=>{
  const b=build('Fighter','Eldritch Knight',3),c=b.classes[0];
  c.spells=['Sleep','Charm Person','Shield'];
  assert.deepEqual(spellProblems(b,c).spells,['Charm Person']);
  assert.ok(builderError(b));
  c.level=8;assert.equal(builderError(b),'');
  c.level=3;pruneChoices(b,c);assert.deepEqual(c.spells,['Sleep','Shield']);
  const rogue=build('Rogue','Arcane Trickster',3);
  assert.ok(grant(projectBuild(rogue),'Mage Hand'));
  assert.equal(rogue.classes[0].cantrips.length,2);
  assert.equal(rogue.classes[0].spells.length,3);
  assert.ok(!available(rogue,'Mage Hand'));
});
test('Moon forms, shadow magic and elemental disciplines have edition-specific powers and prerequisites',()=>{
  for(const level of [2,3,6,9,12,15,18,20]){
    const s=sheet('Druid','Circle of the Moon',level),f=power(s,'Wild Shape');
    assert.equal(f.meta.activation,'bonus');
    assert.equal(f.max,level<20?2:undefined);
    assert.ok(f.notes.includes('CR '+Math.max(1,Math.floor(level/3))));
    assert.equal(!!s.details.spellbook.find(x=>x.name==='Alter Self'&&x.meta.atWill),level>=14);
  }
  const shade=sheet('Monk','Way of Shadow',3);
  assert.ok(grant(shade,'Minor Illusion')&&power(shade,'Shadow Arts · Silence'));
  const b=build('Monk','Way of the Four Elements',11),p='Monk.disciplines';
  assert.ok(!descriptors(b).find(d=>d.key===p).options.includes('Breath of Winter'));
  b.picks[p]=['Flames of the Phoenix','Water Whip','Clench of the North Wind'];
  const s=projectBuild(b);
  assert.equal(power(s,'Flames of the Phoenix').meta.damage,'8d6');
  assert.equal(power(s,'Water Whip').meta.save,'dexterity');
  assert.ok(power(s,'Clench of the North Wind').notes.includes('3 ki'));
});
test('Imported and switched subclasses use the right names, unlock levels and dice',()=>{
  const old=mapBeyondCharacter({name:'Nim',classes:[{level:2,definition:{name:'Wizard',isLegacy:true},subclassDefinition:{name:'Divination'}}]});
  const b=draftFrom(old),c=b.classes[0];
  assert.equal(c.subclass,'School of Divination');
  assert.equal(power(projectBuild(b,old),'Portent').max,2);
  c.level=14;changeEdition(b,c,'2024');assert.equal(c.subclass,'Diviner');
  changeEdition(b,c,'2014');assert.equal(c.subclass,'School of Divination');
  assert.equal(power(sheet('Wizard',c.subclass,14),'Portent').max,3);
  assert.equal(power(sheet('Wizard','School of Abjuration',2),'Arcane Ward').max,7);
  assert.equal(power(sheet('Sorcerer','Wild Magic',1),'Wild Magic Surge').meta.damage,'1d100');
  assert.ok(!power(sheet('Fighter','Battle Master',7),'Know Your Enemy').max);
});
