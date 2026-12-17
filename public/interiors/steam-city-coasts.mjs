import { town, regular, north, jetty, sides } from './steam-city-drawing.mjs';

export function granda(options) {
  const a=town(options,144,116,'grass','The resort and the caldera');
  const {oval,put,lot,line,light}=a;
  // Mainland roads skirt the foot of the volcano. Only the southern
  // shoreline opens to the sea, with the pier just below the sandbar.
  const shore=[[0,70],[17,77],[29,78],[47,83],[71,82],[89,85],[115,78],[130,72],[144,74]];
  for (const [style,dy] of [['beach',0],['water',22],['deepwater',29]])
    a.poly(style,[...shore.map(([x,y])=>[x,y+dy]),[144,116],[0,116]]).blend=.7;
  a.poly('shale',[[18,0],[117,0],[104,18],[111,31],[98,49],[78,57],[53,55],[38,35],[39,17]]);
  a.poly('ashland',[[39,0],[96,0],[106,25],[97,43],[81,58],[56,55],[42,44],[39,29],[46,12]]);
  line('trail',5,[0,62],[17,62],[34,65],[70,68],[114,64],[127,57],[144,57]);
  line('trail',5,[14,0],[14,20],[23,28],[11,52],[14,62]);
  for(const [style,r] of [['ashland',31],['lava',24],['night',20]])
    a.poly(style,regular(72,35,r,12,15,r*.84));
  lot('court-of-noon','keep',72,34,29,'Crater Castle',0,3,'night');
  a.walk([72,49],[72,64],6,'flagstone',15,'Caldera bridge');
  for(const d of sides) {
    line('trail',4,[72,69],[72+d*36,68],[72+d*39,53]);
    for (const [x,y] of [[17,15],[24,22],[27,38],[23,48]]) put('boulder',72+d*x,y,25*d,2.1);
    for (const x of [32,43,54]) put('palm',72+d*x,61-2*d,0,3.8);
    put('pavilion',72+d*46,76,0,2.1);
    for (const y of [83,90]) put('hammock',72+38*d,y,d*20,2.1);
    for(const x of [10,23,33]) {
      const y=x===33?94:99;
      put('parasol',72+d*x,y,0,2.2);
      put('chaise',72+d*(x+4),y,75,1.5);
      light(72+d*x,y-4,1.45);
    }
  }
  oval('beach',72,94,34,11).name='Parasol Beach';
  line('boardwalk',5,[72,66],[72,104]);
  jetty(a,72,99,114,'The resort pier');
  lot('hearthspring-baths','white',31,46,19,'The Steam Baths',0,13,'boardwalk');
  lot('seven-palms','clay',114,44,18,'The Palms Hotel',0,15,'boardwalk');
  lot('neroli-and-rain','pine',50,78,13,'The Spring Spa',north,6,'trail');
  lot('gulls-share','tavern',94,78,15,'Caldera Bar',north,6,'trail');
  a.square(72,69,8,'sandstone','lotus-font','The Pearl Fountain',1.8);
  a.grove(55,['grass','meadow','beach'],['palm','shrub','flowers','palm'],1.6,3);
  return a.plan;
}

