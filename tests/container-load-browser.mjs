// Standalone private test. The loopback server and both browser contexts are
// temporary and use an isolated synthetic character, never a saved campaign.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {blankDraft,addClass,selectSpecies,selectBackground,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {entryFor,catalogItem} from '../public/creator/armory.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const {store,base}=fixture;
const errors=[];
let browser;
async function page(width){
  const p=await browser.newPage({viewport:{width,height:890}});
  p.setDefaultTimeout(7500);p.on('pageerror',err=>errors.push(err.message));
  return p;
}
const load=(p,weight)=>p.locator('.hs-load').getByText(weight+' lb.',{exact:true}).waitFor();
const ready=p=>p.locator('.hero-stage:not([aria-busy]) .hero-sheet').waitFor();
const click=(p,s)=>p.locator(s).first().click();
const pc=()=>store.read().campaigns[0].entries[0];
async function inspectLayout(p,name){
  await p.evaluate(()=>document.fonts.ready);
  await p.locator('.hs-container').first().scrollIntoViewIfNeeded();
  const clipped=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.hs-content,.hs-container,.hs-container summary,.hs-pack-head'))
    .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
  assert.deepEqual(clipped,[],name);
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'container-'+name+'.png')});
}
try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const b=blankDraft();b.name='Marin';addClass(b,'Fighter',1);selectSpecies(b,'Human (2014)');
  selectBackground(b,'Folk Hero');suggest(b);
  b.settings.weight='variant';b.settings.ignoreCoins=false;b.coins={gp:6000};
  b.items=['24-bag-of-holding','24-backpack','24-sack'].map(id=>entryFor(catalogItem(id)));
  const hero=projectBuild(b);
  const [bag,pack,sack]=hero.details.inventory;
  pack.meta.container=bag.meta.ref;sack.meta.container=pack.meta.ref;
  hero.details.inventory.push({name:'Heavy stone',quantity:1,meta:{kind:'item',weight:100,container:sack.meta.ref,ref:'local-stone'}});
  hero.details.wallet={containers:true,ignoreWeight:false};
  const state=store.read(),entry=state.campaigns[0].entries[0];
  Object.assign(entry,hero,{resources:{hp:hero.maxHp}});
  store.write(state);
  await fixture.start({scene:null,combat:false,discord:''});
  const invite=await fixture.invite('Alice','a');
  const player=await page(390),dm=await page(1440);
  await player.goto(invite.url);
  await click(player,'#accept');await click(player,'[data-do=tab][data-id=sheet]');
  await dm.goto(base);await click(dm,'aside [data-id=character]');await click(dm,'[data-do=detail][data-id=a]');
  for(const p of [player,dm]){
    await ready(p);await click(p,'[data-hero=tab][data-value=inventory]');await load(p,125);
    await p.locator('.hs-container summary').filter({hasText:'105.5 / 500 lb.'}).waitFor();
    await p.locator('.hs-container [role=status]').filter({hasText:'Over capacity by 70 lb.'}).waitFor();
    await inspectLayout(p,p===player?'mobile':'desktop');
    const packSummary=p.locator('.hs-container summary').filter({hasText:'Backpack'});
    await packSummary.click();
    assert.ok(await p.locator('.hs-container [role=status]').filter({hasText:'70.5 lb.'}).isVisible());
    await packSummary.click();
  }
  await click(player,'.hs-balance');
  const drawer=player.locator('.hero-drawer:not([hidden])');
  await drawer.locator('[name=to]').selectOption({label:'Bag of Holding'});
  await drawer.locator('[name=gp]').fill('6000');
  await drawer.locator('[data-coin=move]').click();await ready(player);
  await load(dm,5);
  assert.equal(pc().speed,'30 ft.');
  await click(player,'[data-panel-action=close]');
  await player.locator('.hs-container summary').filter({hasText:'225.5 / 500 lb.'}).waitFor();
  await dm.locator('.hs-edit-name').filter({hasText:'Backpack'}).first().click();
  await click(dm,'.hero-drawer [data-hero=custom]');
  const dialog=dm.locator('.hc-dialog[open]');
  await dialog.locator('[name=container]').selectOption({label:'Equipment'});
  await dialog.locator('[name=name]').fill('Travel pack');
  await dialog.locator('[type=submit]').click();
  await dialog.waitFor({state:'hidden'});await load(player,110.5);
  assert.equal(pc().speed,'20 ft.');
  await player.locator('.hs-container summary').filter({hasText:'Travel pack'}).waitFor();
  assert.equal(pc().details.coins.gp,6000);
  assert.deepEqual(errors,[]);
  console.log('PASS Nested storage, limits, coins, encumbrance, rename and move update across DM and mobile player.');
}finally{
  await browser?.close();
  await fixture.close();
}
