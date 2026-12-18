import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStore} from '../lib/state.mjs';
import {openShelves,sheetLibrary} from '../lib/sheet-library.mjs';
import {createCampaign} from '../public/shared.mjs';
import {recordId} from '../public/creator/library-records.mjs';
import {tableServer} from './table-fixture.mjs';

const route='/api/sheet/library';
const item={list:'inventory',name:'Winter whistle',meta:{kind:'item',description:'Chimes in snow.'}};
const spell={list:'spellbook',name:'Wind echo',level:2,meta:{kind:'spell',damage:'2d8'}};
const brew={brew:'Feat',name:'Evening star',source:'',min:1,description:'A glimmer.',parts:[]};
const book={link:'class:14:Bard'};
const read={action:'read',inbox:true};
const add=(entries,version=0,shared=false)=>({action:'add',version,entries,shared});
const send=(view,row)=>({action:'propose',key:recordId(row),version:view.mine.version,confirm:view.inbox.context});
const decide=(view,action,proposal=view.inbox.entries[0]?.id)=>({
  action:['save','share'].includes(action)?'approve':action,proposal,confirm:view.inbox.context,
  ...(['save','share'].includes(action)?{shared:action==='share',version:(action==='share'?view.table:view.mine).version}:{})
});
const seat=(id='a',campaignId='one')=>({campaignId,id,role:'player',name:'Alice '+id});
const fixture=t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  const store={read:()=>({campaigns:[{id:'one',name:'East'},{id:'two',name:'West'}]}),shelves:openShelves(db)};
  const player=(command=read,member=seat())=>sheetLibrary(store,command,member);
  const dm=(command=read,campaignId='one')=>sheetLibrary(store,{...command,campaignId});
  return {player,dm,store};
};

test('Only one current saved entry can be proposed, and confirmation is scoped to the current campaign and seat',t=>{
  const {player,dm}=fixture(t);
  player(add([spell,brew,book,item]));
  const initial=player(),attempt=send(initial,spell);
  const second=seat('b'),elsewhere=seat('a','two');
  for(const other of [second,elsewhere]){
    player(add([spell]),other);
    assert.throws(()=>player(attempt,other),/preview/);
  }
  for(const bad of [{confirm:true},{confirm:undefined},{version:0},{key:'unknown'},{keys:[attempt.key]},
    {key:[attempt.key]},{entries:[item]},{shared:true},{owner:'other'},{campaignId:'one'},{name:'DM'},{proposal:'fake'}])
    assert.throws(()=>player({...attempt,...bad}));
  assert.throws(()=>dm(attempt),/player/);
  assert.equal(dm().inbox.entries.length,0);
  const view=player(attempt);
  assert.throws(()=>player(attempt),/already/);
  assert.deepEqual(view.inbox.entries.map(v=>v.entry),[spell]);
  const pending=dm();
  assert.equal(pending.inbox.entries[0].name,seat().name);
  assert.deepEqual(pending.inbox.entries.map(v=>v.entry),[spell]);
  assert.deepEqual(player(read,second).inbox.entries,[]);
  assert.deepEqual(dm(read,'two').inbox.entries,[]);
  assert.deepEqual(player({action:'read'}).inbox,undefined);
  assert.equal(dm().table.version,0);
  assert.deepEqual(dm().mine.entries,[]);
  const id=pending.inbox.entries[0].id;
  assert.throws(()=>player(decide(player(read,second),'withdraw',id),second),/no longer pending/);
  assert.throws(()=>dm(decide(dm(read,'two'),'share',id),'two'),/no longer pending/);
  for(const action of ['share','save','decline'])assert.throws(()=>player(decide(view,action)),/DM/);
  assert.throws(()=>dm(decide(pending,'withdraw')),/player/);
  const approve=decide(pending,'share');
  for(const bad of [{entries:[item]},{confirm:'wrong'},{shared:'yes'},{proposal:[]},{version:-1},{key:'other'}])
    assert.throws(()=>dm({...approve,...bad}));
  assert.deepEqual(dm(),pending);
  const edited={...spell,name:'A later private edit'};
  player({action:'replace',keys:[attempt.key],version:1,entries:[edited],shared:false});
  assert.throws(()=>player(attempt),/changed/);
  assert.deepEqual(dm().inbox.entries[0].entry,spell);
  assert.deepEqual(player(decide(view,'withdraw')).inbox.entries,[]);
  assert.throws(()=>dm(approve),/no longer pending/);
  assert.deepEqual(player().mine.entries,[brew,book,item,edited]);
  assert.deepEqual(dm().table.entries,[]);
});

