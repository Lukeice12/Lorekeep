import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign } from '../public/shared.mjs';
import { changes } from '../public/changes.mjs';
import { draftFloorEdit, persist } from '../public/store.mjs';
import { recordBattle } from '../public/battle.mjs';
import { chargeStep, replaySteps } from '../public/interiors/march.mjs';
import { rememberExploration } from '../public/interiors/explore.mjs';
import { exploreFixture } from './explore-fixture.mjs';
import { hall, tableServer } from './table-fixture.mjs';
import { marketAction, decide } from '../public/economy.mjs';

test('a sparse local move reuses its read for market checks without granting offline approvals',async t=>{
  const {base,send,store,close} = await tableServer();
  t.after(close);
  const state = store.read();
  marketAction(state.campaigns[0],{characterId:'a'},
    {type:'withdraw',characterId:'a',accountId:'crate',itemId:'',quantity:50,unit:0},hall);
  store.write(state);
  const previous = store.read();
  let reads = 0;
  const read = store.read;
  store.read = () => { reads++; return read(); };
  const save = (revision,edits) => send(base,'/api/state',{revision,edits},null,'PUT');
  const edits = [[[0,'interiors',0,'floors',0,'objects',1,'x'],15.5]];
  assert.equal((await save(previous.revision,edits)).status,200);
  assert.equal(reads,2,'Only the patch base and the independent SQLite write snapshot are needed');
  assert.equal((await save(previous.revision,edits)).status,409);
  const current = store.read();
  const approved = structuredClone(current.campaigns);
  decide(approved[0],approved[0].economy.requests[0].id,true);
  const denied = await save(current.revision,changes(current.campaigns,approved));
  assert.equal(denied.status,409);
  assert.match(denied.data.error,/no longer reach/);
  assert.deepEqual(store.read(),current);
});

function fixture() {
  const { plan, entries } = exploreFixture();
  const other = { ...plan, id: 'town', floors: [{ id: 'square', name: 'Square', objects: [] }] };
  const c = { ...createCampaign('Game', 'Vale'), entries, interiors: [plan, other] };
  return { revision: 3, campaigns: [c, createCampaign('Second', 'Hills')] };
}
function freeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freeze(child);
  return Object.freeze(value);
}
function edit(state, objects, movement) {
  const [c] = state.campaigns, [plan] = c.interiors, [level, below] = plan.floors;
  const next = freeze({ ...plan, floors: [{ ...level, objects }, below] });
  const draft = draftFloorEdit(state, c.id, {
    level, next, accountMovement(combat, before, after) {
      movement = movement ? replaySteps(combat, movement) :
        chargeStep(combat, before, after, { entries: c.entries, dm: true, level });
    },
  });
  recordBattle(c, draft.current);
  return { ...draft, movement };
}
const pieces = state => state.campaigns[0].interiors[0].floors[0].objects;

test('one piece edit reuses unrelated maps and produces only the exact position change', () => {
  const state = freeze(fixture()), [c, inactive] = state.campaigns;
  const objects = pieces(state).map((o, i) => i === 3 ? { ...o, x: 14 } : o);
  const { current, next } = edit(state, objects);
  assert.equal(next.campaigns[1], inactive);
  assert.equal(current.entries, c.entries);
  assert.equal(current.interiors[1], c.interiors[1]);
  assert.equal(current.interiors[0].floors[1], c.interiors[0].floors[1]);
  assert.equal(pieces(next)[2], pieces(state)[2]);
  assert.deepEqual(changes(state.campaigns, next.campaigns),
    [[[0, 'interiors', 0, 'floors', 0, 'objects', 3, 'x'], 14]]);
});

test('a failed save can unlink deleted anchors without touching the live map or undo rows', async t => {
  const state = fixture(), [plan, other] = state.campaigns[0].interiors;
  const door = pieces(state)[2], stairs = plan.floors[1].objects[0];
  other.floors[0].objects.push({ ...door, destination: { bid: 'peak', fid: 'hall', anchorId: 'hidden-chest' } });
  delete stairs.toFloor;
  stairs.destination = { bid: 'peak', fid: 'hall', anchorId: 'hidden-chest' };
  door.destination = { bid: 'town', fid: 'square', anchorId: 'door' };
  const queued = pieces(state).find(o => o.entryId === 'Scout');
  queued.request = { action: 'door', fromX: queued.x, fromY: queued.y, doorId: 'door', state: 'open' };
  const restored = { ...door, destination: { bid: 'peak', fid: 'below', anchorId: 'gone' } };
  const objects = pieces(state).filter(o => o.id !== 'hidden-chest').map(o => o === door ? restored : o);
  const { next, current } = edit(freeze(state), objects);
  assert.equal(pieces(next)[2].destination, undefined);
  assert.equal(current.interiors[0].floors[1].objects[0].destination, undefined);
  assert.equal(current.interiors[1].floors[0].objects[0].destination, undefined);
  assert.equal(pieces(next).find(o => o.entryId === 'Scout').request, queued.request);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Write failed' }, { status: 500 }));
  await assert.rejects(persist(state, next), /Write failed/);
  assert.equal(restored.destination.anchorId, 'gone');
  assert.equal(door.destination.bid, 'town');
  assert.equal(stairs.destination.anchorId, 'hidden-chest');
  assert.equal(other.floors[0].objects[0].destination.anchorId, 'hidden-chest');
});

