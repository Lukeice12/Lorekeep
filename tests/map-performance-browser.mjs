// Optional Chrome workload. Run with Playwright available on NODE_PATH.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-map-performance-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const server = await createCampaignServer(store);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/benchmark', r => r.fulfill({ contentType: 'text/html', body: '<canvas width="1200" height="800"></canvas>' }));
  await page.goto('http://127.0.0.1:' + server.address().port + '/benchmark');
  for (const slug of ['graindonedain', 'kana']) {
    const result = await page.evaluate(async slug => {
      const { makeSteamCity } = await import('/interiors/steam-cities.mjs');
      const { ordered, token, catalog } = await import('/interiors/model.mjs');
      const { render, cameraFit } = await import('/interiors/render.mjs');
      const canvas = document.querySelector('canvas');
      const g = canvas.getContext('2d', { alpha: false });
      const plan = makeSteamCity(slug), level = plan.floors[0];
      const hero = token('hero', plan.width / 2, plan.height / 2);
      level.objects.push(hero);
      const scene = {
        plan, level, sorted: ordered(level.objects, level), art: new Map(),
        people: new Map([['hero', { id: 'hero', name: 'Horseman', type: 'character' }]]),
        w: canvas.width, h: canvas.height, ratio: 1,
      };
      const cam = cameraFit(plan, level, scene);
      const view = { cam, grid: true, selected: new Set(), names: true };
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const draw = () => render(g, scene, view);
      draw();
      await new Promise(resolve => setTimeout(resolve, 600));
      for (let i = 0; i < 5; i++) { draw(); await frame(); }
      async function sample(change) {
        const frames = 36;
        const start = performance.now();
        let renderMs = 0;
        for (let i = 0; i < frames; i++) {
          change(i);
          const before = performance.now();
          draw();
          renderMs += performance.now() - before;
          await frame();
        }
        const elapsed = performance.now() - start;
        return { msPerFrame: +(elapsed / frames).toFixed(2), renderMs: +(renderMs / frames).toFixed(2) };
      }
      const origin = cam.cx;
      async function run(backdrop) {
        scene.backdrop = backdrop;
        cam.cx = origin;
        view.selected.clear();
        view.moving = null;
        for (let i = 0; i < 3; i++) { draw(); await frame(); }
        const pan = await sample(i => { cam.cx = origin + (i * 4) / cam.px; });
        view.selected.add(hero.id);
        const drag = await sample(i => {
          view.moving = new Map([[hero.id, { ...hero, x: hero.x + i / 2 }]]);
        });
        return { pan, drag };
      }
      const uncached = await run(null);
      const cached = await run({});
      const objects = scene.sorted.length;
      // Check actual reuse independently of the refresh rate or machine speed.
      // The token still draws, while the hundreds of props no longer do.
      const prototype = CanvasRenderingContext2D.prototype;
      const drawImage = prototype.drawImage;
      let blits = 0;
      prototype.drawImage = function (...args) {
        blits++;
        return drawImage.apply(this, args);
      };
      try { draw(); } finally { prototype.drawImage = drawImage; }
      const reference = document.createElement('canvas');
      reference.width = canvas.width;
      reference.height = canvas.height;
      const ref = reference.getContext('2d', { alpha: false });
      const reader = document.createElement('canvas');
      reader.width = canvas.width;
      reader.height = canvas.height;
      const r = reader.getContext('2d', { willReadFrequently: true });
      function pixels(c) {
        r.drawImage(c, 0, 0);
        return r.getImageData(0, 0, c.width, c.height).data;
      }
      function compare() {
        draw();
        render(ref, { ...scene, backdrop: null }, view);
        const a = pixels(canvas), b = pixels(reference);
        let diff = 0;
        for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]);
        return +(diff / a.length).toFixed(3);
      }
      const error = { drag: compare() };
      const originalKey = scene.backdrop.key;
      const tree = scene.sorted.find(o => catalog.get(o.asset)?.canopy || ['tree','oak-tree','fir'].includes(o.asset));
      if (!tree) throw Error('Expected a tree on the street');
      const under = { ...hero, x: tree.x, y: tree.y };
      view.moving = new Map([[hero.id, under]]);
      error.enterTree = compare();
      const fadedKey = scene.backdrop.key;
      view.moving.set(hero.id, { ...under, x: under.x + .01 });
      error.underTree = compare();
      const stayed = scene.backdrop.key === fadedKey;
      // The write acknowledgement replaces just the token and its ancestors.
      // Its position changes the canopy's opacity only when it leaves the tree.
      const originalList = scene.sorted;
      view.moving = null;
      scene.sorted = originalList.map(o => o === hero ? under : o);
      error.confirmed = compare();
      const confirmed = scene.backdrop.key === fadedKey;
      scene.sorted = originalList;
      error.leaveTree = compare();
      const canopy = { faded: originalKey !== fadedKey, stayed, confirmed, restored: scene.backdrop.key === originalKey };
      view.selected.clear();
      cam.cx = origin + 210 / cam.px;
      error.pan = compare();
      cam.cy += .25 / cam.px;
      error.subpixel = compare();
      draw();
      error.settled = compare();
      cam.px *= 1.25;
      // Some props switch from sheet sprites to individual SVGs at this
      // scale. Let both renderers compare the same decoded artwork.
      render(ref, { ...scene, backdrop: null }, view);
      await frame();
      error.zoom = compare();
      draw();
      error.zoomSettled = compare();
      view.grid = false;
      error.grid = compare();
      view.night = true;
      draw();
      view.moving = new Map([[hero.id, { ...hero, x: hero.x + 5, lightRadius: 10 }]]);
      error.night = compare();
      view.moving = null;
      view.night = false;
      view.sight = [[1, 0, 10]];
      error.fog = compare();
      view.sight = null;
      const ground = level.objects.find(o => o.layer === 'ground');
      view.selected.add(ground.id);
      error.highlight = compare();
      view.selected.clear();
      level.objects = level.objects.filter(o => o.kind !== 'prop');
      scene.sorted = ordered(level.objects, level);
      error.edit = compare();
      return { slug, objects, uncached, cached, blits, error, canopy };
    }, slug);
    console.log(JSON.stringify(result));
    assert(result.blits > 0 && result.blits < 10, 'Warm token movement should reuse the scenery');
    assert.deepEqual(result.canopy,{faded:true,stayed:true,confirmed:true,restored:true});
    for (const [phase, error] of Object.entries(result.error))
      assert(error < 1, slug + ' ' + phase + ' differs from the direct renderer');
  }
  // Vernie's fountain was soft on first open until moving a token happened
  // to refresh the scenery. Exercise a decode that finishes after two paints.
  await page.reload();
  const firstView = await page.evaluate(async () => {
    const { makeSteamCity } = await import('/interiors/steam-cities.mjs');
    const { ordered } = await import('/interiors/model.mjs');
    const { render, cameraFit } = await import('/interiors/render.mjs');
    const plan = makeSteamCity('vernie'), level = plan.floors[0];
    const fountain = level.objects.find(o => o.asset === 'lotus-font');
    const scene = { plan, level, sorted: ordered(level.objects,level), art: new Map(), people: new Map(),
      w:1410, h:885, ratio:1 };
    const cam = cameraFit(plan,level,scene);
    const view = { cam, grid:true, selected:new Set(), motion:false };
    function context() {
      const el = document.createElement('canvas');
      el.width = scene.w;
      el.height = scene.h;
      return el.getContext('2d',{alpha:false});
    }
    const direct = context(), live = context(), backdrop = {};
    const original = HTMLImageElement.prototype.decode;
    let release, decoding = false, updates = 0;
    const gate = new Promise(resolve => { release = resolve; });
    const delay = () => new Promise(resolve => setTimeout(resolve,30));
    const draw = () => {
      render(direct,scene,view,() => updates++);
      render(live,{...scene,backdrop},view,() => updates++);
    };
    HTMLImageElement.prototype.decode = async function () {
      await original.call(this);
      if (this.src.endsWith('/art/prop-sheet.png')) {
        decoding = true;
        await gate;
      }
    };
    try {
      draw();
      for (let i=0; !decoding && i<120; i++) await delay();
      draw();
      draw();
      const before = updates;
      release();
      for (let i=0; updates===before && i<80; i++) await delay();
      draw();
      await delay();
      draw();
      const x = Math.round(scene.w/2+(fountain.x-cam.cx)*cam.px);
      const y = Math.round(scene.h/2+(fountain.y-cam.cy)*cam.px);
      const pixels = g => g.getImageData(x-28,y-28,56,56).data;
      const a = pixels(direct), b = pixels(live);
      return { decoding, repainted:updates>before, cached:!!backdrop.key,
        detail:new Set(a).size, difference:a.reduce((sum,c,i)=>sum+Math.abs(c-b[i]),0)/a.length };
    } finally {
      release();
      HTMLImageElement.prototype.decode = original;
    }
  });
  assert(firstView.decoding && firstView.repainted && firstView.cached,JSON.stringify(firstView));
  assert(firstView.detail > 80 && firstView.difference < 1,JSON.stringify(firstView));
  console.log('PASS first full-detail fountain after a delayed sheet decode',firstView);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true, maxRetries: 4 });
}
