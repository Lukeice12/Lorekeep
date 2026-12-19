import { h } from './shared.mjs';
import { plate } from './frontier-boundaries.mjs';
import { frontierBySlug } from './frontier-sites.mjs';
import { frontierLines } from './frontier-rails.mjs';

// Each six-up watercolour is decoded once, irrespective of how many towns
// are in view. The stamp, caption and depot all use the entry's live position.
const paintings = [
  ['northstar','frostvein','pinehook','sawyers-bend','cradle-pass','high-timber'],
  ['high-lariat','sunspur','cinder-bluff','sundown','longhorn','dry-gulch'],
  ['reedbank','port-mercy','silver-crown','flintlock','bluewater','tin-cup'],
  ['aurelia','goldenrod','briarvale','petalwharf','crown-meadow','pearl-orchard'],
  ['copperhead','dusthaven','cypress-landing','gators-rest','buckthorn','mudlark'],
  ['snowshoe','thimble-creek','elk-crossing','foxfire','dry-needle','pitch-camp'],
  ['calico-ford','yellowgrass','widows-well','red-wash','jackrabbit','dead-bell'],
  ['stillwater','heron-flats','chimney-pass','wolf-bell','apricot-bend','dove-trail'],
  ['sweetwater','lemon-hill','bellflower','kiln-pass','rattlesnake','mossbank'],
];
const stamps = new Map();
for (const [i,row] of paintings.entries()) for (const [cell,slug] of row.entries()) {
  const site = frontierBySlug.get(slug);
  const width = site.capital ? 112 : site.hub ? 87 : site.station ? 57 : 49;
  stamps.set(site.key,{...site, sheet:i+1, cell, width, drop:width*.20});
}
export const frontierPin = e => stamps.get(e.atlasKey);
const print = (sheet,cell) => `<img draggable="false" alt="" src="/art/frontier-${sheet}.png" style="left:-${cell%2*100}%;top:-${Math.floor(cell/2)*100}%">`;
const [W,H] = plate;
const position = (x,y) => `left:${x*100/W}%;top:${y*100/H}%`;
const coord = (e,site) => [e.x*W/100 + site.width*.14, e.y*H/100 + site.width*.16];

// The last illustration plate has individual rooflines and steam plumes,
// so measure its three gutters independently from the town plates.
const rollingStock = cell => {
  const [offset,height] = [[0,444],[448,400],[858,396]][Math.floor(cell/2)];
  return `<b style="aspect-ratio:627/${height}"><img draggable="false" alt="" src="/art/frontier-10.png" style="height:${125400/height}%;left:-${cell%2*100}%;top:-${offset*100/height}%"></b>`;
};
const depots = {snow:1,timber:0,prairie:2,canyon:2,delta:3,mountain:0,goldfields:0,orchard:3,desert:2,bayou:3};
function stopButton(e,site,x,y) {
  return `<button type="button" class="frontier-stop" data-do="frontierDoor" data-door="${h(site.station)}"
    data-id="${h(e.id)}" data-map="${h(e.mapId || 'main')}" aria-label="${h(site.station)} · ${h(e.name)}"
    title="${h(site.station)} · ${h(e.name)}" style="${position(x,y)}">${rollingStock(depots[site.theme])}<span>${h(site.station)}</span></button>`;
}

export function frontierLayer(points,cam) {
  if (!cam.pins) return '';
  const routes = cam.frontierRails !== false;
  const line = cam.category === 'Stations' && frontierLines.find(l=>l.name===cam.frontierLine);
  const stamps = [], stops = [], entries = new Map();
  for (const e of points) {
    const site = frontierPin(e);
    if (!site || (cam.hidden && !e.visible)) continue;
    if (line && !line.stops.includes(site.slug)) continue;
    if (site.station) entries.set(site.slug, e);
    if (cam.category && !(cam.category==='Stations' ? site.station : cam.category===(site.hub?'Cities':'Towns'))) continue;
    const {width,sheet,cell} = site;
    stamps.push(`<div class="frontier-site ${site.kind}" data-site="${h(e.id)}" title="${h(e.name)}"
      style="left:${e.x}%;top:${e.y}%;width:${width*100/W}%">${print(sheet,cell)}</div>`);
    if (routes && site.station && !cam.travel && !cam.journey) stops.push(stopButton(e,site,...coord(e,site)));
  }
  return `<div class="frontier-towns">${routes ? trackLayer(entries,line) : ''}${stamps.join('')}${stops.join('')}</div>`;
}

