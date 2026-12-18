import { shine, dusk, beam, sides } from './steam-dress-streets-light.mjs';

// The same string of coloured lights follows the road out of Leinum and
// reappears over the snow in Xinagaom.
const bulbs=['#ff6485','#7beeff','#ffcb50','#83ffbb','#ce8cff'];
function winterLight(o,i) {
  return dusk(o,bulbs[i%bulbs.length],6,87,{flicker:7});
}

function leinum({all,named,surfaces,put,items,change,redress,roofs,signs,decking}) {
  for (const o of surfaces) {
    if (o.structure==='bridge') decking(o,'build-covered-bridge');
    else if (o.layer==='ground') o.style='snowdunes';
    else if (o.style==='oak' && o.outline) o.style='herringbone';
    else if (o.style==='track') o.style='horsetrack';
    else if (o.style==='boardwalk') o.style='corduroy';
    else if (o.style==='ice') o.style='glacialrift';
  }
  roofs({'The Log Hall':'@cabin','Cedar Cottage':'roof-build-winter',
    'The Winter Kettle':'roof-build-winter','The Sleigh Post':'roof-build-tollhouse',
    'The Lamplighter':'@cabin','Winter Guides':'roof-build-winter'});
  signs({'The Sleigh Post':'@standard','Snowshoe Smithy':'blacksmith','Winter Guides':'outfitter'},2.3);
  redress({pine:'wild-snow-birch',shrub:'wild-snow-holly',bench:'culture-human-bench',
    mosaic:'@roundel',woodpile:'field-firewood'});
  for(const o of all('covered-wagon')) change(o,'@sledge',8,o.x<70?-8:188);
  for (const o of all('snow-fir')) change(o,o.y<60?'wild-snow-spruce':'wild-snow-cedar');
  for (const o of [named('The Log Hall'),named('The Lamplighter')]) dusk(o,'#ffe19b',16,91);
  const bulbsOnWalk=[...all('lantern'),...all('orb')];
  for (const o of bulbsOnWalk) {
    if (o.y>=31 && o.y<=65 && o.w>1.2) {
      const ring=Math.abs(o.x-70)<20;
      const i=ring?Math.round(Math.atan2(o.y-49,o.x-70)*10/Math.PI)+10:Math.round((o.x-6)/6);
      winterLight(change(o,ring?'@beacon':o.asset==='orb'?'glow-wish':'glow-tin',ring?2.45:2),i);
    } else dusk(change(o,o.y<61?'glow-waggon':'glow-storm',2.2),o.y<61?'#ffbf6c':'#80dfff',11,78);
  }
  shine(named('Snowbell Square'),'#99f1ff',15,100,{flicker:3}).motion='crystal';
  for (const o of all('campfire')) shine(change(o,'glow-drift',4.4),'#ffa051',13,102);
  // Snowbanked mail run with a parcel table on one side and a return
  // sledge being loaded with blankets on the other.
  for (const d of sides) {
    const x=70+48*d;
    dusk(put('glow-tide',70+50.5*d,76,2.4),'#92defd',14,84);
    items(['field-wheel-ruts',x-8*d,103,4.6,90],['transit-parcel',x+5*d,99,3.8],
      ['wild-snow-drift',70+d*35,60.6,7.6],['wild-snow-drift',70+d*55,26.8,10],
      ['wild-glacier-floes',70+d*34,d<0?73:79,10],['wild-snow-ice-hole',70+d*23,d<0?75:83,6],
      ['wild-snow-tracks',70+d*10,90,4.8,20*d],['@standard',70+d*10,33,3]);
    dusk(put('@swarm',70+30*d,d<0?78:84,7),'#fff594',13,89,{flicker:14});
    dusk(put('glow-waggon',x+8*d,100,3.4),'#ffb369',12,78);
  }
  items(['city-commerce-counter',32,99,6,90],['transit-parcel',32,98,2.7],
    ['home-missive',32,100.8,2],['trade-outfitter-display',107,99,7,90],
    ['home-bundle',107,100,3],['@sledge',28,43,6,14],['field-snow-paws',9,35,3.7,90]);
}

