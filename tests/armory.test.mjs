import assert from 'node:assert/strict';
import itemHeadings from '../scripts/classic-magic-items.json' with {type:'json'};
import test from 'node:test';
import {catalogItem,catalogMeta,gearRule,libraryCounts,equipmentGroups,queryArmory,entryFor} from '../public/creator/armory.mjs';
import {stock} from '../public/creator/armory-extras.mjs';
import {validMeta} from '../public/sheet-links.mjs';
import {compareGear,compareReport,equipmentMatch} from '../public/creator/beyond-list.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {equipmentUses} from '../public/item-powers.mjs';
import {parseDice} from '../public/dice-model.mjs';
import {blankDraft,addClass,selectSpecies,suggest,draftFrom} from '../public/creator/draft.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {takeEquipment,useEquipment} from '../lib/sheet-gear.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {rollMode} from '../public/check-modes.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {tableServer} from './table-fixture.mjs';
import {copper} from '../public/coin-model.mjs';

const item=(name,year=24)=>{
  const found=equipmentMatch(name,year);
  assert.equal(found?.year,year,name);
  return catalogItem(found.id);
};
function build(name='Fighter',level=5){
  const b=blankDraft();
  b.name='Juniper';addClass(b,name,level);selectSpecies(b,'Human');suggest(b);
  b.items=[];b.coins={gp:2500};return b;
}
const take=(s,name,year=24,buy=false,quantity=1)=>takeEquipment(s,{catalog:item(name,year).id,quantity,buy});
const toggle=(s,name,field='equipped')=>{
  const row=s.details.inventory.findIndex(i=>i.name===name);
  const old=s.details.inventory[row];
  const value={...old,[field]:!old[field]};
  const pin=value.equipped&&value.meta.kind==='weapon';
  customize(s,{action:'custom',list:'inventory',row,pin,value});
};
const stats=s=>[s.ac,s.maxHp,s.passive,s.speed,...s.scores,s.proficiency,s.details.saves?.strength?.bonus||0,s.details.spellAttack,s.details.spellDc];

test('Every equipment profile resolves by stable ID, category, display name and edition with playable roll data',()=>{
  assert.equal(new Set(stock.map(x=>x[0])).size,stock.length);
  assert.ok(libraryCounts.revised>1350&&libraryCounts.legacy>1000&&libraryCounts.magic>1800);
  let numPowers=0;
  for(const [id,name,,year] of stock){
    const c=catalogItem(id),g=gearRule(c);
    assert.equal(equipmentMatch(name,year)?.id,id,name);
    assert.ok(c.description,id);
    assert.ok(!c.base||gearIndex.has(c.base),id);
    assert.ok(equipmentGroups.includes(c.group),id);
    assert.ok(c.price==null||Number.isSafeInteger(c.price)&&c.price>=0,id);
    assert.ok(Number.isInteger(c.size)&&c.size>=1,id);
    assert.ok(c.weight>=0&&c.weight<100000,id);
    const meta=catalogMeta(c);
    assert.ok(validMeta(meta),id);
    if(c.category==='Weapon'&&c.name!=='Vicious Weapon'){
      assert.ok(g.die&&g.range,id);
      parseDice(g.die);
      if(/\(\+\d\)$/.test(c.name))assert.ok(c.weapon,id);
    }
    if(c.category==='Armor')assert.ok(g.ac,id);
    const opts=equipmentUses({...entryFor(c),meta,attuned:true});
    const names=opts.map(u=>u.op);
    assert.equal(names.length,new Set(names).size,id);
    for(const option of opts){
      if(option.formula)parseDice(option.formula);
      assert.ok(option.cost>=0&&option.cost<=c.chargeMax,id);
      if(option.op.startsWith('power'))numPowers++;
    }
  }
  assert.ok(numPowers>190);
});

