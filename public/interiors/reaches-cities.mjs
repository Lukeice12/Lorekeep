import { exterior, polar, regular } from './reaches-drawing.mjs';
import { glassKeep } from './reaches-keep.mjs';

const signs = { frost:'snow-fir', tavern:'tavern-sign', guild:'stag-banner', forge:'woodpile',
  spire:'crystals', dome:'shrub', keep:'sun-banner', clay:'flowers', slate:'barrel', pine:'plant' };

// Each frontage has a short walk to its own side of the block. The title
// follows the building's interiors even if the DM moves the roof later.
function frontage(a, lot, x, y, w, curb, paving) {
  const [key, style, title] = lot, d = Math.sign(curb - y);
  const step = y + d * ((style === 'spire' ? .5 : .4) * w + .8);
  a.line(paving, 3.4, [x, y], [x, curb]);
  a.light(x - 4, step);
  a.put(signs[style], x + 4, step, d < 0 ? 180 : 0, style === 'frost' ? 1 : 1.4);
  a.house(key, style, x, y, w, d < 0 ? 180 : 0, title);
}

const winterLots = [
  ['whitepass-guides','frost','The Ashspan guides'], ['snowshoe','forge','Blue Coal Foundry'],
  ['starwell-observatory','spire','The Frost Dial'], ['twelve-lights','dome','The Rime Cathedral'],
  ['ledgerhall-bank','slate','Bank of the Four Spans'], ['frostlintel','frost','The White Gables'],
  ['winter-hare','frost'], ['rimehall','frost'], ['moonblind-arcana','spire','The Glassmakers’ Guild'],
  ['swans-court','tavern','The Snow Swan'], ['dogear-and-daughter','slate','The Last Page'],
  ['hearthspring-baths','frost','Vapour Baths'],
  ['orchard-bell-infirmary','frost','Frostward Infirmary'], ['meridian-society','guild','College of Cartographers'],
  ['facets-of-amber','slate','The Ice Cutters'], ['mothlight-theatre','guild','The Winter Masque'],
  ['blue-poppy-apothecary','frost'], ['silent-chime','spire'],
  ['mourners-end','slate'], ['thimblewick-candle-kiosk','frost','The Candle Box'],
  ['wayfarers-hall','frost','Hall of the Crossings'], ['red-beam-hall','frost','Sable House'],
  ['milepost-mercantile','guild','Four Quarters Exchange'], ['buttercrust-oven','frost','Snowflour Bakery'],
];

const winterMews = [
  ['hazelshoe','forge','North Coach Yard'], ['half-loaf','frost','Pepper Loaf'],
  ['gilded-wren','slate','The Brass Feather'], ['keyhole','frost','The Back Stair'],
  ['clover-kettle','tavern','The Kettle Bell'], ['milkstone-cheesemonger','frost','Blue Rind'],
  ['jackdaw-toyworks','pine','Sledge Makers'], ['quickpost','frost','The East Relay'],
  ['penny-lock-and-key','slate','West Lockworks'], ['needle-alley','frost','White Stitch House'],
  ['last-penny','pine','The Half Crown'], ['rainbell-flower-house','frost','Under the Bell Glass'],
  ['cinderbell','forge','Red Ember'], ['briarbell-cottage','frost','Rime Cottage'],
  ['neroli-and-rain','slate','Snowdrop Perfumery'], ['spindle-and-hem','frost','The Ermine Collar'],
];

