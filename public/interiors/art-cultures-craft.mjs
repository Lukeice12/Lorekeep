import { C, E, G, L, P, R, blossom, poly, repeat, star, stud, wheel } from './prop-ink.mjs';

// Joinery patterns. The first silhouette is the cut of a long slab (±100, ±40),
// the second a seat or roundel (±42). Keep the outside edges deliberately
// different so a maker's work is recognizable even under dishes or bedding.
const patterns = {
  human: [
    'oak walnut brass blue amber',
    'M-98 -36H-87V-40H87V-36H98V36H87V40H-87V36H-98Z',
    'M-39 -38H39V27Q39 40 28 40H-28Q-39 40 -39 27Z',
  ],
  elven: [
    'pine jade gold silk emerald',
    'M-99 -27C-78 -17 -70 -48 -27 -36C22 -22 31 -48 75 -33Q90 -28 100 -36C96 -19 87 -19 92 -3C112 27 66 44 31 32C-18 17 -54 51 -83 29C-107 11 -83 -5 -99 -27Z',
    'M0 -43C11 -26 39 -24 39 5C39 29 21 29 0 43C-19 27 -40 32 -39 3C-39 -21 -16 -22 0 -43Z',
  ],
  'dark-elf': [
    'slate coal steel violet plum',
    'M-100 -40L-63 -29L-43 -38L0 -29L43 -38L63 -29L100 -40L84 -9L99 12L74 17L85 39L39 30L0 40L-39 30L-85 39L-74 17L-99 12L-84 -9Z',
    'M0 -43L21 -29L41 -34L34 -7L43 8L24 25L21 40L0 34L-21 40L-24 25L-43 8L-34 -7L-41 -34L-21 -29Z',
  ],
  'wood-elf': [
    'oak bark leaf moss amber',
    'M-100 -9L-84 -25L-62 -23L-69 -38Q-33 -42 -10 -27Q12 -43 34 -35L28 -29Q57 -44 88 -27L100 3L77 13L84 29L40 40L31 31L-8 39L-40 29L-42 38L-86 27L-80 14Z',
    'M0 -43Q27 -39 21 -24Q42 -24 34 -6Q48 -3 39 12Q21 39 0 42Q-21 39 -39 12Q-48 -3 -34 -6Q-42 -24 -21 -24Q-27 -39 0 -43Z',
  ],
  'high-elf': [
    'marble steel gold blue crystal',
    'M-100 0L-83 -13L-80 -31L-46 -30L0 -42L46 -30L80 -31L83 -13L100 0L83 13L80 31L46 30L0 42L-46 30L-80 31L-83 13Z',
    'M0 -43L14 -33L33 -32L34 -14L43 0L34 14L33 32L14 33L0 43L-14 33L-33 32L-34 14L-43 0L-34 -14L-33 -32L-14 -33Z',
  ],
  dwarven: [
    'slate coal brass red amber',
    'M-100 -17H-93V-29H-80V-39H-20V-34H20V-39H80V-29H93V-17H100V17H93V29H80V39H20V34H-20V39H-80V29H-93V17H-100Z',
    'M-22 -41H22L41 -22V22L22 41H-22L-41 22V-22Z',
  ],
  beastfolk: [
    'pine bark bone leather amber',
    'M-97 -26L-87 -35L-45 -31L-36 -39L-25 -37L-21 -29L45 -33L64 -40L74 -36L79 -31L96 -34L100 -11L92 3L97 29L81 35L54 30L31 38L3 35L-50 38L-68 30L-95 34L-100 15L-95 7Z',
    'M-29 -32L-12 -40L5 -38L13 -42L35 -32L41 -12L36 8L41 17L26 36L13 34L4 42L-23 37L-39 17L-35 7L-42 -9Z',
  ],
  orcish: [
    'walnut coal iron red wine',
    'M-99 -38L-72 -31L-63 -40L-34 -35L-4 -38L0 -30L60 -39L75 -30L97 -39L91 -7L101 12L93 36L65 32L50 40L0 34L-43 39L-67 30L-95 40L-90 16L-101 -4L-91 -13Z',
    'M-38 -41L0 -30L38 -41L31 -20L42 -5L33 28L0 43L-33 28L-42 -5L-31 -20Z',
  ],
  goblin: [
    'oak iron brass moss emerald',
    'M-94 -24L-66 -40L-10 -33V-39L63 -30L88 -40L99 -12L90 5L99 27L64 26L64 35L31 40L-47 34L-53 40L-97 29L-90 12L-101 -9Z',
    'M-41 -19L-24 -38L17 -41L38 -28L41 17L25 38L-12 42L-33 25Z',
  ],
  halfling: [
    'pine walnut brass moss amber',
    'M-91 -21Q-91 -39 -57 -36Q-33 -42 0 -35Q33 -42 57 -36Q91 -39 91 -21Q108 0 91 21Q91 39 57 36Q33 42 0 35Q-33 42 -57 36Q-91 39 -91 21Q-108 0 -91 -21Z',
    'M0 -36C24 -52 50 -26 38 0C48 25 25 48 0 37C-25 48 -48 25 -38 0C-50 -26 -24 -52 0 -36Z',
  ],
  gnomish: [
    'walnut iron gold teal glass',
    'M-100 0Q-101 -37 -69 -37H-38L-26 -29H-12L0 -41L12 -29H26L38 -37H69Q101 -37 100 0Q101 37 69 37H38L26 29H12L0 41L-12 29H-26L-38 37H-69Q-101 37 -100 0Z',
    'M0 -43L14 -31L37 -30L34 -10L43 3L29 21L26 39H-26L-29 21L-43 3L-34 -10L-37 -30L-14 -31Z',
  ],
  dragonborn: [
    'iron bark gold red wine',
    'M-99 0L-81 -31L-57 -25L-43 -40L-22 -28L0 -40L22 -28L43 -40L57 -25L81 -31L99 0L78 35L54 27L31 39L19 29L0 40L-19 29L-31 39L-54 27L-78 35Z',
    'M0 -42L40 -23L36 12L25 26L0 43L-25 26L-36 12L-40 -23Z',
  ],
  tiefling: [
    'walnut coal gold violet wine',
    'M-99 -38Q-70 -20 -56 -33Q-23 -43 0 -30Q23 -43 56 -33Q70 -20 99 -38Q77 -8 97 12Q87 44 52 32L0 41L-52 32Q-87 44 -97 12Q-77 -8 -99 -38Z',
    'M-42 -39Q-15 -27 0 -39Q15 -27 42 -39Q28 -16 39 4Q48 28 0 43Q-48 28 -39 4Q-28 -16 -42 -39Z',
  ],
  celestial: [
    'porcelain marble gold silk pearl',
    'M-98 0Q-104 -30 -75 -28Q-64 -46 -38 -33Q-22 -43 0 -35Q22 -43 38 -33Q64 -46 75 -28Q104 -30 98 0Q104 30 75 28Q64 46 38 33Q22 43 0 35Q-22 43 -38 33Q-64 46 -75 28Q-104 30 -98 0Z',
    'M-12 -36Q0 -48 12 -36Q32 -42 36 -20Q48 -10 39 4Q44 26 23 30Q17 44 0 40Q-17 44 -23 30Q-44 26 -39 4Q-48 -10 -36 -20Q-32 -42 -12 -36Z',
  ],
  undead: [
    'stone slate bone teal emerald',
    'M-98 -18L-73 -38H-34L-30 -30L-29 -38H72L98 -18V4L88 8L98 8V24L76 39H55L47 36L13 38L-66 37L-74 30L-70 39L-98 19Z',
    'M-24 -42H24L42 -15L28 42H-28L-42 -15Z',
  ],
  vampiric: [
    'walnut coal steel velvet wine',
    'M-100 -34Q-80 -28 -68 -39L-36 -30L0 -41L36 -30L68 -39Q80 -28 100 -34Q83 -5 99 23Q68 18 59 39Q27 23 0 41Q-27 23 -59 39Q-68 18 -99 23Q-83 -5 -100 -34Z',
    'M0 -42L34 -28L42 9L25 40L0 34L-25 40L-42 9L-34 -28Z',
  ],
  pirate: [
    'oak bark brass blue water',
    'M-99 -25L-84 -36Q40 -49 99 0Q40 49 -84 36L-99 25Z',
    'M-35 -34Q0 -49 35 -34L42 12L29 31L0 42L-29 31L-42 12Z',
  ],
  nomadic: [
    'leather walnut brass red glass',
    'M-99 -13L-79 -37L-53 -31L-41 -40L-16 -32H16L41 -40L53 -31L79 -37L99 -13V13L79 37L53 31L41 40L16 32H-16L-41 40L-53 31L-79 37L-99 13Z',
    'M-40 0Q-26 -14 -34 -31Q-15 -29 0 -42Q15 -29 34 -31Q26 -14 40 0Q26 14 34 31Q15 29 0 42Q-15 29 -34 31Q-26 14 -40 0Z',
  ],
  japanese: [
    'bark coal gold red porcelain',
    'M-99 -39Q-80 -32 -51 -32H51Q80 -32 99 -39V-27H92V27H99V39Q80 32 51 32H-51Q-80 32 -99 39V27H-92V-27H-99Z',
    'M-40 -37Q0 -33 40 -37Q36 0 40 37Q0 33 -40 37Q-36 0 -40 -37Z',
  ],
  desert: [
    'terra walnut gold teal water',
    'M-99 0Q-83 -6 -85 -21Q-67 -21 -63 -37H-26L0 -42L26 -37H63Q67 -21 85 -21Q83 -6 99 0Q83 6 85 21Q67 21 63 37H26L0 42L-26 37H-63Q-67 21 -85 21Q-83 6 -99 0Z',
    'M-17 -33Q0 -48 17 -33Q38 -35 36 -14Q48 0 36 14Q38 35 17 33Q0 48 -17 33Q-38 35 -36 14Q-48 0 -36 -14Q-38 -35 -17 -33Z',
  ],
  steampunk: [
    'iron coal brass leather glass',
    'M-98 -20Q-98 -32 -86 -32H-68V-40H-45V-32H45V-40H68V-32H86Q98 -32 98 -20V20Q98 32 86 32H68V40H45V32H-45V40H-68V32H-86Q-98 32 -98 20Z',
    'M-12 -42H12V-36L28 -36L36 -28V-12H42V12H36V28L28 36H12V42H-12V36H-28L-36 28V12H-42V-12H-36V-28L-28 -36H-12Z',
  ],
  tribal: [
    'straw bark terra teal amber',
    'M-100 0Q-93 -27 -56 -39Q-29 -31 0 -38Q29 -31 56 -39Q93 -27 100 0Q93 27 56 39Q29 31 0 38Q-29 31 -56 39Q-93 27 -100 0Z',
    'M0 -42Q40 -35 42 0Q37 33 0 42Q-37 33 -42 0Q-40 -35 0 -42Z',
  ],
};

