import { floor } from './model.mjs';
import { drawing } from './reaches-drawing.mjs';
import { town, rail, jetty, regular, north, sides } from './steam-city-drawing.mjs';

function towerEntry(a) {
  const name='Northern tower gatehouse', level=floor(name), b=drawing(level);
  const x=a.plan.width/2, y=a.plan.height/2;
  b.room('Lift hall','night',x,y,22,26);
  b.door(x,y+13,0,3.8);
  b.put('court-carpet',x,y+4,0,1.8).h=17;
  b.put('clock-train',x,y+1,0,2.4);
  for(const d of sides) {
    const u=x+d*17;
    b.room(d<0?'Cable drums':'Ticket office','ash',u,y,12,16);
    b.door(x+d*11,y,90,2.5);
    b.window(u,y+8,0,3);
    b.window(x+d*23,y,90,3);
    for (const v of [-10,-4,4,10]) {
      b.put('column',x+d*7,y+v,0,1.7);
      b.put('lantern',x+d*7,y+v,0,2);
    }
    b.put('bench',x+d*9,y,90,1.8);
    b.put('foundry-wheel',x-17,y+d*4,0,2.2);
    b.put('chain',x-17,y+d*2,0,1.5);
    b.put('safe-deposit',x+17,y+d*6,0,1.4);
    b.put('stool',x+18,y+d*1.6);
  }
  b.put('writing-desk',x+16,y,90,1.35);
  b.put('letters',x+16,y-1);
  b.put('loose-keys',x+16,y+1);
  b.put('station-clock',x,y-12,0,.8);
  Object.assign(b.put('spiral-stairs',x,y-8,0,1.9),
    {name:'Climb the tower',steamLink:'sky-tower',structure:'stairs'});
  return {name,floors:[level]};
}

