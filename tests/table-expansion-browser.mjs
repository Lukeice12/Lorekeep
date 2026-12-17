// Real isolated player, spectator, host and live preview windows.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { tableServer } from './table-fixture.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const {PDFDocument}=require('pdf-lib');
const table=await tableServer();
let browser;
const pages=[],errors=[];
function watch(page) {
  pages.push(page);
  page.setDefaultTimeout(10500);
  page.on('pageerror',e=>errors.push(e.message));
  return page;
}
const el=(p,key)=>p.locator('[data-do="'+key+'"]').first();
const tab=(p,key)=>p.locator('.guest-nav [data-id="'+key+'"]').click();
const field=(p,name)=>p.locator('dialog [name="'+name+'"]');
const submit=async p=>{
  await p.locator('dialog button[type=submit]').click();
  await p.locator('dialog[open]').waitFor({state:'hidden'});
};
const db=()=>table.store.read().campaigns[0];
async function pdf() {
  const doc=await PDFDocument.create(),form=doc.getForm(),page=doc.addPage();
  let y=700;
  for (const [k,v] of [['CharacterName','Different'],['ClassLevel','Bard 4'],['HPMax','38'],['AC','16']]) {
    const f=form.createTextField(k);
    f.setText(v);f.addToPage(page,{x:10,y:y-=35,width:80,height:25});
  }
  return {name:'new.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};
}
try {
  const library=table.store.read();
  library.campaigns[0].entries[0].scores=[10,10,10,10,16,10];
  table.store.write(library);
  await table.start();
  browser=await chromium.launch({channel:'chrome',headless:true});
  const create=async(width=1220)=>watch(await browser.newPage({viewport:{width,height:844}}));
  const join=async(name,id,role='player')=>{
    const seat=await table.invite(name,id,role);
    const p=await create(375);
    await p.goto(seat.url);await p.locator('#accept').click();await p.locator('.guest-nav').waitFor();
    return {p,id:seat.id};
  };
  const host=await create(),{p:a,id}=await join('Ana','a'),{p:b}=await join('Ben','b'),{p:s}=await join('Viewer','','spectator');
  const room=k=>host.locator('[data-room="'+k+'"]').click();
  const member=name=>host.locator('.member-row').filter({hasText:name}).click();
  await host.goto(table.base+'/#players');
  await host.locator('.host-sharing').waitFor();
  assert.equal(await s.locator('.guest-nav button').count(),2);
  assert.equal(await s.locator('[data-do=edit],[data-do=mapNote]').count(),0);
  assert(await a.locator('.guest-nav').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  await room('ready');await submit(host);
  await a.locator('[data-do=ready][data-id=yes]').click();
  await host.getByText('Ana · Ready',{exact:true}).waitFor();
  await room('handout');await field(host,'title').fill('Hidden invitation');await field(host,'body').fill('Meet at the bridge.');
  await field(host,'target').selectOption(id);
  const image=await host.evaluate(()=>{const el=document.createElement('canvas');el.width=el.height=1;return el.toDataURL();});
  await field(host,'image').setInputFiles({name:'mark.png',mimeType:'image/png',buffer:Buffer.from(image.split(',')[1],'base64')});
  await submit(host);
  await tab(a,'party');
  await a.getByText('Hidden invitation',{exact:true}).waitFor();
  await a.waitForFunction(()=>document.querySelector('.shared-post img')?.naturalWidth===1);
  await tab(b,'party');
  assert.doesNotMatch(await b.locator('body').innerText(),/Hidden invitation|Meet at the bridge|PRIVATE/);
  await el(a,'partyNote').click();await field(a,'body').fill('Go to harbor.');await submit(a);
  await b.getByText('Go to harbor.',{exact:true}).waitFor();
  await el(a,'partyOffer').click();await field(a,'to').selectOption('b');
  await field(a,'itemId').selectOption('trinket');await field(a,'ask').fill('1');await submit(a);
  await el(b,'partyAccept').click();await submit(b);
  assert.equal(db().economy.accounts.find(r=>r.id==='hero:b').balance,100);
  assert.doesNotMatch(await b.locator('body').innerText(),/SECRET AMULET|SECRET CURSE/);
  console.log('PASS mobile navigation, spectator, ready check, private image handout, notes, two-party trade');
  await member('Ana');
  const pop=host.waitForEvent('popup');await el(host,'roomPreview').click();const preview=watch(await pop);
  await tab(preview,'party');
  await preview.getByText('Hidden invitation',{exact:true}).waitFor();
  await el(preview,'partyNote').click();await field(preview,'body').fill('No write');await preview.locator('dialog button[type=submit]').click();
  await preview.getByText('This view is read-only.',{exact:true}).waitFor();
  assert.equal(db().sharing.journal.length,1);
  await preview.close();
  await field(host,'seatScene').selectOption({index:4});await el(host,'roomSplit').click();
  await tab(a,'table');await a.locator('.scene-title').filter({hasText:'High loft'}).waitFor();
  await el(a,'mapNote').click();await field(a,'body').fill('Scratch mark');await submit(a);
  await a.locator('.my-mark').waitFor();
  await room('reunite');
  await a.locator('.scene-title').filter({hasText:'Hall'}).waitFor();
  assert.equal(await a.locator('.my-mark').count(),0);
  console.log('PASS read-only preview, split floor, personal map pin and reuniting');
  await room('handout');
  await field(host,'audience').selectOption('ability');
  await field(host,'minimum').fill('15');
  await host.locator('[data-qualified]').filter({hasText:'Rowan (16)'}).waitFor();
  await field(host,'title').fill('Stone seams');
  await field(host,'body').fill('The door is ajar.');
  await submit(host);
  await tab(a,'party');
  await a.getByText('Stone seams',{exact:true}).waitFor();
  await tab(a,'table');
  assert.equal(await s.locator('[data-do=followToken]').count(),0);
  await el(a,'followToken').click();
  const moved=table.store.read(), current=moved.campaigns[0];
  Object.assign(current.interiors[0].floors[0].objects.find(o=>o.entryId==='a'),{x:8.5,y:9.5});
  current.combat.round=3;
  table.store.write(moved);
  await a.locator('.live-order').filter({hasText:'Round 3'}).waitFor();
  await el(a,'mapNote').click();await field(a,'body').fill('Token centre');await submit(a);
  const marker=db().sharing.marks.find(m=>m.body==='Token centre');
  assert.equal(marker.x,8.5/20);assert.equal(marker.y,9.5/16);
  await el(a,'followToken').click();
  await a.getByText('Free camera',{exact:true}).waitFor();
  console.log('PASS reviewed ability threshold and personal camera follows actual token coordinates');
  await tab(a,'sheet');await a.locator('[data-hero=tab][data-value=extras]').click();
  await a.locator('[data-do=edit][data-id=pdf]').click();
  await field(a,'file').setInputFiles(await pdf());await a.locator('[data-pdf-review]').waitFor();
  await a.locator('[data-pdf-review] label').filter({hasText:'Name'}).locator('input').uncheck();
  await a.locator('[data-pdf-review] label').filter({hasText:'Max HP'}).locator('input').uncheck();
  await submit(a);
  const hero=db().entries[0];
  assert.equal(hero.classLevel,'Bard 4');assert.equal(hero.maxHp,28);assert.equal(hero.name,'Rowan');
  assert.deepEqual(hero.resources,{hp:10,conditions:['Enchanted']});
  assert.equal(hero.playbook.spells,'PRIVATE FIRE');
  assert.match(hero.progression[0].summary,/Bard 3 → Bard 4/);
  assert.deepEqual(errors,[]);
  console.log('PASS selective mobile PDF review, history, retained HP, conditions and spells');
} catch(error) {
  for (const page of pages.filter(p=>!p.isClosed())) console.error((await page.locator('body').innerText({timeout:1000}).catch(()=>'' )).slice(-600));
  console.error(errors);throw error;
} finally {
  await browser?.close();
  await table.close();
}
