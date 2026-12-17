import { north, south, east, west } from './district-art.mjs';
import { shape } from './model.mjs';

export const arcane = {
  key: 'arcane', name: 'Arcane', title: 'The Starwell', asset: 'astral-dial',
  description: 'Observatories and spell towers orbit a star-shaped court. Follow the glowing stones to the academy or the arcane forge.',
  ground: 'gloom', lane: 'night', grove: ['geode', 'mushrooms', 'boulder'],
  sites: [
    ['meridian-society', 'guild', 14, 11, 19, south, 23],
    ['asterglass', 'spire', 44, 13, 19, west, 30],
    ['joined-moons', 'dome', 84, 13, 22, east, 98],
    ['starwell-observatory', 'spire', 115, 12, 17, south, 23],
    ['blue-fire', 'forge', 12, 34, 16, south, 48],
    ['moonblind-arcana', 'slate', 30, 34, 16, south, 48],
    ['ninth-orbit', 'guild', 104, 35, 18, west, 92],
    ['wrenwick', 'spire', 18, 63, 16, east, 31],
    ['brass-orbit', 'dome', 101, 62, 15, north, 48],
    [['dogear-and-daughter', 'crooked-cabinet'], 'slate', 118, 62, 13, north, 48],
    [['blue-poppy-apothecary', 'yarrow-cloister'], 'pine', 13, 85, 17, north, 74],
    ['cloud-academy', 'keep', 43, 82, 24, west, 28],
    ['veiltower', 'spire', 84, 83, 18, east, 98],
    ['veiled-choir', 'guild', 113, 85, 20, north, 74],
  ],
  draw({ items, rect, poly, road, oval, ring, row, put, landmark }) {
    // The azimuth lines meet the perimeter of the dial at eight compass points.
    for (const [x, y] of [[30, 14], [98, 14], [30, 82], [98, 82]]) {
      road('night', 6, [64, 48], [x, y]);
      road('sandstone', .6, [64, 48], [x, y]);
      oval('shale', x, y, 4.25);
      put('magic-circle', x, y, 0, 1.7);
    }
    for (const x of [30, 98]) {
      const end = x === 30 ? 4 : 124;
      road('shale', 4, [end, 23], [x, 23]);
      road('shale', 4, [end, 74], [x, 74]);
    }
    rect('night', 64, 48, 128, 9);
    rect('night', 64, 48, 9, 96);
    for (const x of [60, 64, 68]) rect('sandstone', x, 48, .42, 96);
    for (const y of [44, 48, 52]) rect('sandstone', 64, y, 128, .42);
    for (const [x, y] of [[31, 59], [118, 33]]) {
      oval('night', x, y, 7.5);
      oval('ice', x, y, 5);
      put('ice-prism', x, y, 0, 2.85);
    }
    const star = (radius, style) => poly(style, Array.from({ length: 16 }, (_, i) => {
      const t = i * Math.PI / 8, r = radius * (i % 2 ? .565 : 1);
      return [64 + Math.sin(t) * r, 48 - Math.cos(t) * r];
    }));
    oval('shale', 64, 48, 27);
    oval('night', 64, 48, 26);
    oval('gloom', 64, 48, 22);
    ring('crystals', 64, 48, 24.3, 24, 1.55, 7.5);
    star(23, 'sandstone');
    star(21.3, 'night');
    ring('orb', 64, 48, 16.8, 8, 2.4);
    oval('sandstone', 64, 48, 10.4);
    oval('gloom', 64, 48, 9.6);
    put('magic-circle', 64, 48, 0, 4.7);
    landmark('The Wandering Hour', 'The dial has a thirteenth hour. A chalk mark moves from one observatory roof to another whenever it chimes.',
      'astral-dial', 64, 48, 0, 3.2);
    for (const x of [57.5, 70.5]) for (const y of [4, 77])
      row('crystals', x, y, 4, 0, 4.9, 1.65);
    items(['astrolabe', 94, 24, 0, 2.2], ['telescope', 32, 70, 110, 2],
      ['moon-mirror', 23, 23, 27, 1.6], ['telescope', 93, 73, -40, 2]);
  },
};