export const schools = Object.entries(patterns).map(([id, [palette, long, round]]) => {
  const [face, edge, trim, cloth, jewel] = palette.split(' ');
  return { id, face, edge, trim, cloth, jewel, long, round };
});

export const pair = (x, y, body) => G(x, y, body) + G(x, y, body, 0, -1, 1);
export const ink = '#37202a', pale = '#ffebae', thread = '#e9bc73';
export const stem = (d, fill, w = 5) => L(d, ink, w + 2.4) + L(d, fill, w);
export const jewel = (x, y, size, fill) =>
  poly(x, y, size, 6, fill, 0, ink, 1.4) + poly(x, y, size * .64, 6, 'none', 0, '#fff3cd99', 1) +
  P(`M${x} ${y - size * .8}l${-size * .65} ${size * .45}v${size * .48}Z`, '#fff7de90', 'none');

export const gear = (x, y, r = 20, metal = 'brass', n = 10) => G(x, y,
  wheel(n, () => R(-2.8, -20.5, 5.6, 8, metal, .7, ink, 1.2), 0, 0) +
  C(0, 0, 16, metal, ink, 1.5) + C(0, 0, 11.6, 'coal', ink, 1) +
  wheel(5, () => R(-1.6, -12, 3.2, 11, metal, 0, 'none'), 0, 0) +
  C(0, 0, 5.8, metal, ink, 1.5) + C(0, 0, 2, 'iron', ink, 1), 0, r / 21);

