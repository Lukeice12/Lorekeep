// Optional browser regression. Keep every write in a separate, temporary database.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { openStore } from '../lib/state.mjs';
import { props } from '../public/interiors/props.mjs';
import { outdoorLabels } from '../public/interiors/outdoors.mjs';
import { templates, shape } from '../public/interiors/model.mjs';
import { createCampaignServer } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-builder-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const p = await browser.newPage({ viewport: { width: 1366, height: 800 } });
p.setDefaultTimeout(4500);
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const q = (s) => p.locator(s);
const field = (k) => q('dialog [name="' + k + '"]');
const click = (attr, key, id, where = '') =>
  q(where + ' [data-' + attr + '="' + key + '"]' + (id ? '[data-id="' + id + '"]' : ''))
    .first()
    .click();
const work = (k, v, where) => click('w', k, v, where);
const act = (k, v, where) => click('do', k, v, where);
const submit = async () => {
  await q('dialog button[type=submit]').click();
  await q('dialog[open]').waitFor({ state: 'hidden' });
};
const current = () => store.read().campaigns[0];
const plan = () => current().interiors.at(-1);
const list = () => plan().floors[0].objects;
const point = async (dx = 0, dy = 0) => {
  const b = await q('.stage canvas[tabindex]').boundingBox();
  return [Math.round(b.x + b.width / 2 + dx), Math.round(b.y + b.height / 2 + dy)];
};
const place = async (x = 0, y = 0) => p.mouse.click(...(await point(x, y)));
const changed = async (fn) => {
  const rev = store.revision();
  await fn();
  for (let i = 0; i < 80 && store.revision() === rev; i++) await p.waitForTimeout(35);
  assert(store.revision() > rev, 'No change from ' + fn.toString());
  await p.waitForFunction(() => !document.querySelector('#local')?.textContent.includes('Saving'));
  await p.waitForTimeout(35);
};
const find = async (s) => {
  await work('directory');
  await q('#obj-find').fill(s);
  await work('find');
  await q('.inspector').waitFor();
};
const tool = (k) => work('tool', k, '.build-toolbar');
const drag = async (x, y, dx, dy) => {
  await p.mouse.move(...(await point(x, y)));
  await p.mouse.down();
  await p.mouse.move(...(await point(dx, dy)), { steps: 6 });
  await p.mouse.up();
};
try {
  // Simulate receiving PNG dimensions while the response is still in flight.
  const cold = await browser.newPage();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await cold.route('**/art/floors.png', async (route) => {
    await gate;
    await route.continue();
  });
  await cold.goto(origin);
  const initial = await cold.evaluate(async () => {
    const Native = window.Image;
    window.Image = class extends Native {
      get naturalWidth() {
        return this.complete ? super.naturalWidth : 1536;
      }
      get naturalHeight() {
        return this.complete ? super.naturalHeight : 1024;
      }
    };
    const { render } = await import('/interiors/render.mjs');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 240;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const room = { id: 'r', kind: 'room', style: 'oak', x: 10, y: 10, w: 8, h: 8, angle: 0 };
    const scene = {
      plan: { width: 20, height: 20 },
      level: { objects: [room] },
      people: new Map(),
      w: 240,
      h: 240,
      ratio: 1,
    };
    const colors = () => {
      const pix = g.getImageData(80, 80, 80, 80).data,
        reds = new Set();
      for (let i = 0; i < pix.length; i += 4) reds.add(pix[i]);
      return [reds.size, pix[0], pix[1], pix[2]];
    };
    function paint() {
      render(g, scene, { cam: { cx: 10, cy: 10, px: 25 } }, paint);
      window.wood = colors();
    }
    paint();
    paint();
    return window.wood;
  });
  assert(initial[1] > initial[2] + 30, 'Room must remain filled during loading');
  release();
  await cold.waitForFunction(() => window.wood[0] > 24, null, { timeout: 4500 });
  await cold.close();
  const linked = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await linked.goto(origin + '/#builder/interiors');
  await linked.locator('.map-library[open]').waitFor({ timeout: 5000 });
  assert.equal(
    await linked.locator('.map-card').count(),
    templates.filter((m) => (m[4] || 'Interiors') === 'Interiors').length,
  );
  assert.equal(await linked.locator('[data-kind=Interiors]').getAttribute('aria-pressed'), 'true');
  await linked.locator('[data-specialty=Guildhouses]').click();
  await linked.locator('[data-layout=wayfarers-hall]').click();
  await linked.locator('#preview-floor').selectOption('1');
  assert(await linked.locator('#place-layout').isEnabled());
  await linked.close();
  const beforeRoll = store.revision();
  const mobile = await browser.newPage({ viewport: { width: 360, height: 780 } });
  mobile.setDefaultTimeout(4500);
  await mobile.goto(origin + '/#builder/encounters');
  const scene = (s) => mobile.locator(s);
  await scene('#roll-encounter').waitFor();
  assert.equal(await scene('.encounter-number').last().innerText(), 'd20 · 20');
  await scene('#encounter-setting').selectOption('Roads');
  assert.equal(await scene('.encounter-number').last().innerText(), 'd4 · 4');
  assert.equal(await scene('.map-card').count(), 4);
  await scene('#map-size').selectOption('Small');
  assert.equal(await scene('.map-card').count(), 1);
  await scene('#map-find').fill('ocean');
  assert(await scene('#roll-encounter').isDisabled());
  assert(await scene('dialog button[type=submit]').isDisabled());
  await scene('#map-find').fill('');
  await scene('#map-size').selectOption('');
  const keys = await scene('.map-card').evaluateAll((nodes) => nodes.map((n) => n.dataset.layout));
  const picks = [];
  for (let i = 0; i < 5; i++) {
    await scene(i ? '#reroll-encounter' : '#roll-encounter').click();
    const key = await scene('select[name=template]').inputValue();
    assert(keys.includes(key));
    assert(await scene('.encounter-hook p').isVisible());
    assert(!(await scene('#place-layout').isVisible()));
    assert.notEqual(picks.at(-1), key);
    picks.push(key);
  }
  assert.equal(new Set(picks.slice(0, 4)).size, 4);
  assert.equal(store.revision(), beforeRoll);
  await mobile.close();
  console.log('PASS Encounter links, filtered rolls without repeats, and mobile DM prompts without saving');
  console.log('PASS Late floor image replaces the solid base with a textured fill');
  await p.goto(origin);
  await act('nav', 'builder');
  await q('.asset-card').first().waitFor();
  assert.equal(Number(await q('.asset-cards[data-results]').first().getAttribute('data-results')),props.length);
  assert.equal(await q('[data-w=prop]').count(),72);
  const rev = store.revision();
  await find('Bram Alder');
  assert.match(await q('.inspector').innerText(), /House round/);
  await work('clear');
  await place();
  assert.match(await q('.inspector').innerText(), /Innkeeper/i);
  await work('record');
  assert.match(await q('dialog').innerText(), /sample NPC/);
  await act('close', null, 'dialog');
  await work('preview');
  assert.equal(await q('.build-sidebar').count(), 0);
  await work('preview');
  assert.equal(store.revision(), rev);
  await work('clear');
  await find('Stone stairs');
  await work('follow');
  assert.equal(await q('#floor-id option:checked').innerText(), 'Guest rooms');
  await q('#floor-id').selectOption({ label: 'Taproom' });
  await changed(() => work('save'));
  assert.equal(plan().floors.length, 3);
  assert.equal(current().entries.filter((o) => o.type === 'npc').length, 6);
  console.log('PASS Uncommitted example, one-click token stats, stairs and three-storey save');
  // A pre-Terrain map with a map-sized forest Room drawn after the interior.
  const legacy = store.read(),
    tavern = legacy.campaigns[0].interiors[0];
  const forestRoom = shape('room', 40.5, 30.25, 79, 58.5, 0, { style: 'pine' });
  tavern.floors[0].objects.push(forestRoom);
  store.write(legacy);
  const oldRev = store.revision();
  await p.reload();
  await work('side', 'terrain');
  await q('[data-w=convertGround]').waitFor();
  assert.equal(store.revision(), oldRev, 'Loading old forest rooms must not rewrite them');
  assert.equal(await q('#ground-status').innerText(), 'Forest floor');
  await changed(() => work('land', 'cobble'));
  assert.deepEqual(list().at(-1), { ...forestRoom, style: 'cobble' });
  await changed(() => work('undo'));
  await changed(() => work('convertGround'));
  assert.equal(list()[0].layer, 'ground');
  assert.equal(list()[0].w, 80);
  assert.equal(list()[0].style, 'pine');
  assert.equal(list()[0].id, forestRoom.id);
  assert.deepEqual(list().slice(1), tavern.floors[0].objects.slice(0, -1));
  await changed(() => work('undo'));
  assert.deepEqual(list().at(-1), forestRoom);
  await work('side', 'props');
  console.log('PASS Existing outdoor room loads unchanged, converts to borderless ground, and undoes');
  // Browse and stamp a furnished building into the running scene without creating a new map.
  const beforeStamp = list(),
    beforeStaff = current().entries.length;
  await work('stamp');
  assert.equal(await q('[data-specialty]').count(), 13);
  for (const [kind, minimum] of [
    ['Shops', 22],
    ['Inns', 12],
    ['Bars', 8],
    ['Royal courts', 5],
    ['Guildhouses', 12],
    ['Houses', 14],
    ['Towers', 5],
    ['Civic', 7],
    ['Estates', 4],
    ['Underworld', 4],
    ['Sacred', 4],
    ['Arcane schools', 1],
    ['Smithies', 11],
  ]) {
    await q('[data-specialty="' + kind + '"]').click();
    assert((await q('.map-card').count()) >= minimum);
  }
  await q('#map-size').selectOption('Small');
  await q('#map-find').fill('village blacksmith');
  await q('[data-layout=cinderbell]').click();
  assert.equal(await field('name').inputValue(), 'Cinderbell Forge');
  await q('#fit-layout').click();
  assert.equal(await field('width').inputValue(), '12');
  await q('#place-layout').click();
  await p.keyboard.press('Escape');
  assert.deepEqual(list(), beforeStamp);
  assert.equal(current().entries.length, beforeStaff);
  await work('stamp');
  await q('[data-specialty=Shops]').click();
  await q('[data-layout=moonblind-arcana]').click();
  await q('#preview-floor').selectOption('1');
  await q('#place-layout').click();
  await p.mouse.move(...(await point(-331, -123)));
  await p.keyboard.press('r');
  await changed(() => place(-331, -123));
  assert.equal(current().interiors.length, 1);
  assert.deepEqual(list().slice(0, beforeStamp.length), beforeStamp);
  const added = list().slice(beforeStamp.length);
  assert(added.filter((o) => o.kind === 'prop').length >= 10);
  assert(added.some((o) => o.kind === 'room' && o.angle === 90));
  assert(!added.some((o) => o.toFloor));
  assert.equal(current().entries.length - beforeStaff, added.filter((o) => o.kind === 'token').length);
  await changed(() => work('undo'));
  assert.deepEqual(list(), beforeStamp);
  await changed(() => work('redo'));
  assert.deepEqual(list().slice(beforeStamp.length), added);
  await changed(() => work('undo'));
  await work('side', 'build');
  await work('interiors');
  await q('[data-specialty=Inns]').click();
  await q('[data-layout=last-penny]').click();
  await q('#place-layout').click();
  await changed(() => place(327, 136));
  const visitor = list()
    .slice(beforeStamp.length)
    .find((o) => o.kind === 'token');
  assert(visitor);
  assert.equal(current().entries.find((e) => e.id === visitor.entryId).name, 'Penny Rusk');
  assert.equal(current().entries.find((e) => e.id === visitor.entryId).visible, false);
  await changed(() => work('undo'));
  await work('side', 'props');
  console.log('PASS Building types, size and search, cancel, rotation, placing one storey and undo');
  await find('Bram Alder');
  await work('record');
  await act('edit', null, 'dialog');
  await field('visible').check();
  await field('stat0').fill('20');
  await field('notes').fill('SECRET CAPTAIN');
  await field('maxHp').fill('19');
  await field('actions').fill('Private healing effect');
  await field('face').nth(3).check();
  await submit();
  assert.equal(current().entries.find((e) => e.name === 'Bram Alder').scores[0], 20);
  assert.match(await q('.inspector').innerText(), /Private healing effect/);
  await work('fight');
  assert.equal(await field('maxHp').inputValue(), '19');
  await field('hp').fill('13');
  await field('initiative').fill('20');
  await field('conditions').fill('Prone');
  await submit();
  await act('nav', 'builder');
  await find('Bram Alder');
  assert.match(await q('.inspector').innerText(), /13\s*\/\s*19/);
  assert.match(await q('.inspector').innerText(), /Prone/);
  await work('preview');
  const opened = p.waitForEvent('popup');
  await work('present');
  const player = await opened;
  player.setDefaultTimeout(5000);
  player.on('pageerror', (e) => errors.push(e.message));
  await player.locator('canvas[aria-label^="Local map"]').waitFor();
  assert.equal(await player.locator('[data-w=actor],.build-sidebar,.inspector,#floor-id').count(), 0);
  assert.doesNotMatch(
    await player.locator('body').innerText(),
    /Private healing effect|SECRET CAPTAIN|Prone/,
  );
  await changed(() => work('hide'));
  assert.equal(
    list().find((o) => o.entryId === current().entries.find((e) => e.name === 'Bram Alder').id).hidden,
    true,
  );
  await work('present');
  await player.getByText('Presentation ended').waitFor();
  await player.close();
  console.log('PASS Edited NPC, active combat conditions, live HP, hidden tokens and live table window');
  await act('nav', 'atlas', 'header');
  await act('detail', 'alder');
  assert.equal(await q('dialog [data-do=openInterior]').count(), 1);
  await act('newInterior', null, 'dialog');
  await field('template').selectOption('blank');
  await field('name').fill('Great hall');
  await field('width').fill('512');
  await field('height').fill('512');
  await submit();
  assert.equal(plan().width, 512);
  assert.equal(plan().locationId, 'alder');
  await work('mini');
  await q('canvas.minimap').waitFor();
  await q('canvas.minimap').click({ position: { x: 85, y: 55 } });
  await work('mini');
  await work('fit');
  await tool('room');

  await changed(() => drag(-238, -170, 238, 170));
  assert.equal(list()[0].kind, 'room');
  const center = () =>
    p.evaluate(() => {
      const canvas = document.querySelector('.stage canvas[tabindex]');
      const pixels = canvas
        .getContext('2d')
        .getImageData(canvas.width / 2 - 60, canvas.height / 2 - 60, 120, 120).data;
      const sum = [0, 0, 0];
      const colors = new Set();
      for (let i = 0; i < pixels.length; i += 4) {
        for (let j = 0; j < 3; j++) sum[j] += pixels[i + j];
        colors.add((pixels[i] << 16) + (pixels[i + 1] << 8) + pixels[i + 2]);
      }
      return [...sum.map((x) => Math.round(x / 14400)), colors.size];
    });
  const oak = await center();
  assert(oak[0] > oak[1] + 13 && oak[3] > 45, 'Expected visible textured wood, got ' + oak);
  await work('tool', 'fill', '.construct');
  await work('surface', 'water');
  await changed(() => place());
  assert.equal(list().length, 1);
  assert.equal(list()[0].style, 'water');
  const pool = await center();
  assert(pool[2] > pool[0] + 30, 'Expected water beneath grid, got ' + pool);
  await tool('select');
  await place();
  await changed(() => work('surface', 'tile'));
  assert.equal(list()[0].style, 'tile');
  await changed(() => q('#fill-choice').selectOption('oak'));
  assert.equal(list()[0].style, 'oak');
  await work('clear');
  await changed(() => work('ground'));
  assert.equal(list()[0].w, 512);
  assert(list()[0].locked);
  assert.equal(list()[1].kind, 'room');
  await changed(() => work('undo'));
  const stillOak = async (reason = 'Indoor floor must cover outdoor materials') => {
    const current = await center();
    assert(
      current[3] > 200 && oak.slice(0, 3).every((v, i) => Math.abs(current[i] - v) <= 1),
      reason + ' ' + current,
    );
  };
  // Paint across an existing room. Test the live preview, stored layers and hit order.
  await work('side', 'terrain');
  assert.ok(Object.keys(outdoorLabels).length >= 80);
  assert.equal(await q('[data-w=land]').count(), Object.keys(outdoorLabels).length);
  await changed(() => work('land', 'pine'));
  assert.equal(list()[0].layer, 'ground');
  assert.equal(list()[1].style, 'oak');
  await stillOak();
  const roadside = async () =>
    p.evaluate(() => {
      const canvas = document.querySelector('.stage canvas[tabindex]');
      const pixels = canvas
        .getContext('2d')
        .getImageData(canvas.width / 2 + 285, canvas.height / 2 - 12, 24, 24).data;
      const sum = [0, 0, 0];
      for (let i = 0; i < pixels.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += pixels[i + k];
      return sum.map((t) => Math.round(t / (pixels.length / 4)));
    });
  const forest = await roadside();
  await tool('path');
  await work('line', 'straight');
  await work('land', 'cobble');
  await p.mouse.move(...(await point(-354, 0)));
  await p.mouse.down();
  await p.mouse.move(...(await point(350, 0)), { steps: 7 });
  await p.waitForTimeout(80);
  await stillOak('Path preview must be under the room');
  assert.notDeepEqual(await roadside(), forest, 'Path preview should be visible outdoors');
  await changed(() => p.mouse.up());
  const road = list().at(-1);
  assert.equal(road.layer, 'path');
  assert.equal(road.route.length, 2);
  assert.equal(road.style, 'cobble');
  await stillOak();
  const cobble = await roadside();
  assert.notDeepEqual(cobble, forest);
  await work('terrainMode', 'brush');
  await work('land', 'snow');
  await changed(() => drag(-360, 0, 360, 0));
  assert.equal(list().at(-1).layer, 'terrain');
  assert(list().at(-1).route.length > 2);
  assert.deepEqual(await roadside(), cobble, 'Roads stay above brushed terrain');
  await stillOak();
  await changed(() => place(300, 120));
  assert.equal(list().at(-1).route.length, 1);
  const stamp = await p.evaluate(() => {
    const canvas = document.querySelector('.stage canvas[tabindex]');
    return [
      ...canvas.getContext('2d').getImageData(canvas.width / 2 + 300, canvas.height / 2 + 120, 1, 1).data,
    ];
  });
  assert(stamp[2] > 125, 'A single brush tap should paint snow outside the room ' + stamp);
  await changed(() => work('undo'));
  await q('#brush-shape').selectOption('floor');
  await changed(() => drag(-360, -190, 360, 190));
  assert.equal(list().at(-1).layer, 'terrain');
  assert(!list().at(-1).route);
  await stillOak('A newly drawn outdoor rectangle goes behind existing indoor flooring');
  await changed(() => work('undo'));
  await work('terrainMode', 'ground');
  await changed(() => work('land', 'beach'));
  assert.equal(list().length, 4);
  await stillOak();
  await place();
  assert.equal(await q('#fill-choice').inputValue(), 'oak');
  await place(299, 0);
  assert.equal(await q('#stroke-width').inputValue(), '2');
  await changed(async () => {
    await q('#stroke-width').fill('3.5');
    await q('#stroke-width').press('Tab');
  });
  assert.equal(list().at(-2).pathWidth, 3.5);
  await stillOak();
  await changed(() => work('clearGround'));
  assert.equal(list().length, 3);
  await stillOak();
  await changed(() => work('undo'));
  await changed(() => work('redo'));
  for (let i = 0; i < 6; i++) await changed(() => work('undo'));
  assert.equal(list().length, 1);
  await work('side', 'build');
  console.log('PASS Ground, path preview and brush stay under a room, editable widths, undo and redo');
  await work('tool', 'oval', '.construct');
  await changed(() => drag(-150, -55, 150, 55));
  assert.equal(list().at(-1).outline.length, 40);
  await changed(() => work('undo'));
  await work('tool', 'freehand', '.construct');
  await changed(async () => {
    await p.mouse.move(...(await point(-92, -48)));
    await p.mouse.down();
    for (const [x, y] of [
      [85, -49],
      [76, 54],
      [-33, 22],
      [-86, 66],
    ])
      await p.mouse.move(...(await point(x, y)), { steps: 4 });
    await p.mouse.up();
  });
  assert(list().at(-1).outline.length > 5);
  await changed(() => work('undo'));
  await tool('select');
  console.log('PASS Textured room pixels, Fill, selection swatches, inspector, background and oval undo');
  await work('side', 'props');
  const search = q('.shelf-search input');
  await search.fill('chair');
  await work('star', 'chair');
  await work('favorites');
  assert.equal(await q('.asset-card').count(), 1);
  await work('prop', 'chair');
  await changed(() => place());
  await p.keyboard.press('Escape');
  await place();
  await q('.inspector').waitFor();
  await changed(() => work('turn'));
  assert.equal(list().at(-1).angle, 90);
  await changed(() => work('mirror'));
  assert(list().at(-1).flip);
  await changed(() => work('copy'));
  assert.equal(list().length, 3);
  await changed(() => work('remove'));
  assert.equal(list().length, 2);
  await changed(() => work('undo'));
  assert.equal(list().length, 3);
  await changed(() => work('redo'));
  assert.equal(list().length, 2);

  await place();
  await work('properties');
  await field('objectName').fill('Seat of Power');
  await field('note').fill('SECRET OBJECT');
  await submit();
  assert.equal(list().at(-1).note, 'SECRET OBJECT');
  await work('clear');
  await changed(() => drag(0, 0, 68, 34));
  assert.equal(list().at(-1).x, 258);
  await work('clear');
  await place(-100, -100);
  await work('group');
  assert.match(await q('.selection-title').innerText(), /2 objects/);
  await work('clip');
  await work('addFloor');
  await field('name').fill('Loft');
  await submit();
  assert.equal(plan().floors.length, 2);
  await p.keyboard.press('Control+v');
  await changed(() => place());
  assert.equal(plan().floors.at(-1).objects.length, 2);
  await work('clear');
  await q('#floor-id').selectOption({ label: 'Ground floor' });
  await work('side', 'build');
  await work('kit', 'library');
  await changed(() => place(-300, -100));
  assert(list().length > 10);
  await work('clear');
  await tool('door');
  await changed(() => place(0, 170));
  await p.keyboard.press('Escape');
  await place(0, 170);
  await work('properties');
  await field('toFloor').selectOption({ label: 'Loft' });
  await submit();
  await work('follow');
  assert.equal(await q('#floor-id option:checked').innerText(), 'Loft');
  await work('addFloor');
  await field('duplicate').check();
  await submit();
  assert.equal(plan().floors.at(-1).objects.length, 2);
  await work('floors');
  await work('deleteFloor');
  await submit();
  assert.equal(plan().floors.length, 2);
  console.log(
    'PASS City-linked 512 × 512 interior, drawing, favorites, rotation, mirroring, drag, undo, room copy, furnished kits, linked doors and floor management',
  );
  await work('side', 'people');
  await work('actor', 'new:8');
  await changed(() => place(0, 80));
  assert.match(await q('.inspector').innerText(), /Oswin Thistle/);
  const name = plan().name;
  await p.reload();
  await q('.build-title').waitFor();
  assert((await q('.build-title').innerText()).includes(name));
  await find('Oswin Thistle');
  await work('clear');
  await work('side', 'people');
  await work('newNPC');
  await field('name').fill('Rae');
  await field('role').fill('Clerk');
  await field('stat2').fill('12');
  await field('maxHp').fill('27');
  await field('face').nth(2).check();
  await submit();
  const made = current().entries.find((e) => e.name === 'Rae');
  assert.equal(made.face, 2);
  await work('actor', made.id);
  await changed(() => place(130, 100));
  assert.match(await q('.inspector').innerText(), /Clerk/i);
  await work('visibility');
  await submit();
  assert.equal(current().entries.find((e) => e.id === made.id).visible, true);
  await work('editPerson');
  await field('role').fill('Scribe');
  await submit();
  assert.match(await q('.inspector').innerText(), /Scribe/i);
  await work('clear');
  await work('side', 'props');
  for (const [width, height] of [
    [589, 910],
    [390, 844],
    [360, 780],
    [1024, 690],
    [812, 375],
    [936, 668],
    [480, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(100);
    const issues = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          'header,.build-toolbar,.build-bottom,.builder-floor,.shelf-tabs,.shelf-filter,.shelf-end,.build-sidebar',
        ),
      )
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return (r.width && r.left < -2) || r.right > innerWidth + 2 || el.scrollWidth > el.clientWidth + 3;
        })
        .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
    );
    assert.deepEqual(issues, [], width + 'px ' + JSON.stringify(issues));
  }
  await work('stamp');
  assert.equal(await q('.map-card').count(), templates.length - 1);
  await q('[data-kind=Towns]').click();
  assert.equal(await q('.map-card').count(), templates.filter((m) => m[4] === 'Towns').length);
  await q('#map-find').fill('harbour');
  await q('[data-layout=saltglass-wharf]').click();
  assert.equal(await field('name').inputValue(), 'Saltglass Wharf');
  await q('.map-back').click();
  await q('#map-find').fill('');
  await q('[data-kind=Coasts]').click();
  await q('[data-layout=cormorant]').click();
  await q('#preview-floor').selectOption('1');
  await field('staff').uncheck();
  await submit();
  assert.equal(plan().name, 'The Cormorant');
  assert.equal(plan().floors.length, 2);
  assert(!list().some((o) => o.kind === 'token'));
  assert(list().some((o) => o.outline));
  assert(list().some((o) => o.toFloor === plan().floors[1].id));
  await q('#floor-id').selectOption({ label: 'Cargo hold' });
  await work('preview');
  assert.equal(await q('.build-sidebar').count(), 0);
  assert.equal(await q('.map-library[open]').count(), 0);
  console.log('PASS Mobile gallery filters, previews, editable ship without NPCs and player view');
  await work('preview');
  await p.setViewportSize({ width: 1366, height: 830 });
  await work('side', 'build');
  await work('encounters');
  await q('#encounter-setting').selectOption('Woodlands');
  await q('#roll-encounter').click();
  const hook = await q('.encounter-hook p').innerText();
  const title = await field('name').inputValue();
  const w = +(await field('width').inputValue());
  assert(w > 0 && w <= 36);
  await submit();
  assert.equal(plan().name, title);
  assert.equal(plan().width, w);
  assert.equal(list()[0].note, hook);
  await work('prompt');
  assert.equal(await q('.inspector p').innerText(), hook);
  await work('properties');
  await field('note').fill('Private encounter twist');
  await submit();
  assert.equal(list()[0].note, 'Private encounter twist');
  await p.reload();
  await p.setViewportSize({ width: 360, height: 780 });
  await work('prompt');
  assert.equal(await q('.inspector p').innerText(), 'Private encounter twist');
  assert(
    await q('.build-toolbar').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    'Phone encounter toolbar overflows',
  );
  await work('preview');
  assert.equal(await q('[data-w=prompt]').count(), 0);
  assert(!(await q('body').innerText()).includes('Private encounter twist'));
  console.log('PASS Rolled map creation, editing and reloading the DM note, and private player preview');
  await work('preview');
  await p.setViewportSize({ width: 1410, height: 910 });
  await work('side', 'build');
  await work('towns');
  assert.equal(await q('.map-card').count(), 9);
  await q('[data-layout=ternhook]').click();
  assert.equal(await q('#preview-floor option').count(), 5);
  assert.equal(await q('.street-preview').count(), 1);
  await q('[data-layout=crownmere]').click();
  assert.equal(await q('#preview-floor option').count(), 54);
  const city = await q('.street-preview').boundingBox();
  // The royal keep sits directly above the fountain on the centre line.
  await p.mouse.click(city.x + city.width / 2, city.y + 0.11 * city.height);
  assert.equal(await q('#preview-floor option:checked').innerText(), 'Swansmere Manor');
  await q('#town-preview-back').click();
  assert.equal(await q('#preview-floor').inputValue(), '0');
  await submit();
  assert.equal(plan().name, 'Crownmere');
  assert.equal(plan().floors.length, 54);
  assert.equal(list().filter((o) => o.toFloor).length, 33);
  const townRev = store.revision();
  const streetLevel = () => q('#floor-id option:checked').innerText();
  const stage = await q('.stage canvas[tabindex]').boundingBox();
  const px = Math.min((stage.width - 34) / (196 + 1.35), (stage.height - 130) / (152 + 1.35));
  const estate = await point(0, (14 - 76) * px);
  await p.mouse.move(...estate);
  await p.mouse.dblclick(...estate);
  assert.equal(await streetLevel(), 'Swansmere Manor');
  await work('backTown');
  assert.equal(await streetLevel(), 'Town streets');
  await p.mouse.click(...estate);
  assert.match(await q('[data-w=follow]').innerText(), /Enter Swansmere Manor/);
  await work('follow');
  assert.equal(await streetLevel(), 'Swansmere Manor');
  await work('townGuide');
  assert.equal(await q('[data-w=visit]').count(), 33);
  await q('#town-find').fill('Asterglass');
  await work('visit');
  assert.equal(await streetLevel(), 'Asterglass Spire');
  await find('Stairs to The revolving library');
  await work('follow');
  assert.match(await streetLevel(), /revolving library/);
  await work('preview');
  assert.equal(await q('[data-w=townGuide], [data-w=backTown],#floor-id').count(), 0);
  assert(!(await q('body').innerText()).includes('Swansmere Manor'));
  await work('preview');
  await work('backTown');
  await p.setViewportSize({ width: 390, height: 844 });
  await work('townGuide');
  await q('#town-find').fill('briarbell');
  await work('visit');
  assert.equal(await streetLevel(), 'Briarbell Cottage');
  await work('backTown');
  assert.equal(await streetLevel(), 'Town streets');
  assert.equal(store.revision(), townRev, 'visiting buildings must not write campaign changes');
  console.log(
    'PASS Town preview, large city creation, roofs, homes, directory, upper floors, private view and return',
  );
  await p.setViewportSize({ width: 1410, height: 910 });
  await work('side', 'props');
  await q('#category').selectOption({ label: 'Town buildings' });
  await work('prop', 'roof-pine');
  await changed(() => place(0, 0));
  const countBefore = current().entries.length;
  await work('attachInterior');
  await field('interior').selectOption('needle-alley');
  await field('name').fill('Nightingale House');
  await field('staff').uncheck();
  await submit();
  assert.equal(current().entries.length, countBefore);
  assert.equal(plan().floors.length, 56);
  assert.equal(list().at(-1).toFloor, plan().floors[54].id);
  await work('follow');
  assert.equal(await streetLevel(), 'Nightingale House');
  await work('backTown');
  await p.reload();
  await work('townGuide');
  await q('#town-find').fill('nightingale');
  await work('visit');
  assert.equal(await streetLevel(), 'Nightingale House');
  console.log(
    'PASS New roofs accept named, furnished multi-floor interiors and retain their links after reload',
  );
  await work('side', 'build');
  await work('dungeons');
  assert.equal(await q('.map-card').count(), templates.filter((m) => m[4] === 'Dungeons').length);
  await q('#dungeon-theme').selectOption('Strongholds');
  await q('#dungeon-depth').selectOption('5');
  assert.equal(await q('.map-card').count(), 1);
  assert.equal(await field('template').inputValue(), 'rook-prison');
  await q('#dungeon-theme').selectOption('Crypts');
  assert(await q('dialog button[type=submit]').isDisabled());
  await q('#dungeon-depth').selectOption('4');
  await q('[data-layout=nine-wakes]').click();
  assert.equal(await q('[data-preview-level]').count(), 2);
  await q('[data-preview-level="1"]').click();
  assert.equal(await q('#preview-floor option:checked').innerText(), 'The flooded nave');
  assert.match(await q('.dungeon-preview').innerText(), /after each bell/);
  await q('[data-preview-level="0"]').click();
  await q('[data-preview-level="2"]').click();
  assert.equal(await q('#preview-floor option:checked').innerText(), 'Coffin gallery');
  await submit();
  assert.equal(plan().floors.length, 4);
  assert.equal(await streetLevel(), 'Processional court');
  await work('dmGuide');
  assert.equal(await q('[data-w=locateNote]').count(), 4);
  await q('#dm-find').fill('fresh ink');
  assert.equal(await q('[data-w=locateNote]').count(), 1);
  await work('locateNote');
  assert.match(await q('.inspector p').innerText(), /witness list/);
  await work('properties');
  await field('note').fill('Only the clerk knows the ninth name.');
  await submit();
  await p.reload();
  await p.setViewportSize({ width: 390, height: 844 });
  await work('dmGuide');
  assert.match(await q('.dm-guide-list').innerText(), /knows the ninth name/);
  await work('visit', plan().floors[2].id);
  assert.equal(await streetLevel(), 'Coffin gallery');
  await work('dmGuide');
  await work('visit', plan().floors[0].id);
  await work('preview');
  assert.equal(await q('[data-w=dmGuide], [data-w=locateNote]').count(), 0);
  assert.doesNotMatch(await q('body').innerText(), /ninth name|Coffin gallery|halfway through a funeral/);
  console.log('PASS Dungeon filters, alternate passages, editable DM key, mobile return and player privacy');
  assert.deepEqual(errors, []);
  console.log('PASS NPC presets, created people, reload, narrow and landscape layouts, no JavaScript errors');
} catch (error) {
  console.error('Browser errors', errors, (await q('body').innerText()).slice(-900));
  throw error;
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
