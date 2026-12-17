import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSeed } from '../seed.mjs';
import { mergeLibrary } from '../public/store.mjs';
import { projectTable } from '../public/table.mjs';
import { createCampaign, delEntry, findEntries, roll } from '../public/shared.mjs';
import { advance, removeFighter, upsertFighter } from '../public/combat.mjs';

test('new campaigns start empty, and deleting a place clears all references', () => {
  const c = createCampaign('Game', 'Region');
  assert.deepEqual(c.entries, []);
  c.entries = [
    { id: 'a', type: 'location' },
    { id: 'b', type: 'npc', locationId: 'a' },
  ];
  c.links = [{ from: 'a', to: 'b' }];
  delEntry(c, 'a');
  assert.deepEqual(c.entries, [{ id: 'b', type: 'npc' }]);
  assert.deepEqual(c.links, []);
});
test('public window excludes private fields, unrelated map positions and hidden names', () => {
  const c = makeSeed();
  c.notes = 'Private';
  c.links = [{ from: 'mirror', to: 'alder', label: 'Private' }];
  c.entries[0].visible = false;
  c.entries[0].name = 'Private';
  c.entries[1].secret = 'Private';
  c.entries[1].tags = ['Private'];
  c.entries[1].portrait = 'Private';
  c.entries[2].mapId = 'elsewhere';
  c.maps = [{ id: 'elsewhere', name: 'Private', image: 'Private' }];
  const projection = projectTable(c, 'main');
  assert(!JSON.stringify(projection).includes('Private'));
  assert.equal(findEntries(projection.entries, 'private', true).length, 0);
  assert.equal(projection.map, '');
  assert.equal(projection.entries.length, 0);
  const known = c.entries[1];
  c.exploration = {
    aspect: 1.5,
    trail: [{ x: known.x, y: known.y, radius: 12, link: false }],
    known: [known.id],
    image: 'data:image/webp;base64,QQ==',
  };
  const travel = projectTable(c, 'main');
  assert.equal(
    travel.entries.find((e) => e.id === c.entries[2].id),
    undefined,
  );
  assert.equal(travel.entries.find((e) => e.id === known.id).x, known.x);
});
test('merge unrelated browser and MCP changes but reject two writers on one entry', () => {
  const base = { revision: 1, campaigns: [makeSeed()] },
    local = structuredClone(base),
    remote = structuredClone(base);
  local.campaigns[0].entries[0].notes = 'Browser';
  remote.campaigns[0].entries[1].name = 'Updated';
  remote.campaigns[0].notes = 'Prep';
  remote.revision++;
  const merged = mergeLibrary(base, local, remote);
  assert.equal(merged.revision, 2);
  assert.equal(merged.campaigns[0].entries[0].notes, 'Browser');
  assert.equal(merged.campaigns[0].entries[1].name, 'Updated');
  assert.equal(merged.campaigns[0].notes, 'Prep');
  remote.campaigns[0].entries.shift();
  assert.throws(() => mergeLibrary(base, local, remote), /Concurrent/);
});
test('initiative, turn boundaries and removal preserve the active combatant', () => {
  const { combat: c } = makeSeed();
  for (const initiative of [14, 8, 18]) upsertFighter(c, { id: String(initiative), initiative });
  assert.deepEqual(
    c.combatants.map((a) => a.initiative),
    [18, 14, 8],
  );
  advance(c, -1);
  assert.equal(c.turn, 0);
  assert.equal(c.round, 1);
  advance(c, 1);
  removeFighter(c, '18');
  assert.equal(c.combatants[c.turn].id, '14');
  advance(c, 1);
  advance(c, 1);
  assert.equal(c.round, 2);
  advance(c, -1);
  assert.equal(c.round, 1);
  assert.equal(c.turn, 1);
  removeFighter(c, '8');
  assert.equal(c.round, 2);
  assert.equal(c.turn, 0);
  removeFighter(c, '14');
  assert.equal(c.round, 1);
  assert.equal(c.turn, 0);
});
test('rolls support modifiers and reject invalid or oversized dice pools', () => {
  assert.equal(roll('2d6 + 4', () => 0.999).total, 16);
  assert.equal(roll('d20-1', () => 0).total, 0);
  for (const expr of ['0d8', '101d12', '2d1', 'd20+foo']) assert.throws(() => roll(expr));
});
