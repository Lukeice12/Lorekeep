import {createRequire} from 'node:module';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {createCampaignServer} from '../server.mjs';
import {openStore} from '../lib/state.mjs';
import {makeSeed} from '../seed.mjs';
import {makeAccount,makeItem,editEconomy} from '../public/economy.mjs';
import {exploreFixture} from './explore-fixture.mjs';

const dir=await mkdtemp(join(tmpdir(),'lorekeep-sim-'));
const store=await openStore({file:join(dir,'test.sqlite'),seed:()=>{
  const c=makeSeed(), {plan,entries}=exploreFixture();
  c.interiors=[plan];c.entries.push(...entries);
  editEconomy(c,d=>d.economy.accounts.push(makeAccount('merchant','The Whistling Kettle',{items:[makeItem('Tea',10,3)]})));
  return c;
}});
const server=await createCampaignServer(store);server.listen(0,'127.0.0.1');await once(server,'listening');
const b=await createRequire(import.meta.url)('playwright').chromium.launch({channel:'chrome',headless:true});
const p=await b.newPage({viewport:{width:1370,height:875}});
const errors=[];
p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));
const q=s=>p.locator(s);
const button=async (name,key)=>q('[data-sim="'+name+'"]'+(key!==undefined?'[data-id="'+key+'"]':'')).first().click();
const fill=(name,val)=>q('dialog [name="'+name+'"]').fill(val);
const select=(name,val)=>q('dialog [name="'+name+'"]').selectOption(val);
const live=()=>store.read().campaigns[0];
async function submit() {
  await q('dialog button[type=submit]').click();
  await q('dialog').waitFor({state:'hidden'});
  await q('.sim-tabs').waitFor();
}
const shots=async name=>{if(process.env.RUN_SCREEN)await p.screenshot({path:join(process.env.RUN_SCREEN,name+'.png')});};
try {
 await p.goto('http://127.0.0.1:'+server.address().port+'/#simulation');
 await button('tab','trade');await button('shop');await select('supply','Shortage');await submit();
 await button('tab','people');await button('rumour');await fill('text','A secret on the tide');await submit();
 await button('tab','politics');await button('zone');await q('dialog [name=contested]').check();await submit();
 await button('order');await select('kind','Accession');await fill('detail','New regent');await submit();
 await q('select[name=minutes]').selectOption('1440');
 await shots('simulation');
 assert.equal(await q('[data-tick]').count(),3);
 await button('apply');await submit();
 assert.equal(live().economy.accounts[0].markup,130);assert.equal(live().world.now,1920);
 assert.equal(live().kingdoms.some(k=>k.ruler==='New regent'),true);
 assert.equal(live().simulation.rumours[0].heard.length,3);
 await button('tab','justice');await button('law');await fill('name','Trespass');await submit();
 await button('accuse');await fill('witness','The guard');await submit();
 await button('sentence');await submit();assert.equal(live().simulation.cases[0].status,'Jailed');
 await button('tab','land');await button('season');await submit();
 await p.setViewportSize({width:390,height:844});
 for(const name of ['next','people','trade','land','justice','politics']){
    await button('tab',name);
    assert(await q('#page').evaluate(e=>e.scrollWidth<=e.clientWidth+1),name);
 }
 await p.setViewportSize({width:1370,height:875});await button('overlay');
 await q('.sim-influence.contested').first().waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS simulation preview, time, trade, rumours, decrees, justice, seasons, DM influence map and mobile tabs');
} catch(error) {
 console.error(errors,await q('body').innerText().then(s=>s.slice(-900)));await shots('failed-simulation');throw error;
} finally {await b.close();await new Promise(r=>server.close(r));store.close();await rm(dir,{recursive:true,force:true});}
