import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, validateLibrary } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { makePlan, shape, token } from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { makeDistrict } from '../public/interiors/district-plans.mjs';
import { districtsOf, isTown, directions, bearings, neighbour, attachDistricts, detachDistrict, travelDistrict } from '../public/interiors/districts.mjs';
import { isRoofPiece, onPiece } from '../public/interiors/construction.mjs';
import { exploreFixture } from './explore-fixture.mjs';

const preset=(dir,kind)=>({dir,kind,plan:makeDistrict(kind,{seed:'festival'})});
const blank=name=>makePlan('blank',name,52,40,'',false).plan;
const views=p=>p.floors[0].objects.filter(o=>o.kind==='token');

test('An old street map can grow more than one ring and close a loop, in either direction',()=>{
  const centre=makePlan('crownmere','Capital',80,60,'',false).plan;
  delete centre.townStreet;
  assert(isTown(centre));
  const old=structuredClone(centre), c={entries:[],interiors:[centre]};
  const types=['market','commercial','docks','residential'];
  const ring=attachDistricts(c,centre.id,directions.map((dir,i)=>preset(dir,types[i])));
  assert.deepEqual(centre.floors,old.floors);
  directions.forEach((dir,i)=>{
    const target=neighbour(c,centre,dir);
    assert.equal(target,ring[i]);
    assert.equal(neighbour(c,target,bearings[dir].back),centre);
    assert.equal(target.district.kind,types[i]);
    assert(target.floors.every(f=>f.exploration.mode==='party'&&f.exploration.remember));
  });
  const [north,east]=ring;
  const [corner,next]=attachDistricts(c,north.id,[preset('east','arcane'),preset('north','temple')]);
  assert.equal(neighbour(c,east,'north'),corner);
  assert.equal(neighbour(c,corner,'west'),north);
  assert.equal(next.district.y,-2);
  assert.equal(districtsOf(c,corner).length,7);
  const oldCorner=JSON.stringify(corner.floors);
  assert.throws(()=>attachDistricts(c,east.id,[preset('north','slums')]),/already/);
  detachDistrict(c,corner.id);
  assert.equal(neighbour(c,north,'east'),undefined);
  assert.equal(neighbour(c,east,'north'),undefined);
  assert.equal(districtsOf(c,corner).length,1);
  attachDistricts(c,east.id,[{dir:'north',existingId:corner.id}]);
  assert.equal(neighbour(c,north,'east'),corner);
  assert.equal(JSON.stringify(corner.floors),oldCorner);
  checkInteriors(c);
});

test('A complete city creates all twelve two-way streets without diagonal shortcuts or disconnected corners',()=>{
  const centre=blank('Capital'), c={entries:[],interiors:[centre]};
  const places=['northwest','north','northeast','east','southeast','south','southwest','west']
    .map(dir=>({dir,kind:'custom',plan:blank(dir)}));
  assert.throws(()=>attachDistricts(c,centre.id,[places[0]]),/connecting street/);
  assert(!centre.district && !places[0].plan.district);
  attachDistricts(c,centre.id,places);
  let roads=0;
  for(const plan of c.interiors)for(const d of directions){
    const adjacent=neighbour(c,plan,d);
    if(!adjacent)continue;
    assert.equal(neighbour(c,adjacent,bearings[d].back),plan);
    roads++;
  }
  assert.equal(roads,24);
  assert.throws(()=>travelDistrict(c,centre.id,'northwest',places[0].plan.id),/connecting street/);
  checkInteriors(c);
});

test('Batch changes reject stale or duplicate routes before editing, with independent saved maps retained',()=>{
  const {c,plan}=exploreFixture(), annex=blank('My gardens'), old=structuredClone(plan);
  c.interiors.push(annex);
  const link={dir:'south',existingId:annex.id};
  const linkNorth={...link,dir:'north'};
  for(const rows of [[],[link,link],[link,linkNorth],[link,{dir:'north',existingId:plan.id}],
    [link,{dir:'north',existingId:'missing'}],[{...link,dir:'toString'}]]) {
    assert.throws(()=>attachDistricts(c,plan.id,rows));
    assert(!annex.district&&!plan.district);
  }
  const f=annex.floors[0];
  f.exploration={mode:'manual',radius:7,movement:'dm',reveal:[[1,2,4]]};
  const saved=structuredClone(annex);
  attachDistricts(c,plan.id,[link]);
  assert.deepEqual(f,saved.floors[0]);
  assert.throws(()=>attachDistricts(c,annex.id,[{dir:'west',existingId:plan.id}]));
  const tampered=structuredClone(c);
  const [a,b]=tampered.interiors;
  b.district={...a.district};
  assert.throws(()=>checkInteriors(tampered),/district overlap/);
  for(const x of [1.1,null,100001,'2']){
    b.district.x=x;
    assert.throws(()=>checkInteriors(tampered),/district coordinates/);
  }
  detachDistrict(c,plan.id);
  assert.deepEqual(annex,saved);
  assert.deepEqual(plan,old);
});

