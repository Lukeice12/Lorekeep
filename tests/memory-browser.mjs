// Optional repeatable memory workload. Only the test server and browser are sampled.
// Run with node --expose-gc tests/memory-browser.mjs and Playwright on NODE_PATH.
import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { emberseaCampaign } from '../public/embersea.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-memory-'));
const store = await openStore({
  file: join(dir, 'table.sqlite'),
  seed: () => ({ ...emberseaCampaign(), night: process.argv.includes('--night') }),
});
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(10000);
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const q = (s) => p.locator(s);

const click = (attr, cmd, key) =>
  q('[data-' + attr + '="' + cmd + '"]' + (key ? '[data-id="' + key + '"]' : ''))
    .first()
    .click();
const act = (cmd, key) => click('do', cmd, key);
const work = (cmd, key) => click('w', cmd, key);
const browserSession = await browser.newBrowserCDPSession();
const tab = await p.context().newCDPSession(p);
const mib = (n) => +(n / 1048576).toFixed(1);
async function native() {
  if (process.platform !== 'win32') return {};
  const { processInfo } = await browserSession.send('SystemInfo.getProcessInfo');
  const ids = processInfo.map((p) => p.id).filter((n) => Number.isSafeInteger(n) && n > 0);
  const script =
    'Get-Process -Id ' +
    ids.join(',') +
    ' -ErrorAction SilentlyContinue | Select-Object Id, PrivateMemorySize64,WorkingSet64 | ConvertTo-Json -Compress';
  const rows = JSON.parse(
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      encoding: 'utf8',
      windowsHide: true,
    }),
  );
  const sum = (field, type) =>
    mib(
      [rows]
        .flat()
        .filter((p) => !type || processInfo.find((t) => t.id === p.Id)?.type === type)
        .reduce((a, p) => a + p[field], 0),
    );
  return {
    renderer: sum('PrivateMemorySize64', 'renderer'),
    gpu: sum('PrivateMemorySize64', 'GPU'),
    chrome: sum('PrivateMemorySize64'),
  };
}
async function record(phase) {
  await p.waitForTimeout(480);
  const { usedSize: before } = await tab.send('Runtime.getHeapUsage');
  await tab.send('HeapProfiler.collectGarbage');
  global.gc?.();
  await p.waitForTimeout(250);
  const { usedSize } = await tab.send('Runtime.getHeapUsage');
  const { nodes } = await tab.send('Memory.getDOMCounters');
  const sample = await p.evaluate(() => ({
    atlasPages: new Set(performance.getEntriesByType('resource').map(e=>e.name).filter(s=>s.includes('/art/decor-'))).size,
    thumbnails: document.querySelectorAll('.map-card [data-painted]').length,
    furniture: document.querySelectorAll('[data-w=prop] img[src]').length,
  }));
  console.log(
    JSON.stringify({
      phase,
      ...(await native()),
      js: mib(usedSize),
      beforeGC: mib(before),
      nodeRss: mib(process.memoryUsage().rss),
      nodes,
      ...sample,
    }),
  );
  return sample;
}
try {
  const reduced = process.argv.includes('--reduced');
  await p.addInitScript(()=>performance.setResourceTimingBufferSize(4096));
  if(process.argv.includes('--no-motion'))await p.addInitScript(()=>localStorage.setItem('lorekeep.decor.motion','off'));
  if (reduced) await p.addInitScript(() => localStorage.setItem('lorekeep.lowMemoryMaps', '1'));
  await p.goto(origin);
  await q('.pin').first().waitFor();
  await record('atlas');
  await act('nav', 'bestiary');
  await q('.folio-entry').first().waitFor();
  await record('bestiary');
  await act('nav', 'builder');
  await q('.asset-card').first().waitFor();
  const open = await record('builder');
  const furniture = q('[data-w=prop] img');
  assert(open.furniture > 0 && open.furniture < (await furniture.count()) / 2);
  await work('stamp');
  const results = q('.map-results');
  await results.waitFor();
  await record('library-start');
  await results.evaluate(async (el) => {
    const step = Math.max(100, Math.floor(el.clientHeight * 0.85));
    for (let top = 0; top < el.scrollHeight + step; top += step) {
      el.scrollTop = top;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  });
  const cards = q('.map-card canvas');
  const count = await cards.count();
  assert(count > 100);
  const bottom = await record('library-end');
  assert(bottom.thumbnails > 0 && bottom.thumbnails < count / 2);
  assert(bottom.atlasPages>0&&bottom.atlasPages<=open.atlasPages+2,'Gallery cards share the same small decoration sheet');
  assert.equal(await cards.first().evaluate((el) => el.width), 0);
  assert.equal(await cards.last().evaluate((el) => el.width), 448);
  await results.evaluate((el) => {
    el.scrollTop = 0;
  });
  await q('.map-card canvas[data-painted]').first().waitFor({ state: 'attached' });
  const top = await record('library-return');
  assert(top.thumbnails > 0 && top.thumbnails < count / 2);
  assert.equal(await cards.last().evaluate((el) => el.width), 0);
  assert(
    await cards.first().evaluate((el) => {
      if (el.width !== 448 || el.height !== 288) return false;
      const pixels = el.getContext('2d').getImageData(0, 0, 448, 288).data;
      const reds = new Set();
      for (let i = 0; i < pixels.length; i += 16) reds.add(pixels[i]);
      return reds.size > 20;
    }),
    'A recycled map preview should show its artwork again',
  );
  await act('close');
  await work('side', 'terrain');
  await q('[data-w=land]').last().waitFor({ state: 'attached' });
  await p.waitForTimeout(950);
  await record('terrain');
  await work('side', 'props');
  const stage = q('.stage canvas[tabindex]');
  await work('prop', 'barrel');
  for (let i = 0; i < 20; i++) {
    const rev = store.revision();
    await stage.click({ position: { x: 330 + i * 12, y: 300 } });
    await p.waitForFunction(() => !document.querySelector('#local')?.textContent.includes('Saving'));
    assert(store.revision() > rev);
  }
  await record('20-edits');
  await q('header [data-do="nav"][data-id="atlas"]').click();
  await q('.pin').first().waitFor();
  await record('return-atlas');
  // Exercise the alternate mode and check that changing it leaves the campaign untouched.
  const reviewRevision = store.revision();
  await act('nav', 'settings');
  const pref = q('input[name=lowMemoryMaps]');
  assert.equal(await pref.isChecked(), reduced);
  await pref.setChecked(!reduced);
  await act('nav', 'builder');
  assert.equal(
    await stage.evaluate((c) => c.getContext('2d').getContextAttributes().willReadFrequently),
    !reduced,
  );
  assert.equal(store.revision(), reviewRevision);
  // Verify recycling in both directions after recording the measured workload.
  for (const item of [furniture.last(), furniture.first()]) {
    await item.scrollIntoViewIfNeeded();
    await item.evaluate(
      (img) =>
        new Promise((resolve, reject) => {
          if (img.complete && img.naturalWidth) return resolve();
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => reject(Error('Furniture did not load')), { once: true });
          setTimeout(() => reject(Error('Furniture load timed out')), 3000);
        }),
    );
  }
  await work('side', 'terrain');
  const swatch = q('[data-w=land] canvas').last();
  await swatch.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => {
    const canvas = Array.from(document.querySelectorAll('[data-w=land] canvas')).at(-1);
    return canvas.getContext('2d').getImageData(40, 25, 1, 1).data[3] > 0;
  });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true });
}
