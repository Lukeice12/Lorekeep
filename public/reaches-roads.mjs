import { btn, h, icon } from './shared.mjs';
import { reachRegions, reachSites, capitalKey, keepKey, quarters, reachEntries } from './reaches.mjs';
import { atlasDistance } from './atlas-scale.mjs';
import { corners } from './interiors/districts.mjs';

const hub = new Map(reachRegions.map(r=>[r.key,r.hub]));
const info = new Map(reachSites.map(s=>[s.key,s]));
const spans = new Map(reachSites.filter(s=>s.kind==='bridge').map(s=>[s.direction,s.key]));
const gates = new Map(Object.entries(quarters).map(([key,[direction]])=>[direction,key]));
const roots = hub.get('west');

// Each rope walk reaches a house closer to the trunk. Moving a pin rethreads
// the walks. A removed pin can never leave a circular or dangling route.
export function ropeWalks(points) {
  const tree = points.find(e=>e.atlasKey===roots);
  const links = new Map();
  if (!tree) return links;
  const houses = points.filter(e=>e!==tree && info.get(e.atlasKey)?.kind==='treehouse');
  houses.sort((a,b)=>atlasDistance(a,tree)-atlasDistance(b,tree));
  const inside = [tree];
  for (const home of houses) {
    const next=inside.reduce((a,b)=>atlasDistance(home,a)<=atlasDistance(home,b)?a:b);
    links.set(home,next);
    inside.push(home);
  }
  return links;
}

// Inward paths always cross the bridge for the region and its actual city gate.
// If the DM deletes an essential crossing, don't suggest walking across open water.
export function roadsToCrown(points) {
  const places = new Map(points.map(e=>[e.atlasKey,e]));
  const links = ropeWalks(points);
  for (const e of points) {
    const site=info.get(e.atlasKey);
    if (!site || site.key===capitalKey || links.has(e)) continue;
    let key=capitalKey;
    if (site.kind==='bridge') key=gates.get(site.direction);
    else if (site.region!=='heart') key=site.hub ? spans.get(site.region) : hub.get(site.region);
    else if (corners[quarters[site.key]?.[0]]) key=gates.get(corners[quarters[site.key][0]][0]);
    const next=places.get(key);
    if (next) links.set(e,next);
  }
  return links;
}
function trace(links,start) {
  const route=[];
  for (let e=start;e && !route.includes(e);e=links.get(e)) {
    route.push(e);
    if(e.atlasKey===capitalKey)return route;
  }
  return [];
}
export function reachRoute(c,e) {
  return trace(roadsToCrown(reachEntries(c,e.mapId || 'main')),e);
}

export function connections(c,e) {
  const points=reachEntries(c,e.mapId || 'main');
  const links=roadsToCrown(points);
  const path=trace(links,e);
  const outward=[...links].filter(([a,b])=>b===e &&
    (a.atlasKey===keepKey || ['bridge','treehouse','district'].includes(info.get(a.atlasKey)?.kind) || info.get(a.atlasKey)?.hub))
    .map(([a])=>a);
  const crossings=e.atlasKey===capitalKey ? points.filter(p=>info.get(p.atlasKey)?.kind==='bridge' || quarters[p.atlasKey]) : [];
  const near=[...new Set([links.get(e),...crossings,...outward].filter(Boolean))];
  return `<section class="reach-roads">
    ${path.length>1 ? btn('reachRoute','Route','Route to '+path.at(-1).name,e.id) : ''}
    ${near.length ? `<small class="caps">Connecting routes</small><div class="row wrap">${near.map(p=>btn('siteScene',({treehouse:'Trees',castle:'Crown',district:'Building2'})[info.get(p.atlasKey)?.kind] || 'Signpost',p.name,p.id,'subtle')).join('')}</div>` : ''}
    ${e.secret?`<details><summary>${icon('Lock',13)} DM lead</summary><p>${h(e.secret)}</p></details>`:''}
  </section>`;
}
const lights = [[1222,454],[1233,476],[1256,447],[1216,463],[1260,480],[1128,465],[1314,475],[1318,502],[1178,426],[1386,432],[1061,408],[1076,385],[1099,413],[1200,307],[1274,332],[1355,206],[1389,231],[1354,187],[1066,488],[1452,372],[1465,349],[1418,309],[1180,338],[1113,364],[1204,537],[1234,551],[1153,563],[1091,523],[1444,575],[1470,536],[1421,609],[1412,625],[1360,533],[1218,627],[1287,608],[1258,593],[1103,608],[1140,682],[1324,653],[1495,616],[1373,385],[1299,404]];
export function reachLayer(points,cam,custom) {
  if(cam.hidden || cam.journey)return '';
  const trails=cam.pins && (!cam.category || cam.category==='Treehouses') ? [...ropeWalks(points)].map(([a,b])=>{
    const x=a.x*15.36, y=a.y*10.24, u=b.x*15.36, v=b.y*10.24;
    return 'M'+x+' '+y+' Q'+(x+u)/2+' '+((y+v)/2+Math.min(11,Math.abs(x-u)/8))+' '+u+' '+v;
  }).join(' ') : '';
  return (trails ? `<svg class="reach-walks" aria-hidden="true" viewBox="0 0 1536 1024" preserveAspectRatio="none" fill="none">
     <path vector-effect="non-scaling-stroke" stroke="#291906" stroke-width="4" d="${trails}"/>
     <path vector-effect="non-scaling-stroke" stroke="#ffe0a2" stroke-width="2.5" stroke-dasharray="2 2" d="${trails}"/>
  </svg>` : '') + (custom?'':`<div class="reach-lights" aria-hidden="true">${lights.map(([x,y],i)=>`<i style="left:${x/15.36}%;top:${y/10.24}%;animation-delay:-${(i*1.79)%4}s"></i>`).join('')}</div>`);
}
