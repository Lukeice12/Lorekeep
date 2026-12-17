// Compare the DM and assigned player's sheets on a synthetic, isolated link.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const source=paladin();
Object.assign(source,{
  choices:{},background:{definition:{id:92,name:'Soldier',primaryAbilities:[1,2,3],sources:[{sourceId:145,pageNumber:185}],
    featureName:'Savage Attacker',featureIsFeat:true,shortDescription:'<p>You watched over a distant mountain pass.</p>',
    equipmentDescription:'Choose a spear or a pouch of coins.'}},
  gender:'Male',age:31,eyes:'Blue',hair:'Gold',weight:260,height:'6 ft.',skin:'Tan',faith:'The old gods',
  currencies:{pp:0,gp:2148,ep:0,sp:0,cp:0},lifestyleId:6,alignmentId:5,
  preferences:{ignoreCoinWeight:true,enableContainerCurrency:false},
  notes:{backstory:'From the mountain\nPast the lake',allies:'The coast guard',enemies:'Harpies',
    organizations:'Bridge guild',otherNotes:'Only the owner sees <this>',personalPossessions:'A white stone',otherHoldings:'Three acres'},
  traits:{personalityTraits:'Hungry for stories',appearance:'A dark cloak',ideals:'Duty before glory',bonds:'My company'},
  creatures:[{name:'Wing',definition:{name:'Owl',armorClass:11,averageHitPoints:1},notes:'A loyal bird'}],
  conditions:[{id:12}],
});
source.modifiers.background=['insight','intimidation','dice-set'].map(subType=>({type:'proficiency',subType}));
source.modifiers.feat=[{type:'bonus',subType:'strength-score',value:2},{type:'bonus',subType:'constitution-score',value:1}];
source.stats[0].value-=2;source.stats[2].value--;
source.inventory.push({id:103,equipped:true,quantity:1,definition:{name:'Chain Mail',weight:55,cost:75,filterType:'Armor',armorClass:16,armorTypeId:3,rarity:'Common',strengthRequirement:13,stealthCheck:2}},
  {id:106,quantity:1,limitedUse:{maxUses:3,numberUsed:2},definition:{name:'Birch wand',magic:true,weight:1,canEquip:true,canAttune:true,rarity:'Uncommon'}},
  {id:104,quantity:1,definition:{name:'Backpack',weight:5,cost:2,isContainer:true,capacityWeight:30,canEquip:false}},
  {id:105,quantity:2,containerEntityId:104,definition:{name:'Potion of Healing',weight:0.5,cost:50,canEquip:false}});
source.classSpells[0].spells.push({prepared:true,definition:{id:110,name:'Cure Wounds',school:'Abjuration',level:1,activation:{activationType:1},
  range:{origin:'Touch'},components:[1,2],duration:{durationType:'Instantaneous'},modifiers:[{type:'bonus',subType:'hit-points',usePrimaryStat:true,die:{diceString:'2d8'}}]}});
