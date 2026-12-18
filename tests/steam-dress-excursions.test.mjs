import test from 'node:test';
import assert from 'node:assert/strict';
import { steamLore } from '../public/steam-lore.mjs';
import { doors } from '../public/steam-layer.mjs';
import { bounds, canLink, catalog, hit, makePlan, mapSize, ordered, textures } from '../public/interiors/model.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';
import { effectFor } from '../public/interiors/decor-motion.mjs';
import { lampPoints } from '../public/interiors/light-sources.mjs';
import { barriers } from '../public/interiors/explore.mjs';
import { dressSteamExcursion } from '../public/interiors/steam-dress-excursions.mjs';

const original = key => makePlan(key, 'An edited title', ...mapSize(key), 'city', false).plan;
const art = f => f.objects.map(({id,...piece}) => piece);
const locked = o => o.toFloor || canLink(o) || o.interaction || o.kind==='prop' && (o.name || o.note);

test('Steam excursions preserve the playable template and give each storey its own art and light', () => {
  const designs = new Set();
  let count = 0;
  for (const slug of Object.keys(doors)) for (const key of steamLore[slug].extras) {
    const raw = original(key);
    const plan = dressSteamExcursion(structuredClone(raw),slug,key);
    const copy = dressSteamExcursion({...structuredClone(raw),name:'Renamed again'},slug,key);
    checkInteriors({entries:[{id:'city',type:'location'}],interiors:[plan]});
    count++;
    assert.equal(plan.floors.length,raw.floors.length);
    for (const [i,f] of plan.floors.entries()) {
      const label = key + '/' + f.name, old = raw.floors[i];
      assert.deepEqual(art(f),art(copy.floors[i]),label);
      assert.equal(f.id,old.id);
      const extras = f.objects.slice(old.objects.length);
      assert(extras.length >= 3,label);
      const signature = extras.map(o=>o.asset).join(',');
      assert(!designs.has(signature),label);
      designs.add(signature);
      assert(f.objects.some((o,j)=>o.style && o.style!==old.objects[j]?.style), label+' floor');
      assert(f.objects.some(o=>effectFor(o,true)), label+' motion');
      assert(f.objects.filter(o=>o.light && lampPoints(o,catalog,true).length).length>=2,label+' lights');
      for (const o of f.objects) {
        if (o.style) assert(Object.hasOwn(textures,o.style),label+' '+o.style);
        if (o.asset) assert(catalog.has(o.asset),label+' '+o.asset);
      }
      for (const o of extras) {
        assert(o.kind==='prop' && !o.structure && !canLink(o) && !o.interaction, label+' '+o.asset);
        const [x,y,r,b] = bounds(o);
        assert(x>=0 && y>=0 && r<=plan.width && b<=plan.height,label+' '+o.asset);
      }
      for (const purpose of ['move','sight'])
        assert.deepEqual(barriers(f.objects,purpose),barriers(old.objects,purpose),label);
      const before = ordered(old.objects,old), after = ordered(f.objects,f);
      const solids = extras.filter(o=>!catalog.get(o.asset).invisible && catalog.get(o.asset).layer!=='rug');
      for (const [j,o] of old.objects.entries()) {
        const next = f.objects[j];
        const {asset,style,w,h,angle,...game} = o;
        for (const field in game) assert.deepEqual(next[field],game[field],label+' '+field);
        if (locked(o) || o.kind!=='prop' || o.structure) {
          assert.deepEqual([next.asset,next.w,next.h,next.angle],[asset,w,h,angle],label);
          if (locked(o) && hit(before,o)===o) assert.equal(hit(after,next),next,label+' '+(o.name||o.asset||o.kind));
        }
        if (o.kind==='door') {
          const a = angle*Math.PI/180;
          for (let d=-1.5; d<=1.5; d+=.5)
            assert(!hit(solids,{x:o.x-Math.sin(a)*d,y:o.y+Math.cos(a)*d},.05),label+' doorway');
        }
      }
    }
  }
  assert.equal(count,87);
  assert.equal(designs.size,135);
});

test('City-specific features belong only to their own excursion and storey', () => {
  const rooms = (slug,key) => dressSteamExcursion(original(key),slug,key).floors;
  const has = (f,asset) => f.objects.some(o=>o.asset===asset);
  const theatre = rooms('city-of-rain','mothlight-theatre')[0];
  const lights = theatre.objects.filter(o=>o.asset==='glow-search');
  assert.deepEqual(lights.map(o=>o.light.direction),[335,205]);
  const nave = rooms('holy-city','twelve-lights')[0];
  assert.equal(nave.objects.filter(o=>o.asset==='glow-votive').length,12);
  const ship = rooms('dashnormantica','high-tide');
  assert(has(ship[0],'transit-capstan'));
  assert(has(ship[3],'transit-dynamo'));
  assert(!has(ship[1],'transit-dynamo'));
  const guild = rooms('city-of-blood','velvet-knot');
  assert(has(guild[0],'home-washboard') && has(guild[1],'trade-smuggler-display'));
  const other = original('inn'), unchanged = structuredClone(other);
  dressSteamExcursion(other,'kana','inn');
  assert.deepEqual(other,unchanged);
});
