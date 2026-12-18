// Optional Chrome regression. Count actual changes instead of relying on frame timing.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { addEmbersea, atlasArt } from '../public/embersea.mjs';
import { addReaches } from '../public/reaches.mjs';
import { steamCampaign } from '../public/steam-atlas.mjs';
import { createCampaignServer } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'perf-atlas-'));
let store, server, browser;
try {
  const campaign = steamCampaign();
  const reaches = addReaches(campaign);
  const embersea = addEmbersea(campaign, atlasArt);
  store = await openStore({ file: join(dir, 'test.sqlite'), seed: () => campaign });
  server = await createCampaignServer(store);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const atlas = page.locator('div.atlas');
  const open = async id => {
    await page.locator('[data-do=maps]').click();
    await page.locator('[data-do=map][data-id="' + id + '"]').click();
    await atlas.locator('.sheet img').evaluate(img => img.decode());
  };
  // Read records after each synchronous camera action. A repeated assignment
  // or hiding and re-showing the same pin would both add redundant writes.
  const move = async (label, deltas) => {
    const result = await atlas.evaluate((el, deltas) => {
      const box = el.getBoundingClientRect();
      const observer = new MutationObserver(() => {});
      observer.observe(el, { subtree: true, attributeOldValue: true, attributeFilter: ['hidden'] });
      let writes = 0, redundant = 0;
      for (const deltaY of deltas) {
        el.dispatchEvent(deltaY ? new WheelEvent('wheel', {
          deltaY, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, cancelable: true,
        }) : new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        for (const { target, oldValue } of observer.takeRecords()) {
          writes++;
          if (target.hidden === (oldValue !== null)) redundant++;
        }
      }
      observer.disconnect();
      return { writes, redundant, visible: el.querySelectorAll('.pin:not([hidden])').length };
    }, deltas);
    assert.equal(result.redundant, 0, label + ' rewrote unchanged visibility');
    return result;
  };
  await page.goto('http://127.0.0.1:' + server.address().port);
  await atlas.locator('.sheet img').evaluate(img => img.decode());
  for (const delta of [0, -180, -300]) {
    await move('Steam zoom', [delta]);
    const { size, width, weatherUnit } = await atlas.evaluate(el => ({
      size: parseFloat(getComputedStyle(el.querySelector('.painted.city:not([hidden]) span')).fontSize),
      width: el.querySelector('.sheet img').getBoundingClientRect().width,
      weatherUnit: getComputedStyle(el.querySelector('.steam-layer')).getPropertyValue('--plate-unit'),
    }));
    assert(Math.abs(size - Math.max(13, Math.min(22, 19 * width / 1672))) < .01);
    assert.equal(weatherUnit, '', 'Scaling pin labels must not restyle the weather layer');
  }
  await open(reaches);
  assert.equal(await atlas.locator('.pin').count(), 314);
  const overview = await move('Reaches overview', [0, 0, 0]);
  assert.equal(overview.visible, 9);
  assert.equal(overview.writes, 0);
  const streets = await move('Reaches zoom and pan', [-300, 0, -300, 0, 0]);
  assert(streets.visible > overview.visible && streets.writes > 0);
  await page.locator('[data-do=fit]').click();
  assert.equal(await atlas.locator('.pin:visible').count(), 9);
  await open(embersea);
  const compact = await move('Embersea compact overview', [300, 300, 0, 0]);
  assert(compact.visible > 0 && compact.writes > 0);
  assert.equal(await atlas.locator('.pin:not(.hub):visible').count(), 0);
  await page.locator('[data-do=player]').first().click();
  await page.locator('.uncharted').waitFor();
  assert.equal(await atlas.locator('.pin, .sheet img, .steam-layer, .reach-lights').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS atlas zoom, visibility and uncharted player map', { overview, streets, compact });
} finally {
  await browser?.close();
  server?.close();
  store?.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
