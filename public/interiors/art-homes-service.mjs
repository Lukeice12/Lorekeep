import {
  C, E, G, L, P, R, blossom, bottle, dish, flame, leaves, nails, poly, repeat,
  rim, roundWood, stud, wheel,
} from './prop-ink.mjs';
import {
  bar, basket, bubble, collection, crest, folded, glint, honey, ink, item, mid, oval,
  panel, rail, sides, slats, toast, worktop,
} from './art-homes-kit.mjs';

const suds = (x, y, s = 1) => G(x, y, repeat(8, i => bubble(14 * Math.sin(i * 5), 10 * Math.cos(i * 4), 3 + i % 4)), 0, s);
const spigot = (x, y, s = 1) => G(x, y, C(0, 0, 10, 'gold') + R(-4, -4, 8, 24, 'brass', 3) +
  E(0, 19, 5, 3, 'coal', honey, 1.4) + sides(0, 0, C(-16, 0, 5.2, 'brass') +
    L('M-16 -5V5M-21 0H-11', honey, 1.6)), 0, s);
const tub = (wood, deep) => mid(122, 182,
  R(-48, -74, 96, 148, wood ? 'bark' : 'iron', 44) +
  R(-44, -70, 88, 140, wood ? 'oak' : 'terra', 41) +
  R(-34, -60, 68, 120, 'water', 32) + R(-31, -57, 62, 114, 'none', 30, '#c9ffe5a8', 1.2) +
  (wood ? sides(0, 0, L('M-2 -60V-69M-16 -57L-19 -66M-29 -44L-37 -51M-34 -24H-44M-34 2H-44M-34 26H-44M-29 44L-37 51M-16 57L-19 66M-2 60V69', ink, 1.35)) :
    sides(0, 0, bar('M-42 -12H-52V12H-42', 'brass', 5)) + spigot(0, -63)) +
  suds(-13, -22) + suds(14, 33, .71) + (deep ? rail(-51, 14, 102, 14, 'pine') + R(-29, 15, 20, 12, 'pearl', 4) + bottle(22, 21, .71, 'emerald') : ''));
const copper = (x, y, s = 1) => G(x, y, sides(0, 0, bar('M-18 -9H-28V9H-18', 'brass', 4)) +
  C(0, 0, 23, 'terra') + C(0, 0, 17, 'brass') + R(-8, -3, 16, 6, 'bark', 2) + L('M-18 -7Q-16 -16 -4 -19', glint, 1.5), 0, s);
