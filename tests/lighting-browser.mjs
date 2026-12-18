// Chrome's actual colour blending, visibility clipping and editor undo path.
// Use a private database so none of these edits touch an active campaign.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { createCampaign } from '../public/shared.mjs';
import { makePlan, prop, shape } from '../public/interiors/model.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-lamplight-'));
const { plan } = makePlan('blank', 'Lamplight', 20, 12);
const lamp = prop('fireplace', 5.5, 2.8);
plan.floors[0].objects = [
  shape('room', 6, 6, 10, 8, 0, {style:'stone'}), lamp, prop('chair', 4, 6),
];
const seed = {...createCampaign('Lighting', 'Region'), interiors:[plan], night:true};
const store = await openStore({file:join(dir, 'test.sqlite'), seed:() => seed});
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await chromium.launch({channel:'chrome', headless:true});
const page = await browser.newPage({viewport:{width:1440, height:940}});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.setDefaultTimeout(7500);
const edit = (name, id) => page.locator('[data-w="' + name + '"]' + (id ? '[data-id="' + id + '"]' : '')).first().click();
const field = key => page.locator('dialog [name="lamp-' + key + '"]');
const read = () => store.read().campaigns[0].interiors[0].floors[0].objects[1];
const change = async action => {
  const prior = store.revision();
  await action();
  for (let n=0; n<75 && store.revision()===prior; n++) await page.waitForTimeout(40);
  assert.ok(store.revision() > prior, 'edit persisted');
};
try {
  await page.goto('http://127.0.0.1:' + server.address().port + '/#builder');
  const overlay = page.locator('.stage canvas.decor-motion');
  await overlay.waitFor({state:'visible'});
  await edit('directory');
  await edit('find', lamp.id);
  await edit('properties');
  await overlay.waitFor({state:'hidden'});
  const motion = page.locator('dialog [name=motion]');
  assert.equal(await motion.inputValue(),'');
  await motion.selectOption('embers');
  assert.equal(await field('radius').inputValue(), '55');
  assert.equal(await field('sight').isChecked(), true);
  await field('radius').fill('65');
  await field('bright').fill('35');
  await field('direction').fill('90');
  await field('cone').fill('100');
  await field('brightness').fill('118');
  await field('color').fill('#cc44ed');
  await field('flicker').fill('30');
  await field('shadow').fill('40');
  await field('bounce').fill('62');
  await field('sight').uncheck();
  await field('nightOnly').check();
  await field('playerExtinguish').check();
  assert.ok(await page.locator('.lamp-panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  if (process.argv.includes('--proofs')) {
    await mkdir('.test-output', {recursive:true});
    await page.screenshot({path:'.test-output/light-inspector.png'});
  }
  await change(() => page.locator('dialog button[type=submit]').click());
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  await overlay.waitFor({state:'visible'});
  assert.equal(read().motion,'embers');
  assert.deepEqual(read().light, {
    radius:65, bright:35, direction:90, cone:100, brightness:118, color:'#cc44ed',
    flicker:30, shadow:40, bounce:62, sight:false, nightOnly:true, playerExtinguish:true,
  });
  await change(() => edit('undo'));
  assert.deepEqual(read(), lamp);
  await change(() => edit('redo'));
  await page.reload();
  await edit('directory');
  await edit('find', lamp.id);
  await edit('properties');
  assert.equal(await motion.inputValue(),'embers');
  assert.equal(await field('radius').inputValue(), '65');
  assert.equal(await field('sight').isChecked(), false);
  await field('reset').check();
  await change(() => page.locator('dialog button[type=submit]').click());
  assert.equal(read().light, undefined);

  const data = await page.evaluate(async () => {
    const {paintNight, releaseLighting} = await import('/interiors/lighting.mjs');
    const {catalog, shape, prop} = await import('/interiors/model.mjs');
    const canvas = document.createElement('canvas');
    const w = canvas.width = 800, h = canvas.height = 480;
    const g = canvas.getContext('2d', {willReadFrequently:true});
    const plan = {width:20, height:12}, cam = {cx:10, cy:6, px:40};
    const wall = shape('wall', 10, 6, 12, .4, 90);
    const door = shape('door', 10, 6, 2, .4, 90);
    const room = shape('room', 6, 6, 10, 8, 0, {style:'stone'});
    const fire = prop('fireplace', 6, 6);
    const token = shape('token', 6, 6, 1, 1, 0, {lightRadius:8});
    const sample = (x, y) => Array.from(g.getImageData(x*40, y*40, 1, 1).data).slice(0,3);
    const paint = (objects, night=true, dark=false, scene={level:{objects,dark}, sorted:objects, plan, w, h}, camera=cam) => {
      g.resetTransform();
      g.fillStyle = '#909090';
      g.fillRect(0,0,w,h);
      g.scale(camera.px, camera.px);
      paintNight(g, objects, catalog, scene, camera, {night, animate:false});
    };
    const data = {};
    paint([]);
    data.ambient = sample(12,6);
    for (const [k, portal] of Object.entries({
      closed:door, open:{...door, doorState:'open'}, locked:{...door,doorState:'locked'},
      hidden:{...door,doorState:'open',hidden:true}, window:{...door,kind:'window'},
    })) {
      paint([wall,portal,fire]);
      data[k] = sample(12,6);
      data[k+'Shadow'] = sample(12,10);
    }
    paint([room, {...fire, y:2.8}]);
    data.room = sample(10.3,9.3);
    data.exterior = sample(11.5,6);
    paint([room, {...fire, y:2.8, light:{bounce:0}}]);
    data.dry = sample(10.3,9.3);
    paint([{...fire,light:{cone:50, direction:0, color:'#52ee87'}}]);
    data.cone = sample(9,6);
    data.back = sample(3,6);
    paint([room], false);
    data.day = sample(6,5);
    paint([room, shape('window',6,2,2,.4)], false);
    data.sun = sample(6,5);
    paint([room, shape('window',6,2,2,.4)], false, true);
    data.crypt = sample(6,5);
    paint([room, {...fire,unlit:true}]);
    data.off = sample(6,5);
    const scene = {w,h,plan,sorted:[wall,token],level:{objects:[wall,token]}};
    paint(scene.sorted,true,false,scene);
    data.carried = sample(7,6);
    data.carriedShadow = sample(12,6);
    paint([wall,{...token,x:12}],true,false,scene);
    data.afterMove = sample(7,6);
    data.newPoint = sample(12,6);
    const dense = [];
    for (let i=0;i<1000;i++) {
      const x = (i%40)*2.5+1, y = Math.floor(i/40)*2.4+1;
      dense.push(prop('lantern', x, y), prop('chair', x+1, y+.5));
    }
    for (let i=0;i<40;i++) dense.push(shape('wall', i*2.5, 30, 60,.4,90));
    const city = {w,h,plan:{width:100,height:60},sorted:dense,level:{objects:dense}};
    const overview = {cx:50,cy:30,px:8};
    const start = performance.now();
    paint(dense,true,false,city,overview);
    sample(1,1);
    const cold = performance.now();
    for (let i=0;i<10;i++) paint(dense,true,false,city,overview);
    sample(1,1);
    data.cold = Math.round(cold - start);
    data.cached = +((performance.now() - cold)/10).toFixed(2);
    releaseLighting();
    return data;
  });
  const unlit = (pixel, ref = data.ambient) => pixel.every((value,i) => Math.abs(value-ref[i])<=1);
  for (const key of ['closed','locked','hidden','openShadow','windowShadow','exterior','back','off','carriedShadow','afterMove'])
    assert.ok(unlit(data[key]), key+' must remain occluded '+JSON.stringify(data));
  for (const key of ['open','window','room','carried','newPoint'])
    assert.ok(data[key][0] > data.ambient[0] + 30, key + ' expected light ' + JSON.stringify(data));
  assert.ok(data.room[0] > data.dry[0] + 10);
  assert.ok(data.cone[1] > data.cone[0] + 10);
  assert.ok(data.sun[0] > data.day[0]);
  assert.ok(data.crypt[0] < data.ambient[0]);
  assert.ok(data.cold < 3500 && data.cached < 100, 'lighting work must remain bounded');
  assert.deepEqual(errors, []);
  console.log('PASS lighting inspector, edits, undo/redo, persistence, wall and aperture pixel checks, motion, room bounce, daylight, dark floor');
  console.log('1,000 lights, 1,000 chairs and 40 walls in Chrome: '+data.cold+'ms first draw, '+data.cached+'ms cached.');
} finally {
  await browser.close();
  server.close();
  store.close();
  await rm(dir, {recursive:true, force:true, maxRetries:4});
}
