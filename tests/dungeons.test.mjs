import test from 'node:test';
import assert from 'node:assert/strict';
import {
  templates,
  makePlan,
  mapSize,
  linkedFloors,
  ordered,
  hit,
  catalog,
} from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const delves = templates.filter((m) => m[4] === 'Dungeons' && m[8]);

test('The dungeon catalog offers distinct plans, settings and depths', () => {
  assert(delves.length >= 25);
  assert.deepEqual(
    new Set(delves.map((m) => m[8])),
    new Set(['Strongholds', 'Crypts', 'Temples', 'Arcane', 'Waterworks', 'Caverns']),
  );
  assert.deepEqual(new Set(delves.map((m) => m[3])), new Set([2, 3, 4, 5, 8]));
  assert.equal(new Set(delves.map((m) => m[1])).size, delves.length);
  const shapes = new Set();
  for (const [key, , , depth] of delves) {
    const size = mapSize(key);
    const { plan } = makePlan(key, '', ...size);
    assert.deepEqual([plan.width, plan.height], size);
    assert.equal(plan.floors.length, depth);
    for (const f of plan.floors) {
      const shape = f.objects
        .filter((o) => ['room', 'floor', 'wall', 'door'].includes(o.kind))
        .map((o) => [o.kind, o.x, o.y, o.w, o.h, o.angle, o.outline, o.route]);
      const signature = JSON.stringify(shape);
      assert(!shapes.has(signature), key + ' repeated architecture on ' + f.name);
      shapes.add(signature);
    }
  }
});

test('All dungeon levels can be reached and all stairs have a return landing with or without NPCs', () => {
  for (const [key] of delves)
    for (const staff of [false, true]) {
      const { plan, entries } = makePlan(key, '', ...mapSize(key), '', staff);
      assert.equal(entries.length > 0, staff, key);
      assert(entries.every((e) => !e.visible));
      const campaign = { entries, interiors: [plan] };
      checkInteriors(campaign);
      const seen = new Set([plan.floors[0]]);
      for (const f of seen) {
        const marker = key + ' · ' + f.name;
        const passages = f.objects.filter((o) => o.toFloor);
        assert(passages.length, marker);
        const destinations = linkedFloors(plan, f);
        assert.equal(destinations.length, new Set(passages.map((o) => o.toFloor)).size, marker);
        for (const o of passages) {
          const dest = destinations.find((l) => l.id === o.toFloor);
          assert(dest, marker);
          assert(
            dest.objects.some(
              (b) => b.toFloor === f.id && Math.abs(b.x - o.x) < 0.01 && Math.abs(b.y - o.y) < 0.01,
            ),
            marker,
          );
          seen.add(dest);
        }
      }
      assert.equal(seen.size, plan.floors.length, key);
    }
});

test('Staircases are selectable and door approaches are clear of furnishings', () => {
  for (const [key] of delves) {
    const { plan } = makePlan(key, '', ...mapSize(key));
    for (const f of plan.floors) {
      const objects = ordered(f.objects);
      const solid = objects.filter(
        (o) => o.kind === 'prop' && catalog.get(o.asset).layer !== 'rug' && o.asset !== 'portico',
      );
      for (const o of objects) {
        const marker = key + ' · ' + f.name + ' (' + o.x + ', ' + o.y + ')';
        if (o.toFloor) assert.equal(hit(objects, o)?.id, o.id, marker);
        if (o.kind !== 'door') continue;
        const rad = (o.angle * Math.PI) / 180;
        for (let distance = -2; distance <= 2; distance += 0.5) {
          const blocker = hit(
            solid,
            { x: o.x - Math.sin(rad) * distance, y: o.y + Math.cos(rad) * distance },
            0.2,
          );
          assert(!blocker, marker + ' obstructed by ' + blocker?.asset);
        }
      }
    }
  }
});

test('Each dungeon level has a private brief and keyed details, absent from the shared floor', () => {
  for (const [key] of delves) {
    const { plan, entries } = makePlan(key, '', ...mapSize(key));
    for (const f of plan.floors) {
      const marker = key + ' · ' + f.name;
      const notes = f.objects.filter((o) => o.note);
      assert(f.objects[0].note, marker);
      assert(notes.length >= 4 && notes.every((o) => o.name && o.note.length > 15), marker);
      const view = projectInterior({ interiors: [plan], entries }, plan.id, f.id);
      assert.equal(view.entries.length, 0);
      assert.deepEqual(
        view.interiors[0].floors.map((l) => l.id),
        [f.id],
      );
      const visible = view.interiors[0].floors[0].objects;
      assert(visible.length > 0 && visible.every((o) => !o.note && !o.toFloor && o.kind !== 'token'), marker);
      const text = JSON.stringify(view);
      assert(!notes.some((o) => text.includes(o.note)), marker);
    }
  }
});
