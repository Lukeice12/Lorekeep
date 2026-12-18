import { shine, dusk, beam, sides } from './steam-dress-streets-light.mjs';

function graindonedain({all,named,surfaces,put,items,change,redress,roofs,decking}) {
  for (const o of surfaces) {
    if (o.structure==='bridge') {
      decking(o,'@sky-walk');
      if (o.w>25) {
        const t=o.angle*Math.PI/180;
        dusk(put('glow-wish',o.x-2*Math.sin(t),o.y+2*Math.cos(t),2),'#ffd38b',12,72);
      }
    }
    else if (o.name==='The summit') o.style='prismglass';
    else if (o.structure==='platform') o.style='malachite';
    else if (o.style==='boardwalk') o.style='teakdeck';
    else if (o.style==='mossland') o.style='fernbank';
    else if (o.style==='shale') o.style='scree';
    else if (o.style==='trail') o.style='leafpath';
  }
  roofs({'Dawn Crystal Castle':'@citadel','The High Boughs':'roof-build-alchemist',
    'Harp Hall':'roof-build-bell-tower','The Moss Chapel':'roof-build-sanctum',
    'Orchid House':'roof-build-greenhouse','The Western Pass':'roof-build-winter',
    'Shrine of First Light':'roof-build-watchfire','The Branch Council':'roof-build-tower-garden',
    'Old Cedar Hall':'roof-build-guild','The Bark Library':'roof-build-guild',
    'Bells of the Wind':'roof-build-bell-tower','High Leaf Apothecary':'roof-build-conservatory'});
  shine(named('Dawn Crystal Castle'),'#a3ecff',31,124,{flicker:0});
  redress({pine:'wild-mountain-fir',shrub:'wild-elven-silverfern',boulder:'wild-mountain-crag',
    'snow-fir':'wild-snow-cedar',mushrooms:'wild-elven-star-lilies'});
  for (const o of all('tree')) {
    if (o.w>11) change(o,'wild-elven-willow');
    else if (o.y>120) change(o,'wild-ancient-elm');
    else change(o,o.x<192?'wild-pine-cedar':'wild-forest-birch');
  }
  for (const o of all('lantern')) {
    const alpine = o.y<57;
    dusk(change(o,alpine?'glow-tide':'culture-wood-elf-lantern',1.8),
      alpine?'#9ae2ff':'#b8efa5',8,60,{flicker:3});
  }
  for (const o of all('orb')) dusk(change(o,'@beacon',2.55),'#ffdf95',11,78,{flicker:4});
  for (const o of all('ice-prism')) change(o,'wild-glacier-prism');
  // Facets along the ridge cast split bands of morning colour onto the
  // banking walks below. The centre of Bellrope stays open for travellers.
  for (const o of all('crystals')) {
    const [gem,tone,heading] = o.y===53 ? ['sapphire','#668dff',30] :
      o.y===56 ? ['emerald','#56ffc5',55] : ['opal','#fa92dc',83];
    change(o,'wild-crystal-'+gem,4.2);
    shine(o,tone,34,100,{cone:16,direction:o.x<192?180-heading:heading,flicker:0});
  }
  for (const d of sides) {
    const x=192+d*5;
    items(['@standard',x,54,4.7],['depth-chimes',x,82,4.7],
      ['wild-glacier-needles',192+d*17,9,9,d*19],
      ['wild-glacier-seracs',192+d*35,14,9,d*20],
      ['wild-crystal-shards',192+d*25,47,7],['wild-elven-goldleaf',192+d*31,52,10]);
    shine(put('glow-crystal',x,69,3.8),'#95cafa',14,84);
  }
  // Letter cases and instruments on the sheltered sides of the platforms.
  for (const [name,key] of [
    ['The High Boughs','city-academia-telescope'],['The Stringmakers','trade-music-display'],
    ['Harp Hall','harp'],['The Moss Chapel','culture-elven-shrine'],
    ['Orchid House','trade-florist-display'],['High Leaf Apothecary','trade-potions-display'],
    ['The Branch Council','culture-elven-table'],['Bells of the Wind','depth-chimes'],
    ['The Western Post','city-residential-mailbox'],['The Bark Library','trade-books-display'],
    ['Shrine of First Light','culture-high-elf-shrine'],['Fern House','wild-elven-star-lilies'],
  ]) {
    const o=named(name);
    put(key,o.x+o.w*.25,o.y+o.w*.57,3.6);
  }
  for (const name of ['The High Boughs','Harp Hall','The Branch Council','Bells of the Wind'])
    dusk(named(name),'#abfff1',14,72,{flicker:0});
}

