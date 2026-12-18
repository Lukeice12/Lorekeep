// A street plan is an overview. Each address opens a separate, full-size
// interior so the DM can share just the street, or just the current room level.
export const isRoof = (o) => o?.kind === 'prop' && (o.asset?.startsWith('roof-') || o.structure==='roof' && o.asset?.startsWith('realm-'));
export const isAddress = (o) => isRoof(o) && !!o.toFloor;

// Each lot gives its building template, roof, centre, width and facing.
const north = 180,
  east = -90,
  west = 90;
function streets(key, name, w, h, ground, lane, description, tags, sites, draw) {
  return {
    key,
    name,
    w,
    h,
    category: 'Towns',
    description,
    tags: 'large towns city streets interiors buildings houses village ' + tags,
    sites,
    build(api) {
      const { level, surface, put, trail, oval } = api;
      level('Town streets');
      surface(0, 0, w, h, ground);
      const road = (style, width, ...points) => trail(style, width, points);
      const items = (...rows) => rows.forEach((row) => put(...row));
      const row = (asset, x, y, count, dx, dy, scale = 1, angle = 0) => {
        for (let i = 0; i < count; i++) put(asset, x + i * dx, y + i * dy, angle, scale);
      };
      const grove = (asset, ...positions) => positions.forEach(([x, y, s = 1]) => put(asset, x, y, 0, s));
      const span = (x, y, len, breadth, vertical = false) => {
        const a = vertical ? 90 : 0;
        surface(x - len / 2, y - breadth / 2, len, breadth, 'boardwalk', a);
        const n = Math.ceil(len / 4);
        for (const side of [-1, 1]) {
          const edge = side * (breadth / 2 - 0.2);
          for (let i = 0; i < n; i++) {
            const t = len * ((i + 0.5) / n - 0.5);
            put('railing', x + (vertical ? edge : t), y + (vertical ? t : edge), a, len / n / 3);
          }
          for (const d of [-1, 1]) {
            const t = (len / 2 - 0.6) * d,
              px = x + (vertical ? edge : t),
              py = y + (vertical ? t : edge);
            put('post', px, py, 0, 1.8);
            put('lantern', px, py, 0, 1.6);
          }
        }
      };
      const plaza = (x, y, r, style, center = 'fountain') => {
        oval(style, x, y, r, r);
        oval('flagstone', x, y, r * 0.63, r * 0.63);
        oval('brickroad', x, y, r * 0.4, r * 0.4);
        put(center, x, y, 0, center === 'fountain' ? r / 5 : r / 3);
        for (const dx of [-1, 1])
          for (const dy of [-1, 1]) {
            const px = x + dx * r * 0.54,
              py = y + dy * r * 0.54;
            put('bench', px, py, dx === dy ? -45 : 45, 1.36);
            put('flowers', px + dx * 1.07, py + dy * 1.07, dx === dy ? -45 : 45, 1.4);
          }
      };
      const stalls = (x, y, count, dx, dy, a = 0) => {
        for (let i = 0; i < count; i++) {
          const px = x + i * dx,
            py = y + i * dy;
          put('market-stall', px, py, a, 1.47);
          const t = (a * Math.PI) / 180;
          put(
            ['produce', 'spices', 'fish-stall', 'cloth'][i % 4],
            px - 1.6 * Math.sin(t),
            py + 1.6 * Math.cos(t),
            a,
            1.27,
          );
        }
      };
      draw({ ...api, road, items, row, grove, span, plaza, stalls });
      const roofs = sites.map(([key, style, x, y, size, angle = 0, walk = 4], i) => {
        const depth = style === 'spire' ? size : 0.8 * size;
        const r = (angle * Math.PI) / 180,
          c = Math.round(Math.cos(r)),
          s = Math.round(Math.sin(r));
        const point = (u, v) => [x + u * c - v * s, y + u * s + v * c];
        if (walk > 0) {
          const start = depth * 0.43;
          road(lane, 2.6, point(0, start), point(0, start + walk));
          const scale = Math.min(1.35, size / 11);
          const sign = i % 2 ? 1 : -1;
          const p = point(sign * size * 0.24, depth * 0.48);
          put('post', ...p, 0, scale);
          put('lantern', ...p, 0, scale);
          put(
            ['barrel', 'shrub', 'flowers', 'crate', 'basket'][i % 5],
            ...point(-sign * size * 0.3, depth * 0.5),
            angle,
            scale,
          );
        }
        const roof = put('roof-' + style, x, y, angle);
        roof.w = size;
        roof.h = depth;
        return roof;
      });
      return { roofs };
    },
  };
}

