import { regular, sides } from './steam-city-drawing.mjs';
import { bounds } from './model.mjs';

// Keep the country outside the platted lots. The first pair are the ground
// and its outcrops, followed by the lane and a local stand of vegetation.
export const country = {
  snow: ['snow','tundra','gravel','wild-snow-spruce','wild-snow-cedar','wild-snow-drift','wild-snow-snag'],
  timber: ['needles','pine','trail','wild-pine-spruce','wild-pine-cedar','wild-pine-erratic','wild-pine-juniper'],
  prairie: ['field','scrub','dirt','wild-grassland-gorse','wild-grassland-rye','wild-grassland-hawthorn','wild-grassland-fescue'],
  canyon: ['rustmesa','clay','dune','wild-badlands-hoodoo','wild-desert-saguaro','wild-badlands-sagebrush','wild-badlands-yucca'],
  delta: ['grass','fernbank','mud','wild-forest-oak','wild-swamp-rushes','wild-grassland-tufts','wild-swamp-cypress'],
  mountain: ['pine','scree','gravel','wild-mountain-fir','wild-mountain-larch','wild-mountain-crag','wild-mountain-scree'],
  goldfields: ['field','meadow','dirt','wild-grassland-hawthorn','wild-grassland-poppies','wild-grassland-fieldstone','wild-grassland-rye'],
  orchard: ['orchardgrass','blossom','trail','wild-autumn-apple','wild-forest-oak-young','wild-forest-blackberry','wild-forest-bluebells'],
  desert: ['dune','rustmesa','sandstone','wild-desert-agave','wild-desert-barrel','wild-badlands-butte','wild-desert-saguaro'],
  bayou: ['mossland','fernbank','mud','wild-swamp-cypress','wild-swamp-cotton','wild-swamp-rushes','wild-forest-bracken'],
};

export function countryside(a, theme) {
  const { width:w, height:h } = a.plan;
  const { random, poly } = a;
  for (const [x, y] of [[0,0],[w,0],[0,h],[w,h]]) {
    const dx = x ? -1 : 1, dy = y ? -1 : 1;
    const depth = 11 + random() * 18;
    const edge = [[0,0], [w * (.18 + .24 * random()),0], [w * .25,5], [w * .21,depth * .55],
      [18,depth * .48], [5,depth], [0,depth * 1.15]];
    poly(country[theme][1], edge.map(([u,v]) => [x + dx * u, y + dy * v])).blend = .75;
  }
}

