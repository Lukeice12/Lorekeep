import {
  C, E, G, L, P, R, blossom, book, bottle, dish, leaves, nails, poly,
  repeat, rim, roundWood, star, stud, wheel,
} from './prop-ink.mjs';
import { mug } from './prop-taproom.mjs';
import {
  bar, basket, crest, folded, glint, honey, ink, item, mid, oval, panel, plate, rail, sides, toast, worktop,
} from './art-homes-kit.mjs';

const bowl = (color, details) => mid(110, 110, rim(0, 0, 47, 'terra') + C(0, 0, 40, 'bone') +
  C(0, 0, 36, color) + details + L('M-29 -12Q-24 -30 -4 -31', glint, 2.4));
const spoon = (x, y, angle, scale = 1) => G(x, y, R(-2.8, -9, 5.6, 42, 'steel', 2.6, ink, 1.15) +
  E(0, -17, 9.5, 14, 'steel', ink, 1.35) + E(0, -16, 6, 10, 'iron', ink, 1) + L('M-4 -15Q-4 -22 1 -24', glint, 1.1), angle, scale);
const apple = (x, y, s, color = 'berry') => G(x, y, P('M0 -12C13 -23 23 -6 15 8Q9 20 0 15Q-12 22 -17 3Q-21 -20 0 -12Z', color) +
  L('M0 -6L4 -18', '#4b2b1d', 2.6) + P('M4 -16Q17 -23 19 -11Q8 -9 4 -16Z', 'jade', ink, 1) + L('M-12 -2Q-11 -8 -6 -9', glint, 2.8), 0, s);
const grapes = (x, y, s, color = 'plum') => G(x, y, leaves(-3, -13, .57) +
  repeat(10, i => C([-14, -4, 6, 16, -10, 0, 10, -5, 5, 0][i], [-4, -5, -5, -4, 5, 5, 5, 14, 14, 22][i], 6.9, color, ink, 1.15)), 0, s);
const cheese = (x, y, s, angle = 0) => G(x, y, P('M-24 13L3 -20Q23 -9 23 14Z', 'straw') +
  P('M-24 13L21 5L23 14Z', 'amber') + E(-5, 1, 3.8, 3, 'brass', '#774426', 1) +
  C(9, -5, 3, 'brass', '#774426', 1) + E(13, 2, 2.7, 1.8, '#b26632', 'none'), angle, s);
const drumstick = (x, y, a, s = 1) => G(x, y, P('M-3 -8V-28Q-11 -34 -3 -38Q0 -38 1 -35Q11 -40 9 -30L4 -27V-6Z', 'bone') +
  P('M-7 -16Q-3 -23 9 -15L18 6Q23 19 3 26Q-17 26 -18 13Q-18 5 -7 -16Z', 'leather') +
  L('M-11 0Q-7 -16 3 -14M-12 7V11M-4 18L6 19', honey, 1.9) + L('M-9 -4L6 2M-10 3L8 10', '#753423', 1.5), a, s);
const crumb = (x, y, n, s = 1) => G(x, y, repeat(n, i => poly(Math.cos(i * 5) * (8 + i * 1.3), Math.sin(i * 2.4) * 13, 1.6 + i % 3, 5, 'straw', i * 17, '#6d361c', .85)), 0, s);
const cookie = (x, y, s) => G(x, y, poly(0, 0, 16, 13, 'straw', 12, ink, 1.4) +
  repeat(6, i => C(Math.cos(i * 5) * 10, Math.sin(i * 4) * 9, 2.3, 'walnut', ink, .6)), 0, s);
const egg = (x, y, angle) => G(x, y, P('M-20 1Q-18 -14 -7 -13Q7 -26 18 -10Q30 2 17 12Q8 23 -6 16Q-24 21 -20 1Z', 'pearl', ink, 1.3) +
  C(1, 0, 10, 'light', '#af681f', 1.1) + L('M-4 -3L-1 -5', '#fffed9', 2), angle);
