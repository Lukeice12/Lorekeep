import test from 'node:test';
import assert from 'node:assert/strict';
import {takeEquipment} from '../lib/sheet-gear.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {playSheet} from '../lib/hero-actions.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {derive,newItem} from '../public/creator/mechanics.mjs';
import {blankDraft,setRules,draftFrom,addClass,suggest,selectSpecies,selectBackground} from '../public/creator/draft.mjs';
import {catalogItem,catalogMeta,entryFor} from '../public/creator/armory.mjs';
import {inventorySummary,itemWeight,loadInfo} from '../public/coin-view.mjs';
import {reconcileBags,purse,validWallet} from '../public/coin-model.mjs';
import {heroSheet} from '../public/hero-sheet.mjs';
import {detailError} from '../public/sheet-details.mjs';

function build(year=2024){
  const b=blankDraft();
  b.name='Marin';setRules(b,String(year));
  addClass(b,'Fighter',1);selectSpecies(b,'Human (2014)');selectBackground(b,'Folk Hero');suggest(b);
  b.settings.weight='variant';b.settings.ignoreCoins=false;b.items=[];b.coins={};
  return b;
}
const sheet=()=>({...projectBuild(build()),id:'hero',type:'character'});
function add(s,catalog,buy=false,quantity=1){
  takeEquipment(s,{catalog,buy,quantity});
  return s.details.inventory.at(-1);
}
function edit(s,index,fn){
  const value=structuredClone(s.details.inventory[index]);
  if(fn)fn(value);
  customize(s,{action:'custom',list:'inventory',row:index,pin:false,value:fn?value:null});
}
function move(s,index,parent){
  edit(s,index,v=>{
    if(parent==null)delete v.meta.container;
    else v.meta.container=s.details.inventory[parent].meta.ref;
  });
}
function item(s,name,weight,quantity=1){
  customize(s,{action:'custom',list:'inventory',row:-1,pin:false,
    value:{name,quantity,notes:'',equipped:false,attuned:false,meta:{kind:'item',weight}}});
}
function wallet(s,value){
  // Synthetic state only. Use the same host check and handler as the wallet.
  const state={campaigns:[{id:'one',entries:[s]}]},command={action:'wallet',characterId:s.id,campaignId:'one',value};
  let next;
  playSheet({write:n=>next=n},state,{...command,expected:sheetExpected(s,command)},{role:'dm',campaignId:'one'},{});
  return next.campaigns[0].entries[0];
}
function check(s,weight,speed){
  assert.equal(detailError(s.details),'');
  assert.equal(loadInfo(s).weight,weight);
  const draft=draftFrom(s),derived=derive(draft,s);
  assert.equal(derived.weight,weight);
  if(speed){
    assert.equal(s.speed,speed);assert.equal(derived.speedText,speed);
    assert.equal(derived.capacity,loadInfo(s).capacity);
  }
  const again=projectBuild(draft,s);
  assert.equal(loadInfo(again).weight,weight);
  if(speed)assert.equal(again.speed,speed);
  return again;
}
const inventory=s=>heroSheet(s,{tab:'inventory'});

test('Stable editions give the correct catalog weights, contents limits, and fixed-weight builder equipment',()=>{
  for(const [suffix,oldWeight,newWeight,oldLimit,newLimit] of [
    ['bag-of-holding',15,5,500,500],['handy-haversack',5,5,120,900],
    ['efficient-quiver',2,2],['portable-hole',0,0],['backpack',5,5,30,30],
    ['pouch',1,1,6,6],['basket',2,2,40,40],['sack',0.5,0.5,30,30],
    ['chest',25,25,300,undefined],['barrel',70,70],['bucket',2,2]
  ])for(const [edition,weight,capacity] of [[14,oldWeight,oldLimit],[24,newWeight,newLimit]]){
    const c=catalogItem(edition+'-'+suffix),meta=catalogMeta(c);
    assert.equal(c.weight,weight,c.id);assert.equal(meta.weight,weight,c.id);
    assert.equal(meta.isContainer,true,c.id);assert.equal(meta.capacity,capacity,c.id);
    const b=build(edition===14?2024:2014);
    b.items=[entryFor(c)];
    assert.equal(derive(b).weight,weight,c.id);
    const s=projectBuild(b);assert.equal(loadInfo(s).weight,weight,c.id);
    assert.equal(s.details.inventory[0].meta.capacity,capacity,c.id);
  }
  for(const [year,expected] of [[2014,15],[2024,5]]){
    const b=build(year);
    b.items=[newItem('Bag of Holding'),newItem('Handy Haversack')];
    assert.equal(derive(b).weight,expected+5);
    const s=projectBuild(b);
    assert.equal(s.details.inventory[0].meta.weight,expected);
    assert.equal(s.details.inventory[1].meta.capacity,year===2014?120:900);
  }
});

