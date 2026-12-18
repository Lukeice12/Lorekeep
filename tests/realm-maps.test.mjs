import assert from 'node:assert/strict';
import test from 'node:test';
import { steamGuides } from '../public/steam-atlas.mjs';
import { onPiece } from '../public/interiors/construction.mjs';
import { settings } from '../public/interiors/decor-index.mjs';
import { carryParty } from '../public/interiors/explore.mjs';
import { isAddress, isRoof } from '../public/interiors/large-towns.mjs';
import { isLightSource } from '../public/interiors/light-sources.mjs';
import { addressCount, bounds, catalog, hit, makePlan, mapSize, ordered, templates, token } from '../public/interiors/model.mjs';
import { realmMaps, realmQuarterKey } from '../public/interiors/realm-maps.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const build = (key, preview = false) => makePlan(key, '', ...mapSize(key), '', !preview, preview);
const streetView = floor => floor.objects.map(({ id, note, toFloor, ...o }) => o);

test('Each of the 17 city guides links its own registered neighbourhood as an optional map', () => {
  const slugs = { holy: 'holy-city', rain: 'city-of-rain', blood: 'city-of-blood' };
  const library = new Map(templates.map(([key, name, , floors, category]) => [key, { key, name, floors, category }]));
  const guides = steamGuides(library);
  assert.equal(realmMaps.length, 17);
  assert.equal(Object.keys(settings).length, realmMaps.length);
  for (const setting of Object.keys(settings)) {
    const slug = slugs[setting] || setting;
    const key = 'realm-quarter-' + setting;
    assert.equal(realmQuarterKey(slug), key);
    assert(realmMaps.some(m => m.key === key), key);
    assert.equal(library.get(key)?.category, 'Cities', key);
    assert.equal(library.get(key).floors, 4, key);
    assert.equal(addressCount(key), 3, key);
    const guide = guides.get('steam-' + slug);
    assert.equal(guide.maps[0].key, guide.key, key);
    assert.deepEqual(guide.maps.filter(m => m?.key.startsWith('realm-quarter-')), [library.get(key)], key);
  }
  for (const guide of guides.values()) {
    if (guide.kind !== 'city') assert.equal(realmQuarterKey(guide.slug), undefined, guide.slug);
  }
});

test('Street previews match the furnished plans, with local art, no NPCs and all pieces in bounds', () => {
  const footprints = new Set();
  for (const { key, w, h } of realmMaps) {
    const { plan, entries } = build(key);
    const [street] = plan.floors;
    const campaign = { interiors: [plan], entries };
    checkInteriors(campaign);
    assert.deepEqual(entries, [], key);
    assert.deepEqual([plan.width, plan.height], [w, h], key);
    assert.equal(plan.floors.length, 4, key);
    const preview = build(key, true).plan;
    assert.equal(preview.floors.length, 1, key);
    assert(!preview.floors[0].objects.some(o => o.toFloor), key);
    assert.deepEqual(streetView(preview.floors[0]), streetView(street), key);
    const shared = projectInterior(campaign, plan.id, street.id).interiors[0];
    assert.equal(shared.floors.length, 1, key);
    assert(!shared.floors[0].objects.some(o => o.toFloor || o.note), key);

    const assets = new Set();
    for (const floor of plan.floors) for (const o of floor.objects) {
      const marker = key + ' / ' + floor.name + ' / ' + (o.asset || o.kind);
      assert.notEqual(o.kind, 'token', marker);
      const [x, y, right, bottom] = bounds(o);
      assert(x >= -.001 && y >= -.001 && right <= w + .001 && bottom <= h + .001, marker);
      if (o.asset) {
        assert(catalog.has(o.asset), marker);
        assets.add(o.asset);
      }
    }
    const local = key.replace('realm-quarter-', 'realm-') + '-';
    const localArt = new Set(street.objects.map(o => o.asset).filter(asset => asset?.startsWith(local)));
    assert(localArt.size >= 6, key);
    assert(street.objects.some(isLightSource), key);
    for (const prefix of ['transit-', 'wild-', 'glow-', 'trade-', 'culture-', 'build-', 'field-']) {
      assert([...assets].some(asset => asset.startsWith(prefix)), key + ' / ' + prefix);
    }
    footprints.add(JSON.stringify(street.objects.filter(isRoof).map(o => [o.x, o.y, o.w, o.h])));
  }
  assert.equal(footprints.size, realmMaps.length);
});

