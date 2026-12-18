import { propMetadata } from './props.mjs';
import { isBroken } from './construction.mjs';

// Distances in saved settings and the inspector are feet. Only lampPoints
// converts a fitting to five-foot map squares, for both sight and painting.
const gold = '#ffbd60', fire = '#ff9241', violet = '#b691ff', ice = '#78d9ff', jade = '#65edb6';
function light(radius, color = gold, brightness = 100, bounce = 40, flicker = 12, points = [[0, 0]]) {
  return { radius, color, brightness, bounce, flicker, points };
}
const profiles = {
  candle: light(10, gold, 77, 12, 25, [[-.06, -.11]]),
  candles: light(15, gold, 87, 22, 18),
  candelabra: light(20, gold, 94, 30, 18, [[0, -.13]]),
  chandelier: light(50, '#ffd181', 123, 92, 8),
  'grand-chandelier': light(90, '#ffd792', 137, 95, 7),
  'cathedral-chandelier': light(200, '#ffe2a5', 150, 100, 5),
  lantern: light(35, gold, 103, 46, 9, [[0, .06]]),
  'floor-lamp': light(40, gold, 108, 56, 6),
  'wall-torch': light(30, fire, 108, 47, 29),
  'standing-torch': light(40, fire, 112, 52, 30),
  'street-lamp': light(50, '#ffca76', 118, 38, 6),
  'lighthouse-beacon': { ...light(400, '#ffedba', 160, 12, 0), cone: 42 },
  campfire: light(60, fire, 127, 65, 36),
  bonfire: light(120, '#ff8336', 148, 70, 38),
  brazier: light(55, fire, 119, 80, 31),
  hearth: light(55, fire, 130, 96, 29),
  fireplace: light(55, fire, 130, 96, 29),
  oven: light(30, fire, 96, 54, 17, [[0, -.05]]),
  forge: light(70, '#ff8143', 140, 88, 34),
  mushrooms: light(15, jade, 67, 20, 0),
  cauldron: light(20, jade, 80, 28, 16),
  orb: light(30, ice, 96, 45, 0),
  crystals: light(40, violet, 103, 44, 0),
  'magic-crystal': light(80, violet, 132, 74, 0),
  'firefly-jar': light(40, '#bcf891', 89, 42, 18),
  portal: light(50, ice, 120, 55, 6),
  'magic-circle': light(35, violet, 112, 48, 0),
  'summoning-seal': light(35, jade, 112, 48, 0),
  'ice-prism': light(35, ice, 105, 50, 0),
  'moon-mirror': light(25, ice, 94, 46, 0),
  nightstand: light(10, gold, 77, 12, 23, [[-.21, -.25]]),
  desk: light(10, gold, 77, 12, 23, [[-.37, -.34]]),
  'writing-desk': light(10, gold, 77, 12, 23, [[.35, -.33]]),
  'long-table': light(12, gold, 79, 14, 21, [[-.35, -.09], [.35, -.09]]),
  alchemy: light(10, gold, 77, 12, 23, [[.35, -.3]]),
  bath: light(10, gold, 77, 12, 23, [[-.21, -.26]]),
  altar: light(12, gold, 79, 16, 20, [[-.32, -.12], [.32, -.12]]),
  shrine: light(10, gold, 77, 12, 23, [[-.31, .14], [.31, .14]]),
};
const limits = {
  radius: [1, 600], bright: [0, 600], brightness: [0, 200], flicker: [0, 100],
  direction: [0, 360], cone: [1, 360], shadow: [0, 100], bounce: [0, 100],
};
export const lightRanges = limits;
const flags = ['nightOnly', 'sight', 'playerExtinguish'];
export function validLight(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      ![null, Object.prototype].includes(Object.getPrototypeOf(value))) return false;
  if (typeof value.bright === 'number' && typeof value.radius === 'number' && value.bright > value.radius) return false;
  return Object.entries(value).every(([key, v]) => {
    if (key === 'color') return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    if (flags.includes(key)) return typeof v === 'boolean';
    return Object.hasOwn(limits, key) && Number.isFinite(v) && v >= limits[key][0] && v <= limits[key][1];
  });
}

