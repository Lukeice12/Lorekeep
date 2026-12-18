import test from 'node:test';
import assert from 'node:assert/strict';
import {classes,core} from '../public/creator/catalog.mjs';
import {supportsClassic} from '../public/creator/classic.mjs';
import {startingKit,wealthDice} from '../public/creator/classic-equipment.mjs';
import {addClass,blankDraft,draftFrom,selectSpecies,setRules,suggest} from '../public/creator/draft.mjs';
import {derive,itemRule,newItem,packContents,scoreSummary,suggestedPack,takePack} from '../public/creator/mechanics.mjs';
import {inspectDraft} from '../public/creator/review.mjs';
import {projectBuild} from '../public/creator/project.mjs';

function draft(name,year=24,level=1){
  const b=blankDraft();b.name='Marin';
  if(year===14)setRules(b,'2014');
  addClass(b,name,level);
  return b;
}
const ready=(b,name)=>b.items.some(i=>i.name===name&&i.equipped);
const kit=b=>startingKit(b,derive(b).trained,scoreSummary(b).map(v=>v.total));
const classGear=b=>b.items.filter(i=>i.equipped&&itemRule(i)?.die);
function checkHands(b,title){
  const {worn,shield}=derive(b),weapons=worn.filter(g=>g.die);
  const hands=weapons.reduce((sum,g)=>sum+(g.name==='Lance'||/Two-Handed|Ammunition/.test(g.traits)?2:1),shield?1:0);
  assert.ok(hands<=2,title+' · '+worn.map(g=>g.name).join(', '));
  assert.ok(worn.filter(g=>g.ac&&g.group!=='Shield').length<=1,title);
  if(weapons.length===2)assert.ok(weapons.every(g=>!g.ranged&&g.traits.includes('Light')),title);
}
test('All 27 class and edition starters retain the complete pack and produce trained, usable attacks on reopen',()=>{
  let count=0;
  for(const year of [14,24])for(const name of classes){
    if(year===14&&!supportsClassic(name))continue;
    const b=draft(name,year);suggest(b);
    const title=name+' '+year,c=b.classes[0],r=derive(b),s=projectBuild(b);
    assert.ok(b.sourceClass&&b.sourceOrigin,title);
    assert.deepEqual(inspectDraft(b,{},r).filter(i=>i.section==='Equipment'),[],title);
    assert.ok(!r.armor||r.armorTrained,title);
    const pack=year===14?kit(b).pack:core[name].packs[suggestedPack(b,c)];
    const expected=packContents({...b,items:[]},pack,'class');
    assert.deepEqual(b.items.slice(0,expected.length),expected,title);
    checkHands(b,title);
    assert.ok(classGear(b).length,title);
    for(const entry of s.details.inventory.filter(i=>i.meta.kind==='weapon'&&i.equipped)){
      assert.equal(entry.meta.proficient,true,title+' · '+entry.name);
      assert.ok(s.attacks.some(a=>a.name===entry.name&&a.hit===entry.meta.hit&&a.damage===entry.meta.damage),title+' · '+entry.name);
    }
    const reopened=projectBuild(draftFrom(s),s);
    assert.equal(reopened.ac,s.ac,title);
    assert.deepEqual(reopened.attacks,s.attacks,title);
    assert.deepEqual(reopened.details.inventory,s.details.inventory,title);
    count++;
  }
  assert.equal(count,27);
});

