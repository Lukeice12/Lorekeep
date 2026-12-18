// Decode individual structural fittings using Chromium and draw review sheets
// directly from the same material tiles and engravings used by the desktop.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const page = await browser.newPage({viewport:{width:1280,height:940}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('http://workshop.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"> '});
    if (!/^\/interiors\/[a-z0-9-]+\.mjs$/i.test(path)) return route.abort();
    return route.fulfill({path:fileURLToPath(new URL('../public'+path,import.meta.url)), contentType:'text/javascript'});
  });
  await page.goto('http://workshop.test/');
  if (process.argv.includes('--proofs')) await mkdir('.test-output',{recursive:true});
  for (const set of ['halls','lands','structure']) {
    if (set==='structure' && process.argv.includes('--materials')) break;
    const count = await page.evaluate(async set => {
      const {materials} = await import('/interiors/materials.mjs');
      const {terrainTile} = await import('/interiors/terrain.mjs');
      const structural = set === 'structure';
      const rows = structural ? (await import('/interiors/art-structure.mjs')).structureArt :
        [...materials.values()].filter(m => m.outdoor === (set==='lands'));
      const { illustration } = await import('/interiors/prop-ink.mjs');
      document.body.replaceChildren();
      const names = new Set(), hashes = new Set();
      const slot = document.createElement('canvas');
      slot.width = 152; slot.height = 85;
      const thumb = slot.getContext('2d', {willReadFrequently:true});
      const image = new Image();
      let sheet;
      for(let i=0; i<rows.length; i++) {
        const row = rows[i], name = row.name || row.label;
        if (names.has(name)) throw Error('Repeated name ' + name);
        names.add(name);
        if (i%64===0) {
          const canvas = document.body.appendChild(document.createElement('canvas'));
          canvas.width = 1280; canvas.height = Math.min(8,Math.ceil((rows.length-i)/8))*115;
          sheet = canvas.getContext('2d');
          sheet.fillStyle = '#1c2628'; sheet.fillRect(0,0,canvas.width,canvas.height);
          sheet.font = '12px Georgia';
        }
        thumb.clearRect(0,0,152,85);
        if (structural) {
          image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(illustration(row,row.draw()));
          await image.decode();
          const scale = Math.min(148/image.width,82/image.height);
          thumb.drawImage(image,(152-image.width*scale)/2,(85-image.height*scale)/2,image.width*scale,image.height*scale);
        } else {
          const tile = terrainTile(row.id);
          thumb.drawImage(tile,0,-34,152,152);
          tile.width = 0;
        }
        const rgba = thumb.getImageData(0,0,152,85).data;
        let hash = 0, pixels = 0;
        for (let j=0; j<rgba.length; j++) {
          hash = Math.imul(hash ^ rgba[j],16777619) >>> 0;
          if (j%4===3 && rgba[j]>50) pixels++;
        }
        if (pixels<130) throw Error('Missing drawing ' + name);
        if (hashes.has(hash)) throw Error('Repeated drawing ' + name);
        hashes.add(hash);
        const x=i%8*160+4, y=Math.floor(i%64/8)*115+3;
        sheet.fillStyle = '#48423a'; sheet.fillRect(x,y,152,85);
        sheet.drawImage(slot,x,y); sheet.fillStyle='#ffe2ad';
        sheet.fillText(name,x+2,y+102,148);
      }
      return rows.length;
    },set);
    assert.ok(count >= (set==='structure'?150:48));
    if (process.argv.includes('--proofs')) for(const [i,sheet] of (await page.locator('canvas').all()).entries())
      await sheet.screenshot({path:'.test-output/'+set+'-'+i+'.png'});
    console.log('PASS',count,'individually rendered',set,'images');
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
