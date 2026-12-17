import test from 'node:test';
import assert from 'node:assert/strict';
import {
  templates,
  makePlan,
  mapSize,
  hit,
  bounds,
  buildingStamp,
  positionStamp,
  fitsStamp,
} from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const plans = templates.filter((m) => m[5]);
test('Furnished buildings have distinct layouts in a range of sizes, with named spaces and working levels', () => {
  const counts = { Shops: 22, Smithies: 11, Guildhouses: 12, Inns: 12, Houses: 14, Towers: 5 };
  for (const [type, minimum] of Object.entries(counts)) {
    const category = plans.filter((m) => m[5] === type);
    assert(category.length >= minimum, type);
    const sizes = category.map(([k]) => Math.max(...mapSize(k)));
    assert(sizes.some((n) => n <= 20) && sizes.some((n) => n > 30), type);
    const signatures = new Set();
    for (const [key] of category) {
      const { plan, entries } = makePlan(key, '', ...mapSize(key));
      checkInteriors({ entries, interiors: [plan] });
      assert(entries.length && entries.every((e) => e.visible === false && e.role && e.maxHp > 0), key);
      const outline = plan.floors[0].objects.filter((o) => o.kind === 'room' || o.outline);
      const signature = JSON.stringify(outline.map((o) => [o.w, o.h, o.x, o.y, o.outline]));
      assert(!signatures.has(signature), 'Repeated ground-floor geometry in ' + key);
      signatures.add(signature);
      const graph = new Map();
      for (const level of plan.floors) {
        const objects = level.objects,
          title = key + ' / ' + level.name;
        assert(objects.filter((o) => o.kind === 'prop').length >= 10, title);
        assert(
          objects.some((o) => o.name && (o.kind === 'room' || o.kind === 'floor')),
          title,
        );
        assert(
          objects.some((o) => o.kind === 'door'),
          title,
        );
        const structure = objects.filter((o) => o.kind === 'room' || o.kind === 'wall');
        for (const opening of objects.filter((o) => o.kind === 'door' || o.kind === 'window')) {
          assert(hit(structure, opening, 0.05), title + ' misplaced opening');
        }
        graph.set(level.id, new Set(objects.map((o) => o.toFloor).filter(Boolean)));
      }
      const visited = new Set([plan.floors[0].id]);
      for (const floor of visited)
        for (const link of graph.get(floor)) {
          assert(graph.get(link)?.has(floor), 'Missing return stairs in ' + key);
          visited.add(link);
        }
      assert.equal(visited.size, plan.floors.length, key);
    }
  }
});

test('Placing a storey copies only its cast, omits external floor links, and preserves scale at every edge', () => {
  for (const [key, , , count] of plans) {
    for (let i = 0; i < count; i++) {
      const stamp = buildingStamp(key, i, '', true);
      const empty = buildingStamp(key, i, '', false);
      const cast = stamp.objects.filter((o) => o.kind === 'token').map((o) => o.entryId);
      assert.deepEqual(new Set(cast), new Set(stamp.entries.map((e) => e.id)), key);
      assert(!empty.entries.length && !empty.objects.some((o) => o.kind === 'token'));
      assert(!stamp.objects.some((o) => o.toFloor));
      assert.equal(empty.objects.length, stamp.objects.length - cast.length);
      const ids = new Set(empty.objects.map((o) => o.id));
      assert(!stamp.objects.some((o) => ids.has(o.id)));
      for (const angle of [0, 90, 180, 270]) {
        const { plan } = makePlan(
          'blank',
          'Site',
          angle % 180 ? stamp.h : stamp.w,
          angle % 180 ? stamp.w : stamp.h,
        );
        const level = plan.floors[0];
        const objects = positionStamp(stamp, plan, { x: 0, y: plan.height }, angle);
        assert.equal(objects.length, stamp.objects.length);
        for (const o of objects) {
          const [l, t, r, b] = bounds(o);
          assert(
            l >= -0.001 && t >= -0.001 && r <= plan.width + 0.001 && b <= plan.height + 0.001,
            key + ' ' + o.asset,
          );
        }
        level.objects = objects;
        const c = { interiors: [plan], entries: stamp.entries };
        checkInteriors(c);
        const player = projectInterior(c, plan.id, level.id);
        assert.equal(player.entries.length, 0);
        assert.equal(player.interiors[0].floors[0].objects.length, empty.objects.length);
      }
    }
  }
  const stamp = buildingStamp('marmalade', 1, '', true);
  assert(!fitsStamp({ width: 22, height: 15 }, stamp.w, stamp.h));
  assert(fitsStamp({ width: 22, height: 15 }, stamp.w, stamp.h, 90));
  assert.deepEqual(positionStamp(stamp, { width: 12, height: 10 }, { x: 1, y: 1 }, 0), []);
});
