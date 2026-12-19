import { h, held } from './shared.mjs';
import { groundRecord } from './atlas-scale.mjs';
import { charted, regions } from './frontier-boundaries.mjs';
import { frontierLayer } from './frontier-layer.mjs';
import { knownToParty } from './exploration.mjs';
import { kingdomsFor, mapSites, seatFor } from './kingdoms.mjs';

export const liveries = {
  frost: ['Glacier blue', '#244471', '#7dc0fb'],
  fern: ['Forest green', '#1a5340', '#77d581'],
  wine: ['Garnet', '#7a2237', '#f66975'],
  tide: ['Peacock teal', '#105467', '#4ddad4'],
  ember: ['Burnt orange', '#973a14', '#ffa739'],
  violet: ['Mulberry', '#503072', '#cd94ee'],
  ink: ['Obsidian', '#2e3341', '#b2bfd9'],
  ochre: ['Honey gold', '#805418', '#fce57e'],
};
export const devices = {
  stag: 'White stag',
  tree: 'Orchard tree',
  bell: 'Great bell',
  ship: 'High sail',
  sun: 'Sunburst',
  moon: 'Crescent',
  peak: 'Three peaks',
  tower: 'Keep',
};
const motifs = {
  stag: `<path d="M37 53 24 46 21 38l4 4 3-10 1 11 8 5-4-10 4 3 6 13-1 5zM63 53l13-7 3-8-4 4-3-10-1 11-8 5 4-10-4 3-6 13 1 5z"/>
 <path d="M43 56 32 52q3 10 11 10l3 13 4 3 4-3 3-13q8 0 11-10l-11 4-7-3z"/><path fill="#342834" d="m43 61 5 3-3 2zm14 0-5 3 3 2zm-9 12h4l-2 2z"/>`,
  tree: `<path d="M31 74q15-1 16-10L33 52l13 6 2-17h4l1 17 14-8-14 14q1 9 16 10l-14 1-5 4-5-4z"/>
 <path d="M27 58q-12-9 2-16-3-10 10-10 12-15 22 0 14-1 11 11 14 7 0 15l-9-3 7-11-14 7-6-16-6 16-15-7 8 11z"/>`,
  bell: `<path d="M29 64q7-5 8-17a13 13 0 0 1 26 0q1 12 8 17zm-2 3h46l-2 4H29zM45 73a5 5 0 0 0 10 0z"/>
 <path fill="none" stroke="currentColor" stroke-width="3" d="M46 35c-5-11 13-11 8 0M30 37q-8 7-4 19m44-19q8 7 4 19"/>
 <path d="M48 40q-4 3-5 17" stroke="#754325" fill="none" stroke-width="3"/>`,
  ship: `<path d="M26 61q22 6 49-2L64 71H36zM46 35 25 58h21zm6 1q14 6 17 20l-17 3q8-11 0-23zm-4-8h3v34h-3zm4 0 16 4-16 3z"/>
 <path stroke="currentColor" stroke-width="3" fill="none" d="M33 76q4 3 9 0t9 0 9 0 8 0"/>`,
  sun:
    `<circle cx="50" cy="53" r="13"/>` +
    Array.from(
      { length: 16 },
      (_, i) =>
        `<path transform="rotate(${i * 22.5} 50 53)" d="m47 38 3 ${i % 2 ? -6 : -12} 3 ${i % 2 ? 6 : 12}z"/>`,
    ).join(''),
  moon: `<path d="M57 30C19 45 45 87 73 58 60 97 5 58 36 35Q45 28 57 30ZM60 35l3 8 9 3-9 3-3 9-3-9-9-3 9-3z"/>`,
  peak: `<path fill-rule="evenodd" d="M20 65 35 40l4 7 11-20 12 22 5-7 14 23zm20-12 10-8 11 9-11-19zM32 69h36L50 78z"/>`,
  tower: `<path fill-rule="evenodd" d="M30 32h9v7h7v-7h8v7h7v-7h9v15l-5 4 2 22H33l2-22-5-4zm14 41h12V62q-6-9-12 0zm-2-26v8h4v-8zm12 0v8h4v-8z"/>`,
};
export const livery = (k) => (Object.hasOwn(liveries, k.colour) ? liveries[k.colour] : liveries.ink);
export function crest(k) {
  const [, base, light] = livery(k);
  const device = Object.hasOwn(motifs, k.device) ? motifs[k.device] : motifs.tower;
  return `<svg class="royal-seal" viewBox="0 0 100 110" aria-hidden="true">
 <g stroke="#281e17" stroke-width="2.5" stroke-linejoin="round">
 <path fill="#e2aa54" d="M31 25 25 6l14 9L50 2l11 13L75 6l-6 19Z"/>
 <path fill="#ffe2a1" d="M9 19q41 5 41-4 9 8 41 4-1 67-41 85Q10 86 9 19Z"/>
 <path fill="${base}" d="M15 25q17 2 35-4 18 6 35 4-1 56-35 73Q16 81 15 25Z"/></g>
 <path fill="${light}" opacity=".28" d="M16 26q17 2 34-4v75Q17 79 16 26Z"/>
 <path stroke="#fff1bc" stroke-width="1.5" stroke-dasharray="1 3" fill="none" d="M19 29q16 1 31-4 15 5 31 4-1 46-31 64Q20 75 19 29Z"/>
 <g fill="#321f18" color="#321f18" transform="translate(0 2)">${device}</g>
 <g fill="#ffe5a0" color="#ffe5a0">${device}</g>
 <path fill="#ffe5a0" d="m50 82 3 3-3 3-3-3zM28 11l5 8-1-5zm44 0-5 8 1-5z"/>
 <path fill="${base}" d="m50 7 4 5-4 5-4-5z"/></svg>`;
}