const foods = [
  item('porridge', 'Oat porridge and spoon', 'food', .8, .8, 'poor', () => bowl('linen',
    repeat(24, i => E(22 * Math.sin(i * 3.1), 21 * Math.cos(i * 5), 2.7, 1.7, ['oak', 'straw', 'paper'][i % 3], 'none')) +
    spoon(17, 13, -38, 1.04)), 'breakfast meal bowl'),
  item('stew', 'Root vegetable stew', 'food', .95, .95, 'working', () => bowl('leather',
    repeat(17, i => poly(Math.sin(i * 4) * 25, Math.cos(i * 2.2) * 22, i % 4 + 4, 5, ['straw', 'terra', 'moss', 'walnut'][i % 4], i * 43, ink, .9)) +
    leaves(-3, -4, .44, 'leaf', 5)), 'soup dinner kitchen'),
  item('breakfast', 'Fried eggs and rashers', 'food', 1.1, 1.1, 'comfortable', () => mid(114, 114, dish(0, 0, 50) +
    egg(-11, -11, 23) + egg(12, 9, -12) + repeat(2, i => G(-5, 20 + i * 9,
      P('M-21 -5Q-4 0 6 -4L23 -2V5L5 3Q-3 9 -21 3Z', 'red', ink, 1.2) + L('M-18 -1Q0 3 8 -1L21 1', '#fff1be', 1.4), 12))), 'plate breakfast bacon'),
  item('chicken', 'Roast chicken legs', 'food', 1.35, 1.05, 'working', () => mid(142, 106, oval(62, 42, 'porcelain', 'steel') +
    leaves(-26, 4, .98) + leaves(24, -2, .92) + drumstick(-16, 0, -49, .99) + drumstick(15, 3, 56, 1.04)), 'dinner poultry meat'),
  item('cheese-fruit', 'Grapes and aged cheeses', 'food', 1.4, .95, 'wealthy', () => mid(151, 105, oval(68, 43, 'pine', 'walnut') +
    grapes(-33, 1, 1.02) + cheese(9, -11, .83, 6) + cheese(29, 10, .93, 24) + cookie(-4, 17, .67)), 'board snacks wine'),
  item('apple-basket', 'Basket of orchard apples', 'food', 1.25, 1, 'comfortable', () => mid(134, 111, basket(0, 0, 1.45) +
    repeat(6, i => apple((i % 3 - 1) * 26, i < 3 ? -12 : 13, .86, i % 3 === 1 ? 'leaf' : 'berry'))), 'fruit harvest food'),
  item('bananas', 'Tropical fruit platter', 'food', 1.25, 1.1, 'noble', () => mid(128, 113, dish(0, 0, 48, 'gold') +
    leaves(0, -8, 1.17) + repeat(3, i => G(1 - i * 7, 6 + i * 7, P('M-30 -17Q1 13 32 -10Q9 21 -14 10Q-28 4 -30 -17Z', 'straw', ink, 1.4) +
      L('M-25 -9Q8 15 26 -6', '#fff6b8', 1.3), i * 17 - 20)) + grapes(11, -12, .88, 'amber')), 'banana grapes fruit'),
  item('mushrooms', 'Forager’s mushroom basket', 'food', 1.15, .95, 'working', () => mid(132, 108, basket(0, 0, 1.42) +
    repeat(6, i => G(i % 3 * 24 - 24, i < 3 ? -12 : 14, R(-4, -3, 8, 17, 'bone', 2) +
      P('M-15 0Q-12 -23 2 -17Q14 -15 15 0Q4 6 -15 0Z', i % 3 ? 'oak' : 'red') +
      C(-5, -8, 2.5, 'pearl', 'none') + C(3, -11, 2, 'pearl', 'none'), i * 24 - 62))), 'mushroom forest harvest'),
  item('oysters', 'Oysters on crushed ice', 'food', 1.4, 1.2, 'noble', () => mid(137, 124, oval(60, 53, 'porcelain', 'steel') +
    wheel(7, () => G(0, -31, P('M-13 9L-10 -12Q0 -24 13 -10L10 12L0 19Z', 'slate') +
      E(0, -2, 8, 13, 'pearl') + L('M-4 -7Q-8 9 2 8', '#987b57', 1.4), 13), 0, 0) + C(0, 0, 13, 'straw') + star(0, 0, 10, 'pearl', 7)), 'seafood shellfish dinner lemon'),
  item('sausage', 'Coiled butcher’s sausage', 'food', 1.05, 1.05, 'working', () => mid(111, 111,
    roundWood(0, 0, 48) + bar('M-32 19C-52 -33 22 -55 35 -7C46 28 -13 45 -21 7C-24 -14 12 -23 15 -1Q16 13 0 10', 'leather', 12) +
    L('M-34 11Q-41 -27 -3 -32M30 -9Q39 16 15 23M-15 4Q-15 -9 -6 -9', '#ec9e6d', 1.9)), 'meat pork butcher board'),
  item('royal-setting', 'State dinner place setting', 'food', 1.35, 1, 'royal', () => mid(154, 114,
    R(-68, -47, 136, 94, 'linen', 3) + R(-64, -43, 128, 86, 'none', 2, '#c09350', 1.7) +
    dish(0, 0, 39, 'gold') + plate(0, 0, 31) + folded(0, 0, 1.05, 'velvet', 35) +
    spoon(49, 1, 0, 1.05) + G(-49, 0, R(-3, -10, 6, 44, 'gold', 2) + L('M-7 -30V-12Q0 1 7 -12V-30M-2 -30V-9M2 -30V-9', '#9c632e', 2.3))), 'banquet cutlery fork spoon napkin'),
  item('small-plate', 'Tin plate and bread heel', 'food', .76, .76, 'poor', () => mid(105, 105,
    plate(0, 0, 45, 'iron') + toast(-4, 2, 1.23, -29) + crumb(8, 15, 8)), 'bread supper'),
];

