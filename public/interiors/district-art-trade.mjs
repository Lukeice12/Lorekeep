import { north, south, east, west } from './district-art.mjs';

export const market = {
  key: 'market', name: 'Market', title: 'The Copper Fair', asset: 'market-stall',
  description: 'Four rows of awnings surround the wishing fountain. Bakers, vintners and spice merchants face the fair.',
  ground: 'grass', lane: 'oldroad', grove: ['tree', 'shrub', 'tree'],
  sites: [
    ['buttercrust-oven', 'clay', 12, 11, 17, south, 22],
    ['milkstone-cheesemonger', 'thatch', 33, 11, 13, south, 22],
    ['red-saffron-exchange', 'dome', 50, 10, 18, south, 22],
    ['black-grape-vintners', 'guild', 79, 10, 18, south, 22],
    [['neroli-and-rain', 'spindle-and-hem'], ['pine', 'slate'], 96, 11, 13, south, 22],
    ['clover-kettle', 'tavern', 116, 10, 17, south, 22],
    ['milepost-mercantile', 'guild', 13, 34, 18, east, 26],
    ['salt-and-cleaver', 'slate', 115, 34, 16, west, 102],
    ['rainbell-flower-house', 'pine', 13, 62, 16, east, 26],
    ['marmalade', 'tavern', 115, 62, 18, west, 102],
    ['lantern-and-leash', 'slate', 12, 85, 16, north, 74],
    ['thimblewick-candle-kiosk', 'clay', 33, 85, 12, north, 74],
    ['madder-house', 'court', 50, 86, 18, north, 74],
    ['pippin-press', 'thatch', 79, 86, 18, north, 74],
    [['jackdaw-toyworks', 'penny-lock-and-key'], ['slate', 'clay'], 96, 85, 13, north, 74],
    ['quickpost', 'pine', 116, 85, 15, north, 74],
  ],
  draw({ put, items, road, poly, oval, rect, row, ring, lamp, stalls, landmark }) {
    for (const x of [24, 104]) road('track', 4.5, [x, 7], [x, 22], [x < 64 ? 27 : 101, 48], [x, 75], [x, 89]);
    for (const y of [22, 74]) road('oldroad', 5, [7, y], [121, y]);
    poly('brickroad', [[26, 34], [39, 21], [89, 21], [102, 34], [102, 62], [89, 75], [39, 75], [26, 62]]);
    poly('sandstone', [[29, 35], [40, 24], [88, 24], [99, 35], [99, 61], [88, 72], [40, 72], [29, 61]]);
    road('cobble', 8, [0, 48], [128, 48]);
    road('cobble', 8, [64, 0], [64, 96]);
    for (const x of [47, 81]) {
      rect('boardwalk', x, 30, 26, 6);
      rect('boardwalk', x, 66, 26, 6);
    }
    stalls(37.4, 29, ['bread', 'produce', 'cheese', 'pie']);
    stalls(71.4, 29, ['spices', 'cloth', 'fruit', 'silk-bolts']);
    stalls(56.6, 67, ['flowers', 'spices', 'produce', 'herbs'], north);
    stalls(90.6, 67, ['cloth', 'fish-stall', 'fruit', 'bread'], north);
    for (const y of [40, 56]) {
      stalls(33, y, ['produce'], east);
      stalls(95, y, ['spices'], west);
      for (const x of [41, 87]) {
        put('picnic-table', x, y, 0, 1.4);
        put(y < 48 ? 'feast' : 'ale-flight', x, y);
      }
    }
    for (const x of [31, 97]) for (const y of [32, 64]) lamp(x, y, 2.2);
    for (const x of [48, 80]) for (const y of [39, 57]) {
      put('tree', x, y, 0, 1.9);
      put('flowers', x, y + (y < 48 ? 3 : -3), 0, 1.65);
    }
    oval('brickroad', 64, 48, 13);
    oval('flagstone', 64, 48, 11.6);
    ring('bench', 64, 48, 9.2, 4, 1.9, 45);
    ring('flowers', 64, 48, 10.6, 4, 1.75, 45);
    oval('brickroad', 64, 48, 5.5);
    ring('lantern', 64, 48, 5.9, 4, 1.65, 45);
    for (const x of [36, 57, 71, 92]) for (const y of [26, 70]) lamp(x, y, 1.5);
    landmark('Fountain of Small Change', 'Every dawn the same bent copper appears under a different spout.',
      'fountain', 64, 48, 0, 3.1);
    items(['covered-wagon', 26, 38, 6, 1.6], ['cart', 102, 56, -8, 1.7],
      ['barrel', 23, 39, 0, 1.4], ['sack', 24, 40, 0, 1.6], ['crate', 105, 55, 17, 1.6]);
    row('basket', 23, 57, 3, 0, 1.8, 1.6);
    row('cask-rack', 106, 34, 2, 0, 5.5, 1.5, 90);
    for (const x of [4, 124]) for (const y of [26, 69]) {
      put('tree', x, y, 0, 1.98);
      put('shrub', x + Math.sign(64-x)*2.8, y + Math.sign(y-48)*2.6, 0, 1.92);
    }
    for (const x of [23, 105]) for (const y of [4, 92]) {
      put('tree', x, y, 0, 2.15);
      put('shrub', x-3, y, 0, 1.65);
      put('shrub', x+2.25, y + Math.sign(y-48)*1.7, 0, 1.87);
    }
    for (const y of [2, 94]) for (const x of [29, 72]) row('hedge', x, y, 8, 3.65, 0, 1.25);
    for (const y of [43.6, 52.4]) for (const x of [10, 111]) row('flowers', x, y, 4, 2.5, 0, 1.26);
  },
};

