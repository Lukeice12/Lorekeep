import { brass, flame, frost, light, pearl, sides, violet } from './steam-dress-depths-kit.mjs';

const geology = {
  cactus:o => o.x < 14 ? 'wild-desert-agave' : 'wild-badlands-yucca',
  boulder:o => o.y < 12 ? 'wild-desert-sandstone' : 'wild-badlands-ore',
  rubble:'wild-badlands-chips',
};

function scar({ art, find, put }) {
  art({ clay:'rustmesa', gravel:'scree', night:'coalfield', dune:'dustroad', dirt:'crackedmud' }, {
    ...geology, cart:'transit-supplies', bedroll:'field-hide-roll', campfire:'field-cookfire',
  });
  // Matching shelves on the two faces of the sword cut. A second crossing
  // consists entirely of boot prints, visible through the mist.
  for (const [x,y,a] of [[25.4,4,12],[21.5,9.1,21],[18.9,19.5,14],[18,26.8,-9]]) {
    for (const s of sides) {
      put('wild-badlands-loess',x+6.6*s,y,1.12,90+a);
      put('wild-badlands-chips',x+7*s,y+1.4,.95,a);
      put('wild-desert-sandstone',x+8.1*s,y-1.6,1.04,90+a);
    }
  }
  put('fx-mist',24.3,5.5,1.48,-58);
  put('fx-mist',18.4,24.5,1.45,-57);
  for (const x of [17.8,20.7,23.6]) put('field-bootprints',x,9.45,.95,-3);
  for (const post of find('post'))
    light(put('glow-bridge',post.x,post.y,1.14),post.x<21?brass:flame,37,110,{nightOnly:true});
  for (const [x,y,r] of [[5,5.8,1.46],[7.5,8,1],[9.2,21.8,1.25],[39.8,4.7,1.28],[40.2,25.9,1.14]])
    put('wild-badlands-hoodoo',x,y,r);
  put('wild-badlands-ammonite',5.7,23.6,1.15,-22);
  put('wild-badlands-dead-tree',5,17,1.24,21);
  put('field-danger',12.25,11.38,1.1,-13);
  put('field-wheel-ruts',8.4,16.75,1.09,12);
  put('realm-graindonedain-standard',13.5,17.4,1.24);
  put('realm-ahenia-standard',28.65,11.2,1.24);
  light(put('glow-mine',10.8,15.7),brass,38);
  put('field-traveller-tent',38.9,14.2,1.22,55);
  put('field-camp-table',33.3,16.5,1.16);
  put('home-map-scraps',32.9,16.5);
  put('field-receipt',34.2,16.55,.91,-11);
  put('city-academia-telescope',30,15.8,1.18,-71);
  put('field-supplies',39.7,18.1,1.12,15);
  put('field-log-seat',36.2,24.3,1.14);
  put('field-firewood',39.4,22.4,.98);
  light(put('glow-search',31.1,10.4,1.15,186),pearl,71,122,{cone:43,nightOnly:true});
  light(find('field-cookfire')[0],flame,54,121);
}

function narrows({ art, find, put }) {
  art({clay:'dustroad', sandstone:'rustmesa', shale:'coalfield', trail:'horsetrack',
    boardwalk:'corduroy', moss:'travertine'},
    {...geology, tent:'field-pavilion', bedroll:'field-bedroll', campfire:'field-spit'});
  for (const post of find('post')) light(put('glow-bridge',post.x,post.y,1.46),brass,51,116,{nightOnly:true});
  for (const [x,y,a] of [[55,12,-13],[45.3,25.6,11],[41.4,36,-8],[47.8,53,-12],[56.3,60,8]])
    put('fx-mist',x,y,1.94,a-60);
  for (const [x,y,a] of [[10,8,24],[27,27,-4],[7,51,-13],[34,58,18],[79,10,-10],[78,57,9]]) {
    put('wild-badlands-mesa',x,y,2.1,a);
    put('wild-badlands-hoodoo',x+4.4,y+2.6,1.5,a-4);
    put('wild-badlands-ammonite',x-3.1,y+3.4,1,a+35);
  }
  for (const [x,y,a] of [[11,16,-25],[34,18,16],[57,46,16],[80,40,9],[24,43,13]]) {
    put('field-cairn',x,y,1.43,a);
    light(put('glow-mine',x,y-1.4,1.57),brass,53,98);
  }
  put('field-signpost',12,26,1.5);
  put('transit-prairie',24.7,36.3,1.47,-76);
  put('field-supplies',14.3,38.3,1.47,-13);
  put('field-firewood',19.85,31.7,1.22);
  light(put('field-war-map',31.7,16.1,1.33),brass,52);
  put('field-pack',31.1,13.7,1.34,-15);
  put('field-bootprints',30.1,11,1.45,-121);
  put('realm-ahenia-roundel',71,35.6,1.5);
  for (const s of sides) {
    light(put('realm-ahenia-beacon',71+5*s,29,1.43),brass,54);
    put('realm-ahenia-standard',71+5*s,37,1.25);
  }
  light(find('shrine')[0],flame,46,113);
}