const pies = [
  item('cookies', 'Chocolate chip biscuits', 'food', 1.1, .9, 'comfortable', () => mid(125, 102, oval(54, 43, 'porcelain', 'iron') +
    repeat(5, i => cookie(25 * Math.sin(i * 1.256), -21 * Math.cos(i * 1.256), 1.04)) + cookie(0, -2, 1.02)), 'bakery cookie sweets'),
  item('berry-tart', 'Summer berry tart', 'food', .95, .95, 'wealthy', () => mid(112, 112, dish(0, 0, 50) +
    poly(0, 0, 39, 38, 'straw', 0, ink, 1.4, 35) + C(0, 0, 30, 'linen') + wheel(10, () => C(0, -22, 7, 'berry', ink, 1), 0, 0) +
    wheel(6, () => C(0, -12, 6, 'plum', ink, 1), 0, 0) + leaves(0, 0, .39)), 'bakery pie dessert pastry'),
  item('croissants', 'Flaky crescent rolls', 'food', 1.35, .9, 'wealthy', () => mid(158, 103, oval(72, 43, 'marble', 'brass') +
    repeat(3, i => G((i - 1) * 38, 0, P('M-15 22C-41 -17 4 -40 21 -11Q29 5 17 22Q20 -7 0 1Q-18 -7 -15 22Z', 'straw') +
      L('M-22 3L-15 5M-20 -9L-11 0M-12 -17L-6 -2M1 -20L2 0M12 -16L8 -2M20 -8L14 0M23 2L17 4', '#b25d2d', 1.6), i * 10 - 19))), 'bakery pastries bread'),
  item('layer-cake', 'Rose wedding cake', 'food', 1.35, 1.35, 'royal', () => mid(127, 127,
    dish(0, 0, 57, 'gold') + rim(0, 0, 46, 'pearl') + wheel(10, () => blossom(0, -37, .82, 'plum'), 0, 0) +
    C(0, 0, 26, 'linen') + C(0, 0, 21, 'none', '#b58e6e', 1.5) + leaves(0, 0, .72) + blossom(0, 0, 1.45, 'berry')), 'celebration bakery pastry dessert'),
  item('cinnamon', 'Cinnamon swirl tray', 'food', 1.45, .97, 'comfortable', () => worktop(152, 94,
    repeat(6, i => G((i % 3 - 1) * 42, i < 3 ? -19 : 17, C(0, 0, 17, 'straw') +
      L('M-12 1C-11 -16 16 -14 12 3C8 16 -10 12 -6 0Q-4 -6 3 -2Q6 1 0 3', '#89472b', 2.4), i * 60)), 'iron'), 'rolls bakery pastries'),
  item('baguettes', 'Long loaves in a basket', 'food', 1.55, .95, 'working', () => mid(165, 109, G(0, 0, basket(0, 0, 1.37), 0, 1.35, 1) +
    repeat(3, i => G(0, (i - 1) * 18, R(-56, -10, 112, 20, 'straw', 9) +
      L(repeat(6, j => `M${j * 16 - 42} -6l6 10`), '#b37038', 3), -4 + 5 * i))), 'bread bakery'),
  item('torn-pie', 'Apple pie with missing slice', 'food', 1, 1, 'working', () => mid(114, 114,
    dish(0, 0, 51) + P('M0 0L42 -7A43 43 0 1 0 32 29Z', 'straw') + P('M0 0L34 -6A35 35 0 1 0 26 23Z', 'oak') +
    repeat(5, i => G(0, 0, L('M0 -14Q-5 -21 0 -29', honey, 2.2), i * 58 + 12)) + crumb(21, 7, 7, .64)), 'bakery used meal dessert'),
  item('pastry-case', 'Glass pastry display', 'bakery', 2.5, 1.1, 'wealthy', () => worktop(191, 81,
    repeat(4, i => G((i - 1.5) * 40, -2, plate(0, 0, 19) + cookie(-4, 1, .81) + cookie(6, -5, .61))) +
    L('M-75 24L-37 -29M-67 25L-29 -28M32 21L66 -25', '#fffbdd99', 3.3) + rail(-83, 24, 166, 6, 'brass'), 'walnut'), 'bakery counter display case shop'),
];