function xinagaom({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.style==='boardwalk') o.style='latticewood';
    else if (o.style==='ashland') o.style='cinderfield';
    else if (o.style==='gravel') o.style='granite';
    else if (o.style==='ice') o.style='iceblock';
    else if (o.style==='track') o.style='horsetrack';
  }
  roofs({'Plum Shrine':'roof-build-imperial','Silk and String':'roof-build-guild',
    'Winter House':'roof-build-winter','Plum Road Infirmary':'roof-build-sanctum',
    'Refuge Hall':'roof-build-imperial','Repair Shed':'roof-build-sawmill'});
  signs({'The Rice Kitchen':'@standard','Silk and String':'tailor','Repair Shed':'blacksmith'},2.5);
  redress({tree:'wild-feywild-cherry',flowers:'wild-feywild-petals','snow-fir':'wild-snow-spruce',
    well:'city-residential-well',bucket:'city-residential-bucket',rubble:'field-stone-debris'});
  for (const o of all('stump')) change(o,o.x>94?'wild-forest-oak-burnt':'wild-snow-snag');
  for (const o of all('woodpile')) o.wear='burnt';
  for (const o of all('field-stone-debris')) o.wear='burnt';
  for (const o of all('lantern')) {
    if(o.x===69 || o.x===79) {
      const gate=(o.y===42||o.y===114);
      dusk(change(o,gate?'@beacon':'glow-tea',gate?3.5:2.7),'#ff7848',8,78,{flicker:8});
    } else dusk(change(o,'culture-japanese-lantern',2.4),'#ffce87',11,87);
  }
  for (const o of all('campfire')) shine(change(o,'city-slums-fire',3.3),'#ff6a30',10,95,{flicker:29});
  for (const o of all('lantern-gate')) dusk(o,'#ffb362',12,79);
  dusk(named('Plum Shrine'),'#ffb6ca',17,86).motion='petals';
  // Shallow steps, prayer drums and a row of lanterns from Leinum.
  for (const d of sides) {
    items(['@frost-drum',74+d*12,39,4.2],['culture-japanese-shrine',74+d*11,9,5.9],
      ['wild-feywild-petals',74+d*17,29,6],['@standard',74+d*10,106,3.2]);
    dusk(put('glow-shrine',74+d*20,28,3.3),'#f995b0',12,89);
  }
  for (let i=0;i<9;i++) winterLight(put('glow-wish',4+6*i,37+Math.max(i-6,0)*1.5,2.1),i);
  // Fragmentary screens stand just behind the ruined fronts. Never span
  // the broken wall sections with a replacement collision object.
  for (const [x,y] of [[96,48],[121,48],[102,62],[127,62],[102,76],[127,76]]) {
    put('culture-japanese-screen',x,y,9.3).wear='worn';
    put('home-map-scraps',x-1,y,3.6,8);
  }
  items(['field-fallen-roof',115,14,12,8],['field-fallen-standard',110,31,5,-25],
    ['field-scorch',129,32,8],['field-ash',110,70,6],['field-split-shield',128,46,3.7],
    ['field-medical',30,66,6],['field-cook-supplies',54,71,6],
    ['culture-japanese-table',32,90,6],['home-stew',32,90,3.5],
    ['field-wreath',10,114,4.5],['field-wreath',15,114,4.5]);
  dusk(put('glow-tea',93,45,2.8),'#ff8947',11,91);
  dusk(put('glow-shrine',20,112,3.1),'#ffdf95',10,76);
  dusk(put('glow-fish',26,72,6),'#ffbb6e',13,84);
}

function satus({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.style==='shale') o.style='scree';
    else if (o.style==='track') o.style='horsetrack';
    else if (o.style==='stone') o.style='granite';
    else if (o.style==='night') o.style='hexbasalt';
    else if (o.style==='snow' && o.w>80) o.style='snowdunes';
  }
  roofs({'The Common Hearth':'roof-build-winter','Soup House':'@wind-shelter',
    'Warm Blankets':'@wind-shelter','The Stove Menders':'roof-build-sawmill'});
  signs({'The Sledge Post':'@standard','Stonecutters’ Hut':'@standard'},2.3);
  redress({'snow-fir':'wild-mountain-fir',woodpile:'field-firewood',boulder:'wild-mountain-snow',
    stump:'wild-snow-snag',bench:'field-log-seat',bread:'home-baguettes'});
  for(const o of all('brazier')) {
    const gate=[49,63].includes(o.x)||[45,59].includes(o.y);
    dusk(change(o,gate?'glow-iron':'@beacon',2.9),gate?'#ffa44c':'#a2d4ff',gate?12:9,73);
  }
  for (const o of all('lantern')) dusk(change(o,'glow-tin',2.2),'#ffce88',10,80);
  for (const o of all('campfire')) shine(change(o,'glow-cookpot',5.7),'#ff7b32',15,113);
  for (const o of all('cauldron')) shine(o,'#ff9b36',11,91).motion='steam';
  for (const d of sides) {
    const x=56+14*d;
    items(['wild-mountain-cairn',x,34,5],['field-wreath',56+d*11,57,4.3],
      ['field-snow-paws',56+d*21,60,4.5,90],['field-axe',56+d*22,82,3.1,d*23],
      ['field-cook-supplies',56+d*24,87,7],['field-cookpot',56+d*18,53,3.7],
      ['home-stew',x+1.6*d,87,2.2],['@standard',x,91.5,3.1],
      ['wild-snow-drift',56+d*38,38,7],['wild-snow-drift',56+d*16,23,7]);
    beam(put('@beacon',x,58,4,d<0?-53:-127),'#b6efff',36,32,105);
    dusk(put('glow-wake',56+d*6,63,3.9),'#ffcd79',10,86);
  }
  items(['@roundel',56,67,6.8],['home-stew',56,63,3],['realm-leinum-sledge',17,61,7,12],
    ['field-handcart',94,59,4,-12],['wild-mountain-scree',91,38,5],
    ['culture-human-table',21,41,6],['home-porridge',21,41,3]);
  shine(put('@beacon',56,19,3.4),'#a6dcff',12,75);
  dusk(named('Soup Gate'),'#ffd297',15,89);
  dusk(named('The Common Hearth'),'#ff9149',14,84);
}