test('Purchases, nested ordinary storage, moving, renaming and removing a magic bag update speed exactly once',()=>{
  const s=sheet();s.details.coins={gp:5};
  add(s,'24-bag-of-holding');add(s,'24-backpack',true);add(s,'24-sack',true);
  assert.ok(s.details.coins.gp<5);
  s.details.coins={};
  item(s,'Ore',45,2);
  check(s,100.5,'20 ft.');
  move(s,3,2);move(s,2,1);
  check(s,100.5,'20 ft.');
  let entries=inventorySummary(s).entries;
  assert.equal(entries[1].contents,90.5);assert.equal(entries[2].contents,90);
  assert.ok(entries[1].over&&entries[2].over);
  move(s,1,0);check(s,5,'30 ft.');
  entries=inventorySummary(s).entries;
  assert.equal(entries[0].contents,95.5);assert.equal(entries[0].carried,5);
  assert.match(inventory(s),/95\.5 \/ 500 lb\./);
  assert.match(inventory(s),/Over capacity by 60\.5 lb\./);
  edit(s,0,r=>{r.name='The little blue bag';r.meta.customized=true;});
  edit(s,1,r=>{r.name='Bag of Holding';r.meta.customized=true;});
  check(s,5,'30 ft.');
  assert.equal(inventorySummary(s).entries[1].capacity,30);
  move(s,1);check(s,100.5,'20 ft.');
  move(s,1,0);check(s,5,'30 ft.');
  edit(s,0);check(s,95.5,'20 ft.');
  assert.ok(!s.details.inventory[0].meta.container);
  assert.equal(s.details.inventory[1].meta.container,s.details.inventory[0].meta.ref);
});

test('Nested coins count once, honor Ignore Weight, release when removed and change variant speed through the sheet action',()=>{
  let s=sheet();
  const bag=add(s,'24-bag-of-holding').meta.ref,pack=add(s,'24-backpack').meta.ref;
  move(s,1,0);
  s=wallet(s,{op:'settings',ignoreWeight:false,containers:true});
  s=wallet(s,{op:'add',from:'',amount:{gp:6000,sp:3000}});
  check(s,185,'10 ft.');assert.equal(loadInfo(s).status,'Heavily encumbered');
  s=wallet(s,{op:'move',from:'',to:bag,amount:{sp:3000}});
  check(s,125,'20 ft.');assert.equal(loadInfo(s).coinWeight,120);
  s=wallet(s,{op:'move',from:'',to:pack,amount:{gp:6000}});
  check(s,5,'30 ft.');assert.equal(loadInfo(s).coinWeight,0);
  assert.deepEqual(inventorySummary(s).entries.map(r=>r.contents),[185,120]);
  assert.match(inventory(s),/Over capacity by 90 lb\./);
  s=wallet(s,{op:'settings',ignoreWeight:true,containers:true});
  check(s,5,'30 ft.');
  assert.deepEqual(inventorySummary(s).entries.map(r=>r.contents),[5,0]);
  assert.doesNotMatch(inventory(s),/Over capacity by/);
  move(s,1);check(s,10,'30 ft.');
  s=wallet(s,{op:'settings',ignoreWeight:false,containers:true});
  check(s,130,'20 ft.');
  assert.deepEqual(s.details.coins,{gp:6000,sp:3000});assert.ok(validWallet(s.details));
  edit(s,0);
  check(s,185,'10 ft.');
  assert.equal(purse(s.details).sp,3000);assert.equal(purse(s.details,pack).gp,6000);
  assert.ok(validWallet(s.details));
});

