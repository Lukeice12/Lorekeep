// Two real desktop processes with separate, disposable libraries and profiles.
// Only the two synthetic processes get developer endpoints, on loopback.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { openStore } from '../lib/state.mjs';
import { seedTable } from './table-fixture.mjs';
import { parseJoin } from '../public/table-code.mjs';
import { addFrontier } from '../public/frontier.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const online=process.argv.includes('--online');
const program=resolve(process.argv.slice(2).find(a=>a!=='--online')||join('dist',readFileSync('dist/latest.txt','utf8').trim(),'Lorekeep','Lorekeep.exe'));
if (online) delete process.env.JOIN_SHOTS;
if (process.env.JOIN_SHOTS) mkdirSync('.test-output',{recursive:true});
const profiles=[],errors=[];
const wait=async(test,label,cycles=160)=>{
  for(let n=0;n<cycles;n++) {const result=await test();if(result)return result;await sleep(100);}
  throw Error('Timed out waiting for '+label);
};
async function start(dm,app={}) {
  if (!app.home) {
    app.home=mkdtempSync(join(tmpdir(),dm?'Lorekeep join host ':'Lorekeep join guest '));
    profiles.push(app);
  }
  const {home}=app;
  if(dm) {
    const seed=()=>{
      const campaign=seedTable();
      if (!online) addFrontier(campaign);
      if(!online)campaign.interiors[0].floors[0].objects.push(
        {id:'postbox',kind:'prop',asset:'culture-elven-chest',x:13,y:5.5,w:1,h:.84,angle:0,
          note:'PRIVATE INK',interaction:{kind:'read',approval:false,title:'The post',text:'Ferry leaves at sunset.'}},
        {id:'lamp',kind:'prop',asset:'glow-empire',x:12,y:4,w:1.5,h:1.5,angle:0},
        {id:'mortar',kind:'prop',asset:'home-mortar',x:11,y:5.4,w:.34,h:.32,angle:0},
        {id:'flame',kind:'prop',asset:'fx-flame',x:9,y:5,w:2,h:2,angle:0});
      if(!online) Object.assign(campaign.entries.find(e=>e.id==='b'),{
        species:'Dwarf',classLevel:'Fighter 3',ac:14,passive:12,initiativeBonus:2,speed:'30 ft.',
        scores:[16,14,13,9,12,10],proficiency:2,face:2,details:{}
      });
      return campaign;
    };
    const store=await openStore({file:join(home,'data','campaigns.sqlite'),seed});
    store.close();
  }
  const port=createServer().listen(0,'127.0.0.1');
  await once(port,'listening');
  const debug=port.address().port;
  await new Promise(resolve=>port.close(resolve));
  app.tools='http://127.0.0.1:'+debug;
  // Three test windows can cover the host completely while a player waits for
  // approval. Keep the two disposable renderers producing frames for captures.
  const capture=process.env.JOIN_SHOTS?
    ' --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=CalculateNativeWinOcclusion':'';
  app.proc=spawn(program,[],{windowsHide:true,stdio:'ignore',env:{...process.env,LOREKEEP_HOME:home,LOREKEEP_GUEST_PORT:'0',
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port='+debug+capture}});
  await wait(()=>fetch(app.tools+'/json/version').then(r=>r.ok).catch(()=>false),'temporary profile');
  app.browser=await chromium.connectOverCDP(app.tools,{timeout:10000});
  app.page=await wait(()=>app.browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().startsWith('http://127.0.0.1:')),'local window');
  app.page.setDefaultTimeout(10500);
  app.page.on('pageerror',err=>errors.push(err.message));
  await app.page.locator('body[data-desktop] aside [data-do=joinGame]').waitFor();
  app.privateOrigin=new URL(app.page.url()).origin;
  app.targets=()=>fetch(app.tools+'/json/list').then(r=>r.json());
  return app;
}
async function stop(app,keepProfile=false) {
  if(app.browser) await app.browser.close().catch(()=>{});
  if(app.proc && app.proc.exitCode==null) {
    try {
      execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','(Get-Process -Id '+app.proc.pid+').CloseMainWindow()'],{windowsHide:true,stdio:'ignore'});
      await wait(()=>app.proc.exitCode!==null,'closing temporary app',70);
    } catch { if(app.proc.exitCode===null)app.proc.kill(); }
  }
  await sleep(600);
  if(keepProfile) return;
  // WebView2 can finish writing its cache after the main process exits.
  // Retry the whole disposable profile if a nested directory reappears.
  for(let n=0;n<8;n++) {
    try {rmSync(app.home,{recursive:true,force:true,maxRetries:2,retryDelay:120});return;}
    catch {await sleep(950);}
  }
  console.warn('A test profile is still in use.');
}
async function attach(app,match) {
  const target=await wait(async()=>(await app.targets()).find(t=>match(t.url)),'native guest window');
  const socket=new WebSocket(target.webSocketDebuggerUrl);
  await once(socket,'open');
  const inflight=new Map();
  let next=0;
  socket.onmessage=({data})=>{
    const packet=JSON.parse(data);
    if(packet.id) inflight.get(packet.id)?.(packet);
    if(packet.method==='Runtime.exceptionThrown') errors.push(packet.params.exceptionDetails.exception?.description||'Guest JS error');
  };
  async function send(method,params={}) {
    const id=++next;
    const packet=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('No reply to '+method)),5200);
      inflight.set(id,p=>{clearTimeout(timer);inflight.delete(id);resolve(p);});
      socket.send(JSON.stringify({id,method,params}));
    });
    if(packet.error) throw Error(packet.error.message);
    return packet.result;
  }
  await send('Runtime.enable');
  async function run(expression) {
    const output=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if(output.exceptionDetails)throw Error(output.exceptionDetails.exception?.description||'Guest evaluation failed');
    return output.result.value;
  }
  const click=selector=>run('document.querySelector('+JSON.stringify(selector)+').click()');
  async function until(expression,label) {
    try {return await wait(()=>run(expression).catch(()=>false),label,online?600:160);}
    catch(e) {
      if(!online)console.error(label,await run('document.body.innerText.slice(0,350)').catch(()=>''),errors);
      throw e;
    }
  }
  const visible=selector=>until('!!document.querySelector('+JSON.stringify(selector)+')?.getClientRects().length',selector);
  const closed=async()=>{
    await wait(async()=>!(await app.targets()).some(t=>t.id===target.id),'guest window closed');
    socket.close();
  };
  return {run,send,click,visible,until,closed,
    async close(){await fetch(app.tools+'/json/close/'+target.id);await closed();},
    async screenshot(label){
      if(process.env.JOIN_SHOTS) writeFileSync('.test-output/join-'+label+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    }};
}
const shot=(p,label)=>process.env.JOIN_SHOTS?p.screenshot({path:'.test-output/join-'+label+'.png'}):null;