export const blade = (x, y, scale = 1, angle = 0, fill = 'jade') => G(x, y,
  P('M0 19C-20 1 -6 -10 4 -21Q6 -12 11 -8Q16 3 0 19Z', fill, '#273127', 1.3) +
  P('M0 17Q-1 -5 4 -19Q4 -11 10 -7Q15 2 0 17Z', '#0d3a4166', 'none') +
  L('M0 21Q-1 0 4 -16M0 10L-6 2M0 6L7 -3M1 -1L-3 -7', '#ffe6a9c2', 1.25), angle, scale);

export const skull = (x, y, s = 1) => G(x, y,
  P('M-12 9C-24 6 -21 -20 0 -20C21 -20 24 6 12 9L10 19L5 17L0 20L-5 17L-10 19Z', 'bone') +
  pair(0, 0, P('M-15 -3Q-12 -7 -4 -2Q-3 6 -10 6Q-16 5 -15 -3Z', 'coal', ink, 1) +
    L('M-7 12V17M-3 12V17M-16 -5L-11 -7', '#825c46', 1.2)) +
  P('M0 4L-3 10H3Z', 'coal', ink, 1) + L('M-7 -17L-2 -12L-5 -9L0 -6', '#84664f', 1), 0, s);

const tusk = P('M-7 15Q-14 -7 0 -25Q-1 -8 9 10L8 16Z', 'bone') +
  L('M-5 8Q-8 -4 -3 -14', '#fff9cf', 2) + R(-8, 9, 17, 9, 'brass', 2) + stud(1, 13);
