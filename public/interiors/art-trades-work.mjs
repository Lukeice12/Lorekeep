import {
  C, E, G, L, P, R, book, bottle, flame, leaves, nails, poly,
  quill, repeat, rim, roll, roundWood, star, stud, wheel,
} from './prop-ink.mjs';
import { bar, basket, folded, glint, honey, ink, mid, panel, plate, rail, sides, slats, toast, worktop } from './art-homes-kit.mjs';
import { blade, gear, jewel } from './art-cultures-craft.mjs';
import { chart, fish, flask, gem, hammer, helm, stock, sword, symbol } from './art-trades-stock.mjs';

// Workstations are drawn independently of their shelf and loose stock.
const bench = (details, wood) => worktop(184, 98, details, wood);
const tongs = (x, y, a, s = 1) => G(x, y, sides(0, 0,
  bar('M-8 29L2 -7L-10 -21L-5 -31', 'iron', 3.6)) + stud(0, -4, 3.4), a, s);
const scale = (x, y, s) => G(x, y, panel(-34, -22, 68, 44, 'walnut') +
  R(-5, -24, 10, 52, 'brass', 3) + bar('M-35 -22H35', 'gold', 4) + sides(0, 0,
    E(-29, 6, 19, 16, 'brass') + E(-29, 6, 15, 12, 'gold') +
    L('M-46 6L-29 -22L-12 6', '#623819', 2.8) + L('M-46 6L-29 -22L-12 6', honey, 1.2) + stud(-29, -22, 3)) +
  C(0, -21, 6, 'brass') + star(0, -21, 4), 0, s);
const lens = (x, y, s, a = 0) => G(x, y,
  R(-4, 10, 8, 32, 'walnut', 3) + R(-6, 11, 12, 8, 'brass', 1) + C(0, -2, 20, 'gold') +
  C(0, -2, 15, '#99d6d5aa') + L('M-11 0Q-10 -12 0 -13M4 8L10 3', '#fffce6', 2.2), a, s);
const saw = (x, y, angle, s = 1) => G(x, y,
  P('M-47 -4L22 -13L26 10L-46 4Z', 'steel') +
  P('M-45 3' + repeat(10, () => 'l3 5 4 -4.4') + 'L23 4Z', 'steel', ink, 1) +
  R(19, -15, 28, 29, 'walnut', 5) + R(27, -8, 13, 15, 'bark', 4) + stud(23, 8, 2), angle, s);
const cleaver = (x, y, a, s = 1) => G(x, y, R(-4, -26, 8, 59, 'walnut', 2) +
  P('M-6 -29H17L22 -1H-6Z', 'steel') + C(0, -22, 2.5, 'iron') +
  L('M15 -24L18 -4', '#ffffdc', 2) + stud(0, 9, 2) + stud(0, 26, 2), a, s);
const shears = (x, y, s = 1, angle = 0) => G(x, y, sides(0, 0, E(-10, 17, 8, 12, 'none', ink, 6) +
  E(-10, 17, 8, 12, 'none', '#dfab50', 3.4) + P('M-9 5L-4 9L12 -28Z', 'steel', ink, 1.25)) +
  stud(0, 0, 3.3), angle, s);
const compass = (x, y, scale = 1) => G(x, y, rim(0, 0, 24, 'gold') + C(0, 0, 17, 'blue') +
  star(0, 0, 15, 'pearl', 8) + P('M-4 1L12 -15L3 5L-10 13Z', 'red', ink, 1) + stud(0, 0, 3), 0, scale);
const wheelBench = (details, wood = 'oak') => mid(196, 118, sides(0, 0, rail(-76, -50, 14, 100, 'walnut')) +
  slats(176, 76, 5, wood) + details);
const drum = (x, y, s = 1) => G(x, y, rim(0, 0, 31, 'walnut') + C(0, 0, 24, 'bone') +
  wheel(10, () => stud(0, -27, 2.2), 0, 0) + C(0, 0, 19, 'none', '#ba895a', 1), 0, s);
