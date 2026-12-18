import { C, E, G, L, P, R, blossom, book, bottle, leaves, repeat, roll, star, stud } from './prop-ink.mjs';
import { bar, crest, glint, honey, ink, panel, sides, toast } from './art-homes-kit.mjs';
import { blade, gear, jewel } from './art-cultures-craft.mjs';

// Maker's emblems use the same illustrations as the wares. Each fits around
// the origin in roughly 55 units, from a jeweller's solitaire to a smith's hammer.
export const hammer = (x, y, angle = 0, s = 1) => G(x, y, R(-3, -15, 6, 42, 'oak', 2) +
  P('M-21 -23L-6 -19L4 -23H20V-9H4L-4 -12L-21 -7Z', 'steel') +
  L('M-18 -20L-5 -16L5 -20H16M-2 7H2M-2 12H2M-2 17H2', glint, 1.5) + stud(0, -16, 3), angle, s);
export const sword = (x, y, angle = 0, s = 1) => G(x, y,
  P('M-5 10V-18L0 -31L5 -18V10Z', 'steel', ink, 1.7) + P('M0 -28V9H-3V-17Z', '#fffce6bc', 'none') +
  R(-3, 10, 6, 16, 'leather', 1) + P('M-14 14L-11 7H11L14 14Q0 9 -14 14Z', 'gold', ink, 1.6) +
  stud(0, 10, 3) + stud(0, 26, 4), angle, s);
export const helm = (x, y, s = 1, metal = 'steel') => G(x, y,
  P('M-22 8Q-28 -21 0 -25Q28 -21 22 8L17 23L5 27L8 9H-8L-5 27L-17 23Z', metal) +
  P('M-18 -6L-2 -2H2L18 -6L15 3H4L0 15L-4 3H-15Z', 'coal') +
  L('M-17 10L-12 20M17 10L12 20M-16 -10Q-9 -21 0 -21', glint, 1.7) +
  P('M-3 -23L0 -28L3 -23V-3H-3Z', 'gold', ink, 1.2) + stud(0, -5, 2.8), 0, s);
export const gem = (x, y, s = 1, color = 'crystal', a = 0) => G(x, y,
  P('M-26 -7L-14 -20H14L26 -7L0 24Z', color) + P('M-23 -7L-9 -6L0 21Z', '#fffcdd70', 'none') +
  L('M-24 -7H24M-14 -19L-10 -7L0 23L10 -7L14 -19M-10 -7L0 -19L10 -7', ink, 1.3) +
  L('M-19 -10L-13 -16M-7 -10L0 -17M-7 -4L-2 9', '#fffcda', 1.8), a, s);
export const flask = (x, y, color = 'emerald', s = 1, a = 0) => G(x, y,
  P('M-7 -25H7V-11C29 8 25 25 0 25C-25 25 -29 8 -7 -11Z', 'glass') +
  P('M-15 0Q-7 -6 0 -1Q10 4 15 0Q26 20 0 22Q-26 20 -15 0Z', color, ink, 1.2) +
  R(-7, -28, 14, 8, 'oak', 2) + R(-10, -20, 20, 6, 'gold', 1.5) +
  C(5, 7, 3.3, 'pearl', 'none') + C(10, 11, 1.5, 'pearl', 'none') + L('M-14 11Q-16 4 -8 -4M-4 -12V-8', '#fffde9', 2.2), a, s);
const prism = (x, y, a, s = 1) => G(x, y, P('M-10 12V-13L0 -27L10 -13V12L0 18Z', 'crystal') +
  L('M-10 -13L0 -8L10 -13M0 -8V16M0 -8L0 -26', '#ede8fd', 1.3), a, s);
export const chart = (x, y, s = 1, a = 0) => G(x, y, R(-29, -21, 58, 42, 'paper', 2) +
  P('M-27 -17L-16 -18L-9 -13L-13 -5L-7 0L-20 8L-28 3ZM28 3L14 1L11 12L4 20H28Z', 'moss', '#77472e', 1.1) +
  L('M-23 13Q-7 19 -3 3L5 -7M1 -10L9 -4M9 -10L1 -4', '#943e2d', 1.35) + star(18, -11, 6, 'teal', 8), a, s);
