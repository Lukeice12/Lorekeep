import test from 'node:test';
import assert from 'node:assert/strict';
import { steamLore } from '../public/steam-lore.mjs';
import { bounds, catalog, hit, makePlan, mapSize, ordered, textures } from '../public/interiors/model.mjs';
import { effectFor } from '../public/interiors/decor-motion.mjs';
import { lampPoints, reaches } from '../public/interiors/light-sources.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';
import { makeSteamDungeon } from '../public/interiors/steam-depths.mjs';
import { dressSteamDepths } from '../public/interiors/steam-dress-depths.mjs';

// A distinctive piece on each storey, in vertical order. Exercise the
// excursions through their actual template keys rather than the map title.
const hallmarks = {
  'steam-sky-tower':['transit-freight-car','realm-kana-frozen-engine','fx-pendulum','transit-sky-liner',
    'depth-frost-focus','depth-chimes','wild-sky-starfall'],
  'sky-skein':['wild-sky-vortex'],
  'starwell-observatory':['depth-instruments','city-academia-orrery'],
  asterglass:['wild-snow-cedar','depth-book-key','depth-centrifuge','wild-glacier-frost-flower','depth-clock-dial'],
  'last-constellation':['field-shattered-glass','depth-memory','transit-gears','depth-sun-wings'],
  'steam-drowned-eye':['realm-vernie-sink','transit-pump','realm-vernie-apparatus','wild-underwater-kelp',
    'depth-hull','wild-underwater-pearl','wild-sky-stars'],
  'blue-archive':['depth-coral-spire','transit-manifest','depth-anchor-box'],
  'brine-vows':['glow-votive'],
  blacktide:['city-harbour-cargo','glow-search','wild-underwater-pearl'],
  'tide-and-quill':['trade-cartography-work'],
  'depths-brineglass':['glow-fish','transit-anchor','wild-underwater-vents'],
  'steam-great-scar':['field-bootprints'],
  'painted-canyon':['wild-badlands-mesa'],
  switchback:['field-fork-sign'],
  'echo-pit':['wild-cavern-vein'],
  'meridian-society':['trade-cartography-display','city-academia-star-chart'],
};

function original(slug,key) {
  if (key==='steam-sky-tower'||key==='steam-drowned-eye')
    return makeSteamDungeon(slug,'site','The first printing',{decorate:false});
  const template=key==='steam-great-scar'?'scarlet-rift':key;
  return makePlan(template,'The first printing',...mapSize(template),'site',false).plan;
}

for (const slug of ['sky-tower','drowned-eye','great-scar']) {
  const keys=['steam-'+slug,...steamLore[slug].extras.filter(k=>k!=='scarlet-rift')];
  for (const key of keys) test(key+' keeps all game pieces and dresses every floor', () => {
    const raw=original(slug,key);
    const plan=dressSteamDepths(structuredClone(raw),slug,key);
    const copy=dressSteamDepths({...structuredClone(raw),name:'A different title'},slug,key);
    checkInteriors({entries:[{id:'site',type:'location'}],interiors:[plan]});
    assert.equal(plan.floors.length,hallmarks[key].length);
    const ids=new Set();
    for (const [i,f] of plan.floors.entries()) {
      const before=raw.floors[i], after=ordered(f.objects,f), old=ordered(before.objects,before);
      const additions=f.objects.slice(before.objects.length);
      const art=level=>level.objects.map(({id,...o})=>o);
      assert.equal(f.id,before.id);
      assert.deepEqual(art(f),art(copy.floors[i]),f.name);
      assert(f.objects.some(o=>o.asset===hallmarks[key][i]),f.name);
      assert(f.objects.some(o=>effectFor(o,true)),f.name+' motion');
      assert(f.objects.filter(o=>o.light&&lampPoints(o,catalog,true).length).length>=2,f.name+' lights');
      assert(f.objects.some((o,j)=>o.style && o.style!==before.objects[j]?.style),f.name+' materials');
      for (const o of f.objects) {
        assert(!ids.has(o.id));
        ids.add(o.id);
        assert.notEqual(o.kind,'token');
        if (o.style) assert(Object.hasOwn(textures,o.style),o.style);
        if (o.asset) assert(catalog.has(o.asset),o.asset);
      }
      for (const o of additions) {
        assert(o.kind==='prop' && !o.toFloor && !o.destination && !o.structure && !o.interaction,o.asset);
        const [l,t,r,b]=bounds(o);
        assert(l>=-.001 && t>=-.001 && r<=plan.width+.001 && b<=plan.height+.001,f.name+' '+o.asset);
      }
      const solids=additions.filter(o=>catalog.get(o.asset).layer!=='rug');
      for (const [j,o] of before.objects.entries()) {
        const next=f.objects[j];
        // Existing artwork can change. Locked geometry, crossings, original IDs,
        // hidden traps, hints and the targets of every entrance must survive.
        const {asset,style,w,h,angle,...game}=o;
        for (const [k,v] of Object.entries(game)) assert.deepEqual(next[k],v,f.name+' '+k);
        if (o.structure || o.kind!=='prop' || o.toFloor || o.note || o.name || o.interaction) {
          assert.deepEqual([next.w,next.h,next.angle],[w,h,angle]);
          if (asset) assert.equal(next.asset,asset);
        }
        const selectable=o.toFloor||o.steamLink||o.interaction||o.kind==='door'||o.kind==='prop'&&(o.note||o.name);
        if (selectable && hit(old,o)===o)
          assert.equal(hit(after,next),next,f.name+' '+(o.name||o.kind));
        if (o.kind==='door') for (let d=-2;d<=2;d+=.5) {
          const a=angle*Math.PI/180;
          assert(!hit(solids,{x:o.x-Math.sin(a)*d,y:o.y+Math.cos(a)*d},.2),f.name+' doorway');
        }
      }
    }
  });
}

test('Four different mirror beams converge on the heliostat', () => {
  const slug='sky-tower', key='steam-'+slug;
  const level=dressSteamDepths(original(slug,key),slug,key).floors[5];
  const dial=level.objects.find(o=>o.asset==='astral-dial');
  const lamps=level.objects.filter(o=>o.asset==='moon-mirror').flatMap(o=>lampPoints(o));
  assert.equal(new Set(lamps.map(l=>l.color)).size,4);
  for (const lamp of lamps) assert(lamp.cone<45 && reaches(lamp,dial));
});