export function akhmedella(options) {
  const a=town(options,166,164,'scrub','The valley and the palace terraces');
  const {put,rect,poly,light,line,row,lot}=a;
  // The brass lift stands at the head of the valley. The long switchback
  // on either side is the old route between the market and the high court.
  for(const s of sides) {
    const side=s<0?0:166;
    for(const [style,w] of [['gravel',31],['shale',24],['ashland',17]])
      poly(style,[[side,59],[side-s*w,67],[side-s*(w-10),112],[side-s*w,164],[side,164]]);
  }
  rect('dune',83,117,112,94);
  rect('gravel',83,41,166,82);
  for(const [style,h] of [['shale',76],['sandstone',70],['marble',64],['sandstone',59]])
    rect(style,83,h/2,166,h);
  Object.assign(rect('marble',83,31,53,62),{structure:'platform',elevation:5,walkable:true});
  for (const d of sides) {
    line('oldroad',4,[83+d*46,45],[83+d*46,57],[83+d*68,72],[83+d*40,89],[83+d*40,106]);
    line('brickroad',6,[83+d*78,45],[83,45]);
    for(const x of [31,48,66]) {
      put('foundry-wheel',83+d*x,62,0,2.3);
      put('clock-train',83+d*x,70,0,2.3);
    }
    for(const x of [27,38,53,65]) {
      put('palm',83+d*x,49,0,2.8);
      light(83+d*x,41,1.7);
    }
    for(const y of [12,25,38,51]) {
      put('column',83+23*d,y,0,3.6);
      put('sun-crystal',83+23*d,y,0,1.1);
    }
    a.walk([83+d*17,56],[83+d*17,90],5,'brickroad',5,'The old stair');
  }
  lot('opal-palace','gold',83,24,43,'Palace of Gold',0,15,'marble');
  row(24,45,'sandstone',[
    [16,20,'eight-vaults','clock','Office of Coin'],[42,21,'gilded-wren','dome','The Goldsmiths’ Guild'],
    [124,21,'starwell-observatory','white','The Astronomer’s Hall'],[150,22,'blue-hammam','dome','The Blue Baths'],
  ]);
  line('sandstone',9,[83,43],[83,97]);
  rect('night',83,71,22,32);
  rect('walnut',83,71,18,30);
  for(const d of sides) {
    rect('marble',83+d*7,71,.7,30);
    for(const y of [59,83]) put('foundry-wheel',83+d*7,y,0,2.1);
  }
  const lift=put('platform',83,71,0,4.2);
  Object.assign(lift,{name:'The Brass Lift',structure:'stairs',walkable:true});
  put('clock-train',83,71,0,2.25);
  line('track',6,[83,85],[83,164]);
  for(const y of [98,132]) line('dirt',6,[22,y],[144,y]);
  a.market(49,92,['cloth','bread','basket','spices']);
  a.market(116,92,['cloth','fruit','fish-stall','herbs'],north);
  row(114,98,'dirt',[
    [35,14,'half-loaf','thatch','Mudbrick Row'],[52,13,'last-penny','pine','A Copper Cup'],
    [69,12,'thimblewick-candle-kiosk','thatch','Tallow House'],[97,12,'penny-lock-and-key','forge','Brass Scraps'],
    [114,13,'crooked-cabinet','clay','Rag Market'],[131,14,'cinderbell','forge','Tinker’s Yard'],
  ]);
  row(148,132,'dirt',[
    [41,16,'briarbell-cottage','thatch','Claystep Cottage'],[63,15,'spindle-and-hem','pine','Mending Room'],
    [103,15,'milkstone-cheesemonger','thatch','The Valley Dairy'],[125,15,'whistlewood-hut','thatch','Hillside Home'],
  ]);
  a.square(83,132,9,'dirt','well','The Common Well',2.4);
  a.grove(95,['scrub','gravel','shale','ashland'],['boulder','cactus','rubble'],1.5,2.9);
  a.grove(42,['dune'],['sack','barrel','crate','woodpile'],1.1,1.9);
  return a.plan;
}

export function holy(options) {
  const a=town(options,238,116,'sandstone','White Clay Quay');
  const {put,rect,light,row,lot,walk}=a;
  for(const y of [25,58,91]) rect('marble',119,y,238,6);
  for(const x of [27,74,164,211]) rect('marble',x,58,6,116);
  for (const [style,w] of [['flagstone',17],['water',13],['deepwater',8]]) {
    for(const y of [35,81]) rect(style,119,y,238,w).name=y===35?'The Long Canal':'The Processional Canal';
    for(const x of [50,188]) rect(style,x,58,w,116);
  }
  for(const x of [27,74,164,211]) for(const y of [35,81])
    walk([x,y-9],[x,y+9],5.5,'marble',5,'Pilgrim bridge');
  for(const x of [50,188]) {
    for(const y of [25,58,91]) walk([x-9,y],[x+9,y],5,'marble',5,'Quay steps');
    for(const y of [11,45,71,105]) put('rowboat',x,y,4,1.9);
  }
  for(const y of [35,81]) for (const x of [11,40,59,86,151,179,199,227])
    put('rowboat',x,y,90+(x%2?7:-7),2.1);
  row(12,25,'marble',[
    [14,18,'swans-court','white','Guest House'],[36,14,'quickpost','white','Quay Post'],
    [64,15,'gilt-lyre','white','Singers’ Hall'],[84,18,'seven-seals','white','Tithe Hall'],
    [154,18,'yarrow-cloister','white','The Quiet House'],[174,15,'hearthspring-baths','white','Pilgrims’ Baths'],
    [202,14,'tide-and-quill','white','Canal Maps'],[224,18,'milepost-mercantile','white','White Clay Quay'],
  ]);
  row(104,91,'marble',[
    [14,18,'willow-cloister','white','South Cloister'],[36,14,'thimblewick-candle-kiosk','white','Chapel Candles'],
    [64,15,'leadline-lodge','white','Boatmen’s Lodge'],[84,18,'last-ascent','white','Wayfarer’s Shrine'],
    [154,18,'hearth-hospital','white','House of Mercy'],[174,15,'tallow-rope-and-sail','white','Rope Walk'],
    [202,14,'neroli-and-rain','white','The Incense Shop'],[224,18,'orange-blossom-court','white','The Orange Court'],
  ]);
  rect('marble',119,58,46,114);
  rect('sandstone',119,58,41,112);
  for(const s of sides) {
    const x=119+s*19;
    for(let i=0;i<10;i++) {
      const y=8+11*i;
      put('column',x,y,0,2.6);
      light(x,y,1.6);
    }
    for(const y of [35,81]) {
      put('sluice-wheel',119+s*25,y,0,2.35);
      for (const d of sides) put('palm',119+s*26,y+9*d,0,2.1);
    }
    for(const d of sides) {
      const x=119+s*(d===1?98:47);
      a.square(x,58,13,'marble',d<0?'lotus-font':'fountain',d<0?'The Washing Steps':'The Pilgrims’ Fountain',2.55);
      for (const k of sides) {
        put('palm',x+k*12,48,0,3);
        put('palm',x+k*12,68,0,3);
      }
    }
  }
  lot('twelve-lights','white',119,27,34,'Cathedral of the Sun',0,15,'marble');
  a.oval('marble',119,71,16);
  a.oval('dune',119,71,14);
  a.ring('brazier',119,71,12.4,12,1.9,15);
  put('lantern',119,71,0,3.8);
  put('sun-crystal',119,71,0,5.1).name='The floating sun crystal';
  for (const d of sides) {
    put('sun-banner',119+d*8,49,0,2.4);
    for (const y of [92,99,106]) put('pew',119+d*8,y,0,2.9);
  }
  return a.plan;
}

