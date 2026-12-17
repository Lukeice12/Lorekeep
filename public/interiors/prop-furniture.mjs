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
  planks,
  board,
  roundWood,
  cushion,
  cloth,
  pillow,
  taper,
  bottle,
  dish,
  book,
  roll,
  quill,
  dice,
} from './prop-ink.mjs';

import { court, throne, sun, hart } from './prop-court.mjs';
import { taproom, barTop } from './prop-taproom.mjs';
import { workshopArt } from './prop-workshop.mjs';

const carving = (x, y, scale = 1, angle = 0) => G(x, y,
  L('M-28 0Q-25 -9 -17 -4C-10 4 -14 7 -20 3C-24 -1 -14 -3 -9 0L0 6L9 0C14 -3 24 -1 20 3C14 7 10 4 17 -4Q25 -9 28 0M-8 -3L0 -6L8 -3', '#532922', 2.8) +
  L('M-28 -1Q-25 -10 -17 -5M-19 2Q-22 -3 -9 -1L0 5L9 -1Q22 -3 19 2M17 -5Q25 -10 28 -1', '#ecb566', 1.4) +
  poly(0, -1, 4, 4, 'gold', 0, '#48251d', 1), angle, scale);

function bed(width, royal = false) {
  const x = width / 2,
    wide = width > 110;
  const quilt = royal ? 'velvet' : wide ? 'teal' : 'blue';
  const rails = repeat(
    2,
    (i) => R(6, i ? 151 : 4, width - 12, 13, 'walnut', 4) + R(11, i ? 154 : 7, width - 22, 5, 'oak', 2),
  );
  const posts = repeat(4, (i) => {
    const a = i % 2 ? width - 9 : 9,
      b = i < 2 ? 11 : 157;
    return R(a - 6, b - 7, 12, 14, 'walnut', 2) + stud(a, b, royal ? 7 : 4);
  });
  const drapes = repeat(2, (i) =>
    G(
      i ? width : 0,
      0,
      P('M10 8H47Q43 30 16 73Q25 123 34 155L8 156Q3 117 11 72Q0 37 10 8Z', 'velvet') +
        L('M14 13Q7 39 14 67M34 14L16 64M16 82L25 148M12 80L12 150', '#e2996b', 2) +
        R(7, 70, 14, 9, 'gold', 2),
      0,
      i ? -1 : 1,
      1,
    ),
  );
  return art(
    width,
    168,
    R(5, 6, width - 10, 155, 'bark', 6) +
      R(11, 14, width - 22, 141, 'linen', 8) +
      rails +
      (wide
        ? pillow(x * 0.59, 34, x * 0.76, 31, -4) + pillow(x * 1.41, 34, x * 0.76, 31, 5)
        : pillow(x, 34, 65, 33, -4)) +
      R(10, 55, width - 20, 96, quilt, 6) +
      R(15, 59, width - 30, 87, 'none', 3, '#f1ce86', 1.4) +
      repeat(wide ? 5 : 3, (i) =>
        repeat(3, (j) =>
          G(
            10 + ((width - 20) * (i + 0.5)) / (wide ? 5 : 3),
            84 + j * 24,
            poly(0, 0, 11, 4, (i + j) % 2 ? '#f5ecb017' : '#26152f30', 0, '#ffecb885', 1) +
              (royal ? star(0, 0, 7.5, 'gold', 6) :
                L('M-6 0Q-4 -5 0 0Q4 5 6 0Q4 -5 0 0Q-4 5 -6 0M0 -7V7', '#ffedb5c9', 1.1)),
          ),
        ),
      ) +
      P(`M10 53Q${x} 60 ${width - 10} 51V68Q${x} 74 10 68Z`, wide ? 'silk' : 'linen') +
      L(`M14 64Q${x} 69 ${width - 13} 63`, '#f6d79d', 1.7) +
      L(`M12 139H${width - 12}M12 143H${width - 12}`, '#f3c679', 1.6) +
      carving(x, 157, 0.81) + (royal ? drapes : '') +
      posts,
  );
}
function lounge(count, fill) {
  const w = 74 * count + 46;
  return art(
    w,
    121,
    R(7, 13, w - 14, 101, 'bark', 14) +
      R(4, 4, w - 8, 43, fill, 16) +
      R(10, 9, w - 20, 29, 'none', 12, '#efba78', 1.5) +
      repeat(count, i => carving(60 + 74 * i, 23, 0.88)) +
      repeat(count + 1, (i) => stud(23 + i * 74, 24, 2.9)) +
      repeat(count, (i) => cushion(23 + i * 74, 38, 74, 71, fill)) +
      repeat(2, (i) => cushion(i ? w - 27 : 4, 24, 23, 82, fill, false) + stud(i ? w - 15 : 15, 94, 4)),
  );
}
function chest(metal = false) {
  return art(
    150,
    100,
    R(5, 8, 140, 88, 'walnut', 11, undefined, 3) +
      (metal ? R(6, 5, 138, 84, 'iron', 10) : planks(6, 6, 138, 81, 4, 'pine')) +
      repeat(2, (i) =>
        G(
          i ? 114 : 18,
          0,
          R(0, 4, 17, 89, metal ? 'brass' : 'iron', 3) +
            L('M4 8V85', '#fff3bf99', 1.6) +
            repeat(4, (j) => stud(8, 13 + j * 23, 2.7)),
        ),
      ) +
      R(5, 60, 140, 7, 'bark', 1) +
      repeat(2, i => G(i ? 144 : 6, 11,
        P('M0 0H31V5L15 10L0 27Z', metal ? 'steel' : 'brass') +
        L('M4 3H21L9 9L4 18Z', '#fff1b1', 1.2), 0, i ? -1 : 1, 1)) +
      R(60, 49, 30, 31, 'gold', 5) +
      R(64, 53, 22, 22, 'brass', 3) +
      C(75, 62, 4, 'coal') +
      P('M75 61l-3 10h6Z', '#322422', 'none') +
      (metal ? sun(75, 29, 0.6) : carving(75, 33, 1.02)),
  );
}
function doorPanels(n) {
  return art(
    192,
    96,
    R(5, 6, 182, 85, 'bark', 5) +
      planks(4, 4, 184, 80, 5, 'walnut') +
      repeat(n, (i) => {
        const w = 174 / n,
          x = 9 + w * i;
        return (
          R(x, 10, w - 2, 66, 'oak', 3) +
          R(x + 5, 16, w - 12, 53, 'walnut', 3) +
          R(x + 9, 20, w - 20, 45, 'oak', 3) +
          P(`M${x + 14} 59V36Q${x + w / 2} 7 ${x + w - 16} 36V59Z`, 'walnut', '#e3b362', 1.5) +
          carving(x + w * 0.5, 44, 0.91) +
          stud(x + w * 0.5, 69, 4)
        );
      }) +
      nails(8, 8, 176, 72),
  );
}
function barrel() {
  return (
    rim(50, 50, 46, 'iron') +
    roundWood(50, 50, 39, 5) +
    wheel(10, () => stud(0, -42, 2), 50, 50, 0) +
    C(65, 32, 5, 'bark') +
    C(65, 32, 3, 'pine', '#402218', 1) +
    G(47, 55, L('M-12 -4Q-9 -13 0 -12Q10 -12 12 -4M-11 5Q-4 16 11 5M-7 -4L0 4L6 -4M0 4V8', '#563022ba', 2.2), -15)
  );
}
function carpet(w, h, fill) {
  const rand = dice();
  return art(
    w,
    h,
    repeat(2, (i) =>
      repeat(30, (k) =>
        L(
          `M${i ? w - 8 : 8} ${5 + (k * (h - 10)) / 29}l${(4 + rand() * 2) * (i ? 1 : -1)} ${rand() * 2 - 1}`,
          '#e0c58b',
          1.7,
        ),
      ),
    ) +
      R(7, 3, w - 14, h - 6, fill, 2) +
      R(10, 6, w - 20, h - 12, 'none', 0, '#efc176', 1.6) +
      R(21, 17, w - 42, h - 34, 'none', 0, '#e8c180', 2) +
      repeat(2, (i) =>
        repeat(14, (j) =>
          poly(17 + (j * (w - 34)) / 13, i ? h - 11 : 11, 3.8, 4, j % 2 ? 'linen' : 'gold', 0, '#723b2a', 0.6),
        ),
      ) +
      repeat(2, (i) =>
        repeat(8, (j) => poly(i ? w - 15 : 15, 20 + (j * (h - 40)) / 7, 3.5, 4, 'linen', 0, '#723b2a', 0.6)),
      ) +
      repeat(4, (i) =>
        G(
          i % 2 ? w - 24 : 24,
          i < 2 ? 20 : h - 20,
          P('M0 0H41L32 8H23V15H16V23H8L0 33Z', 'teal', '#fbd389', 1.1) + star(10, 9, 7) +
            L('M6 38Q16 35 18 27Q20 11 34 16Q40 18 36 23Q29 28 30 18M23 32L28 25', '#ffc87d', 1.5),
          0,
          i % 2 ? -1 : 1,
          i < 2 ? 1 : -1,
        ),
      ) +
      G(
        w / 2,
        h / 2,
        poly(0, 0, 51, 16, 'teal', 0, '#f2cd88', 2, 33) +
          poly(0, 0, 41, 16, 'velvet', 0, '#f8dc94', 1.2, 25) +
          star(0, 0, 29, 'gold', 8) +
          poly(0, 0, 14, 8, 'teal', 0, '#ffda80', 1.3) +
          star(0, 0, 10),
        0,
        1.35,
        1,
      ) +
      repeat(2, (i) => sun(i ? w - 46 : 46, h / 2, 0.52)),
  );
}
const floralRug = () =>
  rim(50, 50, 47, 'teal') +
  wheel(28, () => poly(0, -41, 3, 4, 'gold', 0, '#422a2c', 0.6)) +
  C(50, 50, 36, 'velvet', '#f3c87a', 1.5) +
  wheel(
    12,
    () => P('M0 -3Q-12 -11 0 -33Q12 -11 0 -3Z', 'teal', '#edc783', 1.1) +
      L('M0 -27L0 -12M-2 -18L0 -15L2 -18M6 -26L8 -31', '#ffedbd', 0.85) +
      poly(0, -22, 4, 4, 'gold', 0, 'none'),
  ) +
  star(50, 50, 17, 'gold', 8) +
  C(50, 50, 7, 'wine', '#f8d796', 1.4) +
  star(50, 50, 4);