function northKana(a) {
  const {rect,put,poly,line,light,lot,row}=a;
  // The high city follows a stepped ridge. Its western end drops into an
  // old canal basin. A north-south steam tram separates it from the banks.
  poly('shale',[[0,0],[98,0],[98,140],[0,140]]);
  poly('ashland',[[0,0],[94,0],[94,45],[70,45],[64,39],[0,39]]);
  poly('night',[[105,0],[256,0],[256,75],[191,75],[184,69],[157,69],[157,75],[105,75]]);
  poly('flagstone',[[104,84],[230,84],[230,91],[256,91],[256,139],[104,139]]);
  for(const [style,inset] of [['ice',0],['snow',2]]) {
    const k=inset;
    poly(style,[[2+k,2+k],[29,2+k],[38-k,11],[38-k,28],[31,39-k],[13,39-k],[2+k,32]]).name='The Rime Pocket';
  }
  for(const [x,y] of [[8,13],[17,7],[29,10],[32,26],[14,33]]) put('snow-fir',x,y,0,1.55);
  put('ice-prism',28,32,0,1.9);
  lot('frostlintel','frost',20,21,15,'The Rime Pocket',0,19,'flagstone');
  line('flagstone',10,[68,23],[68,80],[85,101],[85,137]);
  rect('brickroad',128,45,256,6);
  rect('brickroad',180,80,152,7);
  rect('brickroad',128,135,256,7);
  for(const x of [134,167,210]) line('brickroad',5,[x,0],[x,135]);
  for(const [style,k] of [['brickroad',0],['night',2]])
    poly(style,[[42+k,2+k],[90-k,2+k],[95-k,10],[95-k,40-k],[49,40-k],[42+k,33]]);
  const inside=towerEntry(a);
  lot('kana-tower','darksteel',68,21,41,inside.name,0,8,'night',inside).note=
    'The spiral stair at the far end of the gatehouse ascends to the dungeon.';
  for(const s of sides) for(const y of [40,51,62,73]) {
    put('column',68+8*s,y,0,2.1);
    put('brazier',68+8*s,y,0,1.7);
  }
  // Large frontages, stepped terraces and service lanes between tower blocks.
  row(23,45,'flagstone',[
    [118,24,'ninth-orbit','clock','The Ninth Storey'],[151,26,'last-encore','darksteel','Night Opera'],
    [188,34,'meridian-society','clock','The Meridian Building'],[222,18,'dogear-and-daughter','guild','The High Library'],
    [243,18,'oriole-strings','darksteel','Silver Wire Tower'],
  ]);
  row(62,45,'flagstone',[
    [119,22,'blue-hammam','darksteel','Cloud Baths'],[151,21,'madder-house','guild','The Red Atelier'],
    [188,24,'ledgerhall-bank','clock','The Steam Exchange'],[228,27,'tideward-hall','darksteel','The Directorate'],
  ]);
  row(106,80,'brickroad',[
    [119,21,'gilded-wren','slate','Watch Spring House'],[150,27,'hearth-hospital','clock','High Ward Hospital'],
    [188,31,'brass-game','darksteel','The Midnight Casino'],[222,19,'milepost-mercantile','clock','Lift Market'],
    [243,17,'neroli-and-rain','clay','Glass Perfumes'],
  ]);
  for(const x of [134,167,210]) {
    for(const y of [8,36,55,72,92,120]) light(x,y,1.9);
    put('covered-wagon',x,63,0,1.8);
    put('covered-wagon',x,106,180,1.8);
  }
  for(const x of [117,149,181,220,242]) {
    put('station-clock',x,126,0,1.65);
    for(const d of sides) put('bench',x+d*5,126,0,1.8);
  }
  rail(a,[100,0],[100,140],'The High Line');
  put('locomotive',100,64,90,1.7);
  for(const y of [40,46,52]) put('mine-cart',100,y,90,2);
  a.walk([95,45],[105,45],6,'brickroad',10,'Lift exchange');
  a.walk([95,80],[105,80],6,'brickroad',10,'The High Line crossing');
  // An L-shaped freight basin cuts between the tower and the ironworks.
  row(63,45,'brickroad',[
    [13,17,'tallow-rope-and-sail','slate','Cable Loft'],[37,21,'third-lock','forge','North Pump House'],
  ]);
  for (const [style,w] of [['boardwalk',25],['water',17],['deepwater',12]]) {
    line(style,w,[0,88],[34,88],[65,88],[65,106],[65,120]);
    rect(style,65,118,w,16);
  }
  for(const x of [9,35,52]) put('rowboat',x,88,84,1.9);
  put('rowboat',65,113,0,2.2);
  a.walk([22,75],[22,101],6,'boardwalk',5,'Canal bridge');
  a.walk([53,103],[77,103],6,'boardwalk',5,'Warehouse bridge');
  row(116,135,'oldroad',[
    [14,19,'riverglass-fishmonger','pine','West Fish Hall'],[39,21,'herring-den','forge','Freight Office'],
    [86,13,'last-penny','tavern','The Coal Scuttle'],
  ]);
  for(const x of [7,15,32,40,48]) {
    put('crate',x,77,0,2.15);
    put('barrel',x+2.6,77,0,1.9);
    put('foundry-wheel',x,99,0,1.75);
  }
}

