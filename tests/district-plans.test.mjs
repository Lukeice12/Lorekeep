import assert from 'node:assert/strict';
import test from 'node:test';
import { makeDistrict, districtTypes } from '../public/interiors/district-plans.mjs';
import { arrivalAt, directions } from '../public/interiors/districts.mjs';
import { bounds, catalog, hit, ordered, token, textures } from '../public/interiors/model.mjs';
import { onPiece } from '../public/interiors/construction.mjs';
import { isAddress, isRoof } from '../public/interiors/large-towns.mjs';
import { isLightSource } from '../public/interiors/light-sources.mjs';
import { carryParty } from '../public/interiors/explore.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const view = plan => plan.floors[0].objects.map(({ id, toFloor, note, ...o }) => o);
const overlaps = ([a, b, c, d], [x, y, r, s]) => a < r-.001 && b < s-.001 && c > x+.001 && d > y+.001;

test('District thumbnails reproduce the seeded street without building interiors or shared IDs', () => {
  const keys = new Set(districtTypes.map(d => d.key));
  assert.equal(keys.size, districtTypes.length);
  for (const key of ['market', 'commercial', 'residential', 'docks', 'artisans', 'gardens',
    'temple', 'noble', 'arcane', 'military', 'slums', 'entertainment']) assert(keys.has(key));
  assert.throws(() => makeDistrict('unknown'), /district/);
  const arrangements = new Set();
  for (const { key, title, buildings, asset } of districtTypes) {
    assert(catalog.has(asset));
    const seed = 'south bank';
    const preview = makeDistrict(key, { seed, overviewOnly: true });
    const full = makeDistrict(key, { seed, locationId: 'town', name: '  My quarter  ' });
    assert.equal(preview.name, title);
    assert.equal(full.name, 'My quarter');
    assert.equal(full.locationId, 'town');
    assert.equal(full.district, undefined);
    assert.notEqual(full.id, preview.id);
    assert.equal(preview.floors.length, 1);
    assert.equal(preview.floors[0].objects.filter(isRoof).length, buildings);
    assert(!preview.floors[0].objects.some(o => o.toFloor));
    assert.deepEqual(view(preview), view(full), key);
    assert.notDeepEqual(view(preview), view(makeDistrict(key, { seed: 'oak', overviewOnly: true })));
    checkInteriors({ interiors: [preview, full], entries: [{ id: 'town', type: 'location' }] });
    const street = full.floors[0];
    assert(street.objects.filter(isLightSource).length >= buildings);
    arrangements.add(JSON.stringify(street.objects.filter(isRoof).map(o => [o.x, o.y, o.asset])));
    assert(Buffer.byteLength(JSON.stringify(full)) < 1_000_000);
  }
  assert.equal(arrangements.size, keys.size);
});

test('Every district has clear edge landings and in-bounds, non-overlapping roofs, including rotated plans', () => {
  for (const { key, buildings } of districtTypes) for (const seed of ['', 'a', 'b', 'c', 'd']) {
    const plan = makeDistrict(key, { seed, overviewOnly: true });
    const street = plan.floors[0], objects = street.objects, roofs = objects.filter(isRoof);
    assert.equal(roofs.length, buildings);
    assert(buildings >= 12);
    for (const o of objects) {
      if (o.style) assert(Object.hasOwn(textures, o.style), o.style);
      const box = bounds(o), [l, t, r, b] = box;
      assert(l >= -.001 && t >= -.001 && r <= plan.width+.001 && b <= plan.height+.001, key+' / '+o.asset);
      if (o.kind === 'floor') continue;
      for (const roof of roofs) if (o !== roof)
        assert(!(isRoof(o) ? overlaps(box, bounds(roof)) : hit([roof], o, -.001)),
          key+' / '+o.asset+' overlaps '+roof.name);
      for (const landing of [[0, 44, 8, 52], [120, 44, 128, 52], [60, 0, 68, 8], [60, 88, 68, 96]])
        assert(!overlaps(box, landing), key+' / '+o.asset+' obscures a landing');
    }
    for (const dir of directions) assert.deepEqual(arrivalAt(plan, dir), {
      north: { x: 64, y: 4 }, east: { x: 124, y: 48 }, south: { x: 64, y: 92 }, west: { x: 4, y: 48 },
    }[dir], key+' / '+dir);
  }
});

test('All addresses have private, furnished floors and a six-person party can enter and return to the porch', () => {
  const entries = Array.from({ length: 6 }, (_, i) => ({ id: 'hero'+i, visible: true, type: 'character' }));
  const roster = new Map(entries.map(e => [e.id, e]));
  for (const { key, buildings } of districtTypes) {
    const plan = makeDistrict(key, { seed: 'after dark' });
    const street = plan.floors[0], roofs = street.objects.filter(isAddress);
    assert(!plan.floors.some(f => f.objects.some(o => o.kind === 'token')));
    assert.equal(roofs.length, buildings);
    assert.equal(new Set(roofs.map(o => o.name)).size, buildings);
    const floors = new Map(plan.floors.map(f => [f.id, f]));
    const reached = new Set([street.id]);
    plan.district = { x: 1, y: 0, townId: 'city', kind: key };
    street.exploration = { mode: 'party', radius: 8, movement: 'dm' };
    const campaign = { interiors: [plan], entries };
    checkInteriors(campaign);
    assert(!projectInterior(campaign, plan.id, street.id).interiors[0].floors[0].objects.some(isRoof));
    street.objects.push(...entries.map((e, i) => token(e.id, 61+i, 4)));
    const projection = projectInterior(campaign, plan.id, street.id).interiors[0];
    assert.equal(projection.floors.length, 1);
    assert(!projection.floors[0].objects.some(o => o.toFloor || o.note || o.destination));
    assert(projection.floors[0].objects.filter(isRoof).length < buildings);
    for (const roof of roofs) {
      assert.equal(hit(ordered(street.objects), roof), roof, roof.name);
      const ground = floors.get(roof.toFloor);
      assert.equal(ground.name, roof.name);
      const connected = new Set([ground]);
      for (const f of connected) {
        assert(!reached.has(f.id), 'Shared interior at '+roof.name);
        reached.add(f.id);
        assert(f.objects.filter(o => o.kind === 'prop').length >= 5, f.name);
        const stack = ordered(f.objects);
        for (const o of stack) {
          const [l, t, r, b] = bounds(o);
          assert(l >= -.001 && t >= -.001 && r <= plan.width+.001 && b <= plan.height+.001, f.name);
          if (!o.toFloor) continue;
          assert.equal(hit(stack, o), o, f.name);
          const target = floors.get(o.toFloor);
          assert(target.objects.some(other => other.toFloor === f.id), f.name);
          if (target !== street) connected.add(target);
        }
      }
      const entered = carryParty(plan, street, roof, roster);
      const here = entered.floors.find(f => f.id === ground.id);
      assert.equal(here.objects.filter(o => o.kind === 'token').length, entries.length);
      const exit = here.objects.find(o => o.kind === 'door' && o.toFloor === street.id);
      assert(exit, roof.name);
      const returned = carryParty(entered, here, { ...exit, doorState: 'open' }, roster);
      const party = returned.floors[0].objects.filter(o => o.kind === 'token');
      assert.equal(party.length, entries.length);
      for (const hero of party) {
        assert(!roofs.some(other => onPiece(other, hero)), roof.name);
        const surface = street.objects.findLast(o => o.kind === 'floor' && onPiece(o, hero));
        assert(!['water', 'deepwater', 'swamp', 'lava'].includes(surface.style), roof.name);
      }
    }
    assert.equal(reached.size, plan.floors.length, key);
  }
});
