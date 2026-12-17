import { exterior, polar, regular } from './reaches-drawing.mjs';

const timber = [
  ['red-beam-hall','frost','The Lanternholm Eaves'], ['whispering-stag','pine'],
  ['frostlintel','frost'], ['winter-hare','frost'], ['blackcap','pine'],
  ['snowshoe','forge'], ['whitepass-guides','frost'], ['rimehall','frost'],
  ['briarbell-cottage','pine'], ['whistlewood-hut','thatch'], ['pippin-press','frost'],
  ['blue-poppy-apothecary','pine'], ['thimblewick-candle-kiosk','frost','The Wicker Lantern'],
  ['wayfarers-hall','pine','Hall of the Resin Gatherers'], ['gilded-wren','forge'],
  ['marmalade','thatch'], ['half-loaf','frost'], ['lantern-and-leash','pine'],
  ['dogear-and-daughter','frost','The Long Night Library'], ['milepost-mercantile','frost'],
];

export function timberTown(options) {
  const {hub,kind} = options.site;
  const w = hub?184:112, h = hub?136:88, x = w/2, y = h/2;
  const a = exterior(options,w,h,'snow',hub ? 'The amber eaves' : 'The winter boardwalk');
  const {plan,put,random,poly,oval,line,light,span} = a;
  plan.townStreet = true;
  const lots = [];
  for (const s of [-1,1]) {
    const r = x + s*(hub?58:29);
    if (hub) {
      line('boardwalk',4.5,[r,0],[r,h]);
      for (const d of [-1,1]) {
        const curb = y + d*33;
        line('boardwalk',5,[0,curb],[w,curb]);
        for (const u of [x+s*45,x+s*73]) {
          lots.push([u,y+d*49,curb],[u,y+d*16,curb]);
        }
        lots.push([x+s*22,y+d*49,curb]);
      }
    } else {
      const step = kind==='village' ? 23 : 21;
      for (const d of [-1,1]) for (const off of [19,41]) {
        if (kind==='village' && s===d && off===19) continue;
        lots.push([x+s*off,y+d*(step+Math.round(random()*8-4)),y]);
      }
    }
  }
  const fireflies = (u,v,scale=1,n=3) => {
    put('lantern',u,v,0,scale).name = 'Firefly lantern';
    for (let i=0;i<n;i++) {
      const [m,k] = polar(u,v,1.2+random()*1.4,random()*360);
      put('lantern',m,k,0,.65+random()*.35).name = 'Amber firefly';
    }
  };
  const shift = (random()-.5)*8;
  const channel = [[x,0],[x,6],[x+shift,h*.27],[x-shift,y],[x+shift,h*.75],[x,h-6],[x,h]];
  line('pebbles',hub ? 24:14,...channel);
  line('ice',hub ? 22:12,...channel);
  line('water',hub ? 9:4,...channel);
  line('boardwalk',6,[0,y],[w,y]);
  // A timber ring sits halfway across the frozen river. Firefly swarms use
  // the same switchable gold lights that the exploration rules can see.
  if (hub) {
    oval('water',x,y,34,27);
    oval('ice',x,y,32,25);
    oval('deepwater',x,y,29,22);
    for (const s of [-1,1]) {
      span([x+s*16,y],[x+s*36,y],7);
      span([x,y+s*14],[x,y+s*34],6);
      span([x-16,y+s*33],[x+16,y+s*33],5.5);
      for (const d of [-1,1]) {
        put('rowboat',x+s*23,y+d*10,s*d*34,1.75);
        fireflies(x+s*26,y+d*12,2);
      }
    }
    poly('walnut',regular(x,y,21,16,11.25,18));
    poly('boardwalk',regular(x,y,20,16,11.25,17));
    oval('snow',x,y,13);
    put('snow-fir',x,y,0,5).name = 'The resin pine';
    for (let i=0;i<12;i++) {
      const angular = 15+i*30;
      put('bench',...polar(x,y,14,angular),angular+90,1.85);
      fireflies(...polar(x,y,9.5,angular),1.15,1);
    }
  } else {
    span([x-12,y],[x+12,y],7);
    for (const d of [-1,1]) {
      put('campfire',x+16*d,y+7,0,1.7);
      put('bench',x+16*d,y+10,0,1.5);
      fireflies(x+15*d,y-7,1.7);
    }
  }
  const start = hub?0:1+Math.floor(random()*(timber.length-1));
  for (const [i,[u,v,curb]] of lots.entries()) {
    const [key,style,title] = timber[hub?i:1+(start+i)%(timber.length-1)];
    const size = hub ? 16+(i*3%5) : 14+Math.floor(random()*4);
    const d = Math.sign(curb-v), entry = v + d*(size*.4+1.6);
    line('boardwalk',3.3,[u,v],[u,curb]);
    a.house(key,style,u,v,size,d<0?180:0,title);
    put('woodpile',u+4,entry,0,1.4);
    light(u-4,entry,1.9);
    fireflies(u+4,entry+d*1.6,1.5);
    for (const s of [-1,1]) put('snow-fir',u+s*(size/2+1.5),v-d*2,0,1.5);
  }
  for (const d of [-1,1]) {
    for (let u=5;u<w-4;u+=4.5+random()*4) {
      if (Math.abs(u-x)<10 || (hub && Math.abs(Math.abs(u-x)-58)<4)) continue;
      put('snow-fir',u,y+d*(y-5-random()*2),0,1.5+random()*1.3);
    }
    for (const s of [-1,1]) for (let k=0;k<(hub?6:4);k++) {
      const u = x+s*((hub ? 40 : 20)+k*8.6);
      if (k%2) light(u,y+4.5*d,1.7);
      else fireflies(u,y+4.5*d,1.4);
    }
  }
  return plan;
}

