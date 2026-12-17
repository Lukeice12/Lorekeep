import { R, E, C, P, L, G, art, star, repeat, wheel, stud, poly, cushion, cloth, roll } from './prop-ink.mjs';

// Embroidered badges share the same dies as the court's wax seals and gilt carvings.
const umber = '#583323', gilt = '#ffe4a3';
const pair = (x, y, body) => G(x, y, body) + G(x, y, body, 0, -1, 1);
export function hart(x, y, s = 1) {
  return G(
    x, y,
    pair(0, 0,
      P('M-3 -8Q-21 -12 -19 -22Q-27 -25 -28 -38Q-23 -29 -19 -28L-17 -41Q-16 -23 -11 -19Q-7 -26 -9 -34Q-3 -29 -8 -15L-3 -11Z', 'gold', umber, 1.1) +
      P('M-5 0Q-16 -1 -21 -12Q-11 -11 -5 -7Z', 'gold', umber, 1.1) +
      L('M-7 -4L-15 -9M-14 -17L-17 -23', '#fff1be', 1.2)) +
    P('M-10 -7L0 -11L10 -7L8 6L4 13L4 20L0 23L-5 20L-5 13L-8 7Z', 'gold', umber, 1.5) +
    P('M-9 -6L-1 -9V15L-6 7Z', '#fff5ba', 'none') +
    L('M-7 1L-4 3M7 1L4 3M-2 17H2L0 19Z', umber, 2),
    0, s,
  );
}
export function sun(x, y, s = 1) {
  return G(
    x, y,
    wheel(8, () =>
      P('M-5 -10L0 -31L5 -10L8 -23L12 -12L5 -4Z', 'gold', umber, 1.1) +
      P('M0 -27V-11H-3Z', '#ffefaf', 'none'), 0, 0) +
    C(0, 0, 14, 'brass', umber, 1.2) + C(0, 0, 11.6, 'gold', '#ffe588', 1) +
    L('M-8 -3Q-6 -5 -3 -3M3 -3Q6 -5 8 -3M0 -3L-2 2H1M-4 6Q0 8 4 6', umber, 1.3) +
    L('M-6 -1H-5M5 -1H6', umber, 1.6),
    0, s,
  );
}
function banner(forest) {
  const field = forest ? 'teal' : 'velvet';
  return art(
    100, 150,
    R(7, 11, 86, 6, 'walnut', 2) + L('M9 12H91', gilt, 1.1) +
    pair(50, 0, poly(-42, 14, 6, 4, 'gold') + R(-36, 7, 5, 14, 'brass', 1)) +
    repeat(4, i => R(19 + i * 18, 5, 8, 24, field, 3) + L(`M${21 + i * 18} 8v10`, gilt, 1)) +
    P('M16 19Q50 22 84 19L85 113L50 144L15 113Z', field) +
    P('M20 20L38 21L31 122L18 111ZM54 21L67 20L77 112L63 126Z', '#fff8c81c', 'none') +
    P('M25 25H75V108L50 131L25 108Z', 'none', '#ebbc60', 1.4) +
    P('M20 22H80V111L50 138L20 111Z', 'none', gilt, 1.1) +
    pair(50, 0,
      P('M-23 27H-5L-15 33L-23 43ZM-23 107L-23 94L-16 105L-6 117Z', 'gold', umber, 0.8) +
      L('M-18 25L-20 87M-12 103L-16 73', '#180c2870', 1.6)) +
    (forest ? hart(50, 76, 0.99) : sun(50, 68, 0.96)) +
    star(50, 108, 6) + star(50, 32, 4.5),
  );
}
function lion(x, y) {
  return G(
    x, y,
    P('M0 -15L11 -11L15 -4L12 3L13 7L6 10L0 16L-6 10L-13 7L-12 3L-15 -4L-10 -12Z', 'brass', umber, 1.6) +
    pair(0, 0,
      P('M-3 -6C-12 -17 -14 -5 -9 -3L-8 6L-3 10Z', 'gold', umber, 1.2) +
      L('M-11 0L-10 5M-6 6L-4 9', gilt, 1.4)) +
    P('M-8 -6Q0 -11 8 -6L5 1L6 5L0 11L-6 5L-5 1Z', 'gold', umber, 1.3) +
    L('M-6 -4L-2 -2M6 -4L2 -2M-2 2H2L0 4Z M-3 6L0 5L3 6', '#493021', 1.5),
  );
}
export function throne(lions = false) {
  const colour = lions ? 'blue' : 'velvet';
  return art(
    144, 144,
    R(13, 30, 118, 107, 'bark', 11, umber, 3) +
    P('M17 81V24Q42 29 47 11L59 18L72 4L85 18L97 11Q102 29 127 24V81Z', 'gold', umber, 3) +
    P('M23 77V32Q48 31 50 21L61 25L72 15L83 25L94 21Q97 31 121 32V77Z', colour) +
    pair(72, 0, L('M-43 34Q-18 40 -24 51Q-30 56 -33 46Q-21 59 -10 32M-37 53L-41 43', gilt, 1.8)) +
    (lions ? lion(72, 31) : sun(72, 32, 0.72)) +
    R(24, 55, 96, 77, 'brass', 10) +
    cushion(33, 56, 78, 71, colour) +
    pair(72, 0,
      R(-61, 24, 22, 100, 'brass', 8) +
      P('M-60 41Q-50 47 -40 41L-44 66L-41 103H-59L-56 66Z', 'gold', umber) +
      L('M-55 49L-53 65L-55 97M-49 61V91', gilt, 1.7) +
      R(-60, 65, 20, 7, 'brass', 2) +
      star(-50, 30, 14, 'gold', 6) + C(-50, 30, 5, lions ? 'crystal' : 'wine') +
      (lions ? lion(-50, 112) : C(-50, 112, 14, 'gold') + poly(-50, 112, 9, 8, 'wine') + star(-52, 109, 3, 'pearl'))) +
    repeat(7, i => stud(42 + i * 10, 130, 2)),
  );
}
const canopy = () => art(
  240, 138,
  R(8, 10, 224, 10, 'walnut', 3) + R(11, 8, 218, 6, 'gold', 1) +
  pair(120, 0,
    P('M-106 15H-52Q-60 51 -89 74Q-74 98 -69 127L-113 132Q-108 106 -103 76Q-120 36 -106 15Z', 'velvet') +
    P('M-85 16Q-85 46 -97 75L-98 129L-109 132L-100 71L-101 18Z', '#350f2a80', 'none') +
    P('M-74 18Q-77 49 -89 64L-85 43L-85 18ZM-92 83L-81 127L-89 127Z', '#ef78685c', 'none') +
    L('M-58 17Q-67 54 -94 75Q-82 93 -76 124L-108 128M-102 21Q-110 48 -100 69M-100 84L-103 119', '#e4b467', 2) +
    R(-107, 69, 20, 10, 'gold', 3) + stud(-97, 74, 4) +
    L('M-95 76Q-82 74 -81 89', gilt, 2) + P('M-81 84L-76 97H-86Z', 'gold') +
    P('M-106 11Q-56 27 1 11L0 24Q-56 75 -106 11Z', 'red') +
    L('M-95 21Q-54 57 0 18M-79 22Q-58 38 -36 24', '#ffe0a2', 1.7) +
    C(-108, 13, 8, 'gold') + C(-108, 13, 4, 'wine') + stud(-57, 42, 3)) +
  sun(120, 21, 0.56),
);
const carpet = () => art(
  132, 220,
  repeat(2, i => L(repeat(31, j => `M${6 + 4 * j} ${i ? 210 : 10}v${i ? 7 : -7}`), '#eabc79', 2.3)) +
  cloth(4, 8, 124, 204, 'blue') +
  R(17, 18, 98, 184, 'teal', 2, gilt, 1.6) +
  pair(66, 0, repeat(13, i => poly(-54, 25 + i * 14, 4, 4, i % 2 ? 'gold' : 'linen', 0, 'none'))) +
  repeat(2, i => G(66, 110,
    P('M-44 -87H44V-64Q18 -60 0 -29Q-18 -60 -44 -64Z', 'blue', gilt, 1.1) +
    pair(0, 0, L('M-36 -72Q-42 -84 -29 -81Q-18 -80 -31 -73Q-18 -67 -15 -73M-44 -60Q-24 -49 -19 -35', '#efd289', 1.5)) +
    hart(0, -61, 0.54) +
    P('M-45 0L0 -47L45 0L0 47Z', 'blue', gilt, 1.3), i * 180)) +
  poly(66, 110, 37, 16, 'velvet', 0, gilt, 1.5, 26) + sun(66, 110, 0.84),
);
const crown = () => art(
  108, 96,
  E(54, 49, 39, 34, 'velvet') +
  P('M12 32L32 51L32 18L49 47L54 9L62 47L78 18L77 51L97 32L89 76Q54 93 19 76Z', 'gold', umber, 2.5) +
  P('M18 61Q54 77 90 61L89 73Q54 89 19 73Z', 'brass', umber, 1.6) +
  L('M19 64Q54 79 89 64M20 75Q54 91 88 75', gilt, 2) +
  [12, 32, 54, 78, 97].map((x, i) => stud(x, [32, 18, 9, 18, 32][i], 5)).join('') +
  pair(54, 0, poly(-24, 61, 7, 4, 'wine') + stud(-13, 70, 2.6) + stud(-32, 66, 2.6)) +
  poly(54, 60, 16, 8, 'gold') + poly(54, 60, 12, 6, 'blue') +
  P('M44 55L54 49L61 55L52 58Z', '#c8f7ea', 'none') + L('M54 50L50 61L54 71L61 56L50 61', '#95d6e4', 1.3),
);
const decree = () => art(
  132, 108,
  G(68, 53,
    P('M-47 -36H46L44 36L29 37L24 35L17 39H-47Z', 'paper', umber, 1.9) +
    R(-42, -32, 80, 63, 'none', 0, '#9d6242', 1) +
    roll(0, -31, 1.84, 0) +
    L('M-32 0H19M-32 5H30M-32 10H22M-32 15H27M-32 20H-5M-32 26Q-21 20 -22 25T-9 24', '#74432b', 1.35) +
    P('M11 18L7 43L17 39L22 48L29 23L40 42L43 32L52 35L35 11Z', 'velvet') +
    poly(28, 17, 17, 22, 'red', 0, '#632432', 1.3, 15) + C(28, 17, 12, 'velvet', '#f79860', 1.2) +
    sun(28, 17, 0.34), -5),
);

export const court = {
  'lion-throne': () => throne(true),
  'sun-banner': () => banner(false),
  'stag-banner': () => banner(true),
  'royal-canopy': canopy,
  'court-carpet': carpet,
  crown,
  'royal-decree': decree,
};
