// Small arrangements share proportions, but every chair, lamp and place setting
// becomes an ordinary editable prop. Coordinates below are offsets from the group center.
const sets = {
  tap: [
    ['wine-rack', -1.6, -2.5],
    ['cask-rack', 1.45, -2.4],
    ['bar', 0, 0],
    ['bottles', -1.75, 0],
    ['tankard', -0.5, 0],
    ['coins', 1.65, 0],
    ...[-1.85, -0.6, 0.6, 1.85].map((x) => ['stool', x, 1.18]),
  ],
  supper: [
    ['round-rug', 0, 0, 0, 1.4],
    ['round-table', 0, 0],
    ['feast', 0, 0],
    ['goblet', 0.7, -0.6],
    ['chair', -1.58, 0, 90],
    ['chair', 1.58, 0, -90],
    ['chair', 0, -1.58, 180],
    ['chair', 0, 1.58],
  ],
  refectory: [
    ['long-table', 0, 0],
    ['bench', 0, -1.35],
    ['bench', 0, 1.35, 180],
    ['bread', -1.42, 0],
    ['feast', 0, 0],
    ['tankard', 1.7, -0.3],
    ['cheese', 1.2, 0.35],
  ],
  cardsNight: [
    ['card-table', 0, 0],
    ['cards', -0.32, -0.16],
    ['coins', 0.42, 0.35, 0, 0.7],
    ['chair', 0, -1.48, 180],
    ['chair', 0, 1.48],
    ['stool', 1.5, 0],
  ],
  fireside: [
    ['fireplace', 0, -1.5],
    ['sheepskin', 0, 0.6],
    ['armchair', -1.85, 0.85, 30],
    ['armchair', 1.85, 0.85, -30],
    ['side-table', 0, 1.9],
    ['teapot', 0, 1.9],
  ],
  pantryWall: [
    ['pantry', -1.52, 0],
    ['oven', 1.1, 0.24],
    ['kitchen-counter', -0.5, 2.85],
    ['pie', 0.25, 2.85],
    ['bread', -1.2, 2.85],
    ['bucket', 1.84, 2.86],
  ],
  single: [
    ['bed', -0.93, -0.7],
    ['nightstand', 0.65, -1.4],
    ['candle', 0.65, -1.4],
    ['luggage', -1, 1.48],
    ['mat', 0.82, 0.33, 90, 0.86],
  ],
  suite: [
    ['double-bed', 0, -1.2],
    ['rug', 0, 1.48],
    ['nightstand', -1.9, -1.93],
    ['nightstand', 1.9, -1.93],
    ['candle', -1.9, -1.93],
    ['book', 1.9, -1.93],
    ['chest', 0, 0.86],
  ],
  twin: [
    ['cot', -1.46, -0.65],
    ['cot', 1.46, -0.65],
    ['nightstand', 0, -1.32],
    ['lantern', 0, -1.32],
    ['luggage', 1.42, 1.44],
    ['chest', -1.46, 1.42],
  ],
  cellar: [
    ['cask-rack', 0, -0.8],
    ['barrel', -1, 1],
    ['barrel', 0, 1],
    ['barrel', 1, 1],
    ['keg', 1.4, -0.78, 90, 0.62],
  ],
  stock: [
    ['crate', -0.72, -0.74],
    ['crate', 0.42, -0.8],
    ['barrel', 0.94, 0.45],
    ['sack', -0.08, 0.48],
    ['basket', -1.08, 0.46],
  ],
  clerk: [
    ['rug', 0, 0, 0, 0.95],
    ['writing-desk', 0, -0.34],
    ['chair', 0, 1.06],
    ['quill', 0.8, -0.4],
    ['book', -0.3, -0.23],
    ['candle', -1.18, -0.43],
  ],
  counter: [
    ['bar', 0, 0],
    ['scales', -1.53, 0],
    ['coins', 0.2, 0],
    ['strongbox', 1.57, 0],
    ['mat', 0, 1.45],
  ],
  libraryBay: [
    ['bookshelf', 0, -1.42],
    ['armchair', -0.83, 0.78, 15],
    ['side-table', 0.94, 0.78],
    ['book-stack', 0.94, 0.78],
  ],
  study: [
    ['desk', 0, 0],
    ['chair', 0, 1.15],
    ['scroll', -0.61, 0],
    ['quill', 0.55, 0],
  ],
  council: [
    ['rug', 0, 0, 0, 1.62],
    ['long-table', 0, 0],
    ['scroll', -0.88, 0],
    ['candles', 0.93, 0],
    ...[-1.7, 0, 1.7].flatMap((x) => [
      ['chair', x, -1.3, 180],
      ['chair', x, 1.3],
    ]),
    ['high-chair', -2.95, 0, 90],
    ['high-chair', 2.95, 0, -90],
  ],
  shrineBay: [
    ['mosaic', 0, 0.45],
    ['shrine', 0, -0.95],
    ['offering', 0, 0.67],
    ['brazier', -1.75, -0.95],
    ['brazier', 1.75, -0.95],
  ],
  hotshop: [
    ['forge', 0, 0],
    ['bellows', 1.8, 0],
    ['woodpile', -2.06, 0, 90],
    ['anvil', 0, 2.8],
    ['bucket', 1.6, 2.6],
    ['grindstone', -1.9, 2.64],
  ],
  smithBench: [
    ['workbench', 0, 0],
    ['pan', -0.73, 0],
    ['chain', 0.69, 0, 0, 0.85],
    ['stool', 0, 1.25],
  ],
  assay: [
    ['workbench', 0, 0],
    ['scales', -0.61, 0],
    ['crystals', 0.84, 0, 0, 0.8],
    ['stool', 0, 1.28],
  ],
  still: [
    ['alchemy', -0.4, 0],
    ['potions', -1.11, 0],
    ['cauldron', 2, 0.07],
    ['herbs', -0.15, 1.61],
  ],
  balcony: [
    ['platform', 0, 0, 0, 1.2],
    ['railing', 0, 1.19, 0, 1.53],
    ['railing', -2.25, 0, 90, 0.81],
    ['railing', 2.25, 0, 90, 0.81],
    ['lantern', -2.2, 1.15],
    ['lantern', 2.2, 1.15],
  ],
  stage: [
    ['platform', 0, 0],
    ['drums', -0.88, 0],
    ['harp', 1, 0],
    ['floor-lamp', -2.65, 0],
    ['floor-lamp', 2.65, 0],
  ],
};
function place(put, [key, x, y, angle = 0, scale = 1, title]) {
  if (!Object.hasOwn(sets, key)) {
    const obj = put(key, x, y, angle, scale);
    if (title) obj.name = title;
    return;
  }
  const theta = (angle * Math.PI) / 180,
    c = Math.cos(theta) * scale,
    s = Math.sin(theta) * scale;
  for (const [asset, dx, dy, r = 0, k = 1] of sets[key])
    put(asset, x + dx * c - dy * s, y + dy * c + dx * s, angle + r, scale * k);
}
function chamber(api, [title, x, y, w, h, style = 'oak', cut]) {
  if (!cut) {
    api.room(x, y, w, h, style).name = title;
    return;
  }
  // Bevel individual corners in clockwise order, starting at top left.
  const [a, b, c, d] = Array.isArray(cut) ? cut : [cut, cut, cut, cut];
  // Offset by half a segment so doors and windows sit on flat cardinal walls.
  const points =
    cut === 'round'
      ? Array.from({ length: 20 }, (_, i) => {
          const t = ((2 * i + 1) * Math.PI) / 20,
            k = 1 / Math.cos(Math.PI / 20);
          return [x + (w / 2) * (1 + k * Math.cos(t)), y + (h / 2) * (1 + k * Math.sin(t))];
        })
      : [
          [x + a, y],
          [x + w - b, y],
          [x + w, y + b],
          [x + w, y + h - c],
          [x + w - c, y + h],
          [x + d, y + h],
          [x, y + h - d],
          [x, y + a],
        ].filter(([u, v], i, list) => u !== list[(i + 1) % 8][0] || v !== list[(i + 1) % 8][1]);
  const floor = api.poly(style, points);
  floor.name = title;
  floor.layer = 'indoor';
  points.forEach((p, i) => api.wall(...p, ...points[(i + 1) % points.length]));
}
export const buildings =
  (type) =>
  (key, name, w, h, description, tags, ...floors) => ({
    key,
    name,
    w,
    h,
    type,
    category: 'Interiors',
    description,
    tags,
    floors: floors.length,
    build(api) {
      for (const f of floors) {
        api.level(f.title);
        for (const row of f.yards || []) Object.assign(api.surface(...row), { layer: 'terrain' });
        for (const room of f.rooms) chamber(api, room);
        for (const row of f.doors) api.door(...row);
        for (const row of f.windows || []) api.window(...row);
        for (const row of f.pieces) place(api.put, row);
        for (const [asset, x, y, to, angle = 0] of f.links || []) {
          const stairs = api.stair(asset, x, y, angle, to);
          if (type === 'Towers')
            stairs.name =
              (asset === 'trapdoor' ? 'Hatch' : asset === 'ladder' ? 'Ladder' : 'Stairs') +
              ' to ' +
              floors[to].title;
        }
        for (const [i, n, x, y, role, summary] of f.people || []) api.npc(i, n, x, y, false, role, summary);
      }
    },
  });
