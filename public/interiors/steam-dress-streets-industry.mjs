import { shine, dusk, beam, sides } from './steam-dress-streets-light.mjs';

function kana({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.name==='Aerodrome') o.style='yardsteel';
    else if (o.style==='ashland') o.style=o.y<40?'coalfield':'diamondplate';
    else if (o.style==='brickroad' && o.structure) o.style='riveted';
    else if (o.style==='brickroad' && o.w>35) o.style='redsetts';
    else if (o.style==='night' && o.h>5) o.style='blackpavers';
    else if (o.style==='flagstone' && o.y<140 && o.w>100) o.style='granite';
    else if (o.style==='boardwalk') o.style=o.y>200?'teakdeck':'canalgrate';
    else if (o.style==='marble' && o.h>25 && o.w>15) o.style='windrose';
  }
  roofs({'The Rime Pocket':'roof-build-winter','North Pump House':'roof-build-steamhall',
    'Cable Loft':'roof-build-canal','The High Library':'roof-build-guild','Cloud Baths':'roof-build-bathhouse',
    'Glass Perfumes':'roof-build-greenhouse','West Fish Hall':'roof-build-canal','Freight Office':'roof-build-sawmill',
    'The Wind Register':'roof-build-alchemist','The Central Boiler House':'roof-build-steamhall',
    'Blue Fire Works':'roof-build-sawmill','West Signal Box':'roof-build-signal-post',
    'The Air Mail':'roof-build-guild','Aeroplane Works':'roof-build-steamhall','Flight Charts':'roof-build-tollhouse',
    'Steam Hospital':'roof-build-imperial','The Model Shop':'roof-build-windmill','Steam Buns':'roof-build-hayloft'});
  signs({'Northern tower gatehouse':'@standard','The High Library':'books','Lift Market':'general',
    'Glass Perfumes':'alchemy','West Fish Hall':'fishmonger','The Central Boiler House':'@standard',
    'Watchmakers’ College':'jeweller','Copperleaf':'potions','The Air Mail':'@standard',
    'Flight Charts':'cartography','Flying Togs':'outfitter','Steam Buns':'bakery'});
  redress({'snow-fir':'wild-snow-spruce',bench:'culture-steampunk-bench',luggage:'transit-parcel',
    forge:'city-industrial-forge','market-stall':'city-commerce-awning'});
  // A stranded glacier engine opposite the entrance to the tower.
  named('The Rime Pocket').wear='frozen';
  items(['wild-glacier-needles',6,24,7,-24],['wild-glacier-chips',10,29,6],
    ['wild-glacier-seracs',32,17,6.8,30],['wild-glacier-ridges',24,6,6]);
  shine(put('@frozen-engine',8.4,29.5,6.2,15),'#91eaff',16,100,{flicker:2});
  for (const d of sides) {
    const x=68+d*14.5;
    shine(put('@sky-lift',x,60,11),'#63ecff',14,99,{flicker:0});
    items(['transit-hydraulic',x,51,5.6],['transit-gears',x,69,6.2],['transit-twin-lines',x,75,5,90]);
  }
  // The launchers in the high city are electric. Steam and brass dominate
  // the lower avenues. Each runway has separate green and amber end lights.
  for (const o of all('lantern')) {
    if (o.y>300 && o.x>106 && o.x<150)
      dusk(change(o,'glow-arc',1.7),o.y<310?'#76ffab':o.y>330?'#ff8b3b':'#9edcff',8,99,{flicker:0});
    else if (o.y<140 && o.x>100) dusk(change(o,'@beacon',2.4),'#81def6',13,86);
    else if (o.y>220 && o.y<265) dusk(change(o,'glow-foundry',2),'#ffd57f',11,81);
    else dusk(change(o,'glow-gas',2.1),'#ffbc63',12,80);
  }
  for (const o of all('brazier')) {
    const blue=o.y<100;
    dusk(change(o,blue?'glow-arc':'glow-iron',2.8),blue?'#6acbff':'#ff793d',9,89);
  }
  for (const o of all('covered-wagon')) {
    const avenue = o.y<140;
    change(o,avenue ? (o.y===63?'transit-steam-car':'transit-motor') :
      (o.y>260?'transit-goods':'transit-stagecoach'),avenue?7.4:6.4,o.angle+90);
    if (avenue) beam(o,'#fff0ae',11,55,78);
  }
  for (const o of all('foundry-wheel')) {
    if (o.y===99) change(o,'transit-capstan',4.3);
    else change(o,'transit-boiler',6.3);
  }
  items(['transit-crane',58,77,8],['transit-iron-box',48,104,4],['transit-fish',5,104,4.2],
    ['transit-nets',11,104,5],['transit-ore',30,104,5],['transit-pump',82,91,7],
    ['transit-coil',90,91,5],['transit-burst-pipe',76,91,4],['transit-pipe',71.8,91,4],
    ['transit-track-end',100,137,5,90],['transit-semaphore',95,72,3.8],
    ['transit-saloon',100,30,13,90],['transit-coach',100,17,13,90],
    ['city-entertainment-tickets',157,37,5.5],['city-academia-telescope',199,40,4.8],
    ['city-financial-exchange',178,50,5.4],['city-commerce-booth',235,84,7]);
  for (const x of [117,149,181,220,242]) put('transit-station-canopy',x,121,13);
  // The passenger line runs east. The freight engines face west.
  for (const o of all('mine-cart')) {
    const high=o.y<140;
    change(o,high?'transit-tender':o.y===232?'transit-coach':'transit-boxcar',high?5.8:5);
    o.h=high?2.85:2.6;
  }
  for (const o of all('locomotive')) {
    o.motion='steam';
    beam(o,'#ffe292',24,39);
  }
  for (const x of [31,76,180,225]) {
    const west=x<128;
    items(['transit-station-canopy',x,239,17],['transit-semaphore',x+(west?15:-15),251,3.9],
      ['transit-points',x-(west?15:-15),251,4.7]);
    dusk(put('@beacon',x,251,2.7),'#fff6b8',15,90);
  }
  for (const clock of all('station-clock')) {
    clock.motion='clock';
    dusk(clock,'#7fdaff',clock.y<140?10:14,68,{flicker:0});
  }
  dusk(named('Grand Terminus'),'#ffe08e',24,99,{flicker:0});
  for (const d of sides) {
    const x=128+d*19;
    items(['transit-windsock',x,275,5,d<0?180:0],['transit-fuel',x,284,5.4],
      ['transit-turbine',x,293,6.8],['transit-panel',x,298,3.8],
      ['city-industrial-chimney',128+d*25,155,6],['transit-tank-vessel',128+d*25,166,7,90],
      ['transit-dynamo',128+d*25,174,6],['transit-twin-lines',128+d*20,161,4],
      ['transit-pipe-tee',128+d*20,165,4],['transit-twin-lines',128+d*20,169,4,90]);
    beam(put('glow-search',128+d*10.4,298.5,4,90),'#bcf5ff',44,25,114);
  }
  change(all('brass-plane').find(o=>o.x<128 && o.y<320),'@ornithopter',16);
  dusk(named('Northern tower gatehouse'),'#7cbaff',24,91);
  dusk(named('Aeroplane Works'),'#8ad6ff',18,85);
}

