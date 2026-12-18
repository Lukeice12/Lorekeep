import {scene, pair, ring, beam} from './steam-dress-excursions-kit.mjs';

const forest = {'snow-fir':['wild-snow-spruce','wild-snow-cedar','wild-snow-birch'],stump:'wild-pine-spruce-stump'};
const lodge = {...forest,feast:'home-stew',bread:'trade-bakery-wares', 'double-bed':'home-bed-working'};
const crags = {...forest,boulder:['wild-mountain-shale','wild-mountain-crag','wild-mountain-snow']};
const flares = [['glow-wish',13,18.3,.83,0,{color:'#ff6f80'}], ['glow-wish',14.2,18.3,.83,0,{color:'#8afffc'}],
  ['glow-wish',17.8,18.3,.83,0,{color:'#ffce69'}], ['glow-wish',19,18.3,.83,0,{color:'#97f8b1'}]];

export const winter = {
  leinum:{culture:'halfling',fabric:'red',finish:'pine',maps:{
    frostlintel: [
      scene('tin','#ffc97d',{snow:'snowdunes',stone:'rustica',oak:'driftplank'},{
        ...lodge,hearth:'home-pub-fire',basket:'home-laundry-basket',
      }, ['home-boots',10,16.3,.89], ['home-mending',10.4,8.5,.74], ['home-game-toy',19.4,12.4,.74],
      ['realm-leinum-sledge',16.6,18.5,.79,-13], ['realm-leinum-beacon',13.5,18.3,.78], ['fx-snow',19,17.4,.84]),
    ],
    'red-beam-hall': [
      scene('wish','#ffc680',{autumn:'snowdunes',oak:'herringbone',stone:'rustica',walnut:'chevronwood'},{
        ...lodge,campfire:'field-campfire',feast:['home-chicken','home-stew'],produce:'city-market-produce',
      }, ...flares, ['realm-leinum-swarm',4,4,.83], ['realm-leinum-sledge',27.8,5,1.08,-10],
      ['home-apple-basket',4.1,10.6], ['home-tea-caddy',27,15,.78], ['glow-branches',10.2,9.5],
      ['glow-branches',21.8,9.5], ['fx-snow',27,4.7,1.3]),
    ],
    'winter-hare': [
      scene('tin','#ffbe74',{ash:'herringbone'},{
        ...lodge,'tavern-sign':'home-stag-sign','back-bar':'home-flagon-rack',fireplace:'home-pub-fire',
      }, ['glow-antlers',14.5,8.3,.86], ['home-spilt-ale',13.2,12.8,.66],
      ['home-bar-mugs',3.3,5.1,.78], ['home-skittles',2.4,9.5,.73], ['glow-coal',9.4,3.8,.72]),
    ],
    'thimblewick-candle-kiosk': [
      scene('tin','#ed88c7',{oak:'basketparquet',cobble:'snowdunes'},{candles:'glow-branches',candle:'glow-drip',pantry:'home-drawers'},
      ['glow-votive',2.4,3.3,.79], ['glow-crown',5.3,2.1,.79], ['glow-wish',7,2.3,.61,0,{color:'#a7efff'}],
      ['realm-leinum-beacon',6.3,7.8,.64]),
    ],
    quickpost: [
      scene('tin','#ffbe75',{ash:'driftplank'},{plant:'wild-snow-holly',bar:'home-counter-working',coins:'home-loose-change'},
      ['transit-parcel',2.6,4.5,.79], ['home-missive',5,4.4,.9,12], ['field-letter',8.8,5.4,.63,-17],
      ['city-residential-mailbox',4.3,11.8,.74], ['realm-leinum-beacon',11,2.7,.8], ['glow-wish',3.3,7.4,.75]),
    ],
  }},
  xinagaom:{culture:'japanese',fabric:'red',finish:'bamboo',maps:{
    'orchard-bell-infirmary': [
      scene('tea','#ffa17e',{tile:'lotusporcelain',oak:'tatami',ash:'bamboo',grass:'blossom',stone:'limestone'},{
        tree:'wild-feywild-cherry',pantry:'trade-potions-display',alchemy:'trade-potions-work',basket:'home-laundry-basket',
      }, ['glow-shrine',29.5,9.8], ['fx-petals',28.3,8.7,1.56], ['city-nobles-birdbath',25.3,14,.83],
      ['field-medical',21.2,14.4,.73], ['glow-tea',21.7,5.1], ['realm-xinagaom-beacon',12,20,.89],
      ['glow-tea',9,11.8], ['home-tea-caddy',16.6,17.4,.78]),
    ],
    'willow-cloister': [
      scene('tea','#ffd584',{stone:'granite',meadow:'blossom',oak:'tatami'},{
        plant:'wild-jungle-fern','floor-lamp':'glow-tea',
      }, ...pair('wild-elven-willow',23,35,10,1.25), ...pair('glow-shrine',23,35,15),
      ...pair('wild-feywild-cherry',21.5,36.5,33,.93), ...pair('realm-xinagaom-standard',26,32,35,1.22),
      ['realm-xinagaom-frost-drum',29,11,1.42], ['fx-petals',28,14,2], ['fx-ripple',29,22,1.3],
      ['glow-wish',29,27], ['home-tea-caddy',48.8,31], ['home-stockpot',10,30]),
      scene('tea','#ffb278',{walnut:'bamboo',stone:'tatami'},{bookcase:'trade-scrolls-display',letters:'field-letter'},
      ...pair('trade-scrolls-work',23,35,9,1.25), ...pair('glow-fish',23,35,12.6,1.29),
      ['realm-xinagaom-roundel',29,33,1.8], ...pair('city-academia-quills',24,34,22,.86),
      ['trade-books-work',29,7,1.4], ...pair('glow-shrine',22,36,33), ['home-hat-hook',52,30], ['fx-dust',28.8,8.9,1.58]),
    ],
    'madder-house': [
      scene('tea','#ffa883',{brickroad:'redsetts',oak:'bamboo',brick:'kilntile',ash:'tatami'},{
        basket:'home-laundry-basket',cloth:'trade-tailor-wares',bar:'home-counter-working',
      }, ['trade-tailor-display',3.3,17.6,.93], ['trade-tailor-sign',6.4,18.9,.86], ['glow-fish',7.4,6.6,.88],
      ['trade-tailor-wares',4.1,15,.91], ['glow-tea',17.5,6.5], ['realm-xinagaom-beacon',15.4,13.7,.87],
      ['fx-steam',19.3,9.6,.8]),
      scene('tea','#ffd39c',{walnut:'chevronwood',ash:'bamboo'},{cloth:'home-mending',basket:'home-sewing-box'},
      ['trade-tailor-display',5.4,6.2,.9], ['home-sewing-box',8.7,8.4,.8], ['fx-dust',6.9,7.7,.96], ['glow-tea',10.6,6.3],
      ['glow-finger',5.5,15.4,.84], ['trade-scrolls-wares',8.6,17.9,.82]),
    ],
    snowshoe: [
      scene('tea','#ffc477',{snow:'snowdunes',stone:'blueclinker',tile:'reedmat',oak:'tatami'},{
        ...forest,workbench:'city-industrial-workbench',
      }, ['realm-xinagaom-frost-drum',12.4,3.8,.89], ['glow-fish',14.2,5.5,.83],
      ['home-boots',13,11.6,.74], ['trade-blacksmith-display',8.5,15.8,.91], ['glow-tea',9.4,11.1,.85],
      ['home-tea-caddy',19.9,12.5,.7], ['field-snow-paws',19.9,17.9,.84,91], ['fx-snow',7,2.9,.86]),
    ],
    'paper-sky': [
      scene('wish','#c8d7ff',{night:'moonceramic',marble:'pavonazzo',tile:'latticewood'},{
        orb:['glow-wish','glow-tea','realm-xinagaom-beacon'],
      }, ...ring('glow-shrine',46,35,8.7,8,1.12,22.5), ...pair('realm-xinagaom-standard',43.2,48.8,41.6,1.21),
      ['wild-feywild-cherry',35,35,1.04], ['wild-snow-birch',57,35,1.44],
      ['fx-snow',46,5.4,1.42], ['fx-petals',83.7,35,1.71], ['fx-rain',46,64.7,1.44], ['fx-leaves',8,35,1.8],
      ...pair('realm-xinagaom-frost-drum',42.3,49.7,29,1.11), ['fx-runes',46,35,3.75]),
    ],
  }},
  satus:{culture:'human',fabric:'linen',finish:'pine',maps:{
    blackcap: [
      scene('tin','#ffbb75',{snow:'snowdunes',oak:'driftplank',ash:'crossbrace',stone:'granite'},{
        ...lodge,armchair:'home-chair-working',chest:'home-bundle',cot:'field-bed-kit',
      }, ['home-stockpot',11.8,3.5,.78], ['home-porridge',5.9,9.7,.79],
      ['realm-satus-beacon',11.7,7.6,.79], ['home-boots',17.5,11.7,.74], ['field-broken-sword',15.3,17.1,1.11,14],
      ['fx-snow',18.8,17.1,.86]),
    ],
    'greywreath-monuments': [
      scene('tin','#d8eaff',{marble:'limestone',stone:'granite',flagstone:'milestone',gravel:'scree'},{shrub:'wild-mountain-juniper'},
      ['field-grave-war',14.9,16.6,.89], ['field-wreath',11.8,17.8,.71], ['field-grave-candle',6.8,18.7,.59],
      ['glow-wake',9.8,7.2,.73], ['glow-mine',22,4.3,.89], ['field-hammer',17.2,7.9,.97,-31],
      ['wild-mountain-edelweiss',5.9,12.1,.74], ['fx-dust',19.9,7.3,.81]),
    ],
    'half-loaf': [
      scene('tin','#ffbe80',{ash:'driftplank',brick:'rustica'},{bed:'home-bed-poor',wardrobe:'home-wardrobe-poor',
        armchair:'home-chair-poor',bread:'home-baguettes',basket:'home-laundry-basket'},
      ['home-stew',13.6,6.4,.65], ['home-washboard',5.8,9.3,.68], ['glow-drip',15.1,6.2,.81],
      ['field-hammer',9.3,11.8,.78,18], ['home-mending',10.6,4.1,.84], ['fx-steam',9,2.2,.65]),
    ],
    'mile-zero': [
      scene('tin','#ffe09c',{tundra:'snowdunes',oldroad:'milestone'},{...crags,campfire:'field-campfire'},
      ['field-fork-sign',9.2,6.5,.94], ['field-snow-paws',8,9.6,.88,46], ['field-broken-sword',13.7,9.5,.79,30],
      ['field-cookpot',5.8,5.8,.84], ['fx-snow',7,5,1.59], ['wild-snow-drift',16,4.2,.75]),
    ],
    'shale-sleep': [
      scene('mine','#ffc183',{moss:'vaultstone'},{...lodge,hearth:'home-pub-fire',cot:'field-bed-kit'},
      ...pair('glow-mine',6.5,12.5,5.1,.74), ...pair('glow-coal',6.6,12.4,15.6,.81),
      ['home-stockpot',14.4,3.8,.73], ['home-boots',10.9,19.5], ['home-porridge',9.9,8,.61]),
      scene('mine','#8ceae4',{stone:'hexbasalt',ash:'driftplank'},{pond:'wild-cavern-spring',brazier:'glow-coal'},
      ...pair('wild-cavern-flowstone',5.9,13.1,5.3,.48), ['fx-steam',9.5,9.2,1.54], ['fx-bubbles',9.5,11],
      ['home-towel-stand',11.1,17.8,.86], ['glow-finger',10.6,20.8]),
    ],
  }},

  nym:{culture:'nomadic',fabric:'blue',finish:'pine',maps:{
    'whitepass-guides': [
      scene('storm','#aedfff',{snow:'snowdunes',oak:'herringbone',ash:'driftplank',stone:'vaultstone'},{
        ...forest,workbench:'trade-outfitter-work',rope:'transit-rope',globe:'city-academia-globe',
      }, ['trade-outfitter-display',5.9,5.7,.74], ['home-boots',13.5,4.7,.8], ['trade-cartography-display',8.4,9.1],
      ['field-fork-sign',12.1,19.7,.79], ['realm-nym-beacon',14.3,16.3,.81], ['fx-snow',9.4,21.5,.71]),
      scene('tin','#ffc898',{walnut:'driftplank'},{cot:'field-bed-kit',luggage:'field-pack'},
      ['home-boots',8.3,8.5,.76], ['home-mending',3.3,6.9,.75], ['home-hat-hook',14.8,7.2,.83],
      ['glow-storm',6.5,10.4,.75], ['field-snow-paws',9,11.4,.61], ['fx-snow',9.3,12.4,.65]),
    ],
    'snow-pass': [
      scene('storm','#ffcd8b',{gravel:'scree',snow:'snowdunes',dirt:'horsetrack',ash:'driftplank'},{
        ...crags,'covered-wagon':'transit-prairie',cot:'field-bed-kit',
      }, ['field-danger',26,17.1,1.14], ['wild-mountain-cairn',28.3,12.7], ['field-grave-candle',32.2,18.3,.9],
      ['glow-mine',15,13.4], ['realm-nym-beacon',6.8,22.1,.79], ['wild-glacier-seracs',36,24,1.24],
      ['field-hoofprints',20,13.4,.97,73], ['fx-snow',22,13,2.52]),
    ],
    icefold: [
      scene('storm','#a1eeff',{snow:'snowdunes',ice:'glacialrift',night:'iceblock',deepwater:'floatice'},{
        ...crags,'ice-prism':['wild-glacier-prism','wild-glacier-needles','wild-glacier-seracs','wild-glacier-chips'],
      }, ['wild-glacier-crevasse',27,31,1.84,114], ['wild-glacier-moulin',49,48,1.2],
      ['field-abandoned',25,37.5,.83], ['field-snow-paws',30.5,35,1.14,84], ['fx-snow',20,35,2.3],
      beam('glow-search',22,33.2,28,92,20,'#99ecff',.69), ['realm-nym-beacon',71,35,1.4],
      ['wild-glacier-frost-flower',69.1,31.8,1.27], ['fx-mist',41.2,24,2.68]),
    ],
    'bell-below': [
      scene('whale','#87eaff',{snow:'snowdunes',ice:'glacialrift',deepwater:'luminoussea'},{
        ...crags,rowboat:'transit-dinghy',rope:'transit-rope',fish:'trade-fishmonger-wares',
      }, ['realm-nym-buoy',19.7,7.2,.91], ['fx-ripple',19.8,7.2,1.52], ['fx-bubbles',20.5,15,.87],
      ['trade-fishing-wares',7.4,16.5,.87], ['wild-glacier-chips',10,15.2,.74], ['fx-snow',9.6,5.3,1.72]),
    ],
    'depths-stillwinter': [
      scene('storm','#a5eaff',{snow:'snowdunes',ice:'glacialrift',deepwater:'floatice'},{
        ...crags,crystals:['wild-glacier-prism','wild-glacier-needles'],telescope:'city-academia-telescope',
      }, ['field-camp-table',14.8,11.6,.89], ['trade-cartography-wares',14.8,11.6], ['field-danger',17.5,20.1],
      ['wild-glacier-seracs',27.5,25,1.32], ['realm-nym-beacon',35,6.7], ['fx-mist',23,20,1.98,90],
      ['field-snow-paws',37,24,.98,39], ['fx-snow',9.3,11,1.9]),
      scene('whale','#88e3ff',{ice:'glacialrift',deepwater:'luminoussea'},{
        crystals:['wild-glacier-needles','wild-crystal-sapphire'],boulder:'wild-glacier-chips',rubble:'wild-glacier-chips',
      }, ...pair('wild-glacier-tusks',31.6,36,21.7,.76), ['wild-underwater-plankton',33,12,1.21],
      ['fx-bubbles',38,12.6,1.35], ['fx-mist',24,18.6,2.41], ['trade-music-wares',38.9,27.7,.85],
      ['field-cairn',14,25,.93], ['wild-glacier-frost-flower',17.5,13.4,1.17]),
    ],
  }},
};
