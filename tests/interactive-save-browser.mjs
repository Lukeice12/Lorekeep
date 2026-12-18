// Real pointer events and SQLite writes. Count unnecessary copies instead of
// enforcing machine-dependent timing thresholds.
import assert from 'node:assert/strict';
import { workshopSession } from './workshop-session.mjs';
import { shape } from '../public/interiors/model.mjs';
import { steamCampaign } from '../public/steam-atlas.mjs';

await workshopSession('Save probe', (floor, plan, c) => {
  floor.objects = [shape('room', 14, 10, 8, 6, 0, { style: 'oak', name: 'Study' })];
  const sample = steamCampaign();
  c.interiors.push(...sample.interiors);
  c.entries.push(...sample.entries);
}, async ({ p, q, store, read, point, place, edit, change }) => {
  const requests = [];
  const rejectDrop = Promise.withResolvers();
  await p.route('**/api/state', async route => {
    const request = route.request();
    if (request.method() !== 'PUT') return route.continue();
    requests.push(request.postDataJSON());
    if (requests.length === 1) {
      await rejectDrop.promise;
      return route.fulfill({ status: 500, json: { error: 'Simulated failure' } });
    }
    return route.continue();
  });
  await p.evaluate(() => {
    // Record the actual on-screen centre of the selected room each time it
    // paints, independently of the object list and its last saved position.
    const g = document.querySelector('.stage canvas[tabindex]').getContext('2d');
    const stroke = g.strokeRect;
    g.strokeRect = function (...args) {
      if (this.strokeStyle === '#ffdf91') window.roomCenter = this.getTransform().e;
      return stroke.apply(this, args);
    };
    const clone = window.structuredClone;
    window.campaignClones = 0;
    window.structuredClone = (value, ...args) => {
      if (value?.interiors && value?.entries) window.campaignClones++;
      return clone(value, ...args);
    };
  });
  const drag = async () => {
    await p.mouse.move(...await point());
    await p.mouse.down();
    await p.mouse.move(...await point(55, 0), { steps: 7 });
    await p.mouse.up();
  };
  await place();
  await q('.inspector').waitFor();
  await p.waitForFunction(() => Number.isFinite(window.roomCenter));
  const original = await p.evaluate(() => window.roomCenter);
  try {
    await Promise.all([
      p.waitForRequest(r => r.method() === 'PUT' && r.url().endsWith('/api/state')),
      drag(),
    ]);
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    assert.ok(await p.evaluate(() => window.roomCenter) > original + 20, 'Drop snapped back while saving');
    assert.equal(read()[0].x, 14);
  } finally {
    rejectDrop.resolve();
  }
  await q('#status').filter({ hasText: 'Simulated failure' }).waitFor();
  await p.waitForFunction(x => window.roomCenter === x, original);
  assert.equal(store.revision(), 1);
  assert.equal(read()[0].x, 14);
  await change(drag, rows => rows[0].x !== 14);
  const x = read()[0].x;
  await change(() => edit('undo'), rows => rows[0].x === 14);
  await change(() => edit('redo'), rows => rows[0].x === x);
  assert.equal(store.revision(), 4);
  assert.equal(await p.evaluate(() => window.campaignClones), 0);
  assert.equal(requests.length, 4);
  assert.deepEqual(requests[0], requests[1]);
  assert.ok(requests.every(({ edits }) => edits.length === 1 && edits[0][0].at(-1) === 'x'));

  // Creating a new NPC also changes the codex, so it needs a general draft.
  await edit('side', 'people');
  await edit('actor', 'new:8');
  await change(() => place(0, 80), rows => rows.some(o => o.kind === 'token'));
  const token = read().find(o => o.kind === 'token');
  assert.ok(store.read().campaigns[0].entries.some(e => e.id === token.entryId));
  assert.equal(await p.evaluate(() => window.campaignClones), 1);
  console.log('PASS Failed drag, retry, undo, redo, sparse room edits and new NPC creation');
});