const meat = (x, y, s = 1, a = 0) => G(x, y,
  P('M-14 -19C3 -37 36 -20 26 1L7 22Q-10 30 -26 11Q-30 2 -14 -19Z', 'bone') +
  P('M-12 -16C3 -31 31 -17 22 -1L4 19Q-8 25 -21 9Q-25 2 -12 -16Z', 'red', '#7f2c29', 1.2) +
  L('M-11 -5Q0 -20 15 -13M-10 9L-4 -6M-1 14L4 4', '#ffcfad', 1.7) + E(10, -4, 6, 5, 'bone', ink, 1.1), a, s);
export const fish = (x, y, a = 0, s = 1, color = 'steel') => G(x, y,
  P('M-7 -10L-13 1L-10 9L-4 6ZM6 -6L13 5L6 10Z', 'teal') +
  P('M0 -30Q-20 -17 -5 16L-13 29L0 24L13 29L5 16Q20 -17 0 -30Z', color) +
  L('M-9 -12Q-2 -7 9 -12M-8 -6Q0 -1 8 -6M-7 1Q0 6 7 1M-5 7Q0 12 5 7', '#375064', 1.15) +
  C(-3, -18, 2.5, 'coal', ink, .8) + L('M1 -22L4 -17M4 -7L3 5', glint, 1.4), a, s);
const spool = (x, y, color, a = 0, s = 1) => G(x, y, R(-13, -22, 26, 44, color, 3) +
  repeat(10, i => L(`M-12 ${i * 3 - 13}l24 ${i % 3 - 1}`, i % 2 ? '#280d2970' : glint, 1.2)) +
  R(-17, -23, 34, 7, 'pine', 2) + R(-17, 16, 34, 7, 'pine', 2), a, s);
const pelt = (x, y, a = 0, s = 1) => G(x, y,
  P('M-25 -22L-18 -28Q0 -17 18 -28L25 -22Q10 -1 26 19L16 26Q0 18 -16 26L-26 19Q-10 -1 -25 -22Z', 'leather') +
  L('M-18 -21Q0 -12 18 -21M-17 21Q0 12 17 21M-18 -18Q-9 0 -19 16M18 -18Q9 0 19 16', honey, 1.4), a, s);
const lute = (x, y, angle, s = 1) => G(x, y, E(0, 11, 17, 19, 'walnut') + E(0, 9, 15, 18, 'pine') +
  C(0, 9, 6, 'coal') + R(-4, -26, 8, 30, 'walnut', 1) + R(-7, -31, 14, 9, 'oak', 2) +
  R(-8, 16, 16, 4, 'bark', 1) + L('M-2 -27V17M2 -27V17', honey, 1), angle, s);
const pipe = (x, y, angle, s = 1) => G(x, y, bar('M-18 2Q10 16 28 -12', 'walnut', 7) +
  C(-15, 0, 14, 'leather') + C(-15, 0, 9, 'coal') + L('M-21 -2L-15 3L-10 -5', '#bf8853', 1.5) + stud(10, 3, 2.5), angle, s);
const bag = (x, y, color, s = 1) => G(x, y, P('M-13 -22Q-21 -10 -23 12Q-21 25 0 25Q21 25 23 12Q21 -10 13 -22Z', color) +
  P('M-13 -17L-22 -27L-8 -29L0 -24L12 -28L20 -20L13 -15Z', 'linen') + R(-16, -18, 32, 6, 'leather', 2) +
  L('M-8 -9L-16 7M-4 -9L-5 -1M14 3L18 11', glint, 1.4) + stud(0, -15, 3), 0, s);
const pack = (x, y, s) => G(x, y, panel(-21, -22, 42, 48, 'leather', 'bark', 8) +
  R(-26, -27, 52, 16, 'moss', 7) + sides(0, 0, R(-15, -28, 6, 36, 'walnut', 2) + R(-16, 1, 8, 9, 'brass', 1)) +
  R(-15, 11, 30, 11, 'oak', 3) + stud(0, 16, 2), 0, s);
const hook = (x, y, angle, s = 1) => G(x, y, C(-9, -18, 7, 'none', ink, 7) + C(-9, -18, 7, 'none', '#cedcda', 4) +
  bar('M-9 -11V8C-9 31 18 31 18 9V-3', 'steel', 5) + P('M18 -13L7 3L18 -1Z', 'steel', ink, 1.3), angle, s);
const bow = (x, y, angle, s = 1) => G(x, y, bar('M-12 -28Q28 0 -12 28', 'oak', 4.5) +
  L('M-12 -28L-18 0L-12 28', honey, 1.4) + bar('M-24 0H19', 'pine', 2) + P('M27 0L15 -6L18 0L15 6Z', 'steel'), angle, s);
