import test from 'node:test';
import assert from 'node:assert/strict';
import {request as httpRequest} from 'node:http';
import {once} from 'node:events';
import {tableServer} from './table-fixture.mjs';
import {blankDraft,addClass,suggest,draftFrom,buildMark} from '../public/creator/draft.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';

const path='/api/sheet/build', play='/api/sheet/play';
function hero(name='Adventurer',type='Wizard',level=5) {
  const b=blankDraft();
  b.name=name;
  addClass(b,type,level);
  b.story.notes='Private origin note';
  suggest(b);
  return b;
}
const command=(s,draft=hero())=>({characterId:s?.id||'',expected:buildMark(s||{}),draft});
const request=(s,action)=>({characterId:s.id,expected:sheetExpected(s,action),...action});
async function setup(t) {
  const table=await tableServer();
  t.after(table.close);
  const {origin}=await table.start({scene:null,combat:true,discord:''});
  const join=async (name,id='',role='player')=>table.joinSeat(await table.invite(name,id,role));
  const owner=await join('Ally','a'), guest=await join('Max'), dm=await join('Morgan','','dm'), spectator=await join('Watcher','','spectator');
  const hosted=(member,body,url=path)=>table.guest(url,body,member.cookie);
  const view=async(member=owner)=>(await hosted(member,null,'/api/table')).data;
  const pc=()=>table.store.read().campaigns[0].entries[0];
  const host=body=>table.send(table.base,path,{campaignId:table.campaignId,...body});
  return {...table,origin,owner,guestSeat:guest,dm,spectator,hosted,host,view,pc};
}
test('An invited player can create one private character and manage it. Another player, spectators and expired assignments have no access',async t=>{
  const {store,owner,guestSeat,dm,view,hosted,host,campaignId,spectator,manage}=await setup(t);
  const build=command(null);
  assert.equal((await hosted(owner,build)).status,403);
  assert.equal((await hosted(spectator,build)).status,403);
  assert.equal((await hosted(guestSeat,{...build,campaignId})).status,403);
  const saved=await hosted(guestSeat,build);
  assert.equal(saved.status,200,saved.raw);
  const {id}=saved.data;
  assert(id);assert.deepEqual(Object.keys(saved.data),['id']);
  const e=store.read().campaigns[0].entries.find(e=>e.id===id);
  assert.equal(e.player,'Max');
  assert.equal(e.visible,false);
  assert.equal(e.resources.hp,e.maxHp);
  assert.equal((await hosted(guestSeat,build)).status,403);
  const mine=(await view(guestSeat)).sheet;
  assert.equal(mine.id,id);assert.deepEqual(mine.build,e.build);
  for (const seat of [owner,spectator]) {
    const others=JSON.stringify(await view(seat));
    assert(!others.includes('Private origin note'));
    assert(!others.includes('Wizard.feat4'));
  }
  const b=draftFrom(mine);b.classes[0].level=6;
  const change=command(mine,b);
  assert.equal((await hosted(owner,change)).status,403);
  assert.equal((await hosted(dm,change)).status,403);
  assert.equal((await hosted(dm,{...change,campaignId:'other'})).status,403);
  assert.equal((await hosted(dm,{...change,campaignId})).status,200);
  assert.equal((await view(guestSeat)).sheet.classLevel,'Wizard 6');
  assert.equal((await host(change)).status,409);
  await manage('update',{id:guestSeat.id,role:'player',characterId:'b'});
  assert.equal((await hosted(guestSeat,change)).status,403);
  assert(!(JSON.stringify(await view(guestSeat))).includes('Private origin note'));
});

test('Leveling uses current damage and resource spending while rejecting conflicting edits and preserving DM fields',async t=>{
  const {pc,owner,view,hosted,host}=await setup(t);
  const s=(await view()).sheet;
  const b=hero('Wren','Paladin',5);
  const first=await hosted(owner,command(s,b));
  assert.equal(first.status,200,first.raw);
  const before=pc();
  assert.equal(before.secret,'PRIVATE LORE');assert.equal(before.notes,'GM ONLY');assert.equal(before.visible,true);
  const mine=(await view()).sheet,up=draftFrom(mine);
  up.classes[0].level=6;up.story.backstory='Player draft';
  const save=command(mine,up);
  for (const action of [{action:'damage',amount:3},{action:'slot',level:2,value:1}]) {
    const response=await hosted(owner,request(mine,action),play);
    assert.equal(response.status,200,response.raw);
  }
  const result=await hosted(owner,save);
  assert.equal(result.status,200,result.raw);
  const next=pc();
  assert.equal(next.resources.hp,before.resources.hp-3+next.maxHp-before.maxHp);
  assert.equal(next.details.slots[2].used,1);
  assert.equal(next.details.backstory,'Player draft');
  assert.equal(next.secret,'PRIVATE LORE');
  assert(next.progression.length);
  assert.equal((await hosted(owner,save)).status,409);
  const second=command(next,draftFrom(next));
  second.draft.name='Other window';
  assert.equal((await host(second)).status,200);
  assert.equal((await hosted(owner,second)).status,409);
  assert.equal(pc().name,'Other window');
  const down=(await view()).sheet;
  await hosted(owner,request(down,{action:'setHp',value:0}),play);
  const raise=command(down,draftFrom(down));
  raise.draft.classes[0].level=7;
  assert.equal((await hosted(owner,raise)).status,200);
  assert.equal(pc().resources.hp,0);
});

