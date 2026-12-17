import test from 'node:test';
import assert from 'node:assert/strict';
import { tableServer, seedTable } from './table-fixture.mjs';
import { callTool, tools } from '../lib/tools.mjs';
import { validateLibrary } from '../lib/state.mjs';
import { directPrompt, studioProposal } from '../public/assistant.mjs';
import { studioReads as read, studioWrites as write } from '../public/studio-tools.mjs';
import { shape } from '../public/interiors/model.mjs';
import { addMemory, setClock, saveSchedule } from '../public/world-clock.mjs';
import { publicEntryId } from '../public/table-share.mjs';

const floor={planId:'inn',floorId:'loft'};
const row=(id,type,extra={})=>({id,name:id,type,summary:'',notes:'',secret:'',tags:[],visible:false,...extra});
async function open(t) {
  const app=await tableServer();
  t.after(()=>app.close());
  const {store,campaignId}=app;
  const invoke=(name,args={})=>callTool(store,name,{campaignId,...args});
  const edit=(name,args={})=>invoke(name,{revision:store.revision(),...args});
  return {...app,invoke,edit};
}

test('DM-only tools reject players, and safe MCP and assistant contexts project aliases before searching',async t=>{
  const {store,invoke}=await open(t), c=store.read().campaigns[0];
  const npc=c.entries.find(e=>e.type==='npc');
  const args={audience:'players'}, alias=publicEntryId(npc);
  for(const name of Object.keys(read)) assert.throws(()=>invoke(name,args),/audience/);
  const hits=invoke('search_entries',{...args,query:'Masked'});
  assert.equal(hits.entries[0].id,alias);
  assert.equal(invoke('get_entry',{...args,entryId:alias}).entry.name,'Masked guest');
  assert.throws(()=>invoke('get_entry',{...args,entryId:npc.id}),/not found/);
  assert.equal(invoke('search_entries',{...args,query:'Secret Ruler'}).total,0);
  assert.equal(invoke('search_entries',{...args,query:'Go to town'}).total,1);
  const text=JSON.stringify(invoke('campaign_context',args))+
    directPrompt(c,{safe:true,question:'Recap'})+directPrompt(c,{safe:true,focus:npc.id,question:'Who is this?'});
  assert.match(text,/Masked guest/);assert.match(text,/Go to town/);
  assert.doesNotMatch(text,/Secret Ruler|secret-ruler|Secret description|Private ending|GM ONLY|PRIVATE LORE/);
  for (const [name,args] of Object.entries({
    furnish_building:{purpose:'home',wealth:'lavish'},
    extend_dungeon:{name:'Below'},apply_consequences:{delta:-30},
    generate_loot:{theme:'wild',difficulty:'hard'},record_promise:{name:'A favour',body:'A task',kind:'Promise'},
  })) {
    const proposal=studioProposal(JSON.stringify({...args,action:name,planId:'bogus',floorId:'tamper',visible:true,entryId:'secret'}));
    assert.deepEqual(proposal,{...args,action:name,reason:'',...(name==='generate_loot'?{name:''}:{})});
  }
  assert.equal(studioProposal('{"action":"apply_preview","previewId":"forged"}'),null);
  assert.equal(studioProposal('{"action":"furnish_building","purpose":"__proto__"}'),null);
});

