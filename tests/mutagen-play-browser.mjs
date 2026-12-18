import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {mutant,feature} from './hemocraft-fixture.mjs';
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
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'mutant-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.hs-content,.hc-dialog,.hc-body,.cp-tools,.cp-filters,.cp-list,.cp-preview,.cp-scores,.hd-scroll,.hero-drawer'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>3).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const player=await page(1250,875),dm=await page(1470,910);
try {
  const state=store.read(),pc=state.campaigns[0].entries[0];
  Object.assign(pc,mutant(),{playbook:{spells:'',supplies:'',features:''},face:4});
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
  const open=async p=>{
    await click(p,'[data-hero=mutagen]');
    await p.locator('.mt-prepared').waitFor();
  };
  const button=(p,op,row)=>p.locator('[data-mutate='+op+']'+(row==null?'':'[data-row="'+row+'"]')).first();
  const doOp=async (p,op,row)=>{
    await button(p,op,row).click();
    await p.locator('.hc-dialog[open]').waitFor({state:'hidden',timeout:4500});
    await ready(p);
  };
  const score=(p,n)=>p.locator('.hs-ability').nth(1).locator('strong').filter({hasText:String(n)}).waitFor();
  const status=p=>p.locator('.hs-mutagen b');
  const spent=()=>hero().details.features[feature(hero(),'Mutagencraft')].uses;
  await open(player);
  await shot(player,'prepared');
  await player.locator('[data-dose="2"]').selectOption('Aether');
  assert.ok(await button(player,'consume',0).isDisabled());
  await doOp(player,'prepare');
  await open(player);await doOp(player,'consume',0);
  assert.equal(spent(),1);
  await score(player,25);await score(dm,25);
  await status(dm).filter({hasText:'Celerity'}).waitFor();
  assert.equal(hero().scores[1],20,'base score remains unchanged');
  await shot(dm,'active');
  await player.setViewportSize({width:390,height:844});
  await open(player);assert.ok(await button(player,'consume',0).isDisabled());
  await shot(player,'mobile');
  await doOp(player,'suppress',0);
  await status(dm).filter({hasText:'Celerity'}).waitFor();
  assert.equal(hero().details.mutagens.suppressed,'Celerity');
  await open(player);await doOp(player,'resume');
  await open(player);await doOp(player,'consume',2);
  assert.equal(spent(),2);
  await open(player);await shot(player,'double-mobile');
  await doOp(player,'expire',1);
  await open(player);await player.locator('[data-exchange]').first().selectOption('Potency');
  await doOp(player,'swap',0);
  await score(player,20);await score(dm,20);
  assert.equal(spent(),2);
  await status(dm).filter({hasText:'Potency'}).waitFor();
  await open(dm);await doOp(dm,'flush');
  await player.locator('.hs-mutagen b:empty').waitFor({state:'attached'});
  assert.equal(spent(),2);assert.deepEqual(hero().details.mutagens.active,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS Private Mutagencraft preparation, dose spending, live player and DM modifiers, suppression, expiration, exchange and flush on mobile and desktop');
} catch(error) {
  console.error(errors);
  for(const p of [player,dm]){
    console.error(await p.locator('.hero-status,.hc-error,.hd-notice').allTextContents());
    if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'mutant-error-'+p.viewportSize().width+'.png')});
  }
  throw error;
} finally {
  await browser.close();await fixture.close();
}
