// Original encounter scenes. All landforms, props, doors and characters stay individually editable.
const maps = [];
export const wildlands = maps;
const TAU = Math.PI * 2;
function landscape(key, name, description, ground, build, category = 'Wilderness', floors = 1) {
  const w = 44,
    h = 30;
  maps.push({
    key,
    name,
    description,
    w,
    h,
    category,
    floors,
    build(ctx) {
      const { put, level, poly, surface } = ctx;
      const random = (() => {
        let seed = [...key].reduce((n, c) => 31 * n + c.charCodeAt(0), 11);
        return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      })();
      const place = (...groups) =>
        groups.forEach(([asset, ...rows]) => rows.forEach((row) => put(asset, ...row)));
      const ring = (asset, x, y, r, n, s = 1, skip = [], offset = 0) => {
        for (let i = 0; i < n; i++)
          if (!skip.includes(i)) {
            const t = (i * TAU) / n + offset;
            put(asset, x + Math.sin(t) * r, y - Math.cos(t) * r, (t * 180) / Math.PI, s);
          }
      };
      // Hand-positioned, uneven shorelines with deterministic detail.
      const patch = (style, x, y, rx, ry, rough = 0.14) => {
        const points = [];
        for (let i = 0; i < 32; i++) {
          const a = (i * TAU) / 32,
            r = 1 - random() * rough;
          points.push([x + r * rx * Math.cos(a), y + r * ry * Math.sin(a)]);
        }
        return poly(style, points);
      };
      const scatter = (asset, points, scale = 1) =>
        points.forEach(([x, y]) =>
          put(asset, x, y, Math.round(random() * 360), scale * (0.78 + random() * 0.32)),
        );
      const border = (asset, gaps = [], scale = 1) => {
        const open = (x, y) => !gaps.some(([a, b, r]) => Math.hypot(a - x, b - y) < r);
        const points = [];
        for (let x = 3.8; x <= 40.5; x += 3.1)
          for (const y of [3.7, 26.3]) if (open(x, y)) points.push([x + random() * 0.6, y + random() - 0.5]);
        for (let y = 6.9; y < 25; y += 3.1)
          for (const x of [3.8, 40.2]) if (open(x, y)) points.push([x + random() - 0.5, y + random() * 0.6]);
        scatter(asset, points, scale);
      };
      const road = (style, width, ...points) => ctx.trail(style, width, points);
      const start = (name, style) => {
        level(name);
        if (style) surface(1, 1, 42, 28, style);
      };
      const firstLevel = {
        'fog-bell': 'Lighthouse point',
        cormorant: 'Main deck',
        'barrow-field': 'Cemetery',
        magma: 'The crucible',
        'spore-hollow': 'Cavern',
        'crystal-mine': 'Mine galleries',
        'tide-vault': 'Prison',
        'ice-palace': 'Throne hall',
      };
      start(firstLevel[key] || (category === 'Coasts' ? 'Shore' : 'Outdoors'), ground);
      build({ ...ctx, start, place, ring, patch, scatter, border, road });
    },
  });
}
landscape(
  'elderford',
  'Elderford Crossing',
  'A forest river with a timber bridge and a rocky ford',
  'grass',
  ({ road, patch, put, place, border, scatter, npc }) => {
    patch('pine', 10, 7.5, 8, 6);
    patch('pine', 35, 23, 7, 5.8);
    road('dirt', 3.4, [1, 19], [7, 19], [14, 15], [26, 15], [34, 11], [43, 11]);
    road('gravel', 7, [16, 1], [16, 5], [21, 11], [21, 17], [20, 20], [25, 25], [25, 29]);
    road('water', 5.5, [16, 1], [16, 5], [21, 11], [21, 17], [20, 20], [25, 25], [25, 29]);
    road('deepwater', 2.7, [16, 1], [16, 5], [21, 11], [21, 17], [20, 20], [25, 25], [25, 29]);
    border(
      'tree',
      [
        [3, 19, 4],
        [41, 11, 4],
        [16, 2, 6],
        [25, 28, 6],
      ],
      0.94,
    );
    scatter('tree', [
      [8, 9],
      [10, 7],
      [13, 10],
      [9, 24],
      [14, 22],
      [27, 8],
      [30, 7],
      [33, 19],
      [36, 21],
      [33, 23],
      [29, 20],
    ]);
    scatter('reeds', [
      [18, 11],
      [22, 7],
      [24.5, 13],
      [17.7, 18.3],
      [21, 24.5],
      [28, 26],
    ]);
    for (let i = 0; i < 5; i++) put('boulder', 19.7 + i * 1.35, 23 + 0.38 * Math.sin(i * 4), 26 * i, 0.65);
    place(
      ['bridge', [21, 15, 0, 2.52]],
      ['lantern', [16.6, 13], [25.4, 17]],
      ['cart', [11, 15, 35]],
      ['crate', [9, 15.5]],
      ['barrel', [10, 13]],
      ['stump', [28, 18]],
      ['mushrooms', [12, 9], [35, 17]],
    );
    npc(14, 'Tala Reed', 15.3, 17);
  },
);
landscape(
  'pines-camp',
  'Blackpine Outpost',
  'Ranger camp, cookfire, supply wagons and a hidden trail',
  'pine',
  ({ patch, road, place, border, scatter, npc }) => {
    patch('grass', 23, 15, 17, 13, 0.22);
    patch('dirt', 22, 15, 10, 7, 0.25);
    road('dirt', 3, [1, 11], [7, 11], [14, 16], [22, 15], [29, 16], [36, 23], [43, 23]);
    border(
      'pine',
      [
        [3, 11, 3.8],
        [41, 23, 4],
      ],
      1.24,
    );
    scatter(
      'pine',
      [
        [8, 7],
        [11, 8],
        [14, 4.4],
        [32, 5],
        [35, 7],
        [32, 10],
        [39, 16],
        [7, 16],
        [6, 20],
        [10, 24],
        [14, 25],
        [28, 23],
        [34, 26],
      ],
      1.27,
    );
    place(
      ['tent', [13.4, 11, -39, 1.3], [21, 7.8, 7, 1.35], [13.2, 20, -124, 1.2]],
      ['covered-wagon', [32.5, 16, -25, 1.18]],
      ['campfire', [21, 15, 0, 1.42]],
      ['bedroll', [18.4, 12, 53], [24.5, 14, 15], [19, 19, -28]],
      ['woodpile', [23, 19.5]],
      ['stump', [21.8, 12.4], [24, 17]],
      ['luggage', [26, 7.6]],
      ['crate', [28, 8], [29, 9]],
      ['barrel', [27, 10]],
      ['leather', [28, 20, 22]],
      ['rope', [30.7, 18.2]],
      ['lantern', [15, 13.8], [18, 8]],
    );
    npc(14, 'Hollis Fox', 17, 15);
    npc(1, 'Anwen Tor', 27, 15);
  },
);
landscape(
  'moon-henge',
  'Moonwell Grove',
  'A druid circle, standing stones and two crescent pools',
  'pine',
  ({ patch, oval, road, ring, border, place, scatter, npc }) => {
    patch('grass', 22, 15, 17, 13);
    road('field', 2.6, [22, 29], [22, 23], [22, 15]);
    oval('moss', 22, 14, 7.5, 7.5);
    for (const x of [9, 35]) {
      patch('water', x, 14, 3.7, 7, 0.22);
      patch('deepwater', x, 14, 2.4, 5, 0.3);
    }
    ring('boulder', 22, 14, 8, 16, 1.25, [8, 4, 12]);
    ring('column', 22, 14, 5.8, 8, 1.3, [4]);
    ring('candles', 22, 14, 4.3, 8, 1, [4], 0.35);
    place(
      ['magic-circle', [22, 14, 0, 1.72]],
      ['crystals', [22, 14, 0, 1.7]],
      ['lily-pads', [8, 10], [9, 16], [35, 12], [34, 17]],
      ['brazier', [19.7, 23], [24.3, 23]],
    );
    border('tree', [[22, 29, 5]]);
    scatter('shrub', [
      [8, 7],
      [10, 20],
      [13, 21],
      [35, 7],
      [34, 21],
      [29, 23],
      [13, 6],
      [31, 6],
    ]);
    npc(9, 'Ilen of the Moonwell', 22, 18.9);
  },
);
landscape(
  'reedfen',
  'The Crooked Mire',
  'Swamp islands, a stilt hut and winding boardwalks',
  'swamp',
  ({ patch, road, room, door, put, place, scatter, npc }) => {
    patch('water', 21, 15, 20, 13, 0.27);
    for (const [x, y, a, b] of [
      [9, 9, 8, 7],
      [32, 19, 10, 9],
      [11, 24, 7, 4],
      [33, 5, 7, 3],
    ])
      patch('grass', x, y, a, b, 0.2);
    road('oak', 2.3, [11, 9], [21, 9], [21, 19], [32, 19]);
    road('oak', 1.8, [11, 24], [21, 24], [21, 18]);
    room(27, 15, 10, 8, 'walnut');
    door(27, 19, 90);
    place(
      ['cauldron', [32, 18]],
      ['cot', [35.7, 17.1]],
      ['herbs', [28.5, 16]],
      ['sack', [35.7, 22]],
      ['alchemy', [31, 21]],
      ['rowboat', [25, 14, 25]],
      ['tree', [7, 7], [11, 6], [7, 11], [37.8, 24.3]],
      ['chest', [11, 23]],
      ['mushrooms', [10, 10], [13, 25], [34, 6]],
    );
    for (const [x, y] of [
      [15, 8],
      [22, 10],
      [20, 16],
      [23, 20],
      [17, 25],
      [22, 23],
    ])
      put('lantern', x, y);
    scatter('lily-pads', [
      [14, 17],
      [18, 13],
      [29, 11],
      [26, 8],
      [15, 20],
      [8, 18],
      [36, 11],
    ]);
    scatter(
      'reeds',
      [
        [5, 15],
        [15, 12],
        [24, 5],
        [38, 8],
        [24, 24],
        [17, 22],
        [8, 21],
        [32, 12],
        [21, 4],
      ],
      1.42,
    );
    npc(4, 'Nissa Moss', 30, 18.5);
  },
);
landscape(
  'frostmere',
  'Glassmere Lake',
  'A frozen lake with a fishing camp and shifting ice floes',
  'snow',
  ({ patch, road, place, border, scatter, npc }) => {
    patch('ice', 21, 15, 16, 12, 0.18);
    road('deepwater', 1.2, [11, 11], [17, 13], [16, 16], [25, 17], [27, 21], [33, 20]);
    road('deepwater', 0.55, [17, 13], [19, 10], [23, 9]);
    for (const [x, y, r] of [
      [15, 8, 2],
      [13, 17, 2.7],
      [19, 13, 1.3],
      [24, 19, 2.1],
      [28, 12, 3],
      [22, 22, 1.6],
    ])
      patch('snow', x, y, r, r * 0.75, 0.25);
    border(
      'snow-fir',
      [
        [4, 14, 5],
        [40, 11, 5],
      ],
      1.04,
    );
    scatter(
      'boulder',
      [
        [8, 20],
        [9, 22],
        [29, 7],
        [32, 8],
        [26, 24],
        [24, 24],
      ],
      1.1,
    );
    place(
      ['tent', [35.7, 10, -10]],
      ['campfire', [35, 14]],
      ['woodpile', [37, 15]],
      ['rowboat', [11, 12, 16]],
      ['rope', [13, 12]],
      ['fish', [30, 16]],
      ['bucket', [28.5, 16.3]],
      ['crystals', [10, 19], [26, 8]],
    );
    npc(5, 'Brin Coldwater', 29, 14.4);
  },
);
landscape(
  'snow-pass',
  'Wolfstep Pass',
  'A mountain switchback, avalanche shelter and watch posts',
  'gravel',
  ({ poly, road, scatter, room, door, place, npc }) => {
    poly('snow', [
      [1, 1],
      [43, 1],
      [43, 8],
      [35, 7],
      [29, 11],
      [18, 7],
      [17, 10],
      [8, 12],
      [1, 11],
    ]);
    poly('snow', [
      [1, 20],
      [11, 20],
      [13, 24],
      [26, 20],
      [33, 21],
      [36, 16],
      [43, 15],
      [43, 29],
      [1, 29],
    ]);
    road('dirt', 3.5, [1, 16], [9, 16], [14, 19], [27, 14], [19, 13], [25, 9], [34, 13], [43, 11]);
    scatter(
      'boulder',
      [
        [3, 11],
        [6, 11],
        [9, 11],
        [12, 10],
        [14, 9],
        [21, 6],
        [25, 6],
        [31, 9],
        [34, 8],
        [38, 7],
        [40, 16],
        [36, 17],
        [34, 19],
        [32, 21],
        [29, 21],
        [25, 20],
        [21, 21],
        [18, 22],
        [15, 23],
        [7, 20],
      ],
      1.45,
    );
    scatter(
      'snow-fir',
      [
        [4, 5],
        [8, 7],
        [11, 4],
        [17, 5],
        [33, 4],
        [38, 4],
        [39, 21],
        [36, 24],
        [26, 25],
        [20, 26],
      ],
      1.1,
    );
    room(3, 21, 8, 6, 'ash');
    door(9, 21);
    place(
      ['cot', [4.5, 24], [6.3, 24]],
      ['stove', [9.6, 25.8]],
      ['luggage', [8, 26]],
      ['brazier', [12, 21], [32, 15]],
      ['covered-wagon', [15, 15, 48]],
      ['crate', [17, 15.4]],
      ['bones', [31, 18]],
    );
    npc(2, 'Captain Venn', 11.7, 18.4);
  },
);
landscape(
  'date-spring',
  'The Saffron Oasis',
  'A desert bazaar and a spring beneath the palms',
  'dune',
  ({ patch, road, place, scatter, npc }) => {
    road('clay', 3, [1, 24], [8, 24], [15, 20], [22, 23], [31, 23], [37, 18], [43, 18]);
    patch('field', 16, 13, 14, 10, 0.18);
    patch('grass', 16, 13, 11, 9, 0.21);
    patch('water', 16, 13, 8, 7, 0.18);
    patch('deepwater', 16, 13, 5, 4);
    scatter(
      'palm',
      [
        [7, 9],
        [10, 6],
        [14, 5],
        [19, 6],
        [24, 8],
        [7, 15],
        [10, 19],
        [22, 18],
      ],
      1.65,
    );
    scatter(
      'cactus',
      [
        [5, 5],
        [3, 18],
        [9, 25],
        [22, 26],
        [28, 4],
        [40, 14],
        [37, 25],
        [39, 5],
      ],
      1.12,
    );
    place(
      ['pavilion', [31, 10, 0, 1.5], [36, 20, 0, 1.1]],
      ['market-stall', [28, 16, 10]],
      ['spices', [28, 18]],
      ['cloth', [31, 17]],
      ['covered-wagon', [16, 23, 75]],
      ['barrel', [25, 14], [33, 14]],
      ['rug', [33, 17]],
      ['basket', [35, 12]],
      ['brazier', [25, 19]],
      ['lily-pads', [13, 16]],
    );
    npc(13, 'Suri Basma', 28.4, 20);
    npc(1, 'The Salt Courier', 20, 21);
  },
);
landscape(
  'scarlet-rift',
  'The Scarlet Rift',
  'Two sandstone mesas and a narrow suspended crossing',
  'clay',
  ({ road, poly, patch, place, scatter, npc }) => {
    const pass = [
      [26, 1],
      [26, 6],
      [21, 11],
      [21, 17],
      [17, 22],
      [18, 26],
      [18, 29],
    ];
    road('gravel', 12, ...pass);
    road('night', 8.4, ...pass);
    poly('dune', [
      [1, 1],
      [17, 1],
      [19, 6],
      [12, 12],
      [15, 15],
      [11, 18],
      [8, 29],
      [1, 29],
    ]);
    poly('dune', [
      [43, 1],
      [33, 1],
      [35, 8],
      [27, 16],
      [24, 23],
      [28, 29],
      [43, 29],
    ]);
    patch('dirt', 35, 20, 6, 6);
    place(
      ['bridge', [21, 14, 0, 3.45]],
      ['post', [15, 11.3], [15, 16.7], [27, 11.3], [27, 16.7]],
      ['tent', [36, 19]],
      ['bedroll', [33, 21, 15]],
      ['campfire', [36, 22]],
      ['chest', [38, 20]],
      ['cart', [9, 14, -67]],
      ['bones', [20, 21], [27, 6]],
    );
    scatter(
      'boulder',
      [
        [20, 7],
        [17, 9],
        [13, 19],
        [11, 23],
        [22, 26],
        [24, 20],
        [29, 10],
        [32, 6],
        [37, 6],
        [4, 21],
        [11, 5],
      ],
      1.3,
    );
    scatter('cactus', [
      [5, 5],
      [6, 11],
      [9, 25],
      [31, 16],
      [40, 10],
      [36, 26],
    ]);
    npc(14, 'Kira Flint', 31, 13);
  },
);
landscape(
  'fog-bell',
  'Fogbell Point',
  'A walled lighthouse, rocky headland and beacon gallery',
  'deepwater',
  ({ poly, room, door, stair, start, place, scatter, road, window, npc }) => {
    poly('water', [
      [1, 1],
      [27, 1],
      [35, 9],
      [39, 18],
      [29, 24],
      [27, 29],
      [1, 29],
    ]);
    poly('gravel', [
      [1, 1],
      [21, 1],
      [30, 6],
      [33, 12],
      [36, 19],
      [27, 22],
      [22, 27],
      [21, 29],
      [1, 29],
    ]);
    poly('grass', [
      [1, 1],
      [15, 1],
      [20, 5],
      [28, 9],
      [30, 18],
      [21, 20],
      [17, 27],
      [10, 29],
      [1, 29],
    ]);
    road('dirt', 3, [1, 24], [8, 24], [9, 17], [16, 14], [22, 14]);
    room(16, 7, 12, 12, 'stone');
    door(16, 14, 90);
    window(28, 13, 90);
    window(21, 7);
    stair('spiral-stairs', 25, 10);
    place(
      ['bed', [17.8, 9.3]],
      ['chest', [20, 8.5]],
      ['desk', [25, 17]],
      ['book', [24.4, 17]],
      ['candle', [25.7, 17]],
      ['stove', [18, 17]],
      ['round-rug', [22, 13]],
      ['chair', [25, 15.7]],
      ['rowboat', [38, 11, 28]],
      ['post', [9, 19], [6, 22]],
      ['lantern', [9, 19], [6, 22]],
    );
    scatter(
      'boulder',
      [
        [30, 5],
        [33, 7],
        [34, 12],
        [36, 16],
        [29, 21],
        [26, 24],
        [23, 26],
      ],
      1.25,
    );
    scatter('pine', [
      [5, 5],
      [8, 4],
      [12, 7],
      [5, 11],
      [4, 15],
      [15, 24],
    ]);
    npc(5, 'Warden Lin', 20, 15);
    start('Beacon gallery');
    room(16, 7, 12, 12, 'marble');
    stair('spiral-stairs', 25, 10, 0, 0);
    for (const x of [18.5, 25.5]) for (const y of [7, 19]) window(x, y, 0, 2.4);
    for (const x of [16, 28]) window(x, 13, 90, 4);
    place(
      ['mosaic', [22, 13, 0, 1.8]],
      ['brazier', [22, 13, 0, 1.95]],
      ['telescope', [26, 15, 34]],
      ['astrolabe', [18, 9]],
      ['bookcase', [18, 17.8]],
      ['woodpile', [23, 17]],
    );
  },
  'Coasts',
  2,
);
landscape(
  'pearl-isles',
  'The Pearl Islands',
  'Three jungle islets, shipwreck cargo and a pirate cache',
  'deepwater',
  ({ patch, put, place, scatter, npc }) => {
    for (const [x, y, a, b] of [
      [11, 10, 9, 8],
      [32, 11, 10, 9],
      [21, 23, 9, 5],
    ]) {
      patch('water', x, y, a + 1, b + 1);
      patch('dune', x, y, a, b, 0.21);
      patch('grass', x, y, a - 2.6, b - 2.3, 0.28);
    }
    put('bridge', 21, 10, 0, 1.86);
    put('bridge', 29, 19, -49, 2.1);
    scatter(
      'palm',
      [
        [7, 7],
        [10, 6],
        [14, 8],
        [33, 6],
        [36, 10],
        [35, 13],
        [25, 23],
        [16, 23],
      ],
      1.8,
    );
    place(
      ['rowboat', [5, 19, 21], [31, 22, 32]],
      ['barrel', [9, 17], [28, 8], [23, 26]],
      ['crate', [7, 14], [8, 14.4], [29, 14]],
      ['chest', [20, 23]],
      ['coins', [19, 24]],
      ['bones', [12, 12]],
      ['campfire', [32, 12]],
      ['tent', [29, 9]],
      ['rope', [30, 17]],
    );
    scatter('boulder', [
      [4, 10],
      [12, 15],
      [21, 5],
      [27, 4],
      [41, 17],
      [36, 21],
      [10, 23],
      [18, 26],
    ]);
    npc(1, 'Pearl Diver Ori', 30, 12);
  },
  'Coasts',
);
landscape(
  'cormorant',
  'The Cormorant',
  'A playable sailing ship with a cargo hold and captain’s cabin',
  'deepwater',
  ({ poly, place, room, door, put, stair, start, npc, window }) => {
    const hull = (style) =>
      poly(style, [
        [3, 8],
        [11, 5],
        [27, 5],
        [35, 8],
        [41, 15],
        [35, 22],
        [27, 25],
        [11, 25],
        [3, 22],
      ]);
    function deck() {
      hull('walnut');
      poly('oak', [
        [4, 9],
        [11, 6],
        [27, 6],
        [34, 9],
        [39, 15],
        [34, 21],
        [27, 24],
        [11, 24],
        [4, 21],
      ]);
      for (const y of [5.65, 24.35]) for (let x = 12; x <= 27; x += 3) put('railing', x, y);
      for (const y of [9.5, 20.5]) for (const x of [14, 22, 30]) put('post', x, y, 0, 1.4);
    }
    deck();
    room(4, 9, 8, 12, 'walnut');
    door(12, 15, 90);
    window(4, 15, 90, 3);
    stair('trapdoor', 26, 18);
    place(
      ['bed', [5.5, 11.3]],
      ['desk', [8, 18]],
      ['scroll', [8, 18]],
      ['chair', [8, 19.5, 180]],
      ['chest', [10, 10]],
      ['rug', [8, 14]],
      ['platform', [34, 15, 90, 1.6]],
      ['column', [18, 15, 0, 1.6], [29, 15, 0, 1.5]],
      ['rope', [18, 17], [33, 12]],
      ['rowboat', [19, 8, 90], [19, 22, 90]],
      ['barrel', [24, 8], [25, 8], [23, 22]],
      ['crate', [28, 21], [29, 22]],
      ['lantern', [14, 9.5], [30, 20.5]],
    );
    npc(5, 'Captain Merrin', 32, 15);
    npc(1, 'Tess North', 16, 13);
    start('Cargo hold', 'deepwater');
    deck();
    stair('ladder', 26, 18, 0, 0);
    room(5, 9, 10, 12, 'ash');
    door(15, 15, 90);
    for (const x of [7, 10, 13]) for (const y of [11.4, 18.6]) put('hammock', x, y, 90, 0.93);
    for (const y of [8, 22]) for (let i = 0; i < 8; i++) put(i % 3 ? 'crate' : 'barrel', 16 + i * 1.72, y);
    place(
      ['cask-rack', [19, 11], [19, 19]],
      ['chest', [32, 13], [32, 17]],
      ['treasure', [34, 15]],
      ['rope', [26, 11]],
      ['lantern', [16, 15], [29, 16]],
    );
  },
  'Coasts',
  2,
);
landscape(
  'red-tide',
  'Redtide Landing',
  'A sandy beach with a pirate camp and a timber pier',
  'dune',
  ({ poly, place, put, scatter, npc, road }) => {
    poly('water', [
      [1, 1],
      [43, 1],
      [43, 19],
      [37, 17],
      [34, 14],
      [27, 11],
      [19, 15],
      [15, 16],
      [9, 15],
      [1, 12],
    ]);
    poly('deepwater', [
      [1, 1],
      [43, 1],
      [43, 15],
      [34, 11],
      [25, 8],
      [19, 12],
      [8, 11],
      [1, 9],
    ]);
    road('grass', 6, [1, 25], [9, 25], [20, 25], [29, 26], [43, 26]);
    for (let i = 0; i < 5; i++) put('platform', 12, 9.6 + i * 2.15);
    for (const x of [10.4, 13.6]) for (const y of [9.5, 14, 18]) put('post', x, y);
    place(
      ['rowboat', [8.7, 10, -10], [16, 11, 20], [33, 8, 66]],
      ['rope', [11, 16]],
      ['crate', [13, 11], [11.4, 10.5], [9, 20], [8, 19]],
      ['barrel', [13, 19], [16, 21]],
      ['campfire', [25, 20]],
      ['tent', [21, 18, -34], [30, 19, 20]],
      ['bedroll', [24, 23, 143]],
      ['fish', [22, 20]],
      ['chest', [37, 24]],
    );
    scatter(
      'palm',
      [
        [4, 18],
        [5, 22],
        [8, 25],
        [12, 26],
        [18, 25],
        [27, 26],
        [34, 22],
        [39, 21],
        [40, 26],
      ],
      1.58,
    );
    scatter(
      'boulder',
      [
        [19, 12],
        [22, 12],
        [26, 10],
        [39, 15],
        [41, 19],
        [36, 26],
      ],
      1.2,
    );
    npc(5, 'Vale the Castaway', 17.5, 18);
  },
  'Coasts',
);
landscape(
  'barrow-field',
  'Barrowfield',
  'A moonlit cemetery, ruined chapel and descending crypt',
  'pine',
  ({ room, door, window, road, put, stair, start, place, border, npc }) => {
    border('pine', [[22, 29, 5]], 1.08);
    road('gravel', 3.3, [22, 29], [22, 10]);
    road('gravel', 2.4, [6, 17], [38, 17]);
    for (const x of [8, 12, 16, 28, 32, 36])
      for (const y of [8, 12, 21, 25]) put('grave', x, y, (x % 3) * 7 - 7);
    room(17, 5, 10, 9, 'moss');
    door(22, 14, 0, 2.4);
    window(22, 5);
    stair('stairs', 25, 8);
    place(
      ['altar', [21, 7]],
      ['candelabra', [19, 7], [23, 7]],
      ['pew', [19, 10.5, 0, 0.8]],
      ['statue', [19, 18.8], [25, 18.8]],
      ['brazier', [19, 26], [25, 26]],
      ['rubble', [26, 12], [16, 14]],
      ['bones', [33, 14]],
    );
    npc(9, 'Ferrin Duskwatch', 22, 10);
    start('Ossuary');
    room(9, 8, 26, 13, 'night');
    room(15, 3, 14, 5, 'stone');
    door(22, 8);
    stair('stairs', 32, 14, 90, 0);
    for (const x of [12, 16, 20, 24, 28]) for (const y of [11, 18]) put('coffin', x, y);
    place(
      ['sarcophagus', [22, 5.5, 90]],
      ['urn', [17, 6], [27, 6]],
      ['web', [10, 9], [34, 20]],
      ['brazier', [14, 14], [27, 14]],
    );
  },
  'Dungeons',
  2,
);
landscape(
  'shattered-sun',
  'The Shattered Sun',
  'An overgrown hilltop temple with a broken colonnade',
  'grass',
  ({ surface, road, wall, put, place, scatter, border, npc }) => {
    border('tree', [[22, 29, 5]]);
    surface(10, 6, 24, 17, 'moss');
    surface(15, 8, 14, 12, 'marble');
    road('gravel', 4, [22, 29], [22, 22]);
    wall(10, 6, 34, 6);
    wall(10, 6, 10, 12);
    wall(34, 6, 34, 17);
    wall(10, 20, 10, 23);
    wall(10, 23, 17, 23);
    wall(30, 23, 34, 23);
    for (const x of [13, 31])
      for (let i = 0; i < 4; i++) put((x + i) % 3 ? 'column' : 'rubble', x, 9 + i * 3.5, 0, 1.25);
    place(
      ['mosaic', [22, 14, 0, 2.1]],
      ['statue', [22, 10, 0, 1.65]],
      ['offering', [22, 12.5]],
      ['brazier', [17, 10], [27, 10]],
      ['altar', [22, 17]],
      ['stairs', [22, 22]],
      ['treasure', [32, 8]],
    );
    scatter(
      'shrub',
      [
        [8, 7],
        [9, 13],
        [11, 18],
        [35, 16],
        [34, 20],
        [30, 24],
        [16, 22],
        [26, 8],
      ],
      1.5,
    );
    scatter('rubble', [
      [11, 15],
      [35, 18],
      [29, 21],
      [18, 24],
      [8, 18],
      [25, 20],
    ]);
    npc(3, 'Archivist Lune', 25, 15);
  },
);
landscape(
  'golden-acre',
  'The Golden Acre',
  'Orchard rows, a farmhouse and an irrigated field',
  'field',
  ({ road, room, put, place, door, surface, window, npc }) => {
    surface(2, 2, 15, 15, 'grass');
    surface(26, 3, 15, 10, 'dirt');
    road('water', 1.8, [23, 1], [23, 10], [22, 20], [27, 25], [27, 29]);
    road('dirt', 3, [1, 20], [16, 20], [26, 16], [43, 16]);
    for (let x = 4; x <= 15; x += 3.6) for (let y = 4; y < 16; y += 4) put('tree', x, y, 0, 0.93);
    for (let x = 28; x < 40; x += 3.6) for (let y = 5; y <= 11; y += 2) put('garden', x, y);
    room(29, 19, 12, 8, 'oak');
    door(34, 19);
    window(41, 23, 90);
    window(33, 27);
    place(
      ['bridge', [22.5, 17.3, -9, 1.31]],
      ['covered-wagon', [14, 21, 70]],
      ['well', [26, 20]],
      ['hay', [6, 24], [8, 24], [10, 24], [8, 26]],
      ['bed', [39, 21]],
      ['stove', [30.5, 25]],
      ['table', [34, 23]],
      ['bread', [34, 23]],
      ['chair', [34, 24.5]],
      ['basket', [17, 15]],
      ['produce', [31, 14]],
      ['fruit', [6, 18]],
      ['lantern', [31, 20]],
    );
    npc(6, 'Baker Mallow', 32, 22);
    npc(13, 'Dill Berry', 17, 20);
  },
);
landscape(
  'magma',
  'The Ember Crucible',
  'Islands of black stone, a forge and a molten channel',
  'lava',
  ({ patch, put, place, road, scatter, npc }) => {
    for (const [x, y, a, b] of [
      [10, 10, 9, 9],
      [32, 11, 10, 10],
      [22, 22, 10, 7],
    ]) {
      patch('gravel', x, y, a, b, 0.22);
      patch('night', x, y, a - 1.6, b - 1.6, 0.18);
    }
    road('stone', 2.4, [11, 10], [32, 10]);
    road('stone', 2.6, [31, 12], [28, 21], [22, 22]);
    road('stone', 2.4, [10, 13], [17, 22]);
    place(
      ['forge', [31, 8, 0, 1.8]],
      ['anvil', [31, 13]],
      ['bellows', [28, 9]],
      ['workbench', [35, 11, 90]],
      ['magic-circle', [10, 10, 0, 1.6]],
      ['portal', [10, 10]],
      ['altar', [22, 22]],
      ['brazier', [17, 10], [24, 10], [19, 24], [25, 24]],
      ['chain', [21, 20]],
      ['chest', [25, 20]],
    );
    scatter('boulder', [
      [5, 8],
      [7, 4],
      [12, 4],
      [12, 14],
      [25, 8],
      [34, 5],
      [38, 11],
      [33, 16],
      [16, 23],
      [27, 24],
    ]);
    for (let i = 0; i < 5; i++) put('crystals', 6 + i * 0.6, 11 + i * 0.5, 45 * i, 0.7);
    npc(15, 'Keeper Rhask', 33, 11);
  },
  'Dungeons',
);
landscape(
  'spore-hollow',
  'Sporelight Hollow',
  'An underground river winding through a mushroom cavern',
  'night',
  ({ patch, road, place, scatter, ring, npc }) => {
    road('moss', 5, [1, 20], [10, 20], [20, 12], [27, 8], [36, 15], [36, 29]);
    for (const [x, y, a, b] of [
      [10, 18, 8, 8],
      [21, 10, 8, 8],
      [34, 18, 9, 10],
    ])
      patch('moss', x, y, a, b, 0.24);
    road('water', 3.6, [9, 1], [9, 9], [17, 14], [18, 21], [26, 25], [26, 29]);
    place(
      ['bridge', [17, 15, -26, 1.65]],
      ['campfire', [8, 19]],
      ['bedroll', [9, 21, 62]],
      ['nest', [34, 18, 0, 1.6]],
      ['bones', [31, 18], [36, 20]],
      ['chest', [23, 8]],
    );
    ring('mushrooms', 34, 18, 5, 12, 1.28, [1, 6, 9]);
    ring('crystals', 21, 9, 4, 8, 1.3, [4, 5]);
    scatter(
      'mushrooms',
      [
        [6, 16],
        [7, 15],
        [11, 22],
        [12, 21],
        [14, 20],
        [26, 11],
        [38, 11],
        [33, 25],
      ],
      1.65,
    );
    scatter(
      'boulder',
      [
        [5, 10],
        [12, 8],
        [14, 5],
        [28, 4],
        [31, 8],
        [34, 9],
        [39, 13],
        [23, 18],
        [23, 20],
        [13, 26],
        [4, 24],
      ],
      1.6,
    );
    npc(4, 'Ollo the Gatherer', 11, 17);
  },
  'Dungeons',
);
landscape(
  'crystal-mine',
  'Deepcut Mine',
  'Branching mine tunnels, a hoist and an abandoned bunk room',
  'night',
  ({ road, patch, place, put, room, door, scatter, npc }) => {
    for (const path of [
      [
        [1, 15],
        [43, 15],
      ],
      [
        [10, 15],
        [10, 5],
        [27, 5],
        [30, 15],
      ],
      [
        [20, 5],
        [20, 25],
        [36, 25],
        [36, 15],
      ],
    ])
      road('gravel', 4.2, ...path);
    for (const [x, y] of [
      [10, 6],
      [20, 15],
      [36, 24],
      [36, 6],
      [21, 24],
    ])
      patch('gravel', x, y, 5, 4, 0.23);
    room(31, 3, 10, 8, 'ash');
    door(36, 11);
    road('gravel', 3.5, [36, 11], [36, 16]);
    for (const x of [6, 14, 26, 32, 39]) for (const y of [13, 17]) put('post', x, y, 0, 1.25);
    for (const x of [33, 36, 39]) put('cot', x, 5);
    place(
      ['cart', [15, 15, 90], [32, 15, 90], [20, 9]],
      ['workbench', [38, 9]],
      ['grindstone', [33, 9]],
      ['pit', [20, 15]],
      ['rope', [22, 14]],
      ['ladder', [21, 15]],
      ['lantern', [14, 13], [32, 13], [20, 6], [35, 23]],
      ['crate', [24, 24], [29, 25]],
      ['bucket', [11, 8]],
    );
    scatter(
      'crystals',
      [
        [8, 5],
        [11, 4],
        [7, 7],
        [20, 25],
        [18, 24],
        [36, 26],
        [38, 24],
        [33, 24],
      ],
      1.32,
    );
    scatter('rubble', [
      [16, 7],
      [26, 4],
      [30, 12],
      [34, 20],
      [23, 19],
      [15, 26],
      [9, 18],
    ]);
    npc(10, 'Foreman Kes', 12, 6);
  },
  'Dungeons',
);
landscape(
  'tide-vault',
  'The Tidal Vault',
  'Flooded prison, cell blocks and a ceremonial island',
  'stone',
  ({ surface, room, place, put, door, npc }) => {
    surface(3, 3, 38, 24, 'water');
    surface(5, 5, 34, 20, 'deepwater');
    surface(17, 8, 10, 14, 'moss');
    surface(3, 13.5, 38, 3, 'stone');
    for (const x of [3, 33])
      for (const y of [3, 16.5]) {
        room(x, y, 8, 10.5, 'night');
        door(x + 4, y === 3 ? 13.5 : 16.5, 0, 2.4);
        put('cot', x + 2, y + 5);
        put('chain', x + 5, y + 5);
        put('bucket', x + 6.6, y + 6);
        put('prison-bars', x + 6, y + (y === 3 ? 9 : 1.5));
      }
    place(
      ['magic-circle', [22, 15, 0, 1.8]],
      ['altar', [22, 10]],
      ['statue', [22, 20]],
      ['brazier', [18.4, 11], [25.6, 11], [18.4, 19], [25.6, 19]],
      ['bones', [8, 8]],
      ['grate', [13, 15], [31, 15]],
    );
    npc(12, 'Warden of Tides', 22, 12);
  },
  'Dungeons',
);
landscape(
  'ice-palace',
  'Winter’s Mirror',
  'An ice palace with a grand stair and mirrored galleries',
  'ice',
  ({ room, door, window, put, place, npc }) => {
    room(12, 3, 20, 24, 'marble');
    room(3, 6, 9, 18, 'snow');
    room(32, 6, 9, 18, 'snow');
    door(22, 27, 0, 4);
    door(12, 15, 90, 3);
    door(32, 15, 90, 3);
    for (const x of [3, 41]) for (const y of [10, 20]) window(x, y, 90, 3);
    for (const x of [15, 29]) for (const y of [7, 11, 15, 19, 23]) put('column', x, y, 0, 1.38);
    for (const x of [7.4, 36.6]) {
      put('mosaic', x, 15, 0, 1.65);
      put('statue', x, 15, 0, 1.4);
      for (const y of [9, 21]) put('crystals', x, y, 0, 2);
    }
    place(
      ['platform', [22, 6, 0, 2]],
      ['throne', [22, 6, 0, 1.6]],
      ['stairs', [22, 9]],
      ['runner', [22, 19, 0, 1.6]],
      ['candelabra', [17.5, 8], [26.5, 8], [17.5, 23], [26.5, 23]],
      ['chandelier', [22, 15, 0, 1.44]],
    );
    npc(7, 'Lady Ivara', 20, 8.5);
    npc(2, 'Captain Vyre', 26, 19);
  },
  'Dungeons',
);
landscape(
  'hedge-labyrinth',
  'The Rose Labyrinth',
  'A hedge maze with four entrances and a hidden fountain',
  'grass',
  ({ surface, put, place, npc }) => {
    surface(3, 3, 38, 24, 'field');
    function row(x, y, n, angle = 0) {
      for (let i = 0; i < n; i++) put('hedge', x + (angle ? 0 : i * 3), y + (angle ? i * 3 : 0), angle, 1.01);
    }
    for (const y of [3, 27]) {
      row(5.5, y, 5);
      row(26.5, y, 5);
    }
    for (const x of [4, 40]) {
      row(x, 4.5, 3, 90);
      row(x, 19.5, 3, 90);
    }
    for (const y of [9, 21]) {
      row(5.5, y, 3);
      row(32.5, y, 3);
      row(17.5, y, 4);
    }
    for (const x of [10, 34]) {
      row(x, 10.5, 2, 90);
      row(x, 19.5, 1, 90);
    }
    row(16, 4.5, 2, 90);
    row(28, 22.5, 2, 90);
    row(16, 13.5, 2, 90);
    row(28, 16.5, 2, 90);
    row(14.5, 15, 1);
    row(29.5, 15, 1);
    row(23.5, 6, 4);
    row(11.5, 24, 4);
    place(
      ['fountain', [22, 15, 0, 1.42]],
      ['statue', [7, 6], [37, 24]],
      ['chest', [18, 25.5]],
      ['shrub', [20, 12], [24, 12], [20, 18], [24, 18]],
      ['bench', [7, 24], [37, 6]],
      ['portico', [22, 27], [22, 3]],
    );
    npc(11, 'Pip Greenleaf', 25.5, 15);
  },
);
