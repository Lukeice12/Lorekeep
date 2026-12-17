import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLibrary } from '../lib/state.mjs';
import { emberseaCampaign, siteFor, savedMap, playableMap, addressAt } from '../public/embersea.mjs';
import { reachAnchors } from '../public/atlas/reaches/geography.mjs';
import { addReaches, reachesCampaign, reachRegions, findReaches, capitalKey, keepKey } from '../public/reaches.mjs';
import { roadsToCrown, reachRoute, ropeWalks } from '../public/reaches-roads.mjs';
import { atlasWidth } from '../public/atlas-scale.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';
import { directions, neighbour, arrivalAt, bearings } from '../public/interiors/districts.mjs';
import { playerAtlas } from '../public/exploration.mjs';
import { kingdomsFor } from '../public/kingdoms.mjs';
import { politicalLayer } from '../public/heraldry.mjs';

test('The five regions fill a 3,600-mile chart without overlapping site anchors or public spoilers',()=>{
  const c=reachesCampaign();
  assert.equal(atlasWidth(c),3600);
  assert.equal(c.entries.length,314);
  assert.equal(Object.keys(reachAnchors).length,314);
  assert.equal(new Set(c.entries.map(e=>e.atlasKey)).size,314);
  assert.equal(c.interiors.length,17);
  assert(Buffer.byteLength(JSON.stringify(c))<5*1024*1024);
  validateLibrary([c]);
  for(const [i,e] of c.entries.entries()){
    assert.equal(e.type,'location');
    assert.equal(e.visible,false);
    assert(e.secret && e.summary);
    assert(e.x>0 && e.x<100 && e.y>0 && e.y<100);
    const [x,y]=reachAnchors[e.atlasKey];
    for(const t of c.entries.slice(0,i)){
      const [a,b]=reachAnchors[t.atlasKey];
      assert(Math.hypot(x-a,y-b)>31,e.name+' overlaps '+t.name);
    }
  }
  const courts=kingdomsFor(c);
  assert.equal(courts.length,5);
  assert.equal(new Set(courts.flatMap(k=>k.sites)).size,314);
  assert(courts.every(k=>k.sites.includes(k.capital)));
  assert.match(politicalLayer(c,'main',{influence:true}),/<path/);
  const player=playerAtlas(c,'main');
  assert.equal(player.map,'');
  assert.deepEqual(player.entries,[]);
  assert.doesNotMatch(JSON.stringify(player),/Glass Keep|reach-wintercrown|reach-lanternholm|reachSites|\.png|secret|kingdoms/);
});

test('All 766 local listings resolve to editable scenes or existing addresses, with no implicit saves',()=>{
  const c=reachesCampaign();
  let total=0;
  for(const e of c.entries){
    const place=siteFor(e);
    assert(place && place.maps.length>=2,e.name);
    for(const m of place.maps){
      const inTown=addressAt(c,e,m.key);
      const plan=playableMap(c,e,inTown ? e.atlasKey : m.key);
      assert(plan.floors.length,e.name);
      if(inTown)assert(plan.floors.some(f=>f.addressKey===m.key),e.name);
      if(e.atlasKey!==keepKey || m.key!==keepKey)assert.equal(plan.locationId,e.id,e.name);
      checkInteriors({entries:c.entries,interiors:[plan]});
      assert(!plan.floors.some(f=>f.objects.some(o=>o.kind==='token')),e.name);
      total++;
    }
  }
  assert.equal(total,766);
  assert.equal(c.interiors.length,17);
  const home=c.entries.find(t=>t.atlasKey==='reach-rain-ear');
  const custom=playableMap(c,home,home.atlasKey);
  custom.floors[0].name='Our lookout';
  c.interiors.push(custom);
  assert.equal(playableMap(c,home,home.atlasKey),custom);
  validateLibrary([c]);
});

test('City gates lead through the correct wards and bridges. The keep shares its editable rooms with the city.',()=>{
  const c=reachesCampaign();
  const city=c.interiors.find(p=>p.atlasTemplate===capitalKey);
  const keep=c.entries.find(e=>e.atlasKey===keepKey);
  assert.equal(savedMap(c,keep,keepKey),city);
  assert.equal(city.floors.filter(f=>f.addressKey===keepKey).length,3);
  assert.equal(c.interiors.filter(p=>Math.max(Math.abs(p.district.x),Math.abs(p.district.y))===1).length,8);
  for(const dir of directions){
    const ward=neighbour(c,city,dir),span=neighbour(c,ward,dir),hub=neighbour(c,span,dir);
    const end=reachRegions.find(r=>r.key===dir).hub;
    assert.equal(hub.atlasTemplate,end);
    assert.equal(siteFor(c.entries.find(e=>e.id===span.locationId)).direction,dir);
    for(const cur of [ward,span,hub]) {
      assert.equal(savedMap(c,c.entries.find(e=>e.id===cur.locationId),cur.atlasTemplate),cur);
      assert(arrivalAt(cur,bearings[dir].back));
      assert(cur.floors.every(f=>f.exploration.mode==='party'));
    }
    const route=reachRoute(c,c.entries.find(e=>e.atlasKey===end));
    assert.deepEqual(route.map(e=>e.id),[hub,span,ward,city].map(p=>p.locationId));
    c.entries=c.entries.filter(e=>e.id!==span.locationId);
    assert.deepEqual(reachRoute(c,route[0]),[]);
  }
});

test('Every rope walk reaches Heartbough, and each regional route crosses exactly its own bridge',()=>{
  const c=reachesCampaign(), canopy=ropeWalks(c.entries);
  assert.equal(canopy.size,31);
  assert.equal(roadsToCrown(c.entries).size,313);
  for(const start of c.entries) {
    const route=reachRoute(c,start);
    assert.equal(route.at(-1)?.atlasKey,capitalKey,start.name);
    assert.equal(new Set(route).size,route.length);
    const origin=siteFor(start);
    if(origin.region!=='heart'){
      assert.deepEqual(route.filter(e=>siteFor(e).kind==='bridge').map(e=>siteFor(e).direction),[origin.region]);
    }
    if(origin.kind==='treehouse'){
      assert(route.some(e=>e.atlasKey==='reach-heartbough'));
      if(!origin.hub)assert.equal(canopy.get(start),route[1]);
    }
  }
});

test('Adding the Four Reaches as a second map preserves the original world and its scale',()=>{
  const c=emberseaCampaign(), prior=structuredClone(c);
  const key=addReaches(c);
  assert.equal(findReaches(c),key);
  assert.equal(atlasWidth(c,key),5*atlasWidth(c));
  assert.equal(c.map,prior.map);
  assert.deepEqual(c.entries.slice(0,60),prior.entries);
  assert.deepEqual(c.interiors[0],prior.interiors[0]);
  assert.equal(kingdomsFor(c,key).length,5);
  assert.equal(kingdomsFor(c).length,5);
  assert.throws(()=>addReaches(c),/already/);
  validateLibrary([c]);
});
