// Isolated desktop DM and player sessions. No external authentication or live data.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer(),{store,base}=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const click=(p,s)=>p.locator(s).first().click();
const ready=p=>p.locator('.hero-stage:not([aria-busy]) .hero-sheet').waitFor();
const hero=()=>store.read().campaigns[0].entries[0];
const book=p=>p.locator('dialog.lk-library[open]');
const op=(p,k,v)=>book(p).locator('[data-lib="'+k+'"]'+(v==null?'':'[data-key="'+v+'"]')).first().click();
const notice=(p,re)=>book(p).locator('[role=status]').filter({hasText:re}).waitFor();
const opened=async p=>{await click(p,'[data-hero=library]');await notice(p,/private/);};
const listing=(p,name)=>p.locator('.hs-gear .hs-edit-name').filter({hasText:name}).first();
const page=async width=>{
  const p=await browser.newPage({viewport:{width,height:858},acceptDownloads:true});
  p.setDefaultTimeout(9000);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('response',r=>{if(r.status()>=400&&r.url().endsWith('.mjs'))errors.push(r.status()+' '+r.url());});
  return p;
};
async function shot(p,key){
  await p.evaluate(()=>document.fonts.ready);
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'powers-'+key+'.png')});
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('html,.lk-brew form,.lk-brew fieldset,.lk-reader,.hd-power,.hero-drawer')]
    .filter(n=>n.clientWidth&&n.scrollWidth-n.clientWidth>3).map(n=>n.className||n.tagName)),[],key);
}
const dm=await page(1440),player=await page(1190);
try{
  const state=store.read(),pc=state.campaigns[0].entries[0];
  const {next}=mergeBeyond({},mapBeyondCharacter(paladin()),'701');
  Object.assign(pc,next,{resources:next.vitals,playbook:{spells:'',supplies:'',features:''},face:4});
  delete pc.vitals;
  store.write(state);
  await fixture.start({scene:null,combat:false,discord:''});
  await player.goto((await fixture.invite('Alice','a')).url);
  await click(player,'#accept');await click(player,'[data-do=tab][data-id=sheet]');await ready(player);
  await dm.goto(base);await click(dm,'aside [data-id=character]');await click(dm,'[data-do=detail][data-id=a]');await ready(dm);
  await opened(player);await opened(dm);
  const editor=dm.locator('dialog.lk-brew[open]');
  const brew=key=>editor.locator('[data-brew="'+key+'"]').first().click();
  const input=k=>editor.locator('[name="'+k+'"]');
  const enter=async(type,name)=>{
    await op(dm,'brew');await editor.locator('[data-kind="'+type+'"]').click();await input('name').fill(name);
  };
  const submit=async name=>{
    await brew('save');await editor.waitFor({state:'detached'});
    await book(dm).locator('.lk-reader h2').filter({hasText:name}).waitFor();
  };
  const lamp='Lantern of Thin Ice';
  await enter('Equipment',lamp);await input('chargeMax').fill('4');await input('canAttune').check();
  await editor.locator('[data-enchantment] summary').click();await input('enchant-armor').fill('1');
  await editor.locator('[data-enchantment] summary').click();
  await brew('add-power');await input('power-refresh').selectOption('dusk');
  await input('power-0-name').fill('Winter halo');await input('power-0-dice').fill('2D6 + 3');
  await input('power-0-effect').fill('Cold · 15 ft. cone');await input('power-0-cost').fill('5');await input('power-0-equipped').check();
  await brew('save');await editor.locator('[role=status]').filter({hasText:/Set Charges/}).waitFor();
  await input('power-0-cost').fill('3');
  await brew('add-power');await input('power-1-name').fill('See the cracks');await input('power-1-dice').fill('1d4');
  await input('power-1-cost').fill('0');await brew('add-power');
  await editor.locator('[data-power="2"] [data-brew="remove-power"]').click();
  await input('power-0-dice').scrollIntoViewIfNeeded();await shot(dm,'create');
  assert.ok(await editor.evaluate(el=>el.querySelector('.br-preview').getBoundingClientRect().top>=
    el.querySelector('[data-power="1"]').getBoundingClientRect().bottom),'Preview must follow the power fields');
  await submit(lamp);
  const reader=book(dm).locator('.lk-reader');
  assert.match(await reader.innerText(),/Winter halo.*2d6\+3.*at dusk/s);
  const download=dm.waitForEvent('download');await op(dm,'export');
  const file=JSON.parse(await readFile(await (await download).path(),'utf8'));
  const original=file.entries[0].meta.powers;
  assert.deepEqual(original.actions.map(a=>[a.cost,a.equipped]),[[3,true],[0,false]]);
  assert.doesNotMatch(JSON.stringify(file),/PRIVATE LORE|chargesUsed|characterId|campaignId/);
  await op(player,'reload');await op(player,'tab','table');
  assert.equal(await book(player).locator('[data-lib=row]').count(),0);
  await op(dm,'share');await op(dm,'publish');await notice(dm,/Shared at this table/);
  await op(dm,'editBrew');assert.equal(await input('power-0-effect').inputValue(),'Cold · 15 ft. cone');
  await input('power-0-dice').fill('2d8');await submit(lamp);
  assert.match(await reader.innerText(),/2d8/);
  await enter('Weapon','Glass pick');await input('damage').fill('1d8');await brew('add-power');
  assert(await input('power-0-equipped').isChecked());
  await input('power-0-name').fill('Break the rime');await input('power-0-dice').fill('1d6');await submit('Glass pick');
  await op(dm,'close');await click(dm,'[data-hero=tab][data-value=inventory]');
  await op(player,'reload');await op(player,'tab','table');
  await book(player).locator('.lk-reader h2').filter({hasText:lamp}).waitFor();
  assert.match(await book(player).locator('.lk-reader').innerText(),/2d6\+3/);
  await op(player,'use');await notice(player,/added to your sheet/);await op(player,'close');
  await click(player,'[data-hero=tab][data-value=inventory]');await listing(dm,lamp).waitFor();
  const item=()=>hero().details.inventory.find(r=>r.meta?.powers);
  assert.deepEqual(item().meta.powers,original);assert.equal(item().meta.enchant.armor,1);
  const slots=hero().details.slots;
  await listing(player,lamp).click();
  const drawer=player.locator('.hero-drawer'),use=key=>drawer.locator('[data-hero=gearUse][data-value="'+key+'"]');
  assert(await use('power-0').isDisabled());assert.match(await use('power-0').innerText(),/Attune first/);
  assert.match(await drawer.innerText(),/Equipped benefits.*Armor Class/s);
  await drawer.locator('[data-value=attuned]').click();await ready(player);
  assert.match(await use('power-0').innerText(),/Equip first/);assert(await use('power-1').isEnabled());
  await drawer.locator('[data-value=equipped]').click();await ready(player);await shot(player,'inspect');
  const sent=[];
  player.on('request',req=>{
    if(req.url().endsWith('/api/sheet/play')&&req.method()==='POST'&&req.postDataJSON().action==='gearUse')sent.push(req.postDataJSON().op);
  });
  const response=player.waitForResponse(r=>r.url().endsWith('/api/sheet/play')&&r.request().postDataJSON().action==='gearUse');
  await use('power-0').click();
  const {roll}=await (await response).json();
  await player.locator('.tray-score strong').waitFor();
  assert.equal(roll.formula,'2d6+3');assert.equal(Number(await player.locator('.tray-score strong').innerText()),roll.total);
  assert.deepEqual(sent,['power-0']);assert.equal(item().meta.chargesUsed,3);
  await click(player,'[aria-label="Close dice tray"]');
  assert.match(await use('power-0').innerText(),/Not enough charges/);assert.match(await use('renew').innerText(),/at dusk/);
  await drawer.locator('.hd-custom').click();
  const custom=player.locator('.hc-dialog[open]'),rename='Lantern of Echoes';
  await custom.locator('[name=name]').fill(rename);await custom.locator('[type=submit]').click();
  await custom.waitFor({state:'hidden'});await ready(player);await listing(dm,rename).waitFor();
  assert.deepEqual(item().meta.powers,original);assert.equal(item().meta.chargesUsed,3);
  if(!await use('renew').isVisible())await listing(player,rename).click();
  await use('renew').click();await ready(player);
  await use('renew').waitFor({state:'detached'});
  assert.equal(item().meta.chargesUsed,0);assert.deepEqual(sent,['power-0','renew']);
  assert.deepEqual(hero().details.slots,slots);assert.equal(await player.locator('.tray-score strong:visible').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS Authored equipment and weapon powers, private export, table copy, equip and attune, one host roll, sheet edit and explicit dusk recovery');
}finally{
  await browser.close();await fixture.close();
}
