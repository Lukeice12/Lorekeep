// Optional isolated Canvas regression. No campaign server, user content or database.
// With Playwright and Chrome installed, add --proofs to write visual checks to .test-output.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const proofs = process.argv.includes('--proofs');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('http://materials.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' });
    if (!/^\/(interiors\/|art\/)?[a-z0-9-]+\.(mjs|png)$/i.test(path)) return route.abort();
    return route.fulfill({
      path: fileURLToPath(new URL('../public' + path, import.meta.url)),
      contentType: path.endsWith('png') ? 'image/png' : 'text/javascript',
    });
  });
  await page.goto('http://materials.test/');
  const result = await page.evaluate(async (proofs) => {
    const { textures, makePlan } = await import('/interiors/model.mjs');
    const { render } = await import('/interiors/render.mjs');
    const { outdoorTile, outdoorTiles } = await import('/interiors/outdoor-tiles.mjs');
    const { terrainTile, terrainColors } = await import('/interiors/terrain.mjs');
    const canvas = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c.getContext('2d', { willReadFrequently: true });
    };
    const get = (g) => g.getImageData(0, 0, g.canvas.width, g.canvas.height).data;
    function checksum(bytes) {
      let hash = 0;
      for (let i = 0; i < bytes.length; i++) hash = Math.imul(hash ^ bytes[i], 16777619) >>> 0;
      return hash;
    }
    const floor = new Image();
    floor.src = '/art/floors.png';
    await floor.decode();
    const sheet = canvas(floor.width, floor.height);
    sheet.drawImage(floor, 0, 0);
    const pixels = get(sheet), cell = floor.width / 2;
    if (cell !== 627 || floor.height !== floor.width) throw Error('Unexpected floor sheet dimensions');
    // Validate all eight boundaries and diagonal corners of each independent repeat.
    for (let q = 0; q < 4; q++) {
      const first = (q % 2 + (q >> 1) * floor.width) * cell;
      const wrap = (i) => i < 2 ? i + cell - 4 : i >= cell - 2 ? i - cell + 4 : i;
      for (let y = 0; y < cell; y++) {
        for (let x = 0; x < cell; x++) {
          if (wrap(x) === x && wrap(y) === y) continue;
          const i = first + x + y * floor.width, j = first + wrap(x) + wrap(y) * floor.width;
          for (let c = 0; c < 4; c++)
            if (pixels[i * 4 + c] !== pixels[j * 4 + c]) throw Error('Broken floor bleed, quadrant ' + q);
        }
      }
    }
    const ids = [...new Set([...Object.keys(terrainColors), ...Object.keys(outdoorTiles)])];
    const start = performance.now();
    const marks = new Set();
    function read(id) {
      const extra = Object.hasOwn(outdoorTiles, id);
      const tile = extra ? outdoorTile(id) : terrainTile(id);
      if (tile.width !== tile.height || tile.width !== (extra ? 480 : 384)) throw Error('Unexpected size for ' + id);
      const hash = checksum(get(tile.getContext('2d')));
      tile.width = 0;
      return hash;
    }
    for (const id of ids) {
      const first = read(id);
      if (read(id) !== first) throw Error('Generation changed for ' + id);
      if (marks.has(first)) throw Error('Duplicate texture for ' + id);
      marks.add(first);
    }
    const time = Math.round((performance.now() - start) / 2);
    const draw = async (g, objects, px) => {
      const { width: w, height: h } = g.canvas;
      const scene = { plan: { width: 40, height: 40 }, level: { objects }, w, h, ratio: 1, people: new Map() };
      const view = { cam: { cx: 20, cy: 20, px } };
      const paint = () => render(g, scene, view, paint);
      paint();
      if (objects[0].style === 'oak') {
        const end = performance.now() + 4500;
        const varied = () => new Set(g.getImageData(48, 48, 40, 40).data).size > 8;
        while (!varied() && performance.now() < end) await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    };
    const cols = 5, w = 266, h = 178;
    const proof = canvas(cols * w + 24, Math.ceil(Object.keys(textures).length / cols) * h + 82);
    proof.fillStyle = '#171d19';
    proof.fillRect(0, 0, proof.canvas.width, proof.canvas.height);
    proof.fillStyle = '#e9ca92';
    proof.font = '32px Georgia';
    proof.fillText('Lorekeep   /   Floors & terrain', 16, 45);
    const room = canvas(w - 6, h - 26), colors = new Set();
    let i = 0;
    for (const [style, label] of Object.entries(textures)) {
      await draw(room, [{ kind: 'floor', id: 'floor', style, x: 20, y: 20, w: 12, h: 12, angle: 0 }], 38);
      const bytes = get(room), palette = new Set();
      for (let j = 0; j < bytes.length; j += 4) palette.add((bytes[j] << 16) | (bytes[j + 1] << 8) | bytes[j + 2]);
      if (palette.size < 100) throw Error('Unpainted or missing surface ' + label);
      colors.add(checksum(bytes));
      const x = (i % cols) * w + 15, y = Math.floor(i / cols) * h + 68;
      proof.drawImage(room.canvas, x, y);
      proof.font = '15px Georgia';
      proof.fillStyle = '#e9ca92';
      proof.fillText(label, x + 3, y + h - 8);
      i++;
    }
    if (colors.size !== i) throw Error('Repeated image across materials');
    const structures = canvas(1140, 706);
    const objects = [
      { kind: 'floor', id: 'ground', x: 20, y: 20, w: 40, h: 40, angle: 0, style: 'pine' },
      { kind: 'room', id: 'left', x: 16.9, y: 20, w: 6.2, h: 6.6, angle: 0, style: 'oak' },
      { kind: 'room', id: 'right', x: 23.1, y: 20, w: 6.2, h: 6.6, angle: 0, style: 'tile' },
      { kind: 'door', id: 'a', x: 17.1, y: 23.3, w: 1.7, h: 0.6, angle: 0 },
      { kind: 'door', id: 'b', x: 20, y: 20, w: 1.4, h: 0.6, angle: 90 },
      { kind: 'window', id: 'c', x: 16, y: 16.7, w: 2, h: 0.6, angle: 0 },
      { kind: 'window', id: 'd', x: 22.8, y: 16.7, w: 2.4, h: 0.6, angle: 0 },
      { kind: 'window', id: 'e', x: 26.2, y: 20, w: 2, h: 0.6, angle: 90 },
      { kind: 'wall', id: 'wall', x: 15.4, y: 20, w: 3.2, h: 0.4, angle: 0 },
    ];
    await draw(structures, objects, 81);
    const glass = structures.getImageData(203, 75, 85, 16).data;
    let blue = 0;
    for (let p = 0; p < glass.length; p += 4) if (glass[p + 2] > glass[p] + 30) blue++;
    if (blue < 500) throw Error('Window must be visible over masonry');
    const photos = [];
    if (proofs) {
      const props = new Image();
      props.src = '/art/prop-sheet.png';
      await props.decode();
      const { plan } = makePlan('inn', '', 28, 18, '', false);
      const w = 1316, h = 846;
      const taproom = canvas(w, h);
      const scene = { plan, level: plan.floors[0], w, h, ratio: 1, people: new Map() };
      const view = { cam: { cx: 14, cy: 9, px: 47 } };
      const paint = () => render(taproom, scene, view, paint);
      paint();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      photos.push(...[proof, structures, taproom].map((g) => g.canvas.toDataURL()));
    }
    return { time, distinct: marks.size, painted: i, proofs: photos };
  }, proofs);
  assert.deepEqual(errors, []);
  console.log('PASS', result.distinct, 'distinct, stable procedural tiles in', result.time, 'ms per set including readback');
  console.log('PASS', result.painted, 'painted materials, floor atlas dimensions and wrapped gutters');
  if (proofs) {
    await mkdir(new URL('../.test-output/', import.meta.url), { recursive: true });
    for (const [i, url] of result.proofs.entries()) {
      const path = ['material-study.png', 'structure-study.png', 'taproom-study.png'][i];
      await writeFile(new URL('../.test-output/' + path, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
} finally {
  await browser.close();
}
