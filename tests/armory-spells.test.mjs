import assert from 'node:assert/strict';
import test from 'node:test';
import {sheetExpected} from '../public/hero-actions.mjs';
import {slotValue,spendSlot} from '../public/rest-rules.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {equipmentUses,storageLimit,storedLevels} from '../public/item-powers.mjs';
import {takeEquipment,useEquipment,storeSpell} from '../lib/sheet-gear.mjs';
import {catalogItem,catalogMeta} from '../public/creator/armory.mjs';
import {stock} from '../public/creator/armory-extras.mjs';
import {validMeta} from '../public/sheet-links.mjs';
import {parseDice} from '../public/dice-model.mjs';
import {tableServer} from './table-fixture.mjs';

const caster=(name='ring-of-spell-storing',year=24)=>{
  const s={details:{slots:{1:{max:4,used:1},2:{max:4,used:0},3:{max:2,used:0},4:{max:2,used:1}},
    pact:{level:2,max:2,used:0},spellDc:16,spellbook:[
      {name:'Fireball',level:3,prepared:true,meta:{kind:'spell',managed:true,damage:'8d6',damageType:'Fire',save:'dexterity'}},
      {name:'Mist',level:1,prepared:false},{name:'Shield',level:1,prepared:true},{name:'Spark',level:0,prepared:true}]}};
  takeEquipment(s,{catalog:year+'-'+name,quantity:1,buy:false});
  assert.equal(detailError(s.details)||'', '');
  return s;
};
const magic=s=>s.details.inventory[0];
const store=(s,value)=>storeSpell(s,{row:0,value});
const use=(s,op)=>useEquipment({},s,{row:0,op});

