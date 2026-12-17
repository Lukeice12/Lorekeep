import { R, E, C, P, L, G, art, star, repeat, wheel, stud, rim, planks, board, bottle, leaves } from './prop-ink.mjs';
import { hart } from './prop-court.mjs';

const edge = '#49272a', honey = '#ffdf93';
const taps = () =>
  R(-79, -21, 158, 53, 'bark', 11) + R(-77, -23, 154, 50, 'brass', 10) +
  R(-72, -18, 144, 40, 'iron', 7) +
  L(repeat(31, i => `M${i * 4.3 - 65} 6v12`), '#292732', 2.2) +
  repeat(3, i => G(47 * (i - 1), -5,
    E(0, 0, 19, 16, 'brass') + E(0, 0, 15, 12, 'gold') +
    R(-5, -12, 10, 32, 'brass', 4) + L('M-2 2V15', honey, 2) +
    E(0, 18, 6, 5, 'coal', '#ffcf7e', 2.6) +
    R(-4, -23, 8, 24, 'gold', 3) +
    P('M-10 -25Q0 -32 10 -25L8 -14L4 -11H-4L-8 -14Z', ['velvet', 'teal', 'blue'][i]) +
    star(0, -21, 5, 'pearl') + stud(0, 0, 5.5)));

// A bright edge on the froth and the shadow below the handle keep the mug readable at map scale.
export function mug(x, y, s, beer = 'amber', angle = 0) {
  return G(x, y,
    P('M26 -16H44Q54 -14 54 -4V12Q54 21 45 21H25V12H43V-6H26Z', 'steel') +
    L('M36 -12H44Q50 -12 50 -5M43 17H48', '#fff6db', 1.8) +
    C(0, 3, 38, 'walnut') + rim(0, 0, 37, 'steel') + C(0, 0, 31, beer) +
    P('M-29 2Q-33 -12 -24 -20Q-21 -31 -8 -29Q3 -35 11 -29Q23 -31 25 -19Q34 -14 29 -3Q33 7 24 11Q16 14 15 6Q10 1 4 7Q-2 15 -8 9Q-14 3 -21 11Q-29 10 -29 2Z', 'pearl', '#aa7036', 1.3) +
    L('M-26 -11Q-25 -18 -19 -18Q-19 -25 -11 -24M-4 -21Q3 -26 10 -21M11 -14Q20 -17 22 -6', '#fffdec', 3.2) +
    L('M-21 17Q-14 25 -5 25', honey, 2.4) +
    C(-12, -9, 4, '#a35f2444', '#fffadb', 1.6) + C(-3, -13, 2, '#c48f52', '#ffefd4', 1.1) +
    C(9, 17, 4.7, 'pearl', '#874524', 1.1) + C(16, 12, 2, 'pearl', 'none'), angle, s);
}
export const barTop = () => art(
  370, 100,
  board(5, 5, 360, 89, 4) +
  R(6, 6, 358, 9, 'walnut', 3) +
  R(6, 75, 358, 12, 'walnut', 2) + L('M8 77H362', honey, 1.5) +
  repeat(6, i => R(19 + 65 * i, 75, 9, 21, 'brass', 2) + stud(23 + 65 * i, 79)) +
  R(13, 88, 344, 7, 'gold', 3) +
  R(22, 18, 72, 43, 'teal', 5) + R(25, 21, 66, 37, 'none', 3, '#eacc82', 1.5) +
  bottle(42, 33, 1.05) + bottle(60, 44, 1, 'wine') + bottle(77, 29, 0.94, 'amber') +
  G(291, 36, taps(), 0, 0.72) +
  G(201, 49, R(-23, -12, 46, 24, 'linen', 2) + L('M-18 -10V10M-14 -10V10M14 -10V10', '#397772', 2), 8) +
  E(137, 40, 20, 20, 'none', '#5b301d66', 2) + mug(142, 41, 0.48, 'amber', 17),
);
const backBar = () => art(
  300, 90,
  board(5, 5, 290, 80) + repeat(3, i =>
    G(12 + i * 93, 11,
      R(0, 0, 90, 62, 'brass', 4) + R(4, 3, 82, 56, 'glass', 3) +
      L('M11 28L31 7M22 30L45 7M62 36L81 17M65 40L80 25', '#fffee999', 3) +
      repeat(8, j => G(15 + (j % 4) * 20, j < 4 ? 8 : 35,
        R(-3, 0, 6, 12, 'walnut', 2) +
        P('M-3 5H3Q7 6 7 12V20H-7V12Q-7 6 -3 5Z', ['wine', 'emerald', 'amber', 'teal', 'leather'][(j + i) % 5], edge, 1.4) +
        R(-5, 12, 10, 5, j % 3 ? 'paper' : 'gold', 1, 'none') + L('M-4 8V11', '#ffffffbd', 1.3))) +
      R(1, 26, 88, 5, 'oak', 1) + R(1, 55, 88, 6, 'walnut', 1))) +
  repeat(4, i => R(8 + i * 92, 7, 8, 72, 'gold', 2) + stud(12 + i * 92, 12)) +
  R(7, 73, 286, 9, 'walnut', 2) + L('M12 75H287', honey, 1.3),
);
const corner = () => art(
  200, 200,
  P('M6 22Q6 6 22 6H194V66H76Q66 66 66 76V194H6Z', 'bark', edge, 3) +
  planks(66, 11, 124, 49, 3) + G(60, 66, planks(0, 0, 124, 49, 3), 90) +
  P('M60 66V190H53V66Q53 53 66 53H190V60H66Z', 'gold', edge, 1.7) +
  P('M11 69V21Q11 11 22 11H69L69 59Q59 59 59 69Z', 'walnut') +
  L('M16 62V24Q16 16 24 16H62M8 76V189M76 8H189', honey, 2) +
  G(39, 39, C(0, 0, 20, 'teal') + hart(0, 5, 0.54), -45) +
  G(131, 35, taps(), 0, 0.56) +
  G(30, 132, R(-16, -43, 32, 86, 'teal', 7) + bottle(0, -26) + bottle(0, 0, 0.84, 'wine') + bottle(0, 25, 0.94, 'amber')) +
  repeat(3, i => stud(76 + i * 54, 57, 2.7) + stud(57, 76 + i * 54, 2.7)),
);
const sign = () => art(
  148, 120,
  R(5, 6, 138, 10, 'walnut', 4) + L('M11 9H137', honey, 1.4) +
  P('M13 44L28 30H120L135 44V89L118 98L104 96L74 113L44 96L30 98L13 89Z', 'walnut', edge, 3) +
  P('M18 45L31 35H117L130 45V85L117 92L103 90L74 106L45 90L31 92L18 85Z', 'teal', honey, 1.8) +
  repeat(2, i => G(i ? 111 : 37, 10,
    E(0, 7, 6, 11, 'none', edge, 6) + E(0, 7, 6, 11, 'none', 'brass', 3) +
    E(0, 19, 5, 11, 'none', edge, 5) + E(0, 19, 5, 11, 'none', 'gold', 2.5) +
    stud(0, 30, 4) + star(0, 57, 8) + L('M-4 44H4M-4 70H4', honey, 1.6))) +
  hart(74, 73, 0.97),
);
const jug = () =>
  E(76, 46, 18, 21, 'none', edge, 10) + E(76, 46, 18, 21, 'none', 'terra', 5.5) +
  E(44, 54, 38, 40, 'terra') + E(44, 51, 35, 37, 'teal') +
  wheel(12, () => P('M-5 -26L0 -34L5 -26Q1 -22 -5 -26Z', 'straw', '#482b25', 0.9), 44, 51) +
  P('M28 34L9 16L36 24C67 15 76 56 50 65Q23 70 28 34Z', 'porcelain') +
  P('M32 36L18 23L38 30C63 24 69 55 48 59Q25 60 32 36Z', 'leather') +
  E(45, 45, 12, 10, 'amber') + L('M34 43Q38 35 48 36M48 53L54 49', '#fff3bd', 2.1) +
  L('M15 37Q10 57 20 65', '#ffefac', 1.8);
