// Real browser and player routes, with a disposable story and no external services.
import { createRequire } from 'node:module';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { createCampaign } from '../public/shared.mjs';
import { account, editEconomy, makeItem, packId } from '../public/economy.mjs';
const dir=await mkdtemp(join(tmpdir(),'lorekeep-estates-'));
const store=await openStore({file:join(dir,'test.sqlite'),seed:()=>{
  const c=createCampaign('At the ford','North');
  const character=(id,type='character')=>({id,name:id,type,summary:'',secret:'PRIVATE',notes:'',tags:[],visible:false});
  c.entries=[character('Ada'),character('Bram'),character('Chloe','npc'),character('Harbour','location')];
  c.entries[0].knownLanguages='Common, Dwarvish';
  editEconomy(c,d=>{
    account(d,'party').balance=2000;
    account(d,packId('Ada')).balance=1200;
    d.economy.catalog.push(makeItem('Linen',10,1,'Material',0,{material:'Flax',required:2,fee:10}));
  });
  return c;
}});
const server=await createCampaignServer(store,undefined,undefined,{guestPort:0});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({channel:'chrome',headless:true});
const dm=await browser.newPage({viewport:{width:1370,height:940}}),guest=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];
for(const page of [dm,guest]) {
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7500);
}
const db=()=>store.read().campaigns[0], q=s=>dm.locator(s);
const field=name=>q('#modal [name="'+name+'"]');
const submit=async()=>{
  await q('#modal [type=submit]').click();
  await q('#modal[open]').waitFor({state:'hidden'});
};
const click=(cmd,key)=>q('[data-legacy="'+cmd+'"]'+(key?'[data-row="'+key+'"]':'')).first().click();
const tab=key=>click('tab',key);
const form=async(cmd,params,selector)=>{
  await click(cmd,selector);
  for(const [k,v] of Object.entries(params)) {
    const el=field(k);
    if(typeof v==='boolean') await el.setChecked(v);
    else if(await el.evaluate(e=>e.tagName==='SELECT')) await el.selectOption(v);
    else await el.fill(String(v));
  }
  await submit();
};
const direct=async cmd=>{
  const rev=store.read().revision;
  await click(cmd);
  await dm.waitForFunction(async key=>(await (await fetch('/api/health')).json()).revision>key,rev);
};
const shot=async(name,p=dm)=>{if(process.env.LOREKEEP_SHOTS) await p.screenshot({path:'.test-output/legacy-'+name+'.png'});};
try {
  await dm.goto(origin+'/#legacy');
  await form('estate',{kind:'Farm',owner:'Ada',name:'Riverside flax',income:100,product:'Flax',quantity:2,shared:true});
  await form('estate',{kind:'Workshop',owner:'Ada',name:'The weaving house'});
  await form('advance',{days:2});await shot('holdings');
  await direct('collect');
  await tab('projects');await form('project',{kind:'Craft',name:'Weave cloth',quantity:2});
  await form('advance',{days:1});await direct('finish');
  await q('.legacy-card').filter({hasText:'Finished'}).waitFor();
  assert.equal(db().economy.accounts.find(a=>a.id===packId('Ada')).items[0].name,'Linen');
  await tab('company');await form('employee',{npc:'Chloe',kind:'Employee',wage:5});
  await form('vehicle',{name:'Aurora',kind:'Ship',speed:24,cost:500});
  await form('journey',{distance:24,location:'Harbour'});await direct('payroll');await shot('company');
  await tab('events');await form('festival',{name:'River fair',days:0});
  await form('tournament',{name:'Regatta',festival:db().world.festivals[0].id,prize:100,title:'Pilot',entrant0:true,entrant1:true});
  await click('win');await submit();
  assert.equal(db().legacy.titles[0].name,'Pilot');
  console.log('PASS Production, workshop, transport, payroll and festival championship on the shared campaign calendar');
  await tab('family');await form('kin',{name:'House of the Ford',parent:'Chloe',child:'Ada'});
  await form('honour',{name:'Warden',owner:'Ada',shared:true,notes:'PRIVATE family secret'});
  await shot('family');
  await tab('letters');await form('mail',{name:'Sealed letter',from:'Clerk',body:'The gate opens',days:1});
  await form('inscription',{name:'Stone tablet',language:'Dwarvish',body:'Look east',shared:true});
  await form('rule',{name:'House rule',body:'PRIVATE draft'});
  const room=async data=>(await fetch(origin+'/api/room',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({campaignId:db().id,...data})})).json();
  const {origin:table}=await room({action:'start',address:'127.0.0.1',scene:null,combat:false,discord:''});
  const {token}=await room({action:'invite',name:'Ada',role:'player',characterId:'Ada'});
  await guest.goto(table+'/#join='+token);await guest.locator('#accept').click();
  await guest.locator('[data-do=tab][data-id=sheet]').first().click();
  await guest.locator('[data-hero=tab][data-value=extras]').click();
  await guest.locator('[data-character-legacy]').waitFor();
  const read=async()=>await (await guest.request.get(table+'/api/table')).json();
  assert.doesNotMatch(JSON.stringify((await read()).legacy),/PRIVATE|Sealed letter/);
  await form('advance',{days:1});
  await guest.locator('[data-character-legacy] summary').filter({hasText:'Sealed letter'}).click();
  await guest.getByText('The gate opens').waitFor();
  assert.match(JSON.stringify((await read()).legacy),/Warden/);
  await shot('guest',guest);
  await tab('journal');await form('event',{name:'Treaty signed',record:'Harbour',year:1,month:'0',date:1});
  await dm.reload();
  await tab('journal');await q('.legacy-timeline').filter({hasText:'Treaty signed'}).waitFor();
  await click('summary');assert.match(await field('notes').inputValue(),/Treaty signed/);assert(!await field('visible').isChecked());
  await q('#modal [data-do=close]').first().click();
  await dm.setViewportSize({width:390,height:844});
  await dm.waitForFunction(()=>document.querySelector('#page')?.clientWidth<=390);
  for (const key of ['estates','company','projects','events','letters','family','journal']) {
    await tab(key);
    assert(await q('#page').evaluate(el=>el.scrollWidth<=el.clientWidth+1),key);
  }
  await shot('narrow');
  assert.deepEqual(errors,[]);
  console.log('PASS Guest delivery, language and title visibility, private recap, persistent family and chronological records, narrow layout');
} catch(error) {
  console.error(errors,(await q('body').innerText()).slice(-1100),(await guest.locator('body').innerText()).slice(-400));
  await shot('error');throw error;
} finally {
  await browser.close();await new Promise(resolve=>server.close(resolve));store.close();
  await rm(dir,{recursive:true,force:true,maxRetries:3});
}
