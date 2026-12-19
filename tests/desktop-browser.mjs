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
import { createFrontierByMouse, checkFrontierView } from './frontier-integration-flow.mjs';
import { core } from '../public/creator/catalog.mjs';
import { encounterPacks } from '../public/encounter-packs.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const folder=mkdtempSync(join(tmpdir(),'Lorekeep test '));
const program=resolve(process.argv[2]||join('dist',readFileSync('dist/latest.txt','utf8').trim(),'Lorekeep','Lorekeep.exe'));
assert(existsSync(program));
let origin,env;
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
const legacyName='Merit of the Watch';
const scene=encounterPacks.find(p=>p.id==='counterfeit-helm');
const snapshot=page=>page.evaluate(async()=>{
  const res=await fetch('/api/state',{cache:'no-store'});
  if(!res.ok)throw Error('The desktop host did not authorize this window.');
  return res.json();
});
const shot=async(page,key)=>{
  if(!process.env.SHEET_SHOTS)return;
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:join(process.env.SHEET_SHOTS,'desktop-dm-'+key+'.png')});
};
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
    if(data.error||data.result.exceptionDetails)
      throw Error(data.error?.message||data.result.exceptionDetails.exception?.description||'Popup evaluation failed');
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
async function checkCharacterFile(page){
  const before=await snapshot(page),original=before.campaigns[0].entries.find(e=>e.name==='Ellis Grey');
  await page.locator('#results [data-do=detail][data-id="'+original.id+'"]').click();
  await page.locator('#modal [data-hero=exportCharacter]').click();
  const file=page.locator('.hc-dialog[open]'),submit=file.locator('button[type=submit]');
  assert.equal(await file.locator('[name=notes]').isChecked(),false);
  await file.locator('[name=notes]').check();
  // Capture the real WebView2 download at the link click. Prevent its default
  // action so the desktop never prompts for a destination or uses Downloads.
  const output=await submit.evaluate(async button=>{
    const make=URL.createObjectURL;
    let download,blob,href;
    const intercept=event=>{
      if(!event.target.matches('a[download]'))return;
      event.preventDefault();
      download={name:event.target.download,local:event.target.href===href&&href.startsWith('blob:'+location.origin+'/')};
    };
    try{
      document.addEventListener('click',intercept,true);
      URL.createObjectURL=function(value){blob=value;href=make.call(URL,value);return href;};
      button.click();
      if(!download)throw Error('Missing local character download.');
      return {...download,text:await blob.text()};
    }finally{
      URL.createObjectURL=make;
      document.removeEventListener('click',intercept,true);
    }
  });
  assert.equal(output.local,true);assert.equal(output.name,'Lorekeep - Ellis Grey.lorekeep.json');
  const exported=JSON.parse(output.text).character;
  assert.equal(exported.details.backstory,'The last watch.');
  assert.equal(exported.id,undefined);
  assert(exported.details.spellbook.some(s=>s.name==='Torchlight'));
  await page.locator('#modal [data-hero=close]').click();
  const select=async()=>{
    await page.locator('[data-do=importCharacter]').click();
    assert(await submit.isDisabled());
    await file.locator('[type=file]').setInputFiles({name:output.name,mimeType:'application/json',buffer:Buffer.from(output.text)});
    await file.locator('[data-review] h3').filter({hasText:'Ellis Grey'}).waitFor();
    assert.match(await file.locator('[data-review]').textContent(),/Paladin 5.*Torchlight/s);
  };
  await select();
  await file.locator('.hc-foot [data-cancel]').click();
  assert.equal((await snapshot(page)).revision,before.revision);
  await select();await submit.click();
  await page.locator('#modal[open] .hs-name').filter({hasText:'Ellis Grey'}).waitFor();
  await page.locator('.sheet-attack:has-text("Torchlight") [data-id="1d20+3"]').waitFor();
  const rows=(await snapshot(page)).campaigns[0].entries;
  assert.equal(rows.length,before.campaigns[0].entries.length+1);
  assert.deepEqual(rows.find(e=>e.id===original.id),original);
  const copy=rows.find(e=>e.id!==original.id&&e.name===original.name);
  assert.equal(copy.visible,false);assert.equal(copy.resources.hp,original.maxHp);
  assert.deepEqual(copy.build,original.build);assert.equal(copy.details.backstory,original.details.backstory);
  await page.locator('#modal [data-hero=close]').click();
  console.log('PASS Native WebView2 character file, local Blob, file input, cancellation and new private PC with custom spell');
}
async function checkLegacy(page){
  const library=page.locator('dialog.lk-library[open]');
  const status=re=>library.locator('footer [role=status]').filter({hasText:re}).waitFor();
  const choose=(act,key)=>library.locator('[data-lib="'+act+'"]'+(key?'[data-key="'+key+'"]':'')).first().click();
  const state=async()=> (await snapshot(page)).campaigns[0];
  const pc=async()=> (await state()).entries.find(e=>e.name===legacyName);
  const slot=async()=> (await pc()).details.slots[2];
  const rev=(await snapshot(page)).revision;
  await page.locator('aside [data-do=rulesLibrary]').click();
  await status(/private/);
  assert.equal(await library.locator('[data-lib=tab][data-key=sheet]').count(),0);
  await choose('tab','inbox');
  await library.getByRole('button',{name:'For review',exact:true}).waitFor();
  await library.getByText(/Players can send individual saved entries here/).waitFor();
  await choose('tab','all');
  await choose('kind','Spell');
  await library.getByRole('searchbox').fill('Cure Wounds');
  const reference=library.locator('.lk-reader .lk-rule:not([aria-busy])').first();
  for(const [year,edition,amount] of [['24',/2024 · SRD 5\.2\.1/,/2d8/i],['14',/2014 · SRD 5\.1/,/1d8/i]]){
    await choose('row','spell:'+year+':Cure Wounds');
    await reference.waitFor();
    assert.match(await reference.innerText(),edition);
    assert.match(await reference.innerText(),amount);
    assert.match(await reference.innerText(),/CC BY 4\.0/);
  }
  await choose('save');await status(/Saved to your library/);
  await choose('tab','mine');await reference.waitFor();
  await shot(page,'legacy-library');
  await choose('tab','all');await choose('kind','Class');
  await library.getByRole('searchbox').fill('Cleric');
  await choose('row','class:14:Cleric');
  assert.match(await library.locator('[data-lib=use]').first().innerText(),/New character/);
  assert.equal((await snapshot(page)).revision,rev,'Library reads and bookmarks must not edit the campaign');
  await choose('use');
  const builder=page.locator('dialog.character-builder[open]:not(.lk-library)');
  const field=name=>builder.locator('[data-field="'+name+'"]').first();
  const step=name=>builder.locator('nav [data-value="'+name+'"]').click();
  await field('name').fill(legacyName);
  assert.equal(await field('edition:Cleric').inputValue(),'2014');
  const path=builder.locator('[data-panel="Cleric-Cleric Subclass-1"]');
  if(!await field('subclass:Cleric').isVisible())await path.locator('summary').click();
  await field('subclass:Cleric').selectOption('Life Domain');
  await field('level:Cleric').selectOption('5');
  await step('Equipment');
  await field('pick:kit.Cleric.armor').selectOption('Chain Mail');
  await field('pick:kit.Cleric.holy').selectOption('Emblem');
  await builder.locator('[data-cb=pack][data-value="class:0"]').click();
  await builder.locator('[data-cb=suggest]').first().click();
  await step('Review');
  assert.deepEqual(await builder.locator('.cb-issue.error').allTextContents(),[]);
  await builder.locator('.cb-bottom [data-cb=commit]').click();
  await page.locator('.hero-sheet .hs-name').filter({hasText:legacyName}).waitFor();
  const saved=await pc();
  assert.equal(saved.build.settings.rules,'2014');
  assert.equal(saved.build.classes[0].edition,2014);
  assert.equal(saved.build.classes[0].level,5);
  assert.equal(saved.build.classes[0].subclass,'Life Domain');
  assert.equal(saved.details.hitRecovery,'half');
  assert(saved.details.inventory.some(r=>r.meta?.catalog==='14-chain-mail'&&r.equipped));
  assert(saved.details.inventory.some(r=>r.meta?.catalog==='14-emblem'));
  console.log('PASS Native standalone rules library loads both SRDs, stores a private bookmark and creates a 2014 Life Cleric with legacy gear');
  await page.locator('.hero-sheet [data-hero=tab][data-value=spells]').click();
  const spell=page.locator('.hs-spell').filter({hasText:'Cure Wounds'}).first();
  assert.equal(await spell.locator('[data-do=sheetRoll]').first().getAttribute('data-id'),'1d8+7');
  await spell.locator('.hs-edit-name').click();
  const drawer=page.locator('.hero-drawer:not([hidden])');
  await drawer.locator('.lk-rule:not([aria-busy])').first().waitFor();
  assert.match(await drawer.innerText(),/2014 · SRD 5\.1/);
  assert.match(await drawer.innerText(),/2d8\+8 · Disciple of Life \+4 HP/);
  await drawer.locator('[data-panel-action=close]').first().click();
  await spell.locator('[data-hero=cast]').click();
  const cast=page.locator('dialog.hc-dialog[open]');
  assert.equal(await cast.locator('[data-cast-roll="1"]').innerText(),'1d8+7');
  assert.equal(await cast.locator('[data-cast-roll="2"]').innerText(),'2d8+8');
  assert.equal(await cast.locator('[data-cast-roll="3"]').innerText(),'3d8+9');
  assert.match(await cast.locator('[data-cast="2"]').innerText(),/3 \/ 3 available/);
  await shot(page,'legacy-cast');
  await cast.locator('[data-cast-roll="2"]').click();
  await cast.waitFor({state:'hidden'});
  await page.locator('#dice-tray .roll').first().waitFor();
  assert.equal(await page.locator('#dice-tray [name=formula]').inputValue(),'2d8+8');
  await page.locator('#dice-tray [data-do=close]').click();
  await wait(async()=> (await slot()).used===1,'level 2 spell slot spent');
  const campaignId=(await state()).id;
  const target=new URL(page.url()).origin+'/#sheet/'+encodeURIComponent(campaignId)+'/'+encodeURIComponent(saved.id);
  await page.locator('.hero-sheet [data-hero=pop]').click();
  await checkPopup('legacy cleric',url=>url===target,async evaluate=>{
    await wait(()=>evaluate('document.querySelector(".hs-name")?.innerText.includes("Cleric 5")'),'level five Cleric in pop-out');
    await evaluate('document.querySelector("[data-hero=library]").click()');
    await wait(()=>evaluate('document.querySelector(".lk-library [role=status]")?.textContent.includes("private")'),'host library in separate window');
    await evaluate('document.querySelector("[data-lib=tab][data-key=mine]").click()');
    await wait(()=>evaluate('document.querySelector(".lk-reader .lk-rule:not([aria-busy])")?.innerText.includes("2014 · SRD 5.1")'),'saved 2014 spell in pop-out');
    await evaluate('document.querySelector("[data-lib=close]").click()');
    await evaluate('document.querySelector("[data-hero=longRest]").click()');
    await wait(()=>evaluate('!!document.querySelector(".rest-review [type=submit]")'),'long rest preview');
    await evaluate('document.querySelector(".rest-review [type=submit]").click()');
    await wait(async()=> (await slot()).used===0,'long rest restores level 2 slot');
    await wait(()=>evaluate('!document.querySelector(".rest-review[open]")'),'long rest saved');
  });
  await wait(async()=>{
    const row=page.locator('.hs-spell').filter({hasText:'Cure Wounds'}).first();
    return await row.isVisible()&&await row.locator('[data-hero=cast]').isEnabled();
  },'main sheet ready after pop-out rest');
  await spell.locator('[data-hero=cast]').click();
  assert.match(await cast.locator('[data-cast="2"]').innerText(),/3 \/ 3 available/);
  await page.keyboard.press('Escape');
  await cast.waitFor({state:'hidden'});
  await page.locator('#modal [data-hero=close]').click();
  console.log('PASS Native legacy spell details, upcast dice, slot spending and pop-out long rest with a shared private library');
}
async function checkEncounters(page){
  const q=selector=>page.locator(selector);
  const initial=(await snapshot(page)).revision;
  await q('aside [data-id=bestiary]').click();
  await q('[data-ref-filter=edition]').selectOption('2024');
  await q('#ref-search').fill('adult red dragon');
  await q('[data-do=refView][data-id=srd24-adult-red-dragon]').click();
  const dragon=q('#modal[open]');
  assert.match(await dragon.innerText(),/SRD 5\.2\.1/);
  assert.match(await dragon.innerText(),/Fiery Rays/);
  await dragon.locator('[data-do=close]').first().click();
  await q('aside [data-do=nav][data-id=combat]').click();
  await q('[data-do=encounterPlan]').first().click();
  const planner=q('dialog.encounter-planner[open]');
  await planner.locator('[data-plan-mode=browse]').click();
  assert.equal(await planner.locator('[data-pack]').count(),encounterPacks.length);
  await planner.locator('[name=packQuery]').fill('wheelhouse');
  await planner.locator('[data-pack="'+scene.id+'"]').click();
  const preview=planner.locator('.scene-preview');
  assert((await preview.innerText()).includes(scene.twist));
  // The installed window only serves the combined stylesheet. A stray CSS
  // import used to leave this whole planner without any of its layout rules.
  assert.equal(await planner.locator('.plan-tabs').evaluate(el=>getComputedStyle(el).display),'grid');
  assert.equal(await preview.evaluate(el=>getComputedStyle(el).borderRadius),'11px');
  assert.equal(await planner.locator('.scene-results').evaluate(el=>getComputedStyle(el).overflowY),'auto');
  assert(await preview.evaluate(el=>el.clientWidth>200&&el.scrollWidth<=el.clientWidth+1));
  await shot(page,'encounter-pack');
  await planner.locator('[data-stage="'+scene.id+'"]').click();
  assert.match(await planner.locator('.encounter-roster').innerText(),/Clockwork Horror/);
  await planner.locator('[name=creature]').fill('wolf');
  await planner.locator('[name=edition]').selectOption('2014');
  await planner.locator('.encounter-choices [data-pick=wolf][data-delta="1"]').click();
  await planner.locator('[name=enemyInit]').fill('13');
  assert.equal((await snapshot(page)).revision,initial,'Previewing and staging a pack does not create campaign entries');
  await planner.locator('button[type=submit]').click();
  await planner.waitFor({state:'hidden'});
  const campaign=(await snapshot(page)).campaigns[0];
  const actors=campaign.combat.combatants;
  assert.equal(actors.length,3);
  assert(actors.every(a=>a.initiative===13));
  const copies=actors.map(a=>campaign.entries.find(e=>e.id===a.entryId));
  assert.deepEqual(copies.map(e=>e.name).sort(),['Clockwork Horror','Clockwork Horror 2','Wolf']);
  assert(copies.every(e=>e.type==='npc'&&!e.visible));
  await q('.battle-brief summary').click();
  const notes=await q('.battle-brief').innerText();
  for(const text of [scene.title,scene.hook,scene.field,scene.tactics,scene.twist])assert(notes.includes(text));
  console.log('PASS Native DM bestiary, styled encounter pack preview, 2014 roster addition, private actors and DM-only battle notes');
}
// Launch the actual packaged server on old, generated campaign data in a
// separate test library. This catches missing lazy imports in a Windows
// build and exercises the same startup path as the MSI update.
async function checkFrontier(){
  const file=join(folder,'new frontier','campaigns.sqlite');
  const library=await openStore({file});
  library.close();
  writeFileSync(join(folder,'library.txt'),file);
  const page=await run();
  const c=await createFrontierByMouse(page);
  await page.locator('[data-do=frontierView][data-id=political]').click();
  assert.equal(await page.locator('.frontier-name .royal-seal').count(),10);
  await shot(page,'long-divide');
  await page.locator('[data-do=frontierEdit]').click();
  const draft=page.locator('dialog[open] .frontier-draft');
  await draft.locator('img').evaluate(img=>img.decode());
  await draft.locator('[data-node="rosemere"]').press('ArrowRight');
  await page.locator('dialog[open] [type=submit]').click();
  await draft.waitFor({state:'hidden'});
  await stop();
  const reopened=await run();
  await checkFrontierView(reopened,c.map);
  const saved=(await snapshot(reopened)).campaigns.find(row=>row.id===c.id);
  assert.deepEqual(saved.frontierSurvey,{rosemere:[1211,487]});
  await reopened.locator('[data-do=frontierView][data-id=political]').click();
  await reopened.locator('.frontier-name[data-id=rosemere]').click();
  await reopened.getByRole('heading',{name:'Rosemere',exact:true}).waitFor();
  await stop();
  console.log('PASS Windows Long Divide campaign creation, ten territories, border editor, restart and kingdom details');
}

