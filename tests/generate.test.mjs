import assert from 'node:assert/strict';
import test from 'node:test';
import { generatePlan, copyBlueprint, mapThemes } from '../public/interiors/generate.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { linkedFloors, catalog } from '../public/interiors/model.mjs';
import { isAddress } from '../public/interiors/large-towns.mjs';
import { barriers, clearRay } from '../public/interiors/explore.mjs';

const canonical = (result) => JSON.stringify(result, (k, v) =>
  ['id', 'entryId', 'toFloor', 'generation', 'name'].includes(k) ? undefined : v);
function linked({ plan, entries }) {
  const c = { entries, interiors: [plan] };
  checkInteriors(c);
  const seen = new Set([plan.floors[0]]);
  for (const f of seen) {
    for (const o of f.objects) {
      if (o.kind === 'prop') assert(catalog.has(o.asset), o.asset);
      if (o.kind === 'token') assert(entries.some((e) => e.id === o.entryId && !e.visible));
    }
    for (const target of linkedFloors(plan, f)) {
      seen.add(target);
      assert(linkedFloors(plan, target).includes(f), f.name + ' needs a return via ' + target.name);
    }
  }
  assert.equal(seen.size, plan.floors.length);
  const guest = projectInterior(c, plan.id, plan.floors[0].id);
  assert(!JSON.stringify(guest).includes('generation'));
  assert(guest.interiors[0].floors[0].objects.every((o) => !o.note && !o.toFloor));
}
test('same seed reproduces the layout with independent IDs, regardless of the map name', () => {
  for (const kind of ['town', 'dungeon']) {
    const first = generatePlan({ kind, seed: 'riddle', staff: true });
    const copy = generatePlan({ kind, seed: 'riddle', staff: true, name: 'Renamed' });
    assert.equal(canonical(first), canonical(copy));
    assert.notEqual(first.plan.id, copy.plan.id);
    assert.notEqual(first.entries[0].id, copy.entries[0].id);
    assert.notEqual(first.plan.floors[0].id, copy.plan.floors[0].id);
    assert.notEqual(canonical(first), canonical(generatePlan({ kind, seed: 'other', staff: true })));
  }
});
test('all town palettes build furnished addresses with exits, private NPCs and editable terrain', () => {
  for (const theme of Object.keys(mapThemes.town)) {
    for (const [i, size] of ['small', 'medium', 'large'].entries()) {
      const result = generatePlan({
        seed: 'dock/' + i, theme, kind: 'town', size, staff: i !== 0, density: ['sparse', 'balanced', 'dense'][i],
      });
      const { plan, entries } = result;
      linked(result);
      const street = plan.floors[0], roofs = street.objects.filter(isAddress);
      assert.equal(roofs.length, [5, 13, 24][i]);
      assert.equal(new Set(roofs.map((o) => o.toFloor)).size, roofs.length);
      assert(street.objects.some((o) => o.route));
      assert.equal(street.objects[0].layer, 'ground');
      assert(i ? entries.length > 0 : entries.length === 0);
      for (const roof of roofs) {
        const interior = plan.floors.find((f) => f.id === roof.toFloor);
        assert(interior.objects.some((o) => o.kind === 'door' && o.toFloor === street.id));
        assert(interior.objects.some((o) => o.kind === 'prop'));
      }
    }
  }
});
test('passages remain traversable when opened and stair landings align across all five levels', () => {
  for (const theme of Object.keys(mapThemes.dungeon)) {
    for (const [i, size] of ['small', 'medium', 'large'].entries()) {
      const result = generatePlan({ kind: 'dungeon', theme, levels: 5, seed: 'stone' + i,
        size, staff: true, density: ['sparse', 'balanced', 'dense'][i] });
      linked(result);
      assert.equal(result.entries.length, 5);
      const { plan } = result;
      for (const f of plan.floors) {
        const rooms = f.objects.filter((o) => o.kind === 'room');
        const walkable = f.objects.map((o) => o.kind === 'door' ? { ...o, doorState: 'open' } : o);
        const walls = barriers(walkable, 'move');
        const connected = new Set([rooms[0]]);
        for (const room of connected) {
          for (const other of rooms) {
            if (connected.has(other) || (room.x !== other.x && room.y !== other.y)) continue;
            if (Math.hypot(room.x - other.x, room.y - other.y) > 18) continue;
            if (clearRay(walls, room, other)) connected.add(other);
          }
        }
        assert.equal(connected.size, rooms.length);
        for (const o of f.objects.filter((o) => o.toFloor)) {
          const other = plan.floors.find((level) => level.id === o.toFloor);
          assert(other.objects.some((e) => e.toFloor === f.id && e.x === o.x && e.y === o.y));
        }
      }
    }
  }
});
test('blueprints copy structural edits while leaving active play, private NPCs and IDs in the source', () => {
  const { plan, entries } = generatePlan({ seed: 'poppy', kind: 'town', staff: true });
  assert(entries.length);
  plan.floors[0].exploration = { mode: 'party' };
  const old = structuredClone(plan);
  const duplicate = copyBlueprint(plan, 'Second town');
  linked(duplicate);
  assert.equal(duplicate.plan.floors.length, plan.floors.length);
  assert(duplicate.plan.floors.every((f) => !f.exploration && !f.objects.some((o) => o.kind === 'token')));
  assert.deepEqual(plan, old);
  assert(!JSON.stringify(duplicate).includes(plan.floors[0].id));
});
test('invalid generator parameters do not produce partial plans', () => {
  for (const change of [{ kind: 'constructor' }, { seed: '' }, { seed: 1 }, { seed: 'A'.repeat(101) },
    { levels: 6 }, { levels: 1.4 }, { size: 'huge' }, { density: 'unknown' }, { theme: 'arcane' },
    { staff: 1 }, { locationId: '<abc>' }]) {
    assert.throws(() => generatePlan({ seed: 'moss', ...change }));
  }
});
