import assert from 'node:assert/strict';
import test from 'node:test';
import {blankDraft,addClass,setRules,suggest,draftFrom,changeEdition} from '../public/creator/draft.mjs';
import {featuresOf,magicLimits,availableSpells,subclassesFor,slotsFor,descriptors,step} from '../public/creator/choices.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {infusionsAt} from '../public/creator/earlier-artificer.mjs';
import {plansAt} from '../public/creator/specialists.mjs';
import {readyPlan,recipeItems,craftItem,workshop,removeCreation} from '../public/creator/workbench.mjs';
import {catalogItem} from '../public/creator/armory.mjs';
import {useEquipment} from '../lib/sheet-gear.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';

function build(level,sub='Alchemist',old=true){
  const b=blankDraft();
  b.name='Ink';
  if(old)setRules(b,'2014');
  const c=addClass(b,'Artificer',level);
  if(level>=3)c.subclass=sub;
  suggest(b);return b;
}
const names=(b)=>featuresOf(b.classes[0]).map(f=>f.name);
const feature=(sheet,n)=>sheet.details.features.find(f=>f.name===n);
const spell=(sheet,n)=>sheet.details.spellbook.find(s=>s.name===n);

test('All four older specialist careers work through level 20 with infusions, spell preparation and the right spells',()=>{
  const paths=subclassesFor('Artificer',build(3).classes[0]);
  assert.deepEqual(paths,['Alchemist','Armorer','Artillerist','Battle Smith']);
  for(const path of paths)for(let l=1;l<=20;l++){
    const b=build(l,path),c=b.classes[0],s=projectBuild(b),d=draftFrom(s);
    assert.equal(c.edition,2014);
    assert.equal(c.subclass,l<3?'':path);
    assert.equal(names(b).includes('Infuse Item'),l>=2);assert.ok(!names(b).includes('Replicate Magic Item'));
    assert.equal(names(b).includes('Tool Expertise'),l>=6);
    const items=l<2?0:2+Math.floor((l-2)/4);
    assert.equal(step(c,'infusions'),items*2);
    assert.equal(b.picks['Artificer.infusions']?.length||0,items*2);
    assert.equal(magicLimits(b,c).prepared,Math.max(1,Math.floor(l/2)+derive(b).mods[3]));
    assert.equal(c.spells.length,magicLimits(b,c).prepared);
    assert.equal(magicLimits(b,c).cantrips,2+Number(l>=10)+Number(l>=14));
    const list=availableSpells(b,c).map(s=>s.name);
    assert.ok(list.includes('Mending'));assert.ok(!list.includes('True Strike'));
    assert.ok(!list.includes('Dragon’s Breath'));assert.ok(!list.includes('Circle of Power'));
    assert.ok(!list.includes('Homunculus Servant'));
    assert.deepEqual(d.classes[0],s.build.classes[0]);
    assert.deepEqual(projectBuild(d,s).scores,s.scores);
    if(l>=3&&path==='Alchemist'){
      assert.equal(feature(s,'Experimental Elixir').max,1+Number(l>=6)+Number(l>=15));
      assert.equal(feature(s,'Elixir · Healing').meta.damage.slice(0,3),'2d4');
      if(l>=13)assert.ok(spell(s,'Blight')?.meta.granted);
      if(l>=15)assert.ok(spell(s,'Heal')?.meta.freeRef);
    }
    if(l>=5&&path==='Battle Smith')assert.ok(spell(s,'Branding Smite')?.meta.granted);
    if(l>=3&&path==='Armorer')assert.deepEqual(descriptors(b).find(d=>d.key==='Artificer.armor').options,['Guardian','Infiltrator']);
  }
  const b=build(1);addClass(b,'Wizard',1);
  assert.deepEqual(slotsFor(b),[3]);
  const a=build(3,'Armorer');changeEdition(a,a.classes[0],'2024');
  assert.ok(names(a).includes('Replicate Magic Item'));
  assert.ok(!a.picks['Artificer.infusions']);
  const imported=mapBeyondCharacter({name:'Ink',classes:[{level:6,definition:{name:'Artificer',isLegacy:true},subclassDefinition:{name:'Battle Smith'}}]});
  assert.equal(draftFrom(imported).classes[0].edition,2014);
});
test('Every infusion and revised plan offers real same-edition equipment at the correct tier',()=>{
  for(const old of [true,false])for(const l of [2,6,10,14,18,20]){
    const c=build(l,'Armorer',old).classes[0];
    const plans=(old?infusionsAt:plansAt)(l);
    for(const plan of plans){
      const ids=recipeItems(c,plan);
      assert.ok(ids.length,plan);
      for(const id of ids){
        const item=catalogItem(id);
        assert.equal(item.year,old?14:24,plan+' '+id);
        assert.ok(item.magic,plan);
        if(plan==='Enhanced Defense')assert.equal(item.armor,l>=10?2:1,plan);
        if(plan==='Enhanced Weapon')assert.equal(item.weapon,l>=10?2:1,plan);
      }
    }
  }
});
test('Crafted items occupy real slots, track charges independently, survive Manage and release the right slot',()=>{
  const b=build(10,'Armorer'),c=b.classes[0];
  const craft=(name,base)=>craftItem(b,name,recipeItems(c,name).find(k=>!base||k.includes(base)));
  for(const i of b.items)i.equipped=false;
  const armor=craft('Armor of Magical Strength','breastplate'),bow=craft('Repeating Shot','longbow');
  assert.equal(workshop(b).active.length,2);
  assert.throws(()=>craft('Repeating Shot','shortbow'));
  assert.throws(()=>craftItem(b,'Enhanced Weapon','14-ring-of-protection'));
  assert.throws(()=>craft('Replicate · Winged Boots'));
  armor.equipped=armor.attuned=bow.equipped=bow.attuned=true;
  const s=projectBuild(b);
  const row=s.details.inventory.findIndex(i=>i.meta.craft==='Armor of Magical Strength');
  useEquipment({},s,{row,op:'power-0'});
  const d=draftFrom(s),again=projectBuild(d,s);
  assert.equal(again.details.inventory[row].meta.chargesUsed,1);
  assert.equal(again.details.inventory[row].meta.chargeMax,6);
  assert.ok(again.attacks.some(a=>a.name===bow.name));
  const copy=structuredClone(s);
  customize(copy,{action:'custom',list:'inventory',row,pin:false,value:null});
  const direct=draftFrom(copy);
  assert.equal(workshop(direct).active.length,1);
  assert.equal(readyPlan(direct,armor.craft).error,undefined);
  removeCreation(d,row);
  assert.equal(workshop(d).active.length,1);
  assert.equal(readyPlan(d,'Armor of Magical Strength').error,undefined);
  assert.ok(!projectBuild(d,s).details.inventory.some(i=>i.meta.craft===armor.craft));
  const modern=build(2,'Alchemist',false);
  for(const n of workshop(modern).options.slice(0,2))craftItem(modern,n,recipeItems(modern.classes[0],n)[0]);
  assert.ok(readyPlan(modern,workshop(modern).options[2]).error);
  assert.equal(workshop(modern).active.length,workshop(modern).capacity);
});
test('Earlier and revised stored spells use edition-specific effects and reserve the wearer’s spell slots',()=>{
  for(const old of [true,false]){
    const b=build(11,'Battle Smith',old);
    const allowed=descriptors(b).find(d=>d.key==='Artificer.stored').options;
    assert.equal(allowed.includes('Dispel Magic'),!old);
    assert.ok(!allowed.includes('Shield'));
    b.picks['Artificer.stored']=['Cure Wounds'];
    const s=projectBuild(b),stored=feature(s,'Spell-Storing Item');
    assert.equal(stored.meta.damage,(old?'1d8+':'2d8+')+derive(b).mods[3]);
    assert.equal(stored.max,2*derive(b).mods[3]);
  }
});
test('Soul of Artifice updates saving throws with attunement and never doubles when saved again',()=>{
  const b=build(20),c=b.classes[0],before=projectBuild(b);
  const plan='Enhanced Arcane Focus',item=craftItem(b,plan,recipeItems(c,plan)[0]);
  item.equipped=item.attuned=true;
  const s=projectBuild(b),saves=sh=>sh.details.saves.dexterity.bonus||0;
  assert.equal(saves(s),saves(before)+1);
  assert.equal(saves(projectBuild(draftFrom(s),s)),saves(s));
  const row=s.details.inventory.findIndex(i=>i.meta.craft===plan);
  customize(s,{action:'custom',list:'inventory',row,pin:false,value:{...s.details.inventory[row],attuned:false}});
  assert.equal(saves(s),saves(before));
});
