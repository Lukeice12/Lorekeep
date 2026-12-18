import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {guestModule} from '../lib/guest-assets.mjs';
import * as guestMaps from '../public/interiors/player-layouts.mjs';
import {isRoof} from '../public/interiors/large-towns.mjs';
import {createHash} from 'node:crypto';
import {decorPacks} from '../public/interiors/decor-packs.mjs';
import {propSVG,propMetadata} from '../public/interiors/props.mjs';
import {pages,decorCells,miniCells} from '../public/interiors/decor-sheets.mjs';
import {settings,dungeonThemes,biomes,cultures} from '../public/interiors/decor-index.mjs';
import {trades,townDistricts} from '../public/interiors/decor-themes.mjs';

const all=decorPacks.flat(),ids=all.map(o=>o.id);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
test('the themed collections have complete furniture sets, trade stock and original artwork',()=>{
  assert.equal(new Set(ids).size,ids.length);
  assert(all.filter(row=>!row.fxAnchor).length>=1967);
  assert.equal(all.filter(row=>row.fxAnchor).length,34);
  assert(ids.every(k=>propMetadata.has(k)));
  for(const [field,themes,min] of [
    ['culture',cultures,16],['biome',biomes,8],['dungeon',dungeonThemes,4],['setting',settings,8],
    ['trade',trades,4],['district',townDistricts,11],
  ])for(const k of Object.keys(themes)){
    const group=all.filter(o=>o[field]===k);
    assert(group.length>=min,k+' has '+group.length+' pieces');
    if(field==='culture')assert.equal(new Set(group.map(o=>o.role)).size,16,k);
  }
  // With the colours stripped, every cultural item must still have distinct
  // line work. Palette changes alone are not new drawings.
  const shapes=new Map();
  for(const o of all.filter(o=>o.culture)){
    const lines=propSVG(o.id).split('</defs>').at(-1).replace(/ (?:fill|stroke|color)="[^"]*"/g,'');
    assert(!shapes.has(lines),o.id+' duplicates '+shapes.get(lines));
    shapes.set(lines,o.id);
  }
});
test('guests render the same buildings without receiving the DM’s street plans and venue notes',async()=>{
  for(const name of await readdir(new URL('../public/interiors/',import.meta.url))) {
    if(!/^(?:realm|taproom)-maps(?:-.+)?\.mjs$/.test(name))continue;
    const target=guestModule('/interiors/'+name);
    assert.equal(target,name.endsWith('-maps.mjs')?'/interiors/player-layouts.mjs':null,name);
  }
  assert.equal(guestModule('/kingdoms.mjs'),null);
  assert.deepEqual(guestMaps.realmMaps,[]);
  assert.deepEqual(guestMaps.taproomMaps,[]);
  for(const row of all) {
    const o={kind:'prop',asset:row.id,structure:row.structure};
    assert.equal(guestMaps.isRoof(o),isRoof(o),row.id);
    assert.equal(guestMaps.isAddress(o),false);
  }
});

test('both atlas resolutions cover each drawing once, have fresh digests and fit their texture budgets',async()=>{
  for(const table of [decorCells,miniCells]){
    assert.deepEqual(Object.keys(table),ids);
    const blocks=new Map();
    for(const id of ids){
      const [x,y,w,h,n]=table[id],page=pages[n];
      assert(page&&w>0&&h>0&&x>0&&y>0&&x+w<page.w&&y+h<page.h,id);
      const batch=blocks.get(n)||[];
      batch.push([id,propSVG(id)]);
      blocks.set(n,batch);
    }
    for(const [n,batch] of blocks){
      const spec=table===miniCells?'mini36:2:2048':'';
      assert.equal(hash(spec+JSON.stringify(batch)),pages[n].hash,'Rebuild page '+n+' with scripts/build-decor-sheets.mjs');
    }
    if(table===miniCells) {
      const area=[...blocks.keys()].reduce((s,n)=>s+pages[n].w*pages[n].h,0);
      assert(area<3_000_000,'Small decorations at district scale must fit within 12 MB of decoded pixels');
    }
  }
  for(const [n,row] of pages.entries()){
    const raw=await readFile(new URL('../public/art/decor-'+n+'.png',import.meta.url));
    assert.equal(hash(raw),row.png,'Page '+n);
    assert.equal(raw.readUInt32BE(16),row.w);assert.equal(raw.readUInt32BE(20),row.h);
    assert(row.w<=2048&&row.h<=2048,'Bound every page to 2048 pixels in either direction');
  }
});
