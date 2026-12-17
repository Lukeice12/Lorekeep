import {createRequire} from 'node:module';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCampaignServer} from '../server.mjs';
import {openStore, InputError} from '../lib/state.mjs';
import {createBeyondService} from '../lib/beyond.mjs';
import {image} from './table-fixture.mjs';
import {checkUpload} from '../lib/portraits.mjs';

const dir=await mkdtemp(join(tmpdir(),'lorekeep-beyond-'));
const store=await openStore({file:join(dir,'test.sqlite')});
let strength=17;
const calls=[];
const provider={readPortrait:async()=>image,fetchCharacter: async id=>{
  calls.push(id);
  if(id==='404') throw new InputError('Private sheet',403);
  return {id:Number(id),name:id==='701'?'Elara Willow':'Perrin Thorn', currentXp:900,
    race:{fullName:'Elf'},classes:[{level:3,definition:{name:'Ranger',hitDice:10}}],
    stats:[strength,14,16,12,16,10].map((value,i)=>({id:i+1,value})),baseHitPoints:18,
    removedHitPoints:3,temporaryHitPoints:2,modifiers:{class:[{type:'proficiency',subType:'perception'}]},
    currencies:{gp:37},inventory:[{quantity:2,definition:{name:'Moonstone'}}],
    background:id==='701'?{definition:{id:62,name:'Guide',featureName:'Magic Initiate',featureIsFeat:true}}:
      {hasCustomBackground:true,customBackground:{name:'Tide runner',description:'<p>Raised on a ferry.</p>',
        featuresBackground:{featureName:'Find a route',featureDescription:'An old chart points the way.'}}},
    traits:id==='701'?{}:{personalityTraits:'I count the waves.',bonds:'The river',flaws:'Always in a rush'},
    classSpells:[{spells:[{definition:{name:'Longstrider',level:1}}]}],
    notes:{backstory:'The long road\nHome',allies:'Watch',dmNotes:'UNSAFE_PRIVATE_DMA'},username:'SECRET_ACCOUNT'};
}};
const server=await createCampaignServer(store,undefined,undefined,{guestPort:0,beyond:provider});
const service=createBeyondService(store,()=>{},provider);
server.listen(0,'127.0.0.1');await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({channel:'chrome',headless:true});
const errors=[];
async function page(width,height) {
  const page=await browser.newPage({viewport:{width,height}});
  page.setDefaultTimeout(5800);
  page.on('pageerror',err=>errors.push(err.message));
  return page;
}
const dm=await page(1400,900), player=await page(390,844);
const click=(p,s)=>p.locator(s).first().click();
const field=(p,name)=>p.locator('#modal [name="'+name+'"]');
const submit=async p=>{
  await click(p,'#modal [type=submit]');
  await p.locator('#modal').waitFor({state:'hidden'});
};
const find=id=>store.read().campaigns[0].entries.find(e=>e.beyondSync?.id===id);
const shot=(p,name)=>process.env.SHEET_SHOTS && p.screenshot({path:join(process.env.SHEET_SHOTS,name+'.png')});
async function load(p,url) {
  await field(p,'beyond').fill(url);
  await p.locator('[data-link-note]').filter({hasText:'Loaded'}).waitFor();
  assert.equal(await field(p,'stat0').inputValue(),String(strength));
  assert.equal(await field(p,'detail.coins.gp').inputValue(),'37');
  assert.equal(await field(p,'detail.inventory.0.name').inputValue(),'Moonstone');
  await p.locator('[data-beyond-avatar] img').waitFor();
  assert.equal(await field(p,'linkPortrait').inputValue(),image);
  assert.equal(await field(p,'vital.temporary').inputValue(),'2');
  assert(await field(p,'autoBeyond').isChecked());
  assert(await p.locator('#modal .modal-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
}
try {
  await dm.goto(origin);
  const imp=dm.locator('aside [data-do=beyond]');
  await imp.waitFor();
  assert((await imp.boundingBox()).y<480);
  assert(!await dm.locator('aside [data-id=atmosphere]').isVisible());
  await imp.click();
  await field(dm,'beyond').fill('https://www.dndbeyond.com/characters/404');
  await dm.locator('[data-link-note]').filter({hasText:'Private sheet'}).waitFor();
  assert.equal(find('404'),undefined);
  await load(dm,'https://www.dndbeyond.com/characters/701/shortCode?ignore=me');
  assert.equal(await field(dm,'name').inputValue(),'Elara Willow');
  assert.match(await dm.locator('[data-note-summary]').textContent(),/2 from Beyond/);
  assert.match(await dm.locator('[data-show-note=background]').textContent(),/Guide/);
  await shot(dm,'import-character');
  await click(dm,'[data-show-note=background]');
  assert.equal(await dm.evaluate(()=>document.activeElement.name),'detail.background');
  assert.equal(await field(dm,'originStory').inputValue(),'');
  await click(dm,'[data-note-summary]');
  await click(dm,'[data-show-note=backstory]');
  assert.equal(await dm.evaluate(()=>document.activeElement.name),'detail.backstory');
  await field(dm,'stat1').fill('19');
  await submit(dm);
  const elara=find('701');
  assert(elara && elara.scores[1]===19 && elara.resources.temporary===2);
  assert.equal(elara.beyond,'https://www.dndbeyond.com/characters/701');
  assert.equal(elara.beyondPortrait,checkUpload(image));
  assert.equal(elara.details.backstory,'The long road\nHome');
  assert.equal(elara.details.background,'Guide');
  assert.equal(elara.details.backgroundInfo.feat,'Magic Initiate');
  assert.ok(!elara.originStory);
  assert.equal(elara.details.allies,'Watch');
  assert.doesNotMatch(JSON.stringify(elara),/SECRET_ACCOUNT|UNSAFE_PRIVATE_DMA|ignore=me|shortCode/);
  await shot(dm,'characters-page');
  await click(dm,'[data-do=detail][data-id="'+elara.id+'"]');
  await dm.locator('.hs-skills').waitFor();
  await shot(dm,'linked-skills');
  await click(dm,'.hs-skills [data-do=sheetRoll]');
  await dm.locator('#dice-tray .roll strong').waitFor();
  await click(dm,'#dice-tray [data-do=close]');
  await click(dm,'#modal [data-hero=close]');
  console.log('PASS Prominent import, unavailable link recovery, DM review, private sheet fields and clickable skill rolls');
  await click(dm,'aside [data-do=nav][data-id=players]');
  await dm.locator('[name=address]').selectOption('127.0.0.1');
  await click(dm,'[data-room=submit]');
  await click(dm,'[data-room=invite]');
  await field(dm,'name').fill('Guest');
  await field(dm,'role').selectOption('player');
  await click(dm,'#modal [type=submit]');
  await player.goto(await dm.locator('#invite-link').inputValue());
  await click(player,'#accept');
  await click(player,'[data-do=beyond]');
  await load(player,'https://ddb.ac/characters/702/share');
  assert.match(await player.locator('[data-show-note=background]').textContent(),/Tide runner/);
  assert.equal(await field(player,'originStory').count(),0);
  await shot(player,'mobile-import');
  await field(player,'vital.hp').fill('12');
  await player.getByRole('button',{name:'Story',exact:true}).click();
  await field(player,'detail.notes').fill('Find the archivist');
  await field(player,'detail.allies').fill('Guard <img src=x>');
  await submit(player);
  await player.locator('.hs-sync').waitFor();
  assert.equal(find('702').details.notes,'Find the archivist');
  assert.equal(find('702').beyondPortrait,checkUpload(image));
  await player.locator('.hs-face img[src="'+checkUpload(image)+'"]').waitFor();
  assert.equal(find('702').resources.hp,12);
  await shot(player,'mobile-linked');
  await click(player,'[data-hero=origin]');
  const bio=player.locator('.hs-bio');
  for (const text of ['Tide runner','Raised on a ferry.','Find a route','I count the waves.','The long road','The river','Always in a rush'])
    assert.ok((await bio.innerText()).includes(text),text);
  await click(player,'.hs-origin-name');
  await player.locator('.hero-drawer').filter({hasText:'An old chart points the way.'}).waitFor();
  await click(player,'[data-panel-action=close]');
  await click(player,'[data-hero=tab][data-value=actions]');
  const before=store.revision();
  await service.scan();
  assert.equal(store.revision(),before,'unchanged sync should not write');
  strength=18;
  await service.scan();
  assert.equal(find('702').scores[0],18);
  assert.equal(find('701').scores[1],19);
  assert.equal(find('702').resources.hp,12);
  assert.equal(find('702').details.notes,'Find the archivist');
  await player.waitForFunction(()=>document.querySelector('.sheet-checks')?.innerText.includes('18'));
  await click(player,'[data-hero=beyond]');
  await player.locator('[data-link-note]').filter({hasText:'Kept'}).waitFor();
  assert.equal(await field(player,'vital.hp').inputValue(),'12');
  await click(player,'[data-note-summary]');
  await click(player,'[data-story=allies] summary');
  const compare=player.locator('[data-story=allies]');
  await compare.locator('[data-local]').filter({hasText:'Guard <img src=x>'}).waitFor();
  assert.equal(await compare.locator('img').count(),0);
  assert.equal(await compare.locator('[data-remote]').textContent(),'Watch');
  await compare.scrollIntoViewIfNeeded();
  await shot(player,'mobile-import-notes');
  assert(await player.locator('#modal .modal-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await click(player,'[data-copy-note=allies]');
  assert.equal(await field(player,'detail.allies').inputValue(),'Watch');
  await click(player,'[data-copy-note=allies]');
  assert.equal(await field(player,'detail.allies').inputValue(),'Guard <img src=x>');
  await click(player,'[data-copy-note=allies]');
  assert.equal(await field(player,'vital.hp').inputValue(),'12');
  assert.equal(await field(player,'detail.notes').inputValue(),'Find the archivist');
  await submit(player);
  assert.equal(find('702').details.allies,'Watch');
  assert.equal(find('702').details.backgroundInfo.feature,'Find a route');
  assert.equal(find('702').details.traits,'I count the waves.');
  assert.ok(!find('702').originStory);
  console.log('PASS DM and player import reviews, private custom origin, traits, feature details and full-edit persistence');
  assert.equal(find('702').details.notes,'Find the archivist');
  assert.equal(find('702').resources.hp,12);
  console.log('PASS Review imported writing, jump to a field and restore one note without resetting HP or other notes');
  await click(player,'[data-hero=beyond]');
  await player.locator('[data-link-note]').filter({hasText:'Kept'}).waitFor();
  await click(player,'[data-reset-beyond]');
  assert.notEqual(await field(player,'vital.hp').inputValue(),'12');
  await field(player,'autoBeyond').uncheck();
  await submit(player);
  assert.equal(find('702').beyondSync.paused,true);
  strength=20;
  await service.scan();
  assert.equal(find('702').scores[0],18);
  assert.equal(find('701').scores[0],20);
  assert.deepEqual(errors,[]);
  console.log('PASS Mobile link, assignment, HP and notes, automatic refresh, local overrides, reset and pause');
} catch (e) {
  for (const [page,name] of [[dm,'dm'],[player,'player']]) {
    await shot(page,'failure-'+name);
    console.error(name,await page.locator('.form-error,[data-link-note]').allTextContents());
  }
  console.error(errors);
  throw e;
} finally {
  service.close();await browser.close();
  await new Promise(resolve=>server.close(resolve));
  store.close();await rm(dir,{recursive:true,force:true,maxRetries:4});
}
