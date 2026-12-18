// Exercise real DM configuration, approval, and player map clicks on an
// isolated local SQLite campaign. No invitation leaves localhost.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fixture,table,book} from './object-actions-fixture.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const {c,o}=fixture();
delete o.interaction;
const {close,store,host,origin,manage}=await table(c);
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const screen=async()=>{
  const page=await browser.newPage({viewport:{width:1420,height:940}});
  page.setDefaultTimeout(9500);
  page.on('pageerror',e=>errors.push(e.message));
  return page;
};
const dm=await screen(), player=await screen();
const button=(k,id)=>dm.locator('[data-w="'+k+'"]'+(id?'[data-id="'+id+'"]':'')).first();
const submit=async page=>{
  await page.locator('dialog[open] [type=submit]').click();
};
const find=id=>store.read().campaigns[0].interiors[0].floors[0].objects.find(p=>p.id===id);
const save=async()=>{
  await submit(dm);
  await dm.locator('dialog[open]').waitFor({state:'hidden'});
};
const setup=async kind=>{
  await button('directory').click();await button('find','target').click();
  await dm.locator('.inspector [data-do=mechanisms]').click();
  await dm.locator('[data-do=objectUse]').click();
  await dm.locator('dialog [name=kind]').selectOption(kind);
};
const clickTarget=async()=>{
  const coords=await player.locator('.stage canvas[tabindex]').evaluate(canvas=>{
    const b=canvas.getBoundingClientRect();
    const p=canvas.getContext('2d').getTransform().transformPoint(new DOMPoint(7.5,7));
    return [b.x+p.x*b.width/canvas.width,b.y+p.y*b.height/canvas.height];
  });
  await player.mouse.click(...coords);
  await player.locator('dialog[open] [type=submit]').waitFor();
};
const proof=async(page,key)=>{
  if(!process.argv.includes('--proofs'))return;
  await mkdir('.test-output',{recursive:true});
  await page.screenshot({path:'.test-output/action-'+key+'.png'});
};
try{
  await dm.goto(host+'/#builder');
  await setup('read');
  await dm.locator('dialog [name=title]').fill(book.title);
  await dm.locator('dialog [name=text]').fill(book.text);
  await proof(dm,'setup');
  await save();
  assert.deepEqual(find('target').interaction,book);
  const grant=await manage('invite',{role:'player',characterId:'Ranger',name:'Player'});
  await player.goto(origin+'/#join='+grant.data.token);
  await player.locator('#accept').click();
  await player.locator('.explore-hint').waitFor();
  await clickTarget();
  assert.doesNotMatch(await player.locator('body').innerText(),/alder|Private note/);
  await submit(player);
  await player.locator('.explore-hint').filter({hasText:'Waiting for DM'}).waitFor();
  assert.ok(find('ranger-token').request);
  await dm.bringToFront();
  await button('explore').filter({hasText:'Requests'}).click();
  await button('approveMove').click();
  await dm.locator('dialog[open] h2').filter({hasText:'Approve player action'}).waitFor();
  await proof(dm,'approve');
  await save();
  await player.bringToFront();
  await player.locator('dialog[open]').filter({hasText:book.text}).waitFor();
  assert.doesNotMatch(await player.locator('body').innerText(),/Private note/);
  await proof(player,'read');
  await player.locator('dialog[open] [data-do=close]').first().click();
  await dm.bringToFront();
  await setup('sit');
  await dm.locator('dialog [name=approval]').uncheck();
  await save();
  assert.deepEqual(find('target').interaction,{kind:'sit',approval:false});
  await player.bringToFront();await player.reload();
  await player.locator('.explore-hint').waitFor();
  for(const [label,seated] of [['Sit down','target'],['Stand up',undefined]]){
    await clickTarget();
    assert.equal(await player.locator('dialog[open] [type=submit]').innerText(),label);
    await submit(player);
    await player.locator('dialog[open]').waitFor({state:'hidden'});
    assert.equal(find('ranger-token').seated,seated);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS DM configured readable text, live approval, private player receipt, free sit and stand from map clicks.');
} catch(error) {
  console.error('Browser errors',errors,(await dm.locator('body').innerText()).slice(-660),
    (await player.locator('body').innerText()).slice(-660));
  throw error;
} finally {await browser.close();await close();}