export const military = {
  key: 'military', name: 'Military', title: 'Stagwatch Bastion', asset: 'roof-keep',
  description: 'Four open gates lead to a drill ground, tent lines, a fortified hall, a gaol and the watch infirmary.',
  ground: 'shale', lane: 'cobble',
  sites: [
    ['salt-lock', 'keep', 16, 15, 20, south, 26],
    ['ink-court', 'guild', 43, 15, 22, south, 26],
    ['thornbar-manor', 'keep', 84, 15, 23, south, 26],
    ['quickpost', 'slate', 112, 15, 18, south, 26],
    ['keyhole', 'forge', 15, 35, 14, east, 26],
    ['orchard-bell-infirmary', 'court', 113, 35, 15, west, 102],
    ['lantern-and-leash', 'pine', 15, 61, 14, east, 26],
    [['redwheel', 'hazelshoe'], 'forge', 113, 61, 15, west, 102],
    ['wayfarers-hall', 'keep', 17, 81, 21, north, 70],
    ['red-beam-hall', 'clay', 44, 81, 20, north, 70],
    [['blackcap', 'shale-sleep'], 'tavern', 84, 81, 21, north, 70],
    ['keystone-yard', 'guild', 111, 81, 20, north, 70],
  ],
  draw({ add, put, items, rect, road, row, oval, landmark }) {
    rect('gravel', 64, 48, 120, 88);
    rect('dirt', 64, 48, 80, 46);
    rect('field', 64, 48, 67, 36);
    for (const x of [26, 102]) road('track', 5, [x, 26], [x, 70]);
    for (const y of [26, 70]) road('track', 5, [7, y], [121, y]);
    rect('cobble', 64, 48, 128, 8);
    rect('cobble', 64, 48, 8, 96);
    // Continuous wall segments stop short of every gate. The openings
    // remain usable under the same sight and movement rules as indoor walls.
    for (const x of [4, 124]) for (const y of [23, 73])
      add(shape('wall', x, y, 38, 1.7, 90, { style: 'stone' }));
    for (const y of [4, 92]) for (const x of [31, 97])
      add(shape('wall', x, y, 54, 1.7, 0, { style: 'stone' }));
    for (const x of [4, 124]) for (const y of [4, 92]) {
      oval('brickroad', x, y, 4);
      put('column', x, y, 0, 5.3).layerId = 'detail';
      put('brazier', x, y, 0, 2.45).layerId = 'detail';
    }
    for (const x of [4, 124]) for (const y of [41, 55]) {
      put('column', x, y, 0, 3.7).layerId = 'detail';
      put('stag-banner', x + (x < 64 ? 3 : -3), y, 0, 2.1);
    }
    for (const y of [4, 92]) for (const x of [57, 71]) {
      put('column', x, y, 0, 3.7).layerId = 'detail';
      put('stag-banner', x, y + (y < 48 ? 3 : -3), 0, 2.1);
    }
    for (const x of [36, 46, 82, 92]) {
      row('tent', x, 35, 2, 0, 6, 1.75);
      row('tent', x, 55, 2, 0, 6, 1.75, north);
    }
    for (const x of [54, 74]) for (const y of [36, 60]) {
      oval('gravel', x, y, 3.6);
      put('campfire', x, y, 0, 1.9);
      row('bench', x, y-2.1, 2, 0, 4.2, 1.38);
    }
    rect('brickroad', 64, 48, 18, 17);
    rect('flagstone', 64, 48, 16, 15);
    landmark('The Muster Tent', 'Someone has signed in twice for tonight’s watch, in two different hands.',
      'pavilion', 64, 46, 0, 2.2);
    put('chart-table', 64, 52, 0, 1.55);
    for (const x of [58, 70]) for (const y of [42, 54]) put('brazier', x, y, 0, 1.8);
    for (const x of [29, 99]) for (const y of [10, 78]) row('crate', x, y, 5, 0, 2.4, 2);
    items(['covered-wagon', 26, 56, -4, 1.65], ['covered-wagon', 102, 41, 10, 1.8],
      ['cart', 47, 26, 84, 1.65], ['cart', 79, 70, 90, 1.75]);
  },
};

