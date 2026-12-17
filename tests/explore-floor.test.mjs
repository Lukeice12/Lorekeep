import assert from 'node:assert/strict';
import test from 'node:test';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { attemptAction, barriers, carryParty, clearRay, floorSight, paintMarks } from '../public/interiors/explore.mjs';
import { prop, shape } from '../public/interiors/model.mjs';
import { strokeShape } from '../public/interiors/outdoors.mjs';
import { exploreFixture } from './explore-fixture.mjs';

const view = (c, characterId) => projectInterior(c, 'peak', 'hall', { characterId });
const display = (c, who = 'Scout') => view(c, who).interiors[0].floors[0];
const rules = { mode: 'individual', radius: 8, movement: 'free' };
const move = { action: 'move', fromX: 8.5, fromY: 7.5, x: 11.5, y: 7.5 };

test('A manually hidden, rotated room hides props, labels and occupants even on an unfogged floor', () => {
  const { c, floor } = exploreFixture();
  floor.objects.push(shape('room', 13.5, 7.5, 3, 5, 90, { id: 'secret-room', hidden: true }));
  floor.objects.push(shape('floor', 13.5, 7.5, 1, 1, 0, { layer: 'ground', style: 'stone', id: 'hidden-patch' }));
  checkInteriors(c);
  const result = view(c);
  assert.deepEqual(result.entries.map((e) => e.id), ['Scout', 'Guide']);
  assert.doesNotMatch(JSON.stringify(result), /secret-room|hidden-|Vault|Guard|SECRET|chest|toFloor/);
  assert.equal(display(c).control, undefined);
  assert.equal(display(c).sight, undefined);
});

test('Personal sight is opt-in, clipped on the server and restricted to a shared character', () => {
  const { c, floor, door } = exploreFixture();
  floor.exploration = rules;
  floor.objects.push({ ...strokeShape([[4, 7], [19, 7]], 2, 'gravel', 'path'), id: 'private-route' });
  floor.template = { type: 'ping', x: 13, y: 7, size: 2, endX: 13, endY: 7, secret: 'SECRET' };
  checkInteriors(c);
  const first = display(c);
  assert.deepEqual(first.control, { tokenId: 'Scout-token', movement: 'free', pending: false });
  assert(first.objects.some((o) => o.id === 'door'));
  assert(first.objects.some((o) => o.kind === 'wall'));
  assert(first.objects.filter((o) => o.kind === 'floor').every((o) => o.x + o.w / 2 <= 10));
  assert.doesNotMatch(JSON.stringify(view(c, 'Scout')),
    /template|full-layout|long-wall|private-route|hidden-|Guide|Guard|Vault|SECRET|toFloor|visionRadius/);
  assert.deepEqual(view(c).entries, []);
  assert.deepEqual(display(c, 'Guard').sight, []);
  assert.equal(display(c, 'Guard').control, undefined);
  assert.deepEqual(view(c, 'Guide').entries.map((e) => e.id), ['Guard', 'Guide']);
  door.doorState = 'open';
  assert(display(c).template);
  assert.deepEqual(view(c, 'Scout').entries.map((e) => e.id), ['Scout', 'Guard']);
  assert.doesNotMatch(JSON.stringify(view(c, 'Scout')), /SECRET|actions|maxHp|"ac"|toFloor/);
  door.doorState = 'locked';
  assert(!display(c).template);
  door.hidden = true;
  door.doorState = 'open';
  assert.doesNotMatch(JSON.stringify(view(c, 'Scout')), /"door"|Guard/);
  c.entries[0].visible = false;
  assert.deepEqual(display(c).sight, []);
});

test('Party vision, individual ranges and explicit reveal, cover and restore respect private objects', () => {
  const { c, plan, floor, roster } = exploreFixture();
  floor.exploration = { ...rules, mode: 'party' };
  assert.equal(view(c).entries.length, 3);
  floor.objects.find((o) => o.entryId === 'Guide').visionRadius = 2;
  assert.equal(view(c).entries.length, 2);
  const rect = { x: 11, y: 6, w: 4, h: 3 };
  floor.exploration = paintMarks(plan, floor.exploration, rect, 'reveal');
  assert.equal(view(c).entries.length, 3);
  const secret = floor.objects.find((o) => o.id === 'hidden-chest');
  secret.hidden = true;
  assert.doesNotMatch(JSON.stringify(view(c)), /chest/);
  floor.exploration = paintMarks(plan, floor.exploration, rect, 'cover');
  assert.equal(view(c).entries.length, 2);
  floor.exploration = paintMarks(plan, floor.exploration, rect, 'restore');
  assert.deepEqual(floor.exploration.reveal, []);
  assert.deepEqual(floor.exploration.cover, []);
  floor.exploration = { ...rules, mode: 'manual' };
  assert.equal(display(c).objects.length, 0);
  assert.equal(floorSight(plan, floor, roster, 'Scout').sees(secret), false);
  floor.exploration = paintMarks(plan, floor.exploration, { x: 8.2, y: 7.2, h: 0, w: 0 }, 'reveal');
  assert.deepEqual(display(c).sight, [[7, 8, 9]]);
  checkInteriors(c);
});