export function kana(options) {
  const ridgeHeight=140;
  const a=town(options,256,ridgeHeight+206,'cobble','Grand Terminus and the northern tower');
  const {plan,rect,put,line,light,lot,row,market}=a;
  northKana(a);
  // Build the old city in its own coordinates. Translate only these street
  // objects, leaving each interior centred on the full map's canvas.
  const beltStart=a.street.objects.length;
  for(const x of [51,100,156,205]) line('flagstone',5,[x,0],[x,206]);
  for(const y of [45,82,125,158,185]) line('brickroad',6,[0,y],[256,y]);
  line('flagstone',12,[128,20],[128,108]);
  rect('night',128,21,47,38);
  rect('brickroad',128,21,43,34);
  lot('soot-and-spoke-smithy','forge',128,19,31,'The Central Boiler House',0,13,'brickroad');
  for (const d of sides) {
    put('foundry-wheel',128+17*d,34,0,2.4);
    put('forge',128+17*d,7,0,2.2);
  }
  for(const s of sides) {
    for(const y of [39,49,59,69,79]) {
      put('column',128+9*s,y,0,2.5);
      put('brazier',128+9*s,y,0,1.8);
    }
    for(const x of [7,44,55,96]) for(const y of [40,77,130,162,188])
      light(128+s*(x+14),y,1.75);
    for(const y of [51,71,112,133,173,196])
      put('covered-wagon',128+s*(y%2?77:28),y,s*90+90,1.5);
  }
  row(23,45,'flagstone',[
    [14,19,'starwell-observatory','clock','The Wind Register'],[37,20,'ink-court','guild','High Court of Air'],
    [65,18,'blue-fire','forge','Blue Fire Works'],[87,17,'salt-rivet','forge','Rivet Yard'],
    [168,19,'seven-seals','clock','The Copper Exchange'],[191,20,'red-slate','slate','Watchmakers’ College'],
    [220,21,'ledgerhall-bank','clock','The Sovereign Bank'],[242,18,'foxglove-club','tavern','The Silk Hat'],
  ]);
  row(63,45,'brickroad',[
    [14,19,'tideward-hall','clock','West Signal Box'],[37,20,'coalheart','forge','North Works'],
    [66,21,'mothlight-theatre','guild','Electric Theatre'],[88,18,'black-grape-vintners','slate','Bottled Cloud'],
    [168,20,'asterglass','clock','The Gilt Needle'],[191,19,'blue-poppy-apothecary','clay','Copperleaf'],
    [220,22,'cloud-academy','clock','College of Engines'],[242,17,'facets-of-amber','guild','The Glassmakers'],
  ]);
  // Twin lines cross the entire city. A station concourse separates them.
  rect('shale',128,104,256,36);
  rail(a,[0,92],[256,92],'Northern express line');
  rail(a,[0,116],[256,116],'Aerial freight line');
  for (const [x,y,angle] of [[39,92,0],[190,92,0],[73,116,180],[225,116,180]]) {
    put('locomotive',x,y,angle,1.54);
    for(let i=1;i<=3;i++) put('mine-cart',x+(angle?1:-1)*(6+i*5),y,angle,1.95);
  }
  for(const x of [31,76,180,225]) {
    rect('boardwalk',x,104,38,12);
    for(const d of sides) {
      light(x+d*16,100,2);
      put('bench',x+d*9,108,0,2);
      put('luggage',x+d*5,108,0,1.5);
    }
    put('station-clock',x,103,0,1.95);
  }
  for (const x of [51,100,156,205]) a.walk([x,84],[x,124],6,'brickroad',10,'Footbridge');
  rect('night',128,104,42,38);
  rect('marble',128,104,39,35);
  lot('palace-of-bells','clock',128,102,35,'Grand Terminus',0,8,'marble');
  for(const d of sides) market(128+d*22,65-d*9.45,['bread','cloth','spices','fruit'],d*90);
  // Both sides of the aerodrome face their own streets.
  row(142,125,'brickroad',[
    [15,21,'gilt-lyre','clock','The Signal Opera'],[37,17,'clover-kettle','tavern','Chimney Inn'],
    [65,20,'quickpost','guild','The Air Mail'],[87,17,'brass-orbit','forge','Propeller House'],
    [168,18,'meridian-society','clock','Survey Office'],[191,21,'eight-vaults','clock','Exchange Tower'],
    [219,20,'swans-court','tavern','The First Class Hotel'],[242,18,'gilded-wren','slate','Pressure Glass'],
  ]);
  row(171,158,'brickroad',[
    [15,18,'orchard-bell-infirmary','guild','Steam Hospital'],[36,18,'needle-alley','slate','Blue Button'],
    [64,17,'jackdaw-toyworks','clock','The Model Shop'],[86,14,'keyhole','forge','Clasp Yard'],
    [172,16,'tide-and-quill','slate','Flight Charts'],[192,18,'saffron-stage','guild','Meridian Opera'],
    [218,16,'last-penny','tavern','Brass Tacks'],[239,20,'brass-game','clock','The Wheelhouse'],
  ]);
  row(196,185,'brickroad',[
    [14,15,'half-loaf','clay','Tinker’s Row'],[34,16,'thimblewick-candle-kiosk','slate','The Night Shift'],
    [66,15,'penny-lock-and-key','forge','Seven Keys'],[87,15,'redwheel','forge','Undercarriage Works'],
    [170,16,'lantern-and-leash','slate','Flying Togs'],[191,15,'spindle-and-hem','clay','Cloud Silk'],
    [220,16,'milepost-mercantile','clock','Parcel Tower'],[241,16,'buttercrust-oven','pine','Steam Buns'],
  ]);
  rect('night',128,166,48,78).name='Aerodrome';
  rect('gravel',128,167,43,74);
  lot('keystone-yard','forge',128,141,29,'Aeroplane Works',0,5,'flagstone');
  for(const d of sides) {
    const x=128+d*10.4;
    rect('ashland',x,182,17,44);
    for(const z of sides) {
      rect('marble',x+z*7.9,182,.4,43);
      for(const y of [163,181,199]) light(x+z*7.9,y,1.1);
    }
    for(const y of [172,191]) put('brass-plane',x,y,d<0?0:180,1.55);
  }
  for(const object of a.street.objects.slice(beltStart)) object.y+=ridgeHeight;
  return plan;
}

