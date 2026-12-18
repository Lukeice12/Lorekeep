import {
  C, E, G, L, P, R, blossom, bottle, cloth, cushion, leaves, nails, pillow,
  planks, poly, repeat, rim, stud, wheel,
} from './prop-ink.mjs';
import { bar, basket, folded, glint, ink, mid, oval, panel, rail, sides, slats, tufted } from './art-homes-kit.mjs';
import { gear, jewel, mark } from './art-cultures-craft.mjs';
import { fish, symbol } from './art-trades-stock.mjs';
import { blocks, canopy, coins, crate, districtSet, dressedSign, flag, flower, links, scale } from './art-city-kit.mjs';
import { quarters } from './art-city-quarters.mjs';
import { civic } from './art-city-civic.mjs';

const rope = (x, y, s, a = 0) => G(x, y, repeat(5, i =>
  C(0, 0, 32 - i * 5, 'none', ink, 6.2) + C(0, 0, 32 - i * 5, 'none', '#e3b764', 4.1)) +
  bar('M-3 -32Q35 -27 36 2Q33 26 48 30', 'straw', 4.1), a, s);
const wheelValve = (x, y, s = 1) => G(x, y, wheel(6, () => R(-3, -27, 6, 27, 'red', 2, ink, 1.4), 0, 0) +
  C(0, 0, 28, 'none', ink, 10.5) + C(0, 0, 28, 'none', '#b13f35', 6.3) +
  poly(0, 0, 10, 6, 'iron') + stud(0, 0, 5), 0, s);
const anchored = (x, y, s) => mark({ id: 'pirate' }, x, y, s);
const harbour = districtSet('harbour', 'Harbour', 'water dock sailor coast harbor ship wharf port', [
  ['dock', 'Mooring jetty section', 4, 2, () => mid(244, 133,
    sides(0, 0, rail(-94, -59, 15, 118, 'bark')) + slats(225, 101, 7) +
    repeat(4, i => G(i % 2 ? 99 : -99, i < 2 ? -46 : 46, rim(0, 0, 14, 'walnut') + C(0, 0, 8, 'pine') +
      L('M-4 -1Q3 -7 4 2Q0 6 -2 1', '#814725', 1.1)))), 'pier wood planks harbour', 'rug'],
  ['bollards', 'Paired quay bollards', 2.15, .95, () => mid(177, 82,
    panel(-81, -31, 162, 62, 'slate', 'iron') + sides(0, 0, rim(-50, 0, 23, 'iron') +
      C(-50, 0, 15, 'coal') + stud(-50, 0, 6)) + bar('M-50 -19C-20 -19 20 21 51 21Q73 21 72 0Q72 -24 51 -24Q29 -24 16 -9', 'straw', 5)), 'tether mooring rope iron'],
  ['crane', 'Dockside loading derrick', 3.45, 2.36, () => mid(225, 157,
    G(-34, 0, slats(120, 115, 7, 'walnut') + nails(-52, -49, 104, 98, 4) + rim(0, 0, 48, 'iron')) +
    G(-32, 0, R(-18, -17, 146, 34, 'oak', 3) + R(-8, -9, 127, 18, 'bark', 3) +
      repeat(6, i => L(`M${9 + i * 18} -9l9 18 9 -18`, '#d39c5b', 2.5)) + gear(0, 0, 25) +
      C(112, 0, 13, 'iron') + stud(112, 0, 5), -19) + links(79, -21, 5, 90, .85) + symbol('fishing', 84, 36, .86)), 'crane cargo hoist hook chain lifting'],
  ['net', 'Mended fishing net', 2.4, 1.72, () => mid(196, 146,
    G(0, 0, P('M-79 -50H79V50H-79Z', '#85694a40', '#684d3a', 2) +
      repeat(8, i => L(`M${i * 20 - 79} -50q20 25 0 50t0 50`, '#c4a16d', 2)) +
      repeat(6, i => L(`M-79 ${i * 20 - 50}q20 12 40 0t40 0t40 0t38 0`, '#684739', 1.6)) +
      repeat(8, i => E(-69 + i * 20, -50, 7, 4, 'straw', ink, 1.2)), -8) + rope(-44, 5, .82)), 'fish gear net ropes', 'rug'],
  ['catch', 'Catch basket and line', 1.65, 1.27, () => mid(160, 128, basket(-6, 0, 1.64) +
    repeat(3, i => fish((i - 1) * 29 - 6, 1, 21, 1.21, i % 2 ? 'teal' : 'steel')) +
    rope(42, 18, .64, 13)), 'fish seafood market harbour food'],
  ['anchor', 'Heavy anchor with chain', 1.91, 2.1, () => mid(147, 167,
    links(-4, -57, 6, 147, .82) + C(0, -49, 14, 'none', ink, 10) + C(0, -49, 14, 'none', '#94a1a1', 6) +
    bar('M0 -35V60M-36 -18H36M-49 14Q0 93 49 14', 'iron', 10) +
    sides(0, 0, P('M-53 3L-58 32L-34 20Z', 'steel') + stud(-35, -18, 5)) + stud(0, -18, 8)), 'anchor ship chain iron'],
  ['ropes', 'Sailor’s coiled hawsers', 1.67, 1.22, () => mid(179, 132, rope(-34, -9, 1.15, 18) + rope(32, 5, 1.07, 32)), 'rope coil ship dock'],
  ['traps', 'Willow lobster pots', 2.23, 1.22, () => mid(171, 106, sides(0, 0,
    G(-39, 0, basket(0, 0, 1.02) + repeat(7, i => L(`M${i * 8 - 24} -18v36`, '#e4b675', 2.7)) +
      E(0, 0, 18, 12, 'straw') + E(0, 0, 12, 8, 'bark'), -11))), 'fishing trap crab basket'],
  ['cargo', 'Customs cargo and heavy chain', 2.67, 1.73, () => mid(193, 128,
    crate(-43, -9, 1.31, -8) + crate(34, 4, 1.28, 8) + links(-71, 23, 13, -17, .94) +
    R(-10, -7, 26, 29, 'brass', 4) + C(3, 5, 5, 'coal')), 'trade box freight warehouse lock'],
  ['flag', 'Blue harbour ensign', 2.09, 1.27, () => flag('blue', anchored(0, 0, 1.17)), 'flag anchor banner naval', 'prop', 'flag'],
  ['scales', 'Dockside fish scales', 1.88, 1.18, () => mid(170, 114, slats(151, 92, 5, 'pine') +
    scale(0, 0, 1.21) + fish(-35, 7, 53, .59) + coins(37, 6, 6, .69)), 'weigh market fish balance'],
]);

