import {
  R,
  E,
  C,
  P,
  L,
  G,
  wheel,
  repeat,
  art,
  poly,
  star,
  stud,
  nails,
  rim,
  board,
  roundWood,
  taper,
  bottle,
  dish,
  book,
  roll,
  quill,
  dice,
  leaves,
  blossom,
  flame,
} from './prop-ink.mjs';
import { tea } from './prop-furniture.mjs';

import { mug } from './prop-taproom.mjs';
import { sun } from './prop-court.mjs';

export const fruit = (x, y, r, fill = 'berry') =>
  G(
    x,
    y,
    P('M0 -7C-10 -15 -15 3 -5 9Q-2 11 0 9Q8 12 10 2Q12 -10 0 -7Z', fill, '#4e2a20', 1.3) +
      L('M-6 0Q-6 -4 -3 -5M1 -6L-1 -11', '#fff1b7bb', 1.5) +
      P('M1 -6Q2 -14 10 -11Q8 -6 1 -6Z', 'jade', '#384326', 0.9),
    0,
    r / 10,
  );
export const fish = (x, y, s = 1, angle = 0) =>
  G(
    x,
    y,
    P('M-35 0Q-17 -24 7 -12L22 -4L35 -11L31 0L35 11L21 5Q-11 24 -35 0Z', 'steel') +
      P('M-10 -13L2 -20L8 -12ZM-9 12L4 18L9 10Z', 'teal') +
      P('M-35 0Q-9 -26 21 -4Q-4 -9 -35 0Z', '#126474a6', 'none') +
      P('M-27 4Q-2 12 20 1Q-7 21 -27 4Z', '#fff2cdbc', 'none') +
      L('M-8 -8L-5 -14M-4 -9L-1 -15M18 -3L30 0M-22 8L-18 6', '#f7eaca', 1.2) +
      L('M-17 -10Q-9 0 -18 10M-5 -7Q4 -4 -3 0Q3 4 -5 8M3 -6Q11 -3 4 0Q10 3 4 6M22 -3L30 -6M22 3L30 6', '#385663', 1.5) +
      C(-24, -2, 3, 'bark') +
      C(-25, -3, 1, '#ffeecc', 'none'),
    angle,
    s,
  );
const stoneRing = () =>
  wheel(11, (i) =>
    G(0, -39, P('M-10 -4L-6 -7L7 -7L11 -3L9 4L4 7H-7L-10 4Z', i % 3 ? 'stone' : 'slate') +
      L('M-7 1L-6 -4H5M1 -6L-2 -3M5 4L7 1', '#f8eacaab', 1.4), (i % 3) * 3),
  );
const blaze = (x, y, s = 1) =>
  G(
    x,
    y,
    C(0, 0, 28, 'fire') +
      repeat(3, (i) => G(0, 4, R(-29, -5, 58, 10, 'walnut', 4) + L('M-23 -2H21', '#ed8c3c', 1.5), i * 60 + 17)) +
      wheel(8, i => L(i % 2 ? 'M-3 -23l2 -5M1 -17l1 -3' : 'M1 -24l-3 -3', '#ffbc55', 1.5), 0, 0, 12) +
      flame(-12, 3, 1) +
      flame(8, 5, 1.3) +
      flame(-2, -6, 1.34) +
      flame(-4, 12, 1.1),
    0,
    s,
  );
const fireplace = (ornate) =>
  art(
    195,
    102,
    R(4, 8, 187, 86, 'slate', 3) +
      R(11, 14, 173, 68, 'coal', 3) +
      repeat(
        7,
        (i) => R(6 + i * 26, 6, 26, 20, ornate ? 'marble' : 'stone', 3) + L(`M${10 + i * 26} 10h17`, '#f8e9be', 1.4),
      ) +
      repeat(
        2,
        (i) =>
          repeat(3, (k) => R(i ? 159 : 5, 25 + k * 22, 31, 22, ornate ? 'marble' : 'stone', 3)) +
          R(i ? 161 : 7, 28, 26, 52, ornate ? 'brass' : 'slate', 4) +
          R(i ? 165 : 11, 33, 18, 42, ornate ? 'gold' : 'stone', 2),
      ) +
      R(44, 34, 107, 48, 'bark', 4) +
      blaze(70, 54, 0.81) +
      blaze(125, 54, 0.85) +
      blaze(98, 49, 1.02) +
      R(36, 73, 123, 7, 'iron', 2) +
      repeat(8, (i) => R(42 + i * 15, 65, 6, 19, 'iron', 1)) +
      R(5, 82, 185, 13, ornate ? 'marble' : 'stone', 3) +
      L('M11 86H184', '#fcf0ce99', 1.3) +
      (ornate ? R(3, 5, 189, 17, 'walnut', 4) + R(12, 9, 171, 8, 'brass', 3) +
        L(repeat(8, i => `M${16 + 20 * i} 13q5 -6 10 0t10 0`), '#654023', 1.4) + sun(97, 14, 0.39)
        : L('M47 6L53 11L48 17M112 25L117 16L113 10L119 7M166 25L171 21L173 22L182 13', '#675847', 1.25)),
  );