test('movement, area expiry and battle undo trimming cannot modify the old revision', async t => {
  const state = fixture(), [c] = state.campaigns;
  c.combat.strictMovement = true;
  c.combat.encounterId = 'battle';
  c.combat.combatants.push({ id: 'actor', entryId: 'Scout', name: 'Scout', walkSpeed: 10, conditions: [] });
  c.battleLog = Array.from({ length: 16 }, (_, i) => ({ id: 'event-' + i, patches: [] }));
  for (const p of c.interiors) p.floors[0].areas = [{ until: 1 }, { until: 3 }];
  const original = pieces(freeze(state));
  const move = x => original.map(o => o.entryId === 'Scout' ? { ...o, x } : o);
  assert.throws(() => edit(state, move(2.5)), /movement budget/);
  const { next, current, movement } = edit(state, move(7.5));
  assert.equal(current.combat.combatants[0].feetMoved, 5);
  assert.equal(current.battleLog.at(-1).patches, undefined);
  for (const p of current.interiors) assert.deepEqual(p.floors[0].areas, [{ until: 3 }]);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Write failed' }, { status: 500 }));
  await assert.rejects(persist(state, next), /Write failed/);
  assert.equal(c.combat.combatants[0].feetMoved, undefined);
  assert.deepEqual(c.battleLog.at(-1).patches, []);
  for (const p of c.interiors) assert.equal(p.floors[0].areas.length, 2);
  const undo = edit(freeze(next), original, movement);
  assert.equal(undo.current.combat.combatants[0].feetMoved, 0);
  const redo = edit(freeze(undo.next), pieces(next), undo.movement);
  assert.equal(redo.current.combat.combatants[0].feetMoved, 5);
});

test('sparse saves still validate all maps and respect same-floor conflicts', async t => {
  const state = freeze(fixture()), disk = structuredClone(state);
  const { next } = edit(state, pieces(state).map((o, i) => i === 3 ? { ...o, x: 14 } : o));
  disk.revision++;
  disk.campaigns[0].interiors[0].floors[1].name = 'New crypt';
  const fetch = t.mock.method(globalThis, 'fetch', async (url, { method, body }) => {
    if (method === 'GET') return Response.json(disk);
    const { revision, edits } = JSON.parse(body);
    if (revision !== disk.revision) return Response.json({ error: 'Conflict' }, { status: 409 });
    return Response.json({ base: revision, revision: revision + 1, steps: [edits] });
  });
  const invalid = structuredClone(next);
  invalid.campaigns[0].interiors[1].width = 0;
  await assert.rejects(persist(state, invalid), /interior size/);
  assert.equal(fetch.mock.callCount(), 0);
  const saved = await persist(state, next);
  assert.equal(saved.revision, 5);
  assert.equal(saved.campaigns[0].interiors[0].floors[1].name, 'New crypt');
  assert.equal(pieces(saved)[3].x, 14);
  pieces(disk)[3].x = 15;
  await assert.rejects(persist(state, next), error => error.draft === next && /changed elsewhere/.test(error.message));
  assert.equal(pieces(state)[3].x, 13.5);
});

test('empty party floors keep old memory, honor reveals and resume surveying on return', () => {
  const { c, floor } = exploreFixture();
  const scout = floor.objects.find(o => o.entryId === 'Scout');
  const guard = floor.objects.find(o => o.entryId === 'Guard');
  const rules = floor.exploration = { mode: 'party', radius: 4, movement: 'ask', remember: true };
  floor.objects = floor.objects.filter(o => o.kind !== 'token');
  assert.equal(rememberExploration(c), false);
  floor.objects.push(guard);
  assert.equal(rememberExploration(c), false);
  rules.reveal = [[3, 1, 6]];
  rules.cover = [[3, 1, 6]];
  assert.equal(rememberExploration(c), false);
  delete rules.cover;
  assert.equal(rememberExploration(c), true);
  assert.deepEqual(rules.memory, [{ viewer: null, tiles: [[3, 1, 6, 6]] }]);
  const saved = structuredClone(rules.memory);
  rules.reveal = [];
  floor.objects[0].style = 'water';
  assert.equal(rememberExploration(c), false);
  floor.objects.push(scout);
  c.combat = { combatants: [{ entryId: 'Scout', concealed: true, maskToken: true }] };
  assert.equal(rememberExploration(c), false);
  assert.deepEqual(rules.memory, saved);
  c.combat.combatants[0].concealed = false;
  assert.equal(rememberExploration(c), true);
  assert.notDeepEqual(rules.memory, saved);
  assert.equal(rememberExploration(c), false);
});
