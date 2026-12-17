import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tableServer } from './table-fixture.mjs';

const { chromium }=createRequire(import.meta.url)('playwright');
const fixture=await tableServer();
const { base,store,invite,manage }=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
function monitor(page) {
  page.setDefaultTimeout(10000);
  page.on('pageerror',err=>errors.push(err.message));
  return page;
}
const click=(p,s)=>p.locator(s).first().click();
const tab=(p,name)=>click(p,'[data-hero=tab][data-value='+name+']');
const field=key=>'[data-hp-input='+key+']';
const pip='[data-hero=slot][data-level="1"][data-index="1"]';
const ready=p=>p.locator('.hero-stage:not([aria-busy=true]) .hero-sheet').waitFor();
async function hp(p,n,key='hp') {
  await p.waitForFunction(([selector,value])=>document.querySelector(selector)?.value===String(value),[field(key),n]);
  await ready(p);
}
async function set(p,key,n) {
  const box=p.locator(field(key));
  await box.fill(String(n));
  await box.press('Enter');
  await ready(p);
  await hp(p,n,key);
}
async function shot(p,file) {
  await p.evaluate(()=>document.fonts.ready);
  const widths=await p.evaluate(()=>[document.documentElement,document.querySelector('.hero-stage')].map(e=>[e.scrollWidth,e.clientWidth]));
  if(process.env.SHEET_SHOTS) await p.screenshot({path:join(process.env.SHEET_SHOTS,file+'.png')});
  for (const [full,inner] of widths) assert.ok(full<=inner+1,file+' has overflow '+full+'/'+inner);
}
async function pop(p) {
  const [window]=await Promise.all([p.waitForEvent('popup'),click(p,'[data-hero=pop]')]);
  monitor(window);
  await ready(window);
  assert.match(await window.title(),/Rowan Vale/);
  assert.equal(await window.locator('[data-hero=pop]').count(),0);
  return window;
}
async function joinAs(seat) {
  const p=monitor(await browser.newPage({viewport:{width:1200,height:840}}));
  await p.goto(seat.url);
  await click(p,'#accept');
  return p;
}
async function openHero(dm) {
  await click(dm,'aside [data-id=character]');
  await click(dm,'[data-do=detail][data-id=a]');
  await ready(dm);
}
const saved=()=>store.read().campaigns[0].entries[0];
try {
  const state=store.read(),c=state.campaigns[0];
  Object.assign(c.entries[0],{name:'Rowan Vale',species:'Human',classLevel:'Paladin 5',maxHp:49,ac:18,
    scores:[19,11,16,6,13,16],speed:'35 ft.',proficiency:3,initiativeBonus:0,passive:11,
    resources:{hp:49,temporary:0,conditions:[]},face:4,playbook:{spells:'',features:'',supplies:''},
    attacks:[{name:'Lionheart',range:'5 ft.',hit:7,damage:'2d6+4',notes:'Martial, heavy, two-handed.'},
      {name:'Unarmed Strike',range:'5 ft.',hit:7,damage:'5'},
      {name:'Javelin',range:'30 / 120 ft.',hit:7,damage:'1d6+4',notes:'Thrown weapon.'}].map(a=>({dc:null,notes:'',...a})),
    details:{saves:{wisdom:{rank:1},charisma:{rank:1}},
      skills:{athletics:{rank:1},intimidation:{rank:1},insight:{rank:1},persuasion:{rank:1}},
      slots:{1:{max:4,used:1},2:{max:2,used:0}},
      features:[{name:'Channel Divinity',max:2,uses:0,notes:'Channel divine energy to fuel a sacred oath.'}],
      spellbook:[{name:'Bless',level:1,prepared:true},{name:'Aid',level:2,prepared:true}],
      spellAbility:'charisma',proficiencies:'Light, medium and heavy armor, shields, simple and martial weapons',
      languages:'Common, Elvish, Giant',hitDice:'4 / 5 d10',xp:6729,notes:'Find the lost bell.'}});
  store.write(state);
  await fixture.start({scene:null,combat:true,discord:''});
  const seat=await invite('Alice','a');
  const dm=monitor(await browser.newPage({viewport:{width:1380,height:940}}));
  await dm.goto(base);
  await openHero(dm);
  await shot(dm,'hero-main');
  const win=await pop(dm);
  await win.setViewportSize({width:1125,height:873});
  await shot(win,'hero-window');
  await click(win,'.sheet-attack [data-id="1d20+7"]');
  await win.locator('#dice-tray .roll strong').waitFor();
  assert.equal(await win.locator('#dice-tray [name=formula]').inputValue(),'1d20+7');
  await click(win,'#dice-tray [data-do=close]');
  await set(win,'temporary',3);
  await win.locator(field('amount')).fill('10');
  await click(win,'[data-hero=damage]');
  await hp(win,42);
  await hp(dm,42);
  assert.equal(saved().resources.temporary,0);
  await win.setViewportSize({width:620,height:570});
  await shot(win,'hero-small');
  await dm.locator(field('amount')).fill('2');
  await click(dm,'[data-hero=heal]');
  await hp(win,44);
  await set(win,'hp',41);
  await hp(dm,41);
  assert.equal(saved().resources.hp,41);
  console.log('PASS DM window, resize, temporary HP, damage, healing and live current HP in both directions');

  const guest=await joinAs(seat);
  await click(guest,'[data-do=tab][data-id=sheet]');
  await hp(guest,41);
  const own=await pop(guest);
  await own.setViewportSize({width:390,height:844});
  await tab(own,'spells');
  await shot(own,'hero-phone');
  assert.doesNotMatch(await own.locator('body').innerText(),/PRIVATE LORE|GM ONLY|Secret Ruler/);
  await click(own,pip);
  await own.locator(pip+'[aria-pressed=true]').waitFor();
  await win.locator(pip+'[aria-pressed=true]').waitFor();
  await guest.locator(pip+'[aria-pressed=true]').waitFor();
  assert.equal(saved().details.slots[1].used,2);
  await click(win,pip);
  await own.locator(pip+'[aria-pressed=false]').waitFor();
  await click(own,'[data-hero=inspiration]');
  await dm.locator('[data-hero=inspiration][aria-pressed=true]').waitFor();
  await click(guest,'[data-hero=feature]');
  await dm.locator('[data-hero=feature][aria-pressed=true]').first().waitFor();
  await own.reload();
  await hp(own,41);
  assert.equal(saved().details.features[0].uses,1);
  assert.equal(saved().details.slots[1].used,1);
  console.log('PASS Player window, mobile, shared spell slots in Actions and Spells, feature uses, inspiration and reload');

  const coDM=await joinAs(await invite('Second','','dm'));
  await openHero(coDM);
  const other=await pop(coDM);
  await click(other,'[data-hero=shortRest]');
  await other.locator('.rest-review input').fill('3');
  await click(other,'.rest-review [type=submit]');
  await hp(dm,44);
  await hp(own,44);
  assert.equal(saved().details.slots[1].used,1);
  await click(own,'[data-hero=longRest]');
  await click(own,'.rest-review [type=submit]');
  await hp(other,49);
  assert.equal(saved().details.slots[1].used,0);
  await other.close();
  await ready(coDM);
  await click(win,'[data-hero=edit]');
  await win.locator('#modal [name=name]').fill('Rowan Dawn');
  await click(win,'#modal [type=submit]');
  await win.locator('#modal').waitFor({state:'hidden'});
  await win.locator('.hs-name h2',{hasText:'Rowan Dawn'}).waitFor();
  await own.locator('.hs-name h2',{hasText:'Rowan Dawn'}).waitFor();
  const encounter=store.read();
  encounter.campaigns[0].combat.combatants.push({id:'hero',entryId:'a',name:'Rowan Dawn',hp:30,maxHp:49,
    temporary:4,ac:18,initiative:15,conditions:['DM ONLY'],focus:'DM ONLY'});
  store.write(encounter);
  await hp(win,30);
  await hp(own,30);
  await hp(own,4,'temporary');
  assert.doesNotMatch(await own.locator('body').innerText(),/DM ONLY/);
  await own.locator(field('amount')).fill('9');
  await click(own,'[data-hero=damage]');
  await hp(own,25);
  await hp(win,25);
  assert.equal(store.read().campaigns[0].combat.combatants.at(-1).hp,25);
  assert.equal(saved().resources.hp,25);
  console.log('PASS Pop-out attack roll, live combat HP, temporary HP absorption and private conditions');
  await win.close();
  await click(dm,'[data-hero=close]');
  await dm.locator('#modal').waitFor({state:'hidden'});
  console.log('PASS Co-DM pop-out, personal short and long rests, full edit, return and independent close');

  await manage('update',{id:seat.id,role:'player',characterId:'b'});
  await own.getByText('Character unavailable',{exact:true}).waitFor();
  assert.equal(await own.locator('.hero-sheet').count(),0);
  await guest.locator('.hs-name h2',{hasText:'Oren'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS Reassignment clears the original window and switches the main player sheet');
} catch (error) {
  for (const context of browser.contexts()) for (const p of context.pages()) {
    console.error(await p.evaluate(()=>[document.title,document.visibilityState,
      document.querySelector('[data-hp-input=hp]')?.value, document.querySelector('.hero-status')?.textContent,
      document.querySelector('.form-error')?.textContent]).catch(()=>null));
  }
  console.error('Page errors',errors);
  throw error;
} finally {
  await browser.close();
  await fixture.close();
}
