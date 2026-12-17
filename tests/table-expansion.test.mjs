import test from 'node:test';
import assert from 'node:assert/strict';
import { applyChanges } from '../public/changes.mjs';
import { account, decide, marketView, marketAction } from '../public/economy.mjs';
import { playerView, updateSheet } from '../lib/players.mjs';
import { guestSharing, hostSharing } from '../lib/sharing.mjs';
import { mergeSheet, sheetChanges } from '../public/characters.mjs';
import { seedTable, tableServer, image, hall, loft, display } from './table-fixture.mjs';

const member=id=>({id:'seat-'+id,name:'Player '+id,role:'player',characterId:id});
const a=member('a'),b=member('b'),j=member('c');
const view=(c,m)=>playerView(c,m,display);
const withdrawal={type:'withdraw',characterId:'a',accountId:'crate',itemId:'',quantity:50,unit:0};
const trade={action:'offer',to:'b',characterId:'a',itemId:'trinket',quantity:1,ask:100,want:'Gem',wanted:1};
const party=(c,m,fields)=>guestSharing(c,m,hall,{characterId:m.characterId,...fields});
async function setup(t) {
  const table=await tableServer();
  t.after(table.close);
  const started=await table.start();
  const join=async(...args)=>table.joinSeat(await table.invite(...args));
  const ash=await join('Ash','a'),bee=await join('Bee','b'),watcher=await join('Owl','','spectator');
  const get=(m,headers)=>table.guest('/api/table',null,m.cookie,'GET',headers);
  const post=(m,body)=>table.guest('/api/party',body,m.cookie);
  return {...table,ash,bee,watcher,get,post,started};
}

test('Visible, reachable, currently published offers only, with repeat checks on submission and DM approval',()=>{
  const c=seedTable(), floor=c.interiors[0].floors[0];
  const shops=(m=a,scene=hall)=>marketView(c,m,scene).shops.map(a=>a.id);
  assert.deepEqual(shops(),['cart','shop','crate']);
  assert.deepEqual(shops(b),['cart']);
  assert.deepEqual(shops(a,loft),['cart']);
  assert.deepEqual(shops(a,null),['cart']);
  assert.throws(()=>marketAction(c,b,{...withdrawal,characterId:'b'},hall),/unavailable|no longer/);
  const request=marketAction(c,a,withdrawal,hall).requests[0];
  floor.objects.push({id:'divider',kind:'door',doorState:'closed',w:2,h:.3,x:5,y:5.5,angle:90});
  assert.deepEqual(shops(),['cart']);
  assert.doesNotMatch(JSON.stringify(view(c,a)),/Nearby box|Nearby counter|COVERED BOX/);
  assert.throws(()=>decide(c,request.id,true),/no longer/);
  floor.objects.pop();
  floor.objects.find(o=>o.id==='box').hidden=true;
  assert.throws(()=>decide(c,request.id,true),/no longer/);
  assert.equal(account(c,'crate').balance,350);
  floor.objects.find(o=>o.id==='box').hidden=false;
  floor.objects.find(o=>o.id==='box').durability={hp:0,max:10};
  assert.deepEqual(shops(),['cart','shop']);
  floor.objects.find(o=>o.id==='box').durability.hp=10;
  decide(c,request.id,true);
  assert.equal(account(c,'crate').balance,300);
});

test('Ability-based clues require a DM-reviewed score and cannot be unlocked by self-editing or guessing an image URL',async t=>{
  const {ash,bee,watcher,get,manage,guest,store}=await setup(t);
  const initial=store.read();
  initial.campaigns[0].entries[0].scores=[10,10,10,10,14,10];
  initial.campaigns[0].entries[1].scores=[10,10,10,10,13,10];
  store.write(initial);
  const clue={title:'Hidden hinges',body:'PRIVATE CLUE',image,audience:'ability',target:'Wisdom',minimum:14,qualified:['a']};
  assert.equal((await manage('handout',{...clue,qualified:['a','b']})).status,409);
  assert.equal((await manage('handout',{...clue,target:'Secret'})).status,400);
  assert.equal((await manage('handout',clue)).status,200);
  const given=(await get(ash)).data.handouts[0];
  assert.equal(given.title,'Hidden hinges');
  assert.equal(given.qualified,undefined);
  assert.equal((await guest(given.image,null,ash.cookie)).status,200);
  for(const viewer of [bee,watcher]) {
    assert.doesNotMatch((await get(viewer)).raw,/PRIVATE CLUE|Hidden hinges/);
    assert.equal((await guest(given.image,null,viewer.cookie)).status,404);
  }
  const current=(await get(bee)).data;
  assert.equal((await guest('/api/sheet',{version:current.version,sheet:{name:'Oren',scores:[10,10,10,10,17,10]}},bee.cookie,'PUT')).status,200);
  assert.equal((await get(bee)).data.handouts.length,0);
  const lowered=store.read();
  lowered.campaigns[0].entries[0].scores[4]=13;
  store.write(lowered);
  assert.equal((await get(ash)).data.handouts.length,0);
  assert.equal((await guest(given.image,null,ash.cookie)).status,404);
});

