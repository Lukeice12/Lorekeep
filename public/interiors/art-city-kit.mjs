import { C, E, G, L, P, R, blossom, leaves, nails, planks, poly, repeat, rim, star, stud, wheel } from './prop-ink.mjs';
import { bar, crest, glint, honey, ink, mid, panel, rail, sides } from './art-homes-kit.mjs';

export function districtSet(district, category, terms, rows) {
  return rows.map(([role, name, w, h, draw, tags = '', layer = 'prop', effect, light]) => ({
    id: 'city-' + district + '-' + role, district, role, name, category, w, h, draw, layer,
    ...(effect ? { effect } : {}), ...(light ? { light } : {}),
    tags: [...new Set([district, role, ...('city street ' + terms + ' ' + name + ' ' + tags).toLowerCase().split(/[^a-z]+/).filter(Boolean)])],
  }));
}
export const blocks = (x, y, nx, ny, fill = 'stone', w = 24, h = 16) => G(x, y, repeat(ny, r =>
  repeat(nx + r % 2, i => {
    const half = r % 2 && (i === 0 || i === nx);
    return R(Math.max(0, i - r % 2 * .5) * w, r * h, half ? w / 2 : w, h, fill, 1, ink, 1.25);
  })));
export const flower = (x, y, s, shade = 'berry') => G(x, y, leaves(0, 0, .85, 'jade', 6, 24) +
  blossom(-6, -6, .99, shade) + blossom(9, 3, .81, 'pearl') + blossom(-5, 11, .59, 'amber'), 0, s);
export const post = (x, y, s = 1, fill = 'stone') => G(x, y, panel(-18, -18, 36, 36, fill, 'slate', 3) +
  poly(0, 0, 12, 4, fill, 0, '#725646', 1.15) + P('M-10 0L0 -10L10 0Z', '#fffce484', 'none'), 0, s);
export const bowl = (x, y, s, fill) => G(x, y, rim(0, 0, 24, 'terra') + C(0, 0, 17, fill) +
  repeat(10, i => C(Math.cos(i * 5) * 12, Math.sin(i * 2.4) * 9, 1.65, i % 2 ? '#fedd91a0' : '#65352680', 'none')), 0, s);
export const stacks = (x, y, n, s = 1) => G(x, y, repeat(n, i =>
  G(i * 9, 0, R(-4, -15, 9, 31, ['blue', 'leather', 'moss', 'red', 'teal'][i % 5], 1, ink, 1.2) +
    L('M-3 -10H3M-3 -7H3M-3 10H3', honey, 1) + (i % 2 ? stud(0, 0, 1.5) : ''), i === n - 1 ? 8 : 0)), 0, s);
export const coin = (x, y, color = 'gold', r = 8) => G(x, y, C(0, 0, 11, color, ink, 1.4) +
  C(0, 0, 8, 'none', '#855733', 1) + star(0, 0, 6, color, 6), 0, r / 11);
export const coins = (x, y, n = 8, s = 1) => G(x, y, repeat(n, i =>
  coin(Math.cos(i * 2.4) * 17, Math.sin(i * 5.3) * 13, i % 3 ? 'gold' : 'steel', 6 + i % 3)), 0, s);
export const parcel = (x, y, s = 1, a = 0, fill = 'paper') => G(x, y,
  panel(-29, -21, 58, 42, fill, 'leather', 3) + L('M-29 0H29M0 -21V21', ink, 4) + L('M-29 0H29M0 -21V21', '#f7dca1', 2.1) +
  C(0, 0, 7, 'velvet') + star(0, 0, 4), a, s);
export const crate = (x, y, s = 1, angle = 0) => G(x, y, planks(-31, -30, 62, 60, 4, 'pine') +
  R(-31, -30, 62, 60, 'none', 1, '#57321e', 4) + G(0, 0, R(-4, -39, 8, 78, 'oak', 1), 45) +
  nails(-26, -25, 52, 50, 2.65), angle, s);
export const fence = (n, wood, point = false) => mid(n * 21 + 24, 81,
  rail(-n * 10.5 - 4, -13, n * 21 + 8, 26, 'bark') + repeat(n, i => G(21 * (i - (n - 1) / 2), 0,
    P(point ? 'M-8 -14L0 -34L8 -14V28H-8Z' : 'M-8 -19L-5 -24H5L8 -19V27H-8Z', wood) +
    L('M-5 -15V17M3 -9V24', glint, 1.05) + stud(0, 2, 2.8), i % 2 && point ? 3 : -1)));