test('DM approval rolls back on destination conflicts, full shelves or unavailable records and never overwrites an entry',t=>{
  const {player,dm,store}=fixture(t);
  player(add([brew,item,book]));
  player(send(player(),brew));
  const approve=decide(dm(),'save');
  dm(add([item]));
  assert.throws(()=>dm(approve),/destination changed/);
  assert.deepEqual(dm().inbox.entries.map(v=>v.entry),[brew]);
  const full=Array.from({length:5000},(_,i)=>({...item,name:'Tool '+i}));
  store.shelves.save(JSON.stringify(['host']),1,full);
  const saveFull=decide(dm(),'save');
  assert.throws(()=>dm(saveFull),/full/);
  assert.equal(dm().inbox.entries.length,1);
  dm(add([brew],0,true));
  assert.throws(()=>dm(decide(dm(),'share')),/already/);
  assert.equal(dm().table.version,1);
  assert.deepEqual(dm(decide(dm(),'decline')).inbox.entries,[]);
  const retired={link:'spell:14:Retired spell'};
  store.shelves.save(JSON.stringify(['seat','one','a']),1,[retired]);
  assert.throws(()=>player(send(player(),retired)),/available/);
  store.shelves.proposals.put('one',seat(),retired);
  assert.throws(()=>dm(decide(dm(),'share')),/unavailable/);
  assert.deepEqual(dm(decide(dm(),'decline')).inbox.entries,[]);
});

test('Proposals have seat, campaign and byte limits with capacity reclaimed by a decision',t=>{
  const {player,dm}=fixture(t);
  const entries=Array.from({length:9},(_,i)=>({...item,name:'Tool '+i}));
  for(let i=0;i<9;i++){
    const member=seat('s'+i);
    player(add(entries),member);
    const current=player(read,member);
    if(i===8){
      assert.throws(()=>player(send(current,entries[0]),member),/queue is full/);
      dm(decide(dm(),'decline'));
      player(send(current,entries[0]),member);
    }else{
      for(const row of entries.slice(0,8))player(send(current,row),member);
      assert.throws(()=>player(send(current,entries[8]),member),/eight/);
    }
  }
  assert.equal(dm().inbox.entries.length,64);
  const heavy=entries.slice(0,8).map(v=>({...v,meta:{kind:'item',description:'雪'.repeat(6000)}}));
  const capacity=Math.floor(1024*1024/Buffer.byteLength(JSON.stringify(heavy[0])));
  for(let i=0;i<8;i++){
    const member=seat('s'+i,'two');
    player(add(heavy),member);
    const current=player(read,member);
    for(let j=0;j<heavy.length;j++){
      if(i*8+j<capacity)player(send(current,heavy[j]),member);
      else assert.throws(()=>player(send(current,heavy[j]),member),/queue is full/);
    }
  }
  assert.equal(dm(read,'two').inbox.entries.length,capacity);
});

