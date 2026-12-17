// Small, local drawing vocabulary. Every mark is a normal builder object and
// every address owns its rooms. A site key fixes the composition, never the IDs.
import { drawShape, makePlan, prop, shape } from './model.mjs';
import { connectRoof } from './large-towns.mjs';
import { dice } from './prop-ink.mjs';
import { ellipse, polygon, ribbon } from './terrain.mjs';

export const rad = angle => angle * Math.PI / 180;
export const polar = (x, y, r, a) => [x + r * Math.cos(rad(a)), y + r * Math.sin(rad(a))];
export function regular(x, y, r, n, offset = 0, ry = r) {
  return Array.from({ length:n }, (_, i) => {
    const t = rad(offset + i * 360 / n);
    return [x + r * Math.cos(t), y + ry * Math.sin(t)];
  });
}

export function drawing(level) {
  const add = o => { level.objects.push(o); return o; };
  const put = (...args) => add(prop(...args));
  const rect = (style, x, y, w, h, angle = 0) =>
    add(shape('floor', x, y, w, h, angle, { style, layer:'terrain' }));
  const poly = (style, points) => {
    const { x, y, w, h, outline } = polygon(points);
    return Object.assign(rect(style, x, y, w, h), { outline });
  };
  const oval = (style, x, y, rx, ry = rx) => poly(style, ellipse(x, y, rx, ry));
  function line(style, width, ...points) {
    if (points.length > 2) return poly(style, ribbon(width, points));
    const [[x, y], [u, v]] = points;
    return rect(style, (x + u) / 2, (y + v) / 2, Math.hypot(u - x, v - y), width,
      Math.atan2(v - y, u - x) * 180 / Math.PI);
  }
  function wall([x, y], [u, v], width = .45) {
    const o = drawShape('wall', {x, y}, {x:u, y:v}, 'stone');
    o.h = width;
    return add(o);
  }
  const door = (x, y, angle = 0, w = 2, kind = 'door') => add(shape(kind, x, y, w, .48, angle));
  const window = (x, y, angle, w) => door(x, y, angle, w, 'window');
  const room = (name, style, x, y, w, h) => add(shape('room', x, y, w, h, 0,
    { name, style, layer:'indoor' }));
  function light(x, y, scale = 1.65, asset = 'lantern') {
    put('post', x, y, 0, scale);
    return put(asset, x, y, 0, scale);
  }
  return { add, put, rect, poly, oval, line, wall, door, window, room, light };
}

export function exterior({site, locationId, name}, width, height, style, title) {
  let seed = 5381;
  for (const c of site.key) seed = Math.imul(seed, 33) ^ c.charCodeAt(0);
  const random = dice(seed);
  const pick = list => list[Math.floor(random() * list.length)];
  const {plan} = makePlan('blank', name, width, height, locationId, false);
  const street = plan.floors[0];
  street.name = title;
  const api = drawing(street);
  Object.assign(api.rect(style, width/2, height/2, width, height),
    { layer:'ground', name:'Map background', locked:true });

  function link(passage, key, title, provided) {
    const inside = provided || makePlan(key, title, width, height, locationId, false).plan;
    connectRoof(passage, street, inside, key);
    plan.floors.push(...inside.floors);
    return passage;
  }
  function house(key, roof, x, y, w, angle, title, provided) {
    const h = roof === 'spire' ? w : w * .8;
    const piece = Object.assign(api.put('roof-' + roof, x, y, angle), {w, h});
    return link(piece, key, title, provided);
  }
  // Follow the direction of the walk with two handrails and independent
  // lamps. The floor, rather than a stretched prop, carries the elevation.
  function span(a, b, breadth, style = 'boardwalk', elevation = 5) {
    const deck = Object.assign(api.line(style, breadth, a, b),
      { structure:'bridge', elevation, walkable:true });
    const t = rad(deck.angle);
    for (const s of [-1, 1]) for (const end of [-1, 1]) {
      const u = end * (deck.w / 2 - 1), v = s * (breadth / 2 - .35);
      api.light(deck.x + u * Math.cos(t) - v * Math.sin(t),
        deck.y + u * Math.sin(t) + v * Math.cos(t), 1.35);
    }
    return deck;
  }
  return { ...api, plan, street, random, pick, link, house, span };
}