const cup = (x, y, r = 1, color = 'walnut') => G(x, y, E(18, 0, 9, 7, 'none', ink, 6) + E(18, 0, 9, 7, 'none', '#e3d1ba', 3) +
  C(0, 0, 20, 'porcelain') + C(0, 0, 15, color, ink, 1.3) + L('M-10 -4Q-9 -11 -2 -12', honey, 1.5), 0, r);
const drinks = [
  item('cold-tea', 'Tea gone cold', 'vessel', .71, .71, 'comfortable', () => mid(108, 108, dish(0, 0, 46) + cup(-6, -3, 1.41, 'amber') +
    spoon(20, 19, -52, .69)), 'saucer cup mug'),
  item('coffee', 'Coffee and two biscuits', 'drink', 1.1, .85, 'wealthy', () => mid(138, 106, oval(61, 43, 'marble') +
    cup(-20, -1, 1.31) + cookie(27, -10, .96) + cookie(22, 13, 1)), 'cup tavern'),
  item('wine-pair', 'Two glasses of claret', 'drink', 1.15, .9, 'noble', () => mid(138, 107, oval(61, 43, 'velvet') +
    sides(0, 0, C(-25, 0, 22, 'gold') + C(-25, 0, 17, 'wine') + L('M-39 1Q-38 -11 -27 -13', '#ffe8bdd9', 1.8)) +
    blossom(0, -18, 1.06, 'pearl')), 'wine glass goblet'),
  item('decanter', 'Crystal decanter and stopper', 'vessel', .94, .94, 'royal', () => mid(113, 113, poly(-5, -3, 47, 12, 'glass') +
    C(-5, -3, 36, 'wine') + wheel(12, () => P('M-6 -38L0 -16L6 -38Z', '#fff1c439', '#f4e0bfa1', .85), -5, -3) +
    C(-5, -3, 15, 'gold') + C(-5, -3, 10, 'wine') + poly(31, 31, 13, 8, 'crystal')), 'wine bottle glass spirits'),
  item('bar-mugs', 'Stack of empty tankards', 'vessel', 1.25, .95, 'working', () => mid(134, 107, repeat(3, i =>
    G([-28, 12, 20][i], [-10, -18, 19][i], R(10, -10, 22, 20, 'steel', 6) + R(13, -5, 13, 10, 'walnut', 2) +
      rim(0, 0, 23, 'iron') + C(0, 0, 15, 'bark'), [160, -42, 34][i]))), 'tavern beer mugs empty'),
  item('spilt-ale', 'Knocked-over ale mug', 'drink', 1.5, .91, 'poor', () => mid(155, 101,
    P('M-29 -14Q-16 -46 13 -31C52 -48 32 -14 64 -2Q78 20 40 14C19 42 -27 32 -20 15Z', '#ce8926cb', '#8e521f', 1.25) +
    L('M-5 -24Q5 -27 19 -23M43 6L53 5', honey, 1.6) + G(-26, -1, E(0, -15, 13, 20, 'none', ink, 8) +
      E(0, -15, 13, 20, 'none', '#ad9f8c', 5) + R(-33, -20, 61, 40, 'oak', 3) + R(-32, -21, 7, 42, 'iron', 2) +
      E(26, 0, 8, 22, 'iron') + E(28, 0, 5, 17, 'amber'), 24) + crumb(39, 25, 6)), 'tavern spill beer fight messy'),
  item('bottle-crate', 'Crated cider bottles', 'drink', 1.4, 1.1, 'working', () => worktop(141, 107,
    repeat(12, i => bottle(-42 + i % 4 * 28, -29 + Math.floor(i / 4) * 28, .96, i % 3 ? 'emerald' : 'amber', i * 29)) +
    rail(-62, -16, 124, 5) + rail(-62, 11, 124, 5), 'bark'), 'storage wine cellar supplies', 'prop'),
  item('punch', 'Clove and citrus punch', 'drink', 1.2, 1.2, 'wealthy', () => bowl('wine',
    repeat(4, i => G(19 * Math.cos(i * 1.57), 20 * Math.sin(i * 1.57), C(0, 0, 11, 'straw') + star(0, 0, 9, 'pearl', 6))) +
      spoon(-18, 6, 44, 1.04)), 'bowl feast'),
  item('pub-round', 'A round for the table', 'drink', 1.8, 1.1, 'comfortable', () => mid(185, 110,
    oval(85, 46, 'oak', 'walnut') + repeat(4, i => mug(i * 37 - 55, i % 2 ? 11 : -11, .48, 'amber', i % 2 ? 42 : -41))), 'tankards ale beer tavern'),
  item('tea-caddy', 'Tea caddy and dried leaves', 'vessel', 1.2, .88, 'wealthy', () => worktop(135, 92,
    repeat(3, i => G(i * 36 - 36, 0, R(-16, -27, 32, 54, 'bark', 4) + repeat(8, j =>
      leaves(7 * Math.cos(j * 3), -18 + j * 5, .27, ['jade', 'oak', 'moss'][i], 5, j * 20)))), 'walnut'), 'tea herbs spices leaves'),
];