const baths = collection('bath', 'bathroom bath wash water bathing tub', [
  ['Laundry barrel bath', 1.25, 1.25, () => mid(108, 108, rim(0, 0, 47, 'iron') + C(0, 0, 41, 'oak') +
    wheel(14, () => L('M0 -41V-32', ink, 1.3), 0, 0) + C(0, 0, 33, 'water') + suds(-9, 4) + folded(22, -23, .62, 'linen', 36))],
  ['Cedar soaking tub', 1.45, 2.3, () => tub(true, false)],
  ['Copper bath with soap bridge', 1.6, 2.45, () => tub(false, true)],
  ['Porcelain slipper bath', 1.7, 2.75, () => mid(126, 201, sides(0, 0, stud(-37, -67, 8) + stud(-34, 69, 8)) +
    P('M-48 -40C-59 -111 57 -111 51 -39L40 52C35 101 -36 101 -40 52Z', 'porcelain') +
    P('M-37 -40C-41 -96 45 -96 38 -37L30 48C29 85 -30 85 -30 48Z', 'water') +
    L('M-31 -28Q-36 -60 -12 -65M-26 30L-25 46', '#c4fce9', 2.1) + spigot(0, -79, .96) + suds(2, 26, 1.3) + suds(9, -34, .84))],
  ['Rose petal marble bath', 1.95, 2.7, () => mid(156, 210, G(0, 0, oval(94, 65, 'marble', 'gold'), 90) +
    E(0, 0, 49, 77, 'water') + spigot(0, -83, 1.12) + crest(0, 82, .88) +
    repeat(8, i => blossom(Math.sin(i * 4) * 32, Math.cos(i * 3.5) * 47, .55 + i % 3 * .14, i % 2 ? 'plum' : 'berry')))],
  ['Palace mosaic plunge pool', 3, 3, () => mid(195, 195, poly(0, 0, 98, 8, 'marble', 22.5) +
    poly(0, 0, 89, 8, 'teal', 22.5) + wheel(16, i => poly(0, -75, 8, 4, i % 2 ? 'gold' : 'pearl', 0, ink, 1), 0, 0) +
    rim(0, 0, 66, 'gold') + C(0, 0, 60, 'water') + spigot(0, -76, 1.16) +
    repeat(3, i => G(0, 28 + i * 12, R(i * 6 - 33, 0, 66 - i * 12, 12, 'marble', 4))) +
    sides(0, 0, leaves(-39, -25, .71) + blossom(-38, -25, .91, 'pearl')))],
]);
const bathExtras = [
  item('pump', 'Cast iron wash pump', 'basin', 1.5, 1, 'working', () => worktop(134, 84,
    rim(-26, -1, 29, 'iron') + C(-26, -1, 23, 'water') + C(28, -6, 19, 'iron') +
    bar('M32 -8H-16V1', 'iron', 9) + G(36, -4, R(-4, -26, 8, 52, 'bark', 2) + stud(0, -7, 4), -15)), 'wash water hand sink'),
  item('double-sink', 'Twin basin washstand', 'basin', 2.4, 1.25, 'noble', () => worktop(186, 92,
    sides(0, 0, dish(-43, 4, 31) + C(-43, 4, 20, 'water') + spigot(-43, -26, .8)) + bottle(0, 0, .87, 'glass'), 'marble'), 'sink bathroom water'),
  item('privy', 'Plank privy seat', 'basin', 1.45, 1.05, 'poor', () => mid(136, 99, slats(120, 85, 5) +
    E(-13, 1, 35, 29, 'walnut') + E(-13, 1, 26, 23, 'coal') + G(35, -4, R(-7, -21, 14, 42, 'paper', 4) + L('M-4 -14V11', glint, 1.4), -7)), 'toilet outhouse latrine'),
  item('closet', 'Porcelain water closet', 'basin', 1.1, 1.5, 'wealthy', () => mid(115, 145,
    R(-48, -63, 96, 33, 'porcelain', 9) + stud(34, -47, 6) + E(0, 13, 41, 49, 'porcelain') +
    E(0, 10, 30, 37, 'bone') + E(0, 11, 23, 30, 'pool') + E(0, 11, 18, 25, 'water')), 'toilet bathroom'),
  item('shower', 'Slatted shower stall', 'bath', 1.6, 1.6, 'comfortable', () => mid(132, 132,
    slats(113, 113, 12, 'pine') + R(-59, -59, 118, 118, 'none', 4, ink, 4) + spigot(0, -50, 1.1) +
    C(23, 23, 13, 'iron') + wheel(7, () => C(0, -8, 1.8, 'coal', 'none'), 23, 23) + L('M-50 -40H-32M-50 -36H-34', glint, 1.6)), 'bathroom drain'),
  item('laundry-basket', 'Overflowing laundry hamper', 'laundry', 1.25, 1, 'working', () => mid(104, 85,
    basket(0, 0, 1.12) + folded(-16, -9, .92, 'linen', -21) + folded(14, 3, .92, 'teal', 17) + folded(-10, 14, .8, 'moss', -11)), 'washing towels clothes'),
  item('towel-stand', 'Linen towel horse', 'laundry', 1.85, .85, 'comfortable', () => mid(151, 81,
    sides(0, 0, rail(-65, -33, 11, 66)) + rail(-70, -5, 140, 11, 'pine') + folded(-28, 1, 1.4, 'linen') + folded(26, 0, 1.1, 'blue', 2)), 'bath towel rack'),
  item('soap-tray', 'Scented soaps and oils', 'clutter', 1.1, .7, 'wealthy', () => mid(147, 99,
    oval(66, 40, 'marble') + bottle(-33, 1, 1.26, 'plum') + bottle(-8, -9, .94, 'amber') +
    G(26, 4, R(-18, -12, 36, 24, 'pearl', 8) + blossom(0, 0, .68, 'plum'), -13)), 'bath perfume'),
  item('washboard', 'Soap and scrubbing board', 'laundry', 1.6, 1.3, 'working', () => mid(151, 129,
    rim(-16, 0, 51, 'oak') + C(-16, 0, 43, 'water') + suds(-29, -7, 1.29) + G(20, 0, panel(-23, -48, 46, 96, 'iron', 'pine') +
      repeat(12, i => L(`M-15 ${i * 6 - 35}h30`, i % 2 ? ink : glint, 2.4)) + R(-10, 19, 24, 16, 'pearl', 6), 19)), 'laundry bath tub'),
  item('curtain', 'Gathered bathing curtain', 'screen', 2.7, .85, 'noble', () => mid(206, 75,
    rail(-96, -8, 192, 13, 'gold') + sides(0, 0, repeat(6, i => G(-88 + 11 * i, 0,
      P('M-8 -21Q0 -32 8 -20L11 18Q7 34 -7 23Z', 'silk', ink, 1.4) + L('M-5 -18L-2 20', glint, 1.1) + stud(0, -19, 3), -9)))), 'bath privacy'),
];