function tea() {
  return (
    E(0, 0, 44, 33, 'brass') +
    E(0, 0, 39, 28, 'teal') + E(0, 0, 36, 25, 'none', '#f2ce90', 1.2) +
    dish(-23, 6, 12) +
    C(-23, 6, 8, 'walnut') +
    dish(22, -6, 12) +
    C(22, -6, 8, 'walnut') +
    E(-8, -8, 7, 9, 'none', '#ead4a6', 4) +
    P('M3 9L17 19L19 15L12 3Z', 'porcelain') +
    dish(0, 0, 14) +
    C(0, 0, 8, 'porcelain') +
    wheel(6, () => P('M-1 -5L0 -9L1 -5Z', '#24617a', 'none'), 0, 0) +
    stud(0, 0, 3)
  );
}

export const furniture = {
  ...workshopArt,
  ...court,
  ...taproom,
  table: () => art(188, 100, board(4, 4, 180, 92, 5) +
    repeat(2, i => G(i ? 171 : 17, 47, R(-4, -35, 8, 70, 'walnut', 1) +
      L('M-2 -28V25', '#de9e5e', 1.3) + stud(0, -27) + stud(0, 27)))),
  'round-table': () => roundWood(),
  'long-table': () =>
    art(
      290,
      100,
      board(4, 4, 282, 92, 5) +
        cloth(6, 29, 278, 37, 'velvet') +
        repeat(7, (i) => i % 2 ? carving(31 + i * 38, 47, 0.73) : sun(31 + i * 38, 47, 0.34)) +
        repeat(2, (i) => taper(i ? 246 : 44, 46, 0.95)),
    ),
  bar: barTop,
  desk: () =>
    art(
      180,
      100,
      board(4, 4, 172, 92, 4) +
        R(36, 21, 105, 58, 'teal', 4) +
        R(40, 25, 97, 50, 'none', 3, '#facd7d', 1.4) +
        book(87, 48, 0.84, -4) +
        quill(142, 49, 0.92) +
        roll(28, 53, 0.81, 88) +
        taper(23, 20, 0.78),
    ),
  'side-table': () =>
    rim(50, 50, 45, 'brass') +
    C(50, 50, 38, 'marble') +
    L('M21 25L40 38 44 49 69 60 78 73M44 49L51 58 54 68 64 79M26 78L33 71 34 67M38 37L43 31L46 32L58 21M53 68L45 66L41 58L36 56M64 57L66 48L78 45', '#849093', 1.2) +
    wheel(8, () => P('M-10 -32L0 -34L10 -32L0 -29Z', 'teal', '#9d6d3e', 0.85)) +
    wheel(8, () => stud(0, -41, 2)),
  'tea-table': () =>
    art(
      160,
      100,
      E(80, 51, 76, 45, 'walnut') +
        E(80, 47, 72, 42, 'oak') +
        E(80, 47, 68, 38, 'none', '#f8d198', 1.6) +
        G(80, 46, tea(), -5, 1.08),
    ),
  'card-table': () =>
    poly(50, 50, 49, 8, 'walnut', 22.5) +
    poly(50, 50, 43, 8, 'teal', 22.5) +
    poly(50, 50, 38, 8, 'none', 22.5, '#e9c482', 1.2) +
    wheel(4, () => G(0, -26, R(-5, -8, 10, 16, 'linen', 1) + star(0, 0, 4, 'red'), 12) + stud(14, -21, 3)) +
    wheel(8, () => stud(0, -42, 1.9)) +
    C(50, 50, 7, 'wine') +
    stud(45, 54, 4),
  'picnic-table': () =>
    art(
      170,
      130,
      repeat(2, (i) => R(i ? 128 : 26, 8, 14, 114, 'walnut', 2)) +
        board(5, 30, 160, 70) +
        planks(7, 5, 156, 18, 1) +
        planks(7, 107, 156, 18, 1) +
        nails(33, 14, 102, 102),
    ),
  chair: () =>
    R(13, 15, 74, 77, 'bark', 7) +
    planks(16, 18, 68, 69, 4, 'pine') +
    P('M8 9Q50 2 92 9L88 26Q50 18 12 26Z', 'walnut') +
    L('M14 13Q50 7 86 13', '#e0a260', 2) + carving(50, 14, 0.71) +
    nails(18, 16, 64, 66, 3.5),
  stool: () =>
    wheel(4, () => C(0, -40, 8, 'walnut'), 50, 50, 45) +
    roundWood(50, 50, 41, 4) +
    wheel(4, () => stud(0, -30, 3), 50, 50, 45),
  bench: () =>
    art(
      238,
      80,
      repeat(2, (i) => R(i ? 194 : 21, 4, 21, 72, 'walnut', 4)) + board(4, 9, 230, 62, 2) + nails(31, 24, 174, 27, 3),
    ),
  sofa: () => lounge(3, 'teal'),
  armchair: () => lounge(1, 'leather'),
  throne,
  pew: () =>
    art(
      290,
      90,
      planks(8, 18, 274, 60, 3) +
        R(5, 6, 280, 25, 'walnut', 5) +
        L('M11 12H279M11 22H279', '#e4a762', 1.7) + repeat(4, i => carving(58 + 58 * i, 17, 0.8)) +
        repeat(2, (i) => R(i ? 264 : 5, 6, 21, 78, 'walnut', 7) + stud(i ? 275 : 15, 72, 5)) +
        repeat(4, (i) => cushion(31 + 58 * i, 35, 55, 40, 'velvet', false)),
    ),
  cushion: () =>
    G(
      50,
      50,
      cushion(-40, -39, 80, 82, 'violet') + star(0, 0, 16) + C(0, 0, 5, 'wine') + nails(-34, -34, 68, 68, 5),
      10,
    ),
  chaise: () =>
    art(
      200,
      100,
      R(7, 9, 185, 81, 'walnut', 14) +
        cushion(12, 12, 176, 75, 'velvet') +
        R(6, 6, 44, 82, 'red', 13) +
        R(12, 12, 31, 70, 'none', 8, '#f9d687', 2) +
        pillow(59, 48, 57, 38, 75) +
        repeat(3, (i) => stud(102 + i * 31, 47, 3)),
    ),
  'high-chair': () =>
    R(11, 13, 78, 79, 'walnut', 9) +
    cushion(17, 21, 66, 67, 'moss') +
    P('M6 22L10 8Q27 12 50 3Q69 11 90 8L94 22Q50 15 6 22Z', 'walnut') +
    star(50, 13, 8) +
    nails(14, 15, 72, 68, 3),
  bed: () => bed(98),
  'double-bed': () => bed(144),
  'canopy-bed': () => bed(152, true),
  cot: () =>
    art(
      80,
      168,
      R(8, 11, 64, 145, 'linen', 4) +
        repeat(2, (i) => R(i ? 67 : 6, 4, 7, 160, 'oak', 2)) +
        repeat(6, (i) => L(`M4 ${20 + 25 * i}h12M64 ${20 + 25 * i}h12`, '#a7814a', 2)) +
        pillow(40, 29, 47, 26, 4) +
        cloth(14, 86, 52, 62, 'moss') +
        L('M16 94H63M16 99H63', '#ded8a6', 2),
    ),
  bedroll: () =>
    art(
      78,
      164,
      P('M9 33Q17 22 65 29L70 148Q64 164 10 157Z', 'moss') +
        P('M17 37L22 91L19 144Q46 151 64 143L65 148Q44 160 12 153Z', '#24342163', 'none') +
        L('M14 35L17 148Q36 154 65 147M30 48Q24 58 15 59M16 118L32 110M65 70L57 75M67 140L56 129', '#ede2af', 2) +
        L(repeat(8, i => `M58 ${52 + i * 11}l6 -3`), '#bcd190', 1.5) +
        R(5, 6, 68, 33, 'leather', 12) +
        R(20, 5, 7, 36, 'brass', 2) +
        R(52, 5, 7, 36, 'brass', 2) +
        E(64, 22, 6, 14, 'walnut') +
        E(64, 22, 3, 8, 'pine'),
    ),
  hammock: () =>
    art(
      260,
      100,
      repeat(6, (i) => L(`M6 50L54 ${20 + i * 12}M254 50L206 ${20 + i * 12}`, '#a16e3e', 2.4)) +
        P('M49 17Q130 3 211 17L210 83Q130 97 50 83Z', 'linen') +
        repeat(13, (i) => L(`M${59 + i * 12} 17l-5 65`, i % 3 === 0 ? '#ab4533' : '#557a75', i % 3 === 0 ? 5 : 1.6)) +
        L(repeat(7, i => `M52 ${25 + i * 8}q84 ${i - 3} 156 0`), '#803e3461', 0.9) +
        repeat(2, (i) => R(i ? 206 : 44, 12, 9, 76, 'oak', 3) + stud(i ? 253 : 7, 50, 5)) +
        pillow(80, 49, 51, 31, 82),
    ),
  crib: () =>
    art(
      96,
      144,
      R(9, 8, 78, 128, 'walnut', 25) +
        R(18, 16, 60, 112, 'linen', 19) +
        pillow(48, 38, 45, 21, 4) +
        cushion(18, 55, 60, 70, 'silk', false) +
        star(48, 89, 16) +
        repeat(2, (i) => repeat(7, (j) => R(i ? 74 : 6, 20 + 15 * j, 16, 7, 'oak', 3))) +
        R(16, 5, 64, 12, 'oak', 5) +
        R(16, 127, 64, 12, 'oak', 5),
    ),
  nightstand: () =>
    board(6, 5, 88, 90) +
    R(12, 77, 76, 14, 'walnut', 2) +
    stud(50, 84, 4) +
    taper(29, 31, 1.23) +
    G(63, 49, R(-14, -18, 28, 37, 'red', 2) + R(-10, -13, 20, 27, 'none', 1, '#fed783', 1.2) + star(0, 0, 6), 12),
  screen: () =>
    art(
      310,
      98,
      repeat(3, (i) =>
        G(
          61 + 94 * i,
          49,
          R(-53, -23, 106, 46, 'walnut', 3) +
            cloth(-47, -17, 94, 34, 'teal') +
            repeat(3, (j) => star(j * 25 - 25, 0, j === 1 ? 10 : 6)) +
            stud(-50, 0, 4) +
            stud(50, 0, 4),
          i % 2 ? 24 : -24,
        ),
      ),
    ),
  bath: () =>
    art(
      100,
      172,
      R(6, 7, 88, 158, 'terra', 43) +
        R(10, 12, 80, 148, 'gold', 40) +
        R(15, 17, 70, 138, 'water', 35) +
        L('M23 56Q24 25 48 24M72 120Q73 138 55 145M32 72q10 6 20 0t21 0', '#d3f0d7', 2.3) +
        repeat(7, (i) => C(29 + ((i * 19) % 45), 98 + ((i * 23) % 32), 3 + (i % 4), 'glass', '#efffea', 1.3)) +
        R(13, 38, 74, 16, 'oak', 3) +
        taper(29, 44, 0.68) +
        R(53, 38, 19, 12, 'linen', 4),
    ),
  washbasin: () =>
    art(
      130,
      100,
      board(4, 4, 122, 92) +
        G(45, 47, dish(0, 0, 35) + C(0, 0, 26, 'water') + L('M-16 -3Q-14 -14 -5 -17', '#fffbd5', 2.1)) +
        cloth(82, 20, 33, 53, 'linen') +
        R(86, 28, 24, 16, 'porcelain', 6) +
        L('M84 60H111M84 64H111', '#6a9898', 2),
    ),
  vanity: () =>
    art(
      170,
      100,
      board(5, 16, 160, 79) +
        E(85, 26, 63, 22, 'gold') +
        E(85, 26, 56, 17, 'glass') +
        L('M55 32l18 -15M78 34l22 -19', '#e0f7e5', 3) +
        bottle(34, 60, 0.93, 'plum') +
        bottle(57, 66, 0.73, 'emerald') +
        G(118, 62, E(0, 0, 14, 10, 'gold') + E(0, 0, 10, 7, 'glass') + R(12, -2, 23, 5, 'gold', 2), -10),
    ),
  chest: () => chest(),
  treasure: () =>
    art(
      145,
      110,
      R(7, 6, 131, 57, 'walnut', 8) +
        R(15, 13, 115, 40, 'velvet', 6) +
        R(5, 40, 135, 63, 'oak', 4) +
        R(11, 45, 123, 45, 'bark', 3) +
        carving(72, 26, 1.3) +
        repeat(39, (i) => C(19 + ((i * 37) % 108), 52 + ((i * 31) % 29), 5 + (i % 3), 'gold', '#63381d', 1.2)) +
        repeat(4, (i) => poly(28 + i * 29, 62 + ((i * 7) % 16), 8, 5, ['emerald', 'wine', 'crystal', 'plum'][i], 27)) +
        R(5, 85, 135, 13, 'walnut', 2) +
        R(61, 81, 23, 20, 'gold', 4) +
        C(72, 90, 4, 'bark'),
    ),
  crate: () =>
    planks(6, 6, 88, 88, 5, 'pine') +
    R(8, 8, 84, 84, 'none', 0, '#633921', 10) +
    P('M10 23L22 10 90 77 78 90Z', 'oak') +
    P('M10 77L77 10 90 23 23 90Z', 'pine') +
    L('M17 79L79 16M28 22L42 36M64 57L80 73', '#ffe5a7', 2) +
    L('M20 86L44 62L46 58L60 46M41 51L60 31M67 28L81 14M25 29L39 43M59 66L73 80', '#703b268c', 1.15) +
    repeat(4, i => G(50, 50, stud(0, -31, 2.4) + L('M-3 -26H3', '#5b301f', 1.2), 45 + 90 * i)) +
    R(9, 9, 82, 82, 'none', 0, '#d3904e', 7) +
    nails(10, 10, 80, 80, 3.5),
  barrel,
  sack: () =>
    P('M42 14Q8 16 9 44Q-3 69 20 88Q32 101 74 90Q98 82 90 46Q89 22 66 16Z', 'straw', undefined, 3) +
    L('M16 42Q16 25 39 22M17 73Q20 87 49 88M82 34Q90 62 77 74M30 57L36 66M28 64L39 59M54 76L69 63', '#916036', 2) +
    P('M16 65Q45 97 82 44L85 72Q55 100 19 82Z', '#70341b2d', 'none') +
    L(repeat(10, i => `M${22 + i * 5} 73l9 -12M${22 + i * 5} 62l11 12`), '#75401d70', 1) +
    P('M34 18L27 8L41 6L51 10L63 5L74 10L63 22L53 33Z', 'pine') +
    E(50, 27, 16, 6, 'walnut') +
    L('M43 32l-14 17M53 32l13 17', '#714828', 3),
  wardrobe: () => doorPanels(2),
  dresser: () =>
    art(
      180,
      100,
      board(5, 5, 170, 89) +
        repeat(
          3,
          (i) =>
            R(13, 12 + i * 25, 154, 23, 'oak', 3) +
            R(18, 16 + i * 25, 144, 14, 'none', 2, '#754227', 1.2) +
            carving(90, 23 + i * 25, 0.73) +
            stud(53, 23 + i * 25, 3.4) +
            stud(127, 23 + i * 25, 3.4),
        ),
    ),
  'cask-rack': () =>
    art(
      218,
      105,
      board(5, 9, 208, 87) +
        repeat(3, (i) =>
          G(
            43 + i * 66,
            51,
            R(-30, -44, 60, 88, 'walnut', 19) +
              repeat(5, (k) => R(-26 + k * 10.5, -39, 10.5, 78, 'oak', 5, '#5e3624', 1.1)) +
              repeat(2, (k) => R(-30, k ? 20 : -29, 60, 9, 'iron', 3) + stud(0, k ? 24 : -25, 2.3)) +
              stud(10, 0, 5),
          ),
        ),
    ),
  'wine-rack': () =>
    art(
      220,
      95,
      board(5, 5, 210, 85) +
        R(12, 12, 196, 65, 'bark') +
        repeat(16, (i) => bottle(26 + 24 * (i % 8), i < 8 ? 29 : 61, 0.88, i % 3 ? 'emerald' : 'wine')) +
        R(9, 42, 202, 6, 'oak', 2),
    ),
  basket: () =>
    art(
      120,
      100,
      E(60, 50, 55, 44, 'straw') +
        E(60, 50, 45, 35, 'walnut') +
        repeat(8, (i) => E(60, 50, 39 - i * 4, 29 - i * 3, 'none', '#d29950', 2.2)) +
        wheel(28, () => E(0, -39, 3, 5, 'straw', '#805029', 1), 60, 50) +
        L('M8 50Q47 27 112 50', '#63381f', 8) +
        L('M8 49Q47 26 112 49', '#eabb73', 4) +
        L(repeat(16, i => `M${12 + 6 * i} ${46 - Math.sin(i / 16 * Math.PI) * 11}l2 5`), '#56311c', 1.2),
    ),
  luggage: () =>
    art(
      148,
      100,
      R(52, 4, 44, 16, 'walnut', 7) +
        R(57, 9, 34, 9, 'none', 3, '#d8a85d', 2) +
        R(6, 15, 136, 79, 'leather', 12) +
        R(10, 19, 128, 71, 'none', 10, '#edc586', 1.5) +
        repeat(
          2,
          (i) =>
            R(i ? 104 : 30, 13, 14, 83, 'walnut', 3) +
            R(i ? 102 : 28, 55, 18, 16, 'gold', 1) +
            R(i ? 106 : 32, 58, 10, 9, 'leather', 1),
        ) +
        nails(16, 25, 116, 58, 3) +
        G(77, 44, R(-13, -9, 26, 18, 'linen', 2) + hart(0, 2, 0.26), -20),
    ),
  woodpile: () =>
    art(
      210,
      96,
      repeat(10, (i) =>
        G(
          14 + i * 20,
          48,
          R(-10, -39 + (i % 3) * 3, 20, 75 + (i % 2) * 4, 'walnut', 6) +
            L('M-5 -29V19M2 -25V27M5 -26V-8M-5 25L-2 19V-10M6 -3V19', '#cb8954', 1.5) +
            P('M-8 -16L-5 -11L-6 7L-3 15L-7 27Z', '#3b221a88', 'none') +
            E(0, 36, 10, 6, 'pine') +
            E(0, 36, 5, 3, 'none', '#955b34', 1.2),
          i % 2 ? 3 : -3,
        ),
      ),
    ),
  rug: () => carpet(214, 140, 'red'),
  'round-rug': floralRug,
  runner: () =>
    art(
      90,
      266,
      cloth(5, 4, 80, 258, 'velvet') +
        repeat(2, (i) => repeat(22, (j) => poly(i ? 74 : 16, 13 + j * 11.4, 4, 4, 'gold', 0, 'none'))) +
        repeat(5, (i) => poly(45, 33 + i * 50, 24, 4, 'red', 0, '#f1c784', 1.5) +
          (i % 2 ? hart(45, 37 + i * 50, 0.43) : sun(45, 33 + i * 50, 0.48))),
    ),
  hide: () =>
    art(
      130,
      104,
      P(
        'M8 22L25 6Q42 35 58 19L70 7L82 21Q92 32 109 7L125 20Q97 48 120 83L106 98Q87 72 73 84L59 97L49 85Q29 84 19 96L6 78Q35 53 8 22Z',
        'linen',
      ) +
        P(
          'M27 29Q48 38 58 23Q77 39 62 50Q43 56 26 43Z M79 38Q104 26 100 48Q87 49 94 63Q81 78 67 68Q60 46 79 38Z M30 75Q34 57 47 62Q49 81 30 75Z',
          'walnut',
          '#70432e',
          1.2,
        ) +
        E(60, 78, 5, 8, 'walnut', '#774532', 1) +
        L(repeat(16, i => `M${30 + i * 4.5} ${34 + (i * 9) % 23}l-1 6m2 -2l1 5`), '#51301b70', 1.1) +
        L('M35 32L43 35M27 37L40 42M73 53L79 48M84 38L93 36M79 67L91 56M47 64L45 69', '#e7cc945b', 1.6),
    ),
  sheepskin: () =>
    art(
      100,
      138,
      E(50, 69, 37, 56, 'bone') +
        repeat(22, (i) =>
          E(
            50 + 31 * Math.cos(i * 0.286),
            69 + 50 * Math.sin(i * 0.286),
            10 + (i % 3),
            11 + (i % 5),
            'linen',
            '#b49061',
            1.4,
          ),
        ) +
        E(50, 69, 32, 48, 'linen', 'none') +
        repeat(35, (i) =>
          G(30 + ((i * 29) % 44), 31 + ((i * 19) % 78), L('M-4 3q0 -9 8 -4q4 5 -2 6', '#ac875d', 1.2), i * 30),
        ),
    ),
  mat: () =>
    art(
      156,
      100,
      R(5, 6, 146, 88, 'straw', 2) +
        repeat(22, (i) => L(`M9 ${9 + i * 3.85}h138`, '#85532f', 1.2)) +
        repeat(17, (i) => L(`M${13 + i * 8} 7v86`, '#f0ca80', 1.4)) +
        repeat(2, (i) => R(i ? 135 : 13, 6, 7, 88, 'teal', 2) +
          L(repeat(9, j => `M${i ? 136 : 14} ${10 + 9 * j}l5 4 -5 4`), '#eed17f', 1.1)),
    ),
  mosaic: () =>
    R(3, 3, 94, 94, 'stone', 2) +
    repeat(4, (i) =>
      G(
        50,
        50,
        repeat(10, (k) => R(-44 + k * 8, -44, 8, 8, k % 2 ? 'teal' : 'marble', 0, '#61544b', 1)),
        90 * i,
      ),
    ) +
    C(50, 50, 35, 'blue', '#fce096', 2) +
    wheel(8, () => P('M-6 -6L0 -33 6 -6 0 0Z', 'marble', '#6a5341', 0.8) + P('M0 -33V0L6 -6Z', 'gold', 'none')) +
    wheel(8, () => G(0, -27, poly(0, 0, 4, 4, 'teal', 0, '#f6de9a', 1)), 50, 50, 22.5) +
    C(50, 50, 8, 'teal', '#f4e3a9', 1.6) + star(50, 50, 6),
  'dance-floor': () =>
    R(3, 3, 94, 94, 'walnut', 1) +
    repeat(16, (i) =>
      G(
        17 + 22 * (i % 4),
        17 + 22 * Math.floor(i / 4),
        planks(-11, -11, 22, 22, 3, 'oak', false),
        i % 2 === Math.floor(i / 4) % 2 ? 90 : 0,
      ),
    ) +
    nails(5, 5, 90, 90, 1.6),
};
export { tea, chest };