export function wintercrown(options) {
  const a = exterior(options, 224, 192, 'snow', 'The four gates');
  const {plan, line, oval, poly, put, wall, light, span} = a;
  plan.townStreet = true;
  const cx = 112, cy = 96;
  // Four unbroken axes enter a walled city. Walks split to either side of
  // the ice moat and converge at the keep's processional stair.
  for (const y of [41,151]) line('flagstone', 5, [10,y], [214,y]);
  for (const x of [40,68,156,184]) line('flagstone', 4, [x,10], [x,182]);
  for (const y of [74,118]) line('oldroad', 3.6, [10,y], [214,y]);
  for (const width of [12, 8]) {
    const tile = width === 12 ? 'ice' : 'flagstone';
    line(tile, width, [0,cy], [224,cy]);
    line(tile, width, [cx,0], [cx,192]);
  }
  for (const [i, lot] of winterLots.entries()) {
    const row = Math.floor(i / 6), col = i % 6;
    const w = lot[1] === 'spire' ? 17 : [18,20,16,19,17,18][(i+row)%6];
    frontage(a, lot, [24,54,81,143,170,200][col], [25,56,136,167][row],
      w, row < 2 ? 41 : 151, 'flagstone');
  }
  for (const [i,lot] of winterMews.entries()) {
    const row = i < 8 ? -1 : 1;
    const x = [18,29,49,60,164,175,195,206][i%8];
    frontage(a,lot,x,cy+row*27,9,cy+row*22,'oldroad');
    put(i%2 ? 'woodpile' : 'barrel',x+2,cy+row*22.9,0,1.1);
  }
  for (const side of [-1,1]) {
    const x = cx + side*105, y = cy + side*89;
    for (const s of [-1,1]) {
      wall([cx+s*7, y], [cx+s*88, y], 1.4);
      wall([x,cy+s*7], [x,cy+s*72], 1.4);
      wall([cx+s*88,y], [cx+s*105,cy+side*72], 1.4);
      const points = [[cx+s*88,y],[cx+s*105,cy+side*72],[x,cy+s*7.5],[cx+s*7.5,y]];
      for (const [u,v] of points) {
        poly('night', regular(u,v,4.4,8,22.5));
        put('column', u,v,0,4);
        put('ice-prism',u,v,0,1.35);
      }
      for (const d of [14,29,44,59,74]) put('snow-fir', cx+s*d,y-side*4.2,0,1.55);
      for (const d of [15,30,45,60]) put('snow-fir', x-side*4.2,cy+s*d,0,1.55);
    }
    // Markets face the two lateral gates. The north and south walks pass
    // between small blue pools flanked by firs.
    for (const s of [-1,1]) {
      const y = cy + s*12;
      for (const [i,ware] of ['produce','fish-stall','spices','cloth'].entries()) {
        const x = cx + side*(69 + 7*i);
        put('market-stall', x, y, s<0 ? 0 : 180, 1.65);
        put(ware, x, y-s*2.15, 0, 1.45);
        put('snow-fir', x, y+s*5, i*53, 1.8);
        if (i%2===0) light(x+side*3.4,y-s*1.6);
      }
      const lane = cx+side*72;
      put('covered-wagon',lane,cy+s*45,s*180,1.85);
      put('cart',lane,cy+s*53,s*180,1.5);
      put('covered-wagon',cx+side*(s<0?76:86),cy+s*2.2,s*90,1.7);
      put('cart',cx+side*(s<0?83:79),cy+s*2.2,s*90,1.45);
      put('covered-wagon',cx+side*2.2,cy+s*(side===s?66:76),side*180,1.65);
      for (const d of [14,23,32]) {
        put('snow-fir',cx+side*(d+51),cy+s*80,d*7,1.65);
        put('snow-fir',cx+side*(d+18),cy+s*80,d*5,1.45);
      }
      put('well',cx+side*40,cy+s*55,0,1.45);
      for (const d of [48,64]) {
        put('bench',cx+side*20,cy+s*d,90,1.5);
        put('snow-fir',cx+side*20,cy+s*(d+3),0,1.3);
      }
      const u = cx + s*13, v = cy + side*63;
      oval('night',u,v,5,16);
      oval('ice',u,v,4.2,15);
      for (const d of [-11,0,11]) put(d ? 'snow-fir' : 'ice-prism', u,v+d,0,2);
      for (const d of [59,69,79,89]) {
        light(cx+s*5,cy+side*d,1.75,'orb');
        light(cx+side*d,cy+s*5,1.75,'orb');
      }
    }
    for (const [x,y] of [[cx+side*56,cy],[cx,cy+side*50]]) {
      oval('night',x,y,9);
      oval('snow',x,y,8.2);
      put('mosaic',x,y,0,4);
      put('lotus-font',x,y,0,1.6);
      for (let i=0;i<4;i++) put('bench',...polar(x,y,6.6,i*90+45),i*90-45,1.5);
    }
  }
  poly('flagstone',regular(cx,cy,45,12,15));
  poly('night',regular(cx,cy,40,12,15));
  poly('ice',regular(cx,cy,39,12,15));
  poly('water',regular(cx,cy,34,12,15));
  poly('snow',regular(cx,cy,29,12,15));
  for (let i=0;i<12;i++) {
    const dir = i*30;
    if (i%3===0) {
      span(polar(cx,cy,25,dir),polar(cx,cy,42,dir),8,'marble').name = 'Drawbridge';
      put('portico', ...polar(cx,cy,27,dir), dir+90, 2.8);
    } else {
      const [x,y] = polar(cx,cy,39,dir);
      poly('night',regular(x,y,4.5,8,22.5));
      put('ice-prism',x,y,0,2.1);
      put('snow-fir', ...polar(cx,cy,32,dir-5), i*17, 1.55);
      put('snow-fir', ...polar(cx,cy,32,dir+5), i*13, 1.9);
    }
  }
  for (const d of [-1,1]) {
    put('stag-banner', cx+d*7,cy+18,0,2);
    put('brazier', cx+d*5,cy+23,0,2);
  }
  put('stairs',cx,cy+18,0,2.5).structure = 'stairs';
  const keep = glassKeep(options.locationId, 'The Glass Keep', plan.width, plan.height);
  a.house('reach-glass-keep','keep',cx,cy-2,39,0,keep.name,keep).note =
    'The south stair leads to the throne. The west spiral climbs to the gallery. The east spiral descends to the vaults.';
  return plan;
}