function ironworks({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.layer==='ground') o.style='coalfield';
    if (o.style==='oldroad') o.style='milestone';
    if (o.style==='brickroad') o.style='cinderfield';
    if (o.style==='boardwalk') o.style='yardsteel';
    if (o.style==='night' && o.h>20) o.style='diamondplate';
  }
  roofs({'The Open Forges':'roof-build-steamhall','Rim and Spoke':'roof-build-sawmill',
    'Iron Quay':'roof-build-canal','Wire Rope Works':'roof-build-steamhall','The Workers’ Lodge':'roof-build-guild',
    'West Pay Office':'roof-build-tollhouse','East Pay Office':'roof-build-tollhouse'});
  signs({'The Open Forges':'blacksmith','Ironmasters’ Hall':'@standard','Chain Yard':'armourer',
    'Foundry Row':'weaponsmith','Shipbrokers':'general','Iron Quay':'@standard'});
  redress({workbench:'city-industrial-workbench',bellows:'city-industrial-toolbox',crate:'transit-iron-box',
    barrel:'transit-barrel','rope-coil':'transit-rope','market-stall':'city-market-awning'});
  for (const o of all('lantern')) {
    const quay=o.y>124;
    dusk(change(o,quay?'glow-pier':'glow-foundry',quay?1.8:2.5),quay?'#87c6ee':'#ffcb71',quay?8:12,84);
  }
  for (const o of all('forge')) {
    const outer=o.x<40||o.x>172;
    shine(change(o,outer?'city-industrial-foundry':'@works',7.9),'#ff782d',15,120,{flicker:26});
  }
  for (const o of all('foundry-wheel')) {
    if (o.y===126) change(o,'transit-capstan',4.5);
    else if (o.x<40 || o.x>172) change(o,'transit-mould',4.7);
    else change(o,'transit-gears',4.7);
  }
  for (const o of all('sluice-wheel')) change(o,'transit-hydraulic',8);
  for (const o of all('mine-cart')) {
    change(o,o.angle?'transit-boxcar':'transit-freight-car',4.95);
    o.h=2.65;
  }
  for (const o of all('locomotive')) {
    o.motion='steam';
    beam(o,'#ffecac',27,38,103);
  }
  // Coal goes in at the outer furnaces, hot ingots leave the inner bays.
  for (const s of sides) {
    const x=106+s*70;
    for (const y of [55,63,71]) put(y===55?'transit-chimney':y===63?'transit-pipe':'transit-loaded-belt',x,y,5.8,90);
    items(['city-industrial-coal',x,80,7],['city-industrial-slag',106+s*88,83,5.5],
      ['transit-press',106+s*30,74,7],['transit-crucible',106+s*22,64,5.2],
      ['transit-conveyor',106+s*15,64,7.2,s<0?0:180],['transit-points',106+s*22,83,4.8],
      ['transit-semaphore',106+s*34,34,4],['transit-semaphore',106+s*34,93,4,180],
      ['@standard',106+s*10,66,4],['transit-ore',106+s*10,76,5.5],
      ['transit-freight-platform',106+s*4.3,111,9,90],['transit-iron-box',106+s*4.3,110,2.5]);
    for(const y of [39,88]) put('transit-track-switch',106+s*34,y,7,s>0?180:0).h=5;
    dusk(put('@beacon',106+s*13,45,3.8),'#ff6436',11,95);
    dusk(put('glow-foundry',106+s*11,85,3.5),'#ffb74c',13,85);
  }
  dusk(put('@turntable',106,63.5,14,49),'#ffb54d',18,96);
  for (const [i,x] of [15,60,106,152,197].entries()) {
    const d=i===4||i%2===1?-1:1;
    items(['city-harbour-dock',x+9*d,132.5,13],['transit-crane',x+7*d,132.5,8.5,d<0?180:0],
      ['transit-ore',x+15*d,128,5.5],
      ['city-harbour-bollards',x-6*d,130,4.3]);
    beam(put('glow-beacon',x+13*d,134,3.4,90-d*20),'#a4deff',26,44,90);
  }
  for (const [i,x] of [37,83,129,175].entries()) {
    const o=put(i%2?'transit-freighter':'transit-barge',x,149,22,i%2?10:170);
    dusk(o,'#ffb75c',11,82);
  }
  dusk(named('The Open Forges'),'#fa682f',20,96);
}

