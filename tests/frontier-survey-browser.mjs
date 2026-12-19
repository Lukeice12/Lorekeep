import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { checkFrontierView, createFrontierByMouse } from './frontier-integration-flow.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-survey-'));
const store = await openStore({ file: join(dir, 'test.sqlite') });
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 900 } });
const errors = [];
page.setDefaultTimeout(10000);
page.on('pageerror', e => errors.push(e.message));
const current = () => store.read().campaigns.at(-1);
const atlas = page.locator('div.atlas.frontier');
const sheet = atlas.locator('.sheet');
const dialog = page.locator('dialog[open]');
const click = (action, key) =>
  page.locator('[data-do="'+action+'"]'+(key ? '[data-id="'+key+'"]' : '')+':visible').first().click();

try {
  await page.goto(origin);
  const c = await createFrontierByMouse(page);
  await page.evaluate(() => document.fonts.ready);
  const afterDraw = async () => {
    await sheet.locator('img').first().evaluate(img => img.decode());
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const pos = async (container,[x,y]) => {
    const box = await container.boundingBox();
    return [box.x+x*box.width/1672,box.y+y*box.height/941];
  };
  async function drag(from,to) {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to,{steps:6});
    await page.mouse.up();
  }
  const close = async () => {
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
  };
  const save = async () => {
    await dialog.locator('[type=submit]').click();
    await dialog.waitFor({state:'hidden'});
    await afterDraw();
  };
  const edit = async () => {
    await click('frontierEdit');
    await dialog.locator('.frontier-draft img').evaluate(img=>img.decode());
  };
  const names = sheet.locator('.frontier-name');
  await afterDraw();
  assert.equal(await names.count(),10);
  assert.equal(await sheet.locator('.royal-seal').count(),0);
  assert.equal(await sheet.locator('[data-realm]').count(),10);
  const title = page.getByRole('heading', {name:'Rosemere',exact:true});
  for (const [pt,id] of [[[1210,435],'rosemere'],[[547,152],'wintermark'],[[1204,290],''],[[1540,489],''],[[1205,672],''],[[955,381],''],[[773,657],'']]) {
    const point = await pos(sheet,pt);
    const target=await page.evaluate(([x,y])=>document.elementFromPoint(x,y).dataset.realm||'',point);
    assert.equal(target,id,'Hit area at '+pt);
    await page.mouse.click(...point);
    if (!id) assert.equal(await dialog.count(),0,'Water cannot open a kingdom');
    else {
      const k=c.kingdoms.find(k=>k.id===id);
      await dialog.getByRole('heading',{name:k.name,exact:true}).waitFor();
      assert((await dialog.innerText()).includes(k.summary));
      await close();
    }
  }
  await click('kingdomIndex');
  assert.equal(await dialog.locator('[data-do=kingdom]').count(),10);
  for (const side of ['Western continent','Eastern continent'])
    assert.equal(await dialog.locator('.realm-list').filter({hasText:side}).locator('[data-do=kingdom]').count(),5);
  await close();

  await click('frontierView','political');
  await afterDraw();
  assert.equal(await names.locator('.royal-seal').count(),10);
  await click('kingdom','rosemere');
  await title.waitFor();
  await click('kingdomEdit','rosemere');
  await dialog.locator('[name=name]').fill('Rose & Ranch');
  await dialog.locator('[type=submit]').click();
  await dialog.getByRole('heading',{name:'Rose & Ranch',exact:true}).waitFor();
  await close();
  assert.equal(await sheet.getByRole('button',{name:'Rose & Ranch'}).count(),1);
  assert.equal(current().kingdoms.find(k=>k.id==='rosemere').name,'Rose & Ranch');

  await click('frontierView','terrain');
  await afterDraw();
  assert.equal(await sheet.locator('.frontier-labels,.frontier-survey,.pin').count(),0);
  await page.mouse.click(...await pos(sheet,[1210,435]));
  assert.equal(await dialog.count(),0);
  await click('frontierView','atlas');
  await afterDraw();
  await click('zoom','in');
  await click('zoom','in');
  const before = await sheet.boundingBox();
  const start = await pos(sheet,[446,500]);
  await drag(start,[start[0]+45,start[1]+18]);
  assert((await sheet.boundingBox()).x>before.x+25);
  assert.equal(await dialog.count(),0,'Panning a country cannot open its drawer');
  await click('fit');
  await checkFrontierView(page,c.map);

  const draft = dialog.locator('.frontier-draft');
  const changed = () => draft.locator('[data-realm=blackpine]').getAttribute('d');
  const revision = store.revision();
  await edit();
  const initial = await changed();
  await drag(await pos(draft,[359,331]),await pos(draft,[371,341]));
  const moved = await changed();
  assert.notEqual(moved,initial);
  await dialog.locator('[data-survey=undo]').click();
  assert.equal(await changed(),initial);
  await dialog.locator('[data-survey=redo]').click();
  assert.equal(await changed(),moved);
  await close();
  assert.equal(store.revision(),revision,'Cancel does not write a draft');
  await edit();
  const name = dialog.locator('[data-node=rosemere]');
  await drag(await pos(draft,[1210,487]),await pos(draft,[1204,290]));
  assert.match(await dialog.locator('[role=status]').innerText(),/inside their kingdoms/);
  assert(await dialog.locator('[data-survey=undo]').isDisabled());
  await name.press('ArrowRight');
  await drag(await pos(draft,[359,331]),await pos(draft,[371,341]));
  await save();
  const saved=current().frontierSurvey;
  assert.deepEqual(saved.rosemere,[1211,487]);
  assert(Math.abs(saved['359-331'][0]-371)<2);
  assert(Math.abs(saved['359-331'][1]-341)<2);
  await page.reload();
  await checkFrontierView(page,c.map);
  for (const id of ['wintermark','blackpine','palomera']) {
    const d = await sheet.locator('[data-realm='+id+']').getAttribute('d');
    assert(d.includes(saved['359-331'].join(',')));
  }
  await click('frontierView','political');
  assert.equal(await sheet.getByRole('button',{name:'Rose & Ranch'}).count(),1);
  await edit();
  await dialog.locator('[data-survey=reset]').click();
  assert.equal(await changed(),initial);
  await save();
  assert.equal(current().frontierSurvey,undefined);
  await click('place');
  await afterDraw();
  assert.equal(await names.count(),0);
  await page.mouse.click(...await pos(sheet,[1210,435]));
  await dialog.locator('[name=name]').waitFor();
  await close();
  if (await page.locator('[data-do=cancelPlace]').count()) await click('cancelPlace');
  assert.deepEqual(current().entries,c.entries);
  console.log('PASS Long Divide geography, hit areas, rename, pan, three views, editing, validation, reload and placement');
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  store.close();
  await rm(dir, { recursive:true, force:true, maxRetries:4 });
}
