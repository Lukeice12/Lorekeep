import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openStore} from '../lib/state.mjs';
import {openShelves,sheetLibrary} from '../lib/sheet-library.mjs';
import {createCampaign} from '../public/shared.mjs';
import {readLibraryFile,shelfEntry} from '../public/creator/library.mjs';
import {indexLibrary,searchLibrary} from '../public/creator/library-index.mjs';
import {recordId} from '../public/creator/library-records.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {blankDraft,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {mutant} from './hemocraft-fixture.mjs';
import {tableServer} from './table-fixture.mjs';

const index=indexLibrary(),known={link:'class:24:Wizard'},old={link:'spell:14:Retired spell'};
const feature=name=>({list:'features',name,max:1,meta:{kind:'action',description:'Reusable action.'}});
const homebrew={brew:'Feat',name:'Private light',source:'',min:1,description:'A test feat.',parts:[]};
const file=entries=>({format:'lorekeep.library.v1',entries});
const add=(shared,entries,version=0)=>({action:'add',version,shared,entries});
const remove=(shared,keys,version=1)=>({action:'remove',version,shared,keys});
const read={action:'read'};

test('Only real bookmark IDs can be saved, including every compatible printing, and a bad batch writes nothing',t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  const store={read:()=>({campaigns:[{id:'one'}]}),shelves:openShelves(db)};
  const host=cmd=>sheetLibrary(store,{campaignId:'one',...cmd});
  for(const shared of [false,true]){
    for(const invalid of [old,{link:'gear:https://example.invalid/'},{link:known.link,owner:'foreign'}])
      assert.throws(()=>host(add(shared,[known,invalid,homebrew])),/bookmark|individual/);
  }
  assert.deepEqual(host(read),{mine:{version:0,entries:[]},table:{version:0,entries:[]},canShare:true});
  const rows=[...index.keys()].map(link=>({link}));
  let version=0;
  for(let offset=0;offset<rows.length;offset+=5000){
    const batch=rows.slice(offset,offset+5000);
    const saved=host(add(false,batch,version)).mine;
    assert.deepEqual(saved.entries,batch);
    version=host(remove(false,batch.map(recordId),saved.version)).mine.version;
  }
});

test('Unsupported rows in a portable library leave valid rules intact and identify exactly what could not be restored',()=>{
  const raw=file([known,old,homebrew,null,{...feature('Invalid owner'),owner:'foreign'},
    {link:'https://example.invalid/'},feature('Last copy')]);
  const before=structuredClone(raw);
  const result=readLibraryFile(raw,index);
  assert.deepEqual(raw,before);
  assert.deepEqual(result.entries,[known,homebrew,feature('Last copy')]);
  assert.deepEqual(result.skipped.map(v=>v.row),[2,4,5,6]);
  assert.equal(result.skipped[0].name,old.link);
  assert.match(result.skipped[0].reason,/unavailable/i);
  assert.match(result.skipped[1].reason,/invalid/i);
  assert.deepEqual(readLibraryFile(file([old]),index).entries,[]);
  for(const invalid of [null,{},file(null),file([]),file(Array(5001).fill(known)),{...raw,format:'other'}])
    assert.throws(()=>readLibraryFile(invalid,index),/library file/);
});

test('Existing missing bookmarks and catalog copies stay visible, exportable and individually removable by their owner',t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  const store={read:()=>({campaigns:[{id:'one'}]}),shelves:openShelves(db)};
  const member={id:'a',campaignId:'one',role:'player'};
  const host=cmd=>sheetLibrary(store,{campaignId:'one',...cmd});
  const guest=cmd=>sheetLibrary(store,cmd,member);
  const absent={list:'inventory',name:'Lost tool',meta:{kind:'item',catalog:'24-retired-tool'}};
  const rows=[known,old,absent,homebrew];
  for(const scope of [['seat','one','a'],['table','one']])store.shelves.save(JSON.stringify(scope),0,rows);
  const initial=guest(read);
  for(const shelf of [initial.mine,initial.table]){
    const visible=shelf.entries.map(record=>shelfEntry(record,index));
    const unavailable=searchLibrary(visible,{kind:'Unavailable'});
    assert.deepEqual(unavailable.map(r=>r.id),[old.link,recordId(absent)]);
    assert(unavailable.every(r=>r.unavailable&&!r.value&&!r.brew&&!r.gear));
    assert.deepEqual(searchLibrary(visible,{q:'retired spell'}),[unavailable[0]]);
    assert.deepEqual(JSON.parse(JSON.stringify(file(shelf.entries))).entries,rows);
  }
  assert.throws(()=>guest(remove(true,[old.link])),/DM/);
  assert.deepEqual(guest(remove(false,[old.link])).mine.entries,[known,absent,homebrew]);
  assert.throws(()=>guest(remove(false,[recordId(absent)])),/changed/);
  assert.deepEqual(guest(remove(false,[recordId(absent)],2)).mine.entries,[known,homebrew]);
  assert.deepEqual(host(read).table.entries,rows);
  assert.deepEqual(host(remove(true,[old.link,recordId(absent)])).table.entries,[known,homebrew]);
});

