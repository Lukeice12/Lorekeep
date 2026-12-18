import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {blankDraft,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {palettes,frames,diceFinishes,backdrops} from '../public/sheet-style.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const {store,base}=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const click=(p,s)=>p.locator(s).first().click();
const tab=(p,t)=>click(p,'[data-hero=tab][data-value='+t+']');
const ready=p=>p.locator('.hero-stage:not([aria-busy]) .hero-sheet').waitFor();
const hero=()=>store.read().campaigns[0].entries[0];
async function page(width,height) {
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(7500);
  p.on('pageerror',err=>errors.push(err.message));
  return p;
}
async function shot(p,name){
  await p.evaluate(()=>document.fonts.ready);
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'styles-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.hs-content,.hc-dialog,.hc-body,.look-grid,.look-chooser,.look-controls,.look-live,.hs-mast,.hs-tools,.tray-header,#dice-tray,.hd-scroll,.hero-drawer'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>3).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const player=await page(1250,875),dm=await page(1470,910);
const guestAtlasRequests=[];
player.on('request',req=>{if(new URL(req.url()).pathname==='/art/reaches-cover.png')guestAtlasRequests.push(req.url());});
try {
  const state=store.read(),pc=state.campaigns[0].entries[0];
  const b=blankDraft();b.name='Marin';const c=addClass(b,'Druid',6);c.subclass='Circle of the Moon';suggest(b);
  Object.assign(pc,projectBuild(b),{playbook:{spells:'',supplies:'',features:''},face:4});
  pc.resources={hp:pc.maxHp};
  store.write(state);
  await fixture.start({scene:null,combat:false,discord:''});
  const who=await fixture.invite('Alice','a');
  await player.goto(who.url);
  await click(player,'#accept');
  await click(player,'[data-do=tab][data-id=sheet]');
  await ready(player);
  await dm.goto(base);
  await click(dm,'aside [data-id=character]');
  await click(dm,'[data-do=detail][data-id=a]');
  await ready(dm);
  const before=structuredClone(hero());
  const dialog=p=>p.locator('dialog.look-chooser[open]');
  const pick=async(p,k,i)=>{
    await dialog(p).locator('[data-style-tab='+k+']').click();
    await dialog(p).locator('[data-style-option="'+i+'"]').click();
    assert.equal(await dialog(p).locator('[data-style-option="'+i+'"]').getAttribute('aria-pressed'),'true');
  };
  async function checkOptions(p,k,count){
    await dialog(p).locator('[data-style-tab='+k+']').click();
    assert.equal(await dialog(p).locator('[data-style-option]').count(),count);
    assert.equal(await dialog(p).locator('[data-style-option][aria-pressed=true]').count(),1);
  }
  const end=palettes.length-1, allLast={palette:end,frame:end,backdrop:end,dice:end};
  async function endSet(p,name){
    const form=dialog(p);
    await form.locator('[data-ensemble]').selectOption(String(end));
    for(const [key,i] of Object.entries(allLast)){
      await checkOptions(p,key,40);
      const selected=form.locator('[data-style-option][aria-pressed=true]');
      assert.equal(await selected.getAttribute('data-style-option'),String(i));
      assert(await selected.evaluate(el=>{
        const grid=el.parentElement.getBoundingClientRect(),card=el.getBoundingClientRect();
        return card.top>=grid.top-1 && card.bottom<=grid.bottom+1;
      }),name+' '+key+' selection in view');
    }
    await p.locator('.look-board canvas[data-finish="'+end+'"]').waitFor();
    await form.locator('img.look-die[data-finish="'+end+'"][src]').waitFor();
    const sample=await p.evaluate(()=>{
      const preview=document.querySelector('.look-example');
      return {
        bg:getComputedStyle(preview).backgroundImage,
        frame:preview.querySelector('.look-ring').innerHTML,
        cards:document.querySelectorAll('.look-grid img[src]').length,
      };
    });
    assert(sample.cards>0 && sample.cards<40,'Only nearby die cards load their artwork');
    await shot(p,name);
    await form.locator('[type=submit]').click();
    for(const screen of [dm,player]){
      await screen.locator('.hero-sheet[data-palette="'+end+'"][data-backdrop="'+end+'"][data-dice-finish="'+end+'"]').waitFor();
      const shown=await screen.locator('.hero-sheet').evaluate(sheet=>({
        bg:getComputedStyle(sheet).backgroundImage,
        frame:sheet.querySelector('.hs-face .look-ring').innerHTML,
      }));
      assert.equal(shown.bg,sample.bg);
      assert.equal(shown.frame,sample.frame);
    }
    assert.deepEqual(hero().details.cosmetics,allLast);
  }
  await click(player,'[data-hero=style]');
  await pick(player,'palette',9);await pick(player,'frame',5);
  await pick(player,'backdrop',7);await pick(player,'dice',9);
  await dialog(player).locator('canvas').waitFor();
  await player.waitForFunction(()=>document.querySelector('.look-chooser canvas')?.width>300);
  await shot(player,'palette');
  await dialog(player).locator('[type=submit]').click();
  await dm.locator('.hero-sheet[data-palette="9"][data-dice-finish="9"]').waitFor();
  await shot(dm,'dm');
  assert.deepEqual(hero().details.cosmetics,{palette:9,dice:9,frame:5,backdrop:7});
  assert.equal(hero().resources.hp,before.resources.hp);
  assert.equal(hero().details.slots[1].used,before.details.slots[1].used);
  assert.equal(await dm.locator('.hs-face .look-ring').count(),1);
  await click(player,'[data-hero=dice]');
  const finish=player.locator('select[aria-label="Dice finish"]');
  assert.equal(await finish.inputValue(),'9');
  await click(player,'#dice-tray [data-do=die][data-id="20"]');
  await player.locator('.tray-score strong').waitFor();
  const first=await player.locator('.tray-score').innerText();
  const history=await player.locator('#past').innerText();
  const image=()=>player.locator('#dice-tray canvas').evaluate(c=>c.toDataURL());
  const old=await image();
  await finish.selectOption('4');
  await player.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.notEqual(await image(),old);
  assert.equal(await player.locator('.tray-score').innerText(),first);
  assert.equal(await player.locator('#past').innerText(),history);
  assert.equal(hero().details.cosmetics.dice,9);
  await shot(player,'reskin');
  await click(player,'[aria-label="Close dice tray"]');
  await click(player,'[data-hero=style]');
  const find=dialog(player).locator('[data-find]');
  await checkOptions(player,'palette',palettes.length);
  await find.fill('no style has this name');
  await dialog(player).locator('.look-empty').waitFor();
  await find.press('Escape');
  assert.equal(await find.inputValue(),'');
  await checkOptions(player,'frame',frames.length);
  await find.fill('snow lanterns');
  assert.equal(await dialog(player).locator('[data-style-option]:visible').count(),1);
  await find.press('Enter');
  await player.keyboard.press('Enter');
  assert.equal(await dialog(player).locator('[data-style-option="23"]').getAttribute('aria-pressed'),'true');
  assert.equal(await dialog(player).locator('[data-ensemble]').inputValue(),'');
  await checkOptions(player,'backdrop',backdrops.length);
  await dialog(player).locator('[data-ensemble]').selectOption('20');
  const backgrounds=await player.evaluate(async()=>{
    const art=[...document.querySelectorAll('.look-swatch')].map(e=>getComputedStyle(e).backgroundImage);
    const inks=art.map(s=>s.match(/url\("(data:image\/svg\+xml,.*?)"\)/)?.[1]).filter(Boolean);
    const sizes=await Promise.all(inks.map(async src=>{
      const img=new Image();img.src=src;await img.decode();
      return img.naturalWidth*img.naturalHeight;
    }));
    return {distinct:new Set(art).size,drawings:sizes.filter(n=>n>0).length};
  });
  assert.deepEqual(backgrounds,{distinct:40,drawings:27});
  await pick(player,'backdrop',1);
  const highlands=await dialog(player).locator('.look-example').evaluate(el=>getComputedStyle(el).backgroundImage);
  assert.match(highlands,/data:image\/svg/);
  assert.doesNotMatch(highlands,/reaches-cover/);
  await dialog(player).locator('[type=submit]').click();
  await dm.locator('.hero-sheet[data-backdrop="1"]').waitFor();
  assert.match(await dm.locator('.hero-sheet').evaluate(el=>getComputedStyle(el).backgroundImage),/reaches-cover/);
  assert.equal(await player.locator('.hero-sheet').evaluate(el=>getComputedStyle(el).backgroundImage),highlands);
  assert.deepEqual(guestAtlasRequests,[]);
  await click(player,'[data-hero=style]');
  await checkOptions(player,'backdrop',backdrops.length);
  await dialog(player).locator('[data-ensemble]').selectOption('20');
  await shot(player,'steam');
  await checkOptions(player,'dice',diceFinishes.length);
  const surfaces=await player.evaluate(async()=>{
    const {finishSwatch}=await import('/dice-physics.mjs');
    const choices=[...document.querySelectorAll('[data-style-option]')];
    return new Set(choices.map(el=>finishSwatch(+el.dataset.styleOption))).size;
  });
  assert.equal(surfaces,diceFinishes.length);
  // In a short landscape window, the board scrolls out of the dialog.
  // A requested throw should stop rendering, then return as a still.
  await player.setViewportSize({width:900,height:465});
  await player.emulateMedia({reducedMotion:'no-preference'});
  const paints=await player.evaluate(async()=>{
    const canvas=document.querySelector('.look-board canvas'),ctx=canvas.getContext('2d');
    const scroll=document.querySelector('.look-chooser .hc-body');
    const tick=()=>new Promise(requestAnimationFrame);
    const original=ctx.clearRect;
    let frames=0;
    ctx.clearRect=function(...args){frames++;return original.apply(this,args);};
    try {
      canvas.scrollIntoView({block:'center'});
      for(let i=0;i<4;i++)await tick();
      document.querySelector('.look-board [data-preview]').click();
      for(let i=0;i<5;i++)await tick();
      const active=frames;
      scroll.scrollTop=scroll.scrollHeight;
      for(let i=0;i<4;i++)await tick();
      const outside=canvas.getBoundingClientRect().bottom<scroll.getBoundingClientRect().top;
      const paused=frames;
      for(let i=0;i<5;i++)await tick();
      const hidden=frames-paused;
      canvas.scrollIntoView({block:'center'});
      for(let i=0;i<4;i++)await tick();
      return {active,outside,hidden,restored:frames>paused};
    } finally {ctx.clearRect=original;}
  });
  assert(paints.active>2);
  assert(paints.outside && paints.restored);
  assert.equal(paints.hidden,0);
  await player.setViewportSize({width:1250,height:875});
  await endSet(player,'eclipse');
  await player.reload();
  await click(player,'[data-do=tab][data-id=sheet]');
  await ready(player);
  await player.locator('.hero-sheet[data-palette="39"][data-dice-finish="39"]').waitFor();
  await click(player,'[data-hero=dice]');
  assert.equal(await finish.inputValue(),String(end));
  assert.equal(await finish.locator('option').count(),diceFinishes.length);
  await click(player,'[aria-label="Close dice tray"]');
  await click(player,'[data-hero=theme]');
  await player.setViewportSize({width:360,height:740});
  await click(player,'[data-hero=portrait]');
  await click(player,'.hc-dialog [data-style]');
  await pick(player,'frame',15);
  const size=await dialog(player).locator('[data-style-option="15"] .look-mini-icon').boundingBox();
  assert.equal(size.width,size.height);
  await shot(player,'frames-mobile');
  await pick(player,'palette',12);await pick(player,'backdrop',6);
  await shot(player,'background-mobile');
  await dialog(player).locator('[type=submit]').click();
  await dm.locator('.hero-sheet[data-palette="12"][data-backdrop="6"]').waitFor();
  await player.locator('.hero-stage').evaluate(el=>el.scrollTop=0);
  await shot(player,'mobile');
  await click(player,'[data-hero=dice]');
  await finish.selectOption('6');
  await shot(player,'tray-mobile');
  await click(player,'[aria-label="Close dice tray"]');
  await click(player,'[data-hero=portrait]');
  await click(player,'.hc-dialog [data-style]');
  await dialog(player).locator('[data-ensemble]').selectOption('22');
  await checkOptions(player,'backdrop',backdrops.length);
  await shot(player,'cathedral-mobile');
  await player.setViewportSize({width:320,height:590});
  await endSet(player,'eclipse-mobile');
  await click(player,'[data-hero=dice]');
  assert.equal(await finish.inputValue(),String(end));
  await click(player,'[aria-label="Close dice tray"]');
  await click(dm,'[data-hero=style]');
  await dialog(dm).locator('[data-reset]').click();
  await dialog(dm).locator('[type=submit]').click();
  await player.locator('.hero-sheet[data-palette="0"]').waitFor();
  assert.equal(await player.locator('.hs-face .look-ring').count(),0);
  assert.deepEqual(guestAtlasRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS Private character style, frames, live dice finish changes, result preservation, mobile and defaults');
  console.log('PASS 160 styles, 20 matching sets, keyboard search, vector motifs, visible-only die cards, final IDs on desktop and mobile, reloaded sheet and tray');
} catch(error) {
  console.error(errors);
  for(const p of [player,dm]){
    console.error(await p.locator('.hero-status,.hc-error,.hd-notice').allTextContents());
    if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'styles-error-'+p.viewportSize().width+'.png')});
  }
  throw error;
} finally {
  await browser.close();await fixture.close();
}
