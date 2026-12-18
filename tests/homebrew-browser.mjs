// Real isolated player and DM sessions backed by a synthetic Beyond character.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tableServer} from './table-fixture.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const source=paladin();
source.currencies={gp:900};
const fixture=await tableServer(undefined,undefined,{fetchCharacter:async()=>structuredClone(source)});
const {store,base}=fixture;
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const click=(p,s)=>p.locator(s).first().click();
const tab=(p,t)=>click(p,'[data-hero=tab][data-value='+t+']');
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
  if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'homebrew-'+name+'.png')});
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('html,.lk-brew form,.br-kinds,.hero-stage,.hs-content,.lk-panes,.lk-results,.lk-reader,.lk-picker,.lk-top,.lk-intake,.li-entries,.li-content,.cb-screen,.cb-top'))
    .filter(el=>el.clientWidth && el.scrollWidth-el.clientWidth>3).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(bad,[],name);
}
const player=await page(1250,875),dm=await page(1470,910);
try {
  const state=store.read(),pc=state.campaigns[0].entries[0];
  const {next}=mergeBeyond({},mapBeyondCharacter(source),'701');
  Object.assign(pc,next,{resources:next.vitals,playbook:{spells:'',supplies:'',features:''},face:4});
  delete pc.vitals;
  pc.resources={...pc.resources,hp:3};
  store.write(state);
  await fixture.start({scene:null,combat:false,discord:''});
  const who=await fixture.invite('Alice','a');
  await player.goto(who.url);
  await click(player,'#accept');
  await click(player,'[data-do=tab][data-id=sheet]');
  await ready(player);
  await dm.goto(base);
  await click(dm,'aside [data-id=character]');
  await click(dm,'[data-do=detail][data-id=a]');
  await ready(dm);
  const book=p=>p.locator('dialog.lk-library[open]');
  const op=(p,k,v)=>book(p).locator('[data-lib="'+k+'"]'+(v==null?'':'[data-key="'+v+'"]')).first().click();
  const search=(p,s)=>book(p).getByRole('searchbox').fill(s);
  const title=(p,name)=>book(p).locator('.lk-reader h2').filter({hasText:name}).waitFor();
  const notice=(p,re)=>book(p).locator('[role=status]').filter({hasText:re}).waitFor();
  const opened=async p=>{await click(p,'[data-hero=library]');await notice(p,/private/);};
  await opened(player);await opened(dm);
  const editor=p=>p.locator('dialog.lk-brew[open]');
  const command=(p,op)=>editor(p).locator('[data-brew="'+op+'"]').first().click();
  const field=(p,k,base='[data-main]')=>editor(p).locator(base+' [name="'+k+'"]').last();
  const enter=async (p,type,n)=>{
    await op(p,'brew');await editor(p).locator('[data-kind="'+type+'"]').click();await field(p,'name').fill(n);
  };
  const submit=async(p,name)=>{
    await command(p,'save');await editor(p).waitFor({state:'detached'});await title(p,name);
  };
  await op(dm,'brew');await shot(dm,'options');await command(dm,'close');
  await enter(dm,'Subclass','Oath of the Rose');
  await field(dm,'description').fill('Patience before thorns.');
  await field(dm,'base').selectOption('Paladin');
  await command(dm,'feature');
  const trait='[data-grant=feature]';
  await field(dm,'name',trait).fill('Thorn step');
  await field(dm,'activation',trait).selectOption('bonus');
  await field(dm,'damage',trait).fill('2d6');
  await field(dm,'damageType',trait).fill('Piercing');
  await field(dm,'roll',trait).selectOption('melee');
  await field(dm,'limit',trait).selectOption('pb');
  await field(dm,'recovery',trait).selectOption('short');
  await shot(dm,'subclass');
  await command(dm,'spell');
  await field(dm,'name','[data-grant=spell]').fill('Misty Step');
  await field(dm,'cast','[data-grant=spell]').selectOption('free');
  await command(dm,'effect');await field(dm,'what','[data-grant=effect]').selectOption('ac');
  await field(dm,'value','[data-grant=effect]').fill('2');
  await editor(dm).locator('[data-grant=effect] [data-brew=duplicate]').click();
  await field(dm,'what','[data-grant=effect]').selectOption('speed');
  await field(dm,'level','[data-grant=effect]').fill('8');
  await shot(dm,'levels');
  await submit(dm,'Oath of the Rose');
  await op(player,'tab','mine');assert.equal(await book(player).locator('[data-lib=row]').count(),0);
  await op(dm,'share');await op(dm,'publish');await notice(dm,/Shared at this table/);
  await op(dm,'editBrew');await field(dm,'name').fill('Oath of the Thorn');await submit(dm,'Oath of the Thorn');
  await op(dm,'close');
  await op(player,'reload');await op(player,'tab','table');await title(player,'Oath of the Rose');
  await op(player,'use');await player.locator('[data-cb=removeBrew]').first().waitFor();
  await shot(player,'builder');
  await click(player,'[data-cb=step][data-value=Review]');await click(player,'[data-cb=commit]');
  await player.locator('.character-builder[open]').waitFor({state:'hidden'});await ready(player);
  await dm.getByRole('button',{name:'View Thorn step',exact:true}).first().waitFor();
  assert.equal(hero().build.classes[0].subclass,'Oath of the Rose');
  assert.equal(hero().resources.hp,3);
  assert.equal(hero().details.features.find(f=>f.name==='Thorn step').max,3);
  assert(hero().details.spellbook.find(s=>s.name==='Misty Step')?.meta.freeRef);
  assert(!hero().details.features.some(f=>f.name==='Oath of the Thorn'));
  assert.equal(hero().build.brews.length,1);
  await click(player,'[data-hero=theme]');await player.setViewportSize({width:390,height:815});
  await opened(player);await op(player,'brew');await shot(player,'options-mobile');await command(player,'close');
  await enter(player,'Spell','Arc bloom');
  await field(player,'school').fill('Illusion');await field(player,'damage').fill('1d8');
  await field(player,'level').fill('2');await field(player,'stat').selectOption('6');
  await field(player,'proficient').check();await shot(player,'spell-mobile');
  await submit(player,'Arc bloom');await op(player,'use');await notice(player,/added to your sheet/);
  assert.ok(hero().attacks.find(a=>a.name==='Arc bloom'&&a.hit===hero().details.spellAttack));
  await op(player,'back');
  for(const [kind,name] of [['Weapon','Glass saber'],['Equipment','Mirror salt'],['Feature','Drink light'],['Species','Heronfolk'],['Background','Bloom tender'],['Feat','Blue sparks']]){
    await enter(player,kind,name);
    await field(player,'description').fill('Watch reflections.');
    if(kind==='Weapon')await field(player,'damage').fill('1d8+4');
    if(kind==='Equipment'){await field(player,'magic').check();await field(player,'chargeMax').fill('6');}
    if(kind==='Feature'){await field(player,'max').fill('2');await field(player,'recovery').selectOption('short');}
    if(kind==='Species'){
      await command(player,'effect');await field(player,'what','[data-grant=effect]').selectOption('expert');
      await field(player,'value','[data-grant=effect]').selectOption('perception');
      await shot(player,'species-mobile');
    }
    await submit(player,name);
    await op(player,'back');
  }
  await op(player,'tab','mine');assert.equal(await book(player).locator('[data-lib=row]').count(),7);
  await op(player,'brew');await editor(player).locator('[data-kind="Feat"]').click();
  await field(player,'name').fill('Private draft');
  await fixture.manage('update',{id:who.id,role:'player',characterId:'b'});
  await player.locator('dialog.character-builder[open]').first().waitFor({state:'detached'});
  assert.equal(await player.locator('dialog.character-builder[open]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS Private authoring for eight kinds, separate shared snapshots, live level-gated subclass roll and spell grant, mobile, reassignment');
} catch(error) {
  console.error(errors);
  for(const p of [player,dm]){
    console.error(await p.locator('.hero-status,.cb-error,.lk-library [role=status]').allTextContents());
    if(process.env.SHEET_SHOTS)await p.screenshot({path:join(process.env.SHEET_SHOTS,'homebrew-error-'+p.viewportSize().width+'.png')});
  }
  throw error;
} finally {
  await browser.close();await fixture.close();
}
