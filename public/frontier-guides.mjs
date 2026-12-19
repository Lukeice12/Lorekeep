import { h, held, icon } from './shared.mjs';
import { groundRecord } from './atlas-scale.mjs';
import { frontierSites } from './frontier-sites.mjs';
import { frontierServices } from './frontier-rails.mjs';

const cities = frontierSites.filter(s => s.kind === 'city').length;
const towns = frontierSites.filter(s => s.kind === 'town').length;
const stations = frontierSites.filter(s => s.station).length;
export const frontierOption = `${cities} cities, ${towns} towns and ${stations} stations`;
export const frontierIntro = `Ride the Great Divide Railway into Northstar or follow a sleigh trail to Snowshoe. This early Western atlas spans 3,600 miles and ten kingdoms. Explore editable streets and buildings in ${cities} cities and ${towns} towns, with rail service at ${stations} stations.`;

const trades = { fish: 'fishing', horses: 'horse trade', orchard: 'orchards', ferry: 'ferry crossing', cattle: 'cattle trade' };

export const frontierGuides = new Map(frontierSites.map(site => [
  site.key, {
    ...site, frontier: true, railways:frontierServices(site.slug).map(r=>r.name), addresses: [], trade: trades[site.specialty] || site.specialty,
    maps: [{
      key: site.key, name: site.name, category: site.kind === 'city' ? 'Cities' : 'Towns',
      theme: 'Streets and interiors',
    }],
  },
]));

// Floor selection is a local DM preference, independent of campaign edits
// and the floor another co-DM may be looking at.
function savedSelection(c, bid) {
  const plan = c.interiors?.find(p => p.id === bid);
  if (!plan || !frontierGuides.has(plan.atlasTemplate)) return;
  const e = c.entries.find(p => p.id === plan.locationId);
  const mapId = e?.mapId || 'main';
  if (e?.atlasKey !== plan.atlasTemplate || groundRecord(c, mapId)?.atlasPack !== 'frontier') return;
  return { plan, key: `lorekeep.frontier.${c.id}.${mapId}.${plan.id}` };
}
export function savedFrontierFloor(c, bid) {
  const selection = savedSelection(c, bid);
  if (!selection) return '';
  const fid = localStorage.getItem(selection.key);
  return selection.plan.floors.some(f => f.id === fid) ? fid : '';
}
export function rememberFrontierFloor(c, { bid, fid }) {
  const selection = savedSelection(c, bid);
  if (selection?.plan.floors.some(f => f.id === fid) && localStorage.getItem(selection.key) !== fid)
    localStorage.setItem(selection.key, fid);
}

// For unopened sites the directory only needs names. Once a plan is saved,
// use its own entrances and links, even after a rename or floor reorder.
export function frontierDoors(site, plan) {
  const doors = [site.station, ...site.landmarks].filter(Boolean).map(key => ({
    key, name: key, station: key === site.station,
  }));
  if (!plan) return doors;
  const entrances = new Map();
  for (const floor of plan.floors) {
    for (const o of floor.objects) {
      if (o.toFloor && o.frontierDoor) entrances.set(o.frontierDoor, o);
    }
  }
  return doors.flatMap(door => {
    const o = entrances.get(door.key);
    const floor = o && plan.floors.find(f => f.id === o.toFloor);
    if (!floor) return [];
    const name = o.name && o.name !== door.key ? o.name : floor.name;
    return [{ ...door, name, floor }];
  });
}

// A route links entries on this atlas only. Never invent a destination for
// a missing, unpinned or relocated station, or follow a similarly named pin.
export function frontierConnections(c, e, site) {
  const mapId = e.mapId || 'main';
  if (!site.station || !held(e) || groundRecord(c, mapId)?.atlasPack !== 'frontier') return [];
  const stops = new Map();
  for (const point of c.entries) {
    if (!held(point) || (point.mapId || 'main') !== mapId) continue;
    const place = frontierGuides.get(point.atlasKey);
    if (place?.station) stops.set(place.slug, { point, station: place.station });
  }
  return frontierServices(site.slug).flatMap(line => {
    const calls = line.stops.map(slug => stops.get(slug)).filter(Boolean);
    return calls.length > 1 && calls.some(s => s.point.id === e.id) ? [{ ...line, calls }] : [];
  });
}

