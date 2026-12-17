import test from 'node:test';
import assert from 'node:assert/strict';
import {
  shape,
  makePlan,
  hit,
  ordered,
  roomGroup,
  populatedBounds,
  textures,
} from '../public/interiors/model.mjs';
import { outdoorLabels, strokeShape, resizeStroke, groundSize } from '../public/interiors/outdoors.mjs';
import { outdoorTiles } from '../public/interiors/outdoor-tiles.mjs';
import { terrainColors } from '../public/interiors/terrain.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const route = (layer = 'path') => ({
  id: 'stroke-' + layer,
  ...strokeShape(
    [
      [10, 16],
      [22, 16],
    ],
    2,
    layer === 'path' ? 'cobble' : 'pine',
    layer,
  ),
});
const base = () => shape('floor', 16, 16, 32, 32, 0, { layer: 'ground', style: 'pine', locked: true });
test('Every outdoor material has art and renders below normal indoor flooring in any creation order', () => {
  assert.equal(Object.keys(outdoorLabels).length, 32);
  const road = route(),
    room = shape('room', 16, 16, 10, 8, 0, { style: 'oak' }),
    tile = shape('floor', 16, 16, 4, 4, 0, { style: 'tile' }),
    ground = base();
  for (const style of Object.keys(outdoorLabels)) {
    assert.equal(textures[style], outdoorLabels[style]);
    assert(outdoorTiles[style] || terrainColors[style]);
    const old = shape('floor', 16, 16, 30, 30, 0, { style }),
      brush = route('terrain');
    const oldRoom = shape('room', 16, 16, 30, 30, 0, { style });
    assert.deepEqual(ordered([room, tile, road, oldRoom]), [oldRoom, road, room, tile]);
    const order = ordered([room, tile, road, old, ground, brush]);
    assert.deepEqual(order, [ground, old, brush, road, room, tile]);
    assert.deepEqual(ordered([tile, room, road, ground, old]), [ground, old, road, tile, room]);
    assert.equal(hit(order, { x: 16, y: 16 }), tile);
    assert.equal(hit(order, { x: 19, y: 16 }), room);
    assert.equal(hit(order, { x: 22, y: 16 }), road);
    assert.deepEqual(roomGroup(order, room), [room, tile]);
    assert.equal(hit([ground], { x: 22, y: 16 }), null);
    assert.deepEqual(populatedBounds({}, { objects: [room, ground] }), [11, 12, 21, 20]);
  }
  assert.deepEqual(groundSize({ width: 512, height: 72 }), { x: 256, y: 36, w: 512, h: 72 });
});

test('Rotated paths and brush stamps use exact hits and retain their centerlines when widened', () => {
  const road = route();
  road.angle = 90;
  assert.equal(hit([road], { x: 16, y: 22.8 }), road);
  assert.equal(hit([road], { x: 16.98, y: 22.98 }), null);
  const wider = resizeStroke(road, 4);
  assert.equal(hit([wider], { x: 16.98, y: 22.98 }), wider);
  assert.deepEqual(resizeStroke(wider, 2), road);
  const dot = strokeShape([[14, 14]], 4, 'pine', 'terrain');
  assert.equal(hit([dot], { x: 14, y: 14 }), dot);
  assert.equal(hit([dot], { x: 15.9, y: 15.9 }), null);
  const bend = strokeShape(
    [
      [1, 1],
      [1, 15],
      [15, 15],
    ],
    2,
    'cobble',
    'path',
  );
  assert.equal(hit([bend], { x: 10, y: 15 }), bend);
  assert.equal(hit([bend], { x: 10, y: 3 }), null);
});
test('Player floors retain terrain geometry and depth while hiding private details and secret paths', () => {
  const { plan, entries } = makePlan('blank', 'Test', 32, 32);
  const level = plan.floors[0];
  const c = { entries, interiors: [plan] };
  const road = Object.assign(route(), { name: 'Private passage', note: 'secret' });
  level.objects = [
    shape('floor', 16, 16, 6, 6, 0, { style: 'oak' }),
    road,
    { ...route('terrain'), hidden: true },
    base(),
  ];
  checkInteriors(c);
  const player = projectInterior(c, plan.id, level.id);
  const shown = player.interiors[0].floors[0].objects;
  assert.deepEqual(
    ordered(shown).map((o) => o.style),
    ['pine', 'cobble', 'oak'],
  );
  assert.deepEqual(shown[1].route, road.route);
  assert.notEqual(shown[1].route, road.route);
  assert.equal(shown[1].pathWidth, 2);
  assert(!JSON.stringify(shown).match(/Private|secret/));
  for (const bad of [
    { route: [] },
    { route: [[0, 1.02]] },
    { route: [[0, 0.1, 'secret']] },
    { route: Array(1025).fill([0, 0]) },
    { pathWidth: 0 },
    { pathWidth: 33 },
    { kind: 'room' },
    { layer: 'indoor' },
    { layer: 'higher' },
  ]) {
    level.objects = [{ ...road, ...bad }];
    assert.throws(() => checkInteriors(c), /interior/);
  }
});
test('Premade baths keep inset pools above their indoor foundations and below furniture', () => {
  const { plan } = makePlan('hearthspring-baths');
  const pool = plan.floors[0].objects.find((o) => o.style === 'water');
  assert.equal(pool.layer, 'indoor');
  const orderedSurfaces = ordered(plan.floors[0].objects);
  assert(orderedSurfaces.indexOf(pool) > orderedSurfaces.findIndex((o) => o.style === 'marble'));
});