const nightlife = districtSet('nightlife', 'Nightlife', 'nightlife tavern pleasure district inn alley smuggler', [
  ['pavilion', 'Lantern court pavilion', 4.2, 3.16, () => canopy('violet', 'velvet', true), 'bazaar silk garden tent'],
  ['curtains', 'Beaded privacy curtain', 2.6, 1.16, () => mid(211, 105, rail(-97, -39, 194, 12, 'brass') +
    repeat(15, i => G((i - 7) * 12, -32,
      L('M0 0V61', '#995c42', 1.5) + repeat(6, j => C(0, 3 + j * 10, 4.2, ['plum', 'gold', 'pearl'][(i + j) % 3], ink, .8)) +
      jewel(0, 63, 6, 'plum'), i % 2 ? -4 : 3))), 'beads curtain door divider', 'prop', 'curtain'],
  ['divan', 'Mulberry lounge divan', 3.15, 1.38, () => mid(228, 107, panel(-105, -42, 210, 87, 'violet', 'brass', 24) +
    tufted(0, -22, 185, 39, 'velvet') + cushion(-89, -7, 178, 51, 'violet') +
    sides(0, 0, cushion(-104, -31, 27, 71, 'velvet') + pillow(-64, 5, 43, 35, 17))), 'sofa velvet seating parlor'],
  ['table', 'Rose salon low table', 2.34, 1.55, () => mid(176, 122, oval(79, 52, 'walnut') +
    cloth(-24, -45, 48, 90, 'velvet') + flower(0, 0, .86, 'plum') + sides(0, 0, C(-48, 1, 15, 'gold') + C(-48, 1, 11, 'wine'))), 'drinks glasses flowers'],
  ['bar', 'Absinthe lounge counter', 3.6, 1.41, () => mid(248, 107,
    panel(-115, -43, 230, 86, 'coal', 'brass', 23) + R(-100, -31, 200, 61, 'teal', 14) +
    repeat(4, i => bottle(-77 + i * 26, -4 + i % 2 * 10, 1.06, ['emerald', 'amber'][i % 2])) +
    G(53, 0, oval(43, 25, 'velvet') + sides(0, 0, C(-16, 0, 12, 'bone') + C(-16, 0, 9, 'emerald')))), 'green drinks counter pub'],
  ['bath', 'Steam lounge soaking pool', 3.11, 2.32, () => mid(201, 159,
    panel(-92, -68, 184, 136, 'teal', 'marble', 43) + R(-74, -51, 148, 102, 'water', 42) +
    repeat(5, i => E(-34 + i * 16, Math.sin(i * 5) * 29, 11, 5, 'none', '#eff7caad', 1.4)) +
    flower(-59, -35, 1.16, 'plum') + folded(60, 33, 1.12, 'linen', -21)), 'bathhouse water bath spa', 'prop', 'steam'],
  ['sign', 'Masked cabaret sign', 1.6, 1.32, () => dressedSign('velvet', symbol('smuggler', 0, 2, 1.19) + blossom(25, -9, .92, 'plum')), 'tavern sign club entertainment', 'prop', 'sign'],
  ['cache', 'Smuggler’s open floorboard', 1.94, 1.27, () => mid(172, 115, panel(-77, -43, 154, 86, 'bark', 'oak') +
    bottle(-51, 5, 1.34, 'plum') + coins(-21, -13, 9, .88) + G(26, 0, slats(82, 71, 4, 'walnut') + nails(-32, -26, 64, 52), 12)), 'secret stash contraband trapdoor', 'rug'],
  ['door', 'Hidden alley hatch', 1.92, 1.96, () => mid(144, 146, panel(-65, -65, 130, 130, 'bark', 'slate') +
    slats(111, 108, 6, 'walnut') + sides(0, 0, rail(-46, -56, 13, 112, 'iron')) +
    C(0, 19, 16, 'none', ink, 9) + C(0, 19, 16, 'none', '#c19e69', 5) + R(-11, -2, 22, 12, 'brass', 3) + nails(-58, -58, 116, 116)), 'trapdoor cellar secret smuggler entrance', 'rug'],
  ['cards', 'Cheat’s five aces', 1.08, .9, () => mid(150, 128,
    repeat(5, i => G(0, 27, R(-16, -71, 32, 70, 'paper', 3) + poly(0, -48, 9, 4, 'velvet') +
      poly(-9, -62, 4, 4, 'velvet') + L('M-7 -26H7', '#b48153', 1.3), i * 20 - 40)) + coins(30, 30, 9)), 'gambling card game cheat', 'detail'],
  ['perfume', 'Rosewater and face powder', .97, .81, () => mid(128, 107, oval(56, 43, 'violet') +
    bottle(-20, -9, 1.53, 'plum') + C(19, 5, 22, 'gold') + C(19, 5, 17, 'pearl') +
    blossom(1, 22, 1.16, 'berry')), 'vanity cosmetics rose perfume', 'detail'],
]);

