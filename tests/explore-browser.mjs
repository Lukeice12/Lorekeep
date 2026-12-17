// Separate DM and player browser contexts against a disposable SQLite campaign.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { exploreFixture } from './explore-fixture.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-explore-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const state = store.read(), c = state.campaigns[0], { plan, entries } = exploreFixture();
c.interiors = [plan];
c.entries.push(...entries);
store.write(state);
const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const screen = async (width, height) => {
  const p = await browser.newPage({ viewport: { width, height } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(9500);
  return p;
};
const dm = await screen(1366, 810), guest = await screen(1160, 770);
const db = () => store.read().campaigns[0].interiors[0].floors;
const button = (action, id) => dm.locator('[data-w="' + action + '"]' + (id ? '[data-id="' + id + '"]' : '')).first();
const submit = async () => {
  await dm.locator('dialog button[type=submit]').click();
  await dm.locator('dialog[open]').waitFor({ state: 'hidden' });
};
async function point(p, x, y) {
  return p.locator('.stage canvas[tabindex]').evaluate((canvas, [x, y]) => {
    const b = canvas.getBoundingClientRect();
    const screen = canvas.getContext('2d').getTransform().transformPoint(new DOMPoint(x, y));
    return [b.x + screen.x * b.width / canvas.width, b.y + screen.y * b.height / canvas.height];
  }, [x, y]);
}
async function drag(p, x1, y1, x2, y2) {
  const a = await point(p, x1, y1), b = await point(p, x2, y2);
  await p.mouse.move(...a);
  await p.mouse.down();
  await p.mouse.move(...b, { steps: 8 });
  await p.mouse.up();
}
const manage = async (action, payload = {}) => {
  const response = await fetch(base + '/api/room', { method: 'POST',
    headers: { origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, campaignId: c.id, ...payload }) });
  assert.equal(response.status, 200);
  return response.json();
};
const find = async (key) => {
  await button('directory').click();
  await button('find', key).click();
  await dm.locator('.inspector').waitFor();
};
const waitForSave = async (action) => {
  const done = dm.waitForResponse((response) =>
    response.url() === base + '/api/state' && response.request().method() === 'PUT');
  await action();
  assert.equal((await done).status(), 200);
  await dm.waitForFunction(() => document.querySelector('#local')?.textContent !== 'Saving…');
};
try {
  await dm.goto(base + '/#builder');
  await find('Scout-token');
  await button('vision').click();
  await dm.locator('[name=darkvision]').fill('5');
  await dm.locator('[name=lightRadius]').fill('3');
  await submit();
  const scout = db()[0].objects.find((o) => o.id === 'Scout-token');
  assert.equal(scout.darkvision, 5);
  assert.equal(scout.lightRadius, 3);
  await button('clear').click();
  await button('explore').click();
  await dm.locator('[name=sightMode]').selectOption('individual');
  await dm.locator('[name=nightSight]').check();
  await dm.locator('[name=visionId]').selectOption('Scout');
  await dm.locator('[name=movement]').selectOption('ask');
  await submit();
  assert.equal(db()[0].exploration.mode, 'individual');
  assert.equal(db()[0].exploration.nightSight, true);
  await button('preview').click();
  await dm.locator('.workshop.player').waitFor();
  await button('preview').click();
  const { origin } = await manage('start', { address: '127.0.0.1', combat: false, discord: '',
    scene: { type: 'floor', bid: 'peak', fid: 'hall' } });
  const { token } = await manage('invite', { name: 'Rae', role: 'player', characterId: 'Scout' });
  await guest.goto(origin + '/#join=' + token);
  await guest.locator('#accept').click();
  await guest.locator('.explore-hint').filter({ hasText: 'DM approval' }).waitFor();
  const scene = async () => (await (await guest.request.get(origin + '/api/table')).json()).scene;
  assert.doesNotMatch(JSON.stringify(await scene()), /hidden-chest|Vault|Guard|SECRET|full-layout|lightRadius|darkvision/);
  assert.match(JSON.stringify(await scene()), /carryingLight/);
  const fraud = async (fields) => (await guest.request.post(origin + '/api/move', {
    headers: { origin }, data: { bid: 'peak', fid: 'hall', tokenId: 'Scout-token',
      request: { action: 'move', fromX: 8.5, fromY: 7.5, x: 8.5, y: 8.5 }, ...fields },
  })).status();
  assert.equal(await fraud({ tokenId: 'Guide-token' }), 403);
  assert.equal(await fraud({ fid: 'below' }), 403);
  assert.equal(await fraud({ request: { action: 'move', fromX: 8.5, fromY: 7.5, x: 11.5, y: 7.5 } }), 403);
  await guest.mouse.click(...await point(guest, 9.91, 7));
  await guest.locator('.explore-hint').filter({ hasText: 'Waiting for DM approval' }).waitFor();
  assert.equal(db()[0].objects.find((o) => o.id === 'door').doorState, undefined);
  await dm.bringToFront();
  await button('explore').filter({ hasText: 'Requests' }).click();
  await waitForSave(() => button('approveMove').click());
  assert.equal(db()[0].objects.find((o) => o.id === 'door').doorState, 'open');
  assert.match(JSON.stringify(await scene()), /hidden-chest/);
  await guest.bringToFront();
  await guest.locator('.explore-hint').filter({ hasText: 'Drag your token' }).waitFor();
  await drag(guest, 8.5, 7.5, 11.5, 7.5);
  await guest.locator('.explore-hint').filter({ hasText: 'Waiting for DM approval' }).waitFor();
  await dm.bringToFront();
  await button('explore').filter({ hasText: 'Requests' }).click();
  await waitForSave(() => button('denyMove').click());
  assert.equal(db()[0].objects.find((o) => o.entryId === 'Scout').x, 8.5);
  await button('explore').click();
  await dm.locator('[name=movement]').selectOption('free');
  await submit();
  await guest.bringToFront();
  await guest.locator('.explore-hint').filter({ hasText: /^Drag your token/ }).waitFor();
  const moved = guest.waitForResponse(origin + '/api/move');
  await drag(guest, 8.5, 7.5, 11.5, 7.5);
  assert.equal((await moved).status(), 200);
  assert.equal(db()[0].objects.find((o) => o.entryId === 'Scout').x, 11.5);
  console.log('PASS Private player projection, rejected cross-floor and cross-token movement, door approval, declined and direct movement');
  await dm.bringToFront();
  await dm.reload();
  await find('door');
  await waitForSave(() => button('doorState', 'locked').click());
  assert.equal(db()[0].objects.find((o) => o.id === 'door').doorState, 'locked');
  await waitForSave(() => button('doorState', 'broken').click());
  assert.equal(db()[0].objects.find((o) => o.id === 'door').doorState, 'broken');
  assert.match(JSON.stringify(await scene()), /broken/);
  await waitForSave(() => button('doorState', 'closed').click());
  assert.equal(db()[0].objects.find((o) => o.id === 'door').doorState, 'closed');
  console.log('PASS Night sight, darkvision, carried light, door breaking and repair');
  await button('clear').click();
  await button('explore').click();
  await dm.locator('[name=sightMode]').selectOption('manual');
  await waitForSave(() => button('paintFog', 'reveal').click());
  await button('extent').click();
  await dm.waitForTimeout(100);
  await waitForSave(() => drag(dm, 4.1, 8.1, 6.9, 10.9));
  assert.deepEqual(db()[0].exploration.reveal, [[8, 4, 7], [9, 4, 7], [10, 4, 7]]);
  assert.deepEqual((await scene()).entries, []);
  await dm.keyboard.press('Escape');
  await find('down');
  await button('travel').click();
  await submit();
  await dm.locator('#floor-id option:checked').filter({ hasText: 'Crypt' }).waitFor({ state: 'attached' });
  assert.equal(db()[1].objects.filter((o) => o.kind === 'token').length, 2);
  assert.equal((await scene()).region, 'Hall');
  assert.deepEqual(errors, []);
  console.log('PASS DM locking, reveal brush, party travel and separate control of the published floor');
} catch (error) {
  console.error(errors, (await dm.locator('body').innerText()).slice(-900),
    (await guest.locator('body').innerText()).slice(-500));
  throw error;
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 3 });
}