function purlpurn({all,named,surfaces,put,items,change,redress,roofs,decking}) {
  for (const o of surfaces) {
    if (o.structure==='bridge') {
      decking(o,'@walkway');
      const t=o.angle*Math.PI/180;
      dusk(put('glow-tin',o.x-2*Math.sin(t),o.y+2*Math.cos(t),2.3),'#ffb643',14,84);
    }
    else if (o.style==='boardwalk') o.style='sawnlogs';
    else if (o.style==='cobble') o.style='milestone';
    else if (o.style==='grass') o.style='orchardgrass';
    else if (o.style==='trail') o.style='leafpath';
    else if (o.style==='sandstone') o.style='amberfloor';
  }
  roofs({'Amber Treehouses':'roof-build-vineyard','Chestnut Mill':'roof-build-windmill',
    'The Canopy Chartroom':'roof-build-alchemist','Chestnut Bakery':'roof-build-hayloft',
    'The Ground Post':'roof-build-tollhouse','The Singing Elm':'roof-build-bell-tower'});
  redress({mosaic:'@roundel',tree:'wild-autumn-apple',mushrooms:'wild-autumn-chanterelle',
    well:'city-residential-well',bench:'culture-halfling-bench'});
  for (const o of all('copper-beech')) {
    if (o.w>10) change(o,o.y<60?'wild-autumn-maple':'wild-autumn-oak');
    else if (o.x<45||o.x>118) change(o,'wild-autumn-birch');
  }
  for (const o of all('lantern')) {
    const perched=o.w>1.2;
    dusk(change(o,perched?'@beacon':'glow-tin',perched?2.45:1.75),'#ffaf50',perched?10:9,perched?72:62);
  }
  for (const o of all('covered-wagon')) change(o,'transit-ale',8.4,o.x<83?0:180);
  for (const d of sides) {
    const x=83+d*20;
    items(['city-market-awning',x,78,8],['home-apple-basket',x,79,3.2],
      ['@standard',83+d*9,72,3.4],['wild-autumn-pumpkins',83+d*10,111,5],
      ['wild-autumn-maple-leaves',83+d*5,96,7],['wild-autumn-maple-leaves',83+d*20,42,7]);
    dusk(put('glow-waggon',x,74.4,3.3),'#ffb04e',12,80);
    dusk(put('glow-bridge',83+d*4,116,2.4),'#ffb955',11,80);
  }
  // The press and barrel yard sit between the keep and the High Walk.
  items(['@cider',75,39,7.2],['@cider',90,39,7.2],['cask-rack',83,41,6.6],
    ['home-apple-basket',79.7,36,3],['home-apple-basket',85.6,36,3],
    ['transit-ale',109,49,11,-7],['transit-market',54,51,10,6],
    ['field-grain-sacks',118,55,4],['field-hay-bale',60,47,4],
    ['culture-halfling-table',94,104,5.6],['home-torn-pie',94,104,3.5]);
  shine(put('@beacon',83,35,3.4),'#ffab40',15,95);
  dusk(named('Acorn Well'),'#ffcb71',12,78);
  dusk(named('Chestnut Keep'),'#ffb453',18,90);
  for (const x of [54,109]) dusk(put('glow-tin',x,55,2.4),'#ffc766',13,82);
  named('Amber Treehouses').motion='leaves';
  named('The Singing Elm').motion='leaves';
}