test('Compare builder lists, including legacy names and aliases, without changing editions or injecting markup',()=>{
  const text='Filter By Source Category\nHew\nLegacy\nBattleaxe\nADD\nSpiked Armor\nArmor\nADD\nGray Bag of Tricks\nLegacy\nGear\nADD\nLOAD MORE\nCurrency\nOther text';
  assert.deepEqual(compareGear(text).found.map(x=>x.name),['Hew','Spiked Armor','Gray Bag of Tricks']);
  const list=[
    "Niko's Mace",'Spiked Armor','Laser Rifle, +3','Blowgun Needles, +2','Bad News (Exandria)','Semiautomatic Pistol',
    'Dragon Slayer Hunting Rifle','Holy Avenger Antimatter Rifle','Rifle, Hunting, +3','Carpet of Flying (3 ft. x 5 ft.)',
    'Ring of Elemental Command (Water)','Elemental Gem (Red Corundum)','Brass Horn of Valhalla','Manual of Stone Golems',
    'Spider Staff','Staff of Defense','Breastplate of Vulnerability (Slashing)','Firearm Bullet of Slaying','Lightbringer',
    'Ioun Stone of Strength','Dragonguard','Hew','Master’s Amulet','Efreeti Chain Shirt','Lolth’s Sting',
    'Cloak of Invisibility','Ersatz Eye','Boots','Saddle, Pack','Diamond','Arrows','Potion of Healing','Barding'
  ];
  assert.deepEqual(compareGear(list.join('\n')).missing,[]);
  for(const name of list)assert.ok(queryArmory({itemSearch:name}).items[0],name);
  const report=compareGear('Hew\t2024\nSpyglass\t2014\nThis entry is absent');
  assert.equal(report.missing.length,1);assert.equal(report.other.length,1);assert.equal(report.found.length,1);
  assert.doesNotMatch(compareReport('<script>alert(1)</script>'),/<script>/);
  assert.throws(()=>compareGear('a\n'.repeat(5001)));
  assert.equal(queryArmory({itemSearch:'Hew'}).items[0].name,'Hew');
  assert.equal(queryArmory({itemSearch:'Hew',gearEdition:'24'}).items.some(c=>c.name==='Hew'),false);
  assert.equal(queryArmory({gearGroup:'Gemstones'}).count,52);
  assert.ok(queryArmory({gearKind:'magic',gearAttune:'yes',gearRarity:'Rare',gearPage:2}).items.every(i=>i.attune&&i.rarity==='Rare'));
  assert.ok(queryArmory({itemSearch:'lost mine of phandelver'}).count>=5);
});

test('Adventure weapons and magical armor grant real attacks, charge limits and situational check sources',()=>{
  const s=projectBuild(build());
  take(s,'Hew',14);toggle(s,'Hew');
  assert.equal(s.attacks.find(a=>a.name==='Hew').hit,8);
  assert.equal(s.attacks.find(a=>a.name==='Hew').damage,'1d8+5');
  take(s,'Net (+1)',14);toggle(s,'Net (+1)');
  assert.equal(s.attacks.find(a=>a.name==='Net (+1)').damage,'');
  take(s,'Bad News (Exandria)');toggle(s,'Bad News (Exandria)');
  const rifle=s.attacks.find(a=>a.name==='Bad News (Exandria)');
  assert.equal(rifle.damage,'2d12+2');assert.equal(rifle.range,'200/800 ft.');
  take(s,'Dragonguard',14);toggle(s,'Dragonguard');
  const ac=s.ac;
  assert.equal(s.details.rollSources.filter(x=>x.source==='Dragonguard'&&x.condition?.includes('breath')).length,6);
  take(s,'Staff of Defense',14);toggle(s,'Staff of Defense');
  assert.equal(s.ac,ac);toggle(s,'Staff of Defense','attuned');assert.equal(s.ac,ac+1);
  assert.equal(s.details.inventory.at(-1).meta.chargeMax,10);
  take(s,'Plate Armor');toggle(s,'Plate Armor');
  assert.equal(s.details.inventory.find(i=>i.name==='Dragonguard').equipped,false);
  assert.equal(s.details.rollSources.some(x=>x.source==='Dragonguard'),false);
  assert.equal(s.details.rollSources.some(x=>x.name==='stealth'&&x.mode==='disadvantage'),true);
  assert.ok(!detailError(s.details));
});

