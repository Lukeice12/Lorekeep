import assert from 'node:assert/strict';
import test from 'node:test';
import { frontierSites } from '../public/frontier-sites.mjs';
import { makeFrontierSettlement } from '../public/interiors/frontier-settlements.mjs';
import { bounds, canLink, catalog, hit, ordered, textures, token } from '../public/interiors/model.mjs';
import { isAddress, isRoof } from '../public/interiors/large-towns.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { arrivalAt, directions } from '../public/interiors/districts.mjs';
import { onPiece } from '../public/interiors/construction.mjs';
import { carryParty, openPassage } from '../public/interiors/explore.mjs';
import { isLightSource, lampPoints } from '../public/interiors/light-sources.mjs';

const sites = frontierSites.map(site => {
  const place = { type:'location', id:'place-' + site.slug };
  const plan = makeFrontierSettlement(site, place.id);
  const street = plan.floors[0];
  return { site, place, plan, street, roofs:street.objects.filter(isRoof) };
});

test('Long Divide streets are finite editable plans with fresh IDs, the right pins and all named doors', () => {
  const ids = new Set(), layouts = new Set();
  let bytes = 0;
  for (const { site, place, plan, street, roofs } of sites) {
    const saved = JSON.stringify(plan);
    checkInteriors({ entries:[place], interiors:[JSON.parse(saved)] });
    bytes += Buffer.byteLength(saved);
    assert(!saved.includes(site.secret), site.slug);
    assert.equal(plan.name, site.name);
    assert.equal(plan.locationId, place.id);
    assert.equal(plan.atlasTemplate, site.key);
    assert.equal(plan.district.townId, plan.id);
    assert(plan.townStreet);
    assert(roofs.length >= (site.hub ? 14 : 9), site.slug);
    assert(roofs.every(isAddress));
    const landmarks = [site.station, ...site.landmarks].filter(Boolean).sort();
    assert.deepEqual(roofs.map(o => o.frontierDoor).filter(Boolean).sort(), landmarks);
    for (const name of landmarks) {
      const door = roofs.find(o => o.frontierDoor === name);
      assert.equal(door.name, name);
      assert.equal(plan.floors.find(f => f.id === door.toFloor).name, name);
    }
    const geometry = p => p.floors[0].objects.filter(isRoof).map(o => [o.x,o.y,o.w,o.h,o.angle]);
    layouts.add(JSON.stringify(geometry(plan)));
    const copy = makeFrontierSettlement(site, 'elsewhere', 'Renamed');
    assert.equal(copy.name, 'Renamed');
    assert.equal(copy.locationId, 'elsewhere');
    assert.deepEqual(geometry(copy), geometry(plan));
    for (const p of [plan, copy]) for (const o of [p, ...p.floors, ...p.floors.flatMap(f => f.objects)]) {
      assert(!ids.has(o.id), site.slug + ' repeated ID ' + o.id);
      ids.add(o.id);
    }
    for (const f of plan.floors) {
      assert(f.objects.filter(o => o.kind === 'prop').length > 12, f.name);
      assert(f.objects.some(isLightSource), f.name);
      for (const o of f.objects) {
        assert.notEqual(o.kind, 'token');
        if (o.asset) assert(catalog.has(o.asset), o.asset);
        if (o.style) assert(Object.hasOwn(textures, o.style), o.style);
        const [l,t,r,b] = bounds(o);
        assert(l >= -.001 && t >= -.001 && r <= plan.width + .001 && b <= plan.height + .001,
          [site.slug, f.name, o.name || o.asset || o.kind, l,t,r,b].join(' / '));
      }
    }
    const evening = street.objects.filter(o => o.light?.nightOnly);
    assert(evening.length >= roofs.length);
    assert(evening.every(o => lampPoints(o, catalog, true).length && !lampPoints(o, catalog, false).length));
  }
  assert.equal(layouts.size, sites.length);
  assert(bytes < 16_000_000, 'All visited frontier plans occupy ' + bytes + ' bytes');
});

test('Railway furniture and a continuous track are confined to actual stops', () => {
  for (const { site, plan, street, roofs } of sites) {
    const assets = street.objects.map(o => o.asset);
    for (const k of ['transit-track','transit-level-crossing','transit-locomotive','transit-coach',
      'transit-platform','transit-station-canopy','transit-station-time','west-water-tower'])
      assert.equal(assets.includes(k), !!site.station, site.slug + ' ' + k);
    assert.equal(plan.floors.some(f => f.addressKey === 'frontier-station'), !!site.station);
    if (!site.station) continue;
    const rail = street.objects.filter(o => ['transit-track','transit-level-crossing'].includes(o.asset));
    let end = 0;
    for (const section of rail.sort((a,b) => a.x - b.x)) {
      assert.equal(section.x - section.w / 2, end);
      assert.equal(section.y, rail[0].y);
      end += section.w;
    }
    assert.equal(end, plan.width);
    const roof = roofs.find(o => o.name === site.station);
    const deck = street.objects.find(o => o.structure === 'platform');
    assert(deck.walkable && deck.x === roof.x && Math.abs(deck.y - rail[0].y) < 6);
  }
});

