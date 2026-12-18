import { polar } from './reaches-drawing.mjs';
import { brass, flame, frost, light, pearl, rose, sea, sides, violet } from './steam-dress-depths-kit.mjs';

function avenue({ art, find, put }) {
  art({water:'oceanfoam', moss:'malachite', tile:'windrose'},
    {geode:o=>o.y<35?'wild-underwater-sponge':'wild-underwater-anemone',rubble:'wild-underwater-fragments'});
  for (const [i,o] of find('column').entries()) {
    light(put(i%2?'glow-tide':'realm-vernie-beacon',o.x,o.y,1.58),i%2?sea:violet,61,106);
  }
  for (let i=0;i<10;i++) {
    const a=18+i*36;
    const at = r => polar(44,34,r,a);
    put('wild-underwater-reef',...at(i%2?26:29),1.82,a+75);
    put('wild-underwater-kelp',...polar(44,34,26.5,a-7),1.52,a);
    if (i%2) light(put('wild-underwater-plankton',...at(24.2),1.8),sea,58,87).motion='bubbles';
  }
  for (const s of sides) {
    put('depth-coral-spire',44+s*26,34,1.82);
    light(put('wild-underwater-pearl',44+s*21,34,1.27),pearl,59,114);
    put('realm-vernie-standard',44+s*10,34,1.78,s*90);
    put('wild-underwater-current',44,34+9*s,1.83);
  }
  light(find('lotus-font')[0],pearl,74,116,{flicker:2}).motion='ripple';
}

function coralGallery({ art, find, put }) {
  art({moss:'seaglass'}, {bookshelf:'city-academia-library', lantern:'glow-whale',
    crystals:'wild-underwater-anemone', bench:'culture-celestial-bench'});
  for (const o of find('glow-whale')) light(o,brass,42,99);
  for (const s of sides) {
    const x=44+s*8.15;
    for (const y of [28.8,37.5]) {
      put('depth-coral-spire',x,y,1.05);
      light(put('glow-coral',x+2.25*s,y-.6*s,1.2),sea,42);
    }
    put('realm-vernie-standard',44+s*17.6,20.45,1.33);
    put('wild-underwater-cowries',44+s*17.3,36.4,1.43);
    light(put('realm-vernie-apparatus',44+s*5.2,46,1.2),violet,46);
  }
  put('transit-iron-box',24.8,31.8,1.46);
  put('transit-manifest',24.8,31.8,1.13,10);
  light(put('wild-underwater-pearl',44,25.9,1.13),pearl,59).motion='bubbles';
  light(find('astral-dial')[0],violet,45,103,{flicker:0});
}

function stacks({ art, find, put }) {
  art({moss:'malachite'}, {lantern:'glow-tide',crystals:'wild-crystal-sapphire',bench:'culture-celestial-bench'});
  for (const o of find('glow-tide')) light(o,sea,37,93);
  for (const o of find('wild-crystal-sapphire')) light(o,violet,30,83);
  for (const s of sides) {
    for (const x of [30.5,36.4,52.4,58.4]) {
      put('city-academia-library',x,33+4.4*s,1.32,s<0?0:180).wear='overgrown';
    }
    put('wild-underwater-kelp',44+s*19.4,33+s*3.1,1.55);
    put('wild-underwater-seagrass',44+s*18.6,33+s*1.1,1.37);
    light(put('realm-vernie-beacon',44+s*6.6,32.8,1.44),violet,47);
  }
  put('depth-anchor-box',26.3,32.4,1.4);
  put('field-chalk',26.26,32.3,.96);
  put('field-treasure-map',28.5,33.6,1.15,10);
  light(put('wild-underwater-pearl',44,39.75,1.06),pearl,52).motion='bubbles';
  light(find('astral-dial')[0],frost,45,105,{flicker:0});
}