async function checkSteamUpgrade(){
  const {steamCampaign,buildSteamMap}=await import('../public/steam-atlas.mjs');
  const previous=steamCampaign();
  const old=slug=>{
    const location=previous.entries.find(e=>e.atlasKey==='steam-'+slug);
    return buildSteamMap(slug,location,location.atlasKey,{decorate:false});
  };
  previous.interiors=['kana','sky-tower','leinum','zenopolitan','great-scar','graindonedain','holy-city','purlpurn'].map(old);
  const city=previous.interiors.find(b=>b.atlasTemplate==='steam-holy-city');
  const first=city.floors[0];
  const item=first.objects.find(o=>o.kind==='prop'&&!o.toFloor);
  item.name='Personal test detail';
  const file=join(folder,'original steam','campaigns.sqlite');
  const legacy=await openStore({file,seed:()=>previous});
  try { assert.equal(legacy.revision(),1); } finally {legacy.close();}
  writeFileSync(join(folder,'library.txt'),file);
  const page=await run();
  await page.locator('.atlas.steam').waitFor();
  const current=await snapshot(page);
  assert.equal(current.campaigns[0].id,previous.id);
  assert.equal(current.revision,2);
  const maps=current.campaigns[0].interiors;
  assert.equal(maps.length,8);
  assert(maps.every(b=>b.steamDecor===1));
  const levels=maps.flatMap(p=>p.floors);
  assert.equal(levels.length,194);
  assert(levels.every(f=>f.objects.some(o=>o.light?.radius)));
  const street=levels.find(f=>f.id===first.id);
  assert.equal(street.objects.find(o=>o.id===item.id).name,item.name);
  assert.deepEqual(street.exploration,first.exploration);
  await page.locator('.pin[aria-label="The Holy City"]').click();
  await page.locator('[data-do=enterSite]').click();
  const canvas=page.locator('.stage canvas[tabindex]');
  await canvas.waitFor();
  await wait(()=>canvas.evaluate(el=>{
    const g=el.getContext('2d'),w=Math.floor(el.width*.45),h=Math.floor(el.height*.36);
    if(w<100||h<80)return false;
    const {data}=g.getImageData((el.width-w)/2,(el.height-h)/2,w,h);
    let sum=0;
    for(let i=0;i<data.length;i+=40)sum+=data[i]*.21+data[i+1]*.72+data[i+2]*.07;
    return sum/Math.ceil(data.length/40)>90;
  }),'unshaded daytime map');
  await shot(page,'steam-upgrade');
  assert.equal(await page.locator('[data-w=endFogPreview]').count(),0);
  await page.locator('header [data-do=nav][data-id=atlas]').click();
  await page.locator('.atlas.steam').waitFor();
  await page.locator('[data-do=campaigns]').first().click();
  await page.locator('[data-do=nav][data-id=settings]:visible').last().click();
  await page.locator('[data-do=checkpoints]').first().click();
  await page.getByText('Before Age of Steam redecoration',{exact:true}).waitFor();
  await stop();
  console.log('PASS Windows save upgrade, 194 floors, DM changes, White Clay Quay daylight and recovery checkpoint');
}