test('Campaign backup, export, checkpoint restore and reopening preserve separate host, seat and table shelves',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-shelf-test-')),path=join(dir,'fixture.sqlite');
  let store=await openStore({file:path,seed:()=>createCampaign('First','World')});
  t.after(async()=>{store.close();await rm(dir,{recursive:true,force:true});});
  const state=store.read(),campaignId=state.campaigns[0].id;
  const second=createCampaign('Second','World');state.campaigns.push(second);store.write(state);
  const host=(command,id=campaignId)=>sheetLibrary(store,{campaignId:id,...command});
  const guest=(command,id=campaignId)=>sheetLibrary(store,command,{id:'same-seat',campaignId:id,role:'player'});
  const owner=feature('HOST ONLY'),seat=feature('SEAT ONLY'),table=feature('TABLE ONLY');
  host(add(false,[owner]));guest(add(false,[seat]));host(add(true,[table]));
  const checkpoint=store.checkpoints({action:'save',campaignId,revision:store.revision(),label:'Before'});
  const backup=JSON.parse(await readFile(join(dir,store.backup().file),'utf8'));
  const exported=JSON.parse([...store.exportCampaign(campaignId)].join(''));
  for(const snapshot of [backup,exported,store.read(),checkpoint])
    assert.doesNotMatch(JSON.stringify(snapshot),/HOST ONLY|SEAT ONLY|TABLE ONLY/);
  host(add(false,[homebrew],1));
  const changed=store.read();changed.campaigns[0].name='Changed';store.write(changed);
  store.checkpoints({action:'restore',campaignId,id:checkpoint.id,revision:store.revision()});
  assert.equal(store.read().campaigns[0].name,'First');
  store.write({campaigns:backup.campaigns,revision:store.revision()});
  store.close();store=await openStore({file:path});
  assert.deepEqual(host(read).mine.entries,[owner,homebrew]);
  assert.deepEqual(host(read,second.id).mine.entries,[owner,homebrew]);
  assert.deepEqual(guest(read).mine.entries,[seat]);
  assert.deepEqual(guest(read).table.entries,[table]);
  assert.deepEqual(guest(read,second.id).mine.entries,[]);
  assert.deepEqual(host(read,second.id).table.entries,[]);
});

test('Seat identity survives reassignment and reissue while revoked and replacement seats cannot inherit private rules',async t=>{
  const room=await tableServer();t.after(room.close);await room.start();
  const route='/api/sheet/library',as=(seat,cmd=read)=>room.guest(route,cmd,seat.cookie);
  const catalog=(seat,characterId)=>room.guest('/api/sheet/companions',{characterId},seat.cookie);
  const original=await room.joinSeat(await room.invite('Alice','a'));
  const id=original.id;
  assert.equal((await as(original,add(false,[homebrew]))).status,200);
  assert.equal((await room.manage('update',{id,role:'player',characterId:'b'})).status,200);
  assert.equal((await catalog(original,'a')).status,403);
  assert.equal((await catalog(original,'b')).status,200);
  assert.deepEqual((await as(original)).data.mine.entries,[homebrew]);
  assert.equal((await room.manage('update',{id,role:'spectator',characterId:''})).status,200);
  assert.equal((await as(original)).status,403);
  assert.equal((await catalog(original,'b')).status,403);
  assert.equal((await room.manage('update',{id,role:'player',characterId:'b'})).status,200);
  await room.manage('stop');await room.start();
  const token=(await room.manage('reissue',{id})).data.token;
  const remembered=await room.joinSeat({id,token});
  assert.deepEqual((await as(remembered)).data.mine.entries,[homebrew]);
  assert.equal((await room.manage('remove',{id})).status,200);
  assert.equal((await as(remembered)).status,401);
  const replacement=await room.joinSeat(await room.invite('Alice','b'));
  assert.notEqual(replacement.id,id);
  assert.deepEqual((await as(replacement)).data.mine.entries,[]);
});

