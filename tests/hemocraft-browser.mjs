import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {hunterSheet,feature,activate,arcana} from './hemocraft-fixture.mjs';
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
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'hemocraft-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.hs-content,.hc-dialog,.hc-body,.cp-tools,.cp-filters,.cp-list,.cp-preview,.cp-scores,.hd-scroll,.hero-drawer'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>3).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const player=await page(1250,875),dm=await page(1470,910);
try {
  const state=store.read(),pc=state.campaigns[0].entries[0];
  Object.assign(pc,hunterSheet(),{playbook:{spells:'',supplies:'',features:''},face:4});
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
  const drawer=player.locator('.hero-drawer');
  const weapon=p=>p.locator('.hs-weapon-rite button[data-hero=inspect]').first();
  const close=()=>drawer.locator('[data-panel-action=close]').click();
  const score=player.locator('.tray-score strong');
  const roll=async()=>{
    await score.waitFor();
    const total=Number(await score.innerText());assert.ok(total>0&&total<=10);
    await click(player,'[aria-label="Close dice tray"]');await score.waitFor({state:'hidden'});return total;
  };
  await weapon(player).click();
  const cost=drawer.locator('[data-hero=blood][data-value=pay]');
  await cost.waitFor();
  assert.match(await cost.innerText(),/Activate/);
  await shot(player,'cost');
  await cost.click();
  const price=await roll();
  assert.equal(hero().resources.hp,pc.maxHp-price);
  assert.equal(hero().details.features[activate(pc)].uses,1);
  await dm.locator('.hs-weapon-rite button[data-hero=inspect]').filter({hasText:'Active'}).first().waitFor();
  await close();await shot(dm,'active');
  await click(player,'.hs-weapon-rite [data-id="1d10"]');await roll();
  assert.equal(hero().resources.hp,pc.maxHp-price,'on-hit damage never pays the activation twice');
  await tab(player,'features');
  const curse=feature(pc,'Blood Curse of Binding');
  await click(player,'[data-hero=blood][data-row="'+curse+'"][data-value=invoke]');await ready(player);
  assert.equal(hero().resources.hp,pc.maxHp-price);
  await click(player,'[data-hero=blood][data-row="'+curse+'"][data-value=pay]');
  const extra=await roll();
  assert.equal(hero().resources.hp,pc.maxHp-price-extra);
  assert.equal(hero().details.features[feature(pc,'Blood Maledict')].uses,2);
  const grant=(p,which)=>click(p,'[data-hero=cast][data-row="'+arcana(pc,which)+'"]');
  await tab(player,'spells');
  await grant(player,'Revealed');await shot(player,'revealed');
  await click(player,'dialog[open] [data-arcana]');await ready(player);
  assert.equal(hero().details.pact.used,1);
  assert.equal(hero().details.features[feature(pc,'Revealed Arcana')].uses,1);
  await grant(player,'Revealed');
  assert.match(await player.locator('dialog.hc-dialog[open]').innerText(),/Daily use unavailable/);
  await player.keyboard.press('Escape');
  await player.setViewportSize({width:390,height:844});
  await grant(player,'Unsealed');await shot(player,'mobile');
  await click(player,'dialog[open] [data-arcana]');await ready(player);
  assert.equal(hero().details.pact.used,1);
  assert.equal(hero().details.features[feature(pc,'Unsealed Arcana')].uses,1);
  assert.deepEqual(errors,[]);
  console.log('PASS One paid rite in two windows, a separate damage roll, optional amplification, once-a-day arcana, mobile casting');
} catch(error) {
  console.error(errors);
  for(const p of [player,dm]){
    console.error(await p.locator('.hero-status,.hc-error,.hd-notice').allTextContents());
    if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'hemocraft-error-'+p.viewportSize().width+'.png')});
  }
  throw error;
} finally {
  await browser.close();await fixture.close();
}
