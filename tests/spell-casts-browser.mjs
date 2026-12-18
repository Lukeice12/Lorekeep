import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {blankDraft,setRules,addClass,selectSpecies,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
function arcanist(){
  const b=blankDraft();b.name='Marin';setRules(b,'2014');
  const c=addClass(b,'Wizard',5);
  c.book=['Detect Magic'];c.subclass='Order of Scribes';
  selectSpecies(b,'Tiefling (2014)');suggest(b);
  b.settings.showUnprepared=false;
  return projectBuild(b);
}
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
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'spell-casts-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.hs-content,.hc-dialog,.hc-body,.cp-tools,.cp-filters,.cp-list,.cp-preview,.cp-scores,.hd-scroll,.hero-drawer'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>3).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const player=await page(1250,875),dm=await page(1470,910);
try {
  const state=store.read(),pc=state.campaigns[0].entries[0];
  Object.assign(pc,arcanist(),{playbook:{spells:'',supplies:'',features:''},face:4});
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
  const how=p=>p.locator('dialog.hc-dialog[open]');
  const spend=(p,name)=>click(p,'[data-hero=cast][data-row="'+pc.details.spellbook.findIndex(r=>r.name===name)+'"]');
  const feature=name=>hero().details.features.find(r=>r.name.startsWith(name)).uses;
  const slots=structuredClone(pc.details.slots);
  await tab(player,'spells');
  await tab(dm,'spells');
  await spend(player,'Hellish Rebuke');
  assert.match(await how(player).locator('[data-variant-roll=free]').innerText(),/3d10/);
  assert.match(await how(player).locator('[data-cast-roll="1"]').innerText(),/2d10/);
  assert.match(await how(player).locator('[data-no-slot=free]').innerText(),/Level 2/);
  await shot(player,'innate');
  await click(player,'[data-variant-roll=free]');
  const score=player.locator('.tray-score strong');
  await score.waitFor();
  const total=Number(await score.innerText());assert.ok(total>=3&&total<=30);
  await click(player,'[aria-label="Close dice tray"]');
  await score.waitFor({state:'hidden'});
  assert.equal(feature('Hellish Rebuke'),1);
  assert.deepEqual(hero().details.slots,slots);
  await spend(dm,'Hellish Rebuke');
  await how(dm).locator('[data-no-slot=free]:disabled').waitFor();
  await dm.keyboard.press('Escape');
  await player.setViewportSize({width:390,height:844});
  const ritual=async()=>{
    await spend(player,'Detect Magic');
    await how(player).locator('[data-no-slot=ritual]').waitFor();
    assert.equal(await how(player).locator('[data-cast]').count(),0);
    assert.match(await how(player).innerText(),/10 extra minutes/);
  };
  await ritual();
  await shot(player,'mobile');
  await click(player,'[data-no-slot=ritual]');
  await how(player).waitFor({state:'hidden'});
  assert.equal(feature('Awakened Spellbook'),0);
  await ritual();
  await click(player,'[data-no-slot=scribe]');
  await how(player).waitFor({state:'hidden'});
  assert.equal(feature('Awakened Spellbook'),1);
  assert.deepEqual(hero().details.slots,slots);
  await ritual();
  assert.ok(await how(player).locator('[data-no-slot=scribe]').isDisabled());
  assert.ok(await how(player).locator('[data-no-slot=ritual]').isEnabled());
  await player.keyboard.press('Escape');
  await spend(player,'Alarm');
  assert.ok(await how(player).locator('[data-cast="1"]').isEnabled());
  assert.ok(await how(player).locator('[data-no-slot=ritual]').isEnabled());
  await click(player,'[data-cast="1"]');
  await how(player).waitFor({state:'hidden'});
  assert.notDeepEqual(hero().details.slots,slots);
  assert.deepEqual(errors,[]);
  console.log('PASS Level 2 innate 3d10 cast, DM refresh, mobile unprepared ritual, quick ritual and independent prepared slot cost');
} catch(error) {
  console.error(errors);
  for(const p of [player,dm]){
    console.error(await p.locator('.hero-status,.hc-error,.hd-notice').allTextContents());
    if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'spell-casts-error-'+p.viewportSize().width+'.png')});
  }
  throw error;
} finally {
  await browser.close();await fixture.close();
}