const jar = (x, y, s, color = 'teal') => G(x, y,
  sides(0, 0, bar('M-7 -19Q-34 -21 -16 2', 'gold', 3.6)) +
  P('M-11 -23H11L9 -14Q32 0 10 21L13 26H-13L-10 21Q-32 0 -9 -14Z', color) +
  L('M-14 -8Q0 -3 14 -8M-16 4Q0 11 16 4M-11 16Q0 20 11 16', honey, 1.8) +
  R(-14, -25, 28, 6, 'gold', 2) + star(0, 0, 7), 0, s);
const pawn = (x, y, s) => G(x, y, bar('M-15 -1L0 -24L15 -1M0 -24V11', 'gold', 3) +
  C(-15, 1, 11, 'gold') + C(15, 1, 11, 'gold') + C(0, 16, 11, 'gold'), 0, s);
const toy = (x, y, s) => G(x, y, R(-6, -26, 12, 14, 'pine', 3) +
  P('M-25 -2Q-22 -16 0 -17Q22 -16 25 -2L0 28Z', 'red') +
  P('M-24 -3H24L17 6H-17Z', 'gold', ink, 1.2) + P('M-16 7H16L0 26Z', 'blue', ink, 1.3) + star(0, -10, 6), 0, s);
const mask = (x, y, s) => G(x, y,
  P('M-26 -16Q-12 -9 0 -16Q12 -9 26 -16Q30 12 12 15L0 24L-12 15Q-30 12 -26 -16Z', 'coal', honey, 1.7) +
  sides(0, 0, P('M-21 -5Q-9 -8 -5 3Q-18 6 -21 -5Z', 'bone') + stud(-18, 9, 2.2)), 0, s);
const symbols = {
  general: () => bag(0, 0, 'straw'),
  blacksmith: () => hammer(0, 0, 33),
  weaponsmith: () => sword(0, 0, 42) + sword(0, 0, -42),
  armourer: () => helm(0, 0),
  jeweller: () => gem(0, 0),
  potions: () => flask(0, 0, 'emerald', 1, 12),
  alchemy: () => flask(-10, 5, 'wine', .77, -16) + flask(10, -4, 'amber', .8, 16),
  magic: () => prism(-10, 4, -33, .85) + prism(12, 6, 32, .78) + prism(0, 0, 0, 1.1) + star(-17, -20, 6),
  scrolls: () => roll(0, -7, .94, -21) + roll(0, 9, .92, 12),
  books: () => book(0, -1, .77, -8),
  bakery: () => toast(-3, -8, 1.12, -17) + toast(3, 10, 1.08, -8),
  butcher: () => meat(0, 0),
  fishmonger: () => fish(0, 0, 55),
  florist: () => leaves(0, 0, .92) + blossom(-8, -8, 1.25, 'berry') + blossom(8, 7, 1.21, 'pearl'),
  tailor: () => spool(-7, 0, 'red', -14) + bar('M7 25L22 -22', 'steel', 2.7) + E(21, -19, 2, 4, 'none', ink, 1.1),
  leatherworker: () => pelt(0, 0),
  furniture: () => panel(-25, -20, 50, 42, 'oak') + crest(0, -4, .67) + stud(0, 11, 3),
  pets: () => sides(0, 0, E(-18, -4, 6, 9, 'bone') + E(-7, -15, 6, 9, 'bone')) +
    P('M-18 14Q0 -11 18 14Q23 29 0 22Q-23 29 -18 14Z', 'bone'),
  exotic: () => blade(-9, 3, 1.07, -38, 'teal') + blade(9, -3, 1.11, 27, 'violet') + jewel(0, 10, 11, 'amber'),
  music: () => lute(0, 0, 37),
  toys: () => toy(0, 0, 1),
  tobacco: () => pipe(0, 4, -21, 1),
  antiques: () => jar(0, 0, 1),
  pawn: () => pawn(0, 0, 1),
  cartography: () => chart(0, 0, .91, -6),
  hunting: () => bow(0, 0, -35),
  fishing: () => hook(0, 0, 17),
  outfitter: () => pack(0, 0, 1),
  smuggler: () => mask(0, 0, 1),
  auction: () => G(0, 0, R(-4, -15, 8, 42, 'walnut', 3) + panel(-22, -24, 44, 21, 'oak', 'walnut') +
    sides(0, 0, R(-16, -24, 5, 21, 'brass', 1)), 40),
};
export const symbol = (key, x = 0, y = 0, s = 1, a = 0) => G(x, y, symbols[key](), a, s);