export const commercial = {
  key: 'commercial', name: 'Commercial', title: 'Three Bridges', asset: 'scales',
  description: 'Three canal bridges link the factors’ wharves to a banking square, an auction hall and the guild exchange.',
  ground: 'oldroad', lane: 'flagstone',
  sites: [
    ['tide-and-quill', 'slate', 14, 11, 19, south, 23],
    ['quickpost', 'clay', 50, 11, 14, south, 23],
    ['seven-seals', 'keep', 81, 11, 22, south, 23],
    ['ink-court', 'guild', 110, 11, 21, south, 23],
    ['herring-den', 'pine', 13, 34, 17, east, 24],
    ['ledgerhall-bank', 'guild', 51, 35, 15, south, 48],
    ['eight-vaults', 'dome', 110, 35, 18, west, 95],
    ['third-lock', 'tavern', 14, 61, 18, east, 24],
    ['gilded-wren', 'forge', 52, 62, 14, north, 48],
    ['meridian-society', 'court', 110, 62, 19, west, 95],
    ['milepost-mercantile', 'guild', 15, 85, 20, north, 74],
    [['penny-lock-and-key', 'keyhole'], ['slate', 'forge'], 53, 85, 12, north, 74],
    ['swans-court', 'tavern', 82, 85, 22, north, 74],
    [['facets-of-amber', 'black-grape-vintners'], ['dome', 'court'], 111, 85, 20, north, 74],
  ],
  draw({ put, items, rect, oval, road, row, lamp, bridge, landmark }) {
    rect('cobble', 81, 48, 94, 58);
    rect('grass', 79, 48, 25, 45);
    for (const y of [23, 74]) road('brickroad', 5, [0, y], [128, y]);
    for (const x of [24, 95]) road('flagstone', 4.5, [x, 6], [x, 91]);
    road('flagstone', 8, [64, 0], [64, 96]);
    road('flagstone', 8, [0, 48], [128, 48]);
    const canal = [[34, 0], [34, 20], [32, 37], [35, 52], [38, 69], [39, 83], [39, 96]];
    for (const [style, size] of [['boardwalk', 17], ['water', 12], ['deepwater', 7]]) road(style, size, ...canal);
    for (const [x, y] of [[34, 23], [34.5, 48], [38.5, 74]]) bridge(x, y, 21, y === 48 ? 8 : 5);
    items(['rowboat', 35, 10, 5, 1.8], ['rowboat', 31, 32, -12, 1.8], ['rowboat', 37, 61, -22, 2],
      ['rowboat', 40, 87, 2, 1.9], ['covered-wagon', 95, 14, 3, 1.7], ['cart', 24, 57, -3, 1.5]);
    row('crate', 26, 9, 5, 0, 1.85, 1.65);
    row('barrel', 29, 61, 5, .34, 1.75, 1.6);
    row('sack', 45, 59, 3, -.35, 1.8, 1.45);
    row('cask-rack', 29, 82, 2, 0, 5, 1.45, 90);
    for (const x of [71, 87]) for (const y of [29, 67]) {
      put('tree', x, y, x * y % 90, 1.7);
      put('hedge', x, y + Math.sign(48-y)*3, 0, 1.4);
    }
    for (const x of [5, 121]) for (const y of [21, 75]) {
      oval('grass', x, y, 3.4);
      put('tree', x, y, 0, 1.9);
    }
    // A clipped octagonal exchange, inset brass scales and four teller desks.
    for (const [style, size] of [['brickroad', 24], ['marble', 22], ['tile', 19]]) {
      rect(style, 79, 48, size, size);
      rect(style, 79, 48, size, size, 45);
    }
    for (const x of [70, 88]) for (const y of [39, 57]) {
      put('column', x, y, 0, 2.4);
      lamp(x, y, 1.6);
      const tx = x + Math.sign(79 - x) * 2.55, ty = y + Math.sign(48 - y) * 2.55;
      put('desk', tx, ty, (x < 79) === (y < 48) ? -45 : 45, 1.4);
      put('coins', tx, ty);
    }
    oval('brickroad', 79, 48, 5.5);
    oval('sandstone', 79, 48, 4.8);
    landmark('The Honest Balance', 'A public scale accepts every realm’s coin. A fresh seal covers the old calibration mark.',
      'scales', 79, 48, 0, 5.3);
    for (const x of [4, 122]) for (const y of [42, 54]) lamp(x, y);
    for (const x of [99, 121]) for (const y of [31, 62]) {
      oval('grass', x, y, 2.8);
      put('tree', x, y, 0, 1.56);
    }
    for (const y of [1.35, 94.65]) {
      row('hedge', 47, y, 4, 3.67, 0, 1.25);
      row('hedge', 71, y, 6, 3.67, 0, 1.25);
    }
  },
};

