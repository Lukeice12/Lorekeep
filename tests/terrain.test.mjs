import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makePlan,
  mapSize,
  templates,
  hit,
  bounds,
  drawShape,
  textures,
  shape,
  catalog,
} from '../public/interiors/model.mjs';
import { wallFace, polygon, ellipse } from '../public/interiors/terrain.mjs';
import { projectInterior, checkInteriors } from '../public/interiors/schema.mjs';

test('Each map fits its advertised size and has fresh IDs, private NPCs and known assets', () => {
  const keys = new Set(),
    counts = {},
    ids = new Set();
  for (const [key, , , n, category = 'Interiors'] of templates) {
    assert(!keys.has(key));
    keys.add(key);
    if (key === 'blank') continue;
    counts[category] = (counts[category] || 0) + 1;
    const [w, h] = mapSize(key);
    const { plan, entries } = makePlan(key, '', w, h);
    assert.equal(plan.floors.length, n);
    assert.equal(plan.width, w);
    assert.equal(plan.height, h);
    assert(entries.every((e) => !e.visible));
    for (const floor of plan.floors)
      for (const o of floor.objects) {
        const [l, t, r, b] = bounds(o);
        assert(
          l >= -0.001 && t >= -0.001 && r <= w + 0.001 && b <= h + 0.001,
          key + ' ' + (o.asset || o.kind),
        );
        if (o.kind === 'prop') assert(catalog.has(o.asset), o.asset);
        if (o.kind === 'room' || o.kind === 'floor')
          assert(Object.hasOwn(textures, o.style), key + ' ' + o.style);
        assert(!ids.has(o.id));
        ids.add(o.id);
      }
    assert(!makePlan(key).plan.floors.some((f) => f.objects.some((o) => ids.has(o.id))));
  }
  for (const [k, min] of Object.entries({ Wilderness: 11, Towns: 8, Interiors: 15, Coasts: 4, Dungeons: 7 }))
    assert(counts[k] >= min, k);
});
test('Fill traces closed walls and partitions with T junctions, excluding openings and the outside', () => {
  const wall = (x, y, a, b) => drawShape('wall', { x, y }, { x: a, y: b }, 'stone');
  const walls = [
    wall(0, 0, 20, 0),
    wall(0, 12, 20, 12),
    wall(0, 0, 0, 12),
    wall(20, 0, 20, 12),
    wall(7, 0, 7, 12),
  ];
  const first = wallFace(walls, { x: 2, y: 6 }),
    second = wallFace(walls, { x: 17, y: 6 });
  assert.equal(first.w, 7);
  assert.equal(first.h, 12);
  assert.equal(second.w, 13);
  assert(!wallFace(walls, { x: 21, y: 6 }));
  assert(!wallFace(walls.slice(1), { x: 2, y: 6 }));
  walls[0].hidden = true;
  assert(!wallFace(walls, { x: 17, y: 6 }));
});
test('Irregular floors keep accurate hits under rotation and cannot share private fields', () => {
  const { plan } = makePlan('blank');
  const level = plan.floors[0];
  const floor = shape('floor', 10, 10, 8, 4, 90, {
    outline: ellipse(0.5, 0.5, 0.5, 0.5),
    style: 'water',
    name: 'SECRET',
    note: 'SECRET',
  });
  level.objects.push(floor);
  const c = { entries: [], interiors: [plan] };
  checkInteriors(c);
  assert.equal(hit([floor], { x: 10, y: 13.9 }), floor);
  assert.equal(hit([floor], { x: 11.9, y: 13.9 }), null);
  const view = projectInterior(c, plan.id, level.id);
  assert.deepEqual(view.interiors[0].floors[0].objects[0].outline, floor.outline);
  assert(!JSON.stringify(view).includes('SECRET'));
  floor.hidden = true;
  assert.equal(projectInterior(c, plan.id, level.id).interiors[0].floors[0].objects.length, 0);
  for (const bad of [
    [],
    [
      [0, 0],
      [1, 1],
      [1.3, 1],
    ],
    [
      [0, 0],
      [1, 1],
      [1, 'text'],
    ],
    Array(1025).fill([0, 1]),
  ]) {
    floor.outline = bad;
    assert.throws(() => checkInteriors(c), /contour/);
  }
  assert.equal(
    polygon([
      [0, 0],
      [0, 2],
      [0, 6],
    ]),
    null,
  );
});