// Inspect the assets the packaged player window actually used. This runs
// inside WebView2, so every read goes through TableWindow's route checks.
async function playerAssets(table) {
  const report=await table.run(`(async()=>{
    await document.fonts.ready;
    const resources=performance.getEntriesByType('resource').map(e=>new URL(e.name));
    const paths=[...new Set(resources.filter(u=>u.origin===location.origin &&
      /^\\/(?:guest|desktop|fonts|art)\\//.test(u.pathname)).map(u=>u.pathname))];
    return {
      foreign:resources.filter(u=>/^https?:$/.test(u.protocol)&&u.origin!==location.origin).length,
      paths:await Promise.all(paths.map(async path=>{
        const reply=await fetch(path,{cache:'no-store'});
        const type=reply.headers.get('content-type');
        const size=Number(reply.headers.get('content-length')) || (await reply.arrayBuffer()).byteLength;
        return {path,status:reply.status,type,size};
      }))
    };
  })()`);
  assert.equal(report.foreign,0);
  const files=report.paths.map(row=>row.path);
  assert(files.some(p=>/^\/guest\/guest-[\w-]{8}\.mjs$/.test(p)),'Packaged guest entry');
  assert(files.filter(p=>/^\/guest\/part-[\w-]{8}\.mjs$/.test(p)).length>=3,'Lazy guest chunks');
  assert(files.some(p=>/^\/desktop\/style-[0-9a-f]{16}\.css$/.test(p)),'Compiled desktop stylesheet');
  assert(files.some(p=>p.startsWith('/fonts/')),'Installed fonts');
  for(const {path,status,type,size} of report.paths) {
    assert.equal(status,200,path);
    assert(size>0,path);
    if(path.endsWith('.mjs')) {
      assert.match(path,/^\/guest\/(guest|part)-[\w-]{8}\.mjs$/);
      assert.match(type,/javascript/);
    } else if(path.endsWith('.css')) assert.match(type,/text\/css/);
    else if(path.endsWith('.woff2')) assert.match(type,/font\/woff2/);
    else {
      assert.match(path,/^\/art\/(people|floors|keep|monsters|kin|animals|wonders|homestead|lineages|prop-sheet|decor-\d{1,2}|scenes)\.png$/);
      assert.match(type,/image\/png/);
    }
  }
  const blocked=await table.run(`Promise.all(['/art/reaches-cover.png','/art/steam-world.png','/art/frontier.png','/art/frontier-6.png','/art/frontier-10.png','/bestiary.mjs',
    '/guest/unavailable.mjs','/api/state'].map(async path=>(await fetch(path)).status))`);
  assert.deepEqual(blocked,[403,403,403,403,403,403,403,403]);
  const leaked=await table.run(`(async()=>{
    const matches=/Secret Ruler|PRIVATE LORE|GM ONLY|SECRET CURSE|PRIVATE ALIAS|PRIVATE FIRE|SECRET AMULET|COVERED BOX/;
    const snapshots=await Promise.all(['/api/table','/api/sheet/mine'].map(async path=>{
      const response=await fetch(path);if(!response.ok)throw Error('Missing seat projection');
      return response.text();
    }));
    return [document.body.innerText,...snapshots].some(text=>matches.test(text));
  })()`);
  assert.equal(leaked,false,'Private DM or other-seat data in a player projection');
  console.log('PASS Packaged guest assets and local-only reads, '+files.length+' installed files, DM-only routes blocked');
}