test('Each earlier equipment choice is delivered once, with its own edition and an available hand for the main weapon',()=>{
  let options=0;
  for(const name of classes.filter(supportsClassic)){
    const b=draft(name,14);suggest(b);
    b.items=[];b.coins={};b.sourceClass=false;b.sourceOrigin=false;
    for(const pair of name==='Ranger'?['Two shortswords','Two simple melee weapons']:[null]){
      if(pair)b.picks['kit.Ranger.pair']=[pair];
      for(const field of kit(b).fields)for(const value of field.values){
        const choice=structuredClone(b),title=name+' · '+field.key+' · '+value;
        choice.picks[field.key]=[value];
        const selected=kit(choice);
        assert.equal(selected.fields.find(f=>f.key===field.key).current,value,title);
        const preview=packContents(choice,selected.pack,'class');
        takePack(choice,'class',0);takePack(choice,'class',0);
        assert.deepEqual(choice.items,preview,title);
        assert.ok(choice.items.every(i=>i.catalog?.startsWith('14-')),title+' · '+choice.items.filter(i=>!i.catalog).map(i=>i.name));
        assert.ok(classGear(choice).length,title);
        checkHands(choice,title);
        options++;
      }
    }
  }
  assert.ok(options>200);
});

test('All current packages retain their exact items, quantities and coins, including explicit second choices',()=>{
  for(const name of classes)for(const [i,pack] of core[name].packs.entries()){
    const b=draft(name),title=name+' '+i;
    const preview=packContents(b,pack,'class');
    takePack(b,'class',i);takePack(b,'class',i);
    assert.deepEqual(b.items,preview,title);
    assert.equal(b.items.length,pack.length-1,title);
    assert.equal(b.coins.gp,pack[0],title);
    assert.ok(b.items.every(i=>itemRule(i)),title);
    checkHands(b,title);
  }
  const b=draft('Fighter');
  takePack(b,'class',1);suggest(b);
  assert.deepEqual(b.classes[0].masteries,['Scimitar','Shortsword','Longbow']);
  assert.ok(!ready(b,'Greatsword')&&ready(b,'Studded Leather Armor'));
  assert.equal(b.items.find(i=>i.name==='Arrows').quantity,20);
});

test('A 2014 shield leaves the backup crossbow in inventory and Dueling applies to the actual melee attack',()=>{
  for(const [name,weapon,ac] of [['Fighter','Longsword',19],['Cleric','Mace',18]]){
    const b=draft(name,14);suggest(b);
    const sheet=projectBuild(b);
    assert.equal(sheet.ac,ac);assert.ok(ready(b,'Shield')&&ready(b,'Chain Mail'));
    assert.ok(ready(b,weapon)&&!ready(b,'Light Crossbow'));
    assert.ok(!sheet.attacks.some(a=>a.name==='Light Crossbow'));
    assert.equal(b.items.find(i=>i.name==='Bolts').quantity,20);
    assert.ok(sheet.details.inventory.find(i=>i.name==='Light Crossbow').meta.damage);
  }
  const duel=draft('Fighter',14);duel.picks['Fighter.style']=['Dueling'];suggest(duel);
  assert.equal(projectBuild(duel).attacks.find(a=>a.name==='Longsword').damage,'1d8+5');
  const heavy=draft('Fighter',14);
  heavy.picks['kit.Fighter.martial']=['Greatsword'];heavy.picks['kit.Fighter.second']=['Shield'];
  suggest(heavy);
  assert.ok(ready(heavy,'Greatsword')&&heavy.items.some(i=>i.name==='Shield'&&!i.equipped));
  assert.equal(projectBuild(heavy).ac,17);
  const cleric=draft('Cleric',14);cleric.picks['kit.Cleric.armor']=['Leather Armor'];suggest(cleric);
  assert.ok(ready(cleric,'Leather Armor'));
});

