import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { redecorateSaved } from '../lib/steam-redecorate.mjs';
import { siteFor, playableMap } from '../public/embersea.mjs';
import { openStore } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { buildSteamMap, steamCampaign } from '../public/steam-atlas.mjs';
import { landing } from '../public/interiors/construction.mjs';
import { connectMaps } from '../public/interiors/workshop.mjs';
import { prop, token } from '../public/interiors/model.mjs';
import { decorPacks } from '../public/interiors/decor-packs.mjs';

const opened = ['kana','sky-tower','leinum','zenopolitan','great-scar','graindonedain','holy-city','purlpurn'];
const artwork = new Set(decorPacks.flat().map(a=>a.id));
const entry = (c,slug) => c.entries.find(e=>e.atlasKey==='steam-'+slug);
const oldMap = (c,slug,key='steam-'+slug) => buildSteamMap(slug,entry(c,slug),key,{decorate:false});
const ids = rows => rows.map(o=>o.id);
const list = (db,campaignId) => db.checkpoints({action:'list',campaignId}).checkpoints;

function temporaryStore(t) {
  const dir = mkdtempSync(join(tmpdir(),'lorekeep-steam-upgrade-'));
  const file = join(dir,'test.sqlite');
  let db;
  function close() { db?.close(); db=undefined; }
  t.after(()=>{ close(); rmSync(dir,{recursive:true,force:true}); });
  return {
    async open(refreshSteam=false,seed) {
      close();
      db=await openStore({file,seed,refreshSteam});
      return db;
    },
    sql(statement) {
      close();
      const connection = new DatabaseSync(file);
      try { connection.exec(statement); }
      finally { connection.close(); }
    },
  };
}

function passage(plan,slug) {
  const f = plan.floors.find(f=>f.objects.some(o=>o.steamLink===slug));
  return {bid:plan.id,fid:f.id,anchorId:f.objects.find(o=>o.steamLink===slug).id};
}

function playedCampaign() {
  const c = steamCampaign();
  c.interiors=opened.map(slug=>oldMap(c,slug));
  const [kana,tower]=c.interiors;
  connectMaps(c,passage(kana,'sky-tower'),passage(tower,'kana'),true);
  c.interiors.push(oldMap(c,'kana','winter-sill'));
  c.notes='The party has already collected the toll.';
  c.night=true;
  entry(c,'kana').secret='A spare key is hidden under the stove.';
  c.entries.push({id:'hero',type:'character',name:'Scout',visible:true,notes:'',secret:'',summary:'',tags:[]});
  c.combat={round:4,turn:0,combatants:[
    {id:'enemy',name:'Guard',hp:5,maxHp:12,ac:13,initiative:15,conditions:['Prone']},
  ]};
  const room=kana.floors[1];
  const [exit,internal]=room.objects.filter(o=>o.kind==='door');
  exit.doorState='open';
  internal.doorState='locked';
  internal.note='Only the duty officer has a key.';
  room.objects.push({...token('hero',128.5,172.5),lightRadius:3,
    request:{action:'door',doorId:internal.id,state:'open',fromX:128.5,fromY:172.5}});
  Object.assign(room.exploration,{radius:6,movement:'dm',reveal:[[172,126,129]],cover:[[173,125,127]],
    memory:[{viewer:null,tiles:[[166,123,128,1]]}]});
  return c;
}

