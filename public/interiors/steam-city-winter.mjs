import { town, north, regular, sides, wallRing, jetty } from './steam-city-drawing.mjs';

export function leinum(options) {
  const a=town(options,140,118,'snow','Lantern Walk');
  const {put,line,oval,light,lot,row}=a;
  for(const [style,w] of [['tundra',21],['water',13],['ice',10]])
    line(style,w,[0,80],[17,80],[40,73],[71,82],[93,85],[122,70],[140,70]);
  for(const x of [19,70,120]) {
    line('boardwalk',5,[x,38],[x,107]);
    a.walk([x,x===70?70:60],[x,x===70?93:90],6,'oak',5,'Snowmelt bridge');
  }
  line('track',6,[0,34],[25,34],[70,48],[115,34],[140,34]).name='Lantern Walk';
  line('trail',6,[70,0],[70,118]);
  line('trail',5,[19,100],[120,100]);
  lot('red-beam-hall','frost',70,19,29,'The Log Hall',0,11,'oak');
  row(17,34,'trail',[
    [16,18,'winter-hare','frost','The Hearth and Hare'],[41,16,'frostlintel','pine','Cedar Cottage'],
    [99,16,'clover-kettle','pine','The Winter Kettle'],[124,18,'snowshoe','frost','Snowshoe Smithy'],
  ]);
  row(52,36,'trail',[
    [11,14,'quickpost','pine','The Sleigh Post'],[34,17,'half-loaf','frost','Pinecone Cottage'],
    [106,17,'under-apple-hill','frost','The Sugar House'],[129,14,'blue-poppy-apothecary','pine','Frost Balm'],
  ]);
  for(const [x,y,key,name] of [[43,98,'thimblewick-candle-kiosk','The Lamplighter'],
    [96,101,'whitepass-guides','Winter Guides']])
    lot(key,'frost',x,y,15,name,north,4,'track');
  oval('tundra',70,49,21,18);
  a.square(70,49,16,'oak','ice-prism','Snowbell Square',4.5);
  for (let i=0;i<20;i++) {
    const t=i*Math.PI/10;
    light(70+17*Math.cos(t),49+15*Math.sin(t),1.85,i%2?'orb':'lantern');
  }
  for (const d of sides) {
    for (let i=0;i<8;i++) {
      const x=70+d*(22+i*6), y=41-7*i/7;
      for (const s of sides) light(x,y+3*s,1.8,(i%2===0)===(s>0)?'orb':'lantern');
    }
    for(const x of [14,26,38,53]) {
      put('snow-fir',70+d*x,65,0,2);
      put('woodpile',70+d*x,62,0,1.5);
    }
    put('campfire',70+d*16,100,0,2);
    put('bench',70+d*16,104,0,1.8);
    put('covered-wagon',70+d*48,103,d*15,1.8);
  }
  a.grove(76,['snow','tundra'],['snow-fir','snow-fir','pine','shrub'],1.3,2.4);
  return a.plan;
}

export function xinagaom(options) {
  const a=town(options,148,126,'snow','The plum road');
  const {put,light,poly,rect,line,row,lot}=a;
  for(const [style,r] of [['tundra',32],['shale',28],['ashland',25]])
    poly(style,regular(115,43,r,10,9,r*1.17)).name='The Burnt Quarter';
  line('trail',6,[0,40],[46,40],[74,47],[96,50],[124,41],[148,41]);
  line('track',5,[0,83],[40,83],[74,96],[107,84],[129,83],[148,83]);
  rect('gravel',74,63,12,126);
  rect('boardwalk',74,63,7,126);
  a.oval('ice',74,26,20,18);
  a.oval('gravel',74,26,17,15);
  lot('willow-cloister','tavern',74,24,24,'Plum Shrine',0,11,'boardwalk');
  for(const d of sides) {
    for(const [x,y] of [[18,14],[25,23],[16,34]]) {
      put('tree',74+d*x,y,0,2.3);
      put('flowers',74+d*x,y,30*d,2.6);
      put('flowers',74+d*x+1,y+2,-30*d,1.8);
    }
    for(const y of [42,51,60,69,78,87,96,105,114]) {
      put('post',74+d*5,y,0,2.25);
      put('lantern',74+d*5,y,0,2);
    }
  }
  for(const y of [51,65,79]) {
    rect('ashland',114,y,41,1.4);
    const first=94+Math.sign(y-60)*3;
    for(const x of [first,first+12,first+25])
      a.wall([x,y],[x+10,y],.85).durability={hp:x===first+12?0:12,max:45};
  }
  for(const y of [44,110]) put('lantern-gate',74,y,0,2.2).name='Paper Lantern Gate';
  for (const x of [103,119,135]) for(const y of [24,39,56,71]) {
    put('rubble',x,y,21,3.8);
    put('stump',x+3,y+1,0,1.8);
    put('woodpile',x+2,y-2,0,2);
    if((x+y)%3===0) put('campfire',x-4,y,0,1.7);
  }
  row(20,40,'trail',[[16,17,'frostlintel','frost','Winter House'],[38,15,'oriole-strings','pine','Silk and String']]);
  row(61,40,'trail',[[16,19,'orchard-bell-infirmary','frost','Plum Road Infirmary'],[43,17,'half-loaf','frost','The Rice Kitchen']]);
  row(103,83,'trail',[
    [15,17,'mourners-end','slate','The Names Hall'],[41,19,'red-beam-hall','frost','Refuge Hall'],
    [102,17,'winter-hare','frost','The Snow Finch'],[129,15,'keyhole','pine','Repair Shed'],
  ]);
  for(const x of [17,38,102,127]) {
    put('well',x,83,0,1.75);
    put('bucket',x+2,83,0,1.5);
    light(x-3,83,1.5);
  }
  a.grove(62,['snow','tundra'],['snow-fir','snow-fir','stump','boulder'],1.2,2.2);
  return a.plan;
}