export function ironworks(options) {
  const a=town(options,212,162,'shale','The ironworks and tide docks');
  const {rect,put,light,lot,row,market}=a;
  for(const y of [29,49,98,124]) rect('oldroad',106,y,212,6);
  for(const x of [34,74,138,178]) rect('track',x,65,6,130);
  row(15,29,'oldroad',[
    [16,23,'coalheart','forge','The Open Forges'],[54,25,'cinder-ring','darksteel','Ironmasters’ Hall'],
    [89,19,'keyhole','slate','Chain Yard'],[120,23,'brass-orbit','clock','Factory Clock'],
    [158,24,'redwheel','forge','Foundry Row'],[195,22,'soot-and-spoke-smithy','forge','Rim and Spoke'],
  ]);
  rail(a,[0,39],[212,39],'Switchyard');
  rail(a,[0,88],[212,88],'Quayside line');
  rail(a,[72,39],[140,88],'Freight crossover');
  rail(a,[72,88],[140,39],'Return siding');
  for(const [x,y,r] of [[31,39,0],[156,39,180],[59,88,0],[180,88,180]]) {
    put('locomotive',x,y,r,1.8);
    for(let i=0;i<3;i++) put('mine-cart',x+(r?1:-1)*(12+i*5),y,0,1.8);
  }
  for (const x of [18,55,157,194]) {
    rect('night',x,65,29,30);
    rect('brickroad',x,65,26,27);
    for(const s of sides) {
      put('forge',x+s*6.4,56,0,3.4);
      put('anvil',x+s*6.4,63,0,2.8);
      put('workbench',x+s*6.4,71,0,2.6);
      put('foundry-wheel',x+s*6.4,71,0,1.6);
      put('bellows',x+s*10,64,0,1.9);
      light(x+s*12,77,1.5);
    }
    put('grindstone',x,75,0,2);
  }
  for(const x of [76,136]) {
    a.oval('gravel',x,64,6,9);
    put('sluice-wheel',x,64,0,3);
  }
  row(111,98,'oldroad',[
    [17,22,'salt-rivet','forge','Iron Quay'],[53,21,'tallow-rope-and-sail','slate','Wire Rope Works'],
    [87,19,'herring-den','clay','Shipbrokers'],[123,21,'third-lock','tavern','The Rusty Cleat'],
    [158,24,'leadline-lodge','guild','The Workers’ Lodge'],[195,19,'hazelshoe','forge','Coach Repair'],
  ]);
  rect('deepwater',106,145,212,34);
  rect('water',106,136,212,14);
  rect('boardwalk',106,128,212,5);
  for(const x of [15,60,106,152,197]) {
    jetty(a,x,127,159,x===106?'Iron Quay':'Loading dock');
    a.put('foundry-wheel',x-5,126,0,1.8);
    a.put('crate',x+5,126,0,2);
  }
  for(const x of [34,178]) {
    lot('quickpost','slate',x,111,10,x===34?'West Pay Office':'East Pay Office',0,7);
    market(x-6,124,['fish-stall','produce','cloth']);
  }
  rail(a,[106,63],[106,155],'Iron Quay freight siding');
  put('locomotive',106,113,90,1.7);
  for (const y of [92,97,102]) put('mine-cart',106,y,90,1.8);
  return a.plan;
}

