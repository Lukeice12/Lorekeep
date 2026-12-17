// Run against an isolated SQLite library with a local assistant test double.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import { tableServer } from './table-fixture.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const prompts=[], answers=[];
const app=await tableServer({
  connected:()=>true,
  ask(request){
    prompts.push(request);
    if(!answers.length) throw Error('Unexpected assistant request.');
    return JSON.stringify(answers.shift());
  },
  close(){},
});
let browser,page;
try {
  const state=app.store.read(), c=state.campaigns[0];
  c.entries.push({type:'faction',id:'guild',name:'Stone Guild',tags:[],notes:'',secret:'',summary:'',visible:false});
  app.store.write(state);
  browser=await chromium.launch({channel:'chrome',headless:true});
  page=await browser.newPage({viewport:{width:1280,height:840}});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const rec=()=>app.store.read().campaigns[0];
  const click=name=>page.locator('[data-studio="'+name+'"]').click();
  const tab=name=>page.locator('[data-studio="tab"][data-value="'+name+'"]').click();
  const input=(key)=>page.locator('.study [name="'+key+'"]');
  const output=page.locator('.study-output');
  const apply=async()=>{
    await click('apply');await page.locator('#form [type="submit"]').click();
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    await page.locator('.study-empty').waitFor();
  };
  await page.goto(app.base+'/#studio');
  await input('goal').fill('Revisit the harbor');
  await click('prepare_session');
  assert.match(await output.innerText(),/Revisit the harbor/);
  assert.equal(await page.locator('[data-id=assistant],[data-studio=ask]').count(),0);
  assert.doesNotMatch(await page.locator('.study').innerText(),/assistant|refine with codex/i);
  await click('save_plan');
  assert.equal(rec().entries.some(e=>e.type==='session'),false);
  await apply();
  assert.equal(rec().entries.find(e=>e.type==='session').visible,false);
  await click('suggest_scene_encounter');
  assert.match(await output.innerText(),/XP/);
  await tab('people');await click('improvise_npc');
  assert.match(await output.innerText(),/Secret Ruler/);
  await click('apply_consequences');
  assert.equal(rec().world?.standings.length||0,0);
  await apply();
  assert.equal(rec().world.standings[0].score,25);
  console.log('PASS · Timed session preview, local encounters, NPC rehearsal and politics');
  await tab('workshop');await click('inspect_map_connectivity');
  assert.match(await output.innerText(),/Grid-centre/);
  await input('floorId').selectOption('loft');
  await input('purpose').selectOption('study');
  await click('furnish_building');
  await page.locator('.study-plan rect').first().waitFor();
  await click('discard');
  assert.equal(rec().interiors[0].floors[1].objects.length,1);
  await click('extend_dungeon');
  await apply();
  assert.equal(rec().interiors[0].floors.length,3);
  assert.equal(await input('floorId').inputValue(),rec().interiors[0].floors[2].id);
  await click('generate_loot');
  const preview=await output.innerText();
  await apply();
  const chest=rec().economy.accounts.at(-1);
  assert.equal(chest.open,false);
  assert(chest.items.every(i=>preview.includes(i.name)));
  await page.locator('.study [data-do=checkpoints]').click();
  await page.getByText('Before DM Studio · Private loot chest').waitFor();
  await page.locator('#form [data-do=close]').first().click();
  console.log('PASS · Map analysis, discarded furniture, fogged floor, exact loot roll and checkpoint browser');
  await tab('records');await click('inspect_continuity');
  await input('threadName').fill('Deliver the proof');await input('body').fill('Return the ring.');
  await click('record_promise');await apply();
  await input('query').fill('ring');await click('campaign_history');
  assert.match(await output.innerText(),/Return the ring/);
  await page.locator('aside [data-id=settings]').click();
  await page.locator('[data-do=aiSetting][data-id=check]').click();
  await page.locator('[data-do=aiSetting][data-id=enable]').click();
  await page.locator('aside [data-id=assistant]').waitFor();
  await page.locator('aside [data-id=studio]').click();
  await output.waitFor();
  await page.setViewportSize({width:380,height:820});
  assert(await page.locator('.study').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  await click('ask');
  await page.locator('#assistant-input').waitFor();
  assert.match(await page.locator('#assistant-input').inputValue(),/Return the ring/);
  assert.equal(await page.locator('[name=safe]').isChecked(),false);
  assert.equal(prompts.length,0);
  assert.deepEqual(errors,[]);
  console.log('PASS · Tracked promise and source search, mobile width and staged private assistant prompt');
  await page.setViewportSize({width:1280,height:840});
  async function mock(answer) {
    answers.push(answer);
    await page.locator('[data-do=ask]').click();
    await page.locator('#form [type=submit]').click();
  }
  await mock({action:'furnish_building',purpose:'shrine',wealth:'lavish',reason:'Local marble.',planId:'bad',visible:true});
  await page.getByRole('button',{name:'Review in DM Studio'}).click();
  await click('load');
  assert.equal(await input('purpose').inputValue(),'shrine');
  assert.equal(await input('wealth').inputValue(),'lavish');
  assert.equal(await input('planId').inputValue(),'inn');
  await page.locator('.study [data-do=nav][data-id=assistant]').click();
  await mock({kind:'dungeon',theme:'crypt',size:'small',density:'sparse',name:'The blue hall',seed:'wind',levels:1,notes:'Private study'});
  await page.locator('[data-do=mapProposal]').click();
  await page.locator('[data-generator=save]').click();
  await page.waitForURL(/#builder/);
  const rows=app.store.checkpoints({action:'list',campaignId:app.campaignId}).checkpoints;
  assert.match(rows[0].label,/Before AI map · The blue hall/);
  assert.equal(rec().interiors.at(-1).name,'The blue hall');
  assert.equal(prompts.length,2);
  assert.deepEqual(errors,[]);
  console.log('PASS · Mocked assistant suggestions require DM-selected targets and AI map saves have checkpoints');
} catch(error) {
  if(page) console.error((await page.locator('body').innerText()).slice(-1800));
  throw error;
} finally {
  await browser?.close();
  await app.close();
}
