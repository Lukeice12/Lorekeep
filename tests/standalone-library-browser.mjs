import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const {store,base}=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const click=(p,s)=>p.locator(s).first().click();
async function page(width,height) {
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(7500);
  p.on('pageerror',err=>errors.push(err.message));
  return p;
}
async function shot(p,name){
  await p.evaluate(()=>document.fonts.ready);
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'standalone-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.lk-library,.lk-top,.lk-io,.lk-intro,.lk-panes,.lk-intake,.li-entries,.li-content'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>3).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const player=await page(1250,875),dm=await page(1470,910);
try {
  await fixture.start({scene:null,combat:false,discord:''});
  const who=await fixture.invite('Alice');
  const book=p=>p.locator('dialog.lk-library[open]');
  const op=(p,k,v)=>book(p).locator('[data-lib="'+k+'"]'+(v==null?'':'[data-key="'+v+'"]')).first().click();
  const notice=(p,re)=>book(p).locator('[role=status]').filter({hasText:re}).waitFor();
  const request=p=>p.locator('dialog.lk-intake[open]');
  const open=async p=>{await click(p,'[data-do=rulesLibrary]');await notice(p,/private/);};
  await player.goto(who.url);
  await click(player,'#accept');await open(player);
  await dm.goto(base);await open(dm);
  for(const p of [player,dm])assert.equal(await book(p).locator('[data-lib=tab][data-key=sheet]').count(),0);
  for(const key of ['class:24:Wizard','class:14:Cleric','class:24:Ranger']){
    await op(dm,'kind','Class');
    await op(dm,'row',key);
    await op(dm,'save');await book(dm).locator('[data-lib=unsave]').waitFor();
  }
  await op(dm,'tab','mine');await op(dm,'shareMatches');
  assert.equal(await request(dm).locator('[data-entry]:checked').count(),0);
  const confirm=request(dm).locator('[data-intake=confirm]');
  assert(await confirm.isDisabled());
  await request(dm).locator('[data-entry="class:24:Wizard"]').check();
  await request(dm).locator('[data-entry="class:14:Cleric"]').check();
  assert.match(await confirm.innerText(),/Share 2/);
  await shot(dm,'share');
  await confirm.click();
  await request(dm).waitFor({state:'hidden'});
  await book(dm).locator('[data-lib=exportTable]').waitFor();
  const [file]=await Promise.all([dm.waitForEvent('download'),op(dm,'exportTable')]);
  const backup=JSON.parse(await readFile(await file.path(),'utf8'));
  assert.deepEqual(backup.entries.map(v=>v.link).sort(),['class:14:Cleric','class:24:Wizard']);
  await op(player,'reload');await op(player,'tab','table');
  await book(player).locator('[data-lib=row][data-key="class:24:Wizard"]').waitFor();
  assert.equal(await book(player).locator('[data-lib=row]').count(),2);
  assert.equal(await book(player).locator('[data-lib=exportTable]').count(),0);
  await player.setViewportSize({width:390,height:840});
  await op(player,'row','class:24:Wizard');await shot(player,'mobile');
  await op(player,'use');
  await player.locator('dialog[aria-label="Character builder"] [data-field="level:Wizard"]').waitFor();
  await op(dm,'row','class:14:Cleric');await op(dm,'use');
  await dm.locator('dialog[aria-label="Character builder"] [data-field="level:Cleric"]').waitFor();
  assert.equal(store.read().campaigns[0].entries.filter(e=>e.classLevel==='Wizard 1').length,0);
  assert.deepEqual(errors,[]);
  console.log('PASS Standalone library before assignment, opt-in multi-share, table-only export and class-to-builder staging on desktop and phone');
} catch(error) {
  console.error(errors);
  for(const p of [player,dm]){
    console.error(await p.locator('.hero-status,.hc-error,.hd-notice').allTextContents());
    if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'standalone-error-'+p.viewportSize().width+'.png')});
  }
  throw error;
} finally {
  await browser.close();await fixture.close();
}