const knife = (x, y, angle = 0, s = 1) => G(x, y,
  P('M-2 -6L-1 -27Q10 -17 7 -6Z', 'steel', ink, 1.25) + R(-3, -6, 7, 25, 'walnut', 1.6, ink, 1.2) +
  L('M1 -20L4 -11', '#fffcea', 1.2) + stud(.5, 0, 1.3) + stud(.5, 13, 1.3), angle, s);
const roots = (x, y, angle = 0) => G(x, y, repeat(3, i => G((i - 1) * 11, Math.cos(i * 5) * 4,
  leaves(0, -13, .43, 'moss', 5) + P('M-6 -9Q0 -16 6 -9L1 21Z', 'terra', ink, 1.3) +
  L('M-4 -5H0M2 -1H5M-2 4H1', '#743227', 1.2), (i - 1) * -15)), angle);
const prep = (x, y, s = 1) => G(x, y, panel(-39, -23, 78, 46, 'pine', 'oak', 9) +
  roots(-11, 1, 76) + knife(21, 4, 18, .92), 0, s);
const sink = (x, y, s = 1) => G(x, y, panel(-33, -29, 66, 58, 'water', 'steel', 11) +
  suds(-8, 5, .76) + spigot(2, -23, .83), 0, s);
const salad = (x, y, s = 1) => G(x, y, dish(0, 0, 23) + leaves(0, 0, .7) +
  repeat(4, i => C(Math.cos(i * 4) * 11, Math.sin(i * 4) * 11, 5.3, 'berry', ink, 1.1)), 0, s);
const counters = collection('counter', 'food kitchen cooking prep cutting worktop', [
  ['Rough kitchen bench', 2.2, 1.05, () => mid(172, 87, sides(0, 0, rail(-64, -36, 12, 72)) +
    slats(158, 53, 3, 'pine') + nails(-58, -19, 116, 38) + roots(-25, 0, 83) + knife(20, 4, 56))],
  ['Chopping block counter', 2.35, 1.15, () => worktop(169, 79, prep(-28, -2) + salad(43, -3, 1.08))],
  ['Scullery counter with drying rack', 2.7, 1.25, () => worktop(188, 87, sink(-39, 0) + panel(3, -28, 72, 54, 'walnut') +
    repeat(5, i => E(14 + i * 12, -1, 7, 21, 'porcelain', ink, 1.4)))],
  ['Butcher block island', 2.8, 1.7, () => mid(178, 113, panel(-82, -50, 164, 100, 'oak') +
    repeat(5, i => repeat(9, j => R(j * 16 - 72, i * 16 - 40, 16, 16, (i + j) % 2 ? 'oak' : 'pine', 0, '#824926', .7))) +
    G(-27, -2, prep(0, 0, 1.07), -7) + G(39, 6, copper(0, 0, .99), 18))],
  ['Marble pastry counter', 3.05, 1.32, () => worktop(210, 88, G(-44, 0, P('M-37 -18Q-7 -32 24 -13Q44 13 3 21Q-40 28 -37 -18Z', 'linen') +
    roller(0, 2, .91), -10) + E(39, -1, 20, 22, 'terra') + E(39, -1, 16, 17, 'linen') + toast(74, 6, .76, 33), 'marble')],
  ['Palace service island', 3.8, 1.65, () => mid(264, 124, panel(-122, -53, 244, 106, 'marble', 'gold', 26) +
    sink(-67, 0, 1.21) + prep(23, -11, 1.14) + salad(82, 12) + knife(22, 31, 82) + crest(0, 46, .74))],
]);
const roller = (x, y, s = 1) => G(x, y, R(-42, -4, 84, 8, 'walnut', 3) + R(-27, -10, 54, 20, 'pine', 4) +
  L('M-21 -5H19M-20 4H20', '#ac6a35', 1.25), 0, s);
