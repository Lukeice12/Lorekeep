import {scene, pair, ring, beam} from './steam-dress-excursions-kit.mjs';

export const harbours = {
  granda:{culture:'beastfolk',fabric:'teal',finish:'bamboo',maps:{
    'hearthspring-baths': [
      scene('pearl','#8be7ee',{tile:'lotusporcelain',marble:'travertine',brick:'copperpipe',water:'sulphurpool',night:'waveceramic'},{
        palm:'wild-beach-fan',plant:'wild-jungle-monstera',chandelier:'glow-fleur',basket:'home-laundry-basket',
      }, ['fx-steam',7,6.6,1.24], ['fx-steam',19,9,1.63], ['fx-ripple',19,13.4,1.5], ['fx-bubbles',31,6.8],
      ['glow-tide',31,5.6], ['glow-pearl',24.2,23.5], ['home-towel-stand',9.4,15.2], ['home-towel-stand',33.1,22.3],
      ['transit-meter',28,13,.64],['realm-granda-beacon',14,19.6,.84],['glow-votive',32.1,24.7]),
    ],
    'ash-caldera': [
      scene('coal','#ff9e59',{ashland:'caldera',lava:'emberstream',dirt:'crackedmud'},{
        boulder:['wild-volcanic-basalt','wild-volcanic-scoria','wild-volcanic-pumice'],
        geode:['wild-volcanic-sulfur','wild-volcanic-obsidian'],crystals:'wild-volcanic-glass',
      }, ['wild-volcanic-vent',58,36,1.18], ['wild-volcanic-sparks',73,41,1.4], ['realm-granda-beacon',67,33.3,1.2],
      ['wild-volcanic-magma',38,35,1.37,90], ['fx-embers',65,38,3], ['fx-smoke',58,31,2.4],
      ['field-cairn',24,35], ['field-warning',22,34], ['field-scorch',16.5,37,1.14]),
    ],
    'regents-garden': [
      scene('pearl','#ffca78',{tile:'travertine',oak:'herringbone'},{
        palm:'wild-beach-coconut',flowers:['wild-jungle-orchid','wild-jungle-bromeliad'],
        'moth-canopy':'realm-granda-canopy',plant:'wild-jungle-monstera',bench:'city-nobles-bench',
      }, ['realm-granda-pool',32,10,1.65], ...pair('glow-pearl',26,38,10), ...pair('wild-jungle-kapok',24,40,36,.87),
      ['city-nobles-fountain',32,38,1.28], ['fx-ripple',32,38], ['fx-petals',32,24,1.74],
      ...pair('wild-jungle-banana',7,15,34,1.2), ['wild-jungle-fern',11,30], ['city-nobles-birdbath',11,16.2,1.2],
      ['glow-fairy',10,32,1.4], ['trade-books-display',57,27], ['city-entertainment-paintings',49.5,11]),
      scene('fleur','#a4efa9',{walnut:'herringbone',tile:'lotusporcelain',meadow:'blossom'},{
        tree:['wild-beach-coconut','wild-jungle-banana','wild-jungle-fig'],flowers:['wild-jungle-fern','wild-jungle-orchid'],bench:'city-nobles-bench',
      }, ...pair('city-nobles-planter',27,37,10,1.4), ['wild-jungle-cenote',32,37,1.4],
      ...pair('realm-granda-beacon',26,38,36), ['fx-bubbles',32,37], ['fx-fireflies',32,24,2.3],
      ['wild-jungle-fig',11,10,.89], ['field-letter',12.1,12.5], ['city-entertainment-paintings',53,31.5,1.5],
      ...pair('city-nobles-vase',48.8,57.2,34,1.42), ['glow-swan',53,36.4]),
    ],
    'gull-window': [
      scene('whale','#ffcd85',{tile:'claylozenge',ash:'teakdeck',brick:'rosebrick',water:'oceanfoam'},{
        palm:'wild-beach-fan',flowers:'wild-jungle-orchid',plant:'wild-jungle-monstera',feast:'home-oysters',fish:'trade-fishmonger-wares',
      }, ['realm-granda-canopy',10,4,.65], ['glow-whale',14.2,5.5,.82], ['wild-beach-shells',3.3,4.5,.7],
      ['glow-reed',7.4,16.2,.9], ['home-broom',16.9,17.1,.78], ['fx-current',11,1.7,.76]),
      scene('fringe','#ffd7b1',{ash:'driftplank',oak:'basketparquet',tile:'bluefret'},{
        bottles:'city-entertainment-palette',plant:'wild-jungle-orchid',basket:'home-laundry-basket',
      }, ['city-entertainment-paintings',3.9,8.1,.82], ['fx-sunbeam',8.5,10,.96],
      ['glow-fringe',14.7,10.6,.89], ['home-bundle',11.7,16.6,.8], ['glow-votive',14.9,16.4,.94]),
    ],
    'neroli-and-rain': [
      scene('pearl','#ffd59d',{marble:'travertine',tile:'lotusporcelain',ash:'teakdeck'},{
        flowers:'wild-jungle-orchid',basket:'home-apple-basket',
      }, ['trade-potions-display',3.5,5,.9], ['glow-elixir',8.6,9.9,.72], ['wild-jungle-bromeliad',14.2,10,.56],
      ['home-soap-tray',12.6,7.2,.6], ['glow-votive',8.1,2.2,.91], ['fx-steam',7.2,2,.61]),
    ],
  }},
  akhmedella:{culture:'desert',fabric:'silk',finish:'brass',maps:{
    'opal-palace': [
      scene('crescent','#ffe09c',{marble:'pavonazzo',oak:'travertine'},{
        'stag-banner':'realm-akhmedella-standard','banquet-service':'home-royal-setting','high-chair':'realm-akhmedella-seat',
        bench:'city-nobles-bench',plant:'wild-desert-dates',
      }, ...pair('city-nobles-statue',24,44,12,1.3), ...pair('glow-empire',26.3,41.7,32,.95),
      ...pair('glow-crescent',25,43,20,1.31), ...pair('city-nobles-planter',26,42,40,1.4), ...pair('city-nobles-canopy',23.9,44.1,34,1.06),
      ['realm-akhmedella-roundel',34,39,2.13], ['realm-akhmedella-beacon',34,11,1.22],
      ['city-financial-exchange',11,9.1], ['city-financial-vault',56,36,1.4], ['city-commerce-bales',12,40]),
      scene('pearl','#ffcb83',{walnut:'versailles',marble:'pavonazzo'},{
        'floor-lamp':'glow-crescent','peacock-divan':'city-nightlife-divan',vanity:'home-triptych',
      }, ['home-bath-royal',34,37,1.5], ['fx-steam',34,37], ...pair('city-nobles-planter',25,43,32,1.6),
      ...pair('city-nobles-portrait',26,42,7,1.47), ...pair('glow-pearl',30,38,37,1.32),
      ['glow-empire',34,11], ['city-financial-exchange',11.5,36,1.36],['trade-jeweller-display',56,10.2,1.14]),
    ],
    'gilded-wren': [
      scene('crescent','#ffcf80',{marble:'pavonazzo',walnut:'marquetry',tile:'kilntile'},{
        workbench:'trade-jeweller-work',crystals:'wild-crystal-amber',scales:'city-financial-scales',
      }, ...pair('trade-jeweller-display',4.4,13.6,14,.87), ['trade-jeweller-sign',11,15.8,.74],
      ['realm-akhmedella-beacon',9,9.2,.85], ['trade-jeweller-wares',12.6,2.6,.85]),
      scene('coal','#ffd685',{stone:'vaultstone'},{chest:'city-financial-coffer',coins:'city-financial-coins'},
      ['city-financial-vault',13,4.7,.79], ['glow-crescent',4.6,6,.79], ['trade-jeweller-wares',11.9,7.5,.74]),
    ],
    'pennywash-court': [
      scene('tin','#ffc67e',{oak:'driftplank',ash:'reedmat',brick:'rustica',walnut:'claylozenge',stone:'vaultstone'},{
        bed:'home-bed-poor',wardrobe:'home-wardrobe-poor',chair:'home-chair-poor','double-bed':'home-bed-working',
        basket:'home-laundry-basket',cloth:'home-mending',well:'city-residential-well',bread:'home-baguettes',
      }, ['home-washboard',18.4,20,.82,13], ['city-residential-clothesline',19.3,18.3,.71],
      ['home-broom',27.7,17.3,.8], ['glow-reed',15.8,20.7], ['glow-tin',6.1,14.4,.7], ['city-slums-boots',10,15.2,.84]),
    ],
    'blue-hammam': [
      scene('pearl','#84e3ff',{marble:'travertine',tile:'waveceramic',oak:'reedmat'},{
        'pearl-bath':'home-bath-noble','silk-screen':'culture-desert-screen',bath:'home-bath-wealthy',
      }, ...pair('fx-steam',18,26,13), ...pair('fx-bubbles',18,26,24), ...pair('glow-tide',15.9,28.1,16.9),
      ...pair('home-towel-stand',18,26,8.8), ['glow-fleur',22,28.2], ['realm-akhmedella-roundel',22,6.6,1.1]),
      scene('crescent','#ffcb98',{walnut:'herringbone',tile:'lotusporcelain',marble:'travertine'},{
        'peacock-divan':'city-nightlife-divan',basket:'home-laundry-basket',
      }, ...pair('trade-potions-display',18,26,8.5), ...pair('glow-pearl',16.8,27.2,17.2),
      ['trade-alchemy-work',22,7,1.2], ['glow-elixir',22,11], ...pair('city-nightlife-perfume',18,26,22.5),
      ['trade-tobacco-hookah',22,26], ['fx-steam',22,7,.8]),
    ],
    'ledgerhall-bank': [
      scene('crescent','#ffdb95',{marble:'travertine',oak:'herringbone',walnut:'marquetry',tile:'blackoctagon',stone:'granite'},{
        scales:'city-financial-scales',coins:'city-financial-coins',desk:'city-financial-desk',mosaic:'realm-akhmedella-roundel',
      }, ...pair('city-commerce-register',6.9,15.7,12.1,.8), ...pair('glow-crescent',5,19,15.5),
      ['realm-akhmedella-beacon',12,9.6], ['glow-fringe',27.6,12.5], ['glow-tin',14,5.5],['glow-finger',26,5.3]),
      scene('tin','#9fe8ff',{stone:'vaultstone',brick:'blueclinker'},{chest:'city-financial-coffer'},
      ['city-financial-coins',17.2,3.8,.89], ['city-commerce-ledger',9,17.4,.8], ['glow-tin',18,10,.82],
      ['glow-tin',9.3,10,.82], ['city-military-shield',22.6,19.1,.87]),
    ],
  }},

  'holy-city':{culture:'celestial',fabric:'linen',finish:'marble',maps:{
    'twelve-lights': [
      scene('pearl','#ffe19d',{tile:'pavonazzo',oak:'travertine'},{
        pew:'city-religion-pew',altar:'city-religion-altar',font:'city-religion-font',statue:'city-nobles-statue',
      }, ...ring('glow-votive',31,21,3.35,12,.92,15).map(p=>[...p,0,{brightness:51,radius:14}]), ['glow-dawn',31,14,.91,0,{brightness:86}],
      ...pair('city-religion-roses',22,40,9,1.22), ...pair('city-religion-confessional',21.6,40.4,32,1.14),
      ['city-religion-mosaic',31,38,1.9], ...pair('realm-holy-beacon',24,38,39), ['trade-scrolls-display',10.5,40.6],
      ...pair('city-academia-library',48,55,35.6), ['glow-orbits',51.5,39.7]),
      scene('pearl','#ffdc91',{walnut:'herringbone',tile:'pavonazzo'},{
        'sun-banner':'realm-holy-standard',pew:'city-religion-pew', 'mask-pair':'city-religion-incense',
      }, ['city-entertainment-conductor',31,21], ...pair('glow-chapel',24,38,23), ['realm-holy-helios',31,10],
      ...pair('trade-music-display',24,38,9,1.22), ['realm-holy-roundel',31,38,1.82],
      ...pair('glow-pearl',25,37,37), ...pair('city-religion-pew',7.9,13.1,34),
      ...pair('city-religion-pew',7.9,13.1,37), ['glow-chapel',10.5,40,.82], ['trade-books-work',51.5,40]),
    ],
    'larkspan-locks': [
      scene('pier','#ffda7e',{cobble:'shellbrick',stone:'limestone',oak:'herringbone',ash:'teakdeck',tile:'azulejo'},{
        tree:'wild-elven-willow',flowers:'wild-grassland-poppies',fountain:'city-nobles-fountain',rowboat:'realm-holy-canal',
        workbench:'trade-tailor-work',rope:'transit-rope',bench:'city-residential-bench',
      }, ['transit-capstan',17.2,17,.83], ['city-sewer-valve',31.6,19.5,.9], ...pair('glow-pier',17.3,31.7,23),
      ['realm-holy-helios',43,16.9,.52], ['glow-votive',9.7,17.5,1.25], ['fx-current',24.5,11.8,.71,90],
      ['glow-whale',9.6,7.4], ['glow-reed',7.6,29.3], ['glow-reed',43.2,7.4], ['glow-gas',48.1,26.8]),
    ],
    'oarlock-houseboat': [
      scene('whale','#ffce83',{cobble:'shellbrick',ash:'teakdeck',walnut:'driftplank'},{
        rowboat:'transit-dinghy',rope:'transit-rope',fish:'trade-fishmonger-wares',reeds:'wild-swamp-rushes',
      }, ['transit-bollard',3.3,6.9,.64], ['home-stew',11.4,11.4,.84], ['glow-sailor',14.2,8.5,.74],
      ['trade-fishing-wares',6.6,11.4,.9], ['glow-pier',26.8,7.6,.64], ['fx-ripple',17.7,15.4,.84]),
    ],
    'third-lock': [
      scene('pier','#ffd899',{walnut:'teakdeck',oldroad:'shellbrick'},{
        rowboat:'transit-skiff',feast:['home-oysters','home-cheese-fruit'],bar:'home-bar-pumps','tavern-sign':'home-sun-sign',rope:'transit-rope',
      }, ['glow-sailor',10,9.3,.88], ['glow-sea',4.1,2.1], ['realm-holy-beacon',15.8,17.7,.74],
      ['city-harbour-net',20.2,5.5,.71], ['home-spilt-ale',6.8,14.2,.9], ['fx-current',28,10,.75,90]),
    ],
    'sunspoke-sanctuary': [
      scene('pearl','#ffda86',{marble:'pavonazzo',tile:'sunmosaic',sand:'travertine',stone:'limestone'},{
        pew:'city-religion-pew',lectern:'city-religion-lectern',font:'city-religion-font',mosaic:'city-religion-mosaic',
      }, ['realm-holy-helios',17,9.8,.74], ...pair('glow-pearl',10.4,23.6,15.6,.8),
      ['city-religion-reliquary',27.3,8.4,.85], ['glow-crown',30.5,7.6], ['glow-wake',5.7,8.5,.83],
      ['city-religion-incense',6.8,16.7,.71], ...pair('fx-sunbeam',14.5,19.5,6.5,.86)),
      scene('crypt','#89dfff',{stone:'vaultstone',moss:'hexbasalt'},{mosaic:'realm-holy-roundel',bones:'field-bones'},
      ['glow-crypt',17,12.6,.99], ...pair('city-religion-incense',13.6,20.4,12.5,.86),
      ['glow-wake',4.6,14,.84], ['field-wreath',11,9.5,.65], ['fx-dust',17,12.5]),
    ],
  }},
  zenopolitan:{culture:'beastfolk',fabric:'teal',finish:'bamboo',maps:{
    'leadline-lodge': [
      scene('whale','#91ffe2',{cobble:'oysterpath',oak:'teakdeck',walnut:'herringbone',ash:'bamboo'},{
        rowboat:['transit-canoe','transit-skiff'],rope:'transit-rope',feast:'home-oysters',globe:'city-academia-globe',crate:'transit-net',
      }, ['trade-cartography-display',19.8,5.1,.88], ['trade-cartography-wares',19.7,9,.74],
      ['glow-sea',15.2,10.2,.77], ['city-harbour-flag',15.1,18.9,.74], ['city-harbour-traps',2,11.7,.77],
      ['realm-zenopolitan-beacon',2,18.7], ['fx-current',27,11,.83], ['fx-birds',23,2.6,.9]),
    ],
    'aurora-reef': [
      scene('coral','#88ffdb',{deepwater:'luminoussea',water:'coralbed'},{
        palm:['wild-beach-coconut','wild-beach-fan','wild-beach-palm-sapling'],geode:['wild-underwater-stag-coral','wild-underwater-polyps'],
        reeds:['wild-beach-sea-oats','wild-underwater-seagrass'],rowboat:['transit-canoe','transit-dinghy'],
      }, ...ring('wild-underwater-plankton',46,36,13,6,1.5,30), ...pair('realm-zenopolitan-reef',30,62,34,1.3),
      ['wild-underwater-pearl',46,65,1.1], ['wild-beach-conch',48,61,1.1], ['fx-bubbles',46,64,1.6],
      ['glow-tide',13,56,1.4], ['glow-tide',76,23,1.3], ['glow-coral',12,12,1.3], ['glow-coral',80,53,1.4], ['wild-beach-tidepool',76,23], ['fx-current',26,44,2.4,-30],
      ['wild-beach-breakers',16,61,1.6], ['wild-beach-breakers',74,43,1.5,184], ['fx-birds',39,22,1.6]),
    ],
    'tallow-rope-and-sail': [
      scene('storm','#ffdb93',{oak:'teakdeck',ash:'driftplank',stone:'granite',cobble:'shellbrick'},{
        rope:'transit-rope',workbench:'trade-fishing-work',crate:'transit-cloth',barrel:'transit-barrel',
      }, ['trade-fishing-display',14.7,8.6,.85,90], ['trade-fishing-sign',12.1,16.3,.81],
      ['city-harbour-anchor',5.8,13.4,.83], ['trade-tailor-wares',20.8,8.4,.86],
      ['glow-reed',23.6,5.7], ['glow-pier',34.1,14.8,.92], ['transit-net',33.7,9.1,.83], ['transit-rope',26.6,14], ['fx-dust',22.1,6.5,.87]),
    ],
    'gulls-share': [
      scene('whale','#ffce76',{ash:'teakdeck',brick:'claylozenge',stone:'blueclinker',water:'coralbed'},{
        rowboat:'transit-canoe',fish:'trade-fishmonger-wares',rope:'transit-rope',bread:'home-baguettes',
        'kitchen-counter':'trade-fishmonger-work',crate:'transit-fish','fish-stall':'trade-fishmonger-display',
      }, ['home-oysters',16.6,8.8,.91], ['home-spilt-ale',10.4,12.2,.8], ['glow-sailor',12.9,9.1,.8],
      ['city-harbour-net',5.2,12.6,.83], ['glow-fish',23.1,11.4,.87], ['city-harbour-traps',25.6,17.7,.69]),
    ],
    'white-wing': [
      scene('storm','#74ffdf',{oak:'teakdeck',deepwater:'oceanfoam'},{
        'ship-wheel':'transit-helm',column:'transit-mast',rowboat:'transit-dinghy','wet-net':'transit-net','rope-coil':'transit-rope',
      }, ['transit-capstan',65,25], ['transit-grating',42,25,1.36], ['city-harbour-flag',56,21.5,1.26],
      ...pair('glow-sea',33,52,29,1.42), ['trade-cartography-display',9,25,1.18,90], ['transit-anchor',60,28.6],
      beam('glow-beacon',69,25,0,68,41,'#95ffed',.63), ['fx-current',67,17,1.97,-21], ['fx-birds',37,12,1.5]),
      scene('sea','#ffda8b',{walnut:'driftplank'},{'banquet-service':['home-oysters','home-bananas','home-stew']},
      ...pair('glow-sailor',39.4,51.4,25,1.04), ['glow-whale',12,24.5], ['city-harbour-flag',11,29],
      ['trade-cartography-work',20,29,.92], ['home-apple-basket',27.1,28.4], ['home-bottle-crate',60.4,27.9]),
      scene('coral','#a5eaff',{walnut:'teakdeck'},{
        crate:['transit-cloth','transit-parcel','transit-tea'],barrel:'transit-barrel',sack:'transit-parcel',
      }, ['transit-manifest',20,21,.94], ['transit-cloth',41,25,1.23], ['trade-tailor-work',18.6,25,.89,90],
      ...pair('glow-bottle',33,49,25,1.22), ['glow-whale',12.2,22.7], ...pair('fx-arcana',33,49,25,1.63)),
    ],
  }},
};
