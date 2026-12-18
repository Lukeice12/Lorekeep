// Run with Playwright on NODE_PATH. Serve only modules from the checkout.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel:'chrome', headless:true });
try {
  const page = await browser.newPage();
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType:'text/html', body:'<!doctype html>' });
    if (!/^\/[a-z\d/-]+\.mjs$/i.test(path)) return route.abort();
    return route.fulfill({ path:'public' + path, contentType:'application/javascript' });
  });
  await page.goto('http://lighting.test/');
  const results = await page.evaluate(async () => {
    const { attachLightPulses, nightLights, paintNight, releaseLighting } = await import('/interiors/lighting.mjs');
    const { makeSteamCity } = await import('/interiors/steam-cities.mjs');
    const { cameraFit } = await import('/interiors/render.mjs');
    const { catalog, ordered, prop, shape, token } = await import('/interiors/model.mjs');
    const w = 1200, h = 800;
    const output = alpha => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      return canvas.getContext('2d', {alpha, willReadFrequently:true});
    };
    const opaque = output(false), reference = output(true);
    const results = {};
    function compare(name, plan, night, {carry, sight, zoom = 1, pan = 0} = {}) {
      const level = plan.floors[0], sorted = ordered(level.objects, level);
      const scene = {w, h, plan, level, sorted};
      const cam = cameraFit(plan, level, scene);
      cam.px *= zoom;
      cam.cx += pan / cam.px;
      const objects = carry ? sorted.map(o => o.kind === 'token' ? {...o, x:o.x + .25, lightRadius:7} : o) : sorted;
      // The city overview contains all its fixtures. The remaining cases
      // fit below the 430px cap, including each separate carried light.
      const count = nightLights(sorted, catalog, -Infinity, -Infinity, Infinity, Infinity, night).length;
      const full = Math.max(72, Math.min(430, Math.ceil(Math.sqrt(7200000 / count))));
      function render(g) {
        releaseLighting();
        const ctrl = new AbortController();
        const pulse = attachLightPulses(g.canvas, ctrl.signal);
        const tiles = new Set();
        const stats = {allocated:0, sourcePixels:0, gradients:0, multiply:0, clips:0};
        const canvas = HTMLCanvasElement.prototype, ctx = CanvasRenderingContext2D.prototype;
        const { getContext } = canvas, { drawImage, createRadialGradient, clip } = ctx;
        // Force full-size tiles, a white field and unclipped layer blends.
        // Both destinations receive exactly the same opaque background.
        canvas.getContext = function (...args) {
          if (this.width === this.height && this.width <= 430) {
            if (g === reference) this.width = this.height = full;
            tiles.add(this);
            stats.allocated += this.width * this.height;
          }
          return getContext.apply(this, args);
        };
        ctx.drawImage = function (src, ...args) {
          if (tiles.has(src)) {
            if (args[2] > src.width || args[3] > src.height) throw Error('Clipped lamp tile');
            stats.sourcePixels += src.width * src.height;
          }
          if (this === g && this.globalCompositeOperation === 'multiply') stats.multiply++;
          return drawImage.call(this, src, ...args);
        };
        ctx.createRadialGradient = function (...args) {
          stats.gradients++;
          return createRadialGradient.apply(this, args);
        };
        ctx.clip = function (...args) {
          // Keep the map boundary, cone and room clips on both paths.
          if (this !== g && !tiles.has(this.canvas)) {
            if (g === reference) return;
            stats.clips++;
          }
          return clip.apply(this, args);
        };
        try {
          g.resetTransform();
          g.fillStyle = '#73815d';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#855241';
          for (let x = 0; x < w; x += 31) g.fillRect(x, 0, 9, h);
          g.translate(w / 2 - cam.cx * cam.px, h / 2 - cam.cy * cam.px);
          g.scale(cam.px, cam.px);
          paintNight(g, objects, catalog, scene, cam, {night, sight, animate:true, redraw() {}});
          pulse()?.(g, 6.25);
          if ([...tiles].some(tile => tile.width)) throw Error('Temporary lamp tile retained');
          return {stats, pixels:g.getImageData(0, 0, w, h).data};
        } finally {
          ctrl.abort();
          canvas.getContext = getContext;
          ctx.drawImage = drawImage;
          ctx.createRadialGradient = createRadialGradient;
          ctx.clip = clip;
          releaseLighting();
        }
      }
      const a = render(opaque), b = render(reference);
      if (!a.pixels.every((v, i) => v === b.pixels[i])) throw Error(name + ' pixels changed');
      results[name] = {actual:a.stats, reference:b.stats, full};
    }

    const city = makeSteamCity('kana');
    compare('day', city, false, {pan:4});
    compare('night', city, true);
    compare('streetZoom', city, true, {zoom:1.25});
    const inn = {...city, floors:[city.floors[1]]};
    compare('roomPan', inn, false, {pan:4});
    compare('roomNight', inn, true, {pan:9.25, zoom:1.18});
    const objects = [token('hero', 10, 7), prop('lantern', 8, 7), prop('chair', 10, 8),
      {...prop('campfire', 17, 7), light:{cone:48, direction:155, radius:41}}];
    const plan = {width:24, height:16, floors:[{objects}]};
    compare('carried', plan, false, {carry:true});
    compare('zoom', plan, true, {zoom:2.35, pan:37.5});
    objects.push(shape('room', 7, 7, 10, 9, 18, {style:'stone'}), shape('window', 5, 2, 2, .4),
      shape('wall', 12, 6, 12, .4, 90), shape('room', 17, 7, 5, 5, 0, {hidden:true}));
    compare('interior', plan, false, {carry:true});
    plan.floors[0].dark = true;
    compare('masked', plan, false, {sight:Array.from({length:16}, (_, y) => [y, 0, 12])});
    return results;
  });
  for (const [name, { actual, reference, full }] of Object.entries(results)) {
    assert.ok(actual.gradients > 0 && actual.gradients === reference.gradients, name);
    assert.equal(actual.multiply, ['day', 'carried'].includes(name) ? 0 : 1, name);
    assert.equal(reference.multiply, 1, name);
    if (name === 'roomPan' || name === 'roomNight') assert.ok(actual.clips > 0, name);
    const builds = ['carried', 'interior'].includes(name) ? 2 : 1;
    const budget = full ** 2 * (full <= 256 ? 25 / 9 : 4 / 3);
    assert.ok(actual.allocated <= budget * builds && budget * 4 < 1024 ** 2, name);
    if (['day', 'night', 'streetZoom'].includes(name))
      assert.ok(actual.sourcePixels < reference.sourcePixels / 5, name);
  }
  console.log('PASS exact lighting RGBA, unchanged gradient counts and bounded temporary canvases');
} finally {
  await browser.close();
}