export function canopy(color, trim, tent = false) {
  if (tent && color === 'silk') return mid(203, 151,
    G(0, 0, wheel(8, i => P('M0 0L-25 -56Q0 -79 25 -56Z', i % 2 ? trim : color) +
      L('M-21 -54Q0 -73 21 -54M0 -8L-19 -52M1 -10L19 -52', honey, 1.25) + stud(24, -57, 4), 0, 0), 0, 1.4, 1) +
    poly(0, 0, 27, 8, 'gold') + C(0, 0, 20, 'teal') + star(0, 0, 18, 'pearl', 8));
  if (tent && color === 'violet') return mid(210, 160, nails(-85, -55, 170, 110, 6) +
    P('M-85 -55Q-22 -35 0 -62Q33 -44 85 -55L66 2L83 52Q0 42 -83 52L-65 -3Z', trim) +
    P('M-85 -55Q-27 -45 0 -62Q27 -45 85 -55L0 0ZM-83 52Q0 42 83 52L0 0Z', color) +
    sides(0, 0, L('M-77 -48L-7 -1L-77 46M-77 -52L-65 -1L-77 49', honey, 1.5) +
      E(-82, 52, 9, 12, 'amber') + R(-88, 39, 12, 6, 'brass', 1) + R(-88, 61, 12, 5, 'brass', 1)) +
    star(0, 0, 25, 'gold', 8) + C(0, 0, 8, 'plum'));
  if (tent && color === 'blue') return mid(213, 144, nails(-95, -60, 190, 120, 4.5) +
    L('M-95 -60L-61 -25M95 -60L61 -25M-95 60L-61 25M95 60L61 25', '#896038', 2.4) +
    P('M-87 -51H87L69 0L87 51H-87L-69 0Z', color) +
    P('M-68 0L-87 -51H87L68 0Z', '#fff1cf2b', 'none') +
    sides(0, 0, P('M-87 -51H-66L-51 0L-66 51H-87L-69 0Z', trim) +
      L('M-79 -47L-62 0L-79 47', honey, 1.5)) + rail(-74, -5, 148, 10, 'walnut') +
    poly(0, 0, 22, 6, 'velvet') + crest(0, 0, 1.16));
  if (tent) return mid(198, 139, nails(-84, -56, 168, 112, 6.3) +
    repeat(4, i => G(0, 0, P(i % 2 ? 'M0 0L-56 -85H56Z' : 'M0 0L-85 -56H85Z', i % 2 ? trim : color) +
      L(i % 2 ? 'M0 -3L-45 -80M0 -4L46 -81' : 'M0 -4L-74 -52M0 -4L73 -52', glint, 1.45), 90 * i)) +
    poly(0, 0, 23, 8, trim) + star(0, 0, 17, 'gold', 8));
  const swags = color === 'violet', count = swags ? 6 : 8;
  return mid(198, 139, nails(-84, -56, 168, 112, 6.3) +
    repeat(count, i => G((i - (count - 1) / 2) * 168 / count, 0,
      P(swags ? 'M-10.5 -53H10.5V39L0 59L-10.5 39Z' : 'M-10.5 -53H10.5V41Q0 66 -10.5 41Z', i % 2 ? trim : color, ink, 1.55) +
      P('M-9 13Q0 19 9 13V38Q0 55 -9 38Z', '#26151f3d', 'none') + L('M-7 -47V10M-7 38Q0 51 7 38', glint, 1.4) +
      (swags ? stud(0, 50, 3.7) + star(0, -3, 5.2) : ''), 0, 8 / count, 1)) +
    rail(-89, -54, 178, 8, 'walnut') + L('M-84 29H84', ink, 1.25));
}
export const dressedSign = (color, emblem) => mid(148, 117, rail(-65, -49, 130, 9) +
  P('M-57 -29H57L64 1L53 29L0 48L-53 29L-64 1Z', 'brass') +
  P('M-51 -23H51L57 1L47 24L0 41L-47 24L-57 1Z', color) +
  sides(0, 0, E(-36, -34, 6, 14, 'none', ink, 6.4) + E(-36, -34, 6, 14, 'none', '#e3b976', 3.5) + stud(-45, 1, 3.2)) + emblem);
export const flag = (color, emblem) => mid(165, 100,
  rail(-74, -41, 12, 82, 'brass') + stud(-68, -38, 6) +
  P('M-62 -31C-22 -15 -10 -46 22 -36Q47 -25 72 -35L54 -6L70 32Q39 42 17 26C-8 12 -23 44 -62 27Z', color) +
  L('M-58 -25Q-26 -15 -1 -26T60 -27M-58 21Q-31 34 -3 20T58 30', honey, 1.8) +
  P('M-17 -21Q0 -30 11 -32L4 18L-21 25Z', '#fff0d82e', 'none') + emblem);
export const painting = (x, y, s = 1, a = 0, sky = 'blue') => G(x, y,
  panel(-48, -36, 96, 72, sky, 'gold', 3) + C(21, -14, 9, 'pearl') +
  P('M-41 8L-19 -18L-3 -2L7 -9L41 15V28H-41Z', 'slate', ink, 1.2) +
  P('M-29 -6L-19 -17L-8 -6L-17 -10L-22 -7Z', 'linen', 'none') +
  P('M-41 13Q-26 3 -8 14T41 10V28H-41Z', 'moss', ink, 1.1) +
  P('M-21 28L-5 11Q12 15 23 28Z', 'water', 'none') + crest(0, -31, .46) + nails(-44, -32, 88, 64, 2.5), a, s);
export const scale = (x, y, s = 1) => G(x, y, R(-6, -29, 12, 62, 'brass', 4) + R(-24, 22, 48, 9, 'gold', 3) +
  rail(-38, -23, 76, 7, 'gold') + sides(0, 0, E(-30, 9, 18, 14, 'brass') + E(-30, 7, 15, 10, 'gold') +
    bar('M-46 6L-30 -20L-14 6', 'brass', 1.8) + stud(-30, -20, 3.4)) + stud(0, -20, 6), 0, s);
export const links = (x, y, n, a = 0, s = 1) => G(x, y, repeat(n, i =>
  E(i * 13, 0, 9, i % 2 ? 3 : 6, 'none', ink, 5) + E(i * 13, 0, 9, i % 2 ? 3 : 6, 'none', '#9caaaf', 2.7)), a, s);