// A surveyed main street cuts through very different country. Let the
// northern edge of the map show what the road is leaving behind.
export function hinterland(a, site, x, top, width, bottom, side) {
  const { put, line, rect, random, pick } = a;
  const h = bottom - top;
  if (h < 7) return;
  const y = top + h / 2;
  const pos = (u, v) => [x + width * u * side, y + h * v];
  const putAt = (asset, u, v, angle, scale) => {
    const o = put(asset, ...pos(u,v), angle, scale);
    // Keep tree canopies and projecting crags inside this strip, clear of
    // the track above and the eaves below it, even on a steep block.
    const [,t,,b] = bounds(o);
    const fit = Math.min(1, h / (b - t));
    o.w *= fit;
    o.h *= fit;
    const radius = (b - t) * fit / 2;
    o.y = Math.max(top + radius, Math.min(bottom - radius, o.y));
    return o;
  };
  const trail = (...pts) => line('trail', 2.8, ...pts.map(p => pos(...p)));
  const size = Math.min(1, h / 13);
  const trees = (...assets) => {
    for (let i=0; i<10; i++) {
      const u = .18 + .09 * (i % 3) + random() * .12;
      putAt(pick(assets), u, random() * .65 - .325, random() * 360, (1.3 + random() * .95) * size);
    }
  };
  // Closed irregular outlines blend into the edge of a bank, without
  // stretching a circular prop to fill an entire inlet.
  const patch = (style, u, v, rx, ry) => {
    const points = regular(0,0,1,18).map(([dx,dy]) => {
      const r = .73 + random() * .26;
      return pos(u + rx * dx * r, v + ry * dy * r);
    });
    const floor = a.poly(style, points);
    floor.blend = .85;
    return floor;
  };
  const { theme, specialty } = site;
  if (theme === 'snow' || theme === 'mountain') {
    const ice = theme === 'snow';
    patch(ice ? 'tundra' : 'shale', -.13, 0, .39, .55);
    patch(ice ? 'ice' : 'water', -.13, 0, .34, .41).name = ice ? 'Frozen tarn' : 'Snowmelt pool';
    for (let i=0; i<7; i++) {
      const u = -.39 + .085 * i, v = -.32 + random() * .13;
      putAt(ice ? 'wild-snow-drift' : 'wild-mountain-crag', u, v, random() * 35, size * (1.5 + random()));
    }
    if (ice) {
      putAt('wild-snow-ice-hole', -.1, .07, 0, 1.65 * size);
      putAt('wild-snow-tracks', -.26, .07, 84, 2 * size);
    } else putAt('transit-canoe', -.13, 0, 12, 1.7 * size);
    trees(ice ? 'wild-snow-cedar' : 'wild-mountain-fir', ice ? 'wild-snow-spruce' : 'wild-mountain-larch');
  } else if (theme === 'timber') {
    patch('pine', 0, 0, .53, .58);
    trees('wild-pine-spruce','wild-pine-cedar');
    trail([-.7,.1],[-.36,-.05],[-.02,.16],[.09,.2]);
    for (const u of [-.35,-.19,-.03]) {
      putAt('city-industrial-timber', u, -.22, side * 4, size * 2);
      putAt('wild-pine-spruce-stump', u, .29, random() * 90, size * 1.5);
    }
    putAt('transit-wagon', -.18, .07, -8, 1.6 * size);
    putAt('field-axe', -.03, .29, 28, size * 1.45);
  } else if (theme === 'canyon' || theme === 'desert') {
    const center = [[-.48,-.12],[-.27,.12],[-.15,.06],[-.01,-.31],[.05,-.16],[.22,.11],[.44,-.15]];
    for (const [style,w] of [['clay',.38],['crackedmud',.18]]) {
      line(style, h * w, ...center.map(p => pos(...p))).blend = .8;
    }
    for (let i=0; i<6; i++)
      putAt(pick(['wild-badlands-mesa','wild-badlands-butte','wild-badlands-hoodoo']),
        -.39 + i * .15, i % 2 ? .27 : -.26, random() * 25, size * (1.45 + random()));
    const rig = specialty === 'oil';
    putAt(rig ? 'west-headframe' : 'wild-desert-saguaro', .35, -.18, 0, size * 2.6);
    if (rig) putAt('transit-pump', .19, -.19, 0, 2.2 * size);
  } else if (theme === 'orchard') {
    rect('orchardgrass', x, y, width, h).blend = .9;
    for (let i=0; i<6; i++) for (const v of [-.25,.25])
      putAt('wild-autumn-apple', -.4 + i * .16, v, random() * 60, 1.85 * size);
    trail([-.7,0],[-.32,0],[.44,0]);
    putAt('field-grain-cart', -.29, 0, 90, 1.6 * size);
    putAt('home-apple-basket', -.2, 0, 0, 1.65 * size);
  } else if (theme === 'bayou' || theme === 'delta') {
    const edge = (side < 0 ? x : a.plan.width - x) / width;
    const inlet = [[-.32,-.06],[-.18,.08],[.02,-.26],[.17,.23],[.36,-.09],[edge,-.09]];
    for (const [style, breadth] of [['mud',.62],['water',.48],['deepwater',.24]]) {
      line(style, h * breadth, ...inlet.map(p => pos(...p))).blend = .65;
      a.oval(style, ...pos(...inlet[0]), width * breadth * .21, h * breadth * .54).blend = .5;
    }
    putAt('wild-swamp-cypress', -.38, -.2, 40, 2.3 * size);
    putAt('wild-swamp-cypress', .29, -.25, 30, 2.1 * size);
    for (const u of [-.28,-.16,.06,.22,.38]) putAt('reeds', u, .32, 15, 2.1 * size);
    putAt('transit-skiff', -.19, -.01, -8 * side, 1.35 * size);
    putAt('city-harbour-net', -.28, .23, -10, 1.6 * size);
  } else {
    const horses = ['horses','cattle'].includes(specialty);
    rect(horses ? 'field' : 'cornfield', x, y, width * .9, h * .9).blend = .65;
    for (const s of sides) {
      const rail = putAt('field-rail-fence', 0, s * .42, 0, 1.7 * size);
      rail.w = width * .91;
      const post = putAt('field-rail-fence', s * .455, 0, 90, 1.65 * size);
      post.w = h * .84;
    }
    for (let i=0; i<5; i++) {
      const u = -.33 + .135 * i;
      putAt(horses ? 'west-saddle-horse' : 'field-hay-bale', u, (i%2 ? -.15 : .15),
        horses ? random() * 90 - 40 : random() * 24, 1.8 * size);
    }
    putAt('west-windpump', .34, -.06, 0, 2.3 * size);
    putAt('trough', .23, .2, 0, 1.45 * size);
  }
}

