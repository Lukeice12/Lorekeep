import test from 'node:test';
import assert from 'node:assert/strict';
import { reachSites } from '../public/atlas/reaches/lore.mjs';
import { makeReachScene } from '../public/interiors/reaches-scenes.mjs';
import { bounds, canLink, catalog, hit, makePlan, mapSize, ordered, textures, token } from '../public/interiors/model.mjs';
import { isAddress, isRoof } from '../public/interiors/large-towns.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { carryParty, floorRules } from '../public/interiors/explore.mjs';
import { isLightSource } from '../public/interiors/light-sources.mjs';
import { onPiece, walkableStep } from '../public/interiors/construction.mjs';
import { arrivalAt, attachDistricts, bearings, directions, travelDistrict } from '../public/interiors/districts.mjs';

const byKey = key => reachSites.find(s=>s.key==='reach-'+key);
const scene = key => makeReachScene(byKey(key),'place');
const special = reachSites.filter(s => s.hub || ['bridge','treehouse','farm','convoy','castle'].includes(s.kind)
  || (s.region === 'east' && ['town','village'].includes(s.kind)));
const place = {id:'place',type:'location'};
const landscape = p => p.floors[0].objects.map(({id,toFloor,...o})=>o);

test('Reach scenes are editable, bounded and private with no shared IDs or orphan rooms', () => {
  const ids = new Set();
  for (const site of special) {
    const plan = makeReachScene(site,place.id,site.name+' copy');
    const campaign = {entries:[place],interiors:[plan]};
    checkInteriors(campaign);
    assert.equal(plan.name,site.name+' copy');
    assert.equal(plan.locationId,place.id);
    assert(Buffer.byteLength(JSON.stringify(plan))<1_000_000,site.key);
    const floors = new Map(plan.floors.map(f=>[f.id,f]));
    const [outside] = plan.floors, connected = new Set([outside]);
    for (const f of connected) {
      assert.equal(floorRules(f).movement,'dm');
      const sorted = ordered(f.objects,f);
      for (const o of sorted) {
        assert.notEqual(o.kind,'token');
        if (o.style) assert(Object.hasOwn(textures,o.style),o.style);
        if (o.asset) assert(catalog.has(o.asset),o.asset);
        const [l,t,r,b] = bounds(o);
        assert(l>=-.001 && t>=-.001 && r<=plan.width+.001 && b<=plan.height+.001,
          [site.key,f.name,o.asset||o.kind,l,t,r,b].join(' / '));
        if (!o.toFloor) continue;
        const target = floors.get(o.toFloor);
        assert(canLink(o));
        assert.equal(hit(sorted,o),o,site.name+' / '+f.name+' / '+(o.name||o.asset));
        assert(target.objects.some(other=>other.toFloor===f.id),f.name);
        connected.add(target);
      }
    }
    assert.equal(connected.size,plan.floors.length,site.key);
    for (const o of [plan,...connected,...plan.floors.flatMap(f=>f.objects)]) {
      assert(!ids.has(o.id),site.key);
      ids.add(o.id);
    }
    const projection = projectInterior(campaign,plan.id,outside.id).interiors[0];
    assert.equal(projection.floors.length,1);
    assert(!projection.floors[0].objects.some(o=>o.note || o.toFloor || o.destination));
    const roofs = outside.objects.filter(isRoof);
    for (const [i,roof] of roofs.entries()) {
      assert(isAddress(roof));
      const [x,y,r,b] = bounds(roof);
      for (const other of roofs.slice(i+1)) {
        const [u,v,p,q] = bounds(other);
        assert(x>=p || y>=q || r<=u || b<=v,site.name+' / '+roof.name+' overlaps '+other.name);
      }
      assert(!outside.objects.some(o=>o!==roof && o.kind==='prop' && hit([roof],o,-.001)),
        site.name+' / '+roof.name);
    }
  }
});

test('Wintercrown has four open gates and a three-storey Glass Keep reachable from its own pin', () => {
  const plan = scene('wintercrown'), [city] = plan.floors;
  assert.equal(city.objects[0].style,'snow');
  assert(city.objects.filter(isAddress).length>=40);
  for (const dir of directions) {
    const p = arrivalAt(plan,dir);
    assert.deepEqual(p,{north:{x:112,y:4},east:{x:220,y:96},west:{x:4,y:96},south:{x:112,y:188}}[dir]);
  }
  const keep = plan.floors.filter(f=>f.addressKey==='reach-glass-keep');
  assert.equal(keep.length,3);
  assert.equal(city.objects.find(o=>o.name==='The Glass Keep').toFloor,keep[0].id);
  assert(keep[0].objects.some(o=>o.asset==='lion-throne'));
  assert(keep.every(f=>f.objects.filter(o=>o.kind==='prop').length>20));
  const free = scene('glass-keep');
  assert.equal(free.floors.length,keep.length);
  assert(!free.floors.some(f=>f.objects.some(o=>o.toFloor===city.id)));
});