export function rain(options) {
  const a=town(options,172,140,'mud','The rain-soaked clock ward');
  const {rect,line,put,light,row}=a;
  // Narrow plank lanes converge on the two ends of a broad stone bridge.
  for(const x of [26,54,118,146]) rect('boardwalk',x,70,5,140);
  for(const y of [31,70,109]) rect('oldroad',86,y,172,7);
  for(const [style,w] of [['pebbles',30],['water',23],['deepwater',15]])
    line(style,w,[80,0],[80,24],[95,46],[86,69],[77,94],[93,116],[93,140]);
  for (const y of [31,70,109]) a.walk([54,y],[118,y],y===70?12:6,'oak',10,'High bridge');
  const lots=[
      [[13,19,'mothlight-theatre','tavern','The Dripping Theatre'],[40,21,'ledgerhall-bank','clock','The Minute Bank'],
        [132,20,'brass-orbit','forge','Escapement Works'],[159,18,'orchard-bell-infirmary','slate','Bell Hospital']],
      [[13,17,'thimblewick-candle-kiosk','thatch','Oilskin Chandlers'],[40,21,'needle-alley','slate','Umbrella Row'],
        [132,20,'meridian-society','clock','Greenwich House'],[159,19,'hazelshoe','forge','Cabmen’s Yard']],
      [[13,18,'last-penny','tavern','The Wet Boot'],[40,22,'red-beam-hall','thatch','The Timber Exchange'],
        [132,19,'quickpost','clay','The Post Clock'],[159,18,'keyhole','slate','Old Keys']],
      [[13,18,'ferrymans-cup','tavern','The Rain Barrel'],[40,21,'milepost-mercantile','guild','Waxed Cloth Hall'],
        [132,22,'third-lock','slate','The Last Train'],[159,18,'swans-court','clock','Riverside Hotel']],
  ];
  for (const [i,y] of [15,48,92,125].entries()) {
    row(y,i<2?31:109,'boardwalk',lots[i]);
  }
  a.square(86,70,15,'boardwalk','station-clock','Grand Clock',5.2);
  for(let i=0;i<12;i++) light(86+12*Math.cos(i*Math.PI/6),70+12*Math.sin(i*Math.PI/6),1.6);
  for(const [x,y] of [[80,13],[91,47],[79,91],[93,127]]) put('rowboat',x,y,12,2.1);
  for(const s of sides) {
    for (const x of [8,22,37,52,120,135,150,164]) {
      put(x<86?'parasol':'covered-wagon',x,70+s*7,x<86?0:90,x<86?1.8:1.55);
      light(x,70+s*3,1.6);
    }
    for(const y of [12,47,94,126]) {
      const x=86+s*28;
      put('station-clock',x,y,0,2.15);
      put('bench',x,y+5,0,1.9);
      light(x-3,y+5,1.65);
      light(x+3,y+5,1.65);
    }
    for(const y of [31,109]) for (const x of [12,37,134,160]) {
      put('barrel',x,y+4*s,0,1.6);
      put('bucket',x+2,y+4*s,0,1.4);
    }
  }
  a.grove(55,['mud'],['shrub','reeds','pond'],1.2,2);
  return a.plan;
}