export function plantOutskirts(a, site) {
  const [ground, bank, , tree, ...brush] = country[site.theme];
  const size = a.plan.width / 130;
  const wooded = ['timber','mountain','orchard','bayou'].includes(site.theme);
  a.grove(Math.round(size * (wooded ? 36 : 20)), [ground,bank], [tree,brush[0]], 1.65, 3.25);
  a.grove(Math.round(size * 42), [ground,bank], brush, .95, 1.85);
}

// Each block has a public side and a service yard. Use the actual space
// behind the buildings, so a curved street can still have a clear cart lane.
export function tradingYard(a, site, x, y, length, depth, isMarket, outer = false) {
  const { put, rect, pick } = a;
  const w = Math.min(37, length - 2);
  const h = Math.min(14, depth - 1);
  if (h < 5 || w < 13) return;
  const step = w / 3;
  if (outer) {
    const delivery = isMarket ? 'transit-supplies' : 'transit-hay';
    const scale = Math.min(1.75, h / 5.2, w / 12);
    rect('gravel', x, y, w, h).blend = .8;
    put(delivery, x - .21 * w, y, -9, scale);
    put(isMarket ? 'city-commerce-bales' : 'field-hay-bale', x + .24 * w, y + .13 * h, 5, scale);
    put(isMarket ? 'transit-cargo' : 'field-hay-bale', x + .21 * w, y - .2 * h, -8, scale);
    put('west-hitching-rail', x, y - .35 * h, 0, scale);
    put('lantern', x + .44 * w, y, 0, 1.6).light = { nightOnly:true };
  } else if (isMarket) {
    const goods = {
      horses:'trade-leatherworker-display', cattle:'leather', logging:'woodpile', grain:'field-grain-sacks',
      gold:'west-gold-pan', fish:'trade-fishmonger-display', ferry:'transit-cargo', orchard:'home-apple-basket',
      textiles:'cloth', silver:'transit-ore', stone:'field-hammer', oil:'barrel', coal:'city-industrial-coal',
      copper:'transit-ore', salt:'sack', trade:'trade-general-wares',
    };
    const tile = site.theme === 'bayou' ? 'boardwalk' : site.capital ? 'brickroad' : 'dirt';
    const awnings = ['teal','red','moss','linen','blue'];
    const count = w >= 29 ? 3 : 2;
    const market = rect(tile, x, y, w, h);
    market.name = 'Saturday market';
    market.blend = .55;
    for (let i = 0; i < count; i++) {
      const u = x + w * ((i + .5) / count - .5);
      const scale = Math.min(2.1, h / 4.2, w / count / 4.2);
      put('city-market-tent', u, y - .12 * h, 0, scale).fabric = pick(awnings);
      put([goods[site.specialty], 'produce', 'trade-outfitter-display'][i], u, y + .25 * h, 0, scale * .84);
    }
    put('lantern', x + .47 * w, y + .38 * h, 0, 1.5).light = { nightOnly:true };
  } else if (['snow','mountain','timber','canyon','desert'].includes(site.theme)) {
    const material = ['snow','mountain','timber'].includes(site.theme) ? 'needles' : 'dirt';
    a.oval(material, x, y, w / 2, h / 2).blend = .6;
    const size = Math.min(1.95, h / 4.35, step / 4.4);
    put('field-traveller-tent', x - step, y, -10, size);
    put('field-lean-to', x + step, y, 15, size);
    put('campfire', x, y, 0, size).name = 'Wagon camp';
    for (const sign of sides) put('field-log-seat', x + size * 1.7 * sign, y, sign * 88, size * .85);
    put('field-firewood', x, y - h * .37, 8, size * .85);
  } else if (['bayou','delta'].includes(site.theme)) {
    const pond = a.poly('water', regular(x, y, w / 2, 16, 0, h / 2)
      .map(([u,v]) => [x + (u - x) * (.8 + .2 * a.random()), y + (v - y) * (.7 + .3 * a.random())]));
    pond.name = 'Backwater';
    put('transit-canoe', x, y, 7, Math.min(h / 3.7, 2.2));
    for (const s of sides) {
      put('wild-swamp-rushes', x + s * step, y + s * h * .28, s * 30, 2.1);
      put('wild-swamp-pads', x + s * step, y - s * h * .21, s * 19, 1.5);
    }
  } else {
    const orchard = site.theme === 'orchard';
    rect(orchard ? 'blossom' : 'cornfield', x, y, w, h).blend = .4;
    for (const s of sides) {
      const fence = put('field-rail-fence', x + s * w * .27, y + h / 2, 0, 1.85);
      fence.w = w * .43;
      put(orchard ? 'wild-autumn-apple' : 'field-haystack', x + s * step, y, 0, Math.min(h / 4.5, 2.75));
    }
    put(orchard ? 'field-grain-cart' : 'west-windpump', x, y, 0, Math.min(h / 3.75, 2.4));
  }
}