test('Archery, two-weapon and Dexterity starts use the selected weapons, ammunition and applicable masteries',()=>{
  for(const year of [14,24]){
    const b=draft('Fighter',year);b.picks['Fighter.style']=['Archery'];suggest(b);
    assert.ok(ready(b,'Longbow')&&!ready(b,'Shield'));
    assert.equal(b.items.find(i=>i.name==='Arrows').quantity,20);
    const r=derive(b),bow=projectBuild(b).attacks.find(a=>a.name==='Longbow');
    assert.equal(bow.hit,r.mods[1]+r.pb+2);
    if(year===24)assert.equal(b.classes[0].masteries[0],'Longbow');
    const pair=draft('Fighter',year);pair.picks['Fighter.style']=['Two-Weapon Fighting'];suggest(pair);
    assert.deepEqual(classGear(pair).map(i=>i.name),['Scimitar','Shortsword']);
    checkHands(pair,'Two-Weapon Fighting');
  }
  const dex=draft('Fighter');dex.base=[8,15,14,12,13,10];suggest(dex);
  assert.ok(ready(dex,'Studded Leather Armor'));
  assert.ok(!dex.items.some(i=>i.name==='Chain Mail'));
  const ranger=draft('Ranger',24,2);ranger.picks['Ranger.style']=['Archery'];suggest(ranger);
  assert.ok(ranger.classes[0].masteries.includes('Longbow'));
  assert.deepEqual(classGear(ranger).map(i=>i.name),['Longbow']);
  const before=structuredClone(ranger.items);
  addClass(ranger,'Rogue',1);suggest(ranger);
  assert.deepEqual(ranger.items,before);
  const masteries=ranger.classes.flatMap(c=>c.masteries);
  assert.equal(new Set(masteries).size,4);
  assert.ok(masteries.every(n=>ranger.items.some(i=>i.name===n)));
  for(const n of ['Wizard','Sorcerer','Warlock']){
    const caster=draft(n);suggest(caster);
    assert.ok(ready(caster,'Dagger'),n);
    assert.equal(projectBuild(caster).attacks.find(a=>a.name==='Dagger').hit,derive(caster).mods[1]+2);
  }
});

test('Existing armor, manual weapons, custom rows, prior builds and natural armor keep priority',()=>{
  const b=draft('Fighter',14);
  const prior=[newItem('Plate Armor',1,true),newItem('Greatsword',1,true),{...newItem('Glass moon',1,true),notes:'Kept exactly',weight:0.25}];
  b.items=structuredClone(prior);suggest(b);
  assert.deepEqual(b.items.slice(0,prior.length),prior);
  assert.ok(b.items.slice(prior.length).every(i=>!i.equipped));
  assert.equal(projectBuild(b).ac,19);
  const before=structuredClone(b.items);suggest(b);assert.deepEqual(b.items,before);
  const shield=draft('Fighter');shield.items=[newItem('Shield',1,true)];suggest(shield);
  assert.ok(ready(shield,'Shield')&&ready(shield,'Flail')&&!ready(shield,'Greatsword'));
  const shell=draft('Paladin');selectSpecies(shell,'Tortle');suggest(shell);
  assert.ok(!ready(shell,'Chain Mail')&&ready(shell,'Shield'));
  assert.equal(derive(shell).ac,19);
  const legacy=draft('Fighter',14);legacy.sourceClass=true;legacy.sourceOrigin=true;legacy.legacy=true;
  legacy.items=[newItem('Longbow',1,true),newItem('Shield',1,true)];
  const originals=structuredClone(legacy.items);suggest(legacy);
  assert.deepEqual(legacy.items,originals);
  assert.ok(inspectDraft(legacy).some(i=>i.section==='Equipment'&&i.text.includes('two-handed')));
});

test('Taking only gold or rolling starting wealth adds no equipment or extra package',()=>{
  const current=draft('Fighter');takePack(current,'class','gold');takePack(current,'class',0);
  assert.deepEqual(current.items,[]);assert.equal(current.coins.gp,155);
  for(const name of classes.filter(supportsClassic)){
    const b=draft(name,14),{dice,factor}=wealthDice(name);
    const gp=takePack(b,'class','wealth');suggest(b);
    assert.ok(gp>=dice*factor&&gp<=dice*factor*4,name);
    assert.deepEqual(b.coins,{gp});assert.deepEqual(b.items,[]);
  }
});