const casserole = (fill, magic = false) =>
  R(3, 39, 94, 23, 'iron', 8) +
  rim(50, 50, 42, 'coal') +
  C(50, 50, 35, fill) +
  L('M25 42Q28 29 44 24M72 66Q79 60 79 48', '#fffac295', 2) +
  repeat(10, (i) =>
    C(
      29 + ((i * 13) % 43),
      32 + ((i * 29) % 39),
      2 + (i % 4),
      magic ? 'emerald' : i % 3 ? 'berry' : 'straw',
      magic ? '#c3ffc1' : '#713219',
      1,
    ),
  ) +
  (magic ? L('M42 59C31 33 68 27 67 52Q64 68 49 67Q39 65 43 50Q47 42 57 47', '#d2f3aabb', 1.7)
    : repeat(4, i => G(31 + i * 11, 57 + (i % 2) * 8, P('M-4 -2Q1 -10 6 -4Q5 3 -4 -2Z', 'jade', '#693d24', 1), i * 90))) +
  (magic
    ? star(34, 24, 7, 'linen') +
      star(62, 40, 9, 'linen') +
      C(72, 20, 6, 'emerald', '#caffd8', 1.2) +
      C(61, 10, 4, 'emerald', '#caffd8', 1.2)
    : G(61, 43, E(0, 0, 8, 11, 'oak') + R(-2, -46, 5, 41, 'pine', 2), 38));
const loaf = (x, y, s, angle) =>
  G(
    x,
    y,
    P('M-34 2Q-34 -12 -15 -13Q7 -16 26 -11Q36 -7 33 5Q29 15 0 13Q-32 15 -34 2Z', 'straw') +
      L('M-30 4Q-25 11 1 10T29 5M-26 -6L-22 -8M25 -7L28 -4', '#a0502b', 1.3) +
      L('M-27 1L-25 2M-8 -8L-5 -9M12 6H14M24 2L26 0', '#fff3c2', 1.4) +
      repeat(4, (i) => L(`M${i * 13 - 23} 6l9 -12`, '#976032', 3.3) + L(`M${i * 13 - 22} 7l9 -12`, '#ffe7aa', 1.6)),
    angle,
    s,
  );
const wedge = (x, y, s = 1, angle = 0) =>
  G(
    x,
    y,
    P('M-18 -9L21 -4L-1 16L-18 10Z', 'amber') +
      P('M-18 -9L21 -4L0 8L-18 2Z', 'straw') +
      C(-7, -3, 3, 'brass', '#aa682e', 0.7) +
      C(1, 1, 2, 'brass', '#aa682e', 0.7),
    angle,
    s,
  );
const herbs = () =>
  art(
    160,
    90,
    R(4, 8, 152, 8, 'oak', 2) +
      repeat(5, (i) =>
        G(
          29 + i * 25.5,
          22,
          P('M-2 -8H2L4 23H-4Z', 'moss') +
            leaves(0, 30, 0.75, i % 2 ? 'jade' : 'moss', 6, i * 33) +
            blossom(i % 2 ? -4 : 4, 48, 0.85, i % 2 ? 'violet' : 'straw') +
            R(-6, -3, 12, 10, 'pine', 3),
          i % 2 ? -7 : 9,
        ),
      ),
  );