export const slums = {
  key: 'slums', name: 'Slums', title: 'Tallowbank', asset: 'crate',
  description: 'Narrow plank bridges cross a winding drain. Crowded courtyards hide a laundry guild, a locksmith and a cellar ring.',
  ground: 'mud', lane: 'boardwalk', grove: ['stump', 'rubble', 'shrub', 'reeds'],
  sites: [
    ['whistlewood-hut', 'thatch', 10, 11, 13, south, 22],
    ['half-loaf', 'pine', 35, 9, 13, south, 21],
    ['last-penny', 'tavern', 50, 13, 14, south, 22],
    ['thimblewick-candle-kiosk', 'clay', 76, 11, 12, south, 21],
    ['needle-alley', 'thatch', 92, 9, 14, south, 20],
    ['herring-den', 'slate', 113, 13, 18, south, 25],
    ['penny-lock-and-key', 'forge', 12, 35, 14, east, 21],
    ['pennywash-court', 'court', 46, 34, 19, north, 22],
    ['crooked-cabinet', 'pine', 80, 33, 14, south, 45],
    ['velvet-knot', 'slate', 105, 36, 17, west, 92],
    ['cinderbell', 'forge', 13, 62, 16, north, 49],
    [['salt-and-cleaver', 'milkstone-cheesemonger'], 'thatch', 28, 62, 12, north, 50],
    ['keyless-lodge', 'slate', 51, 63, 15, north, 50],
    ['shale-sleep', 'clay', 81, 65, 16, west, 69],
    ['cinder-ring', 'tavern', 112, 61, 19, west, 97],
    [['riverglass-fishmonger', 'tallow-rope-and-sail'], 'pine', 11, 84, 14, north, 75],
    ['mourners-end', 'slate', 44, 85, 17, north, 74],
    ['red-beam-hall', 'thatch', 84, 86, 18, north, 76],
    [['third-lock', 'ferrymans-cup'], 'tavern', 108, 85, 17, north, 73],
  ],
  draw({ items, rect, road, oval, row, put, lamp, bridge, stalls, landmark }) {
    oval('scrub', 90, 16, 30, 14);
    oval('gravel', 94, 58, 33, 21);
    oval('scrub', 46, 73, 19, 20);
    road('dirt', 8, [0, 48], [11, 48], [31, 51], [52, 49], [65, 43], [78, 47], [90, 51], [107, 48], [128, 48]);
    road('oldroad', 8, [64, 0], [64, 10], [61, 28], [63, 48], [69, 61], [62, 78], [64, 86], [64, 96]);
    road('trail', 4, [6, 22], [28, 20], [48, 23], [90, 19], [110, 26], [123, 24]);
    road('track', 4, [4, 76], [29, 73], [50, 75], [79, 78], [101, 73], [123, 75]);
    road('trail', 4, [91, 20], [94, 35], [91, 50], [97, 63], [95, 89]);
    const drain = [[22, 0], [22, 15], [29, 34], [32, 45], [38, 56], [39, 67], [28, 80], [25, 90], [25, 96]];
    for (const [style, size] of [['pebbles', 12], ['swamp', 9.5], ['water', 4]]) road(style, size, ...drain);
    bridge(24, 21, 17, 4.4);
    bridge(34.5, 50, 18, 6);
    bridge(33, 74, 20, 4.2);
    for (const [x, y] of [[25, 7], [21, 16], [27, 31], [32, 39], [35, 58], [42, 65], [27, 84], [22, 91]]) {
      put('reeds', x, y, 17, 2.1);
      put('lily-pads', x+1, y+1.9, -15, 1.35);
    }
    items(['rowboat', 29, 37, -20, 1.7], ['rowboat', 38, 61, 4, 1.6], ['wet-net', 20, 84, 17, 1.6],
      ['cart', 49, 48, 81, 1.52], ['covered-wagon', 92, 35, 7, 1.43], ['campfire', 120, 34, 0, 1.63],
      ['campfire', 57, 85, 0, 1.65], ['tent', 119, 28, 12, 1.72], ['tent', 121, 39, -28, 1.68],
      ['tent', 57, 80, 5, 1.45], ['tent', 56, 91, -24, 1.45], ['woodpile', 121, 86, 84, 2.1]);
    rect('boardwalk', 85, 52, 22, 4);
    stalls(78, 52, ['fish-stall', 'cloth', 'produce'], north);
    row('barrel', 97, 58, 4, 0, 2.4, 1.9);
    row('crate', 100, 57, 3, 0, 2.1, 1.76);
    row('tub', 108, 27, 3, 3, 0, 1.75);
    row('sack', 47, 20, 5, 1.65, 0, 1.64);
    for (const x of [72, 98]) lamp(x, 47, 1.65);
    oval('oldroad', 63, 44, 6);
    landmark('The Dry Well', 'This well has been dry for a generation. Someone is still replacing the rope every spring.',
      'well', 63, 44, 0, 2.45);
    put('rope-coil', 66, 45, 0, 1.56);
  },
};

