// Disposable browser session for map editor regressions. Use real SQLite writes.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { createCampaign } from '../public/shared.mjs';
import { makePlan } from '../public/interiors/model.mjs';

export async function workshopSession(name,seedMap,run,{width=1440,height=900,w=28,h=20}={}) {
  const { chromium }=createRequire(import.meta.url)('playwright');
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-workshop-'));
  const {plan}=makePlan('blank',name,w,h);
  const c={...createCampaign(name,'District'),interiors:[plan]};
  await seedMap(plan.floors[0],plan,c);
  let browser,store,server;
  try {
    store=await openStore({file:join(dir,'test.sqlite'),seed:()=>c});
    server=await createCampaignServer(store);
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({channel:'chrome',headless:true});
    const p=await browser.newPage({viewport:{width,height}});
    const errors=[];
    p.on('pageerror', e=>errors.push(e.stack||e.message));
    p.setDefaultTimeout(7500);
    const q=s=>p.locator(s);
    const edit=(name,key)=>q('[data-w="'+name+'"]'+(key!==undefined?'[data-id="'+key+'"]':'')).first().click();
    const read=()=>store.read().campaigns[0].interiors[0].floors[0].objects;
    const change=async (action,test=()=>true)=>{
      const prior=store.revision();
      await action();
      for(let n=0;n<110;n++) {
        if(store.revision()!==prior&&test(read())){
          // Allow the host's acknowledged write to rebind the inspector.
          await p.waitForTimeout(135);return;
        }
        await p.waitForTimeout(45);
      }
      assert.fail('Map did not save after '+String(action).slice(0,100)+'\n'+errors.join('\n'));
    };
    const point=async(dx=0,dy=0)=>{
      const b=await q('.stage canvas[tabindex]').boundingBox();
      return [b.x+b.width/2+dx,b.y+b.height/2+dy];
    };
    const place=async(...args)=>p.mouse.click(...await point(...args));
    const shot=async label=>{
      if(!process.env.SHEET_SHOTS)return;
      await mkdir(process.env.SHEET_SHOTS,{recursive:true});
      await p.evaluate(()=>document.fonts.ready);
      await p.waitForTimeout(260);
      await p.screenshot({path:join(process.env.SHEET_SHOTS,label+'.png')});
    };
    try {
      await p.goto(origin+'/#builder');
      await q('.stage canvas[tabindex]').waitFor();
      await run({p,q,edit,read,store,change,origin,browser,plan,point,place,shot});
      assert.deepEqual(errors,[]);
    } catch (e) {
      await shot(name.replace(/[^a-z]/gi,'-')+'-failure').catch(()=>{});
      console.error(errors.slice(0,4));throw e;
    }
  }finally{
    await browser?.close();
    server?.close();
    store?.close();
    await rm(dir,{recursive:true,force:true,maxRetries:4});
  }
}
