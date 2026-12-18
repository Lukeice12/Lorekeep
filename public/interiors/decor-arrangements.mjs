// An arrangement is a plan for ordinary builder objects, not a flattened
// image. Recompute the footprint after changing families or material tiers.
import {id,clamp} from '../shared.mjs';
import {catalog,prop,bounds} from './model.mjs';
import {propPaints} from './props.mjs';
import {dressObject} from './decor-finish.mjs';
import {cultures,dungeonThemes,biomes,settings} from './decor-index.mjs';
import {trades,townDistricts,hospitality,realmStyles} from './decor-themes.mjs';
import {isLightSource} from './light-sources.mjs';

export const arrangements=[];
export const arrangementIndex=new Map();
export const arrangementGroups={
  dining:'Dining & games',homes:'Living quarters',inn:'Taverns & inns',shop:'Stores & stalls',trade:'At work',
  civic:'City streets',sacred:'Temples & magic',culture:'Cultural sets',biome:'Wilderness',camp:'Camps & farms',
  travel:'Rail, port & road',dungeon:'Dungeon chambers',clues:'Clues & encounters',realm:'City collections',
};
const add=(id,name,group,parts,meta={})=>{
  const row={id,name,group,parts,...meta};
  arrangements.push(row);arrangementIndex.set(id,row);
};
// [id, x, y, angle, scale, maximum longest dimension, on the furniture]
const top=(key,x=0,y=0,limit=.84,angle=0)=>[key,x,y,angle,1,limit,true];
const part=(key,x=0,y=0,angle=0,limit)=>[key,x,y,angle,1,limit];
const pair=(key,x,y,angle=0,max)=>[-1,1].map(side=>part(key,x*side,y,side*angle,max));
const slab=(key,extras=[],x=0,y=0,width=3)=>[part(key,x,y,0,width),...extras.map((k,i)=>top(k,x+(i-(extras.length-1)/2)*width*.28,y,
  Math.min(1.05,width*.8/extras.length),i%2===0?-8:11))];
