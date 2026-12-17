import { north, south, east, west } from './district-art.mjs';

export const artisans = {
  key: 'artisans', name: 'Artisans', title: 'The Millrace', asset: 'anvil',
  description: 'Waterwheels drive a row of workshops. Beyond the millrace, ore carts run between the foundry and the smiths’ yards.',
  ground: 'gravel', lane: 'oldroad', grove: ['shrub', 'stump', 'boulder'],
  sites: [
    ['spindle-and-hem', 'clay', 12, 11, 17, south, 22],
    ['madder-house', 'court', 33, 11, 17, south, 22],
    ['kiln-and-kestrel', 'forge', 51, 11, 15, south, 22],
    ['brass-orbit', 'dome', 78, 11, 15, south, 22],
    [['oriole-strings', 'jackdaw-toyworks'], ['slate', 'pine'], 96, 11, 16, south, 22],
    ['keystone-yard', 'guild', 116, 10, 19, south, 22],
    ['hazelshoe', 'forge', 11, 62, 16, north, 48],
    ['silent-chime', 'guild', 35, 62, 20, north, 48],
    ['coalheart', 'keep', 93, 62, 20, north, 48],
    ['keyhole', 'slate', 117, 62, 14, north, 48],
    ['redwheel', 'clay', 14, 85, 21, north, 74],
    ['soot-and-spoke-smithy', 'forge', 40, 85, 19, north, 74],
    ['malt-and-marrow', 'tavern', 86, 85, 21, north, 74],
    [['gilded-wren', 'cinderbell'], 'forge', 113, 85, 19, north, 74],
  ],
  draw({ items, rect, road, row, oval, put, lamp, bridge, landmark }) {
    rect('clay', 32, 13, 64, 26);
    rect('field', 96, 13, 64, 26);
    road('oldroad', 8, [64, 0], [64, 96]);
    road('oldroad', 8, [0, 48], [128, 48]);
    for (const y of [22, 74]) road('track', 5, [3, y], [125, y]);
    for (const x of [22, 106]) road('dirt', 4, [x, 7], [x, 91]);
    for (const [style, h] of [['shale', 16], ['boardwalk', 14], ['water', 10], ['deepwater', 5]])
      rect(style, 64, 35, 128, h);
    for (const x of [22, 64, 106]) bridge(x, 35, 17, x === 64 ? 8 : 5, true);
    for (const x of [10, 37, 89, 118]) {
      rect('walnut', x, 34, 3.2, 13);
      put('sluice-wheel', x, 34, 0, 2.85);
      put('foundry-wheel', x, 28, 0, 1.6);
      put('workbench', x, 41, 0, 1.7);
    }
    row('silk-bolts', 14.5, 27, 4, 4.65, 0, 1.75);
    row('loom', 3, 27, 2, 3.4, 0, 1.4);
    row('urn', 42, 27, 6, 2.5, 0, 2.4);
    row('sawhorse', 72, 27, 3, 5.4, 0, 1.55);
    row('woodpile', 94, 27, 3, 4.1, 0, 1.65);
    row('boulder', 111, 27, 2, 3.3, 0, 1.42);
    row('crate', 122, 27, 3, 2, 0, 1.72);
    for (const x of [49, 79]) {
      rect('ashland', x, 62, 7, 18);
      row('boulder', x, 57, 3, 0, 5, 1.85);
      row('geode', x+1, 59, 2, 0, 6, 1.4);
    }
    for (const y of [47, 49, 73, 75]) rect('walnut', 64, y, 81, .32);
    items(['mine-cart', 36, 48, 0, 1.65], ['mine-cart', 83, 48, 0, 1.7], ['mine-cart', 89, 48, 0, 1.7],
      ['mine-cart', 56, 74, 0, 1.8], ['mine-cart', 73, 74, 0, 1.8], ['cart', 23, 64, 6, 1.55],
      ['covered-wagon', 100, 82, -2, 1.5], ['bellows', 58, 64, -35, 1.8], ['anvil', 70, 64, -20, 1.85]);
    oval('brickroad', 64, 61, 10);
    oval('shale', 64, 61, 8.5);
    oval('lava', 64, 61, 5.5);
    oval('ashland', 64, 61, 4.1);
    landmark('The Common Forge', 'The night crew has stamped a tiny sun into the rim of every cauldron in the yard.',
      'forge', 64, 61, 0, 2.6);
    for (const x of [56, 72]) for (const y of [54, 68]) lamp(x, y, 1.8);
    for (const x of [55, 73]) {
      row('woodpile', x, 82, 4, 0, 2.85, 1.9);
      put('barrel', x, 93, 0, 1.7);
    }
  },
};