// Never forward a DM policy or a raw record to a guest. An empty object
// still represents a custom emitter with all the default settings.
export function publicLight(o) {
  const visual = {};
  for (const k of [...Object.keys(limits), 'nightOnly', 'color'])
    if (Object.hasOwn(o.light, k)) visual[k] = o.light[k];
  return visual;
}
function profile(o) {
  const name = propMetadata.get(o.asset)?.light || o.asset;
  return Object.hasOwn(profiles, name) ? profiles[name] : null;
}
export const isLightSource = (o) => o?.kind === 'prop' && (!!o.light || !!profile(o));
const switchedOff = (o, night) => o.unlit || (o.light?.nightOnly && !night);
export const hasUnlitArt = (o, night = true) => {
  if (!switchedOff(o, night) || o.kind !== 'prop') return false;
  const type = profile(o);
  return !!type && (!!propMetadata.get(o.asset)?.light || type.color === gold || type.color === fire ||
    ['chandelier', 'forge'].includes(o.asset));
};
export const canExtinguish = (o, night = false) => isLightSource(o) && o.light?.playerExtinguish === true &&
  !o.hidden && !o.locked && !isBroken(o) && !switchedOff(o, night) && o.light.brightness !== 0;

export function lightSettings(o, catalog = propMetadata) {
  const fixture = profile(o), template = fixture || profiles.lantern;
  const base = fixture && catalog.get(o.asset);
  const scale = base ? Math.min(2.5, Math.max(.45, Math.sqrt(o.w * o.h / (base.w * base.h)))) : 1;
  const radius = o.light?.radius ?? Math.min(600, Math.round(template.radius * scale * 10) / 10);
  return {
    radius, bright: Math.round(radius * .48 * 10) / 10,
    color: template.color, brightness: template.brightness, bounce: template.bounce, flicker: template.flicker,
    shadow: 72, direction: 0, cone: template.cone ?? 360,
    nightOnly: false, sight: true, playerExtinguish: false, ...o.light,
    ...(o.light?.bright > radius ? { bright: radius } : {}),
  };
}

// Angles are local to the fitting. A light cone rotates and mirrors with
// its artwork. The origin of an embedded candle follows the same transform.
export function lampPoints(o, catalog = propMetadata, night = true) {
  if (o.hidden || isBroken(o) || switchedOff(o, night)) return [];
  // A guest receives just a lantern marker. Never infer or send a private
  // character's configured radius from that public visual hint.
  const carried = o.kind === 'token' && (o.lightRadius || (o.carryingLight && 3));
  if (!carried && !isLightSource(o)) return [];
  const settings = lightSettings(o, catalog);
  if (!settings.brightness) return [];
  const { direction, cone, color } = settings;
  const angle = (o.angle || 0) * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  const heading = angle + (o.flip ? 180 - direction : direction) * Math.PI / 180;
  const points = profile(o)?.points || [[0, 0]];
  return points.map(([u, v]) => {
    const dx = (o.flip ? -u : u) * o.w, dy = v * o.h;
    return {
      ...settings, palette: [color, color], x: o.x + dx * c - dy * s, y: o.y + dx * s + dy * c,
      r: carried || settings.radius / 5,
      core: carried ? carried * .48 : settings.bright / 5,
      heading, arc: cone * Math.PI / 360, source: o,
    };
  });
}
export function reaches(lamp, point) {
  const dx = point.x - lamp.x, dy = point.y - lamp.y;
  if (dx * dx + dy * dy > lamp.r * lamp.r) return false;
  if (lamp.cone === 360 || (!dx && !dy)) return true;
  const delta = Math.atan2(dy, dx) - lamp.heading;
  return Math.cos(delta) >= Math.cos(lamp.arc) - 1e-8;
}

// Include lamps outside the camera when their pools intersect the viewport.
export function nightLights(objects, catalog, x1, y1, x2, y2, night = true) {
  const lights = [];
  for (const o of objects) {
    if (o.kind !== 'token' && !isLightSource(o)) continue;
    for (const lamp of lampPoints(o, catalog, night)) {
      const { x, y, r } = lamp;
      if (x + r >= x1 && x - r <= x2 && y + r >= y1 && y - r <= y2) lights.push(lamp);
    }
  }
  return lights;
}