test('A co-DM can edit the campaign but cannot change remembered seat ownership through a campaign write',async t=>{
  const room=await tableServer();t.after(room.close);await room.start();
  const dm=await room.joinSeat(await room.invite('Second DM','','dm'));
  const player=await room.joinSeat(await room.invite('Alice','a'));
  const route='/api/sheet/library';
  assert.equal((await room.guest(route,add(false,[homebrew]),player.cookie)).status,200);
  const state=(await room.guest('/api/state',null,dm.cookie)).data;
  assert.doesNotMatch(JSON.stringify(state),/Private light/);
  const write=payload=>room.guest('/api/state',payload,dm.cookie,'PUT');
  const original=state.campaigns[0].sharing.seats;
  const revision=room.store.revision();
  for(const change of [
    s=>{s.seats[0].name='Bob';},
    s=>{s.seats[0].characterId='b';},
    s=>{s.seats[0].role='spectator';s.seats[0].characterId='';},
    s=>{s.seats[0].id='other';},
    s=>{s.seats.push({...s.seats[0],id:'other',characterId:''});},
    s=>{delete s.seats;},
  ]){
    const modified=structuredClone(state);
    change(modified.campaigns[0].sharing);
    const result=await write(modified);
    assert.equal(result.status,403);
    assert.match(result.data.error,/host/);
    assert.equal(room.store.revision(),revision);
  }
  const edit=structuredClone(state);
  edit.campaigns[0].name='A second chapter';
  edit.campaigns[0].sharing.seats=original.map(row=>Object.fromEntries(Object.entries(row).reverse()));
  assert.equal((await write(edit)).status,200);
  assert.equal(room.store.read().campaigns[0].name,'A second chapter');
  assert.deepEqual(room.store.read().campaigns[0].sharing.seats,original);
  assert.equal((await room.guest('/api/checkpoints',{action:'restore',campaignId:room.campaignId},dm.cookie)).status,404);
  assert.equal((await room.manage('stop')).status,200);
  const restarted=await room.start();
  assert.deepEqual(restarted.members.map(m=>[m.id,m.name,m.characterId]),[[player.id,'Alice','a']]);
  const token=(await room.manage('reissue',{id:player.id})).data.token;
  const alice=await room.joinSeat({token});
  assert.deepEqual((await room.guest(route,read,alice.cookie)).data.mine.entries,[homebrew]);
});

test('Bulk guest edits cannot introduce protected companion or mutagen state and still accept real linked refreshes',async t=>{
  const room=await tableServer();t.after(room.close);await room.start();
  const player=await room.joinSeat(await room.invite('Alice','a'));
  const view=async()=>(await room.guest('/api/table',null,player.cookie)).data;
  const save=(current,fields)=>room.guest('/api/sheet',{
    version:current.version,sheet:{name:current.sheet.name,...fields}},player.cookie,'PUT');
  const first=await view(),revision=room.store.revision();
  const wild={name:'Test form',kind:'Wild Shape',species:'Lich',profileKey:'srd24-lich',hp:'42',maxHp:'55',active:'form',formMode:'beast'};
  const dose={prepared:['Celerity'],spent:[0],active:['Celerity'],suppressed:''};
  for(const details of [{mutagens:dose},{companions:[wild]},{companions:[{name:'Wolf',kind:'Wild Shape',active:'form'}]},
    {companions:[{name:'Wolf',formMode:'temporary'}]},{companions:[{name:'Visitor',profileKey:'srd24-lich'}]},
    {companions:[{name:'Imposter',ref:'local-introduced'}]}]){
    const result=await save(first,{details});
    assert.equal(result.status,403,result.raw);
    assert.equal(room.store.revision(),revision);
  }
  const state=room.store.read(),pc=state.campaigns[0].entries[0];
  const local={ref:'local-host',kind:'Other',name:'Advisor',species:'Lich',profileKey:'srd24-lich'};
  pc.details={companions:[local]};
  room.store.write(state);
  const companion={ref:'beyond-10',name:'Owl',species:'Owl',kind:'Familiar',maxHp:'7',hp:'6'};
  const refresh=async card=>{
    const current=await view();
    const {next}=mergeBeyond(current.sheet,{name:current.sheet.name,details:{companions:[card]}},'701');
    const {details,beyond,beyondSync}=next;
    const result=await save(current,{details,beyond,beyondSync});
    assert.equal(result.status,200,result.raw);
  };
  await refresh(companion);
  await refresh({...companion,hp:'4',name:'Scout'});
  const later=await view();
  assert.deepEqual(later.sheet.details.companions,[local,{...companion,hp:'4',name:'Scout'}]);
  const copies=[local,{...local,ref:'local-second'}];
  assert.equal((await save(later,{details:{companions:copies}})).status,403);
  assert.equal((await save(later,{details:{languages:'Dwarvish'}})).status,200);
  assert.deepEqual((await view()).sheet.details.companions,later.sheet.details.companions);
});

