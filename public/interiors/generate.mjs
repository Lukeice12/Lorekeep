// Seeded layouts use ordinary editable floor, prop, doorway and token objects.
// Content decisions come only from the seed. IDs stay fresh for every copy.
import { id } from '../shared.mjs';
import { shape, floor, prop, token, templates, attachInterior } from './model.mjs';
import { makeNPC } from './people.mjs';
import { polygon, ellipse } from './terrain.mjs';
import { strokeShape } from './outdoors.mjs';

export const mapThemes = {
  town: { river: 'River crossing', frost: 'Snowbound pass', oasis: 'Desert springs', forest: 'Woodland market' },
  dungeon: { crypt: 'Buried abbey', arcane: 'Astral archive', forge: 'Cinder foundry', fungal: 'Spore gardens' },
};
const sizes = ['small', 'medium', 'large'];
const densities = ['sparse', 'balanced', 'dense'];
function randomSource(seed) {
  let n = 2166136261;
  for (let i = 0; i < seed.length; i++) n = Math.imul(n ^ seed.charCodeAt(i), 16777619);
  const next = () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = (items) => items[int(0, items.length - 1)];
  const shuffle = (items) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, pick, shuffle };
}
function settings(options) {
  const {
    kind = 'town', size = 'medium', seed, name = '', theme = kind === 'town' ? 'river' : 'crypt',
    levels = 3, density = 'balanced', staff = false, locationId = '',
  } = options;
  if (typeof seed !== 'string' || !seed.trim() || seed.length > 100)
    throw Error('Enter a seed of 1–100 characters.');
  if (!Object.hasOwn(mapThemes, kind) || typeof kind !== 'string' ||
      !Object.hasOwn(mapThemes[kind], theme) || typeof theme !== 'string')
    throw Error('Choose a matching map type and setting.');
  if (!sizes.includes(size) || !densities.includes(density) ||
      !Number.isInteger(levels) || levels < 1 || levels > 5)
    throw Error('Choose a map size, density and 1–5 levels.');
  if (typeof name !== 'string' || name.length > 300 || typeof staff !== 'boolean' ||
      typeof locationId !== 'string' || (locationId && !/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(locationId)))
    throw Error('Check the map name, location and staff settings.');
  return { seed: seed.trim(), kind, name: name.trim(), theme, levels, size, density, staff, locationId };
}