export function zenopolitan(options) {
  const a=town(options,176,132,'deepwater','The banyan shore');
  const {put,rect,line,lot,row}=a;
  for(const [material,h] of [['water',112],['beach',101],['grass',77],['pine',32]])
    a.poly(material,[[0,0],[176,0],[176,h-5],[156,h],[115,h-6],[90,h-1],[55,h-9],[30,h-3],[0,h-4]]);
  line('boardwalk',7,[0,76],[25,76],[68,70],[91,78],[139,70],[156,76],[176,76]);
  line('trail',5,[0,32],[176,32]);
  for(const x of [22,62,114,154]) {
    line('boardwalk',4.5,[x,32],[x,99]);
    jetty(a,x,93,127,'The Talking Docks');
    put('fish-rack',x+6,91,0,1.7);
    put('wet-net',x+6,95,0,1.8);
  }
  rect('boardwalk',88,94,162,5);
  // Two generous tide ramps and sand tracks mark the large beasts’ quay.
  for(const d of sides) {
    a.walk([88+12*d,94],[88+12*d,114],9,'boardwalk',5,'Tide ramp');
    put('trough',88+12*d,87,0,2);
    for(let i=0;i<5;i++) {
      const x=90+d*(6+i*3), y=86-i*3;
      a.oval('clay',x,y,1.1,.95).name='Beast tracks';
      for (let k=0;k<3;k++) a.oval('clay',x+k*.85-1,y-1.6+Math.abs(k-1)*.4,.38);
    }
  }
  row(51,32,'trail',[
    [12,15,'riverglass-fishmonger','thatch','Turtle Beach'],[42,20,'gulls-share','tavern','Tidehouse'],
    [134,20,'leadline-lodge','guild','The Dockmasters'],[164,15,'lantern-and-leash','thatch','Beast Tack'],
  ]);
  for(const d of sides) {
    const x=88+d*40;
    a.oval('needles',x,16,19,14);
    for(const s of sides) {
      put('tree',x+s*12,15,0,4.4);
      put('tree',x+s*6,9,0,4);
      put('hammock',x+s*12,22,0,2.2);
    }
    lot(d<0?'red-beam-hall':'yarrow-cloister','pine',x,18,16,d<0?'Banyan Grove':'The Root Lodge',0,8,'oak');
    put('pavilion',88+d*48,83,0,2.4);
    put('parasol',88+d*62,86,0,2.3);
    put('hammock',88+d*57,86,70,1.6);
  }
  a.oval('meadow',88,45,21,19);
  lot('willow-crown','dome',88,44,25,'The Tree Folk’s Moot',0,12,'trail');
  a.market(13,66,['fish-stall','fruit','spices','herbs','cloth','produce','silk-bolts']);
  a.market(124,64,['fruit','fish-stall','cloth','spices','herbs','produce','fish-stall']);
  a.grove(110,['grass','pine','needles','beach'],['palm','palm','tree','shrub','flowers'],1.8,3.4);
  return a.plan;
}