export function satus(options) {
  const a=town(options,112,104,'shale','Soup Gate');
  const {put,poly,line,row}=a;
  for(const [style,x,y] of [['tundra',3,2],['snow',7,6]]) {
    poly(style,[[x+12,y],[100-x,y],[112-x,y+12],[112-x,92-y],[100-x,104-y],[x+12,104-y],[x,92-y],[x,y+12]]);
  }
  line('track',6,[0,52],[112,52]);
  line('trail',6,[56,0],[56,104]);
  wallRing(a,56,52,45,41,7,'snow');
  row(29,52,'track',[
    [27,15,'blackcap','frost','The Common Hearth'],[83,15,'greywreath-monuments','pine','Stonecutters’ Hut'],
  ]);
  row(74,52,'track',[
    [25,13,'half-loaf','thatch','Soup House'],[42,12,'quickpost','frost','The Sledge Post'],
    [70,12,'whistlewood-hut','thatch','Warm Blankets'],[87,13,'cinderbell','frost','The Stove Menders'],
  ]);
  for(const [style,r] of [['night',19],['stone',18],['tundra',16],['snow',14]])
    poly(style,regular(56,44,r,8,22.5,r*1.16));
  put('broken-monument',56,42,0,4.2).name='The Broken Sword';
  for(const d of sides) {
    for(const x of [17,27,36]) {
      put('woodpile',56+d*x,82,0,1.8);
      put('snow-fir',56+d*x,20,0,1.9);
    }
    put('campfire',56+26*d,52,0,2.5);
    for(const s of sides) put('bench',56+26*d,52+s*4,0,2);
    put('cauldron',56+7*d,87,0,2.1);
    put('picnic-table',56+14*d,87,0,1.8);
    put('bread',56+14*d,87,0,1.8);
  }
  put('portico',56,93,0,3.6).name='Soup Gate';
  a.grove(46,['shale','tundra'],['snow-fir','boulder','stump'],1.1,1.8);
  return a.plan;
}

export function nym(options) {
  const a=town(options,180,148,'deepwater','The mountain island');
  const {put,line,lot}=a;
  // Three distinct settlements sit on the same island. Glacial fingers
  // separate the ridges and leave just the saddle and its bridges to cross.
  const lobes=[[48,48,47,45],[130,42,45,40],[95,99,66,46]];
  for(const [style,k] of [['water',1],['pebbles',.93],['shale',.88],['tundra',.81],['snow',.74]])
    for (const [j,[x,y,u,v]] of lobes.entries()) {
      // Reuse the same crags on each contour so the bands follow the coast.
      const ridge=Array.from({length:44},(_,i)=>{
        const t=i*Math.PI/22;
        const r=k*(.90+.06*Math.sin(5*t+j)+.046*Math.cos(9*t+j*2)+.025*Math.sin(17*t-j));
        return [x+u*r*Math.cos(t),y+v*r*Math.sin(t)];
      });
      a.poly(style,ridge).blend=.65;
    }
  line('tundra',13,[48,48],[90,72],[130,42]);
  line('track',5,[48,48],[90,72],[130,42]);
  line('track',5,[90,72],[95,105]);
  line('boardwalk',5,[49,105],[141,105]);
  line('ice',4,[77,36],[88,60],[76,78],[73,85]);
  a.walk([72,58],[92,73],5,'boardwalk',10,'The Saddle');
  a.walk([92,71],[114,52],5,'boardwalk',10,'East ridge bridge');
  line('trail',4,[32,51],[32,46],[47,46],[54,51],[54,56]);
  line('trail',4,[126,51],[126,42],[143,39],[143,44]);
  for (const [x,y,key,name] of [[47,33,'whitepass-guides','Snowcap'],[130,30,'winter-hare','Rime Village'],
    [95,91,'gulls-share','Kettle Bay']]) {
    a.poly('tundra',regular(x,y,15,8,22.5,12));
    a.poly('snow',regular(x,y,14,8,22.5,11));
    lot(key,'frost',x,y,19,name,0,7,'boardwalk');
    for (const d of sides) {
      put('snow-fir',x+d*12,y-3,0,2.3);
      a.light(x+d*5,y+11,1.7);
    }
    put('campfire',x,y+15,0,1.8);
  }
  for(const [x,y,key,name] of [[32,58,'half-loaf','The High Bakery'],[54,66,'quickpost','Peak Post'],
    [126,57,'snowshoe','Ridge Smithy'],[143,51,'frostlintel','The Blue Croft']])
    lot(key,'pine',x,y,12,name,north,7,'trail');
  for(const [x,key,name] of [[58,'riverglass-fishmonger','Frost Fish'],[133,'leadline-lodge','Seal Lodge']])
    lot(key,'frost',x,93,17,name,0,6,'trail');
  jetty(a,95,107,144,'Kettle Bay Pier');
  for(const d of sides) {
    for(const i of [1,2,3,4]) {
      const x=95+d*(i*7+6);
      put(i%2?'fish-rack':'covered-wagon',x,112,90,1.6);
      put('snow-fir',x,119-i,0,1.7);
    }
  }
  a.grove(115,['snow','shale','tundra'],['snow-fir','snow-fir','boulder','pine'],1.3,2.4);
  return a.plan;
}
