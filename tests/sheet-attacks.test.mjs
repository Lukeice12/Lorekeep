import test from 'node:test';
import assert from 'node:assert/strict';
import { mapBeyondFields, mergeSheet, saveSheet } from '../public/characters.mjs';
import { attacksFrom, attackFields } from '../public/attack-fields.mjs';
import { attackError, attackLimit } from '../public/sheet-attacks.mjs';
import { updateSheet, playerView } from '../lib/players.mjs';
import { validateLibrary } from '../lib/state.mjs';
import { display, seedTable } from './table-fixture.mjs';

const sword = {
  name: 'Lionheart*', hit: 7, damage: '2d6+4', range: 'Melee 5 ft.',
  notes: 'Slashing · Heavy, Two-Handed', dc: null,
};
const strike = {
  name: 'Unarmed Strike', hit: 7, damage: '5', range: '', notes: 'Bludgeoning', dc: null,
};
const seat = { id: 'alice', name: 'Alice', characterId: 'a', role: 'player' };

test('Beyond weapon rows use mixed numbering, keep damage types and merge duplicate PDF annotations once', () => {
  const pairs = [
    ['CharacterName', 'Rowan'], ['Passive1', '16'], ['Passive2', '11'],
    ['Page1.Wpn Name 2', 'Unarmed Strike'], ['Page1.Wpn2 AtkBonus ', '+7'],
    ['Page1.Wpn2 Damage ', '5 Bludgeoning'], ['Wpn Notes 2', ''],
    ['Wpn Name', 'Lionheart*'], ['Wpn1 AtkBonus', '+ 7'],
    ['Wpn1 Damage', '2D6 + 4\r\nSlashing'], ['Wpn Notes 1', 'Melee 5 ft., Heavy, Two-Handed'],
    ['Actions1', 'Class abilities are not attacks'], ['Wpn Name 3', ''], ['Wpn3 Damage ', '2d6'],
    ['Wpn Name 6', ''], ['Wpn6 AtkBonus', ''], ['CurrentHP', '7'],
  ];
  assert.deepEqual(mapBeyondFields([...pairs, ...pairs]), {
    name: 'Rowan', passive: 16, attacks: [sword, strike],
  });
});

test('Hit bonuses, save DCs, fixed damage and alternate field names stay distinct', () => {
  const { attacks } = mapBeyondFields([
    ['Weapon 1 Name', 'Knife'], ['Weapon 1 To Hit', '−2'], ['Weapon 1 Damage/Type', 'd4 − 1 / Piercing'],
    ['Weapon 1 Range', '20/60 ft.'],
    ['ActionName2', 'Blast'], ['ActionHit/DC2', 'DEX DC 15'], ['ActionDamage2', '2d8 Fire'],
    ['Attacks.3.Name', 'Trip'], ['Attacks.3.SaveDC', '14'], ['Attacks.3.Notes', 'Pushes the target 10 ft.'],
    ['Attack4Name', 'Smack Melee 5 ft.'], ['Attack4Bonus', '+0'], ['Attack4Damage', '0'],
    ['Wpn Name 6', 'Claw'], ['Wpn6 AtkBonus', '+4'], ['Wpn6 Damage', '2d6+2+1d4'],
  ]);
  assert.deepEqual(attacks, [
    {name:'Knife', hit:-2, damage:'1d4-1', range:'20/60 ft.', notes:'Piercing', dc:null},
    {name:'Blast', hit:null, damage:'2d8', range:'', notes:'Fire · DEX', dc:15},
    {name:'Trip', hit:null, damage:'', range:'', notes:'Pushes the target 10 ft.', dc:14},
    {name:'Smack', hit:0, damage:'0', range:'Melee 5 ft.', notes:'', dc:null},
    {name:'Claw', hit:4, damage:'', range:'', notes:'2d6+2+1d4', dc:null},
  ]);
  assert.equal(attackError(attacks), '');
  assert.deepEqual(mapBeyondFields([['Wpn Name','Spurious'], ['Wpn1 Damage', '999d20'],
    ['Wpn1 AtkBonus','+2 or +4'], ['Wpn2 Damage','1d4'], ['SpellAttackBonus', '+7']]), {details:{spellAttack:7}});
});