const boot = (x, y, angle) => G(x, y, P('M-18 -14Q-21 -31 0 -33Q23 -32 18 -9L15 25Q0 36 -15 26Z', 'leather') +
  E(0, 15, 15, 14, 'walnut') + E(0, 15, 11, 10, 'coal') +
  L('M-9 -16L9 -8L-9 0L9 6M9 -16L-9 -8L9 0L-9 6', '#e7bf80', 1.65) +
  L('M-14 -18Q-12 -30 5 -29', '#ffdb91b8', 2.4), angle);
const foldedMail = (x, y, angle, seal = true) => G(x, y, R(-35, -22, 70, 44, 'paper', 1.5) +
  L('M-34 -21L0 6L34 -21M-34 20L-9 -1M34 20L9 -1', '#825333', 1.5) +
  (seal ? C(0, 4, 9.5, 'velvet') + star(0, 4, 6, 'gold', 5) : ''), angle);
const key = (x, y, angle) => G(x, y, C(0, -21, 12, 'none', ink, 7) + C(0, -21, 12, 'none', '#e9b865', 4.5) +
  R(-3, -11, 6, 43, 'gold', 1, ink, 1.4) + P('M3 16H13V21H8V25H15V31H3Z', 'brass', ink, 1.4), angle);
const coin = (x, y, s, color = 'gold') => G(x, y, C(0, 0, 10.5, color, ink, 1.2) + C(0, 0, 8, 'none', '#805332', 1) +
  star(0, 0, 5.7, color, 5), 0, s);
