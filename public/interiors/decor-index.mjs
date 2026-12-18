// Theme names also serve as the vocabulary for brushes and auto furnishing.
import { props,propMetadata } from './props.mjs';
import { finishes } from './decor-finish.mjs';
import { trades,townDistricts,fieldTypes,transports } from './decor-themes.mjs';
import { isLightSource } from './light-sources.mjs';
export const cultures={
  human:'Human',elven:'Elven','dark-elf':'Dark elf','wood-elf':'Wood elf','high-elf':'High elf',
  dwarven:'Dwarven',beastfolk:'Beastfolk',orcish:'Orcish',goblin:'Goblin',halfling:'Halfling',
  gnomish:'Gnomish',dragonborn:'Dragonborn',tiefling:'Tiefling',celestial:'Celestial',undead:'Undead',
  vampiric:'Vampiric',pirate:'Pirate',nomadic:'Nomadic',japanese:'Japanese-inspired',desert:'Desert kingdoms',
  steampunk:'Steampunk',tribal:'Tribal',
};
export const biomes={
  forest:'Temperate forest',ancient:'Ancient forest',elven:'Elven woods',autumn:'Autumn woodland',pine:'Pine forest',
  snow:'Snowy forest',glacier:'Glacier',grassland:'Grassland',savanna:'Savanna',desert:'Desert',badlands:'Badlands',
  jungle:'Tropical jungle',beach:'Beach',swamp:'Swamp',mountain:'Mountain',volcanic:'Volcanic',cavern:'Underground',
  feywild:'Feywild',corrupted:'Corrupted earth',haunted:'Haunted forest',bloodlands:'Bloodlands',
  crystal:'Crystal fields',underwater:'Underwater',sky:'Floating islands',
};
export const dungeonThemes={
  ancient:'Ancient stone',castle:'Abandoned castle',prison:'Prison',necromancer:'Necromancer’s lair',
  vampire:'Vampire crypt',elven:'Elven ruins',dwarven:'Dwarven hold',goblin:'Goblin cave',orc:'Orc stronghold',
  dragon:'Dragon’s hoard',spider:'Spider nest',cult:'Cult temple',demon:'Demonic fortress',celestial:'Celestial trial',
  ice:'Frozen cavern',volcano:'Volcanic depths',crystal:'Crystal cavern',underwater:'Underwater temple',sunken:'Sunken city',
  organic:'Living dungeon',mushroom:'Fungus cavern',laboratory:'Lost laboratory',factory:'Steam factory',clockwork:'Clockwork tower',
  academy:'Ancient academy',sewer:'Sewers',thieves:'Thieves’ guild',desert:'Desert tomb',shrine:'Mountain shrine',void:'Dimensional void',
};
export const settings={
  kana:'Kana',graindonedain:'Graindonedain',granda:'Granda',ahenia:'Ahenia',akhmedella:'Akhmedella',holy:'The Holy City',
  rain:'City of Rain',blood:'City of Blood',leinum:'Leinum',xinagaom:'Xinagaom',satus:'Satus',lilium:'Lilium',vernie:'Vernie',
  purlpurn:'Purlpurn',nym:'Nym',zenopolitan:'Zenopolitan',dashnormantica:'Dashnormantica',
};
export const living={poor:'Impoverished',working:'Working class',comfortable:'Comfortable',wealthy:'Wealthy',noble:'Noble',royal:'Royal'};
export const sizes={tiny:'Small · 1 square or less',medium:'Medium · over 1 to 3',large:'Large · over 3 to 6',huge:'Huge · over 6'};
export const lightingFilter={yes:'Light sources',no:'No light'};
export const rooms={
  home:'Homes & inns',tavern:'Taverns & dining',shop:'Shops & markets',forge:'Workshops & industry',arcane:'Scholarship & magic',
  temple:'Religion & shrines',palace:'Court & nobles',wild:'Wilderness',dungeon:'Dungeons',farm:'Farms & camps',street:'City streets',water:'Ships & docks',
};
const venues={
  home:/bed|bath|living|home|house|cottage|noble|storage|textile|seating|chair|sofa|counter|pantry|kitchen|dresser|stool|table|wardrobe|bench|guest/,
  tavern:/tavern|dining|drink|\bbar\b|\binn\b|beer|ale\b|wine|gambl|tapas|meal|\bfood\b|barrel|kitchen|bottle|carafe|taproom|public house|stage|music|banquet|restaurant|tea house|stool/,
  shop:/shop|market|vendor|merch|trade|merchant|food|stall|display|provision|shelf|retail|counter|store|shopfront|booth|shelves|scale|bolt|showcase/,
  forge:/smith|artisan|workshop|forge|industry|industrial|factory|machine|foundry|mill|steam|engine|pressur|tool|gear|factory|furnace|anvil|loom|clockwork/,
  arcane:/wizard|spell|arcana|magic|alchemy|arcane|sorcer|alchem|potion|ley |study|book|library|crystal|ritual|academy|research|school/,
  temple:/shrine|temple|sacred|holy|cathedral|prayer|tomb|altar|statue|offering|religio|ceremon|deity|incense|votive|funeral|monastery/,
  palace:/noble|velvet|royal|court|queen|king|ceremon|gold\b|imperial|throne|palace|castle|ballroom|council/,
  wild:/wild|outdoors|terrain|nature|tree|shrub|scatter|plant|jungle|forest|vegetation|lake|rock|mountain|undergrowth/,
  dungeon:/dungeon|depth|trap|prison|cult\b|rubble|monster|skull|skeleton|undead|tomb|remains|dead|boss|haunted|brazier|altar|chest/,
  farm:/farm|camp|country|orchard|\btent\b|cart\b|rural|straw|stable|hay|fishing|nomad|harvest|grain|wagon|village/,
  street:/town|city|roof|outdoor|street|market|sign|bench|well|carriage|bridge|road|railway|streetlamp|gate|public/,
  water:/coast|sea\b|sail|boat|dock|river|seafood|ship|harbour|water|harbor|nautical|beach|pirate|bridge|coral/,
};
export const filterFields={culture:cultures,biome:biomes,setting:settings,dungeon:dungeonThemes,venue:rooms,wealth:living,
  trade:trades,district:townDistricts,field:fieldTypes,transport:transports,
  material:{...finishes,wood:'Wood',metal:'Metal',glass:'Glass',bone:'Bone',cloth:'Textile',leather:'Leather',rope:'Rope',paper:'Paper',plant:'Plant'},
  size:sizes,lit:lightingFilter};