test('Imported and renamed items preserve source weight, stable identity, customized limits and pocket balances',()=>{
  for(const [name,earlier,weight,cap] of [['Bag of Holding',true,15,500],['Bag of Holding',false,5,500],
    ['Heward’s Handy Haversack',true,5,120],['Heward’s Handy Haversack',false,5,900],
    ['Quiver of Ehlonna',false,2,undefined],['Portable Hole',true,0,undefined]]){
    const s=mapBeyondCharacter({name:'Marin',preferences:{ignoreCoinWeight:false,enableContainerCurrency:true},
      classes:[{level:1,definition:{name:'Fighter',isLegacy:earlier}}],currencies:{gp:50},
      inventory:[{id:2,definition:{name,isLegacy:earlier,isContainer:true,magic:true,weight:0},currency:{gp:120}},
        {id:3,containerEntityId:2,definition:{name:'Satchel',isContainer:true,weight:1,capacityWeight:12},currency:{cp:30}},
        {id:4,containerEntityId:3,definition:{name:'Stone',weight:34},quantity:2}]});
    const rows=s.details.inventory;
    assert.equal(itemWeight(rows[0]),weight,name);
    const load=inventorySummary(s);
    assert.equal(load.entries[0].capacity,cap,name);
    assert.equal(load.entries[0].contents,72,name);
    assert.equal(load.entries[1].contents,68.6);
    assert.equal(load.entries[1].capacity,12);
    check(s,weight+1);
    edit(s,0,row=>{row.name='Travel kit';row.meta.base=name;row.meta.customized=true;row.meta.weight=weight;});
    check(s,weight+1);
    assert.match(inventory(s),/Travel kit/);
  }
});

test('Ordinary and magical containers count what an inner bag actually weighs and warn without deleting items',()=>{
  const s=sheet();
  add(s,'24-backpack');add(s,'14-bag-of-holding');add(s,'24-sack');item(s,'Silver ingots',100,6);
  move(s,1,0);move(s,2,1);move(s,3,2);
  check(s,20,'30 ft.');
  const copy=structuredClone(s),load=inventorySummary(s),html=inventory(s);
  assert.deepEqual(load.entries.slice(0,3).map(e=>[e.contents,e.over]),[[15,false],[600.5,true],[600,true]]);
  assert.match(html,/600\.5 \/ 500 lb\./);assert.match(html,/Over capacity by 100\.5 lb\./);
  assert.match(html,/Fixed carried weight 15 lb\./);assert.ok(!html.includes('Astral Plane'));
  assert.deepEqual(s,copy);
  add(s,'24-portable-hole');move(s,4,2);
  assert.equal(loadInfo(s).weight,20);
  assert.ok(inventorySummary(s).entries[4].nested);
  assert.match(inventory(s),/Nested extradimensional storage/);assert.equal(s.details.inventory.length,5);
});

test('Haversacks show per-pocket limits and distinguish overlarge single loads from a divisible stack',()=>{
  for(const [id,max,center] of [['14-handy-haversack',120,80],['24-handy-haversack',900,500]]){
    const s=sheet();add(s,id);item(s,'Heavy statue',center+1);move(s,1,0);
    const html=inventory(s);
    assert.ok(html.includes('Center '+center+' lb.'));assert.match(html,/exceeds the central pouch limit/);
    assert.equal(loadInfo(s).weight,5);
    edit(s,1,row=>{row.name='Metal bars';row.meta.weight=5;row.quantity=max/5;});
    assert.equal(inventorySummary(s).entries[0].over,false);
    edit(s,1,row=>row.quantity++);
    assert.match(inventory(s),/Over capacity by 5 lb\./);
  }
  const chest=sheet();add(chest,'24-chest');item(chest,'Tools',401);move(chest,1,0);
  assert.match(inventory(chest),/12 ft³/);
  assert.equal(inventorySummary(chest).entries[0].over,false);
});

