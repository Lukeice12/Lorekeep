import { brass, frost, light, pearl, rose, sides, violet } from './steam-dress-depths-kit.mjs';

function archipelago({ art, find, put }) {
  art({
    night:'stardust', shale:'scree',
    meadow:o => o.y<12?'snowdunes':o.x>65?'fernbank':o.x<18?'blossom':'meadow',
    boardwalk:'teakdeck',
  }, {
    tree:o => o.x>35&&o.y<17?'wild-snow-spruce':'wild-sky-windpine',
    crystals:o => o.y<18?'wild-glacier-needles':'wild-sky-stars',
    flowers:'wild-sky-feathers',
  });
  // Keep the seven named waypoints. The only blue beacon stands at the
  // broken anchorage on the south-west island.
  for (const o of find('statue')) light(o,o.y===52?frost:brass,58,98,{flicker:0});
  for (const post of find('post'))
    light(put('glow-wish',post.x,post.y,1.37),brass,38,92,{nightOnly:true});
  light(put('realm-kana-beacon',16,47,1.94),'#59baff',94,135);
  put('transit-rope',18,45.55,1.49);
  put('field-drag-marks',16.6,43.8,1.1,-43);
  put('transit-balloon',10,49,1.13);
  put('city-academia-telescope',13,9,1.6,23);
  put('field-pennant',8.5,14,1.52);
  put('transit-windsock',54.4,8.7,1.52,25);
  put('fx-snow',44,7,1.39);
  put('wild-glacier-frost-flower',38,9,1.78);
  put('wild-sky-sunstone',82,21.8,1.65);
  put('realm-kana-standard',71,11,1.6);
  put('wild-sky-vortex',46,36,2.1);
  put('depth-sun-wings',46,29,1.98);
  put('depth-clock-dial',46,58,2.15);
  put('transit-capstan',80,53.8,1.6);
  put('transit-rope',83,55,1.47);
  put('transit-glider',76.25,44,1.03,-43);
  for (const [x,y,a] of [[15,31,-13],[76,34,8],[30,61,-15],[62,9,11],[53,48,-7]])
    put('wild-sky-clouds',x,y,1.77,a);
  put('fx-birds',29,28,2.06,16);
  put('fx-birds',84,38,1.54,-20);
}

function meridian({ art, find, put }) {
  art({night:'onyxhall', tile:'pavonazzo', ash:'riveted', walnut:'chevronwood', stone:o=>o.y>22?'granite':'prismglass'},
    {telescope:'city-academia-telescope', bench:'culture-steampunk-bench', brazier:'glow-iron'});
  for (const o of find('glow-iron')) light(o,brass,33,96);
  light(find('astrolabe')[0],frost,47,108,{flicker:0}).motion='spin';
  light(put('realm-kana-roundel',16,20.5,1.06),brass,38,95,{flicker:0});
  put('depth-instruments',3.42,11.66,.83);
  put('city-academia-star-chart',27.3,9.1,1.16,-6);
  light(put('glow-storm',28.7,11.6),brass,23);
  for (const x of [10,22]) light(put('realm-kana-beacon',x,15),frost,37,97);
}

function terrace({ art, find, put }) {
  art({stone:'riveted',night:'onyxhall'}, {lantern:'glow-tide',brazier:'glow-iron',bench:'culture-steampunk-bench'});
  for (const o of find('glow-iron')) light(o,brass,29,98);
  light(find('telescope')[0],frost,48,104,{cone:43,direction:270,flicker:0});
  put('city-academia-orrery',21.6,10.6,.91);
  put('city-academia-star-chart',10.5,11,1.08,-26);
  put('realm-kana-standard',13,4.7);
  put('realm-kana-standard',19,4.7);
  put('fx-mist',17.2,15.9,.86);
}

function rotunda({ art, find, put }) {
  art({mossland:'snowdunes',flagstone:'blackpavers',night:'onyxhall'},
    {tree:'wild-snow-cedar',shrub:'wild-snow-holly',flowers:'wild-snow-snowflakes',
      bookshelf:'city-academia-library',lantern:'glow-gas','floor-lamp':'glow-crescent'});
  put('city-academia-star-chart',9.3,10.6,.96,-16);
  put('realm-kana-standard',16.5,4.7,.87);
  light(find('astrolabe')[0],frost,51,110,{flicker:0}).motion='spin';
  for (const x of [7.6,18.5]) light(put('realm-kana-beacon',x,8.3,.91),brass,28);
  put('fx-snow',5,21,1.44);
}

function library({ art, find, put }) {
  art({walnut:'chevronwood'}, {bookshelf:'city-academia-library', chair:'realm-kana-seat',
    lantern:'glow-storm', globe:'city-academia-globe', candelabra:'glow-branches'});
  for (const o of find('glow-branches')) light(o,brass,28);
  light(put('depth-memory',10.8,15.46,.86),violet,32);
  find('glow-branches')[0].motion='flame';
  put('depth-book-key',11.52,18.5,1.24,21);
  put('city-academia-star-chart',15.8,11.35,1.05,14);
  put('city-academia-quills',14.3,18.8);
  find('round-rug')[0].fabric='blue';
}

function laboratory({ art, find, put }) {
  art({tile:'prismglass'}, {lantern:'glow-tide',brazier:'glow-arc',pantry:'city-academia-potions'});
  for (const o of find('glow-arc')) light(o,o.x<13?frost:rose,25,82);
  put('depth-centrifuge',17.12,11.6,.86);
  put('depth-reagents',8.2,12.85,.89);
  put('transit-meter',10.65,7.97,.78);
  light(find('crystals').find(o=>o.name),pearl,37,131,{flicker:3}).motion='crystal';
  light(find('magic-circle')[0],violet,37,88);
}

