import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { frontierLines } from '../public/frontier-rails.mjs';
import { frontierPin } from '../public/frontier-atlas.mjs';
import { landAt } from '../public/frontier-boundaries.mjs';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { checkFrontierView, createFrontierByMouse } from './frontier-integration-flow.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-network-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 900 } });
const errors = [];
page.setDefaultTimeout(10000);
page.on('pageerror', e => errors.push(e.message));
const current = () => store.read().campaigns.at(-1);
const atlas = page.locator('div.atlas.frontier');
const sheet = atlas.locator('.sheet');
const dialog = page.locator('dialog[open]');
const click = (action, key) =>
  page.locator('[data-do="'+action+'"]'+(key ? '[data-id="'+key+'"]' : '')+':visible').first().click();

try {
  await page.goto(origin);
  const c = await createFrontierByMouse(page);
  await page.evaluate(() => document.fonts.ready);
  const bySlug = new Map(c.entries.map(e=>[frontierPin(e).slug,e]));
  const sites = sheet.locator('.frontier-site');
  const stops = sheet.locator('.frontier-stop');
  const paths = sheet.locator('path[data-line]');
  const checkImages = () => sheet.locator('.frontier-towns img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  await checkImages();
  const sampled = await paths.evaluateAll(legs=>legs.map(p=>Array.from({length:Math.ceil(p.getTotalLength()*2)+1},(_,i)=>{
    const a=p.getPointAtLength(i/2);
    return [a.x,a.y];
  })));
  assert.equal(sampled.length,24);
  for (const leg of sampled) assert(leg.every(p=>landAt(p)===landAt(leg[0]) && landAt(p)), 'Keep the track on land');
  for (const [kind,count] of [['Cities',20],['Towns',34],['Stations',25]]) {
    await click('atlasCategory',kind);
    assert.equal(await sites.count(),count);
    assert.equal(await atlas.locator('.frontier-pin:visible').count(),count);
  }
  for(const line of frontierLines){
    await click('frontierServices');
    await click('frontierRail',line.id);
    await checkImages();
    const actual=await stops.evaluateAll(els=>els.map(e=>e.dataset.id));
    assert.deepEqual(actual.sort(),line.stops.map(slug=>bySlug.get(slug).id).sort());
    assert.equal(await paths.count(),line.stops.length-1);
    assert.equal(await atlas.locator('.frontier-pin:visible').count(),line.stops.length);
    await click('directory');
    assert.equal(await dialog.locator('#site-find').inputValue(),line.name);
    assert.equal(await dialog.locator('.site-index button').count(),line.stops.length);
    await dialog.locator('[data-do=close]').first().click();
  }
  await click('frontierServices');
  await click('frontierRail');
  assert.equal(await stops.count(),25);
  await page.locator('[data-do=atlasCategory][data-id=""]').click();
  await click('layers');
  for(const key of ['frontierRails','hidden','pins']){
    await click('layer',key);
    assert.equal(await paths.count(),0);
    assert.equal(await stops.count(),0);
    assert.equal(await sites.count(),key==='frontierRails'?54:0);
    await click('layer',key);
    assert.equal(await paths.count(),24);
    assert.equal(await sites.count(),54);
  }
  await page.keyboard.press('Escape');
  const calico=bySlug.get('calico-ford'), pine=bySlug.get('pinehook');
  const mark=e=>sheet.locator('[data-site="'+e.id+'"]');
  await mark(calico).click();
  assert.equal(await dialog.locator('.site-lead').innerText(),calico.summary);
  await page.keyboard.press('Escape');
  await click('journey');
  await mark(pine).click();
  await mark(calico).click();
  assert.equal(await atlas.locator('.pin.waypoint').count(),2);
  assert.equal(await sheet.locator('.travel-path').count(),1);
  await click('journey');
  await click('frontierView','terrain');
  assert.equal(await sites.count(),0);
  assert.equal(await atlas.locator('.pin:visible').count(),0);
  await click('frontierView','atlas');
  await checkFrontierView(page,c.map);
  assert.deepEqual(current(),c);
  console.log('PASS All 24 railway legs, 7 line filters, matching stops, search, layers, direct artwork, plotting and clean terrain');
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  store.close();
  await rm(dir, { recursive:true, force:true, maxRetries:4 });
}