function rain({all,named,put,items,change,redress,roofs,pave,signs}) {
  pave({pebbles:'canalgrate',boardwalk:'tramwood',oak:'teakdeck',oldroad:'corduroy'});
  roofs({'The Dripping Theatre':'roof-build-guild','Escapement Works':'roof-build-steamhall',
    'Oilskin Chandlers':'roof-build-hayloft','Umbrella Row':'roof-build-vineyard',
    'Cabmen’s Yard':'roof-build-sawmill','The Timber Exchange':'roof-build-guild',
    'The Post Clock':'roof-build-bell-tower','The Last Train':'roof-build-canal'});
  signs({'Oilskin Chandlers':'general','Umbrella Row':'tailor','Cabmen’s Yard':'@standard',
    'The Post Clock':'@standard','Old Keys':'antiques','Waxed Cloth Hall':'outfitter'});
  redress({mosaic:'@roundel',bench:'culture-steampunk-bench',reeds:'wild-swamp-rushes',
    shrub:'wild-swamp-cotton',pond:'@gutter'});
  for (const o of all('station-clock')) {
    if(o.name) shine(change(o,'@big-bell',16.5),'#ffe090',18,96,{flicker:0});
    else dusk(change(o,'transit-station-time',5.9),'#fbd78c',11,77,{flicker:0});
  }
  for (const o of all('parasol')) change(o,'@umbrella',5.3,o.y<70?-15:15);
  for (const o of all('covered-wagon')) {
    change(o,'transit-cab',8.4,o.y<70?180:0);
    beam(o,'#ffd991',10,46,74);
  }
  for (const o of all('lantern')) {
    const ring=Math.abs(o.x-86)<15;
    dusk(change(o,ring?'@beacon':'glow-gas',ring?2.45:1.9),'#ffc36d',ring?6:9,ring?58:86);
  }
  for (const o of all('bucket')) change(o,'city-residential-bucket',1.8);
  for (const o of all('rowboat')) {
    change(o,o.y<70?'transit-skiff':'transit-dinghy',10,o.y===47||o.y===91?109:79);
    dusk(o,'#85c4ff',11,69);
  }
  for (const y of [31,109]) for (const x of [25,146]) put('@gutter',x,y,5);
  for (const y of [14,48,93,125]) {
    // Tall chalk-blue spill from the rain collectors onto the water.
    const x=y<30||y===93?66:106;
    shine(put('city-sewer-channel',x,y,6,90),'#75b8ff',9,54,{flicker:4});
    put('city-sewer-leak',x+(x<86?3:-3),y,3.7);
  }
  items(['city-commerce-awning',31,59,8],['trade-tailor-display',31,60,6],
    ['city-commerce-awning',9,82,8,180],['trade-outfitter-display',9,81,6],
    ['transit-carriage',147,49,8.5,90],['city-industrial-toolbox',147,56,3.5],
    ['city-entertainment-tickets',6,25,4],['city-commerce-courier',162,102,4],
    ['transit-cab',116,109,9,180],['transit-cab',55,31,9]);
  for (const o of [named('Umbrella Row'),named('Cabmen’s Yard'),named('The Dripping Theatre'),
    named('The Timber Exchange'),named('Riverside Hotel'),named('The Last Train')]) o.motion='rain';
  for (const x of [27,145]) for (const y of [16,49,92,126]) dusk(put('glow-boulevard',x===145&&y===49?143:x,y,2.4),'#ffc36d',14,75);
  for (const x of [68,104]) dusk(put('glow-storm',x,70,2.7),'#75c6ed',12,89);
}

