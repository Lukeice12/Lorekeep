import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { callTool, tools } from '../lib/tools.mjs';
import { InputError, openStore } from '../lib/state.mjs';
import { editEconomy, account, makeItem } from '../public/economy.mjs';
import { worldState, saveEvent } from '../public/world-clock.mjs';
import { shape } from '../public/interiors/model.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';
import { estimateEncounter, suggestEncounters } from '../public/encounter-budget.mjs';
import { exploreFixture } from './explore-fixture.mjs';

const floor = { planId: 'peak', floorId: 'hall' };
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-mcp-dm-'));
  const file = join(dir, 'game.sqlite');
  const store = await openStore({ file });
  t.after(async () => {
    store.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const initial = store.read(), c = initial.campaigns[0], sample = exploreFixture();
  c.interiors = [sample.plan];
  sample.floor.objects.push(shape('prop', 3, 5, 1, 1, 0,
    { id: 'flame', asset: 'lantern', note: 'SECRET hidden compartment' }));
  sample.entries[0].ac = 15;
  sample.entries[0].maxHp = 30;
  sample.entries[0].resources = { hp: 24, temporary: 4, conditions: ['Chilled'] };
  c.entries.push(...sample.entries);
  c.combat = { round: 1, turn: 0, combatants: [] };
  saveEvent(c, { name: 'SECRET meeting', at: worldState(c).now + 90 });
  editEconomy(c, (draft) => {
    const party = account(draft, 'party');
    party.balance = 125;
    party.items.push(makeItem('Prism', 100, 1, 'Magic', 0, { secret: 'SECRET item' }));
  });
  store.write(initial);
  const read = (name, args = {}) => callTool(store, name, { campaignId: c.id, ...args });
  const write = (name, args = {}) => read(name, { revision: store.revision(), ...args });
  const campaign = () => store.read().campaigns[0];
  return { file, store, read, write, campaign, campaignId: c.id };
}

test('MCP floor queries and edits work together, respect revision checks and survive a new DB connection', async (t) => {
  const { read, write, store, file, campaign } = await fixture(t);
  const index = read('list_local_maps', { query: 'Crypt' });
  assert.equal(index.total, 1);
  assert.equal(index.maps[0].floors[0].lights, 1);
  assert.equal(read('inspect_floor', { ...floor, kind: 'token', offset: 1, limit: 1 }).objects[0].name, 'Guard the Brave');
  assert.equal(read('inspect_floor', { ...floor, kind: 'passage' }).objects[0].toFloor, 'below');
  const lamp = read('inspect_floor', { ...floor, kind: 'light' }).objects[0];
  assert.equal(lamp.lit, true);
  assert.match(lamp.note, /SECRET/);
  assert.equal(store.revision(), index.revision);
  const changed = write('edit_floor_object', { ...floor, objectId: lamp.id, lit: false });
  assert.equal(changed.object.lit, false);
  assert.throws(() => read('edit_floor_object', { ...floor, revision: index.revision, objectId: 'door', doorState: 'open' }),
    (e) => e.status === 409 && e.revision === changed.revision);
  assert.throws(() => write('edit_floor_object', { ...floor, objectId: 'door', doorState: 'open', lit: true }), /light/);
  assert.equal(store.revision(), changed.revision);
  assert.equal(read('inspect_floor', { ...floor, kind: 'door' }).objects[0].doorState, 'closed');
  write('edit_floor_object', { ...floor, objectId: 'door', doorState: 'broken' });
  assert.equal(read('inspect_floor', { ...floor, kind: 'door' }).objects[0].doorState, 'broken');
  write('edit_floor_object', { ...floor, objectId: 'door', doorState: 'open' });
  const placed = write('place_token', { ...floor, floorId: 'below', entryId: 'Scout', x: 4, y: 4 });
  assert(placed.created && placed.token.hidden);
  const moved = write('place_token', { ...floor, floorId: 'below', entryId: 'Scout', x: 5, y: 5,
    hidden: false, visionRadius: 4, darkvision: 6, lightRadius: 3 });
  assert.equal(moved.token.darkvision, 6);
  assert.equal(moved.token.lightRadius, 3);
  write('set_floor_exploration', { ...floor, floorId: 'below', mode: 'party', nightSight: true });
  assert.equal(read('inspect_floor', { ...floor, floorId: 'below' }).floor.exploration.nightSight, true);
  assert(!moved.created && !moved.token.hidden && moved.token.id === placed.token.id);
  assert.throws(() => write('place_token', { ...floor, entryId: 'Scout', x: 40, y: 7 }), /fit/);
  assert.throws(() => write('place_token', { ...floor, entryId: 'Guard', x: 4, y: 4, visionRadius: 5 }), /characters/);
  const marks = write('set_floor_exploration', { ...floor, mode: 'manual', movement: 'ask',
    area: { x: 7, y: 6, w: 2, h: 2, action: 'reveal' } });
  assert.equal(marks.floor.exploration.revealedSquares, 4);
  const scene = projectInterior(campaign(), 'peak', 'hall');
  assert.deepEqual(scene.entries.map((e) => e.id), ['Scout']);
  assert.doesNotMatch(JSON.stringify(scene), /SECRET|hidden-chest|Vault|Guard/);
  const other = await openStore({ file });
  try {
    const floors = other.read().campaigns[0].interiors[0].floors;
    assert.equal(floors[0].objects.find((o) => o.id === 'door').doorState, 'open');
    assert.equal(floors[0].objects.find((o) => o.id === 'flame').unlit, true);
    assert.equal(floors[1].objects.find((o) => o.entryId === 'Scout').visionRadius, 4);
    assert.equal(floors[1].objects.find((o) => o.entryId === 'Scout').darkvision, 6);
    assert.equal(floors[1].objects.find((o) => o.entryId === 'Scout').lightRadius, 3);
    assert.equal(floors[0].exploration.mode, 'manual');
  } finally { other.close(); }
});

test('Seeded MCP maps append atomically and retain both directions of floor links after edits', async (t) => {
  const { read, write, store, campaign } = await fixture(t);
  const rev = store.revision();
  const options = { kind: 'dungeon', seed: 'winter path', theme: 'forge', size: 'small', levels: 3, staff: true };
  for (const patch of [{ theme: 'oasis' }, { seed: ' ' }, { locationId: 'Scout' }, { levels: 6 }, { fog: 'false' }])
    assert.throws(() => write('generate_map', { ...options, ...patch }), InputError);
  assert.equal(store.revision(), rev);
  const first = write('generate_map', options);
  assert.equal(first.map.floors.length, 3);
  for (const f of first.map.floors) {
    assert.equal(f.exploration.mode, 'manual');
    assert.equal(f.exploration.movement, 'dm');
    const shared = projectInterior(campaign(), first.map.id, f.id).interiors[0].floors[0];
    assert.deepEqual(shared.sight, []);
    assert.deepEqual(shared.objects, []);
  }
  assert.equal(first.map.generation.seed, options.seed);
  assert(first.addedEntries.length && campaign().entries.filter((e) => first.addedEntries.includes(e.id)).every((e) => !e.visible));
  const planId = first.map.id, floorId = first.map.floors[0].id;
  const passage = read('inspect_floor', { planId, floorId, kind: 'passage' }).objects[0];
  assert.equal(passage.toFloor, first.map.floors[1].id);
  write('edit_floor_object', { planId, floorId, objectId: passage.id, hidden: true });
  write('set_floor_exploration', { planId, floorId, mode: 'party' });
  assert.equal(read('inspect_floor', { planId, floorId, objectId: passage.id }).objects[0].toFloor, passage.toFloor);
  assert(read('inspect_floor', { planId, floorId: passage.toFloor, kind: 'passage' }).objects.some((o) => o.toFloor === floorId));
  const second = write('generate_map', options);
  assert.notEqual(second.map.id, planId);
  assert.deepEqual(second.map.floors.map((f) => f.objects), first.map.floors.map((f) => f.objects));
  const town = write('generate_map', { kind: 'town', seed: 'spring', size: 'small', density: 'sparse', fog: false });
  assert(town.map.floors.length > 1);
  assert(town.map.floors.every((f) => f.exploration.mode === 'open'));
  assert(projectInterior(campaign(), town.map.id, town.map.floors[0].id).interiors[0].floors[0].objects.length);
  assert.equal(town.addedEntries.length, 0);
  assert.equal(read('list_local_maps').total, 4);
});

test('DM-only MCP reads reject players. World and treasury reads leave the campaign untouched', async (t) => {
  const { read, write, store } = await fixture(t);
  const revision = store.revision();
  for (const spec of tools.filter((t) => t.inputSchema.properties.audience?.enum.length === 1)) {
    assert(spec.annotations.readOnlyHint && !spec.annotations.openWorldHint);
    assert.throws(() => read(spec.name, { audience: 'players',
      ...(spec.name === 'inspect_floor' ? floor : {}), ...(spec.name === 'plan_encounter' ? { budget: 200 } : {}) }),
      /audience/);
  }
  assert.doesNotMatch(JSON.stringify(read('campaign_context', { audience: 'players' })), /SECRET|Prism|Mountain pass|treasury/);
  const purse = read('inspect_treasury', { accountId: 'party' });
  assert.equal(purse.account.coins, '1 gp 2 sp 5 cp');
  assert.equal(purse.items[0].secret, 'SECRET item');
  assert(read('inspect_treasury').accounts.some((a) => a.id === 'hero:Scout'));
  assert.equal(read('world_briefing').pending.events[0].due, false);
  assert.equal(read('estimate_travel', { miles: 3, terrain: 'Road', pace: 'Normal', mount: 'On foot' }).estimate.minutes, 60);
  assert.equal(store.revision(), revision);
  assert.equal(write('set_world', { advanceMinutes: 90, weather: 'Rain' }).dueEvents, 1);
  assert(read('world_briefing').pending.events[0].due);
  assert.equal(read('estimate_travel', { miles: 3 }).estimate.minutes, 75);
  const late = write('set_world', { date: { year: 2, month: 2, day: 1 }, time: '21:00', weather: 'Snow' });
  assert.equal(late.clock.night, true);
  assert.equal(late.clock.month, 2);
  assert.equal(late.clock.time, '21:00');
  assert.equal(write('set_world', { night: false }).clock.night, false);
  const before = store.revision();
  assert.throws(() => write('set_world', { time: '26:55' }), InputError);
  assert.throws(() => write('set_world', { date: { year: 10, month: 13, day: 1 } }), InputError);
  assert.throws(() => write('set_world', { time: '00:33', advanceMinutes: 30 }), InputError);
  assert.throws(() => write('set_world', { audience: 'players' }), InputError);
  assert.equal(store.revision(), before);
});

test('Raw XP suggestions, mixed encounters and health/turn changes reuse tracker rules', async (t) => {
  const { read, write, store, campaign } = await fixture(t);
  const creatures = [{ key: 'wolf', count: 2 }, { key: 'dire-wolf', count: 1 }];
  const estimate = estimateEncounter(creatures, 300);
  assert.equal(estimate.totalXp, 300);
  assert.throws(() => estimateEncounter([{ key: 'race-elf', count: 1 }], 100));
  assert.throws(() => estimateEncounter([{ key: 'wolf', count: 20 }, ...creatures], 9999));
  assert.deepEqual(suggestEncounters({ budget: 1 }), []);
  const options = read('plan_encounter', { budget: 300, query: 'wolf', creatures });
  assert.deepEqual(options.estimate, estimate);
  assert(options.suggestions.every((s) => s.totalXp <= 300 && s.count <= 8 && s.remaining >= 0));
  assert(options.suggestions.some((s) => s.key === 'wolf' && s.count === 6));
  assert.throws(() => write('add_encounter', { creatures, budget: 299 }), /exceeds/);
  assert.equal(options.revision, store.revision());
  const encounter = write('add_encounter', { creatures, budget: 300, entryIds: ['Scout'] });
  assert.equal(encounter.combatants.length, 4);
  assert.equal(new Set(encounter.combatants.map((a) => a.entryId)).size, 4);
  assert(campaign().entries.slice(-3).every((e) => e.type === 'npc' && !e.visible));
  assert.throws(() => write('add_encounter', { entryIds: ['Scout'] }), /already/);
  const scout = encounter.combatants.find((a) => a.entryId === 'Scout');
  assert.equal(scout.hp, 24);
  const updated = write('manage_combat', { action: 'update', actorId: scout.id,
    changes: { hpDelta: -7, conditions: ['Slowed'], initiative: 100 } });
  assert.equal(updated.combatants[0].hp, 21);
  assert.equal(updated.combatants[0].temporary, 0);
  assert.deepEqual(campaign().entries.find((e) => e.id === 'Scout').resources.conditions, ['Slowed']);
  assert.equal(write('manage_combat', { action: 'set_turn', actorId: scout.id }).turn, 0);
  assert.equal(write('manage_combat', { action: 'next' }).turn, 1);
  assert.equal(write('manage_combat', { action: 'previous' }).turn, 0);
});

test('A real stdio client sees the DM tools, observes writes and receives validation errors', async (t) => {
  const { file, store, campaignId } = await fixture(t);
  const child = spawn(process.execPath, [fileURLToPath(new URL('../mcp.mjs', import.meta.url))], {
    env: { ...process.env, DND_DB_PATH: file }, windowsHide: true,
  });
  const exit = once(child, 'close');
  const replies = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let id = 0;
  async function rpc(method, params = {}) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) + '\n');
    const response = JSON.parse((await replies.next()).value);
    assert.equal(response.id, id);
    return response.result;
  }
  try {
    await rpc('initialize', { protocolVersion: '2025-11-25' });
    const list = (await rpc('tools/list')).tools;
    assert(list.some((s) => s.name === 'world_briefing' && s.annotations.readOnlyHint));
    assert(list.some((s) => s.name === 'manage_combat' && !s.annotations.readOnlyHint));
    const args = { campaignId, revision: store.revision(), time: '03:25' };
    const write = () => rpc('tools/call', { name: 'set_world', arguments: args });
    const response = await write();
    assert.equal(JSON.parse(response.content[0].text).clock.night, true);
    assert.equal(store.read().campaigns[0].night, true);
    assert.equal((await write()).isError, true);
    const denied = await rpc('tools/call', { name: 'inspect_treasury', arguments: { campaignId, audience: 'players' } });
    assert.equal(denied.isError, true);
    assert.doesNotMatch(JSON.stringify(denied), /SECRET|Prism/);
  } finally {
    child.stdin.end();
    await exit;
  }
});
