import { C, E, G, L, P, R, art, board, nails, planks, poly, repeat, stud, wheel } from './prop-ink.mjs';

const categories = {
  'Beds & baths': 'bed bath crib vanity nightstand screen basin laundry',
  'Seating': 'chair sofa stool bench booth',
  'Tables': 'table desk bar',
  'Storage': 'wardrobe dresser chest cabinet',
  'Textiles': 'rug',
  'Study': 'bookcase shelf',
  'Hearth & kitchen': 'counter hearth stove pantry kitchen oven',
  'Food & drink': 'food drink vessel bakery',
  'Public house': 'sign reception tavern',
  'Music & games': 'game stage music',
  'Everyday clutter': 'clutter attire',
  'Greenery': 'plant',
};
const categoryOf = new Map(Object.entries(categories).flatMap(([name, keys]) =>
  keys.split(' ').map(key => [key, name])));
const onTable = ['clutter', 'attire', 'food', 'drink', 'vessel', 'kitchen'];
const wealths = ['poor', 'working', 'comfortable', 'wealthy', 'noble', 'royal'];
export function item(key, name, role, w, h, wealth, draw, tags = '', layer, light) {
  const category = categoryOf.get(role);
  if (!category || !wealths.includes(wealth)) throw new Error('Invalid furnishing: ' + key);
  return {
    id: 'home-' + key, name, role, w, h, wealth, draw, category,
    tags: [...new Set([role, wealth, ...('home ' + key + ' ' + name + ' ' + tags).toLowerCase().split(/[^a-z]+/).filter(Boolean)])],
    layer: layer ?? (role === 'rug' ? 'rug' : onTable.includes(role) ? 'detail' : 'prop'),
    ...(light ? { light } : {}),
  };
}
export const collection = (role, tags, items) => items.map(([name, w, h, draw], i) =>
  item(role + '-' + wealths[i], name, role, w, h, wealths[i], draw, tags));

export const ink = '#361e22', honey = '#ffdb91', glint = '#fff3c8b3', umber = '#693823';
export const mid = (w, h, body) => art(w, h, G(w / 2, h / 2, body));
export const sides = (x, y, body) => G(x, y, body) + G(x, y, body, 0, -1, 1);
// A perfectly straight pipe has no gradient bounding box in a browser.
const wire = { gold: '#edb75c', brass: '#d8994a', iron: '#697786', steel: '#afc4c6', straw: '#e5b055', walnut: '#85472a' };
export const bar = (path, fill = 'brass', sw = 4) => L(path, ink, sw + 2.6) +
  L(path, /^M[-.\d ]+[HV][-.\d ]+$/.test(path) ? wire[fill] ?? fill : fill, sw);
export const rail = (x, y, w, h, wood = 'walnut') =>
  R(x, y, w, h, wood, 2.2) + (w > h ?
    L(`M${x + 3} ${y + 3}h${w - 6}`, glint, 1.1) + stud(x + 5, y + h / 2, 1.8) + stud(x + w - 5, y + h / 2, 1.8) :
    L(`M${x + 3} ${y + 3}v${h - 6}`, glint, 1.1) + stud(x + w / 2, y + 5, 1.8) + stud(x + w / 2, y + h - 5, 1.8));
export const panel = (x, y, w, h, color = 'oak', rim = 'walnut', rad = 5) =>
  R(x, y, w, h, rim, rad) + R(x + 4, y + 4, w - 8, h - 8, color, Math.max(1, rad - 3), ink, 1.5) +
  R(x + 7, y + 7, w - 14, h - 14, 'none', Math.max(1, rad - 4), glint, 1.1);
export const worktop = (w, h, details, color) =>
  mid(w + 12, h + 14, (color ? panel(-w / 2, -h / 2, w, h, color) : board(-w / 2, -h / 2, w, h)) + details);
export const dowels = (w, h, wood = 'walnut') =>
  sides(0, 0, rail(-w / 2, -h / 2, 10, h, wood)) +
  rail(3 - w / 2, -h / 2 + 3, w - 6, 10, wood) + rail(3 - w / 2, h / 2 - 13, w - 6, 10, wood);
