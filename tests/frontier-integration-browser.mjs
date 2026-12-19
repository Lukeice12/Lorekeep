// Three independent sessions on a temporary host and loopback guest server.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { checkFrontierView, createFrontierByMouse } from './frontier-integration-flow.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-frontier-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const [host, dm, player] = await Promise.all(['host', 'co-DM', 'player'].map(async role => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(role + ' ' + error.message));
  return page;
}));
const campaigns = () => store.read().campaigns;
const act = (page, action, id) =>
  page.locator(`[data-do="${action}"]${id ? `[data-id="${id}"]` : ''}:visible`).first().click();
const submit = () => host.locator('dialog[open] button[type=submit]').click();
const request = (page, path) => page.request.get(new URL(path, page.url()).href);
async function joinTable(page, role) {
  await host.locator('[data-room=invite]').click();
  await host.locator('dialog [name=name]').fill(role === 'dm' ? 'Morgan' : 'Ali');
  await host.locator('dialog [name=role]').selectOption(role);
  await submit();
  const link = await host.locator('#invite-link').inputValue();
  await host.locator('dialog [data-do=close]').click();
  if (role === 'player') {
    for (const path of ['/frontier.mjs', '/frontier-boundaries.mjs', '/frontier-coasts.mjs', '/frontier-layer.mjs', '/frontier-editor.mjs', '/art/frontier.png'])
      assert([401, 403, 404].includes((await page.request.get(new URL(path, link).href)).status()), path);
  }
  await page.goto(link);
  await page.locator('#accept').click();
  await page.locator(`body[data-guest="${role}"]`).waitFor();
}

async function checkPlayer(c) {
  const { scene } = await (await request(player, '/api/table')).json();
  assert.equal(scene.fogged, true);
  assert.equal(scene.map, c.exploration?.image ?? '');
  assert.deepEqual(scene.entries, []);
  const data = JSON.stringify({ ...scene, map: '' });
  assert.doesNotMatch(data, /kingdoms|atlasPack|frontierSurvey|\/art\/|\/api\/assets\/|trail|known/);
  for (const k of c.kingdoms) assert(!data.includes(k.name), k.name);
  assert.equal(await player.locator('.pin,[data-do=realmLayer],[data-do=kingdomIndex]').count(), 0);
  for (const path of ['/frontier.mjs', '/frontier-boundaries.mjs', '/frontier-coasts.mjs', '/frontier-layer.mjs', '/frontier-editor.mjs',
    '/app.mjs', '/kingdoms.mjs', '/heraldry.mjs', '/api/state'])
    assert.equal((await request(player, path)).status(), 403, path);
  for (const path of ['/art/frontier.png','/art/frontier-1.png','/art/frontier-10.png', c.map])
    assert.equal((await request(player, path)).status(), 404, path);
}