test('Guest sheet edits carry active effects without resetting, copying or changing them',async t=>{
  const room=await tableServer();t.after(room.close);
  const state=room.store.read(),pc=state.campaigns[0].entries[0];
  Object.assign(pc,mutant());
  room.store.write(state);await room.start();
  const player=await room.joinSeat(await room.invite('Alice','a'));
  const view=async()=>(await room.guest('/api/table',null,player.cookie)).data;
  const save=(current,details)=>room.guest('/api/sheet',{
    version:current.version,sheet:{name:current.sheet.name,details}},player.cookie,'PUT');
  const action={action:'mutagen',op:'consume',row:0};
  const result=await room.guest('/api/sheet/play',{characterId:'a',...action,
    expected:sheetExpected((await view()).sheet,action,null)},player.cookie);
  assert.equal(result.status,200,result.raw);
  const live=await view(),details=live.sheet.details;
  assert.deepEqual(details.mutagens.active,['Celerity']);
  const changed={...details.mutagens,active:['Potency']};
  assert.equal((await save(live,{...details,mutagens:changed})).status,403);
  assert.equal((await save(live,{...details,languages:'Sylvan'})).status,200);
  const {mutagens,...without}=details;
  assert.equal((await save(await view(),without)).status,200);
  assert.deepEqual((await view()).sheet.details.mutagens,mutagens);
});

test('Bulk editing an active Druid retains the managed form until the player dismisses it',async t=>{
  const room=await tableServer();t.after(room.close);
  const state=room.store.read(),pc=state.campaigns[0].entries[0],draft=blankDraft();
  draft.name='Test Druid';addClass(draft,'Druid',6).subclass='Circle of the Moon';suggest(draft);
  Object.assign(pc,projectBuild(draft));pc.resources={hp:pc.maxHp};
  room.store.write(state);await room.start();
  const player=await room.joinSeat(await room.invite('Alice','a'));
  const view=async()=>(await room.guest('/api/table',null,player.cookie)).data;
  const play=async command=>{
    const action={action:'companion',row:0,...command};
    const result=await room.guest('/api/sheet/play',{characterId:'a',...action,
      expected:sheetExpected((await view()).sheet,action,null)},player.cookie);
    assert.equal(result.status,200,result.raw);
  };
  await play({op:'save',row:-1,value:{kind:'Wild Shape',name:'Wolf',species:'Wolf',profileKey:'srd24-wolf'}});
  await play({op:'assume'});
  const current=await view(),{name,details}=current.sheet,[form]=details.companions;
  const save=companions=>room.guest('/api/sheet',{version:current.version,sheet:{name,
    details:{...details,companions}}},player.cookie,'PUT');
  assert.equal(form.active,'form');
  assert.equal((await save([])).status,409);
  assert.equal((await save([{...form,hp:'900'}])).status,403);
  assert.equal((await save([{...form,notes:'New note'}])).status,200);
  assert.equal((await view()).sheet.details.companions[0].active,'form');
  await play({op:'dismiss'});
  assert.equal((await view()).sheet.details.companions[0].active,undefined);
});
