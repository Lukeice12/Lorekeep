import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasMaps, atlasTowns } from '../public/interiors/atlas-expansion.mjs';
import { atlasVillages } from '../public/interiors/atlas-cities.mjs';
import { atlasVenues } from '../public/interiors/atlas-venues.mjs';
import { craftGroups } from '../public/interiors/prop-workshop.mjs';
import { addressCount, bounds, catalog, hit, makePlan, mapSize, ordered, templates } from '../public/interiors/model.mjs';
import { isAddress } from '../public/interiors/large-towns.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const additions = [...atlasMaps, ...atlasTowns];
const build = (key, staff = true) => makePlan(key, '', ...mapSize(key), '', staff);
test('The 48 atlas additions have reachable floors, selectable passages, no exposed DM keys and real furnishings', () => {
  const used = new Set();
  assert.equal(new Set(additions.map(m => m.key)).size, 48);
  assert.equal(new Set(templates.map(m => m[0])).size, templates.length);
  let total = 0;
  for (const {key} of additions) {
    const {plan, entries} = build(key);
    const c = {interiors: [plan], entries};
    checkInteriors(c);
    const [w, h] = mapSize(key);
    const reachable = new Set([plan.floors[0]]);
    for (const f of reachable) {
      const marker = key + ' / ' + f.name;
      const stack = ordered(f.objects);
      assert(stack.some(o => o.kind === 'prop'), marker);
      for (const o of stack) {
        const [l, t, r, b] = bounds(o);
        assert(l >= -.001 && t >= -.001 && r <= w + .001 && b <= h + .001, marker);
        if (o.asset) used.add(o.asset);
        if (!o.toFloor) continue;
        assert.equal(hit(stack, o), o, marker + ' / ' + o.name);
        const target = plan.floors.find(dest => dest.id === o.toFloor);
        assert(target && target.objects.some(back => back.toFloor === f.id), marker);
        reachable.add(target);
      }
      const preview = projectInterior(c, plan.id, f.id);
      assert.deepEqual(preview.entries, [], marker);
      assert.deepEqual(preview.interiors[0].floors.map(row => row.id), [f.id], marker);
      assert(preview.interiors[0].floors[0].objects.every(o => !o.note && !o.toFloor && !o.entryId), marker);
    }
    assert.equal(reachable.size, plan.floors.length, key);
    assert.equal(reachable.size, templates.find(m => m[0] === key)[3], key);
    total += reachable.size;
  }
  assert.equal(total, 308);
  assert.equal(Object.keys(craftGroups).length, 3);
  for (const group of Object.values(craftGroups)) {
    assert.equal(group.length, 12);
    for (const [asset] of group) assert(catalog.has(asset) && used.has(asset), asset);
  }
});

test('Street thumbnails skip interior generation, while full cities and villages have every address', () => {
  const districts = new Set();
  for (const {key, sites} of [...atlasTowns, ...atlasVillages]) {
    const {plan} = build(key, false);
    const doors = plan.floors[0].objects.filter(isAddress);
    assert.equal(doors.length, addressCount(key));
    assert.equal(new Set(doors.map(o => o.toFloor)).size, sites ? 20 : 4, key);
    if (!sites) continue;
    districts.add(doors.map(o => o.name).sort().join('|'));
    const miniature = makePlan(key, '', ...mapSize(key), '', false, true);
    assert.equal(miniature.plan.floors.length, 1, key);
    assert.equal(miniature.entries.length, 0);
    assert.equal(miniature.plan.floors[0].objects.length, plan.floors[0].objects.length);
    assert(!miniature.plan.floors[0].objects.some(o => o.toFloor));
  }
  assert.equal(districts.size, 5);
});

test('Civic, estate, underworld, sacred and academy plans keep the private lead out of contact descriptions', () => {
  assert.equal(atlasVenues.length, 20);
  const types = new Set();
  for (const {key, type} of atlasVenues) {
    const {plan, entries} = build(key);
    types.add(type);
    assert.equal(entries.length, 1);
    for (const f of plan.floors) {
      assert(f.objects.filter(o => o.kind === 'room').length >= 3, key);
      const lead = f.objects.find(o => o.note).note;
      assert(!entries[0].summary.includes(lead.split('.')[0]), key);
    }
  }
  assert.deepEqual([...types], ['Civic', 'Estates', 'Underworld', 'Sacred', 'Arcane schools']);
});