test('Moving a selected character respects sight, leaves NPCs behind and keeps other districts private',()=>{
  const {c,plan,floor,entries}=exploreFixture();
  plan.locationId='port';
  entries.push({type:'location',id:'port',name:'Port'});
  floor.exploration={mode:'individual',movement:'ask',radius:6,nightSight:true,remember:true,
    reveal:[[2,1,6]],cover:[[3,3,6]],memory:[{viewer:'Scout',tiles:[[5,3,7,6]]}]};
  const [east,north]=attachDistricts(c,plan.id,[preset('east','market'),preset('north','docks')]);
  assert.equal(east.locationId,'port');
  for(const f of east.floors)assert.deepEqual(f.exploration,{
    mode:'individual',movement:'ask',radius:6,nightSight:true,remember:true
  });
  const scout=floor.objects.find(o=>o.entryId==='Scout');
  scout.request={action:'move',fromX:scout.x,fromY:scout.y,x:9,y:7};
  east.floors[0].objects.push(token('Scout',100,22));
  const chosen=new Set(['Scout','Guard']);
  assert.throws(()=>travelDistrict(c,plan.id,'east',north.id,chosen),/changed/);
  assert.throws(()=>travelDistrict(c,plan.id,'east',east.id,new Set()),/party member/);
  travelDistrict(c,plan.id,'east',east.id,chosen);
  assert.deepEqual(views(plan).map(o=>o.entryId),['Guard','Guide']);
  assert.equal(views(east).length,1);
  const arrived=views(east)[0];
  assert.equal(arrived.id,scout.id);
  assert(!arrived.request && arrived.x<8 && Math.abs(arrived.y-east.height/2)<3);
  const view=projectInterior(c,east.id,east.floors[0].id,{characterId:'Scout'});
  assert.equal(view.interiors.length,1);
  assert.equal(view.interiors[0].floors.length,1);
  assert(!view.interiors[0].district);
  assert.equal(view.interiors[0].floors[0].control.tokenId,scout.id);
  for(const secret of [plan.district.townId, north.name, north.id, plan.name, 'SECRET', 'townStreet'])
    assert(!JSON.stringify(view).includes(secret),secret);
  assert(!projectInterior(c,east.id,east.floors[0].id,{characterId:'Guide'}).interiors[0].floors[0].objects.some(o=>o.entryId));
  travelDistrict(c,east.id,'west',plan.id,chosen);
  assert.equal(views(plan).length,3);
  assert.equal(views(east).length,0);
  checkInteriors(c);
});

test('Street arrivals avoid buildings, rivers and occupied spaces on old maps, and fail safely if blocked',()=>{
  const {c,plan}=exploreFixture();
  const centre=makePlan('crownmere','Fortress',80,60,'',false).plan;
  c.interiors.push(centre);
  const street=centre.floors[0];
  attachDistricts(c,plan.id,[{dir:'south',existingId:centre.id}]);
  travelDistrict(c,plan.id,'south',centre.id);
  assert.equal(views(centre).length,2);
  for(const p of views(centre))assert(!street.objects.some(o=>isRoofPiece(o)&&onPiece(o,p)));
  const blocked=blank('Deep lagoon');
  blocked.floors[0].objects.push(shape('floor',26,20,52,40,0,{style:'water',layer:'ground'}));
  attachDistricts(c,centre.id,[{dir:'west',plan:blocked,kind:'custom'}]);
  assert.throws(()=>travelDistrict(c,centre.id,'west',blocked.id),/safe arrival/);
  assert.equal(views(centre).length,2);
  assert(!views(blocked).length);
  checkInteriors(c);
});

test('A four-way expansion survives a SQLite restart and a full backup with no extra characters',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-districts-')),file=join(dir,'test.sqlite');
  let store;
  try {
    const start=blank('Old town');
    const seed={...createCampaign('City','Province'),interiors:[start]};
    store=await openStore({file,seed:()=>seed});
    const state=store.read(),c=state.campaigns[0];
    const types=['noble','gardens','temple','military'];
    attachDistricts(c,start.id,directions.map((dir,i)=>preset(dir,types[i])));
    store.write(state);
    store.close();
    store=await openStore({file});
    const saved=store.read(), copy=JSON.parse(await readFile(join(dir,store.backup().file),'utf8'));
    for(const {campaigns} of [saved,copy]) {
      validateLibrary(campaigns);
      const town=campaigns[0];
      assert.equal(town.interiors.length,5);
      assert(!town.entries.length);
      const origin=town.interiors[0];
      assert.deepEqual(directions.map(d=>neighbour(town,origin,d).district.kind),types);
      assert.equal(origin.district.townId,c.interiors[0].district.townId);
    }
  } finally {store?.close();await rm(dir,{recursive:true,force:true});}
});