test('Furnished rooms have varied footprints, clear doorways and a route to the street', () => {
  const footprints = new Set();
  const intersects = ([l, t, r, b], [x, y, right, bottom]) =>
    l < right - .001 && r > x + .001 && t < bottom - .001 && b > y + .001;
  for (const { key } of realmMaps) {
    const [street, ...interiors] = build(key).plan.floors;
    for (const floor of interiors) {
      const marker = key + ' / ' + floor.name;
      const stack = ordered(floor.objects);
      const rooms = stack.filter(o => o.kind === 'room').map(bounds);
      const furnishings = stack.filter(o => o.asset);
      const doors = stack.filter(o => o.kind === 'door');
      assert.equal(rooms.length, 4, marker);
      footprints.add(JSON.stringify(rooms.slice().sort()));
      for (const box of rooms) {
        assert(!rooms.some(other => other !== box && intersects(box, other)), marker);
      }
      for (const o of furnishings) {
        const [x, y, right, bottom] = bounds(o);
        assert(rooms.some(([l, t, r, b]) => x >= l - .001 && y >= t - .001 && right <= r + .001 && bottom <= b + .001),
          marker + ' / ' + o.asset);
      }
      // Interior doors cross a shared wall. Starting at the exit, follow
      // the actual openings to every wing, regardless of the floor shape.
      const connected = new Set();
      const passages = [];
      for (const door of doors) {
        assert.equal(hit(stack, door), door, marker);
        const sides = rooms.filter(box => intersects(box, bounds(door)));
        if (door.toFloor === street.id) {
          assert.equal(sides.length, 1, marker);
          connected.add(sides[0]);
        } else {
          assert.equal(sides.length, 2, marker);
          passages.push(sides);
        }
        const threshold = bounds({ ...door, w: 1.65, h: 1.75 });
        for (const o of furnishings) {
          if (catalog.get(o.asset).layer === 'prop')
            assert(!intersects(threshold, bounds(o)), marker + ' / ' + o.asset + ' blocks a doorway');
        }
      }
      for (const room of connected) {
        for (const [a, b] of passages) {
          if (a === room) connected.add(b);
          if (b === room) connected.add(a);
        }
      }
      assert.equal(connected.size, rooms.length, marker);
    }
  }
  assert(footprints.size >= 40, 'The same room plan is being reused too often');
});

test('A six-character party can visit all three addresses in every neighbourhood and return to dry ground', () => {
  const heroes = Array.from({ length: 6 }, (_, i) => ({ id: 'hero' + i, visible: true, type: 'character' }));
  const roster = new Map(heroes.map(e => [e.id, e]));
  const hazards = new Set(['water', 'deepwater', 'swamp', 'lava', 'bloodtide', 'luminoussea']);
  const party = floor => floor.objects.filter(o => o.kind === 'token');
  for (const { key } of realmMaps) {
    const { plan } = build(key);
    const [street, ...interiors] = plan.floors;
    const stack = ordered(street.objects);
    const roofs = stack.filter(isRoof), addresses = stack.filter(isAddress);
    assert.equal(addresses.length, 3, key);
    assert.deepEqual(new Set(addresses.map(o => o.toFloor)), new Set(interiors.map(f => f.id)), key);
    street.objects.push(...heroes.map((hero, i) => token(hero.id, 60 + i, 4)));
    for (const roof of addresses) {
      const marker = key + ' / ' + roof.name;
      assert.equal(hit(stack, roof), roof, marker);
      const entered = carryParty(plan, street, roof, roster);
      const inside = entered.floors.find(f => f.id === roof.toFloor);
      assert.equal(inside.name, roof.name, marker);
      assert(inside.objects.some(o => o.kind === 'room') && inside.objects.some(o => o.kind === 'prop'), marker);
      assert.equal(party(entered.floors[0]).length, 0, marker);
      assert.equal(party(inside).length, heroes.length, marker);
      const exit = inside.objects.find(o => o.kind === 'door' && o.toFloor === street.id);
      assert(exit, marker);
      assert.equal(hit(ordered(inside.objects), exit), exit, marker);
      const returned = carryParty(entered, inside, { ...exit, doorState: 'open' }, roster);
      const landing = party(returned.floors[0]);
      assert.deepEqual(new Set(landing.map(o => o.entryId)), new Set(roster.keys()), marker);
      for (const hero of landing) {
        assert(!roofs.some(other => onPiece(other, hero)), marker);
        const surface = stack.findLast(o => o.kind === 'floor' && onPiece(o, hero));
        assert(surface && !hazards.has(surface.style), marker);
      }
    }
  }
});