test('All charged items have selectable powers or spell storage, with unique operations and valid rolls',()=>{
  let found=0;
  for(const [id] of stock) {
    const c=catalogItem(id);
    if(!c.chargeMax)continue;
    found++;
    const item={name:c.name,meta:catalogMeta(c),attuned:true,quantity:1};
    const options=equipmentUses(item);
    assert.ok(options.length||storageLimit(item),id);
    assert.equal(new Set(options.map(o=>o.op)).size,options.length,id);
    for(const o of options) {
      assert.ok(o.cost<=item.meta.chargeMax&&o.cost>=0,id+' '+o.label);
      if(o.formula)parseDice(o.formula);
    }
    item.meta.chargesUsed=c.chargeMax;
    for(const o of equipmentUses(item))if(o.cost)assert.ok(o.disabled,id);
  }
  assert.ok(found>=120);
});
test('Storing uses a real slot once, snapshots caster DC and scaling, then releases without another slot',()=>{
  const s=caster();
  store(s,{index:0,level:4,pact:false});
  const item=magic(s);
  assert.equal(storedLevels(item),4);
  assert.equal(slotValue(s,4).used,2);
  assert.deepEqual(item.meta.storedSpells[0],{name:'Fireball',level:4,damage:'9d6',damageType:'Fire',save:'dexterity',dc:16});
  s.details.spellDc=10;
  s.details.spellbook[0].name='Changed';
  assert.throws(()=>use(s,'release-0'),/attunement/);
  assert.throws(()=>store(s,{level:2,name:'Invisibility'}),/fit/);
  store(s,{name:'Guiding Bolt',level:1,hit:7,damageType:'Radiant',damage:'4d6'});
  assert.equal(storedLevels(item),5);
  assert.equal(slotValue(s,1).used,1);
  item.attuned=true;
  const before=structuredClone(s.details.slots);
  const release=use(s,'release-0');
  assert.match(release.message,/Cast Fireball/);
  assert.equal(release.roll.formula,'9d6');
  assert.equal(storedLevels(item),1);
  assert.equal(use(s,'release-0').roll.formula,'4d6');
  assert.equal(storedLevels(item),0);
  assert.deepEqual(s.details.slots,before);
  assert.throws(()=>use(s,'release-0'));
  assert.ok(validMeta(item.meta));
});
test('Ioun Stone enforces three levels and separates Pact Magic slots from regular slots',()=>{
  const s=caster('ioun-stone-reserve',14),item=magic(s);
  assert.equal(storageLimit(item),3);
  for(const v of [{level:4,name:'Aid'},{level:2,index:0,pact:false},{level:1,index:1,pact:false},
    {level:1,index:3,pact:false},{level:1,name:'Awake',url:'private'},{level:1,name:'Trick',damage:'1000d6'},
    {level:1,name:'Fake',dc:0},{level:1,index:2,pact:false,name:'Fake'},{level:1,index:2,pact:true}])
    assert.throws(()=>store(s,v));
  assert.equal(slotValue(s,1).used,1);
  assert.equal(storedLevels(item),0);
  store(s,{index:2,level:2,pact:true});
  assert.equal(slotValue(s,2,true).used,1);
  assert.equal(slotValue(s,2).used,0);
  assert.equal(storedLevels(item),2);
  item.attuned=true;
  assert.equal(use(s,'release-0').roll,undefined);
  assert.equal(slotValue(s,2,true).used,1);
  assert.equal(storedLevels(item),0);
  assert.equal(validMeta({...item.meta,storedSpells:[{name:'Mist',level:1}]}),false);
  assert.equal(validMeta({...item.meta,chargesUsed:1,storedSpells:[{name:'X',level:1,storedSpells:[]}]}),false);
  const initial={...item.meta,chargesUsed:2};delete initial.storedSpells;item.meta=initial;
  assert.throws(()=>store(s,{index:2,level:1,pact:false}),/Clear/);
  use(s,'clearStorage');
  assert.equal(storedLevels(item),0);
});
test('Pearl of Power recovers one expended normal or Pact slot at most once per dawn',()=>{
  for(const year of [14,24]){
    const s=caster('pearl-of-power',year);
    assert.throws(()=>use(s,'restore-1'),/attunement/);
    magic(s).attuned=true;
    assert.throws(()=>use(s,'restore-2'));
    assert.throws(()=>use(s,'restore-4'));
    spendSlot(s,2,true,1);
    use(s,'restore-2-pact');
    assert.equal(slotValue(s,2,true).used,0);
    assert.equal(slotValue(s,2).used,0);
    assert.equal(magic(s).meta.chargesUsed,1);
    assert.throws(()=>use(s,'restore-1'));
    use(s,'renew');
    assert.equal(magic(s).meta.chargesUsed,0);
    use(s,'restore-1');
    assert.equal(slotValue(s,1).used,0);
  }
});
test('Remote party members cannot store on another sheet, replay a release, or spend a stale spell slot',async t=>{
  const table=await tableServer();t.after(table.close);
  const state=table.store.read(),pc=state.campaigns[0].entries[0];
  Object.assign(pc,caster());
  magic(pc).attuned=true;
  table.store.write(state);await table.start();
  const join=async(role,id='')=>table.joinSeat(await table.invite(role,id,role));
  const player=await join('player','a'),other=await join('player','b');
  const post=(body,as=player)=>table.guest('/api/sheet/play',body,as.cookie);
  const request=async action=>{
    const v=(await table.guest('/api/table',null,player.cookie)).data;
    return {characterId:'a',...action,expected:sheetExpected(v.sheet,action,null)};
  };
  const action={action:'gearStore',row:0,value:{index:0,level:3,pact:false}};
  const stale=await request(action);
  assert.equal((await post(stale,other)).status,403);
  assert.equal((await post(await request({action:'slot',level:3,value:1}))).status,200);
  assert.equal((await post(stale)).status,409);
  const store=await request(action);
  assert.equal((await post(store)).status,200);
  assert.equal((await post(store)).status,409);
  const release=await request({action:'gearUse',row:0,op:'release-0'});
  assert.equal((await post(release,other)).status,403);
  const response=await post(release);
  assert.equal(response.status,200);assert.equal(response.data.roll.formula,'8d6');
  assert.equal((await post(release)).status,409);
  const end=table.store.read().campaigns[0].entries[0];
  assert.equal(storedLevels(magic(end)),0);assert.equal(slotValue(end,3).used,2);
});