test('Quivers and cases count individual units rather than bundles and do not invent pound limits',()=>{
  for(const [id,payload,amount] of [['24-quiver','24-arrows',20],['14-case-crossbow-bolt','24-bolts',20],
    ['24-case-map-or-scroll','24-paper',10],['24-case-map-or-scroll','24-parchment',5],
    ['14-efficient-quiver','24-arrows',60],['24-efficient-quiver','24-javelin',18],['24-efficient-quiver','24-longbow',6]]){
    const s=sheet();add(s,id);add(s,payload);
    edit(s,1,row=>row.quantity=amount);move(s,1,0);
    const bag=inventorySummary(s).entries[0];
    assert.equal(bag.capacity,undefined,id);assert.equal(bag.over,false,id);
    edit(s,1,row=>{row.quantity++;row.name='Renamed stack';});
    assert.equal(inventorySummary(s).entries[0].over,true,id);
    assert.match(inventory(s),/Over capacity/);
    if(id.endsWith('efficient-quiver'))check(s,2,'30 ft.');
  }
});

test('A malformed cycle, detached item or zero-count container cannot hide or duplicate weight, money or rows',()=>{
  const s=sheet();
  const a=add(s,'24-bag-of-holding').meta.ref,b=add(s,'24-backpack').meta.ref;
  item(s,'Arrowheads',8);item(s,'Unplaced',10);
  const items=s.details.inventory;
  items[0].meta.container=b;items[1].meta.container=a;
  items[2].meta.container=b;items[3].meta.container='gone';
  s.details.coins={gp:150};s.details.wallet={containers:true,bags:{[a]:{gp:50},[b]:{gp:60}}};
  const copy=structuredClone(s),summary=inventorySummary(s);
  assert.equal(summary.weight,30);assert.equal(summary.coinWeight,2);
  assert.equal(summary.roots.length,3);assert.ok(summary.entries[0].cycle&&summary.entries[1].cycle);
  const html=inventory(s);
  assert.equal((html.match(/class="hs-item hs-gear"/g)||[]).length,4);assert.match(html,/Circular storage link/);
  assert.deepEqual(s,copy);
  items[0].meta.container=a;delete items[1].meta.container;
  assert.equal(inventorySummary(s).weight,30);
  items[0].quantity=0;items[1].meta.container=a;
  assert.equal(inventorySummary(s).weight,26);assert.equal(inventorySummary(s).coinWeight,3);
  assert.ok(inventorySummary(s).roots.some(row=>row.ref===b));
  reconcileBags(s.details);assert.equal(items[3].meta.container,'gone');
  assert.equal(s.details.inventory[3].meta.container,undefined);
});

test('Draft removals and changed coin totals match the final reconciled projection without mutating the old sheet',()=>{
  let s=sheet();
  const bag=add(s,'24-bag-of-holding').meta.ref;
  add(s,'24-backpack');item(s,'Stone',100);move(s,1,0);move(s,2,1);
  s=wallet(s,{op:'settings',ignoreWeight:false,containers:true});
  s=wallet(s,{op:'add',from:bag,amount:{gp:2000}});
  const original=structuredClone(s),b=draftFrom(s);
  b.coins.gp=25;
  assert.equal(derive(b,s).weight,5);
  const saved=projectBuild(b,s);
  assert.equal(purse(saved.details,bag).gp,25);
  assert.equal(inventorySummary(saved).entries[0].contents,105.5);
  b.items.shift();
  assert.equal(derive(b,s).weight,105.5);
  const released=projectBuild(b,s);
  assert.equal(loadInfo(released).weight,105.5);assert.equal(released.speed,'20 ft.');
  assert.equal(released.details.wallet.bags,undefined);assert.equal(purse(released.details).gp,25);
  assert.equal(released.details.inventory[0].meta.container,undefined);
  assert.deepEqual(s,original);
});
