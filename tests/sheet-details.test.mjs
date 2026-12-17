import test from 'node:test';
import assert from 'node:assert/strict';
import { detailFields, detailsFrom, detailsSummary, detailError } from '../public/sheet-details.mjs';
import { skills, saves } from '../public/rolls.mjs';
import { sheetThrow } from '../public/dice-tray.mjs';
import { playerView, updateSheet } from '../lib/players.mjs';
import { receives } from '../lib/sharing.mjs';
import { validateLibrary } from '../lib/state.mjs';
import { display, seedTable } from './table-fixture.mjs';

const sheet = {
  name: 'Kestrel', proficiency: 3, scores: [8, 18, 14, 16, 11, 12],
  details: {
    skills: {
      stealth: { rank: 2, bonus: -1 }, history: { rank: 0.5 }, 'animal handling': { override: 0 },
      athletics: { rank: 0 }, perception: { rank: 1, bonus: 2, override: -4 },
    },
    saves: { intelligence: { rank: 1, bonus: 1 }, wisdom: { rank: 2 } },
    spellAbility: 'intelligence', slots: { 1: { max: 4, used: 2 }, 9: { max: 0 } },
    inventory: [{ name: 'Ring', quantity: 0, equipped: false, attuned: true, notes: 'An heirloom.' }],
    spellbook: [{ name: 'Moonlight', level: 0, prepared: true }], features: [{ name: 'Reroll', max: 3, uses: 0 }],
    coins: { gp: 0, pp: 4 }, hitDice: '2 / 4 d8', inspiration: false, xp: 0, traits: 'Curious',
    background: 'Apprentice', languages: 'Dwarvish', notes: 'Ink\n& parchment',
  },
};

test('sheet rolls use all official skills and saves, training, extra modifiers and explicit totals', () => {
  const markup = detailsSummary(sheet);
  const rolls = new Map(Array.from(markup.matchAll(/data-id="([^"]+)"\s+data-person="Kestrel" data-roll-title="([^"]+)"/g),
    ([, id, title]) => [title, sheetThrow({ dataset: { id, rollTitle: title, person: sheet.name } }).formula]));
  assert.equal(rolls.size, 25);
  assert.equal(rolls.get('Stealth check'), '1d20+9');
  assert.equal(rolls.get('History check'), '1d20+4');
  assert.equal(rolls.get('Animal handling check'), '1d20');
  assert.equal(rolls.get('Perception check'), '1d20-4');
  assert.equal(rolls.get('Athletics check'), '1d20-1');
  assert.equal(rolls.get('Intelligence save'), '1d20+7');
  assert.equal(rolls.get('Wisdom save'), '1d20+6');
  assert.equal(rolls.get('Spell attack'), '1d20+6');
  assert.match(markup, /Save DC<\/small><div class="prose">14</);
  const editor = detailFields(sheet);
  for (const [group, names] of Object.entries({ skills, saves })) {
    for (const key of names) {
      for (const k of ['rank', 'bonus', 'override'])
        assert.ok(editor.includes(`name="detail.${group}.${key}.${k}"`));
    }
  }
  for (let level = 1; level <= 9; level++) assert.ok(editor.includes(`name="detail.slots.${level}.used"`));
  assert.match(editor, /name="detailFields"/);
  assert.doesNotMatch(editor, /name="(?:originStory|knownLanguages|notes|features|spells)"/);
});

test('missing scores or proficiency never cause false rolls, overrides work on partial sheets and preview stays inert', () => {
  assert.equal(detailsSummary({}), '');
  const partial = { scores: [null, 14], details: {
    skills: { stealth: { rank: 1 }, medicine: { override: -2 } },
    spellAbility: 'wisdom', spellAttack: 0, spellDc: 9,
  } };
  const summary = detailsSummary(partial);
  assert.doesNotMatch(summary, /data-roll-title="(?:Stealth check|Strength save)"/);
  assert.match(summary, /data-id="1d20-2"\s+data-person="" data-roll-title="Medicine check"/);
  assert.match(summary, /data-id="1d20"\s+data-person="" data-roll-title="Spell attack"/);
  assert.match(summary, /data-roll-title="Dexterity save"/);
  assert.doesNotMatch(detailsSummary(sheet, { preview: true }), /data-do=|<button/);
});