const burner = (x, y, r = 20) => G(x, y, rim(0, 0, 22, 'iron') + C(0, 0, 14, 'coal') +
  wheel(6, () => R(-1.5, -16, 3, 10, 'iron', 1, ink, 1), 0, 0), 0, r / 22);
const utensils = repeat(3, i => G(32 * (i - 1), 1,
  R(-4, -4, 8, 40, 'walnut', 2) + (i === 0 ? E(0, -13, 11, 15, 'oak') : i === 1 ?
    R(-11, -29, 22, 28, 'iron', 4) + L('M-6 -23V-7M0 -23V-7M6 -23V-7', ink, 2) :
    C(0, -17, 15, 'steel') + C(0, -17, 10, 'iron')) + stud(0, 29, 1.8), i * 7 - 7));
const kitchen = [
  item('potbelly', 'Potbelly kitchen stove', 'stove', 1.35, 1.35, 'working', () => mid(116, 116,
    wheel(4, () => R(-6, -52, 12, 19, 'iron', 4), 0, 0, 45) + rim(0, 0, 43, 'iron') + burner(0, -4, 31) +
    R(-21, 21, 42, 18, 'coal', 6) + R(-15, 25, 30, 9, 'fire', 2) + L('M-7 24V35M0 24V35M7 24V35', ink, 2.5)), 'fire heat kitchen wood', 'prop', 'oven'),
  item('range', 'Four-ring iron range', 'stove', 2.05, 1.45, 'comfortable', () => mid(160, 113,
    panel(-72, -49, 144, 98, 'iron', 'coal', 8) + repeat(4, i => burner(i % 2 ? 31 : -31, i < 2 ? -23 : 18, i === 2 ? 24 : 18)) +
    sides(0, 0, repeat(2, i => stud(-60, i ? 14 : -14, 5)))), 'kitchen cooking cooktop'),
  item('stockpot', 'Covered copper stockpot', 'kitchen', 1.1, .95, 'comfortable', () => mid(112, 95, copper(0, 0, 1.68)), 'pot pan stew lid'),
  item('roasting-spit', 'Roast on a turning spit', 'hearth', 2.5, 1.35, 'working', () => mid(195, 108,
    panel(-79, -45, 158, 90, 'coal', 'stone') + repeat(6, i => flame(-53 + i * 21, i % 2 ? 19 : -3, 1.15)) +
    bar('M-89 0H88V27H79', 'iron', 6) + sides(0, 0, R(-79, -28, 9, 56, 'iron', 3)) +
    E(0, -1, 44, 22, 'leather') + L('M-23 -12L-11 13M-4 -13L9 12M14 -14L26 10', '#753724', 3.1)), 'meat kitchen fire', 'prop', 'hearth'),
  item('stone-oven', 'Brick beehive bakery oven', 'oven', 2.1, 2, 'working', () => mid(153, 150,
    rim(0, -3, 63, 'terra') + wheel(14, () => P('M-12 -57H12L9 -38H-9Z', 'terra', ink, 1.3), 0, -3) +
    rim(0, -5, 38, 'stone') + C(0, -5, 30, 'coal') + flame(-7, -2, 1.62) + flame(9, 1, 1.3) +
    panel(-44, 31, 88, 32, 'stone') + toast(-17, 47, .66) + toast(17, 47, .66)), 'bakery bread pizza fire', 'prop', 'oven'),
  item('open-pantry', 'Busy pantry shelves', 'pantry', 2.8, 1.3, 'comfortable', () => worktop(205, 91,
    G(-54, 0, basket(0, 0, .83) + toast(-7, -7, .83, 17) + toast(6, 8, .79, -21)) +
    bottle(-2, -10, 1.06, 'emerald') + bottle(18, 11, .96, 'wine') + folded(58, 2, 1.2) + rail(-91, 24, 182, 8), 'walnut'), 'food jars bread cellar'),
  item('spice-shelf', 'Spice merchant’s rack', 'shelf', 2.15, .95, 'wealthy', () => worktop(184, 75,
    repeat(12, i => G(-67 + i % 6 * 27, i < 6 ? -15 : 12, C(0, 0, 12, 'bone') +
      C(0, 0, 8, ['moss', 'terra', 'red', 'amber', 'walnut'][i % 5], ink, 1.2) + L('M-5 -3L-2 -6', glint, 1))) +
    rail(-79, -4, 158, 6, 'brass'), 'oak'), 'pantry spice kitchen jars'),
  item('pots-rail', 'Pots and ladles rail', 'shelf', 2.6, 1.05, 'working', () => mid(215, 91,
    rail(-98, -27, 196, 10) + sides(0, 0, R(-77, -27, 7, 40, 'walnut', 2) + copper(-74, 11, .81)) + utensils), 'kitchen pan utensils'),
  item('utensils', 'Ladle, spoon and spatula', 'kitchen', 1.15, .92, 'working', () => mid(128, 99, utensils), 'tools cook'),
  item('butcher-board', 'Cleaver and chopping block', 'counter', 1.4, 1.4, 'working', () => mid(117, 117, roundWood(0, 0, 49) +
    L('M-28 11L16 -29M-29 17L25 -22M-23 23L32 -12', '#692f25a3', 1.9) +
    G(0, 3, R(-5, -4, 10, 42, 'walnut', 2) + R(-6, -34, 29, 34, 'steel', 2) + C(0, -27, 2, 'iron') +
      L('M20 -30V-3', glint, 1.7) + stud(0, 29, 1.7), 38)), 'meat kitchen chopping knife'),
  item('mortar', 'Stone mortar and pestle', 'kitchen', .8, .76, 'comfortable', () => mid(106, 101,
    rim(-5, 4, 39, 'stone') + C(-5, 4, 30, 'bark') + leaves(-6, 5, .87) + G(13, -10, R(-8, -36, 16, 58, 'marble', 7) + E(0, 17, 11, 14, 'stone'), 43)), 'spice crushing pestle herbs'),
  item('rolling-pin', 'Floured rolling pin', 'kitchen', 1.35, .68, 'working', () => mid(142, 70,
    repeat(20, i => C(Math.sin(i * 3.5) * 50, Math.cos(i * 4) * 24, i % 4 + .9, '#fff3d4c7', 'none')) + G(0, 0, roller(0, 0, 1.45), 12)), 'bread bakery dough'),
  item('wood-box', 'Kindling box and hatchet', 'hearth', 1.45, 1, 'poor', () => worktop(138, 88,
    repeat(5, i => G(i * 18 - 37, 0, R(-7, -27, 14, 54, i % 2 ? 'walnut' : 'pine', 2) + L('M-4 -16V21M2 -23V16', '#62331f', 1.05), i * 4 - 9)) +
    G(0, 0, R(-4, -36, 8, 75, 'oak', 2) + P('M-9 -32L20 -38V-16L-9 -22Z', 'steel'), -61)), 'woodpile logs kitchen hearth'),
  item('bread-rack', 'Baker’s cooling shelves', 'bakery', 2.7, 1.3, 'working', () => worktop(199, 90,
    repeat(6, i => toast(i % 3 * 56 - 56, i < 3 ? -18 : 13, 1.02, i % 2 ? -7 : 6)) + rail(-87, -5, 174, 7), 'walnut'), 'bread loaf display bakery shop'),
  item('dough-trough', 'Flour and dough trough', 'bakery', 2.25, 1.15, 'comfortable', () => worktop(172, 83,
    panel(-70, -29, 140, 58, 'linen', 'oak') + repeat(4, i => E(-48 + i * 30, 0, 15, 18, 'paper', '#9d6c3e', 1.6)) +
    G(42, -2, roller(0, 0, .84), 77)), 'kitchen bakery bench'),
  item('churn', 'Butter churn and whisk', 'kitchen', 1.3, .94, 'working', () => mid(137, 101,
    rim(-19, 0, 42, 'iron') + roundWood(-19, 0, 35) + C(-19, 0, 13, 'walnut') + stud(-19, 0, 7) +
    G(39, 0, R(-5, 0, 10, 38, 'oak', 3) + repeat(3, i => E(0, -17, 11 - i * 4, 20, 'none', '#5a4839', 1.9)), 14)), 'milk dairy butter', 'prop'),
];
export const service = [...baths, ...bathExtras, ...counters, ...kitchen];
