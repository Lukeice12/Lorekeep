import test from 'node:test';
import assert from 'node:assert/strict';
import {tableServer} from './table-fixture.mjs';
import {validMeta} from '../public/sheet-links.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {equipmentUses,storageLimit} from '../public/item-powers.mjs';
import {powerSummary} from '../public/authored-powers.mjs';
import {readLibraryFile} from '../public/creator/library.mjs';
import {recordId,templateFrom,validRecord,freshCopy,includeCopies} from '../public/creator/library-records.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {useEquipment} from '../lib/sheet-gear.mjs';

const rule=(kind='item',refresh='dusk')=>({
  list:'inventory',name:'Winterglass',meta:{kind,magic:true,canAttune:true,chargeMax:5,
    description:'Last charge d20. This description must never trigger a second roll.',
    ...kind==='weapon'?{damage:'1d8+1',hit:4,mode:'melee'}:{},
    powers:{refresh,actions:[
      {name:'White squall',dice:'2d6+3',cost:3,equipped:true,effect:'Cold · range 30 ft.'},
      {name:'Listen for ice',dice:'1d20',cost:0,equipped:false},
      {name:'Close the gap',dice:'1d4',cost:2,equipped:false}
    ]}}
});
const makeSheet=()=>({id:'hero',type:'character',details:{inventory:[],slots:{1:{max:2,used:1}}},attacks:[]});
const equipped=record=>({...freshCopy(record,makeSheet()).value,equipped:true,attuned:true});
const action=(sheet,op,row=0)=>useEquipment({entries:[sheet]},sheet,{row,op});

test('clean copies, private files and pinned weapons retain actions, with no mutable shared state or changed legacy IDs',()=>{
  assert.equal(recordId({list:'inventory',name:'Moonstone',meta:{kind:'item',magic:true,chargeMax:5}}),'copy-96tona0blpqoe');
  const record=rule('weapon');
  record.meta.enchant={armor:1,resist:'Cold'};
  const original=equipped(record);
  original.meta.ref='local-private';original.meta.chargesUsed=4;original.notes='DO NOT EXPORT';original.quantity=12;
  const template=templateFrom('inventory',original);
  assert.deepEqual(template,record);
  const file=JSON.stringify({format:'lorekeep.library.v1',entries:[template]});
  assert.doesNotMatch(file,/DO NOT EXPORT|local-private|chargesUsed|quantity|attuned/);
  const {entries,skipped}=readLibraryFile(JSON.parse(file),new Map());
  assert.deepEqual(skipped,[]);assert.deepEqual(entries,[record]);
  const sheet=makeSheet();includeCopies(sheet,[...entries,...entries]);
  const [a,b]=sheet.details.inventory;
  assert.notEqual(a.meta.ref,b.meta.ref);
  assert.equal(sheet.attacks.length,2);
  assert.equal(sheet.attacks[0].damage,'1d8+1');
  assert.deepEqual([a.quantity,a.attuned,a.equipped,a.meta.chargesUsed],[1,false,false,undefined]);
  a.meta.powers.actions[0].cost=1;a.meta.enchant.armor=3;
  original.meta.powers.actions[0].name='Changed';
  assert.deepEqual(b.meta.powers,record.meta.powers);assert.deepEqual(b.meta.enchant,record.meta.enchant);
  assert.deepEqual(template,record);assert.deepEqual(entries,[record]);
  assert.notEqual(recordId(templateFrom('inventory',a)),recordId(record));
  assert.notEqual(recordId(rule('item','dawn')),recordId(rule()));
  assert.match(powerSummary(b.meta),/White squall.*2d6\+3.*Cold.*3 charges.*While equipped.*at dusk/);
});

test('the same strict schema rejects forged or malformed actions on import, library save and sheet edits',()=>{
  const mutate=[
    m=>m.kind='spell',m=>m.catalog='24-wand-of-fireballs',m=>m.storedSpells=[],m=>m.powers.refresh='short',
    m=>m.powers.actions=[],m=>m.powers.actions=null,m=>m.powers.hidden='private',
    m=>m.powers.actions=Array.from({length:9},(_,i)=>({...m.powers.actions[0],name:'Power '+i})),
    m=>m.powers.actions[1].name='WHITE SQUALL',m=>m.powers.actions[1]=null,
    ...[{cost:-1},{cost:6},{cost:1.5},{cost:'1'},{equipped:1},{dice:'2d6+2d8'},{dice:'101d20'},{dice:'4'},
      {name:''},{name:'x'.repeat(81)},{effect:'<i>text</i>'},{effect:'a\nb'},{effect:'x'.repeat(101)},
      {effect:12},{op:'heal'},{eval:'2+2'},{notes:'secret'}].map(value=>m=>Object.assign(m.powers.actions[0],value))
  ];
  for(const edit of mutate){
    const r=rule();edit(r.meta);
    assert.equal(validMeta(r.meta),false,String(edit));
    assert.equal(validRecord(r),false);
    assert.equal(readLibraryFile({format:'lorekeep.library.v1',entries:[r]},new Map()).skipped.length,1);
    const sheet=makeSheet();
    assert.throws(()=>customize(sheet,{list:r.list,row:-1,pin:false,value:{name:r.name,meta:r.meta}}));
    assert.equal(sheet.details.inventory.length,0);
    assert.deepEqual(equipmentUses({name:r.name,meta:r.meta}),[]);
  }
});

