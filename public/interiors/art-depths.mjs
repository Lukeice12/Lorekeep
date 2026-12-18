import { art, G } from './prop-ink.mjs';
import { kit } from './art-depths-ink.mjs';
import { gate,deck,plate,arm,spikes,blade,collapse,ruin,seal,engine,barrier,focus } from './art-depths-works.mjs';
import { hoard,coffer,bones,nest,web,restraints,table,tomb,altar,talisman,growth } from './art-depths-relics.mjs';

export const depthsArt=[];
const categories = {
  door:'Vault doors',bridge:'Dungeon crossings',ruin:'Ruins',floor:'Dungeon floors',
  device:'Dungeon devices',altar:'Ritual sites',relic:'Dungeon relics',loot:'Treasure',
  debris:'Dungeon remains',nest:'Monster lairs',furnishing:'Dungeon furnishings',light:'Dungeon lights',
};
const roles = {
  gate:'door',deck:'bridge',plate:'floor',arm:'device',spikes:'floor',blade:'device',collapse:'floor',
  ruin:'ruin',seal:'floor',engine:'device',barrier:'device',focus:'light',hoard:'loot',coffer:'loot',
  bones:'debris',nest:'nest',web:'nest',restraints:'debris',table:'furnishing',tomb:'furnishing',
  altar:'altar',talisman:'relic',growth:'nest',
};
const surfaces = {
  gate:'door gate entrance',deck:'bridge passage crossing',plate:'pressure plate switch',
  arm:'control handle',spikes:'spike trap floor',blade:'blade trap',collapse:'collapse pit broken floor',
  ruin:'ruined broken rubble',seal:'rune magic puzzle',engine:'mechanical machine',barrier:'barricade',
  focus:'light magic energy',hoard:'coins gems gold hoard loot',coffer:'treasure chest lock',
  bones:'bones skeleton remains skull',nest:'monster nest eggs',web:'spider cobweb silk webs',
  restraints:'chain shackles iron',table:'table desk',tomb:'grave coffin sarcophagus burial',
  altar:'ritual altar temple',talisman:'symbol relic',growth:'monster plant',
};
const devices = {
  gate:(k,s,t)=>gate(k,t), deck:(k,s,t)=>deck(k,t), plate:(k,s,t)=>plate(k,t), arm:(k,s,t)=>arm(k,t),
  spikes:(k,s,t)=>spikes(k,t), blade:(k,s,t)=>blade(k,t), collapse,ruin,seal,
  engine:(k,s,t)=>engine(k,t), barrier:(k,s,t)=>barrier(k,t), focus,hoard,coffer,bones,nest,web,
  restraints:(k,s,t)=>restraints(k,t), table,tomb:(k,s,t)=>tomb(k,t),altar,talisman:(k,s,t)=>talisman(k,t),growth,
};
const actions = {gate:'passage',deck:'passage',plate:'switch',arm:'switch',spikes:'trap',blade:'trap',collapse:'trap',
  seal:'puzzle',barrier:'barrier',hoard:'treasure',coffer:'treasure'};

// Recipe, footprint, optional action override and the native lamp profile.
// Every row owns an independent seed. Opening a drawer never pre-builds an SVG.
function theme(dungeon,entries) {
  const palette=kit(dungeon);
  for(const [key,name,recipe,w,h=w,action,light] of entries) {
    const [kind,style]=recipe.split(' ');
    const id='depth-'+key, role=roles[kind], mechanism=action||actions[kind];
    const layer=role==='floor'||['web','deck','bones'].includes(kind)?'rug':
      (kind==='talisman'&&style!=='standard')||kind==='restraints'?'detail':'prop';
    const tags=['dungeon',dungeon,role,mechanism,style,palette.mark,...surfaces[kind].split(' '),...key.split('-')].filter(Boolean);
    depthsArt.push({id,name,category:categories[role],w,h,tags:[...new Set(tags)],layer,dungeon,role,
      ...(mechanism?{mechanism}:{}),...(light?{light}:{}),
      ...(kind==='gate'?{buildKind:'door'}:kind==='deck'?{structure:'bridge'}:{}),
      draw:()=>art(100,100,G(50,50,devices[kind](palette,id,style))),
    });
  }
}