// Intermediate survey marks in plate pixels. Follow the passes and the
// lake's western saddle. Each row corresponds to one consecutive pair of
// stations. Stop positions come from the campaign, never these waypoints.
const bends = {
  divide: [
    [[597,225],[578,241],[564,274],[538,294]],
    [[466,295],[440,283],[393,279],[364,257],[334,250]],
    [[258,250],[235,279],[233,312],[257,334],[258,371],[275,399]],
    [[321,399],[353,383],[384,382],[424,409],[451,409]],
    [[503,401],[540,380],[565,380],[593,411]],
  ],
  prairie: [
    [[516,297],[538,319],[539,345],[514,362],[490,365],[469,384],[463,401]],
    [[505,402],[528,416],[542,453],[577,465],[580,486],[547,507],[516,512],[493,529],[496,540]],
    [[555,540],[578,554],[574,574],[546,589],[512,602],[508,632],[491,650]],
    [[487,674],[522,693],[538,715],[565,724],[591,725]],
    [[639,727],[648,744],[643,767],[629,777],[579,781],[561,810],[538,838]],
  ],
  cinder: [
    [[277,399],[251,431],[257,458],[241,484],[244,515],[278,535],[285,578],[303,598],[287,626],[289,652]],
    [[342,658],[358,642],[387,639],[430,673]],
  ],
  summit: [
    [[1439,249],[1411,234],[1380,237],[1349,210],[1323,212]],
    [[1276,212],[1258,203],[1229,205],[1195,231],[1168,235],[1129,215],[1092,217],[1071,241]],
    [[1014,241],[985,227],[950,235],[927,269]],
    [[876,274],[844,296],[852,326],[830,353],[825,383]],
  ],
  ore: [
    [[872,390],[884,411],[878,430],[846,452],[833,469]],
    [[834,515],[822,545],[834,566],[834,601]],
    [[880,614],[910,638],[923,668],[946,696]],
    [[1005,705],[1030,721],[1047,745],[1070,747],[1103,768]],
  ],
  cypress: [
    [[1167,766],[1198,752],[1210,728],[1236,715],[1263,731]],
    [[1318,731],[1333,742],[1335,780],[1317,795],[1323,825]],
  ],
  orchard: [
    [[1146,478],[1165,488],[1178,523],[1194,539]],
    [[1241,539],[1263,555],[1266,575],[1290,587]],
  ],
};
const point = p => p.map(n=>+n.toFixed(2)).join(' ');
const mid = (a,b) => a.map((n,i)=>(n+b[i])/2);
function railPath(start,via,end) {
  let d='M'+point(start);
  for (const [i,mark] of via.entries()) {
    const next = via[i+1] || end;
    d+=' Q'+point(mark)+' '+point(mid(mark,next));
  }
  return d+' L'+point(end);
}
export function frontierTracks(entries) {
  const legs = [];
  for (const line of frontierLines) for (const [i,to] of line.stops.slice(1).entries()) {
    const from = line.stops[i], a = entries.get(from), b = entries.get(to);
    if (!a || !b) continue;
    const s = frontierPin(a), t = frontierPin(b);
    const start = coord(a,s), end = coord(b,t);
    // Ease the whole line with small DM edits. A move across the map
    // should not leave a detour through an abandoned stop.
    const delta = (e,site)=>[e.x*W/100-site.x,e.y*H/100-site.y];
    const da = delta(a,s), db = delta(b,t);
    const via = Math.max(Math.hypot(...da),Math.hypot(...db))>95 ? [] :
      bends[line.id][i].map((p,j,marks)=>p.map((n,k)=>n+da[k]+(db[k]-da[k])*(j+1)/(marks.length+1)));
    legs.push({from,to,line:line.id, d:railPath(start,via,end),engine:engineAt(from,to,via)});
  }
  return legs;
}
// The tangent at the join of two quadratic curves follows the control
// points on either side. Keep the wheels on that join even after an edit.
const engines = {
  'northstar/frostvein':[1,4], 'pinehook/calico-ford':[1,5],
  'reedbank/port-mercy':[3,5], 'cinder-bluff/jackrabbit':[1,4],
  'aurelia/silver-crown':[5,5], 'copperhead/dusthaven':[2,4],
  'dusthaven/mossbank':[0,5], 'bellflower/petalwharf':[0,4],
};
function engineAt(a,b,via) {
  const spec = engines[a+'/'+b];
  if (!spec || !via.length) return '';
  const [index,cell] = spec, u=via[index], v=via[index+1];
  const [x,y]=mid(u,v), slope=(v[1]-u[1])/(v[0]-u[0]);
  return `<div class="frontier-engine" style="${position(x,y)};transform:translate(-50%,-88%) rotate(${Math.atan(slope)}rad)">${rollingStock(cell)}</div>`;
}
function trackLayer(entries,line) {
  const tracks = frontierTracks(entries).filter(t=>!line || line.id===t.line);
  if (!tracks.length) return '';
  // Ballast, transverse timber sleepers and paired iron rails. Shared paths
  // keep every stratum registered even at the tightest street zoom.
  return `<svg class="frontier-tracks" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <defs><g id="divide-railbed">
      ${tracks.map(({line,d})=>`<path data-line="${line}" d="${d}"/>`).join('')}
    </g></defs>
    ${line ? `<use href="#divide-railbed" stroke="${line.color}" stroke-width="9" stroke-opacity=".8" stroke-linecap="round"/>` : ''}
    <use href="#divide-railbed" stroke="#fddc98" stroke-width="5.4" stroke-opacity=".64" stroke-linecap="round"/>
    ${[['#442f23',4.9,'1.2 2.45'],['#332727',3.3],['#ffe8b7',2.1],['#8e6246',1.25]].map(([stroke,width,dash])=>
      `<use href="#divide-railbed" stroke="${stroke}" stroke-width="${width}" ${dash?`stroke-dasharray="${dash}"`:''}/>`).join('')}
    </svg>${tracks.map(t=>t.engine).join('')}`;
}