export const entertainment = {
  key: 'entertainment', name: 'Entertainment', title: 'The Velvet Bowl', asset: 'mask-pair',
  description: 'An open-air theatre fills the green between the opera, music halls, gaming rooms and a row of late-night taverns.',
  ground: 'grass', lane: 'brickroad', grove: ['tree', 'tree', 'shrub'],
  sites: [
    ['mothlight-theatre', 'tavern', 15, 11, 22, south, 24],
    ['gilt-lyre', 'guild', 41, 12, 20, south, 24],
    ['saffron-stage', 'dome', 86, 12, 24, south, 25],
    ['oriole-strings', 'pine', 113, 12, 17, south, 25],
    ['drum-thistle', 'tavern', 14, 35, 18, east, 27],
    ['spindle-and-hem', 'clay', 113, 35, 16, west, 101],
    ['brass-game', 'dome', 14, 62, 18, east, 27],
    ['foxglove-club', 'court', 113, 62, 18, west, 101],
    ['last-encore', 'tavern', 15, 85, 20, north, 73],
    [['ruby-vault', 'black-grape-vintners'], 'slate', 41, 85, 19, north, 73],
    ['swans-court', 'guild', 86, 85, 21, north, 73],
    [['saffron-moon', 'marmalade'], 'tavern', 113, 85, 19, north, 73],
  ],
  draw({ items, put, rect, road, oval, row, lamp, stalls, landmark }) {
    road('brickroad', 8, [0, 48], [128, 48]);
    road('brickroad', 8, [64, 0], [64, 96]);
    for (const d of [-1, 1]) {
      const y = 48 + d * 24;
      road('brickroad', 5, [9, y], [119, y]);
      road('oldroad', 5, [24, 48], [26, y], [64, y + d * 10], [102, y], [104, 48]);
    }
    for (const x of [27, 101]) road('track', 4, [x, 24], [x, 72]);
    oval('brickroad', 64, 48, 28, 26);
    oval('sandstone', 64, 48, 26.8, 24.8);
    oval('flagstone', 64, 48, 25.8, 23.8);
    oval('brickroad', 64, 48, 16, 14);
    // Fan the seats out from the orchestra pit, with a central aisle
    // and two side aisles that continue through the back rows.
    for (const [r, step] of [[15, 18], [18.5, 15], [22, 12]]) {
      for (const side of [-1, 1]) for (let a = step/2+6; a < 86; a += step) {
        const t = side * a * Math.PI/180;
        const x = 64 + r * Math.sin(t), y = 48 + r * Math.cos(t);
        put('bench', x, y, -side * a, 1.67);
      }
    }
    rect('walnut', 64, 40, 32, 14);
    rect('oak', 64, 40, 30, 13);
    rect('tile', 64, 51, 14, 8);
    put('velvet-dais', 64, 39, 0, 3);
    landmark('The Mask of Summer', 'A different face appears beneath the mask each time the audience asks for an encore.',
      'mask-pair', 64, 39, 0, 3.5);
    put('royal-canopy', 64, 31, 0, 3.4);
    for (const x of [58, 70]) {
      put('brazier', x, 35, 0, 1.85);
      put('candelabra', x, 46, 0, 1.6);
      lamp(x, 71, 1.7);
    }
    for (const x of [50, 78]) {
      put('stag-banner', x, 33, 0, 2.2);
      put('brazier', x, 45, 0, 1.8);
    }
    items(['piano', 54, 40, 0, 1.9], ['harp', 73, 39, 20, 2], ['drums', 75, 43, 0, 1.7],
      ['lute', 56, 44, 72, 1.51], ['fiddle', 60, 44, -15, 1.74], ['fiddle', 68, 44, 15, 1.74]);
    for (const x of [34, 94]) {
      stalls(x, 39, ['pie', 'ale-flight', 'fruit'], east, 6);
      stalls(x, 56, ['bread', 'ale-flight', 'cheese'], west, 6);
      for (const y of [43, 53]) lamp(x, y, 1.9);
    }
    for (const x of [55, 73]) {
      row('tree', x, 4, 3, 0, 5.5, 1.47);
      row('tree', x, 82, 3, 0, 5.1, 1.47);
    }
    for (const x of [39, 89]) for (const y of [33, 63]) {
      put('tree', x, y, 0, 1.78);
      put('flowers', x, y + (y < 48 ? 3 : -3), 0, 1.6);
    }
  },
};