test('The same openings govern sight, light and movement, including rotated rooms and windows', () => {
  const room = shape('room', 4, 4, 4, 4, 45);
  const from = { x: 4, y: 4 }, to = { x: 7, y: 7 };
  const door = shape('door', 4 + Math.SQRT2, 4 + Math.SQRT2, 1.5, 0.5, 135);
  for (const purpose of ['sight', 'light', 'move']) {
    assert(!clearRay(barriers([room, door], purpose), from, to));
    assert(clearRay(barriers([room, { ...door, doorState: 'open' }], purpose), from, to));
    assert.equal(clearRay(barriers([room, { ...door, kind: 'window' }], purpose), from, to), purpose !== 'move');
  }
});

test('Movement and interactions enforce ownership, walls, locked doors, range, origin and current approval', () => {
  const { plan, floor, roster, door } = exploreFixture();
  const act = (req, token = 'Scout-token', who = 'Scout', approve = false) =>
    attemptAction(plan, floor, roster, who, token, req, approve);
  const open = { action: 'door', fromX: 8.5, fromY: 7.5, doorId: 'door', state: 'open' };
  assert.equal(act(open), null);
  floor.exploration = rules;
  assert.equal(act(move), null);
  assert.equal(act(open, 'Guard-token', 'Guard'), null);
  assert.equal(act(open, 'Guide-token'), null);
  door.doorState = 'locked';
  assert.equal(act(open), null);
  door.doorState = 'closed';
  floor.objects = act(open);
  assert.equal(act({ ...move, x: 17.5 }), null);
  assert.equal(act({ ...move, fromX: 7 }), null);
  assert.equal(act({ ...move, x: 8.77 }), null);
  assert.equal(act(move).find((o) => o.entryId === 'Scout').x, 11.5);
  floor.exploration = { ...rules, movement: 'ask' };
  floor.objects = act({ ...move, role: 'dm' });
  const scout = floor.objects.find((o) => o.entryId === 'Scout');
  assert.equal(scout.x, 8.5);
  assert.deepEqual(scout.request, move);
  assert.equal(act(move), null);
  assert.equal(act(scout.request, scout.id, 'Scout', true).find((o) => o.id === scout.id).x, 11.5);
  floor.objects.find((o) => o.kind === 'door').doorState = 'closed';
  assert.equal(act(scout.request, scout.id, 'Scout', true), null);
});

test('Party transfer moves only PCs and preserves independent floor settings and existing NPCs', () => {
  const { c, plan, floor, below, roster } = exploreFixture();
  floor.exploration = rules;
  below.exploration = { ...rules, mode: 'manual' };
  const steps = floor.objects.find((o) => o.toFloor);
  const next = carryParty(plan, floor, steps, roster);
  checkInteriors({ ...c, interiors: [next] });
  const tokens = (f) => f.objects.filter((o) => o.kind === 'token');
  assert.deepEqual(tokens(next.floors[0]).map((o) => o.entryId), ['Guard']);
  assert.deepEqual(tokens(next.floors[1]).map((o) => o.entryId), ['Scout', 'Guide']);
  assert(tokens(next.floors[1]).every((o) => Math.hypot(o.x - steps.x, o.y - steps.y) < 3));
  assert.equal(next.floors[1].exploration.mode, 'manual');
  assert.equal(tokens(floor).length, 3);
});

test('Night sight requires a visible, lit emitter and clear sight to each illuminated square', () => {
  const { c, plan, floor, roster, door } = exploreFixture();
  const lamp = { ...prop('lantern', 11.5, 7.5), id: 'flame' };
  floor.objects.push(lamp);
  const normal = { ...rules, nightSight: true };
  floor.exploration = normal;
  const sees = (x, y) => floorSight(plan, floor, roster, 'Scout').sees({ x, y });
  checkInteriors(c);
  assert(sees(8.5, 6.5));
  assert(!sees(8.5, 5.5));
  assert(!sees(12.5, 7.5));
  assert.doesNotMatch(JSON.stringify(view(c, 'Scout')), /flame|Guard/);
  door.doorState = 'open';
  assert(sees(12.5, 7.5));
  assert.match(JSON.stringify(view(c, 'Scout')), /flame/);
  for (const key of ['hidden', 'unlit']) {
    lamp[key] = true;
    assert(!sees(12.5, 7.5));
    assert.doesNotMatch(JSON.stringify(view(c, 'Scout')), /flame|Guard/);
    delete lamp[key];
  }
  floor.exploration = { ...normal, cover: [[7, 11, 12]] };
  assert(!sees(12.5, 7.5));
  floor.exploration = normal;
  floor.objects.push(shape('room', 11.5, 7.5, 1, 1, 0, { hidden: true }));
  assert(!sees(8.5, 5.5));
  floor.objects.pop();
  Object.assign(lamp, { x: 6.5, y: 4.5 });
  assert(sees(4.5, 7.5));
  floor.objects.push(shape('wall', 5.5, 6, 2, 0.3, 0));
  assert(sees(6.5, 4.5));
  assert(!sees(4.5, 7.5));
  floor.exploration = rules;
  assert(sees(4.5, 7.5));
});