export const slats = (w, h, n, wood = 'oak') => planks(-w / 2, -h / 2, w, h, n, wood);
export const crest = (x, y, s, color = 'gold') => G(x, y,
  sides(0, 0, P('M-3 3C-14 -14 -34 -7 -28 3C-25 8 -16 2 -21 -2Q-22 4 -25 0C-25 -6 -11 -4 -6 6Z', color, ink, 1.25) +
    L('M-17 5Q-10 5 -7 10M-21 -6Q-13 -8 -7 -1', honey, 1.3)) + poly(0, 0, 9.5, 4, color) +
  poly(0, 0, 5, 4, 'teal', 0, ink, 1.1), 0, s);
export const oval = (a, b, color, trim = 'gold') =>
  E(0, 3, a, b, 'bark') + E(0, 0, a, b, trim) + E(0, 0, a - 5, b - 5, color, ink, 1.5) +
  E(0, 0, a - 8, b - 8, 'none', glint, 1.2);
export const mirror = (x, y, s = 1, angle = 0) => G(x, y, oval(33, 24, 'glass') +
  L('M-18 7L-4 -14M-14 10L0 -12M3 11L17 -10', '#fff8dead', 2.3) + crest(0, -20, .62), angle, s);
export const folded = (x, y, s, color = 'linen', angle = 0) => G(x, y,
  R(-19, -12, 38, 29, color, 3) + R(-20, -16, 40, 28, color, 3) +
  L('M-17 -12H16M-17 -8H16M-17 6H16M-17 9H16', '#805a47a0', 1.4) +
  L('M-17 -10H16M-17 7H16', glint, 1.35) + P('M3 -15L16 -7H19V-15Z', '#fff7dd73', 'none'), angle, s);
export const basket = (x, y, s = 1) => G(x, y, E(0, 0, 39, 31, 'straw') +
  E(0, 0, 35, 27, 'walnut', ink, 1.4) + G(0, 0, wheel(29, () => L('M-2 -26L2 -31', umber, 1.1), 0, 0), 0, 1.24, 1) +
  L('M-24 -13Q-6 -27 22 -13M-24 13Q-6 27 22 13M-27 4H26M-27 -4H26', '#bc7541', 1.3), 0, s);
export const bubble = (x, y, r) => C(x, y, r, '#edf9e95c', '#fff5ce', .8) +
  L(`M${x - r * .6} ${y}q0 ${-r * .5} ${r * .55} ${-r * .6}`, '#fffcef', 1.2);
export const tufted = (x, y, w, h, color) => G(x, y,
  panel(-w / 2, -h / 2, w, h, color, 'walnut', 14) + nails(-w / 2 + 12, -h / 2 + 11, w - 24, h - 22, 1.9) +
  repeat(3, i => G((i - 1) * (w - 38) / 3, 0, L('M-10 -8L10 8M-10 8L10 -8', '#391b367a', 1.6) +
    L('M-8 -5L5 5', glint, 1) + stud(0, 0, 3.2))));
export const toast = (x, y, s = 1, angle = 0) => G(x, y,
  E(0, 2, 22, 14, 'leather') + E(0, 0, 22, 13, 'straw') +
  L('M-14 -6L-7 6M-5 -9L3 7M5 -8L13 5', '#9c4a24', 3.5) +
  L('M-13 -7L-6 5M-4 -10L4 6M6 -9L14 4', paleBread, 1.6), angle, s);
const paleBread = '#fff5cb';
export const plate = (x, y, r, color = 'porcelain') => G(x, y, C(0, 0, 23, color) +
  C(0, 0, 18, 'none', '#6a8182', 1.6) + C(0, 0, 14, 'none', '#b48e50', 1.1) +
  L('M-18 -7Q-15 -16 -4 -19', '#ffffdc', 1.5), 0, r / 23);
export const drawer = (x, y, w, h, wood = 'oak') => G(x, y, panel(-w / 2, -h / 2, w, h, wood, 'walnut', 3) +
  bar('M-11 -2Q0 11 11 -2', 'brass', 2.8) + stud(-11, -2, 3) + stud(11, -2, 3));
