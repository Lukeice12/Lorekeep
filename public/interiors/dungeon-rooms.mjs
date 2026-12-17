// All dimensions are squares. Keep a clear approach to the centre of every
// wall, even in a four-way room. Small tabletop details stay separate props.
export const chambers = {
  stair: ['Stair landing', null, 'bevel'],
  E: ['Threshold'],
  A: ['High altar', 'marble', 'bevel'],
  B: ['Bunkroom', 'ash'],
  C: ['Cell block', 'stone'],
  D: ['Banquet hall', 'walnut'],
  F: ['Foundry', 'brick'],
  G: ['Winter garden', 'moss', 'bevel'],
  H: ['Audience chamber', null, 'bevel'],
  I: ['Inscription circle', 'night', 'round'],
  J: ['Cistern', null, 'round'],
  K: ['Scullery', 'brick'],
  L: ['Book vault', 'walnut'],
  M: ['Burial chamber', null, 'bevel'],
  N: ['Ossuary'],
  O: ['Orrery', 'night', 'round'],
  P: ['Deep shaft', 'stone', 'bevel'],
  Q: ['Cantors’ gallery', 'oak'],
  R: ['Registry', 'tile'],
  S: ['Reliquary', 'marble', 'round'],
  T: ['Treasury', 'tile', 'bevel'],
  U: ['Urn court', null, 'round'],
  V: ['Laboratory', 'tile'],
  W: ['Wellhead', null, 'bevel'],
  X: ['Gate chamber', 'night', 'round'],
  Y: ['Guard post'],
  Z: ['Collapsed gallery'],
  a: ['Astrologer’s chamber', 'walnut', 'bevel'],
  b: ['Boat landing', 'ash'],
  c: ['Counting room', 'oak'],
  d: ['Dragon shrine', null, 'bevel'],
  f: ['Flood control', 'stone'],
  g: ['Glasshouse', 'moss'],
  h: ['Hearth room', 'oak'],
  i: ['Ice vault', null, 'bevel'],
  k: ['Kiln room', 'brick'],
  l: ['Lightwell', 'marble', 'round'],
  m: ['Looking glass', 'night', 'bevel'],
  p: ['Prayer hall', 'marble'],
  r: ['Reading hall', 'oak'],
  s: ['Storeroom', 'ash'],
  t: ['Clockworks', null, 'round'],
  v: ['Vine court', 'moss', 'bevel'],
  w: ['Workshop'],
};
export function furnish(api, cell, variant, entrance) {
  const { symbol, x, y, rx, ry } = cell;
  const open = (d) => cell.exits[d] || entrance === d;
  const place = (asset, a = 0, b = 0, r = 0, k = 1) => api.put(asset, x + a, y + b, r, k);
  const items = (...rows) => rows.forEach((row) => place(...row));
  const ux = rx - 1.68,
    uy = ry - 1.7;
  const corners = (asset, other = asset, a = ux, b = uy, scale = 1) => {
    for (const dir of [-1, 1]) {
      place(asset, dir * a, -b, 0, scale);
      place(other, dir * a, b, 180, scale);
    }
  };
  const oval = (mat, dx, dy, a, b) => (api.oval(mat, x + dx, y + dy, a, b).layer = 'indoor');
  const shelves = (asset, amount = 2) => {
    for (const sign of [-1, 1])
      for (const side of [-1, 1]) {
        const r = sign === side ? 0 : 180;
        place(asset, sign * (rx * 0.5 + 0.4), side * (ry - 0.77), r, Math.min(1, (rx - 1.65) / 3.5));
        if (amount > 1 && ry >= 5.4) place(asset, sign * (rx - 0.73), side * (ry * 0.46 + 0.15), 90 + r, 0.8);
      }
  };
  const wheel = (asset, n, r, k = 1) => {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * (i + 0.5)) / n;
      place(asset, r * Math.cos(a), r * Math.sin(a), 90 + (a * 180) / Math.PI, k);
    }
  };
  const size = Math.min(rx, ry);
  // Extra colonnades on the long sides of great halls.
  if (rx > 8)
    for (const side of [-1, 1]) for (const dir of [-1, 1]) place('column', dir * 3.1, side * (ry - 1.08));
  if (ry > 8)
    for (const side of [-1, 1]) for (const dir of [-1, 1]) place('column', dir * (rx - 1.08), side * 3.1);
  switch (symbol) {
    case 'E':
      corners('statue', 'brazier');
      place('mosaic', 0, 0, 45, 1.3);
      if (ry >= 6)
        for (const d of [-1, 1]) {
          if (!open(d < 0 ? 3 : 1)) place('bench', d * (rx - 1), 0, 90);
        }
      break;
    case 'A':
      corners('column', 'brazier', ux * 0.91, uy * 0.91);
      items(['round-rug', 0, 0, 0, 1.62], ['altar'], ['candelabra', -0.52], ['offering', 0.65]);
      break;
    case 'B':
      for (const d of [-1, 1])
        for (const s of [-1, 1]) {
          place('cot', d * (rx - 1.08), s * (ry - 1.75), s < 0 ? 0 : 180);
          place('chest', d * (rx - 2.7), s * (ry - 1), 0, 0.87);
        }
      items(['rug', 0, 0, 90], ['card-table'], ['dice', 0.36, 0.1], ['cards', -0.44, -0.22]);
      break;
    case 'C':
      for (const d of [-1, 1])
        for (const s of [-1, 1]) {
          place(s === d ? 'bedroll' : 'bones', d * (rx - 1.35), s * (ry - 1.68), 90, 0.8);
          place('prison-bars', d * (rx - 1.76), s * (ry - 2.8), 0, 0.98);
          place('chain', d * (rx - 2.45), s * (ry - 0.86), 0, 0.68);
        }
      place('grate');
      break;
    case 'D':
      corners('candelabra', 'barrel');
      items(
        ['rug', 0, 0, 0, 1.66],
        ['long-table'],
        ['feast'],
        ['goblet', 1.53, 0.1],
        ['bread', -1.52],
        ['bench', 0, -1.62],
        ['bench', 0, 1.62],
      );
      break;
    case 'F':
      for (const s of [-1, 1])
        items(
          ['forge', s * ux, -uy, 0, 0.92],
          ['bellows', s * (rx - 0.8), uy],
          ['woodpile', s * (rx - 2.6), ry - 0.88, 0, 0.8],
        );
      items(['anvil', 0, 0, 0, 1.48], ['grate', -2, 0.35]);
      break;
    case 'G':
    case 'v':
      oval('mossland', 0, 0, rx * 0.74, ry * 0.72);
      corners(symbol === 'G' ? 'garden' : 'shrub', 'flowers', ux * 0.9, uy * 0.88, 0.87);
      items(
        [symbol === 'G' ? 'tree' : 'fountain', 0, 0, 0, 1.06],
        ['mushrooms', -1.44, 0.95],
        ['mushrooms', 1.25, -1.11],
      );
      break;
    case 'H':
      corners('statue', 'column', ux * 0.92, uy * 0.9);
      items(
        ['runner', 0, 1.04, 0, 1.24],
        ['platform', 0, -0.8, 0, 1.13],
        ['throne', 0, -0.8, 0, 1.24],
        ['brazier', -1.73, -1],
        ['brazier', 1.73, -1],
      );
      break;
    case 'I':
      place('summoning-seal', 0, 0, variant * 15, size * 0.33);
      wheel('candles', 8, size * 0.75, 0.93);
      place('orb', 0, 0, 0, 1.33);
      break;
    case 'J':
      oval('water', 0, 0, rx * 0.6, ry * 0.6);
      oval('deepwater', 0, 0, rx * 0.43, ry * 0.43);
      corners('column', 'urn', ux * 0.89, uy * 0.89);
      items(['lily-pads', -1, -0.77, 0, 0.71], ['grate', 0.4, 0.15, 0, 1.1]);
      break;
    case 'K':
      items(
        ['oven', -ux, -uy],
        ['pantry', ux, -uy],
        ['sink', ux, uy],
        ['barrel', -ux, uy],
        ['crate', -ux + 1.12, uy],
        ['kitchen-counter'],
        ['pot', -0.8],
        ['pan', 0.67, 0.05],
      );
      break;
    case 'L':
    case 'r':
      shelves('bookshelf', symbol === 'r' ? 1 : 2);
      items(
        ['rug', 0, 0, 0, 1.35],
        ['writing-desk'],
        ['book-stack', -1],
        ['book', 0.16, 0.14],
        ['quill', 1, -0.12],
        ['chair', 0, -1.38, 180],
      );
      if (symbol === 'r') for (const s of [-1, 1]) place('armchair', s * ux, uy, s * 35);
      break;
    case 'M':
      corners('urn', 'candles', ux * 0.88, uy * 0.88);
      items(['mosaic', 0, 0, 45, 1.32], ['sarcophagus', 0, 0, 0, 1.34]);
      if (rx > 5)
        for (const s of [-1, 1]) {
          if (!open(s < 0 ? 3 : 1)) place('sarcophagus', s * (rx - 1.55), 0);
          else if (ry > 5 && !open(s < 0 ? 0 : 2)) place('sarcophagus', 0, s * (ry - 1.55), 90);
        }
      break;
    case 'N':
      corners('coffin', 'grave');
      items(['bone-pile', 0, 0, variant * 90, 1.1], ['bones', 1.55, -0.4], ['web', rx - 1, ry - 1]);
      break;
    case 'O':
      corners('crystals', 'brazier', ux * 0.86, uy * 0.87);
      items(['mosaic', 0, 0, 0, 1.8], ['astral-dial', 0, 0, variant * 40, 1.36], ['astrolabe', 0, 0, 0, 1.3]);
      break;
    case 'P':
      items(['pit', 0, 0, 0, 1.51], ['chain', 1.8, -1.1], ['rope', -2.1, 1.26]);
      corners('rubble', 'post', ux * 0.86, uy * 0.86, 0.87);
      break;
    case 'Q':
      corners('harp', 'candelabra');
      items(['round-rug', 0, 0, 0, 1.54], ['organ', 0, -0.48, 0, 1.19], ['stool', 0, 1.06]);
      break;
    case 'R':
    case 'c':
      shelves(symbol === 'R' ? 'bookcase' : 'wine-rack', 1);
      items(
        ['desk'],
        ['chair', 0, -1.18, 180],
        ['scroll', -0.52],
        ['quill', 0.53],
        ['strongbox', ux, uy],
        ['chest', -ux, uy],
      );
      if (symbol === 'c') items(['coins', ux, uy], ['scales', -ux, -uy + 0.68]);
      break;
    case 'S':
    case 'l':
      corners('statue', 'column', ux * 0.86, uy * 0.86, 0.94);
      items(
        ['mosaic', 0, 0, 0, 1.55],
        ['font', 0, 0, 0, 1.34],
        [symbol === 'S' ? 'crystals' : 'orb', 0, 0, 0, 1.12],
      );
      break;
    case 'T':
      corners('chest', 'treasure', ux * 0.91, uy * 0.91);
      items(
        ['round-rug', 0, 0, 0, 1.39],
        ['sun-casket', 0, 0, 0, 1.45],
        ['coins', -1.29, 0.21],
        ['coins', 0.97, 1.09],
        ['goblet', 1.65, 0.36],
        ['strongbox', -0.9, -1.27],
      );
      break;
    case 'U':
      wheel('urn', 8, size * 0.69, 1.15);
      items(['mosaic', 0, 0, 0, 1.12], ['statue', 0, 0, 0, 1.17]);
      break;
    case 'V':
      corners('alchemy', 'cauldron', ux, uy, 0.86);
      items(['potions', ux, -uy], ['herbs', -ux, -uy], ['alchemy', 0, 0, 0, 1.16], ['bottles', 0, 0]);
      break;
    case 'W':
      corners('barrel', 'post', ux * 0.9, uy * 0.9);
      items(['well', 0, 0, 0, 1.33], ['bucket', 1.67, 0.54], ['rope', -1.58, -0.8]);
      break;
    case 'X':
      corners('brazier', 'crystals', ux * 0.87, uy * 0.87);
      items(['magic-circle', 0, 0, 0, 1.52], ['portal', 0, 0, 0, 1.31]);
      break;
    case 'Y':
      corners('crate', 'barrel');
      items(
        ['rug'],
        ['table'],
        ['lantern', -0.97],
        ['cards', 0.46],
        ['bench', 0, -1.54],
        ['stool', -1.14, 1.55],
      );
      break;
    case 'Z':
      corners('rubble', 'boulder');
      items(
        ['bones', 0.5, -0.4],
        ['cart', -1, 0.22, -54, 0.86],
        ['crate', 1.14, 0.36, 48],
        ['sack', 1.32, -1],
      );
      break;
    case 'a':
      corners('globe', 'bookcase', ux * 0.92, uy * 0.84, 0.84);
      items(
        ['round-rug', 0, 0, 0, 1.69],
        ['telescope', 0, 0, variant * 90, 1.39],
        ['book-stack', -1.45, 0.7],
      );
      break;
    case 'b':
      oval('water', 0, 0, rx * 0.72, ry * 0.69);
      items(
        ['rowboat', 0, 0, 90, 1.25],
        ['rope', -ux, -uy],
        ['post', ux, -uy],
        ['barrel', -ux, uy],
        ['crate', ux, uy],
      );
      break;
    case 'd':
      corners('brazier', 'offering', ux * 0.89, uy * 0.88);
      items(['hide', 0, 0, 0, 1.83], ['wyrm-skull', 0, 0, 0, 1.34]);
      break;
    case 'f':
      corners('grate', 'post');
      items(['sluice-wheel', 0, 0, 0, 1.49], ['chain', -1.88, -1], ['chain', 1.88, 1]);
      break;
    case 'g':
      shelves('garden', 1);
      items(['table'], ['herbs', -0.48], ['potions', 0.84], ['plant', -ux, uy], ['plant', ux, -uy]);
      break;
    case 'h':
      corners('hearth', 'armchair', ux, uy, 0.9);
      items(['rug', 0, 0, 0, 1.35], ['tea-table'], ['teapot'], ['stool', -1.3, 1.1]);
      break;
    case 'i':
      oval('ice', 0, 0, rx * 0.79, ry * 0.79);
      corners('snow-fir', 'crystals', ux * 0.83, uy * 0.89, 0.64);
      place('ice-prism', 0, 0, 0, 1.33);
      break;
    case 'k':
      corners('oven', 'woodpile');
      items(['table'], ['urn', 0.73], ['vase', -0.7], ['bucket', 2.11]);
      break;
    case 'm':
      corners('candles', 'crystals', ux * 0.86, uy * 0.86);
      items(['runner', 0, 0, 0, 1.32], ['moon-mirror', 0, -0.5, 0, 1.34]);
      break;
    case 'p':
      corners('candelabra', 'offering');
      items(['runner']);
      for (const s of [-1, 1]) for (const t of [-1, 1]) place('pew', s * ux, t * 1.05, 0, 0.72);
      break;
    case 's':
      corners('cask-rack', 'woodpile', ux, uy, 0.82);
      items(
        ['crate', -0.6, -0.52],
        ['crate', 0.5, -0.6, 15],
        ['crate', -0.6, 0.57],
        ['barrel', 0.6, 0.6],
        ['sack', 1.41, 0.2],
      );
      break;
    case 't':
      corners('column', 'brazier', ux * 0.9, uy * 0.93);
      items(['clock-train', 0, 0, variant * 90, 1.38], ['chain', 1.46, 1.49], ['chain', -1.46, -1.49]);
      break;
    case 'w':
      corners('workbench', 'grindstone', ux, uy, 0.84);
      items(['table'], ['candle', -1], ['scroll'], ['rope', 0.91], ['anvil', -1.47, 1.76]);
      break;
    default:
      throw Error('Unknown dungeon room ' + symbol);
  }
}