const fold = text => text.toLowerCase().replace(/[‘’']/g, '').replace(/&/g, ' and ').trim().replace(/\s+/g, ' ');

// Keep the directory small until a building or railway is requested. Index
// the saved doors once per dialog, without generating a town for each pin.
export function frontierIndex(c, e, site, plan, kingdom) {
  const routes = frontierConnections(c, e, site).map(line => line.name);
  const type = site.kind === 'city' ? 'City' : 'Town';
  const capital = kingdom?.capital === e.id;
  const description = [type, capital && 'Capital', site.station && 'Railway station'].filter(Boolean).join(' · ');
  const text = fold([e.name, e.summary, ...e.tags, site.name, plan?.name, type, capital && 'capital',
    kingdom?.name, site.specialty, site.trade].filter(Boolean).join(' '));
  const doors = frontierDoors(site, plan).map(d => ({
    ...d, aliases: fold([d.name, d.key, d.floor?.name,
      ...(d.station ? ['station railway railroad train', ...routes] : ['landmark'])].join(' ')),
  }));
  return (kind, search, journey) => {
    if (kind && !['Stations', 'Landmarks', site.maps[0].category].includes(kind)) return [];
    const query = fold(search);
    const rank = name => fold(name) === query ? -1 : fold(name).startsWith(query) ? 0 : 1;
    const missing = query.split(' ').filter(term => !text.includes(term));
    const matches = doors.filter(door => {
      if (kind === 'Stations' && !door.station || kind === 'Landmarks' && door.station) return false;
      return missing.every(term => door.aliases.includes(term));
    });
    const buildings = kind === 'Stations' || kind === 'Landmarks';
    const exact = query && matches.find(d => [d.name, d.floor?.name, d.key].some(s => s && fold(s) === query));
    const showDoors = buildings || exact || missing.length;
    if (showDoors && !matches.length) return [];
    if (showDoors && !journey) return (buildings ? matches : [exact || matches[0]]).map(d => ({
      name: d.name, rank: rank(d.name), door: d.key, badge: d.station ? 'Route' : 'DoorOpen',
      sub: [e.name, d.station ? routes.join(' / ') || 'Station' : 'Landmark'].join(' · '),
    }));
    return [{ name: e.name, rank: rank(e.name), sub: description, badge: capital ? 'Crown' : site.hub ? 'Castle' : 'House' }];
  };
}

function railBoard(c, e, site) {
  const lines = frontierConnections(c, e, site);
  if (!lines.length) return '';
  return `<section class="frontier-rail"><small class="caps">Rail connections</small>
    ${lines.map(line => `<div class="frontier-line" style="--line-color:${h(line.color)}">
      <b>${h(line.name)}</b><div class="frontier-stops">
      ${line.calls.map(({ point, station }) => point.id === e.id
        ? `<span aria-current="location">${h(point.name)}</span>`
        : `<button type="button" data-do="frontierDoor" data-id="${h(point.id)}" data-door="${h(station)}" data-map="${h(e.mapId || 'main')}"
            title="Preview ${h(station)}">${h(point.name)} ${icon('ArrowUpRight', 13)}</button>`).join('')}
      </div></div>`).join('')}</section>`;
}

export function frontierDetails(c, e, site, plan) {
  const doors = frontierDoors(site, plan);
  return `<div class="frontier-details">
    ${doors.length ? `<section class="frontier-doors"><small class="caps">Enter a building</small>
      ${doors.map(d => `<button type="button" class="site-row" data-do="frontierEnter" data-id="${h(e.id)}"
        data-key="${h(e.atlasKey)}" data-door="${h(d.key)}">
        ${icon(d.station ? 'Route' : 'DoorOpen', 16)}
        <span><b>${h(d.name)}</b>${d.station ? '<small>Railway station</small>' : ''}</span>${icon('ArrowRight', 15)}
      </button>`).join('')}</section>` : ''}
    ${railBoard(c, e, site)}
    ${e.secret ? `<details><summary>${icon('Lock', 13)} DM lead</summary><p>${h(e.secret)}</p></details>` : ''}
  </div>`;
}