test('Live passives round-trip on imported and created characters, including after Manage and an inventory deletion',()=>{
  const imported=mergeBeyond({},mapBeyondCharacter(paladin()),'701').next;
  for(const s of [imported,projectBuild(build('Wizard'))]){
    const orig=stats(s),old=structuredClone(s.details.slots);
    for(const [name,stat,score] of [['Amulet of Health',2,19],['Belt of Giant Strength (Storm)',0,29],['Headband of Intellect',3,19]]){
      take(s,name);toggle(s,name);
      assert.deepEqual(stats(s),orig);toggle(s,name,'attuned');assert.equal(s.scores[stat],score);
      assert.equal(derive(draftFrom(s),s).scores[stat],score);
      toggle(s,name,'attuned');assert.deepEqual(stats(s),orig);
    }
    take(s,'Ring of Protection');toggle(s,'Ring of Protection');toggle(s,'Ring of Protection','attuned');
    assert.equal(s.ac,orig[0]+1);
    take(s,'Arrows');const index=s.details.inventory.findIndex(i=>i.name==='Ring of Protection');
    customize(s,{action:'custom',list:'inventory',row:index,value:null,pin:false});
    assert.deepEqual(stats(s),orig);
    assert.equal(s.details.inventory.at(-1).name,'Arrows');assert.deepEqual(s.details.slots,old);
    assert.ok(!detailError(s.details));
  }
  const b=build();
  b.items.push({...entryFor(item('Amulet of Health')),attuned:true,equipped:true});
  const once=projectBuild(b),twice=projectBuild(draftFrom(once),once);
  assert.deepEqual(stats(once),stats(twice));assert.equal(twice.scores[2],19);
});

test('The host prices each purchase and validates packet count, spending, daily restoration and upcasting',()=>{
  const s=projectBuild(build('Wizard'));
  const before=copper(s.details.coins);
  take(s,'Arrows',14,true,3);take(s,'Arrows',14,true,2);
  assert.equal(s.details.inventory.length,1);assert.equal(s.details.inventory[0].quantity,100);
  assert.equal(copper(s.details.coins),before-500);
  assert.throws(()=>take(s,'Hew',14,true),/no listed price/);
  assert.throws(()=>take(s,'Longsword',24,true,3),/one at a time/);
  assert.throws(()=>take(s,'Diamond',14,true),/coin|enough/i);
  assert.equal(copper(s.details.coins),before-500);
  take(s,'Staff of Fire');
  const use=op=>useEquipment({entries:[s]},s,{row:1,op}),slots=structuredClone(s.details.slots);
  assert.throws(()=>use('power-1'),/attunement/);
  toggle(s,'Staff of Fire');toggle(s,'Staff of Fire','attuned');
  const {roll}=use('power-1');assert.equal(roll.formula,'8d6');
  use('power-2');use('power-1');
  assert.equal(s.details.inventory[1].meta.chargesUsed,10);
  assert.throws(()=>use('power-0'),/charges/);
  const daily=use('renew').roll;
  assert.equal(daily.formula,'1d6+4');
  assert.equal(s.details.inventory[1].meta.chargesUsed,10-daily.total);
  assert.deepEqual(s.details.slots,slots);
  take(s,'Nine Lives Stealer (Longsword)');
  const init=()=>useEquipment({entries:[s]},s,{row:2,op:'initialize'});
  assert.equal(init().roll.formula,'1d8+1');assert.throws(init);
});

test('Equipping, using a potion and starting a second purchase are revision-checked over a live private session',async t=>{
  const table=await tableServer();
  t.after(table.close);
  const state=table.store.read(),campaign=state.campaigns[0],pc=campaign.entries[0];
  Object.assign(pc,projectBuild(build()),{resources:{hp:3}});
  const actor={id:'own',entryId:'a',initiative:12,ac:pc.ac,hp:3,maxHp:pc.maxHp,temporary:4,conditions:[],name:pc.name};
  campaign.combat.combatants.push(actor);
  table.store.write(state);
  await table.start();
  const join=async(role,id='')=>table.joinSeat(await table.invite(role,id,role));
  const player=await join('player','a'),other=await join('player','b'),watcher=await join('spectator');
  const view=async ()=>(await table.guest('/api/table',null,player.cookie)).data;
  const post=(body,as=player)=>table.guest('/api/sheet/play',body,as.cookie);
  const request=async action=>{
    const v=await view();
    return {characterId:'a',...action,expected:sheetExpected(v.sheet,action,v.combat?.own&&{...v.resources,...v.combat.own})};
  };
  const buy=await request({action:'armory',buy:true,catalog:item('Potion of Healing').id,quantity:2});
  assert.equal((await post({...buy,price:0})).status,400);
  assert.equal((await post(buy,other)).status,403);
  assert.equal((await post(buy,watcher)).status,403);
  assert.equal((await post(buy)).status,200);
  assert.equal((await post(buy)).status,409);
  const dose=await request({action:'gearUse',row:0,op:'heal'});
  assert.equal((await post({...dose,amount:999})).status,400);
  assert.equal((await post(dose,other)).status,403);
  const resp=await post(dose);
  assert.equal(resp.status,200);
  const {roll}=resp.data;
  assert.equal(roll.formula,'2d4+2');assert.equal(roll.total,roll.values[0]+roll.values[1]+2);
  assert.equal((await post(dose)).status,409);
  const final=table.store.read().campaigns[0];
  assert.equal(final.entries[0].details.inventory[0].quantity,1);
  assert.equal(final.combat.combatants.at(-1).hp,3+roll.total);
  assert.equal(final.combat.combatants.at(-1).temporary,4);
  assert.equal(final.entries[0].resources.hp,3+roll.total);
  assert.equal((await post(await request({action:'gearUse',row:0,op:'power-0'}))).status,400);
});

