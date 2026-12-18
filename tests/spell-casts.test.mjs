import test from 'node:test';
import assert from 'node:assert/strict';
import {castingOptions,canCast,ritualAccess} from '../public/spell-casts.mjs';
import {heroSheet} from '../public/hero-sheet.mjs';
import {infoView} from '../public/hero-info.mjs';
import {blankDraft,setRules,addClass,selectSpecies,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {applySheetAction} from '../public/hero-actions.mjs';
import {recoverSheet} from '../public/rest-rules.mjs';
import {castArcana} from '../lib/sheet-hemocraft.mjs';

function build(name,l=5,earlier=false,change=()=>{}){
  const b=blankDraft();b.name='Marin';if(earlier)setRules(b,'2014');
  const c=addClass(b,name,l);change(b,c);suggest(b);
  return b;
}
const row=(s,name)=>s.details.spellbook.findIndex(r=>r.name===name);
const spell=(s,name)=>s.details.spellbook[row(s,name)];
const options=(s,name)=>castingOptions(s,row(s,name));
const panel=(sheet,name)=>infoView({sheet},{kind:'inspect',list:'spellbook',row:row(sheet,name)}).body;

test('Earlier and revised Wizards can still cast an unprepared ritual from their books without spending slots',()=>{
  for(const old of [true,false]){
    const b=build('Wizard',5,old,(b,c)=>{c.book=['Detect Magic'];b.settings.showUnprepared=false;});
    const s=projectBuild(b),d=spell(s,'Detect Magic');
    assert.equal(d.prepared,false);assert(canCast(s,d));
    assert.deepEqual(options(s,d.name).pools,[]);
    const v=options(s,d.name).variants.find(v=>v.id==='ritual');
    assert.equal(v.level,1);assert.equal(v.spend,null);assert.match(v.detail,/10 extra/);
    assert.match(panel(s,d.name),/Cast as a ritual/);assert.doesNotMatch(panel(s,d.name),/Slot levels/);
    assert.match(heroSheet(s,{tab:'spells'}),/Detect Magic/);
    d.prepared=true;
    assert.equal(options(s,d.name).pools.length,3);
  }
  const alarm={name:'Alarm',level:1,meta:{managed:true,source:'Ranger',ritual:true},prepared:true};
  const sheet={build:{classes:[{name:'Ranger',edition:2014}],settings:{rules:'2014'}}};
  assert(!ritualAccess(sheet,alarm).ritual);delete sheet.build.classes[0].edition;
  assert(ritualAccess(sheet,alarm).ritual);alarm.prepared=false;
  assert(!canCast(sheet,alarm));
});
test('A 2014 innate level 2 reaction rolls 3d10 for free, then keeps normal slot scaling distinct',()=>{
  const b=build('Wizard',5,true,b=>selectSpecies(b,'Tiefling (2014)'));
  const s=projectBuild(b),key='Hellish Rebuke',base=spell(s,key),p=options(s,key);
  const free=p.variants.find(x=>x.id==='free');
  assert.equal(base.level,1);assert.equal(base.meta.damage,'2d10');assert.equal(p.pools[0].level,1);
  assert.equal(free.level,2);assert.equal(free.formula,'3d10');
  assert.match(panel(s,key),/Level 2 · 3d10/);
  const slots=structuredClone(s.details.slots);
  applySheetAction({},s,free.spend);
  assert.equal(options(s,key).variants[0].enabled,false);assert.deepEqual(s.details.slots,slots);
  recoverSheet(s,false);assert.equal(options(s,key).variants[0].enabled,false);
  recoverSheet(s,true);assert.equal(options(s,key).variants[0].enabled,true);
});
test('Ritual books, at-will magic and single-use earlier Warlock invocations have separate costs and level gates',()=>{
  const b=build('Warlock',7,true,b=>{
    b.picks['Warlock.boon']=['Pact of the Tome'];
    b.picks['Warlock.invocations']=['Book of Ancient Secrets','Thief of Five Fates','Armor of Shadows','Mire the Mind'];
    b.picks['Warlock.inscribed']=['Water Breathing'];
  });
  const s=projectBuild(b);
  for(const name of [...b.picks['Warlock.rituals'],'Water Breathing']){
    const v=options(s,name);
    assert.equal(v.pools.length,0);assert.equal(v.variants[0].id,'ritual');assert.equal(v.variants[0].spend,null);
  }
  assert.equal(options(s,'Mage Armor').variants[0].id,'will');
  assert.equal(options(s,'Bane').grant.enabled,true);
  castArcana(s,{row:row(s,'Bane')});assert.equal(s.details.pact.used,1);
  assert.equal(options(s,'Bane').grant.enabled,false);assert.equal(options(s,'Slow').grant.enabled,true);
  assert.throws(()=>castArcana(s,{row:row(s,'Bane')}),/needs/);
  recoverSheet(s,false);assert.equal(s.details.pact.used,0);assert.equal(options(s,'Bane').grant.enabled,false);
  recoverSheet(s,true);assert.equal(options(s,'Bane').grant.enabled,true);
  b.picks['Warlock.inscribed']=['Forbiddance'];assert.match(builderError(b,{}),/Copied rituals/);
});
test('Quick rituals retain both the ordinary method and the independent daily rest counter',()=>{
  const b=build('Wizard',5,true,(b,c)=>{c.subclass='Order of Scribes';c.book=['Detect Magic'];});
  const s=projectBuild(b),key='Detect Magic';
  const actions=()=>options(s,key).variants;
  assert.deepEqual(actions().map(x=>x.id),['ritual','scribe']);
  applySheetAction({},s,actions()[1].spend);
  assert.equal(actions()[0].enabled,true);assert.equal(actions()[1].enabled,false);
  recoverSheet(s,true);assert.equal(actions()[1].enabled,true);
});
