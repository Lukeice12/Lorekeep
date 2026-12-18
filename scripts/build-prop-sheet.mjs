// Run when prop drawings change. Bake the same SVGs used at close zoom into
// a single transparent texture for thumbnails and distant furnishings.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { classicProps as props, propSVG } from '../public/interiors/props.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const source = props.map((p) => [p.id, propSVG(p.id)]);
const digest = createHash('sha256').update(JSON.stringify(source)).digest('hex');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const { cells, url } = await page.evaluate(async (rows) => {
    const pad = 4,
      side = 160;
    const content = await Promise.all(
      rows.map(async ([key, svg]) => {
        const image = new Image();
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        await image.decode();
        const k = side / Math.max(image.width, image.height);
        return { key, image, w: Math.round(image.width * k), h: Math.round(image.height * k) };
      }),
    );
    content.sort((a, b) => b.h - a.h || b.w - a.w);
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    let x = pad,
      y = pad,
      h = 0;
    const cells = {};
    for (const tile of content) {
      if (x + tile.w + pad > canvas.width) {
        y += h + pad * 2;
        h = 0;
        x = pad;
      }
      cells[tile.key] = [x, y, tile.w, tile.h];
      x += tile.w + pad * 2;
      h = Math.max(h, tile.h);
    }
    canvas.height = y + h + pad;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    for (const { key, image } of content) g.drawImage(image, ...cells[key]);
    return { cells, url: canvas.toDataURL('image/png') };
  }, source);
  const png = Buffer.from(url.split(',')[1], 'base64');
  await writeFile(new URL('../public/art/prop-sheet.png', import.meta.url), png);
  const module =
    '// Generated from propSVG by scripts/build-prop-sheet.mjs.\nexport const sourceHash=' +
    JSON.stringify(digest) +
    ';\nexport const cells={\n' +
    Object.entries(cells)
      .map(([k, a]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(a) + ',')
      .join('\n') +
    '\n};\n';
  await writeFile(new URL('../public/interiors/prop-sheet.mjs', import.meta.url), module);
  console.log(
    'Indexed',
    source.length,
    'props on',
    png.readUInt32BE(16),
    '×',
    png.readUInt32BE(20),
    'texture',
  );
} finally {
  await browser.close();
}