export function common(a, site, x, y) {
  const { put, poly } = a;
  const radius = site.capital ? 8.6 : site.hub ? 7.5 : 6.1;
  const center = site.capital ? 'city-residential-well' : a.pick(['west-windpump','well']);
  const pad = (r, style) => poly(style, regular(x, y, r, 12, 15, r * .8));
  pad(radius, site.capital ? 'brickroad' : 'gravel').name = 'Market square';
  pad(radius - .7, site.capital ? 'flagstone' : 'boardwalk');
  put(center, x, y, 0, center === 'west-windpump' ? 1.75 : 2).name = 'Town well';
  for (const s of sides) {
    put('trough', x + s * (radius - 1.45), y, 90, 1.3);
    put(s > 0 ? 'bucket' : 'rope-coil', x + s * (radius - 2), y + s * 2.6);
    if (site.hub) put('bench', x, y + s * (radius * .8 - 1.1), s < 0 ? 180 : 0, 1.5);
    a.light(x + s * (radius - 2.2), y - s * 2.65, 1.55).light = { nightOnly:true };
  }
}

export function railway(a, site, crossing, station) {
  const { put, rect, plan } = a;
  const x = station.x, direction = x < crossing ? 1 : -1;
  const y = 5;
  rect('gravel', plan.width / 2, y, plan.width, 5.2).name = 'Rail bed';
  for (let u = 4; u < plan.width; u += 8)
    put(u === crossing ? 'transit-level-crossing' : 'transit-track', u, y, 0, 2);
  const deck = rect('boardwalk', x, 10.1, 39, 5.6);
  Object.assign(deck, { name:site.station + ' platform', structure:'platform', elevation:2, walkable:true });
  for (const i of [-1, 0, 1]) {
    put(i === 0 ? 'transit-station-canopy' : i === direction ? 'transit-platform' : 'transit-freight-platform',
      x + i * 12, 10.1, 0, 2);
  }
  // The walks come around the depot. Keep the centre of the roof clickable.
  for (const s of sides) {
    const u = x + s * (station.w / 2 + 1.8);
    a.line('boardwalk', 3.4, [u, 12], [u, station.y + station.h / 2 + 2]);
    put('lantern', x + s * 18.5, 11.6, 0, 1.6).light = { nightOnly:true };
  }
  put('transit-semaphore', crossing + 6 * direction, 8.7, 0, 1.7);
  put('transit-station-time', x + 7 * direction, 10.5, 0, 1.6);
  put('west-water-tower', x - 24 * direction, 11.8, 0, 1.7);
  put('transit-cargo', x - 13 * direction, 11.2, 0, 1.25);
  let head = crossing - direction * 7.5;
  for (const car of ['locomotive','tender','coach', site.hub ? 'coach' : 'boxcar']) {
    const body = put('transit-' + car, head, y, direction === 1 ? 0 : 180, 1.87);
    body.x -= direction * body.w / 2;
    head -= direction * body.w;
  }
}