export const residential = {
  key: 'residential', name: 'Residential', title: 'Applewick', asset: 'roof-clay',
  description: 'Curving lanes pass a school, terraced homes and a duck pond. The communal ovens and wash yard are just off the green.',
  ground: 'grass', lane: 'trail', grove: ['tree', 'tree', 'shrub', 'pine'],
  sites: [
    ['briarbell-cottage', 'pine', 13, 11, 17, south, 23],
    ['under-apple-hill', 'thatch', 39, 11, 18, south, 23],
    ['red-slate', 'guild', 81, 12, 22, south, 25],
    ['gull-window', 'slate', 111, 11, 17, south, 24],
    ['half-loaf', 'thatch', 12, 34, 14, east, 23],
    ['needle-alley', 'clay', 49, 34, 14, north, 23],
    ['pennywash-court', 'court', 91, 36, 20, south, 50],
    ['buttercrust-oven', 'clay', 116, 35, 14, west, 104],
    ['whistlewood-hut', 'pine', 12, 64, 16, east, 26],
    ['red-beam-hall', 'clay', 41, 62, 20, west, 27],
    ['orange-blossom-court', 'court', 79, 63, 18, north, 50],
    [['marmalade', 'clover-kettle'], 'tavern', 114, 65, 17, north, 50],
    ['three-furrows', 'thatch', 15, 85, 21, north, 75],
    ['mourners-end', ['slate', 'pine'], 42, 85, 18, north, 75],
    ['orchard-bell-infirmary', 'guild', 84, 85, 21, north, 75],
    ['pippin-press', ['pine', 'thatch'], 113, 86, 17, north, 75],
  ],
  draw({ items, rect, road, row, oval, put, lamp, landmark }) {
    oval('meadow', 35, 33, 22, 16);
    oval('field', 31, 80, 29, 13);
    oval('meadow', 94, 65, 24, 16);
    road('track', 8, [0, 48], [13, 48], [30, 52], [53, 45], [72, 48], [96, 52], [117, 48], [128, 48]);
    road('oldroad', 8, [64, 0], [64, 10], [60, 25], [61, 43], [65, 52], [58, 68], [64, 84], [64, 96]);
    road('dirt', 4, [6, 23], [34, 22], [60, 24], [86, 25], [119, 23]);
    road('trail', 5, [4, 76], [29, 74], [60, 76], [96, 74], [121, 76]);
    road('trail', 4, [25, 6], [26, 20], [21, 36], [25, 51], [29, 64], [27, 74]);
    road('trail', 4, [98, 9], [104, 27], [105, 39], [99, 56], [100, 73], [98, 92]);
    oval('pebbles', 32, 34, 9, 8);
    oval('water', 32, 34, 8.3, 7.3);
    oval('deepwater', 33, 33, 5.2, 4.6);
    rect('boardwalk', 31, 41, 4, 6);
    landmark('The Paper Fleet', 'A fleet of folded paper boats circles the pond. Each is made from the same household’s overdue bill.',
      'rowboat', 35, 38, -20, 1.4);
    items(['lily-pads', 29, 31, 26, 1.75], ['lily-pads', 36, 31, 0, 1.4],
      ['reeds', 26, 35, 60, 1.7], ['reeds', 38, 33, 15, 1.5], ['bench', 41, 36, 90, 1.4]);
    for (const x of [53, 69]) for (const y of [40, 57]) lamp(x, y);
    for (const [x, y] of [[54, 12], [93, 65], [29, 86]]) {
      row('garden', x, y - 4.2, 3, 0, 4, 1.8);
      row('hedge', x + 3, y - 5, 4, 0, 3.15, 1.08, 90);
    }
    oval('cobble', 62, 47, 8, 7);
    put('well', 62, 47, 0, 2.35);
    lamp(65, 44, 1.7);
    lamp(59, 50, 1.7);
    items(['bucket', 59, 47, 0, 1.3], ['trough', 66, 50, -19, 1.4],
      ['covered-wagon', 18, 49, 105, 1.5], ['cart', 63, 79, -15, 1.24],
      ['picnic-table', 74, 39, 85, 1.35], ['pie', 74, 39, 0, 1.4],
      ['picnic-table', 74, 32, 86, 1.35], ['tea-service', 74, 32, 0, 1.25]);
    rect('boardwalk', 106, 54, 10, 4);
    items(['tub', 103, 54, 0, 1.9], ['basket', 106, 53.8, 0, 1.8], ['folded-towels', 109, 54, 6, 1.4]);
    for (const x of [6, 47, 78, 113]) row('flowers', x-2.2, 21, 3, 2.3, 0, 1.15);
    for (const [x, y] of [[4, 23], [32, 19], [46, 20], [28, 42], [5, 40], [6, 56],
      [18, 54], [23, 70], [71, 27], [78, 28], [99, 19], [121, 21], [123, 56], [104, 71],
      [70, 71], [55, 87], [70, 83], [72, 92], [101, 90], [124, 92]]) {
      put('tree', x, y, 0, 1.86);
      put('shrub', x-2.3, y+1.9, 0, 1.72);
    }
    row('hedge', 69, 34, 3, 0, 3.65, 1.27, 90);
    row('hedge', 23, 59, 3, 0, 3.5, 1.17, 90);
    items(['trough', 32, 72, -8, 1.4], ['hay', 22, 57, 0, 1.9], ['hay', 22, 61, 0, 1.8],
      ['woodpile', 51, 65, 80, 1.8], ['cider-jug', 74, 40, 0, 1.23], ['basket', 73, 35, 0, 1.6]);
  },
};