try {
  const [original] = campaigns();
  await host.goto(origin);
  const first = await createFrontierByMouse(host);
  await host.setViewportSize({ width: 390, height: 844 });
  await host.reload();
  await checkFrontierView(host, first.map);
  await host.setViewportSize({ width: 1440, height: 900 });
  await act(host, 'campaigns');
  assert.equal(await host.locator('[data-do=frontier]').count(), 0);
  await act(host, 'choose', original.id);
  await act(host, 'maps');
  await act(host, 'addFrontier');
  await host.getByRole('button', { name: 'Add to this campaign' }).click();
  await checkFrontierView(host, first.map);
  const [updated] = campaigns();
  const [attached] = updated.maps;
  assert.equal(updated.entries.filter(e=>e.mapId===attached.id).length,54);
  assert.deepEqual({ ...updated, entries: updated.entries.filter(e=>e.mapId!==attached.id), maps: [] }, original, 'Attaching leaves the original map and records untouched');
  assert.equal(attached.atlasPack, 'frontier');
  assert.equal(attached.kingdoms.length, 10);
  assert.equal(attached.exploration, undefined);
  assert.equal(attached.image, first.map);
  await act(host, 'maps');
  assert.equal(await host.locator('[data-do=addFrontier]').count(), 0);
  await act(host, 'map', 'main');
  await host.goto(origin + '/#frontier');
  await checkFrontierView(host, first.map);
  assert.equal(await host.locator('aside .cover strong').innerText(), first.name);
  assert.equal(campaigns().length, 2, 'The shortcut opens the primary atlas instead of duplicating it');

  await act(host, 'campaigns');
  await act(host, 'project');
  await host.getByLabel('Campaign name').fill('Western test');
  await host.getByLabel('First map').fill('The two shores');
  const base = host.getByLabel('Starting map');
  for (const value of ['frontier', 'steam', 'reaches', 'embersea'])
    assert.equal(await base.locator(`option[value="${value}"]`).count(), 1);
  await base.selectOption('frontier');
  await submit();
  await host.locator('aside .cover').getByText('Western test', { exact: true }).waitFor();
  await checkFrontierView(host, first.map);
  const latest = () => campaigns().at(-1);
  assert.equal(latest().region, 'The two shores');
  assert.equal(latest().entries.length, 54);
  assert(latest().entries.every(e=>!e.visible));
  await act(host, 'nav', 'players');
  await host.locator('[name=address]').selectOption('127.0.0.1');
  await host.locator('[name=scene]').selectOption('1');
  await host.locator('[data-room=submit]').click();
  await joinTable(player, 'player');
  await player.locator('.guest-nav [data-id=table]').click();
  await player.locator('.uncharted').waitFor();
  await checkPlayer(latest());
  await joinTable(dm, 'dm');
  await checkFrontierView(dm, first.map);
  await act(dm, 'frontierView', 'political');
  assert.equal(await dm.locator('.frontier-name .royal-seal').count(), 10);
  await act(dm, 'frontierEdit');
  await dm.locator('.frontier-draft img').evaluate(img=>img.decode());
  await dm.locator('[data-node="rosemere"]').press('ArrowLeft');
  await dm.locator('dialog[open] [type=submit]').click();
  await dm.locator('dialog[open]').waitFor({state:'hidden'});
  assert.deepEqual(latest().frontierSurvey, {rosemere:[1209,487]});
  await checkPlayer(latest());
  for (const path of ['/frontier.mjs', '/art/frontier.png', '/art/frontier-1.png', '/art/frontier-10.png', first.map])
    assert.equal((await request(dm, path)).status(), 200, path);
  await act(dm, 'travel');
  const box = await dm.locator('div.atlas .sheet').boundingBox();
  await dm.mouse.click(box.x + box.width * .35, box.y + box.height * .45);
  await act(dm, 'travelCommit');
  const clipped = player.locator('#table-map .veiled .sheet img');
  await clipped.evaluate(img => img.decode());
  const explored = latest();
  assert.equal(explored.exploration.mapWidth, 3600);
  assert.equal(await clipped.getAttribute('src'), explored.exploration.image);
  await checkPlayer(explored);
  const [outside, corner, here] = await clipped.evaluate((img, { x, y }) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const at = (u, v) => Array.from(ctx.getImageData(canvas.width * u, canvas.height * v, 1, 1).data);
    return [at(.1, .2), at(.95, .95), at(x / 100, y / 100)];
  }, explored.exploration.trail[0]);
  assert.deepEqual(outside, corner, 'The unexplored pixels are opaque fog');
  assert.notDeepEqual(outside, here, 'The party can see the terrain at its position');
  assert.deepEqual(errors, []);
  console.log('PASS Long Divide campaign creation, additional map, shortcut, scale, player fog and DM-only assets');
} catch (error) {
  console.error(errors, await Promise.all([host, dm, player].map(async p =>
    (await p.locator('body').innerText()).slice(-400))));
  throw error;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