theme('ancient',[
  ['secret-door','Secret masonry door','gate secret',2.4,.62],
  ['pressure-plate','Sunken pressure plate','plate square',1.45],
  ['collapse','Collapsing flagstones','collapse pit',3.3,2.95],
  ['broken-arch','Shattered sandstone arch','ruin arch',4.1,2.55],
  ['solar-lock','Buried solar lock','seal sun',3.7,3.7,'puzzle','candles'],
  ['sun-cache','Cache of sun coins','hoard loose',1.65,1.3],
  ['column','Fractured stone column','ruin column',1.95],
]);
theme('castle',[
  ['great-gate','Giant sword gates','gate giant',5.8,1.35],
  ['portcullis','Fallen portcullis','barrier port',3.8,1.5],
  ['pendulum','Swinging pendulum blade','blade swing',2.25,2.6],
  ['lever','Iron wall lever','arm lever',.9,1.12],
  ['king-banner','Banner of the last king','talisman standard',1.8,2.2],
  ['armoury','Abandoned armourer’s bench','table tools',2.65,1.95],
  ['broken-keep','Shattered keep wall','ruin wall',3.85,2.3],
]);
theme('prison',[
  ['cell-door','Barred cell door','gate bars',1.8,.58],
  ['spikes','Retracting floor spikes','spikes iron',2.2],
  ['manacles','Discarded manacles','restraints pair',1.25,1.55],
  ['ball-chain','Prisoner’s ball and chain','restraints ball',1.65,1.7],
  ['gaoler-key','Gaoler’s iron key','talisman key',.72,.89,'treasure'],
  ['release','Cell release crank','arm wheel',1.25,1.15],
  ['bones','Prisoner’s remains','bones dead',1.6,1.45],
]);
theme('necromancer',[
  ['ossuary','Ossuary heap','bones ossuary',2.1,1.85],
  ['soul-vat','Vat of stolen souls','altar vat',2.5,2.5,'puzzle','cauldron'],
  ['grimoire','Necromancer’s grimoire stand','table study',2.15,1.55],
  ['soul-lock','Skull-warded coffer','coffer sealed',1.8,1.5],
  ['bone-circle','Bone circle of binding','seal runes',4,4,'puzzle','summoning-seal'],
  ['lich-tomb','Opened lich tomb','tomb open',2.4,3.1,'passage'],
]);
theme('vampire',[
  ['bat-door','Bat-wing crypt door','gate carved',2.65,.78],
  ['blood-coffin','Blood count’s coffin','tomb closed',1.95,2.65,'passage'],
  ['blood-altar','Sanguine communion table','table shrine',2.85,1.9,'puzzle','altar'],
  ['bat-mask','Mask of the bat','talisman mask',1,1.08,'treasure'],
  ['night-mirror','Mirror of the absent dawn','seal mirror',2.25,2.5,'puzzle','crystals'],
  ['gothic-vault','Velvet-lined jewel chest','coffer open',1.9,1.5],
]);
theme('elven',[
  ['ivy-monument','Ivy-choked monument','growth roots',2.8],
  ['leaf-arch','Fallen leaf arch','ruin arch',3.8,2.45],
  ['leaf-key','Silverleaf gate key','talisman key',.8,.86,'treasure'],
  ['glass-span','Glass and vine footbridge','deck glass',2.55,5],
  ['grove-sigil','Sleeping grove sigil','plate round',1.8],
  ['verdant-orb','Verdant guardian orb','focus orb',1.85,1.85,'puzzle','mushrooms'],
]);
theme('dwarven',[
  ['hammer-door','Vault of hammers','gate giant',4.6,1.35],
  ['retractable-bridge','Retractable gear bridge','deck retract',3,6.6],
  ['draw-crank','Bridge master’s crank','arm wheel',1.35,1.4],
  ['forge-gears','Exposed forge gears','engine gears',2.2,1.85,'switch'],
  ['hammer-key','Forge master’s seal','talisman seal',1.2,1.2,'treasure'],
  ['bullion','Lost royal bullion','hoard royal',2.65,2.4],
  ['forge-duty','Anvil oath plate','plate square',1.7],
]);
theme('goblin',[
  ['jaw-box','Hungry mimic chest','coffer mimic',1.75,1.65,'trap'],
  ['scrap-wall','Goblin stake wall','barrier stakes',3.8,1.45],
  ['powder-bench','Goblin bomb bench','table alchemy',2.4,1.95,'trap','cauldron'],
  ['scrap-lever','Crooked scrap lever','arm lever',.9,1.15],
  ['snare','Cave teeth trap','spikes teeth',1.75],
  ['scraps','Goblin’s secret stash','hoard loose',1.45,1.4],
]);
theme('orc',[
  ['tusk-gate','Tusk fortress gate','gate carved',3.65,1.05],
  ['war-standard','Tusk war standard','talisman standard',2,2.55],
  ['bone-trophies','War trophies','bones ossuary',2.6,2.25],
  ['butcher','Warband butcher’s bench','table tools',3,1.75],
  ['watchfire','Warlord’s watchfire','altar pyre',2.7,2.5,null,'campfire'],
  ['war-spoils','Spoils of the warband','coffer open',2.2,1.65],
]);
theme('dragon',[
  ['dragon-hoard','Dragon’s treasure mound','hoard mountain',5.4,4.6],
  ['ruby-bed','Loose hoard jewels','hoard gems',2.8,2.25],
  ['wyrm-clutch','Wyrm’s golden clutch','nest eggs',3.25,3.1],
  ['wyrm-ribs','Ribs of a young wyrm','bones ribs',3.6,4.3],
  ['dragon-mask','Golden dragon mask','talisman mask',1.4,1.55,'treasure'],
  ['breath','Dragon breath plate','seal sun',3.45,3.45,'trap','forge'],
]);
theme('spider',[
  ['web','Cavern-spanning web','web thick',4.7,4.3,'trap'],
  ['gossamer','Gossamer trip line','web fine',3.1,1.85,'trap'],
  ['egg-sac','Spidered egg sacs','nest web',2.8,2.5],
  ['drained','Drained prey','bones ribs',1.65,2.1],
  ['spider-seal','Weaver’s seal','plate round',1.7],
  ['broodstone','Violet broodstone','focus orb',2,2,'switch','crystals'],
]);
theme('cult',[
  ['eye-altar','Altar of the lidless eye','altar idol',2.4,2.4,'puzzle','crystals'],
  ['watcher','Watcher’s mask','talisman mask',1,1.15,'treasure'],
  ['consecration','Cult consecration table','table shrine',2.6,1.85,'switch','altar'],
  ['dark-dial','Blind diviner’s dial','seal dial',2.25,2.25,'puzzle','crystals'],
  ['cult-cache','Occult reliquary chest','coffer sealed',1.8,1.35],
  ['watch-banner','Banner of the watching eye','talisman standard',1.65,2.1],
]);
theme('demon',[
  ['hell-gate','Gate of horn and cinder','gate giant',5.3,1.5],
  ['grinder','Demon grinding wheel','blade saw',2.85],
  ['hell-spikes','Infernal spike field','spikes teeth',3],
  ['fiend-pyre','Fiend pyre','altar pyre',3.1,2.85,'trap','bonfire'],
  ['ash-key','Horned obsidian key','talisman key',1.15,1.25,'treasure'],
  ['hell-circle','Nine Hells binding seal','seal runes',4.15,4.15,'puzzle','forge'],
]);
theme('celestial',[
  ['mirror-puzzle','Dawn mirror puzzle','seal mirror',2.35,2.5,'puzzle','orb'],
  ['sun-wings','Wings of the first dawn','talisman wings',2.9,2.2,'switch','candles'],
  ['heaven-door','Ivory gate of trial','gate giant',4.85,1.3],
  ['oath-stone','Oath of mercy plate','plate square',1.8],
  ['sky-dais','Solar offering dais','altar offering',2.5,2.5,'treasure'],
  ['aureole','Celestial focus','focus orb',2.2,2.2,'puzzle','candles'],
]);
theme('ice',[
  ['ice-fall','Unstable ice shelf','collapse ice',4,3.25],
  ['ice-teeth','Glacial spike pit','spikes teeth',2.5],
  ['frost-seal','Snowflake seal','plate round',1.55],
  ['ice-pillar','Fractured ice pillar','ruin column',2.3],
  ['frost-focus','Winter prison prism','focus shard',2.45,2.55,'switch','ice-prism'],
  ['frost-tomb','Glacial burial casket','tomb closed',1.85,2.65,'treasure'],
]);