test('A six-person party can enter and return through every exterior entrance at the hubs and bridges', () => {
  const entries = Array.from({length:6},(_,i)=>({id:'hero'+i,type:'character',visible:true}));
  const roster = new Map(entries.map(e=>[e.id,e]));
  for (const site of reachSites.filter(s=>s.hub || s.kind==='bridge')) {
    const plan = makeReachScene(site,'place'), [outside] = plan.floors;
    if (plan.townStreet) plan.district = {townId:'city',kind:'centre',x:0,y:0};
    outside.objects.push(...entries.map((e,i)=>token(e.id,12+i*2,15)));
    for (const o of outside.objects.filter(o=>o.toFloor)) {
      const moved = carryParty(plan,outside,o,roster);
      const inside = moved.floors.find(f=>f.id===o.toFloor);
      assert.equal(inside.objects.filter(o=>o.kind==='token').length,6);
      const back = inside.objects.find(t=>t.toFloor===outside.id);
      const returned = carryParty(moved,inside,{...back,doorState:'open'},roster);
      const party = returned.floors[0].objects.filter(o=>o.kind==='token');
      assert.equal(party.length,6);
      for (const hero of party) {
        assert(!outside.objects.some(q=>isRoof(q) && onPiece(q,hero)),o.name);
        const surface = outside.objects.findLast(q=>q.kind==='floor' && onPiece(q,hero));
        assert(!['water','deepwater'].includes(surface?.style),o.name);
      }
    }
  }
});

test('Each bridge deposits a party on the connected approach to its regional hub', () => {
  for (const site of reachSites.filter(s=>s.kind==='bridge')) {
    const dir = site.direction;
    const bridge = makeReachScene(site);
    const hub = makeReachScene(reachSites.find(s=>s.hub && s.region===dir));
    const entries = Array.from({length:6},(_,i)=>({id:'hero'+i,type:'character'}));
    const c = {entries,interiors:[bridge,hub]};
    attachDistricts(c,bridge.id,[{dir,existingId:hub.id}]);
    bridge.floors[0].objects.push(...entries.map((e,i)=>token(e.id,12+i*2,15)));
    travelDistrict(c,bridge.id,dir,hub.id);
    const arrivals = hub.floors[0].objects.filter(o=>o.kind==='token');
    assert.equal(arrivals.length,6);
    for (const t of arrivals) {
      const surface = hub.floors[0].objects.findLast(o=>o.kind==='floor' && onPiece(o,t));
      assert.equal(surface.style,{north:'track',east:'boardwalk',west:'boardwalk',south:'flagstone'}[dir]);
    }
    travelDistrict(c,hub.id,bearings[dir].back,bridge.id);
    assert.equal(bridge.floors[0].objects.filter(o=>o.kind==='token').length,6);
  }
});

test('The four spans follow compass bearings from the ice shore and have continuous, traversable decks', () => {
  for (const [key,asset] of [['ashspan','covered-wagon'],['rootspan','tree'],['wickspan','lantern'],['bellspan','mine-cart']]) {
    const plan = scene(key), objects = plan.floors[0].objects;
    const d = byKey(key).direction;
    const vertical = d==='north'||d==='south';
    const pos = n => {
      const u = d==='north'||d==='west' ? 236-n : n;
      return vertical ? {x:56,y:u} : {x:u,y:56};
    };
    assert.equal(vertical?plan.height:plan.width,236);
    assert(objects.some(o=>o.asset===asset));
    assert.equal(objects.filter(o=>o.structure==='bridge' && o.durability).length,6);
    for (let i=1;i<235;i++) {
      const here = pos(i), previous = pos(i-1);
      const ground = objects.findLast(o=>o.kind==='floor' && onPiece(o,here));
      assert(ground && !['deepwater','water'].includes(ground.style),key+' '+i);
      assert(walkableStep(objects,previous,here));
    }
    if (d==='south') assert.equal(plan.floors.length,2);
  }
});

test('Canopy walks, convoys, fireflies and canal works are distinct from conventional towns', () => {
  const woods = scene('heartbough'), [canopy] = woods.floors;
  assert(!woods.townStreet && !canopy.objects.some(isRoof));
  assert(canopy.objects.filter(o=>o.structure==='platform' && o.elevation>5).length>=8);
  assert(canopy.objects.filter(o=>o.name==='Rope walk' && o.walkable).length>=8);
  const caravan = scene('rolling-court').floors[0].objects;
  assert(caravan.filter(o=>o.asset==='covered-wagon').length>=24);
  assert(!caravan.some(isRoof));
  const eaves = scene('lanternholm').floors[0].objects;
  assert(eaves.filter(o=>o.name==='Amber firefly' && isLightSource(o)).length>50);
  const south = scene('bellspire').floors[0].objects;
  for (const asset of ['mine-cart','sluice-wheel','foundry-wheel','rowboat']) assert(south.some(o=>o.asset===asset));
});

test('A new instance uses fresh IDs without rerolling the landscape, including varied smaller sites', () => {
  for (const kind of ['treehouse','farm','convoy','town']) {
    const sites = special.filter(s=>!s.hub && s.kind===kind);
    assert(sites.length>=2,kind);
    const plans = sites.slice(0,2).map(s=>makeReachScene(s,place.id));
    const again = makeReachScene(sites[0],place.id);
    assert.notEqual(plans[0].id,again.id);
    assert.notEqual(plans[0].floors[0].id,again.floors[0].id);
    assert.deepEqual(landscape(again),landscape(plans[0]));
    assert.notDeepEqual(landscape(plans[0]),landscape(plans[1]));
  }
  const ordinary = byKey('lyrewater');
  const plan = makeReachScene(ordinary,place.id);
  const source = makePlan(ordinary.template,ordinary.name,...mapSize(ordinary.template),place.id,false).plan;
  assert.deepEqual(landscape(plan),landscape(source));
  assert.equal(plan.floors.length,source.floors.length);
  assert(plan.floors.slice(1).every(f=>f.addressKey));
  assert(!plan.floors.some(f=>f.objects.some(o=>o.kind==='token')));
});
