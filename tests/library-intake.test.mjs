import assert from 'node:assert/strict';
import test from 'node:test';
import {sheetSelections,identifyOptions,compareOptions,parseOptions} from '../public/creator/library-intake.mjs';
import {indexLibrary,searchLibrary} from '../public/creator/library-index.mjs';
import {recordId,validRecord,freshCopy} from '../public/creator/library-records.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {paladin} from './hero-custom-fixture.mjs';

const index=indexLibrary(),rows=[...index.values()];
test('An exact name, category and printing always identify one or more options including the requested record',()=>{
  for(const entry of rows){
    const choices=identifyOptions(index,entry);
    assert.ok(choices.includes(entry),entry.id);
    assert.ok(choices.every(r=>r.kind===entry.kind));
  }
  assert.equal(searchLibrary(rows,{kind:'Class',sources:'starter'}).length,25);
  assert.equal(searchLibrary(rows,{kind:'Feat',sources:'starter'}).length,23);
});
test('Typed names and Character Builder lists keep multiple editions distinct and missing names visible',()=>{
  const text='Classes\nPaladin (2014)\nPaladin (2024)\nSubclasses\nOath of Devotion\nOath of the Open Sea\nSpells\nMelf’s Acid Arrow\t2024\nEquipment\nStaff of Defense\nPlate Armor\t2014\n<my mystery item>';
  const report=compareOptions(index,parseOptions(text));
  assert.equal(report.total,8);
  assert.equal(report.unresolved.length,2);
  assert.equal(report.unresolved[0].name,'Oath of Devotion');
  assert.deepEqual(report.unresolved[0].choices.map(x=>x.year).sort(),[14,24]);
  assert.equal(report.unresolved[1].choices.length,0);
  assert.deepEqual(report.matched.slice(0,2).map(r=>r.id),['class:14:Paladin','class:24:Paladin']);
  assert.ok(report.matched.find(r=>r.name==='Acid Arrow'&&r.year===24));
  assert.ok(report.matched.find(r=>r.name==='Oath of the Open Sea'));
  assert.ok(report.matched.find(r=>r.name==='Staff of Defense'));
  assert.equal(report.matched.at(-1).year,14);
  const items=compareOptions(index,parseOptions('Greatsword\nMelee Weapon\nADD\nLongsword\nMelee Weapon\nLegacy\nADD'));
  assert.deepEqual(items.matched.map(r=>r.id),['gear:24-greatsword','gear:14-longsword']);
  assert.equal(compareOptions(index,parseOptions('Cure Wounds\nCure Wounds','Spell',24)).matched.length,1);
  assert.equal(compareOptions(index,parseOptions('Staff of Defense','Equipment',24)).unresolved.length,1);
  assert.throws(()=>parseOptions(''),/Paste/);
  assert.throws(()=>parseOptions('x'.repeat(161)),/one option/);
  assert.throws(()=>parseOptions('Plate\n'.repeat(5001)),/5,000/);
});
test('Link intake selects builder options, keeps custom rolls and removes personal state and private writing',()=>{
  const sheet=mapBeyondCharacter(paladin());
  sheet.details.notes='PRIVATE NOTE';sheet.details.background='Haunted One';
  sheet.details.backstory='PRIVATE STORY';sheet.details.organizations='PRIVATE GUILD';
  sheet.details.companions=[{name:'PRIVATE BEAST'}];
  const before=structuredClone(sheet);
  const report=sheetSelections(sheet,index);
  const entries=report.matched.map(r=>r.value||{link:r.id});
  for(const name of ['Paladin','Oath of Devotion','Goliath','Haunted One','Create flowers','Remove doors and windows','Lionheart'])
    assert.ok(report.matched.some(r=>r.name===name),name);
  assert.ok(entries.every(validRecord));
  assert.equal(new Set(entries.map(recordId)).size,entries.length);
  assert.doesNotMatch(JSON.stringify(entries),/PRIVATE|Speak the oath|hitDice|sheetPortrait|characterId|beyondSync|attuned|equipped/);
  const flower=entries.find(e=>e.name==='Create flowers');
  assert.ok(freshCopy(flower,sheet).value.meta.hit!=null);
  assert.deepEqual(sheet,before);
});
