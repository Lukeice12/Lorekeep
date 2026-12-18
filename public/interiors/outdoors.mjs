import { exteriorMaterialGroups } from './materials.mjs';

export const outdoorGroups = [
  [
    'Woodland & fields',
    {
      pine: 'Forest floor',
      grass: 'Grass',
      meadow: 'Wildflowers',
      autumn: 'Autumn leaves',
      needles: 'Pine needles',
      mossland: 'Moss',
      field: 'Dry meadow',
      scrub: 'Dry scrub',
    },
  ],
  [
    'Roads & paving',
    {
      cobble: 'Cobblestone',
      dirt: 'Dirt path',
      trail: 'Woodland trail',
      oldroad: 'Worn cobbles',
      flagstone: 'Flagstones',
      gravel: 'Gravel',
      track: 'Wagon ruts',
      brickroad: 'Brick paving',
      boardwalk: 'Boardwalk',
      sandstone: 'Desert paving',
    },
  ],
  [
    'Earth & stone',
    {
      mud: 'Wet mud',
      clay: 'Red clay',
      shale: 'Slate chips',
      pebbles: 'River stones',
      beach: 'Beach sand',
      dune: 'Desert sand',
      ashland: 'Volcanic ash',
      lava: 'Lava',
    },
  ],
  [
    'Water & frost',
    {
      water: 'Shallows',
      deepwater: 'Deep water',
      swamp: 'Marsh',
      snow: 'Snow',
      ice: 'Ice',
      tundra: 'Tundra',
    },
  ],
  ...exteriorMaterialGroups,
];
export const outdoorLabels = Object.assign({}, ...outdoorGroups.map(([, group]) => group));
export const isGround = (o) =>
  o.kind === 'floor' &&
  (o.layer === 'ground' ||
    (!o.layer && o.locked === true && o.name === 'Map background' && !o.angle && !o.outline));
export const groundSize = ({ width, height }) => ({ x: width / 2, y: height / 2, w: width, h: height });

// Older plans have just a material. An explicit layer takes priority, e.g. indoor pools.
export function surfaceLayer(o) {
  if (isGround(o)) return -3;
  if (o.layer === 'terrain') return -2;
  if (o.layer === 'path') return -1;
  if (!o.layer && Object.hasOwn(outdoorLabels, o.style)) return -2;
  return 0;
}

export const isOutdoor = (o) => (o.kind === 'floor' || o.kind === 'room') && surfaceLayer(o) < 0;

// Choosing a material used to activate Room, even for an entire woodland.
// Offer conversion only for plain, expansive outdoor rectangles. Never change a save on load.
export function coversMap(o, plan) {
  return (
    isOutdoor(o) &&
    !o.layer &&
    !o.angle &&
    !o.outline &&
    !isGround(o) &&
    o.x - o.w / 2 <= plan.width * 0.1 &&
    o.x + o.w / 2 >= plan.width * 0.9 &&
    o.y - o.h / 2 <= plan.height * 0.1 &&
    o.y + o.h / 2 >= plan.height * 0.9
  );
}

// Store a centerline relative to its bounds, leaving room on every side for round caps.
// This keeps it editable through rotate, duplicate, move, resize and width changes.
export function strokeShape(points, width, style, layer) {
  const smooth = [];
  if (points.length <= 2) smooth.push(...points);
  else {
    smooth.push(points[0]);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i];
      smooth.push([x * 0.75 + u * 0.25, y * 0.75 + v * 0.25], [x * 0.25 + u * 0.75, y * 0.25 + v * 0.75]);
    }
    smooth.push(points.at(-1));
  }
  const xs = smooth.map((p) => p[0]),
    ys = smooth.map((p) => p[1]);
  const l = Math.min(...xs),
    t = Math.min(...ys),
    r = Math.max(...xs),
    b = Math.max(...ys);
  const route = smooth.map(([x, y]) => [
    r === l ? 0.5 : (x - l) / (r - l),
    b === t ? 0.5 : (y - t) / (b - t),
  ]);
  return {
    kind: 'floor',
    layer,
    style,
    route,
    pathWidth: width,
    angle: 0,
    x: (r + l) / 2,
    y: (b + t) / 2,
    w: r - l + width,
    h: b - t + width,
  };
}
export function resizeStroke(o, width) {
  return {
    ...o,
    w: Math.max(0, o.w - o.pathWidth) + width,
    h: Math.max(0, o.h - o.pathWidth) + width,
    pathWidth: width,
  };
}
export const routePoint = (o, [x, y]) => [
  (x - 0.5) * Math.max(0, o.w - o.pathWidth),
  (y - 0.5) * Math.max(0, o.h - o.pathWidth),
];
export function onStroke(o, x, y, margin) {
  const limit = (o.pathWidth / 2 + margin) ** 2;
  let [u, v] = routePoint(o, o.route[0]);
  for (const p of o.route) {
    const [a, b] = routePoint(o, p),
      dx = a - u,
      dy = b - v;
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)));
    if ((x - u - t * dx) ** 2 + (y - v - t * dy) ** 2 <= limit) return true;
    u = a;
    v = b;
  }
  return false;
}