const feather = P('M-8 19Q-19 6 -11 -4L-7 -3L-9 -10L4 -25L10 -9L4 -6L11 -6Q16 6 -8 19Z', 'bone') +
  P('M-13 3L-11 -4L-7 -3L-9 -10L4 -25L10 -9L4 -6L11 -6L11 1L0 -5Z', 'teal', ink, 1) +
  L('M-9 23L4 -18M-5 9L5 4M-4 5L-9 0', ink, 1.4);
const wing = P('M-1 18Q-22 12 -23 -18L-12 -10Q-3 -9 -1 1Z', 'pearl', ink, 1.4) +
  L('M-21 -12L-6 2M-19 -5L-6 7M-16 2L-6 11', '#ab6e38', 1.4);
const knot = P('M-20 1L-8 -11L0 -3L8 -11L20 1L7 14L0 7L-7 14Z', 'gold', ink, 1.3) +
  L('M-14 1L-8 -5L7 9L14 1L8 -5L-7 9Z', ink, 1.7);
const scale = P('M0 14Q-14 7 -12 -7L0 -14L12 -7Q14 7 0 14Z', 'gold', ink, 1.2) +
  P('M0 10L-8 -6L0 -10L8 -6Z', 'red', ink, 1) + L('M-7 -6L0 -8V5', pale, 1);
export const scales = (x, y, s = 1) => G(x, y, G(-9, 5, scale, 0, .8) + G(9, 5, scale, 0, .8) + G(0, -6, scale), 0, s);

