import test from 'node:test';
import assert from 'node:assert/strict';
import { reachSites } from '../public/atlas/reaches/lore.mjs';
import { makePlan, mapSize, templates } from '../public/interiors/model.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';

const regions = Object.groupBy(reachSites, site => site.region);
const ofKind = (region, kind) => regions[region].filter(site => site.kind === kind);

test('Four Reaches locations have stable unique keys, individual descriptions and separate DM leads', () => {
  for (const field of ['key', 'name', 'summary', 'secret']) {
    const seen = new Set();
    for (const site of reachSites) {
      const value = site[field]?.trim();
      assert(value && !seen.has(value), site.key + ' / ' + field);
      seen.add(value);
    }
  }
  for (const site of reachSites) {
    assert.match(site.key, /^reach-[a-z]+(?:-[a-z]+)*$/);
    assert.match(site.kind, /^[a-z]+$/);
    assert.equal(typeof site.hub, 'boolean');
    assert(!site.summary.includes(site.secret), site.key);
    assert.equal('direction' in site, site.kind === 'bridge', site.key);
  }
});

test('Each region has its own hub, settlement pattern and route through Wintercrown', () => {
  const expected = {
    heart: [44, 'Wintercrown', 'city'],
    north: [44, 'The Rolling Court', 'camp'],
    west: [60, 'Heartbough', 'treehouse'],
    east: [66, 'Lanternholm', 'town'],
    south: [100, 'Bellspire', 'city'],
  };
  assert.deepEqual(Object.keys(regions).sort(), Object.keys(expected).sort());
  for (const [region, [size, name, kind]] of Object.entries(expected)) {
    assert.equal(regions[region].length, size, region);
    const hubs = regions[region].filter(site => site.hub);
    assert.deepEqual(hubs.map(site => [site.name, site.kind]), [[name, kind]]);
    for (const type of ['encounter', 'dungeon']) assert(ofKind(region, type).length > 0, region);
  }
  assert.deepEqual(ofKind('heart', 'castle').map(site => site.name), ['The Glass Keep']);
  const bridges = reachSites.filter(site => site.kind === 'bridge');
  assert(bridges.every(site => site.region === 'heart'));
  assert.deepEqual(bridges.map(site => site.direction).sort(), ['east', 'north', 'south', 'west']);
  assert(!regions.west.some(site => ['city', 'town', 'village'].includes(site.kind)));
  assert(ofKind('west', 'treehouse').length >= 30);
  assert(ofKind('north', 'town').length <= 3 && ofKind('north', 'convoy').length >= 10);
  assert(ofKind('east', 'town').length >= 10);
  for (const type of ['city', 'town', 'village', 'farm']) assert(ofKind('south', type).length >= 10);
  for (const type of ['station', 'canal']) assert(ofKind('south', type).length >= 5);
});

test('Every referenced local map builds with real floors and no staff or NPC records', () => {
  const playable = new Map(templates.filter(([key]) => key !== 'blank').map(row => [row[0], row[3]]));
  const used = new Set();
  for (const site of reachSites) {
    const keys = [site.template, ...site.extras];
    assert(site.extras.length > 0, site.key);
    assert.equal(new Set(keys).size, keys.length, site.key);
    for (const key of keys) {
      assert(playable.has(key), site.key + ' / ' + key);
      used.add(key);
    }
  }
  assert(new Set(reachSites.map(site => site.template)).size >= 150);
  // Build once per distinct layout, even when several locations offer it.
  for (const key of used) {
    const { plan, entries } = makePlan(key, '', ...mapSize(key), '', false);
    assert.deepEqual(entries, [], key);
    assert.equal(plan.floors.length, playable.get(key), key);
    for (const floor of plan.floors) {
      assert(floor.objects.length > 0 && !floor.objects.some(obj => obj.kind === 'token'), key);
    }
    checkInteriors({ entries, interiors: [plan] });
  }
});