const working = {
  general: () => bench(scale(-28, -1, 1.05) + stock('general', 0, 51, 2, 1.12, -9) + stud(-62, 6, 4) + stud(-52, 12, 3.2)),
  blacksmith: () => mid(196, 121,
    panel(-89, -47, 105, 94, 'slate', 'iron', 11) + C(-36, -4, 37, 'coal') +
    wheel(10, i => poly(0, -29, 9, 6, i % 2 ? 'coal' : 'fire', i * 18), -36, -4) +
    flame(-46, 1, 1.53) + flame(-25, -5, 1.75) +
    G(43, 0, P('M-30 -27L27 -42L46 -25V25L27 42L-30 27Z', 'leather') +
      R(-29, -28, 9, 56, 'walnut', 2) + R(31, -30, 8, 60, 'walnut', 2) +
      L('M-14 -23L24 -33M-14 23L24 33M-15 -19L23 -28', honey, 1.6) + stud(6, 0, 10)) + tongs(0, 20, 78, 1.12)),
  weaponsmith: () => wheelBench(G(-34, 0, rim(0, 0, 41, 'iron') + C(0, 0, 34, 'stone') +
    C(0, 0, 26, 'none', '#6b5b4b', 1.6) + wheel(16, () => L('M0 -29L6 -31', glint, 1.05), 0, 0) +
    bar('M0 0L-14 -15', 'iron', 7) + stud(-14, -15, 5) + stud(0, 0, 7)) +
    sword(33, 2, 32, 1.42) + star(-1, -8, 7, 'gold') + star(6, -17, 4, 'pearl')),
  armourer: () => wheelBench(G(-22, 0, roundWood(0, 0, 35) +
    P('M-57 0L-38 -18H-11V-23H36V23H-11V18H-38Z', 'iron') + L('M-46 -1L-34 -12H-9M-6 -18H29', glint, 1.8)) +
    helm(-20, -1, 1.03) + hammer(48, 1, 23, 1.19), 'walnut'),
  jeweller: () => bench(R(-77, -34, 94, 68, 'teal', 7) + gem(-44, 2, .88, 'wine') +
    gem(-3, -15, .43, 'emerald') + gem(-2, 14, .42, 'crystal') + lens(-34, -8, 1.01, -33) +
    tongs(39, 0, 4, 1.08) + gear(65, -12, 14) + jewel(65, 16, 10, 'amber'), 'walnut'),
  potions: () => bench(G(-39, 0, rim(0, 0, 36, 'iron') + C(0, 0, 29, 'emerald') +
    repeat(8, i => C(Math.cos(i * 5) * 18, Math.sin(i * 3.7) * 18, i % 3 + 3, 'leaf', '#176341', 1)) + bar('M-24 27L6 -3', 'pine', 5)) +
    leaves(10, 17, .72) + flask(39, -7, 'plum', 1, 14) + bottle(63, 18, .99, 'amber')),
  alchemy: () => bench(panel(-78, -31, 155, 62, 'slate') +
    bar('M-45 3V-24H-6V23H8V-22H22V19H56V3', 'brass', 7) + C(-45, 0, 27, 'terra') + C(-45, 0, 21, 'brass') +
    C(-45, 0, 11, 'glass') + C(52, 1, 19, 'emerald') + C(52, 1, 10, 'glass') +
    stud(-46, 0, 5) + stud(52, 0, 4), 'iron'),
  magic: () => bench(G(-19, 0, rim(0, 0, 37, 'gold') + C(0, 0, 30, 'pool') + star(0, 0, 27, 'gold', 8) +
    C(0, 0, 16, 'crystal') + wheel(8, () => jewel(0, -29, 4.5, 'plum'), 0, 0)) +
    roll(-65, 1, .84, 79) + book(46, -3, .81, 12), 'violet'),
  scrolls: () => bench(R(-73, -32, 103, 65, 'linen', 3) + sides(-20, 0, roll(-50, 0, 1.33, 90)) +
    L(repeat(8, i => `M-55 ${i * 6 - 24}q16 -2 ${i % 3 ? 58 : 40} 0`), '#664531', 1.34) + quill(54, 6, 1.04) + C(10, 18, 8, 'velvet')),
  books: () => wheelBench(panel(-70, -34, 92, 68, 'bark', 'iron') + book(-23, -2, .98) +
    sides(-23, 0, rail(-32, -40, 10, 80, 'iron') + stud(-27, 0, 6)) +
    rail(-68, -6, 90, 12, 'brass') + stud(-23, 0, 9) + stock('books', 1, 55, 0, 1.08, 6)),
  bakery: () => bench(P('M-75 -14Q-39 -45 -19 -24Q16 -18 -3 19Q-20 36 -56 21Q-77 12 -75 -14Z', 'linen') +
    G(-32, 0, R(-5, -40, 10, 80, 'oak', 3) + R(-13, -28, 26, 56, 'pine', 4), 35) +
    plate(49, 1, 31, 'terra') + C(49, 1, 23, 'paper') + toast(45, 6, .84, -19), 'marble'),
  butcher: () => wheelBench(roundWood(-31, 0, 40) + stock('butcher', 0, -31, 0, .99) +
    cleaver(24, 0, 16, 1.17) + G(63, -4, bar('M0 -31V10Q-2 34 -15 21L-9 12', 'steel', 5), -11), 'pine'),
  fishmonger: () => bench(panel(-72, -35, 101, 69, 'pine', 'oak') + fish(-24, -2, 68, 1.39) +
    cleaver(49, 1, -9) + repeat(9, i => E(-58 + i * 4, 21 + Math.cos(i * 4) * 5, 3.5, 2.2, 'steel', ink, .6))),
  florist: () => wheelBench(basket(-35, 0, 1.05) +
    repeat(3, i => stock('florist', i, [-48, -24, -36][i], [-6, -9, 10][i], .77)) +
    shears(15, -1, .89, 11) + stock('tailor', 2, 57, 0, 1, 12), 'pine'),
  tailor: () => bench(R(-80, -34, 103, 69, 'violet', 3) + P('M-75 24L-65 -24L-33 -28L8 16L-19 25Z', 'linen') +
    L('M-69 19L-62 -19L-39 -22L-2 13ZM-43 -17L-41 13', '#8e6d65', 1.4) +
    shears(4, 0, 1.03, -24) + stock('tailor', 1, 49, 0, 1.27, 14)),
  leatherworker: () => wheelBench(stock('leatherworker', 0, -27, 0, 1.45) +
    R(-67, 1, 85, 10, 'walnut', 2) + repeat(6, i => stud(i * 11 - 60, 6, 2.1)) + hammer(47, 0, -17, 1.16)),
  furniture: () => wheelBench(G(0, 0, slats(156, 43, 3, 'pine') + nails(-68, -15, 136, 30), 5) +
    saw(-25, -3, -16, 1.02) + hammer(51, 4, 32, .91), 'walnut'),
  pets: () => bench(R(-77, -34, 93, 66, 'silk', 9) + symbol('pets', -32, -2, 1.07) + shears(36, 0, .94, 12) +
    G(62, 4, R(-4, -29, 8, 55, 'oak', 3) + R(-10, -26, 21, 33, 'pine', 4) +
      L(repeat(6, i => `M-6 ${i * 4 - 20}H7`), ink, 1.6), 13), 'pine'),
  exotic: () => bench(G(-33, 1, panel(-43, -30, 86, 60, 'moss', 'brass') + leaves(-11, 2, .84) + jewel(14, -4, 14, 'amber') +
    L('M-34 20L0 -23M-24 21L9 -21', '#fdf9dd8a', 2.3)) + lens(40, -8, 1.04, -19) + blade(62, 9, .88, 14, 'violet')),
  music: () => bench(drum(-44, 0, 1.09) + symbol('music', 15, 0, 1.15, 12) +
    G(62, 1, rail(-5, -31, 10, 62, 'walnut') + repeat(4, i => R(-8, -23 + i * 14, 16, 6, 'brass', 2)), 5)),
  toys: () => wheelBench(panel(-78, -16, 155, 32, 'iron') + sides(0, 0, R(-65, -31, 20, 62, 'iron', 4) +
    stud(-56, 0, 6)) + G(0, 0, symbol('toys', -17, 0, 1, 90) + symbol('toys', 20, 0, .9, -90)) +
    gear(64, -11, 17) + gear(46, 15, 11, 'steel')),
  tobacco: () => bench(repeat(4, i => blade(-60 + i * 14, -8 + i * 5, 1.23, -37, i % 2 ? 'moss' : 'leather')) +
    R(11, -32, 62, 63, 'walnut', 5) + repeat(5, i => R(15 + i * 11, -26, 10, 50, 'leather', 4)) + R(11, 5, 61, 8, 'gold', 1)),
  antiques: () => wheelBench(G(-28, 0, rim(0, 0, 40, 'iron') + C(0, 0, 33, 'terra') +
    repeat(4, i => C(0, 0, 31 - i * 5, 'none', '#ffc488b5', 1.15)) + C(0, 0, 12, 'walnut')) +
    stock('antiques', 0, 46, 2, 1.16) + G(12, -5, R(-3, -30, 6, 56, 'pine', 2) + R(-6, -26, 12, 14, 'bone', 2), 9)),
  pawn: () => bench(scale(-32, -2, .97) + gem(-60, 2, .48, 'wine') + gem(-3, 5, .47, 'emerald') + lens(45, -7, .99, -10), 'walnut'),
  cartography: () => bench(chart(-21, 0, 1.59, -6) + compass(52, -6, .98) + roll(47, 26, 1.03, -5)),
  hunting: () => wheelBench(G(-14, 0, slats(135, 47, 3, 'pine') + repeat(4, i => G(0, -16 + i * 11, bar('M-51 0H43', 'walnut', 2) +
    P('M53 0L43 -4V4Z', 'steel', ink, 1) + P('M-57 -4L-42 0L-57 4Z', i % 2 ? 'red' : 'blue', ink, .9))), 6) + symbol('hunting', 55, -1, 1.05)),
  fishing: () => bench(G(-36, 0, rim(0, 0, 33, 'walnut') + repeat(6, i => C(0, 0, 27 - i * 3.8, 'none', honey, 2.2)) +
    L('M0 0Q0 24 48 14', honey, 1.7)) + symbol('fishing', 23, 4, .94) + stock('fishing', 0, 56, -3, 1.13, 13)),
  outfitter: () => bench(symbol('outfitter', -42, -1, 1.19) + folded(6, 6, 1.06, 'linen', -9) + compass(54, -3, .94)),
  smuggler: () => wheelBench(panel(-76, -30, 81, 61, 'coal') + stock('smuggler', 1, -54, 0, .93) +
    stock('smuggler', 0, -22, 0, .83) + G(39, 2, slats(71, 61, 4, 'pine') + nails(-28, -23, 56, 46), 8)),
  auction: () => bench(book(-27, -1, 1.08, 4) + quill(11, 3, .71) + roundWood(52, 0, 27) + symbol('auction', 52, 0, 1.09, -6), 'walnut'),
};
export const workstation = key => working[key]();
