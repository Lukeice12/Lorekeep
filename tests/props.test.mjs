import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { props, propSVG } from '../public/interiors/props.mjs';
import { furniture } from '../public/interiors/prop-furniture.mjs';
import { sundries } from '../public/interiors/prop-sundries.mjs';
import { places } from '../public/interiors/prop-places.mjs';
import { decorPacks } from '../public/interiors/decor-packs.mjs';

test('interior catalogue has one reachable drawing for each searchable item', () => {
  const ids = props.map((item) => item.id);
  assert.ok(ids.length >= 150);
  assert.ok(new Set(props.map((item) => item.category)).size >= 12);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(props.map((item) => item.name)).size, ids.length);
  const artIds=[furniture,sundries,places].flatMap(Object.keys);
  for (const pack of decorPacks) for(const row of pack) {
    assert.equal(typeof row.draw,'function',row.id);
    artIds.push(row.id);
  }
  assert.deepEqual(artIds.sort(), ids.slice().sort());
  for (const { id, name, category, w, h, tags, layer } of props) {
    assert.match(id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(name && category && tags.length && tags.every((tag) => typeof tag === 'string' && tag), id);
    assert.ok(
      [w, h].every((n) => Number.isFinite(n) && n > 0),
      id,
    );
    assert.ok(['rug', 'prop', 'detail'].includes(layer), id);
  }
  for (const required of [
    'bed',
    'double-bed',
    'chair',
    'stool',
    'round-table',
    'table',
    'long-table',
    'desk',
    'bookcase',
    'chest',
    'barrel',
    'crate',
    'bar',
    'rug',
    'round-rug',
    'hearth',
    'candle',
    'plant',
    'stairs',
    'chandelier',
    'bench',
    'sofa',
    'fountain',
    'cauldron',
    'sack',
    'plate',
  ]) {
    assert.ok(ids.includes(required), required);
  }
});

test('each prop has unique, deterministic, self-contained SVG at its tile aspect ratio', () => {
  const drawings = new Set();
  for (const { id, w, h } of props) {
    const svg = propSVG(id);
    assert.equal(propSVG(id), svg, id);
    assert.ok(!drawings.has(svg), id);
    drawings.add(svg);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]+>.+<\/svg>$/, id);
    const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/) ?? [];
    assert.ok(Math.abs(width / height - w / h) < 0.00001, id);
    assert.doesNotMatch(
      svg,
      /NaN|Infinity|undefined|<\!|\bon\w+\s*=|href\s*=|javascript:|data:|url\((?!#)|scale\(0 | 0\)"/i,
      id,
    );
    for (const [, tag] of svg.matchAll(/<([A-Za-z]+)/g)) {
      assert.ok(
        ['svg', 'defs', 'g', 'rect', 'ellipse', 'circle', 'path', 'linearGradient', 'radialGradient', 'stop'].includes(
          tag,
        ),
        id + ' ' + tag,
      );
    }
    const defs = new Set(Array.from(svg.matchAll(/ id="(\w+)"/g), (m) => m[1]));
    for (const [, paint] of svg.matchAll(/url\(#(\w+)\)/g)) assert.ok(defs.has(paint), id + ' ' + paint);
  }
});

test('unknown, inherited and hostile prop ids cannot supply markup', () => {
  for (const id of [
    null,
    undefined,
    {},
    'missing',
    'constructor',
    'toString',
    '__proto__',
    'bed" onload="bad',
    '<script/>',
  ]) {
    assert.equal(propSVG(id), '');
  }
});

// Run with LOREKEEP_TEST_PROP_BROWSER=1 and Playwright on NODE_PATH for a real Chrome regression.
if (process.env.LOREKEEP_TEST_PROP_BROWSER === '1') {
  test('Chrome decodes every thumbnail and paints unclipped, transparent canvas assets', async (t) => {
    const { chromium } = createRequire(import.meta.url)('playwright');
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    t.after(() => browser.close());
    const page = await browser.newPage();
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const failures = await page.evaluate(
      async (rows) => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { willReadFrequently: true });
        const issues = [];
        for (const [id, svg, joined] of rows) {
          const image = new Image();
          image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
          await image.decode();
          for (const size of [45, 250]) {
            const scale = size / Math.max(image.width, image.height);
            const w = (canvas.width = Math.round(image.width * scale));
            const h = (canvas.height = Math.round(image.height * scale));
            context.drawImage(image, 0, 0, w, h);
            const pixels = context.getImageData(0, 0, w, h).data;
            let opaque = 0,
              edge = 0;
            for (let index = 0; index < w * h; index++) {
              const alpha = pixels[index * 4 + 3];
              if (alpha > 48) opaque++;
              // Wall runs, doors and windows intentionally touch their two
              // ends. Keep the top and bottom transparent even at a joint.
              if (alpha > 200 && (index < w || index >= w * (h - 1) ||
                (!joined && (index % w === 0 || index % w === w - 1)))) edge++;
            }
            if (opaque < w * h * 0.035 || (size === 250 && (opaque === w * h || edge)))
              issues.push({ id, w, h, opaque, edge });
          }
        }
        return issues;
      },
      props.map(({ id, buildKind }) => [id, propSVG(id), ['wall','window','door'].includes(buildKind)]),
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(failures, []);
  });
}