theme('volcano',[
  ['lava-span','Retracting magma span','deck retract',2.8,5.75],
  ['magma-valve','Magma flow valve','arm wheel',1.25,1.35],
  ['lava-pipes','Scorched furnace pipes','engine pipes',2.35,2.4,'barrier'],
  ['lava-font','Molten offering font','altar vat',2.7,2.7,'trap','forge'],
  ['vent-tile','Hidden vent plate','plate square',1.5],
  ['cinder-web','Blackened arch fragments','ruin wall',3.65,2.35],
]);
theme('crystal',[
  ['resonator','Amethyst resonator','focus shard',2.85,3,'switch','crystals'],
  ['prism-lock','Prismatic beam splitter','seal mirror',2.4,2.55,'puzzle','magic-crystal'],
  ['crystal-floor','Harmonic crystal plate','plate square',1.5],
  ['gem-cache','Cache of cut stones','hoard gems',2,1.75],
  ['prism-key','Prismatic key','talisman key',.85,1,'treasure'],
  ['shard-span','Crystal lattice bridge','deck glass',2.7,5.8],
]);
theme('underwater',[
  ['tide-gate','Conch tide gate','gate carved',3.4,1.05],
  ['coral-spire','Pearl reef outcrop','growth sea',3.4],
  ['shell-altar','Pearl votive altar','altar offering',2.7,2.7,'treasure'],
  ['sea-idol','Idol of the deep','talisman mask',1.25,1.35,'treasure'],
  ['tide-wheel','Tide temple dial','seal dial',2.65,2.65,'puzzle','orb'],
  ['pearl-bed','Pearl clutch','nest eggs',2.65,2.5],
]);
theme('sunken',[
  ['anchor-box','Drowned captain’s chest','coffer sealed',1.9,1.45],
  ['hull','Wreckage of the quay','ruin wall',4.3,2.5],
  ['anchor-plate','Harbour anchor plate','plate round',1.85],
  ['drowned-crew','Drowned crew remains','bones ossuary',2.5,2.3],
  ['wreck-span','Swaying rigging bridge','deck rope',2.1,4.7],
  ['deep-sigil','Salvaged harbour seal','talisman seal',1.25,1.25,'treasure'],
]);
theme('organic',[
  ['brain','The thinking mass','growth brain',3.7,3.55,'puzzle','crystals'],
  ['teeth','Living tooth trap','spikes teeth',2.1],
  ['pods','Veined egg pods','nest pods',2.45,2.35],
  ['feeding-pit','Feeding pit','altar pool',3.45,2.9,'trap','cauldron'],
  ['living-lock','Blinking pupil lock','seal runes',3.4,3.4,'puzzle','crystals'],
  ['ribcage','Swallowed ribcage','bones ribs',2.7,3.2],
]);
theme('mushroom',[
  ['bloom','Bioluminescent fungus bed','growth fungus',2.75,2.5,null,'mushrooms'],
  ['spore-pit','Spore pit','altar pool',3.25,2.8,'trap','cauldron'],
  ['fruiting','Mycelium pods','nest pods',1.8,1.65],
  ['spore-plate','Fungal pressure pad','plate round',1.55],
  ['myconid','Spore king’s altar','altar idol',2.35,2.35,'puzzle','mushrooms'],
  ['spore-key','Mushroom vault key','talisman key',.85,.9,'treasure'],
]);
theme('laboratory',[
  ['experiment','Experimental distillery','table alchemy',2.8,2.05,'switch','cauldron'],
  ['specimen','Specimen tank','altar vat',2.1,2.1,'trap','mushrooms'],
  ['instruments','Abandoned surgical tools','table tools',2.35,1.7],
  ['centrifuge','Centrifuge controls','engine gears',2.1,1.85,'switch'],
  ['reagents','Locked reagent cabinet','coffer sealed',1.8,1.5],
  ['chemical-lock','Reagent combination lock','engine lock',1.8,1.5,'puzzle'],
]);
theme('clockwork',[
  ['escapement','Giant escapement','engine gears',3.3,2.75,'switch'],
  ['clock-dial','Astronomical time lock','seal dial',3.55,3.55,'puzzle','candles'],
  ['saw','Clockwork blade wheel','blade saw',2.3],
  ['chimes','Chime release lever','arm lever',1,1.3],
  ['gear-door','Gear-driven vault door','gate carved',3.5,.95],
  ['timeplate','Chronometer floor plate','plate round',1.85],
]);
theme('academy',[
  ['lectern','Astronomer’s formula desk','table study',2.55,1.85],
  ['memory','Crystal of memory','focus orb',1.9,1.9,'puzzle','crystals'],
  ['script-lock','Lost alphabet lock','engine lock',1.85,1.55,'puzzle'],
  ['book-door','Hidden faculty door','gate secret',2.55,.65],
  ['book-key','Archivist’s brass key','talisman key',.8,.9,'treasure'],
  ['school-seal','Examination seal','seal sun',3.4,3.4,'switch','crystals'],
]);
theme('sewer',[
  ['sluice','Rusty sluice gate','barrier port',3.15,1.55],
  ['outflow','Sluice control wheel','arm wheel',1.3,1.4],
  ['waste-pipes','Foul water manifold','engine pipes',2.7,2.45,'barrier'],
  ['gas','Sewer gas vent','altar vat',2,2,'trap','mushrooms'],
  ['drain','Unstable sewer floor','collapse pit',3.3,2.85],
  ['rat-nest','Sewer egg cluster','nest pods',1.7,1.5],
]);
theme('thieves',[
  ['false-wall','Thieves’ false wall','gate secret',2.4,.62],
  ['burglars','Burglars’ tool kit','table tools',2.3,1.45],
  ['guild-lock','Three-wheel combination lock','engine lock',1.6,1.4,'puzzle'],
  ['trip','Concealed trigger tile','plate square',1.25],
  ['loot','Stolen jewellery chest','coffer open',1.6,1.45],
  ['purse','Cutpurse’s spilled gold','hoard loose',1.2,1.1],
]);
theme('desert',[
  ['scarab-door','Scarab tomb gate','gate giant',4.35,1.1],
  ['sarcophagus','Scarab sarcophagus','tomb closed',2.15,3.2,'treasure'],
  ['pharaoh','Pharaoh’s gold mask','talisman mask',1.1,1.25,'treasure'],
  ['scarab-trap','Scarab floor switch','plate round',1.65],
  ['tomb-shaft','Crumbling tomb shaft','collapse pit',3.8,3.4],
  ['scarab-sun','Scarab solar array','seal sun',3.65,3.65,'puzzle','candles'],
]);
theme('shrine',[
  ['moon-altar','Altar of the pale moon','altar idol',2.65,2.65,'puzzle','orb'],
  ['moon-bowl','Pilgrims’ offering bowl','altar offering',1.55,1.55,'treasure'],
  ['silken-moon','Moon temple hanging','talisman standard',1.85,2.45],
  ['moon-lock','Lunar mirror','seal mirror',2.05,2.15,'puzzle','orb'],
  ['fallen-pillar','Fallen shrine pillars','ruin arch',3.9,2.7],
  ['prayer-circle','Prayer stone of mercy','plate square',1.75],
]);
theme('void',[
  ['void-dial','Void alignment dial','seal dial',3.4,3.4,'puzzle','crystals'],
  ['night-key','Key to the black horizon','talisman key',1,1.25,'treasure'],
  ['singularity','Bound singularity','focus orb',2.45,2.45,'passage','portal'],
  ['void-seal','Devouring runic seal','seal runes',4,4,'trap','magic-circle'],
  ['star-span','Fractured starlight span','deck glass',2.8,6.1],
  ['night-coffer','Voidbound coffer','coffer sealed',1.7,1.45],
]);
theme('factory',[
  ['press','Crushing steam pistons','engine piston',2.75,2.85,'trap'],
  ['steam','Steam junction pipes','engine pipes',2.7,2.35,'barrier'],
  ['shutdown','Emergency shutdown lever','arm lever',1,1.25],
  ['factory-span','Motorised steel bridge','deck retract',3.1,6.3],
  ['furnace','Factory smelting basin','altar vat',2.85,2.85,'trap','forge'],
  ['works-door','Factory maintenance grille','gate bars',2.6,.68],
]);