function blood({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.layer==='ground') o.style='graveearth';
    else if (o.style==='brickroad') o.style='blackpavers';
    else if (o.style==='night') o.style=o.structure==='bridge'?'ironmesh':'obsidian';
    else if (o.style==='gloom') o.style=o.structure?'onyxhall':'bloodtide';
  }
  roofs({'Darksteel Spires':'@iron','The Night Court':'roof-build-corner-keep',
    'The Iron Cells':'roof-build-crenel-tower','The Lockboxes':'roof-build-corner-keep',
    'Crooked Wheel':'roof-build-signal-post','The Old Morgue':'roof-build-sanctum'});
  signs({'Thieves’ Exchange':'smuggler','The Pawn Office':'pawn','Ruby Vault':'jeweller',
    'The Night Court':'@standard','The Veil':'@standard','The Black Chapel':'@standard'});
  redress({bones:'depth-bones',boulder:'wild-bloodlands-garnet',stump:'wild-bloodlands-arteries',
    rubble:'field-stone-debris'});
  for (const o of all('lantern')) {
    const iron=Math.abs(o.x-83)<50 && Math.abs(o.y-74)<40;
    dusk(change(o,iron?'@beacon':'glow-evil',iron?1.8:2.1),iron?'#ff3857':'#6bdaba',iron?8:10,78);
  }
  for (const o of all('brazier')) shine(change(o,'glow-serpent',3.3),'#ff5731',11,93);
  shine(named('Darksteel Spires'),'#ff274e',17,79,{flicker:6});
  for (const s of sides) for (const d of sides) {
    const x=83+s*13,y=74+d*25;
    shine(put('@sump',x,y,11),'#fb1b36',16,92,{flicker:9});
    const pier=put('transit-deck',83+s*33,74+d*10.4,18);
    pier.finish='iron'; pier.h=17;
    shine(put('@gargoyle',83+s*36,74+d*9,4.6,-s*45),'#ff456e',8,71,{flicker:0});
    const liftY=72+d*15;
    items(['city-harbour-dock',83+s*15,liftY,10],
      ['transit-lift',83+s*13,liftY,4.7],['transit-gears',83+s*17.4,liftY,3.5],
      ['wild-bloodlands-jasper',83+s*29,74+d*9,4.6]);
  }
  // Two fences share a raised landing, lit by the glow of their wares.
  items(['trade-smuggler-display',48,62,7.5],['trade-smuggler-wares',49,62,4],
    ['trade-jeweller-display',55.5,62,7.2],['trade-jeweller-wares',56,62,3.6],
    ['city-nightlife-pavilion',16,66,8],['city-nightlife-cards',16,66,4],
    ['city-nightlife-divan',148,65,6],['city-nightlife-sign',151,61,3.6],
    ['transit-hearse',24,116,11],['transit-prison',143,32,11,180],
    ['city-slums-dice',112,113,4.8],['city-financial-coffer',120,113,4],
    ['@roundel',83,93,6],['@standard',61,43,4],['@standard',105,43,4]);
  for (const x of [51,115]) for (const y of [15,132]) dusk(put('@beacon',x-14,y,3.2),'#e44876',14,84);
  dusk(put('glow-crypt',53,58.5,3.2),'#e485ff',13,83);
  dusk(put('glow-crypt',149,69,3.2),'#cf83ff',11,80);
}
export const industryStreets = { kana, dashnormantica:ironworks, 'city-of-rain':rain, 'city-of-blood':blood };