export const docks = {
  key: 'docks', name: 'Docks', title: 'Lantern Quay', asset: 'ship-wheel',
  description: 'A lantern causeway divides two tidal basins. Follow the piers to the pilots’ lodge, fish exchange and offshore beacon.',
  ground: 'deepwater', lane: 'boardwalk',
  sites: [
    ['salt-rivet', 'forge', 11, 11, 17, south, 22],
    ['tallow-rope-and-sail', 'thatch', 31, 11, 18, south, 22],
    ['tide-and-quill', 'slate', 50, 11, 16, south, 22],
    ['tideward-hall', 'keep', 80, 11, 21, south, 22],
    ['gull-window', 'slate', 100, 11, 14, south, 22],
    [['quickpost', 'last-penny'], ['pine', 'clay'], 117, 11, 14, south, 22],
    ['gulls-share', 'tavern', 11, 35, 17, south, 48],
    ['riverglass-fishmonger', 'clay', 31, 35, 14, south, 48],
    ['herring-den', 'guild', 49, 34, 19, south, 48],
    ['leadline-lodge', 'guild', 80, 34, 20, south, 48],
    ['ferrymans-cup', 'tavern', 100, 35, 16, south, 48],
    ['needle-alley', 'slate', 117, 35, 14, south, 48],
    ['oarlock-houseboat', 'pine', 32, 79, 15, north, 65],
    ['blacktide', 'spire', 108, 78, 16, north, 65],
  ],
  draw({ items, put, rect, poly, road, row, lamp, bridge, stalls, landmark }) {
    poly('water', [[0, 5], [128, 5], [128, 72], [115, 82], [100, 76], [87, 60], [69, 82], [61, 82],
      [49, 63], [31, 82], [21, 78], [7, 62], [0, 64]]);
    rect('cobble', 64, 27, 128, 54);
    rect('flagstone', 64, 11, 128, 22);
    road('brickroad', 6, [0, 22], [128, 22]);
    road('oldroad', 8, [0, 48], [128, 48]);
    road('oldroad', 8, [64, 0], [64, 51]);
    for (const x of [21, 90]) road('gravel', 3, [x, 4], [x, 51]);
    rect('boardwalk', 64, 54, 128, 6);
    rect('pebbles', 64, 90, 22, 12);
    rect('flagstone', 64, 91, 15, 10);
    bridge(64, 71, 35, 11, true);
    rect('boardwalk', 64, 91, 8, 10);
    for (const x of [8, 32, 48, 81, 108]) {
      const length = x === 8 ? 24 : x === 81 ? 33 : x === 48 ? 20 : 16;
      rect('boardwalk', x, 54 + length/2, 7, length);
      for (const side of [-3.1, 3.1]) {
        row('post', x+side, 57, 4, 0, (length-4)/3, 1.5);
        lamp(x+side, 53+length, 1.65);
      }
      put('rope-coil', x - 1.45, 61, 0, 1.6);
      row('crate', x + 1.55, 57, 3, 0, 1.95, 1.75);
      put('rowboat', x + 6, 66, 4, 2.3);
    }
    rect('boardwalk', 32, 77, 16, 16);
    poly('shale', [[96, 70], [104, 66], [116, 68], [122, 76], [116, 89], [101, 90], [95, 82]]);
    rect('flagstone', 108, 78, 17, 18);
    for (const x of [20, 72, 92, 116]) stalls(x, 54, ['fish-stall'], north);
    row('fish-rack', 37, 54, 3, 5.3, 0, 1.55);
    row('barrel', 76, 54, 5, 1.8, 0, 1.6);
    row('crate', 11, 25, 6, 1.8, 0, 1.65);
    row('wet-net', 102, 25, 4, 4.3, 0, 1.5);
    items(['rowboat', 21, 86, -27, 2.4], ['rowboat', 45, 82, -105, 2.1], ['rowboat', 92, 72, 8, 2.4],
      ['rowboat', 118, 91, 74, 1.85], ['rowboat', 10, 91, -64, 2.1], ['cart', 39, 22, 72, 1.6],
      ['covered-wagon', 88, 47, 86, 1.42], ['boulder', 98, 82, 0, 2.1], ['boulder', 101, 87, 0, 1.52],
      ['boulder', 118, 80, 0, 2], ['brazier', 108, 87, 0, 2.2]);
    landmark('The Turning of the Tide', 'A ship’s wheel stands on dry land. Its spokes turn a quarter round whenever a ship registers a false name.',
      'ship-wheel', 64, 48, 0, 2.75);
    for (const x of [57, 71]) for (const y of [25, 44, 91]) lamp(x, y, 1.9);
  },
};