function drawing(f) {
  const add = (o) => { f.objects.push(o); return o; };
  const put = (...args) => add(prop(...args));
  const tile = (style, x, y, w, h, layer = 'terrain') =>
    add(shape('floor', x, y, w, h, 0, { layer, style }));
  const path = (style, width, ...points) =>
    add({ id: id(), ...strokeShape(points, width, style, 'terrain') });
  const patch = (style, x, y, rx, ry) =>
    add({ id: id(), kind: 'floor', layer: 'terrain', angle: 0, style, ...polygon(ellipse(x, y, rx, ry)) });
  return { add, put, tile, path, patch };
}
const townPalette = {
  river: ['grass', 'meadow', 'tree', 'cobble', 'water', 'deepwater', 'thatch', 'ford'],
  frost: ['snow', 'tundra', 'snow-fir', 'oldroad', 'ice', 'water', 'frost', 'fell'],
  oasis: ['dune', 'scrub', 'palm', 'sandstone', 'beach', 'water', 'clay', 'spring'],
  forest: ['pine', 'mossland', 'pine', 'trail', 'pebbles', 'water', 'pine', 'wood'],
};
const roofByType = {
  Guildhouses: 'guild', Shops: 'slate', Smithies: 'forge', Inns: 'tavern',
  Bars: 'tavern', Towers: 'spire', 'Royal courts': 'court',
};
const townStarts = ['Lark', 'Ivory', 'Gannet', 'Honey', 'Amber', 'East', 'Kettle', 'Thorn', 'Kings', 'Swallow'];
const streetNotes = [
  'At dusk, every house leaves one copper coin on its doorstep. This morning the coins returned with a hole through each centre.',
  'The bridge keeper accepts a story in lieu of a toll. She has been keeping a list of people who tell the same story word for word.',
  'A new bell can be heard in the market at noon. Its sound follows the oldest resident from house to house.',
  'A visiting cooper is buying up every empty barrel. One of them washed ashore with next winter’s date on its lid.',
];
function town(options, rng) {
  const [ground, grass, tree, road, shallows, water, localRoof, ending] = townPalette[options.theme];
  const index = sizes.indexOf(options.size);
  const plots = index === 2 ? 3 : 2, rows = index === 0 ? 1 : 2;
  const width = plots * 42 + 40, height = rows * 48 + 14;
  const middle = width / 2;
  const streets = floor('Market streets');
  const title = rng.pick(townStarts) + ending;
  let plan = { id: id(), name: options.name || title, width, height,
    floors: [streets], locationId: options.locationId };
  const entries = [];
  const { put, tile, path, patch } = drawing(streets);
  const groundShape = tile(ground, middle, height / 2, width, height, 'ground');
  Object.assign(groundShape, { name: 'Map background', locked: true, note: rng.pick(streetNotes) });
  const banks = Array.from({ length: 10 }, (_, i) =>
    [middle + rng.int(-2, 2), 5 + i * (height - 10) / 9]);
  banks.unshift([banks[0][0], 0]);
  banks.push([banks.at(-1)[0], height]);
  for (let i = 0; i < plots * rows * 10; i++) {
    patch(grass, rng.int(6, width - 6), rng.int(5, height - 5), rng.int(3, 7), rng.int(2, 5));
  }
  path(shallows, 12, ...banks);
  path(water, 8, ...banks);
  const avenues = Array.from({ length: rows }, (_, i) => 31 + 48 * i + rng.int(-1, 1));
  for (const sign of [-1, 1]) {
    const x = middle + sign * 11;
    path(road, 3.8, [x, 1], [x, height - 1]);
    for (let y = 5; y < height; y += 6) {
      if (avenues.some((v) => Math.abs(v - y) < 8)) continue;
      put(rng.pick([tree, 'shrub', 'post']), x - sign * 3.4, y, rng.int(-20, 20), 0.9);
      if (rng.next() < 0.5) put('lantern', x + sign * 2.4, y);
    }
  }
  const sites = [];
  for (const y of avenues) {
    for (const sign of [-1, 1]) {
      const offset = rng.int(-2, 2);
      const points = [[middle + sign * 9, y]];
      for (let col = 0; col < plots; col++) {
        const x = middle + sign * (23 + 21 * col);
        const yy = y + offset * (col + 1) / plots;
        points.push([x, yy]);
        for (const side of [-1, 1]) sites.push({
          x: x + rng.int(-1, 1), y: yy + side * rng.int(12, 14), side, lane: yy,
        });
        if (col > 0) {
          const alleyX = x - sign * 10;
          path('gravel', 2, [alleyX, yy - 22], [alleyX, yy + 22]);
          put('post', alleyX + 1.4, yy + 3.5);
          put('lantern', alleyX + 1.4, yy + 3.5);
        }
      }
      points.push([sign < 0 ? 1 : width - 1, y + offset]);
      path(road, 5.5, ...points);
      const x = middle + sign * 11;
      patch('flagstone', x, y, 5, 6);
      patch('brickroad', x, y, 3.7, 4.6);
      put(sign > 0 ? 'fountain' : 'well', x, y + 3.1, 0, 1.1);
      put('market-stall', x, y - 3.5);
      put(rng.pick(['fish-stall', 'produce', 'spices', 'cloth']), x, y - 2.5);
    }
    tile('boardwalk', middle, y, 17, 5.4);
    for (const side of [-1, 1]) {
      for (let x = -6; x <= 6; x += 3) put('railing', middle + x, y + side * 2.6);
      for (const dx of [-7.5, 7.5]) {
        put('post', middle + dx, y + side * 2.6, 0, 1.8);
        put('lantern', middle + dx, y + side * 2.6, 0, 1.55);
      }
    }
  }
  const empty = options.density === 'sparse' ? Math.ceil(sites.length / 3)
    : options.density === 'balanced' ? Math.ceil(sites.length / 6) : 0;
  const lots = rng.shuffle(sites);
  const priorities = ['Inns', 'Shops', 'Houses', 'Smithies', 'Bars', 'Guildhouses', 'Towers', 'Royal courts'];
  const candidates = rng.shuffle(templates.filter((t) => t[4] === 'Interiors' && priorities.includes(t[5])));
  const rosters = [];
  for (const [i, site] of lots.entries()) {
    const { x, y, side, lane } = site;
    const angle = side === 1 ? 180 : 0;
    if (i >= lots.length - empty) {
      patch(grass, x, y, 8, 7);
      const square = rng.next() < 0.5;
      if (square) {
        patch(road, x, y, 6.8, 6.8);
        put('statue', x, y, angle, 1.8);
        for (const dx of [-4, 4]) put('bench', x + dx, y, 90);
      } else {
        for (const dx of [-4, 0, 4]) for (const dy of [-3, 0, 3]) put('garden', x + dx, y + dy, 0, 1.45);
      }
      for (const dx of [-6.4, 6.4]) put(tree, x + dx, y + side * 5, 0, 1.45);
      continue;
    }
    const type = priorities[i] || rng.pick(['Shops', 'Houses', 'Houses', 'Bars', 'Guildhouses']);
    const target = candidates.findIndex((t) => t[5] === type);
    const [building] = candidates.splice(Math.max(0, target), 1);
    const style = building[5] === 'Houses' ? localRoof :
      building[5] === 'Shops' && rng.next() < 0.55 ? rng.pick([localRoof, 'clay', 'pine']) : roofByType[building[5]];
    const size = rng.int(12, 15), depth = style === 'spire' ? size : size * 0.8;
    path(road, 2.6, [x, lane], [x, y - side * depth * 0.4]);
    const roof = put('roof-' + style, x, y, angle);
    roof.w = size;
    roof.h = depth;
    const front = y - side * (depth / 2 + 1.1);
    put('post', x - 3, front, 0, 1.25);
    put('lantern', x - 3, front, 0, 1.25);
    put(rng.pick(['flowers', 'crate', 'barrel', 'basket']), x + 3.5, front, 0, 1.25);
    if (i % 3 === 0) put('cart', x + 5.5, lane + side * 3.9, rng.int(-20, 20), 1.1);
    rosters.push([roof.id, building[0]]);
  }
  for (const side of [-1, 1]) {
    for (let x = 3; x < width - 2; x += rng.int(3, 5)) {
      if (Math.abs(x - middle) < 14) continue;
      const y = side < 0 ? rng.int(2, 5) : height - rng.int(2, 5);
      put(rng.next() > 0.23 ? tree : 'shrub', x, y, rng.int(-20, 20), 1 + rng.next() * 0.65);
    }
  }
  if (options.theme !== 'frost') {
    put('rowboat', middle, avenues[0] - 10, 78, 1.45);
    put('rowboat', middle + 0.5, avenues.at(-1) + 10, 100, 1.3);
  }
  for (const [roofId, key] of rosters) {
    const result = attachInterior(plan, roofId, key, '', options.staff);
    plan = result.plan;
    for (const npc of result.entries) entries.push({ ...npc, visible: false });
  }
  return { plan, entries };
}

