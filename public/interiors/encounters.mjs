// Each encounter is drawn in grid squares. Only the choice of map is random.
// The selected layout, including its editable DM note, survives a save and reload.
export const promptName = 'Encounter prompt';
const encounter = (key, name, setting, w, h, style, description, hook, tags, draw) => ({
  key,
  name,
  category: 'Encounters',
  setting,
  w,
  h,
  description,
  hook,
  tags: 'random encounter ' + setting + ' ' + tags,
  build(api) {
    api.level(name);
    const base = api.surface(0, 0, w, h, style);
    base.name = promptName;
    base.note = hook;
    const items = (...rows) => rows.forEach((row) => api.put(...row));
    const scatter = (asset, ...positions) =>
      positions.forEach(([x, y, scale = 1, angle = 0]) => api.put(asset, x, y, angle, scale));
    const ring = (asset, x, y, r, n, scale = 1, offset = 0) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + offset;
        api.put(asset, x + r * Math.cos(a), y + r * Math.sin(a), (a * 180) / Math.PI + 90, scale);
      }
    };
    // A scalloped shoreline or clearing, repeatable in both thumbnails and the editor.
    const pool = (material, x, y, rx, ry) =>
      api.poly(
        material,
        Array.from({ length: 32 }, (_, i) => {
          const a = (i * Math.PI) / 16,
            k = 1 + 0.07 * Math.sin(a * 5 + x) + 0.045 * Math.cos(a * 3 + y);
          return [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a)];
        }),
      );
    const person = (index, name, x, y, role, summary) => api.npc(index, name, x, y, false, role, summary);
    draw({ ...api, items, scatter, ring, pool, person });
  },
});

