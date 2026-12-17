// Three independent Chrome sessions on a throwaway host and loopback guest server.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { steamLore } from '../public/steam-lore.mjs';
import { createCampaignServer } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-steam-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const [host, dm, player] = await Promise.all(['host', 'co-DM', 'player'].map(async role => {
  const page = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(role + ': ' + e.message));
  return page;
}));
const campaign = () => store.read().campaigns.at(-1);
const act = (page, action, id) =>
  page.locator(`[data-do="${action}"]${id ? `[data-id="${id}"]` : ''}:visible`).first().click();
const pin = (page, name) => page.locator(`.pin[aria-label="${name}"]`).click();
const submit = () => host.locator('dialog button[type=submit]').click();
async function joinTable(page, role) {
  await host.locator('[data-room=invite]').click();
  await host.locator('dialog [name=name]').fill(role === 'dm' ? 'Morgan' : 'Ali');
  await host.locator('dialog [name=role]').selectOption(role);
  await submit();
  const link = await host.locator('#invite-link').inputValue();
  await host.locator('dialog [data-do=close]').click();
  await page.goto(link);
  await page.locator('#accept').click();
  await page.locator(`body[data-guest="${role}"]`).waitFor();
}
async function overview(page) {
  await page.locator('.atlas.steam svg.steam-layer').waitFor();
  await page.waitForFunction(() => document.querySelector('.atlas.steam .sheet img')?.naturalWidth > 0);
  assert.equal(await page.locator('svg.steam-layer image').count(),0,'The map includes the cities in its landscape');
  assert.equal(await page.locator('svg.steam-layer polygon').count(),20);
  assert.equal(await page.locator('.atlas.steam .sheet img').evaluate(img=>img.naturalWidth),1672);
  const frame = await page.locator('.atlas.steam').boundingBox();
  const sheet = await page.locator('.atlas.steam .sheet').boundingBox();
  assert(sheet.width <= frame.width + 1 && sheet.height <= frame.height + 1, 'Default view fits the atlas');
  const layer = await page.locator('svg.steam-layer').boundingBox();
  for (const key of ['x', 'y', 'width', 'height']) assert(Math.abs(sheet[key] - layer[key]) < 1, 'Art aligns with terrain: ' + key);
  const labels = await page.locator('.atlas.steam .pin span:visible').allTextContents();
  for (const [slug, site] of Object.entries(steamLore)) {
    if (!['sky-tower', 'drowned-eye', 'great-scar'].includes(slug)) assert(labels.includes(site.name), site.name);
  }
}
const request = path => player.request.get(new URL(path, player.url()).href);
async function checkPlayer(explored) {
  const response = await request('/api/table');
  assert.equal(response.status(), 200);
  const data = await response.json();
  assert.equal(data.scene.fogged, true);
  assert.equal(data.scene.map, explored ? campaign().exploration.image : '');
  assert.deepEqual(data.scene.entries, []);
  const text = JSON.stringify({ ...data, scene: { ...data.scene, map: '' } });
  assert.doesNotMatch(text, /Xinagaom|Vernie|steam-|\/api\/assets\//);
  for (const site of Object.values(steamLore)) assert(!text.includes(site.secret), site.name);
  assert.equal(await player.locator('.pin, .steam-layer, [data-do=enterSite]').count(), 0);
  for (const path of ['/api/state', '/steam-atlas.mjs', '/steam-layer.mjs', '/steam-lore.mjs',
    '/interiors/steam-cities.mjs', '/interiors/steam-depths.mjs']) {
    assert.equal((await request(path)).status(), 403, path);
  }
  const art = ['world', 'terrain'].map(key => '/art/steam-' + key + '.png');
  for (const path of [campaign().map, ...art]) {
    assert.equal((await request(path)).status(), 404, path);
  }
}

try {
  const prior = store.read().campaigns;
  await host.goto('http://127.0.0.1:' + server.address().port + '/#steam');
  await host.locator('dialog[open] .atlas-cover').waitFor();
  assert.deepEqual(store.read().campaigns, prior);
  await submit();
  await overview(host);
  assert.deepEqual(store.read().campaigns.slice(0, -1), prior);
  assert.equal(campaign().name, 'The Age of Steam');
  assert.equal(campaign().atlasPack, 'steam');
  assert.match(campaign().map, /^\/api\/assets\//);
  await act(host, 'steamLimits');
  await host.locator('.steam-layer.limits').waitFor();
  await act(host, 'steamLimits');
  await host.locator('.steam-layer.limits').waitFor({ state: 'hidden' });
  // Open the western end of the ridgeline without using a label.
  const box=await host.locator('.steam-layer').boundingBox();
  const over=(x,y)=>[box.x+x*box.width/1672,box.y+y*box.height/941];
  await host.mouse.click(...over(305,112));
  assert.equal(await host.locator('.site-guide .modal-head h2').innerText(),'Graindonedain');
  await act(host,'close');
  await host.mouse.move(...over(188,658));
  await host.mouse.wheel(0,-300);
  await host.waitForFunction(()=>document.querySelector('.sheet').clientWidth>1900);
  await host.mouse.wheel(0,-300);
  await host.locator('.steam-door[data-door="Grand Terminus"]').click();
  const townMap=campaign().interiors.find(p=>p.name==='Kana');
  const terminus=townMap.floors[0].objects.find(o=>o.name==='Grand Terminus' && o.toFloor);
  assert.equal(townMap.floors[Number(await host.locator('#site-floor').inputValue())].id,terminus.toFloor);
  await act(host,'close');
  await act(host,'fit');
  await pin(host, 'Kana');
  assert.equal(await host.locator('.site-guide .site-lead').innerText(), steamLore.kana.summary);
  assert(await host.locator('#site-floor option').count() > 0);
  await host.locator('.steam-details summary').click();
  assert.equal(await host.locator('.steam-details details p').innerText(), steamLore.kana.secret);
  await host.locator('.steam-details button').filter({ hasText: 'The Sky Tower' }).click();
  assert.equal(await host.locator('#site-floor option').count(), 7);
  await act(host, 'close');
  await act(host, 'directory');
  await host.locator('#site-find').fill('xinagoam');
  assert.deepEqual(await host.locator('.site-index button b').allTextContents(), ['Xinagaom']);
  await host.locator('.site-index button').click();
  assert.equal(await host.locator('.site-guide .modal-head h2').innerText(), 'Xinagaom');
  await act(host, 'close');

  await act(host, 'nav', 'players');
  await host.locator('[name=address]').selectOption('127.0.0.1');
  await host.locator('[name=scene]').selectOption('1');
  await host.locator('[data-room=submit]').click();
  await joinTable(player, 'player');
  await player.locator('.guest-nav [data-id=table]').click();
  await player.locator('.uncharted').waitFor();
  await checkPlayer(false);
  await joinTable(dm, 'dm');
  await overview(dm);
  await pin(dm, 'Vernie');
  await dm.locator('.site-guide [data-do=enterSite]').click();
  const floor = await dm.locator('#floor-id').inputValue();
  const town = campaign().entries.find(entry => entry.name === 'Vernie');
  assert(campaign().interiors.some(p => p.locationId === town.id && p.floors.some(f => f.id === floor)));
  await act(dm, 'nav', 'atlas');
  await pin(dm, 'Vernie');
  await act(dm, 'travelTo');
  await act(dm, 'travelCommit');
  await player.waitForFunction(() => document.querySelector('#table-map .veiled .sheet img')?.naturalWidth > 0);
  const clipped = player.locator('#table-map .sheet img');
  assert.match(await clipped.getAttribute('src'), /^data:image\/webp/);
  const [outside, corner, here] = await clipped.evaluate((img, { x, y }) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const at = (u, v) => Array.from(ctx.getImageData(canvas.width * u, canvas.height * v, 1, 1).data);
    return [at(.1, .2), at(.95, .95), at(x / 100, y / 100)];
  }, town);
  assert.deepEqual(outside, corner);
  assert.notDeepEqual(outside, here);
  await checkPlayer(true);
  assert.deepEqual(errors, []);
  console.log('PASS Age of Steam creation, city labels, alias search, co-DM map, travel and player privacy');
} catch (error) {
  console.error(errors, await Promise.all([host, dm, player].map(async p =>
    (await p.locator('body').innerText()).slice(-350))));
  throw error;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