const dungeonPalette = {
  crypt: {
    title: 'Abbey', hall: 'stone', floors: ['moss', 'stone', 'marble', 'night'], land: 'shale',
    feature: ['sarcophagus', 'altar', 'organ', 'shrine', 'statue', 'font'], accent: ['urn', 'coffin', 'candles', 'bone-pile'],
    names: ['Vigil', 'Ossuary', 'Lost Choir', 'Silent Cloister', 'Last Chapel'],
    thread: 'Each carved hand points toward a different grave. The only empty one belongs to the living abbot.',
    finale: 'sun-casket', npc: 9,
  },
  arcane: {
    title: 'Archive', hall: 'night', floors: ['tile', 'marble', 'walnut', 'night'], land: 'pebbles',
    feature: ['astrolabe', 'telescope', 'portal', 'magic-circle', 'astral-dial', 'alchemy'], accent: ['bookcase', 'crystals', 'globe', 'book-stack'],
    names: ['Ephemeris', 'Star Well', 'Glass Vault', 'Meridian', 'Unnumbered Shelf'],
    thread: 'The index has a blank line for each visitor. Write a name to open the corresponding memory in the final chamber.',
    finale: 'moon-mirror', npc: 8,
  },
  forge: {
    title: 'Foundry', hall: 'brick', floors: ['ash', 'gloom', 'stone', 'brick'], land: 'ashland',
    feature: ['forge', 'workbench', 'clock-train', 'grindstone', 'anvil', 'sluice-wheel'], accent: ['bellows', 'crate', 'grindstone', 'barrel'],
    names: ['Smelter', 'Low Kilns', 'Brass Threshold', 'Winding Hall', 'Last Furnace'],
    thread: 'The shift bell still rings underground. A maker’s stamp on every casting matches the missing engineer’s signet.',
    finale: 'wyrm-skull', npc: 10,
  },
  fungal: {
    title: 'Gardens', hall: 'moss', floors: ['moss', 'gloom', 'stone', 'night'], land: 'mossland',
    feature: ['crystals', 'mushrooms', 'nest', 'cauldron', 'ice-prism', 'boulder'], accent: ['herbs', 'mushrooms', 'web', 'rubble'],
    names: ['Blue Caps', 'Spore Well', 'Mist Pools', 'Amber Roots', 'Hollow Heart'],
    thread: 'A blue fungus blooms in the shape of footprints. An old path follows the prints against the flow of time.',
    finale: 'summoning-seal', npc: 4,
  },
};
const placeWords = ['Hollow', 'Whispering', 'Shrouded', 'Ashen', 'Gilded', 'Drowned', 'Forsaken', 'Sunless'];
const reasons = [
  'A previous visitor hid a chalk rubbing beneath a loose tile in the north corner.',
  'Someone has been leaving food here. The crumbs are fresh.',
  'The wall carvings repeat, except for one panel that shows a stairway.',
  'There is a draft from below. A scrap of the caretaker’s ledger is caught in the crack.',
  'A shallow niche holds a brass tally. Two notches match those on the final seal.',
  'Low voices travel through a narrow vent. A listener can hear the next room.',
];
const hallNames = ['Chapel', 'Store', 'Refuge', 'Gallery', 'Passage', 'Workshop', 'Library', 'Guard room'];
const keepers = ['Tess', 'Maud', 'Tarin', 'Mirren', 'Fenn', 'Jori', 'Caro', 'Seth'];
const adjacencies = (n, cols, rows) =>
  [n % cols ? n - 1 : -1, n % cols !== cols - 1 ? n + 1 : -1,
    n >= cols ? n - cols : -1, n + cols < rows * cols ? n + cols : -1].filter((v) => v >= 0);

