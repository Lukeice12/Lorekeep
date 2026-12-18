// Optional, exhaustive catalog run. Normal unit tests keep the short feedback
// cycle. This also opens and saves every entry in an isolated character.
import assert from 'node:assert/strict';
import {indexLibrary} from '../public/creator/library-index.mjs';
import {possibleActions} from '../public/creator/library-actions.mjs';
import {blankDraft,setRules,addClass,selectSpecies,selectBackground,suggest,draftFrom} from '../public/creator/draft.mjs';
import {magicalList} from '../public/creator/choices.mjs';
import {core} from '../public/creator/catalog.mjs';
import {subclassAt} from '../public/creator/classic.mjs';
import {catalogItem,catalogMeta} from '../public/creator/armory.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {takeEquipment} from '../lib/sheet-gear.mjs';
import {customize} from '../lib/sheet-custom.mjs';

const rows=[...indexLibrary().values()];
const only=kind=>rows.filter(r=>r.kind===kind);
function build(name='Fighter',year=24,level=5){
  const b=blankDraft();
  b.name='Marin';
  if(year===14)setRules(b,'2014');
  addClass(b,name,level);
  return b;
}
function reopen(sheet){
  assert.equal(detailError(sheet.details),'');
  const draft=draftFrom(sheet);
  assert.equal(builderError(draft,sheet),'');
  const after=projectBuild(draft,sheet);
  for(const key of ['maxHp','ac','speed','initiativeBonus','proficiency','passive','scores'])
    assert.deepEqual(after[key],sheet[key],key+' changed after reopening');
  for(const key of ['spellbook','inventory','features'])
    assert.deepEqual(after.details[key].map(r=>r.name).sort(),sheet.details[key].map(r=>r.name).sort(),key+' changed after reopening');
  return after;
}
function finish(b){
  suggest(b);
  return reopen(projectBuild(b));
}
const failures=[];
function sweep(label,entries,test){
  let count=0;
  const before=failures.length;
  for(const [key,value] of entries){
    try{test(value);count++;}
    catch(e){failures.push([key,e.message.slice(0,240)]);}
  }
  console.log(label+' · '+count+' passed, '+(failures.length-before)+' failed');
}
function* pathways(){
  for(const r of only('Subclass')){
    const first=subclassAt({name:r.base,edition:r.year===14?2014:2024});
    for(let n=first;n<=20;n++)yield [r.id+' '+n,{r,n}];
  }
}
function* options(){
  for(const kind of ['Feat','Species','Background'])for(const r of only(kind))
    for(const year of [14,24])yield [r.id+' '+year,{r,year}];
}
const chosen=process.argv.slice(2);
const run=key=>!chosen.length||chosen.includes(key);
if(run('paths'))sweep('Subclass levels',pathways(),({r,n})=>{
  const b=build(r.base,r.year,n);
  b.classes[0].subclass=r.name;
  assert.equal(finish(b).build.classes[0].subclass,r.name);
});
if(run('options'))sweep('Origins and feats in both editions',options(),({r,year})=>{
  const b=build('Fighter',year,r.kind==='Feat'?20:5);
  // Prerequisites are tested separately. Exercise every choice as a DM
  // reward without requiring a matching race, class and preceding feats.
  if(r.kind==='Feat'){b.settings.featRules=false;b.picks['extra.feats']=[r.name];}
  if(r.kind==='Species')selectSpecies(b,r.name);
  if(r.kind==='Background')selectBackground(b,r.name);
  const s=finish(b);
  if(r.kind==='Feat')assert(derive(b).feats.includes(r.name));
  else assert.equal(s.build[r.kind.toLowerCase()],r.name);
});
if(run('spells'))sweep('Learn, grant or prepare a spell',only('Spell').map(r=>[r.id,r]),r=>{
  const guild=r.name==='Encode Thoughts';
  const classes=guild?['Wizard']:r.classes.filter(n=>!!core[n]);
  for(const name of classes){
    const b=build(name,r.year,20),c=b.classes[0];
    if(guild)selectBackground(b,'Dimir Operative');
    if(r.spell.source?.includes('Wildemount')){
      c.subclass='Chronurgy Magic';
      if(!magicalList(c,r.spell,b))c.subclass='Graviturgy Magic';
    }
    const actions=possibleActions(b,r),action=actions.find(a=>a.apply);
    if(!action&&!actions[0]?.reason?.includes('Already granted'))continue;
    action?.apply();
    const s=finish(b);
    if(s.details.spellbook.some(v=>v.name===r.name))return;
  }
  throw Error('No eligible character learned this spell');
});
if(run('gear')){
  const b=build();suggest(b);b.items=[];b.coins={gp:100000};
  const source=projectBuild(b);
  sweep('Purchase or grant, equip and reopen',only('Equipment').map(r=>[r.id,r]),r=>{
    const item=catalogItem(r.gear),x=structuredClone(source);
    takeEquipment(x,{catalog:item.id,buy:item.price!=null,quantity:1});
    if(item.service){
      assert.equal(x.details.inventory.length,0);
      assert.equal(detailError(x.details),'');
      return;
    }
    const row=x.details.inventory.findIndex(i=>i.meta.catalog===item.id);
    assert(row>=0);
    if(item.canEquip||item.attune){
      const value={...x.details.inventory[row],...(item.canEquip?{equipped:true}:{}),...(item.attune?{attuned:true}:{})};
      customize(x,{action:'custom',list:'inventory',row,pin:catalogMeta(item).kind==='weapon',value});
    }
    assert(reopen(x).details.inventory.some(i=>i.meta.catalog===item.id));
  });
}
if(failures.length){
  console.error(failures.slice(0,25));
  throw Error(failures.length+' catalog cases failed.');
}