const snack = () => art(
  160, 100,
  R(23, 35, 132, 28, 'walnut', 12) + C(144, 49, 5, 'bark') + board(6, 5, 122, 90, 4) +
  leaves(46, 42, 1.13) + leaves(89, 49, 1.15, 'moss') +
  G(53, 34, E(0, 0, 39, 17, 'leather') + E(0, -3, 37, 14, 'straw') +
    L('M-23 4L-16 -10M-7 6L1 -11M10 6L18 -8', '#9c4c26', 4) +
    L('M-21 4L-14 -9M-5 6L3 -11M12 6L20 -8', '#fdf0be', 2), -8) +
  P('M32 53L81 61L72 84L29 69Z', 'amber') + P('M32 53L81 61L70 74L29 61Z', 'straw') +
  E(43, 59, 5, 3, 'brass', 'none') + E(61, 64, 3, 2, 'brass', 'none') +
  repeat(10, i => C(86 + (i % 3) * 10 + Math.floor(i / 3) * 2, 44 + Math.floor(i / 3) * 9, 7, 'plum', edge, 1.2)) +
  L('M104 42L111 30', '#543b22', 2.6) + P('M106 36Q86 21 102 20L113 25Z', 'jade'),
);
const horn = () => art(
  150, 100,
  P('M14 15Q55 9 73 37Q94 76 138 60Q104 99 53 88Q15 79 14 15Z', 'bone', edge, 3) +
  P('M25 50Q47 90 104 79Q41 104 25 50Z', '#99572572', 'none') +
  L('M50 72Q76 86 110 75M59 66Q79 80 119 71M81 63L102 70', '#a47447', 1.4) +
  P('M89 58L101 62Q96 77 103 83L91 87Q84 79 89 58Z', 'gold') +
  P('M121 64Q134 64 141 56Q137 67 124 76Z', 'gold') + stud(139, 58, 5) +
  G(43, 37, E(0, 0, 36, 24, 'brass') + E(0, -3, 36, 24, 'gold') + E(0, -3, 29, 18, 'leather') +
    E(1, -2, 26, 14, 'amber', '#8e4727', 1) + L('M-19 -6Q-10 -13 8 -11M14 5L21 1', '#fff6cc', 2.6) +
    C(9, -5, 3, 'pearl', 'none') + stud(-32, -2) + stud(32, -2), -18),
);
const fiddle = () => art(
  200, 100,
  G(69, 42,
    P('M-62 0C-62 -40 -23 -40 -9 -27Q4 -14 17 -24C41 -42 56 -17 52 0C56 17 41 42 17 24Q4 14 -9 27C-23 40 -62 40 -62 0Z', 'walnut', edge, 3) +
    P('M-57 0C-57 -33 -28 -36 -11 -23Q3 -9 19 -20C39 -34 51 -13 48 0C51 13 39 34 19 20Q3 9 -11 23C-28 36 -57 33 -57 0Z', 'oak', honey, 1.5) +
    L('M-41 -22L-27 -25L-19 -22M-34 25Q-26 24 -20 20M-35 -13L-23 -15M-36 14L-26 13', '#803822', 1.3) +
    repeat(2, i => G(-1, 0, L('M-14 -14C-20 -19 -10 -21 -7 -16S4 -8 8 -13Q7 -16 5 -14', '#3b2225', 2), i * 180)) +
    P('M-58 -3L-29 -8V8L-58 3Z', 'coal') + R(-15, -12, 5, 24, 'pine', 2) +
    P('M14 -8L95 -5V5L14 8Z', 'coal') + R(89, -7, 28, 14, 'walnut', 4) +
    C(116, 0, 8, 'oak') + C(116, 0, 3, 'walnut') +
    repeat(4, i => stud(93 + i * 5, i % 2 ? 9 : -9, 3)) +
    L('M-36 -4L93 -3M-36 -1.5L93 -1M-36 1.5L93 1M-36 4L93 3', '#ffe8b0', 0.9), -6) +
  P('M15 83Q104 76 185 85L187 91Q109 83 16 89Z', 'walnut', edge, 1.5) +
  L('M19 93H183', '#ffedd1', 1.8) + R(165, 84, 19, 10, 'coal', 2),
);
export const taproom = {
  'back-bar': backBar,
  'corner-bar': corner,
  'tavern-sign': sign,
  'ale-taps': () => art(168, 76, G(84, 38, taps())),
  'ale-flight': () => art(198, 88, board(5, 10, 188, 69, 3) +
    repeat(3, i => mug(35 + i * 60, 42, 0.65, ['walnut', 'amber', 'leather'][i], i * 10 - 8))),
  'cider-jug': jug,
  'tavern-board': snack,
  'mead-horn': horn,
  fiddle,
};