// Start with a random route between both landings. Grow side chambers from
// that tree, then join a few adjacent chambers into optional loops.
function roomGraph(cols, rows, density, rng) {
  const size = cols * rows, active = new Set([0]), edges = [];
  let cursor = 0;
  function connect(a, b) {
    edges.push(a < b ? [a, b] : [b, a]);
    active.add(b);
  }
  for (const step of rng.shuffle([...Array(cols - 1).fill(1), ...Array(rows - 1).fill(cols)])) {
    connect(cursor, cursor + step);
    cursor += step;
  }
  const total = Math.max(cols + rows, Math.round(size * [0.59, 0.76, 0.95][density]));
  while (active.size < total) {
    const frontier = [...active].flatMap((a) =>
      adjacencies(a, cols, rows).filter((b) => !active.has(b)).map((b) => [a, b]));
    connect(...rng.pick(frontier));
  }
  const extras = [...active].flatMap((a) =>
    adjacencies(a, cols, rows).filter((b) => b > a && active.has(b) &&
      !edges.some(([x, y]) => a === x && b === y)).map((b) => [a, b]));
  edges.push(...rng.shuffle(extras).slice(0, Math.ceil(extras.length * [0, 0.4, 0.75][density])));
  return { active, edges };
}

function dungeon(options, rng) {
  const theme = dungeonPalette[options.theme];
  const [cols, rows] = [[4, 3], [5, 3], [6, 4]][sizes.indexOf(options.size)];
  const width = cols * 16, height = rows * 16, last = rows * cols - 1;
  const title = rng.pick(placeWords) + ' ' + theme.title;
  const floors = rng.shuffle(theme.names).slice(0, options.levels).map((name, i) => floor('B' + (i + 1) + ' · ' + name));
  const plan = { id: id(), name: options.name || title, width, height, locationId: options.locationId, floors };
  const entries = [];
  const names = rng.shuffle(keepers);
  for (const [level, f] of floors.entries()) {
    const { add, put, tile, patch } = drawing(f);
    const start = level % 2 ? last : 0, end = level % 2 ? 0 : last;
    const { active, edges } = roomGraph(cols, rows, densities.indexOf(options.density), rng);
    const axis = (length) => Array.from({ length }, (_, i) =>
      8 + i * 16 + (i === 0 || i === length - 1 ? 0 : rng.int(-1, 1)));
    const xs = axis(cols), ys = axis(rows);
    const rooms = new Map([...active].map((n) => {
      const x = xs[n % cols], y = ys[Math.floor(n / cols)];
      const w = rng.pick([8, 10, 12]), h = rng.pick([8, 10, 12]);
      return [n, { x, y, w, h }];
    }));
    // A rough stone skirt follows the plan instead of covering unused cells.
    for (const { x, y, w, h } of rooms.values()) patch(theme.land, x, y, w / 2 + 1.65, h / 2 + 1.65);
    Object.assign(f.objects[0], { name: f.name, note: theme.thread });
    for (const [a, b] of edges) {
      const src = rooms.get(a), dst = rooms.get(b), horizontal = src.y === dst.y;
      const start = horizontal ? src.x + src.w / 2 : src.y + src.h / 2;
      const end = horizontal ? dst.x - dst.w / 2 : dst.y - dst.h / 2;
      const middle = (start + end) / 2, length = end - start;
      const point = (p, side = 0) => horizontal ? [p, src.y + side] : [src.x + side, p];
      const corridor = tile(theme.hall, ...point(middle), horizontal ? length : 3, horizontal ? 3 : length, 'indoor');
      corridor.name = 'Passage';
      for (const offset of [-1.5, 1.5]) add(shape('wall', ...point(middle, offset),
        length, 0.4, horizontal ? 0 : 90, { style: theme.hall }));
      const shut = rng.next() < 0.43;
      for (const p of [start, end]) add(shape('door', ...point(p), 2.4, 0.5,
        horizontal ? 90 : 0, { doorState: p === end && shut ? 'closed' : 'open' }));
    }
    const group = rng.shuffle([...active].filter((n) => n !== start && n !== end));
    const occupant = group[0], cache = group[1];
    let roomNo = 0;
    for (const [n, { x, y, w, h }] of rooms) {
      const entrance = n === start, terminus = n === end;
      const vault = terminus && !floors[level + 1];
      const full = ++roomNo + ' · ' + (entrance ? level ? 'Upper landing' : 'Entrance' :
        terminus ? vault ? 'Inner sanctum' : 'Lower landing' : rng.pick(hallNames));
      const note = vault ? theme.thread : entrance ?
        (level ? 'The upward stair returns to ' + floors[level - 1].name + '.' : 'Begin at the western door. Two faded footprints lead inside.') :
        terminus ? 'The spiral stair descends to ' + floors[level + 1].name + '.' : rng.pick(reasons);
      add(shape('room', x, y, w, h, 0, { name: full, note, style: rng.pick(theme.floors) }));
      const dx = w / 2 - 1.45, dy = h / 2 - 1.45;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const asset = sy === -1 && sx === -1 ? 'brazier' :
          sy === 1 && sx === 1 ? 'column' : rng.pick(theme.accent);
        put(asset, x + sx * dx, y + sy * dy, sy === 1 ? 180 : 0, 0.88);
      }
      if (entrance && level === 0) {
        add(shape('door', x - w / 2, y, 2.5, 0.5, 90, { name: 'Entrance', doorState: 'open' }));
        put('runner', x, y, 90);
        put('lantern', x + 1, y + 1);
      } else if (entrance || (terminus && !vault)) {
        const other = floors[entrance ? level - 1 : level + 1];
        Object.assign(put('spiral-stairs', x, y, entrance ? 180 : 0, 1.12), {
          name: (entrance ? 'Up to ' : 'Down to ') + other.name, toFloor: other.id,
        });
      } else if (vault || n === cache) {
        put('mosaic', x, y, 0, 1.55);
        put(vault ? theme.finale : 'chest', x, y - 0.6).name = vault ? 'The heart of the site' : 'Supply cache';
        put(vault ? 'treasure' : 'coins', x + 1.2, y + 1.35);
      } else {
        const feature = rng.pick(theme.feature);
        put(feature, x, y - 0.5, rng.pick([0, 180]), 1.1);
        if (n === occupant && options.staff) {
          const npc = makeNPC(theme.npc, options.locationId);
          npc.name = names[level] + ' of the ' + theme.title;
          npc.secret = theme.thread;
          npc.notes = note;
          npc.visible = false;
          entries.push(npc);
          add(token(npc.id, x, y + 2.25));
        }
      }
    }
  }
  return { plan, entries };
}

