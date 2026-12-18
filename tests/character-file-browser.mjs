// Desktop windows with isolated profiles, synthetic data and an automated picker.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer,image} from './table-fixture.mjs';
import {traveler} from './character-file-fixture.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const {store,base}=fixture,errors=[],posts=[];
const entries=()=>store.read().campaigns[0].entries;
let browser;
async function desktop(width){
  const p=await browser.newPage({viewport:{width,height:890},acceptDownloads:true});
  p.setDefaultTimeout(9500);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('request',req=>{
    if(req.url().endsWith('/api/sheet/build')&&req.method()==='POST')posts.push(req.postDataJSON());
  });
  return p;
}
const click=(p,s)=>p.locator(s).first().click();
const dialog=p=>p.locator('.hc-dialog[open]');
const close=p=>dialog(p).waitFor({state:'hidden'});
const ready=p=>p.locator('.hero-stage .hero-sheet [data-hero=exportCharacter]').first().waitFor();
async function inspect(p,name){
  await p.evaluate(()=>document.fonts.ready);
  const clipped=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hc-dialog,.hc-dialog .hc-body,.hero-stage,.hs-mast,.hs-tools'))
    .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
  assert.deepEqual(clipped,[],name);
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'character-file-'+name+'.png')});
}
async function download(p,notes){
  await ready(p);await click(p,'[data-hero=exportCharacter]');
  const win=dialog(p);
  assert.equal(await win.locator('[name=notes]').isChecked(),false);
  assert.equal(await win.locator('[name=picture]').isChecked(),true);
  if(notes)await win.locator('[name=notes]').check();
  await inspect(p,notes?'player-export':'dm-export');
  const pending=p.waitForEvent('download');
  await win.locator('[type=submit]').click();
  const file=await pending;
  assert.ok(file.url().startsWith('blob:'+new URL(p.url()).origin+'/'));
  assert.equal(file.suggestedFilename(),'Lorekeep - Marin.lorekeep.json');
  const chunks=[];
  for await(const piece of await file.createReadStream())chunks.push(piece);
  const raw=Buffer.concat(chunks).toString('utf8');
  assert.doesNotMatch(raw,/GM ONLY|PRIVATE LORE|Private companion|private-wolf|api\/assets|East wind/);
  assert.equal(raw.includes('My journal'),notes);
  const parsed=JSON.parse(raw);
  assert.equal(parsed.character.sheetPortrait,image);
  assert.equal(parsed.character.details.spellbook.at(-1).name,'Tidal spark');
  await close(p);
  return parsed;
}
async function choose(p,file){
  const win=dialog(p);
  const picked=p.waitForEvent('filechooser');
  await win.locator('.hc-upload').click();
  const picker=await picked;
  await picker.setFiles({name:'Marin.lorekeep.json',mimeType:'application/json',
    buffer:Buffer.isBuffer(file)?file:Buffer.from(JSON.stringify(file))});
}
async function review(p,file){
  await click(p,'[data-do=importCharacter]');
  assert.ok(await dialog(p).locator('[type=submit]').isDisabled());
  await choose(p,file);
  await dialog(p).locator('[data-review] h3').waitFor();
  assert.match(await dialog(p).locator('[data-review]').textContent(),/Sea Folk.*Wizard 5.*Sage.*42 gp.*Tidal spark/s);
}
async function player(name,id){
  const p=await desktop(1160),seat=await fixture.invite(name,id);
  await p.goto(seat.url);await click(p,'#accept');await click(p,'[data-do=tab][data-id=sheet]');
  return p;
}
try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const state=store.read(),hero=traveler();
  Object.assign(state.campaigns[0].entries[0],hero,{resources:{hp:3}});
  store.write(state);
  await fixture.start({scene:null,combat:false,discord:''});
  const dm=await desktop(1440),owner=await player('Alice','a'),incoming=await player('Bea','');
  await dm.goto(base);await click(dm,'aside [data-id=character]');await click(dm,'[data-do=detail][data-id=a]');
  const source=entries()[0],count=entries().length;
  const privateFile=await download(owner,true),publicFile=await download(dm,false);
  assert.equal(await owner.locator('[data-do=importCharacter]').count(),0);
  await click(dm,'[data-hero=close]');
  await review(dm,privateFile);await inspect(dm,'dm-review');
  await dialog(dm).locator('.hc-foot [data-cancel]').click();await close(dm);
  await review(incoming,publicFile);
  await choose(incoming,{...privateFile,owner:'not allowed'});
  await dialog(incoming).locator('.hc-error:not([hidden])').waitFor();
  assert.ok(await dialog(incoming).locator('[type=submit]').isDisabled());
  await choose(incoming,Buffer.alloc(3*1024*1024+1,32));
  await dialog(incoming).getByText(/3 MB.*without the portrait/).waitFor();
  await choose(incoming,{...privateFile,character:{...privateFile.character,name:'<img src=x onerror=alert(1)>'}});
  await dialog(incoming).locator('[data-review] h3').waitFor();
  assert.equal(await dialog(incoming).locator('[data-review] img').count(),0);
  await dialog(incoming).locator('.hc-foot [data-cancel]').click();await close(incoming);
  assert.equal(posts.length,0);assert.equal(entries().length,count);
  await review(incoming,privateFile);await inspect(incoming,'player-review');
  await dialog(incoming).locator('[type=submit]').click();await close(incoming);await ready(incoming);
  const restored=entries().at(-1);
  assert.notEqual(restored.id,source.id);assert.equal(restored.player,'Bea');
  assert.equal(restored.details.notes,'My journal');assert.equal(restored.resources.hp,source.maxHp);
  assert.equal(restored.details.spellbook.at(-1).meta.description,'User written effect.');
  assert.equal(restored.sheetPortrait,source.sheetPortrait);
  await click(incoming,'[data-hero=builder]');await incoming.locator('dialog.character-builder[open]').waitFor();
  await incoming.keyboard.press('Escape');
  await review(dm,publicFile);
  await dialog(dm).locator('[type=submit]').click();await close(dm);await ready(dm);
  assert.equal(entries().length,count+2);assert.equal(entries().at(-1).player,'');
  assert.equal(entries().at(-1).details.notes,undefined);assert.deepEqual(entries()[0],source);
  assert.equal(posts.length,2);assert.deepEqual(posts.map(cmd=>cmd.characterId),['','']);
  assert.deepEqual(errors,[]);
  console.log('PASS Desktop host and assigned player downloads, file pickers, local review, cancellation, tampering, private portraits, new sheets and Manage.');
}finally{
  await browser?.close();
  await fixture.close();
}