export const filterTitles={culture:'Culture',biome:'Biome',setting:'City',dungeon:'Dungeon',venue:'Place',wealth:'Wealth',trade:'Shop',district:'District',field:'Outdoor scene',transport:'Transport',material:'Material',size:'Size',lit:'Lighting'};
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const byWord=s=>clean(s).split(' ').filter(Boolean);
const rank=keys=>Object.fromEntries(keys.split(' ').map((k,i)=>[k,i+1]));
const common=rank('table chair bed barrel rug bookcase armchair round-table chest plant candles sofa fireplace stairs desk stool bench wardrobe bread candelabra crate');
const label=(key,r)=>filterFields[key]?.[r[key]]||'';
const lookup=new WeakMap();
export function identify(row) {
  if(lookup.has(row))return lookup.get(row);
  const fields={};
  const text=clean([row.id,row.name,row.category,row.role,row.material,row.wealth,...row.tags,
    ...['culture','biome','setting','dungeon','wealth','trade','district','field','transport'].map(k=>label(k,row))].filter(Boolean).join(' '));
  const terms=new Set(byWord(text));
  for (const k of ['culture','biome','setting','dungeon','wealth','trade','district','field','transport']){
    fields[k]=[row[k]].flat().filter(Boolean);
    if(k==='culture'&&!row.culture)for(const id in cultures)if(terms.has(id))fields[k].push(id);
    if(k==='setting'&&!row.setting)for(const id in settings)if(terms.has(id)&&!['rain','blood','holy'].includes(id))fields[k].push(id);
  }
  fields.venue=Object.keys(venues).filter(k=>venues[k].test(text));
  if(row.trade)fields.venue.push('shop');
  if(row.district||row.setting)fields.venue.push('street');
  if(row.field==='farm'||row.field==='camp')fields.venue.push('farm');
  if(row.dungeon)fields.venue.push('dungeon');
  if(terms.has('beastman')||terms.has('beastfolk'))terms.add('beastman');
  if(terms.has('elven'))terms.add('elf');
  if(terms.has('dwarven'))terms.add('dwarf');
  if(terms.has('orcish'))terms.add('orc');
  if(!fields.wealth.length&&/ruined|battered|straw|makeshift|poor|slum|torn/.test(text))fields.wealth.push('poor');
  const longest=Math.max(row.w,row.h);
  fields.size=[longest<=1?'tiny':longest<=3?'medium':longest<=6?'large':'huge'];
  fields.lit=[isLightSource({kind:'prop',asset:row.id})?'yes':'no'];
  fields.material=Object.keys(filterFields.material).filter(k=>terms.has(k));
  if(/timber|plank|walnut|bamboo|pine|oak|wooden|wood\b|bark/.test(text))fields.material.push('wood');
  if(/brass|steel|bronze|gold|iron|metal|silver|copper/.test(text))fields.material.push('metal');
  if(/stone|marble|slate|brick|granite/.test(text))fields.material.push('stone');
  if(/silk|linen|fabric|cotton|velvet|rug|weave|banner|carpet/.test(text))fields.material.push('cloth');
  if(/leaf|flower|tree|grass|herb|shrub|plant/.test(text))fields.material.push('plant');
  fields.search=[...terms].join(' ')+' '+fields.material.join(' ')+' '+fields.wealth.join(' ');
  lookup.set(row,fields);return fields;
}
export function lookupDecor(list,query='',filters={},category='',allowed=null) {
  const tokens=byWord(query), picks=Object.entries(filters).filter(([k,v])=>v&&Object.hasOwn(filterFields,k));
  return list.filter(r=>{
    if(category&&category!==r.category||allowed&&!allowed.has(r.id))return false;
    if(!tokens.length&&!picks.length)return true;
    const item=identify(r);return tokens.every(t=>item.search.includes(t)) && picks.every(([k,v])=>item[k]?.includes(v));
  });
}
export const commonFirst=[...props].sort((a,b)=>(common[a.id]||1000)-(common[b.id]||1000));
export const categories=[...new Set(props.map(r=>r.category))].sort((a,b)=>a.localeCompare(b));
export const roleOptions=(role,culture)=>propMetadata.get('culture-'+culture+'-'+role);
export const styleSiblings=meta=>meta?.culture&&meta.role?Object.keys(cultures)
  .map(k=>roleOptions(meta.role,k)).filter(Boolean):[];