test('eligibility, multiple costs and explicit refresh work on old sheets even with names matching catalog actions',()=>{
  for(const refresh of ['dawn','dusk','manual']){
    const sheet=makeSheet(),record=rule('item',refresh);
    record.name=refresh==='dawn'?'Ring of Spell Storing':'Potion of Healing';
    const {value,pin,list}=freshCopy(record,sheet);
    customize(sheet,{list,value,row:-1,pin});
    const item=sheet.details.inventory[0],slots=structuredClone(sheet.details.slots);
    assert.equal(storageLimit(item),0);
    assert.deepEqual(equipmentUses(item).map(a=>a.op),['power-0','power-1','power-2']);
    for(const op of ['heal','release-0','renew','power-0','power-1','power-2'])assert.throws(()=>action(sheet,op));
    item.attuned=true;
    assert.throws(()=>action(sheet,'power-0'));
    assert.equal(action(sheet,'power-1').roll.formula,'1d20');
    item.equipped=true;item.quantity=0;
    assert.throws(()=>action(sheet,'power-0'));assert.throws(()=>action(sheet,'power-1'));
    item.quantity=1;
    const result=action(sheet,'power-0');
    assert.equal(result.roll.formula,'2d6+3');assert.equal(result.roll.values.length,2);
    assert.match(result.message,/White squall.*Cold.*2 \/ 5/);
    assert.equal(item.meta.chargesUsed,3);
    assert.throws(()=>action(sheet,'power-0'));
    assert.doesNotMatch(action(sheet,'power-2').message,/d20|breakage/);
    assert.equal(item.meta.chargesUsed,5);
    assert.equal(action(sheet,'power-1').roll.formula,'1d20');
    assert.match(equipmentUses(item).at(-1).label,new RegExp(refresh));
    item.quantity=0;assert.throws(()=>action(sheet,'renew'));item.quantity=1;
    assert.equal(action(sheet,'renew').roll,undefined);
    assert.equal(item.meta.chargesUsed,0);
    assert.throws(()=>action(sheet,'renew'));
    assert.deepEqual(sheet.details.slots,slots);
    const prior=item.meta.ref;
    customize(sheet,{list,row:0,pin:false,value:{...item,name:'Renamed',notes:'private'}});
    assert.equal(sheet.details.inventory[0].meta.ref,prior);
    assert.equal(action(sheet,'power-2').roll.formula,'1d4');
  }
});

test('a consumable power spends exactly one unit, clears the last bond and cannot be used from an empty stack',()=>{
  const sheet=makeSheet(),record=rule('weapon');
  record.meta.consumable=true;
  customize(sheet,{list:record.list,row:-1,pin:true,value:{...equipped(record),quantity:2}});
  const item=()=>sheet.details.inventory[0];
  action(sheet,'power-0');
  assert.deepEqual([item().quantity,item().meta.chargesUsed,item().equipped],[1,3,true]);
  action(sheet,'renew');assert.equal(item().quantity,1);
  action(sheet,'power-1');
  assert.deepEqual([item().quantity,item().equipped,item().attuned],[0,false,false]);
  assert.throws(()=>action(sheet,'power-1'));
  assert.equal(sheet.attacks.length,1);
});

test('authorized seat rolls once against the live action, refusing injected dice and concurrent/stale spends',async t=>{
  const fixture=await tableServer();t.after(fixture.close);
  const state=fixture.store.read(),pc=state.campaigns[0].entries[0];
  pc.details={inventory:[equipped(rule())]};
  fixture.store.write(state);await fixture.start();
  const seat=async id=>fixture.joinSeat(await fixture.invite(id,id,'player'));
  const a=await seat('a'),b=await seat('b');
  const post=(body,as=a)=>fixture.guest('/api/sheet/play',body,as.cookie);
  const request=async op=>{
    const {sheet}=(await fixture.guest('/api/table',null,a.cookie)).data;
    const cmd={action:'gearUse',row:0,op};
    return {...cmd,characterId:'a',expected:sheetExpected(sheet,cmd,null)};
  };
  const charged=await request('power-2');
  assert.equal((await post(charged,b)).status,403);
  assert.equal((await post({...charged,cost:0,dice:'1d100'})).status,400);
  assert.equal((await post(await request('power-99'))).status,400);
  const attempts=await Promise.all([post(charged),post(charged)]);
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409]);
  const {roll}=attempts.find(r=>r.status===200).data;
  assert.equal(roll.formula,'1d4');assert.deepEqual(roll.values,[roll.total]);
  const item=()=>fixture.store.read().campaigns[0].entries[0].details.inventory[0];
  assert.equal(item().meta.chargesUsed,2);
  const renew=await request('renew');
  assert.equal((await post(renew)).status,200);
  assert.equal((await post(renew)).status,409);
  assert.equal(item().meta.chargesUsed,0);
  const stale=await request('power-2');
  const changed=fixture.store.read();changed.campaigns[0].entries[0].details.inventory[0].meta.powers.actions[2].cost=4;
  fixture.store.write(changed);
  assert.equal((await post(stale)).status,409);
  assert.equal(item().meta.chargesUsed,0);
});