// Ferry and fishing settlements keep their working waterfront together
// below the residential lane. The road continues on a planked causeway.
export function waterfront(a, crossing, site) {
  const { width:w, height:h } = a.plan;
  const { line, put, poly, random } = a;
  const bank = Array.from({ length:18 }, (_, i) => [i * w / 17, h - 14 - random() * 6]);
  for (const [style, inset] of [['pebbles',0],['water',2],['deepwater',8]]) {
    const coast = bank.map(([x,y]) => [x, y + inset]);
    poly(style, [...coast, [w,h], [0,h]]).blend = .3;
  }
  if (site.specialty === 'ferry') put('transit-paddler', crossing + 15, h - 6, 0, 1.6);
  a.walk([crossing, h - 23], [crossing, h], 7.5, 'boardwalk', 3, 'River causeway');
  for (const s of sides) {
    const x = crossing + 31 * s;
    line('boardwalk', 4.5, [x, h - 23], [x, h - 6]);
    put('transit-pier', x, h - 6.25, 0, 2.15);
    put('city-harbour-crane', x + 4 * s, h - 6.7, 0, 1.4);
    put('transit-skiff', x - 5 * s, h - 11.7, 90 + 5 * s, 1.4);
    put('transit-canoe', x + 10 * s, h - 7, 80 - 12 * s, 1.65);
    put('west-hitching-rail', x + 2.7 * s, h - 21.5, 0, 1.5);
    put('lantern', x - 1.4 * s, h - 8.2, 0, 1.6);
    for (const i of [-3,-2,2,3]) put('reeds', x + 6 * i, h - 16.8, random() * 90, 1.6);
  }
}

export function yard(a, specialty, x, y, facing) {
  const { put, rect } = a;
  const mine = ['silver','copper','gold','coal','stone'].includes(specialty);
  const farm = ['grain','orchard','textiles'].includes(specialty);
  rect(mine ? 'shale' : 'dirt', x, y, 21, 17).blend = .35;
  if (mine) {
    put('west-headframe', x, y, facing, 3.25).name = 'Mine winding gear';
    for (const s of sides) {
      put('wild-badlands-ore', x + s * 7.4, y - 3.4, -12, 1.8);
      put('transit-ore', x + s * 6.8, y + 3.7, 6, 1.7);
    }
    put('field-pickaxe', x + 8.3, y + 6, 14, 1.5);
  } else if (farm) {
    const crop = specialty === 'grain' ? 'cornfield' : specialty === 'orchard' ? 'orchardgrass' : 'cottonfield';
    rect(crop, x, y, 19.5, 15);
    for (const dx of [-7, -2, 3]) for (const dy of [-4, 2])
      put(specialty === 'orchard' ? 'wild-autumn-apple' : specialty === 'grain' ? 'field-wheat' : 'field-furrows',
        x + dx, y + dy, 0, 1.4);
    put('west-windpump', x + 7, y + 4, 0, 1.6);
    put('field-grain-cart', x + 7, y - 4, -15, 1.6);
  } else if (specialty === 'logging') {
    for (const dx of [-7,-1,5]) {
      put('city-industrial-timber', x + dx, y + 4, 0, 1.75);
      put('stump', x + dx, y - 3, 0, 1.95);
      put('field-axe', x + dx, y - 3, dx * 4, 1.5);
    }
    put('transit-wagon', x + 3, y, 3, 1.35);
  } else {
    put('west-corral', x, y, facing, 2.8).name = 'Stock pen';
    for (const s of sides) {
      put('west-saddle-horse', x + s * 3.8, y + s, facing + s * 17, 1.7);
      put('field-hay-bale', x + s * 6.6, y + 4.8, s * 9, 1.45);
    }
    put('trough', x, y + 4.6, 0, 1.6);
  }
  put('lantern', x - 9, y - 7.5, 0, 1.5).light = { nightOnly:true };
}
