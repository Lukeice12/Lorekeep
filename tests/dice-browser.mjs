// Real DM and mobile player in isolated profiles, synthetic Beyond PDF.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright'), {PDFDocument}=require('pdf-lib');
async function pdf(name) {
  const doc=await PDFDocument.create(), pg=doc.addPage(), form=doc.getForm();
  let y=755;
  for(const [key,value] of Object.entries({
    CharacterName:name, ClassLevel:'Paladin 5', AC:'16',HPMax:'46', Initiative:'+2', STR:'18', DEX:'14',
    'Wpn Name':'Lionheart*','Wpn1 AtkBonus':'+7','Wpn1 Damage':'2d6+4 Slashing','Wpn Notes 1':'Martial, Heavy, Two-Handed',
    'Wpn Name 2':'Unarmed Strike','Wpn2 AtkBonus ':'+7','Wpn2 Damage ':'5 Bludgeoning',
  })) {
    const field=form.createTextField(key);
    field.setText(value);
    field.addToPage(pg,{x:20,y:y-=36,width:300,height:24});
  }
  return {name:'sheet.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};
}
const dir=await mkdtemp(join(tmpdir(),'lorekeep-dice-'));
const store=await openStore({file:join(dir,'dice.sqlite')});
const server=await createCampaignServer(store,undefined,undefined,{guestPort:0});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
async function page(width,height) {
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  return p;
}
const dm=await page(1400,900), player=await page(390,844);
const click=(p,selector)=>p.locator(selector).first().click();
const submit=p=>click(p,'#modal button[type=submit]');
const shot=(p,name)=>process.env.LOREKEEP_DICE_SHOTS && p.screenshot({path:join(process.env.LOREKEEP_DICE_SHOTS,name+'.png')});
const close=p=>click(p,'#dice-tray [data-do=close]');
async function exercise(p,role) {
  const attacks=p.locator('.sheet-attack');
  await attacks.nth(1).waitFor();
  assert.match(await attacks.first().innerText(),/Lionheart/);
  const bonus=attacks.first().locator('[data-id="1d20+7"]');
  assert.equal(await bonus.innerText(),'+7');
  await bonus.scrollIntoViewIfNeeded();
  await shot(p,role+'-sheet');
  await bonus.click();
  const tray=p.locator('#dice-tray');
  const formula=tray.locator('[name=formula]');
  assert.equal(await formula.inputValue(),'1d20+7');
  await tray.locator('.roll strong').waitFor();
  const total=Number(await tray.locator('.roll strong').innerText());
  assert(total>=8 && total<=27);
  assert.match(await tray.innerText(),/Lionheart\* · To hit/);
  assert((await tray.evaluate(d=>d.scrollWidth-d.clientWidth))<2);
  assert((await tray.locator('canvas').evaluate(c=>c.width>160 && c.height>150)));
  await shot(p,role+'-dice');
  await click(p,'.tray-damage');
  assert.equal(await formula.inputValue(),'2d6+4');
  await tray.locator('.roll strong').waitFor();
  const damage=Number(await tray.locator('.roll strong').innerText());
  assert(damage>=6 && damage<=16);
  if(role==='player'){
    await click(p,'[data-share]');
    await tray.getByText('Shared with party',{exact:true}).waitFor();
  } else assert.equal(await tray.locator('[data-share]').count(),0);
  await close(p);
  await attacks.nth(1).locator('[data-id="5"]').click();
  assert.equal(await tray.locator('.roll strong').innerText(),'5');
  await close(p);
  await click(p,'.sheet-checks [data-id="1d20+4"]');
  await click(p,'#dice-tray [data-mode=advantage]');
  await click(p,'.tray-roll');
  await tray.locator('.roll strong').waitFor();
  assert.match(await tray.locator('.roll').innerText(),/advantage/);
  await p.keyboard.press('Escape');
  await tray.waitFor({state:'detached'});
  console.log('PASS '+role+' PDF attack, +7 to hit, 2d6+4, fixed damage, ability check and advantage');
}

try {
  await dm.goto(origin);
  await click(dm,'aside [data-id=character]');
  await click(dm,'[data-do=pdf]');
  await dm.locator('#modal input[type=file]').setInputFiles(await pdf('Fiona'));
  await submit(dm);
  await dm.locator('#modal [name="attackHit0"]').waitFor({state:'attached'});
  const unarmed = dm.locator('[data-review-attack="1"]');
  await unarmed.uncheck();
  assert.equal(await dm.locator('[name=attackName1]').count(),0);
  await unarmed.check();
  await click(dm,'[data-attack-add]');
  await dm.locator('[name=attackName2]').fill('Temp');
  await click(dm,'[data-attack-row="2"] [data-attack-remove]');
  await submit(dm);
  await dm.locator('#modal').waitFor({state:'hidden'});
  const pc=store.read().campaigns[0].entries.find(e=>e.name==='Fiona');
  assert.equal(pc.attacks[0].hit,7);
  await click(dm,'[data-do=detail][data-id="'+pc.id+'"]');
  await exercise(dm,'dm');
  await click(dm,'#modal [data-hero=close]');
  await click(dm,'header [data-do=dice]');
  await dm.waitForFunction(()=>document.querySelector('#dice-tray canvas')?.width>300);
  await dm.waitForTimeout(300);
  await shot(dm,'free-dice');
  await close(dm);
  await click(dm,'aside [data-do=nav][data-id=players]');
  await dm.locator('[name=address]').selectOption('127.0.0.1');
  await click(dm,'[data-room=submit]');
  await click(dm,'[data-room=invite]');
  await dm.locator('#modal [name=name]').fill('Guest');
  await dm.locator('#modal [name=role]').selectOption('player');
  await submit(dm);
  await player.goto(await dm.locator('#invite-link').inputValue());
  await click(player,'#accept');
  await click(player,'[data-do=edit][data-id=pdf]');
  await player.locator('#modal input[type=file]').setInputFiles(await pdf('Marin'));
  await player.locator('#parsed').filter({hasText:'Stats imported'}).waitFor();
  await submit(player);
  await exercise(player,'player');
  assert.equal(store.read().campaigns[0].entries.find(e=>e.name==='Marin').attacks[1].damage,'5');
  await click(player,'.guest-nav [data-do=dice]');
  await click(player,'#dice-tray [data-id="12"]');
  await player.locator('#dice-tray .roll').waitFor();
  await close(player);
  assert.deepEqual(errors,[]);
  console.log('PASS Desktop and mobile dice tray, sheet remains underneath, deliberate sharing and no script errors');
} catch (error) {
  for (const [page,name] of [[dm,'dm'],[player,'player']]) {
    await shot(page,name+'-error');
    console.error(name,(await page.locator('body').innerText()).slice(-400));
  }
  console.error(errors);
  throw error;
} finally {
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
  store.close();
  await rm(dir,{recursive:true,force:true,maxRetries:5});
}
