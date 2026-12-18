import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { tableServer } from './table-fixture.mjs';
import { decodeMapPNG } from '../lib/battle-map.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const table=await tableServer();
const {store,base}=table;
const browser=await chromium.launch({channel:'chrome',headless:true});
const dm=await browser.newPage({viewport:{width:1440,height:940}});
const guest=await browser.newPage({viewport:{width:1180,height:800}});
const errors=[];
for(const p of [dm,guest]) {
  p.setDefaultTimeout(7500);
  p.on('pageerror',err=>errors.push(err.message));
}
const campaign=()=>store.read().campaigns[0],plan=()=>campaign().interiors.at(-1),level=()=>plan().floors[0];
const work=(key,value)=>dm.locator('[data-w="'+key+'"]'+(value?'[data-id="'+value+'"]':'')).first().click();
const field=name=>dm.locator('dialog [name="'+name+'"]');
const submit=()=>dm.locator('dialog button[type=submit]').click();
async function save(action) {
  const saved=dm.waitForResponse(r=>r.url()===base+'/api/state' && r.request().method()==='PUT');
  await action();
  const result=await saved;
  assert.equal(result.status(),200);
  await dm.locator('dialog[open]').waitFor({state:'hidden'});
  await dm.waitForFunction(()=>!document.querySelector('#local')?.textContent.includes('Saving'));
  await dm.waitForTimeout(80);
}
async function point(x,y) {
  return dm.locator('.stage canvas[tabindex]').evaluate((canvas,[x,y])=>{
    const b=canvas.getBoundingClientRect();
    const screen=canvas.getContext('2d').getTransform().transformPoint(new DOMPoint(x,y));
    return [b.x+screen.x*b.width/canvas.width,b.y+screen.y*b.height/canvas.height];
  },[x,y]);
}
async function drag(x,y,r,b) {
  await dm.mouse.move(...await point(x,y));
  await dm.mouse.down();
  await dm.mouse.move(...await point(r,b),{steps:10});
  await dm.mouse.up();
}
const red=page=>page.waitForFunction(()=>{
  const canvas=document.querySelector('.stage canvas[tabindex]');
  if(!canvas) return false;
  const g=canvas.getContext('2d'),at=g.getTransform().transformPoint(new DOMPoint(6.5,6.5));
  const [r,b,g2]=g.getImageData(at.x,at.y,1,1).data;
  return r>160 && b<85 && g2<85;
});
async function art(name,type,color,w=96,h=64) {
  const data=await dm.evaluate(({type,color,w,h})=>{
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d');
    g.fillStyle=color;
    g.fillRect(0,0,w,h);
    g.fillStyle='#102cff';
    g.fillRect(w/2,0,w/2,h);
    return canvas.toDataURL(type,.97).split(',')[1];
  },{type,color,w,h});
  // Extraneous bytes must never be copied into a saved or shared texture.
  await field('image').setInputFiles({name,mimeType:type,buffer:Buffer.concat([Buffer.from(data,'base64'),Buffer.from('PRIVATE EEPROM NOTE')])});
}
try {
  await dm.goto(base+'/#builder');
  await work('mapImport');
  await field('image').setInputFiles({name:'invalid.jpeg',mimeType:'image/jpeg',buffer:Buffer.from('<svg onload="bad"></svg>')});
  await dm.locator('#grid-caption').filter({hasText:'not a supported'}).waitFor();
  assert.equal(campaign().builderAssets,undefined);
  await art('Salt flats.jpg','image/jpeg','#f21418',3072,1536);
  await dm.locator('#grid-preview').waitFor();
  assert.equal(await field('height').inputValue(),'16');
  assert.equal(await field('name').inputValue(),'Salt flats');
  await field('width').fill('40');
  assert.equal(await field('height').inputValue(),'20');
  await field('width').fill('32');
  assert(await field('fog').isChecked());
  await dm.setViewportSize({width:390,height:815});
  assert(await dm.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await dm.setViewportSize({width:1440,height:940});
  await save(submit);
  const map=campaign().builderAssets[0];
  assert.equal(plan().name,'Salt flats');
  assert.equal(plan().width,32);
  assert.equal(plan().height,16);
  assert.equal(level().objects[0].layer,'ground');
  assert.equal(level().objects[0].locked,true);
  assert.equal(level().exploration.mode,'manual');
  assert.equal(campaign().interiors[0].name,'Inn');
  assert.match(map.image,/^\/api\/assets\/.+\.png$/);
  const bytes=await (await dm.request.get(base+map.image)).body();
  assert(!bytes.includes('PRIVATE EEPROM NOTE'));
  const original=await decodeMapPNG(bytes);
  assert.equal(original.w,2048);
  assert.equal(original.h,1024);
  await dm.reload();
  await dm.locator('.build-title').filter({hasText:'Salt flats'}).waitFor();
  const {origin}=await table.start({scene:{type:'floor',bid:plan().id,fid:level().id},combat:false,discord:''});
  const seat=await table.invite('Lake','a');
  await guest.goto(seat.url);
  await guest.locator('#accept').click();
  await guest.locator('.stage canvas[tabindex]').waitFor();
  const scene=async()=> (await (await guest.request.get(origin+'/api/table')).json()).scene;
  const asset=async path=>(await guest.request.get(origin+path)).status();
  assert.equal((await scene()).builderAssets,undefined);
  assert.equal(await asset(map.image),404);
  await work('explore');
  const beforeBrush = store.revision();
  await work('paintFog','reveal');
  await dm.locator('dialog[open]').waitFor({state:'hidden'});
  await dm.locator('.stage canvas[data-tool=reveal]').waitFor();
  assert.equal(store.revision(),beforeBrush,'Selecting the reveal brush is local until the DM paints.');
  await work('extent');
  await dm.waitForTimeout(120);
  await save(()=>drag(2.1,2.1,14.9,13.9));
  await dm.keyboard.press('Escape');
  const projection=await scene(), path=projection.builderAssets[0].image;
  assert.match(path,/^\/api\/table\/battle-map\/[a-f0-9]{16}\.png$/);
  assert(!JSON.stringify(projection).includes(map.image));
  assert.equal(await asset(map.image),404);
  const partial=await decodeMapPNG(await (await guest.request.get(origin+path)).body());
  assert(partial.rows[256*partial.stride+1+4*256]>200);
  assert.deepEqual([...partial.rows.subarray(256*partial.stride+1+4*1536,256*partial.stride+5+4*1536)],[0,0,0,0]);
  await red(guest);
  const seatView=await browser.newPage({viewport:{width:1180,height:800}});
  seatView.setDefaultTimeout(7500);
  seatView.on('pageerror',err=>errors.push(err.message));
  await seatView.goto(base+'/join.html#preview='+seat.id+'&campaign='+table.campaignId);
  await red(seatView);
  await seatView.close();
  await work('preview');
  await red(dm);
  const [screen]=await Promise.all([dm.waitForEvent('popup'),work('present')]);
  screen.setDefaultTimeout(8000);
  await red(screen);
  await work('present');
  await dm.locator('.build-title').waitFor();
  console.log('PASS JPEG conversion, grid, mobile dialog, saved floor, partial guest pixels, local preview and presentation');

  await work('side','props');
  async function add(command,name,type,color) {
    await work(command);
    await art(name,type,color);
    await save(submit);
    const asset=campaign().builderAssets[0];
    assert(!((await (await dm.request.get(base+asset.image)).body()).includes('PRIVATE EEPROM NOTE')));
    return asset;
  }
  const hidden=await add('revealImport','Hidden mark.webp','image/webp','#ffeabc');
  assert.equal(hidden.kind,'reveal');
  await work('placeArt',hidden.id);
  await save(async()=>dm.mouse.click(...await point(9,8)));
  await work('done');
  const placed=level().objects.at(-1);
  assert.equal(placed.hidden,true);
  assert.equal(placed.layerId,'detail');
  assert.equal(await asset(hidden.image),404);
  assert(!JSON.stringify(await scene()).includes(hidden.id));
  await work('reveals');
  await save(()=>work('revealPiece',placed.id));
  assert.equal(await asset(hidden.image),200);
  await work('reveals');
  await save(()=>work('revealPiece',placed.id));
  assert.equal(await asset(hidden.image),404);
  await save(()=>work('undo'));
  assert.equal(await asset(hidden.image),200);
  await save(()=>work('redo'));
  assert.equal(await asset(hidden.image),404);
  const sticker=await add('stickerImport','Fallen gate.png','image/png','#009966');
  assert.equal(sticker.kind,'decor');
  await work('placeArt',sticker.id);
  await save(async()=>dm.mouse.click(...await point(10,9)));
  await work('done');
  assert.equal(await asset(sticker.image),200);
  await work('side','people');
  const token=await add('artImport','Scout.jpeg','image/jpeg','#f842cc');
  assert.equal(token.kind,'token');
  await work('placeArt',token.id);
  await field('entryId').selectOption('a');
  await submit();
  await save(async()=>dm.mouse.click(...await point(8.5,6.5)));
  assert.equal(level().objects.at(-1).artId,token.id);
  assert.equal(await asset(token.image),200);
  await dm.reload();
  await dm.locator('.build-title').filter({hasText:'Salt flats'}).waitFor();
  await work('reveals');
  await dm.locator('[data-w=revealPiece][data-id="'+placed.id+'"]').filter({hasText:'Reveal'}).waitFor();
  assert.equal(await asset(hidden.image),404);
  await dm.keyboard.press('Escape');
  await work('settings');
  await field('width').fill('39');
  await field('height').fill('23');
  await save(submit);
  const overlays=level().objects.filter(o=>o.layer!=='ground');
  await work('artLibrary');
  await dm.locator('dialog [data-w=placeArt][data-id="'+map.id+'"]').click();
  await dm.locator('dialog button[type=submit]').filter({hasText:'Set background'}).waitFor();
  await save(submit);
  assert.deepEqual(level().objects.filter(o=>o.layer!=='ground'),overlays);
  assert.equal(level().objects[0].w,39);
  assert.equal(level().objects[0].h,23);
  assert.equal(await asset(path),404);
  assert.equal(await asset(map.image),404);
  assert.equal(await asset(hidden.image),404);
  assert(!JSON.stringify(campaign()).includes('data:image/'));
  const exported=JSON.parse([...store.exportCampaign(campaign().id)].join('')).campaigns[0];
  assert.equal(exported.builderAssets.length,4);
  const image=exported.builderAssets.find(a=>a.id===map.id).image;
  assert.deepEqual(Buffer.from(image.split(',')[1],'base64'),bytes);
  assert.deepEqual(errors,[]);
  console.log('PASS hidden reveal, hide again, undo/redo, layered sticker, JPEG token placement, guest denials, reload and portable images');
} finally {
  await browser.close();
  await table.close();
}
