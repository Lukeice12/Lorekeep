import { createRequire } from 'node:module';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';
import { setWeather } from '../public/world-clock.mjs';
import { exploreFixture } from './explore-fixture.mjs';

const dir=await mkdtemp(join(tmpdir(),'lorekeep-adventure-'));
const store=await openStore({file:join(dir,'test.sqlite')});
const state=store.read(), c=state.campaigns[0], {entries,plan}=exploreFixture();
c.interiors=[plan];c.entries.push(...entries);setWeather(c,'Snow');store.write(state);
const ai={connected:()=>true,ask:async ({prompt})=>JSON.stringify(prompt.includes('Design a connected dungeon') ?
  {kind:'dungeon',name:'Blue window',seed:'cobalt',size:'small',density:'balanced',levels:2,theme:'arcane',notes:'SECRET sapphire key',fog:false} :
  {name:'The last feather',notes:'Find a raven',objectives:['Reach the roost'],visible:true,id:'Guard'}),close(){}};
const server=await createCampaignServer(store,undefined,ai,{guestPort:0});
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({channel:'chrome',headless:true});
const dm=await browser.newPage({viewport:{width:1440,height:910}}), guest=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];
for(const p of [dm,guest]){
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
}
const db=()=>store.read().campaigns[0];
const q=s=>dm.locator(s);
const field=name=>q('#modal [name="'+name+'"]');
const submit=async()=>{
  await q('#modal [type=submit]').click();
  await q('#modal[open]').waitFor({state:'hidden'});
};
const nav=async k=>q('aside [data-do=nav][data-id="'+k+'"]').click();
const management=async (action,payload)=>{
  const reply=await fetch(origin+'/api/room',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({action,campaignId:c.id,...payload})});
  assert.equal(reply.status,200);return reply.json();
};
const shot=async(name,p=dm)=>{
  if(process.env.LOREKEEP_SHOTS) await p.screenshot({path:'.test-output/adventure-'+name+'.png'});
};
async function checkHoverName(page, token) {
  const canvas = page.locator('.stage canvas[tabindex]');
  await page.waitForFunction(() => document.querySelector('.stage canvas[tabindex]')?.getContext('2d').getTransform().a > 1);
  const [x,y] = await canvas.evaluate((el, o) => {
    const b = el.getBoundingClientRect();
    const p = el.getContext('2d').getTransform().transformPoint(new DOMPoint(o.x,o.y));
    return [b.x+p.x*b.width/el.width, b.y+p.y*b.height/el.height];
  }, token);
  await page.mouse.move(x, y);
  // An empty dark badge used to look like a valid hover to DOM-only tests.
  // Count light glyph pixels inside the badge, clear of the border and handle.
  await page.waitForFunction(o => {
    const el = document.querySelector('.stage canvas[tabindex]');
    const g = el.getContext('2d');
    const p = g.getTransform().transformPoint(new DOMPoint(o.x,o.y+o.w/2));
    const {data} = g.getImageData(p.x-49,p.y+13,98,18);
    let ink = 0;
    for (let i=0; i<data.length; i+=4)
      if (data[i]>210 && data[i+1]>200 && data[i+2]>155) ink++;
    return ink > 55;
  }, token);
}
try{
  const {origin:table}=await management('start',{address:'127.0.0.1',scene:{type:'floor',bid:'peak',fid:'hall'},combat:true,discord:''});
  const {token}=await management('invite',{name:'Rae',characterId:'Scout',role:'player'});
  await guest.goto(table+'/#join='+token);
  await guest.locator('#accept').click();
  await guest.locator('.stage canvas[tabindex]').waitFor();
  await dm.goto(origin+'/#builder');
  const tokens=plan.floors[0].objects.filter(o=>o.kind==='token');
  await checkHoverName(dm,tokens.find(o=>o.entryId==='Scout'));
  await q('[data-do=night]').click();
  await q('.stage.night').waitFor();
  await checkHoverName(dm,tokens.find(o=>o.entryId==='Guard'));
  await guest.locator('.stage.night').waitFor();
  await checkHoverName(guest,tokens.find(o=>o.entryId==='Scout'));
  await q('[data-do=night]').click();
  await q('.stage:not(.night)').waitFor();
  console.log('PASS Readable character and NPC hover labels in daylight, night and mobile player view');
  await q('[data-tactic=battle]').click();
  await q('[data-add]').selectOption('Scout');
  await field('initiative').fill('15');
  await field('maxHp').fill('32');
  await q('.battle-resources summary').click();await field('temporary').fill('3');
  await field('concentration').fill('Light');await submit();
  await q('[data-tactic=damage]').click();await field('amount').fill('8');await submit();
  assert.equal(db().combat.combatants[0].hp,27);
  await q('[data-tactic=walk]').click();
  const [x,y]=await q('.stage canvas[tabindex]').evaluate(canvas=>{
    const b=canvas.getBoundingClientRect();
    const point=canvas.getContext('2d').getTransform().transformPoint(new DOMPoint(6.5,7.5));
    return [b.x+point.x*b.width/canvas.width,b.y+point.y*b.height/canvas.height];
  });
  await dm.mouse.click(x,y);
  await q('[data-tactic=step]').click();
  await q('.tactic-move').filter({hasText:'20 ft left'}).waitFor();
  assert.equal(db().combat.combatants[0].feetMoved,10);
  assert.equal(db().interiors[0].floors[0].objects.find(o=>o.entryId==='Scout').x,6.5);
  const [tx,ty]=await q('.stage canvas[tabindex]').evaluate(canvas=>{
    const b=canvas.getBoundingClientRect();
    const point=canvas.getContext('2d').getTransform().transformPoint(new DOMPoint(7.5,7.5));
    return [b.x+point.x*b.width/canvas.width,b.y+point.y*b.height/canvas.height];
  });
  await dm.mouse.move(x,y);await dm.mouse.down();await dm.mouse.move(tx,ty,{steps:5});await dm.mouse.up();
  await q('.tactic-move').filter({hasText:'15 ft left'}).waitFor();
  await q('header [data-w=undo]').click();
  await q('.tactic-move').filter({hasText:'20 ft left'}).waitFor();
  assert.equal(db().combat.combatants[0].feetMoved,10);
  await q('header [data-w=redo]').click();
  await q('.tactic-move').filter({hasText:'15 ft left'}).waitFor();
  await q('[data-add]').selectOption('Guard');
  await field('initiative').fill('11');await field('concealed').check();await submit();
  await q('[data-tactic=next]').click();
  await q('.tactic-actor.current').filter({hasText:'Guard'}).waitFor();
  await shot('combat');
  const snapshot=async()=>await (await guest.request.get(table+'/api/table')).json();
  assert.equal((await snapshot()).combat.order.length,1);
  assert.doesNotMatch(JSON.stringify((await snapshot()).combat),/Guard|Light|SECRET/);
  await q('[data-tactic=measure]').click();await q('[data-area]').selectOption('circle');
  const b=await q('.stage canvas[tabindex]').boundingBox();
  await dm.mouse.click(b.x+b.width*.38,b.y+b.height*.53);
  await q('[data-tactic=share]').click();
  await q('[data-tactic=share]').waitFor({state:'hidden'});
  assert.equal((await snapshot()).scene.interiors[0].floors[0].template.type,'circle');
  await q('[data-tactic=measure]').click();await q('[data-tactic=unshare]').click();
  await q('[data-tactic=unshare]').waitFor({state:'hidden'});
  assert.equal(db().interiors[0].floors[0].template,undefined);
  console.log('PASS On-map initiative, temporary HP, hidden turns and shared spell area');
  await q('header [data-do=nav][data-id=atlas]').click();
  await q('aside .nav-extra:not([open]) summary').click();await nav('atmosphere');
  await q('[data-art="5"]').click();await q('[data-field=title]').fill('Northward');
  await q('[data-field=body]').fill('Boots crunch on the frozen road.');
  await q('.listen').click();
  await q('.listen[aria-pressed=true]').waitFor();
  await q('[data-scene=preview]').click();await q('.arrival button').click();
  assert.equal((await snapshot()).scene.mood.cue,undefined);
  await shot('director');
  await q('[data-scene=show]').click();await q('[data-scene=stop]').waitFor();
  await guest.bringToFront();
  await guest.locator('.arrival h2').filter({hasText:'Northward'}).waitFor();await shot('arrival',guest);
  await guest.locator('.arrival button').click();
  await guest.locator('.atmo-dock summary').click();
  await guest.locator('.listen[aria-pressed=false]').waitFor();
  await guest.locator('.motion-switch').click();
  assert.equal(await guest.locator('.weather-layer').getAttribute('data-weather'),'');
  await dm.bringToFront();await q('[data-scene=stop]').click();
  await q('[data-scene=stop]').waitFor({state:'hidden'});
  assert.equal((await snapshot()).scene.mood.cue,undefined);
  console.log('PASS Scene card preview, presentation, opt-in sound and independent reduced motion');
  await nav('combat');await q('[data-do=encounterPlan]').click();
  await field('creature').fill('wolf');await q('.encounter-choices [data-delta="1"]').first().click();
  await field('enemyInit').fill('9');await submit();assert.equal(db().combat.combatants.length,3);
  assert.equal(db().entries.at(-1).visible,false);
  await nav('settings');
  await q('[data-do=aiSetting][data-id=check]').click();
  await q('[data-do=aiSetting][data-id=enable]').click();
  await nav('assistant');await q('[data-do=template][data-id="8"]').click();
  await q('[data-do=ask]').click();await submit();await q('[data-do=saveAI][data-id=quest]').click();
  assert.equal(await field('name').inputValue(),'The last feather');
  assert.equal(await field('objectives').inputValue(),'Reach the roost');
  assert(!await field('visible').isChecked());await submit();
  const saved=db().entries.find(e=>e.name==='The last feather');
  assert(saved&&!saved.visible&&saved.id!=='Guard');
  await nav('assistant');await q('[data-do=template][data-id="11"]').click();
  await q('[data-do=ask]').click();await submit();
  await q('[data-do=mapProposal]').click();
  assert.equal(await q('.gen-fields [name=brief]').inputValue(),'SECRET sapphire key');
  assert.equal(await q('.gen-fields [name=fog]').isChecked(),true);
  assert.equal(db().interiors.length,1);
  await q('[data-generator=save]').click();
  await q('.stage canvas[tabindex]').waitFor();
  assert.equal(db().interiors.at(-1).floors.length,2);
  assert.match(db().interiors.at(-1).floors[0].objects[0].note,/sapphire key/);
  await q('header [data-w=preview]').click();
  assert.doesNotMatch(await q('body').innerText(),/sapphire key/);
  assert.deepEqual(errors,[]);
  console.log('PASS Budget planner, reviewed AI quest and dungeon drafts, untrusted visibility ignored');
} catch(error) {
  console.error(errors,(await q('body').innerText()).slice(-720),(await guest.locator('body').innerText()).slice(-250));
  await shot('error');throw error;
} finally {
  await browser.close();await new Promise(resolve=>server.close(resolve));store.close();
  await rm(dir,{recursive:true,force:true,maxRetries:3});
}