export function blood(options) {
  const a=town(options,166,148,'ashland','The pool and the black spires');
  const {rect,oval,put,lot,row,walk}=a;
  for(const x of [34,132]) rect('brickroad',x,74,5,148);
  for(const y of [32,116]) rect('brickroad',83,y,166,6);
  rect('night',83,74,166,12);
  rect('night',83,74,12,148);
  oval('night',83,74,51,40);
  oval('gloom',83,74,48,38);
  const pool=put('red-basin',83,74,0,5.5);
  pool.name='The Blood Pool';
  // The basin is an engraving on the terrain, beneath all four bridges.
  pool.layerId='terrain';
  for(const d of sides) {
    walk([83+16*d,74],[83+50*d,74],6,'night',15,'Iron causeway');
    walk([83,74+14*d],[83,74+39*d],6,'night',15,'Iron causeway');
    for(const s of sides) {
      const x=83+33*d,y=74+27*s;
      a.poly('night',regular(x,y,11.3,8,22.5));
      const [key,name]=s<0
        ? d<0 ? ['keyless-lodge','Thieves’ Exchange'] : ['velvet-knot','The Velvet Brotherhood']
        : d<0 ? ['salt-lock','The Iron Cells'] : ['eight-vaults','The Lockboxes'];
      lot(key,'darksteel',x,y,16,name,s<0?north:0,9,'night');
      put('brazier',x-6,y-8*s,0,2.5);
      put('brazier',x+6,y-8*s,0,2.5);
    }
  }
  Object.assign(a.poly('gloom',regular(83,74,21,10,0,18)),{structure:'platform',elevation:15,walkable:true});
  a.poly('night',regular(83,74,19,10,0,16));
  lot('blacktide','darksteel',83,72,29,'Darksteel Spires',0,7,'night');
  for (const o of a.street.objects.slice(a.street.objects.indexOf(pool)+1))
    if(o.kind==='floor') o.layerId='path';
  row(16,32,'brickroad',[
    [17,21,'velvet-knot','tavern','The Knife and Thread'],[51,23,'brass-game','darksteel','Crooked Wheel'],
    [83,22,'gilded-wren','slate','The Pawn Office'],[115,22,'ink-court','darksteel','The Night Court'],
    [149,21,'keyhole','forge','Lockpick Lane'],
  ]);
  row(132,116,'brickroad',[
    [17,20,'mourners-end','slate','The Old Morgue'],[51,22,'ruby-vault','darksteel','Ruby Vault'],
    [83,21,'last-penny','tavern','Battle Alley'],[115,22,'ledgerhall-bank','darksteel','The Counting House'],
    [149,20,'greywreath-monuments','forge','Black Stone'],
  ]);
  for (const x of [17,149]) {
    lot('veiled-choir','darksteel',x,50,21,x===17?'The Veil':'The Black Chapel',0,13,'night');
    lot(x===17?'foxglove-club':'last-encore','tavern',x,98,20,x===17?'The Black Fox':'The Red Cat',north,14,'night');
    for(const s of sides) {
      put('chain',x+s*6,74,0,2.5);
      put('brazier',x+s*12,74,0,2.7);
    }
  }
  a.grove(80,['ashland'],['stump','rubble','boulder','bones'],1.4,2.4);
  return a.plan;
}
