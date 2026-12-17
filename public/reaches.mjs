// The Four Reaches. This module and its geography are part of the DM atlas.
import { createCampaign, id, held } from './shared.mjs';
import { groundRecord } from './atlas-scale.mjs';
import { reachSites, reachRegions, reachAnchors } from './meridian-lore.mjs';
import { makeReachScene } from './interiors/reaches-scenes.mjs';
import { makeDistrict } from './interiors/district-plans.mjs';
import { attachDistricts } from './interiors/districts.mjs';

export const reachesName = 'The Four Reaches';
export const reachesArt = '/art/reaches.png';
export const reachesCover = '/art/reaches-cover.png';
export const capitalKey = 'reach-wintercrown';
export const keepKey = 'reach-glass-keep';
export const isReaches = (c, mapId = 'main') => groundRecord(c,mapId)?.atlasPack === 'reaches';
export const findReaches = c => isReaches(c) ? 'main' : c.maps?.find(m => m.atlasPack === 'reaches')?.id;

export { reachSites, reachRegions };

const byRegion = new Map(reachRegions.map(r=>[r.key,r]));
const ties = [
  ['heart','north','Rivals'],['heart','west','Trading'],['heart','east','Allied'],
  ['heart','south','Trading'],['east','west','Trading'],['south','north','At war'],
  ['south','west','Rivals'],['north','east','Trading'],
];
function governments(entries) {
  return reachRegions.map(({key,hub,...region})=>({
    ...region, id:'reach-'+key,
    capital:entries.find(e=>e.atlasKey===hub).id,
    sites:entries.filter(e=>e.tags[0]===region.name).map(e=>e.id),
    relations:ties.filter(([a,b])=>a===key || b===key).map(([a,b,status])=>({
      id:'reach-'+(key===a?b:a),status,
    })),
  }));
}

const categoryByKind = {
  city:'Cities', town:'Towns', village:'Villages', farm:'Farms', treehouse:'Treehouses',
  bridge:'Bridges', castle:'Castles', dungeon:'Dungeons', encounter:'Encounters', camp:'Camps',
  district:'Districts', convoy:'Convoys',
  canal:'Waterways', dock:'Waterways', port:'Waterways', station:'Stations',
  forge:'Industry', foundry:'Industry', mine:'Industry', mill:'Industry', workshop:'Industry',
  tower:'Landmarks', gate:'Landmarks', fort:'Landmarks', outpost:'Landmarks', shrine:'Landmarks',
  ruins:'Landmarks', roost:'Landmarks', garden:'Landmarks',
  ...Object.fromEntries(['ravine','crater','pass','oasis','path','grove','cave','marsh','lake','glacier','waterfall']
    .map(kind=>[kind,'Wilderness'])),
};
const signs = {
  city:'castle', town:'town', village:'town', treehouse:'trees', castle:'castle', district:'town',
  garden:'trees', forest:'trees', gate:'tower', tower:'tower', station:'tower', forge:'tower',
  ruin:'ruins', ruins:'ruins', dungeon:'cave', shrine:'temple', temple:'temple', dock:'anchor',
  port:'anchor', pass:'mountain', lake:'anchor', mine:'mountain', camp:'pin',
};
export const quarters = {
  'reach-vigil-square':['north','military'],
  'reach-nine-stoves':['northeast','residential'],
  'reach-sleetmarket':['east','market'],
  'reach-silver-ward':['southeast','temple'],
  'reach-blue-parade':['south','entertainment'],
  'reach-lampblack-row':['southwest','slums'],
  'reach-underloom':['west','artisans'],
  'reach-ermine-stairs':['northwest','noble'],
};

function winterWard(site,entry) {
  const [,kind]=quarters[site.key];
  const plan=makeDistrict(kind,{name:entry.name,seed:site.key,locationId:entry.id});
  const street=plan.floors[0];
  street.name=site.name+' streets';
  // Keep the walkable paving, indoor surfaces and waterways in each layout.
  const frost=new Set(['grass','meadow','field','scrub','mud','mossland','sandstone']);
  for(const o of street.objects) {
    if(o.kind==='floor' && (o.layer==='ground' || frost.has(o.style)))o.style='snow';
    if(o.kind==='prop' && ['roof-thatch','roof-pine','roof-clay'].includes(o.asset))o.asset='roof-frost';
    if(o.kind==='prop' && ['fir','pine-tree','tree','palm'].includes(o.asset))o.asset='snow-fir';
  }
  return plan;
}

