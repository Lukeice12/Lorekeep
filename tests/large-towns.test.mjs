import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attachInterior,
  bounds,
  canLink,
  hit,
  makePlan,
  mapSize,
  ordered,
  prop,
  removeFloor,
  templates,
} from '../public/interiors/model.mjs';
import { isAddress } from '../public/interiors/large-towns.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const towns = templates.filter((m) => m[7]);
test('Every town address opens an independent, furnished interior with a usable return to the street', () => {
  assert(towns.length >= 5);
  for (const [key, , , count, , , , buildings] of towns) {
    const [w, h] = mapSize(key);
    assert(w >= 140 && h >= 100 && buildings >= 20, key);
    const { plan, entries } = makePlan(key, '', w, h);
    const c = { interiors: [plan], entries };
    checkInteriors(c);
    assert(
      entries.every((e) => e.visible === false),
      key,
    );
    assert.equal(new Set(entries.map((e) => e.name)).size, entries.length, key);
    const floors = new Map(plan.floors.map((f) => [f.id, f]));
    const street = plan.floors[0];
    const addresses = street.objects.filter(isAddress);
    assert.equal(addresses.length, buildings);
    assert.equal(new Set(addresses.map((r) => r.toFloor)).size, buildings);
    const visited = new Set([street.id]);
    for (const [i, roof] of addresses.entries()) {
      assert.equal(hit(ordered(street.objects), roof), roof, roof.name);
      assert(canLink(roof));
      const [x, y, r, b] = bounds(roof);
      for (const other of addresses.slice(i + 1)) {
        const [left, top, right, bottom] = bounds(other);
        assert(x >= right || y >= bottom || r <= left || b <= top, roof.name + ' overlaps ' + other.name);
      }
      const main = floors.get(roof.toFloor);
      assert.equal(main.name, roof.name);
      assert(
        main.objects.some((o) => o.kind === 'door' && o.toFloor === street.id),
        roof.name,
      );
      const connected = new Set([main.id]);
      for (const id of connected) {
        assert(!visited.has(id), 'shared interior in ' + key + ' at ' + roof.name);
        visited.add(id);
        const here = floors.get(id);
        assert(
          here.objects.some((o) => o.kind === 'prop'),
          here.name,
        );
        for (const link of here.objects.filter((o) => o.toFloor && o.toFloor !== street.id)) {
          const target = floors.get(link.toFloor);
          assert(
            target.objects.some((o) => o.toFloor === id),
            'no return from ' + target.name,
          );
          connected.add(link.toFloor);
        }
      }
    }
    assert.equal(visited.size, count, key);
    const clean = projectInterior(c, plan.id, street.id);
    assert.equal(clean.interiors[0].floors.length, 1);
    assert(!clean.interiors[0].floors[0].objects.some((o) => o.note || o.toFloor || o.kind === 'token'));
    for (const roof of addresses) {
      const guest = projectInterior(c, plan.id, roof.toFloor);
      assert.deepEqual(
        guest.interiors[0].floors.map((l) => l.id),
        [roof.toFloor],
      );
      assert.equal(guest.entries.length, 0);
    }
    const empty = makePlan(key, '', w, h, '', false);
    assert.deepEqual(empty.entries, []);
    assert(!empty.plan.floors.some((f) => f.objects.some((o) => o.kind === 'token')));
  }
});
test('Custom roofs take full interiors with fresh links without altering the source map', () => {
  const { plan } = makePlan('blank', 'My town', 100, 80, 'place');
  const street = plan.floors[0];
  const a = prop('roof-slate', 20, 18),
    b = prop('roof-tavern', 47, 40);
  street.objects.push(a, b);
  const one = attachInterior(plan, a.id, 'needle-alley', 'Maple House', true);
  assert(!a.toFloor);
  assert.equal(plan.floors.length, 1);
  assert(one.entries.length > 0 && one.entries.every((e) => e.locationId === 'place' && !e.visible));
  const two = attachInterior(one.plan, b.id, 'needle-alley', 'Pine House', false);
  assert.equal(two.plan.floors.length, 5);
  assert.equal(two.entries.length, 0);
  assert.deepEqual(
    two.plan.floors[0].objects.map((o) => o.name),
    ['Maple House', 'Pine House'],
  );
  const c = { interiors: [two.plan], entries: [...one.entries, { id: 'place', type: 'location' }] };
  checkInteriors(c);
  assert.throws(() => attachInterior(one.plan, a.id, 'half-loaf', 'Replacement', false), /roof/);
  assert.throws(() => attachInterior(plan, a.id, 'crownmere', 'Nested town', false), /interior/);
  const reduced = removeFloor(two.plan, two.plan.floors[1].id);
  assert(!reduced.floors[0].objects[0].toFloor);
  assert(reduced.floors[0].objects[1].toFloor);
  checkInteriors({ ...c, interiors: [reduced] });
});
test('All homes have a separate bedroom with a bed, cooking facilities and seating', () => {
  const houses = templates.filter((m) => m[5] === 'Houses');
  assert(houses.length >= 14);
  let count = 0;
  for (const [key] of houses) {
    const { plan } = makePlan(key, '', ...mapSize(key));
    const pieces = plan.floors.flatMap((f) => f.objects);
    assert(
      pieces.some((o) => ['hearth', 'fireplace', 'stove', 'oven'].includes(o.asset)),
      key,
    );
    assert(
      pieces.some((o) => ['stool', 'chair', 'armchair', 'sofa', 'bench'].includes(o.asset)),
      key,
    );
    let rooms = 0;
    for (const f of plan.floors) {
      const bedrooms = f.objects.filter((o) => ['floor', 'room'].includes(o.kind) && /bedroom/i.test(o.name));
      for (const room of bedrooms) {
        assert(
          f.objects.some((o) => /^(bed|double-bed|canopy-bed)$/.test(o.asset) && hit([room], o)),
          key + ' ' + room.name,
        );
        // The exact polygon boundary is not always inside. Probe both sides of the threshold.
        assert(
          f.objects.some((o) => {
            if (o.kind !== 'door') return false;
            const normal = (o.angle * Math.PI) / 180;
            const inside = (step) =>
              !!hit([room], { x: o.x - step * Math.sin(normal), y: o.y + step * Math.cos(normal) }, 0);
            return inside(-0.15) !== inside(0.15);
          }),
          key + ' door ' + room.name,
        );
      }
      rooms += bedrooms.length;
    }
    assert(rooms > 0, key);
    count += rooms;
  }
  assert(count >= 25);
});