async function run(){
  // An old WebView process can answer /json/version for an instant while
  // shutting down. Each restart needs its own isolated test endpoint.
  const allocated=createServer().listen(0,'127.0.0.1');
  await once(allocated,'listening');
  const debugPort=allocated.address().port;
  await new Promise(r=>allocated.close(r));
  origin='http://127.0.0.1:'+debugPort;
  // Keep the disposable host rendering when a pop-out or another window
  // covers it during an optional screenshot run.
  const capture=process.env.SHEET_SHOTS?
    ' --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=CalculateNativeWinOcclusion':'';
  env={...process.env,LOREKEEP_HOME:folder,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port='+debugPort+capture};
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
  await checkCharacterFile(page);
  await checkLegacy(page);
  await checkEncounters(page);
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
  await page.locator('[data-w=decor]').click();
  const library=page.locator('dialog.decor-window[open]');
  await library.locator('select[name=culture]').selectOption('elven');
  await library.locator('[data-dc=view][data-key=culture-elven-table]').click();
  const preview=library.locator('.dc-board img');
  await preview.evaluate(img=>img.decode());
  assert(await preview.evaluate(img=>img.naturalWidth>100));
  assert.equal(await library.locator('.dc-cards article[data-item^="culture-elven-"]').count(),16);
  await shot(page,'decoration-browser');
  await page.keyboard.press('Escape');
  await page.locator('[data-w=arrange]').click();
  const studio=page.locator('dialog.decor-studio[open]');
  await studio.locator('[data-layout=shop-blacksmith]').click();
  assert((await studio.locator('[data-layout]').count())>=316);
  assert(await studio.locator('canvas').evaluate(c=>c.clientWidth>200));
  await shot(page,'furnishing-studio');
  await page.keyboard.press('Escape');
  console.log('PASS Native decoration library and studio, elven artwork decoded, workshop preview loaded');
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
  try {
    const {campaigns}=store.read();
    assert.equal(campaigns.length,2);
    const hero=campaigns[0].entries.find(e=>e.name===legacyName);
    assert.equal(hero.build.classes[0].edition,2014);
    assert.equal(hero.details.slots[2].used,0);
    assert.equal(campaigns[0].combat.combatants.length,3);
    assert.deepEqual(store.shelves.read(JSON.stringify(['host'])).entries,[{link:'spell:14:Cure Wounds'}]);
  } finally {store.close();}
  console.log('PASS Clean shutdown, existing library selection and saved campaigns after reopening');
  await checkSteamUpgrade();
  await checkFrontier();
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