test('Every address and upper story has selectable reciprocal links and an isolated table view', () => {
  for (const { plan, place, street, site } of sites) {
    const seen = new Set([street]);
    const campaign = { entries:[place], interiors:[plan] };
    for (const level of seen) {
      const sorted = ordered(level.objects, level);
      for (const passage of sorted.filter(o => o.toFloor)) {
        assert(canLink(passage));
        assert.equal(hit(sorted, passage), passage, level.name + ' ' + passage.name);
        const room = plan.floors.find(f => f.id === passage.toFloor);
        assert(room.objects.some(o => o.toFloor === level.id), level.name);
        seen.add(room);
      }
      const shared = projectInterior(campaign, plan.id, level.id);
      assert.deepEqual(shared.interiors[0].floors.map(f => f.id), [level.id]);
      assert(shared.interiors[0].floors[0].objects.every(o => !o.note && !o.toFloor && !o.frontierDoor));
    }
    assert.equal(seen.size, plan.floors.length, site.slug);
    const assets = new Set(plan.floors.flatMap(f => f.objects.map(o => o.asset)));
    for (const asset of ['west-swing-doors','west-whiskey-bar','home-poker','west-rifle-rack','build-cell-gate',
      'west-saddle-horse','anvil','trade-general-display','city-religion-pew','home-concierge','stairs'])
      assert(assets.has(asset), site.slug + ' ' + asset);
  }
});

// Flood the actual grid once per map. A clear route may cross a bridge or
// platform, but cannot go through a building or jump a water channel.
function reachable({ plan, street }) {
  // Party landings use half-square snap. Rounding them to tile centres can
  // put an otherwise clear porch just inside the front wall.
  const w = plan.width * 2 - 1, h = plan.height * 2 - 1;
  const cells = new Uint8Array(w * h);
  for (const o of street.objects) {
    const blocked = o.blocksMove || isRoof(o) || ['deepwater','water','swamp','lava'].includes(o.style);
    if (!blocked && o.kind !== 'floor') continue;
    if (!blocked && !['boardwalk','stone'].includes(o.style)) continue;
    const [l,t,r,b] = bounds(o);
    for (let y = Math.max(0, Math.floor(2*t)-1); y < Math.min(h,2*b); y++)
      for (let x = Math.max(0, Math.floor(2*l)-1); x < Math.min(w,2*r); x++)
        if (onPiece(o, { x:(x+1)/2, y:(y+1)/2 })) cells[x + y*w] = blocked ? 1 : 0;
  }
  const index = p => (Math.round(p.y * 2) - 1) * w + Math.round(p.x * 2) - 1;
  const start = index(arrivalAt(plan, 'west'));
  const queue = [start];
  assert.equal(cells[start], 0);
  cells[start] = 2;
  const visit = i => {
    if (!cells[i]) {
      cells[i] = 2;
      queue.push(i);
    }
  };
  for (const i of queue) {
    if (i % w) visit(i-1);
    if (i % w < w-1) visit(i+1);
    if (i >= w) visit(i-w);
    if (i < w * (h-1)) visit(i+w);
  }
  return p => cells[index(p)] === 2;
}

test('Six travellers can enter each address and return to a dry, connected street', () => {
  const heroes = Array.from({ length:6 }, (_,i) => ({ id:'hero-'+i, type:'character', visible:true }));
  const roster = new Map(heroes.map(e => [e.id,e]));
  for (const row of sites) {
    const { plan, site, street, roofs } = row;
    const reached = reachable(row);
    for (const edge of directions) assert(reached(arrivalAt(plan, edge)), site.slug + ' ' + edge);
    if (site.station) assert(reached(street.objects.find(o => o.structure === 'platform')), site.slug);
    const outside = { ...street, objects:[...street.objects, ...heroes.map((e,i) => token(e.id, 12 + i, 16))] };
    const town = { ...plan, floors:[outside, ...plan.floors.slice(1)] };
    for (const [i, roof] of roofs.entries()) {
      const [x,y,r,b] = bounds(roof);
      for (const other of roofs.slice(i + 1)) {
        const [l,t,u,v] = bounds(other);
        assert(x >= u || y >= v || r <= l || b <= t, site.slug + ' ' + roof.name + ' / ' + other.name);
      }
      const moved = carryParty(town, outside, roof, roster);
      const room = moved.floors.find(f => f.id === roof.toFloor);
      const exit = room.objects.find(o => o.toFloor === street.id);
      assert(openPassage(exit));
      const party = room.objects.filter(o => o.kind === 'token');
      assert.equal(party.length, 6);
      for (const hero of party)
        assert(room.objects.some(o => ['room','floor'].includes(o.kind) && onPiece(o, hero)), room.name);
      const home = carryParty(moved, room, exit, roster);
      const returned = home.floors[0].objects.filter(o => o.kind === 'token');
      assert.equal(returned.length, 6);
      for (const hero of returned) {
        assert(!roofs.some(other => onPiece(other, hero)), site.slug + ' ' + roof.name);
        assert(reached(hero), site.slug + ' ' + roof.name);
      }
    }
  }
});