test('Imports link the underlying item to the right edition and preserve names, powers, spent charges, and base scores across sync',()=>{
  const raw=paladin();
  const gear=(id,name,mods=[],extra={})=>({id,quantity:1,equipped:true,isAttuned:true,entityTypeId:420,
    definition:{name,id:id+990,canAttune:true,magic:true,grantedModifiers:mods,...extra}});
  raw.inventory.push(gear(150,'Amulet of Health',[{type:'set',subType:'constitution-score',value:19}]),
    gear(151,'Ring of Protection',['armor-class','saving-throws'].map(subType=>({type:'bonus',subType,value:1}))),
    {...gear(152,'Wand of Fireballs',[],{isLegacy:true}),chargesUsed:2},
    gear(153,'Wand of Fireballs',[],{isHomebrew:true}));
  raw.characterValues.push({typeId:8,valueId:'152',valueTypeId:'420',value:'Emberstick'});
  raw.characterValues=raw.characterValues.filter(f=>f.typeId!==1);
  const remote=mapBeyondCharacter(raw);
  assert.equal(detailError(remote.details),'');
  const sheet=mergeBeyond({},remote,'918').next;
  const wand=sheet.details.inventory[4];
  assert.equal(sheet.details.inventory[5].meta.catalog,undefined);
  assert.equal(wand.name,'Emberstick');
  assert.equal(wand.meta.catalog,'14-wand-of-fireballs');
  assert.equal(wand.meta.chargeMax,7);
  assert.equal(wand.meta.chargesUsed,2);
  assert.equal(equipmentUses(wand).filter(a=>a.op.startsWith('power')).length,7);
  useEquipment({},sheet,{row:4,op:'power-1'});
  const next=mergeBeyond(sheet,mapBeyondCharacter(raw),'918').next;
  assert.equal(next.details.inventory[4].meta.chargesUsed,4);
  const before=stats(next);
  assert.equal(next.scores[2],19);assert.equal(next.details.gearScores[2],16);
  toggle(next,'Ring of Protection','attuned');assert.equal(next.ac,before[0]-1);
  toggle(next,'Amulet of Health','attuned');
  assert.equal(next.maxHp,before[1]-5);assert.equal(next.scores[2],16);
  toggle(next,'Ring of Protection','attuned');
  toggle(next,'Amulet of Health','attuned');
  assert.deepEqual(stats(next),before);
  raw.inventory[2].isAttuned=false;
  const refreshed=mergeBeyond(sheet,mapBeyondCharacter(raw),'918').next;
  assert.equal(refreshed.scores[2],16);assert.equal(refreshed.details.gearScores,undefined);
  assert.ok(!detailError(refreshed.details));
});
test('Beyond sync keeps locally equipped checks, imported conditions and innate sources without duplicating them',()=>{
  const raw=paladin();
  let sheet=mergeBeyond({},mapBeyondCharacter(raw),'950').next;
  const sync=()=>{sheet=mergeBeyond(sheet,mapBeyondCharacter(raw),'950').next;};
  const effects=name=>rollMode(sheet.details,name).sources;
  take(sheet,'Sentinel Shield');toggle(sheet,'Sentinel Shield');
  const local=sheet.details.inventory.at(-1).meta.ref;
  for(let i=0;i<2;i++){
    sync();
    assert.deepEqual(effects('initiative').map(e=>e.item),[local]);
    assert.equal(rollMode(sheet.details,'perception').mode,'advantage');
  }
  raw.modifiers.race=[{type:'advantage',subType:'athletics',restriction:'When leaping.'}];
  raw.inventory.push({id:321,quantity:1,equipped:true,definition:{name:'Boots of Elvenkind',magic:true,
    grantedModifiers:[{type:'advantage',subType:'stealth',restriction:'When moving quietly.'}]}});
  for(let i=0;i<2;i++){
    sync();
    assert.deepEqual(effects('initiative').map(e=>e.item),[local]);
    assert.deepEqual(effects('athletics').map(e=>[e.source,e.condition]),[['Goliath','When leaping.']]);
    assert.deepEqual(effects('stealth').map(e=>e.condition),['When moving quietly.']);
  }
  toggle(sheet,'Sentinel Shield');
  sync();assert.equal(effects('initiative').length,0);
  assert.equal(effects('stealth').length,1);
  raw.modifiers.race=[];raw.inventory.pop();
  sync();assert.equal(effects('athletics').length,0);assert.equal(effects('stealth').length,0);
});
test('Changes in Strength rebase a Beyond weapon and its unarmed shortcut without losing custom equipment',()=>{
  const sheet=mergeBeyond({},mapBeyondCharacter(paladin()),'950').next;
  const weapon=()=>sheet.attacks.find(a=>a.name==='Lionheart');
  const fist=()=>sheet.attacks.find(a=>a.name==='Unarmed Strike');
  const old=structuredClone(weapon());
  const belt='Belt of Giant Strength (Hill)';
  take(sheet,belt);toggle(sheet,belt);toggle(sheet,belt,'attuned');
  assert.equal(weapon().hit,8);assert.equal(weapon().damage,'2d6+5');
  assert.equal(fist().hit,8);assert.equal(fist().damage,'6');
  assert.equal(weapon().notes,old.notes);
  toggle(sheet,belt,'attuned');
  assert.deepEqual(weapon(),old);
  assert.equal(fist().hit,7);assert.equal(fist().damage,'5');
});

