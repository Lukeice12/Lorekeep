// A shared line belongs to both neighbours. Kingdoms can precede locations
// and moving a settlement never moves the mountains or the shoreline.
import { westShore, eastShore, lakeShore, islandShore, sheetWidth, sheetHeight } from './frontier-coasts.mjs';

export const plate = [sheetWidth, sheetHeight];
export const charted = record => record?.atlasPack === 'frontier' && !record.customArtwork;
const loop = text => text.trim().split(/\s+/).map(pair => pair.split(',').map(Number));
const coasts = {
  west: [loop(westShore)],
  east: [loop(eastShore),loop(lakeShore)],
  island: [loop(islandShore)],
};
export const coastline = Object.fromEntries(Object.entries(coasts).map(([name, paths]) =>
  [name, paths.map(path => 'M' + path.join(' ') + 'Z').join('')]));

const W = sheetWidth, H = sheetHeight;
const ridge = [359,331], fork = [338,596], bend = [563,609];
const lines = [
  // West. The ice line, the eastern limit of the pines and the river plain.
  [[0,325],[116,315],[157,303],[192,306],[232,292],[257,294],[293,309],[323,310],ridge],
  [ridge,[403,348],[437,345],[472,354],[517,361],[543,351],[579,339],[618,341],[646,325],[680,331],[706,323],[W,315]],
  [ridge,[338,355],[373,371],[392,396],[417,403],[410,420],[446,439],[483,455],[451,469],[417,487],[400,510],[416,534],[376,546],[354,570],[321,579],fork],
  [[0,610],[79,574],[119,562],[155,546],[193,550],[223,564],[255,574],[286,584],fork],
  [fork,[371,598],[407,611],[454,612],[491,623],[532,624],bend],
  [bend,[594,602],[627,592],[651,577],[673,581],[710,565],[W,537]],
  [bend,[550,624],[573,642],[610,662],[622,681],[593,702],[551,705],[507,726],[478,730],[447,751],[436,785],[413,807],[364,817],[347,853],[330,H]],
  // East. Each of the four divisions stops at the lake.
  [[1240,0],[1257,89],[1234,122],[1208,142],[1186,157],[1157,174],[1140,188],[1167,206],[1153,236],[1169,245],[1179,305]],
  [[0,562],[788,554],[826,532],[850,543],[884,552],[933,545]],
  [[1492,440],[1574,417],[1599,422],[1625,408],[W,401]],
  [[1228,632],[1236,687],[1219,710],[1203,751],[1163,770],[1151,796],[1119,812],[1109,851],[1093,H]],
];

// Signed indices trace each line forwards or backwards. Close the polygons
// in the sea, then clip to the actual land, including the hole for the lake.
const center = [1210,487];
export const regions = {
  wintermark: ['west',[378,176], [1,2,[W,0],[0,0]]],
  blackpine:  ['west',[242,440], [1,3,-4]],
  palomera:   ['west',[593,461], [2,-6,-5,-3]],
  'red-mesa': ['west',[248,701], [4,5,7,[0,H]]],
  larkwater:  ['west',[586,776], [6,[W,H],-7]],
  silverfell: ['east',[1008,199], [8,center,-9,[0,0]]],
  amberleigh: ['east',[1387,186], [-8,[W,0],-10,center]],
  rosemere:   ['island',center, [[0,0],[W,0],[W,H],[0,H]]],
  brassrock:  ['east',[1022,746], [9,center,11,[0,H]]],
  willowbend: ['east',[1375,742], [10,[W,H],-11,center]],
};

const keyOf = ([x,y]) => x+'-'+y;
const points = new Map();
for (const line of lines) for (const point of line)
  if (landAt(point) &&
      (line[0] !== point && line.at(-1) !== point || [ridge,fork,bend].includes(point)))
    points.set(keyOf(point), point);
for (const [id,[,anchor]] of Object.entries(regions)) points.set(id,anchor);
export const handles = [...points].map(([key,point])=>({key,point,label:Object.hasOwn(regions,key)}));
export function surveyGeometry(changes = {}) {
  const edges = lines.map(line => line.map(p => changes[keyOf(p)] ?? p));
  const records = {};
  for (const [id,[land,anchor,contour]] of Object.entries(regions)) {
    const polygon = contour.flatMap(step => Array.isArray(step) ? [step] :
      step > 0 ? edges[step-1] : edges[-step-1].slice().reverse());
    records[id] = { land, anchor:changes[id] ?? anchor, polygon };
  }
  return { edges, records };
}

function contains(polygon,[x,y]) {
  let inside = false;
  for(let i=0, j=polygon.length-1;i<polygon.length;j=i++) {
    const [a,b]=polygon[i], [u,v]=polygon[j];
    if ((b>y) !== (v>y) && x < (u-a)*(y-b)/(v-b)+a) inside=!inside;
  }
  return inside;
}
export function landAt(point) {
  for (const [land, [outer,lake]] of Object.entries(coasts))
    if (contains(outer,point) && (!lake || !contains(lake,point))) return land;
  return '';
}
export function territoryAt(records, point) {
  const land=landAt(point);
  return land && Object.keys(records).find(id => records[id].land===land && contains(records[id].polygon,point));
}
export function validSurvey(changes) {
  if (changes === undefined) return true;
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) return false;
  for (const [key,x] of Object.entries(changes)) {
    if (!points.has(key) || !Array.isArray(x) || x.length!==2 ||
        !x.every((v,i)=>Number.isFinite(v) && v>=0 && v<=plate[i]) ||
        landAt(x)!==landAt(points.get(key))) return false;
  }
  if (new Set(handles.map(({key,point}) => keyOf(changes[key] ?? point))).size !== handles.length) return false;
  const {records,edges} = surveyGeometry(changes);
  for (const [id,region] of Object.entries(records))
    if (territoryAt(records,region.anchor)!==id) return false;
  // Reject crossing or doubled-back borders. Lines from opposite continents
  // can overlap in open water, so only check within the same landmass.
  const side=([x,y],[u,v],[p,q])=>(u-x)*(q-y)-(v-y)*(p-x);
  const same=(a,b)=>a[0]===b[0] && a[1]===b[1];
  for (const group of [edges.slice(0,7),edges.slice(7)]) {
    const seen=[];
    for (const line of group) for(let j=1;j<line.length;j++) {
      const a=line[j-1],b=line[j];
      if (same(a,b)) return false;
      for(const [u,v] of seen) {
        if (same(a,u)||same(a,v)||same(b,u)||same(b,v)) {
          const [join,toward] = same(a,u)||same(a,v) ? [a,b] : [b,a];
          const other = same(join,u) ? v : u;
          if (!side(join,toward,other) && (toward[0]-join[0])*(other[0]-join[0])+
              (toward[1]-join[1])*(other[1]-join[1])>0) return false;
          continue;
        }
        if (Math.max(a[0],b[0])<Math.min(u[0],v[0])||Math.min(a[0],b[0])>Math.max(u[0],v[0])||
            Math.max(a[1],b[1])<Math.min(u[1],v[1])||Math.min(a[1],b[1])>Math.max(u[1],v[1])) continue;
        if (side(a,b,u)*side(a,b,v)<=0 && side(u,v,a)*side(u,v,b)<=0) return false;
      }
      seen.push([a,b]);
    }
  }
  return true;
}