export function generatePlan(options = {}) {
  const cfg = settings(options);
  const rng = randomSource(cfg.seed + '/' + cfg.kind);
  const result = cfg.kind === 'town' ? town(cfg, rng) : dungeon(cfg, rng);
  const { name, locationId, ...recipe } = cfg;
  result.plan.generation = { version: 1, ...recipe };
  return result;
}

// A saved map can be used as a reusable blueprint. Duplicate editable artwork
// and private annotations, regenerate all links, and leave the party and live
// exploration state in the original. Never copy a world-pack identity.
export function copyBlueprint(source, name, locationId = '') {
  if (!source?.floors?.length || !name?.trim() || name.length > 300)
    throw Error('Choose a map and give the copy a name.');
  const ids = new Map(source.floors.map((f) => [f.id, id()]));
  const floors = source.floors.map((f) => ({
    id: ids.get(f.id), name: f.name,
    ...(f.addressKey ? { addressKey: f.addressKey } : {}),
    objects: f.objects.filter((o) => o.kind !== 'token').map((o) => {
      const item = { ...structuredClone(o), id: id() };
      if (o.toFloor) item.toFloor = ids.get(o.toFloor);
      if (o.kind === 'door') delete item.doorState;
      return item;
    }),
  }));
  return {
    entries: [],
    plan: { id: id(), name: name.trim(), width: source.width, height: source.height, floors, locationId },
  };
}