test('Equipping in shared combat follows base AC and HP, preserves damage, downed status and DM overrides',async t=>{
  const table=await tableServer();t.after(table.close);
  const state=table.store.read(),campaign=state.campaigns[0],pc=campaign.entries[0];
  Object.assign(pc,projectBuild(build()),{resources:{hp:3}});
  for(const name of ['Ring of Protection','Amulet of Health']){take(pc,name);toggle(pc,name);}
  const initial=pc.maxHp,ac=pc.ac;
  const actor={id:'own',entryId:'a',initiative:12,ac,hp:3,maxHp:initial,temporary:4,conditions:[],name:pc.name};
  campaign.combat.combatants.push(actor);
  table.store.write(state);
  await table.start({scene:null,combat:true,discord:''});
  const player=await table.joinSeat(await table.invite('player','a','player'));
  async function wear(row){
    const v=(await table.guest('/api/table',null,player.cookie)).data;
    const item=v.sheet.details.inventory[row];
    const action={action:'custom',list:'inventory',row,pin:false,value:{...item,attuned:!item.attuned}};
    const next=await table.guest('/api/sheet/play',{characterId:'a',...action,expected:sheetExpected(v.sheet,action)},player.cookie);
    assert.equal(next.status,200,JSON.stringify(next.data));
    return table.store.read().campaigns[0];
  }
  let after=await wear(0);
  assert.equal(after.combat.combatants.at(-1).ac,ac+1);
  after=await wear(1);
  const boosted=after.entries[0].maxHp;
  assert.ok(boosted>initial);
  assert.equal(after.combat.combatants.at(-1).maxHp,boosted);
  assert.equal(after.combat.combatants.at(-1).hp,3+boosted-initial);
  assert.equal(after.combat.combatants.at(-1).temporary,4);
  assert.equal(after.entries[0].resources.hp,3+boosted-initial);
  const changed=table.store.read();
  Object.assign(changed.campaigns[0].combat.combatants.at(-1),{ac:27,hp:0,success:1,failure:2});
  table.store.write(changed);
  after=await wear(0);assert.equal(after.combat.combatants.at(-1).ac,27);
  after=await wear(1);
  const down=after.combat.combatants.at(-1);
  assert.equal(down.hp,0);assert.equal(down.failure,2);assert.equal(down.success,1);
  assert.equal(down.maxHp,initial);
  const override=table.store.read();
  override.campaigns[0].combat.combatants.at(-1).maxHp=initial+30;
  table.store.write(override);
  after=await wear(1);
  assert.equal(after.combat.combatants.at(-1).maxHp,initial+30);
  assert.equal(after.combat.combatants.at(-1).hp,0);
});