test('All MCP changes can be staged. Previews never write, do not cross stores and expire after a revision change',async t=>{
  const {store,campaignId,edit}=await open(t);
  const other=await open(t);
  const initial=store.read(), first=edit('generate_loot',{difficulty:'hard'});
  assert.equal(first.preview,true);
  assert(first.items.length>=4);
  assert.deepEqual(store.read(),initial);
  assert.equal(store.checkpoints({action:'list',campaignId}).checkpoints.length,0);
  assert.throws(()=>other.edit('apply_preview',{previewId:first.previewId}),/unavailable/);
  const second=edit('create_entry',{preview:true,entry:{type:'lore',name:'Review only'}});
  assert.equal(second.preview,true);
  assert.equal(second.revision,initial.revision);
  assert.equal(store.revision(),initial.revision);
  const result=edit('apply_preview',{previewId:first.previewId});
  const saved=store.read().campaigns[0].economy.accounts.at(-1);
  assert.equal(result.accountId,first.accountId);assert.equal(saved.id,first.accountId);
  assert.deepEqual(saved.items.map(i=>i.id),first.items.map(i=>i.id));
  assert.equal(saved.open,false);
  assert.throws(()=>edit('apply_preview',{previewId:first.previewId}),/unavailable/);
  assert.throws(()=>edit('apply_preview',{previewId:second.previewId}),/unavailable/);
  const checkpoints=store.checkpoints({action:'list',campaignId}).checkpoints;
  assert.equal(checkpoints.length,1);assert.equal(checkpoints[0].id,result.checkpointId);
  store.checkpoints({action:'restore',campaignId,revision:result.revision,id:result.checkpointId});
  assert.deepEqual(store.read().campaigns,initial.campaigns);
  const direct=edit('save_session',{name:'Legacy caller'});
  assert(direct.checkpointId);
  assert.equal(store.read().campaigns[0].entries.at(-1).preview,undefined);
  assert(tools.filter(s=>!s.annotations.readOnlyHint && !Object.hasOwn(write,s.name) && s.name!=='apply_preview')
    .every(s=>s.inputSchema.properties.preview?.type==='boolean'));
});

test('Continuity checks, historian and NPC rehearsal cite records, memories and linked unfulfilled promises',()=>{
  const c=seedTable(), npc=c.entries.find(e=>e.type==='npc');
  Object.assign(npc,{tags:['dead','timid'],role:'Keeper'});
  c.entries.push(row('hall-site','location',{name:'South Hall',icon:'town'}),
    row('played','session',{name:'Broken bonds',date:'2026-03-20',status:'Played',notes:'The party promised to return the amber locket.'}),
    row('old','session',{date:'2026-03-10',status:'Planned'}));
  c.entries.find(e=>e.id==='q').status='Completed';
  c.links.push({id:'broken',from:'hall-site',to:'missing',label:'Missing'});
  const tracked=write.record_promise(c,{name:'Fulfil the oath',body:'Return the amber locket.',entryId:npc.id});
  saveSchedule(c,npc.id,'',[{time:0,activity:'Work the gate',locationId:'hall-site'}]);
  addMemory(c,npc.id,'They saved my sister.',40);
  const baseline=structuredClone(c);
  const scan=read.inspect_continuity(c);
  assert.deepEqual([...new Set(scan.issues.map(r=>r.code))].sort(),['contradiction','link','outdated']);
  assert(scan.threads.some(t=>t.kind==='Promise' && t.entryId===tracked.entryId));
  assert(scan.threads.some(t=>t.kind==='Possible commitment' && t.entryId==='played'));
  const history=read.campaign_history(c,{query:'amber locket'});
  assert.equal(history.total,2);assert.equal(history.records[0].source,'Broken bonds');
  const prep=read.prepare_session(c,{locationId:'hall-site',entryId:npc.id,minutes:120});
  assert.equal(prep.contacts[0].name,npc.name);
  assert.equal(prep.scenes.reduce((n,r)=>n+r.minutes,0),120);
  assert.equal(prep.targets[0].entryId,tracked.entryId);
  const talk=read.improvise_npc(c,{npcId:npc.id});
  assert.match(talk.line,/saved my sister/);assert.equal(talk.voice,'hesitant');assert.equal(talk.attitude,'Friendly');
  assert.equal(talk.place,'South Hall');
  assert.deepEqual(c,baseline);
});

