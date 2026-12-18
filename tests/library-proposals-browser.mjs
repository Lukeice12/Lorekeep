// Isolated guest and host. No real library, campaign, GitHub or Beyond data.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {tableServer} from './table-fixture.mjs';
import {recordId} from '../public/creator/library-records.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[],requests=[];
const spell={list:'spellbook',name:'Stone flare',level:2,meta:{kind:'spell',damage:'2d8',description:'Shines in fog. <img src=x onerror="alert(1)">'}};
const brew={brew:'Feat',name:'Cloud listener',source:'My book',min:1,description:'Can hear clouds.',parts:[]};
const item={list:'inventory',name:'Winter whistle',meta:{kind:'item',description:'Chimes in snow.'}};
const bookmark={link:'class:14:Bard'};
const privateRow={...item,name:'SECRET UNRELATED ENTRY'};
const book=p=>p.locator('dialog.lk-library[open]');
const modal=p=>book(p).locator('dialog.lk-review[open]');
const button=(p,k,v)=>book(p).locator('[data-lib="'+k+'"]'+(v==null?'':'[data-key="'+v+'"]')).first();
const click=(p,k,v)=>button(p,k,v).click();
const notice=(p,re)=>book(p).locator('footer [role=status]').filter({hasText:re}).waitFor();
const response=p=>p.waitForResponse(r=>r.url().endsWith('/api/sheet/library')&&r.request().postDataJSON().action==='read');
const inbox=async p=>{
  await Promise.all([response(p),click(p,'tab','inbox')]);
  await notice(p,/private/);
};
async function preview(p,action,entry){
  await click(p,action);
  const popup=modal(p);
  await popup.waitFor();
  assert.deepEqual(JSON.parse(await popup.locator('pre').textContent()),entry);
  assert.doesNotMatch(await popup.textContent(),/SECRET UNRELATED ENTRY/);
  assert.equal(await popup.locator('img').count(),0);
  const overflow=await popup.locator('.li-content').evaluate(el=>el.scrollWidth-el.clientWidth);
  assert(overflow<=2,'The entry preview should fit the viewport.');
}
async function decide(p,yes,message){
  await modal(p).locator('button[value='+(yes?'confirm':'cancel')+']').click();
  await modal(p).waitFor({state:'detached'});
  if(message)await notice(p,message);
}
async function page(width,height){
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{
    if(req.url().endsWith('/api/sheet/library'))requests.push(req.postDataJSON());
  });
  return p;
}
const guest=await page(1250,805),host=await page(1350,880);
try{
  await fixture.start({scene:null,combat:false,discord:''});
  const seat=await fixture.invite('Alice <b>One</b>');
  await guest.goto(seat.url);
  await guest.locator('#accept').click();
  await guest.locator('[data-do=tab][data-id=sheet]').first().click();
  await guest.locator('[data-do=rulesLibrary]').click();
  await notice(guest,/private/);
  await host.goto(fixture.base);
  await host.locator('aside [data-do=rulesLibrary]').click();
  await notice(host,/private/);
  await click(guest,'tab','mine');
  await book(guest).locator('input[type=file]').setInputFiles({
    name:'rules.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({format:'lorekeep.library.v1',entries:[spell,brew,item,bookmark,privateRow]}))
  });
  await notice(guest,/Saved 5 entries/);
  const pick=async row=>{
    await click(guest,'tab','mine');
    await click(guest,'row',recordId(row));
    assert.equal(await book(guest).locator('[data-lib=share]').count(),0);
    await preview(guest,'propose',row);
  };
  await pick(spell);
  assert.match(await modal(guest).innerText(),/East wind.*Alice <b>One<\/b>.*Shines in fog/s);
  await guest.keyboard.press('Escape');
  await modal(guest).waitFor({state:'detached'});
  await book(guest).locator('.lk-reader h2').waitFor();
  await preview(guest,'propose',spell);
  await decide(guest,false);
  assert(!requests.some(r=>r.action==='propose'));
  await inbox(host);
  assert.equal(await book(host).locator('[data-lib=row]').count(),0);
  async function send(row){
    await pick(row);
    await decide(guest,true,/Sent this entry/);
    assert(await button(guest,'propose').isDisabled());
    const request=requests.findLast(r=>r.action==='propose');
    assert.deepEqual(Object.keys(request).sort(),['action','confirm','key','version']);
    assert.equal(request.key,recordId(row));
  }
  await send(spell);
  await inbox(host);
  assert.match(await book(host).locator('.lk-review-source').innerText(),/Alice <b>One<\/b>/);
  assert.equal(await book(host).locator('.lk-review-source b,[data-lib=use],[data-lib=save],[data-lib=saveMatches],[data-lib=export]').count(),0);
  await preview(host,'shareProposal',spell);
  await decide(host,false);
  assert(!requests.some(r=>r.action==='approve'));
  await preview(host,'saveProposal',spell);
  await decide(host,true,/Saved to your private library/);
  await click(host,'tab','mine');
  assert.equal(await book(host).locator('.lk-reader h2').innerText(),spell.name);
  await click(host,'tab','table');
  assert.equal(await book(host).locator('[data-lib=row]').count(),0);
  await send(brew);
  await inbox(host);
  await preview(host,'shareProposal',brew);
  await decide(host,true,/Shared at this table/);
  await inbox(guest);
  await click(guest,'tab','table');
  await click(guest,'row',recordId(brew));
  assert.equal(await book(guest).locator('.lk-reader h2').innerText(),brew.name);
  assert.doesNotMatch(await book(guest).locator('.lk-reader').innerText(),/Alice|SECRET/);
  await send(item);
  await inbox(host);
  await preview(host,'decline',item);
  await decide(host,true,/Proposal declined/);
  await send(bookmark);
  await inbox(guest);
  await click(guest,'row');
  await preview(guest,'withdraw',bookmark);
  await decide(guest,true,/Proposal withdrawn/);
  await inbox(host);
  assert.equal(await book(host).locator('[data-lib=row]').count(),0);
  await click(guest,'tab','mine');
  assert.equal(await book(guest).locator('[data-lib=row]').count(),5);
  assert.deepEqual(errors,[]);
  console.log('PASS Desktop private proposals, exact previews, cancellation, DM save/share/decline and player withdrawal');
}catch(error){
  for(const p of [guest,host])console.error(await p.locator('.lk-library [role=status]').allTextContents());
  console.error(errors);
  throw error;
}finally{
  await browser.close();
  await fixture.close();
}