test('Real guest routes keep proposals off public polling and resolve competing DM approvals only once',async t=>{
  const room=await tableServer();t.after(room.close);await room.start();
  const alice=await room.joinSeat(await room.invite('Alice','a'));
  const bob=await room.joinSeat(await room.invite('Bob','b'));
  const dm=await room.joinSeat(await room.invite('Co-DM','','dm'));
  const spectator=await room.joinSeat(await room.invite('Watcher','','spectator'));
  const guest=(member,command=read)=>room.guest(route,command,member.cookie);
  const host=(command=read)=>room.send(room.base,route,{campaignId:room.campaignId,...command});
  const coDM=(command=read)=>guest(dm,{campaignId:room.campaignId,...command});
  const revision=room.store.revision();
  assert.equal((await guest(spectator)).status,403);
  assert.equal((await guest(alice,add([item,brew,book,spell]))).status,200);
  const aliceView=(await guest(alice)).data;
  assert.equal((await guest(alice,send(aliceView,item))).status,200);
  for(const response of [await guest(bob),await room.guest('/api/state',null,dm.cookie),await room.guest('/api/table',null,bob.cookie),
    await room.guest('/api/sheet/mine',null,alice.cookie)]){
    assert.equal(response.status,200);
    assert.doesNotMatch(response.raw,/Winter whistle|Evening star|Wind echo/);
  }
  const a=await host(),b=await coDM();
  for(const response of [a,b]){
    assert.doesNotMatch(response.raw,/Evening star|Wind echo/);
    assert.deepEqual(response.data.inbox.entries.map(v=>v.entry),[item]);
    assert(!response.raw.includes(alice.id));
  }
  const results=await Promise.all([host(decide(a.data,'save')),coDM(decide(b.data,'share'))]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const after=(await host()).data;
  assert.equal(after.inbox.entries.length,0);
  assert.deepEqual([...after.mine.entries,...after.table.entries],[item]);
  assert.deepEqual((await guest(bob)).data.table.entries,after.table.entries);
  assert.equal((await guest(bob,add([brew],after.table.version,true))).status,403);
  assert.equal((await guest(alice,send(aliceView,book))).status,200);
  assert.equal((await coDM(decide((await coDM()).data,'save'))).status,200);
  assert.deepEqual((await coDM()).data.mine.entries,[book]);
  assert.deepEqual((await host()).data.mine.entries,after.mine.entries);
  assert.equal((await guest(alice,send(aliceView,brew))).status,200);
  const publish=decide((await host()).data,'share');
  assert.equal((await host(publish)).status,200);
  assert.deepEqual((await guest(bob)).data.table.entries.at(-1),brew);
  assert.equal(room.store.revision(),revision);
  const stale=decide((await coDM()).data,'decline',publish.proposal);
  await room.manage('update',{id:dm.id,role:'spectator',characterId:''});
  assert.equal((await coDM(stale)).status,403);
  await room.manage('remove',{id:alice.id});
  assert.equal((await guest(alice)).status,401);
});

test('Pending rules survive restart and stay out of state, portable backup, campaign export and checkpoints',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-proposals-')),file=join(dir,'fixture.sqlite');
  let store=await openStore({file,seed:()=>createCampaign('First','World')});
  t.after(async()=>{store.close();await rm(dir,{recursive:true,force:true});});
  const campaignId=store.read().campaigns[0].id;
  const alice=cmd=>sheetLibrary(store,cmd,seat('a',campaignId));
  alice(add([item]));alice(send(alice(read),item));
  const checkpoint=store.checkpoints({action:'save',campaignId,revision:store.revision(),label:'Before'});
  const backup=JSON.parse(await readFile(join(dir,store.backup().file),'utf8'));
  const exported=JSON.parse([...store.exportCampaign(campaignId)].join(''));
  for(const snapshot of [backup,exported,store.read(),checkpoint])
    assert.doesNotMatch(JSON.stringify(snapshot),/Winter whistle|Alice a/);
  store.close();store=await openStore({file});
  assert.deepEqual(alice(read).inbox.entries[0].entry,item);
  assert.deepEqual(sheetLibrary(store,read,seat('replacement',campaignId)).inbox.entries,[]);
});