function nym({all,named,surfaces,put,items,change,redress,roofs,decking}) {
  for (const o of surfaces) {
    if (o.structure==='bridge' && o.name!=='Kettle Bay Pier') decking(o,'build-rope-bridge');
    else if (o.style==='water') o.style='floatice';
    else if (o.style==='ice') o.style='glacialrift';
    else if (o.style==='shale') o.style='scree';
    else if (o.style==='track') o.style='horsetrack';
    else if (o.style==='boardwalk') o.style='driftplank';
  }
  roofs({'Snowcap':'@ridge','Kettle Bay':'roof-build-canal','Rime Village':'roof-build-winter',
    'Peak Post':'roof-build-tollhouse','Ridge Smithy':'roof-build-sawmill',
    'The Blue Croft':'roof-build-winter','Frost Fish':'roof-build-canal'});
  redress({'snow-fir':'wild-snow-spruce',boulder:'wild-mountain-crag',pine:'wild-mountain-larch',
    'rope-coil':'transit-rope',crate:'transit-fish',barrel:'transit-bollard'});
  for (const o of all('covered-wagon')) change(o,'realm-leinum-sledge',7.4,o.x<95?0:180);
  for (const o of all('lantern')) {
    const crossing=o.y>53 && o.y<80;
    dusk(change(o,crossing?'glow-tide':'glow-storm',1.9),crossing?'#99ecff':'#ffd481',9,79);
  }
  for (const o of all('campfire')) shine(change(o,'glow-drift',4.4),'#ff9840',12,93);
  // Each settlement has its own bell call. The same count is readable
  // in the chime racks on the roof's uphill side, even in daylight.
  for (const [i,name] of ['Snowcap','Rime Village','Kettle Bay'].entries()) {
    const roof=named(name), x=roof.x, y=roof.y-9.7;
    const tone=['#a8cdff','#ffa777','#76faff'][i];
    for (let k=0;k<=i;k++) put('depth-chimes',x+(k-i/2)*4.3,y,3.15);
    dusk(roof,tone,16,85,{flicker:1});
  }
  items(['@winch',69,62,5.6],['@winch',112,57,5.6],
    ['wild-glacier-moulin',83,41,9],['wild-glacier-seracs',90,25,11],
    ['wild-glacier-needles',93,54,9],['wild-glacier-iceberg',39,132,19,-18],
    ['wild-glacier-iceberg',161,104,15,30],['wild-glacier-floes',15,91,16,-24],
    ['wild-glacier-floes',154,126,17,34],['wild-glacier-floes',13,126,14,9],
    ['wild-glacier-floes',91,8,11],['wild-glacier-floes',167,18,14],
    ['realm-leinum-sledge',39,49,7,-9],['realm-leinum-sledge',134,45,5.3,9],
    ['field-snow-paws',64,47,3.3,-52],['field-snow-paws',117,51,3.3,42],
    ['transit-skiff',54,138,12,6],['transit-trawler',129,138,20,-7],
    ['city-harbour-net',120,128,6],['transit-manifest',67,109,3],['@standard',95,77,3.7]);
  for(const d of sides) {
    shine(put('@buoy',95+19*d,136,6),'#74dbff',16,90,{flicker:7});
    beam(put('glow-beacon',95+14*d,122,4,90-d*34),'#b2f6ff',30,36,102);
    dusk(put('@beacon',95+23*d,104,3.6),'#ffbc68',13,91);
  }
  shine(put('@beacon',93,65,4.2),'#91e5ff',16,89);
}

export const winterStreets = { leinum, xinagaom, satus, nym };