export const encounters = [
  encounter(
    'fairy-supper',
    'The Last Place at Supper',
    'Woodlands',
    20,
    18,
    'pine',
    'A banquet for two in a ring of toadstools. Three paths meet under the old trees.',
    'A guest has been waiting a century for someone to take the empty seat. Accepting a bite releases them and leaves the diner bound to the clearing. A toast to an absent friend counts as a meal.',
    'forest woods fey fairy faerie mushroom magic dinner clearing outdoor',
    ({ pool, trail, scatter, ring, items, person }) => {
      trail('trail', 1.8, [
        [0, 5],
        [2, 5],
        [6, 7],
        [10, 9],
        [17, 6],
        [20, 6],
      ]);
      trail('trail', 2, [
        [7, 18],
        [7, 15],
        [10, 10],
      ]);
      pool('meadow', 10, 8.7, 6, 5.6);
      ring('mushrooms', 10, 8.7, 4.6, 13, 0.83, 0.14);
      scatter(
        'tree',
        [2.2, 2.1, 1.1],
        [5, 2, 0.81],
        [13.2, 1.6, 0.8],
        [17.7, 2.1, 1.15],
        [2.5, 10],
        [2.2, 15, 1.16],
        [17.1, 14.4, 1.32],
      );
      scatter('shrub', [5, 12.5], [1.4, 7], [16.8, 8.2], [11.3, 15.2], [15.4, 4]);
      items(
        ['round-rug', 10, 8.7, 0, 1.7],
        ['tea-table', 10, 8.7],
        ['teapot', 10.43, 8.7],
        ['pie', 9.4, 8.7],
        ['chair', 10, 7, 180],
        ['chair', 10, 10.36],
        ['harp', 7.4, 8.1, -19],
        ['flowers', 12.6, 10.4, 65],
      );
      person(
        7,
        'Sybil Dew',
        10,
        7,
        'Dinner guest',
        'A courteous stranger in a coat trimmed with fresh leaves.',
      );
    },
  ),
  encounter(
    'foxglove-ford',
    'Foxglove Ford',
    'Woodlands',
    36,
    24,
    'autumn',
    'Two wooded banks, a shallow ford and a narrow footbridge upstream of a stranded cart.',
    'A ferryman offers to carry the party’s shadows across separately. The shadows already on the far bank are signalling where the riverbed gives way. The cart holds the ferryman’s own shadow in a jar.',
    'forest woods river crossing autumn water bridge cart outdoor',
    ({ trail, pool, scatter, items, person }) => {
      trail('pebbles', 10, [
        [15, 0],
        [15, 4],
        [19, 12],
        [22, 20],
        [22, 24],
      ]);
      trail('water', 7, [
        [15, 0],
        [15, 4],
        [19, 12],
        [22, 20],
        [22, 24],
      ]);
      trail('deepwater', 3.3, [
        [15, 0],
        [15, 4],
        [18.5, 10],
      ]);
      trail('track', 3.8, [
        [0, 17],
        [5, 17],
        [13, 15],
        [19, 15],
        [29, 11],
        [33, 11],
        [36, 11],
      ]);
      pool('water', 20, 14.7, 3.8, 1.9);
      scatter(
        'boulder',
        [17.6, 14.9, 0.53],
        [18.9, 14.5, 0.4],
        [20, 14.8, 0.58],
        [21.5, 14.6, 0.42],
        [22.4, 14, 0.36],
      );
      trail('trail', 1.5, [
        [7, 17],
        [10, 11],
        [11, 5],
        [22, 5],
        [29, 11],
      ]);
      items(
        ['bridge', 15.8, 5, 0, 2.43],
        ['cart', 16.12, 15.2, -64],
        ['barrel', 18, 16],
        ['crate', 20, 18.3, 20],
        ['rowboat', 23.45, 8.15, 10],
        ['rope', 24.25, 9.7],
        ['campfire', 7.5, 9.3],
        ['bedroll', 5.38, 8.3, 10],
      );
      scatter(
        'tree',
        [2.5, 2.5, 1.32],
        [6.5, 3],
        [9.2, 1.7, 0.86],
        [2.7, 7],
        [3, 12, 1.33],
        [3, 21],
        [8.6, 21, 1.35],
        [13.2, 20.5],
        [23, 2],
        [27, 4, 1.45],
        [32.5, 3.2, 1.4],
        [32.6, 7.2, 0.88],
        [32.8, 20.7, 1.46],
        [28.5, 18.9],
        [34.1, 15.2, 0.82],
      );
      scatter('boulder', [12, 9], [14.5, 10, 0.63], [17, 20, 1.42], [22.7, 7, 0.68], [26.5, 15]);
      scatter('reeds', [19, 2], [14, 12], [19, 22], [24.4, 17]);
      person(
        5,
        'Wyle',
        12,
        13.4,
        'Ferryman',
        'A boatman in waterlogged boots. His oar is carved with tiny faces.',
      );
    },
  ),
  encounter(
    'cinder-apiary',
    'The Humming Orchard',
    'Woodlands',
    28,
    21,
    'grass',
    'Rows of fruit trees, an open honey shed and a lane of hives around a smoking fire.',
    'The bees hum a tune the party heard in childhood. The keeper wants the hives moved before sunset. Each hive holds a different stolen memory, and opening one returns it to everyone nearby.',
    'forest farm beekeeper orchard bees grove village field meadow outdoor',
    ({ trail, pool, room, door, window, items, scatter, person }) => {
      pool('meadow', 12, 10.3, 10, 8.4);
      trail('dirt', 2.5, [
        [14, 21],
        [14, 18],
        [13, 12],
        [16, 8],
        [21, 8],
      ]);
      room(19, 2, 7, 8, 'ash');
      door(19, 8, 90, 2);
      window(26, 5, 90);
      window(22, 2);
      items(
        ['workbench', 22.4, 3.3],
        ['bottles', 22.4, 3.3],
        ['barrel', 24.9, 8.65],
        ['barrel', 23.7, 8.8],
        ['basket', 20.5, 4.4],
        ['stove', 24.84, 5.4, 90],
        ['campfire', 12.4, 10.6],
        ['bucket', 11.24, 11.44],
        ['cart', 21.5, 15.7, 22],
        ['hay', 23.7, 17],
        ['sack', 20, 17.6],
      );
      for (const y of [3, 8, 13, 18]) scatter('tree', [2.5, y, 1.2], [6.45, y, 0.96]);
      for (const x of [9.4, 15.65])
        for (const y of [4, 7.3, 13.1, 16.38]) {
          items(['keg', x, y], ['flowers', x, y + 1, 0, 0.8]);
        }
      scatter('hedge', [20, 19.7], [23, 19.7], [26, 19.7], [26.75, 17.5, 1, 90], [26.75, 14.5, 1, 90]);
      person(6, 'Bea Moss', 17.2, 9.8, 'Orchard keeper', 'Her veil is tied with a child’s red ribbon.');
    },
  ),
  encounter(
    'winter-sill',
    'The Winter Sill',
    'Woodlands',
    32,
    26,
    'needles',
    'An impossible island of snow in a green forest, with a portal at its heart and tents outside the frost.',
    'Winter advances one tree each time someone speaks above a whisper. The scout’s brother is still inside the gate. His camp journal records the hand signs that can beckon him back.',
    'forest winter summer ice snow camp magic fey gateway portal wilderness outdoor',
    ({ trail, pool, ring, scatter, items, person }) => {
      trail('dirt', 3, [
        [0, 17],
        [5, 17],
        [11, 20],
        [18, 21],
        [26, 19],
        [32, 19],
      ]);
      pool('tundra', 19.7, 10.7, 11, 9.4);
      pool('snow', 19.7, 10.7, 9.4, 8.5);
      pool('ice', 19.7, 10.7, 5.3, 4.2);
      items(
        ['portal', 19.7, 10.7, 0, 1.42],
        ['tent', 4.3, 9, -14, 1.18],
        ['tent', 8.4, 5, 26],
        ['campfire', 6.9, 13.1],
        ['stump', 5, 13.6],
        ['crate', 9, 14],
        ['book', 9, 14],
        ['bedroll', 8.6, 10.65, 32],
      );
      ring('crystals', 19.7, 10.7, 3.53, 7, 0.86);
      scatter(
        'snow-fir',
        [12.7, 8],
        [15.72, 5.03],
        [21.5, 4],
        [26, 7.6, 1.15],
        [26.8, 12.4],
        [23.4, 16.45, 1.26],
        [14.5, 14.6],
      );
      scatter(
        'pine',
        [1.7, 2, 1.2],
        [5, 2],
        [1.9, 6],
        [1.9, 13.5],
        [11.6, 2],
        [29.5, 3, 1.46],
        [30.44, 6],
        [30, 15, 1.35],
        [3.3, 22, 1.53],
        [7.2, 23.53],
        [11, 24.3],
        [20, 24.4],
        [24.2, 23.54, 1.42],
        [28.3, 22.26],
        [30.5, 24.5],
      );
      person(14, 'Tilda Underbough', 4.2, 11.4, 'Scout', 'She signals urgently for silence.');
    },
  ),
  encounter(
    'runaway-post',
    'The Runaway Post',
    'Roads',
    30,
    20,
    'field',
    'A stranded mail coach blocks the crossroads. Parcels lie scattered between the hedges.',
    'The coach arrived without horses. Every letter is addressed to a party member and dated tomorrow. The courier will pay to recover a missing parcel that is audibly counting down.',
    'road highway ambush crossroads wagon cart mail delivery rural outdoor',
    ({ trail, scatter, items, person }) => {
      trail('dirt', 4.7, [
        [0, 8],
        [6, 8],
        [16, 10],
        [25, 14],
        [30, 14],
      ]);
      trail('track', 3.3, [
        [18, 0],
        [18, 4],
        [12, 16],
        [12, 20],
      ]);
      trail('track', 3.4, [
        [0, 8],
        [6, 8],
        [16, 10],
        [25, 14],
        [30, 14],
      ]);
      items(
        ['covered-wagon', 15, 10.2, -52, 1.3],
        ['cart', 8.4, 7.35, 71],
        ['luggage', 12.15, 10.1, 29],
        ['sack', 17, 12],
        ['chest', 19, 10.3, 14],
        ['scroll', 20.5, 12.4],
        ['scroll', 12.2, 13, 28],
        ['crate', 18.9, 14, -20],
        ['post', 19.85, 7.45],
        ['lantern', 19.85, 7.45],
      );
      scatter(
        'hedge',
        [2, 4.87],
        [5, 4.87],
        [8, 5],
        [11, 5.3, 1, 8],
        [22, 9.4, 1, 20],
        [25, 10],
        [28, 10],
        [3, 12],
        [6, 12.2],
        [15.65, 17.4, 1, 90],
      );
      scatter(
        'tree',
        [2.5, 2],
        [13.2, 2],
        [22.3, 4, 1.43],
        [27, 6.6],
        [4, 16, 1.68],
        [9.1, 17.3],
        [24.46, 18, 0.87],
      );
      scatter('hay', [26, 2], [28, 3.8, 1, 55], [20, 18], [8.6, 13.7]);
      person(1, 'Jori Swift', 10.7, 9, 'Courier', 'Keeps checking an empty pocket watch.');
    },
  ),
  encounter(
    'three-pence',
    'The Threepenny Span',
    'Roads',
    38,
    24,
    'meadow',
    'A toll bridge with a gatehouse, a ferry landing and a second crossing over a chain of boulders.',
    'The toll collector charges one memory per traveller. Her ledger lists a debt in a companion’s handwriting. The ferryman on the far bank can return one memory in exchange for a name from that ledger.',
    'road bridge river toll gatehouse wagon crossing ambush outdoor',
    ({ trail, surface, room, door, window, items, scatter, person }) => {
      trail('oldroad', 4, [
        [0, 13],
        [8, 13],
        [25, 13],
        [34, 9],
        [38, 9],
      ]);
      trail('pebbles', 11, [
        [22, 0],
        [22, 3],
        [18.6, 13],
        [23, 21],
        [23, 24],
      ]);
      trail('water', 8, [
        [22, 0],
        [22, 3],
        [18.6, 13],
        [23, 21],
        [23, 24],
      ]);
      trail('deepwater', 4, [
        [22, 0],
        [22, 3],
        [18.6, 13],
        [23, 21],
        [23, 24],
      ]);
      surface(12, 11, 13, 4, 'boardwalk');
      for (const y of [11, 15]) scatter('railing', ...[14, 17, 20, 23].map((x) => [x, y]));
      scatter('post', [12, 11], [12, 15], [25, 11], [25, 15]);
      room(6, 3, 8, 7, 'stone');
      door(10, 10);
      window(14, 6, 90);
      window(6, 6, 90);
      items(
        ['desk', 10, 7.5],
        ['book', 10, 7.5],
        ['stool', 10, 6.3],
        ['bookcase', 8, 3.85],
        ['strongbox', 12.64, 4.2],
        ['covered-wagon', 3.3, 14, 90],
        ['rowboat', 25, 18.3, 5],
        ['rope', 26.6, 17.8],
        ['tent', 31, 17.85],
        ['campfire', 34.1, 19],
        ['barrel', 28, 16],
      );
      scatter('boulder', [17.6, 5], [19.85, 4.4, 0.74], [22, 5.1, 0.64], [24, 4.4, 0.76], [26, 5]);
      scatter(
        'pine',
        [2, 3, 1.34],
        [3.6, 7],
        [4, 19],
        [7.3, 21, 1.5],
        [13.6, 18.1, 1.33],
        [16.4, 21.8],
        [29, 2],
        [33, 4, 1.4],
        [36, 2],
        [36.3, 15],
      );
      person(2, 'Penne', 10, 11.3, 'Toll collector', 'She feeds coins to the river.');
      person(5, 'Tarro', 28, 18.7, 'Ferryman', 'Each brass earring bears a different initial.');
    },
  ),
  encounter(
    'switchback',
    'The Red Switchback',
    'Roads',
    34,
    26,
    'clay',
    'Two hairpin bends cut into a red bluff above the canyon floor. A rockfall has split a caravan.',
    'A child’s voice calls from under the rocks, repeating the last words spoken on the upper trail. The guide recognises his own voice. Something below is trying to learn a new sentence.',
    'road mountain desert canyon cliff rockslide ambush caravan wilderness outdoor',
    ({ trail, poly, scatter, items, person }) => {
      poly('dune', [
        [0, 0],
        [34, 0],
        [34, 20],
        [31, 18],
        [30, 9],
        [24, 3],
        [12, 4],
        [6, 2],
        [0, 2],
      ]);
      poly('scrub', [
        [0, 11],
        [6, 9],
        [6, 6],
        [24, 6],
        [26, 9],
        [23, 10],
        [8, 10],
        [4, 14],
        [4, 18],
        [9, 21],
        [31, 25],
        [31, 26],
        [0, 26],
      ]);
      trail('gravel', 4.6, [
        [0, 4],
        [6, 4],
        [24, 4],
        [29, 6],
        [30, 9],
        [27, 13],
        [10, 13],
        [5, 15],
        [4, 19],
        [9, 22],
        [22, 22],
        [34, 22],
      ]);
      trail('track', 2.9, [
        [0, 4],
        [6, 4],
        [24, 4],
        [29, 6],
        [30, 9],
        [27, 13],
        [10, 13],
        [5, 15],
        [4, 19],
        [9, 22],
        [22, 22],
        [34, 22],
      ]);
      scatter(
        'boulder',
        [3, 8],
        [7, 7, 0.66],
        [18, 9],
        [20, 11.6, 1.3],
        [19, 13.8],
        [21.5, 13.8, 1.25],
        [23.36, 12, 0.78],
        [19, 15.46, 0.63],
        [21.1, 16],
        [32.5, 17],
        [9, 17, 1.3],
        [12, 18],
        [21.5, 19],
      );
      scatter('cactus', [10, 1.6], [27, 2], [24.7, 8], [15, 9], [13, 16.3], [29, 18.6], [2, 23], [30, 24.7]);
      items(
        ['covered-wagon', 13, 12.5, 91],
        ['cart', 27, 11.4, 32],
        ['sack', 26, 13.7],
        ['crate', 24.5, 14.4],
        ['bones', 13.5, 7.7],
        ['rubble', 17.2, 11.6],
        ['rubble', 23.9, 15.75],
        ['nest', 6.9, 18.2],
      );
      person(14, 'Elio Crag', 16, 13, 'Caravan guide', 'Ties a knot in his scarf for every safe crossing.');
    },
  ),
  encounter(
    'mile-zero',
    'Mile Zero',
    'Roads',
    20,
    16,
    'tundra',
    'A fork in a winter road with a wayside statue and a cluster of abandoned bedrolls.',
    'Every road loops back to this stone. Each return adds a new bedroll to the camp. The lost pilgrim has tried every path except walking backwards down the one she came from.',
    'road winter crossroads snow camping roadside monument wilderness outdoor',
    ({ trail, oval, items, scatter, person }) => {
      trail('oldroad', 2.8, [
        [0, 9],
        [4, 9],
        [11, 8],
        [16, 3],
        [20, 3],
      ]);
      trail('oldroad', 2.8, [
        [10, 8],
        [16, 12],
        [20, 12],
      ]);
      oval('flagstone', 12.5, 7.9, 2.4, 1.85);
      items(
        ['statue', 12.5, 7.9, 0, 1.51],
        ['offering', 11.4, 9.13],
        ['lantern', 14, 8],
        ['campfire', 6, 4.2],
        ['bedroll', 3.65, 4.6, -25],
        ['bedroll', 5.49, 2.21, 75],
        ['bedroll', 8.26, 3.2, 21],
        ['sack', 7.4, 5.6],
        ['well', 4.9, 13.4],
        ['bucket', 6.46, 14],
      );
      scatter(
        'snow-fir',
        [1.6, 1.7],
        [10.84, 1.96],
        [18, 7.75, 1.27],
        [1.7, 13.2],
        [10, 13.9, 1.22],
        [13.3, 14.2, 0.89],
      );
      scatter('boulder', [1.55, 5.85], [8, 12, 0.84], [13, 3.4, 0.7], [16.8, 6, 0.58]);
      person(9, 'Ira', 8.5, 7.65, 'Lost pilgrim', 'Has worn right through both soles.');
    },
  ),
  encounter(
    'masque-square',
    'The Midnight Masque',
    'Towns',
    30,
    26,
    'brickroad',
    'A canopied stage, a mosaic dance floor and refreshment tables occupy a lantern-lit square.',
    'At the final chord every dancer trades faces with their partner. A masked fiddler offers to play the song backwards, but first someone must persuade the mayor to give back a face he prefers to his own.',
    'town city street urban festival party parade masquerade music plaza dance outdoor',
    ({ surface, oval, items, scatter, ring, person }) => {
      surface(2, 2, 26, 22, 'flagstone');
      oval('marble', 15, 14, 7, 7);
      surface(9, 1, 12, 6, 'boardwalk');
      items(
        ['mosaic', 15, 14, 0, 3.8],
        ['piano', 11, 3.7],
        ['harp', 19.12, 3.6],
        ['drums', 15, 2.77],
        ['platform', 15, 6.6],
      );
      ring('lantern', 15, 14, 6.7, 12, 1, 0.26);
      for (const x of [4, 26]) {
        for (const y of [10, 17]) {
          items(
            ['long-table', x, y, 90],
            ['feast', x, y - 0.85, 90],
            ['bottles', x, y + 1.3],
            ['bench', x < 15 ? 2.45 : 27.55, y, 90],
          );
        }
        scatter('tree', [x, 4, 1.35], [x, 22, 1.4]);
        scatter('flowers', [x, 6.7], [x, 19.9]);
      }
      scatter('brazier', [9, 7], [21, 7], [9, 21], [21, 21]);
      person(11, 'Sim Bell', 15, 5.25, 'Masked fiddler', 'Their instrument has one silver string.');
      person(7, 'Lord Mell', 12, 14, 'Mayor', 'He never looks at his reflection.');
    },
  ),
  encounter(
    'gutter-race',
    'Chase on Copper Lane',
    'Towns',
    20,
    20,
    'cobble',
    'A crooked alley between four furnished shops. The chase passes a tipped cart, stacked crates and a sewer grate.',
    'A runaway snatches a purse and drops it straight down the drain. A tiny voice below shouts that the ransom is short by one silver. The thief begs the party to help free her brother.',
    'town city street urban alley shops chase thief market sewer outdoor',
    ({ room, door, window, items, scatter, person }) => {
      for (const [x, y, w, h, style] of [
        [0.5, 0.5, 6.5, 8, 'oak'],
        [11, 0.5, 8.5, 5.5, 'tile'],
        [0.5, 13, 9, 6.5, 'brick'],
        [14, 10, 5.5, 9.5, 'walnut'],
      ]) {
        room(x, y, w, h, style);
        door(x + w / 2, y < 10 ? y + h : y);
        window(x < 10 ? x + w : x, y + h / 2, 90);
      }
      items(
        ['bar', 3.65, 4.5, 0, 0.91],
        ['bread', 3, 4.5],
        ['pie', 5, 4.5],
        ['oven', 1.8, 1.8],
        ['pantry', 5, 1.6],
        ['loom', 17.6, 2.2],
        ['cloth', 17.6, 4.5],
        ['spinning-wheel', 12.46, 2],
        ['rug', 14.6, 3, 90, 0.8],
        ['workbench', 3, 18.3],
        ['potions', 3, 18.3],
        ['cauldron', 7.9, 17.41],
        ['bookcase', 8.5, 14.95, 90],
        ['writing-desk', 16.65, 16.75],
        ['book', 16, 16.75],
        ['chair', 16.5, 18.26],
        ['bookshelf', 18.5, 13.3, 90],
        ['cart', 8.36, 9.64, -56],
        ['grate', 12.05, 11.44],
        ['fish', 9.76, 11.5],
        ['barrel', 15.11, 7.1],
        ['bucket', 16.26, 7.4],
        ['rope', 1.6, 11.6],
      );
      scatter('crate', [6.5, 12], [7.6, 12], [12, 7], [13.2, 7], [13.2, 15], [13.2, 16.1]);
      person(1, 'Tansy', 11, 9.41, 'Runner', 'A small figure in a dockworker’s apron.');
    },
  ),
  encounter(
    'ebb-auction',
    'The Ebb Tide Auction',
    'Towns',
    36,
    24,
    'deepwater',
    'A harbour auction on two timber piers, with a covered sale yard, cargo stacks and three skiffs.',
    'Bidding on the sealed chest starts at a year of the winner’s life. A diver below the boards knows the chest is empty. The auctioneer is selling the key, which fits a door under the pier.',
    'town city urban docks waterfront coast ocean dock harbor sea port boats market outdoor',
    ({ surface, poly, scatter, items, person }) => {
      poly('water', [
        [0, 0],
        [36, 0],
        [36, 11],
        [26, 14],
        [19, 12],
        [8, 17],
        [0, 13],
      ]);
      surface(0, 0, 36, 9, 'flagstone');
      surface(0, 7, 36, 2, 'boardwalk');
      surface(4, 8, 6, 14, 'boardwalk');
      surface(21, 8, 10, 12, 'boardwalk');
      surface(9, 11, 13, 2.6, 'boardwalk');
      for (const [x, y] of [
        [4, 21.5],
        [10, 21.5],
        [21, 19.5],
        [31, 19.5],
        [4, 9],
        [10, 9],
        [21, 9],
        [31, 9],
      ]) {
        items(['post', x, y], ['lantern', x, y]);
      }
      items(
        ['pavilion', 7, 4, 0, 1.41],
        ['market-stall', 15, 2.4],
        ['fish-stall', 15.2, 4.3],
        ['cart', 23, 3, -80],
        ['platform', 26, 16.9, 0, 1.44],
        ['chest', 25, 16.9],
        ['lectern', 27.6, 16.9],
        ['rowboat', 2.2, 16],
        ['rowboat', 12.4, 18.24, 21],
        ['rowboat', 33.41, 13.9],
        ['rope', 30, 13.9],
      );
      scatter('cask-rack', [31, 2], [31, 4], [32.5, 6]);
      scatter(
        'crate',
        [6, 12],
        [7, 12],
        [6, 13],
        [8.6, 17],
        [8.6, 18],
        [7.6, 18],
        [17.21, 6.6],
        [18.31, 6.6],
        [19.41, 6.6],
      );
      scatter('bench', [23.7, 11], [28, 11], [23.7, 13.35], [28, 13.35]);
      person(13, 'Besso', 27.6, 18.24, 'Auctioneer', 'Counts every bid on an ivory abacus.');
      person(5, 'Nib', 7, 20.2, 'Pearl diver', 'Carries a slate and a piece of white chalk.');
    },
  ),
  encounter(
    'widows-well',
    'The Singing Well',
    'Towns',
    26,
    20,
    'grass',
    'A village green with a wishing well, market awnings, wash tubs and a stone lane.',
    'Each coin buys one answer from the well. Today every answer is “behind you.” A washwoman has seen a second village reflected in the water and knows its inhabitants are trying to warn hers.',
    'town city village urban street well village market square mystery rural outdoor',
    ({ trail, oval, ring, items, scatter, person }) => {
      trail('cobble', 4, [
        [0, 12],
        [5, 12],
        [12, 10],
        [21, 10],
        [26, 10],
      ]);
      trail('gravel', 2.6, [
        [13, 0],
        [13, 5],
        [13, 14],
        [9, 17],
        [9, 20],
      ]);
      oval('brickroad', 13, 10, 5, 4.8);
      oval('flagstone', 13, 10, 3.8, 3.8);
      ring('flowers', 13, 10, 2.9, 4, 0.93, 0.84);
      items(
        ['well', 13, 10, 0, 1.32],
        ['coins', 11.42, 10.6],
        ['bucket', 14.67, 9.27],
        ['market-stall', 4.4, 4.2],
        ['produce', 4.41, 5.82],
        ['market-stall', 8.67, 4.2],
        ['spices', 8.61, 5.88],
        ['tub', 19.63, 14.78],
        ['tub', 21, 15.6],
        ['cloth', 19, 17],
        ['trough', 21, 13],
        ['bench', 16, 17.27],
        ['basket', 22.5, 14.38],
      );
      scatter(
        'tree',
        [2.7, 17, 1.35],
        [6, 16.4, 0.85],
        [18, 3.3, 1.42],
        [23, 4.6, 1.2],
        [23.86, 17.82, 0.94],
      );
      scatter('hedge', [3, 1.4], [6, 1.4], [9, 1.4], [18.2, 7], [21.21, 7], [24.21, 7]);
      person(0, 'Gerta', 18, 14.54, 'Washwoman', 'She tips every tub out before the water can settle.');
    },
  ),
  encounter(
    'reed-lights',
    'Lanterns in the Fen',
    'Frontiers',
    32,
    24,
    'swamp',
    'Crooked boardwalks link three dry islets to a reed-choked boat landing.',
    'Every lantern belongs to a missing traveller. The guide asks the party to snuff out the lights so the marsh will release them. The last lantern has the guide’s name on it.',
    'swamp marsh bog river water wilderness boat boardwalk wetland outdoor',
    ({ pool, trail, surface, scatter, items, person }) => {
      pool('deepwater', 21, 9, 9, 7);
      pool('mud', 7, 6, 6, 5);
      pool('grass', 7, 6, 5, 4);
      pool('mud', 24, 18, 6.6, 5);
      pool('mossland', 24, 18, 5, 4);
      pool('mud', 7, 19, 4.6, 3.8);
      surface(4, 5, 5, 14.4, 'boardwalk');
      surface(8.7, 5, 8, 2.4, 'boardwalk');
      trail('boardwalk', 2.4, [
        [6, 18],
        [11, 18],
        [16, 13],
        [25, 18],
        [32, 18],
      ]);
      items(
        ['rowboat', 17.95, 6.4],
        ['rope', 15.74, 5.86],
        ['barrel', 10, 5.74],
        ['tree', 4.8, 3.6],
        ['tree', 9, 3.4],
        ['tree', 24, 21],
        ['tent', 25, 15.54],
        ['campfire', 27.28, 19.5],
        ['crate', 7.9, 10],
      );
      for (const [x, y] of [
        [4, 7],
        [9, 7],
        [4, 14],
        [9, 14],
        [10, 19],
        [16, 11.9],
        [16, 14.4],
        [22, 17.73],
        [28.5, 17],
      ]) {
        items(['post', x, y], ['lantern', x, y]);
      }
      scatter(
        'reeds',
        [1.5, 5],
        [2, 11],
        [11.3, 9],
        [13, 13],
        [14.65, 20],
        [19.9, 20],
        [29.5, 14.5],
        [30.4, 6],
        [24, 2],
        [6.5, 21.5],
      );
      scatter('lily-pads', [2, 15], [11, 12], [19, 10], [25, 4], [26, 11], [30, 22]);
      person(14, 'Willow', 9.87, 17.5, 'Fen guide', 'Speaks in a whisper and never steps off the boards.');
    },
  ),
  encounter(
    'bell-below',
    'The Bell Below',
    'Frontiers',
    28,
    22,
    'snow',
    'An icebound lake split by dark fishing holes. A line of stones leads from the shore camp to a half-sunk boat.',
    'A bell rings under the ice each time a person steps onto the lake. On the seventh toll the boat will sink. Its owner is still alive in a pocket of air underneath it.',
    'lake snow winter frozen ice fishing mountain tundra wilderness outdoor',
    ({ pool, trail, items, scatter, person }) => {
      pool('ice', 15, 11.2, 11.5, 9.5);
      pool('water', 17.7, 7, 3.5, 2.7);
      pool('deepwater', 18.4, 7, 2.53, 1.93);
      pool('deepwater', 10, 14, 1.33, 1.42);
      pool('deepwater', 20.5, 15, 2.1, 1.13);
      trail('water', 0.35, [
        [4, 8],
        [9, 9],
        [11, 8],
        [13, 9.6],
        [18, 7],
        [16, 11],
        [19, 12],
        [20.7, 15],
        [24, 17],
      ]);
      items(
        ['tent', 3.65, 17.5, -35],
        ['campfire', 5.81, 14.65],
        ['bucket', 8.25, 14.45],
        ['rowboat', 15.55, 7, -24],
        ['rope', 13.97, 8.5],
        ['crate', 17, 10.3, 24],
        ['fish', 9, 16.3],
        ['lantern', 10.6, 12.42],
      );
      scatter(
        'snow-fir',
        [2, 2, 1.25],
        [5.41, 3],
        [2, 7.85],
        [8.65, 2.1],
        [23, 2, 1.23],
        [26.4, 4.42],
        [25.77, 19.88, 1.37],
        [22.35, 20, 0.8],
        [8, 19.86],
      );
      scatter(
        'boulder',
        [6.5, 11, 0.83],
        [9, 10.5, 0.51],
        [11.6, 10.16, 0.54],
        [13, 9.67, 0.65],
        [21, 12],
        [24, 8, 0.8],
      );
      person(1, 'Oda', 6.55, 12.24, 'Ice fisher', 'She is holding one end of a frayed rope.');
    },
  ),
  encounter(
    'glass-fall',
    'The Glassfall Crater',
    'Frontiers',
    36,
    26,
    'dune',
    'A ring of glassy impact debris lies between a dune camp and an abandoned dig.',
    'The fallen star is an egg. The prospectors intend to load it at dusk, when the parent will arrive looking for it. In the heat haze a second sun is already getting closer.',
    'desert sand meteor crater magic crystals dig expedition eggs wilderness outdoor',
    ({ pool, trail, scatter, ring, items, person }) => {
      trail('track', 3, [
        [0, 18],
        [7, 18],
        [12, 21],
        [25, 22],
        [31, 17],
        [31, 9],
        [36, 9],
      ]);
      pool('clay', 17.8, 12, 10.2, 9);
      pool('ashland', 17.8, 12, 8.4, 6.9);
      pool('shale', 17.8, 12, 5.8, 4.6);
      ring('crystals', 17.8, 12, 4, 9, 1.13);
      ring('rubble', 17.8, 12, 7.2, 9, 0.9, 0.22);
      items(
        ['nest', 17.8, 12, 0, 2.26],
        ['orb', 17.8, 12, 0, 1.55],
        ['tent', 4.42, 5.2, -19],
        ['tent', 4.73, 11.84, 16],
        ['campfire', 5.53, 8.43],
        ['chest', 2, 9],
        ['cart', 30, 13.7],
        ['workbench', 31.46, 4],
        ['scales', 31.46, 4],
        ['crate', 29.5, 6.3],
        ['crate', 30.61, 6.67],
        ['rope', 33, 11.72],
        ['pit', 31, 19.5],
        ['ladder', 31, 19.5, -18],
      );
      scatter(
        'cactus',
        [2, 15],
        [8.8, 2],
        [10.23, 7],
        [22.3, 2],
        [25, 4],
        [33.5, 16],
        [34, 23],
        [6, 22],
        [20, 24.5],
      );
      scatter('boulder', [2, 23], [9, 21], [13, 1.4], [28, 22.64], [34.5, 6]);
      person(10, 'Dara Flint', 28, 15, 'Prospector', 'Her goggles are fogged on the outside.');
    },
  ),
  encounter(
    'ember-chain',
    'The Ember Chain',
    'Frontiers',
    30,
    19,
    'lava',
    'Five basalt islands, a narrow stone crossing and a chain winch above a river of lava.',
    'Turning the winch lifts a buried shrine from the lava and lowers the central crossing. The stranded keeper knows a second counterweight is hidden beneath the offering bowl.',
    'lava volcanic fire volcano cavern basalt cave underdark islands bridge wilderness',
    ({ pool, trail, items, scatter, person }) => {
      for (const [x, y, r] of [
        [4.5, 10, 4],
        [9, 5, 3],
        [15, 9, 4.8],
        [20.5, 14, 3.9],
        [26, 8, 3.52],
      ]) {
        pool('ashland', x, y, r, r * 0.91);
        pool('shale', x, y, r * 0.79, r * 0.72);
      }
      trail('flagstone', 2.26, [
        [0, 10],
        [4, 10],
        [9, 5],
        [15, 9],
        [20, 14],
        [26, 8],
        [30, 8],
      ]);
      items(
        ['grindstone', 4.44, 11.56],
        ['chain', 5.84, 11.63],
        ['chain', 7, 11.57],
        ['shrine', 15, 7],
        ['offering', 15, 8.32],
        ['brazier', 12.15, 8.77],
        ['brazier', 17.8, 8.73],
        ['bones', 20.37, 16.2],
        ['statue', 25.78, 6],
        ['urn', 27.4, 6.86],
        ['rubble', 8.71, 3.9],
      );
      scatter(
        'boulder',
        [2.7, 8, 0.84],
        [7.42, 5, 0.65],
        [13, 11.5],
        [17, 11.62, 0.65],
        [23, 14.17, 0.82],
        [26.52, 10],
      );
      scatter(
        'crystals',
        [3, 12],
        [10.78, 4.63, 0.69],
        [16.65, 6, 0.86],
        [22.29, 15.9, 0.75],
        [27.87, 9.5, 0.67],
      );
      person(15, 'Aru', 14, 10.7, 'Shrine keeper', 'His robe has a frieze of tiny bronze bells.');
    },
  ),
  encounter(
    'last-hour',
    'The Last Hour',
    'Ruins',
    26,
    24,
    'mossland',
    'A ruined clock face built into a hillside. Twelve broken columns surround the two giant hands.',
    'The long hand moves whenever anyone tells a lie. At midnight the valley will repeat its worst day. The clockmaker wants one more chance to find someone she lost that morning.',
    'ruin ruins time clock temple puzzle magic outdoor overgrown',
    ({ trail, oval, wall, ring, items, scatter, person }) => {
      trail('oldroad', 3.3, [
        [13, 24],
        [13, 17],
        [13, 11],
      ]);
      oval('moss', 13, 11, 10, 10);
      oval('marble', 13, 11, 8.48, 8.48);
      oval('night', 13, 11, 6.94, 6.94);
      ring('column', 13, 11, 8.45, 12);
      ring('candles', 13, 11, 6, 12, 0.94);
      wall(13, 11, 9, 7);
      wall(13, 11, 18, 8);
      items(
        ['astrolabe', 13, 11, 0, 1.58],
        ['writing-desk', 19.74, 20.54],
        ['scroll', 20.5, 20.54],
        ['quill', 19.48, 20.52],
        ['stool', 19.78, 22],
        ['tent', 23.02, 17.74],
      );
      scatter('tree', [2.5, 3.8, 1.37], [6, 2.4], [2.5, 18.83, 1.26], [6.36, 21], [23.25, 3, 1.29]);
      scatter('rubble', [4, 7], [7, 15], [9, 17.4], [16, 18.43], [22, 12.74], [16.4, 2.47]);
      scatter('shrub', [2, 13], [5, 18], [21.5, 6], [24, 9], [8, 22]);
      person(
        10,
        'Pell Gray',
        17.42,
        20.56,
        'Clockmaker',
        'All six watches on her belt read different times.',
      );
    },
  ),
  encounter(
    'brine-vows',
    'Chapel of the Undertow',
    'Ruins',
    32,
    24,
    'water',
    'A drowned coastal chapel with a dry central aisle, a shattered apse and skiffs moored at opposite ends.',
    'Two ghosts ask the party to witness their wedding before the tide rises. One has been married here every full moon. The register beneath the altar holds a hundred different signatures in the same hand.',
    'ruin cathedral flooded underwater church beach sea coast ocean wedding shrine temple outdoor',
    ({ poly, surface, wall, items, scatter, person }) => {
      poly('deepwater', [
        [0, 0],
        [32, 0],
        [32, 24],
        [26, 24],
        [23, 18],
        [27, 8],
        [22, 4],
        [9, 3],
        [6, 10],
        [4, 21],
        [0, 24],
      ]);
      poly('moss', [
        [7, 11],
        [11, 7],
        [11, 4],
        [16, 1],
        [21, 4],
        [21, 9],
        [25, 10],
        [24, 21],
        [19, 20],
        [18, 23],
        [10, 22],
        [10, 18],
        [6, 15],
      ]);
      surface(14, 3, 4, 21, 'marble');
      surface(12, 5, 8, 4, 'marble');
      surface(6, 13, 20, 2, 'flagstone');
      for (const x of [10, 22]) {
        wall(x, 9, x, 12);
        wall(x, 15, x, 18);
        for (const y of [9, 12, 15, 18]) items(['column', x, y]);
        for (const y of [10.5, 12, 16, 17.5]) items(['pew', x === 10 ? 12.35 : 19.65, y, 0, 0.81]);
      }
      items(
        ['altar', 16, 6.4],
        ['book', 16, 6.37],
        ['mosaic', 16, 13.89],
        ['statue', 13.2, 6.4],
        ['statue', 18.8, 6.4],
        ['font', 16, 3.27],
        ['rowboat', 5.21, 12.87],
        ['rowboat', 27, 14.7],
        ['rope', 24.5, 13.94],
        ['rubble', 8.4, 10.48],
        ['rubble', 23.2, 17.43],
        ['flowers', 13.86, 8.72],
        ['flowers', 18.12, 8.72],
      );
      scatter('reeds', [6.5, 17], [9, 20], [11.3, 4.7], [24.25, 10], [23, 21], [19.4, 22.64]);
      person(9, 'Maren', 15, 8.3, 'Bride', 'Salt water beads on her veil.');
      person(11, 'Ede', 17, 8.3, 'Bride', 'She carries a bouquet of sea lavender.');
    },
  ),
  encounter(
    'echo-pit',
    'The Echo Pit',
    'Ruins',
    20,
    18,
    'shale',
    'A broken mine shaft, a rope ladder and clusters of resonant stone fill a cramped cavern.',
    'Something far below repeats every sound the party makes, one beat early. When the echo falls silent, the miner hears a warning in her own voice about the next crystal touched.',
    'ruin rocks crystal mine cave underground dungeon cavern tunnel underdark chasm',
    ({ pool, trail, items, scatter, person }) => {
      pool('night', 10, 9, 8.6, 7.4);
      trail('gravel', 2.55, [
        [0, 13],
        [4, 13],
        [10, 9],
        [14, 4],
        [20, 4],
      ]);
      pool('ashland', 10, 9, 4, 3);
      items(
        ['pit', 10, 9, -14, 2],
        ['ladder', 7.72, 10.12, 36],
        ['rope', 6.73, 11.53],
        ['campfire', 14.24, 13.4],
        ['bedroll', 16.02, 12.36, -20],
        ['crate', 13, 14.85],
        ['crate', 11.87, 14.87],
        ['bones', 12.46, 7.46],
        ['lantern', 8, 12.52],
      );
      scatter(
        'boulder',
        [2, 2, 1.24],
        [4, 4],
        [2.42, 7.4],
        [4.3, 8.6, 0.79],
        [4.39, 15.92],
        [9, 16.14],
        [13, 2],
        [18.45, 7],
        [17.74, 9],
        [18.44, 15.36],
      );
      scatter(
        'crystals',
        [6, 3, 1.64],
        [8, 4, 1.12],
        [3, 9.52, 1.4],
        [16.44, 6],
        [11.4, 3.9],
        [14.78, 9, 0.94],
        [7, 14, 0.86],
      );
      person(10, 'Resa', 5.62, 12.38, 'Miner', 'Her belt is hung with tuning forks.');
    },
  ),
  encounter(
    'rootbound-court',
    'The Rootbound Court',
    'Ruins',
    38,
    28,
    'pine',
    'A forest has swallowed an old courthouse. Gaps in its walls open onto a prison yard and a roofless records hall.',
    'A magistrate’s shade is still trying the tree for breaking into the court. A ledger in the records hall shows this was sacred woodland long before the courthouse stood. The tree has requested a defender.',
    'ruin castle forest woods dungeon overgrown prison courtyard library archive outdoor',
    ({ surface, trail, wall, room, door, window, items, scatter, person }) => {
      trail('oldroad', 4, [
        [0, 17],
        [8, 17],
        [16, 15],
        [17, 22],
        [17, 28],
      ]);
      surface(6, 4, 19, 19, 'moss');
      surface(12, 5, 10, 16, 'flagstone');
      surface(25, 11, 10, 11, 'gravel');
      room(25, 3, 10, 9, 'walnut');
      door(25, 8, 90);
      door(30, 12);
      window(35, 7, 90);
      for (const w of [
        [6, 13, 6, 4],
        [6, 4, 16, 4],
        [22, 4, 25, 4],
        [25, 4, 25, 15],
        [25, 19, 25, 23],
        [25, 23, 20, 23],
        [14, 23, 6, 23],
        [6, 23, 6, 19],
        [35, 12, 35, 22],
        [35, 22, 25, 22],
      ])
        wall(...w);
      items(
        ['mosaic', 17, 15, 0, 1.88],
        ['tree', 17, 15, 0, 1.71],
        ['throne', 17, 6.4, 180],
        ['desk', 17, 8.48],
        ['book', 17, 8.48],
        ['lectern', 21.42, 12],
        ['rubble', 19, 4],
        ['rubble', 6.12, 14],
        ['rubble', 24.4, 17.7],
        ['writing-desk', 32, 9.5],
        ['book', 32, 9.5],
        ['chair', 32, 8],
        ['chest', 27, 10.5],
        ['well', 30, 17.42],
        ['chain', 29, 19.5],
        ['grate', 32.9, 14.31],
      );
      scatter('bookshelf', [27.5, 4.2], [32.4, 4.2], [29, 7.2]);
      for (const x of [9, 22.45]) scatter('bench', [x, 10], [x, 14.2], [x, 18]);
      scatter('column', [12, 6], [22, 6], [12, 21], [22, 21]);
      scatter(
        'tree',
        [3, 3, 1.52],
        [3, 10],
        [9, 2],
        [19, 2],
        [3, 21],
        [6, 25.39, 1.21],
        [11, 25],
        [28, 25.24],
        [33, 25.4, 1.4],
        [36.29, 19, 0.91],
      );
      scatter('shrub', [8, 7], [8, 21], [13, 3], [20, 24], [36.33, 9], [34, 21], [23, 8]);
      person(3, 'Justice Yarrow', 17, 10.4, 'Magistrate', 'Roots have grown through the hem of her robes.');
    },
  ),
];