export const gardens = {
  key: 'gardens', name: 'Gardens', title: 'Waterlily Green', asset: 'flowers',
  description: 'Footbridges meet at an island pavilion. Orchard paths wind past the rose beds, an apothecary and a winter conservatory.',
  ground: 'meadow', lane: 'trail', grove: ['tree', 'tree', 'pine', 'shrub'],
  sites: [
    ['three-furrows', 'thatch', 13, 10, 19, south, 21],
    ['rainbell-flower-house', 'pine', 35, 11, 16, south, 21],
    ['regents-garden', 'dome', 91, 12, 23, south, 24],
    ['neroli-and-rain', 'clay', 115, 11, 15, south, 23],
    ['under-apple-hill', 'pine', 13, 33, 16, east, 25],
    ['yarrow-cloister', 'guild', 115, 34, 18, west, 102],
    ['pippin-press', 'tavern', 13, 62, 17, east, 25],
    ['blue-poppy-apothecary', 'slate', 115, 62, 15, west, 102],
    ['orchard-rest', 'tavern', 14, 85, 20, north, 74],
    ['briarbell-cottage', 'pine', 37, 85, 17, north, 74],
    [['clover-kettle', 'marmalade'], ['clay', 'thatch'], 90, 85, 18, north, 74],
    ['willow-cloister', 'court', 115, 85, 20, north, 74],
  ],
  draw({ put, items, road, oval, ring, row, bridge, lamp, landmark }) {
    road('trail', 8, [0, 48], [14, 48], [23, 52], [38, 48], [90, 48], [105, 45], [115, 48], [128, 48]);
    road('trail', 8, [64, 0], [64, 11], [61, 22], [64, 38], [64, 64], [68, 77], [64, 86], [64, 96]);
    road('trail', 4, [5, 21], [28, 22], [44, 18], [63, 24], [89, 23], [120, 23]);
    road('trail', 4, [6, 74], [40, 74], [62, 72], [85, 76], [118, 73]);
    road('trail', 5, [22, 20], [28, 33], [21, 49], [26, 63], [23, 77]);
    road('trail', 5, [105, 21], [100, 34], [106, 49], [102, 62], [104, 78]);
    // Four different kitchen gardens and rose beds around the central pool.
    for (const [x, y, flower] of [[39, 33, 'flowers'], [89, 35, 'garden'], [39, 62, 'garden'], [89, 62, 'flowers']]) {
      oval('trail', x, y, 11.6, 10.8);
      oval('grass', x, y, 10, 9.5);
      ring('hedge', x, y, 8.25, 12, 1.43, 15);
      ring(flower, x, y, 5.6, 9, 1.5, 20);
      oval('sandstone', x, y, 3.5);
      put(flower === 'flowers' ? 'tree' : 'lotus-font', x, y, 0, flower === 'flowers' ? 1.9 : 1.52);
      for (const side of [-1, 1]) lamp(x+side*7.8, y, 1.4);
    }
    oval('mossland', 64, 48, 19, 22);
    oval('pebbles', 64, 48, 18, 21);
    oval('water', 64, 48, 17.4, 20.1);
    oval('deepwater', 64, 48, 12.6, 15.4);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      put('lily-pads', 64 + 10 * dx, 48 + 11 * dy, 40 * dx, 2.2);
      put('lily-pads', 64 + 7 * dx, 48 + 14 * dy, 27 * dy, 1.56);
      put('reeds', 64 + 14 * dx, 48 + 10 * dy, 32 * dx, 1.7);
    }
    oval('grass', 64, 48, 8.7);
    oval('sandstone', 64, 48, 7.3);
    for (const d of [-1, 1]) {
      bridge(64 + d * 13, 48, 13, 5);
      bridge(64, 48 + d * 14.5, 16, 5, true);
    }
    landmark('The Lily Pavilion', 'A set of wet footprints climbs out of the pond every morning and ends at the tea tray.',
      'pavilion', 64, 48, 0, 2.35);
    ring('flowers', 64, 48, 6.9, 4, 1.65, 45);
    for (const x of [48, 55, 73]) {
      row('tree', x, 4, 3, 0, 5.7, 1.63);
      row('tree', x, 82, 3, 0, 5.3, 1.52);
    }
    items(['rowboat', 76, 43, 31, 1.45], ['picnic-table', 34, 44, -15, 1.28],
      ['fruit', 34, 44, 0, 1.23], ['picnic-table', 94, 52, -7, 1.3], ['tea-service', 94, 52]);
  },
};