const stains = (color, count) => repeat(count, i =>
  E(Math.sin(i * 5.1) * 47, Math.cos(i * 4.4) * 31, i % 4 + 1.1, i % 3 + .8, color, 'none'));
const life = [
  item('boots', 'Muddy boots by the door', 'attire', 1.1, 1, 'working', () => mid(130, 110,
    stains('#684326b5', 24) + boot(-22, -9, -15) + boot(23, 8, 24)), 'shoes dirt tracks'),
  item('footprints', 'Wet footprints', 'clutter', 1.25, 2.1, 'poor', () => mid(108, 186,
    repeat(4, i => G(i % 2 ? 18 : -16, -57 + i * 38,
      P('M-10 5C-21 -19 -5 -31 5 -27Q23 -24 9 5ZM-9 11H10Q15 28 1 27Q-11 30 -9 11Z', '#5a3b2b99', 'none') +
      L('M-9 -12L7 -9M-10 -5L7 -2M-5 15H7', '#d2ac8370', 2.5), i % 2 ? 16 : -13))), 'wet mud track boots floor', 'rug'),
  item('missive', 'Torn open missive', 'clutter', 1.2, .9, 'wealthy', () => mid(136, 104,
    foldedMail(-10, -4, -12, false) + G(12, 9, P('M-38 -19H35V20H-33L-35 12L-29 5L-40 -2L-32 -11Z', 'paper') +
      L(repeat(6, i => `M-24 ${-12 + 5 * i}q18 -2 ${i % 3 ? 47 : 29} 0`), '#70412e', 1.25), 11) +
    C(-40, 23, 8, 'velvet') + P('M-44 18L-40 23L-41 27L-34 28', 'none', honey, 1.3)), 'letter clue mail evidence wax'),
  item('invitation', 'Sealed court invitation', 'clutter', 1.1, .82, 'royal', () => mid(127, 95,
    G(0, 0, foldedMail(0, 0, -7), 0, 1.33) + crest(0, -17, .51)), 'wax mail paper invitation'),
  item('ink-spill', 'Spilled ink and quill', 'clutter', 1.3, .92, 'comfortable', () => mid(157, 111,
    stains('#312442c4', 21) + P('M-40 -14C-8 -47 31 -24 21 -10C25 7 61 14 29 24Q7 17 2 32Q-23 45 -23 14Z', 'pool') +
    G(-40, -3, R(-17, -15, 29, 30, 'iron', 6) + R(11, -9, 13, 18, 'coal', 2), 22) +
    G(14, -5, P('M-37 33Q-7 -26 18 -30L13 -20L26 -34L50 -38L37 -9L24 -4L28 -1L-14 8Z', 'linen') +
      L('M-40 36L40 -30M5 -4L22 -8M-5 3L-2 -8', '#7e5235', 1.6))), 'ink pen writing desk stain'),
  item('key-tag', 'Dropped brass room key', 'clutter', .81, .81, 'working', () => mid(109, 109,
    key(-5, 3, 41) + G(-23, -10, R(-13, -20, 26, 40, 'leather', 5) + stud(0, -13, 3) + star(0, 4, 8), -32) +
    bar('M-29 -22Q-27 -44 4 -15', 'brass', 3.2)), 'hotel inn key clue'),
  item('loose-change', 'Tips left on the counter', 'clutter', .8, .57, 'comfortable', () => mid(141, 93,
    repeat(9, i => coin(Math.sin(i * 4) * 44, Math.cos(i * 3.8) * 24, .76 + i % 3 * .19, i % 3 ? 'brass' : 'steel'))), 'change money coins tavern'),
  item('purse', 'Split purse and scattered crowns', 'clutter', 1.25, .92, 'wealthy', () => mid(154, 111,
    P('M-12 -18Q-62 -54 -66 -6Q-73 38 -18 23L-5 16L10 22L5 -12Z', 'leather') +
    L('M-52 -22Q-35 -19 -15 -5M-61 8Q-45 19 -15 8M-6 -15L-3 17', '#e4ac6f', 2.1) +
    bar('M-12 -9Q8 -40 17 -18Q25 -2 -1 -2', 'straw', 3) +
    repeat(8, i => coin(34 + Math.sin(i * 3.8) * 23, Math.cos(i * 4.4) * 26, .92 + i % 3 * .13))), 'bag money coins gold treasure'),
  item('snapped-chain', 'Broken necklace and pearls', 'clutter', 1.05, .86, 'noble', () => mid(145, 117,
    bar('M-45 3C-53 54 48 59 44 -1Q39 -33 15 -39', 'gold', 2.9) +
    repeat(15, i => C(Math.cos(i * .265 - 1.1) * 43, Math.sin(i * .265 - 1.1) * 38, 6.8, 'pearl', ink, 1.2)) +
    C(-37, -23, 7, 'pearl') + C(-13, -38, 6, 'pearl') + poly(0, 35, 14, 6, 'gold') + poly(0, 35, 9, 6, 'wine')), 'jewellery jewel robbery clue pearl'),
  item('spectacles', 'Reading glasses on a book', 'clutter', 1.2, .94, 'comfortable', () => mid(151, 110,
    book(0, 0, 1.54, -5) + G(0, 0, bar('M-40 -4L-50 -19M40 -4L50 -19M-9 0Q0 -12 9 0', 'brass', 3) +
      sides(0, 0, C(-23, 0, 18, '#b8ede96e', '#6c4729', 3) + C(-23, 0, 16, 'none', honey, 1.5) +
        L('M-33 0L-26 -10', '#fffef3', 2)), 14)), 'study spectacles eyeglasses pages'),
  item('map-scraps', 'Route marked on torn parchment', 'clutter', 1.25, .91, 'working', () => mid(152, 108,
    P('M-65 -32L-44 -41L-17 -32L6 -39L54 -34L61 -16L49 -7L67 14L47 36L26 30L3 41L-19 34L-47 41L-61 26L-55 1Z', 'paper') +
    L('M-46 -15L-34 -24L-21 -13L-13 -21L-2 -14M-47 18Q-7 -16 3 6T37 9M-6 28L1 20L9 29', '#714332', 1.9) +
    L('M30 2L44 14M43 2L30 14', '#a5282a', 3) + star(28, -17, 12, 'blue', 8)), 'map treasure clue ripped'),
  item('meal', 'Half-finished supper', 'food', 1.5, 1, 'working', () => mid(154, 107,
    dish(-23, -2, 45) + crumb(-17, 7, 11, .96) + cheese(-31, -8, .62, -5) + spoon(20, 1, 14, 1.12) + cup(44, -15, .81, 'amber')), 'used plate leftovers meal crumbs'),
  item('rings', 'Ale rings and crumbs', 'clutter', 1.25, .9, 'poor', () => mid(135, 101,
    C(-20, -8, 29, 'none', '#713c269c', 3.4) + C(26, 12, 26, 'none', '#7a382aa3', 2.8) +
    L('M-43 12Q-28 25 -15 21M24 37Q44 37 50 21', '#72331e', 2) + crumb(9, -6, 11)), 'mug stain mugring dirty tavern'),
  item('broken-plate', 'Shattered dinner plate', 'clutter', 1.1, 1, 'poor', () => mid(128, 119,
    P('M-10 -7L-42 14Q-61 -19 -24 -41L-26 -24Z', 'porcelain') + P('M0 10L32 32Q6 54 -30 36L-16 17Z', 'porcelain') +
    P('M5 -7L27 -38Q49 -26 49 14L26 6Z', 'porcelain') + L('M-42 0Q-48 -20 -30 -31M37 -22Q42 -9 42 5M-20 33Q-1 41 22 32', '#467b89', 2.6) +
    poly(-9, -42, 8, 3, 'porcelain') + poly(46, 28, 8, 3, 'porcelain')), 'ceramic shards fight smash'),
  item('broom', 'Straw broom and dust pile', 'clutter', 1.18, 2, 'poor', () => mid(113, 192,
    G(3, -6, R(-4, -83, 8, 134, 'pine', 3) + P('M-9 34H9L27 83L9 80L-3 86L-26 80Z', 'straw') +
      L('M-7 45L-16 76M-2 48L-6 81M3 50L8 76M7 46L17 78', '#8e542d', 1.35) + R(-14, 40, 28, 7, 'red', 2), 16) +
    G(27, 62, stains('#633923a4', 21), 0, .45)), 'cleaning dust floor', 'prop'),
  item('hat-hook', 'Travel hat and gloves', 'attire', 1.2, .86, 'comfortable', () => mid(152, 110,
    G(-15, -3, oval(48, 36, 'leather', 'walnut') + E(0, -4, 29, 24, 'walnut') + E(0, -7, 26, 19, 'leather') +
      L('M-17 -12Q-5 -19 13 -14', honey, 1.9), -14) + repeat(2, i => G(33 + 14 * i, 8 + i * 9,
      P('M-10 19L-12 0L-17 -10L-12 -11L-8 -6L-7 -23L-3 -23L-2 -10L1 -24H5L7 -7L10 -18L14 -15L8 17Z', 'linen'), i * 24 - 17))), 'clothing travel hat handwear'),
  item('threadbare', 'Discarded patched cloak', 'attire', 1.5, 1.3, 'poor', () => mid(145, 130,
    P('M-19 -31Q-6 -58 19 -44Q31 -37 32 -17L55 7L48 26L56 40L30 35L18 51L-10 42L-31 50L-57 26L-44 7L-57 0Z', 'moss') +
    P('M-23 -29Q-4 -64 25 -33L15 -11L-7 -9Z', 'walnut') + L('M-17 -19L-37 19M-4 -9L-19 34M13 -10L30 28M24 -15L41 6', glint, 1.6) +
    G(8, 22, R(-10, -11, 20, 22, 'leather', 2) + nails(-7, -8, 14, 16, 1.5), 15) + stud(-1, -8, 5)), 'clothing rag cloak'),
  item('mending', 'Embroidery left in its hoop', 'clutter', 1.1, 1, 'wealthy', () => mid(126, 117,
    G(0, 0, R(-44, -40, 88, 80, 'linen', 6), 13) + rim(0, 0, 39, 'oak') + C(0, 0, 32, 'linen') + leaves(-4, 1, .85) +
    blossom(-6, 1, 1.33, 'berry') + L('M8 -8Q47 -32 40 16Q36 39 52 34', '#9d2243', 1.5) + L('M52 34L11 7', '#63626a', 2.1)), 'sewing craft needle thread'),
  item('game-toy', 'Painted toy horse on wheels', 'clutter', 1.17, .88, 'comfortable', () => mid(149, 109,
    panel(-50, -26, 100, 52, 'blue', 'walnut') + sides(0, 0, R(-41, -38, 14, 16, 'red', 4) + R(-41, 22, 14, 16, 'red', 4)) +
    E(-3, 0, 33, 14, 'pine') + P('M19 -10L32 -24L39 -13L56 -6L56 7L33 13L15 7Z', 'oak') +
    C(39, -5, 2.8, ink, 'none') + L('M-36 0Q-58 -19 -61 -5M-36 4Q-58 1 -59 15', '#6d3227', 4)), 'nursery child toy'),
  item('bundle', 'Traveller’s tied bundle', 'clutter', 1.2, 1.1, 'working', () => mid(124, 114,
    P('M-47 -27Q-39 -47 -10 -37Q27 -51 44 -26L42 11Q58 40 15 43L-30 41Q-53 31 -45 2Z', 'blue') +
    L('M-36 -27L-9 -10M-37 29L-9 8M31 -28L8 -8M38 31L14 10', '#bbbbae', 1.86) +
    bar('M-45 -2Q-10 -7 44 1M-5 -38L3 39', 'straw', 4.5) + G(0, 0, folded(0, 0, .52, 'linen', 26)) + stud(0, 0, 5)), 'cloth baggage travel pack', 'prop'),
];
export const still = [...foods, ...pies, ...drinks, ...life];
