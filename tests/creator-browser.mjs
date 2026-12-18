import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const {store,base}=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[],pages=[];
const sheet=p=>p.locator('.hero-stage:not([aria-busy=true]) .hero-sheet');
const click=(p,s)=>p.locator(s).first().click();
const cb=(p,action,value)=>click(p,'.character-builder [data-cb="'+action+'"]'+(value==null?'':'[data-value="'+value+'"]'));
const step=(p,name)=>click(p,'.character-builder nav [data-value="'+name+'"]');
const input=(p,name)=>p.locator('.character-builder [data-field="'+name+'"]').first();
const set=(p,key,value)=>input(p,key).selectOption(value);
async function openField(p,key) {
  const field=input(p,key);
  const wrapper=field.locator('xpath=ancestor::details[1]');
  if (await wrapper.count()&&!await wrapper.getAttribute('open')&&await wrapper.evaluate(el=>!el.open)) await wrapper.locator('summary').first().click();
  await field.waitFor({state:'visible'});
}
async function browse(p,key,value,query=value) {
  const group=p.locator('[data-panel="browse-'+key+'"]');
  await group.locator('summary').click();
  const search=group.locator('[data-catalog-search]');
  await search.fill('definitely-no-hit');
  assert.equal(await group.locator('.cb-catalog-option:visible').count(),0);
  await search.fill(query);
  await cb(p,'origin-option',key+':'+value);
  assert.equal(await input(p,key).inputValue(),value);
}
const pc=()=>store.read().campaigns[0].entries.find(e=>e.name==='Linden Harth');
const check=(p,key)=>p.locator('.hs-check-name[data-value="'+key+'"]');
const hero=(p,k)=>click(p,'[data-hero="'+k+'"]');
const ready=p=>sheet(p).waitFor();
const finish=async p=>{
  await click(p,'.hc-dialog [type=submit]');
  await p.locator('.hc-dialog').waitFor({state:'hidden'});
  await ready(p);
};
async function page(width=1366,height=884) {
  const p=await browser.newPage({viewport:{width,height}});
  pages.push(p);
  p.setDefaultTimeout(5800);
  await p.addInitScript(()=>{
    const interval=window.setInterval.bind(window);
    window.setInterval=(cb,ms,...a)=>[2400,2600,3500].includes(ms)?0:interval(cb,ms,...a);
  });
  p.on('pageerror',err=>errors.push(err.message));
  p.on('response',r=>{if(r.status()>=400&&r.url().includes('/creator/')) errors.push('Failed to load '+r.url());});
  return p;
}
async function shot(p,name){
  await p.evaluate(()=>document.fonts.ready);
  if (process.env.SHEET_SHOTS) await p.screenshot({path:join(process.env.SHEET_SHOTS,'builder-'+name+'.png')});
  const bad=await p.evaluate(()=>[...document.querySelectorAll('html,.hero-stage,.hs-content,.hc-body,.cb-scroll,.cb-layout,.cb-main,.cb-card,.cb-aside,.cb-bottom')]
    .filter(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>2).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
  if (await p.locator('.character-builder').count()) {
    const layout=await p.evaluate(()=>({
      nav:document.querySelector('.cb-top').clientHeight,
      sidebar:getComputedStyle(document.querySelector('.cb-summary')).backgroundImage,
    }));
    assert(layout.nav<=102,name+' step navigation');
    assert.match(layout.sidebar,/gradient/,name+' preview background');
  }
}
async function save(p) {
  await step(p,'Review');
  const issues=p.locator('.cb-issue.error');
  assert.deepEqual(await issues.allTextContents(),[]);
  await click(p,'.cb-bottom [data-cb=commit]');
  await p.locator('.character-builder').waitFor({state:'hidden'});
  await ready(p);
}
try {
  await fixture.start({scene:null,combat:true,discord:''});
  const player=await page(),dm=await page(1250,885);
  await player.goto((await fixture.invite('Alice')).url);
  await click(player,'#accept');
  await click(player,'[data-do=createHero]');
  await input(player,'name').fill('Linden Harth');
  await cb(player,'picture');
  const picture=await player.evaluate(()=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.fillStyle='#cc9557';ctx.fillRect(0,0,300,150);
    ctx.fillStyle='#462936';ctx.fillRect(80,10,140,130);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await player.locator('.hc-dialog [name=picture]').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:Buffer.from(picture,'base64')});
  await player.locator('.hc-portrait img[src^="data:image/webp"]').waitFor();
  await click(player,'.hc-dialog [type=submit]');
  await player.locator('.cb-avatar img').waitFor();
  await shot(player,'settings');
  await cb(player,'next');
  assert.equal(await player.locator('.cb-class-tile').count(),14);
  await shot(player,'choose');
  await cb(player,'chooseClass','Paladin');
  await set(player,'level:Paladin','5');
  await cb(player,'undo');assert.equal(await input(player,'level:Paladin').inputValue(),'1');
  await cb(player,'redo');assert.equal(await input(player,'level:Paladin').inputValue(),'5');
  await cb(player,'hp');
  await shot(player,'hp');
  await input(player,'hpOverride').pressSequentially('123');
  assert.equal(await input(player,'hpOverride').inputValue(),'123');
  assert.match(await player.locator('.cb-hit').innerText(),/Maximum · 123 HP/);
  await input(player,'hpOverride').clear();
  assert.doesNotMatch(await player.locator('.cb-hit').innerText(),/Maximum · 123 HP/);
  await cb(player,'hp');
  await step(player,'Background');
  await browse(player,'background','Haunted One');
  await browse(player,'background','Soldier','Soldier');
  await click(player,'[data-panel=notes] summary');
  await input(player,'story.backstory').fill('Private character history.');
  await step(player,'Species');
  await browse(player,'species','Deep Gnome');
  await browse(player,'species','Goliath');
  await set(player,'pick:giant.power',{label:'Fire’s Burn (Fire Giant)'});
  await cb(player,'suggest');
  await shot(player,'species');
  await step(player,'Class');
  await shot(player,'class');
  assert.match(await player.locator('.cb-class-card').innerText(),/Oath of Devotion/);
  await openField(player,'subclass:Paladin');
  await set(player,'subclass:Paladin','Oath of the Open Sea');
  assert.match(await player.locator('.cb-class-card').innerText(),/Marine Layer/);
  await set(player,'subclass:Paladin','Oath of Devotion');
  const catalog=player.locator('[data-panel="manage-feats"]');
  assert.equal(await catalog.locator('.cb-catalog-option').count(),0);
  await click(player,'[data-panel="manage-feats"] summary');
  await catalog.locator('[data-catalog-filter=kind]').selectOption('Dragonmark');
  assert.equal(await catalog.locator('.cb-catalog-option').count(),13);
  await catalog.locator('[data-catalog-filter=source]').selectOption('Eberron • Forge of the Artificer');
  await catalog.locator('[data-catalog-search]').fill('Cure Wounds');
  assert.ok(await catalog.locator('[data-value="Mark of Healing"]').isVisible());
  await shot(player,'feats-filtered');
  await catalog.locator('[data-catalog-clear]').click();
  await catalog.locator('[data-catalog-filter=eligible]').check();
  assert.equal(await catalog.locator('.cb-catalog-option:disabled').count(),0);
  assert.equal(await catalog.locator('[data-value="Boon of Fate"]').count(),0);
  await catalog.locator('[data-catalog-clear]').click();
  await catalog.locator('[data-catalog-search]').fill('Tough');
  await cb(player,'bonusFeat','Tough');
  assert.equal(await catalog.locator('[data-catalog-search]').inputValue(),'Tough');
  await catalog.locator('[data-catalog-clear]').click();
  assert.match(await player.locator('.cb-bonus-choice').innerText(),/Tough/);
  await shot(player,'extra-feat');
  await cb(player,'bonusFeat','Tough');
  assert.equal(await player.locator('.cb-bonus-choice').count(),0);
  await click(player,'[data-panel="manage-feats"] summary');
  await cb(player,'magic','Paladin');
  await shot(player,'magic');
  await player.locator('[data-search=spell]').fill('Fireball');
  assert.equal(await player.locator('.cb-spell').count(),0);
  await cb(player,'magicView','granted');
  await player.locator('[data-search=spell]').fill('Zone');
  assert.match(await player.locator('[data-results=spell]').innerText(),/Zone of Truth/);
  await click(player,'.cb-spell summary');
  assert.match(await player.locator('[data-results=spell]').innerText(),/knowingly lie/);
  await step(player,'Abilities');
  await shot(player,'abilities');
  await cb(player,'method','manual');
  await input(player,'base.0').selectText();
  await input(player,'base.0').pressSequentially('17');
  assert.equal(await input(player,'base.0').inputValue(),'17');
  await click(player,'[data-panel=ability-0] summary');
  await input(player,'override.0').fill('23');
  const score=player.locator('.cb-ability strong').first();
  assert.match(await score.innerText(),/23/);
  await input(player,'override.0').clear();
  assert.doesNotMatch(await score.innerText(),/23/);
  await cb(player,'method','array');
  await step(player,'Equipment');
  await cb(player,'gearView','browse');
  await player.locator('[data-search=item]').fill('Greatsword');
  await player.locator('[data-panel="stock-24-greatsword"] summary b').filter({hasText:/^Greatsword$/}).waitFor();
  await cb(player,'addItem','24-greatsword');
  await cb(player,'gearView','owned');
  const great=player.locator('.cb-own').filter({hasText:'Greatsword'}).last();
  await great.locator('[data-cb=wear]').click();
  await cb(player,'toggleCustom');
  await input(player,'view:customName').fill('Brass compass');
  await cb(player,'customItem');
  await shot(player,'equipment');
  await step(player,'Review');
  await shot(player,'review');
  await player.evaluate(()=>{window.print=()=>{};});
  await cb(player,'print');
  await player.emulateMedia({media:'print'});
  const printed=player.locator('.cb-print');
  await printed.waitFor();
  assert.match(await printed.innerText(),/Private character history/);
  assert.match(await printed.innerText(),/Greatsword/);
  assert.equal(await player.locator('.cb-shell').isVisible(),false);
  if (process.env.SHEET_SHOTS) await player.pdf({path:join(process.env.SHEET_SHOTS,'builder-summary.pdf'),format:'A4'});
  await player.emulateMedia({media:'screen'});
  await save(player);
  await shot(player,'sheet');
  assert.equal(pc().classLevel,'Paladin 5');
  assert.equal(pc().visible,false);
  assert.match(pc().sheetPortrait,/^\/api\/assets\/.+\.webp/);
  assert.equal(pc().details.backstory,'Private character history.');
  assert(pc().details.inventory.some(i=>i.name==='Brass compass'));
  assert(pc().attacks.some(i=>i.name==='Greatsword'));
  assert.equal(pc().details.slots[2].max,2);
  assert.equal(pc().details.hitDice,'5/5 d10');
  assert.equal(await check(player,'athletics').locator('[data-mode=advantage]').count(),1);
  assert.equal(await check(player,'stealth').locator('[data-mode=disadvantage]').count(),1);
  const dieFor=(p,key)=>p.locator('.hs-check').filter({has:check(p,key)}).locator('[data-do=sheetRoll]');
  assert.equal(await dieFor(player,'athletics').getAttribute('data-roll-mode'),'normal');
  await check(player,'athletics').click();
  await shot(player,'skill');
  await click(player,'.hero-drawer .hd-check-quick [data-roll-mode=advantage]');
  await player.locator('#dice-tray .roll strong').waitFor();
  assert.match(await player.locator('#dice-tray .roll').first().innerText(),/advantage/);
  await click(player,'#dice-tray [data-do=close]');
  assert.equal(await dieFor(player,'athletics').getAttribute('data-roll-mode'),'normal');
  await dieFor(player,'stealth').click();
  await player.locator('#dice-tray .roll strong').waitFor();
  assert.match(await player.locator('#dice-tray .roll').first().innerText(),/disadvantage/);
  await click(player,'#dice-tray [data-do=close]');
  console.log('PASS Player creates and owns a private level 5 Paladin, with species, background, spells, gear and check sources');
  await dm.goto(base);
  await click(dm,'aside [data-id=character]');
  await click(dm,'[data-do=detail][data-id="'+pc().id+'"]');
  await ready(dm);
  await click(player,'[data-hero=tab][data-value=spells]');
  const smite=player.locator('.hs-spell').filter({hasText:'Divine Smite'}).first();
  await smite.locator('[data-hero=cast]').click();
  await click(player,'[data-free-cast]');
  await player.locator('.hc-dialog').waitFor({state:'hidden'});
  await ready(player);
  const smiteUses=()=>pc().details.features.find(r=>r.name==='Divine Smite · Free cast').uses;
  assert.equal(smiteUses(),1);
  assert.equal(pc().details.slots[1].used,0);
  await smite.locator('[data-hero=cast]').click();
  assert(await player.locator('[data-free-cast]').isDisabled());
  await click(player,'[data-cast="1"]');
  await player.locator('.hc-dialog').waitFor({state:'hidden'});
  assert.equal(pc().details.slots[1].used,1);
  await smite.locator('[data-hero=cast]').click();
  await shot(player,'scaling');
  await click(player,'[data-cast-roll="2"]');
  await player.locator('#dice-tray .roll').waitFor();
  assert.equal(await player.locator('#dice-tray [name=formula]').inputValue(),'3d8');
  assert.equal(pc().details.slots[2].used,1);
  await click(player,'#dice-tray [data-do=close]');
  await click(player,'[data-hero=builder][data-value=spells]');
  await player.locator('.cb-magic').waitFor();
  await cb(player,'close');
  await click(player,'[data-hero=tab][data-value=actions]');
  await check(player,'athletics').click();
  assert.match(await player.locator('.hero-drawer').innerText(),/Powerful Build/);
  await player.locator('.hero-drawer [name=mode]').selectOption('advantage');
  await click(player,'.hd-check-form [type=submit]');
  await player.locator('.hero-drawer').waitFor({state:'hidden'});
  await dm.locator('.hs-check-name[data-value=athletics] [data-conditional=false]').waitFor();
  await player.locator('[data-hp-input=amount]').fill('15');
  await hero(player,'damage');
  const maximum=pc().maxHp;
  await dm.locator('[data-hp-input=hp][value="'+(maximum-15)+'"]').waitFor();
  await hero(dm,'shortRest');
  await dm.locator('[data-face="0"]').selectOption('6');
  await shot(dm,'rest');
  await click(dm,'[data-undo="0"]');
  await click(dm,'[data-roll="0"]');
  await finish(dm);
  await player.waitForFunction(old=>+document.querySelector('[data-hp-input=hp]')?.value>old,maximum-15);
  assert.equal(smiteUses(),1);
  await hero(player,'longRest');
  await finish(player);
  await dm.locator('[data-hp-input=hp][value="'+maximum+'"]').waitFor();
  assert.equal(smiteUses(),0);
  assert.equal(pc().details.slots[1].used,0);
  await hero(dm,'theme');
  await hero(dm,'builder');
  await cb(dm,'levelUp','Paladin');
  assert.match(await dm.locator('.cb-class-card').innerText(),/Aura of Protection/);
  await shot(dm,'dark');
  await step(dm,'Review');
  assert.match(await dm.locator('.cb-changes').innerText(),/Aura of Protection/);
  assert.match(await dm.locator('.cb-changes').innerText(),/25 → 30/);
  await save(dm);
  await player.locator('.hs-name').filter({hasText:'Paladin 6'}).waitFor();
  assert.equal(pc().details.rollChoices.athletics,'advantage');
  assert.equal(pc().resources.hp,pc().maxHp);
  assert(pc().maxHp>maximum);
  await player.reload();
  await click(player,'[data-do=tab][data-id=sheet]');
  await ready(player);
  await hero(player,'builder');
  assert.equal(await input(player,'level:Paladin').inputValue(),'6');
  console.log('PASS DM, rolling overrides, rest dice, live healing and level changes in both directions survive reload');
  await player.setViewportSize({width:390,height:844});
  for (const name of ['Class','Settings','Species','Abilities','Background','Equipment','Review']) {
    await step(player,name);await shot(player,'phone-'+name);
  }
  await cb(player,'close');
  await hero(dm,'close');
  await click(dm,'[data-do=createHero]');
  await input(dm,'name').fill('Mica');
  await set(dm,'settings.display','score');
  await input(dm,'settings.showUnprepared').uncheck();
  await step(dm,'Class');
  await cb(dm,'chooseClass','Wizard');
  await cb(dm,'suggest');
  await save(dm);
  assert.equal(store.read().campaigns[0].entries.find(e=>e.name==='Mica').classLevel,'Wizard 1');
  await dm.locator('.hs-abilities[data-order=score]').waitFor();
  const before=store.read().campaigns[0].entries.find(e=>e.name==='Mica');
  await hero(dm,'edit');
  await dm.locator('#modal [name=stat5]').waitFor();
  await click(dm,'#modal [type=submit]');
  await dm.locator('#modal [name=stat5]').waitFor({state:'hidden'});
  await ready(dm);
  const after=store.read().campaigns[0].entries.find(e=>e.name==='Mica');
  assert.deepEqual(after.build,before.build);
  for (const key of ['hitDice','spellbook','features','inventory','slots','rollSources']) assert.deepEqual(after.details[key],before.details[key],key);
  await click(dm,'[data-hero=slot][data-level="1"][data-index="0"]');
  await dm.locator('[data-hero=slot][data-level="1"][aria-pressed=true]').first().waitFor();
  await hero(dm,'shortRest');
  await dm.locator('[data-benefit=arcane]').selectOption('1');
  assert.match(await dm.locator('.hr-recover').innerText(),/Arcane Recovery/);
  await finish(dm);
  const mica=store.read().campaigns[0].entries.find(e=>e.name==='Mica');
  assert.equal(mica.details.slots[1].used,0);
  assert.equal(mica.details.features.find(f=>f.name==='Arcane Recovery').uses,1);
  await click(dm,'[data-hero=tab][data-value=spells]');
  assert.equal(await dm.locator('.hs-spell').count(),mica.details.spellbook.filter(r=>r.prepared).length);
  console.log('PASS Draft portrait, free casts, ordinary casting, Wizard recovery and display preferences')
  for (const [cls,sub,level] of [['Artificer','Armorer',9],['Blood Hunter','Order of the Profane Soul',7],['Rogue','Arcane Trickster',7]]) {
    await hero(dm,'close');
    await click(dm,'[data-do=createHero]');
    await input(dm,'name').fill('Test '+cls);
    await step(dm,'Class');
    await cb(dm,'chooseClass',cls);
    await set(dm,'level:'+cls,String(level));
    await openField(dm,'subclass:'+cls);
    await set(dm,'subclass:'+cls,sub);
    await cb(dm,'suggest');
    if (cls==='Artificer') {
      await openField(dm,'pick:Artificer.armor');
      await set(dm,'pick:Artificer.armor','Infiltrator');
      await shot(dm,'armorer');
    }
    if (cls==='Blood Hunter') {
      await openField(dm,'pick:Blood Hunter.ability');
      await set(dm,'pick:Blood Hunter.ability','Wisdom');
      await openField(dm,'pick:Blood Hunter.patron');
      await set(dm,'pick:Blood Hunter.patron','Fiend');
      await shot(dm,'hunter');
    }
    await cb(dm,'magic',cls);
    if (cls==='Rogue') {
      await dm.locator('[data-search=spell]').fill("Melf's Acid Arrow");
      assert.match(await dm.locator('[data-results=spell]').innerText(),/Acid Arrow/);
      await set(dm,'view:spellSource','Xanathar’s Guide to Everything');
      assert.doesNotMatch(await dm.locator('[data-results=spell]').innerText(),/Acid Arrow/);
      await dm.locator('[data-search=spell]').fill('Shadow Blade');
      assert.match(await dm.locator('[data-results=spell]').innerText(),/Shadow Blade/);
      await shot(dm,'magic-expanded');
      await set(dm,'view:spellSource','');
    }
    await save(dm);
    const saved=store.read().campaigns[0].entries.find(e=>e.name==='Test '+cls);
    assert.equal(saved.build.classes[0].subclass,sub);
    if (cls==='Artificer') assert.ok(saved.attacks.some(a=>a.name==='Lightning Launcher'));
    if (cls==='Blood Hunter') {
      assert.equal(saved.details.spellAbility,'wisdom');
      assert.equal(saved.details.pact.level,2);
      assert(saved.details.spellbook.some(s=>s.name==='Scorching Ray'&&s.meta.granted));
    }
    if (cls==='Rogue') assert(saved.details.spellbook.some(s=>s.name==='Mage Hand'&&s.meta.granted));
  }
  console.log('PASS Searchable origins, bonus feats, oath changes, Artificer, Blood Hunter and Arcane Trickster saved and verified');
  assert.deepEqual(errors,[]);
  console.log('PASS All builder steps fit a phone, DM creation opens the new Wizard sheet');
} catch(error) {
  for (const p of pages) if (!p.isClosed()) {
    if (process.env.SHEET_SHOTS) await p.screenshot({path:join(process.env.SHEET_SHOTS,'builder-fail-'+pages.indexOf(p)+'.png')}).catch(()=>{});
    console.error(await p.evaluate(()=>[...document.querySelectorAll('.cb-error:not([hidden]),.cb-issue.error,.toast,.hero-status,.hc-error')].map(e=>e.textContent).filter(Boolean)).catch(()=>{}));
  }
  console.error(errors);
  throw error;
} finally {
  await browser.close();
  await fixture.close();
}