test('Darkvision is personal, carried light can be shared, and hidden carriers stay private', () => {
  const { c, plan, floor, roster, door } = exploreFixture();
  const scout = floor.objects.find((o) => o.entryId === 'Scout');
  const guide = floor.objects.find((o) => o.entryId === 'Guide');
  const walk = () => attemptAction(plan, floor, roster, 'Scout', scout.id, move);
  const knowsGuard = () => view(c, 'Scout').entries.some((e) => e.id === 'Guard');
  door.doorState = 'open';
  floor.exploration = { ...rules, nightSight: true };
  guide.x = 14.5;
  guide.darkvision = 8;
  assert(!knowsGuard());
  assert.equal(walk(), null);
  scout.darkvision = 4;
  assert(knowsGuard());
  assert(walk());
  delete scout.darkvision;
  guide.lightRadius = 4;
  checkInteriors(c);
  assert(knowsGuard());
  const projected = view(c, 'Scout');
  assert.doesNotMatch(JSON.stringify(projected), /darkvision|lightRadius|nightSight/);
  assert(projected.interiors[0].floors[0].objects.find((o) => o.id === guide.id).carryingLight);
  guide.hidden = true;
  assert(!knowsGuard());
  guide.hidden = false;
  c.entries.find((e) => e.id === 'Guide').visible = false;
  assert(!knowsGuard());
  scout.lightRadius = 5;
  assert(knowsGuard());
  door.doorState = 'locked';
  assert(!knowsGuard());
  assert.equal(walk(), null);
  floor.exploration = { ...floor.exploration, mode: 'manual' };
  assert.deepEqual(display(c).objects, []);
});

test('A broken door passes light, vision and movement until repaired or hidden, with no player state changes', () => {
  const { c, plan, floor, door, roster } = exploreFixture();
  floor.exploration = rules;
  door.doorState = 'broken';
  checkInteriors(c);
  const act = (request) => attemptAction(plan, floor, roster, 'Scout', 'Scout-token', request);
  assert(act(move));
  for (const purpose of ['move', 'sight', 'light'])
    assert(clearRay(barriers(floor.objects, purpose), { x: 8.5, y: 7.5 }, move));
  assert.equal(display(c).objects.find((o) => o.id === 'door').doorState, 'broken');
  for (const state of ['open', 'closed', 'locked', 'broken'])
    assert.equal(act({ action: 'door', doorId: door.id, fromX: 8.5, fromY: 7.5, state }), null);
  door.hidden = true;
  assert.equal(act(move), null);
  assert.doesNotMatch(JSON.stringify(view(c, 'Scout')), /broken|Guard/);
  door.hidden = false;
  door.doorState = 'closed';
  assert.equal(act(move), null);
});

test('Invalid fog state, door status, vision and oversized marks fail validation', () => {
  for (const patch of [
    { radius: 0 }, { movement: 'all' }, { mode: 'mist' }, { reveal: [[0, 0, 513]] }, { nightSight: 1 },
    { cover: [[1, 2, 3], [1, 2, 6]] }, { cover: [[0, 0, 1.2]] },
  ]) {
    const { c, floor } = exploreFixture();
    floor.exploration = { ...rules, ...patch };
    assert.throws(() => checkInteriors(c), /exploration/);
  }
  const { c, door } = exploreFixture();
  const scout = c.interiors[0].floors[0].objects.find((o) => o.entryId === 'Scout');
  for (const key of ['darkvision', 'lightRadius']) {
    scout[key] = 37;
    assert.throws(() => checkInteriors(c), /night sight range/);
    delete scout[key];
  }
  door.doorState = 'unlocked';
  assert.throws(() => checkInteriors(c), /door state/);
  delete door.doorState;
  door.visionRadius = 2;
  assert.throws(() => checkInteriors(c), /sight range/);
});