// Most layouts have their main door on the south wall. These open on
// courtyards, wharves or side streets and list their public entrance first.
const sideEntries = new Set([
  'pirate', 'tea', 'syndicate', 'seaside',
  'three-furrows',
  'swansmere-manor',
  'pennywash-court',
  'seven-palms',
  'leadline-lodge',
  'hazelshoe',
  'meridian-society',
]);

export function connectRoof(roof, street, building, key, description) {
  const { name, floors } = building;
  const ground = floors[0];
  roof.name = name;
  if (!roof.note) roof.note = description;
  roof.toFloor = ground.id;
  const doors = ground.objects.filter((o) => o.kind === 'door' && !o.toFloor);
  const front = sideEntries.has(key) ? doors[0] : doors.reduce((a, b) => (a.y >= b.y ? a : b));
  front.toFloor = street.id;
  front.name = ('Exit to ' + street.name + ' · ' + name).slice(0, 300);
  for (const level of floors) {
    level.addressKey = key;
    level.name = level === ground ? name : (name + ' · ' + level.name).slice(0, 300);
  }
}

export const townsWithInteriors = [
  streets(
    'willowcross',
    'Willowcross',
    150,
    108,
    'grass',
    'trail',
    'A river town with three bridges, orchard farms, a fountain market and a guild quarter on the east bank.',
    'river bridges farms temperate fields market forest countryside',
    [
      ['three-furrows', 'thatch', 18, 12, 23, 0, 6],
      ['under-apple-hill', 'pine', 50, 12, 18, 0, 7],
      ['whistlewood-hut', 'thatch', 15, 35, 15, north, 7],
      ['buttercrust-oven', 'clay', 39, 35, 15, 0, 8],
      ['half-loaf', 'thatch', 55, 36, 13, 0, 8],
      ['milkstone-cheesemonger', 'slate', 14, 63, 16, north, 9],
      ['clover-kettle', 'tavern', 36, 64, 20, north, 8],
      ['briarbell-cottage', 'pine', 56, 64, 16, north, 10],
      ['hazelshoe', 'forge', 13, 91, 19, north, 8],
      ['orchard-rest', 'tavern', 39, 92, 21, north, 8],
      ['rainbell-flower-house', 'clay', 58, 91, 14, north, 9],
      ['wayfarers-hall', 'guild', 100, 12, 23, 0, 5],
      ['swansmere-manor', 'keep', 131, 12, 24, 0, 5],
      ['quickpost', 'thatch', 95, 36, 13, 0, 8],
      ['blue-poppy-apothecary', 'slate', 112, 35, 17, 0, 8],
      ['wrenwick', 'spire', 136, 35, 15, 0, 7],
      ['dogear-and-daughter', 'clay', 95, 65, 17, north, 10],
      ['pennywash-court', 'court', 135, 65, 20, north, 10],
      ['sunspoke-sanctuary', 'guild', 101, 93, 22, north, 7],
      ['gull-window', 'slate', 121, 92, 14, north, 9],
      ['needle-alley', 'clay', 138, 92, 13, north, 9],
    ],
    ({ road, surface, grove, items, row, plaza, span, stalls, npc }) => {
      surface(2, 2, 58, 18, 'field');
      surface(2, 81, 61, 24, 'meadow');
      road('pebbles', 19, [72, 0], [72, 12], [74, 28], [78, 44], [75, 59], [74, 80], [80, 96], [80, 108]);
      road('water', 15, [72, 0], [72, 12], [74, 28], [78, 44], [75, 59], [74, 80], [80, 96], [80, 108]);
      road('deepwater', 8, [72, 0], [72, 12], [74, 28], [78, 44], [75, 59], [74, 80], [80, 96], [80, 108]);
      for (const [x1, x2] of [
        [0, 68],
        [84, 150],
      ]) {
        for (const y of [24, 78]) road('dirt', 4, [x1, y], [x2, y]);
        road('cobble', 6, [x1, 49], [x2, 49]);
      }
      road('track', 4, [29, 0], [29, 14], [27, 29], [26, 48], [24, 70], [25, 98], [25, 108]);
      road(
        'oldroad',
        4,
        [114, 0],
        [114, 18],
        [124, 31],
        [124, 50],
        [121, 71],
        [112, 84],
        [114, 98],
        [114, 108],
      );
      span(73.5, 24, 23, 5);
      span(77, 49, 24, 7);
      span(74.5, 78, 23, 5);
      plaza(114, 58, 10, 'cobble');
      stalls(109, 68, 3, 5.6, 0, north);
      row('garden', 5, 5, 4, 0, 3.8, 1.6, 90);
      row('garden', 34, 5, 4, 0, 4.3, 1.6, 90);
      for (const x of [3, 8, 13, 18]) row('tree', x, 72.7, 2, 0, 2.65, 0.72);
      row('hedge', 4.5, 102, 5, 3.15, 0, 1.05);
      row('garden', 140, 102, 3, 3.3, 0, 1.18);
      row('garden', 6, 57, 4, 0, 3.75, 1.3, 90);
      row('garden', 30, 91, 3, 0, 3.4, 1.1, 90);
      row('hedge', 104, 73, 7, 3.1, 0, 1.04);
      row('flowers', 110, 72, 5, 2.4, 0, 1.17);
      grove(
        'tree',
        [6, 85, 1.9],
        [4, 89, 1.27],
        [27, 90, 1.5],
        [5, 98, 1.64],
        [65, 87, 1.77],
        [63, 97, 1.47],
        [88, 90, 1.46],
        [144, 88, 1.2],
        [132, 102, 1.4],
        [148, 59, 1.12],
        [143, 55, 1.6],
        [89, 60, 1.33],
        [126, 33, 1.52],
        [97, 22, 1.17],
        [146, 8, 1.48],
        [112, 3, 1.55],
        [63, 5, 1.54],
        [42, 4, 1.38],
        [24, 31, 1.38],
        [31, 40, 1.22],
      );
      grove(
        'shrub',
        [59, 6, 1.75],
        [5, 40, 2],
        [8, 43, 1.45],
        [22, 44, 1.32],
        [49, 35, 1.46],
        [90, 69, 2],
        [130, 58, 1.37],
        [148, 62, 1.89],
        [104, 17, 1.25],
        [25, 98, 1.89],
      );
      items(
        ['well', 126, 88, 0, 1.3],
        ['woodpile', 50, 97, 90, 1.45],
        ['cask-rack', 39, 81, 0, 1.45],
        ['cart', 31, 15, 5, 1.3],
        ['covered-wagon', 27, 34, 10, 1.32],
      );
      row('hedge', 98, 25.9, 6, 3, 0);
      row('hedge', 130, 26.4, 6, 3, 0);
      grove(
        'tree',
        [4, 34, 1.8],
        [5, 43, 1.6],
        [20, 45, 1.26],
        [33, 27, 1.2],
        [51, 27, 1.4],
        [60, 30],
        [63, 16, 1.5],
        [49, 59, 1.37],
        [65, 68, 1.5],
        [60, 103, 1.56],
        [28, 103, 1.7],
        [87, 9, 1.5],
        [86, 18, 1.62],
        [145, 23],
        [145, 43, 1.45],
        [130, 42],
        [104, 42, 1.1],
        [91, 54, 1.46],
        [144, 76, 1.47],
        [94, 80, 1.2],
        [92, 103, 1.7],
        [118, 103, 1.1],
        [147, 99, 1.43],
      );
      grove(
        'reeds',
        [67, 4],
        [67, 13, 1.7],
        [80, 16, 1.6],
        [70, 38, 1.64],
        [68, 58, 1.23],
        [68, 69, 1.5],
        [82, 61],
        [83, 73, 1.6],
        [82, 84, 1.5],
        [72, 100, 1.76],
      );
      items(
        ['rowboat', 79, 33, 12, 1.54],
        ['rowboat', 70, 66, 21, 1.56],
        ['cart', 45, 47, -70, 1.4],
        ['covered-wagon', 141, 51, -85, 1.45],
        ['well', 54, 23],
        ['picnic-table', 42, 74],
        ['picnic-table', 37, 74],
        ['hay', 36, 16, 10, 1.5],
      );
      npc(6, 'Tess Fairday', 108, 65, false, 'Market steward');
      npc(14, 'Tavin Ash', 83, 48, false, 'Bridge warden');
    },
  ),
  streets(
    'kestrel-quay',
    'Kestrel Quay',
    158,
    114,
    'deepwater',
    'boardwalk',
    'A deep-water port with stepped sea walls, three long wharves, a row of canal homes and a beacon on the breakwater.',
    'port coast harbor harbour dock boats water sea ship fishermen',
    [
      ['gull-window', 'slate', 12, 12, 15, 0, 7],
      ['needle-alley', 'clay', 29, 13, 14, 0, 7],
      ['black-grape-vintners', 'pine', 48, 12, 19, 0, 7],
      ['ledgerhall-bank', 'guild', 81, 12, 23, 0, 6],
      ['mothlight-theatre', 'tavern', 108, 12, 22, 0, 6],
      ['mourners-end', 'slate', 138, 12, 17, 0, 7],
      ['tallow-rope-and-sail', 'thatch', 16, 36, 21, north, 6],
      ['penny-lock-and-key', 'forge', 37, 35, 13, north, 7],
      ['ferrymans-cup', 'tavern', 78, 37, 20, 0, 8],
      ['tide-and-quill', 'slate', 102, 36, 19, north, 6],
      ['red-beam-hall', 'clay', 136, 36, 20, north, 6],
      ['salt-rivet', 'forge', 13, 65, 19, north, 9],
      ['leadline-lodge', 'guild', 36, 65, 21, north, 8],
      ['last-penny', 'tavern', 54, 64, 12, north, 8],
      ['riverglass-fishmonger', 'clay', 79, 64, 15, north, 8],
      ['pennywash-court', 'court', 100, 64, 19, north, 8],
      ['half-loaf', 'thatch', 119, 64, 14, north, 9],
      ['blacktide', 'spire', 144, 94, 17, west, 5],
      ['oarlock-houseboat', 'slate', 29, 93, 15, east, 3],
      ['meridian-society', 'slate', 139, 64, 18, north, 8],
    ],
    ({ poly, surface, road, row, grove, items, span, plaza, stalls, npc }) => {
      poly('water', [
        [0, 0],
        [158, 0],
        [158, 101],
        [115, 90],
        [78, 104],
        [42, 91],
        [2, 104],
        [0, 104],
      ]);
      surface(0, 0, 154, 79, 'flagstone');
      surface(0, 0, 154, 46, 'cobble');
      road('brickroad', 5, [0, 24], [154, 24]);
      road('oldroad', 6, [0, 50], [154, 50]);
      for (const x of [63, 122]) road('brickroad', 4, [x, 0], [x, 77]);
      road('water', 9, [61, 0], [61, 18], [55, 36], [62, 56], [63, 88]);
      road('deepwater', 5, [61, 0], [61, 18], [55, 36], [62, 56], [63, 84], [65, 91], [60, 99], [58, 107]);
      span(59.3, 24, 16, 6.5);
      span(59.6, 50, 16, 7);
      span(63, 74, 16, 5.5);
      plaza(116, 40, 8, 'oldroad', 'statue');
      stalls(8, 47, 5, 5.5, 0);
      for (const [x, d] of [
        [12, 28],
        [39, 32],
        [86, 30],
        [113, 23],
      ]) {
        surface(x - 3.7, 76, 7.4, d, 'boardwalk');
        for (const dx of [-3.34, 3.34]) row('post', x + dx, 79, 5, 0, (d - 4) / 4, 1.64);
        row('crate', x - 1.55, 83, 3, 0, 1.55, 1.5);
        row('barrel', x + 1, 76 + d - 4, 2, 1.8, 0, 1.54);
        items(
          ['rope', x + 1, 88, 0, 2],
          ['rowboat', x + 6.6, 88, 0, 2.14],
          ['rowboat', x - 6.55, 76 + d - 6, 9, 1.9],
        );
      }
      surface(0, 74, 58, 5, 'boardwalk');
      surface(69, 74, 84, 5, 'boardwalk');
      surface(136, 76, 17, 26, 'pebbles');
      surface(128, 78, 5, 18, 'boardwalk');
      surface(128, 92, 14, 5, 'boardwalk');
      surface(127.5, 75, 6, 5, 'boardwalk');
      row('barrel', 92, 21, 5, 1.62, 0, 1.46);
      row('crate', 132, 27, 6, 1.58, 0, 1.5);
      row('hedge', 69, 3, 8, 3.1, 0, 1.08);
      row('hedge', 95, 3, 8, 3.1, 0, 1.08);
      row('cask-rack', 74, 77, 5, 5.1, 0, 1.35);
      row('crate', 140, 86, 4, 2.1, 0, 1.6);
      grove(
        'tree',
        [4, 6, 1.5],
        [23, 19, 1.2],
        [69, 22, 1.17],
        [95, 8, 1.38],
        [127, 16, 1.59],
        [150, 19, 1.52],
        [45, 31, 1.35],
        [13, 27],
        [91, 44, 1.45],
        [149, 41, 1.6],
        [23, 57, 1.31],
        [129, 71, 1.2],
      );
      items(
        ['covered-wagon', 45, 50, 80, 1.39],
        ['cart', 108, 51, 68, 1.51],
        ['rowboat', 54, 37, 4, 1.5],
        ['rowboat', 69, 95, 45, 2.7],
        ['rowboat', 56, 106, 65, 2.44],
        ['rowboat', 145, 108, -73, 2.48],
      );
      npc(5, 'Binnie Salt', 41, 77, false, 'Harbour pilot');
      npc(13, 'Artis Fell', 85, 74, false, 'Customs clerk');
    },
  ),
  streets(
    'stillwinter',
    'Stillwinter',
    144,
    120,
    'snow',
    'gravel',
    'A mountain town built around a frozen lake, with a timber stockade, a miners’ road, snowy cabins and a hilltop watchtower.',
    'winter snow ice lake fishing mining mountains pass lumber forest',
    [
      ['whitepass-guides', 'guild', 19, 14, 21, 0, 9],
      ['frostlintel', 'frost', 43, 15, 18, 0, 9],
      ['shale-sleep', 'tavern', 68, 14, 19, 0, 8],
      ['whistlewood-hut', 'frost', 91, 15, 15, 0, 8],
      ['coalheart', 'forge', 121, 14, 26, 0, 6],
      ['snowshoe', 'forge', 17, 39, 19, north, 7],
      ['blackcap', 'pine', 40, 40, 19, north, 7],
      ['red-beam-hall', 'frost', 103, 40, 22, north, 7],
      ['lantern-and-leash', 'slate', 127, 40, 16, north, 9],
      ['half-loaf', 'frost', 16, 61, 15, east, 10],
      ['salt-and-cleaver', 'clay', 41, 61, 15, west, 9],
      ['briarbell-cottage', 'frost', 106, 62, 18, east, 9],
      ['keyhole', 'forge', 130, 62, 13, west, 8],
      ['quickpost', 'thatch', 14, 82, 13, east, 10],
      ['whispering-stag', 'tavern', 42, 82, 21, west, 8],
      ['mourners-end', 'slate', 100, 82, 17, east, 10],
      ['greywreath-monuments', 'frost', 128, 82, 17, west, 9],
      ['wayfarers-hall', 'keep', 18, 106, 22, north, 7],
      ['marmalade', 'clay', 45, 105, 14, north, 7],
      ['needle-alley', 'frost', 65, 106, 15, north, 8],
      ['orchard-bell-infirmary', 'guild', 91, 106, 21, north, 7],
      ['veiltower', 'spire', 123, 106, 17, north, 7],
    ],
    ({ road, oval, grove, items, row, plaza, surface, npc }) => {
      oval('tundra', 71, 60, 37, 42);
      oval('ice', 71, 61, 27, 34);
      oval('snow', 69, 56, 19, 24);
      oval('ice', 72, 58, 18, 23);
      oval('water', 74, 63, 7.36, 9);
      oval('deepwater', 74, 63, 5.25, 7.12);
      road('water', 0.68, [57, 38], [66, 44], [65, 51], [72, 56], [81, 72], [88, 72], [93, 81]);
      road('ice', 1.8, [51, 72], [63, 68], [77, 78], [78, 84], [81, 87]);
      road('gravel', 5, [0, 27], [144, 27]);
      road('gravel', 5, [0, 94], [144, 94]);
      for (const x of [28, 117]) road('track', 5, [x, 0], [x, 27], [x, 94], [x, 120]);
      road('track', 4, [0, 50], [55, 50]);
      road('track', 4, [90, 50], [144, 50]);
      for (const x of [4, 140]) {
        for (const [a, b] of [
          [4, 22],
          [31, 46],
          [55, 90],
          [98, 116],
        ]) {
          surface(x - 1, a, 2, b - a, 'boardwalk');
          row('post', x, a, Math.floor((b - a) / 2) + 1, 0, 2, 2);
        }
      }
      surface(47, 57, 14, 5, 'boardwalk');
      row('post', 49, 57.4, 4, 3.8, 0, 1.3);
      row('post', 49, 61.6, 4, 3.8, 0, 1.3);
      plaza(84, 92, 6.6, 'gravel', 'statue');
      grove(
        'snow-fir',
        [5, 4, 2],
        [9, 9, 1.37],
        [22, 3, 1.5],
        [35, 4, 1.83],
        [51, 6, 1.7],
        [56, 20, 1.48],
        [77, 5, 1.8],
        [84, 9, 1.3],
        [104, 10, 2.1],
        [107, 6, 1.5],
        [137, 17, 1.47],
        [51, 38, 1.6],
        [57, 33, 1.5],
        [85, 36, 1.77],
        [91, 44, 1.39],
        [12, 51, 1.2],
        [11, 71, 1.6],
        [48, 70, 1.74],
        [52, 77, 1.4],
        [92, 57, 1.62],
        [95, 70, 1.84],
        [133, 72, 1.45],
        [7, 111, 1.27],
        [37, 112, 1.85],
        [52, 114, 1.44],
        [74, 115, 1.4],
        [109, 106, 1.6],
        [113, 114, 1.83],
        [135, 111, 1.63],
      );
      grove(
        'boulder',
        [56, 50, 2],
        [87, 50, 1.74],
        [65, 86, 1.8],
        [58, 79, 1.2],
        [77, 33, 1.5],
        [135, 99, 1.8],
        [5, 68, 1.65],
      );
      grove(
        'snow-fir',
        [9, 25, 1.4],
        [39, 24, 1.25],
        [50, 29, 1.25],
        [80, 21, 1.66],
        [85, 18, 1.4],
        [103, 18, 1.73],
        [107, 21, 1.48],
        [128, 101, 1.83],
        [137, 106, 1.27],
        [136, 114, 1.78],
        [106, 114, 1.8],
        [34, 105, 1.55],
        [14, 116, 1.28],
        [54, 99, 1.34],
        [82, 81, 2.04],
        [84, 85, 1.3],
        [49, 54, 1.53],
        [53, 57, 1.3],
        [90, 67, 1.6],
        [92, 73, 1.21],
      );
      row('woodpile', 117, 24, 4, 4.4, 0, 1.71);
      row('woodpile', 9, 89, 4, 3.2, 0, 1.24);
      items(
        ['rowboat', 66.7, 66, -16, 1.7],
        ['campfire', 61, 59, 0, 1.45],
        ['bucket', 65, 59, 0, 1.5],
        ['tent', 83, 70, 22, 1.5],
        ['fish', 82, 63, 0, 1.56],
        ['covered-wagon', 28, 82, 3, 1.55],
        ['cart', 109, 28, 92, 1.68],
      );
      npc(14, 'Tella Hush', 65, 61, false, 'Ice guide');
      npc(10, 'Joss Buckler', 113, 23, false, 'Foreman');
    },
  ),
  streets(
    'citrine-gates',
    'The Citrine Gates',
    156,
    118,
    'dune',
    'sandstone',
    'A desert trading city beside a palm-lined spring. Visit the spice bazaar, public baths, observatory and walled caravan court.',
    'desert oasis bazaar sand spice palm gardens caravan trade merchants',
    [
      ['seven-palms', 'court', 23, 16, 26, 0, 9],
      ['red-saffron-exchange', 'dome', 54, 16, 25, 0, 9],
      ['seven-seals', 'keep', 89, 16, 27, 0, 9],
      ['starwell-observatory', 'spire', 119, 15, 20, 0, 9],
      ['half-loaf', 'clay', 140, 17, 14, 0, 10],
      ['neroli-and-rain', 'court', 17, 45, 15, north, 9],
      ['facets-of-amber', 'dome', 37, 45, 17, north, 9],
      ['gilded-wren', 'forge', 59, 46, 16, north, 10],
      ['milepost-mercantile', 'clay', 83, 45, 20, north, 7],
      ['madder-house', 'court', 106, 45, 17, north, 8],
      ['orange-blossom-court', 'court', 134, 46, 23, north, 8],
      ['needle-alley', 'clay', 16, 69, 14, east, 11],
      ['foxglove-club', 'dome', 46, 70, 21, west, 8],
      ['pennywash-court', 'court', 107, 70, 21, east, 7],
      ['kiln-and-kestrel', 'clay', 137, 69, 18, west, 9],
      ['blue-fire', 'forge', 18, 97, 20, north, 8],
      ['mourners-end', 'court', 40, 96, 17, north, 9],
      ['swansmere-manor', 'dome', 63, 98, 22, north, 8],
      ['meridian-society', 'slate', 91, 97, 21, north, 9],
      ['briarbell-cottage', 'clay', 112, 98, 16, north, 9],
      ['hearthspring-baths', 'dome', 136, 97, 22, north, 8],
    ],
    ({ surface, road, oval, row, grove, items, stalls, wall, door, npc }) => {
      surface(6, 5, 144, 106, 'sandstone');
      road('brickroad', 6, [0, 31], [156, 31]);
      road('brickroad', 6, [0, 83], [156, 83]);
      road('brickroad', 5, [73, 0], [73, 31], [70, 48], [60, 54], [30, 57], [30, 83], [28, 100], [28, 118]);
      road('brickroad', 5, [105, 0], [105, 28], [119, 39], [123, 58], [123, 118]);
      road('oldroad', 3, [0, 57], [31, 57], [52, 56], [75, 55], [114, 57], [156, 57]);
      oval('field', 76, 69, 20, 13);
      oval('beach', 76, 69, 17, 11);
      oval('water', 76, 69, 14, 8);
      oval('deepwater', 78, 68, 9, 5);
      for (const x of [5, 151]) {
        for (const [a, b] of [
          [5, 26],
          [36, 53],
          [61, 79],
          [87, 111],
        ]) {
          wall(x, a, x, b);
          items(['column', x, a, 0, 2.6], ['column', x, b, 0, 2.6]);
        }
      }
      for (const y of [5, 111]) {
        wall(5, y, 151, y);
        for (const x of y === 5 ? [73, 105] : [28, 123]) {
          door(x, y, 0, 5);
          items(['brazier', x - 4, y, 0, 1.7], ['brazier', x + 4, y, 0, 1.7]);
        }
      }
      stalls(39, 26, 5, 6.35, 0);
      stalls(79, 36, 5, 6, 0, north);
      grove(
        'palm',
        [12, 28, 2],
        [31, 29, 1.8],
        [70, 22, 2.3],
        [96, 30, 1.75],
        [129, 28, 2],
        [146, 27, 2.25],
        [9, 50, 2],
        [50, 41, 2.1],
        [96, 44, 1.82],
        [117, 50, 2],
        [57, 61, 2.8],
        [61, 66, 2.44],
        [65, 60, 2],
        [58, 75, 2.6],
        [69, 78, 2.48],
        [79, 80, 2.3],
        [90, 76, 2.73],
        [92, 62, 2.3],
        [85, 59, 2.7],
        [144, 78, 2.4],
        [12, 108, 1.76],
        [35, 105, 1.87],
        [75, 93, 2.75],
        [114, 87, 1.88],
        [143, 108, 2.1],
      );
      row('cactus', 2, 14, 3, 0, 4, 1.44);
      row('cactus', 154, 99, 3, 0, 5, 1.35);
      items(
        ['covered-wagon', 18, 31, 86, 1.54],
        ['cart', 116, 57, 82, 1.53],
        ['well', 54, 80, 0, 1.67],
        ['rowboat', 84, 66, 74, 1.3],
        ['pavilion', 42, 114, 0, 1.43],
        ['tent', 52, 114, 12, 1.42],
        ['tent', 59, 114, 0, 1.36],
        ['spices', 99, 55, 0, 1.6],
      );
      npc(7, 'Rula Saffron', 64, 28, false, 'Caravan master');
      npc(13, 'Benny Coil', 82, 39, false, 'Cloth trader');
    },
  ),
  streets(
    'crownmere',
    'Crownmere',
    196,
    152,
    'meadow',
    'flagstone',
    'A walled capital with a royal quarter, theatre row, guild courts, two market squares and a riverside suburb beyond the gates.',
    'capital urban castle walled city magic theatre gardens royal palace river guilds',
    [
      ['red-beam-hall', 'thatch', 16, 14, 22, 0, 9],
      ['three-furrows', 'pine', 43, 14, 22, 0, 9],
      ['yarrow-cloister', 'guild', 70, 15, 20, 0, 8],
      ['swansmere-manor', 'keep', 98, 14, 27, 0, 8],
      ['sunspoke-sanctuary', 'guild', 127, 14, 22, 0, 9],
      ['asterglass', 'spire', 155, 15, 18, 0, 10],
      ['mourners-end', 'slate', 179, 15, 17, 0, 10],
      ['under-apple-hill', 'thatch', 16, 47, 19, north, 10],
      ['pennywash-court', 'court', 41, 47, 22, north, 10],
      ['black-grape-vintners', 'pine', 71, 46, 19, north, 10],
      ['mothlight-theatre', 'tavern', 126, 46, 22, north, 9],
      ['gilt-lyre', 'slate', 155, 46, 18, north, 10],
      ['oriole-strings', 'clay', 178, 46, 17, north, 11],
      ['needle-alley', 'slate', 16, 73, 14, 0, 10],
      ['velvet-knot', 'tavern', 40, 73, 20, 0, 9],
      ['keyhole', 'forge', 66, 74, 15, 0, 9],
      ['jackdaw-toyworks', 'clay', 84, 73, 16, 0, 10],
      ['ledgerhall-bank', 'guild', 113, 73, 20, 0, 8],
      ['spindle-and-hem', 'pine', 132, 73, 15, 0, 10],
      ['moonblind-arcana', 'spire', 156, 73, 17, 0, 8],
      ['marmalade', 'tavern', 179, 73, 16, 0, 9],
      ['briarbell-cottage', 'pine', 17, 101, 17, north, 8],
      ['swans-court', 'tavern', 40, 101, 22, north, 7],
      ['wayfarers-hall', 'guild', 68, 101, 21, north, 7],
      ['thimblewick-candle-kiosk', 'thatch', 87, 100, 11, north, 10],
      ['dogear-and-daughter', 'slate', 110, 101, 17, north, 8],
      ['meridian-society', 'guild', 132, 101, 20, north, 8],
      ['gull-window', 'clay', 157, 101, 15, north, 10],
      ['silent-chime', 'forge', 179, 101, 19, north, 8],
      ['ferrymans-cup', 'tavern', 34, 139, 20, 0, 5],
      ['half-loaf', 'thatch', 72, 139, 14, 0, 6],
      ['buttercrust-oven', 'clay', 120, 139, 17, 0, 6],
      ['salt-and-cleaver', 'slate', 165, 139, 17, 0, 6],
    ],
    ({ surface, road, row, wall, door, items, grove, plaza, span, stalls, npc }) => {
      surface(4, 4, 188, 109, 'cobble');
      surface(58, 4, 80, 54, 'grass');
      surface(80, 4, 36, 23, 'flagstone');
      surface(80, 34, 36, 24, 'meadow');
      surface(6, 7, 48, 48, 'grass');
      surface(5, 91, 47, 21, 'grass');
      surface(145, 6, 45, 21, 'mossland');
      for (const y of [30, 60, 87]) road('brickroad', 5.5, [0, y], [196, y]);
      for (const x of [55, 98, 144]) road('flagstone', 5.6, [x, 0], [x, 113]);
      road('oldroad', 3, [28, 0], [28, 114]);
      road('oldroad', 3, [168, 0], [168, 114]);
      for (const x of [4, 192]) {
        wall(x, 4, x, 113);
        for (const y of [30, 60, 87]) door(x, y, 90, 6.6);
      }
      for (const y of [4, 113]) {
        wall(4, y, 192, y);
        for (const x of [55, 98, 144]) door(x, y, 0, 6.6);
        for (const x of [4, 28, 48, 62, 90, 106, 136, 152, 168, 192]) items(['column', x, y, 0, 3.8]);
      }
      plaza(98, 45, 13, 'brickroad');
      plaza(55, 60, 8, 'oldroad', 'statue');
      plaza(144, 59, 7.8, 'oldroad', 'statue');
      row('hedge', 84, 37, 6, 0, 3.2, 1.05, 90);
      row('hedge', 112, 37, 6, 0, 3.2, 1.05, 90);
      stalls(62, 64, 6, 5.9, 0);
      stalls(105, 56.7, 6, 5.75, 0);
      stalls(148, 91, 7, 5.65, 0, north);
      grove(
        'tree',
        [8, 24, 1.65],
        [25, 24, 1.42],
        [33, 24, 1.45],
        [52, 24, 1.33],
        [8, 37, 1.45],
        [35, 54, 1.54],
        [26, 53, 1.23],
        [61, 22, 1.6],
        [82, 24, 1.97],
        [114, 23, 1.8],
        [139, 24, 1.41],
        [166, 15, 1.54],
        [184, 26, 1.7],
        [73, 35, 1.24],
        [84, 35, 1.5],
        [112, 35, 1.56],
        [84, 55, 1.5],
        [112, 55, 1.56],
        [186, 55, 1.5],
        [25, 80, 1.53],
        [49, 80, 1.49],
        [92, 81, 1.52],
        [122, 80, 1.51],
        [168, 79, 1.44],
        [8, 109, 1.49],
        [23, 109, 1.59],
        [60, 109, 1.3],
        [82, 109, 1.24],
        [140, 108, 1.31],
        [185, 110, 1.27],
      );
      surface(0, 115, 196, 14, 'pebbles');
      surface(0, 116, 196, 12, 'water');
      surface(0, 119, 196, 6, 'deepwater');
      for (const x of [55, 98, 144]) {
        span(x, 122, 17, 6.5, true);
        road('track', 5, [x, 130], [x, 152]);
      }
      road('dirt', 4, [0, 148], [196, 148]);
      row('garden', 14, 132, 5, 4.66, 0, 1.65);
      row('garden', 184, 132, 3, 4.9, 0, 1.53);
      row('hedge', 35, 131, 5, 3, 0);
      row('hedge', 109, 131, 9, 3, 0);
      row('hedge', 99, 24, 4, 3.15, 0);
      row('hedge', 86, 24, 4, 3.15, 0);
      grove(
        'tree',
        [48, 137, 1.9],
        [42, 144, 1.7],
        [64, 133, 1.6],
        [77, 132, 1.5],
        [80, 136, 1.4],
        [109, 136, 2],
        [132, 135, 1.67],
        [133, 141, 1.82],
        [157, 132, 1.58],
        [171, 132, 1.38],
        [52, 68, 1.3],
        [45, 84, 1.2],
        [14, 82, 1.44],
        [135, 81, 1.35],
        [170, 68, 1.34],
        [180, 36, 1.5],
      );
      row('tree', 5, 138, 4, 4.4, 0, 1.25);
      row('tree', 178, 137, 4, 4.7, 0, 1.29);
      items(
        ['rowboat', 21, 119, 71, 2],
        ['rowboat', 78, 125, 83, 1.82],
        ['rowboat', 176, 119, 83, 2.1],
        ['covered-wagon', 98, 77, 5, 1.74],
        ['cart', 24, 59, 79, 1.65],
        ['cart', 149, 32, 8, 1.59],
        ['well', 87, 138, 0, 1.8],
      );
      npc(2, 'Perrin Lake', 94, 109, false, 'Captain of the gate');
      npc(11, 'Polly Reed', 92, 46, false, 'Court musician');
      npc(7, 'Nell Vine', 103, 36, false, 'Royal herald');
    },
  ),
];