// Voronoi cells follow the nearest mapped holding. Use the same edge samples
// on neighbouring cells so changing allegiance cannot leave a gap between them.
function territory(p, all) {
  let ring = [
    [0, 0],
    [1500, 0],
    [1500, 1000],
    [0, 1000],
  ];
  for (const other of all) {
    if (other === p) continue;
    const a = other.x - p.x,
      b = other.y - p.y,
      limit = (a * (p.x + other.x) + b * (p.y + other.y)) / 2;
    const clipped = [];
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = ring[i],
        [u, v] = ring[(i + 1) % ring.length];
      const d = a * x + b * y - limit,
        f = a * u + b * v - limit;
      if (d <= 0) clipped.push([x, y]);
      if (d <= 0 !== f <= 0) clipped.push([x + ((u - x) * d) / (d - f), y + ((v - y) * d) / (d - f)]);
    }
    ring = clipped;
  }
  return ring;
}
const point = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
function inkedEdge([x, y], [u, v]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / 6));
  let d = '';
  for (let i = 1; i < steps; i++) {
    const a = x + ((u - x) * i) / steps,
      b = y + ((v - y) * i) / steps;
    const w = Math.min(1, i / 2, (steps - i) / 2, a / 6, b / 6, (1500 - a) / 6, (1000 - b) / 6);
    d +=
      'L' +
      point(
        a + w * (2 * Math.sin(b * 0.27) + 4 * Math.cos(a * 0.12 + b * 0.08)),
        b + w * (3 * Math.sin(a * 0.34) + 3 * Math.cos(b * 0.13 - a * 0.07)),
      );
  }
  return d + 'L' + point(u, v);
}
function borders(pins, realms) {
  // Large custom maps use the capital markers alone instead of a quadratic
  // partition over thousands of sites.
  if (pins.length > 400) return '';
  const territoryPaths = new Map(),
    edges = new Map();
  for (const p of pins) {
    const ring = territory(p, pins);
    let d = 'M' + point(...ring[0]);
    ring.forEach((start, i) => {
      const end = ring[(i + 1) % ring.length],
        path = inkedEdge(start, end);
      d += path;
      const edge = [point(...start), point(...end)].sort().join('/');
      const prev = edges.get(edge);
      if (prev) prev.draw = prev.owner !== p.owner;
      else edges.set(edge, { d: 'M' + point(...start) + path, owner: p.owner });
    });
    if (p.owner) territoryPaths.set(p.owner, (territoryPaths.get(p.owner) || '') + d + 'Z');
  }
  const outline = Array.from(edges.values())
    .filter((e) => e.draw)
    .map((e) => e.d)
    .join('');
  return `<svg class="realm-regions" viewBox="0 0 1500 1000" preserveAspectRatio="none" aria-hidden="true">
 <rect width="1500" height="1000" fill="#121916" opacity=".14"/>
 ${realms.map((k) => (territoryPaths.has(k.id) ? `<path d="${territoryPaths.get(k.id)}" fill="${livery(k)[2]}" fill-opacity=".29"/>` : '')).join('')}
 <path fill="none" stroke="#382414" opacity=".85" stroke-width="4" vector-effect="non-scaling-stroke" d="${outline}"/>
 <path fill="none" stroke="#ffdfa1" stroke-width="1.8" stroke-dasharray="6 3" vector-effect="non-scaling-stroke" d="${outline}"/>
 </svg>`;
}
export function politicalLayer(c, mapId, cam = {}) {
  const kingdoms = kingdomsFor(c, mapId);
  const record = groundRecord(c, mapId);
  const surveyed = charted(record);
  const sheet = surveyed ? frontierLayer(record, kingdoms, {livery,crest,political:cam.political}) : '';
  if (surveyed && !cam.political) return sheet;
  const sites = mapSites(c, mapId).filter((e) => held(e) && (!cam.hidden || knownToParty(c, e)));
  const owner = new Map(kingdoms.flatMap((k) => k.sites.map((s) => [s, k.id])));
  const pins = new Map();
  const seats = new Set();
  for (const e of sites) {
    const k = e.x + ' ' + e.y;
    if (!pins.has(k) || !pins.get(k).owner) pins.set(k, { x: e.x * 15, y: e.y * 10, owner: owner.get(e.id) });
  }
  const seals =
    cam.pins === false
      ? ''
      : kingdoms
          .map((k) => {
            if (surveyed && Object.hasOwn(regions,k.id)) return '';
            const members = sites.filter((e) => owner.get(e.id) === k.id);
            const seat = seatFor(k, members);
            if (!seat || (cam.hidden && k.capital && k.capital !== seat.id)) return '';
            seats.add(seat.id);
            return `<button type="button" class="realm-marker" data-do="kingdom" data-id="${h(k.id)}" aria-label="${h(k.name)}" style="left:${seat.x}%;top:${seat.y}%;--house:${livery(k)[1]}">
    ${crest(k)}<span>${h(k.name)}</span></button>`;
          })
          .join('');
  const dots =
    sites.length > 400 || cam.pins === false
      ? ''
      : sites
          .filter((e) => !seats.has(e.id))
          .map(
            (e) =>
              `<button type="button" class="realm-dot" data-do="detail" data-id="${h(e.id)}" aria-label="${h(e.name)}" style="left:${e.x}%;top:${e.y}%;--house:${owner.has(e.id) ? livery(kingdoms.find((k) => k.id === owner.get(e.id)))[1] : '#48453f'}"></button>`,
          )
          .join('');
  const zones=(c.simulation?.influence||[]).map(band=>{
    const site=sites.find(s=>s.id===band.site);
    if (!site || cam.influence===false || (band.contested && cam.disputes===false) ||
      c.simulation.fallen?.some(r=>r.group===band.group)) return '';
    const realm=kingdoms.find(k=>'kingdom/'+mapId+'/'+k.id===band.group);
    const faction=c.entries.find(e=>e.type==='faction' && 'faction/'+e.id===band.group);
    if (!realm && !faction) return '';
    const colour=band.contested?'#ef805d':realm?livery(realm)[2]:'#aee7bd';
    const span=3+band.strength*.22;
    return `<div class="sim-influence${band.contested?' contested':''}" style="top:${site.y}%;left:${site.x}%;width:${span}%;--ink:${colour}"><span>${h((realm||faction).name)} · ${band.contested?'Disputed':band.strength+'%'}</span></div>`;
  }).join('');
  return (surveyed ? sheet : borders([...pins.values()], kingdoms)) + zones + dots + seals;
}
