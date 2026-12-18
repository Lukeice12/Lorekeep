import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attachInterior,
  hit,
  layerOf,
  makePlan,
  mapSize,
  prop,
  templates,
} from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

import { hospitality } from '../public/interiors/decor-themes.mjs';
const bars = templates.filter((m) => m[5] === 'Bars');
const courts = templates.filter((m) => m[5] === 'Royal courts');
const hostels=templates.filter(m=>m[5]==='Inns' && Object.hasOwn(hospitality,m[0]));
const venues = [...bars, ...hostels, ...courts];

test('Bars and royal courts have distinct furnished spaces with optional local casts', () => {
  assert(bars.length >= 20);
  assert.equal(hostels.length,3);
  assert(courts.length >= 5);
  const outlines = new Set();
  for (const [key, name, , count, category, type] of venues) {
    assert.equal(category, 'Interiors', key);
    const { plan, entries } = makePlan(key, '', ...mapSize(key), 'local');
    assert.equal(plan.name, name);
    assert.equal(plan.floors.length, count);
    assert(entries.length >= 2 && entries.every((e) => e.role && !e.visible && e.locationId === 'local'), key);
    const campaign = { interiors: [plan], entries: [...entries, { type: 'location', id: 'local' }] };
    checkInteriors(campaign);
    const ground = plan.floors[0].objects;
    const signature = JSON.stringify(
      ground.filter((o) => o.kind === 'room' || o.outline).map((o) => [o.x, o.y, o.w, o.h, o.outline]),
    );
    assert(!outlines.has(signature), key);
    outlines.add(signature);
    const assets = new Set(ground.map((o) => o.asset));
    if(Object.hasOwn(hospitality,key)){
      const members=[...assets].filter(Boolean);
      assert(members.some(a=>a.endsWith('-bar')||a.startsWith('home-bar-')&&a!=='home-bar-mugs'),key+' service counter');
      assert(members.some(a=>a.endsWith('-shelf')||a==='wine-rack'),key+' back bar');
      assert(members.some(a=>a.endsWith('-stool')||a==='cushion'),key+' seating');
    }else if (type === 'Bars') {
      for (const asset of ['bar', 'back-bar', 'stool']) assert(assets.has(asset), key + ' ' + asset);
    } else {
      const throne = ground.find((o) => o.asset === 'throne' || o.asset === 'lion-throne');
      assert(throne?.name && assets.has('royal-canopy'), key);
      assert(!hit(ground.filter((o) => o.kind === 'token'), throne), key);
    }
    const empty = makePlan(key, '', ...mapSize(key), 'local', false);
    assert.deepEqual(empty.entries, []);
    for (const [i, level] of plan.floors.entries()) {
      const guest = projectInterior(campaign, plan.id, level.id);
      assert.deepEqual(guest.entries, []);
      assert.equal(guest.interiors[0].floors.length, 1);
      const pieces = empty.plan.floors[i].objects;
      assert(!pieces.some((o) => o.kind === 'token' || o.locked));
      assert.equal(guest.interiors[0].floors[0].objects.length, pieces.length);
      assert(pieces.filter((o) => o.kind === 'prop').length >= 20, level.name);
      for (const stairs of level.objects.filter((o) => o.toFloor)) {
        const target = plan.floors.find((f) => f.id === stairs.toFloor);
        assert(target.objects.some((o) => o.toFloor === level.id && o.x === stairs.x && o.y === stairs.y), key);
      }
    }
  }
  const palace = makePlan('palace-of-bells').plan;
  const chambers = palace.floors.find((f) => f.name === 'Private chambers');
  assert(chambers.objects.some((o) => o.asset === 'canopy-bed'));
  assert(palace.floors[0].objects.some((o) => o.toFloor === chambers.id));
});

// Probe at quarter-square intervals with half a square of clearance around furniture.
// Doorways cross both faces of the wall. Rugs and tabletop details are passable.
function checkPaths(plan, level) {
  const { objects } = level;
  const surfaces = objects.filter((o) => o.kind === 'room' || o.kind === 'floor');
  const walls = objects.filter((o) => o.kind === 'wall');
  const furniture = objects.filter((o) => layerOf(o) === 2 && !o.toFloor);
  const doors = objects.filter((o) => o.kind === 'door');
  const openings = doors.map((o) => ({ ...o, w: o.w - 0.65, h: 1.75 }));
  const steps = objects.filter((o) => o.toFloor);
  const start = level === plan.floors[0] ? doors[0] : steps[0];
  const stride = 4 * plan.width;
  const index = (o) => Math.round(4 * o.y) * stride + Math.round(4 * o.x);
  const open = new Uint8Array(stride * plan.height * 4);
  for (let i = 0; i < open.length; i++) {
    const p = { x: (i % stride) / 4, y: Math.floor(i / stride) / 4 };
    if (hit(furniture, p, 0.5)) continue;
    if (hit(openings, p, 0)) {
      open[i] = 1;
      continue;
    }
    const surface = hit(surfaces, p, 0);
    if (!surface || ['water', 'deepwater'].includes(surface.style)) continue;
    if (!hit([surface], p, -0.5) || hit(walls, p, 0.5)) continue;
    open[i] = 1;
  }
  const reached = new Set([index(start)]);
  assert(open[index(start)], plan.name);
  for (const i of reached)
    for (const delta of [1, -1, stride, -stride]) if (open[i + delta]) reached.add(i + delta);
  for (const o of [...doors, ...steps, ...objects.filter((o) => o.kind === 'token')])
    assert(reached.has(index(o)), plan.name + ' / ' + level.name + ' blocked ' + o.kind + ' at ' + [o.x, o.y]);
}

test('A clear route connects the entrance to every door, stair and host on each level', () => {
  for (const [key] of venues) {
    const { plan } = makePlan(key, '', ...mapSize(key));
    for (const level of plan.floors) checkPaths(plan, level);
  }
});

test('A roof returns to the street through the public entrance, including venues with side doors', () => {
  for (const [key, , , count, , type] of venues) {
    const { plan } = makePlan('blank');
    const roof = prop(type !== 'Royal courts' ? 'roof-tavern' : 'roof-keep', 40, 30);
    plan.floors[0].objects.push(roof);
    const attached = attachInterior(plan, roof.id, key, '', false);
    assert.equal(attached.plan.floors.length, count + 1);
    const [street, main] = attached.plan.floors;
    assert.equal(street.objects[0].toFloor, main.id);
    assert.equal(main.objects.find((o) => o.kind === 'door').toFloor, street.id, key);
    assert.deepEqual(attached.entries, []);
  }
});