function chapel({ art, find, put }) {
  art({water:'oceanfoam', deepwater:'deepwater', moss:'seaglass', marble:'pavonazzo', flagstone:'oysterpath'},
    {reeds:'wild-underwater-kelp',flowers:'wild-underwater-cowries',pew:'culture-celestial-bench'});
  for (const s of sides) {
    const x=16+s*6;
    for (const y of [9,18]) light(put('glow-coral',x,y,.85),sea,32,93);
    for (const y of [12,15]) light(put('glow-wake',x,y,.82),brass,19);
    put('wild-underwater-reef',16+s*11.1,5.55,1.43,40*s);
    put('wild-beach-surf',16+s*10.4,18.7,1.05,43*s);
    put('wild-underwater-fragments',16+s*8.8,7.1,1.05);
    light(put('glow-votive',16+s*1.49,6.51),rose,21);
    put('wild-beach-shells',16+s*1.28,19.7,.87,s*47);
  }
  light(find('font')[0],pearl,32,107,{flicker:0}).motion='ripple';
  light(find('mosaic')[0],violet,37,93,{flicker:0}).motion='mist';
  for (const o of find('rowboat')) o.motion='ripple';
}

function storm({ art, find, put }) {
  art({deepwater:'oceanfoam',pebbles:'shellbrick',boardwalk:'teakdeck',stone:'windrose',ash:'chevronwood'},
    {post:'transit-bollard',rope:'transit-rope',candle:'glow-finger',lantern:'glow-pier',reeds:'wild-beach-wrack'});
  put('city-harbour-cargo',26.7,13.43,.88);
  put('city-harbour-traps',21.5,15.37,.89);
  put('city-harbour-flag',24.6,10.38,.83);
  put('wild-beach-surf',19.7,19.3,.97,54);
  put('wild-beach-breakers',24.18,20.84,1.09,-11);
  put('transit-manifest',24.89,7.74,.81,-7);
  light(put('glow-whale',6.6,8),brass,32);
  light(put('glow-whale',15.78,13.44),brass,29);
  light(find('globe')[0],frost,39,106,{flicker:0}).motion='ripple';
  light(find('glow-pier')[0],brass,43);
}

function lens({ art, find, put }) {
  art({night:'onyxhall'}, {lantern:'glow-storm',candelabra:'glow-branches'});
  light(find('orb')[0],frost,48,121,{flicker:4}).motion='lightning';
  light(find('magic-circle')[0],sea,34,88,{flicker:0});
  put('city-academia-star-chart',13.28,6.82,1,18);
  put('depth-instruments',7.9,15.81,1.12,-32);
  put('transit-windsock',20.5,13.16,.71,-11);
  light(put('glow-search',15.47,11.5,.85,12),pearl,67,117,{cone:34});
}

function vault({ art, find, put }) {
  art({water:'kelpforest',moss:'malachite'},
    {boulder:'wild-underwater-stag-coral', mushrooms:'wild-underwater-plankton',rubble:'wild-underwater-fragments'});
  put('depth-anchor-plate',8.5,8.53,1.01,18);
  put('wild-underwater-cowries',14.83,10.49,.89);
  put('wild-underwater-kelp',6.18,8.43,.9);
  light(put('wild-underwater-pearl',11.77,12.12,.84),pearl,37,101).motion='bubbles';
  light(find('crystals')[0],violet,27);
  light(find('wild-underwater-plankton')[0],sea,27);
}

function guild({ art, find, put }) {
  art({oak:'herringbone',ash:'blackwood',tile:'windrose'},
    {bookshelf:'city-academia-library', globe:'city-academia-globe', 'floor-lamp':'glow-pearl',
      chair:'realm-vernie-seat',bench:'culture-steampunk-bench'});
  for (const o of find('writing-desk')) light(o,brass,24,90);
  light(put('realm-vernie-beacon',15.3,4.27),violet,28);
  light(put('glow-sailor',22.31,7.44,.87),brass,36,101);
  light(put('glow-whale',5,16.3),brass,31);
  light(find('mosaic')[0],pearl,32,89,{flicker:0});
  put('trade-cartography-work',9.76,4.29,.99);
  put('trade-cartography-display',10.26,10.98,.97);
  put('trade-cartography-sign',12.23,18.57,1.05);
  put('transit-manifest',23.24,10.75,.9);
  put('city-academia-star-chart',9.14,16.58,.71,-8);
}

