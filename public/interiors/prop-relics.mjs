import { R, C, E, G, L, P, art, poly, repeat, wheel, star, stud, rim } from './prop-ink.mjs';

const brass = '#543122',
  trim = '#ffeab0';
const gear = (x, y, r, metal = 'brass', angle = 0) =>
  G(
    x,
    y,
    wheel(12, () => R(-3, -25, 6, 6, metal, 0.6, brass, 1), 0, 0) +
      C(0, 0, 21, metal, brass, 1.3) +
      C(0, 0, 15, 'coal', brass, 1.4) +
      wheel(6, () => P('M-3 -16H3L1 -10L3 -5H-3L-1 -10Z', metal, brass, 0.8) +
        L('M-2 -18H2M-1 -14V-8', '#fff0b68f', 1), 0, 0) +
      C(0, 0, 7, metal, brass, 1.3) +
      stud(0, 0, 3.8),
    angle,
    r / 26,
  );
const skull = (x, y, r = 1, angle = 0) =>
  G(
    x,
    y,
    P('M-8 0Q-10 -9 0 -11Q11 -10 8 0L7 3L5 4V7H-5V4L-8 2Z', 'bone', '#482820', 1.25) +
      L('M-6 -4Q-4 -9 1 -9M4 -9L2 -7L4 -5', '#8f6e4a', 0.82) +
      E(-3.2, -1, 2.4, 2.8, 'coal', brass, 0.8) +
      E(3.2, -1, 2.4, 2.8, 'coal', brass, 0.8) +
      L('M-1 2l1 -1 1 1M-3 5v2M0 5v2M3 5v2', '#593528', 0.88),
    angle,
    r,
  );