// Marks cut into the timber, worked in metal or sewn into cloth. Apart from
// the hardware, each mark fits a circle of radius 23 around the origin.
const marks = {
  human: () => P('M-17 -17L0 -13L17 -17V-1Q16 11 0 21Q-16 11 -17 -1Z', 'blue', thread, 2.4) +
    P('M0 -12V16Q-14 7 -14 0V-12Z', 'red', 'none') +
    P('M-12 -4L-6 0L0 -7L6 0L12 -4L9 6H-9Z', 'gold', ink, 1) + star(0, -6, 3.4),
  elven: () => pair(0, 0, blade(-9, 7, .68, -54, 'silk')) + blade(0, -5, .92, 0, 'leaf') + jewel(0, 10, 5, 'emerald'),
  'dark-elf': () => pair(0, 0, stem('M-2 -6L-16 -15L-15 -22M-5 -4L-17 -7L-22 -15M-5 2L-18 6L-22 15M-4 6L-14 14L-14 21', 'steel', 1.7)) +
    E(0, 5, 8, 12, 'plum') + C(0, -8, 6, 'iron') + jewel(0, 5, 5, 'crystal'),
  'wood-elf': () => blade(-9, 0, .84, -45) + G(6, 3,
    P('M-11 -8Q-15 9 0 18Q15 9 11 -8Z', 'pine') + E(0, -8, 13, 7, 'walnut') +
    L('M0 -13L2 -20M-8 -9L-4 -5L0 -9L4 -5L8 -9', thread, 2), 24),
  'high-elf': () => P('M5 -21C-31 -18 -21 33 12 17C-10 15 -14 -12 5 -21Z', 'gold') +
    star(8, -3, 14, 'pearl', 6) + jewel(8, -3, 4, 'crystal'),
  dwarven: () => G(0, 0, R(-4, -10, 8, 32, 'brass', 1) + P('M-20 -16L-13 -21H14L20 -16V-6L14 -2H-13L-20 -6Z', 'steel') +
    L('M-14 -18V-5M13 -18V-5M-4 8L4 5M-4 14L4 11', ink, 2) + jewel(0, -11, 6, 'amber'), 35, .9),
  beastfolk: () => pair(0, 0, G(-15, -3, E(0, 0, 4.5, 7, 'bone', ink, 1.3), -24) + E(-6, -12, 4.7, 7.5, 'bone', ink, 1.3)) +
    P('M-14 12Q-10 0 0 0Q10 0 14 12Q17 22 0 17Q-17 22 -14 12Z', 'bone', ink, 1.4),
  orcish: () => pair(0, 0, G(-13, 3, tusk, -18, .8)) + P('M-15 -2L0 7L15 -2L0 20Z', 'red') + stud(0, 11),
  goblin: () => P('M-7 -18L16 -22L4 -5L18 -8L-11 22L-4 4L-18 8Z', 'amber') +
    L('M-7 -14L6 -16M-12 3L-1 0', pale, 2),
  halfling: () => wheel(4, () => P('M0 2C-21 -10 -7 -23 0 -17C7 -23 21 -10 0 2Z', 'leaf', ink, 1.25) +
    L('M0 -3V-13', pale, 1), 0, 0, 45) + stud(0, 0, 4),
  gnomish: () => gear(0, 0, 21, 'gold', 8) + jewel(0, 0, 8, 'glass'),
  dragonborn: () => scales(0, 0, 1.1),
  tiefling: () => pair(0, 0, P('M-3 14C-29 11 -25 -13 -10 -21C-16 -7 -15 3 -2 1Z', 'gold') +
    L('M-18 -9L-14 -6M-20 -3L-15 0M-19 3L-12 5', ink, 1.1)) + jewel(0, 6, 11, 'wine'),
  celestial: () => pair(0, 0, wing) + C(0, -12, 10, 'none', '#fec763', 2.8) + star(0, 3, 16, 'gold', 5),
  undead: () => skull(0, 0),
  vampiric: () => pair(0, 0, P('M-2 -4Q-9 -17 -22 -12L-19 4Q-12 0 -10 10Q-4 6 -1 15Z', 'coal', thread, 1.6) +
    L('M-20 -11Q-9 -7 -11 8M-18 -10L-3 3', '#cb7273', 1.3)) + jewel(0, 3, 7, 'wine'),
  pirate: () => C(0, -15, 5, 'none', '#f0d7a1', 3.6) + stem('M0 -10V17M-9 -6H9M-18 4Q0 31 18 4', 'bone', 3.4) +
    pair(0, 0, P('M-21 -1L-19 11L-11 4Z', 'bone', ink, 1.3)),
  nomadic: () => poly(0, 0, 22, 4, 'teal', 0, pale, 2) + knot + poly(0, 0, 6, 4, 'berry'),
  japanese: () => blossom(0, 0, 1.95, 'pearl') + wheel(5, () => L('M0 0V-11', '#bb4d3e', 1.3), 0, 0) + stud(0, 0, 4),
  desert: () => poly(0, 0, 22, 16, 'teal', 0, thread, 1.8, 15) + star(0, 0, 16, 'gold', 8) + jewel(0, 0, 8, 'water'),
  steampunk: () => C(0, 0, 20, 'brass') + C(0, 0, 16, 'linen') +
    repeat(9, i => G(0, 0, L('M0 -14V-10', i > 6 ? '#b02131' : ink, 1.8), i * 30 - 120)) +
    P('M-4 2L10 -9L1 5Z', 'red', ink, 1) + stud(0, 2, 3.7),
  tribal: () => pair(0, 0, G(-8, 2, feather, -44, .74)) + G(0, 0, feather, 10, .88) + stud(0, 13, 4),
};
export const mark = (p, x = 0, y = 0, s = 1, angle = 0) => G(x, y, marks[p.id](), angle, s);

