// Isolated campaign, real canvas and local presentation window.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { emberseaCampaign } from '../public/embersea.mjs';
import { makePlan, shape, prop } from '../public/interiors/model.mjs';

const dir = await mkdtemp(join(tmpdir(), 'lorekeep-night-'));
const lamp = prop('lantern', 10, 8);
const { plan } = makePlan('blank', 'Lamp test', 20, 16);
plan.floors[0].objects = [
  shape('floor', 10, 8, 18, 14, 0, { style: 'stone', layer: 'indoor' }),
  lamp,
  { ...prop('brazier', 5, 8), hidden: true },
];
const inn = makePlan('inn', 'The Copper Lantern', 80, 60, '', false).plan;
const store = await openStore({
  file: join(dir, 'night.sqlite'),
  seed: () => ({ ...emberseaCampaign(), interiors: [plan, inn] }),
});
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({
  channel: 'chrome', headless: true,
});
const desktop = { width: 1376, height: 900 };
const p = await browser.newPage({ viewport: desktop });
const errors = [];
p.on('pageerror', (err) => errors.push(err.message));
p.setDefaultTimeout(7500);
const read = () => store.read().campaigns[0];
const toggle = () => p.getByRole('button', { name: 'Night mode', exact: true }).click();
const button = (k) => p.locator('[data-w="' + k + '"]').first().click();
const proof = async (name) => {
  if (!process.argv.includes('--proofs')) return;
  await mkdir('.test-output', { recursive: true });
  await p.screenshot({ path: '.test-output/night-' + name + '.png' });
};
async function checkFit(left, right) {
  for (const width of [320, 375, 390, 480, 540, 640, 680, 861, 926, 960, 1024, 1150, desktop.width]) {
    await p.setViewportSize({ width, height: desktop.height });
    const [a, b] = await Promise.all([left, right].map((s) => p.locator(s).boundingBox()));
    assert(a.x + a.width <= b.x && b.x + b.width <= width + 0.1,
      'Overlapping controls at ' + width + 'px: ' + JSON.stringify({ a, b }));
  }
}
// Average a box clear of the lamp artwork. A change here requires a pool of light.
const waitLight = (page, warm) => page.waitForFunction((warm) => {
  const el = document.querySelector('.stage.night canvas[tabindex]');
  if (!el || el.width < 300) return false;
  const p = el.getContext('2d').getImageData(el.width / 2 + 56, el.height / 2 + 11, 12, 12).data;
  let red = 0, blue = 0;
  for (let i = 0; i < p.length; i += 4) {
    red += p[i];
    blue += p[i + 2];
  }
  return warm ? red > blue + 144 * 18 : red + 144 * 18 < blue;
}, warm, { timeout: 7500 });
try {
  await p.goto('http://127.0.0.1:' + server.address().port);
  await p.locator('[data-do=night][aria-pressed=false]').waitFor();
  await toggle();
  await p.locator('.atlas.night .settlement').first().waitFor();
  assert.equal(read().night, true);
  await p.waitForFunction(() => document.querySelector('.sheet img')?.naturalWidth > 0);
  await proof('atlas');
  await checkFit('.world-filters', '.map-top');
  await p.locator('header [data-do=player]').click();
  await p.locator('.atlas.night.veiled + .map-controls .uncharted').waitFor();
  assert.equal(await p.locator('.pin,.settlement,[data-do=night]').count(), 0);
  await p.locator('header [data-do=player]').click();
  await p.locator('nav [data-id=builder]').click();
  await waitLight(p, true);
  await checkFit('.builder-floor', '.bt-controls');
  await button('preview');
  await waitLight(p, true);
  assert.equal(await p.locator('[data-do=night],[data-w=switchLights]').count(), 0);
  const opened = p.waitForEvent('popup');
  await button('present');
  const screen = await opened;
  screen.on('pageerror', (err) => errors.push(err.message));
  await waitLight(screen, true);
  await button('directory');
  await p.locator('[data-w=find][data-id="' + lamp.id + '"]').click();
  await button('switchLights');
  await waitLight(screen, false);
  assert.equal(read().interiors[0].floors[0].objects[1].unlit, true);
  await button('undo');
  await waitLight(screen, true);
  await toggle();
  await screen.locator('.stage:not(.night)').waitFor();
  assert.equal(await screen.locator('[data-do=night]').count(), 0);
  assert.deepEqual(read().interiors[0], plan);
  await button('present');
  await screen.close();
  await p.reload();
  await p.locator('.stage:not(.night)').waitFor();
  await checkFit('.builder-floor', '.bt-controls');
  await toggle();
  await waitLight(p, true);
  await button('library');
  await p.locator('[data-w=open][data-id="' + inn.id + '"]').click();
  await p.locator('.build-title').getByText(inn.name).waitFor();
  await p.reload();
  await p.locator('.stage.night').waitFor();
  await p.waitForFunction(() => {
    const canvas = document.querySelector('.stage canvas');
    const context = canvas.getContext('2d');
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let bright = 0;
    for (let i = 0; i < data.length; i += 16) if (data[i] > 170) bright++;
    return bright > 500;
  });
  await proof('tavern');
  assert.deepEqual(errors, []);
  console.log('PASS Campaign night mode, light switching and undo, presentation, player fog, reload and mobile layout');
} finally {
  await browser.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
