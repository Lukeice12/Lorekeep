import test from 'node:test';
import assert from 'node:assert/strict';
import { steamLore, steamAliases } from '../public/steam-lore.mjs';
import { makePlan, mapSize, templates } from '../public/interiors/model.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';

test('Steam atlas keeps the 17 city names, two dungeons and rift under stable keys', () => {
  const names = {
    kana: 'Kana', graindonedain: 'Graindonedain', granda: 'Granda', ahenia: 'Ahenia',
    akhmedella: 'Akhmedella', 'holy-city': 'The Holy City', 'city-of-rain': 'The City of Rain',
    'city-of-blood': 'The City of Blood', leinum: 'Leinum', xinagaom: 'Xinagaom', satus: 'Satus',
    lilium: 'Lilium', vernie: 'Vernie', purlpurn: 'Purlpurn', nym: 'Nym',
    zenopolitan: 'Zenopolitan', dashnormantica: 'Dashnormantica',
    'sky-tower': 'The Sky Tower', 'drowned-eye': 'The Drowned Eye', 'great-scar': 'The Great Scar',
  };
  assert.deepEqual(Object.fromEntries(Object.entries(steamLore).map(([k, v]) => [k, v.name])), names);
  assert.deepEqual(Object.keys(steamAliases).sort(), Object.keys(names).sort());
  assert(steamAliases.ahenia.includes('alhenia'));
  assert(steamAliases.xinagaom.includes('xinagoam'));
});

test('Each place has three landmarks, a distinct public description and a separate DM lead', () => {
  const prose = new Set();
  for (const [slug, site] of Object.entries(steamLore)) {
    assert.equal(site.landmarks.length, 3, slug);
    for (const list of [site.landmarks, steamAliases[slug]]) {
      assert(list.every(text => text.trim()), slug);
      assert.equal(list.length, new Set(list).size, slug);
    }
    for (const text of [site.summary, site.secret]) {
      assert(text.trim() && !prose.has(text), slug);
      prose.add(text);
    }
    assert(!site.summary.includes(site.secret), slug);
    const sentences = site.summary.match(/[.!?](?=\s|$)/g);
    assert(sentences?.length >= 2 && sentences.length <= 3, slug);
  }
});

test('Every supplemental map builds with playable floors and no NPCs', () => {
  const maps = new Map(templates.filter(([id]) => id !== 'blank').map(row => [row[0], row[3]]));
  for (const [slug, site] of Object.entries(steamLore)) {
    assert(site.extras.length >= 3 && site.extras.length <= 6, slug);
    assert.equal(new Set(site.extras).size, site.extras.length, slug);
    for (const key of site.extras) {
      const label = slug + ' / ' + key;
      assert(maps.has(key), label);
      const { plan, entries } = makePlan(key, '', ...mapSize(key), '', false);
      assert.deepEqual(entries, [], label);
      assert.equal(plan.floors.length, maps.get(key), label);
      for (const level of plan.floors) {
        assert(level.objects.length > 0, label);
        assert(!level.objects.some(o => o.kind === 'token'), label);
      }
      checkInteriors({ entries, interiors: [plan] });
    }
  }
});
