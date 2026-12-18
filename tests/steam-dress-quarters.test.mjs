import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSteamMap, steamGuides } from '../public/steam-atlas.mjs';
import { bounds, catalog, hit, makePlan, mapSize, ordered, templates } from '../public/interiors/model.mjs';
import { isLightSource, lampPoints } from '../public/interiors/light-sources.mjs';
import { barriers } from '../public/interiors/explore.mjs';
import { isAddress } from '../public/interiors/large-towns.mjs';
import { realmMaps } from '../public/interiors/realm-maps.mjs';
import { taproomMaps } from '../public/interiors/taproom-maps.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';
import { dressSteamQuarter } from '../public/interiors/steam-dress-quarters.mjs';

const library = new Map(templates.map(([key,name]) => [key,{key,name}]));
const selected = new Set([...realmMaps,...taproomMaps].map(o => o.key));
const art = f => f.objects.map(({id,...o}) => o);
const original = ({light,motion,...o}) => o;
const overlaps = ([l,t,r,b],[x,y,u,v]) => l<u && r>x && t<v && b>y;

test('All 17 neighbourhoods and 15 venues keep their original play pieces and dress every level', () => {
  const found = new Set();
  let count = 0;
  for (const {slug,maps} of steamGuides(library).values()) for (const {key} of maps) {
    if (!selected.has(key)) continue;
    const site = {id:'site',type:'location',name:slug};
    const raw = makePlan(key,'',...mapSize(key),site.id,false).plan;
    const plan = dressSteamQuarter(structuredClone(raw),slug,key);
    const renamed = dressSteamQuarter({...structuredClone(raw),name:'New name'},slug,key);
    const atlas = buildSteamMap(slug,site,key);
    checkInteriors({entries:[site],interiors:[atlas]});
    assert(!found.has(key));
    found.add(key);
    const ids = new Set();
    assert.equal(plan.floors.length,raw.floors.length);
    for (const [i,f] of plan.floors.entries()) {
      count++;
      const before = raw.floors[i];
      const marker = key+' / '+f.name;
      const added = f.objects.slice(before.objects.length);
      assert.equal(f.id,before.id);
      assert.deepEqual(art(f),art(renamed.floors[i]),marker);
      for(const [j,was] of before.objects.entries()){
        const next=original(f.objects[j]);
        const coastal=!i&&['syndicate','beastfolk','tea'].includes(key);
        if(coastal&&was.kind==='floor'&&was.layer==='terrain')next.style=was.style;
        if(coastal&&was.asset?.startsWith('wild-')&&next.asset?.startsWith('wild-')&&!was.name&&!was.note&&!was.interaction)
          next.asset=was.asset;
        assert.deepEqual(next,original(was),marker);
      }
      if(key==='syndicate')assert(f.objects.some(o=>o.style==='bloodtide'));
      if(key==='tea')assert(f.objects.some(o=>o.style==='snowdunes'));
      if(key==='beastfolk'){
        assert(f.objects.some(o=>o.style==='beach'));
        assert(f.objects.some(o=>o.asset==='wild-beach-coconut'));
      }
      assert.deepEqual(barriers(f.objects,'move'),barriers(before.objects,'move'),marker);
      assert(added.length >= 1 && added.length <= 3,marker);
      assert.deepEqual(added.map(o => o.asset),atlas.floors[i].objects.slice(before.objects.length).map(o => o.asset),marker);
      const sources = f.objects.filter(isLightSource);
      assert(sources.length >= 2 && sources.every(o => o.light && lampPoints(o,catalog,true).length),marker);
      const old = ordered(before.objects,before), stack = ordered(f.objects,f);
      for (const [j,o] of f.objects.entries()) {
        assert(!ids.has(o.id),marker);
        ids.add(o.id);
        assert.notEqual(o.kind,'token',marker);
        if (o.kind === 'door' || o.toFloor || o.interaction || o.kind === 'prop' && o.name) {
          if (hit(old,o) === before.objects[j]) assert.equal(hit(stack,o),o,marker);
        }
      }
      for (const o of added) {
        assert(o.kind === 'prop' && catalog.has(o.asset),marker);
        assert(!o.structure && !o.toFloor && !o.blocksMove && !o.blocksSight && !o.interaction,marker);
        const [l,t,r,b] = bounds(o);
        assert(l >= 0 && t >= 0 && r <= plan.width && b <= plan.height,marker);
        for (const item of f.objects) {
          if (item === o || item.kind === 'room' || item.kind === 'floor') continue;
          if (item.kind === 'door' || item.toFloor)
            assert(!overlaps([l-1,t-1,r+1,b+1],bounds(item)),marker+' doorway');
          if (catalog.get(item.asset)?.layer !== 'rug' && !o.onSurface)
            assert(!overlaps([l,t,r,b],bounds(item)),marker+' '+o.asset+' on '+(item.asset||item.kind));
        }
      }
      if (!i && key.startsWith('realm-quarter-')) {
        const addresses = f.objects.filter(isAddress);
        assert.equal(addresses.length,3,marker);
        assert(addresses.every(o => o.light?.nightOnly),marker);
      } else {
        assert(!before.objects.some(o => o.asset === added[0].asset),marker+' new trade display');
        const exhibit = f.objects.find(o => o.kind === 'prop' && o.name);
        assert(exhibit?.light || sources.some(o => o.light.cone ||
          ['home-pub-fire','lotus-font','transit-boiler','pearl-bath'].includes(o.asset)),marker+' focal light');
      }
    }
  }
  assert.deepEqual(found,selected);
  assert.equal(count,86);
});

test('Lecture hall and upstairs suite retain their through aisles', () => {
  for (const [slug,key,asset,x,y,dx,dy] of [
    ['vernie','realm-quarter-vernie','city-academia-orrery',42,36,0,-10],
    ['granda','seaside','wild-jungle-orchid',8,8.35,10,0],
  ]) {
    const plan = buildSteamMap(slug,{id:'site'},key);
    const display = plan.floors[1].objects.find(o => o.asset === asset);
    assert(display,key);
    for (let step=0;step<=40;step++) {
      assert(!hit([display],{x:x+step*dx/40,y:y+step*dy/40},.5),key);
    }
  }
});

test('The four airfield lamps fan over the runway only by night', () => {
  const plan = buildSteamMap('kana',{id:'site'},'realm-quarter-kana');
  const lights = plan.floors[0].objects.filter(o => o.asset === 'glow-search');
  assert.equal(lights.length,4);
  assert.equal(new Set(lights.map(o => o.light.direction)).size,4);
  for (const lamp of lights) {
    assert.equal(lampPoints(lamp,catalog,false).length,0);
    assert(lampPoints(lamp,catalog,true)[0].arc < Math.PI/8);
  }
});