// Side brackets, naturally oriented on the left. The two sides of an armchair
// or the caps on a counter need the same grain direction and mirrored curves.
const ends = {
  human: () => R(-8, -31, 16, 62, 'walnut', 3) + repeat(2, i => R(-10, i ? 14 : -25, 20, 11, 'brass', 2) + stud(0, i ? 20 : -20, 3)),
  elven: () => stem('M4 28C-25 -8 18 -5 1 -28M-4 -6Q-15 -17 -9 -23', 'oak', 5) +
    blade(-5, -20, .58, -42, 'leaf') + blade(3, 2, .58, 38) + blossom(-3, 15, .76, 'pearl'),
  'dark-elf': () => P('M-13 -33L10 -10L0 0L8 11L-10 32L-5 0Z', 'iron') + jewel(-3, 0, 8, 'plum'),
  'wood-elf': () => blade(0, -9, 1.08, -8, 'leaf') + blade(3, 13, .8, 144) + blossom(-4, 8, .78, 'amber'),
  'high-elf': () => P('M0 -34L10 -11L5 0L10 11L0 34L-10 11L-5 0L-10 -11Z', 'gold') +
    L('M0 -27V26', pale, 2) + jewel(0, 0, 9, 'crystal'),
  dwarven: () => P('M-11 -30H10V-17H4V17H10V30H-11V14H-6V-14H-11Z', 'brass') +
    R(-10, -9, 20, 18, 'coal', 2) + poly(0, 0, 8, 4, 'gold') + stud(0, -23, 3) + stud(0, 23, 3),
  beastfolk: () => stem('M4 29L-3 -8L-10 -20L-9 -28M-3 -8L4 -22L3 -31M0 8L10 -6L10 -12', 'bone', 4) + R(-3, 12, 12, 11, 'leather', 2),
  orcish: () => G(0, 0, tusk, -4, 1.25) + R(-11, 19, 23, 10, 'iron', 2) + stud(0, 23, 3),
  goblin: () => G(0, 0, R(-8, -27, 16, 54, 'iron', 2) + poly(0, -18, 5, 6, 'brass') + C(0, 19, 4, 'coal') +
    L('M-6 4L6 -3M-6 8L6 1M-6 12L6 5', '#eab963', 2.4), -10),
  halfling: () => stem('M3 28C-16 27 -6 -8 2 -25', 'walnut', 5) + blade(2, 3, .61, 43, 'leaf') + blossom(1, -18, 1.22, 'berry'),
  gnomish: () => stem('M-4 -25V20Q-2 28 8 25', 'brass', 5) + gear(1, -17, 13) + gear(-3, 6, 10, 'steel', 7) + stud(2, 24, 5),
  dragonborn: () => repeat(3, i => G(0, 17 - i * 17, scale, 0, .92)),
  tiefling: () => P('M10 28C-22 7 16 1 -4 -10C-18 -17 -8 -29 7 -32C-3 -23 -4 -19 6 -13C23 0 -7 8 10 28Z', 'gold') + jewel(1, -7, 7, 'wine'),
  celestial: () => G(9, -1, wing, 12, 1, 1.55) + star(3, -19, 7),
  undead: () => P('M-5 -18Q-16 -19 -10 -27Q-7 -32 0 -26Q9 -33 12 -24Q14 -17 5 -17L4 17Q15 20 9 28Q5 32 0 27Q-10 32 -12 24Q-13 18 -5 17Z', 'bone') +
    L('M-3 -16L-2 12M-8 -24L-7 -22', pale, 2),
  vampiric: () => P('M-8 -29Q16 -9 3 28Q-2 14 -8 9L-4 -1Z', 'coal', thread, 1.4) +
    blossom(-2, -17, 1.12, 'velvet') + blossom(2, -5, .78, 'red'),
  pirate: () => R(-6, -28, 12, 56, 'bark', 4) + L(repeat(8, i => `M-8 ${i * 6 - 20}l16 -5`), '#dfae66', 4) + stud(0, 23, 5),
  nomadic: () => R(-6, -28, 12, 44, 'leather', 3) + poly(0, -10, 12, 4, 'teal', 0, thread, 2) + stud(0, -10, 4) +
    P('M0 10L10 30Q0 26 -10 30Z', 'red') + L('M0 11V25M0 11L-5 26', thread, 1.4) + C(0, 10, 5, 'gold'),
  japanese: () => R(-6, -29, 12, 58, 'coal', 1) + R(-3, -25, 6, 50, 'red', 1) +
    repeat(2, i => R(-10, i ? 16 : -22, 20, 6, 'gold', 1)),
  desert: () => repeat(3, i => poly(0, 18 * (i - 1), 11, 4, i === 1 ? 'teal' : 'blue', 0, thread, 2) + star(0, 18 * (i - 1), 6)),
  steampunk: () => R(-8, -26, 16, 52, 'brass', 5) + R(-4, -21, 8, 42, 'glass', 2) +
    repeat(4, i => R(-11, [-28, -19, 13, 22][i], 22, 6, 'iron', 1)),
  tribal: () => G(2, 4, feather, -12, 1.14) + repeat(3, i => C(-6 + i * 6, -22 + i % 2 * 4, 4.4, i % 2 ? 'bone' : 'terra', ink, 1.3)),
};
export const end = (p, x, y, s = 1, angle = 0) => G(x, y, ends[p.id](), angle, s);
