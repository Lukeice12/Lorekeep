// A room's trade decides what is being made or sold. The region decides
// how it is built, what is on the table and where its light comes from.
const design=(region,culture,joinery,paving,openings,fixtures,light,plants,service)=>{
  const [wood,fabric,grade]=joinery.split(' ');
  const [floor,inner,hall,stone]=paving.split(' ');
  const [wall,door,glass,column]=openings.split(' ').map(k=>'build-'+k);
  const [lamp,pendant,flame]=fixtures.split(' ').map(k=>'glow-'+k);
  const [warm,cool]=light.split(' ');
  const [fern,tree]=plants.split(' ').map(k=>'wild-'+k);
  const [meal,drink,stock]=service.split(' ');
  return {region,culture,wood,fabric,grade,floor,inner,hall,stone,wall,door,glass,column,
    lamp,pendant,flame,warm,cool,fern,tree,meal,drink,stock};
};
const places={
  kana:design('kana','steampunk','walnut leather comfortable',
    'herringbone crossbrace brassgear ironmesh','factory-wall boiler-door factory-window clock-column',
    'gas orbits coal','#ffc070 #91e6ff','forest-bluebells forest-beech','home-croissants home-coffee transit-meter'),
  graindonedain:design('graindonedain','elven','birch teal comfortable',
    'chevronwood latticewood crystalgarden limestone','ivy-wall canopy-door emerald-window gem-pillar',
    'wish fleur crystal','#c4f6df #93ccff','elven-silverfern elven-mallorn','home-berry-tart home-cold-tea wild-elven-star-lilies'),
  granda:design('granda','human','bamboo teal wealthy',
    'teakdeck reedmat azulejo hexbasalt','reed-wall silk-door shuttered lotus-column',
    'coral sailor geyser','#ffb265 #6aeada','jungle-bromeliad beach-coconut','home-bananas home-punch wild-volcanic-glass'),
  ahenia:design('ahenia','human','oak moss comfortable',
    'basketparquet herringbone rosebrick rustica','stud-wall cottage-door tudor-window timber-pier',
    'tin waggon hearth','#ffbf70 #ffe1aa','forest-bluebells autumn-apple','home-torn-pie home-bar-mugs home-apple-basket'),
  akhmedella:design('akhmedella','desert','mahogany silk noble',
    'olivetile kilim goldleaf travertine','clay-wall palace-door amber-window acanthus',
    'crescent empire serpent','#ffbd5b #92fff1','desert-agave desert-dates','home-layer-cake home-decanter city-financial-coins'),
  'holy-city':design('holy','celestial','marble blue wealthy',
    'limestone bluefret sunmosaic travertine','temple-wall palace-door lancet ionic',
    'pearl chapel swan','#ffdd8f #c2efff','elven-star-lilies elven-birch','home-baguettes home-wine-pair city-religion-incense'),
  'city-of-rain':design('rain','human','walnut moss comfortable',
    'blackwood houndstooth versailles blueclinker','truss-wall tavern-door oriel clock-column',
    'gas swan coal','#ffc369 #85bfcc','forest-bracken forest-oak','home-cinnamon home-coffee realm-rain-umbrella'),
  'city-of-blood':design('blood','vampiric','iron velvet wealthy',
    'blackwood blackoctagon onyxhall yardsteel','fortress-wall crypt-door ruby-window burial-pillar',
    'evil crypt serpent','#ff744e #d396ff','feywild-dreamthorn forest-oak-dead','home-cheese-fruit home-decanter city-nightlife-cache'),
  leinum:design('leinum','human','pine blue comfortable',
    'sawnlogs fleece herringbone vaultstone','truss-wall cottage-door frost-window pine-pile',
    'fairy antlers hearth','#ffb45a #bbecff','snow-holly snow-cedar','home-stew home-cinnamon glow-bottle'),
  xinagaom:design('xinagaom','japanese','bamboo red working',
    'tatami bamboo latticewood granite','paper-wall screen-door frost-window bamboo-post',
    'tea fish iron','#ffbc78 #becbff','feywild-petals feywild-cherry','home-porridge home-tea-caddy home-mending'),
  satus:design('satus','nomadic','pine linen poor',
    'crossbrace patchrug sawnlogs granite','slate-wall barn-door watch-window cut-post',
    'mine waggon cookpot','#ffaa58 #dddffc','snow-snowcap snow-pine-young','home-stew home-porridge home-bundle'),
  lilium:design('lilium','high-elf','crystal violet wealthy',
    'pavonazzo moonceramic prismglass onyxhall','vein-wall gem-door prism-window star-pillar',
    'bottle fleur crystal','#ffd3e4 #92dfff','feywild-sunburst feywild-moonwillow','home-cookies home-cold-tea wild-feywild-pixies'),
  vernie:design('vernie','human','mahogany blue wealthy',
    'marquetry chevronwood aetherglass limestone','script-wall arcane-door violet-window star-pillar',
    'wish orbits elixir','#ffd187 #87c6ff','elven-moonstone forest-oak','home-croissants home-coffee city-academia-quills'),
  purlpurn:design('purlpurn','wood-elf','oak red comfortable',
    'basketparquet latticewood amberfloor rosebrick','ivy-wall canopy-door amber-window timber-pier',
    'tin branches hearth','#ffad54 #ffe6a3','autumn-rosehip autumn-maple','home-apple-basket home-punch wild-autumn-maple-leaves'),
  nym:design('nym','dwarven','pine teal working',
    'driftplank tartan windrose granite','frost-wall fort-door ship-window pine-pile',
    'whale sailor coal','#ffd295 #86cfff','snow-holly snow-spruce','home-oysters home-bar-mugs city-harbour-ropes'),
  zenopolitan:design('zenopolitan','beastfolk','bamboo moss working',
    'teakdeck reedmat waveceramic claylozenge','reed-wall canopy-door shuttered bamboo-post',
    'reed sailor drift','#ffd480 #61e6dc','jungle-monstera jungle-kapok','home-bananas home-punch wild-beach-shells'),
  dashnormantica:design('dashnormantica','dwarven','steel leather working',
    'crossbrace riveted copperhex diamondplate','factory-wall boiler-door factory-window iron-pipe',
    'foundry arc smith','#ff973d #87cdff','beach-sea-oats forest-birch','home-sausage home-bar-mugs transit-ammo'),
};
const tenement={
  wood:'oak',grade:'poor',fabric:'linen',lamp:'glow-drip',pendant:'glow-tin',door:'build-barn-door',
  glass:'build-shuttered',meal:'home-porridge',drink:'home-spilt-ale',stock:'home-mending',
};
export const townStyle=slug=>places[slug];
export function addressStyle(slug,level,shop){
  const style={...places[slug]};
  const name=level.name, key=level.addressKey;
  // Deciding districts by address (never by generated IDs) keeps upstairs
  // suites, cellars and the street-level establishment in the same family.
  switch(slug){
    case 'kana':
      if (key==='frostlintel') Object.assign(style,{
        inner:'iceblock',stone:'iceblock',wood:'steel',glass:'build-frost-window',stock:'realm-kana-frozen-engine',
        warm:'#ffbd70',cool:'#9ee9ff',tree:'wild-snow-spruce',lamp:'glow-storm',frost:true,
      });
      else if (/Pressure Glass/i.test(name))
        Object.assign(style,{floor:'diamondplate',hall:'seaglass',inner:'riveted',lamp:'glow-arc',stock:'transit-meter',warm:'#91deff'});
      else if (/Watch Spring House/i.test(name))
        Object.assign(style,{hall:'copperhex',inner:'teakdeck',lamp:'glow-gas',stock:'transit-gears'});
      else if (/High Court|Exchange|First Class|Directorate|Sovereign|Glass Perfumes|Casino|Opera/i.test(name))
        Object.assign(style,{grade:'noble',wood:'mahogany',fabric:'velvet',floor:'versailles',lamp:'glow-fringe',pendant:'glow-empire'});
      else if(/Boiler|Works|Rivet|Yard|Pump|Cable|Wheel|Tinker|Factory/i.test(name))
        Object.assign(style,{floor:'riveted',inner:'diamondplate',wood:'iron',lamp:'glow-foundry',pendant:'glow-arc',grade:'working'});
      break;
    case 'graindonedain':
      if (/Crystal Castle|Cloud|Pass|High Road|Icebark/i.test(name))
        Object.assign(style,{culture:'high-elf',hall:'prismglass',lamp:'glow-crystal',grade:'noble',glass:'build-prism-window',wood:'crystal'});
      else if(/Moss|Fern|Bent Bough|Old Cedar|Nest|Bark/.test(name))
        Object.assign(style,{culture:'wood-elf',inner:'reedmat',fabric:'moss',tree:'wild-elven-willow'});
      break;
    case 'granda':
      if(key==='court-of-noon')Object.assign(style,{grade:'royal',stone:'obsidian',floor:'hexbasalt',hall:'rosebrick',pendant:'glow-empire',fabric:'red',stock:'wild-volcanic-obsidian'});
      break;
    case 'akhmedella':
      if(!['opal-palace','eight-vaults','gilded-wren','starwell-observatory','blue-hammam'].includes(key)&&!shop?.sumptuous)
        Object.assign(style,tenement,{floor:'claylozenge',inner:'reedmat',hall:'claylozenge',stone:'rustica',column:'build-cut-post',fern:'wild-desert-pear'});
      else if(key==='opal-palace')Object.assign(style,{grade:'royal',stock:'depth-bullion'});
      break;
    case 'city-of-rain':
      if(/Boot|Umbrella|Keys|Oilskin/.test(name))Object.assign(style,{grade:'working',floor:'driftplank',lamp:'glow-storm'});
      if(/Clock|Minute|Escapement|Greenwich|Train/.test(name))Object.assign(style,{culture:'steampunk',stock:'depth-escapement'});
      if(/Minute|Escapement/.test(name))Object.assign(style,{hall:'blueclinker',lamp:'glow-gas',stock:'transit-station-time'});
      break;
    case 'city-of-blood':
      if(/Iron Cells|Lockpick|Morgue|Black Stone|Battle Alley/.test(name))
        Object.assign(style,{grade:'poor',lamp:'glow-mine',floor:'yardsteel',stone:'ironmesh',glass:'build-prison-window',wood:'iron',stock:'depth-manacles'});
      if(/Thieves|Pawn|Night Court|Veil/.test(name))style.culture='dark-elf';
      if(/Knife and Thread/.test(name))Object.assign(style,{floor:'driftplank',inner:'teakdeck',stone:'blueclinker',hall:'rustica',culture:'dark-elf',fabric:'red',stock:'home-sewing-box'});
      if(/The Black Chapel/.test(name))Object.assign(style,{hall:'hexbasalt',floor:'vaultstone',warm:'#c989ff',cool:'#ffa160',lamp:'glow-wake'});
      break;
    case 'lilium':
      if(key==='veiltower')Object.assign(style,{culture:'dark-elf',floor:'onyxhall',inner:'obsidian',hall:'blackoctagon',wall:'build-script-wall',lamp:'glow-evil',stock:'depth-dark-dial'});
      break;
    case 'vernie':
      if(/East Rookery|Candle Stub|Salvage|Chalk House|Back Bench|Used Spellbooks|Bent Key|East Rooms|Copper Pot|Patched Robes|Crust and Crumb|Potion Shed|Cellar|Rag Shop/.test(name))
        Object.assign(style,tenement,{inner:'patchrug',floor:'crossbrace',hall:'herringbone',stone:'rustica',wall:'build-stud-wall',stock:'city-slums-patches'});
      else if(/West College|Lily Hall|Chancellor/.test(name))Object.assign(style,{grade:'noble',pendant:'glow-ball'});
      break;
    case 'purlpurn':
      if (/Keep|Windfall|Mill|Huntsman|Ground Post/i.test(name))Object.assign(style,{culture:'human',wall:'build-stud-wall',door:'build-cottage-door'});
      break;
    case 'zenopolitan':
      if (/Root|Tree Folk|Banyan/.test(name))Object.assign(style,{floor:'bamboo',hall:'sawnlogs',stock:'wild-jungle-bromeliad',pendant:'glow-fleur'});
      break;
    case 'dashnormantica':
      if(/Ship|Quay|Cleat|Wire Rope/.test(name))Object.assign(style,{culture:'pirate',lamp:'glow-sea',floor:'driftplank',stock:'city-harbour-ropes'});
      break;
  }
  return style;
}