test('Personal knowledge and objectives are filtered across codex, atlas, floor, combat and sheet updates',()=>{
  const c=seedTable();
  for (const [audience,target,title] of [['language','elvish','Runes'],['background','sailor','Sea lore'],
      ['member',a.id,'Invitation'],['character','a','Dream']])
    hostSharing(c,{action:'handout',title,audience,target,body:'PERSONAL'},[a,b]);
  assert.equal(view(c,a).handouts.length,4);
  const projected=view(c,b), raw=JSON.stringify(projected);
  assert.doesNotMatch(raw,/Secret Ruler|secret-ruler|Secret description|PERSONAL|PRIVATE|Private ending|SECRET/);
  assert.equal(projected.combat.order[0].name,'Masked guest');
  assert.match(raw,/Go to town/);
  const map=playerView(c,b,{...display,scene:{type:'map',mapId:'main'}});
  assert.doesNotMatch(JSON.stringify(map),/Secret Ruler|secret-ruler|Secret description|PERSONAL|Private ending/);
  assert.equal(view(c,a).combat.order[0].name,'Secret Ruler');
  assert.throws(()=>updateSheet(c,b,{version:projected.version,sheet:{name:'Oren',knownLanguages:'Elvish'}}),/Only character/);
  const before=structuredClone(c.entries[0]);
  const draft=mergeSheet(before,{classLevel:'Bard 4',maxHp:33,scores:[19,null,null,null,null,null]});
  assert.deepEqual(sheetChanges(before,draft).map(d=>d.key),['classLevel','maxHp','stat0']);
  updateSheet(c,a,{version:view(c,a).version,pdf:true,sheet:{name:'Rowan',classLevel:'Bard 4',maxHp:33}});
  assert.deepEqual(c.entries[0].resources,before.resources);
  assert.deepEqual(c.entries[0].playbook,before.playbook);
  assert.match(view(c,a).sheet.progression[0].summary,/Bard 3 → Bard 4/);
  assert.doesNotMatch(JSON.stringify(view(c,b)),/Bard 4|Bard 3|PRIVATE FIRE/);
});

test('Trades require both participants, validate funds and current stacks atomically, and hide true item names',()=>{
  const c=seedTable();
  party(c,a,trade);
  const id=view(c,b).trades[0].id;
  const accept={action:'accept',id,returnId:'gem'};
  assert.doesNotMatch(JSON.stringify(view(c,b)),/SECRET AMULET|SECRET CURSE/);
  assert.deepEqual(view(c,j).trades,[]);
  for (const m of [a,j]) assert.throws(()=>party(c,m,accept),/unavailable/);
  const gem=account(c,'hero:b').items[0];
  gem.quantity=0;
  const before=structuredClone(c);
  assert.throws(()=>party(c,b,accept),/matching/);
  assert.deepEqual(c,before);
  gem.quantity=1;
  account(c,'hero:b').balance=30;
  assert.throws(()=>party(c,b,accept),/coins/);
  account(c,'hero:b').balance=200;
  party(c,b,accept);
  assert.throws(()=>party(c,b,accept),/unavailable/);
  assert.equal(account(c,'hero:b').balance,100);
  assert.equal(account(c,'hero:a').balance,700);
  assert.equal(account(c,'hero:b').items[0].alias,'Bangle');
  assert.equal(account(c,'hero:a').items.at(-1).name,'Gem');
  party(c,a,{action:'offer',to:'b',pay:100});
  const other=view(c,b).trades[0].id;
  assert.throws(()=>party(c,b,{action:'cancel',id:other}),/unavailable/);
  party(c,a,{action:'cancel',id:other});
  assert.throws(()=>party(c,b,{action:'accept',id:other}),/unavailable/);
  assert.equal(account(c,'hero:b').balance,100);
});

