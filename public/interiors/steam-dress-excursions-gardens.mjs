import {scene, pair, ring} from './steam-dress-excursions-kit.mjs';

const apples = {tree:['wild-autumn-apple','wild-autumn-maple','wild-autumn-apple'],shrub:'wild-autumn-rosehip',
  fruit:'home-apple-basket',pie:'home-berry-tart',bread:'home-baguettes',feast:'home-cheese-fruit'};
const scholars = {bookshelf:'city-academia-library',bookcase:'trade-books-display',lectern:'city-academia-lectern',
  globe:'city-academia-globe',quill:'city-academia-quills','book-stack':'trade-books-wares'};

export const gardens = {
  graindonedain:{culture:'high-elf',fabric:'silk',finish:'birch',maps:{
    'twin-canopy': [
      scene('fairy','#beffca',{moss:'malachite',mossland:'fernbank'},{
        palm:['wild-jungle-kapok','wild-jungle-fig','wild-elven-mallorn'],tree:['wild-ancient-elm','wild-elven-birch'],
        shrub:['wild-elven-silverfern','wild-jungle-monstera','wild-ancient-fiddlehead'],
      }, ['wild-elven-sun-bower',71.4,34.9,.98], ['realm-graindonedain-beacon',71,30.1,1.14],
      ['wild-ancient-hollow',31,35,1.64], ['wild-elven-starlight',30,36.1], ['wild-ancient-buttress',54,23.5,1.56],
      ['field-fork-sign',24,34], ['field-supplies',16,37], ['fx-birds',71,25,1.62], ['fx-current',42,31,1.62,90]),
    ],
    'glass-boughs': [
      scene('bottle','#b0e6ff',{pine:'fernbank',meadow:'blossom'},{
        tree:['wild-elven-mallorn','wild-elven-willow','wild-feywild-cherry','wild-elven-birch'],
        crystals:['wild-crystal-opal','wild-crystal-shards','wild-crystal-amethyst'],mushrooms:'wild-feywild-parasols',
      }, ...ring('wild-crystal-glass',68,35,6.1,8,.95,22.5), ['wild-elven-moonwell',56,36,1.17],
      ['wild-feywild-pixies',65,31.7], ['field-bootprints',24,34,.84,91], ['home-game-toy',27,34.1],
      ['fx-petals',68,36,3.8], ['fx-fireflies',30,28,2.1], ['wild-elven-goldleaf',23,30]),
    ],
    'facets-of-amber': [
      scene('tide','#ffd483',{marble:'pavonazzo',walnut:'chevronwood',ash:'herringbone',stone:'vaultstone'},{
        'floor-lamp':'realm-graindonedain-beacon',scales:'city-financial-scales',crystals:'wild-crystal-amber',
      }, ['trade-jeweller-display',5.5,10.5,.9,90], ['trade-jeweller-display',12.6,10.5,.9,90],
      ['trade-jeweller-sign',11.4,18,.83], ['glow-fleur',9,13,.83], ['glow-tide',12.9,5.4,.75],
      ['trade-jeweller-wares',19.3,13.4,.74], ['glow-fringe',16.2,16.1,.73], ['fx-dust',6.9,10.7,.77]),
    ],
    'depths-silkroot': [
      scene('nest','#a2ffb6',{mossland:'fernbank',water:'lotuspool',clay:'redsetts'},{
        mushrooms:['wild-cavern-lamps','wild-feywild-parasols'],reeds:'wild-swamp-rushes',shrub:'wild-elven-silverfern',
        workbench:'trade-tailor-work',stump:'wild-ancient-hollow',
      }, ['wild-ancient-buttress',20.5,22.4], ['glow-swarm',25,17.2], ['fx-fireflies',24,16,1.32],
      ['trade-tailor-display',40.7,6.6], ['fx-steam',33,11], ['wild-swamp-lotus',9.4,10.5],['wild-cavern-glowworms',8,26]),
      scene('wish','#ffd888',{oldroad:'leafpath',ash:'bamboo',mossland:'fernbank'},{
        'market-stall':['city-market-spice','city-market-cloth','city-market-produce'],mushrooms:'wild-cavern-lamps',
        crate:'transit-cloth',brazier:'glow-coal',
      }, ['trade-tailor-display',36.4,26.9,1.15], ['trade-tailor-wares',39.5,29.7,.74],
      ['glow-swarm',35.3,31.7,.79], ['wild-ancient-nurse-log',18,12.5,.91,-18], ['city-commerce-bales',40,14.4],
      ['realm-graindonedain-beacon',10,5.3], ['fx-fireflies',9,13,1.54]),
      scene('swarm','#c4ffce',{meadow:'blossom',swamp:'lotuspool',pine:'fernbank'},{
        tree:'wild-elven-mallorn',shrub:'wild-elven-silkwood',stump:'wild-ancient-hollow',mushrooms:'wild-cavern-lamps',
      }, ['wild-ancient-oak',7.9,17.1,.64], ['wild-elven-goldleaf',12.7,22.7], ['wild-elven-starlight',24,31],
      ['wild-ancient-buttress',19.5,10.7,.67], ['glow-swarm',36,12], ['fx-petals',34.1,14.4,1.54],
      ['fx-fireflies',8,16,1.82], ['fx-ripple',32.1,14.1]),
    ],
    'last-ascent': [
      scene('wish','#ffdc99',{marble:'travertine',oak:'herringbone'},{
        font:'city-religion-font',altar:'city-religion-altar',bedroll:'field-hide-roll',...scholars,
      }, ...pair('wild-elven-mallorn',19.1,32.9,10,.89), ...pair('glow-pearl',18,34,25),
      ...pair('city-religion-prayer',21,31,31), ['realm-graindonedain-roundel',26,33,1.53],
      ['glow-fleur',26,13], ['city-religion-incense',26,8.6], ['home-boots',10,29.2], ['home-bread-rack',43,8]),
      scene('tide','#a8f3ff',{walnut:'pavonazzo',marble:'travertine'},{
        altar:'city-religion-altar',pew:'city-religion-pew',font:'city-religion-font',...scholars,
      }, ['wild-crystal-geode',26,12,1.13], ...pair('wild-crystal-opal',19,33,15.7,.77),
      ...pair('realm-graindonedain-beacon',19,33,28,1.42), ['city-religion-mosaic',26,32.8,1.71],
      ['fx-sunbeam',26,13.1,2.54], ['city-religion-reliquary',9,34], ['home-churn',47,29]),
    ],
  }},
  ahenia:{culture:'human',fabric:'red',finish:'oak',maps:{
    keep: [
      scene('keep','#ffc781',{marble:'limestone'},{throne:'realm-ahenia-seat',statue:'city-nobles-statue',brazier:'glow-iron'},
      ...pair('realm-ahenia-standard',11.8,16.2,2.4,.92), ...pair('glow-waggon',5,23,10,.85),
      ['realm-ahenia-roundel',14,12.2,1.18], ['city-military-weapon-rack',23.3,15.2],
      ['city-financial-coins',4,14,.82], ...pair('glow-sentinel',11,17,15,.83)),
    ],
    'widows-well': [
      scene('tin','#ffc97d',{brickroad:'redsetts',flagstone:'milestone'},{
        tree:['wild-forest-oak','wild-forest-birch'],well:'realm-ahenia-fair','market-stall':['city-market-produce','city-market-spice'],
        bench:'city-residential-bench',basket:'home-laundry-basket',
      }, ['home-washboard',21,16.7,.84], ['city-residential-clothesline',19.5,18.3,.73],
      ['city-market-scale',6.5,5.9,.8], ['glow-tin',7.4,7.3], ['realm-ahenia-beacon',15.3,7.7,.81],
      ['fx-ripple',13,10,.67], ['wild-forest-fireflies',5.7,15.7,.79]),
    ],
    'red-cairn-gate': [
      scene('sentinel','#ffca82',{brick:'rustica',stone:'granite',oak:'herringbone',dirt:'horsetrack'},{
        tree:'wild-forest-oak',pine:'wild-pine-pine',hay:'field-hay-bale',sack:'field-grain-sacks',cart:'field-grain-cart',
      }, ...pair('realm-ahenia-standard',15.9,32.1,21.5,1.22), ...pair('city-military-shield',18,30,26,1.01),
      ['city-military-weapon-rack',5.4,7.2,1.1,90], ['city-commerce-ledger',38,5.6,.79], ['glow-keep',40,8.2],
      ['field-pennant',8.4,25.9], ['field-wheel-ruts',16.4,29.4,1.44,12], ['field-cairn',28,30.7,1.4],
      ['realm-ahenia-beacon',4.6,26], ['city-residential-mailbox',33.7,14.8]),
    ],
    'buttercrust-oven': [
      scene('tin','#ffbd6d',{tile:'claylozenge',brick:'rustica',ash:'driftplank'},{
        bread:['home-baguettes','home-croissants'],pie:['home-berry-tart','home-torn-pie'],pantry:'home-bread-rack',
      }, ['trade-bakery-sign',11.7,15.1,.8], ['home-rolling-pin',9.6,5.1,.85,12],
      ['trade-bakery-display',12.5,8.3,.84], ['glow-waggon',8.4,12.5,.68], ['glow-tin',18.9,5.2],
      ['home-cookies',5,10.3,.68], ['fx-steam',5,4,.83]),
    ],
    inn: [
      scene('tin','#ffc47d',{oak:'herringbone',stone:'limestone',walnut:'chevronwood'},{
        bar:'home-bar-pumps',bottles:'home-bar-mugs',plate:'home-small-plate',bread:'home-baguettes',fruit:'home-apple-basket',
      }, ['glow-waggon',9.4,8.2,.76], ['home-bar-mugs',8,4.7,.81], ['home-sun-sign',12.1,15.7,.85],
      ['home-tea-caddy',22.4,12.4], ['home-stew',23.7,5.4,.76], ['home-spilt-ale',13.9,10.5,.7]),
      scene('tin','#ffc780',{walnut:'chevronwood',oak:'driftplank'},{'double-bed':'home-bed-comfortable',chest:'home-drawers'},
      ...pair('glow-tin',10.3,18.3,9,.88), ['home-key-rack',24,9,.74], ['home-boots',4.5,5.4],
      ['home-mending',16.7,16,.88],['home-spectacles',22,14.8,.74], ['fx-dust',16.7,4.2,.71]),
      scene('mine','#ffc082',{stone:'vaultstone'},{barrel:'transit-barrel',crate:['home-bottle-crate','transit-parcel']},
      ['home-apple-basket',10.2,7.4,.87], ['home-snapped-chain',18.3,8.2,.86], ['home-broom',15.4,7.8,.84,-23], ['fx-drip',20.9,8,.7]),
    ],
  }},

  lilium:{culture:'elven',fabric:'violet',finish:'crystal',maps:{
    'fairy-supper': [
      scene('fairy','#bafba9',{meadow:'blossom',pine:'fernbank'},{
        mushrooms:['wild-feywild-parasols','wild-forest-toadstools','wild-haunted-ghostcaps'],
        tree:['wild-feywild-moonwillow','wild-feywild-cherry'],shrub:'wild-elven-silverfern',pie:'home-berry-tart',
      }, ['realm-lilium-fairy',12.6,7.4,.74], ['wild-feywild-petals',7.9,10.8], ['glow-fairy',8.9,8,.64],
      ['home-invitation',10.7,10.4,.69,-19], ['fx-fairies',10,8.5,2.1]),
    ],
    veiltower: [
      scene('evil','#ae8beb',{moss:'vaultstone',autumn:'graveearth'},{
        tree:'wild-haunted-willow',grave:['field-grave-roses','field-grave-old'],pew:'city-religion-pew',
      }, ...pair('glow-wake',9.4,13.6,7.4), ['field-wreath',16.9,15.8], ['glow-crypt',11.5,10,.88],
      ['wild-haunted-souls',4.5,20.2], ['wild-haunted-asphodel',20.5,14.4,.85]),
      scene('tide','#c4acf9',{walnut:'chevronwood'},{plant:'wild-feywild-dreamthorn',sofa:'city-nightlife-divan'},
      ['city-entertainment-mask',12.1,6.8,.72], ['trade-magic-display',16.7,4.2,.88],
      ['glow-bottle',15,10.7], ['home-invitation',16.7,15.9,.8], ['fx-arcana',11.7,11.8,.85]),
      scene('crystal','#cb99fb',{night:'moonceramic'},{crystals:'wild-crystal-amethyst',lectern:'city-academia-lectern'},
      ['fx-arcana',14.2,10.4,.9], ...pair('wild-haunted-asphodel',6,17,17,.91),
      ['realm-lilium-beacon',16.7,6.8,.93], ['city-religion-incense',10,16.9,.81]),
      scene('evil','#839cff',{stone:'hexbasalt'},{mosaic:'city-religion-mosaic',bones:'field-bones',brazier:'glow-iron'},
      ['glow-crypt',11.5,10,.95], ['wild-haunted-ghostcaps',17.2,14.3,.81],
      ['wild-haunted-souls',11.6,14.1,.77], ['field-grave-web',6.9,8.6,.68], ['fx-mist',11.5,10,1.63]),
    ],
    'moonblind-arcana': [
      scene('bottle','#b0e8ff',{night:'blackwood',marble:'pavonazzo',tile:'moonceramic',walnut:'chevronwood'},{
        crystals:'wild-crystal-opal',bookshelf:'trade-scrolls-display',bookcase:'trade-magic-display',
      }, ...pair('trade-magic-display',14.6,23.4,17.4,.91), ...pair('realm-lilium-beacon',14.2,23.8,12.5,.9),
      ['trade-magic-sign',22.8,23.1], ['realm-lilium-fairy',6,13,.83], ['trade-scrolls-work',31.1,8,.89],
      ['glow-pearl',34.8,6.5,.83], ['glow-fringe',29.5,16.7,.8], ['fx-arcana',23.4,13.5,.98]),
      scene('evil','#9b9dff',{night:'obsidian',stone:'vaultstone',brick:'blueclinker'},{
        crystals:'wild-crystal-sapphire',alchemy:'trade-alchemy-work',table:'trade-magic-work',
      }, ['glow-crystal',21.4,13,.68], ['trade-alchemy-display',25.8,16,.79,90],
      ['glow-evil',28.6,19.5,.84], ['fx-arcana',15.8,13.6,1.41], ['field-scorch',16.6,15.4,.81]),
    ],
    'blue-fire': [
      scene('arc','#72dfff',{night:'runicfloor',stone:'hexbasalt',walnut:'chevronwood',marble:'pavonazzo',tile:'bluefret'},{
        forge:'glow-runic',workbench:['trade-magic-work','trade-jeweller-work'],alchemy:'trade-alchemy-work',
        brazier:'glow-tide',crystals:'wild-crystal-sapphire',
      }, ['realm-lilium-beacon',12.5,4.4,.68], ['trade-magic-wares',4.4,15.6,.83],
      ['wild-crystal-sapphire',18.4,14,.82], ['glow-tide',9.3,21.5,.71], ['glow-tide',4.4,13.2,.74], ['fx-runes',12.5,12.5,1.91]),
    ],
    'rainbell-flower-house': [
      scene('fleur','#caffe5',{ash:'herringbone',tile:'lotusporcelain',grass:'blossom',gravel:'leafpath'},{
        palm:'wild-jungle-banana',plant:'wild-jungle-monstera',shrub:'wild-jungle-orchid',pond:'wild-elven-moonwell',
        pantry:'trade-florist-display',flowers:'trade-florist-wares',
      }, ['trade-florist-display',12.4,16.9,.79,90], ['trade-florist-sign',6.9,22.2,.79], ['field-watering-can',8.9,8,.71],
      ['realm-lilium-fairy',6.4,17.6,.72], ['wild-jungle-bromeliad',27.8,11.8], ['wild-jungle-fern',24.7,16,.87],
      ['glow-fairy',5.1,7.4], ['glow-swarm',26.5,15,.86], ['fx-petals',17.9,9.3,1.24]),
    ],
  }},
  vernie:{culture:'high-elf',fabric:'blue',finish:'walnut',maps:{
    'joined-moons': [
      scene('tide','#a8e1ff',{marble:'travertine',night:'moonceramic',oldroad:'milestone'},{
        ...scholars,tree:'wild-elven-birch',pew:'city-religion-pew',fountain:'city-nobles-fountain',
      }, ['glow-dawn',8,14.6,.39,0,{color:'#ffd875'}], ['glow-orbits',30,14.6,.81],
      ['glow-tide',19,6.3], ['fx-ripple',19,6.3], ...pair('city-academia-board',8,30,5.3,.83)),
      scene('orbits','#9bbfff',{oak:'herringbone',walnut:'chevronwood'},{
        ...scholars,'floor-lamp':['glow-pearl','glow-pearl','glow-crescent','glow-crescent'],
      }, ...pair('realm-vernie-beacon',17,21,9.8,.71), ['city-academia-globe',4.1,7.6,.8],
      ['city-academia-star-chart',34.1,15.2,.82], ['glow-branches',8,15.3], ['glow-tide',30,15.3]),
      scene('tide','#85caff',{marble:'pavonazzo',night:'aetherglass'},{...scholars,crystals:'wild-crystal-sapphire'},
      ['fx-spin',8,11.5,2.07], ['fx-arcana',28,8.5,1.16], ['glow-votive',9.4,12.7,.64],
      ...pair('city-academia-star-chart',8,30,17.4,.71)),
    ],
    'cloud-academy': [
      scene('tide','#b6ecff',{ash:'travertine',oak:'herringbone'},{
        ...scholars,alchemy:'trade-alchemy-work', 'school-desk':'city-academia-desks',
      }, ['city-academia-board',32,10.2,1.53], ...pair('city-academia-lectern',24,40,13),
      ...pair('glow-orbits',22.1,41.9,25), ['realm-vernie-roundel',32,35,1.79], ...pair('glow-pearl',26,38,35.6),
      ['realm-vernie-apparatus',53,10.2], ['home-tea-caddy',54,30.5], ...pair('trade-books-display',7.8,14.2,33.2)),
      scene('orbits','#9aabff',{walnut:'moonceramic',ash:'chevronwood'},{
        ...scholars,telescope:'city-academia-telescope',geode:['wild-crystal-amber','wild-crystal-sapphire'],
      }, ['fx-runes',32,23,3.8], ['realm-vernie-apparatus',32,34,1.48], ...pair('glow-orbits',23,41,13,1.34),
      ...pair('city-academia-star-chart',24.1,39.9,33.2,1.22), ['city-academia-orrery',53,32.2,1.42],
      ['trade-alchemy-display',57.4,35], ['glow-tide',53,35.4]),
    ],
    'ninth-orbit': [
      scene('tide','#a7d8ff',{night:'aetherglass',marble:'pavonazzo',tile:'bluefret',stone:'blueclinker'},{
        ...scholars,alchemy:'trade-potions-work',workbench:'trade-alchemy-work',
        crystals:['wild-crystal-amber','wild-crystal-opal','wild-crystal-amethyst'],
      }, ['city-academia-potions',2.4,14.6,.86], ['glow-orbits',25.2,15.9,.61],
      ['realm-vernie-beacon',14.5,24,.81], ['fx-arcana',14.5,9.6,1.17], ['trade-scrolls-wares',23.9,13.9,.71]),
    ],
    'last-penny': [
      scene('tin','#ffaf6e',{oak:'driftplank'},{
        bar:'home-bar-poor',chair:'home-chair-poor',bench:'culture-human-bench',stool:'culture-human-stool',
        coins:'home-loose-change',bottles:'home-bar-mugs',
      }, ['city-slums-boots',9.8,10.6,.72], ['home-spilt-ale',6.8,7.1,.74], ['glow-drip',3.3,8.2,.71],
      ['home-dartboard',6.1,11.1,.79], ['fx-flame',3.3,8.1,.32]),
    ],
    'birdsong-house': [
      scene('fringe','#ffd7a3',{marble:'pavonazzo',oak:'herringbone'},{
        chandelier:'glow-ball','peacock-divan':'city-nightlife-divan',bench:'city-nobles-bench',
      }, ['city-entertainment-stage',29,8,1.55], ['home-piano',28.9,8,.94], ...pair('trade-music-display',22,36,9.2),
      ...pair('glow-swan',22,36,29), ...pair('city-nobles-vase',24,34,34,1.67), ['realm-vernie-roundel',29,33,1.43],
      ['home-layer-cake',47.1,13.7], ['city-entertainment-paintings',10,27.8], ['fx-dust',29,15.2,1.66], ['home-invitation',48.8,28.6]),
      scene('fringe','#e1b5ff',{walnut:'versailles',marble:'travertine'},{
        'floor-lamp':'glow-swan',vanity:'home-triptych','peacock-divan':'home-sofa-royal',
      }, ...pair('city-nobles-vase',21,37,8,1.38), ['trade-florist-wares',25,16], ['home-invitation',28.6,26,.88],
      ['home-piano',29,32,1.24], ...pair('glow-fringe',24,34,32), ['home-bread-rack',44.3,31],
      ['city-entertainment-paintings',10,8.3,.93], ['glow-fleur',48,29]),
    ],
    'missing-floor': [
      scene('gas','#a7dfff',{walnut:'chevronwood',oak:'herringbone',marble:'pavonazzo',tile:'bluefret'},{
        ...scholars,tree:'wild-elven-birch',alchemy:'trade-alchemy-work',
      }, ['city-commerce-counter',40,37.8], ['trade-books-wares',41.3,37.8], ['glow-orbits',40,41.6],
      ['field-papers',12,10.7], ['field-scrolls',42.3,10.2], ['home-spectacles',37.2,9.5],
      ['glow-tide',40,29], ['home-ink-spill',8.1,26.8], ['fx-dust',40,9.5,1.48]),
      scene('orbits','#b2b6ff',{walnut:'blackwood',deepwater:'luminoussea',tile:'aetherglass',night:'moonceramic'},{
        ...scholars,alchemy:'trade-alchemy-work',crystals:'wild-crystal-sapphire',
      }, ['realm-vernie-apparatus',43.8,9.3,.77], ['field-papers',38,27], ['field-papers',41.5,28],
      ['trade-books-wares',39,28.2], ['fx-arcana',40,27,1.54], ['fx-runes',9.5,25,1.89],
      ...pair('city-entertainment-mask',68.2,72.8,24.5,.81), ['glow-orbits',70.5,21.6,.88]),
      scene('evil','#d6aeff',{marble:'pavonazzo',night:'runicfloor',tile:'moonceramic',ice:'glacialrift'},{
        ...scholars,workbench:['trade-books-work','trade-scrolls-work'],crystals:['wild-crystal-opal','wild-crystal-shards'],
      }, ['field-tipped-ink',42.1,10.3], ['trade-books-wares',69.2,11.1], ['city-academia-board',40,6.7],
      ['glow-orbits',9.5,21.6,.84], ...ring('field-papers',40,40,2.65,5,.86), ['fx-runes',40,40,2.47],
      ['fx-arcana',70.5,28.6,1.34], ['realm-vernie-beacon',37.5,24.4]),
    ],
  }},

  purlpurn:{culture:'halfling',fabric:'moss',finish:'oak',maps:{
    'pippin-press': [
      scene('tin','#ffc676',{meadow:'orchardgrass',gravel:'leafpath',oak:'herringbone',brick:'rustica'},{
        ...apples,bar:'home-bar-pumps','corner-bar':'home-bar-corner','back-bar':'home-flagon-rack',basket:'home-apple-basket',
      }, ['realm-purlpurn-cider',22.5,6.6,.89], ['glow-tin',18.5,5.1], ['glow-waggon',9,9.1,.84],
      ['home-spilt-ale',13.9,7.3,.81], ['home-torn-pie',15.8,18.5,.87], ['realm-purlpurn-beacon',17.9,17.1,.81],
      ['wild-autumn-maple-leaves',19.2,19.4,.63], ['fx-leaves',23.5,15,1.0]),
    ],
    'orchard-rest': [
      scene('tin','#ffbe71',{grass:'orchardgrass',oak:'herringbone',stone:'rustica',ash:'driftplank'},{
        ...apples,hay:'field-hay-bale',bar:'home-bar-working',
      }, ['realm-purlpurn-cider',21,3.8,.72], ['glow-tin',22.7,7.4], ['glow-waggon',9,8,.75],
      ['home-stag-sign',9.8,14.4,.74], ['field-pitchfork',23,14.4,.76,-27], ['glow-storm',20,18.6],
      ['realm-purlpurn-beacon',8,17.2,.83], ['fx-leaves',5,17,.92]),
      scene('tin','#ffd088',{oak:'driftplank',ash:'herringbone',walnut:'chevronwood'},{
        ...apples,'double-bed':'home-bed-comfortable',cot:'field-bed-kit',
      }, ['home-key-rack',22.8,11,.83], ['home-apple-basket',21.5,14,.86], ['home-boots',16,8],
      ['realm-purlpurn-beacon',9.1,12.5,.77], ['home-bundle',19.1,8.6,.87], ['fx-dust',13,7.2,.72]),
    ],
    'cinder-apiary': [
      scene('tin','#ffbf6b',{meadow:'orchardgrass',ash:'driftplank'},{
        ...apples,campfire:'field-campfire',hay:'field-hay-bale',basket:'city-market-basket',
      }, ['wild-grassland-pollen',13.6,6.3,1.12], ['wild-grassland-pollen',9.6,15.2,1.23],
      ['field-scythe',18.6,15.8,.92,-24], ['home-apple-basket',21.3,6.6,.86], ['glow-tin',24.7,3.1],
      ['fx-smoke',12.6,8.9,1.18], ['fx-leaves',4.4,12.6,1.32]),
    ],
    'under-apple-hill': [
      scene('tin','#ffc578',{grass:'orchardgrass',oak:'herringbone',brick:'kilntile',walnut:'chevronwood'},{
        ...apples,produce:'home-apple-basket',basket:'city-market-basket','double-bed':'home-bed-comfortable',
      }, ['home-rolling-pin',14.1,5.3,.86,-15], ['glow-waggon',13.5,9.7,.78], ['home-spectacles',24,14.9,.65],
      ['glow-finger',21.4,10.6], ['home-mending',3.3,13.4,.86], ['fx-leaves',5,4.2,1.32],
      ['realm-purlpurn-beacon',15.6,18.6,.72]),
    ],
    'lanternwake-fair': [
      scene('wish','#ffcb76',{grass:'orchardgrass',oak:'herringbone',walnut:'marquetry',dirt:'leafpath'},{
        ...apples,drums:'city-entertainment-drums','card-table':'home-hazard', 'market-stall':'city-market-stall',
      }, ...pair('city-entertainment-curtain',18.2,30.8,4.6,.77), ...pair('glow-waggon',18.1,30.9,10),
      ['realm-purlpurn-cider',38,14.2], ['realm-purlpurn-beacon',40,9], ['glow-tin',8.4,8.4],
      ['home-skittles',39,28.6,1.1], ...pair('glow-wish',20.6,28.4,18.3,1.09), ['glow-waggon',39,21.5], ['glow-waggon',14.7,25.8],
      ['field-pumpkins',32.8,30.8,.84], ['fx-leaves',24.5,12,2.1], ['fx-fireflies',7,17,1.6]),
    ],
  }},
};
