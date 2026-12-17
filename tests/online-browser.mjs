// The only real network requests go to a disposable server on loopback.
// Chrome sees an HTTPS origin for the guest, including its Secure session cookie.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { tableServer } from './table-fixture.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
let origin='https://forest-river-table.trycloudflare.com';
let count=0,local,stops=0;
const table=await tableServer(undefined,{
  available:()=>true,
  start:async ({port,signal})=>{
    if(!count++)await new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('Canceled')),{once:true}));
    local='http://127.0.0.1:'+port;
    return {origin,async close(){stops++;}};
  },
});
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const host=await browser.newPage({viewport:{width:1440,height:940}});
const guest=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
for (const p of [host,guest]) {
  p.setDefaultTimeout(7500);
  p.on('pageerror',err=>errors.push(err.message));
}
const room=k=>host.locator('[data-room="'+k+'"]');
const shot=async label=>{if(process.env.ONLINE_SHOTS)await host.screenshot({path:'.test-output/online-'+label+'.png',fullPage:true});};
try {
  await host.goto(table.base+'/#players');
  await room('online').waitFor();
  await shot('desk');
  await host.setViewportSize({width:390,height:844});
  await room('online').click();
  await room('cancelOnline').waitFor();
  await shot('mobile');
  assert(await room('submit').isDisabled());
  await room('cancelOnline').click();
  await room('online').waitFor();
  assert.equal((await table.manage('status')).data.running,false);
  await host.setViewportSize({width:1440,height:940});
  const scenes=host.locator('[name=scene]');
  await scenes.selectOption(await scenes.locator('option').filter({hasText:'Inn · Hall'}).first().getAttribute('value'));
  await room('online').click();
  await room('invite').waitFor();
  assert.equal(await host.locator('.online-live').count(),1);
  await shot('live');
  await room('invite').click();
  await host.locator('dialog [name=name]').fill('Finch');
  await host.locator('dialog [name=characterId]').selectOption('b');
  await host.locator('dialog button[type=submit]').click();
  const url=await host.locator('#invite-link').inputValue();
  assert(url.startsWith(origin+'/#join='));
  await host.keyboard.press('Escape');
  console.log('PASS Host Online, cancel, phone layout, published scene and personal invitation');

  const requests=[];
  await guest.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url());
    if(u.origin!==origin)return route.abort();
    const headers=await req.allHeaders();
    requests.push([req.url(),req.postData(),headers]);
    delete headers.host;
    delete headers['content-length'];
    const res=await fetch(local+u.pathname+u.search,{
      method:req.method(),headers,body:req.postDataBuffer()||undefined,
    });
    const data=Buffer.from(await res.arrayBuffer());
    await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:data});
  });
  await guest.goto(url);
  await guest.locator('#accept').tap();
  await guest.locator('#table-map canvas[tabindex]').waitFor();
  assert(!guest.url().includes('#join'));
  assert.doesNotMatch(await guest.content(),/PRIVATE LORE|Secret Ruler|PRIVATE ALIAS/);
  assert.equal(await guest.locator('[data-room=online],.npc-roster').count(),0);
  await guest.reload();
  await guest.locator('#table-map canvas[tabindex]').waitFor();
  const session=(await guest.context().cookies()).find(c=>c.name==='__Host-lorekeep');
  assert(session?.secure&&session.httpOnly);
  const codex=async()=>guest.locator('.guest-nav [data-id=codex]').tap();
  const names=()=>guest.locator('.private-names summary').tap();
  await codex();
  await guest.locator('#shared-list .mini').filter({hasText:'Masked guest'}).tap();
  await guest.locator('#npc-tag').fill('Pine-Cardinal');
  await guest.locator('#npc-tag').press('Enter');
  await names();
  const downloaded=guest.waitForEvent('download');
  await guest.locator('#names-download').tap();
  const file=await readFile(await (await downloaded).path());
  await guest.goto('about:blank');
  await room('stop').click();
  await host.locator('dialog button[type=submit]').click();
  await room('online').waitFor();
  assert.equal(stops,1);
  assert.equal((await table.manage('status')).data.running,false);
  assert.deepEqual(errors,[]);
  console.log('PASS Mobile guest joins over simulated HTTPS, secure cookie survives reload, DM data stays private and closing stops the connection');
  origin='https://new-fresh-link.trycloudflare.com';
  await room('online').click();
  await room('member').filter({hasText:'Finch'}).click();
  await host.locator('[data-do=roomReissue]').click();
  await host.getByRole('button',{name:'Replace',exact:true}).click();
  const next=await host.locator('#invite-link').inputValue();
  assert(next.startsWith(origin+'/#join='));
  await guest.goto(next);
  await guest.locator('#accept').tap();
  await codex();
  assert.equal(await guest.locator('.private-tag').count(),0);
  await names();
  await guest.locator('#names-file').setInputFiles({name:'names.json',mimeType:'application/json',buffer:file});
  await guest.getByText('Pine-Cardinal',{exact:true}).waitFor();
  assert.doesNotMatch(JSON.stringify(requests),/Pine-Cardinal/);
  assert.doesNotMatch(JSON.stringify(table.store.read()),/Pine-Cardinal/);
  assert.deepEqual(errors,[]);
  console.log('PASS New address, remembered seat and browser-only private name transfer');
} catch(error) {
  console.error(errors,(await guest.locator('body').innerText({timeout:500}).catch(()=>'' )).slice(0,200));
  throw error;
} finally {
  await browser.close();
  await table.close();
}