// Crop bed, field prop, yard equipment, linked workplace and its local name.
const holdings = {
  breadbasket:['field','hay','mine-cart','redwheel','The red granary'],
  'hush-hives':['meadow','crate','flowers','thimblewick-candle-kiosk','Beeswax chandlery'],
  'fox-pear':['grass','tree','cask-rack','pippin-press','Pear cider press'],
  'whistle-dairy':['field','hay','foundry-wheel','milkstone-cheesemonger','The cool room'],
  'brass-bean':['dirt','garden','clock-train','brass-orbit','Trellis workshop'],
  'mutton-hill':['grass','sheepskin','loom','spindle-and-hem','Shearing shed'],
  inkberry:['mossland','shrub','covered-wagon','dogear-and-daughter','Press and bindery'],
  'gravel-vines':['gravel','garden','wine-rack','black-grape-vintners','The tunnel cellar'],
  'chalk-eggs':['field','nest','basket','buttercrust-oven','Egg shed and bakehouse'],
  'little-sails':['dirt','garden','sluice-wheel','redwheel','Screw house'],
  'tomorrow-seed':['meadow','shrub','crystals','rainbell-flower-house','The trial glasshouse'],
  'gander-rush':['water','reeds','wet-net','whistlewood-hut','The boot room'],
  'blue-udder':['meadow','flowers','bucket','milkstone-cheesemonger','Blue cream dairy'],
  'red-spokes':['grass','reeds','foundry-wheel','redwheel','The roller house'],
  'duchess-moss':['mossland','mushrooms','lantern','blue-poppy-apothecary','Moss cellar'],
  'pocket-sun':['grass','tree','cart','rainbell-flower-house','Rolling glasshouse'],
  'dancing-oats':['field','hay','drums','oriole-strings','The fiddlers’ barn'],
  'sky-shepherd':['field','hay','stag-banner','hazelshoe','The farrier’s yard'],
};

export function farm(options) {
  const a = exterior(options,100,76,'meadow','Farmyard and fields');
  const {plan,put,rect,oval,line,house,pick,random} = a;
  const key = options.site.key.slice(6);
  const [soil,crop,implement,shop,title] = holdings[key] || holdings.breadbasket;
  const creek = [[0,59],[6,59],[23,63],[38,58],[67,63],[81,58],[94,61],[100,61]];
  line('pebbles',8,...creek);
  line('water',6,...creek);
  line('track',5,[47,76],[47,50],[46,38],[58,30],[99,30]);
  a.span([47,53],[47,66],5);
  line('trail',3,[59,16],[59,44]);
  const residence = pick(['three-furrows','under-apple-hill','half-loaf','briarbell-cottage']);
  house(residence,pick(['thatch','pine','clay']),59,16,20,0,'Farmhouse');
  house(shop,key==='breadbasket' ? 'clay' : pick(['slate','thatch','forge']),84,15,19,0,title);
  line('dirt',4,[84,17],[84,30]);
  put('well',59,40,0,1.9);
  if (key==='breadbasket' || key==='gravel-vines') {
    for (const y of [28,32]) rect('night',72,y,56,.35);
    for (let x=45;x<100;x+=3) rect('walnut',x,30,.4,5);
    for (const x of [51,60,89]) put('mine-cart',x,30,90,1.6);
    put(implement,72,30,90,1.6);
  } else {
    put('covered-wagon',72,30,83,1.85);
    put(implement,70,35,0,1.6);
  }
  if (key==='red-spokes' || key==='little-sails') put(implement,64,59,0,2.4);
  put('trough',72,20,90,1.6);
  put('picnic-table',67,41,0,1.65);
  put('basket',62,39,0,1.45);
  const kind = Math.floor(random()*3);
  for (const [i,[x,y]] of [[13,16],[33,16],[13,42],[33,42],[84,44]].entries()) {
    const field = (kind+i)%3, featured = i===0 || i===3;
    rect(featured ? soil : ['field','grass','dirt'][field],x,y,17,22);
    for (const s of [-1,1]) {
      a.rect('trail',x+s*8.3,y,.8,22);
      put('hedge',x,y+s*11,0,2).w = 17;
    }
    for (let j=0;j<3;j++) for (let k=0;k<4;k++) {
      const u = x+j*5.25-5.25, v = y+k*5-7.5;
      if (featured) {
        const o = put(crop,u,v,0,crop==='tree' ? 1.38 : 1.7);
        if (key==='hush-hives') {
          o.name = 'White beehive';
          put('flowers',u,v+1.55);
        }
      } else put(['hay','tree','garden'][field],u,v,field===0?random()*32-16:0,[1.85,1.38,1.8][field]);
    }
  }
  for (const x of [6,14,32,54,78,90]) {
    put('tree',x,70,0,2.1);
    put('reeds',x+3,64,0,1.7);
  }
  for (const x of [55,64,72]) { put('woodpile',x,50,0,1.6);put('barrel',x+3,50,0,1.4); }
  oval('dirt',58,42,10,7).blend = .6;
  if (random()<.5) for (const o of a.street.objects) {
    o.x = 100-o.x;
    o.angle = -o.angle;
    if (o.outline) o.outline = o.outline.map(([x,y])=>[1-x,y]);
    if (o.kind==='prop') o.flip=true;
  }
  return plan;
}