test('Refreshing a sheet keeps manually entered attacks and omitted details, including duplicate named variants', () => {
  const ranged = { ...sword, range: '15 ft.', hit: 1 };
  const old = { attacks: [sword, strike, ranged], maxHp: 28, resources: { hp: 9 } };
  assert.deepEqual(mergeSheet(old, { maxHp: 37 }).attacks, old.attacks);
  const parsed = mapBeyondFields([
    ['Wpn Name', 'Lionheart*'], ['Wpn1 AtkBonus', '+8'],
    ['Wpn Name 2', 'Lionheart*'], ['Wpn2 AtkBonus', '+2'],
    ['Wpn Name 3', 'Shortbow'], ['Wpn3 Damage', '1d6'],
  ]);
  const merged = mergeSheet(old, parsed);
  assert.deepEqual(merged.attacks, [
    { ...sword, hit: 8 }, strike, { ...ranged, hit: 2 },
    { name: 'Shortbow', hit: null, damage: '1d6', range: '', notes: '', dc: null },
  ]);
  assert.deepEqual(mergeSheet(merged, parsed), merged);
  assert.equal(old.attacks[0].hit, 7);
  assert.deepEqual(merged.resources, { hp: 9 });
});

test('Manual fields parse signed bonuses, normalize dice and support deleting individual or all rows', () => {
  const values = {
    attackFields: '1', attackName0: 'Lionheart*', attackHit0: '+7', attackDamage0: '2D6 + 4',
    attackRange0: 'Melee 5 ft.', attackNotes0: sword.notes,
    attackName3: 'Unarmed Strike', attackHit3: '7', attackDamage3: '5', attackNotes3: 'Bludgeoning',
  };
  assert.deepEqual(attacksFrom(values), [sword, strike]);
  const record = {};
  saveSheet(record, values);
  assert.deepEqual(record.attacks, [sword, strike]);
  saveSheet(record, { attackFields: '1' });
  assert.deepEqual(record.attacks, []);
  assert.throws(() => attacksFrom({...values, attackHit0: '7e1'}), /bonus/);
  assert.throws(() => attacksFrom({...values, attackDamage0: 'd1'}), /damage/);
  assert.throws(() => attacksFrom({...values, attackDc0: '0'}), /DC/);
  assert.doesNotMatch(attackFields({attacks:[{...sword, name:'<img onerror=alert()>', notes:'"><script>'}]}),
    /<img|<script>/);
});

test('Only the assigned sheet exposes attacks, stale saves fail, omitted attacks remain and explicit empty lists clear', () => {
  const c = seedTable(), view = member => playerView(c, member, display);
  const save = (version, updates) => updateSheet(c, seat, { version, sheet:{ name:'Rowan', ...updates } });
  const initial = view(seat);
  save(initial.version, { attacks:[sword, strike] });
  validateLibrary([c]);
  const updated = view(seat);
  assert.deepEqual(updated.sheet.attacks, [sword, strike]);
  assert.notEqual(updated.version, initial.version);
  assert.throws(() => save(initial.version, { attacks:[] }), /changed/);
  const other = { ...seat, id:'other', characterId:'b' };
  for (const member of [other, { ...seat, role:'spectator' }, { ...other, characterId:'' }])
    assert.doesNotMatch(JSON.stringify(view(member)), /Lionheart|Heavy, Two-Handed|Unarmed Strike/);
  save(updated.version, { ac: 17 });
  assert.deepEqual(c.entries[0].attacks, [sword, strike]);
  save(view(seat).version, { attacks: [] });
  assert.deepEqual(view(seat).sheet.attacks, []);
  assert.deepEqual(c.entries[0].resources, {hp:10, conditions:['Enchanted']});
});

test('Guest and DM saves reject malformed and oversized rows before persistence', () => {
  const c = seedTable(), initial = structuredClone(c);
  const version = playerView(c, seat, display).version;
  for (const attacks of [
    null, '1d20', [null], [1], [{...sword, secret:'private'}], [{...sword, notes:'a\nb'}],
    [{...sword, name:'  '}], [{...sword, hit:'7'}], [{...sword, dc:-1}], [{...sword, damage:'2d6+1d4'}],
    [{...sword, damage:'101d20'}], [{...sword, damage:'1d10001'}], [{...sword, damage:'999999'}],
    [{...sword, range:'x'.repeat(81)}], Array(attackLimit + 1).fill(sword),
  ]) {
    assert.throws(() => updateSheet(c, seat, { version, sheet: { name:'Changed', attacks } }));
    assert.deepEqual(c, initial);
    const invalid = structuredClone(c);
    invalid.entries[0].attacks = attacks;
    assert.throws(() => validateLibrary([invalid]));
  }
});