const spines = ['red', 'blue', 'straw', 'moss', 'walnut', 'teal', 'velvet', 'leather', 'violet'];
function bookcase(big) {
  const count = big ? 3 : 2,
    w = count * 101 + 12;
  const rand = dice(29);
  return art(
    w,
    96,
    R(5, 4, w - 10, 87, 'walnut', 3) +
      R(9, 9, w - 18, 72, 'bark', 2) +
      repeat(count, (i) =>
        G(
          10 + i * 101,
          13,
          repeat(2, (k) =>
            repeat(8, (j) => {
              const h = 21 + rand() * 7,
                fill = spines[Math.floor(rand() * spines.length)];
              return G(
                j * 11.6,
                k * 34 + 28 - h,
                R(0, 0, 11, h, fill, 1, '#362322', 1.3) +
                  L(`M2 5h7M2 ${h - 5}h7`, '#eec477', 1.4) +
                  L('M2 2v12', '#ffecc24d', 1.1) +
                  (j % 3 === 0 ? stud(5.5, h * 0.53, 1.65) :
                    L(j % 2 ? 'M4 10H8M4 13H7' : 'M5 9L8 13L5 16L3 13Z', '#ffe8b5b3', 0.88)),
              );
            }),
          ) +
            R(-5, 29, 101, 6, 'oak', 1) +
            R(92, -5, 8, 75, 'oak', 1),
        ),
      ) +
      R(3, 4, w - 6, 9, 'oak', 2) +
      R(3, 77, w - 6, 11, 'oak', 2) +
      nails(9, 8, w - 18, 74) +
      (big ? roll(w - 60, 54, 1.6, -4) + roll(w - 58, 65, 1.3, 1) : ''),
  );
}
function prism(x, y, s, angle, fill = 'teal') {
  return G(
    x,
    y,
    P('M0 10L-12 0L-11 -33L0 -47L13 -31L11 1Z', fill) +
      P('M0 -47L-5 -30L0 10L-12 0L-11 -33Z', '#fffeff68', '#245166', 1) +
      P('M0 10L4 -28L13 -31L11 1Z', '#21194865', '#27556a', 1) +
      L('M-10 -32L4 -28L0 -44M-5 -28L-4 -9', '#f8ffed', 1.6) +
      P('M-9 -17L11 -27L11 -21L-10 -10ZM-10 -7L9 -16L-6 -5Z', '#fffef746', 'none') +
      L('M-9 -1L-3 -5L-1 -2L5 -6', '#f9fff1', 0.8),
    angle,
    s,
  );
}

