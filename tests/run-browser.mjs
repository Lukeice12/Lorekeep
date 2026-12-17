import {createRequire} from 'node:module';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {createCampaignServer} from '../server.mjs';
import {openStore} from '../lib/state.mjs';
import {createCampaign} from '../public/shared.mjs';
import {exploreFixture} from './explore-fixture.mjs';

const dir=await mkdtemp(join(tmpdir(),'lorekeep-run-'));
const store=await openStore({file:join(dir,'test.sqlite'),seed:()=>Object.assign(createCampaign('Test world','Bay'),exploreFixture().c)});
const server=await createCampaignServer(store);server.listen(0,'127.0.0.1');await once(server,'listening');
const b=await createRequire(import.meta.url)('playwright').chromium.launch({channel:'chrome',headless:true});
const p=await b.newPage({viewport:{width:1440,height:910}});
const errors=[];
p.setDefaultTimeout(4500);
p.on('pageerror',e=>errors.push(e.message));
const q=s=>p.locator(s);
const doIt=async (name,key)=>q('[data-do="'+name+'"]'+(key!==undefined?'[data-id="'+key+'"]':'')).first().click();
const fill=(name,val)=>q('dialog [name="'+name+'"]').fill(val);
const select=(name,val)=>q('dialog [name="'+name+'"]').selectOption(val);
const live=()=>store.read().campaigns[0];
async function submit(stays=false) {
  await q('dialog button[type=submit]').click();
  if(!stays) await q('dialog').waitFor({state:'hidden'});
}
const shots=async name=>{if(process.env.RUN_SCREEN)await p.screenshot({path:join(process.env.RUN_SCREEN,name+'.png')});};
try {
 await p.goto('http://127.0.0.1:'+server.address().port+'/#run');
 await doIt('srStart');await fill('name','Opening night');await submit();
 assert(live().run.started);
 assert.equal(await q('#session-rail [data-id=assistant]').count(),0);
 assert.equal(await q('#session-rail [data-do=checkpoints]').count(),1);
 await doIt('srTab','plan');await doIt('srTask','tasks');await fill('text','Plan the bridge');await submit();
 await doIt('srCard');await fill('name','Gate');await fill('text','DM only');await submit();
 await doIt('srVisit');await q('.sr-person').first().waitFor();
 await shots('session');
 await doIt('srNote');await fill('text','Found a gate');await q('dialog [name=shared]').check();await submit();
 await doIt('mechanisms','');await doIt('mechanismAdd');
 await fill('name','The hidden knock');await select('source','door');await select('when','puzzle');
 await fill('answer','Oak,Elm');await select('effect','open');await submit();
 await doIt('mechanisms','');await doIt('mechanismRun');await fill('answer','Oak,Elm');await submit(true);
 await q('dialog [data-do=mechanismAdd]').waitFor();await doIt('close');
 assert.equal(live().interiors[0].floors[0].objects.find(o=>o.id==='door').doorState,'open');
 await doIt('srTab','log');await doIt('srFinish');
 assert.equal(await q('dialog [name=summary]').inputValue(),'Found a gate');
 await submit();
 assert.equal(live().entries.at(-1).visible,false);
 await doIt('srTab','table');await doIt('checkpoints');await doIt('restoreCheckpoint');await submit();
 assert(!live().run);
 assert.equal(live().interiors[0].floors[0].objects.find(o=>o.id==='door').doorState,undefined);
 assert.deepEqual(errors,[]);
 console.log('PASS session plan, live private desk, puzzle resolution, public recap draft and campaign restore');
} catch(error) {
 console.error(errors,await q('body').innerText().then(s=>s.slice(-950)));await shots('failed');throw error;
} finally {await b.close();await new Promise(r=>server.close(r));store.close();await rm(dir,{recursive:true,force:true});}