test('Each SRD 5.1 magic item heading has a legacy family and all three strengths of magic armor, shields and ammunition work',()=>{
  const rows=stock.filter(r=>r[3]===14&&r[8]).map(r=>r[1]);
  assert.equal(itemHeadings.length,240);
  const variants={'Belt of Giant Strength':'Belt of Hill Giant Strength','Dragon Scale Mail':'Red Dragon Scale Mail',
    'Armor of Resistance':'Armor of Acid Resistance (Padded)','Potion of Giant Strength':'Potion of Hill Giant Strength',
    'Potion of Resistance':'Potion of Acid Resistance','Ring of Resistance':'Ring of Acid Resistance',
    'Armor, +1, +2, or +3':'Breastplate (+1)','Weapon, +1, +2, or +3':'Longsword (+1)'};
  const missing=itemHeadings.filter(t=>{
    const word=variants[t]||t.split(', +')[0];
    return !rows.some(n=>n===word||n.startsWith(word+' ')||n.toLowerCase()===word.toLowerCase());
  });
  assert.deepEqual(missing,[]);
  for(let n=1;n<=3;n++){
    for(const base of ['Padded Armor','Leather Armor','Studded Leather Armor','Hide Armor','Breastplate','Chain Shirt','Scale Mail',
      'Half Plate Armor','Ring Mail','Chain Mail','Splint Armor','Plate Armor','Shield']){
      assert.equal(item(base+' (+'+n+')',14).armor,n);
    }
    assert.equal(item('Ammunition (+'+n+')',14).consumable,true);
  }
  const sheet=projectBuild(build()),hp=sheet.maxHp;
  take(sheet,'Berserker Axe (Greataxe)',14);
  toggle(sheet,'Berserker Axe (Greataxe)');
  toggle(sheet,'Berserker Axe (Greataxe)','attuned');
  assert.equal(sheet.maxHp,hp+5);
  toggle(sheet,'Berserker Axe (Greataxe)','attuned');
  assert.equal(sheet.maxHp,hp);
});

test('Equipping and removing a double-bladed scimitar manages its bonus strike and leaves later attack buttons intact',()=>{
  const s=projectBuild(build());
  take(s,'Double-Bladed Scimitar');take(s,'Longbow');
  const blade='Double-Bladed Scimitar',strike='Scimitar · Return strike';
  const power=()=>s.details.features.find(f=>f.name===strike);
  const hits=name=>s.attacks.filter(a=>a.name===name);
  assert(!power());toggle(s,blade,'equipped');
  assert.equal(hits(blade).length,1);assert.equal(hits(strike).length,1);
  assert.equal(hits(strike)[0].hit,power().meta.hit);assert.equal(power().meta.activation,'bonus');
  toggle(s,'Longbow','equipped');assert.equal(hits('Longbow').length,1);
  take(s,'Gauntlets of Ogre Power');
  toggle(s,'Gauntlets of Ogre Power','equipped');toggle(s,'Gauntlets of Ogre Power','attuned');
  assert.equal(power().meta.damage,'1d4+4');assert.equal(hits(strike)[0].damage,'1d4+4');
  toggle(s,blade,'equipped');
  assert.equal(hits(blade).length,0);assert.equal(hits(strike).length,0);
  assert(!power());assert.equal(hits('Longbow').length,1);
  toggle(s,blade,'equipped');
  const row=s.details.inventory.findIndex(r=>r.name===blade);
  customize(s,{action:'custom',list:'inventory',row,pin:false,value:null});
  assert.equal(hits(strike).length,0);assert(!power());
  assert.equal(hits('Longbow').length,1);
});