test('Host preview matches exact seat, conditional deltas preserve privacy, handout images require current access',async t=>{
  const {manage,get,ash,bee,watcher,guest,post,store}=await setup(t);
  const origin=await get(ash);
  await manage('handout',{audience:'member',target:ash.id,title:'A clue',body:'SECRET PAGE',image});
  const current=await get(ash);
  const delta=await get(ash,{'If-None-Match':origin.tag,'X-Lorekeep-Delta':'1'});
  // Only the most recent projection is retained; an old base safely gets a full view.
  assert.deepEqual(delta.data,current.data);
  const url=current.data.handouts[0].image;
  assert.match(url,/^\/api\/assets\//);
  assert.equal((await guest(url,null,ash.cookie)).status,200);
  for (const m of [bee,watcher]) {
    assert.equal((await guest(url,null,m.cookie)).status,404);
    const wrong=await get(m,{'If-None-Match':current.tag,'X-Lorekeep-Delta':'1'});
    assert.doesNotMatch(wrong.raw,/SECRET PAGE|PRIVATE FIRE/);
    assert(!wrong.data.edits);
  }
  assert.deepEqual((await manage('preview',{id:ash.id})).data.view,current.data);
  assert.equal((await post(ash,{action:'note',body:'Shared directions'})).status,200);
  const patch=await get(ash,{'If-None-Match':current.tag,'X-Lorekeep-Delta':'1'});
  assert.equal(patch.data.base,current.tag);
  assert.deepEqual(applyChanges(current.data,patch.data.edits),(await get(ash)).data);
  assert.doesNotMatch(patch.raw,/SECRET PAGE|PRIVATE FIRE|SECRET CURSE|Secret Ruler|assets/);
  assert.equal((await post(bee,{action:'removeNote',id:store.read().campaigns[0].sharing.journal[0].id})).status,403);
  await manage('withdrawHandout',{id:current.data.handouts[0].id});
  assert.equal((await guest(url,null,ash.cookie)).status,404);
});

test('Split scenes apply to writes, approval, personal pins, ready checks and camera reuniting. Spectators stay read-only',async t=>{
  const {ash,bee,watcher,get,manage,post,guest,send,base,store}=await setup(t);
  await manage('ready',{prompt:'Travel?'});
  const ready=(await get(ash)).data.ready;
  assert.equal((await post(ash,{action:'ready',id:ready.id,answer:true})).status,200);
  assert.equal((await get(ash)).data.ready.answer,true);
  assert.equal((await get(bee)).data.ready.answer,null);
  for (const [path,method,body] of [['party','POST',{action:'note',body:'unauthorized'}],
     ['move','POST',{}],['market','POST',{}],['sheet','PUT',{}],['rolls','POST',{}]])
    assert.equal((await guest('/api/'+path,body,watcher.cookie,method)).status,403);
  assert.equal((await get(watcher)).data.ready,null);
  assert.equal((await post(ash,{action:'mark',body:'PRIVATE PIN',scene:hall,x:.25,y:.5})).status,200);
  assert.equal((await get(ash)).data.marks.length,1);
  assert.doesNotMatch((await get(bee)).raw,/PRIVATE PIN/);
  const pending=await guest('/api/market',withdrawal,ash.cookie);
  assert.equal(pending.status,200);
  const next=store.read();
  decide(next.campaigns[0],pending.data.requests[0].id,true);
  await manage('split',{id:ash.id,scene:loft});
  assert.equal((await send(base,'/api/state',next,null,'PUT')).status,409);
  assert.equal((await get(ash)).data.scene.region,'High loft');
  assert.equal((await get(bee)).data.scene.region,'Hall');
  assert.doesNotMatch((await get(ash)).raw,/PRIVATE PIN|Nearby box/);
  assert.equal((await guest('/api/market',{...withdrawal,quantity:5},ash.cookie)).status,400);
  const move={bid:'inn',fid:'hall',tokenId:'tok-a',request:{action:'move',fromX:4.5,fromY:5.5,x:4.5,y:6.5}};
  assert.equal((await guest('/api/move',move,ash.cookie)).status,403);
  await manage('camera',{scene:hall,position:{cx:5,cy:6,px:40}});
  assert.equal((await get(ash)).data.camera,null);
  assert.equal((await get(bee)).data.camera.cx,5);
  await manage('bring',{scene:hall,position:{cx:5,cy:6,px:40}});
  assert.equal((await get(ash)).data.camera.bring,true);
  assert.equal((await get(ash)).data.marks.length,1);
  assert.equal((await guest('/api/move',move,ash.cookie)).status,200);
});

test('Saved player assignments require a fresh single-use link after reopening. DM grants never survive',async t=>{
  const {manage,start,ash,store,guest,invite,joinSeat}=await setup(t);
  const dm=await joinSeat(await invite('DM','','dm'));
  const library=JSON.stringify(store.read());
  for (const seat of [ash,dm]) {
    assert(!library.includes(seat.token));
    assert(!library.includes(seat.cookie.split('=')[1]));
  }
  await manage('stop');
  const reopened=await start();
  assert.equal(reopened.members.find(m=>m.id===ash.id).characterId,'a');
  assert(reopened.members.every(m=>m.status==='remembered' && m.role!=='dm'));
  assert.equal((await guest('/api/table',null,ash.cookie)).status,401);
  assert.equal((await guest('/api/join',{token:ash.token})).status,401);
  const link=await manage('reissue',{id:ash.id});
  const result=await guest('/api/join',{token:link.data.token});
  assert.equal(result.status,200);
  assert.equal((await guest('/api/table',null,result.cookie)).data.sheet.id,'a');
  assert.equal((await guest('/api/join',{token:link.data.token})).status,401);
});