async function localSheetJourney(dm,table) {
  const library='dialog.lk-library[open]';
  const book=(op,value)=>library+' [data-lib="'+op+'"]'+(value==null?'':'[data-key="'+value+'"]');
  const click=async selector=>{await table.visible(selector);await table.click(selector);};
  const change=async(selector,value,event='input')=>{
    await table.visible(selector);
    await table.run(`(()=>{
      const el=document.querySelector(${JSON.stringify(selector)});
      el.value=${JSON.stringify(value)};
      el.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));
    })()`);
  };
  const has=(selector,text)=>table.until(
    'document.querySelector('+JSON.stringify(selector)+')?.innerText.includes('+JSON.stringify(text)+')',text);
  const ready=()=>table.visible('.hero-stage:not([aria-busy]) .hero-sheet');
  const owner=()=>dm.evaluate(async()=>(await (await fetch('/api/state')).json()).campaigns[0].entries.find(e=>e.id==='b'));
  const sheetLibrary=async()=>{
    await click('[data-hero=library]');
    await has(library+' [role=status]','private');
  };
  await table.run('performance.setResourceTimingBufferSize(1600)');
  await dm.locator('aside [data-do=nav][data-id=character]').click();
  await dm.locator('[data-do=detail][data-id=b]').first().click();
  await dm.locator('.hero-stage:not([aria-busy]) .hero-sheet').waitFor();
  assert.match(await dm.locator('.hs-name').first().innerText(),/Oren/);
  await sheetLibrary();
  await click(book('kind','Spell'));
  await change(library+' [type=search]','Witch Bolt');
  await click(book('row','spell:14:Witch Bolt'));
  await has(library+' .lk-reader','30 feet');
  await click(book('row','spell:24:Witch Bolt'));
  await has(library+' .lk-reader','60 feet');
  await click(book('save'));
  await has(library+' [role=status]','Saved to your library');
  await click(book('tab','mine'));
  await has(library+' .lk-reader h2','Witch Bolt');
  assert.equal(await table.run('document.querySelectorAll("[data-lib=share],[data-lib=publish]").length'),0);
  await table.screenshot('rules-library');
  await click(book('close'));
  console.log('PASS Guest opened both rules editions and saved a private spell from the active sheet');

  await dm.locator('[data-hero=tab][data-value=inventory]').click();
  await click('[data-hero=tab][data-value=inventory]');
  await click('[data-hero=armory]');
  const catalog='dialog.cb-library[open]';
  const item='Ring of Protection';
  await change(catalog+' [data-search=item]',item);
  await has(catalog+' .cb-gear-entry',item);
  await click(catalog+' .cb-gear-entry [data-cb=addItem]');
  await has(catalog+' [data-gear-status]',item);
  await click('[data-gear-close]');
  await ready();
  await has('.hs-gear',item);
  const equipped=dm.locator('.hs-gear').filter({hasText:item}).first();
  await equipped.waitFor();
  const ring=async()=> (await owner()).details.inventory.find(r=>r.name===item);
  assert.equal((await ring()).equipped,false);
  assert.equal((await owner()).ac,14);
  await click('.hs-gear [data-value=equipped]');
  await wait(async()=>(await ring())?.equipped,'ring equipped on DM sheet');
  assert.equal((await owner()).ac,14);
  await ready();
  await click('.hs-gear [data-value=attuned]');
  await wait(async()=>(await ring())?.attuned,'ring attunement on DM sheet');
  await ready();
  await equipped.locator('[data-value=equipped]').filter({hasText:'Equipped'}).waitFor();
  await equipped.locator('[data-value=attuned]').filter({hasText:'Attuned'}).waitFor();
  assert.equal((await owner()).ac,15);
  await has('.hs-shield','15');
  await dm.locator('.hs-shield').filter({hasText:'15'}).waitFor();
  await table.screenshot('gear-equipped');
  assert.equal((await owner()).resources.hp,16);
  console.log('PASS Magic ring granted and equipped, AC 14 to 15 only after attunement on both active sheets');

  await click('[data-hero=style]');
  await change('.look-chooser [data-ensemble]','39','change');
  await click('.look-chooser [data-style-tab=dice]');
  await table.visible('.look-chooser canvas[data-finish="39"]');
  await table.until('document.querySelector(".look-chooser img[data-finish=\\\"39\\\"]")?.naturalWidth>0','rendered die sample');
  await table.screenshot('style-preview');
  await click('dialog.look-chooser[open] [type=submit]');
  const applied='.hero-sheet[data-palette="39"][data-backdrop="39"][data-dice-finish="39"] .hs-face .look-ring';
  await table.visible(applied);
  await dm.locator(applied).waitFor();
  assert.deepEqual((await owner()).details.cosmetics,{palette:39,frame:39,backdrop:39,dice:39});
  await shot(dm,'style-synced');
  await click('[data-hero=dice]');
  await table.visible('#dice-tray [aria-label="Dice finish"]');
  assert.equal(await table.run('document.querySelector("#dice-tray select").value'),'39');
  await click('#dice-tray [data-do=die][data-id="20"]');
  await table.visible('#dice-tray .tray-score strong');
  await table.screenshot('style-dice');
  await click('[aria-label="Close dice tray"]');
  console.log('PASS Eclipse set reached the DM and the player dice tray in the installed app');

  await sheetLibrary();
  await dm.locator('[data-hero=library]').click();
  const hostBook=dm.locator(library);
  const dmClick=(op,value)=>dm.locator(book(op,value)).first().click();
  await hostBook.locator('[role=status]').filter({hasText:'private'}).waitFor();
  await dmClick('tab','mine');
  assert.equal(await hostBook.locator('[data-lib=row]').count(),0);
  await dmClick('tab','all');
  await dmClick('kind','Spell');
  await hostBook.getByRole('searchbox').fill('Cure Wounds');
  await dmClick('row','spell:24:Cure Wounds');
  await hostBook.locator('.lk-reader .lk-rule:not([aria-busy])').waitFor();
  await dmClick('share');await dmClick('publish');
  await hostBook.locator('[role=status]').filter({hasText:'Shared at this table'}).waitFor();
  await click(book('reload'));
  await click(book('tab','table'));
  await has(library+' .lk-reader h2','Cure Wounds');
  await table.visible(library+' .lk-reader .lk-rule:not([aria-busy])');
  await table.screenshot('shared-rule');
  await playerAssets(table);
  await click(book('close'));
  await dmClick('close');
  await dm.locator('#modal [data-hero=close]').click();
  await dm.locator('aside [data-do=nav][data-id=players]').click();
  await dm.locator('[data-room=member]').filter({hasText:'Finch'}).waitFor();
  console.log('PASS DM shared a rule into the guest Rules library without accessing private saved choices');
}
try {
  const host=await start(true),friend=await start(false);
  const dm=host.page;
  let player=friend.page;
  const navTogether=p=>p.locator('aside [data-do=nav][data-id=players]');
  const room=name=>dm.locator('[data-room="'+name+'"]');
  const sidebar=p=>p.locator('aside [data-do=joinGame]');
  const submit=p=>p.locator('dialog[open] [type=submit]');
  let game=player.locator('dialog.join-game[open]'),entered=game.locator('[name=joinInput]');
  const localCampaign=await player.evaluate(async()=>(await (await fetch('/api/state')).json()).campaigns[0].name);
  assert.notEqual(localCampaign,'East wind');
  await navTogether(dm).click();
  await dm.locator('[name=address]').selectOption('127.0.0.1');
  const scenes=dm.locator('[name=scene]');
  await scenes.selectOption(await scenes.locator('option').filter({hasText:'Inn · Hall'}).first().getAttribute('value'));
  await room(online?'online':'submit').click();
  await dm.locator('[data-group-code]').waitFor({timeout:online?52000:10000});
  const code=await dm.locator('[data-group-code]').textContent();
  const {origin}=parseJoin(code);
  if(!online) {
    await dm.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedCode=text;}}}));
    try {
      await room('copyCode').click();
      assert.equal(await dm.evaluate(()=>window.copiedCode),code);
    } finally {await dm.evaluate(()=>{delete navigator.clipboard;delete window.copiedCode;});}
  }
  if(online){
    assert(origin.endsWith('.trycloudflare.com') && origin.startsWith('https://'));
    console.log('A fresh temporary host is ready. Joining immediately through the app.');
  }
  const main=url=>url===origin+'/';
  assert(![friend.privateOrigin,host.privateOrigin].includes(origin));
  await shot(dm,'host');
  await sidebar(player).click();
  await entered.fill('wrong');
  await game.locator('[name=joinName]').fill('Finch');
  await submit(player).click();
  await game.getByRole('alert').waitFor();
  assert.equal((await friend.targets()).filter(t=>main(t.url)).length,0);
  await entered.fill(code);
  assert.equal(await game.getByRole('alert').count(),0);
  await shot(player,'dialog');
  await submit(player).click();
  let table=await attach(friend,main);
  await table.visible('.app-match');
  if(online)console.log('PASS In-app join reached the new HTTPS table without pre-warming its address');
  const digits=await table.run('document.querySelector(".app-match").textContent');
  assert.match(digits,/^[0-9]{4}$/);
  assert(!(await table.run('document.body.innerText')).includes('East wind'));
  await table.screenshot('waiting');
  await room('review').waitFor();
  assert.equal(await dm.locator('.lobby-request code').textContent(),digits);
  await shot(dm,'queue');
  await room('review').click();
  if (!online) {
    await dm.locator('dialog [name=role]').selectOption('dm');
    const trust=dm.locator('dialog [name=trusted]');
    await trust.waitFor();
    assert.equal(await trust.evaluate(box=>box.required && !box.form.checkValidity()),true);
    await dm.locator('dialog [name=role]').selectOption('player');
    assert.equal(await trust.isVisible(),false);
  }
  await dm.locator('dialog [name=characterId]').selectOption('b');
  await shot(dm,'review');
  await submit(dm).click();
  await table.visible('#table-map canvas[tabindex]');
  assert.equal(await table.run('document.body.dataset.guest'),'player');
  assert.equal(await table.run('location.hash'),'');
  assert.equal(await table.run('document.querySelectorAll(".npc-roster,[data-do=joinGame],#app-updates").length'),0);
  assert.doesNotMatch(await table.run('document.body.innerText'),/Secret Ruler|PRIVATE LORE|GM ONLY/);
  assert.equal(await table.run('fetch("/api/state").then(r=>r.status)'),403);
  assert.equal(await table.run('fetch("/api/backup").then(r=>r.status)'),403);
  assert.equal(await table.run('fetch("/__lorekeep/start").then(r=>r.text())'),'{}');
  await table.screenshot('map');
  if(!online){
    await table.until("performance.getEntriesByType('resource').some(e=>e.name.includes('/art/decor-'))",'decoration textures');
    assert.equal(await table.run("fetch('/api/table').then(r=>r.text()).then(s=>/PRIVATE INK|Ferry leaves/.test(s))"),false);
    const pt=await table.run(`(()=>{
      const c=document.querySelector('#table-map canvas[tabindex]'),b=c.getBoundingClientRect();
      const p=c.getContext('2d').getTransform().transformPoint(new DOMPoint(13,5.5));
      return {x:b.x+p.x*b.width/c.width,y:b.y+p.y*b.height/c.height};
    })()`);
    for(const type of ['mousePressed','mouseReleased'])await table.send('Input.dispatchMouseEvent',{...pt,type,button:'left',clickCount:1});
    await table.visible('dialog[open] [type=submit]');
    await table.click('dialog[open] [type=submit]');
    await table.until("document.querySelector('dialog[open]')?.innerText.includes('Ferry leaves at sunset.')",'private letter receipt');
    assert.equal(await table.run("document.body.innerText.includes('PRIVATE INK')"),false);
    await table.screenshot('read-in-app');
    await table.click('dialog[open] [data-do=close]');
    console.log('PASS Native decoration textures and object interaction, note stayed private');
  }
  console.log('PASS Two independent desktop apps, invalid input, group code, matching number, host approval, shared map and no private access');
  await table.click('.guest-nav [data-id=sheet]');
  await table.visible('.hero-sheet [data-hero=pop]');
  assert((await table.run('document.querySelector(".hs-name").innerText')).includes('Oren'));
  await table.screenshot('sheet');
  await table.click('.hero-sheet [data-hero=pop]');
  const sheet=await attach(friend,url=>url===origin+'/#my-sheet/b');
  await sheet.visible('.hero-sheet');
  assert((await sheet.run('document.querySelector(".hs-name").innerText')).includes('Oren'));
  await sheet.run('document.querySelector("[data-hp-input=amount]").value="4"');
  await sheet.click('[data-hero=damage]');
  await table.until('document.querySelector("[data-hp-input=hp]")?.value==="16"','sheet window and guest updates');
  await wait(()=>dm.evaluate(async()=>(await (await fetch('/api/state')).json()).campaigns[0].entries.find(e=>e.id==='b').resources?.hp===16),'live HP on host');
  await sheet.close();
  console.log('PASS HP edits from the native character pop-out reach both guest and host');
  if(!online) await localSheetJourney(dm,table);
  await table.close();
  if (!online) {
    await stop(friend,true);
    await start(false,friend);
    player=friend.page;
    game=player.locator('dialog.join-game[open]');
    entered=game.locator('[name=joinInput]');
  }
  await sidebar(player).click();
  await game.locator('[data-rejoin]').click();
  table=await attach(friend,main);
  await table.visible('#table-map canvas[tabindex]');
  assert.equal(await table.run('document.body.dataset.guest'),'player');
  assert(!(await player.evaluate(()=>JSON.stringify(localStorage))).includes(parseJoin(code).pin));
  assert.equal(await player.evaluate(async()=>(await (await fetch('/api/state')).json()).campaigns[0].name),localCampaign);
  if(!online) {
    await table.click('.guest-nav [data-id=sheet]');
    await table.visible('.hero-sheet[data-palette="39"][data-dice-finish="39"]');
    await table.click('[data-hero=tab][data-value=inventory]');
    await table.until(`['Ring of Protection','Equipped','Attuned'].every(word=>document.querySelector('.hs-gear')?.innerText.includes(word))`,'saved ring after guest restart');
    await table.until('document.querySelector(".hs-shield")?.innerText.includes("15")','restored effective armor class');
    await table.screenshot('restored-gear');
    console.log('PASS Appearance, gear and attunement survived a full restart of the guest app');
  }
  await room('member').filter({hasText:'Finch'}).click();
  await dm.locator('[data-do=roomRemove]').click();
  await submit(dm).click();
  await table.until('document.querySelector(".lobby-gate h1")?.textContent==="Session ended"','live revocation');
  assert.equal(await table.run('document.querySelectorAll(".hero-sheet, .guest-nav, #table-map").length'),0);
  await table.click('[data-return]');
  await table.closed();
  console.log('PASS Rejoin uses the guest session, local campaign stays separate and access removal clears the guest screen');
  if(!online) {
    console.log('PASS Guest session survives a full restart of the player app');
    await dm.locator('aside [data-do=nav][data-id=atlas]').click();
    await dm.reload();
    await navTogether(dm).waitFor();
    await sidebar(player).click();
    assert.equal(await game.locator('[data-rejoin]').count(),0);
    await entered.fill(code);
    await game.locator('[name=joinName]').fill('Second guest');
    await submit(player).click();
    table=await attach(friend,main);
    await table.visible('.app-match');
    await navTogether(dm).locator('.lobby-count').waitFor();
    await navTogether(dm).click();
    await room('decline').click();
    await table.until('document.querySelector(".lobby-gate h1")?.textContent==="Request declined"','declined request');
    await table.click('[data-return]');
    await table.closed();
    console.log('PASS Join requests reach the host outside Play together. Declining a request grants no seat.');
    await room('lockCode').click();
    await submit(dm).click();
    await dm.locator('[data-group-code]').waitFor({state:'detached'});
    await room('renewCode').click();
    const newCode=await dm.locator('[data-group-code]').textContent();
    assert.notEqual(newCode,code);
    for (const [join, valid] of [[code,false],[newCode.toLowerCase(),true]]) {
      await sidebar(player).click();
      await entered.fill(join);
      await game.locator('[name=joinName]').fill('No seat');
      await submit(player).click();
      table=await attach(friend,main);
      if (!valid) {
        await table.until('document.querySelector(".lobby-gate h1")?.textContent==="Check the join code"','old code rejected');
      } else {
        await table.visible('.app-match');
        await room('review').waitFor();
      }
      await table.click('[data-return]');
      await table.closed();
      await room('review').waitFor({state:'detached'});
      assert.equal(await room('member').count(),0);
    }
    console.log('PASS An old code is rejected and a canceled request leaves no seat');
    await room('invite').click();
    await dm.locator('dialog [name=name]').fill('Tern');
    await dm.locator('dialog [name=role]').selectOption('spectator');
    await submit(dm).click();
    const invite=await dm.locator('#invite-link').inputValue();
    await dm.keyboard.press('Escape');
    await navTogether(player).click();
    await player.locator('.hosting [data-do=joinGame]').click();
    await entered.fill(invite);
    assert(!(await game.locator('[name=joinName]').isVisible()));
    await submit(player).click();
    table=await attach(friend,main);
    await table.visible('.guest-nav');
    assert.equal(await table.run('document.body.dataset.guest'),'spectator');
    assert.equal(await table.run('document.querySelectorAll(".guest-nav [data-id=sheet],.hero-sheet").length'),0);
    assert.equal(await table.run('location.hash'),'');
    assert(!JSON.stringify(await player.evaluate(()=>localStorage)).includes(parseJoin(invite).token));
    assert(!(await table.run('performance.getEntriesByType("resource").map(r=>r.name).join(" ")')).includes(parseJoin(invite).token));
    await sidebar(player).click();
    await game.locator('[data-forget]').click();
    assert.equal(await game.locator('[data-rejoin]').count(),0);
    await player.keyboard.press('Escape');
    assert.equal(await player.evaluate(()=>localStorage.getItem('lorekeep.last-table')),null);
    assert.equal(await table.run('fetch("/api/session").then(r=>r.status)'),200);
    console.log('PASS Copy and rotate group codes and join a spectator seat by private link without exposing the token');
    const role=async name=>{
      await room('member').filter({hasText:'Tern'}).click();
      await dm.locator('dialog [name=role]').selectOption(name);
      if(name==='player') await dm.locator('dialog [name=remember]').check();
      await submit(dm).click();
    };
    await role('dm');
    await table.visible('aside [data-do=nav][data-id=builder]');
    assert.equal(await table.run('document.body.dataset.guest'),'dm');
    assert.equal(await table.run('document.querySelectorAll("aside [data-id=settings],[data-do=joinGame],#app-updates").length'),0);
    assert.equal(await table.run('fetch("/api/state").then(r=>r.status)'),200);
    await table.click('aside [data-do=nav][data-id=atlas]');
    await table.visible('[data-do=maps]');
    await table.click('[data-do=maps]');
    await table.visible('[data-do=map]:not([data-id=main])');
    await table.click('[data-do=map]:not([data-id=main])');
    await table.visible('.frontier .frontier-stop');
    assert.equal(await table.run('document.querySelectorAll(".frontier-site").length'),54);
    await table.click('[data-do=frontierView][data-id=political]');
    await table.visible('.frontier .frontier-name[data-id=rosemere]');
    assert.equal(await table.run('document.querySelector(".frontier .sheet img").decode().then(()=>document.querySelector(".frontier .sheet img").naturalWidth)'),1672);
    await table.click('[data-do=frontierEdit]');
    await table.visible('dialog.frontier-editor [data-node=wintermark]');
    await table.click('dialog.frontier-editor [data-do=close]');
    console.log('PASS Windows co-DM opens the Long Divide, the full painting and the boundary editor');
    await table.click('aside [data-do=nav][data-id=players]');
    await table.visible('[data-room=leave]');
    assert.equal(await table.run('document.querySelectorAll("[data-group-code],[data-room=invite],[data-room=review]").length'),0);
    await table.click('aside [data-do=nav][data-id=character]');
    await table.visible('#results [data-do=detail][data-id=a]');
    await table.click('#results [data-do=detail][data-id=a]');
    await table.visible('.hero-sheet [data-hero=pop]');
    await table.click('.hero-sheet [data-hero=pop]');
    const dmSheet=await attach(friend,url=>url.startsWith(origin+'/#sheet/') && url.endsWith('/a'));
    await dmSheet.visible('.hero-sheet');
    assert((await dmSheet.run('document.querySelector(".hs-name").innerText')).includes('Rowan'));
    await dmSheet.close();
    await role('player');
    await table.visible('.guest-nav [data-id=sheet]');
    await table.visible('.sheet-welcome');
    assert.equal(await table.run('fetch("/api/state").then(r=>r.status)'),403);
    assert.equal(await table.run('fetch("/art/frontier.png").then(r=>r.status)'),403);
    assert.equal(await table.run('document.querySelectorAll("aside [data-id=builder]").length'),0);
    assert.doesNotMatch(await table.run('document.body.innerText'),/Secret Ruler|PRIVATE LORE|GM ONLY/);
    await table.click('.sheet-welcome [data-do=edit]:last-child');
    await table.visible('dialog[open] [name=name]');
    await table.run('document.querySelector("dialog[open] [name=name]").value="Kite of the Reach"');
    await table.click('dialog[open] [type=submit]');
    await table.visible('.hero-sheet');
    const identity=()=>table.run(`(async()=>{
      const {id}=await (await fetch("/api/session")).json();
      const {sheet}=await (await fetch("/api/sheet/mine")).json();
      return {id,characterId:sheet.id};
    })()`);
    const oldSeat=await identity();
    assert(oldSeat.characterId);
    await table.click('[data-do=logout]');
    await table.until('document.querySelector(".lobby-gate h1")?.textContent==="Session ended"','sign out');
    await table.click('[data-return]');
    await table.closed();
    console.log('PASS Live co-DM promotion, native co-DM sheet, membership isolation, demotion, sheet import screen and sign out');
    await room('stop').click();
    await submit(dm).click();
    await dm.locator('[name=address]').selectOption('127.0.0.1');
    await room('submit').click();
    const freshCode=await dm.locator('[data-group-code]').textContent();
    const freshOrigin=parseJoin(freshCode).origin;
    await sidebar(player).click();
    await entered.fill(freshCode);
    await game.locator('[name=joinName]').fill('Tern returned');
    await submit(player).click();
    table=await attach(friend,url=>url===freshOrigin+'/');
    await table.visible('.app-match');
    await room('review').click();
    await dm.locator('dialog [name=seat]').selectOption(oldSeat.id);
    assert(await dm.locator('dialog [name=role]').isHidden());
    await submit(dm).click();
    await table.visible('.guest-nav [data-id=sheet]');
    await table.click('.guest-nav [data-id=sheet]');
    await table.visible('.hero-sheet');
    assert((await table.run('document.querySelector(".hs-name").innerText')).includes('Kite of the Reach'));
    const newSeat=await identity();
    assert.equal(newSeat.id,oldSeat.id);
    assert.equal(newSeat.characterId,oldSeat.characterId);
    assert.equal(await room('member').count(),1);
    assert.equal(await dm.evaluate(async()=>(await (await fetch('/api/state')).json()).campaigns[0].entries.filter(e=>e.name==='Kite of the Reach').length),1);
    await table.close();
    console.log('PASS Player adds a character in the app, then returns to the saved seat and same sheet after the host reopens');
  }
  assert.deepEqual(errors,[]);
  await room('stop').click();
  await submit(dm).click();
  await room('online').waitFor();
  if (online) console.log('PASS Online host closed, guest access and forwarding stopped');
} catch(error) {
  if(online) throw Error('Online test failed at '+(error.stack?.split('\n').filter(row=>row.includes('desktop-join.mjs')).map(row=>row.split('desktop-join.mjs').at(-1)).join(' ')||'setup')+'. Host details withheld.');
  for(const a of profiles)if(a.page) console.error('Test UI',await a.page.locator('body').innerText({timeout:800}).then(t=>t.slice(-300)).catch(()=>'-'));
  throw error;
} finally {
  for(const app of profiles.reverse())await stop(app);
}
