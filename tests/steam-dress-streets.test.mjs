import test from 'node:test';
import assert from 'node:assert/strict';
import { steamLore } from '../public/steam-lore.mjs';
import { makeSteamCity } from '../public/interiors/steam-cities.mjs';
import { dressSteamStreet } from '../public/interiors/steam-dress-streets.mjs';
import { bounds, catalog, hit, ordered } from '../public/interiors/model.mjs';
import { isAddress } from '../public/interiors/large-towns.mjs';
import { lampPoints, reaches } from '../public/interiors/light-sources.mjs';
import { effectFor } from '../public/interiors/decor-motion.mjs';
import { materials } from '../public/interiors/materials.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';

const scenes = {
  kana:['realm-kana-frozen-engine','realm-kana-ornithopter','realm-kana-sky-lift','transit-coach'],
  graindonedain:['realm-graindonedain-citadel','realm-graindonedain-sky-walk','wild-elven-willow','depth-chimes'],
  granda:['realm-granda-crater','realm-granda-pool','glow-geyser','wild-beach-surf'],
  ahenia:['realm-ahenia-rook','realm-ahenia-fair','home-apple-basket','build-drawbridge'],
  akhmedella:['realm-akhmedella-palace','realm-akhmedella-shack','transit-pump','transit-lift'],
  'holy-city':['realm-holy-basilica','realm-holy-canal','glow-dawn','city-religion-incense'],
  'city-of-rain':['realm-rain-big-bell','realm-rain-umbrella','realm-rain-gutter','transit-cab'],
  'city-of-blood':['realm-blood-iron','realm-blood-sump','realm-blood-gargoyle','trade-smuggler-display'],
  leinum:['realm-leinum-cabin','realm-leinum-sledge','realm-leinum-swarm','transit-parcel'],
  xinagaom:['realm-xinagaom-frost-drum','culture-japanese-screen','home-map-scraps','field-fallen-roof'],
  satus:['realm-satus-wind-shelter','glow-cookpot','home-stew','broken-monument'],
  lilium:['realm-lilium-fairy','realm-lilium-oracle','build-prism-bridge','glow-bottle'],
  vernie:['realm-vernie-hall','transit-express','city-slums-lean-to','city-academia-telescope'],
  purlpurn:['realm-purlpurn-cider','realm-purlpurn-walkway','transit-ale','wild-autumn-apple'],
  nym:['realm-nym-ridge','realm-nym-buoy','realm-nym-winch','depth-chimes'],
  zenopolitan:['realm-zenopolitan-palm','realm-zenopolitan-shark','realm-zenopolitan-reef','culture-beastfolk-table'],
  dashnormantica:['realm-dashnormantica-works','realm-dashnormantica-turntable','transit-crane','transit-crucible'],
};
const raw = slug => makeSteamCity(slug,'site','A different name',{decorate:false});
const street = plan => plan.floors[0].objects;
const size = o => Buffer.byteLength(JSON.stringify(o));