const sewer = districtSet('sewer', 'Sewer works', 'underground sewer maintenance drains tunnel', [
  ['grate', 'Circular access grate', 1.95, 1.95, () => mid(143, 143,
    rim(0, 0, 64, 'iron') + C(0, 0, 55, 'coal') + repeat(9, i => {
      const x = (i - 4) * 11, y = Math.sqrt(55 * 55 - x * x);
      return R(x - 3.5, -y, 7, y * 2, 'iron', 1);
    }) + repeat(2, i => rail(-49, i ? 18 : -25, 98, 8, 'iron')) + wheel(10, () => stud(0, -59, 2.7), 0, 0)), 'manhole drain iron grate', 'rug'],
  ['channel', 'Brick-lined runnel', 2.1, 3.56, () => mid(141, 229,
    R(-62, -107, 124, 214, 'pool', 1) + R(-41, -105, 82, 210, 'water', 1) +
    sides(0, 0, blocks(-63, -107, 1, 8, 'slate', 24, 26.75)) +
    L('M-26 -97Q-14 -64 -25 -34T-25 28T-29 94M19 -93Q31 -75 18 -32T23 21T18 91', '#b5e3d385', 2)), 'water river channel creek', 'rug', 'current'],
  ['sluice', 'Iron sluice gate', 2.9, 1.51, () => mid(198, 111,
    blocks(-90, -44, 9, 4, 'slate', 20, 22) + panel(-64, -42, 128, 84, 'iron', 'coal') +
    repeat(9, i => R(-52 + i * 12, -34, 8, 68, 'coal', 2)) +
    rail(-62, -8, 124, 16, 'iron') + wheelValve(0, 0, .92) + sides(0, 0, rail(-86, -46, 14, 92, 'iron'))), 'floodgate water valve pipes'],
  ['ladder', 'Rusty shaft ladder', 1, 2.85, () => mid(86, 220,
    sides(0, 0, rail(-32, -101, 11, 202, 'iron')) + repeat(9, i => rail(-29, -92 + i * 22, 58, 9, i % 3 ? 'iron' : 'terra'))), 'ladder descent climb maintenance iron'],
  ['valve', 'Red wheel stop valve', 1.63, 1.32, () => mid(151, 120,
    R(-64, -24, 128, 48, 'iron', 9) + sides(0, 0, R(-66, -33, 16, 66, 'brass', 3) + stud(-58, -22, 4) + stud(-58, 22, 4)) +
    C(0, 0, 46, 'slate') + wheelValve(0, 0, 1.25)), 'wheel pipe sluice control'],
  ['pump', 'Twin piston drainage pump', 2.65, 1.62, () => mid(191, 131,
    panel(-86, -54, 172, 108, 'coal', 'iron') + sides(0, 0, R(-62, -44, 33, 88, 'brass', 9) +
      repeat(4, i => R(-66, -41 + i * 24, 41, 10, 'iron', 2)) + R(-79, -9, 28, 18, 'terra', 3)) +
    gear(0, 0, 37, 'steel', 12) + wheelValve(0, 0, .69)), 'piston drainage steam machine pump', 'prop', 'steam'],
  ['bridge', 'Sewer maintenance catwalk', 1.44, 3.3, () => mid(119, 252,
    slats(89, 231, 15, 'walnut') + sides(0, 0, rail(-49, -117, 11, 234, 'iron') +
      repeat(7, i => stud(-44, -105 + i * 35, 3.5)))), 'bridge wood crossing walkway', 'rug'],
  ['tools', 'Pipe fitter’s spanner and bolts', 1.43, .86, () => mid(164, 103,
    G(-14, -5, P('M-11 -22Q-27 -26 -12 -42L-10 -25H5L10 -42Q23 -31 8 -19L6 25L12 36L2 45L-11 38L-6 28Z', 'steel') +
      L('M0 -15V23', glint, 2.3) + C(1, 35, 5, 'coal'), 68) +
    repeat(3, i => G(i * 19 + 10, i % 2 ? -15 : 21, poly(0, 0, 10, 6, 'brass') + C(0, 0, 4, 'coal')))), 'wrench spanner tool repair equipment', 'detail'],
  ['drain', 'Runoff drain and puddle', 1.9, 1.35, () => mid(166, 123,
    P('M-70 40Q-63 25 -40 25C-32 -6 -10 -32 26 -6Q71 6 69 29Q39 50 -11 43Q-35 60 -70 40Z', 'water', '#193f45', 1.4) +
    panel(-67, -50, 134, 56, 'coal', 'iron') + repeat(9, i => rail(-54 + i * 13, -42, 7, 41, 'iron')) +
    E(0, 24, 20, 7, 'none', '#b7eee8ab', 1.55)), 'water runoff puddle iron grate', 'rug', 'drip'],
  ['leak', 'Cracked waste pipe', 2.6, 1.35, () => mid(192, 113, R(-87, -32, 174, 56, 'iron', 12) +
    sides(0, 0, R(-69, -40, 17, 72, 'brass', 3)) + P('M-17 22L-7 -6L4 -1L8 -27L14 -4L4 13L16 23Z', 'coal') +
    P('M-8 9Q2 4 9 19L21 40Q0 52 -26 39Z', 'water') + L('M-4 16L-13 36M3 19L9 36', '#bef8ee', 1.9)), 'drain water broken pipe', 'prop', 'drip'],
  ['moss', 'Sewer moss and mushrooms', 1.65, 1.16, () => mid(167, 118,
    repeat(6, i => G(i * 21 - 52, Math.sin(i * 3.9) * 21, leaves(0, 0, .8, 'moss', 8, i * 20) +
      C(0, 0, 12, i % 2 ? 'emerald' : 'teal') + C(-5, -3, 3, 'pearl', 'none') + C(3, 4, 2, 'pearl', 'none')))), 'fungi plants damp cavern', 'rug', 'mist'],
]);
export const cityArt = [...quarters, ...civic, ...harbour, ...nightlife, ...sewer];