const fixture=await tableServer(undefined,undefined,{fetchCharacter:async()=>structuredClone(source)});
const {store,base}=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const click=(p,s)=>p.locator(s).first().click();
const tab=(p,t)=>click(p,'[data-hero=tab][data-value='+t+']');
const field=(p,k)=>p.locator('.hero-drawer [name='+k+']');
const ready=p=>p.locator('.hero-stage:not([aria-busy]) .hero-sheet').waitFor();
const hero=()=>store.read().campaigns[0].entries[0];
async function page(width,height) {
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(7500);
  p.on('pageerror',err=>errors.push(err.message));
  return p;
}
async function shot(p,name){
  await p.evaluate(()=>document.fonts.ready);
  if (process.env.SHEET_SHOTS) await p.screenshot({path:join(process.env.SHEET_SHOTS,'inspect-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.hero-stage,.hs-content,.hd-scroll,.hd-body,.hd-amounts,.hs-pack-head,.hd-wallet,.hero-drawer'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>2).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const drawer=p=>p.locator('.hero-drawer:not([hidden])');
const expect=async(p,re)=>assert.match(await drawer(p).innerText(),re);
const inspect=async(p,name)=>{
  await p.locator('.hero-stage .hs-edit-name').filter({hasText:name}).first().click();
  await drawer(p).locator('h2').filter({hasText:name}).waitFor();
  assert.equal(await p.locator('.hc-dialog[open]').count(),0);
};
const close=p=>click(p,'[data-panel-action=close]');
const coin=async(p,key)=>{await click(p,'[data-coin='+key+']');await ready(p);};
const number=(p,k)=>p.locator('.hd-breakdown>div').filter({hasText:k}).locator('b');
const waitForCoin=(p,k,n)=>number(p,k).filter({hasText:n}).waitFor();
try {
  const state=store.read(),pc=state.campaigns[0].entries[0];
  const {next}=mergeBeyond({},mapBeyondCharacter(source),'701');
  next.details.features.push(
    {name:'Font of Magic',uses:0,max:3,meta:{kind:'action',recovery:'long',source:'Sorcerer'}},
    {name:'Metamagic',notes:'Subtle Spell, Quickened Spell',meta:{kind:'action',source:'Sorcerer'}});
  Object.assign(pc,next,{resources:next.vitals,playbook:{spells:'',supplies:'',features:''},face:4});
  delete pc.vitals;
  store.write(state);
  await fixture.start({scene:null,combat:true,discord:''});
  const player=await page(1250,875),dm=await page(1470,910);
  const who=await fixture.invite('Alice','a');
  await player.goto(who.url);
  await click(player,'#accept');
  await click(player,'[data-do=tab][data-id=sheet]');
  await ready(player);
  await dm.goto(base);
  await click(dm,'aside [data-id=character]');
  await click(dm,'[data-do=detail][data-id=a]');
  await ready(dm);
  await inspect(dm,'Unarmed Strike');
  await expect(dm,/Bludgeoning/);await expect(dm,/Grapple/);await expect(dm,/Shove/);await expect(dm,/DC 15/);
  assert.equal(await drawer(dm).locator('[data-id="1d20+7"]').count(),1);
  await shot(dm,'strike');
  await click(dm,'[data-panel-action=pin]');
  await click(dm,'[data-panel-action=side]');
  await inspect(dm,'Lionheart');
  await expect(dm,/Graze/);
  await click(dm,'[data-panel-action=prev]');
  await expect(dm,/DC 15/);
  await click(dm,'[data-panel-action=next]');
  await expect(dm,/Greatsword/);
  await click(dm,'.hero-drawer [data-id="1d20+7"]');
  await dm.locator('#dice-tray .roll strong').waitFor();
  await click(dm,'#dice-tray [data-do=close]');
  await click(dm,'[data-panel-action=side]');
  await click(dm,'[data-panel-action=pin]');
  await dm.keyboard.press('Escape');
  await drawer(dm).waitFor({state:'hidden'});
  await click(dm,'.hs-combat-links [data-value=Dash]');
  await expect(dm,/movement/i);
  await close(dm);
  await click(dm,'[data-value=Strength]');
  await expect(dm,/Athletics/);
  await click(dm,'.hero-drawer [data-value=athletics]');
  await expect(dm,/Skill check/);
  await click(dm,'.hd-check-form summary');
  await dm.locator('.hd-check-form [name=magic]').fill('2');
  await click(dm,'.hd-check-form [type=submit]');
  await drawer(dm).waitFor({state:'hidden'});
  await player.locator('.hs-skills .hs-check').filter({hasText:'Athletics'}).filter({hasText:'+9'}).waitFor();
  await click(dm,'.hs-hp-label');
  await expect(dm,/Death saves/);
  await close(dm);
  await click(dm,'.hs-subline [data-value=Classes]');
  await expect(dm,/Oath of Devotion/);await expect(dm,/d10/);
  await close(dm);
  await click(dm,'.hs-subline [data-value=Species]');
  await expect(dm,/Powerful Build/);
  await click(dm,'.hero-drawer [data-value=species]');
  await dm.locator('.character-builder [data-field=species]').waitFor();
  await click(dm,'.character-builder [data-cb=close]');
  await click(dm,'[data-hero=origin]');
  assert.equal(await dm.locator('.hs-tabs [aria-selected=true]').getAttribute('data-value'),'background');
  const originText=await dm.locator('.hs-origin').innerText();
  for (const name of ['Soldier','Strength +2','Constitution +1','Insight, Intimidation','Dice Set','Savage Attacker','mountain pass'])
    assert.ok(originText.includes(name),name);
  await shot(dm,'origin');
  await click(dm,'.hs-identity [data-value=background]');
  await expect(dm,/Dice Set/);await expect(dm,/Savage Attacker/);await expect(dm,/pouch of coins/);
  await shot(dm,'background');
  await click(dm,'.hero-drawer [data-value=background]');
  await dm.locator('.character-builder [data-field=background]').first().waitFor();
  assert.equal(await dm.locator('.character-builder [data-field="story.traits"]').inputValue(),'Hungry for stories');
  await click(dm,'.character-builder [data-panel=linked-background] summary');
  assert.match(await dm.locator('.character-builder [data-panel=linked-background]').innerText(),/mountain pass/);
  await click(dm,'.character-builder [data-cb=close]');
  await tab(player,'background');
  const filter=(p,key)=>click(p,'.hs-bio .hs-filters input[value='+key+'] + span');
  await filter(player,'characteristics');
  assert.equal(await player.locator('.hs-bio .hs-origin').count(),0);
  assert.match(await player.locator('.hs-bio').innerText(),/Duty before glory/);
  await click(player,'.hs-note [data-value=flaws]');
  await click(player,'[data-note-edit]');
  await player.locator('textarea[data-note]').fill('Never asks for directions');
  await click(player,'[data-note-save]');
  await dm.locator('.hs-traits').filter({hasText:'Never asks for directions'}).waitFor();
  await ready(player);
  await close(player);
  await filter(player,'appearance');
  assert.match(await player.locator('.hs-bio').innerText(),/A dark cloak/);
  await filter(player,'backstory');
  assert.match(await player.locator('.hs-bio').innerText(),/Past the lake/);
  await filter(player,'origin');
  await player.locator('.hs-origin').waitFor();
  assert.equal(await player.locator('.hs-bio .hs-traits').count(),0);
  await tab(player,'actions');
  assert.equal(await player.locator('.hs-actions input:checked').inputValue(),'all');
  console.log('PASS Origin, selected increases and training, builder, background filters and live trait edits');
  await tab(dm,'actions');
  await click(dm,'.hs-level[data-value=Experience]');
  await expect(dm,/Milestone/);
  await close(dm);
  await click(dm,'.hs-shield');
  await expect(dm,/Chain Mail/);
  await close(dm);
  await click(dm,'[data-value=Conditions]');
  await expect(dm,/Prone/);
  await close(dm);
  await tab(dm,'spells');
  await inspect(dm,'Cure Wounds');
  await expect(dm,/2d8\+3/);await expect(dm,/4d8\+3/);await expect(dm,/Touch/);
  await shot(dm,'spell');
  await close(dm);
  await tab(dm,'features');
  await inspect(dm,'Channel Divinity');
  await expect(dm,/Remaining/);
  await click(dm,'.hero-drawer [data-hero=feature]');
  await ready(dm);
  await expect(dm,/1 \/ 2/);
  await close(dm);
  await tab(player,'features');
  await inspect(player,'Metamagic');
  await inspect(dm,'Font of Magic');
  await click(player,'[data-fold="option-Quickened Spell"] summary');
  await click(player,'[data-fold="option-Quickened Spell"] [data-cost="2"]');
  await drawer(dm).getByText('1 / 3',{exact:true}).waitFor();
  await drawer(player).getByText('1 / 3 remaining',{exact:true}).waitFor();
  assert.equal(await drawer(player).locator('[data-cost="2"]').count(),0);
  assert.equal(await drawer(player).locator('[data-fold="option-Quickened Spell"][open]').count(),1);
  await shot(player,'metamagic');
  await click(player,'[data-fold="option-Subtle Spell"] summary');
  await click(player,'[data-fold="option-Subtle Spell"] [data-cost="1"]');
  await drawer(dm).getByText('0 / 3',{exact:true}).waitFor();
  await close(dm);await close(player);
  console.log('PASS Selected options spend the correct cost from a shared feature pool and stop at zero');
  console.log('PASS Read-first actions, attacks, armor, conditions, spells, feature uses, rolls, docking and history');
  for (const p of [dm,player]) await tab(p,'inventory');
  assert.match(await player.locator('.hs-content').innerText(),/A white stone/);
  assert.equal(await player.locator('.hs-container .hs-gear').count(),2);
  assert.equal(await player.locator('.hs-money .hs-coin').count(),5);
  for (const p of [player,dm]) await inspect(p,'Birch wand');
  await expect(dm,/1 \/ 3/);
  await click(player,'.hero-drawer [data-value=spendCharge]');
  await drawer(dm).getByText('0 / 3',{exact:true}).waitFor();
  assert.equal(await drawer(dm).locator('[data-value=spendCharge]').count(),0);
  await click(dm,'.hero-drawer [data-value=restoreCharge]');
  await drawer(player).getByText('1 / 3',{exact:true}).waitFor();
  assert.equal(hero().details.inventory.find(r=>r.name==='Birch wand').meta.chargesUsed,2);
  await click(dm,'.hero-drawer [data-hero=custom]');
  const custom=dm.locator('.hc-dialog[open]');
  await custom.locator('[name=chargesUsed]').fill('8');
  await custom.locator('[type=submit]').click();
  await custom.locator('.hc-error').filter({hasText:'cannot exceed'}).waitFor();
  await custom.locator('[name=chargeMax]').fill('8');
  await custom.locator('[type=submit]').click();
  await drawer(player).getByText('0 / 8',{exact:true}).waitFor();
  await close(player);
  console.log('PASS Tracking charges on an imported item from both seats and editing its limits');
  await inspect(dm,'Chain Mail');
  await expect(dm,/75 gp/);await expect(dm,/55 lb/);await expect(dm,/Armor Class/);
  await close(dm);
  await shot(dm,'inventory');
  for (const p of [dm,player]) await click(p,'.hs-balance');
  await waitForCoin(dm,'Gold','2,148');
  await shot(dm,'wallet');
  await field(player,'gp').fill('12');
  await field(player,'cp').fill('8');
  await coin(player,'add');
  await waitForCoin(dm,'Gold','2,160');
  await waitForCoin(dm,'Copper','8');
  assert.equal(await field(player,'gp').inputValue(),'');
  await field(dm,'pp').fill('1');
  await coin(dm,'remove');
  await dm.locator('.hd-bad').filter({hasText:/not enough/i}).waitFor();
  assert.equal(hero().details.coins.gp,2160);
  await field(dm,'makeChange').check();
  await coin(dm,'remove');
  await waitForCoin(player,'Gold','2,150');
  await field(dm,'ep').fill('123');
  await coin(dm,'clear');
  assert.equal(await field(dm,'ep').inputValue(),'');
  await click(dm,'.hd-coin-settings summary');
  await field(dm,'ignoreWeight').uncheck();
  await ready(dm);
  await field(dm,'containers').check();
  await ready(dm);
  await field(player,'to').waitFor();
  await field(player,'gp').fill('50');
  await coin(player,'move');
  assert.equal(hero().details.coins.gp,2150);
  await waitForCoin(dm,'Gold','2,100');
  await field(dm,'from').selectOption({label:'Backpack'});
  await waitForCoin(dm,'Gold','50');
  await field(dm,'lifestyle').selectOption({label:'Modest (1 gp)'});
  await ready(dm);
  await field(dm,'days').fill('3');
  await coin(dm,'expense');
  await waitForCoin(dm,'Gold','47');
  assert.equal(hero().details.coins.gp,2147);
  await shot(dm,'bags');
  await field(dm,'containers').uncheck();
  await ready(dm);
  await waitForCoin(dm,'Gold','2,147');
  assert.equal(hero().details.wallet.bags,undefined);
  await close(dm);await close(player);
  console.log('PASS Five coin icons, add, remove, overdraft, clear, change, weight, transfers, per-bag spending, lifestyle and shared balances');
  for(const p of [dm,player]) await tab(p,'notes');
  assert.match(await dm.locator('.hs-content').innerText(),/The coast guard/);
  await click(player,'.hs-note [data-value=backstory]');
  await click(player,'[data-note-edit]');
  await player.locator('textarea[data-note]').fill('Three doors\nTwo keys');
  await tab(player,'actions');
  await inspect(player,'Unarmed Strike');
  await close(player);
  await tab(player,'notes');
  await click(player,'.hs-note [data-value=backstory]');
  assert.equal(await player.locator('[data-note-edit]').innerText(),'Resume edit');
  await click(player,'[data-note-edit]');
  assert.equal(await player.locator('textarea[data-note]').inputValue(),'Three doors\nTwo keys');
  await click(dm,'.hs-note [data-value=allies]');
  await click(dm,'[data-note-edit]');
  await dm.locator('textarea[data-note]').fill('The Harbormaster');
  await click(dm,'[data-note-save]');
  await player.locator('.hs-note').filter({hasText:'Harbormaster'}).waitFor();
  assert.equal(await player.locator('textarea[data-note]').inputValue(),'Three doors\nTwo keys');
  await click(player,'[data-note-save]');
  await dm.locator('.hs-note').filter({hasText:'Two keys'}).waitFor();
  assert.equal(hero().details.backstory,'Three doors\nTwo keys');
  await close(dm);await close(player);
  for (const p of [player,dm]) {
    await click(p,'.hs-note [data-value=enemies]');
    await click(p,'[data-note-edit]');
  }
  await player.locator('textarea[data-note]').fill('Giants');
  await dm.locator('textarea[data-note]').fill('Harpies and owls');
  await click(dm,'[data-note-save]');
  await player.locator('.hd-conflict').waitFor();
  assert.equal(await player.locator('.hd-conflict p').textContent(),'Harpies and owls');
  assert.ok(await player.locator('[data-note-save]').isDisabled());
  assert.equal(await player.locator('textarea[data-note]').inputValue(),'Giants');
  await click(player,'[data-note-rebase]');
  await player.locator('textarea[data-note]').fill('Harpies, owls and giants');
  await click(player,'[data-note-save]');
  await dm.locator('.hs-note').filter({hasText:'owls and giants'}).waitFor();
  assert.equal(hero().details.enemies,'Harpies, owls and giants');
  await close(dm);await close(player);
  console.log('PASS Unsent notes survive a tab change and a DM edit prompts comparison before saving');
  await tab(dm,'extras');
  await click(dm,'[data-hero=companion]');
  await expect(dm,/loyal bird/);
  await close(dm);
  await click(player,'[data-hero=theme]');
  await player.setViewportSize({width:390,height:844});
  await click(player,'[data-hero=origin]');
  await player.locator('.hs-origin').scrollIntoViewIfNeeded();
  await shot(player,'mobile-origin');
  await filter(player,'backstory');
  assert.match(await player.locator('.hs-bio').innerText(),/Two keys/);
  await tab(player,'inventory');await click(player,'.hs-balance');
  await shot(player,'mobile');
  await field(player,'sp').fill('6');
  await coin(player,'add');await waitForCoin(player,'Silver','6');
  await close(player);
  await tab(player,'actions');
  await inspect(player,'Unarmed Strike');
  await shot(player,'mobile-strike');
  await close(player);
  assert.deepEqual(errors,[]);
  console.log('PASS Five notes sections, owner and DM edits while typing, Extras, narrow dark-mode coin and inspection panels');
} catch (error) {
  console.error(errors);
  for(const p of browser.contexts().flatMap(c=>c.pages())) {
    if (process.env.SHEET_SHOTS) await p.screenshot({path:join(process.env.SHEET_SHOTS,'inspect-error-'+p.viewportSize().width+'.png')}).catch(()=>{});
    console.error(await p.locator('.hero-status,.hd-notice').allTextContents().catch(()=>[]));
  }
  throw error;
} finally {
  await browser.close();
  await fixture.close();
}
