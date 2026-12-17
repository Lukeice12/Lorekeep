// Run on Windows after npm --prefix desktop run build. Only our temporary
// WebView2 profile has a debugging endpoint. No real library is opened.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { openStore } from '../lib/state.mjs';
import { core } from '../public/creator/catalog.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const folder=mkdtempSync(join(tmpdir(),'Lorekeep test '));
const program=resolve(process.argv[2]||join('dist',readFileSync('dist/latest.txt','utf8').trim(),'Lorekeep','Lorekeep.exe'));
assert(existsSync(program));
const allocated=createServer().listen(0,'127.0.0.1');
await once(allocated,'listening');
const debugPort=allocated.address().port;
await new Promise(r=>allocated.close(r));
const origin='http://127.0.0.1:'+debugPort;
const env={...process.env,LOREKEEP_HOME:folder,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port='+debugPort};
const start=()=>{
  const instance=spawn(program,[],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  instance.stdout.pipe(process.stdout);
  instance.stderr.pipe(process.stderr);
  return instance;
};
const wait=async(test,label,cycles=160)=>{
  for(let n=0;n<cycles;n++) { const value=await test(); if(value)return value; await sleep(100); }
  throw Error('Timed out waiting for '+label);
};
let child, browser;
// Each WebView2 control has its own DevTools target. Playwright's browser
// context for the DM window does not always enumerate the second control.
async function checkPopup(label,matches,inspect) {
  const targets=()=>fetch(origin+'/json/list').then(r=>r.json());
  const popup=await wait(async()=>(await targets()).find(t=>matches(t.url)),label);
  const socket=new WebSocket(popup.webSocketDebuggerUrl);
  await once(socket,'open');
  let nextId=0;
  async function evaluate(expression) {
    const id=++nextId;
    const reply=once(socket,'message',{signal:AbortSignal.timeout(3000)});
    socket.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true}}));
    const [message]=await reply;
    const data=JSON.parse(message.data);
    assert.equal(data.id,id);
    return data.result.result.value;
  }
  try {
    await inspect(evaluate);
    assert.equal(await evaluate('document.querySelectorAll("#app-updates").length'),0);
  } finally {
    socket.close();
    await fetch(origin+'/json/close/'+popup.id);
    await wait(async()=>!(await targets()).some(t=>t.id===popup.id),label+' closing');
  }
}
async function checkSheet(page) {
  const name='Ellis Grey';
  await page.locator('aside [data-id=character]').click();
  await page.locator('.page-title [data-do=new][data-id=character]').click();
  await page.locator('#modal [name=name]').fill(name);
  await page.locator('#modal [name=maxHp]').fill('29');
  await page.locator('#modal .sheet-jumps').getByRole('button',{name:'Story',exact:true}).click();
  await page.locator('#modal [name="detail.background"]').fill('Soldier');
  await page.locator('#modal [name="detail.traits"]').fill('I leave a lantern lit.');
  await page.locator('#modal [name="detail.backstory"]').fill('The last watch.');
  await page.locator('#modal button[type=submit]').click();
  await page.locator('#modal').waitFor({state:'hidden'});
  const card=page.locator('#results [data-do=detail]').filter({hasText:name});
  const characterId=await card.getAttribute('data-id');
  const campaignId=await page.evaluate(async()=>{
    const response=await fetch('/api/state');
    return (await response.json()).campaigns[0].id;
  });
  const url=new URL(page.url()).origin+'/#sheet/'+encodeURIComponent(campaignId)+'/'+encodeURIComponent(characterId);
  await card.click();
  await page.locator('.hero-sheet [data-hero=pop]').click();
  await checkPopup('character sheet',target=>target===url,async evaluate=>{
    await wait(()=>evaluate('!!document.querySelector(".hero-sheet")?.getClientRects().length'),'visible sheet');
    assert((await evaluate('document.querySelector(".hero-sheet").textContent')).includes(name));
    await evaluate('document.querySelector("[data-hero=theme]").click()');
    await page.locator('.dark-sheet .hero-sheet').waitFor();
    await evaluate('document.querySelector("[data-hero=manage]").click()');
    await evaluate('document.querySelector("[data-new=spell]").click()');
    await evaluate('document.querySelector(".hc-dialog [name=name]").value="Torchlight"');
    await evaluate('document.querySelector(".hc-dialog [name=hit]").value="3"');
    await evaluate('document.querySelector(".hc-dialog [name=pin]").checked=true');
    await evaluate('document.querySelector(".hc-dialog button[type=submit]").click()');
    await page.locator('.sheet-attack:has-text("Torchlight") [data-id="1d20+3"]').waitFor();
    await wait(()=>evaluate('!document.querySelector(".hc-dialog[open]")'),'custom entry saved');
    await evaluate('document.querySelector(".hs-name [data-hero=builder]").click()');
    await wait(()=>evaluate('!!document.querySelector(".character-builder .cb-class-tile")'),'bundled class choices');
    const choices=await evaluate('[...document.querySelectorAll(".character-builder .cb-class-tile")].map(b=>b.dataset.value).sort()');
    assert.deepEqual(choices,Object.keys(core).sort(),'Every character class ships in the desktop builder');
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".cb-summary")).backgroundImage.includes("gradient")'),true);
    await evaluate('document.querySelector("[data-cb=chooseClass][data-value=Paladin]").click()');
    await evaluate('for(let i=1;i<5;i++) document.querySelector("[data-cb=levelUp]").click()');
    assert.equal(await evaluate('document.querySelector(".cb-level select").value'),'5');
    await evaluate('document.querySelector("[data-cb=suggest]").click()');
    await evaluate('document.querySelector("[data-cb=magic]").click()');
    assert((await evaluate('document.querySelectorAll(".cb-spell").length'))>5);
    await evaluate('document.querySelector(".character-builder nav [data-value=Review]").click()');
    assert.equal(await evaluate('document.querySelector(".cb-error").innerText'),'');
    assert.equal(await evaluate('document.querySelector(".cb-bottom [data-cb=commit]").disabled'),false);
    await evaluate('document.querySelector(".cb-bottom [data-cb=commit]").click()');
    const saved=await wait(()=>evaluate('document.querySelector(".cb-error:not([hidden])")?.innerText || !document.querySelector(".character-builder[open]")'),'level saved');
    assert.equal(saved,true);
    await wait(()=>evaluate('document.querySelector(".hs-name").innerText.includes("Paladin 5")'),'level displayed in separate sheet');
    await page.locator('.hs-name').filter({hasText:'Paladin 5'}).waitFor();
    await page.locator('.sheet-attack:has-text("Torchlight") [data-id="1d20+3"]').waitFor();
    await evaluate('document.querySelector("[data-hero=origin]").click()');
    const bio=await evaluate('document.querySelector(".hs-bio").innerText');
    for (const word of ['Soldier','Savage Attacker','I leave a lantern lit.','The last watch.']) assert.ok(bio.includes(word),word);
    await evaluate('document.querySelector(".hs-origin-name").click()');
    await wait(()=>evaluate('document.querySelector(".hero-drawer:not([hidden])")?.innerText.includes("Savage Attacker")'),'bundled background benefits');
    await evaluate('document.querySelector("[data-panel-action=close]").click()');
    await evaluate('document.querySelector("[data-hero=tab][data-value=actions]").click()');
    console.log('PASS Desktop Background shortcut, trait and backstory after leveling, and origin information in the separate window');
    await evaluate('[...document.querySelectorAll(".hs-edit-name")].find(b=>b.textContent.includes("Unarmed Strike")).click()');
    await wait(()=>evaluate('document.querySelector(".hero-drawer:not([hidden])")?.innerText.includes("Grapple")'),'bundled Unarmed Strike details');
    assert.equal(await evaluate('!!document.querySelector(".hc-dialog[open]")'),false);
    await evaluate('document.querySelector("[data-panel-action=close]").click()');
    await evaluate('document.querySelector("[data-hero=tab][data-value=inventory]").click()');
    await evaluate('document.querySelector(".hs-balance").click()');
    await wait(()=>evaluate('document.querySelectorAll(".hero-drawer .hd-amounts input").length===5'),'bundled money controls');
    assert.equal(await evaluate('document.querySelectorAll(".hs-money .hs-coin").length'),5);
    await evaluate('document.querySelector("[data-panel-action=close]").click()');
    await evaluate('document.querySelector("[data-hero=tab][data-value=actions]").click()');
    console.log('PASS Desktop pop-out with the full class catalog, Unarmed Strike info and five coin controls');
    await evaluate('document.querySelector("[data-hero=shortRest]").click()');
    await wait(()=>evaluate('!!document.querySelector(".rest-review [data-face]")'),'bundled rest dialog');
    assert.equal(await evaluate('document.querySelector(".rest-review [data-face]").options.length'),11);
    await evaluate('document.querySelector(".rest-review").close()');
    await evaluate('document.querySelector("[data-hero=theme]").click()');
    await page.locator('.dark-sheet').waitFor({state:'detached'});
  });
  if (await page.locator('#modal').isVisible()) await page.locator('#modal [data-hero=close]').click();
  await card.waitFor();
  console.log('PASS Native sheet window, dark mode, custom spell, class and spell selection, leveling, rest and live DM updates');
}
async function run(){
  child=start();
  await wait(()=>fetch(origin+'/json/version').then(r=>r.ok).catch(()=>false),'test WebView');
  browser=await chromium.connectOverCDP(origin,{timeout:10000});
  const page=await wait(()=>browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().startsWith('http://127.0.0.1:')),'local window');
  page.setDefaultTimeout(9500);
  page.on('pageerror',err=>console.error('Page error',err.message));
  page.on('response',res=>{if(res.status()>=400)console.error('HTTP',res.status(),new URL(res.url()).pathname);});
  await page.locator('body[data-desktop] div.atlas').waitFor();
  assert.equal((await fetch(new URL('/api/state',page.url()))).status,403);
  return page;
}
async function stop() {
  if(browser) await browser.close().catch(()=>{});
  if(child && child.exitCode==null) {
    execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','(Get-Process -Id '+child.pid+').CloseMainWindow()'],{windowsHide:true});
    try { await wait(()=>child.exitCode!==null, 'window close',70); }
    finally { if(child.exitCode===null)child.kill(); }
  }
  child=null;browser=null;
}
try{
  const page=await run();
  assert.equal(await page.locator('.pin').count(),8);
  assert.equal(await page.locator('aside [data-id=assistant]').count(),0);
  await page.locator('header [data-do=dice]').click();
  await page.locator('#dice-tray [data-do=die][data-id="20"]').click();
  await page.locator('#dice-tray .roll strong').waitFor();
  assert(await page.locator('#dice-tray canvas').evaluate(c=>c.width>160 && c.height>150));
  await page.locator('#dice-tray [data-do=close]').click();
  console.log('PASS Bundled dice tray opens and rolls with AI disabled');
  await page.locator('aside [data-do=beyond]').click();
  await page.locator('#modal [name=beyond]').waitFor();
  await page.locator('.sheet-jumps button').filter({hasText:'Gear'}).click();
  await page.locator('#modal [name="detail.coins.gp"]').waitFor();
  await page.locator('#modal .modal-head [data-do=close]').click();
  await checkSheet(page);
  await page.locator('aside [data-id=atlas]').click();
  await page.locator('#page div.atlas').waitFor();
  console.log('PASS Bundled character import shortcut and editable inventory');
  console.log('PASS Native startup, isolated profile and private server');
  const second=start();
  assert.equal((await once(second,'exit'))[0],0);
  const local=new URL(page.url()).origin;
  await page.evaluate(()=>location.hash='steam');
  await page.locator('dialog[open] .atlas-cover').waitFor();
  await page.locator('dialog button[type=submit]').click();
  await page.locator('.atlas.steam').waitFor();
  await page.locator('.pin[aria-label="Kana"]').click();
  assert.equal(await page.locator('#site-floor option').count(),95);
  await page.locator('[data-do=enterSite]').click();
  await page.locator('#floor-id').waitFor();
  await page.locator('header [data-do=nav][data-id=atlas]').click();
  await page.locator('.atlas.steam').waitFor();
  console.log('PASS Single instance, campaign creation, Kana and return to atlas');
  await page.locator('[data-do=player]').first().click();
  await page.locator('[data-do=table]').first().click();
  await checkPopup('player presentation',url=>url.startsWith(local+'/#table/'),async evaluate=>{
    await wait(()=>evaluate('!!document.querySelector(".uncharted")'),'player fog');
    assert.equal(await evaluate('document.querySelectorAll(".pin,.steam-door").length'),0);
  });
  await page.locator('[data-do=campaigns]').first().click();
  await page.locator('[data-do=nav][data-id=settings]:visible').last().click();
  await page.locator('[data-do=useLibrary]').waitFor();
  const updates=page.getByRole('region',{name:'App updates'});
  await updates.getByText(/Portable version.*\.msi/).waitFor();
  const version=JSON.parse(readFileSync(new URL('../desktop/package.json',import.meta.url),'utf8')).version;
  assert.equal(await updates.locator('[data-version]').textContent(),'Lorekeep '+version);
  assert.equal(await updates.locator('[data-update-controls] button,[data-update-controls] input').count(),0);
  console.log('PASS Portable update status shows the running version and installer guidance without update controls');
  const share=updates.getByRole('button',{name:'Copy download link'});
  const link='https://github.com/Lukeice12/Lorekeep-Downloads';
  // Keep the user's clipboard intact and exercise the manual fallback too.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
    writeText:async text=>{window.copiedDownload=text;},
  }}));
  try {
    await share.click();
    assert.equal(await page.evaluate(()=>window.copiedDownload),link);
    await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('denied');};});
    await share.click();
    const manual=page.locator('dialog[open] [name=downloadPage]');
    assert.equal(await manual.inputValue(),link);
    assert.equal(await manual.isEditable(),false);
    await page.keyboard.press('Escape');
    await manual.waitFor({state:'hidden'});
  } finally {await page.evaluate(()=>{delete navigator.clipboard;delete window.copiedDownload;});}
  console.log('PASS Sharing copies only the public download page and works without clipboard permission');
  await page.locator('[data-do=backup]').click();
  await page.locator('dialog[open]').getByText('Backup saved').waitFor();
  assert(readdirSync(join(folder,'data','backups')).some(s=>s.endsWith('.json')));
  console.log('PASS Player display hides DM information and backup is outside the install directory');
  await stop();
  await wait(()=>fetch(local+'/api/health').then(()=>false).catch(()=>true),'backend shutdown');
  // Simulate selecting an existing library on a disk with spaces in the path.
  const selected=join(folder,'existing library','campaigns.sqlite');
  renameSync(join(folder,'data'),join(folder,'existing library'));
  writeFileSync(join(folder,'library.txt'),selected);
  const reopened=await run();
  await reopened.locator('.atlas.steam').waitFor();
  await stop();
  assert(!existsSync(join(folder,'data','campaigns.sqlite')));
  const store=await openStore({file:selected});
  try {assert.equal(store.read().campaigns.length,2);} finally {store.close();}
  console.log('PASS Clean shutdown, existing library selection and saved campaigns after reopening');
} catch(err) {
  console.error(err.message);
  if(browser) console.error(await Promise.all(browser.contexts().flatMap(c=>c.pages()).map(async p=>[p.url().split('#')[0],(await p.locator('body').innerText({timeout:1000}).catch(()=>'-')).slice(-250)])));
  throw err;
} finally {
  await stop();
  await sleep(900);
  try { rmSync(folder,{recursive:true,force:true,maxRetries:10,retryDelay:300}); }
  catch {console.warn('A WebView cache file is still in use in the test profile.');}
}