function ahenia({all,named,surfaces,put,items,change,redress,roofs,signs,decking}) {
  for (const o of surfaces) {
    if(o.structure==='bridge') decking(o,'build-drawbridge');
    else if(o.style==='flagstone') o.style='rustica';
    else if(o.style==='grass' && o.w<25) o.style='orchardgrass';
    else if(o.style==='oldroad') o.style='milestone';
  }
  roofs({'The Little Keep':'@rook','Apple Gate Smithy':'roof-build-tollhouse',
    'Hayrick Cottage':'roof-build-hayloft','Orchard Cottage':'roof-build-vineyard'});
  signs({'Apple Pie House':'bakery','Apple Gate Smithy':'blacksmith','The Green Goose':'@standard'},2.5);
  redress({tree:'wild-autumn-apple',garden:'field-strawberries',shrub:'wild-forest-blackberry',
    'lily-pads':'wild-swamp-pads',bench:'culture-human-bench',mosaic:'@roundel'});
  for (const o of all('brazier')) {
    const gate=[49.5,63.5].includes(o.x)||[41.5,55.5].includes(o.y);
    dusk(change(o,gate?'@beacon':'glow-keep',2.9),'#ffb65c',gate?12:9,gate?88:70);
  }
  for(const o of all('lantern')) dusk(change(o,'glow-tin',1.8),'#ffce87',10,75);
  shine(change(named('Goose Green'),'@fair',8.5),'#84dece',11,74);
  dusk(named('The Little Keep'),'#ffd489',16,89);
  // A pair of fruit stalls opens onto the green. Keep the centreline
  // clear all the way from Apple Gate to the moat.
  for (const s of sides) {
    const x=56.5+s*15;
    items(['city-market-tent',x,55,7.4],['home-apple-basket',x,53,3.5],
      ['city-market-scale',x+4.4*s,52,2.7],['@standard',56.5+s*10,84.5,3.6],
      ['field-sunflowers',56.5+s*18,81,4.8],['field-wattle-fence',56.5+s*26,84.7,10],
      ['city-military-shield',56.5+s*11,14,3],['wild-grassland-daisies',56.5+s*7,61,4]);
    dusk(put('glow-tin',x,58,2),'#ffac4a',11,94);
    dusk(put('glow-votive',56.5+s*16.5,21,2.1),'#ffc855',8,80);
    dusk(put('glow-sentinel',56.5+s*5.2,80,2.2),'#ff9b4d',11,92);
  }
  items(['field-grain-cart',20,49,8],['transit-market',91,49,9,180],
    ['field-haystack',14,70,5],['field-pitchfork',15,67,2.2,18],
    ['field-watering-can',97,78,2.5],['home-apple-basket',95,82,3.3],
    ['city-residential-mailbox',34.2,62,2.1],['city-residential-clothesline',27,76,8]);
}

function lilium({all,named,surfaces,put,items,change,redress,roofs,decking}) {
  for (const o of surfaces) {
    if (o.structure==='bridge') {
      decking(o,'build-prism-bridge');
      o.style='prismglass';
    } else if (o.style==='marble') o.style=o.w>120?'pavonazzo':'limestone';
    else if (o.style==='water') o.style='luminoussea';
    else if (o.style==='ice') o.style='seaglass';
    else if (o.style==='night') o.style='obsidian';
    else if (o.style==='grass') o.style='blossom';
  }
  // The sparks spiral inward, stopping one span short of the black tower.
  const hues=['#88ddff','#cf97ff','#ff9bd1','#72f7df'];
  const hue=o=>hues[Math.floor((Math.atan2(o.y-76,o.x-76)+Math.PI)*4/Math.PI)%4];
  roofs({'The Moon Pool':'roof-build-conservatory','The Prismatic Lens':'roof-build-alchemist',
    'The Flower Press':'roof-build-greenhouse','The Dew Collectors':'roof-build-tower-garden'});
  redress({tree:'wild-feywild-cherry',shrub:'wild-feywild-fan',flowers:'wild-feywild-petals',
    'market-stall':'city-nobles-canopy'});
  for (const o of all('orb')) {
    if (o.name==='Fairy light') dusk(change(o,'glow-fairy',1.8),hue(o),6,63,{flicker:25});
    else dusk(change(o,'@beacon',1.9),hue(o),6,58,{flicker:8});
  }
  for (const o of all('mushrooms')) {
    const r=Math.hypot(o.x-76,o.y-76);
    if (r>60 && r<66) shine(change(o,'@fairy',5),hue(o),11,88,{flicker:6});
    else change(o,'wild-feywild-parasols');
  }
  for (const o of all('crystals')) {
    if (o.w>5) {
      const fountain=(o.x<76)===(o.y<76);
      shine(change(o,fountain?'@oracle':'glow-crystal',10),hue(o),13,99,{flicker:5});
    }
  }
  for (const o of all('ice-prism')) shine(change(o,'wild-crystal-opal',7),hue(o),10,89,{flicker:0});
  for (const o of all('lantern')) {
    const r=Math.hypot(o.x-76,o.y-76);
    if(r<17) o.unlit=true;
    else dusk(change(o,'glow-tide',1.55),hue(o),r<30?4:8,69);
  }
  for (const y of [26,126]) for (const x of [26,126]) {
    const d=y===26?1:-1;
    items(['@roundel',x+(x<76?-1.5:1.5),y+d*7,6],['trade-'+(x<76?'florist':'magic')+'-sign',x+9,y,2.4],
      ['wild-feywild-petals',x+(x<76?-6:6),y+d*5,4.6]);
    dusk(put('glow-bottle',x-9,y,2.5),hue({x,y}),12,90);
  }
  for (const name of ['Fairy Market','Chapel of Petals','Crystal Cutters','The Glass Slipper',
    'The Moon Pool','The Prismatic Lens','The Flower Press','The Dew Collectors']) {
    const o=named(name);
    dusk(o,hue(o),15,88,{flicker:12}).motion='fairies';
  }
}

