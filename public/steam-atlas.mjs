import { createCampaign, id } from './shared.mjs';
import { groundRecord } from './atlas-scale.mjs';
import { steamLore, steamAliases } from './steam-lore.mjs';
import { makePlan, mapSize } from './interiors/model.mjs';
import { realmQuarterKey } from './interiors/realm-maps.mjs';
import { makeSteamCity } from './interiors/steam-cities.mjs';
import { makeSteamDungeon } from './interiors/steam-depths.mjs';
import { dressSteamDepths } from './interiors/steam-dress-depths.mjs';
import { dressSteamQuarter } from './interiors/steam-dress-quarters.mjs';
import { dressSteamExcursion } from './interiors/steam-dress-excursions.mjs';
import { connectMaps } from './interiors/workshop.mjs';

export const steamName = 'The Age of Steam';
export const steamArt = '/art/steam-world.png';
export const isSteam = (c, mapId) => groundRecord(c,mapId)?.atlasPack === 'steam';
export const findSteam = c => isSteam(c,'main') ? 'main' : c.maps?.find(m => m.atlasPack==='steam')?.id;
export const steamWidth = 1672, steamHeight = 941;

// Coordinates are taken on the painted streets. The name sits below the
// landmark at overview scale while travel and vision use its actual position.
// Columns are x, y, vertical offset for the label, and region.
export const steamRegions = ['Western Lowlands','Glacier Range','Central Basin','Southern Snowfields','Eastern Coast'];
export const plates = {
  kana:             [187,690,129,0],
  'sky-tower':      [86,163,-115,0],
  granda:           [409,249,42,0],
  ahenia:           [476,385,30,0],
  graindonedain:    [568,103,59,1],
  'great-scar':     [539,264,9,1],
  nym:              [1189,97,46,1],
  akhmedella:       [807,237,43,2],
  'holy-city':      [671,372,61,2],
  'city-of-rain':   [888,414,49,2],
  'city-of-blood':  [1090,478,61,2],
  leinum:           [707,605,39,3],
  xinagaom:         [563,762,42,3],
  satus:            [832,767,39,3],
  vernie:           [1215,293,46,4],
  'drowned-eye':    [1064,181,30,4],
  zenopolitan:      [1545,178,66,4],
  purlpurn:         [1392,473,53,4],
  lilium:           [1140,687,55,4],
  dashnormantica:   [1444,750,83,4],
};
const related = {
  kana:['sky-tower'], 'sky-tower':['kana'], vernie:['drowned-eye'], 'drowned-eye':['vernie'],
  'great-scar':['graindonedain','ahenia'], graindonedain:['great-scar'], ahenia:['great-scar'],
};
const dungeon = slug => slug==='sky-tower' || slug==='drowned-eye';
const scar = 'great-scar';

const venues={
  kana:['steam'],graindonedain:['elven'],granda:['seaside'],ahenia:['roadside'],akhmedella:['hookah'],
  'holy-city':['hotel'],'city-of-rain':['city'],'city-of-blood':['vampire','syndicate'],
  xinagaom:['tea'],satus:['orcish'],vernie:['adventurer'],nym:['dwarven'],zenopolitan:['beastfolk'],dashnormantica:['pirate'],
};
export function steamGuides(templates) {
  return new Map(Object.entries(steamLore).map(([slug,site]) => {
    const key='steam-'+slug;
    const quarter=templates.get(realmQuarterKey(slug));
    const category=dungeon(slug)?'Dungeons':slug===scar?'Landmarks':'Cities';
    const main={key, name:site.name, category, count:dungeon(slug)?7:null,
      theme:dungeon(slug)?'Dungeon':slug===scar?'Chasm':'City and interiors'};
    return [key,{ ...site, key, slug, steam:true, hub:true, province:steamRegions[plates[slug][3]],
      kind: dungeon(slug)?'dungeon':slug===scar?'landmark':'city',
      aliases:steamAliases[slug], related:(related[slug] || []).map(k=>'steam-'+k), addresses:[],
      maps:[main,...(quarter?[quarter]:[]),...(venues[slug]||[]).map(k=>templates.get(k)),...site.extras.filter(k=>slug!==scar || k!=='scarlet-rift').map(k=>templates.get(k))] }];
  }));
}

// The original layouts remain reproducible for comparing previously opened
// floors with the stock pieces they were created from. Ordinary callers
// always get the dressed plan, including optional maps at this stop.
export const steamDecorVersion=1;
export function buildSteamMap(slug,e,key=e.atlasKey||'steam-'+slug,{decorate=true}={}) {
  const main=key==='steam-'+slug;
  const source=main?'scarlet-rift':key;
  const plan=!main||slug===scar ? makePlan(source,main?e.name:'',...mapSize(source),e.id,false).plan
    : dungeon(slug) ? makeSteamDungeon(slug,e.id,e.name,{decorate}) : makeSteamCity(slug,e.id,e.name,{decorate});
  plan.atlasTemplate=key;
  if(decorate){
    if(!main||slug===scar){
      if(slug===scar||dungeon(slug))dressSteamDepths(plan,slug,key);
      else if(key.startsWith('realm-quarter-')||(venues[slug]||[]).includes(key))dressSteamQuarter(plan,slug,key);
      else dressSteamExcursion(plan,slug,key);
    }
    plan.steamDecor=steamDecorVersion;
  }
  if(main||key.startsWith('realm-quarter-'))
    for(const f of plan.floors)f.exploration??={mode:'party',radius:8,movement:'ask',remember:true};
  return plan;
}

function passage(plan,slug) {
  for (const f of plan.floors) {
    const anchor=f.objects.find(o=>o.steamLink===slug);
    if (anchor) return {bid:plan.id, fid:f.id, anchorId:anchor.id};
  }
  throw Error('Missing passage to '+slug);
}

export function addSteam(c, image=steamArt, main=false) {
  if (findSteam(c)) throw Error('This campaign already has an Age of Steam atlas.');
  const mapId=main?'main':id();
  if (main) Object.assign(c,{map:image,atlasPack:'steam'});
  else (c.maps ??= []).push({id:mapId,name:steamName,image,atlasPack:'steam'});
  const locations={};
  for (const [slug, [x,y,,region]] of Object.entries(plates)) {
    const {name,summary,secret}=steamLore[slug];
    const icon=slug==='sky-tower'?'tower':slug==='drowned-eye'?'cave':slug===scar?'ruins':'castle';
    const e={id:id(),type:'location',name,atlasKey:'steam-'+slug,mapId,icon,
      x:100*x/steamWidth,y:100*y/steamHeight,summary,secret,visible:false,notes:'',
      tags:[steamRegions[region],dungeon(slug)?'Dungeon':slug===scar?'Landmark':'City']};
    locations[slug]=e;
    c.entries.push(e);
  }
  // These two need persistent IDs from the outset for the reciprocal gate.
  // All other locations are instantiated on entry, just like the other atlases.
  const town=buildSteamMap('kana',locations.kana);
  const tower=buildSteamMap('sky-tower',locations['sky-tower']);
  (c.interiors ??= []).push(town,tower);
  connectMaps(c,passage(town,'sky-tower'),passage(tower,'kana'),true);
  return mapId;
}
export function steamCampaign(image=steamArt,name=steamName) {
  const c=createCampaign(name,steamName);
  addSteam(c,image,true);
  return c;
}