// Catalogue displays, loose placements and packed orders can draw different
// selections from a shop's stock. Angles belong to the item, never the light.
export function stock(key, i, x, y, s = 1, angle = 0) {
  const color = ['teal', 'red', 'violet', 'blue', 'moss', 'leather'][i % 6];
  const stone = ['crystal', 'wine', 'emerald', 'amber', 'plum', 'glass'][i % 6];
  const inventory = {
    general: () => [() => bag(0, 0, 'straw'), () => bottle(0, 0, 1.66, stone), () => toast(0, 0, 1.25, 34)][i % 3](),
    blacksmith: () => i % 3 === 1 ? gear(0, 0, 25, 'iron') : hammer(0, 0, i % 2 ? 10 : -10, .95),
    weaponsmith: () => sword(0, 0, 0, i % 3 ? 1 : .79),
    armourer: () => i % 2 ? helm(0, 0, .91) : P('M-20 -22L0 -17L20 -22V-2Q19 17 0 26Q-19 17 -20 -2Z', color, honey, 2) + star(0, 0, 13, 'gold', 5),
    jeweller: () => i % 2 ? gem(0, 0, .9, stone) : C(0, 4, 18, 'none', ink, 8) + C(0, 4, 18, 'none', '#e7aa41', 5) + gem(0, -13, .52, stone),
    potions: () => bottle(0, -2, 1.71, stone, i * 36),
    alchemy: () => flask(0, 0, stone, .96, i % 2 ? -7 : 7),
    magic: () => i % 2 ? prism(0, 2, 0, 1.11) : C(0, 0, 23, 'gold') + C(0, 0, 19, stone) + star(-8, -8, 6, 'pearl'),
    scrolls: () => roll(0, 0, .98, 90) + roll(13, 1, .91, 87),
    books: () => panel(-20, -25, 40, 50, color, 'leather', 3) + L('M-11 -21V21', honey, 1.5) + star(3, 1, 11, 'gold', i % 2 ? 4 : 6),
    bakery: () => toast(0, 0, 1.17, i % 2 ? -27 : 32),
    butcher: () => meat(0, 0, .89, i * 69),
    fishmonger: () => fish(0, 0, 0, .94, i % 2 ? 'slate' : 'steel'),
    florist: () => leaves(0, 0, .9, 'jade', 7, i * 18) + blossom(-4, 4, 1.27, ['berry', 'plum', 'pearl', 'amber'][i % 4]),
    tailor: () => spool(0, 0, color),
    leatherworker: () => pelt(0, 0, i % 2 ? -6 : 8, .91),
    furniture: () => i % 2 ? panel(-19, -21, 38, 42, 'oak') + stud(0, 0, 5) : symbol(key),
    pets: () => i % 2 ? symbol('pets', 0, 0, .8) : bar('M-14 -15L14 15', 'bone', 12) +
      repeat(2, n => G(0, 0, C(-19, -11, 6, 'bone') + C(-11, -19, 6, 'bone'), n * 180)),
    exotic: () => i % 2 ? symbol('exotic') : jar(0, 0, .96, color),
    music: () => lute(0, 0, 0),
    toys: () => i % 2 ? toy(0, 0, .97) : panel(-22, -22, 44, 44, color, 'oak') + star(0, 0, 13),
    tobacco: () => i % 2 ? pipe(0, 0, -42) : blade(0, 0, 1.29, -17, 'leather'),
    antiques: () => jar(0, 0, .96, color),
    pawn: () => [() => C(0, 0, 20, 'gold') + stud(0, 0, 12), () => sword(0, 0, 20), () => jar(0, 0, .95), () => gem(0, 0, .9, stone)][i % 4](),
    cartography: () => i % 2 ? roll(0, 0, 1, 67) : chart(0, 0, .88),
    hunting: () => i % 2 ? bow(0, 0, -18) : pelt(0, 0, 14, .92),
    fishing: () => i % 2 ? hook(0, 0, 8) : fish(0, 0, 5, .82, 'teal'),
    outfitter: () => pack(0, 0, .93),
    smuggler: () => i % 2 ? sword(0, 0, 17, .87) : flask(0, 0, 'plum', .81, -12),
    auction: () => [() => jar(0, 0, .97), () => helm(0, 0, .86, 'gold'), () => lute(0, 0, 23, .93), () => gem(0, 0, .89, stone)][i % 4](),
  };
  return G(x, y, inventory[key](), angle, s);
}
