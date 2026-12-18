import test from 'node:test';
import assert from 'node:assert/strict';
import {hunterSheet,feature,activate,arcana} from './hemocraft-fixture.mjs';
import {heroSheet} from '../public/hero-sheet.mjs';
import {hemocraft,patronGrant,weaponRites} from '../public/hemocraft.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {recoverSheet,spendSlot} from '../public/rest-rules.mjs';
import {castArcana,payBlood} from '../lib/sheet-hemocraft.mjs';
import {tableServer} from './table-fixture.mjs';

test('Activation pays once and adds a distinct on-hit button to the correct weapon until rest',()=>{
  for(const [level,sides] of [[3,4],[5,6],[11,8],[17,10]]){
    const s=hunterSheet(level),row=activate(s);
    const item=s.details.inventory.find(i=>i.name===s.details.features[row].meta.base);
    assert.ok(item);
    const before=structuredClone(s.attacks);
    const cost=payBlood({},s,{row,op:'pay'});
    assert.equal(s.resources.hp,s.maxHp-cost.roll.total);
    assert.equal(cost.roll.sides,sides);assert.equal(cost.roll.count,1);
    assert.ok(weaponRites(s,item)[0].active);
    assert.match(heroSheet(s),/Rite of the Flame · Active/);
    assert.deepEqual(s.attacks,before);
    assert.throws(()=>payBlood({},s,{row,op:'pay'}),/unavailable/);
    assert.throws(()=>payBlood({},s,{row:feature(s,'Rite of the Flame'),op:'pay'}),/unavailable/);
    recoverSheet(s,false);assert.equal(hemocraft(s,row).active,false);
    assert.doesNotMatch(heroSheet(s),/Rite of the Flame · Active/);
  }
});
test('Normal and amplified curses use one pool. Souleater restores a spent pact slot only once daily',()=>{
  const s=hunterSheet(),row=feature(s,'Blood Curse of Binding'),blood=s.details.features[feature(s,'Blood Maledict')];
  const a=payBlood({},s,{op:'invoke',row});
  assert.equal(blood.uses,1);assert.equal(s.resources.hp,s.maxHp);assert.equal(a.roll,undefined);
  const cost=payBlood({},s,{op:'pay',row});assert.equal(blood.uses,2);
  assert.equal(s.resources.hp,s.maxHp-cost.roll.total);
  const souleater=feature(s,'Blood Curse of the Souleater'),pact=s.details.pact;
  spendSlot(s,pact.level,true,1);assert.equal(pact.used,1);
  payBlood({},s,{op:'pay',row:souleater});assert.equal(pact.used,0);assert.equal(blood.uses,3);
  assert.throws(()=>payBlood({},s,{op:'pay',row:souleater}),/unavailable/);
  assert.equal(blood.uses,3);recoverSheet(s,false);
  assert.throws(()=>payBlood({},s,{op:'pay',row:souleater}),/unavailable/);
  recoverSheet(s,true);payBlood({},s,{op:'pay',row:souleater});assert.equal(blood.uses,1);
  blood.uses=blood.max;assert.throws(()=>payBlood({},s,{op:'invoke',row}),/unavailable/);
});
test('Live costs cause full concentration checks even when temporary hit points absorb all damage',()=>{
  const s=hunterSheet(),a={id:'a1',entryId:'a',hp:50,maxHp:65,temporary:20,focus:'Fly'};
  const campaign={entries:[s],combat:{combatants:[a],turn:0}};
  const {roll}=payBlood(campaign,s,{op:'pay',row:activate(s)});
  assert.equal(s.resources.hp,50);assert.equal(s.resources.temporary,20-roll.total);
  assert.deepEqual(a.focusChecks,[{damage:roll.total,dc:10}]);
  a.hp=0;assert.throws(()=>payBlood(campaign,s,{op:'pay',row:feature(s,'Amplify Blood Curse')}),/Regain/);
});
test('Patron spells enforce both restrictions and do not touch unrelated ordinary slots',()=>{
  for(const level of [7,11,15,20]){
    const s=hunterSheet(level),row=arcana(s,'Revealed'),pact=s.details.pact;
    const k=pact.level;
    s.details.slots[k].max+=2;
    spendSlot(s,k,true,pact.max);
    assert.equal(patronGrant(s,row).enabled,false);
    assert.throws(()=>castArcana(s,{row}),/needs/);
    spendSlot(s,k,true,0);castArcana(s,{row});
    assert.equal(pact.used,1);assert.equal(s.details.slots[k].used,1);
    assert.throws(()=>castArcana(s,{row}),/needs/);
    recoverSheet(s,false);assert.throws(()=>castArcana(s,{row}),/needs/);
    recoverSheet(s,true);castArcana(s,{row});
    const free=arcana(s,'Unsealed');
    if(level<15){assert.equal(free,-1);continue;}
    spendSlot(s,k,true,pact.max);castArcana(s,{row:free});
    assert.equal(pact.used,pact.max);
    assert.throws(()=>castArcana(s,{row:free}),/needs/);
  }
});
test('Host rejects replay, a different player, invented costs, ordinary effects and stale casts',async t=>{
  const table=await tableServer();t.after(table.close);
  const state=table.store.read(),s=state.campaigns[0].entries[0];Object.assign(s,hunterSheet());
  table.store.write(state);await table.start({scene:null,combat:false,discord:''});
  const player=await table.joinSeat(await table.invite('Alice','a'));
  const other=await table.joinSeat(await table.invite('Bryn','b'));
  const post=(body,as=player)=>table.guest('/api/sheet/play',body,as.cookie);
  const request=async action=>{
    const v=(await table.guest('/api/table',null,player.cookie)).data;
    return {characterId:'a',...action,expected:sheetExpected(v.sheet,action,null)};
  };
  const use=await request({action:'blood',op:'pay',row:activate(s)});
  assert.equal((await post(use,other)).status,403);
  assert.equal((await post({...use,amount:-10})).status,400);
  const r=await post(use);assert.equal(r.status,200,r.raw);
  assert.equal((await post(use)).status,409);
  assert.equal(table.store.read().campaigns[0].entries[0].resources.hp,s.maxHp-r.data.roll.total);
  const invalid=await request({action:'blood',op:'pay',row:feature(s,'Rite of the Flame')});
  assert.equal((await post(invalid)).status,409);
  const cast=await request({action:'arcana',row:arcana(s,'Revealed')});
  assert.equal((await post(cast)).status,200);assert.equal((await post(cast)).status,409);
  assert.equal(table.store.read().campaigns[0].entries[0].details.pact.used,1);
});