function vernie({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.style==='marble') o.style=o.outline?'moonceramic':'pavonazzo';
    else if (o.style==='sandstone') o.style='limestone';
    else if (o.style==='oldroad') o.style='milestone';
    else if (o.style==='mud') o.style='crackedmud';
    else if (o.style==='flagstone') o.style='blackpavers';
    else if (o.style==='gravel') o.style='tramwood';
  }
  roofs({'West College':'@hall','College of the Twin Moons':'roof-build-alchemist',
    'Hall of Spells':'roof-build-needle','East School':'roof-build-guild',
    'The Watchtowers':'roof-build-watchfire','The South Watch':'roof-build-signal-post',
    'Used Spellbooks':'roof-build-tollhouse','The Potion Shed':'roof-build-greenhouse'});
  signs({'West College':'@standard','College of the Twin Moons':'magic',
    'Student Salvage':'pawn','The Candle Stub':'general',
    'The Bent Key':'blacksmith','Patched Robes':'tailor','Crust and Crumb':'bakery',
    'The Potion Shed':'potions','The Rag Shop':'leatherworker'},2.3);
  redress({bench:'city-nobles-bench',mosaic:'@roundel',shrub:'wild-elven-silverfern',
    tree:'wild-elven-willow',crate:'city-slums-crate',stump:'city-slums-refuse',
    cart:'field-handcart','market-stall':'city-market-awning'});
  for (const o of all('orb')) {
    if(o.x===88||o.x===102) dusk(change(o,'glow-orbits',2.8),'#ffb34e',10,72);
    else dusk(change(o,'@beacon',2.4),o.y<67?'#aa99ff':'#83f8ec',7,65);
  }
  for (const o of all('lantern')) {
    const west=o.x<=101;
    dusk(change(o,west?'glow-pearl':'glow-tin',west?2.45:1.75),west?'#dec4ff':'#ffa754',west?13:8,83);
  }
  for (const o of all('brazier')) {
    const right=o.x>95, up=o.y<67;
    beam(change(o,'glow-search',4,right?(up?15:-15):(up?165:195)),'#d7eaff',39,25,97);
  }
  for (const o of all('magic-circle')) {
    shine(change(o,'city-academia-circle',12),o.y<67?'#b999ff':'#7af3ea',11,88,{flicker:0});
    put(o.x<47?'city-academia-orrery':'city-academia-globe',o.x,o.y,5.5);
  }
  shine(named('The College Fountain'),'#b6baff',20,90).motion='ripple';
  // An evening lecture on the lawn. The boarding signs match the
  // student lamps and star emblems on the westbound tram.
  items(['@apparatus',46,44,7],['city-academia-board',46,39,7],
    ['city-academia-desks',35,46,6,90],['city-academia-desks',55,42,6,-90],
    ['city-academia-telescope',46,91,7,-23],['city-academia-star-chart',52,91,5],
    ['@standard',88,40,3],['@standard',88,94,3],
    ['city-slums-lean-to',116,129,7],['city-slums-dice',109,127,4],
    ['city-residential-clothesline',135,75,9],['city-slums-patches',182,97,5],
    ['trade-books-display',129,71,7],['trade-magic-display',167,71,7],
    ['trade-books-sign',149,49,2.4],['city-commerce-counter',128,107,6],
    ['city-slums-leaning-fence',140,106,9],['city-slums-dice',137,109,3.8]);
  // Keep the trains on the centre of the original rails, with space
  // between the opposite-running consists at the city wall.
  for (const o of all('locomotive')) {
    const d=o.x<95?-1:1;
    change(o,'transit-express',14);
    beam(o,'#ffe297',25,45);
    for (const shift of [14,28]) {
      const x=o.x+d*shift;
      put('transit-coach',x,34,14,o.angle);
      put('@standard',x,34,2.6,o.angle);
    }
    put('transit-station-canopy',o.x,39,13,180);
  }
  for (const o of all('station-clock')) dusk(change(o,'transit-station-time',4.4),'#ffd971',11,92);
  for (const x of [118,144,168]) dusk(put('glow-fringe',x,64,2),'#ffbc5f',10,80);
  dusk(put('city-slums-fire',108,112,3.8),'#ff9142',11,103);
  dusk(put('glow-cookpot',132,108,3.4),'#ff9b50',12,93);
  dusk(named('West College'),'#be94ff',15,84);
  dusk(named('The Watchtowers'),'#ffd596',14,84);
  for(const name of ['East Rookery','Chalk House','East Rooms','The Cellar','The Rag Shop'])
    named(name).wear='worn';
}

export const gardenStreets = { graindonedain, purlpurn, ahenia, lilium, vernie };