function suite({ art, find, put }) {
  art({oak:'versailles'}, {lantern:'glow-storm', armchair:'realm-kana-seat',
    fireplace:'glow-hearth',rug:'culture-steampunk-rug',orb:'glow-tide'});
  for (const o of find('culture-steampunk-rug')) o.fabric='blue';
  light(find('glow-hearth')[0],brass,34,107);
  put('city-academia-orrery',18,11.35,.8);
  put('wild-glacier-frost-flower',8,11.1,1.14);
  put('field-letter',14.52,13.4,.94,-27);
  light(put('glow-fairy',10.1,10.56),pearl,28,88);
}

function openSky({ art, find, put }) {
  art({night:'aetherglass'}, {lantern:'glow-storm',brazier:'realm-kana-beacon',mosaic:'depth-clock-dial'});
  for (const o of find('realm-kana-beacon')) light(o,o.y<13?frost:brass,33,103);
  for (const x of [8.4,17.6]) put('depth-timeplate',x,6.86,.97);
  put('city-academia-star-chart',15.3,19.5,1.17,-14);
  put('city-academia-orrery',9.4,17.9,.84);
  put('transit-windsock',20.6,16.79,.96);
  light(find('astrolabe')[0],frost,34,111,{flicker:0}).motion='spin';
}

// Each region preserves the original puzzle props and clue rooms. The palette
// moves from cold, broken glass to the first glimmer of dawn below the dome.
function constellation({ art, find }, i) {
  art({
    shale:'stardust', gloom:'stardust', lava:'emberstream', deepwater:'luminoussea', ice:'glacialrift',
    night:o=>o.name ? ['onyxhall','aetherglass','blackwood','onyxhall'][i] : 'riveted',
    tile:'windrose', marble:'pavonazzo', walnut:i===2?'teakdeck':'chevronwood', oak:'marquetry',
  }, {lantern:['glow-storm','glow-crescent','glow-foundry','glow-gas'][i],
    brazier:i===3?'glow-iron':'glow-coal',bookshelf:'city-academia-library',bookcase:'home-bookcase',
    'snow-fir':'wild-snow-spruce', crate:'transit-iron-box', chair:'realm-kana-seat'});
  for (const o of find(['glow-storm','glow-crescent','glow-foundry','glow-gas'][i]))
    light(o,[frost,violet,pearl,brass][i],39,92);
  for (const o of find(i===3?'glow-iron':'glow-coal')) light(o,brass,36,95);
  for (const o of find('crystals')) light(o,[frost,violet,pearl,rose][i],29,88);
}

function dome(d) {
  constellation(d,0);
  const { put } = d;
  for (const s of sides) {
    light(put('realm-kana-beacon',41+s*4.6,51.2),brass,41);
    put('wild-glacier-chips',58+2*s,24.3+s,1.35,51*s);
    put('city-academia-star-chart',24+s*2.7,9,1.12,-26*s);
  }
  light(put('wild-sky-starfall',57.8,23.5,1.35),frost,64,127).motion='arcana';
  put('field-shattered-glass',55.6,24.4,1.57,22);
  put('fx-snow',9,9,1.93);
  put('field-torn-note',39.3,25.3,1.18,13);
  light(put('glow-orbits',24,6.5,.9),brass,37);
  light(put('glow-gas',10.91,26.35),brass,32);
  light(put('glow-gas',41,20.7),brass,32);
}

function archive(d) {
  constellation(d,1);
  const { put }=d;
  for (const s of sides) {
    light(put('depth-memory',9+3.1*s,10.76,1.1),violet,43);
    put('depth-chimes',41+2.6*s,23.5,1.42);
    light(put('glow-elixir',41+3.15*s,54.1),frost,41);
    put('wild-sky-plume',73+2.75*s,23.4,1.34);
    light(put('glow-tea',73+2.8*s,26.5,1.21),brass,37);
  }
  put('city-academia-telescope',38.36,51.25,1.04,42);
  put('depth-instruments',41,56.25,1.02);
  light(put('glow-gas',41,6.4),brass,36);
}

function hanging(d) {
  constellation(d,2);
  const { put,find } = d;
  for (const s of sides) {
    put('transit-gears',41+s*3.4,38.5,1.14);
    light(put('transit-panel',41+s*5.25,35.6),frost,37);
    light(put('glow-tide',41+s*4.65,23.55),pearl,43);
    put('transit-capstan',41+s*3,9,1.09);
    put('depth-timeplate',41+s*4.7,53,1.14);
  }
  light(find('well')[0],violet,51).motion='mist';
  light(find('clock-train')[0],brass,44).motion='cogs';
  light(put('glow-pier',10.72,12.1),brass,42);
  put('fx-bubbles',40,23,1.3);
}

function dawn(d) {
  constellation(d,3);
  const { put, find } = d;
  for (const s of sides) {
    light(put('depth-sun-wings',41+s*3.94,38.5,1.03,90*s),brass,42);
    put('depth-chimes',24+s*2.94,9,1.54);
    put('realm-kana-standard',73+s*2.8,21,1.3);
  }
  light(find('organ')[0],rose,44,94,{flicker:0});
  light(find('portal')[0],brass,49,121,{flicker:3});
  light(find('orb')[0],brass,63,131,{flicker:0}).motion='spin';
  put('wild-sky-feathers',58,11.5,1.4,-12);
  light(put('depth-aureole',73,51.13,.81),pearl,35);
}

export const skyExcursions = {
  'sky-skein':[archipelago], 'starwell-observatory':[meridian,terrace],
  asterglass:[rotunda,library,laboratory,suite,openSky],
  'last-constellation':[dome,archive,hanging,dawn],
};
