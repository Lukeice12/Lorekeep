import test from 'node:test';
import assert from 'node:assert/strict';
import { ancestries } from '../public/ancestries.mjs';

test('ancestry catalogue covers familiar choices and broad filter groups', () => {
  const names = new Set(ancestries.map((entry) => entry.name));
  assert.ok(names.size >= 60);
  for (const name of [
    'Human', 'Elf', 'Dwarf', 'Halfling', 'Gnome', 'Dragonborn', 'Tiefling', 'Half-Elf',
    'Half-Orc', 'Orc', 'Goblin', 'Aasimar', 'Air Genasi', 'Earth Genasi', 'Fire Genasi',
    'Water Genasi', 'Tabaxi', 'Kobold', 'Goliath', 'Satyr', 'Minotaur', 'Centaur', 'Kenku',
    'Firbolg', 'Turtlefolk', 'Changeling',
  ]) {
    assert.ok(names.has(name), name);
  }
  const families = Object.groupBy(ancestries, (entry) => entry.family);
  assert.ok(Object.keys(families).length >= 6 && Object.keys(families).length <= 10);
  for (const [family, entries] of Object.entries(families)) assert.ok(entries.length > 1, family);
});

test('player reference entries have complete fields, size, speed and limited house traits', () => {
  for (const entry of ancestries) {
    assert.deepEqual(Object.keys(entry).sort(), ['family', 'name', 'size', 'speed', 'summary', 'trait']);
    for (const value of Object.values(entry)) {
      assert.equal(typeof value, 'string', entry.name);
      assert.ok(value.trim() && value === value.trim(), entry.name);
    }
    assert.match(entry.size, /^(Small|Medium)$/, entry.name);
    assert.match(entry.speed, /^[1-9]\d* ft\.$/, entry.name);
    assert.match(entry.trait, /\b(?:short|long) rest\b/i, entry.name);
  }
});

test('names, descriptions and mechanics are distinct across the catalogue', () => {
  for (const field of ['name', 'summary', 'trait']) {
    const seen = new Set();
    for (const entry of ancestries) {
      const value = entry[field].toLowerCase().replace(/[^a-z0-9]/g, '');
      assert.ok(!seen.has(value), `Duplicate ${field} on ${entry.name}`);
      seen.add(value);
    }
  }
});
