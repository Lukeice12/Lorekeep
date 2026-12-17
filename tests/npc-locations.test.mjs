import test from 'node:test';
import assert from 'node:assert/strict';
import { npcLocations } from '../public/npc-locations.mjs';
import { createCampaign } from '../public/shared.mjs';
import { saveSchedule, setClock } from '../public/world-clock.mjs';
import { queueReserve, releaseReserve } from '../public/battle.mjs';
import { removeFighter, upsertFighter } from '../public/combat.mjs';

const npc = id => ({ id, type: 'npc', name: 'Rook' });
const token = (id, entryId) => ({ id, entryId, kind: 'token' });

test('All placements stay distinct across floors and maps, including hidden layers and hidden tokens', () => {
  const entry = { ...npc('bird'), bestiaryKey: 'raven' };
  const inn = {
    id: 'inn',
    floors: [
      { id: 'hall', objects: [token('one', 'bird'), { ...token('two', 'bird'), hidden: true }] },
      { id: 'cellar', layers: [{ id: 'token', hidden: true }], objects: [token('three', 'bird')] },
    ],
  };
  const tower = {
    id: 'tower',
    floors: [{
      id: 'hall', layers: [{ id: 'private', hidden: true }],
      objects: [{ ...token('one', 'bird'), layerId: 'private' }],
    }],
  };
  const c = { entries: [entry], interiors: [inn, tower] };
  const before = structuredClone(c);
  const rows = npcLocations(c);
  assert.deepEqual(c, before);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].entry, entry);
  const placements = rows[0].tokens;
  assert.deepEqual(placements.map(p => p.hidden), [false, true, true, true]);
  for (const [i, plan, floor, index] of [[0, inn, 0, 0], [1, inn, 0, 1], [2, inn, 1, 0], [3, tower, 0, 0]]) {
    assert.equal(placements[i].plan, plan);
    assert.equal(placements[i].level, plan.floors[floor]);
    assert.equal(placements[i].token, plan.floors[floor].objects[index]);
  }
});

test('Rebuilding after moves, removals and reassignment ignores unused entries, props, PCs and stale links', () => {
  const a = npc('a'), b = npc('b'), hero = { id: 'hero', type: 'character' };
  const yard = { id: 'yard', objects: [
    token('first', a.id), token('pc', hero.id), token('missing', 'deleted'),
    { kind: 'prop', entryId: b.id },
  ] };
  const loft = { id: 'loft', objects: [] };
  const c = { entries: [a, b, hero], interiors: [{ id: 'barn', floors: [yard, loft] }] };
  assert.deepEqual(npcLocations(c).map(row => row.entry), [a]);
  loft.objects.push(yard.objects.shift());
  assert.equal(npcLocations(c)[0].tokens[0].level, loft);
  loft.objects[0].entryId = b.id;
  assert.deepEqual(npcLocations(c).map(row => row.entry), [b]);
  loft.objects.pop();
  assert.deepEqual(npcLocations(c), []);
});

test('Location hints follow the clock, including midnight, home fallback and missing places, without moving tokens', () => {
  const c = createCampaign('Crossing', 'Vale');
  const home = { id: 'home', type: 'location' }, inn = { id: 'inn', type: 'location' };
  const a = { ...npc('a'), locationId: home.id }, b = npc('b');
  c.entries = [a, b, home, inn, { ...npc('stale'), locationId: 'missing' }, { ...npc('wrong'), locationId: a.id }];
  assert.deepEqual(npcLocations(c), [{ entry: a, tokens: [], fighter: null, reserve: null, location: home, scheduled: false }]);
  assert.equal(c.world, undefined);
  const marker = token('one', a.id);
  c.interiors = [{ id: 'barn', floors: [{ id: 'loft', objects: [marker] }] }];
  for (const entry of [a, b]) saveSchedule(c, entry.id, '', [
    { time: 0, locationId: inn.id, activity: 'Night shift' },
    { time: 480, locationId: '', activity: 'Rest' },
    { time: 1080, locationId: 'gone', activity: 'Evening shift' },
  ]);
  setClock(c, 0);
  const night = npcLocations(c);
  assert.deepEqual(night.map(row => row.entry), [a, b]);
  assert.ok(night.every(row => row.scheduled && row.location === inn));
  assert.equal(night[0].tokens[0].token, marker);
  setClock(c, 480);
  assert.deepEqual(npcLocations(c).map(row => [row.location, row.scheduled]), [[home, false]]);
  setClock(c, 1080);
  const evening = npcLocations(c);
  assert.equal(evening.length, 1);
  assert.equal(evening[0].location, null);
  assert.equal(evening[0].scheduled, false);
  assert.equal(evening[0].tokens[0].token, marker);
});

test('Combat and reserves link by entry ID and track reinforcements without adding duplicate rows', () => {
  const c = createCampaign('Crossing', 'Vale');
  const a = npc('a'), b = npc('b');
  c.entries = [a, b, npc('unused'), { id: 'hero', type: 'character' }];
  const fighter = entryId => ({ id: 'turn-' + entryId, entryId, name: 'Rook', initiative: 8, hp: 10, maxHp: 10, ac: 11, conditions: [] });
  const active = fighter(a.id);
  c.combat.combatants = [active, fighter('hero'), fighter(''), fighter('missing')];
  const waiting = queueReserve(c.combat, fighter(b.id), { trigger: 'round', round: 2 });
  const rows = npcLocations(c);
  assert.deepEqual(rows.map(row => row.entry), [a, b]);
  assert.equal(rows[0].fighter, active);
  assert.equal(rows[1].reserve, waiting.fighter);
  c.interiors = [{ id: 'barn', floors: [{ id: 'loft', objects: [token('one', b.id)] }] }];
  releaseReserve(c.combat, waiting.id, upsertFighter);
  removeFighter(c.combat, active.id);
  const after = npcLocations(c);
  assert.equal(after.length, 1);
  assert.equal(after[0].fighter, c.combat.combatants.find(f => f.entryId === b.id));
  assert.equal(after[0].reserve, null);
  assert.equal(after[0].tokens.length, 1);
});