test('one checkpoint upgrades the opened Steam atlas and keeps play state and reciprocal passages intact',async t=>{
  const store=temporaryStore(t);
  let db=await store.open(false,playedCampaign);
  const state=db.read();
  // Same template in another world, with no Steam location.
  const other=createCampaign('Local game','Port');
  const custom=oldMap(state.campaigns[0],'kana','winter-sill');
  delete custom.locationId;
  other.interiors=[custom];
  state.campaigns.push(other);
  db.write(state);
  const before=db.read(), [original]=before.campaigns;
  assert(original.interiors.every(p=>!p.steamDecor));
  db=await store.open(true);
  const after=db.read(), [upgraded]=after.campaigns;
  assert.equal(after.revision,before.revision+1);
  assert.deepEqual(after.campaigns[1],before.campaigns[1]);
  assert.deepEqual(list(db,other.id),[]);
  assert.deepEqual({...upgraded,interiors:[]},{...original,interiors:[]});
  assert.deepEqual(ids(upgraded.interiors),ids(original.interiors));
  let gates=0;
  for (const [i,plan] of upgraded.interiors.entries()) {
    const old=original.interiors[i];
    assert.equal(plan.steamDecor,1,old.name);
    assert.deepEqual(ids(plan.floors),ids(old.floors),old.name);
    assert.equal(plan.locationId,old.locationId);
    assert.equal(plan.atlasTemplate,old.atlasTemplate);
    for (const [j,f] of plan.floors.entries()) {
      const was=old.floors[j], label=old.name+' / '+was.name;
      assert.deepEqual(ids(f.objects.slice(0,was.objects.length)),ids(was.objects),label);
      assert.deepEqual(f.exploration,was.exploration,label+' exploration');
      assert(f.objects.filter(o=>artwork.has(o.asset)).length>=3,label+' new artwork');
      assert(f.objects.some(o=>o.light?.radius),label+' lights');
      for (const [k,piece] of was.objects.entries()) {
        const next=f.objects[k];
        if (piece.kind==='token') assert.deepEqual(next,piece,label);
        for (const key of ['toFloor','steamLink','destination','doorState','interaction','note'])
          assert.deepEqual(next[key],piece[key],label+' '+key);
        if (piece.destination) {
          const linked=landing(upgraded,next);
          assert.equal(linked?.anchor.destination?.anchorId,piece.id,label+' return passage');
          gates++;
        }
      }
    }
  }
  assert.equal(gates,2);
  const backups=list(db,original.id);
  assert.equal(backups.length,1);
  assert.equal(backups[0].label,'Before Age of Steam redecoration');
  assert.equal(backups[0].revision,before.revision);
  assert.equal(backups[0].details.maps,original.interiors.length);
  db=await store.open(true);
  assert.deepEqual(db.read(),after);
  assert.deepEqual(list(db,original.id),backups);
  db.checkpoints({action:'restore',campaignId:original.id,id:backups[0].id,revision:after.revision});
  const restored=db.read(), saved=list(db,original.id);
  assert.deepEqual(restored.campaigns,before.campaigns);
  assert.equal(saved.length,2);
  db=await store.open(true);
  assert.deepEqual(db.read(),restored);
  assert.deepEqual(list(db,original.id),saved);
});

test('a renamed market preserves moved, edited, added and deleted furniture',async t=>{
  const store=temporaryStore(t);
  const c=steamCampaign();
  const exchange=oldMap(c,'kana','seven-seals');
  c.interiors=[exchange,oldMap(c,'great-scar')];
  exchange.name='Old Customs House';
  const floor=exchange.floors[0], objects=floor.objects;
  floor.name='Hall of bonds';
  floor.motion=false;
  floor.dark=true;
  const [removed,stall]=objects.filter(o=>o.asset==='market-stall');
  objects.splice(objects.indexOf(removed),1);
  stall.x+=1.25;
  stall.angle=45;
  stall.name='Private broker';
  const lamp=objects.find(o=>o.asset==='candle');
  Object.assign(lamp,{unlit:true,light:{radius:12,color:'#ee8fac',flicker:7}});
  const letter={...prop('book',21,10),name:'Red ledger',note:'Paid in full',hidden:true,
    interaction:{kind:'read',approval:true,title:'Receipts',text:'Four consignments due.'}};
  objects.splice(5,0,letter);
  const before=(await store.open(false,()=>c)).read().campaigns[0].interiors[0];
  const db=await store.open(true);
  const [after,scar]=db.read().campaigns[0].interiors, room=after.floors[0];
  assert.equal(scar.steamDecor,1);
  assert.equal(after.name,exchange.name);
  assert.equal(room.name,floor.name);
  assert.equal(room.motion,false);
  assert.equal(room.dark,true);
  assert.deepEqual(ids(room.objects.slice(0,objects.length)),ids(objects));
  for (const o of [stall,lamp,letter])
    assert.deepEqual(room.objects.find(p=>p.id===o.id),before.floors[0].objects.find(p=>p.id===o.id));
  assert(!room.objects.some(o=>o.id===removed.id || o.x===removed.x && o.y===removed.y));
});

test('an aborted write rolls back the Steam checkpoint and can be retried',async t=>{
  const store=temporaryStore(t);
  const c=steamCampaign();
  c.interiors=[oldMap(c,'great-scar')];
  const before=(await store.open(false,()=>c)).read();
  store.sql("CREATE TRIGGER refuse_update BEFORE UPDATE ON library BEGIN SELECT RAISE(ABORT,'simulated write failure'); END");
  const unchanged=await store.open(true);
  assert.deepEqual(unchanged.read(),before);
  assert.deepEqual(list(unchanged,c.id),[]);
  store.sql('DROP TRIGGER refuse_update');
  const db=await store.open(true);
  assert.equal(db.read().campaigns[0].interiors[0].steamDecor,1);
  assert.equal(list(db,c.id).length,1);
});

