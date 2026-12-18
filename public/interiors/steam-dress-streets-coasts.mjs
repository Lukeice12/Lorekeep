import { shine, dusk, beam, sides } from './steam-dress-streets-light.mjs';

function holy({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  // A white processional axis, from the choir through the sun court to
  // the basilica. Narrow lengths of gilt paving run down the island.
  for (const o of surfaces) {
    if (o.style === 'sandstone') o.style = o.layer === 'ground' ? 'travertine' : 'limestone';
    else if (o.style === 'dune') o.style = 'sunmosaic';
    else if (o.style === 'flagstone') o.style = 'shellbrick';
    else if (o.style === 'marble') {
      if (o.structure === 'bridge') o.style = 'azulejo';
      else if (o.x === 119 && o.h > 110 && o.w > 40) o.style = 'goldleaf';
      else if (o.outline) o.style = 'pavonazzo';
    }
  }
  roofs({'Cathedral of the Sun':'@basilica', 'Singers’ Hall':'roof-build-bell-tower',
    'Pilgrims’ Baths':'roof-build-bathhouse','South Cloister':'roof-build-sanctum',
    'Boatmen’s Lodge':'roof-build-canal','The Orange Court':'roof-build-tower-garden',
    'Canal Maps':'roof-build-canal','Quay Post':'roof-build-canal','Rope Walk':'roof-build-canal'});
  for (const roof of all('roof-build-canal')) roof.finish = 'marble';
  signs({'White Clay Quay':'general','The Incense Shop':'exotic','Canal Maps':'cartography',
    'Boatmen’s Lodge':'fishing','Singers’ Hall':'music','Chapel Candles':'@standard'}, 2.4);
  shine(named('Cathedral of the Sun'),'#fff1c1',25,115,{flicker:0});
  redress({pew:'city-religion-pew',bench:'culture-celestial-bench',
    palm:'wild-desert-dates',mosaic:'@roundel','sun-banner':'@standard'});
  for (const f of [...all('lotus-font'),...all('fountain')]) {
    const inner = f.asset === 'lotus-font';
    change(f,inner ? 'city-religion-font' : 'city-nobles-fountain',inner ? 9 : 11);
    dusk(f,'#77f1f0',14,86,{flicker:2});
  }
  for (const o of all('lantern')) {
    if (o.x === 119) change(o,'city-religion-mosaic',24);
    else if (o.x === 100 || o.x === 138) dusk(change(o,'@beacon',2.45),'#ffc54c',9,66);
    else if (o.w < 1) dusk(change(o,'glow-pearl',1.45),'#8fdfec',6,52);
    else dusk(change(o,'glow-crescent',2.15),'#ffe595',11,78);
  }
  shine(change(named('The floating sun crystal'),'glow-dawn',22),'#ffd15e',32,145,{bright:65,flicker:0});
  for (const o of all('brazier')) shine(change(o,'glow-votive',1.9),'#ffb835',5,60);
  for (const s of sides) {
    const x = 119 + s*15;
    items(['city-religion-incense',x,48,3.8],['city-religion-roses',x,100,4],
      ['city-nobles-parterre',119+s*9,7,13],['city-religion-lectern',x,109,4]);
    shine(put('@helios',119+s*9.5,8,4.2),'#ffd568',10,72,{flicker:0});
    dusk(put('glow-chapel',119+s*7,110,4),'#ffd171',15,85);
    // The light reflected from each sluice skims along its canal.
    for (const y of [35,81]) {
      const o = all('sluice-wheel').find(p => p.x === 119+s*25 && p.y === y);
      beam(o,'#ffce55',51,13,135).light.direction = s < 0 ? 180 : 0;
      o.motion = 'cogs';
    }
  }
  // Flower and fruit lighters, passenger barges and cargo tied up
  // beside the quay steps. Keep the four canal junctions open.
  for (const boat of all('rowboat')) {
    const {x,y} = boat;
    if (x === 50 || x === 188) {
      if (y === 11 || y === 105) change(boat,'transit-canoe',10,y === 11 ? 90 : -90);
      continue;
    }
    if ([11,86,151,227].includes(x)) {
      change(boat,'@canal',x===11||x===227 ? 14 : 10,y===35 ? 0 : 180);
      dusk(boat,'#ffbc5f',10,70);
    } else {
      put(y === 35 ? 'trade-florist-wares' : 'city-market-basket',x,y,2.25,boat.angle);
    }
  }
  for (const x of [38,199]) {
    const west = x < 119;
    items(['city-market-awning',x,48,6.7],['trade-florist-display',x,49.5,4.2],
      ['city-market-stall',x,68,6.7,180],['city-market-produce',x,66.6,4.6],
      ['city-harbour-bollards',x,43,5],['city-harbour-bollards',x,73,5]);
    for (const y of [51,65]) dusk(put('glow-pier',x + (west ? 3.8 : -3.8),y,2),'#ffa258',10,80);
  }
}

function granda({all,named,put,items,change,redress,roofs,pave,signs}) {
  pave({shale:'scree',ashland:'caldera',night:'hexbasalt',boardwalk:'teakdeck',sandstone:'seaglass'});
  roofs({'Crater Castle':'@crater','The Palms Hotel':'roof-build-vineyard',
    'The Steam Baths':'roof-build-bathhouse','The Spring Spa':'roof-build-greenhouse'});
  signs({'The Palms Hotel':'@standard','The Steam Baths':'@standard','Caldera Bar':'exotic'},2.7);
  redress({palm:'wild-beach-coconut',shrub:'wild-jungle-monstera',flowers:'wild-jungle-orchid',
    boulder:'wild-volcanic-basalt',mosaic:'@roundel',bench:'city-nobles-bench'});
  for (const o of all('lantern')) {
    const beach = o.y > 85;
    dusk(change(o,beach?'glow-reed':'glow-tide',1.9),beach?'#ffbf68':'#74e6f4',beach?8:11,72);
  }
  shine(named('Crater Castle'),'#ff7935',26,126,{flicker:21});
  shine(named('The Pearl Fountain'),'#85ffe6',13,86).motion = 'ripple';
  for (const d of sides) {
    // Match the hot springs on land to the volcanic vents up the rim.
    const x = 72+d*20;
    shine(put('glow-geyser',x,30,4.9),'#ff5e20',12,125);
    put('wild-volcanic-sparks',x+d*2,35,3.7);
    items(['wild-volcanic-obsidian',x+d*7,16,6,d*35],['wild-volcanic-scoria',x+d*10,26,6],
      ['wild-volcanic-sulfur',x+d*9,45,4.8],['wild-beach-surf',72+d*28,107,17, -d*5],
      ['@canopy',72+d*52,89,7],['wild-beach-shells',72+d*27,96,3.6]);
    dusk(put('@beacon',72+d*5.2,54,3.5),'#ffad51',10,95);
    dusk(put('glow-coral',72+d*46,76,3),'#79ffe0',12,89);
  }
  items(['@pool',30,6.8,11],['@pool',33,17,8],['wild-volcanic-pumice',39,9,5],
    ['home-towel-stand',24,14,3],['city-nightlife-divan',27,19,4.9,70],
    ['culture-beastfolk-screen',24,24,7,15],['city-nightlife-bar',108,11,10,90],
    ['home-punch',108,11,2],['@seat',113,9,3,90],['@seat',113,14,3,90],
    ['wild-jungle-kapok',125,10,10],['wild-jungle-kapok',135,34,8],
    ['wild-jungle-kapok',8,38,10],['wild-jungle-kapok',13,10,8],
    ['wild-beach-starfish',18,93,3],['transit-canoe',124,105,14,-8],['transit-skiff',19,105,11,15]);
  shine(put('glow-tide',29,13,2.6),'#6bffe1',15,95);
  dusk(put('glow-reed',108,18,2.8),'#ffb367',13,90);
}

function akhmedella({all,named,surfaces,put,items,change,redress,roofs,signs}) {
  for (const o of surfaces) {
    if (o.style === 'marble') o.style = o.structure ? 'pavonazzo' : 'goldleaf';
    if (o.style === 'sandstone') o.style = o.h === 59 ? 'travertine' : 'sunmosaic';
    if (o.style === 'brickroad') o.style = o.structure ? 'copperhex' : 'redsetts';
    if (o.style === 'walnut') o.style = 'copperpipe';
    if (o.style === 'ashland') o.style = 'rustmesa';
    if (o.style === 'track') o.style = 'dustroad';
  }
  roofs({'Palace of Gold':'@palace','The Astronomer’s Hall':'roof-build-alchemist',
    'The Blue Baths':'roof-build-bathhouse','Mudbrick Row':'@shack','A Copper Cup':'@shack',
    'Tinker’s Yard':'@shack','Hillside Home':'@shack','Claystep Cottage':'@shack'});
  signs({'The Goldsmiths’ Guild':'jeweller','Office of Coin':'@standard','The Blue Baths':'@standard',
    'Tinker’s Yard':'blacksmith','Mending Room':'tailor','Rag Market':'general'});
  dusk(named('Palace of Gold'),'#ffd97d',30,118,{flicker:0});
  redress({palm:'wild-desert-dates',mosaic:'culture-desert-rug',well:'city-residential-well',
    cactus:'wild-desert-saguaro',boulder:'wild-desert-sandstone',bench:'culture-desert-bench'});
  for (const o of all('market-stall')) {
    change(o,o.x > 83?'city-market-awning':'city-market-stall',6);
    o.wear='worn';
  }
  for (const o of all('lantern')) {
    if (o.y < 55) dusk(change(o,'glow-arc',2.6),'#71e6ff',12,90,{flicker:0});
    else if (o.y > 92) dusk(change(o,'glow-tin',1.7),'#f49b4d',7,70);
    else dusk(change(o,'@beacon',2.3),'#ffce57',9,78);
  }
  for (const o of all('sun-crystal')) dusk(o,'#ffe792',10,72,{flicker:0});
  // Water is pumped up the retaining wall in three pairs of risers.
  for (const o of all('foundry-wheel')) {
    if (o.x === 76 || o.x === 90) change(o,'transit-gears',4.2);
    else dusk(change(o,'transit-pump',5.9),'#88def3',11,63);
  }
  for (const o of all('clock-train')) {
    if (o.x === 83) shine(change(o,'transit-lift',9),'#ffc856',15,110,{flicker:0});
    else change(o,'transit-tank-vessel',8);
  }
  for (const s of sides) {
    for (const d of [31,48,66]) put('transit-twin-lines',83+s*d,66,2.8,90);
    for (const d of [15,42,69]) {
      const x = 83 + s*d;
      if (d !== 15) {
        put('city-nobles-parterre',x,6.6,12.5);
        dusk(put('city-nobles-fountain',x,6.6,5),'#a2edff',13,75);
      }
      else items(['city-nobles-parterre',x,49,10,90],['city-nobles-vase',x,50,3.8]);
    }
    items(['@standard',83+s*8,44,4],['transit-meter',83+s*8,65,3],
      ['transit-panel',83+s*8,77,3],['city-slums-lean-to',83+s*34,127,7],
      ['city-slums-patches',83+s*25,127,5],['city-residential-clothesline',83+s*43,103,8]);
  }
  items(['city-market-cloth',106,102,5],['city-market-basket',117,103,3],
    ['transit-market',129,94,10,10],['city-commerce-bales',137,99,4],
    ['transit-goods',33,101,8,5],['transit-royal-coach',24,44.5,10],
    ['transit-motor',136,44.5,8,180],['@roundel',83,49,9]);
  dusk(put('city-slums-fire',61,126,3.1),'#ff7335',10,100);
  dusk(put('glow-reed',106,95,2.6),'#ffa13e',10,76);
  dusk(put('glow-reed',65,95,2.6),'#ffa13e',10,76);
  dusk(named('The Common Well'),'#8adfd4',12,78);
}

function zenopolitan({all,named,put,items,change,redress,roofs,pave,signs}) {
  pave({pine:'fernbank',boardwalk:'bamboo',water:'coralbed',meadow:'orchardgrass',trail:'oysterpath'});
  roofs({'The Tree Folk’s Moot':'@palm','The Dockmasters':'roof-build-canal'});
  signs({'Turtle Beach':'fishmonger','The Dockmasters':'cartography','Beast Tack':'leatherworker'});
  for (const o of all('tree')) change(o,o.y < 22?'wild-jungle-fig':'wild-jungle-kapok');
  for (const o of all('palm')) change(o,o.y > 65?'wild-beach-fan':'wild-jungle-banana');
  redress({shrub:'wild-jungle-fern',flowers:'wild-jungle-bromeliad','rope-coil':'transit-rope',
    'wet-net':'city-harbour-net',crate:'transit-fish',barrel:'transit-bollard'});
  for (const o of all('market-stall')) change(o,o.x<88?'city-market-tent':'city-market-awning',6.1);
  for (const o of all('lantern')) {
    if (o.y > 90) dusk(change(o,'glow-pier',1.85),'#7addfc',8,65);
    else dusk(change(o,'glow-reed',2.45),'#ffce79',12,84);
  }
  dusk(named('The Tree Folk’s Moot'),'#b0f3ae',19,82,{flicker:4});
  for (const d of sides) {
    const x = 88+48*d;
    items(['culture-beastfolk-table',x,83,7],['home-bananas',x-1.6,83,2.6],
      ['home-oysters',x+1.6,83,2.6],['culture-beastfolk-bench',x,86,5.6],
      ['@standard',88+d*8,57.5,3.5],['wild-beach-conch',88+d*30,79,4],
      ['@shark',88+d*47,106,16,d<0?-8:175],
      ['city-harbour-traps',88+d*44,90,4.5],['city-harbour-catch',88+d*38,90,4.5],
      ['city-harbour-flag',88+d*71,100,4.7],['wild-underwater-reef',88+d*80,110,12],
      ['wild-underwater-stag-coral',88+d*83,114,4],['wild-underwater-cowries',88+d*81,103,4]);
    dusk(put('transit-trawler',88+d*47,120,21,d*9),'#66cdec',13,76);
    dusk(put('glow-nest',88+d*40,6,3.4),'#c9ff88',14,84);
    dusk(put('glow-reed',88+d*45,70,2.4),'#ffbf6c',13,82);
    dusk(put('glow-fish',x,79,5),'#ffb155',11,78);
    dusk(put('@beacon',88+d*20,47,4),'#99ffba',15,84);
    shine(put('@reef',88+d*79,119,10),'#4ffcd0',16,103,{flicker:3});
    shine(put('glow-coral',88+d*12,118,4),'#67caff',10,80);
    for (const dx of [26,66]) dusk(put('glow-fish',88+d*dx,72,5),'#ffbb6e',12,80);
  }
  items(['@roundel',88,62,7.5],['wild-beach-tidepool',88,103,9],['wild-underwater-current',88,121,13,90]);
  shine(put('@reef',88,112,6.8),'#62fbd0',12,90);
}

export const coastStreets = { 'holy-city':holy, granda, akhmedella, zenopolitan };
