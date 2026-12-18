import {scene, pair, beam} from './steam-dress-excursions-kit.mjs';

export const industry = {
  kana: {culture:'steampunk', fabric:'blue', finish:'brass', maps:{
    'winter-sill': [
      scene('storm','#8deeff',{ice:'glacialrift',snow:'snowdunes'},{
        'snow-fir':['wild-snow-spruce','wild-snow-cedar'], pine:['wild-pine-pine','wild-pine-cedar'],
        crystals:['wild-glacier-prism','wild-glacier-needles','wild-glacier-chips'],
      }, ['realm-kana-frozen-engine',14.2,13,.83,-26], ['field-snow-paws',11.1,14.4,.84,50],
      ['realm-kana-beacon',9.4,8.5,.74], ['wild-glacier-seracs',24,7,.82],
      ['fx-snow',19.8,6.8,1.18], ['fx-mist',17,15.2,1.3]),
    ],
    'brass-menagerie': [
      scene('gas','#aee9ff',{brickroad:'redsetts',marble:'onyxhall',tile:'copperhex',stone:'riveted'},{
        tree:'wild-forest-beech', flowers:'wild-grassland-poppies', crate:'transit-iron-box', mosaic:'realm-kana-roundel',
      }, ['realm-kana-ornithopter',41.5,51,.84], ...pair('glow-foundry',36,47,51),
      ...pair('city-commerce-booth',5.8,13.2,11.3,.8), ...pair('transit-coil',38,45,38,.68),
      ['realm-kana-beacon',41.5,20], ['city-entertainment-tickets',11,6.4], ['fx-cogs',45.7,9,1.14]),
      scene('mine','#8cdeff',{stone:'riveted',brick:'blueclinker',ash:'driftplank',tile:'copperpipe'},{
        workbench:['transit-lathe','trade-blacksmith-work'],crate:'transit-iron-box',boulder:'wild-badlands-ore',
        alchemy:'trade-alchemy-work', barrel:'transit-barrel',
      }, ...pair('transit-pump',36.5,46.5,38), ['transit-twin-lines',41.5,34.4,1.4], ['glow-arc',43.6,41.4,.91],
      ['transit-gears',41.5,5.6,.8], ['glow-elixir',72.5,20.6,.84], ['glow-coal',10.9,27],
      ['fx-steam',43.8,37,1.3], ['fx-cogs',41.5,9,1.35]),
      scene('evil','#cb96ff',{night:'aetherglass',stone:'blackwood',oak:'chevronwood',tile:'moonceramic'},{
        workbench:'trade-music-work', bookcase:'trade-scrolls-display', candles:'glow-votive', web:'depth-gossamer',
      }, ...pair('city-entertainment-curtain',38.1,44.9,6.4,.65),
      ...pair('city-entertainment-mask',39,44,10.9), ['glow-orbits',41.5,6.2,.72],
      ['transit-coil',26,19.9,.74], ['glow-arc',59.3,27,.8], ['fx-arcana',41.5,38,1.8],
      ['city-entertainment-puppet',72.5,12,.8]),
      scene('arc','#86dfff',{ice:'floatice',marble:'pavonazzo',tile:'prismglass',night:'runicfloor'},{
        crystals:['wild-glacier-needles','wild-glacier-chips','wild-glacier-prism'], 'snow-fir':'wild-snow-spruce',
        globe:'city-academia-globe',telescope:'city-academia-telescope',
      }, ['realm-kana-frozen-engine',24.5,27.2,.75], ...pair('transit-turbine',37,46,49,.73),
      ...pair('glow-claw',38,45,52,1.4), ['fx-mist',41.5,51,1.5], ['fx-cogs',37.1,23.5,1.16],
      ['realm-kana-beacon',43.1,41.4], ['glow-orbits',41.5,6,.83]),
    ],
    'soot-and-spoke-smithy': [
      scene('foundry','#acdeff',{brick:'yardsteel',ash:'herringbone',oak:'crossbrace',gravel:'coalfield'},{
        workbench:['transit-lathe','city-industrial-workbench'],sack:'city-industrial-coal',crate:'transit-iron-box',
      }, ['trade-blacksmith-display',19.8,7.5,.84,90], ['trade-weaponsmith-wares',22.1,5.4,.87],
      ['realm-kana-beacon',26.6,6.6,.85], ['trade-blacksmith-sign',27.8,10.8,.85],
      ['city-industrial-toolbox',11.6,13.6], ['glow-mine',24.1,16.3], ['fx-embers',8.2,5.5]),
    ],
    'seven-seals': [
      scene('gas','#b1e7ff',{marble:'chessmarble',tile:'blueclinker',walnut:'chevronwood',ash:'driftplank',stone:'riveted'},{
        'market-stall':['city-market-spice','city-market-stall'],produce:'city-market-produce',scales:'city-financial-scales',
        fountain:'city-nobles-fountain', crate:['transit-cargo','transit-parcel','transit-tea'], 'covered-wagon':'transit-goods',
      }, ...pair('trade-auction-display',14.4,28.6,3.8,.92), ...pair('realm-kana-beacon',15,28,11,.85),
      ['glow-orbits',21.5,6.6,.8], ...pair('glow-gas',14.2,28.8,20.5), ['glow-tide',21.5,20.5,.9], ['fx-ripple',21.5,20.5],
      ['glow-foundry',8.4,21.6], ['glow-foundry',34.7,23.4], ['city-commerce-ledger',7.9,7.2,.74]),
      scene('gas','#ffce83',{walnut:'blackwood',stone:'riveted',marble:'pavonazzo'},{
        chest:'city-financial-coffer',scales:'city-financial-scales','high-chair':'realm-kana-seat',
      }, ['city-financial-ballot',21.5,8.5,.8], ...pair('glow-gas',16.9,26.1,5.4,.86),
      ['glow-foundry',9.5,7.1,.85], ['home-clock',40.3,9,.78], ['city-commerce-register',8.5,5.6,.6]),
    ],
    'swans-court': [
      scene('fringe','#ffdb9a',{marble:'pavonazzo',walnut:'versailles',tile:'blackoctagon'},{
        fountain:'city-nobles-fountain',feast:['home-royal-setting','home-cheese-fruit'],piano:'home-piano',
      }, ['glow-swan',17,8.9], ['glow-swan',17,17.1], ...pair('city-nobles-planter',13.2,20.8,12.7,.76),
      ['glow-fringe',2.4,8.9], ['glow-fleur',28.5,13.4,.81], ['home-key-rack',12.1,2.1,.86], ['fx-ripple',17,12.7]),
      scene('pearl','#c4f6fb',{marble:'chessmarble',walnut:'versailles',tile:'lotusporcelain'},{
        bath:'home-bath-royal','double-bed':'home-bed-royal',wardrobe:'home-wardrobe-royal',chest:'home-drawers',
      }, ...pair('home-towel-stand',15.3,18.7,17.4,.79), ['glow-swan',17,15,.78],
      ...pair('fx-steam',13.2,20.8,17.1), ...pair('glow-fringe',2.6,31.4,12.1,.85), ['glow-ball',17,4.2,.69]),
    ],
  }},
  'city-of-rain': {culture:'gnomish',fabric:'teal',finish:'walnut',maps:{
    'brass-orbit': [
      scene('gas','#b2e8ff',{night:'blackwood',ash:'riveted'},{
        mosaic:'realm-rain-roundel','floor-lamp':'realm-rain-beacon',telescope:'city-academia-telescope',globe:'city-academia-globe',
      }, ['realm-rain-big-bell',10,10.1,.59], ['transit-gears',9.9,4.1,.62], ['fx-cogs',9.9,4.1,.76],
      ['realm-rain-umbrella',12.4,18.7,.75,-25], ['glow-orbits',10,16.4,.68]),
    ],
    'last-hour': [
      scene('gas','#a0e3ff',{marble:'blueclinker',night:'brassgear',mossland:'fernbank'},{
        candles:'glow-votive', tree:['wild-haunted-willow','wild-forest-oak-dead'], shrub:'wild-forest-bracken',
      }, ['realm-rain-big-bell',22.4,8.4,.59], ['realm-rain-umbrella',22.5,20.9,.87,22],
      ['glow-storm',18,20.8,.79], ['transit-gears',6.6,11.9,.57,25], ['fx-rain',13,10,3.3], ['fx-splash',9.7,14]),
    ],
    'mothlight-theatre': [
      scene('fringe','#ffd391',{walnut:'chevronwood',tile:'chessmarble',ash:'driftplank',oak:'basketparquet',night:'royalbrocade'},{
        'high-chair':'home-chair-wealthy', screen:'city-entertainment-curtain',chandelier:'glow-empire',drums:'city-entertainment-drums',
      },beam('glow-search',13,9,335,41,38,'#97dcff',.52),beam('glow-search',25,9,205,41,38,'#ffd3a0',.52),
      ['city-entertainment-conductor',19,4.1,.83], ['city-entertainment-mask',5.5,3.6,.59],
      ['city-entertainment-palette',34.3,4,.65], ['glow-gas',35.1,6.4,.82], ['city-entertainment-tickets',34.9,24.1,.94], ['glow-finger',32.2,25],
      ['realm-rain-umbrella',28.5,24.4,.85], ['glow-drip',3.3,3.6]),
    ],
    'needle-alley': [
      scene('gas','#ffbd76',{oak:'herringbone',brick:'blueclinker',cobble:'canalgrate'},{
        workbench:'trade-tailor-work','floor-lamp':'glow-fringe',feast:'home-breakfast',basket:'home-laundry-basket',
      }, ['trade-tailor-display',10.8,11,.77], ['trade-tailor-sign',12.6,20.2,.85], ['glow-gas',7.3,3,.74],
      ['home-sewing-box',5.1,13.4,.8], ['realm-rain-umbrella',8.5,19,.7], ['fx-rain',4,20.7,.39]),
      scene('tin','#ffc68a',{tile:'bluefret',ash:'driftplank',walnut:'chevronwood',oak:'basketparquet'},{
        'round-rug':'home-nursery-rug',basket:'home-laundry-basket',cloth:'home-mending',
      }, ['home-game-toy',10,15,.81], ['home-rocker',12.8,12.5,.7,-25], ['home-sewing-box',9.6,2.1,.71],
      ['glow-tin',8.4,6.9,.8], ['fx-dust',10.4,13.7,.91], ['home-soap-tray',4,3.7,.74], ['glow-finger',3.8,9.3,.8]),
    ],
    'last-encore': [
      scene('fringe','#ffacbd',{walnut:'blackwood',ash:'marquetry',tile:'blackoctagon'},{
        'floor-lamp':'glow-fringe',feast:'home-royal-setting',bottles:'home-wine-pair','back-bar':'home-flagon-rack',
        'tavern-sign':'city-nightlife-sign',sofa:'city-nightlife-divan',bar:'city-nightlife-bar',
      }, ['city-entertainment-mask',27.1,2.5,.67], ['glow-fringe',30.7,5.8], ['glow-gas',30.6,18.8],
      beam('glow-search',7.7,5,350,34,32,'#fce4a6',.63),beam('glow-search',17.3,5,190,34,32,'#ffb9cf',.63),
      ['glow-swan',12.5,16.5,.74], ['realm-rain-umbrella',14.8,20.4,.84,18]),
    ],
  }},
  'city-of-blood': {culture:'vampiric',fabric:'velvet',finish:'iron',maps:{
    'keyless-lodge': [
      scene('tin','#ffc889',{marble:'blueclinker',oak:'driftplank'},{
        workbench:'city-industrial-workbench',sawhorse:['trade-smuggler-work','sawhorse','trade-pawn-work','sawhorse'],
      }, ...pair('home-key-rack',20,30,6.8,1.17), ...pair('glow-gas',17.2,32.8,20.8,.92),
      ['trade-pawn-display',25,5,1.55], ['trade-pawn-sign',28,34.3], ['home-missive',42,19.3,.8]),
      scene('evil','#ff627d',{walnut:'chevronwood',marble:'onyxhall'},{
        'stag-banner':'realm-blood-standard','high-chair':'realm-blood-seat', 'banquet-service':['home-wine-pair','home-decanter'],
      }, ...pair('realm-blood-beacon',22,28,8.5,1.2), ...pair('glow-serpent',18.5,31.5,27),
      ['city-nightlife-cache',9,25], ['city-financial-ballot',25,14], ['home-snapped-chain',26.4,14.5],['fx-bats',25,5,1.25]),
    ],
    'velvet-knot': [
      scene('tea','#ffce98',{brick:'rosebrick',ash:'driftplank',oak:'driftplank'},{
        basket:'home-laundry-basket',cloth:'home-mending',workbench:'trade-tailor-work',
      }, ['home-washboard',3.2,7.1,.8,23], ['city-residential-clothesline',9.8,11.4,.8],
      ['glow-tin',11.5,9.9,.91], ['glow-finger',17.4,13.7], ['home-broom',18.8,6.5,.9], ...pair('fx-steam',4.7,7.1,7.3,.72)),
      scene('evil','#fc6889',{walnut:'blackwood',stone:'vaultstone',moss:'hexbasalt',water:'bloodtide'},{
        cards:'city-nightlife-cards',sofa:'city-nightlife-divan',grate:'city-sewer-grate',rowboat:'transit-dinghy',
      }, ['city-slums-stash',9.6,3.7,.76], ['trade-smuggler-display',16.1,7.1,.75], ['glow-evil',19,11.3],
      ['city-sewer-leak',3.1,16.9,.85], ['fx-drip',8.8,16.4], ['home-spilt-ale',7.7,9.5,.75]),
    ],
    'brass-game': [
      scene('fringe','#ffa0a7',{ash:'blackwood',tile:'brassgear',oak:'marquetry'},{
        'card-table':'home-poker','floor-lamp':'glow-fringe',stool:'culture-tiefling-stool',
      }, ...pair('city-nightlife-divan',20,32,25), ...pair('realm-blood-beacon',18,34,13),
      ['home-hazard',26,7], ['city-nightlife-bar',26,27], ['glow-empire',26,23,.68], ['city-nightlife-sign',29,32]),
      scene('crescent','#ffcf7e',{walnut:'onyxhall',ash:'blackwood'},{
        'judges-bench':'city-financial-judge', scales:'city-financial-scales', coins:'city-financial-coins',
      }, ...pair('home-roulette',20.5,31.5,27), ...pair('glow-serpent',17.4,34.6,10.5),
      ['glow-empire',26,6,.85], ['city-nightlife-cache',43,25], ['city-nightlife-cards',20.4,26.8,.85], ['home-purse',31.6,27.4]),
    ],
    'gutter-race': [
      scene('tin','#ef7187',{cobble:'blackpavers',oak:'driftplank',tile:'blueclinker',brick:'rustica',walnut:'blackwood'},{
        grate:'city-sewer-grate',workbench:'trade-potions-work',crate:'city-slums-crate',cloth:'trade-tailor-wares',
      }, ['trade-bakery-sign',1.8,8.3,.68], ['city-slums-refuse',3.6,11.4,.8], ['glow-gas',6.1,7.3,.72],
      ['realm-blood-beacon',13.4,5.4,.61], ['trade-potions-sign',2,13.3,.7], ['glow-tin',15.2,12.1],
      ['field-wheel-ruts',8.9,6.4,.9,85], ['city-sewer-leak',12,13.7,.66]),
    ],
    'gilded-lock': [
      scene('gas','#ff9b86',{grass:'graveearth',meadow:'bloodtide',brickroad:'blackpavers',oak:'blackwood',marble:'onyxhall',tile:'brassgear'},{
        tree:'wild-bloodlands-crimson',flowers:'wild-bloodlands-poppies',desk:'city-financial-desk',scales:'city-financial-scales',
      }, ...pair('realm-blood-beacon',36.7,43.3,38.5), ...pair('city-financial-coffer',37,43,25.9),
      ['fx-cogs',40,22.5,1.44], ['city-commerce-register',42,8.8], ['glow-tin',69,9.1], ...pair('glow-fringe',9,71,25.3)),
      scene('mine','#ffc071',{stone:'vaultstone',brick:'riveted',tile:'copperhex',oak:'crossbrace',marble:'blackoctagon'},{
        workbench:['trade-books-work','trade-scrolls-work'],boulder:'wild-cavern-flowstone',crystals:'wild-crystal-amber',
      },['transit-press',42.7,23.2,.63], ['field-tipped-ink',41.6,10,.78], ['city-commerce-ledger',73.6,37,.9],
      ['glow-coal',68.5,36.8], ['glow-mine',7,37], ['fx-steam',42.7,22.2,.92], ['city-financial-vault',71,5.2,.78]),
      scene('evil','#f9688c',{night:'blackwood',tile:'brassgear',marble:'onyxhall',oak:'chevronwood',stone:'hexbasalt'},{
        throne:'realm-blood-seat',chest:'city-financial-coffer',crystals:'wild-crystal-amber', desk:'city-financial-desk',
      }, ...pair('city-financial-vault',9,71,5.4,.78), ...pair('glow-crescent',10.6,72.6,11.7),
      ...pair('realm-blood-beacon',53,58,20), ['city-nightlife-cache',24.5,19.1], ['glow-evil',42.2,38], ['fx-bats',9,37]),
    ],
  }},

  dashnormantica: {culture:'dwarven',fabric:'leather',finish:'iron',maps:{
    coalheart: [
      scene('foundry','#91e7ff',{stone:'hexbasalt',moss:'vaultstone',night:'yardsteel',tile:'copperhex',ash:'driftplank'},{
        forge:['city-industrial-foundry','glow-smith','glow-smith'],boulder:['wild-badlands-ore','city-industrial-coal'],
        cart:'transit-ore',workbench:['trade-pawn-work','city-industrial-workbench'],
      }, ...pair('transit-crucible',16.5,21.5,4,.72), ...pair('glow-foundry',13.7,24.3,17,.92),
      ['transit-twin-lines',12.8,2.8,1.05], ['glow-mine',7.4,16], ['glow-foundry',33.5,11,.72],
      ['trade-blacksmith-display',23,22,1.35], ['fx-embers',19,10.6,1.4]),
    ],
    'salt-rivet': [
      scene('pier','#b6e9ff',{brick:'blueclinker',stone:'riveted',deepwater:'oceanfoam'},{
        workbench:'city-industrial-workbench',crate:'transit-iron-box',barrel:'transit-barrel',rowboat:'transit-skiff',
      }, ['transit-capstan',21.4,14.4,.74], ['city-harbour-anchor',8.4,12.5,.69,26], ['glow-sea',17.5,4.7,.83],
      ['transit-bollard',24.7,12.6,.7], ['transit-bollard',24.7,15.4,.7], ['fx-current',23.5,5,.9]),
    ],
    'coppervein-quarry': [
      scene('mine','#ffc470',{field:'scree',stone:'granite',moss:'hexbasalt',clay:'rustmesa',ash:'driftplank',oak:'driftplank'},{
        workbench:['transit-saw','city-industrial-workbench'],rubble:'wild-mountain-scree',boulder:['wild-badlands-ore','wild-mountain-shale'],
        pine:'wild-pine-spruce',cart:'field-handcart',
      }, ['transit-drill',47.6,26.8,1.18,30], ['transit-loaded-belt',45,30,.97], ['city-industrial-toolbox',43,29],
      ['glow-foundry',48,22], ['glow-mine',6,9], ['glow-tin',11,30], ['transit-crane',30.4,10.6,1.12,-29],
      ['field-pickaxe',25.4,19.5,1.13,18], ['fx-dust',45.5,27.2,1.4]),
    ],
    'malt-and-marrow': [
      scene('mine','#ffba74',{brick:'copperpipe',stone:'yardsteel',oak:'herringbone'},{
        workbench:'city-industrial-workbench', 'back-bar':'home-flagon-rack',feast:['home-stew','home-sausage'],
        bread:'home-baguettes',sack:'field-grain-sacks',
      }, ...pair('transit-meter',6.9,12.7,2.5,.76), ...pair('fx-steam',4.1,9.9,2.1,.91),
      ['transit-valve',15.8,8.6,.7], ['glow-mine',7.3,8.6], ['glow-foundry',27.3,6.8,.85],
      ['home-bottle-crate',23.5,9.4], ['home-spilt-ale',18.7,19.5], ['home-bar-mugs',14.7,16.9,.8]),
    ],
    'high-tide': [
      scene('storm','#b6eaff',{oak:'teakdeck'},{
        'ship-wheel':'transit-helm',column:'transit-mast','rope-coil':'transit-rope',rowboat:'transit-skiff','wet-net':'transit-net',
      }, ['transit-anchor',67,25,1.15], ['transit-capstan',63,21.8], ...pair('transit-cannon',28,50,16,1.24),
      ...pair('transit-shot',28,50,18.3), ...pair('glow-sea',33,52,22,1.15),
      beam('glow-beacon',70,25,0,85,50,'#c7f1ff',.7), ['transit-grating',42,25,1.44],
      ['transit-manifest',10.7,25], ['fx-current',69,14,2], ['fx-current',69,36,2]),
      scene('sea','#ffb870',{walnut:'driftplank'},{'banquet-service':['home-stew','home-chicken','home-sausage'],stove:'home-range'},
      ...pair('glow-sailor',36,51.5,19,1.17), ...pair('glow-whale',36,51.5,30),
      ['home-clock',11,20.5,1.13], ['glow-storm',18,21.3], ['home-bottle-crate',59,29],
      ['trade-cartography-work',11,28.5], ['transit-iron-box',64.6,25], ['fx-steam',28,23.6,.89]),
      scene('mine','#edbd94',{walnut:'crossbrace'},{crate:['transit-iron-box','transit-ore','transit-cargo'], barrel:'transit-barrel'},
      ['transit-boiler',40.9,25,.86], ['transit-tank-vessel',63,24.8,.79,90], ...pair('glow-foundry',32.8,48.9,25),
      ['city-commerce-ledger',20.5,27.5], ['trade-pawn-work',11.8,22], ['glow-mine',17,21],
      ['transit-grating',25.6,23.2,.79], ['transit-manifest',19.8,21,.85]),
      scene('foundry','#85ecff',{walnut:'blueclinker'},{crate:'transit-iron-box','foundry-wheel':'transit-gears'},
      ['transit-dynamo',41,25,.83], ['transit-pump',58,25,.94], ['transit-panel',20.1,25.5],
      ...pair('transit-twin-lines',34,48,20,1.5), ...pair('transit-twin-lines',34,47,30,1.5),
      ['transit-burst-pipe',33,26,.76,90], ['fx-steam',33,24,1.48], ['glow-arc',13.4,22.6],
      ['glow-runic',49,24.3,.82], ['glow-arc',40.9,28.5,.78], ['fx-cogs',12.1,25,.89]),
    ],
    'depths-twelve-chimes': [
      scene('mine','#ffcf81',{ash:'driftplank',oak:'herringbone',ashland:'coalfield'},{
        cart:'field-handcart',workbench:'city-industrial-workbench',rubble:'city-industrial-slag',
      }, ['transit-station-time',19.7,18.1], ['transit-points',39.7,25], ['transit-semaphore',50.5,18.5],
      ['transit-ore',26.8,11], ['transit-drill',17.2,33.6,.88], ['glow-mine',14,6.7], ['glow-gas',53.1,11.8],
      ['fx-smoke',12,27.1], ['transit-loaded-belt',31,30.2,.82]),
      scene('foundry','#88ecff',{stone:'riveted',brick:'copperhex',ashland:'cinderfield',lava:'emberstream'},{
        forge:'glow-smith',brazier:'glow-coal',workbench:'city-industrial-workbench',
      }, ['transit-crucible',15,30,.92], ['transit-mould',8.4,35.6,.75], ['transit-mould',57.4,15,.88],
      ['transit-lift',58,26,.7], ['glow-foundry',34,20.6,.84], ['fx-embers',31,16,2.1], ['wild-volcanic-sparks',32,28,1.33]),
      scene('mine','#89e8ff',{night:'moonceramic',ashland:'coalfield',sandstone:'milestone'},{
        crystals:['wild-crystal-amber','wild-crystal-sapphire'],boulder:'wild-cavern-flowstone',workbench:'transit-lathe',
      }, ['transit-gears',21.5,31], ['transit-gears',44.3,10.6], ['transit-panel',11.7,13.4,.84],
      ['glow-gas',18.9,21.1,.85,0,{color:'#ffd382'}], ['glow-arc',47.1,21.1,.65],
      ['fx-embers',22,18.2,1.2], ['fx-arcana',44,18.3,1.2], ['transit-meter',43.2,33], ['fx-mist',33,26.5,1.55]),
      scene('foundry','#ffd586',{ashland:'coalfield',flagstone:'blackpavers',brickroad:'redsetts'},{
        brazier:'glow-coal',workbench:'city-industrial-workbench',boulder:'wild-mountain-shale',
      }, ...pair('transit-gears',25.7,38.3,20,1.11), ['transit-dynamo',32,15.9,.92], ['fx-embers',32,17.1,1.49],
      ['fx-pendulum',32,24.6,1.68], ['transit-mould',13.6,24], ['transit-valve-wheel',50,25],
      ['glow-arc',32,9.3,.88],['glow-mine',55.4,33]),
    ],
  }},
};
