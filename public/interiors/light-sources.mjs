// Shared by the sight rules and the canvas so scaled, flipped and rotated
// lamps cast light from the same point in both views.
// Each pair gives the reflected light on the map and the glow around its source.
const gold = ['#eba44b', '#ffb943'],
  fire = ['#ff892c', '#ff8529'],
  violet = ['#a477f6', '#c788ff'],
  ice = ['#68caff', '#80e7ff'],
  jade = ['#56d8aa', '#59ffc8'];

// Radius in squares at the prop's original size. Embedded flames are located
// relative to the centre of the illustration, in fractions of its width/height.
const light = (radius, palette = gold, ...points) => ({
  radius, palette, points: points.length ? points : [[0, 0]],
});
const sources = {
  candle: light(2.6, gold, [-0.06, -0.11]),
  candles: light(3.4),
  candelabra: light(4, gold, [0, -0.13]),
  chandelier: light(6.6),
  lantern: light(5, gold, [0, 0.06]),
  'floor-lamp': light(4.5),
  campfire: light(6.8, fire),
  brazier: light(5.2, fire),
  hearth: light(6, fire),
  fireplace: light(6, fire),
  oven: light(4.2, fire, [0, -0.05]),
  forge: light(6.4, fire),
  mushrooms: light(2.3, jade),
  cauldron: light(3.6, jade),
  orb: light(3, ice),
  crystals: light(3.6, violet),
  portal: light(6.4, ice),
  'magic-circle': light(5.2, violet),
  'summoning-seal': light(5.2, jade),
  'ice-prism': light(4.5, ice),
  'moon-mirror': light(3.4, ice),
  nightstand: light(2, gold, [-0.21, -0.25]),
  desk: light(2, gold, [-0.37, -0.34]),
  'writing-desk': light(2, gold, [0.35, -0.33]),
  'long-table': light(2.5, gold, [-0.35, -0.09], [0.35, -0.09]),
  alchemy: light(2, gold, [0.35, -0.3]),
  bath: light(1.7, gold, [-0.21, -0.26]),
  altar: light(2.6, gold, [-0.32, -0.12], [0.32, -0.12]),
  shrine: light(2, gold, [-0.31, 0.14], [0.31, 0.14]),
};
export const isLightSource = (o) => o?.kind === 'prop' && Object.hasOwn(sources, o.asset);
export const hasUnlitArt = (o) =>
  o.unlit === true && isLightSource(o) && [gold, fire].includes(sources[o.asset].palette);

function transform(o) {
  const a = ((o.angle || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return (u, v) => [o.x + u * c - v * s, o.y + u * s + v * c];
}

export function lampPoints(o, catalog) {
  if (o.hidden || o.unlit || !isLightSource(o)) return [];
  const { radius, palette, points } = sources[o.asset];
  const base = catalog.get(o.asset);
  const scale = Math.sqrt((o.w * o.h) / (base.w * base.h));
  const r = radius * Math.min(2.5, Math.max(0.45, scale));
  const position = transform(o);
  return points.map(([u, v]) => {
    const [x, y] = position((o.flip ? -u : u) * o.w, v * o.h);
    return { x, y, r, palette };
  });
}

// Work from the whole positioned level. A lantern or a wall outside the camera
// can still affect pixels inside it. Only keep lights whose *reach* is in view.
export function nightLights(objects, catalog, x1, y1, x2, y2) {
  const lights = [];
  for (const o of objects) {
    if (!isLightSource(o)) continue;
    for (const point of lampPoints(o, catalog)) {
      const { x, y, r } = point;
      if (x + r >= x1 && x - r <= x2 && y + r >= y1 && y - r <= y2) lights.push(point);
    }
  }
  return lights;
}
