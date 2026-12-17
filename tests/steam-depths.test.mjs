import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSteamDungeon } from '../public/interiors/steam-depths.mjs';
import { bounds, canLink, catalog, hit, ordered, textures, token } from '../public/interiors/model.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { onPiece, walkableStep } from '../public/interiors/construction.mjs';
import { barriers, carryParty, clearRay } from '../public/interiors/explore.mjs';

const sites = ['sky-tower','drowned-eye'];
const place = {id:'site', type:'location'};
const plans = sites.map(slug => makeSteamDungeon(slug, place.id, slug));
const heroes = Array.from({length:6}, (_, i) => ({id:'hero-'+i,type:'character',visible:true}));
const people = new Map(heroes.map(e => [e.id,e]));
const onDeck = (level, p) => level.objects.some(o => o.layer === 'indoor' && onPiece(o,p));

test('Both vertical dungeons own their editable pieces and keep keyed clues in the DM view', () => {
  const ids = new Set(), layouts = new Set();
  for (const [i,p] of plans.entries()) {
    const slug = sites[i], campaign = {entries:[place], interiors:[p]};
    checkInteriors(campaign);
    assert.equal(p.name,slug);
    assert.equal(p.locationId,place.id);
    assert.equal(p.floors.length,7);
    for (const instance of [p,makeSteamDungeon(slug,place.id)]) {
      for (const o of [instance,...instance.floors,...instance.floors.flatMap(f => f.objects)]) {
        assert(!ids.has(o.id),o.id);
        ids.add(o.id);
      }
    }
    for (const f of p.floors) {
      const signature = JSON.stringify(f.objects.filter(o => ['room','wall'].includes(o.kind))
        .map(o => [o.x,o.y,o.w,o.h,o.angle]));
      assert(!layouts.has(signature),f.name);
      layouts.add(signature);
      const notes = f.objects.filter(o => o.note);
      assert(f.objects[0].note && notes.length >= 5 && notes.every(o => o.name && o.note.length>15),f.name);
      for (const o of f.objects) {
        assert.notEqual(o.kind,'token');
        if (o.style) assert(Object.hasOwn(textures,o.style),o.style);
        if (o.asset) assert(catalog.has(o.asset),o.asset);
        const [l,t,r,b] = bounds(o);
        assert(l>=-.001 && t>=-.001 && r<=p.width+.001 && b<=p.height+.001,
          [f.name,o.asset||o.kind,l,t,r,b].join(' / '));
      }
      const view = projectInterior(campaign,p.id,f.id);
      const shared = view.interiors[0].floors;
      assert.deepEqual(shared.map(o => o.id),[f.id]);
      assert(shared[0].objects.every(o => !o.note && !o.toFloor && !o.steamLink && !o.destination));
      const text = JSON.stringify(view);
      assert(!notes.some(o => text.includes(o.note)),f.name);
    }
  }
});

test('Every passage is selectable, reciprocal and carries six characters to a solid landing', () => {
  for (const p of plans) {
    const reachable = new Set([p.floors[0]]);
    for (const f of reachable) {
      const list = ordered(f.objects,f);
      for (const link of f.objects.filter(o => o.toFloor || o.steamLink)) {
        assert(canLink(link));
        assert.equal(hit(list,link),link,link.name);
        if (link.steamLink) continue;
        const party = heroes.map(e => token(e.id,link.x,link.y));
        const source = {...f, objects:[...f.objects,...party]};
        const occupied = {...p, floors:p.floors.map(floor => floor === f ? source : floor)};
        const moved = carryParty(occupied,source,link,people);
        const dest = moved.floors.find(o => o.id === link.toFloor);
        const back = dest.objects.find(o => o.toFloor === f.id);
        assert(back && back.x === link.x && back.y === link.y,link.name);
        const returned = carryParty(moved,dest,back,people);
        for (const [plan, landing] of [[moved,dest],[returned,f]]) {
          const arrived = plan.floors.flatMap(floor => floor.objects.filter(o => o.kind === 'token'));
          assert.equal(arrived.length,heroes.length);
          assert(arrived.every(hero => onDeck(landing,hero)),landing.name);
          assert.equal(plan.floors.find(o => o.id === landing.id).objects.filter(o => o.kind === 'token').length,heroes.length);
        }
        reachable.add(p.floors.find(o => o.id === dest.id));
      }
    }
    assert.equal(reachable.size,p.floors.length);
  }
  assert.deepEqual(plans[0].floors[0].objects.filter(o => o.steamLink).map(o => o.steamLink),['kana']);
  assert(!plans[1].floors.some(f => f.objects.some(o => o.steamLink)));
});

// Use the runtime wall cuts and restrict the search to actual decks. In
// particular, the spiral cannot be crossed by walking through the sea.
function walkedTiles(plan, f, start) {
  const walls = barriers(f.objects,'move'), structures = f.objects.filter(o => o.structure);
  const id = p => p.y*plan.width+p.x;
  const queue = [{x:Math.floor(start.x)+.5, y:Math.floor(start.y)+.5}];
  const seen = new Set(queue.map(id));
  for (const p of queue) for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const q = {x:p.x+dx,y:p.y+dy};
    if (q.x<0 || q.x>=plan.width || q.y<0 || q.y>=plan.height || seen.has(id(q))) continue;
    if (!onDeck(f,q) || !clearRay(walls,p,q,true) || !walkableStep(structures,p,q)) continue;
    seen.add(id(q));
    queue.push(q);
  }
  return queue;
}

test('Every landing, room and keyed feature has a walking route, with clear door approaches', () => {
  for (const p of plans) for (const f of p.floors) {
    const source = f.objects.find(o => o.steamLink || o.toFloor);
    const tiles = walkedTiles(p,f,source);
    const solid = f.objects.filter(o => o.kind==='prop' && catalog.get(o.asset).layer!=='rug' && o.asset!=='portico');
    for (const o of f.objects) {
      const marker = [f.name,o.name || o.kind,o.x,o.y].join(' / ');
      if (o.layer !== 'ground' && (o.toFloor || o.steamLink || o.note || o.kind==='room' || o.kind==='door'))
        assert(tiles.some(t => Math.hypot(o.x-t.x,o.y-t.y)<1.25), marker);
      if (o.kind!=='door') continue;
      const a = o.angle*Math.PI/180;
      for (let d=-2;d<=2;d+=.5) {
        const blocker = hit(solid,{x:o.x-Math.sin(a)*d,y:o.y+Math.cos(a)*d},.2);
        assert(!blocker,marker+' blocked by '+blocker?.asset);
      }
    }
  }
});