// JSON on disk normalizes -0 rotations to 0. Check the real serialization
// boundary, including the first updater's partial layouts and recovery.
const disk=value=>JSON.parse(JSON.stringify(value));
function atlasArchive(){
  const c=steamCampaign();
  c.interiors=[];
  for(const e of c.entries.filter(e=>e.atlasKey?.startsWith('steam-'))){
    for(const {key} of siteFor(e).maps)c.interiors.push(buildSteamMap(e.atlasKey.slice(6),e,key,{decorate:false}));
  }
  return c;
}
function asFirstUpgrade(archive){
  const skipped=archive.interiors.flatMap(p=>p.floors.flatMap(f=>f.objects.filter(o=>Object.is(o.angle,-0)).map(o=>o.id)));
  const c=disk(archive);
  // 0.1.15 protected these pieces as if they were hand-edited. Reproduce
  // those protected positions without shipping the old equality bug.
  const mechanisms=c.mechanisms;
  c.mechanisms=skipped;
  assert(redecorateSaved(c));
  if(mechanisms===undefined)delete c.mechanisms;
  else c.mechanisms=mechanisms;
  return c;
}
const oldMarker="INSERT INTO host_preferences VALUES ('age-of-steam-decor-v1',1)";
const objectCount=c=>c.interiors.reduce((n,p)=>p.floors.reduce((m,f)=>m+f.objects.length,n),0);
const appearance=({id,toFloor,...o})=>o;

for(const repair of [false,true])test('all 646 floors from '+(repair?'the initial 0.1.15 upgrade':'0.1.14')+' match fresh stock through SQLite',async t=>{
  const storage=temporaryStore(t);
  const c=repair?asFirstUpgrade(atlasArchive()):atlasArchive();
  assert.equal(objectCount(c),repair?53479:48031);
  const before=(await storage.open(false,()=>c)).read();
  if(repair)storage.sql(oldMarker);
  const db=await storage.open(true);
  const state=db.read(),saved=state.campaigns[0];
  assert.equal(state.revision,before.revision+1);
  assert.equal(saved.interiors.length,152);
  assert.equal(objectCount(saved),53494);
  let floors=0;
  for(const [i,p] of saved.interiors.entries()){
    const original=before.campaigns[0].interiors[i];
    const e=saved.entries.find(e=>e.id===p.locationId);
    const stock=disk(playableMap({},e,p.atlasTemplate));
    assert.equal(p.id,original.id);
    for(const [j,f] of p.floors.entries()){
      const prior=original.floors[j],pieces=new Map(f.objects.map(o=>[o.id,o]));
      assert.equal(f.id,prior.id);
      for(const o of prior.objects){
        assert(pieces.has(o.id),f.name);
        assert.equal(pieces.get(o.id).toFloor,o.toFloor);
      }
      assert.deepEqual(f.objects.map(appearance),stock.floors[j].objects.map(appearance),p.name+' / '+f.name);
      floors++;
    }
  }
  assert.equal(floors,646);
  const backups=list(db,saved.id);
  assert.equal(backups.length,1);
  assert.equal(backups[0].label,repair?'Before Age of Steam furniture correction':'Before Age of Steam redecoration');
  db.checkpoints({action:'restore',campaignId:saved.id,id:backups[0].id,revision:state.revision});
  const restored=(await storage.open(true)).read();
  assert.equal(hashState(restored.campaigns),hashState(before.campaigns));
});
function hashState(data){return createHash('sha256').update(JSON.stringify(data)).digest('hex');}

test('the 0.1.15 correction leaves a changed room and a restored map untouched',async t=>{
  const storage=temporaryStore(t);
  const archive=steamCampaign();
  archive.interiors=[oldMap(archive,'kana')];
  const c=asFirstUpgrade(archive);
  const room=c.interiors[0].floors.find(f=>f.name==='Cloud Baths');
  const bath=room.objects.find(o=>o.asset==='pearl-bath');
  assert(bath);
  bath.x+=.5;
  bath.name='A copper bath with a brass tap';
  const restored=oldMap(c,'graindonedain');
  c.interiors.push(restored);
  const before=(await storage.open(false,()=>c)).read().campaigns[0];
  storage.sql(oldMarker);
  const current=(await storage.open(true)).read().campaigns[0];
  assert.deepEqual(current.interiors[1],before.interiors[1]);
  assert.deepEqual(current.interiors[0].floors.find(f=>f.id===room.id),disk(room));
  const next=current.interiors[0].floors.find(f=>f.name==='Freight Office');
  assert.deepEqual(next.objects.map(appearance),disk(playableMap({},entry(c,'kana'),'steam-kana')).floors.find(f=>f.name==='Freight Office').objects.map(appearance));
});

test('fresh Steam maps need no upgrade or checkpoint',async t=>{
  const store=temporaryStore(t);
  const db=await store.open(true,()=>steamCampaign());
  const state=db.read(), [c]=state.campaigns;
  assert(c.interiors.every(p=>p.steamDecor===1));
  assert.equal(state.revision,1);
  assert.deepEqual(list(db,c.id),[]);
  assert.deepEqual((await store.open(true)).read(),state);
});
