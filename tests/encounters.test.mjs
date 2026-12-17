import test from 'node:test';
import assert from 'node:assert/strict';
import { encounters, promptName } from '../public/interiors/encounters.mjs';
import { templates, makePlan, mapSize, layerOf } from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

test('Encounter rolls have distinct layouts in five settings, with or without a cast', () => {
  const keys = templates.filter((m) => m[4] === 'Encounters').map((m) => m[0]);
  assert.deepEqual(
    keys,
    encounters.map((m) => m.key),
  );
  assert(keys.length >= 20);
  assert.equal(new Set(encounters.map((m) => m.hook)).size, keys.length);
  for (const setting of ['Woodlands', 'Roads', 'Towns', 'Frontiers', 'Ruins'])
    assert(encounters.filter((m) => m.setting === setting).length >= 4, setting);
  const signatures = new Set();
  for (const { key, hook } of encounters) {
    const { plan, entries } = makePlan(key, '', ...mapSize(key));
    const level = plan.floors[0];
    const c = { interiors: [plan], entries };
    checkInteriors(c);
    assert.equal(plan.floors.length, 1);
    assert(entries.length && entries.every((e) => !e.visible && e.maxHp > 0), key);
    assert.equal(level.objects[0].name, promptName);
    assert.equal(level.objects[0].note, hook);
    assert(
      level.objects
        .filter((o) => o.kind === 'floor')
        .every((o) => o.layer === 'terrain' && layerOf(o) < layerOf({ kind: 'room', style: 'oak' })),
      key,
    );
    assert(level.objects.filter((o) => o.kind === 'prop').length >= 12, key);
    const signature = (floor) => floor.objects.filter((o) => o.kind !== 'token').map(({ id, ...obj }) => obj);
    const bare = makePlan(key, '', ...mapSize(key), '', false);
    assert.equal(bare.entries.length, 0);
    assert(!bare.plan.floors[0].objects.some((o) => o.kind === 'token'));
    assert.deepEqual(signature(bare.plan.floors[0]), signature(level), key);
    signatures.add(JSON.stringify(signature(level).map((o) => [o.kind, o.x, o.y, o.w, o.h])));
    level.objects[0].note += ' A clue added by the DM';
    const shared = projectInterior(c, plan.id, level.id);
    assert.equal(shared.entries.length, 0);
    assert(!JSON.stringify(shared).includes(hook));
    assert(!JSON.stringify(shared).includes('A clue added by the DM'));
    assert.equal(shared.interiors[0].floors[0].objects.length, signature(level).length, key);
  }
  assert.equal(signatures.size, keys.length);
});

test('Wizard towers have named connections with a matching return at each landing', () => {
  for (const [k] of templates.filter((m) => m[5] === 'Towers')) {
    const { plan } = makePlan(k, '', ...mapSize(k));
    assert(plan.floors.length >= 3, k);
    for (const level of plan.floors) {
      const links = level.objects.filter((o) => o.toFloor);
      assert(links.length, k);
      for (const o of links) {
        const target = plan.floors.find((f) => f.id === o.toFloor);
        assert(o.name.includes(target.name), k);
        assert(
          target.objects.some((r) => r.toFloor === level.id && r.x === o.x && r.y === o.y),
          k,
        );
      }
    }
  }
});
