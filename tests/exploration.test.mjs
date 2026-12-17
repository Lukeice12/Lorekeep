import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reached, knownToParty, shareLocation, playerAtlas, validFog } from '../public/exploration.mjs';

const step = (x, y, link = false) => ({ x, y, radius: 36, link });
const ground = (...trail) => ({ aspect: 2, trail, known: [], image: 'data:image/webp;base64,QQ==' });
function fixture() {
  const camp = {
    id: 'camp',
    name: 'Hideout',
    summary: 'A public story',
    secret: 'DM clue',
    type: 'location',
    visible: true,
    x: 10,
    y: 15,
  };
  const dungeon = { ...camp, id: 'd', name: 'Unseen crypt', x: 95, y: 100 };
  const island = { ...camp, id: 'island', mapId: 'east', name: 'Lighthouse' };
  const npc = {
    id: 'smith',
    type: 'npc',
    name: 'Smith',
    visible: true,
    summary: 'Blacksmith',
    ac: 19,
    notes: 'DM note',
    scores: [10, 8, 12, 16, 16, 16],
  };
  const c = {
    id: 'play',
    region: 'West',
    map: '/api/assets/private.png',
    maps: [{ id: 'east', name: 'East', image: '/art/coast.png' }],
    entries: [camp, dungeon, island, npc],
  };
  return { c, camp, dungeon, island };
}

test('Atlas sight has a circular radius and only connected journeys reveal the intervening terrain', () => {
  const trail = ground(step(10, 15), step(60, 15));
  assert(reached(trail, { x: 10, y: 25 }));
  assert(!reached(trail, { x: 10, y: 25.01 }));
  assert(reached(trail, { x: 15, y: 15 }));
  assert(!reached(trail, { x: 15.01, y: 15 }));
  assert(!reached(trail, { x: 35, y: 15 }));
  trail.trail[1].link = true;
  assert(reached(trail, { x: 35, y: 25 }));
  assert(!reached(trail, { x: 35, y: 26 }));
  assert(!reached(trail, { x: 66, y: 15 }));
  assert(!reached(trail, { x: undefined, y: 15 }));
});

test('Old visibility flags, reaching a pin, and a manually marked distant id cannot disclose locations', () => {
  const { c, camp, dungeon } = fixture();
  const blank = playerAtlas(c, 'main');
  assert.equal(blank.party, null);
  assert.equal(blank.map, '');
  assert.deepEqual(
    blank.entries.map((e) => e.id),
    ['smith'],
  );
  c.exploration = ground(step(10, 15));
  assert(!knownToParty(c, camp));
  assert.throws(() => shareLocation(c, dungeon, true), /Explore/);
  c.exploration.known.push(dungeon.id);
  assert(!knownToParty(c, dungeon));
  shareLocation(c, camp, true);
  assert(knownToParty(c, camp));
  camp.x = 79;
  assert(!knownToParty(c, camp));
  camp.x = 10;
  shareLocation(c, camp, false);
  assert(!knownToParty(c, camp));
  assert(!c.exploration.known.includes(camp.id));
});

test('Only the chosen map, last party position, shared pin and safe NPC details reach the table', () => {
  const { c, camp, island } = fixture();
  c.exploration = ground(step(10, 15), step(40, 70, true));
  c.maps[0].exploration = ground(step(10, 15));
  shareLocation(c, camp, true);
  assert(!knownToParty(c, island));
  shareLocation(c, island, true);
  const scene = playerAtlas(c, 'main');
  assert.deepEqual(scene.party, { x: 40, y: 70, radius: 36 });
  assert.equal(scene.map, c.exploration.image);
  assert.deepEqual(
    scene.entries.map((e) => e.id),
    ['camp', 'smith'],
  );
  assert.deepEqual(
    playerAtlas(c, 'east').entries.map((e) => e.id),
    ['island', 'smith'],
  );
  assert.doesNotMatch(
    JSON.stringify(scene),
    /Lighthouse|Unseen crypt|DM |private|coast|scores|"ac"|known|trail|\/api\/assets/,
  );
});

test('Corrupt exploration data cannot cause fallback to a raw map or reveal a location', () => {
  const { c, camp } = fixture();
  for (const invalid of [
    { image: c.map },
    { aspect: 0 },
    { trail: [step(-5, 15)] },
    { trail: [{ ...step(10, 15), radius: 900 }] },
    { known: null },
  ]) {
    c.exploration = { ...ground(step(10, 15)), known: [camp.id], ...invalid };
    assert(!validFog(c.exploration));
    assert(!knownToParty(c, camp));
    const scene = playerAtlas(c, 'main');
    assert.equal(scene.map, '');
    assert.equal(scene.party, null);
    assert.deepEqual(
      scene.entries.map((e) => e.id),
      ['smith'],
    );
  }
});