function switchback({ art, find, put }) {
  art({clay:'rustmesa',gravel:'scree',track:'dustroad',scrub:'crackedmud'},
    {...geology, 'covered-wagon':'transit-prairie', cart:'transit-wagon'});
  put('wild-badlands-butte',4.6,4.4,1.44,-17);
  put('wild-badlands-hoodoo',22,4,1.57,17);
  put('wild-badlands-mesa',30.6,22.4,1.29,-3);
  put('wild-badlands-dead-tree',8.6,15,1.28);
  put('field-wheel-ruts',13,9.8,1.04);
  put('field-hoofprints',8.5,22.1,1.27,-12);
  put('field-fork-sign',5,20.7,1.13,-6);
  put('field-danger',16.6,14.2);
  put('field-disturbed',21.7,11,1.2,14);
  put('fx-dust',20.5,14,1.7);
  for (const [x,y] of [[6.2,9.5],[26.8,6.6],[18.9,21.25]]) {
    put('field-cairn',x,y,1.18);
    light(put('glow-mine',x,y-1),brass,46);
  }
  light(find('transit-prairie')[0],flame,36,101,{nightOnly:true});
  light(put('glow-tin',25.7,12.4,1.21),flame,29);
}

function echoPit({ art, find, put }) {
  art({shale:'scree', night:'coalfield', gravel:'hexbasalt', ashland:'obsidian'},
    {lantern:'glow-mine', boulder:'wild-cavern-flowstone', campfire:'field-campfire',
      crystals:o => o.y>7 ? 'wild-crystal-sapphire' : 'wild-crystal-amethyst'});
  for (const o of find('wild-crystal-sapphire')) light(o,frost,24,94,{flicker:7});
  for (const o of find('wild-crystal-amethyst')) light(o,violet,24,91);
  put('wild-cavern-stalagmites',3,13,1.06);
  put('wild-cavern-vein',15.8,3.12,1.12,-17);
  put('wild-cavern-grit',6.25,7.3);
  put('field-pack',16.85,14.4,1.1);
  put('field-warning',12.9,14.85,.85,-12);
  put('field-bootprints',8.8,13.5,.87,-65);
  light(find('field-campfire')[0],flame,28,111);
  light(find('pit')[0],violet,22,72,{flicker:18}).motion='mist';
}

function chartHall({ art, find, put }) {
  art({marble:'travertine',walnut:'chevronwood'}, {globe:'city-academia-globe',
    bookshelf:'city-academia-library', stool:'culture-steampunk-stool', bookcase:'home-bookcase'});
  put('trade-cartography-work',6.6,2.7);
  put('trade-cartography-display',17.2,2.7);
  put('trade-cartography-sign',2.55,12.9);
  put('realm-graindonedain-standard',2.65,4.2,1.1);
  put('realm-ahenia-standard',21.2,4.2,1.1);
  put('field-treasure-map',7.9,8.35,.86,13);
  light(put('glow-orbits',12,7.5,.92),brass,44,106);
  for (const x of [8.6,15.4]) light(put('glow-storm',x,22,.86),brass,26,93);
  for (const o of find('long-table')) light(o,brass,26,92);
}

function starPlatform({ art, find, put }) {
  art({night:'onyxhall', flagstone:'blackpavers'}, {'floor-lamp':'glow-gas', chair:'culture-steampunk-chair'});
  put('city-academia-orrery',15.3,4.65,.96);
  put('city-academia-star-chart',10.45,4.2,1.09,-18);
  put('trade-cartography-wares',6.6,13.2,1.16,8);
  light(put('realm-graindonedain-beacon',6.6,7.7),frost,36);
  light(put('realm-ahenia-beacon',18.4,15.2),brass,40);
  light(find('telescope')[0],pearl,42,96,{flicker:0});
  put('fx-dust',15.8,6.6,.89);
}

export const scarMaps = {
  'steam-great-scar':[scar], 'painted-canyon':[narrows], switchback:[switchback],
  'echo-pit':[echoPit], 'meridian-society':[chartHall,starPlatform],
};
