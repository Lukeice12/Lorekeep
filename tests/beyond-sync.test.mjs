import test from 'node:test';
import assert from 'node:assert/strict';
import {createBeyondService} from '../lib/beyond.mjs';
import {InputError} from '../lib/input.mjs';
import {playerView, updateSheet} from '../lib/players.mjs';
import {beyondURL,mergeBeyond,syncValid} from '../public/beyond-sync.mjs';
import {display,seedTable,tableServer} from './table-fixture.mjs';

const canonical='https://www.dndbeyond.com/characters/701';
const data=(name='Rowan')=>({name,overrideHitPoints:30,removedHitPoints:4,currentXp:200});
const member={role:'player',id:'alice',characterId:'a',name:'Alice'};
function fixture(fetchCharacter) {
  const state={revision:1,campaigns:[seedTable()]};
  const store={revision:()=>state.revision,read:()=>structuredClone(state),write:next=>{
    assert.equal(next.revision,state.revision);
    Object.assign(state,next);
    state.revision++;
  }};
  const service=createBeyondService(store,()=>{},{fetchCharacter});
  const entry=()=>state.campaigns[0].entries[0];
  Object.assign(entry(),mergeBeyond(entry(),{name:'Rowan',details:{xp:100}},canonical).next);
  return {state,store,service,entry};
}
test('Only public character links and IDs are canonicalized, including both share link formats',()=>{
  for (const raw of ['701',canonical+'/Share-X','https://ddb.ac/characters/701/aaa?private','dndbeyond.com/profile/A.B/characters/701?token=redacted#x'])
    assert.equal(beyondURL(raw),canonical);
  for(const raw of ['../701','https://dndbeyond.com.evil/characters/701','701/something','https://evil@www.dndbeyond.com/characters/701','0','1.1','http://127.0.0.1/characters/701'])
    assert.equal(beyondURL(raw),'');
});
test('Three-way sync follows unchanged fields, keeps local edits and removals, and handles new, deleted and custom items',()=>{
  const base={name:'Willow',scores:[10,11,12,13,14,15],details:{skills:{stealth:{rank:1}},
    coins:{gp:12,sp:5},inventory:[{name:'Orb',quantity:1},{name:'Shield'},{name:'Apple'},{name:'Potion',quantity:1}]}};
  const initial=mergeBeyond({},base,canonical).next;
  assert(syncValid(initial.beyondSync,canonical));
  const local=structuredClone(initial);
  local.scores[1]=19;
  local.details.coins.sp=0;
  local.details.inventory.shift();
  local.details.inventory.push({name:'Note'});
  local.details.inventory[1].quantity=4;
  const remote={...base,scores:[15,13,14,15,null,16],details:{coins:{gp:19,sp:34},
    inventory:[{name:'Orb',quantity:2},{name:'Apple',quantity:10},{name:'Potion',quantity:2},{name:'Ring'}]}};
  const {next,kept}=mergeBeyond(local,remote,canonical);
  assert.equal(kept.length,4);
  assert.deepEqual(next.scores,[15,19,14,15,14,16]);
  assert.deepEqual(next.details.coins,{gp:19,sp:0});
  assert.deepEqual(next.details.inventory,[{name:'Apple',quantity:4},{name:'Potion',quantity:2},{name:'Note'},{name:'Ring'}]);
  assert.deepEqual(next.details.skills,base.details.skills);
  assert.deepEqual(mergeBeyond(next,remote,canonical).next,next);
  const reset=mergeBeyond(next,remote,canonical,{replace:true}).next;
  assert.equal(reset.scores[1],13);
  assert(reset.details.inventory.some(r=>r.name==='Note'));
  assert(reset.details.inventory.some(r=>r.name==='Orb'));
});
test('Automatic sync starts on a timer, avoids redundant writes, is opt-in and deduplicates reads',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let calls=0;
  const {state,service,entry}=fixture(async()=>{calls++;return data()});
  const second=state.campaigns[0].entries[1];
  second.beyond=canonical;
  service.start();
  try {
    t.mock.timers.tick(12_000);await new Promise(r=>setImmediate(r));
    assert.equal(calls,1);
    assert.equal(entry().details.xp,200);
    assert.equal(state.campaigns[0].entries[1].details,undefined);
    assert.equal(state.revision,2);
    t.mock.timers.tick(120_000);await new Promise(r=>setImmediate(r));
    assert.equal(calls,2);
    assert.equal(state.revision,2);
    entry().beyondSync.paused=true;state.revision++;
    t.mock.timers.tick(120_000);await new Promise(r=>setImmediate(r));
    assert.equal(calls,2);
    await Promise.all([service.preview({id:'701'},'a'),service.preview({id:'701'},'b')]);
    assert.equal(calls,3);
  } finally { service.close(); }
});
test('Revocation or an edit during a fetch takes precedence, a failed read retains the sheet, and combat HP is protected',async()=>{
  let pending=Promise.withResolvers();
  const {service,entry,state}=fixture(()=>pending.promise);
  const scan=service.scan();
  entry().beyondSync.paused=true;
  pending.resolve(data('Wrong'));await scan;
  assert.equal(entry().name,'Rowan');
  entry().beyondSync.paused=false;
  pending=Promise.withResolvers();
  const update=service.scan();
  entry().details.xp=300;
  state.campaigns[0].combat={combatants:[{entryId:'a',hp:6}],turn:0};
  pending.resolve(data());await update;
  assert.equal(entry().details.xp,300);
  assert.equal(entry().resources.hp,10);
  assert.equal(state.campaigns[0].combat.combatants[0].hp,6);
  pending=Promise.withResolvers();
  const failed=service.scan();
  pending.reject(new InputError('Private',403));await failed;
  assert.equal(entry().beyondSync.issue,'private');
  assert.equal(entry().details.xp,300);
  assert.equal(entry().secret,'PRIVATE LORE');
  service.close();
});
test('Only the owner gets expanded fields, guest saves cannot change DM gates, inject keys, or change live combat',()=>{
  const c=seedTable(), view=m=>playerView(c,m,display);
  const submit=patch=>updateSheet(c,member,{version:view(member).version,sheet:{name:'Rowan',...patch}});
  const details={languages:'Draconic',notes:'HIDDEN PERSONAL NOTES',coins:{gp:500},inventory:[{name:'Moon sword'}]};
  const {next}=mergeBeyond({},{name:'Rowan',details},canonical);
  submit({details,beyond:canonical,beyondSync:next.beyondSync,vitals:{hp:12,temporary:4}});
  assert.equal(c.entries[0].knownLanguages,'Elvish, Dwarvish');
  assert.deepEqual(c.entries[0].resources.conditions,['Enchanted']);
  assert.equal(view(member).sheet.vitals.hp,12);
  for(const m of [{...member,characterId:'b'},{...member,role:'spectator'}])
    assert.doesNotMatch(JSON.stringify(view(m)),/HIDDEN PERSONAL|Moon sword|characters\/701|beyondSync/);
  for(const patch of [{vitals:{concealed:true}},{knownLanguages:'X'},{details:{...details,secret:'x'}},
    {beyondSync:{...next.beyondSync,id:'2'}},{beyondSync:{...next.beyondSync,base:{name:'<img>'}}}])
    assert.throws(()=>submit(patch));
  c.combat.combatants.push({entryId:'a',id:'turn1',name:'Rowan',hp:4,maxHp:12,ac:11,initiative:4,conditions:[]});
  assert.throws(()=>submit({vitals:{hp:40}}),/combat tracker/);
});
test('The preview boundary rejects arbitrary URLs, uninvited visitors and spectators before connecting',async()=>{
  const room=await tableServer();
  try {
    await room.start();
    const observer=await room.joinSeat(await room.invite('Observer','','spectator'));
    const player=await room.joinSeat(await room.invite('Player','a'));
    assert.equal((await room.guest('/api/beyond',{id:'701'})).status,401);
    assert.equal((await room.guest('/api/beyond',{id:'701'},observer.cookie)).status,403);
    for(const input of [{id:'https://local/'},{id:'12',url:canonical},{id:'0'}]) {
      assert.equal((await room.guest('/api/beyond',input,player.cookie)).status,400);
      assert.equal((await room.send(room.base,'/api/beyond',input)).status,400);
    }
  } finally { await room.close(); }
});
