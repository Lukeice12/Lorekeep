import { buildings } from './building-plans.mjs';
import { hospitality } from './decor-themes.mjs';

// Each @piece comes from the house's own furniture collection. Expand these
// before building, so a saved map contains ordinary editable props and rooms.
export function venue(key, name, w, h, description, tags, ...floors) {
  const [theme, culture, wealth, meal, drink, specialty, sign, light] = hospitality[key];
  const local = { meal, drink, specialty, sign, light };
  const type = floors.length > 1 ? 'Inns' : 'Bars';
  const plans = floors.map((f) => ({
    ...f,
    pieces: f.pieces.map(([id, ...args]) => [
      id.startsWith('@') ? local[id.slice(1)] || 'culture-' + culture + '-' + id.slice(1) : id,
      ...args,
    ]),
  }));
  const layout = buildings(type)(key, name, w, h, description, [theme, culture, wealth, tags].join(' '), ...plans);
  return {
    ...layout,
    build(api) {
      // The ground floor may have an irregular shoreline, garden or road.
      // Lay that in first, under the building kit's terraces and rooms.
      let index = 0;
      layout.build({
        ...api,
        level(title) {
          const level = api.level(title);
          const { base, patches = [] } = floors[index++];
          if (base) api.surface(0, 0, w, h, base).layer = 'terrain';
          for (const [style, points] of patches) api.poly(style, points).layer = 'terrain';
          return level;
        },
      });
    },
  };
}

// Rotate a small setting around its origin. Round offsets to keep square
// alignments exact, including after a plan is moved into a larger town.
export function group(x, y, angle, scale, pieces) {
  const a = angle * Math.PI / 180;
  const c = Math.cos(a) * scale, s = Math.sin(a) * scale;
  const round = (n) => Math.round(n * 1000) / 1000;
  return pieces.map(([asset, dx, dy, r = 0, k = 1, title]) =>
    [asset, round(x + c * dx - s * dy), round(y + c * dy + s * dx), r + angle, k * scale, title]);
}

// Counter with a working passage between the taps and the bottle shelves.
// The back wall is 3.6 units behind the bar, seats reach 1.9 units in front.
export function tap(x, y, r = 0, rack = 'wine-rack', scale = 1) {
  return group(x, y, r, scale, [
    ['@shelf', -1.42, -2.78], [rack, 1.42, -2.78, 0, .87],
    ['@bar', 0, 0], ['@vessel', -.7, .07, -12, .84], ['@drink', .95, .04, 8, .69],
    ...[-1.8, -.61, .66, 1.86].map((u, i) => ['@stool', u, i === 1 ? 1.58 : 1.35, 4 - 6 * i]),
  ]);
}

export function dine(x, y, food = '@meal', second = '@vessel', r = 0, style = 'chairs', scale = 1) {
  const seats = style === 'bench'
    ? [['@bench', 0, -1.55, 180], ['@bench', 0, 1.55]]
    : style === 'pair'
      ? [['@chair', -.22, -1.65, 171], ['@chair', .3, 1.63, -13]]
      : [-1, 1].flatMap((side) => [-1, 1].map((i) =>
        [style === 'tea' ? 'cushion' : '@chair', .68 * i, side * (1.55 + (i * side > 0 ? .09 : 0)),
          (side < 0 ? 180 : 0) - 7 * i * side, .94]));
  return group(x, y, r, scale, [
    ...seats, ['@table', 0, 0], [food, second ? -.49 : 0, .04, -8, .81],
    ...(second ? [[second, .65, -.06, 13, .78]] : []),
  ]);
}

export function feast(x, y, r, platter, side = '@meal') {
  return group(x, y, r, 1, [
    ['@table', -1.48, 0], ['@table', 1.48, 0],
    ...[-1.48, 1.48].flatMap((dx) => [['@bench', dx, -1.49, 180], ['@bench', dx, 1.49]]),
    ['@vessel', -2.19, -.1, -15, .77], [platter, -1.13, .04, -7, .82],
    [side, 1.03, -.04, 11, .8], ['@drink', 2.16, .07, 15, .67],
  ]);
}

export function gamble(x, y, game, r = 0, reach = 2.14) {
  return group(x, y, r, 1, [
    [game, 0, 0], ['@chair', -.52, -1.62, 166], ['@chair', .28, 1.72, -12],
    ['@stool', reach, -.04, 8], ['@stool', -reach, .26, -17],
  ]);
}

// Service rooms have open space at the centre of the south and west
// walls. Each can face a different way, independently of the dining room.
export function cook(x, y, r = 0, food = 'home-utensils', fire = 'home-stone-oven') {
  const spit = fire === 'home-roasting-spit';
  return group(x, y, r, 1, [
    [fire, -1.47, spit ? -1.99 : -1.74], [spit ? 'sink' : 'home-double-sink', 1.36, -1.96],
    [spit ? 'home-counter-working' : 'home-counter-comfortable', 1.98, .82, 90], [food, 1.97, .3, 79, .78],
    [spit ? 'home-utensils' : 'home-mortar', 1.99, 1.55, spit ? 86 : 18, .78],
    ['home-wood-box', -2.1, 1.86, 90, .92], ...(spit ? [['home-stockpot', -.77, -.29, 0, .93]] : []),
  ]);
}

export function store(x, y, r = 0, goods = 'home-open-pantry') {
  return group(x, y, r, 1, [
    [goods, -.66, -1.55, 0, .9], ['barrel', 1.45, -1.33, -8, 1.12], ['sack', 1.62, -.21, 14],
    ['home-bottle-crate', 1.48, 1.23, 4, .98],
    ['basket', -1.62, 1.46, -16, .95],
  ]);
}

export function privy(x, y, r = 0, rich = false) {
  return group(x, y, r, 1, [
    [rich ? 'home-closet' : 'home-privy', -.92, -1.08, 0, rich ? .91 : 1],
    ['washbasin', 1.09, -.75, 90], [rich ? 'home-soap-tray' : 'bucket', 1.05, .75, 10, .82],
    ['mat', -.05, .27, 0, .68],
  ]);
}