test('sparse form values preserve zero, false, emptied references and multiple item variants after removal', () => {
  assert.deepEqual(detailsFrom({ detailFields: '1', 'detail.saves.strength.rank': '', 'detail.coins.gp': '' }), {});
  const values = {
    detailFields: '1', 'detail.skills.stealth.rank': '2', 'detail.skills.stealth.bonus': '-1',
    'detail.skills.animal handling.override': '0', 'detail.saves.strength.rank': '0.5',
    'detail.coins.gp': '0', 'detail.coins.pp': '4', 'detail.slots.1.max': '4', 'detail.slots.1.used': '2',
    'detail.inspiration.present': '1', 'detail.xp': '0', 'detail.spellAbility': 'intelligence',
    'detail.inventory.1.name': 'Ring', 'detail.inventory.1.notes': 'An heirloom.',
    'detail.inventory.1.attuned': 'on', 'detail.inventory.1.equipped.present': '1', 'detail.inventory.1.quantity': '0',
    'detail.inventory.3.name': 'Ring', 'detail.inventory.3.notes': '', 'detail.inventory.3.notes.empty': '1',
    'detail.spellbook.2.name': 'Moonlight', 'detail.spellbook.2.level': '0', 'detail.spellbook.2.prepared': 'on',
    'detail.features': '1', 'detail.background': 'Apprentice', 'detail.languages': 'Dwarvish',
    'detail.notes': 'Ink\n& parchment', notes: 'DM note', originStory: 'DM background', 'detail.secret': 'forged',
  };
  assert.deepEqual(detailsFrom(values), {
    skills: { stealth: { rank: 2, bonus: -1 }, 'animal handling': { override: 0 } },
    saves: { strength: { rank: 0.5 } }, coins: sheet.details.coins,
    slots: { 1: { max: 4, used: 2 } }, inspiration: false, xp: 0, spellAbility: 'intelligence',
    inventory: [...sheet.details.inventory, { name: 'Ring', notes: '' }], spellbook: sheet.details.spellbook,
    features: [], background: 'Apprentice', languages: 'Dwarvish', notes: 'Ink\n& parchment',
  });
  assert.throws(() => detailsFrom({ ...values, 'detail.slots.1.used': '5' }), /slots/);
  assert.throws(() => detailsFrom({ ...values, 'detail.skills.stealth.bonus': '1e2' }), /stealth/);
  assert.throws(() => detailsFrom({ ...values, 'detail.inventory.3.name': ' ' }), /item/);
});

test('the detail allowlist rejects unsupported or oversized nested guest data without coercion', () => {
  assert.equal(detailError(sheet.details), '');
  assert.equal(detailError({ slots: { 1: { used: 1 } }, features: [{ name: 'Surge', uses: 2 }] }), '');
  for (const bad of [
    null, [], 0, 'x', { knownLanguages: 'All' }, { originStory: 'Member' }, { wealth: 1 }, { hp: 100 },
    { notes: 'x'.repeat(32769) }, { languages: 'a'.repeat(2001) }, { background: 'a\nb' }, { hitDice: '1\0d6' },
    { inspiration: 0 }, { spellAbility: 'INT' }, { spellAbility: { toString: 1 } }, { spellAttack: '3' },
    { xp: -1 }, { spellDc: -1 }, { coins: { gp: 1.5 } }, { coins: { gold: 2 } },
    { slots: { 0: { max: 2 } } }, { slots: { 1: { used: -1 } } }, { slots: { 3: { used: 5, max: 4 } } },
    { skills: { stealth: { rank: 3 } } }, { saves: { dexterity: { bonus: NaN } } }, { skills: { strength: {} } },
    { skills: { stealth: { secret: 5 } } }, { saves: { wisdom: null } }, { slots: { 1: { secret: 1 } } },
    { spellbook: [{ name: '!', level: 10 }] }, { features: [{ name: '!', uses: 2, max: 1 }] },
    { inventory: [{ name: '!', equipped: 1 }] }, { inventory: [{ name: '!', quantity: -1 }] },
    { inventory: [{ name: '!', price: 10 }] }, { inventory: [{}] }, { spellbook: [null] },
    { features: Array(101).fill({ name: '!' }) }, { spellbook: Array(200).fill({ name: '!', notes: 'a'.repeat(999), meta:{description:'a'.repeat(1500)} }) },
    JSON.parse('{"__proto__":{}}'), JSON.parse('{"skills":{"constructor":{}}}'),
  ]) assert.ok(detailError(bad));
});

test('untrusted names, personal notes and imported rows render as text in every view', () => {
  const text = '"><img src=x onerror=alert(1)></textarea><script>alert()</script>';
  const untrusted = { ...sheet, name: text, details: {
    ...sheet.details, notes: text, background: text, inventory: [{ name: text, notes: text }],
  } };
  for (const markup of [detailsSummary(untrusted), detailFields(untrusted)]) {
    assert.doesNotMatch(markup, /<img|<script/);
    assert.match(markup, /&lt;img/);
  }
});

test('personal sheet edits stay off the public view, market and handout permission checks', () => {
  const c = seedTable(), before = structuredClone(c);
  const member = { id: 'alice', name: 'Alice', characterId: 'a', role: 'player' };
  const { version } = playerView(c, member, display);
  const edit = details => updateSheet(c, member, { version, sheet: { name: 'Rowan', details } });
  assert.throws(() => edit({ ...sheet.details, inventory: [{ name: 'Coin', balance: 50 }] }));
  assert.deepEqual(c, before);
  const details = { ...sheet.details, languages: 'Abyssal', notes: 'Personal inscription' };
  edit(details);
  validateLibrary([c]);
  const hero = c.entries[0];
  assert.deepEqual(playerView(c, member, display).sheet.details, details);
  assert.equal(hero.notes, before.entries[0].notes);
  assert.deepEqual(c.economy, before.economy);
  assert.equal(receives({ audience: 'language', target: 'Abyssal' }, member, hero), false);
  assert.equal(receives({ audience: 'background', target: 'Apprentice' }, member, hero), false);
  assert.equal(receives({ audience: 'background', target: 'Sailor' }, member, hero), true);
  for (const other of [{ ...member, id: 'bob', characterId: 'b' }, { ...member, role: 'spectator' }])
    assert.doesNotMatch(JSON.stringify(playerView(c, other, display)), /Personal inscription|Moonlight|An heirloom/);
});