const feast=(food,drink,third)=>[
  ['@rug',0,0,0,1.14],...slab('@table',[food,third,drink]),
  ...pair('@chair',.76,-1.58,0,1.13),...pair('@chair',.76,1.58,180,1.13),
];
const counter=(goods,decoration,drink)=>[
  ...slab('@bar',[goods,drink],0,0,4.6),
  part(decoration,1.8,-.12,12,1),part('@stool',-1.42,1.49,180,1.04),part('@stool',0,1.49,180,1.04),part('@stool',1.42,1.49,180,1.04)
];
const tableScenes=[
  ['feast','Roast supper','home-chicken','ale-flight','home-sausage'],
  ['tea','Tea and cinnamon rolls','home-cold-tea','home-cinnamon','teapot'],
  ['breakfast','Breakfast for four','home-breakfast','home-coffee','home-croissants'],
  ['dinner','Dinner at the manor','home-royal-setting','home-wine-pair','home-decanter'],
  ['wine','Private wine tasting','home-wine-pair','home-cheese-fruit','home-decanter'],
  ['fish','Fish supper','fish','home-cold-tea','home-oysters'],
  ['cake','Birthday table','home-cookies','home-punch','home-layer-cake'],
  ['porridge','Breakfast in the barracks','home-porridge','bread','home-stew'],
  ['dessert','Baker’s dessert table','home-cookies','home-coffee','home-berry-tart'],
  ['play','Gambling den','cards','home-purse','dice'],
  ['trick','Marked cards','home-hand','home-loose-change','home-wine-pair'],
  ['games','Late night game','chess','home-bar-mugs','home-ink-spill'],
  ['treaty','Peace negotiations','home-missive','quill','royal-decree'],
  ['noon','Fruit and pastries','home-bananas','home-tea-caddy','home-croissants'],
];
for(const [k,n,a,b,c] of tableScenes)add('meal-'+k,n,'dining',feast(a,b,c));
const stories=[
  ['pantry','Baking day','homes','home-counter-working','home-rolling-pin','home-dough-trough','home-bread-rack','home-stone-oven'],
  ['sausage','Dinner prep','homes','home-counter-comfortable','home-butcher-board','home-sausage','home-range','home-stockpot'],
  ['wash','Kitchen sink','homes','home-double-sink','home-soap-tray','home-utensils','home-pump','bucket'],
  ['mill','Baker’s worktop','homes','home-counter-poor','home-baguettes','home-rolling-pin','home-open-pantry','sack'],
  ['arcana','Potion brewing','sacred','alchemy','home-mortar','herbs','cauldron','potions'],
  ['astral','Astronomer’s corner','sacred','@desk','home-map-scraps','quill','telescope','astrolabe'],
  ['scrolls','Illuminated manuscripts','sacred','@desk','book','quill','@shelf','glow-scroll'],
  ['prophecy','Prophet’s shrine','sacred','@shrine','offering','crystals','statue','urn'],
  ['arrival','Inn check-in','inn','home-reception','home-key-tag','home-missive','home-key-rack','luggage'],
  ['bottles','Bottle service','inn','home-bar-service','home-wine-pair','home-decanter','home-flagon-rack','wine-rack'],
  ['craft','Jeweller’s workbench','trade','workbench','geode','home-rings','strongbox','scales'],
  ['anvil','Working forge','trade','workbench','field-hammer','field-axe','forge','anvil'],
  ['bench','Woodworker’s bench','trade','workbench','field-axe','field-hammer','sawhorse','woodpile'],
  ['military','War council','civic','chart-table','field-orders','field-war-map','field-banner','field-armourers'],
  ['judgement','Consider the verdict','civic','judges-bench','quill','royal-decree','sun-banner','@chair'],
  ['pawn','Fence’s back room','clues','@desk','home-rings','home-purse','field-theft','strongbox'],
  ['war','Broken ceasefire','clues','@table','field-torn-note','field-knife','field-fight','field-blood-trail'],
  ['crime','Poisoned supper','clues','@table','home-torn-pie','home-spilt-ale','field-bottles','field-shroud'],
  ['spell','Ransacked study','clues','@desk','home-broken-plate','home-ink-spill','home-open-drawer','field-papers'],
  ['treasury','King’s ransom','clues','@table','home-purse','field-coins','treasure','strongbox'],
  ['ration','Expedition supplies','camp','field-camp-table','field-treasure-map','field-cookpot','field-supplies','field-pack'],
  ['ledger','Street tax station','civic','@desk','field-receipt','coins','field-signpost','strongbox'],
  ['tattoo','Cartographer at work','trade','chart-table','home-map-scraps','quill','globe','book-stack'],
];
for(const [k,n,group,desk,a,b,c,d] of stories)add('work-'+k,n,group,[
  ...slab(desk,[a,b]),part(c,-2.62,-.28,0,1.8),part(d,2.52,.25,0,1.65),part('@chair',.24,1.48,175,1.08)
]);
const bedrooms=[
  ['poor','Labourer’s pallet','home-boots','field-rags','home-patch-rug'],
  ['working','Room above the shop','field-torn-note','home-hat-hook','mat'],
  ['comfortable','Quiet guest room','book','home-small-plate','@rug'],
  ['wealthy','Merchant’s suite','home-spectacles','home-decanter','round-rug'],
  ['noble','Ambassador’s apartment','home-invitation','home-rings','opal-carpet'],
  ['royal','Royal bedchamber','crown','royal-decree','court-carpet'],
];
for(const [wealth,n,a,b,c] of bedrooms)add('suite-'+wealth,n,'homes',[
  part(c,0,.82,0,4.6),part('home-bed-'+wealth,0,0,0,3.2),
  ...pair('home-bedside',1.94,-.87,0,.97),top(a,-1.94,-.9,.7),top(b,1.94,-.88,.64),part('home-valet',2.03,.82,0,1.2)
],{wealth});
for(const [key,title] of Object.entries(cultures))add('house-'+key,title+' receiving room','culture',[
  part('@rug',0,.32,0,4.6),part('@bench',0,-1.68),part('@table',0,.06),
  ...pair('@chair',2.35,.04,-90),top('@vessel',.84,.06),top('@lantern',0,.06),top('home-invitation',-.84,.06,.73,13),
  ...pair('@shrine',2.58,-1.7,-8,1.7),
],{culture:key});
for(const [key,[name,culture,wealth,meal,drink,game,sign,light]] of Object.entries(hospitality)){
  add('inn-'+key,name+' bar','inn',[...counter(meal,light,drink),part(sign,0,-1.75,0,1.9),
    ...pair('@shelf',2.22,-1.73,0,2.04),top(drink,-1.52,-.1,.68,-7)],
    {culture,wealth,venue:key});
  add('parlour-'+key,name+' social nook','inn',[
    part('@rug',0,0,0,4.2),part(game,-1.28,-.5,0,3.2),part('@chair',1.46,-1.25,32,1.35),
    ...slab('side-table',[drink],1.45,.42,1.45),part(light,2.8,.65,0,1.1),part('@stool',-.92,1.72,178,1.13)
  ],{culture,wealth,venue:key});
}
const extras={
  general:['sack','crate'],blacksmith:['anvil','bellows'],weaponsmith:['field-sword','grindstone'],
  armourer:['field-armour','field-shield'],jeweller:['geode','strongbox'],potions:['potions','herbs'],
  alchemy:['cauldron','crystals'],magic:['orb','magic-circle'],scrolls:['field-scrolls','glow-scroll'],
  books:['bookcase','book-stack'],bakery:['home-stone-oven','home-bread-rack'],butcher:['home-butcher-board','home-sausage'],
  fishmonger:['wet-net','fish-rack'],florist:['vase','flowers'],tailor:['loom','silk-bolts'],
  leatherworker:['leather','hide'],furniture:['home-rocker','home-ottoman'],pets:['basket','nest'],exotic:['depth-egg-sac','home-curiosity'],
  music:['harp','lute'],toys:['home-game-toy','home-rocker'],tobacco:['home-tea-caddy','home-curtain'],
  antiques:['statue','gilt-mirror'],pawn:['home-purse','home-rings'],cartography:['globe','astrolabe'],hunting:['field-bow','field-arrows'],
  fishing:['fish','rowboat'],outfitter:['travel-pack','rope-coil'],smuggler:['field-theft','field-knife'],auction:['ivory-chips','lectern'],
};
export const tradeExtras=extras;
for(const [key,title]of Object.entries(trades)){
  const a='trade-'+key+'-', [stock,tool]=extras[key];
  add('shop-'+key,title+' sales counter','shop',[
    part(a+'display',-1.04,-1.18,0,2.87),part(a+'sign',1.6,-1.15,0,1.58),
    ...slab('@table',[a+'wares','home-loose-change'],.04,1.42,3.12),
    part(stock,-2.44,1.04,0,1.48),part(tool,2.49,.97,0,1.42)
  ],{trade:key});
  add('bench-'+key,title+' workstation','trade',[
    part(a+'work',0,0,0,2.98),part('@stool',.05,1.5,174,1.06),part(tool,-2.54,.06,0,1.77),
    ...slab('side-table',[a+'wares'],2.39,.24,1.52),part(stock,2.4,-1.4,0,1.15)
  ],{trade:key});
}
// Encounter groupings leave alternate passages/approach open. Traps are
// visible objects until the DM gives them an action or hides them.
const dungeons={
  ancient:['The clock under the sand','solar-lock','column','sun-cache','pressure-plate'],
  castle:['The blade gallery','pendulum','armoury','lever','king-banner'],
  prison:['Gaoler’s neglected shift','manacles','ball-chain','bones','gaoler-key'],
  necromancer:['Summoning a vessel','bone-circle','soul-vat','grimoire','ossuary'],
  vampire:['The glass coffin','blood-coffin','blood-altar','night-mirror','bat-mask'],
  elven:['The petrified garden','ivy-monument','leaf-key','verdant-orb','grove-sigil'],
  dwarven:['Cranking the span','draw-crank','forge-gears','bullion','hammer-key'],
  goblin:['An unstable cache','powder-bench','jaw-box','scraps','snare'],
  orc:['Champion’s trophy ring','war-standard','war-spoils','bone-trophies','watchfire'],
  dragon:['The forgotten clutch','dragon-hoard','wyrm-ribs','wyrm-clutch','dragon-mask'],
  spider:['Brood mother’s nest','egg-sac','web','broodstone','drained'],
  cult:['The watching rite','eye-altar','watcher','watch-banner','cult-cache'],
  demon:['Gateway trial','hell-circle','fiend-pyre','grinder','ash-key'],
  celestial:['Trial of mirrors','mirror-puzzle','aureole','oath-stone','sun-wings'],
  ice:['Glacial burial','frost-tomb','ice-teeth','frost-focus','ice-fall'],
  volcano:['Ruptured lava feed','lava-font','magma-valve','lava-pipes','vent-tile'],
  crystal:['Singing vault','resonator','gem-cache','prism-lock','prism-key'],
  underwater:['Pearl shrine','shell-altar','sea-idol','coral-spire','pearl-bed'],
  sunken:['The captain’s last orders','hull','anchor-box','drowned-crew','deep-sigil'],
  organic:['Feeding chamber','feeding-pit','brain','pods','teeth'],
  mushroom:['Infected circle','spore-pit','fruiting','myconid','spore-key'],
  laboratory:['The unfinished experiment','experiment','instruments','specimen','reagents'],
  clockwork:['Missing minute','clock-dial','escapement','chimes','timeplate'],
  academy:['Lecture of echoes','lectern','book-key','memory','school-seal'],
  sewer:['Poison outflow','outflow','waste-pipes','rat-nest','gas'],
  thieves:['Lockpick trial','guild-lock','burglars','loot','trip'],
  desert:['Curse of the scarab','sarcophagus','pharaoh','scarab-trap','scarab-sun'],
  shrine:['Moonrise offering','moon-altar','fallen-pillar','silken-moon','moon-bowl'],
  void:['The last constellation','singularity','void-dial','night-coffer','night-key'],
  factory:['Overloaded pressure line','press','furnace','shutdown','steam'],
};
export const dungeonScenes=dungeons;
for(const [dungeon,[name,center,l,r,f]]of Object.entries(dungeons)){
  add('lair-'+dungeon,name,'dungeon',[
    part('depth-'+center,0,-.8,0,3.8),part('depth-'+l,-3.15,-.2,15,2.1),
    part('depth-'+r,3.13,-.25,-15,2.1),part('depth-'+f,-.2,2.55,0,2.3)
  ],{dungeon,tags:dungeonThemes[dungeon]});
}
const scenes={
  camp:[
    ['firepit','Travellers’ firepit','field-campfire','field-log-seat','field-bedroll','field-cookpot','field-firewood'],
    ['canvas','Tents by firelight','field-traveller-tent','field-pack','field-cookfire','field-hide-roll','field-supplies'],
    ['watch','The sentry’s watch','field-lean-to','field-bedroll','field-cold-fire','field-knife','field-bow'],
    ['army','Campaign headquarters','field-command-tent','field-banner','field-field-desk','field-orders','field-war-map'],
    ['healer','Triage tent','field-medical','field-bed-kit','field-supplies','medicine-case','field-shroud'],
    ['cookfire','Army field kitchen','field-field-kitchen','field-cook-supplies','field-cookfire','field-cookpot','field-spit'],
    ['abandoned','An interrupted meal','field-abandoned','field-cold-fire','field-supplies','field-drag-marks','home-broken-plate'],
    ['field','Vegetable plot','field-furrows','field-carrots','field-cabbages','field-watering-can','field-hoe'],
    ['harvest','Sheaves at harvest','field-grain-cart','field-haystack','field-hay-bale','field-scythe','field-grain-sacks'],
    ['vineyard','Winemaker’s cottage yard','field-vineyard','field-handcart','barrel','home-bottle-crate','basket'],
    ['windmill','The last mill','field-windmill','field-wheat','field-grain-sacks','field-axe','field-broken-fence'],
    ['stable','Hitching post','trough','hay','field-rail-fence','bucket','field-hoofprints'],
  ],
  clues:[
    ['murder','Back alley murder','field-shroud','field-knife','field-blood','field-bloody-prints','home-purse'],
    ['escape','The broken window','field-escape','field-shattered-glass','field-rags','field-bootprints','field-splinters'],
    ['robbery','Ambushed courier','field-theft','field-papers','field-letter','field-knife','field-broken-pot'],
    ['fight','Disputed hand','field-brawl','home-hand','home-spilt-ale','field-coins','field-bottles'],
    ['duel','After the duel','field-duel','field-split-shield','field-sword','field-blood-trail','field-broken-sword'],
    ['boss','Fallen champion','field-victory','field-fallen-standard','field-armour','field-spear','field-helmet'],
    ['trail','The beast passed here','field-den','field-bones','field-claw-marks','field-pawprints','field-rags'],
    ['tomb','Disturbed grave','field-grave-open','field-wreath','field-shovel','field-bootprints','field-grave-coffin'],
    ['memorial','Forgotten soldiers','field-grave-war','field-grave-candle','field-grave-cross','field-wreath','field-grave-roses'],
    ['burn','Arson at the mill','field-fallen-roof','field-burnt-bones','field-charcoal','field-scorch','field-oil'],
    ['trial','Dungeon interrogation','chair','chain','depth-manacles','field-blood','glow-drip'],
    ['ruin','The sealed arch','field-gateposts','field-root-wall','field-pillar','field-chalk','field-debris'],
    ['hound','The hunter’s warning','field-danger','field-tripwire','field-clawed-prints','field-warning','field-arrows'],
  ],
  travel:[
    ['cargo','Harbour customs','transit-crane','transit-cargo','transit-manifest','transit-barrel','transit-bollard'],
    ['carriage','Coach changeover','transit-stagecoach','luggage','field-signpost','field-wheel-ruts','field-pack'],
    ['rail','Station platform','transit-platform','transit-station-time','transit-semaphore','luggage','transit-parcel'],
    ['plane','Mail plane stop','transit-biplane','transit-windsock','transit-fuel','transit-cargo','transit-manifest'],
    ['moor','Airship landing party','transit-airship','transit-turbine','transit-panel','transit-tea','transit-iron-box'],
    ['arms','Weapons factory','transit-press','transit-weapons-bench','transit-ordnance','transit-ammo','transit-mould'],
    ['gears','Failing dynamo','transit-dynamo','transit-gears','transit-panel','transit-coil','transit-battery'],
    ['drydock','Ship repair','transit-skiff','transit-nets','transit-anchor','transit-rope','transit-shot'],
    ['battery','Broadside crew','transit-cannon','transit-shot','transit-grating','transit-iron-box','transit-rope'],
  ],
  homes:[
    ['baby','Nursery at dusk','home-crib','home-rocker','home-nursery-rug','home-game-toy','glow-drift'],
    ['laundry','Washhouse','home-washboard','home-pump','home-laundry-basket','home-broom','home-soap-tray'],
    ['closet','Dressing alcove','home-dressing-table','home-triptych','home-ottoman','home-valet','home-sewing-box'],
    ['bath','Bathing suite','@bath','home-curtain','home-towel-stand','home-soap-tray','folded-towels'],
    ['piano','Music room','home-piano','home-potted-palm','harp','home-ottoman','home-missive'],
    ['lounge','Cottage living room','@sofa','home-bookcase','home-rocker','home-patch-rug','home-ottoman'],
    ['prayer','Household altar','@shrine','offering','@screen','home-small-plate','@lantern'],
  ],
  sacred:[
    ['portal','Casting a gate','portal','crystals','astrolabe','magic-circle','book'],
    ['lich','Forbidden ritual','summoning-seal','bone-pile','depth-grimoire','depth-ossuary','glow-evil'],
    ['clock','Astral observatory','astral-dial','telescope','moon-mirror','home-map-scraps','globe'],
    ['witch','The hedge witch','cauldron','mushrooms','herbs','field-bottles','glow-reed'],
    ['queen','Queen’s audience','lion-throne','royal-canopy','sun-banner','court-carpet','crown'],
    ['dragon','Cult of flame','wyrm-skull','glow-iron','glow-pyre','offering','depth-gem-cache'],
  ],
};
for(const [category,list] of Object.entries(scenes)) for(const [key,name,a,b,c,d,e] of list)add('scene-'+key,name,category,[
  part(a,0,-.86,0,3.3),part(b,-2.62,-.13,13,1.66),part(c,2.54,-.48,-11,1.8),
  part(d,-1.28,1.67,-6,1.44),part(e,1.17,1.48,19,1.2)
]);
for(const [biome,title] of Object.entries(biomes)){
  const rows=[...catalog.values()].filter(r=>r.biome===biome);
  const dominant=rows.find(r=>r.role==='landmark')||rows[0],others=rows.filter(r=>r!==dominant);
  const find=(k,i)=>others.find(r=>r.role===k)?.id||others[i%others.length].id;
  add('grove-'+biome,title+' clearing','biome',[
    part(dominant.id,-.28,-1.34,0,4.2),part(find('tree',1),-3.49,-.41,-12,2.9),
    part(find('rock',4),2.86,-1.8,14,2.24),part(find('shrub',6),2.37,.68,0,1.7),
    part(find('flower',3),-2.59,1.46,25,1.13),part(find('plant',2),-1.42,1.03,-30,1.32),
    part(find('scatter',5),.39,1.39,29,1.91),part(find('light',0),2.66,1.75,0,1.1),
  ],{biome});
}
for(const [setting,title] of Object.entries(settings)){
  const keys=[...catalog.values()].filter(t=>t.setting===setting).map(t=>t.id);
  const [culture,wealth]=realmStyles[setting];
  add('city-'+setting,title+' landmark','realm',[
    part(keys[1],0,1.68,0,3.25),part(keys[3],0,-1.45,0,5.25),...pair(keys[2],3.02,1.68,0,1.4),
    part(keys[0],-3.21,-.35,0,1.35),part(keys[0],3.21,-.35,0,1.35)
  ],{setting,culture,wealth});
  add('office-'+setting,title+' reception','realm',[
    part(keys[1],.12,.51,0,3.65),part(keys[6],0,-1.15),part(keys[7],0,.69),top('home-missive',.39,.8,.8,6),
    part(keys[2],-2.37,.69,0,1.32),part(keys[0],2.24,-1.11,0,1.45),...pair('@stool',.72,2.35,180)
  ],{setting,culture,wealth});
}
// Track and ship parts have connector dimensions, so leave those at their
// native sizes and align the ends exactly.
const tr=(s,x,y,angle=0)=>part('transit-'+s,x,y,angle);
const lineTrain=(keys,turn=false)=>{
  const cars=keys.slice().reverse();
  const out=[];let x=0;
  for(const key of cars){
    const w=catalog.get('transit-'+key).w;
    out.push(tr(key,x+w/2,0));x+=w+.1;
  }
  const count=Math.ceil(x/4);
  return [...Array.from({length:count},(_,i)=>tr('track',x/2+(i-(count-1)/2)*4,0)),...out];
};
add('line-express','Express train on rails','travel',lineTrain(['express','tender','coach','saloon']));
add('line-hauler','Factory freight train','travel',lineTrain(['freight-engine','boxcar','tanker','log-car']));
add('line-local','Steam shuttle','travel',lineTrain(['locomotive','tender','coach']));
add('switchyard','Yard junction','travel',[tr('track',-4,0),tr('track-switch',0,0),tr('track',4,0),tr('track',0,4,90),tr('points',2.4,2.1)]);
add('crossroad','Signal crossing','travel',[tr('track',-4,0),tr('track-crossing',0,0),tr('track',4,0),tr('track',0,4,90),tr('track',0,-4,90),tr('semaphore',-2.65,-2.62)]);
add('boat-pier','Harbour landing','travel',[tr('pier',0,0),tr('skiff',.5,2.5),tr('cargo',-.7,0),tr('barrel',.93,0)]);
add('spilled-cards','The crooked dealer','clues',[part('home-poker'),top('home-hand',-.35,-.32,.82),top('field-coins',.68,.37,.67,45),...pair('@stool',1.85,.1,90),part('field-spilled-ale',.35,1.96,34)]);
add('altar-chapel','Candles at a country shrine','sacred',[part('@shrine',0,-.96),...pair('candles',1.58,-.91,24,.82),part('offering',0,.35,0,1.1),part('runner',0,2.06,0,3.8)]);
add('stage-band','Tavern band','inn',[part('home-stage',0,0,0,5),top('drums',-.99,0,1.21),top('lute',.12,.1,.79,-17),top('fiddle',.95,.22,.67,24),...pair('glow-standing',2.82,-.5,0,.89)]);
add('from-ashes','Recovery camp','camp',[part('field-pavilion',0,-1.7),part('field-log-seat',-1.96,1.45,90),part('field-cookfire',0,1.5),part('field-hide-roll',2.48,1.01,12),part('field-firewood',.66,2.97,24)]);
add('pillars','Hall of columns','sacred',[-2,2].flatMap(y=>[-2,0,2].map(x=>part('build-doric',x,y,0,1.3))));
add('jail','Locked cells','dungeon',[
  part('build-cell-gate',0,2,0,1.7),...pair('build-iron-grille',2.3,2,0,3.1),
  part('depth-manacles',-2.51,-.45,0,1.42),part('field-bedroll',2.26,-.69,90,2.72),part('bucket',-1.3,-1.06,0,.88)
]);
for(const [district,name] of Object.entries(townDistricts)){
  const keys=[...catalog.values()].filter(r=>r.district===district).map(t=>t.id);
  if(keys.length<9)continue;
  add('block-'+district,name+' corner','civic',[
    part(keys[0],-.39,-1.7,0,3.45),part(keys[1],-3.28,-.35,26,1.97),part(keys[2],2.96,-.73,-14,2.18),
    part(keys[4],2.85,1.53,0,1.71),part(keys[7],-2.19,1.74,21,1.07),part(keys.at(-1),-.8,1.93,0,1.33)
  ],{district});
}
const family={bed:1,wardrobe:1,chair:1,sofa:1,table:1,bath:1,counter:1,bar:1};
const baseRole={stool:'stool',bench:'bench',shelf:'bookshelf',desk:'desk',rug:'rug',lantern:'lantern',chest:'chest',
  vessel:'goblet',hearth:'fireplace',shrine:'shrine',screen:'screen',centerpiece:'vase'};