// Each district retains its own world pin. An atlas visit and a walk through
// the gate lead to the very same editable buildings, tokens and fog.
function connectCapital(c,entries) {
  const plans=new Map();
  const get=key=>{
    const entry=entries.find(e=>e.atlasKey===key);
    const plan=buildReachMap(reachSites.find(s=>s.key===key),entry);
    (c.interiors??=[]).push(plan);
    plans.set(key,plan);
    return plan;
  };
  const center=get(capitalKey);
  const wards=Object.entries(quarters).map(([key,[dir]])=>({dir,existingId:get(key).id}));
  attachDistricts(c,center.id,wards);
  for(const [key,[,kind]] of Object.entries(quarters)) plans.get(key).district.kind=kind;
  for(const span of reachSites.filter(site=>site.kind==='bridge')) {
    const dir=span.direction;
    const ward=Object.keys(quarters).find(k=>quarters[k][0]===dir);
    const bridge=get(span.key), hub=get(byRegion.get(dir).hub);
    attachDistricts(c,plans.get(ward).id,[{dir,existingId:bridge.id}]);
    attachDistricts(c,bridge.id,[{dir,existingId:hub.id}]);
  }
}
export const reachesCount = reachSites.length;
export function reachGuides(templates, addresses) {
  const guides=new Map();
  for(const site of reachSites) {
    const region=byRegion.get(site.region);
    const ref=templates.get(site.template);
    // Classify the world site itself. For instance, a canal may have a town
    // layout or an underground lock without being a town or a dungeon.
    const category=categoryByKind[site.kind] || 'Interiors';
    const bespoke=site.hub || quarters[site.key] || ['bridge','castle','treehouse','farm','convoy'].includes(site.kind) ||
      (site.region==='east' && ['town','village'].includes(site.kind));
    const main={...ref,key:site.key,name:site.name,category,theme:site.kind,description:site.summary,
      buildings:bespoke?undefined:ref.buildings, count:bespoke?null:ref.count, type:bespoke?undefined:ref.type};
    const maps=[main,...site.extras.map(k=>templates.get(k))];
    guides.set(site.key,{...site,province:region.name,regionSummary:region.summary,maps,
      addresses:bespoke?[]:(addresses.get(site.template)||[])});
  }
  return guides;
}

export function addReaches(c, image = reachesArt, main = false) {
  if(findReaches(c))throw Error('This campaign already has a Four Reaches atlas.');
  const mapId = main ? 'main' : id();
  const entries = reachSites.map(site=>{
    const [x,y]=reachAnchors[site.key];
    return {id:id(), type:'location', name:site.name, atlasKey:site.key, mapId,
      icon:signs[site.kind] || 'pin', x:+(100*x/1536).toFixed(4), y:+(100*y/1024).toFixed(4),
      summary:site.summary, secret:site.secret, notes:'', visible:false,
      tags:[byRegion.get(site.region).name, site.kind, ...(site.direction?[site.direction]:[])]};
  });
  const record=main ? c : {id:mapId,name:reachesName,image};
  if(main)c.map=image;
  else (c.maps??=[]).push(record);
  record.atlasPack='reaches';
  record.kingdoms=governments(entries);
  c.entries.push(...entries);
  // Materialize the connected crossing. The rest are lazy references until
  // entered, including the hundreds of secondary local maps.
  connectCapital(c,entries);
  return mapId;
}
export function reachesCampaign(image=reachesArt,name=reachesName) {
  const c=createCampaign(name,reachesName);
  addReaches(c,image,true);
  return c;
}
export function buildReachMap(site,entry) {
  const plan=quarters[site.key]?winterWard(site,entry):makeReachScene(site,entry.id,entry.name);
  for (const f of plan.floors) f.exploration??={mode:'party',radius:8,movement:'ask',remember:true};
  plan.atlasTemplate=entry.atlasKey;
  return plan;
}

// The same interiors are accessible both by their atlas pin and by walking
// through the capital gates. Removing the city leaves a playable standalone keep.
export function linkedKeep(c,e) {
  if(e?.atlasKey!==keepKey)return;
  const town=c.entries.find(t=>t.mapId===e.mapId&&t.atlasKey===capitalKey);
  if(!town)return;
  return c.interiors?.find(p=>p.locationId===town.id && p.atlasTemplate===capitalKey &&
    p.floors.some(f=>f.addressKey===keepKey));
}
export function reachEntries(c,mapId) {
  return c.entries.filter(e=>e.type==='location' && (e.mapId||'main')===mapId && held(e));
}