test('Host rejects bad origin, injected campaign fields, unearned spells, invalid inventory references, invalid die results and duplicate spending',async t=>{
  const {owner,guest,view,hosted,store,pc}=await setup(t);
  const s=(await view()).sheet,body=command(s);
  assert.equal((await guest(path,body)).status,401);
  assert.equal((await guest(path,body,owner.cookie,'POST',{origin:'https://other.invalid'})).status,403);
  const revision=store.revision();
  for (const bad of [
    c=>{c.visible=true;},c=>{c.draft.secret='No';},c=>{c.draft.settings.role='dm';},
    c=>{c.draft.classes[0].level=21;},c=>{c.draft.classes[0].spells=['Wish'];},
    c=>{c.draft.classes[0].name='constructor';},c=>{c.draft.species='__proto__';},
    c=>{c.draft.classes.push(c.draft.classes[0]);},c=>{c.draft.picks.constructor=[];},
    c=>{c.draft.items[0].from=4;},c=>{c.draft.items[0].meta={ref:'my-item'};},
    c=>{c.draft.story.notes='x'.repeat(32769);},c=>{c.draft.coins.gp=-1;},
    c=>{c.draft.settings.hp='rolled';c.draft.hitRolls['Wizard.2']=12;},
    c=>{c.draft.adjust[3]=0.1;},c=>{c.draft.override[4]=99999;},
  ]) {
    const payload=structuredClone(body);bad(payload);
    const error=await hosted(owner,payload);
    assert.equal(error.status,400,bad.toString()+' '+error.raw);
  }
  assert.equal(store.revision(),revision);
  assert.equal((await hosted(owner,body)).status,200);
  const mage=(await view()).sheet;
  const spent=await hosted(owner,request(mage,{action:'slot',level:3,value:1}),play);
  assert.equal(spent.status,200,spent.raw);
  const snapshot=(await view()).sheet;
  const rest={action:'shortRest',amount:0,rolls:[{index:0,face:4}],autoHeal:true,benefits:{arcane:{3:1}}};
  for (const invalid of [{rolls:[{index:0,face:8}]},{rolls:[{index:0,face:0}]},{benefits:{arcane:{3:2}}},
    {autoHeal:1},{benefits:{sorcery:10}},{rolls:[{index:0,face:2,heal:200}]}]) {
    const res=await hosted(owner,request(snapshot,{...rest,...invalid}),play);
    assert.equal(res.status,400,res.raw);
  }
  const healed=await hosted(owner,request(snapshot,rest),play);
  assert.equal(healed.status,200,healed.raw);
  assert.equal(pc().details.slots[3].used,0);
  assert.equal(pc().details.hitDice,'4/5 d6');
  const replay=await hosted(owner,request(snapshot,rest),play);
  assert([400,409].includes(replay.status));assert.equal(pc().details.hitDice,'4/5 d6');
});
test('A request that spans reassignment cannot replace either sheet',{timeout:6000},async t=>{
  const {owner,origin,store,manage,view}=await setup(t);
  const body=JSON.stringify(command((await view()).sheet));
  const seen=Promise.withResolvers(),revision=store.revision;
  store.revision=()=>{seen.resolve();return revision();};
  const req=httpRequest(origin+path,{method:'POST',headers:{origin,cookie:owner.cookie,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}});
  const response=once(req,'response');
  try {
    req.write(body.slice(0,-1));
    await seen.promise;store.revision=revision;
    assert.equal((await manage('update',{id:owner.id,role:'player',characterId:'b'})).status,200);
    req.end(body.slice(-1));
    const [result]=await response;
    result.resume();
    assert.equal(result.statusCode,403);
    const original=store.read().campaigns[0].entries;
    for (const e of original) assert(!e.build);
  } finally {store.revision=revision;req.destroy();}
});