export const temple = {
  key: 'temple', name: 'Temple', title: 'The Sunward Steps', asset: 'sun-banner',
  description: 'A processional avenue of twelve lights leads between reflecting pools, a cathedral, pilgrim lodgings and cloister gardens.',
  ground: 'grass', lane: 'sandstone', grove: ['pine', 'tree', 'shrub'],
  sites: [
    ['willow-cloister', 'court', 16, 14, 25, east, 30],
    ['twelve-lights', 'dome', 45, 14, 25, south, 28],
    ['sunspoke-sanctuary', 'guild', 83, 14, 24, south, 28],
    ['last-ascent', 'court', 112, 14, 23, west, 98],
    ['yarrow-cloister', 'pine', 13, 35, 16, east, 27],
    ['thimblewick-candle-kiosk', 'clay', 116, 35, 13, west, 101],
    ['greywreath-monuments', 'slate', 13, 62, 15, east, 27],
    ['orchard-bell-infirmary', 'pine', 115, 62, 17, west, 101],
    ['mourners-end', 'slate', 15, 84, 19, north, 72],
    ['veiled-choir', 'spire', 43, 83, 18, north, 70],
    ['hearth-hospital', 'guild', 84, 84, 23, north, 70],
    [['hearthspring-baths', 'blue-hammam'], 'dome', 112, 84, 21, north, 72],
  ],
  draw({ put, rect, road, oval, row, ring, landmark }) {
    rect('flagstone', 64, 48, 84, 50);
    for (const x of [30, 98]) road('sandstone', 4, [x, 4], [x, 91]);
    for (const y of [28, 70]) road('sandstone', 5, [6, y], [122, y]);
    rect('brickroad', 64, 48, 12, 96);
    rect('marble', 64, 48, 8, 96);
    rect('sandstone', 64, 48, 1, 96);
    rect('sandstone', 64, 48, 128, 8);
    for (const d of [-1, 1]) for (const side of [-1, 1]) {
      const x = 64 + side * 24, y = 48 + d * 11;
      rect('marble', x, y, 23, 10);
      rect('water', x, y, 21.7, 8.7);
      rect('deepwater', x, y, 19, 6);
      put('lotus-font', x, y, 0, 1.5);
      for (const px of [x-8, x+8]) {
        put('lily-pads', px, y + d, 0, 1.45);
        put('column', px, y - d*6, 0, 1.7);
      }
      for (let i = 0; i < 3; i++) {
        const py = 48 + d * (17 + i * 10);
        put('column', 64 + side*5.7, py, 0, 2.32);
        put('brazier', 64 + side*5.7, py, 0, 1.58);
      }
    }
    for (const x of [25, 103]) {
      for (const y of [41, 55]) put('sun-banner', x, y, 0, 2.1);
      for (const y of [34, 62]) row('flowers', x, y - 2, 3, 0, 2.4, 1.2, 90);
    }
    for (const x of [31, 40, 49, 79, 88, 97]) {
      put('bench', x, 66, 0, 2);
      put('shrub', x+3.6, 66, 0, 1.7);
    }
    oval('brickroad', 64, 48, 14);
    oval('marble', 64, 48, 12.5);
    ring('mosaic', 64, 48, 10.4, 12, .98, 15);
    oval('sandstone', 64, 48, 8);
    oval('tile', 64, 48, 6);
    ring('candles', 64, 48, 5, 12, 1.56, 15);
    landmark('Saint Without a Name', 'Each of the twelve lamps casts the same shadow. At sunset it points to a different pilgrim.',
      'statue', 64, 48, 0, 4);
    for (const x of [4, 124]) for (const y of [31, 64])
      row('pine', x, y-3, 3, 0, 4.8, 1.75);
  },
};