test('Terrain, world hour, party condition, directional ties and political shifts affect projections',()=>{
  const c=seedTable();
  c.entries.push(row('cliffs','location',{name:'Ashen Cave',icon:'cave'}));
  const args={locationId:'cliffs'};
  const day=read.suggest_scene_encounter(c,args);assert.equal(day.terrain,'crypt');
  setClock(c,22*60);
  const night=read.suggest_scene_encounter(c,{...args,reserves:40});
  assert.notDeepEqual(day.picks,night.picks);
  assert(day.budget>night.budget);assert.equal(night.clock.phase,'Night');
  c.kingdoms=['blue','red','green'].map((id,i)=>({id,name:id,sites:[],capital:'',
    relations:i===0?[{id:'red',status:'At war'},{id:'green',status:'Trading'}]:[]}));
  const params={groupKey:'kingdom/main/blue',delta:60,reason:'Returned the crown'};
  const before=structuredClone(c);
  const projection=read.simulate_politics(c,params);
  assert.deepEqual(c,before);
  assert.deepEqual(projection.effects.map(g=>g.after),[60,-30,15]);
  assert.equal(projection.effects[0].price,.8);
  assert.deepEqual(write.apply_consequences(c,params),projection);
  assert.equal(c.world.standings.length,3);
  assert.throws(()=>read.simulate_politics(c,{...params,delta:0}),/nonzero/);
});

test('Map inspection catches unreachable rooms, stranded doors and out-of-bounds objects without mutating geometry',()=>{
  const c=seedTable(), f=c.interiors[0].floors[1];
  f.objects=[shape('room',8,8,8,8,0,{style:'stone'}),shape('door',1,5,1.5,.4),
    shape('wall',2,14,8,.35)];
  const before=structuredClone(c);
  const r=read.inspect_map_connectivity(c,floor);
  assert.deepEqual(new Set(r.issues.map(i=>i.code)),new Set(['inaccessible','orphan-door','bounds']));
  assert.deepEqual(c,before);
  f.objects[1].x=8;f.objects[1].y=12;
  assert.deepEqual(read.inspect_map_connectivity(c,floor).issues.map(i=>i.code),['bounds']);
});

test('Dungeon extension keeps old rooms and IDs. Furnishing respects occupied rooms and has a reviewable exact layout',async t=>{
  const {edit,store,invoke}=await open(t);
  const state=store.read(), plan=state.campaigns[0].interiors[0], original=plan.floors[1];
  original.objects=[shape('room',10,8,13,12,0,{style:'marble',name:'Antechamber'}),shape('door',10,14,1.8,.4)];
  store.write(state);
  const view=edit('extend_dungeon',{...floor,name:'Below'});
  assert.equal(store.read().campaigns[0].interiors[0].floors.length,2);
  assert.equal(view.style,'marble');
  edit('apply_preview',{previewId:view.previewId});
  const updated=store.read().campaigns[0].interiors[0];
  assert.deepEqual(updated.floors[1].objects.slice(0,2),original.objects);
  const passage=updated.floors[1].objects.at(-1);
  assert(passage.hidden);assert.equal(passage.toFloor,view.floorId);
  assert(updated.floors.at(-1).objects.some(o=>o.toFloor==='loft'));
  assert.equal(updated.floors.at(-1).exploration.mode,'manual');
  assert.equal(invoke('inspect_map_connectivity',{...floor,floorId:view.floorId}).total,0);
  const furniture=edit('furnish_building',{...floor,wealth:'lavish',purpose:'study'});
  assert(furniture.added.length>3);
  edit('apply_preview',{previewId:furniture.previewId});
  const c=store.read().campaigns[0];
  assert.deepEqual(c.interiors[0].floors[1].objects.slice(3).map(o=>o.id),furniture.added.map(o=>o.id));
  assert.throws(()=>write.furnish_building(c,{...floor,wealth:'modest',purpose:'study'}),/empty space/);
  validateLibrary([c]);
});

test('Private Studio modules and private catalogues stay unavailable on player sessions',async t=>{
  const {start,invite,joinSeat,guest}=await open(t);
  await start();
  const seat=await joinSeat(await invite('Guest','a'));
  for(const name of ['studio','studio-map','studio-tools','bestiary-variants','legacy-state','session-run','mechanisms','simulation']) {
    assert.equal((await guest('/'+name+'.mjs',null,seat.cookie)).status,403);
  }
  assert.equal((await guest('/legacy-cards.mjs',null,seat.cookie)).status,200);
});