export const relics = {
  'sun-casket': () =>
    art(
      128,
      96,
      R(9, 12, 110, 72, 'walnut', 6, brass, 3) +
        R(14, 17, 100, 62, 'gold', 4, brass, 1.3) +
        R(19, 22, 90, 52, 'velvet', 3, brass, 2) +
        [23, 105]
          .map((x) => R(x - 4, 10, 8, 76, 'gold', 1, brass, 1.5) + stud(x, 16, 2.6) + stud(x, 80, 2.6))
          .join('') +
        [38, 90].map(x => G(x, 48, L('M0 -20Q10 -16 3 -8Q-4 -6 -3 -12Q-10 -2 1 1Q11 4 5 13Q-1 16 -2 9Q-8 13 0 20', '#f1c36a', 1.4))).join('') +
        wheel(12, () => P('M0 -29L6 -10H-6Z', 'gold', brass, 1.2) + P('M0 -26V-13H-4Z', '#fff3b688', 'none'), 64, 48) +
        C(64, 48, 16, 'gold', brass, 1.35) +
        C(64, 48, 10, 'emerald', brass, 1.2) +
        star(64, 48, 8, 'pearl'),
    ),
  'summoning-seal': () =>
    art(
      120,
      120,
      C(60, 60, 55, '#1b1427aa', '#291929', 2) +
        [54, 50, 42, 38, 19].map((r, i) => C(60, 60, r, 'none', i % 2 ? '#7ce4e1' : 'gold', 1.5)).join('') +
        wheel(
          24,
          (i) =>
            i % 2
              ? P('M-2 -46L0 -49L2 -46L0 -43Z', 'gold', brass, 0.65)
              : L('M-3 -47l3 2 3 -2M0 -48V-44', '#bcefee', 1),
          60,
          60,
        ) +
        poly(60, 60, 38, 3, 'none', 0, 'gold', 2) +
        poly(60, 60, 38, 3, 'none', 180, 'gold', 2) +
        wheel(6, () => C(0, -38, 3, 'emerald', '#ffdd8f', 1.3), 60, 60) +
        wheel(6, () => P('M0 -32L4 -25L0 -20L-4 -25Z', '#0a485e', '#81e7cd', 1) +
          L('M-8 -31L-5 -34L-7 -36M8 -31L5 -34L7 -36', '#fcdaa2', 1), 60, 60) +
        star(60, 60, 16, 'crystal', 8) + C(60, 60, 4, 'pool', '#fef1d9', 1),
    ),
  'bone-pile': () =>
    art(
      110,
      100,
      E(55, 51, 48, 38, '#140c0a99', 'none') +
        wheel(
          13,
          (i) =>
            G(
              0,
              -25,
              R(-2, -18, 4, 36, 'bone', 1, brass, 1) +
                E(0, -17, 5, 3, 'bone', brass, 0.7) +
                E(0, 16, 5, 3, 'bone', brass, 0.8),
              i % 2 ? 21 : -26,
            ),
          55,
          50,
        ) +
        wheel(8, (i) => G(0, i % 3 ? -24 : -28, skull(0, 0, i % 2 ? 1.23 : 0.91, i % 2 ? 30 : -23)), 55, 50) +
        skull(55, 53, 1.75, 16),
    ),
  'astral-dial': () =>
    art(
      120,
      120,
      rim(60, 60, 54, 'brass') +
        C(60, 60, 47, 'blue', brass, 2) +
        wheel(36, (i) => L(i % 3 ? 'M0 -46v3' : 'M0 -46v6', trim, 1.2), 60, 60) +
        [13, 23, 31, 37].map((r) => C(60, 60, r, 'none', '#f8e394ab', 1)).join('') +
        wheel(8, (i) => G(0, -(i % 3) * 10 - 15, C(0, 0, 4, i % 2 ? 'emerald' : 'pearl', brass, 1)), 60, 60) +
        wheel(4, i => G(0, -27, P('M-7 0Q-3 -7 2 -4L8 4L2 2L-3 5Z', 'none', '#9fd4c4', 0.8) +
          C(-6, 0, 1.6, 'pearl', 'none') + C(2, -4, 1.3, 'pearl', 'none') + C(7, 3, 1.3, 'pearl', 'none'), i * 36), 60, 60, 21) +
        star(60, 60, 15, 'gold', 8) +
        C(60, 60, 6, 'light', brass, 1) +
        L('M20 30L80 75M39 10L78 108', 'gold', 2.4),
    ),
  organ: () =>
    art(
      144,
      100,
      R(7, 11, 130, 72, 'walnut', 4, brass, 3) +
        repeat(15, (i) => {
          const y = 9 + Math.abs(7 - i) * 3.9;
          return (
            R(12 + i * 8, y, 7, 70 - y, 'steel', 2, brass, 0.8) +
            E(15.5 + i * 8, y, 3.45, 2, 'coal', '#dac391', 1) +
            L(`M${14 + i * 8} ${y + 4}V66`, '#fffada', 0.76) +
            R(12 + i * 8, 53, 7, 4, 'brass', 0.5, brass, 0.65) + L(`M${13 + i * 8} 61h5`, '#231d22', 1.5)
          );
        }) +
        R(12, 65, 120, 23, 'oak', 2, brass, 2) +
        R(19, 70, 105, 24, 'walnut', 2, brass, 1) +
        repeat(21, (i) => R(22 + i * 4.8, 73, 4.6, 18, 'porcelain', 0.5, brass, 0.7)) +
        repeat(20, (i) =>
          [2, 6].includes(i % 7) ? '' : R(25 + i * 4.8, 73, 3.2, 11, 'coal', 0.3, brass, 0.6),
        ) +
        [13, 131].map(x => G(x, 20, P('M-5 34V2L0 -12L5 2V34Z', 'gold', brass, 1.3) +
          L('M0 -7V22', '#ffe8b5', 1.4) + C(0, 29, 4, 'wine'))).join('') +
        stud(13, 69, 4) +
        stud(131, 69, 4),
    ),
  'wyrm-skull': () =>
    art(
      128,
      112,
      [-1, 1]
        .map((s) =>
          G(
            64,
            55,
            P('M-14 -14 Q-52 -4 -57 -48 Q-45 -29 -16 -37Z', 'bone', brass, 2) +
              P('M-53 -38Q-44 -19 -18 -27L-20 -17Q-44 -11 -53 -38Z', '#83432c55', 'none') +
              L('M-49 -26L-47 -34M-45 -20L-41 -33 M-38 -17L-36 -32M-32 -15L-29 -33', '#8d5837', 1.4) +
              P('M-19 -3L-47 -14L-32 6L-44 4L-24 19L-5 11Z', 'bone', brass, 2) +
              P('M-24 11L-12 45L-6 28Z', 'linen', brass, 1.5),
            0,
            s,
            1,
          ),
        )
        .join('') +
        P('M64 12L75 24L94 26L91 56L80 72L76 99Q64 107 52 99L48 72L37 56L34 26L53 24Z', 'bone', brass, 2.4) +
        P('M42 35L56 40L64 62L72 40L86 35L77 70L67 88L64 78L60 89L51 68Z', '#6a402b49', 'none') +
        P('M41 39L59 52L46 58Z M87 39L69 52L82 58Z', 'coal', brass, 1.5) +
        L('M39 32L52 36L59 45M89 32L76 36L69 45M43 57L52 66L56 78M85 57L76 66L72 78', '#fff1c8', 2.4) +
        L('M45 32L50 34L47 28M55 58L60 63L58 70M76 58L71 62L74 67L71 70M67 28L73 33', '#93613f', 1.2) +
        L('M64 17L61 29L67 35L64 42M64 64V81M56 96V100M64 96V102M72 96V100', '#794632', 1.6) +
        E(58, 87, 2.5, 4, 'coal', brass, 1) +
        E(70, 87, 2.5, 4, 'coal', brass, 1),
    ),
  'sluice-wheel': () =>
    art(
      110,
      110,
      rim(55, 55, 49, 'iron') +
        repeat(9, (i) => {
          const dx = Math.sqrt(43 * 43 - (i - 4) * (i - 4) * 100);
          return L(`M${55 - dx} ${15 + i * 10}h${2 * dx}`, '#25272c', 4);
        }) +
        wheel(8, () => R(-2.5, -43, 5, 43, 'brass', 1, brass, 1.4) + stud(0, -40, 3), 55, 55) +
        C(55, 55, 33, 'none', brass, 8) +
        C(55, 55, 33, 'none', 'red', 5) +
        wheel(8, () => P('M-7 -32L0 -37L7 -32L0 -30Z', 'gold', brass, 1.2), 55, 55, 22.5) +
        gear(55, 55, 16),
    ),
  'clock-train': () =>
    art(
      120,
      120,
      rim(60, 60, 52, 'walnut') +
        C(60, 60, 45, 'coal', brass, 2) +
        wheel(16, () => stud(0, -48, 2), 60, 60) +
        gear(43, 42, 28) +
        gear(81, 66, 21, 'steel', 18) +
        gear(47, 84, 18, 'gold') +
        gear(79, 30, 11, 'brass') +
        gear(22, 70, 12, 'iron'),
    ),
  'ice-prism': () =>
    art(
      110,
      110,
      wheel(
        8,
        (i) =>
          G(
            0,
            -32,
            P('M0 -18L11 3L0 14L-11 3Z', i % 2 ? 'glass' : 'crystal', '#345965', 1.5) +
              P('M1 -15L10 3L0 0L-9 3Z', '#f3ffff88', 'none') +
              L('M0 -16V11L-9 3M0 0L9 3M-5 -3L0 0L4 -4', '#edffff', 1.2),
          ),
        55,
        55,
      ) +
        poly(55, 55, 29, 6, 'crystal', 0, '#366782', 2) +
        poly(55, 55, 19, 6, 'glass', 0, '#c4fffe', 1.8) +
        star(54, 50, 14, 'porcelain'),
    ),
  'moon-mirror': () =>
    art(
      120,
      100,
      R(11, 10, 98, 80, 'walnut', 12, brass, 2.5) +
        R(17, 15, 86, 67, 'gold', 17, brass, 1.8) +
        R(22, 20, 76, 57, 'pool', 14, brass, 1.6) +
        L('M31 70Q48 56 60 65T89 66M26 61Q47 47 62 57T94 58', '#7fe1d885', 1.15) +
        P('M60 26A21 21 0 1 0 80 57Q52 60 60 26Z', 'pearl', '#c1eceb', 1.1) +
        P('M51 34Q48 40 56 43L53 45L57 49Q57 54 62 59Q43 51 51 34Z', '#ac6c424d', 'none') +
        star(71, 38, 5, 'pearl') +
        star(84, 46, 3, 'pearl') +
        L('M31 56L55 24M34 64L61 25M61 75L92 32', '#e1fffd66', 1.8) +
        [15, 105]
          .map((x) => R(x - 6, 9, 12, 82, 'brass', 3, brass, 1.5) + stud(x, 16, 4) + stud(x, 84, 4))
          .join(''),
    ),
};