export const noble = {
  key: 'noble', name: 'Noble', title: 'The Gilded Crescent', asset: 'crown',
  description: 'Two carriage drives circle a boating lake beneath the palace terraces. A marble causeway connects the grand estates.',
  ground: 'meadow', lane: 'flagstone', grove: ['tree', 'shrub'],
  sites: [
    ['palace-of-bells', 'keep', 19, 13, 29, south, 27],
    ['birdsong-house', 'tavern', 46, 12, 20, south, 25],
    ['regents-garden', 'court', 82, 12, 21, south, 25],
    ['opal-palace', 'dome', 110, 13, 28, south, 27],
    ['facets-of-amber', 'slate', 11, 35, 15, east, 23],
    ['gilded-wren', 'forge', 117, 35, 15, west, 105],
    [['ruby-vault', 'foxglove-club'], 'tavern', 11, 61, 17, east, 23],
    ['neroli-and-rain', 'clay', 117, 61, 15, west, 105],
    ['swansmere-manor', 'court', 17, 83, 25, north, 69],
    ['swans-court', 'guild', 45, 84, 23, north, 71],
    [['blue-hammam', 'orange-blossom-court'], 'dome', 83, 84, 22, north, 71],
    ['thornbar-manor', 'keep', 111, 83, 26, north, 69],
  ],
  draw({ items, put, rect, road, oval, row, lamp, landmark }) {
    oval('grass', 64, 48, 46, 27);
    for (const d of [-1, 1]) {
      const y = 48 + d * 23;
      road('sandstone', 6, [15, y - d*4], [38, y], [64, y], [90, y], [113, y-d*4]);
      road('flagstone', 8, [0, 48], [13, 48], [22, 48], [34, y], [64, y], [94, y], [106, 48], [115, 48], [128, 48]);
      for (const x of [23, 105]) road('oldroad', 4, [x, 48], [x, y-d*3]);
      for (const x of [31, 97]) {
        put('tree', x, 48 + d*17, 0, 1.95);
        put('flowers', x, 48 + d*13.8, 0, 1.9);
      }
      for (const x of [42, 51, 77, 86]) {
        put('tree', x, 48 + d*17.6, 0, 1.7);
        put('bench', x, 48 + d*14.5, 0, 1.97);
      }
    }
    oval('brickroad', 64, 48, 35, 13.8);
    oval('marble', 64, 48, 34, 12.9);
    oval('water', 64, 48, 33, 12);
    oval('deepwater', 64, 48, 24, 9);
    for (const x of [41, 87]) {
      oval('marble', x, 48, 5.6);
      put('fountain', x, 48, 0, 3.25);
    }
    items(['rowboat', 52, 43, 73, 2.1], ['rowboat', 76, 53, -92, 1.85],
      ['covered-wagon', 36, 67, -124, 1.7], ['covered-wagon', 92, 28, -58, 1.8]);
    rect('sandstone', 64, 48, 12, 96);
    rect('marble', 64, 48, 8, 96);
    for (const y of [5, 91]) rect('flagstone', 64, y, 8, 10);
    rect('marble', 64, 48, 10.4, 30).structure = 'bridge';
    for (const x of [59, 69]) {
      for (const y of [13, 26, 35, 61, 70, 83]) {
        put('column', x, y, 0, 2.5);
        lamp(x, y);
      }
      for (const y of [4, 91]) put('sun-banner', x + (x-64)*.4, y, 0, 2.15);
    }
    for (const x of [29, 99]) for (const y of [42, 54])
      row('hedge', x, y-2, 2, 0, 3.9, 1.38, 90);
    oval('brickroad', 64, 48, 6.3);
    oval('tile', 64, 48, 5.5);
    landmark('The Crown on the Water', 'The painted crown is solid brass. One of its seven stones opens a narrow hatch in the bridge.',
      'crown', 64, 48, 0, 6.45);
  },
};
