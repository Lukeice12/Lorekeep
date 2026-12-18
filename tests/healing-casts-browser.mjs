import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {tableServer} from './table-fixture.mjs';
import {blankDraft,setRules,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const state=fixture.store.read();
  const cases=[['a',true,5,'1d8+7','2d8+8'],['b',false,5,'2d8+7','4d8+8'],['c',false,17,'24','41']];
  for(const [id,old,level] of cases){
    const b=blankDraft();b.name='Cleric '+id;
    if(old)setRules(b,'2014');
    addClass(b,'Cleric',level).subclass='Life Domain';suggest(b);
    const pc=state.campaigns[0].entries.find(v=>v.id===id);
    Object.assign(pc,projectBuild(b));
    pc.resources={hp:1};
  }
  fixture.store.write(state);
  const page=await browser.newPage({viewport:{width:1510,height:940}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(7500);
  await page.goto(fixture.base);
  const q=selector=>page.locator(selector);
  await q('aside [data-id=character]').click();
  for(const [id,old,level,base,upcast] of cases){
    await q('[data-do=detail][data-id='+id+']').first().click();
    await q('.hero-sheet [data-hero=tab][data-value=spells]').click();
    const row=q('.hs-spell').filter({hasText:'Cure Wounds'}).first();
    assert.equal(await row.locator('[data-do=sheetRoll]').first().getAttribute('data-id'),base);
    await row.locator('.hs-edit-name').click();
    const drawer=q('.hero-drawer:not([hidden])');
    assert((await drawer.innerText()).includes(upcast+' · Disciple of Life +4 HP'));
    await drawer.locator('[data-panel-action=close]').first().click();
    await row.locator('[data-hero=cast]').click();
    const cast=q('dialog.hc-dialog[open]');
    if(level===17){
      assert.equal(await cast.locator('[data-cast-roll]').count(),0);
      assert.match(await cast.innerText(),/41 Healing.*Disciple of Life \+4 HP.*Blessed Healer.*Supreme Healing/);
      await cast.locator('[data-cast="2"]').click();
    }else{
      assert.equal(await cast.locator('[data-cast-roll="1"]').innerText(),base);
      assert.equal(await cast.locator('[data-cast-roll="2"]').innerText(),upcast);
      assert.equal((await cast.innerText()).includes('on the casting turn'),!old);
      await cast.locator('[data-cast-roll="2"]').click();
      await q('#dice-tray .roll').first().waitFor();
      assert.equal(await q('#dice-tray [name=formula]').inputValue(),upcast);
      await q('#dice-tray [data-do=close]').click();
    }
    await cast.waitFor({state:'hidden'});
    const current=fixture.store.read().campaigns[0].entries.find(v=>v.id===id);
    assert.equal(current.details.slots[2].used,1);
    assert.equal(current.resources.hp,1,'Blessed Healer must not silently heal the caster');
    await q('#modal [data-hero=close]').click();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Desktop Life Domain rolls, 2014/2024 upcasts, maximized healing, spell-slot and HP accounting');
}finally{
  await browser.close();
  await fixture.close();
}