const bellLots = [
  ['cloud-academy','guild','Academy of Engines'], ['brass-orbit','forge'], ['quickpost','clay','Canal Post'],
  ['tide-and-quill','slate'], ['ink-court','keep','High Court of Waterways'], ['red-slate','guild','College of Numbers'],
  ['third-lock','tavern'], ['ledgerhall-bank','slate'], ['coalheart','forge','West Foundry'],
  ['redwheel','forge','East Foundry'], ['oriole-strings','clay'], ['gilt-lyre','guild','The Carillon'],
  ['salt-rivet','forge'], ['jackdaw-toyworks','clay','The Automaton Shop'],
  ['seven-seals','dome'], ['velvet-knot','tavern','The Last Lock'],
  ['spindle-and-hem','pine'], ['shale-sleep','slate'], ['keyhole','forge','The Brass Tooth'],
  ['riverglass-fishmonger','clay'],
];

export function bellspire(options) {
  const a = exterior(options, 204, 160, 'grass', 'Bellspire canals and foundries');
  const {plan, rect, line, oval, put, span, light} = a;
  plan.townStreet = true;
  // Broad cross-basin, two working canals and a pair of dry rail wharves.
  for (const y of [35,65,95,125]) line('brickroad',5,[0,y],[204,y]);
  for (const x of [28,60,102,144,176]) line('flagstone', 5, [x,0],[x,160]);
  for (const [style,w] of [['flagstone',20],['water',13],['deepwater',8]]) {
    rect(style,102,80,204,w+6);
    for (const x of [44,160]) rect(style,x,80,w,160);
  }
  for (const x of [44,160]) {
    for (const y of [35,125]) span([x-9,y],[x+9,y],6);
    for (const y of [13,55,106,143]) put('rowboat',x,y, y%2 ? 4 : -7,1.9);
    for (const y of [26,134]) {
      rect('walnut',x,y,13,1.2);
      for (const d of [-1,1]) put('sluice-wheel',x+d*6,y,0,1.75);
    }
  }
  for (const x of [28,60,144,176]) span([x,68],[x,92],6,'flagstone');
  for (const x of [11,44,71,133,160,193]) put('rowboat',x,80,82,1.85);
  for (const s of [-1,1]) {
    const y = 80+s*20;
    rect('gravel',102,y,62,4);
    for (const d of [-1,1]) rect('night',102,y+d,62,.42);
    for (const x of [75,85,119,129]) {
      put('mine-cart',x,y,90,1.7);
      put('foundry-wheel',x,y-s*4,0,1.55);
    }
    for (const x of [13,72,132,191]) for (const d of [-1,1]) {
      put('tree',x,80+d*15,0,1.55);
      put('hedge',x+5*s,80+d*15,0,1.45);
    }
  }
  oval('flagstone',102,80,27,22);
  oval('water',102,80,24,20);
  oval('deepwater',102,80,21,17);
  for (const s of [-1,1]) {
    span([102,80+s*11],[102,80+s*23],7,'brickroad');
    span([102+s*15,80],[102+s*28,80],6);
    for (const d of [-1,1]) put('clock-train',102+d*15,80+s*12,0,1.9);
  }
  oval('sandstone',102,80,18,14);
  oval('brickroad',102,80,16,12.5);
  for (let i=0;i<8;i++) {
    const t = Math.PI * (i+.5) / 4;
    light(102+16*Math.cos(t),80+12*Math.sin(t),2);
  }
  const rows = [
    [19,35,[15,72,91,113,132,189]],
    [50,35,[15,72,91,113,132,189]],
    [110,125,[15,72,132,189]],
    [141,125,[15,72,132,189]],
  ];
  let i = 0;
  for (const [y, curb, columns] of rows) for (const x of columns)
    frontage(a,bellLots[i++],x,y,x===15 || x===189 ? 20 : 16,curb,'brickroad');
  a.house('palace-of-bells','spire',102,79,20,0,'The Bellspire');
  for (const s of [-1,1]) {
    const x = 102 + s*13;
    for (const y of [108,117,132,141,150]) {
      put('tree',x,y,0,1.85);
      put('flowers',x-s*4.3,y,90,1.75);
    }
    for (const d of [-1,1]) {
      const u = 102 + 74*s, v = 80 + d*30;
      for (const dy of [0,7]) {
        put('market-stall',u-4*s,v+dy,-s*90,1.45);
        put(d<0?'silk-bolts':'produce',u-2.3*s,v+dy,-s*90,1.3);
      }
    }
  }
  return plan;
}