export function resolveAsset(asset,options) {
  if(!asset.startsWith('@'))return asset;
  const key=asset.slice(1),local='culture-'+options.culture+'-'+key;
  if(options.culture&&catalog.has(local))return local;
  if(family[key])return 'home-'+key+'-'+(options.wealth||'comfortable');
  return baseRole[key]||key;
}
// Keep cultural silhouettes when wealth changes. Supply different joinery
// and upholstery for each household only when the DM requests a different tier.
const trim={
  poor:['pine','linen'],working:['oak','leather'],comfortable:['walnut','moss'],
  wealthy:['mahogany','teal'],noble:['birch','velvet'],royal:['brass','silk'],
};
export function configureDecor(o,options={}) {
  const bespoke=options.household??!!options.wealth;
  const [hardware,cloth]=bespoke && catalog.get(o.asset)?.culture ? trim[options.wealth]||[]:[];
  const finish=options.finish||hardware,fabric=options.fabric||cloth;
  if(options.wear||fabric||finish) {
    const support=fabric||finish?propPaints(o.asset):{};
    o=dressObject(o,{wear:options.wear,finish:support.finish?finish:null,fabric:support.fabric?fabric:null});
  }
  if(isLightSource(o) && options.light==='out')o.unlit=true;
  if(isLightSource(o)&&options.light==='night')o.light={nightOnly:true};
  return o;
}
export function rowPiece([raw,x=0,y=0,turn=0,mult=1,limit=0,top=false],options={}) {
  const key=resolveAsset(raw,options),source=catalog.get(key);
  if(!source)throw Error('Missing layout asset '+key);
  const scale=limit?Math.min(mult,limit/Math.max(source.w,source.h)):mult;
  const piece=configureDecor(prop(key,x,y,turn,scale),options);
  if(top&&piece.kind==='prop')piece.onSurface=true;
  return piece;
}
export function framedPieces(objects,name='Arrangement'){
  if(!objects.length)return {name,w:1,h:1,objects:[],entries:[]};
  const boxes=objects.map(bounds);
  const l=Math.min(...boxes.map(b=>b[0])),t=Math.min(...boxes.map(b=>b[1]));
  const w=Math.max(...boxes.map(b=>b[2]))-l,h=Math.max(...boxes.map(b=>b[3]))-t;
  return {name,w,h,objects:objects.map(o=>({...o,x:o.x-l,y:o.y-t})),entries:[]};
}
export function makeArrangement(key,options={}) {
  const item=typeof key==='string'?arrangementIndex.get(key):key;
  if(!item)throw Error('Unknown arrangement');
  const use={...options,culture:options.culture==='local'||options.local?'':options.culture||item.culture||'',
    household:options.household??!!options.wealth,wealth:options.wealth||item.wealth||'comfortable'};
  const groupId=id(),scale=clamp(options.scale||1,.25,3);
  const items=item.parts.map(spec=>{
    const row=rowPiece(spec,use);
    return {...row,x:row.x*scale,y:row.y*scale,w:row.w*scale,h:row.h*scale,...(options.group===false?{}:{groupId})};
  });
  return framedPieces(items,item.name);
}
