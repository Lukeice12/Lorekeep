import { bounds, prop, shape } from './model.mjs';
import { ellipse, polygon, ribbon } from './terrain.mjs';
import { onPiece } from './construction.mjs';
import { dice } from './prop-ink.mjs';

export const width = 128, height = 96;
export const north = 180, south = 0, east = -90, west = 90;

// Keep geometry repeatable for the preview. Object and floor IDs are still
// allocated by the normal model each time the DM places a district.
function randomSource(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.codePointAt(0), 16777619);
  return dice(state);
}

// The front steps, street lamp and a small clue to the building's trade
// follow the roof's local orientation.
const doorstep = {
  keep: ['stag-banner', 'sun-banner'], spire: ['crystals', 'orb'], court: ['plant', 'shrub'],
  dome: ['vase', 'plant'], forge: ['barrel', 'woodpile'], tavern: ['tavern-sign', 'keg'],
  guild: ['sun-banner', 'shrub'], thatch: ['basket', 'woodpile'], pine: ['flowers', 'garden'],
  slate: ['barrel', 'basket'], clay: ['flowers', 'plant'],
};

export function drawDistrict(street, layout, seed) {
  const random = randomSource(layout.key + '/' + seed);
  const pick = value => Array.isArray(value) ? value[Math.floor(random() * value.length)] : value;
  const objects = street.objects;
  function add(o) {
    objects.push(o);
    return o;
  }
  const put = (...args) => add(prop(...args));
  const items = (...pieces) => pieces.forEach(row => put(...row));
  const rect = (style, x, y, w, h, angle = 0) =>
    add(shape('floor', x, y, w, h, angle, { style, layer: 'terrain' }));
  const poly = (style, points) => {
    const { x, y, w, h, outline } = polygon(points);
    return Object.assign(rect(style, x, y, w, h), { outline });
  };
  const oval = (style, x, y, rx, ry = rx) => poly(style, ellipse(x, y, rx, ry));
  function road(style, breadth, ...points) {
    if (points.length === 2) {
      const [[x, y], [u, v]] = points;
      return rect(style, (x + u) / 2, (y + v) / 2, Math.hypot(u - x, v - y), breadth,
        Math.atan2(v - y, u - x) * 180 / Math.PI);
    }
    return poly(style, ribbon(breadth, points));
  }
  function row(asset, x, y, count, dx, dy, scale = 1, angle = 0) {
    for (let i = 0; i < count; i++) put(pick(asset), x + i * dx, y + i * dy, angle, scale);
  }
  function ring(asset, x, y, r, count, scale = 1, offset = 0) {
    for (let i = 0; i < count; i++) {
      const a = i * 360 / count + offset, t = a * Math.PI / 180;
      put(pick(asset), x + Math.sin(t) * r, y - Math.cos(t) * r, a, scale);
    }
  }
  function lamp(x, y, scale = 1.65) {
    put('post', x, y, 0, scale);
    put('lantern', x, y, 0, scale);
  }
  function bridge(x, y, length, breadth, vertical = false) {
    const along = length / 2 - .7, across = breadth / 2 - .3;
    rect('boardwalk', x, y, length, breadth, vertical ? 90 : 0).structure = 'bridge';
    for (const a of [-1, 1]) for (const b of [-1, 1])
      lamp(x + a * (vertical ? across : along), y + b * (vertical ? along : across), 1.5);
  }
  function stalls(x, y, wares, angle = south, gap = 6.4) {
    const t = angle * Math.PI / 180, c = Math.round(Math.cos(t)), s = Math.round(Math.sin(t));
    wares.forEach((asset, i) => {
      const u = x + i * gap * c, v = y + i * gap * s;
      put('market-stall', u, v, angle, 1.58);
      put(asset, u - s * 1.9, v + c * 1.9, angle, 1.42);
    });
  }
  function landmark(name, note, ...args) {
    return Object.assign(put(...args), { name, note });
  }
  Object.assign(rect(layout.ground, 64, 48, width, height), {
    layer: 'ground', locked: true, name: 'Map background',
  });
  layout.draw({ add, put, items, rect, poly, oval, road, row, ring, lamp, bridge, stalls, landmark, pick });

  // Lots give a template, roof, center, width, facing and the coordinate
  // of the street or square the front path reaches. An array offers seeded
  // alternatives without changing the frontage or obscuring a nearby road.
  const addresses = layout.sites.map(([keys, styles, x, y, w, angle, curb]) => {
    const key = pick(keys), style = pick(styles);
    const h = style === 'spire' ? w : w * .8;
    const t = angle * Math.PI / 180, c = Math.round(Math.cos(t)), s = Math.round(Math.sin(t));
    const front = (u, v) => [x + u*c - v*s, y + u*s + v*c];
    const distance = Math.abs(curb - (s ? x : y));
    road(layout.lane, Math.min(4, w / 4), front(0, h * .37), front(0, distance));
    const side = pick([-1, 1]) * w * .29;
    const scale = Math.min(1.65, w / 10);
    lamp(...front(side, h * .5 + .55), scale);
    put(pick(doorstep[style]), ...front(-side, h * .5 + .55), angle, scale);
    const roof = Object.assign(put('roof-' + style, x, y, angle), { w, h });
    return { key, roof };
  });

  // Plant only unoccupied soil. Leave paths, water, doorsteps, formal
  // parterres and intentional gathering spaces to the authored composition.
  if (layout.grove) {
    // Reserve all four arrival squares even on the inside of a bend.
    const occupied = [
      { l: 0, t: 44, r: 8, b: 52 }, { l: 120, t: 44, r: 128, b: 52 },
      { l: 60, t: 0, r: 68, b: 8 }, { l: 60, t: 88, r: 68, b: 96 },
    ];
    const reserve = o => {
      const [l, t, r, b] = bounds(o);
      occupied.push({ o, l, t, r, b });
    };
    for (const o of objects)
      if (o.kind !== 'floor' || o.style !== layout.ground) reserve(o);
    for (let i = 0; i < 420; i++) {
      const x = 2 + random() * (width - 4), y = 2 + random() * (height - 4);
      const asset = pick(layout.grove), scale = .89 + random() * .69;
      const a = prop(asset, x, y, Math.floor(random() * 4) * 90, scale);
      const [l, t, r, b] = bounds(a);
      if (l < 0 || t < 0 || r > width || b > height) continue;
      if (occupied.some(p => p.l < r && p.r > l && p.t < b && p.b > t &&
        (!p.o?.outline || onPiece(p.o, a) || onPiece(p.o, { x: l, y: t }) ||
          onPiece(p.o, { x: r, y: b }) || onPiece(p.o, { x: l, y: b }) || onPiece(p.o, { x: r, y: t }))))
        continue;
      reserve(add(a));
    }
  }
  // Mirror the entire hand-drawn plan together, including curves and
  // porches. All four exits stay on their original edge centerlines.
  if (seed && random() < .5) for (const o of objects) {
    o.x = width - o.x;
    o.angle = -o.angle;
    if (o.outline) o.outline = o.outline.map(([x, y]) => [1 - x, y]);
    if (o.kind === 'prop') o.flip = true;
  }
  if (seed && random() < .5) for (const o of objects) {
    o.x = width - o.x;
    o.y = height - o.y;
    if (o.layer !== 'ground') o.angle += 180;
  }
  return addresses;
}