export const sundries = {
  candle: () =>
    E(80, 57, 14, 16, 'none', '#4e3025', 8) +
    E(80, 57, 14, 16, 'none', '#eab952', 4) +
    rim(44, 56, 38, 'gold') +
    E(44, 57, 26, 26, 'bone') +
    P('M28 66L30 80Q34 88 38 79L38 71', 'bone', '#805a30', 1.2) +
    E(44, 53, 18, 18, 'linen') +
    L('M32 38Q21 39 22 51L25 63Q27 67 30 62M54 65Q59 64 62 56', '#fff5dd', 2.8) +
    E(44, 52, 9, 7, 'amber', '#763522', 1.3) +
    flame(44, 39, 1.95),
  lantern: () =>
    E(50, 20, 17, 15, 'none', '#b99950', 6) +
    poly(50, 56, 44, 8, 'iron', 22.5) +
    poly(50, 56, 37, 8, 'light', 22.5) +
    wheel(4, () => R(-3, -39, 6, 30, 'brass', 1), 50, 56, 45) +
    wheel(8, () => P('M-3 -24L0 -35L3 -24Z', '#fff7b1', 'none'), 50, 56, 22.5) +
    poly(50, 56, 20, 8, 'brass', 22.5) +
    wheel(8, () => L('M-2 -12L0 -17L2 -12Z', '#4b2c26', 1.25), 50, 56, 22.5) +
    stud(50, 56, 8),
  chandelier: () =>
    C(50, 50, 32, 'none', '#382322', 8) +
    C(50, 50, 32, 'none', '#c29450', 4) +
    wheel(8, () => R(-2, -38, 4, 36, 'brass', 1, '#513021', 1) + taper(0, -37, 0.56)) +
    wheel(8, () => G(0, -23, P('M-4 0L0 -8L4 0L0 5Z', 'glass', '#603220', 1)), 50, 50, 22.5) +
    C(50, 50, 13, 'gold') +
    C(50, 50, 7, 'wine') +
    star(50, 50, 5),
  brazier: () =>
    wheel(4, () => R(-7, -45, 14, 35, 'iron', 3), 50, 50, 45) +
    rim(50, 50, 41, 'iron') +
    C(50, 50, 34, 'coal') +
    blaze(50, 50, 0.99) +
    wheel(8, () => stud(0, -37, 2.1)),
  candles: () => art(130, 92, taper(34, 56, 1.96) + taper(72, 37, 1.88) + taper(95, 65, 1.39) + taper(59, 68, 1.07)),
  'floor-lamp': () =>
    rim(50, 50, 44, 'brass') +
    C(50, 50, 38, 'light') +
    wheel(16, () => P('M-3 -12L0 -37L3 -12Z', '#ae64244d', 'none') +
      P('M-4 -32L0 -36L4 -32L0 -29Z', 'terra', '#772a22', 0.7)) +
    C(50, 50, 16, 'gold') +
    C(50, 50, 11, 'light') +
    stud(50, 50, 5),
  candelabra: () =>
    art(
      162,
      81,
      E(81, 50, 29, 23, 'gold') +
        P('M24 28Q24 59 82 44Q133 58 138 28L143 36Q130 70 81 57Q31 70 19 36Z', 'brass') +
        taper(24, 36, 1.31) +
        taper(138, 36, 1.31) +
        taper(81, 38, 1.62),
    ),
  campfire: () => stoneRing() + blaze(50, 50, 1.1),
  hearth: () => fireplace(false),
  fireplace: () => fireplace(true),
  stove: () =>
    art(
      140,
      106,
      R(5, 5, 130, 96, 'iron', 7) +
        R(11, 11, 118, 75, 'coal', 4) +
        repeat(
          2,
          (i) =>
            rim(i ? 98 : 43, 48, i ? 23 : 29, 'iron') +
            C(i ? 98 : 43, 48, i ? 13 : 18, 'coal') +
            wheel(6, () => L(`M0 -9V-${i ? 16 : 21}`, '#8a939a', 2.7), i ? 98 : 43, 48) +
            C(i ? 98 : 43, 48, 7, 'iron'),
        ) +
        R(13, 89, 114, 10, 'brass', 2) +
        repeat(4, (i) => stud(25 + i * 29, 94, 4)),
    ),
  oven: () =>
    rim(50, 49, 45, 'terra') +
    wheel(13, () => P('M-9 -42L9 -42L6 -28H-6Z', 'terra', '#6e3327', 1.3), 50, 49) +
    C(50, 49, 28, 'coal') +
    blaze(50, 46, 0.78) +
    R(14, 69, 72, 25, 'stone', 4) +
    loaf(48, 79, 0.78, -3),
  'kitchen-counter': () =>
    art(
      230,
      100,
      board(4, 4, 222, 92) +
        G(
          111,
          47,
          R(-47, -27, 94, 54, 'pine', 7) +
            R(-42, -22, 84, 44, 'none', 5, '#8e542c', 1.3) +
            loaf(5, 7, 0.95, -6) +
            wedge(-20, -10, 0.74),
          -6,
        ) +
        bottle(27, 30, 1.18) +
        bottle(41, 58, 1.17, 'wine') +
        dish(188, 45, 29) +
        repeat(5, (i) => fruit(176 + ((i * 17) % 27), 33 + ((i * 7) % 25), 8, i % 2 ? 'berry' : 'leaf')),
    ),
  sink: () =>
    art(
      188,
      108,
      board(4, 5, 180, 98) +
        R(13, 12, 96, 76, 'stone', 9) +
        R(20, 19, 82, 62, 'water', 12) +
        L('M28 55V35Q28 26 39 26H84M59 73H91', '#daead7', 2) +
        R(54, 6, 13, 33, 'brass', 5) +
        stud(60, 37, 5) +
        repeat(6, (i) => R(117, 16 + i * 11, 55, 7, 'steel', 3)),
    ),
  pantry: () =>
    art(
      225,
      100,
      board(4, 4, 217, 92) +
        R(9, 9, 207, 75, 'bark') +
        repeat(12, (i) =>
          G(
            28 + (i % 6) * 34,
            i < 6 ? 28 : 65,
            C(0, 0, 15, ['terra', 'jade', 'glass', 'straw'][i % 4]) +
              C(0, 0, 11, 'linen') +
              L('M-8 -3H9M-8 1H9', '#bc9567', 1.4) +
              R(-10, -2, 20, 4, i % 2 ? 'velvet' : 'teal', 1, '#4c362c', 0.85) + stud(0, 0, 2.4),
          ),
        ) +
        R(7, 44, 211, 7, 'oak', 1) +
        nails(11, 11, 204, 71),
    ),
  pot: () => casserole('amber'),
  pan: () =>
    art(
      146,
      100,
      G(
        47,
        52,
        R(22, -6, 76, 12, 'iron', 6) +
          C(88, 0, 3, 'bark') +
          rim(0, 0, 43, 'iron') +
          C(0, 0, 37, 'coal') +
          P('M-28 1Q-32 -19 -18 -21Q-13 -32 6 -23Q23 -29 25 -11Q33 1 17 10Q11 25 -9 19Q-28 21 -28 1Z', 'porcelain') +
          C(-3, -2, 13, 'amber', '#aa5625', 1.3) +
          L('M-17 8L-19 10M13 1L17 -2M17 7L19 6M-14 -14L-15 -16M10 -15L13 -12', '#77833b', 2.1),
        -10,
      ),
    ),
  'dish-rack': () =>
    art(
      145,
      100,
      board(5, 7, 135, 86) +
        repeat(
          7,
          (i) =>
            E(28 + i * 15, 47, 13, 31, 'porcelain', '#456365', 1.6) + E(28 + i * 15, 47, 8, 26, 'none', '#c1925f', 1.1),
        ) +
        R(12, 69, 121, 7, 'oak', 2) +
        repeat(7, i => stud(25 + i * 15, 72.5, 2.3)),
    ),
  plate: () =>
    dish(50, 50, 34) +
    C(50, 50, 18, 'none', '#738a8a', 1.4) +
    wheel(6, () => P('M0 -2Q-7 -8 0 -15Q7 -8 0 -2Z', 'teal', '#323a44', 0.8)) + stud(50, 50, 3.5) +
    L('M9 33V86M90 33V86', '#2c2230', 6) +
    L('M9 33V86M90 33V86', '#d4d4bc', 3) +
    E(90, 25, 6, 12, 'steel') +
    P('M3 32V15H6V29H9V15H11V29H14V15H16V32L10 38Z', 'steel', '#4a3830', 1),
  feast: () =>
    art(
      160,
      100,
      E(80, 50, 76, 45, 'porcelain') +
        E(80, 50, 68, 38, 'teal') +
        repeat(5, (i) => leaves(34 + i * 22, 52, 0.83, 'jade', 6, i * 19)) +
        G(
          79,
          48,
          E(0, 0, 39, 28, 'leather') +
            E(-8, -9, 24, 12, 'oak', '#8a4929', 1.4) +
            L('M-18 -13L-11 -4 M-6 -13L0 -4 M6 -12L12 -4', '#92512a', 2) +
            repeat(2, (i) =>
              G(
                21,
                i ? 14 : -14,
                R(7, -4, 27, 8, 'bone', 3) + C(35, -3, 5, 'bone') + C(35, 3, 5, 'bone') + E(4, 0, 18, 11, 'leather'),
                i ? 26 : -26,
              ),
            ),
          -8,
        ) +
        fruit(33, 36, 8) +
        fruit(50, 74, 7) +
        fruit(115, 24, 7),
    ),
  bread: () =>
    art(
      142,
      100,
      G(69, 49, roundWood(0, 0, 45), 0, 1.35, 1) +
        loaf(64, 39, 1.5, -11) +
        wedge(90, 66, 1.36, -12) +
        repeat(4, (i) => C(40 + i * 7, 62 + ((i * 7) % 13), 6, 'plum', '#543246', 1.2)),
    ),
  fruit: () =>
    dish(50, 50, 45, 'brass') +
    leaves(50, 50, 1.38) +
    repeat(9, (i) => fruit(29 + ((i * 19) % 46), 29 + ((i * 11) % 45), 12, ['leaf', 'amber', 'berry'][i % 3])) +
    repeat(6, (i) => C(30 + ((i * 7) % 22), 55 + ((i * 8) % 19), 5, 'plum', '#512c44', 1)),
  bottles: () =>
    art(
      130,
      100,
      bottle(35, 42, 2.35) +
        bottle(79, 31, 1.78, 'wine', 13) +
        bottle(95, 69, 1.76, 'blue') +
        bottle(56, 73, 1.59, 'emerald'),
    ),
  tankard: () => mug(43, 48, 0.96, 'amber', -9),
  goblet: () =>
    rim(50, 50, 45, 'gold') +
    C(50, 50, 35, 'wine') +
    L('M24 44Q28 27 43 25M32 63Q41 71 49 67', '#f59c89', 2.2) +
    wheel(6, () => poly(0, -40, 3.8, 4, 'plum', 0, '#633520', 0.9) +
      L('M6 -39Q11 -34 16 -37', '#793d20', 1.3)) +
    L('M30 50Q33 40 37 39M74 52Q72 64 59 70', '#eb5776', 1.5),
  keg: () =>
    art(
      136,
      102,
      R(6, 14, 124, 80, 'walnut', 24) +
        repeat(5, (i) => R(12, 16 + i * 14, 112, 14, 'oak', 6, '#6e3c27', 1.5)) +
        repeat(2, (i) => R(i ? 95 : 25, 9, 13, 85, 'iron', 4) + stud(i ? 102 : 32, 25, 3) + stud(i ? 102 : 32, 78, 3)) +
        L(repeat(5, i => `M14 ${20 + i * 14}h9M40 ${24 + i * 14}q10 -4 23 -2t28 0M111 ${19 + i * 14}l9 1`), '#572d2380', 1.15) +
        C(68, 52, 14, 'brass') +
        R(63, 40, 10, 34, 'gold', 4) +
        R(55, 35, 26, 10, 'walnut', 5) +
        C(68, 74, 6, 'bark'),
    ),
  pie: () =>
    dish(50, 50, 47) +
    C(50, 50, 40, 'straw') +
    C(50, 50, 33, 'wine') +
    repeat(2, (j) =>
      G(
        50,
        50,
        repeat(5, (i) =>
          R(-26 + i * 12, -[21, 29, 32, 29, 21][i], 5, 2 * [21, 29, 32, 29, 21][i], 'straw', 2, '#95472c', 0.9),
        ),
        j * 90 + 45,
      ),
    ) +
    wheel(24, () => E(0, -36, 3.8, 4.5, 'straw', '#9e5e37', 0.9)),
  fish: () =>
    art(
      168,
      100,
      E(84, 50, 79, 44, 'porcelain') +
        E(84, 50, 71, 37, 'teal') +
        leaves(55, 50, 1.06) +
        leaves(104, 50, 1) +
        fish(84, 50, 1.78, 3) +
        C(116, 28, 10, 'straw') +
        C(118, 30, 8, 'amber'),
    ),
  teapot: () => art(100, 80, G(50, 40, tea(), 0, 1.06)),
  cheese: () =>
    P('M53 51L93 36A45 45 0 1 0 76 86Z', 'amber') +
    P('M53 51L92 33A43 39 0 1 0 74 81Z', 'straw') +
    C(36, 26, 7, 'brass') +
    C(25, 60, 5, 'brass') +
    C(54, 76, 4, 'brass') +
    C(64, 22, 4, 'brass') +
    L('M12 57L13 48M17 35Q26 10 58 16M28 66L33 71M49 32L54 33M56 18H59', '#fff3c0', 1.9) +
    wedge(77, 59, 0.96, -158),
  bookcase: () => bookcase(false),
  bookshelf: () => bookcase(true),
  'writing-desk': () =>
    art(
      182,
      100,
      board(4, 4, 174, 92) +
        G(
          90,
          46,
          R(-55, -31, 110, 62, 'paper', 3) +
            R(-51, -27, 102, 54, 'none', 0, '#a97b40', 1.3) +
            P('M-45 -19L-29 -14L-9 -24L5 -12L2 -2L19 9L-4 21L-24 13L-41 19L-33 0Z', 'moss', '#644c32', 1.2) +
            L('M-18 -21Q-24 -11 -14 -5T-9 19', '#5a9c9b', 2) +
            L('M-35 -3L-29 -11L-22 -2M-26 -13L-23 -17L-19 -12M-4 13L1 5L6 11', '#e9d39a', 1.5) +
            star(32, -9, 12, 'brass', 8) +
            L('M5 19H42M10 15H35', '#a0794c', 1),
          -5,
        ) +
        roll(26, 41, 0.93, 100) +
        quill(149, 51, 0.88) +
        taper(154, 21, 0.78),
    ),
  lectern: () =>
    R(19, 5, 62, 90, 'walnut', 5) +
    board(5, 10, 90, 77) +
    book(50, 45, 0.96) +
    R(8, 73, 84, 9, 'oak', 2) +
    nails(14, 20, 72, 57),
  book: () => art(90, 65, book(45, 30, 1.08)),
  'book-stack': () =>
    art(
      90,
      100,
      repeat(3, (i) =>
        G(
          42 + i * 3,
          50 - 4 * i,
          R(-31, -36, 62, 76, ['velvet', 'teal', 'leather'][i], 4) +
            R(-27, -32, 54, 68, 'none', 2, '#ebb96d', 1.5) +
            R(-30, -36, 8, 76, 'walnut', 2) +
            star(4, 0, 17, 'gold', 8) +
            C(4, 0, 6, 'wine') +
            nails(-18, -28, 40, 56),
          i * 13 - 15,
        ),
      ),
    ),
  scroll: () =>
    art(
      120,
      100,
      G(
        60,
        50,
        R(-46, -36, 92, 72, 'paper', 3) +
          repeat(6, (i) => L(`M-31 ${-21 + i * 7}q14 -2 ${[54, 62, 50, 56, 42, 29][i]} 0`, '#a1693e', 1.8)) +
          repeat(2, (i) => R(-52, i ? 29 : -41, 104, 13, 'linen', 5) + E(-50, i ? 35 : -35, 4, 6, 'oak')) +
          P('M20 20L13 34L22 31L29 37L29 20Z', 'velvet') +
          C(23, 18, 11, 'red') +
          star(23, 18, 7) + R(-36, -25, 16, 16, 'velvet', 2) +
          star(-28, -17, 6, 'gold', 6) + L('M-15 -24H4M-30 20Q-11 13 -15 20T6 19', '#733620', 1.4),
        -4,
      ),
    ),
  quill: () => quill(49, 60, 1.46),
  globe: () =>
    C(50, 50, 47, 'gold') +
    C(50, 50, 40, 'water') +
    P(
      'M15 42L24 25L40 17L46 27L39 35L46 44L33 47L26 40L28 55L39 59L51 58L43 71L33 79L29 64Z M61 23L73 26L84 42L73 48L64 42L55 52L50 40L57 34Z M62 63L75 58L81 69L69 76L59 71Z',
      'moss',
      '#554732',
      1.3,
    ) +
    G(
      50,
      50,
      L('M0 -41Q-22 0 0 41M0 -41Q22 0 0 41M-39 0H39M-34 -21H34M-34 21H34', '#f6e1ab99', 1.3) +
        R(-3, -47, 6, 94, 'brass', 3),
      -25,
    ),
  easel: () =>
    art(
      150,
      100,
      P('M11 90L68 6H84L139 90H125L77 19L24 90Z', 'oak') +
        R(20, 15, 110, 66, 'walnut', 2) +
        R(26, 20, 98, 55, 'glass') +
        C(95, 35, 10, 'light', 'none') +
        P('M26 61L57 31L74 49L84 40L124 66V75H26Z', 'slate') +
        P('M38 49L57 31L70 45L61 42L59 46L55 41ZM76 48L84 40L93 47L86 46L82 49Z', 'porcelain', 'none') +
        P('M26 65Q49 50 84 61L124 56V76H26Z', 'jade') +
        P('M85 62Q61 64 79 67Q99 70 79 75H60Q86 71 70 68Q60 64 85 62Z', 'glass', 'none') +
        L('M34 69L38 53L41 69M98 64L104 49L109 64', '#204a38', 3) +
        R(10, 76, 130, 10, 'oak', 2),
    ),
  cauldron: () => casserole('jade', true),
  'magic-circle': () =>
    C(50, 50, 47, '#47395b6e', '#e3c385', 1.1) +
    C(50, 50, 42, 'none', '#b39cc8', 1) +
    poly(50, 50, 35, 3, 'none', 0, '#fae09c', 1.2) +
    poly(50, 50, 35, 3, 'none', 180, '#fae09c', 1.2) +
    wheel(6, () => C(0, -35, 5, 'violet', '#ffe29b', 1.1) + star(0, -35, 4)) +
    wheel(24, i => L(i % 3 ? 'M-2 -44L0 -46L2 -44L0 -43Z' : 'M-2 -46L0 -44L2 -46M0 -45V-42', '#fbd89c', 1)) +
    wheel(6, () => L('M-3 -26Q0 -30 3 -26L0 -23Z', '#f5cb91', 1.2), 50, 50, 30) +
    C(50, 50, 16, 'none', '#d2aadd', 1.2) +
    star(50, 50, 13, 'gold', 6),
  orb: () =>
    wheel(3, () => poly(0, -36, 10, 4, 'gold')) +
    rim(50, 50, 41, 'brass') +
    C(50, 50, 36, 'crystal') +
    L('M24 42Q26 29 43 24', '#fffce5', 3) +
    L('M25 51Q41 41 57 58T77 50M34 64Q51 76 57 65M44 49L52 38L62 43L68 38', '#acfafa', 1.2) +
    star(43, 38, 10, 'linen') +
    star(63, 58, 6, 'linen'),
  alchemy: () =>
    art(
      184,
      100,
      board(4, 4, 176, 92) +
        R(48, 18, 81, 56, 'teal', 4) +
        C(78, 48, 26, 'brass') +
        C(78, 48, 21, 'glass') +
        C(78, 48, 16, 'emerald') +
        L('M78 48Q106 4 128 35T153 44', '#f6d487', 5) +
        bottle(148, 52, 1.38, 'plum') +
        bottle(29, 31, 1.16, 'wine') +
        bottle(30, 61, 0.96, 'crystal') +
        roll(111, 65, 0.8, -18) +
        taper(157, 24, 0.76),
    ),
  potions: () =>
    art(
      140,
      100,
      G(
        45,
        58,
        P('M-7 -29H9V-17Q41 26 14 29H-13Q-40 27 -7 -17Z', 'emerald') +
          P('M-21 6Q-10 -2 0 4T22 4Q37 27 14 29H-13Q-28 25 -21 6Z', '#153c4c6c', 'none') +
          R(-11, -37, 22, 10, 'pine', 2) + L('M-9 -21H9M-8 -17H8', '#ffce80', 1.8) +
          C(6, 12, 4, 'glass', '#d4ffc8', 1) +
          L('M-14 8l7 -16', '#c0f7df', 3),
        -13,
      ) +
        G(
          95,
          41,
          R(-8, -29, 16, 24, 'glass', 2) +
            C(0, 5, 26, 'plum') +
            L('M-17 1Q-14 -7 -7 -10', '#fffde3', 3) +
            R(-10, -34, 20, 10, 'oak', 2) + star(8, 10, 9, 'pearl') + star(0, -3, 4, 'pearl'),
          17,
        ) +
        bottle(80, 76, 1.25, 'crystal'),
    ),
  crystals: () =>
    G(
      50,
      64,
      E(0, 12, 38, 17, 'slate') +
        prism(-12, 0, 0.98, -38, 'violet') +
        prism(13, 3, 1.11, 36, 'blue') +
        prism(0, 1, 1.32, -3, 'silk') +
        prism(-13, 15, 0.68, -54, 'blue') +
        prism(12, 15, 0.59, 46, 'teal') +
        star(3, -39, 8, 'linen'),
    ),
  portal: () =>
    rim(50, 50, 46, 'slate') +
    wheel(12, () => poly(0, -41, 5, 4, 'crystal', 0, '#dbe8cd', 0.8)) +
    C(50, 50, 35, 'pool') +
    wheel(5, () => P('M0 0Q-28 -8 -9 -31Q-18 -13 0 0Z', 'silk', '#aef3e7', 1.1) +
      L('M-16 -23Q-23 -8 -10 0M-21 -20L-23 -17', '#7dadff', 1.1)) +
    C(50, 50, 10, 'crystal') +
    star(50, 50, 13, 'linen'),
  astrolabe: () =>
    rim(50, 50, 45, 'gold') +
    C(50, 50, 39, 'blue') +
    wheel(24, i => L(i % 3 ? 'M0 -38V-34' : 'M-2 -38L0 -31L2 -38', '#fae999', 1.1)) +
    repeat(3, (i) => G(50, 50, E(0, 0, 38, 14, 'none', '#f8ce75', 2.3), i * 60 + 30)) +
    star(50, 50, 20, 'gold', 8) +
    C(50, 50, 8, 'amber'),
  telescope: () =>
    wheel(3, () => R(-4, -40, 8, 42, 'oak', 2) + C(0, -38, 6, 'brass'), 50, 50, 15) +
    C(50, 50, 16, 'iron') +
    G(
      50,
      50,
      R(-8, -8, 16, 55, 'brass', 2) +
        R(-12, -37, 24, 52, 'gold', 3) +
        R(-15, -46, 30, 12, 'brass', 2) +
        R(-14, 7, 28, 9, 'brass', 2) +
        R(-10, 36, 20, 8, 'iron', 2) +
        L('M-7 -28V-3', '#fffacb', 2) +
        L(repeat(6, i => `M6 ${-25 + 5 * i}h4`), '#422d1f', 1.1) +
        R(-14, -25, 28, 4, 'walnut', 1) + R(-14, 0, 28, 4, 'walnut', 1) + star(0, -10, 7),
      40,
    ),
  herbs,
};