function brineglass({ art, find }, i) {
  art({shale:'scree',gravel:'shellbrick',beach:'oysterpath', water:i===0?'oceanfoam':'deepwater',
    deepwater:'luminoussea',boardwalk:'teakdeck',ash:'chevronwood'},
    {lantern:'glow-whale',brazier:'glow-iron',tent:'field-traveller-tent',bedroll:'field-bedroll',
      barrel:'transit-barrel',crate:'transit-cargo',rope:'transit-rope',reeds:'wild-beach-wrack',
      crystals:i===2?'wild-crystal-glass':'wild-crystal-sapphire'});
  for (const o of find('glow-whale')) light(o,brass,37,104);
  for (const o of find('wild-crystal-sapphire')) light(o,frost,33,96);
  for (const o of find('wild-crystal-glass')) light(o,sea,28,92);
}

function pools(d) {
  brineglass(d,0);
  const { put }=d;
  put('city-harbour-cargo',9,4.9,1.36,-11);
  put('transit-manifest',16.65,14.67,1.21);
  put('transit-bollard',20.64,20.72,.87);
  put('transit-capstan',37.18,21.08,1.02);
  put('transit-nets',43,22.64,1.11,21);
  put('wild-beach-shells',15.42,34.41,1.19);
  put('city-harbour-catch',37.45,31.14,1.14,-28);
  put('field-chalk',37.58,31.22,1.12);
  put('fx-current',29.5,16.58,1.47,90);
  put('fx-current',28.2,26.3,1.5,90);
  light(put('glow-pier',41,21.28),brass,42);
  light(put('glow-tide',27.6,6.7),pearl,49);
  light(put('glow-fish',46.1,25.21,1.13),brass,41);
}

function fleet(d) {
  brineglass(d,1);
  const { put,find } = d;
  // The six hulls reflect a single cold light on the water. Keep the
  // sixth boat and its clue intact and separate from the drifting debris.
  for (const o of find('rowboat')) light(o,pearl,31,91,{flicker:2}).motion='ripple';
  put('depth-hull',29.9,30.1,1.32,-21);
  put('transit-anchor',23.25,32,1.43,21);
  put('city-harbour-ropes',43.64,10.43,1.22);
  put('wild-underwater-current',29.4,13.13,1.35);
  put('wild-underwater-stag-coral',18.5,25.46,1.29);
  put('wild-underwater-reef',41.2,24.32,1.23,-21);
  light(put('glow-mine',43.23,31.4),brass,37);
  light(put('glow-tide',12.19,16.43),sea,31);
}

function lung(d) {
  brineglass(d,2);
  const { put, find } = d;
  for (const [x,y,a] of [[15.8,23.1,19],[24.75,25.83,-36],[34.46,14.11,18],[42,22.2,52]]) {
    put('wild-underwater-reef',x,y,1.18,a);
    put('wild-underwater-vents',x+.49,y-1.6,1.06,a).motion='bubbles';
    put('wild-underwater-kelp',x-1.8,y+1.06,1.21);
  }
  put('wild-beach-conch',23.8,9.3,1.17,38);
  put('wild-beach-shells',47.55,33.45,1.24);
  put('wild-underwater-current',38.86,20.34,1.16);
  light(put('wild-underwater-plankton',41.28,28.25,1.28),pearl,45).motion='bubbles';
  light(find('orb')[0],pearl,48,124,{flicker:2}).motion='ripple';
  light(find('magic-circle')[0],violet,35,94);
}

export const seaExcursions = {
  'blue-archive':[avenue,coralGallery,stacks], 'brine-vows':[chapel], blacktide:[storm,lens,vault],
  'tide-and-quill':[guild], 'depths-brineglass':[pools,fleet,lung],
};
