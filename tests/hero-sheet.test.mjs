import test from 'node:test';
import assert from 'node:assert/strict';
import { heroSheet } from '../public/hero-sheet.mjs';

const hero = {
  id: 'hero', name: 'Kestrel', classLevel: 'Paladin 3 / Bard 2',
  scores: [19, 11, 16, 6, 13, 16], proficiency: 3, initiativeBonus: 0,
  maxHp: 49, resources: { hp: 39, temporary: 2 },
  attacks: [{ name: 'Sword', hit: 7, damage: '2d6+4', range: '5 ft.' }],
  details: {
    saves: { wisdom: { rank: 1 } },
    skills: { insight: { rank: 0.5 }, perception: { rank: 2 }, stealth: { override: -2 } },
    spellAbility: 'charisma', slots: { 1: { used: 1, max: 4 } },
    features: [{ name: 'First' }, { name: 'Second', uses: 10, max: 999 }],
  },
};

test('main sheet shares active checks, overrides, and follow-up dice with the tray', () => {
  const page = heroSheet(hero);
  assert.match(page, /Level 5/);
  assert.match(page, /Strength check · 1d20\+4/);
  assert.match(page, /Wisdom save · 1d20\+4/);
  assert.match(page, /Insight check · 1d20\+2/);
  assert.match(page, /Perception check · 1d20\+7/);
  assert.match(page, /Stealth check · 1d20-2/);
  assert.match(page, /Initiative · 1d20"/);
  assert.match(page, /<strong>17<\/strong>Passive Perception/);
  assert.match(page, /data-follow="2d6\+4" data-weapon="Sword"/);
  assert.doesNotMatch(heroSheet({ name: 'Blank' }), /data-do="sheetRoll"/);
});

test('actions and spells expose the same counts, including the correct feature index after filtering', () => {
  const actions = heroSheet(hero), spells = heroSheet(hero, { tab: 'spells' });
  for (const page of [actions, spells]) {
    assert.equal(page.match(/data-hero="slot" data-level="1"/g)?.length, 4);
    assert.match(page, /data-index="0" title="Restore level 1 spell slot"/);
    assert.match(page, /data-index="1" title="Use level 1 spell slot"/);
  }
  assert.match(spells, /Spell attack · 1d20\+6/);
  assert.match(spells, /Save DC<\/span><p class="hs-text">14<\/p>/);
  assert.equal(actions.match(/data-hero="feature" data-row="1"/g)?.length, 2);
  assert.match(actions, /data-index="9" title="Restore Second"/);
  assert.match(actions, /data-index="10" title="Use Second"/);
});

test('visible HP respects live zeros and locked HP leaves magic available', () => {
  const page = heroSheet(hero, { live: true, hp: 0, temporary: 0, success: 1, failure: 2, locked: true });
  assert.match(page, /data-hp-input="hp" value="0"[^>]+disabled/);
  assert.match(page, /data-hp-input="temporary" value="0"[^>]+disabled/);
  assert.match(page, /Death saves · 1 ✓ \/ 2 ×/);
  assert.match(page, /data-hero="damage" disabled/);
  assert.match(page, /data-hero="slot"/);
  assert.doesNotMatch(page, /data-hero="slot"[^>]+disabled/);
  assert.doesNotMatch(heroSheet(hero, { popped: true }), /data-hero="(?:pop|close)"/);
});

test('preview leaves only navigation and escapes character text across every section', () => {
  const unsafe = '<img src=x onerror="attack()">';
  const row = { name: unsafe, notes: unsafe, uses: 1, max: 2 };
  const e = { ...hero, name: unsafe, attacks: [{ hit: 7, name: unsafe, notes: unsafe }],
    details: { ...hero.details, spellbook: [row], features: [row], inventory: [row], background: unsafe, notes: unsafe } };
  for (const tab of ['actions', 'spells', 'inventory', 'features', 'background', 'notes', 'extras']) {
    const page = heroSheet(e, { tab, preview: true, player: true, extra: '<b>Extra tools</b>' });
    assert.doesNotMatch(page, /<img|data-do="sheetRoll"|data-hero="(?!tab")|data-hp-input/);
    assert.equal(page.includes('<b>Extra tools</b>'), tab === 'extras');
    assert.match(page, /&lt;img src=x onerror=&quot;attack\(\)&quot;&gt;/);
  }
});