test('The 17 street scenes preserve existing links, structures, door footprints, floor order and private notes', () => {
  const towns = Object.keys(steamLore).filter(key => !['sky-tower','drowned-eye','great-scar'].includes(key));
  assert.deepEqual(Object.keys(scenes).sort(),towns.sort());
  for (const slug of towns) {
    const plan = raw(slug), before = structuredClone(street(plan)), rooms = plan.floors.slice(1);
    const roomBytes = JSON.stringify(rooms);
    dressSteamStreet(plan,slug);
    const objects = street(plan), sorted = ordered(objects,plan.floors[0]);
    assert.equal(JSON.stringify(plan.floors.slice(1)),roomBytes,slug);
    checkInteriors({entries:[{id:'site',type:'location'}],interiors:[plan]});
    const ids = new Set(objects.map(o => o.id));
    assert.equal(ids.size,objects.length,slug);
    if (slug==='kana') assert(size(objects)-size(before)<=52_000,'Kana street budget');
    for (const [i,old] of before.entries()) {
      const o=objects[i];
      for (const k of ['id','kind','name','note','toFloor','destination','steamLink','x','y','layer','layerId',
        'walkable','blocksMove','blocksSight','doorState','durability']) assert.deepEqual(o[k],old[k],slug+' / '+k);
      if (old.kind!=='prop' || old.structure || old.toFloor) {
        for (const k of ['w','h','angle','outline']) assert.deepEqual(o[k],old[k],slug+' / '+k);
        if (!old.toFloor) {
          assert.equal(o.structure,old.structure,slug);
          assert.equal(o.elevation,old.elevation,slug);
        }
      }
      if (old.toFloor) {
        assert(isAddress(o),slug+' / '+o.name);
        assert.equal(hit(sorted,o),o,slug+' / '+o.name);
      }
    }
    const roofs = objects.filter(isAddress);
    for (const o of objects.slice(before.length)) {
      assert.equal(o.kind,'prop',slug);
      assert(!o.structure && !o.toFloor && !o.blocksMove && !o.blocksSight,slug+' / '+o.asset);
      assert(!hit(roofs,o,-.001),slug+' / '+o.asset);
    }
    for (const o of objects) {
      if (o.asset) assert(catalog.has(o.asset),slug+' / '+o.asset);
      const [x,y,r,b] = bounds(o);
      assert(x>=-.001 && y>=-.001 && r<=plan.width+.001 && b<=plan.height+.001,slug+' / '+o.asset);
    }
  }
});

test('Each town has its own landmark art, materials, animated props and a separate night palette', () => {
  for (const [slug,expected] of Object.entries(scenes)) {
    const objects = street(dressSteamStreet(raw(slug),slug));
    const assets = new Set(objects.map(o=>o.asset));
    for (const key of expected) assert(assets.has(key),slug+' / '+key);
    assert(new Set(objects.map(o=>o.style).filter(k=>materials.has(k))).size>=3,slug);
    assert(new Set(objects.map(o=>effectFor(o,true)).filter(Boolean)).size>=2,slug);
    const lamps=objects.filter(o=>o.light && lampPoints(o,catalog,true).length);
    assert(lamps.length>=20,slug);
    assert(new Set(lamps.map(o=>o.light.color)).size>=4,slug);
    assert(new Set(lamps.map(o=>o.light.radius)).size>=3,slug);
    assert(lamps.some(o=>lampPoints(o,catalog,false).length),slug+' day');
    assert(lamps.some(o=>!lampPoints(o,catalog,false).length),slug+' dusk');
  }
});

test('The Holy City projects four narrow gold beams onto the canals and keeps the central sun alight by day', () => {
  const objects=street(dressSteamStreet(raw('holy-city'),'holy-city'));
  const wheels=objects.filter(o=>o.asset==='sluice-wheel');
  assert.equal(wheels.length,4);
  for (const o of wheels) {
    const [lamp]=lampPoints(o,catalog,true);
    const sign=Math.sign(o.x-119);
    assert(reaches(lamp,{x:o.x+sign*40,y:o.y}));
    assert(!reaches(lamp,{x:o.x+sign*40,y:o.y+9}));
    assert(!reaches(lamp,{x:o.x-sign*15,y:o.y}));
  }
  const sun=objects.find(o=>o.name==='The floating sun crystal');
  assert.equal(sun.asset,'glow-dawn');
  assert.equal(effectFor(sun,false),'spin');
  assert(lampPoints(sun,catalog,false)[0].r>20);
});

test('The fairy light ring stops before the tower and the same winter lights reach both ends of Plum Road', () => {
  const city=street(dressSteamStreet(raw('lilium'),'lilium'));
  const tower=city.find(o=>o.name==='The Dark Tower');
  assert(!city.some(o=>lampPoints(o,catalog,true).some(lamp=>reaches(lamp,tower))));
  const road = slug => new Set(street(dressSteamStreet(raw(slug),slug))
    .filter(o=>o.light?.nightOnly && o.x<55 && o.y>=30 && o.y<=42).map(o=>o.light.color));
  const leinum=road('leinum'), xinagaom=road('xinagaom');
  assert([...leinum].filter(color=>xinagaom.has(color)).length>=5);
});
