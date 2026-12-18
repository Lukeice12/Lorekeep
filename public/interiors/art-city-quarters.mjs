import {
  C, E, G, L, P, R, book, bottle, cloth, cushion, flame, leaves, nails, pillow,
  planks, poly, quill, repeat, rim, roll, roundWood, star, stud, wheel,
} from './prop-ink.mjs';
import { hart, sun } from './prop-court.mjs';
import { bar, basket, crest, folded, glint, honey, ink, mid, oval, panel, rail, sides, slats, toast, worktop } from './art-homes-kit.mjs';
import { gear } from './art-cultures-craft.mjs';
import { hammer, stock, symbol } from './art-trades-stock.mjs';
import { blocks, bowl, canopy, coin, coins, crate, districtSet, dressedSign, fence, flower, painting, parcel, post, scale } from './art-city-kit.mjs';

const fountain = () => mid(220, 220,
  wheel(8, () => P('M-29 -65Q0 -127 29 -65L10 -31H-10Z', 'marble'), 0, 0) +
  wheel(8, () => P('M-23 -61Q0 -113 23 -61L9 -28H-9Z', 'water'), 0, 0) +
  rim(0, 0, 65, 'gold') + C(0, 0, 59, 'water') + wheel(8, i =>
    L('M0 -31Q-19 -47 0 -73M2 -31Q-11 -46 4 -70', '#e4ffebc4', 2.4) +
    E(0, -73, 8, 3.5, 'none', '#e9fff4d3', 1.5) + star(0, -52, i % 2 ? 3 : 5, 'pearl'), 0, 0) +
  rim(0, 0, 35, 'marble') + C(0, 0, 27, 'water') + sun(0, 0, .63));
const nobles = districtSet('nobles', 'Palace gardens', 'palace noble park garden courtyard', [
  ['fountain', 'Eight-petal court fountain', 4.8, 4.8, fountain, 'marble water plaza', 'prop', 'ripple'],
  ['parterre', 'Rose knot parterre', 4.2, 4.2, () => mid(186, 186, panel(-83, -83, 166, 166, 'stone', 'marble') +
    wheel(4, () => G(-38, -38, P('M-35 -35Q33 -38 28 25Q-39 39 -35 -35Z', 'jade') +
      L('M-29 -28Q23 -29 20 19Q-28 25 -29 -28Z', '#b2ca75', 4) + flower(-4, -4, 1.02)), 0, 0) +
    poly(0, 0, 24, 4, 'marble') + flower(0, 0, .77, 'plum')), 'hedge topiary roses', 'rug', 'petals'],
  ['planter', 'Balustrade rose box', 2.8, .96, () => mid(216, 79, panel(-99, -32, 198, 64, 'bark', 'marble') +
    repeat(5, i => flower(-72 + i * 36, Math.sin(i * 5) * 5, 1.04, i % 2 ? 'plum' : 'berry'))), 'flowers balcony'],
  ['wall', 'Marble baluster wall', 3.8, .88, () => mid(234, 58, R(-104, -13, 208, 26, 'marble', 1) +
    repeat(9, i => G(-80 + i * 20, 0, R(-6, -17, 12, 34, 'stone', 3) + C(0, 0, 8, 'marble'))) +
    sides(0, 0, post(-97, 0, .97, 'marble')) + crest(0, 0, .88)), 'ornamental fence marble'],
  ['bench', 'Curved garden seat', 2.95, 1.14, () => mid(216, 88, sides(0, 0, post(-83, 10, .97, 'marble')) +
    P('M-100 -8Q0 -64 100 -8L83 31Q0 -9 -83 31Z', 'marble') + L('M-96 -4Q0 -54 96 -4M-84 23Q0 -16 84 23', '#a28863', 1.8) +
    crest(0, -16, .91)), 'park seating stone'],
  ['gate', 'Sunburst palace gates', 4.6, 1.25, () => mid(264, 79, sides(0, 0,
    post(-104, 0, 1.21) + G(-48, 0, panel(-45, -17, 90, 34, 'coal', 'iron') +
      repeat(6, i => G(i * 14 - 35, 0, R(-3, -23, 6, 44, 'iron', 2) + poly(0, -23, 6, 4, 'gold'))))) +
    C(0, 0, 26, 'blue') + sun(0, 0, .78)), 'gate iron fence gold courtyard'],
  ['statue', 'Marble stag monument', 2.15, 2.1, () => mid(157, 151, poly(0, 0, 71, 8, 'slate', 22.5) +
    poly(0, 0, 63, 8, 'marble', 22.5) + rim(0, 0, 50, 'stone') + C(0, 0, 42, 'teal') + hart(0, 11, 1.26) +
    crest(0, 51, .84)), 'statue stag sculpture plaza'],
  ['canopy', 'Garden pavilion in silk', 4.2, 3.1, () => canopy('silk', 'linen', true), 'gazebo tent party'],
  ['portrait', 'Gilt landscape of the pass', 1.8, 1.45, () => mid(132, 108, painting(0, 0, 1.23)), 'painting frame art canvas', 'detail'],
  ['birdbath', 'Ivy garden birdbath', 1.45, 1.45, () => mid(128, 128,
    rim(0, 0, 50, 'marble') + C(0, 0, 43, 'water') + flower(-27, 24, 1) + flower(-39, 2, .75, 'plum') +
    E(7, -7, 17, 13, 'none', '#f7fff1ac', 1.6)), 'water ivy birds', 'prop', 'birds'],
  ['vase', 'Blue and gold garden urn', .95, .95, () => mid(114, 114, sides(0, 0, E(-40, 0, 11, 22, 'none', ink, 8) +
    E(-40, 0, 11, 22, 'none', '#e4aa59', 4)) + C(0, 0, 42, 'blue') +
    wheel(12, () => star(0, -34, 6, 'gold'), 0, 0) + C(0, 0, 25, 'gold') + C(0, 0, 18, 'pool')), 'pot vase porcelain'],
]);

const market = districtSet('market', 'Market square', 'market merchant shop fair bazaar', [
  ['tent', 'Striped spice pavilion', 4.1, 3.05, () => canopy('red', 'straw', true), 'market tent red'],
  ['produce', 'Greengrocer’s produce stand', 2.8, 1.5, () => worktop(200, 104,
    repeat(3, j => G((j - 1) * 59, 0, panel(-29, -41, 58, 76, 'bark', 'pine') +
      repeat(12, i => G((i % 3 - 1) * 15, -28 + Math.floor(i / 3) * 16,
        C(0, 0, 8, ['berry', 'leaf', 'amber'][j], ink, 1.2) + L('M-4 -1L-2 -5', glint, 1.3) +
        P('M0 -4Q2 -13 8 -8Z', 'jade', ink, .6)))))), 'fruit vegetables food stall'],
  ['spice', 'Dyed spice bowls', 2.65, 1.1, () => worktop(204, 74,
    repeat(4, i => bowl(-70 + i * 46, -3, .92, ['amber', 'terra', 'moss', 'red'][i]))), 'kitchen spice display'],
  ['awning', 'Blue market awning', 3, 2.15, () => canopy('blue', 'linen'), 'striped stall canvas shade'],
  ['stall', 'Bread stall under canvas', 3.15, 1.95, () => mid(223, 145, slats(202, 111, 6) +
    G(0, -33, repeat(8, i => G((i - 3.5) * 25, 0, P('M-13 -24H13V12Q0 42 -13 12Z', i % 2 ? 'linen' : 'moss')))) +
    repeat(4, i => G(-73 + i * 49, 26, basket(0, 0, .66) + toast(0, 0, .89, -21))) + rail(-102, 47, 204, 11)), 'bakery bread counter'],
  ['scale', 'Market brass weighing scale', 1.2, .89, () => mid(120, 94, scale(0, 0, 1.1) +
    coin(-33, 5, 'gold', 6) + coin(-26, 13, 'steel', 5)), 'balance weights trade', 'detail'],
  ['sign', 'Market day hanging scales', 1.6, 1.3, () => dressedSign('red', scale(0, 5, .76)), 'shop sign trade', 'prop', 'sign'],
  ['basket', 'Handwoven market baskets', 1.5, 1.1, () => mid(157, 115, basket(-28, -10) + basket(24, 14, 1.08) +
    bar('M-12 9Q14 -37 59 16', 'straw', 5)), 'wicker shopping'],
  ['cloth', 'Merchant’s rainbow fabric rolls', 1.9, 1.05, () => worktop(171, 82,
    repeat(6, i => G((i - 2.5) * 24, -2, R(-11, -29, 22, 56, ['red', 'silk', 'linen', 'moss', 'violet', 'blue'][i], 5) +
      E(0, 25, 10, 4, 'paper') + E(0, 25, 5, 2, 'bark', 'none') + R(-12, -6, 24, 11, 'gold', 1), 6))), 'textile rolls bolts cloth tailoring'],
  ['queue', 'Rope queue barrier', 3.15, .81, () => mid(229, 65, bar('M-94 -11Q-42 34 0 -11Q42 34 94 -11', 'velvet', 8) +
    repeat(3, i => G(i * 94 - 94, -11, C(0, 0, 14, 'iron') + stud(0, 0, 9)))), 'crowd line waiting gate rope'],
  ['coins', 'Scattered market coppers', .77, .57, () => mid(126, 92, coins(0, 0, 11, 2)), 'money payment copper', 'detail'],
]);

const commerce = districtSet('commerce', 'Merchant quarter', 'trade merchant commerce street shop', [
  ['counter', 'Trading house accounts counter', 3.55, 1.4, () => worktop(235, 87,
    parcel(-69, 0, 1.07, 6) + book(2, -2, .86, 4) + quill(50, 1, .82) + coins(84, 1, 6, .76), 'walnut'), 'ledger office desk'],
  ['courier', 'Dispatch satchels and post', 1.5, 1.05, () => mid(151, 110, symbol('outfitter', -36, 0, 1.23, -12) +
    roll(14, -22, 1.19, 13) + parcel(26, 11, 1.06, -13)), 'mail letters delivery parcels'],
  ['sign', 'Winged courier plaque', 1.6, 1.23, () => dressedSign('teal', sides(0, 0, P('M-5 15Q-40 7 -39 -16L-15 -4L-1 -8Z', 'bone') +
    L('M-35 -8L-11 5M-31 0L-13 9', '#996738', 1.3)) + roll(0, 4, .94, -16)), 'messenger post office letter', 'prop', 'sign'],
  ['parcel', 'Sealed parcel with crossed cord', .97, .81, () => mid(125, 99, parcel(0, 0, 1.73, 5)), 'package post mail', 'detail'],
  ['awning', 'Tailor’s scalloped awning', 3.3, 2.25, () => canopy('violet', 'silk'), 'shop front shade cloth'],
  ['podium', 'Street auction podium', 2.1, 1.5, () => mid(153, 113, panel(-68, -47, 136, 94, 'walnut', 'brass', 13) +
    cloth(-30, -37, 60, 85, 'red') + book(-19, -3, .74, -7) + symbol('auction', 31, -6, .88) + crest(0, 35, .76)), 'auctioneer speech lectern'],
  ['booth', 'Covered toll booth', 2.3, 2, () => mid(174, 145, panel(-78, -61, 156, 122, 'bark', 'oak') +
    G(0, -17, cushion(-25, -26, 50, 54, 'moss')) + planks(-73, 7, 146, 47, 3) +
    roll(-37, 28, .84, 4) + coins(31, 31, 7, .84) + sides(0, 0, post(-67, -51, .69))), 'gate tax customs toll'],
  ['register', 'Counting till with brass keys', 1.21, .94, () => mid(143, 111, panel(-61, -46, 122, 92, 'brass', 'bark', 11) +
    R(-48, -35, 96, 20, 'coal', 3) + repeat(6, i => R(-40 + i * 14, -32, 10, 14, 'paper', 1)) +
    repeat(21, i => C((i % 7 - 3) * 14, -3 + Math.floor(i / 7) * 13, 5.3, i % 4 ? 'bone' : 'red', ink, 1.25)) +
    rail(-52, 32, 104, 8, 'iron')), 'cash register till money', 'detail'],
  ['ledger', 'Ledger with a running tab', 1.24, .93, () => mid(143, 105, book(-9, -4, 1.44) + coins(28, 17, 7) + quill(42, -4, .81)), 'accounts paper book ink', 'detail'],
  ['directory', 'Four-way street fingerpost', 1.94, 1.65, () => mid(153, 130, C(0, 0, 21, 'iron') +
    wheel(4, i => G(0, 0, P('M-10 -4H10V-38L0 -53L-10 -38Z', i % 2 ? 'oak' : 'pine') +
      L('M-5 -32L0 -40L5 -32M0 -37V-19', ink, 1.9)), 0, 0, 24) + stud(0, 0, 11)), 'signpost road direction arrows'],
  ['bales', 'Bales ready for collection', 2.13, 1.5, () => mid(169, 122, parcel(-36, -21, 1.16, -7, 'linen') +
    parcel(36, -18, 1.19, 5, 'straw') + parcel(-22, 24, 1.12, 9, 'leather') + parcel(37, 27, 1.06, -6, 'linen')), 'cargo freight warehouse'],
]);

const residential = districtSet('residential', 'Neighbourhood', 'home neighbourhood street family', [
  ['well', 'Winding village well', 2.38, 2.38, () => mid(159, 159, rim(0, 0, 67, 'stone') +
    wheel(16, () => P('M-12 -61H12L9 -43H-9Z', 'stone', ink, 1.25), 0, 0) + C(0, 0, 43, 'pool') +
    sides(0, 0, post(-55, 0, .71)) + rail(-66, -6, 132, 12, 'oak') +
    repeat(7, i => R(-17 + i * 5, -12, 5, 24, 'straw', 1, ink, 1)) + bar('M0 10V34L24 42', 'straw', 3.2) + bowl(25, 37, .88, 'water')), 'village water bucket', 'prop', 'ripple'],
  ['bench', 'Slatted boulevard bench', 2.65, 1, () => mid(198, 80, sides(0, 0, R(-77, -34, 13, 67, 'iron', 4)) +
    planks(-91, -24, 182, 49, 4, 'pine') + rail(-93, -31, 186, 11) + nails(-70, -12, 140, 27)), 'park seat wood'],
  ['tree', 'Blossoming street tree in grille', 2.45, 2.45, () => mid(161, 161, panel(-54, -54, 108, 108, 'iron', 'stone') +
    C(0, 0, 45, 'coal') + wheel(16, () => R(-2, -43, 4, 37, 'iron', 1), 0, 0) +
    wheel(6, i => G(0, -33, flower(0, 0, 1.51, i % 2 ? 'plum' : 'pearl')), 0, 0) + leaves(0, 0, 1.23)), 'tree park spring flowers', 'prop', 'petals'],
  ['planter', 'Window box with kitchen herbs', 2.04, .81, () => mid(175, 74, panel(-80, -28, 160, 56, 'bark', 'terra') +
    repeat(4, i => leaves(-56 + 37 * i, 0, .82 + i % 2 * .18, i % 2 ? 'moss' : 'jade', 8, i * 19))), 'plant herb garden'],
  ['clothesline', 'Washing strung between posts', 4.35, 1.25, () => mid(276, 91,
    bar('M-119 -22Q0 10 119 -22', 'straw', 3) + sides(0, 0, post(-119, -22, .71)) +
    repeat(5, i => G((i - 2) * 43, -9 - (i - 2) ** 2 * 2.8, P(i % 2 ?
      'M-14 -1H14L18 37L1 33L-16 38Z' : 'M-8 0L-21 8L-17 19L-12 17V40H13V17L18 20L22 7L8 -1Q0 11 -8 0Z',
      ['linen', 'red', 'moss', 'linen', 'blue'][i]) + L('M-9 13L-7 32M7 11L9 30', glint, 1.3) +
      sides(0, 0, R(-11, -5, 4, 11, 'pine', 1)), i * -5 + 10))), 'laundry clothes alley'],
  ['steps', 'Worn doorstep with flowerpot', 2.39, 1.15, () => mid(177, 88, repeat(3, i =>
    R(-60 - i * 9, -36 + i * 24, 120 + 18 * i, 24, 'stone', 4)) + C(-49, -10, 21, 'terra') + flower(-49, -10, .95)), 'stairs stone entrance'],
  ['fence', 'Whitewashed picket fence', 3.2, .95, () => fence(10, 'linen'), 'boundary garden wood'],
  ['mailbox', 'Letterbox with raised flag', 1.15, .96, () => mid(128, 103, panel(-45, -31, 90, 65, 'blue', 'walnut', 23) +
    R(-34, -13, 68, 13, 'coal', 3) + parcel(0, 1, .71, -9) + bar('M31 13L44 -37', 'iron', 4) + P('M43 -38H57V-21H39Z', 'red') + stud(31, 13, 4)), 'mail post envelope'],
  ['shutters', 'Pair of green shutters', 2, .79, () => mid(177, 74, sides(0, 0, panel(-82, -30, 79, 60, 'moss') +
    repeat(5, i => R(-74, -21 + i * 9, 63, 7, 'jade', 1, ink, 1)) + stud(-10, 0, 3))), 'window wooden'],
  ['doormat', 'Rush doorstep mat', 1.4, .83, () => mid(134, 83, R(-57, -34, 114, 68, 'straw', 3) +
    L(repeat(21, i => `M${i * 5 - 50} -27v54`), '#705237a0', 1.1) + R(-51, -29, 102, 58, 'none', 2, '#735035', 3) +
    crest(0, 0, 1.23, 'walnut')), 'rug reed woven doorway', 'rug'],
  ['bucket', 'Rain pail with a loose handle', .83, .91, () => mid(94, 100, rim(0, 4, 37, 'oak') + C(0, 4, 29, 'water') +
    bar('M-36 4Q-4 -61 36 4', 'iron', 3.6) + R(-13, -32, 26, 8, 'walnut', 3)), 'pail leak water', 'prop', 'drip'],
]);
const financial = districtSet('financial', 'Banks & courts', 'financial council judge palace law clerk bank', [
  ['exchange', 'Money changer’s counting board', 2.8, 1.5, () => worktop(191, 99,
    panel(-81, -34, 91, 67, 'teal') + repeat(3, i => G(-65 + i * 27, -2,
      repeat(4, j => coin(0, j * 11 - 15, ['gold', 'steel', 'brass'][i], 8)))) +
    scale(49, 0, .74) + coins(58, 18, 5, .61), 'walnut'), 'money exchange banker scales gold currency'],
  ['vault', 'Vault door with locking wheel', 2.2, 2.2, () => mid(149, 149,
    panel(-65, -65, 130, 130, 'iron', 'coal', 9) + rim(0, 0, 52, 'steel') +
    wheel(8, () => R(-5, -57, 10, 52, 'iron', 2) + stud(0, -53, 3.4), 0, 0) +
    C(0, 0, 32, 'none', ink, 12) + C(0, 0, 32, 'none', '#ba8745', 8) + gear(0, 0, 21) +
    nails(-57, -57, 114, 114, 3.3)), 'safe vault bank treasure metal'],
  ['council', 'Round council chamber table', 5.2, 5.2, () => mid(240, 240,
    wheel(8, () => G(0, -94, cushion(-21, -19, 42, 42, 'velvet') + rail(-21, -20, 42, 8)), 0, 0) +
    roundWood(0, 0, 77, 9) + wheel(8, i => G(0, -55, i % 2 ? roll(0, 0, .68) : book(0, 0, .41)), 0, 0) +
    C(0, 0, 31, 'blue', honey, 2) + sun(0, 0, .81)), 'meeting senate round table chairs'],
  ['judge', 'High court bench and seal', 4.1, 1.87, () => mid(254, 121,
    panel(-118, -49, 236, 97, 'walnut', 'brass', 13) + cloth(-48, -42, 96, 93, 'blue') + scale(0, 0, .88) +
    roll(-78, -8, .97, -14) + roll(-81, 11, .94, 4) + symbol('auction', 76, -1, 1.19) + crest(0, 42, .71)), 'judge gavel court magistrate'],
  ['witness', 'Witness box and oath book', 2.05, 1.7, () => mid(165, 133,
    slats(142, 108, 6, 'walnut') + sides(0, 0, rail(-73, -55, 13, 110)) +
    cushion(-28, -42, 56, 56, 'blue') + rail(-76, 11, 152, 39, 'oak') + book(24, 27, .61, -8)), 'trial court witness stand'],
  ['jury', 'Jury gallery seats', 4.2, 1.67, () => mid(266, 111,
    panel(-124, -45, 248, 92, 'walnut') + repeat(5, i => G(i * 46 - 92, 0,
      cushion(-21, -34, 42, 43, 'moss') + R(-24, -27, 6, 40, 'oak', 2))) +
    rail(-123, 13, 246, 26, 'oak') + repeat(3, i => roll(-81 + i * 82, 25, .79, i % 2 ? 3 : -7))), 'court seating pew bench'],
  ['desk', 'Notary’s writing bureau', 2.5, 1.38, () => worktop(180, 96,
    book(-12, -1, 1.04, -8) + quill(54, 2, .95) + roll(-65, -2, 1.1, 83) + C(24, 19, 7, 'velvet')), 'clerk records paperwork'],
  ['scales', 'Bronze scales of justice', 1.5, 1.13, () => mid(144, 106, oval(64, 43, 'slate', 'gold') +
    scale(0, -1, 1.11)), 'law justice holy symbol'],
  ['ballot', 'Council ballot box', 1.12, .91, () => mid(142, 112, panel(-62, -45, 124, 90, 'walnut', 'brass') +
    R(-37, -13, 74, 13, 'coal', 3) + G(5, -19, R(-18, -18, 36, 34, 'paper', 1) + star(0, -5, 9, 'red'), 7) +
    crest(0, 22, .83) + nails(-55, -37, 110, 75, 3)), 'vote election lock box'],
  ['coffer', 'Treasury strongbox and ingots', 1.84, 1.22, () => worktop(161, 98,
    repeat(8, i => G((i % 4 - 1.5) * 32, i < 4 ? -20 : 13,
      R(-14, -14, 28, 29, 'gold', 3) + R(-11, -11, 22, 21, 'brass', 2, honey, 1.5) + star(0, -1, 7))) +
    R(-18, 31, 36, 16, 'iron', 2) + stud(0, 39, 4), 'iron'), 'gold chest treasure bank money'],
  ['coins', 'Sorted stacks of sovereigns', .95, .77, () => mid(141, 112,
    repeat(3, i => G((i - 1) * 39, i === 1 ? -14 : 7, repeat(4 + i, j => coin(0, 19 - j * 5, ['brass', 'gold', 'steel'][i], 19))))), 'silver gold money', 'detail'],
]);

const industrial = districtSet('industrial', 'Industrial yards', 'industrial factory workshop smithy materials', [
  ['forge', 'Tuyere forge and iron grate', 2.65, 2.05, () => mid(177, 139,
    blocks(-78, -57, 6, 6, 'slate', 26, 19) + panel(-57, -41, 114, 82, 'coal', 'iron') +
    repeat(12, i => poly(-39 + i % 4 * 25, -25 + Math.floor(i / 4) * 22, 12, 6, i % 3 ? 'fire' : 'iron', i * 17)) +
    repeat(6, i => R(-46 + i * 17, -34, 6, 68, 'iron', 2)) + flame(-22, 3, 1.38) + flame(11, -4, 1.58)), 'fire coals heat', 'prop', 'embers', 'forge'],
  ['foundry', 'Foundry crucible and spout', 2.1, 2.15, () => mid(160, 164,
    P('M-16 45L0 75L16 45Z', 'iron') + sides(0, 0, R(-70, -21, 21, 42, 'iron', 3)) +
    rim(0, -5, 59, 'iron') + C(0, -5, 48, 'coal') + C(0, -5, 43, 'fire') +
    L('M-36 2Q-27 -9 -6 -3T35 -8M-31 13Q-13 9 2 17T31 11', '#ffed99', 3.2) + flame(-4, -11, 1.49)), 'molten metal factory furnace', 'prop', 'embers', 'forge'],
  ['workbench', 'Ironworker’s vice bench', 2.96, 1.36, () => worktop(214, 91,
    G(-54, 0, panel(-34, -26, 68, 51, 'iron') + rail(-6, -33, 12, 66, 'brass') +
      sides(0, 0, R(-27, -27, 17, 54, 'steel', 4))) + hammer(26, -1, -24, 1.16) + gear(72, -4, 23, 'iron')), 'smith work table tools'],
  ['pipes', 'Manifold of copper pipes', 3.2, 1.21, () => mid(229, 91, repeat(3, i => G(0, i * 22 - 22,
    R(-103, -10, 206, 20, i % 2 ? 'brass' : 'terra', 6) + L('M-94 -6H94', glint, 1.35) +
    repeat(4, j => R(-90 + j * 57, -12, 13, 24, 'iron', 2)))) + gear(0, 0, 24)), 'pipe factory copper', 'prop', 'steam'],
  ['chimney', 'Brick factory smokestack', 1.83, 1.83, () => mid(138, 138, rim(0, 0, 61, 'iron') +
    wheel(14, () => P('M-12 -54H12L8 -34H-8Z', 'terra', ink, 1.6), 0, 0) + C(0, 0, 34, 'coal') + C(0, 0, 27, '#131119')), 'chimney soot smoke', 'prop', 'smoke'],
  ['barrels', 'Oil drums on a skid', 2.5, 1.38, () => mid(189, 111, slats(172, 91, 6) +
    repeat(3, i => G((i - 1) * 51, i % 2 ? -13 : 11, rim(0, 0, 28, 'iron') + C(0, 0, 20, 'coal') +
      C(9, -9, 6, 'brass') + stud(9, -9, 3)))), 'oil barrel factory storage'],
  ['bricks', 'Stack of fired bricks', 1.86, 1.28, () => mid(151, 110, blocks(-63, -32, 5, 5, 'terra', 25, 16) +
    G(-11, -12, blocks(-48, -31, 4, 4, 'terra'), -4)), 'kiln construction clay'],
  ['timber', 'Yard timber strapped in bundles', 3.3, 1.15, () => mid(231, 84, repeat(5, i =>
    G(Math.sin(i * 5) * 5, i * 13 - 26, planks(-99, -7, 198, 14, 1, i % 2 ? 'oak' : 'pine'), i % 2 ? -.65 : 1)) +
    sides(0, 0, rail(-69, -36, 10, 72, 'iron'))), 'lumber planks wood builder'],
  ['toolbox', 'Riveter’s open tool chest', 1.49, .9, () => worktop(155, 88, hammer(-31, 0, 22) +
    gear(12, -4, 23, 'iron') + gear(45, 9, 16, 'brass') + rail(-70, 27, 140, 10, 'walnut'), 'bark'), 'workshop tools parts', 'detail'],
  ['coal', 'Loose coal scuttle', 1.22, 1.11, () => mid(119, 113, P('M-44 -41L29 -21L44 20L13 43L-28 33L-41 0Z', 'iron') +
    repeat(16, i => poly(Math.sin(i * 4.2) * 24 - 4, Math.cos(i * 5) * 25, 9 + i % 4, 6, i % 3 ? 'coal' : 'slate', i * 23))), 'fuel soot blacksmith'],
  ['slag', 'Clinker and metal shavings', 1.54, 1.13, () => mid(151, 112,
    repeat(24, i => poly(Math.sin(i * 4) * 53, Math.cos(i * 3.5) * 36, 3 + i % 9, 5, ['coal', 'slate', 'iron'][i % 3], i * 13, ink, 1)) +
    gear(13, 8, 14, 'steel')), 'debris scrap factory rubble', 'rug'],
]);

const slums = districtSet('slums', 'Back alleys', 'poor slums alley abandoned worn', [
  ['lean-to', 'Patchwork alley lean-to', 3.1, 2.22, () => mid(207, 151,
    sides(0, 0, rail(-88, -64, 13, 128, 'bark')) + slats(181, 108, 7, 'walnut') +
    P('M-91 -56L-13 -52L75 -61L83 11L43 44L21 23L-41 53L-68 39L-96 54Z', 'moss') +
    L('M-85 -48L-63 25M-79 -50L-42 33M56 -47L34 11M-8 -43L12 3', glint, 1.4) +
    G(-20, -8, R(-23, -18, 46, 36, 'leather', 1) + nails(-19, -13, 38, 26), 12) + rail(-92, -61, 184, 10, 'bark')), 'canopy shack tarp'],
  ['patches', 'Sackcloth roof patches', 1.6, 1.32, () => mid(146, 121, folded(-25, -12, 1.72, 'moss', -11) +
    G(20, 12, R(-34, -27, 68, 54, 'leather', 3) + L(repeat(8, i => `M${-28 + i * 8} -30v9M${-28 + i * 8} 22v8`), honey, 1.8), 11)), 'rag fabric patch', 'detail'],
  ['leaning-fence', 'Crooked alley barricade', 3.25, 1.02, () => mid(219, 81,
    repeat(9, i => G((i - 4) * 22, 0, R(-8, -29, 16, 59, i % 2 ? 'oak' : 'walnut', 1) +
      L('M-5 -24V25', glint, 1.2), Math.cos(i * 2.4) * 12)) + G(0, 2, rail(-101, -5, 202, 11, 'bark'), -6)), 'fence boundary wood'],
  ['fire', 'Warming fire in a drum', 1.22, 1.22, () => mid(121, 121, rim(0, 0, 49, 'iron') +
    C(0, 0, 42, 'coal') + wheel(7, i => G(0, -13, R(-7, -21, 14, 32, i % 2 ? 'walnut' : 'bark', 3), 28), 0, 0) +
    flame(-12, 7, 1.54) + flame(10, -5, 1.84)), 'fire barrel street heat', 'prop', 'embers', 'brazier'],
  ['bedding', 'Blankets on stiff straw', 1.27, 2.2, () => mid(107, 181, R(-43, -78, 86, 156, 'straw', 12) +
    L(repeat(15, i => `M${-35 + i * 5} -67l${i % 3 - 1} 135`), '#845131', 1.1) +
    pillow(1, -50, 60, 31, 11) + P('M-38 -23L-6 -30L8 -18L31 -20L39 49L16 67L-13 60L-34 70Z', 'moss') +
    G(-1, 18, folded(0, 0, 1.23, 'leather', 16))), 'poor bedroom mat bedroll sleep'],
  ['crate', 'Splintered fruit crate', 1.39, 1.16, () => mid(134, 116, crate(-4, 0, 1.42, -4) +
    P('M-36 -29L6 -34L-6 -17L26 -4L13 6L23 22L-15 18L-6 7L-29 1Z', 'bark') + C(9, 5, 9, 'berry') +
    G(9, -3, rail(-50, -5, 100, 10, 'pine'), -34)), 'broken box wood crate'],
  ['refuse', 'Back alley refuse pile', 2.1, 1.45, () => mid(176, 127,
    repeat(18, i => poly(Math.sin(i * 4.2) * 62, Math.cos(i * 3.7) * 43, 4 + i % 8, 5, i % 2 ? 'bark' : 'stone', i * 21)) +
    basket(-28, 3, .92) + bottle(-29, 1, 1.4) + folded(24, -7, 1.27, 'leather', -17) + gear(31, 15, 14, 'iron')), 'garbage dirt rubbish debris', 'rug'],
  ['stash', 'Thief’s loose paving stone', 1.85, 1.27, () => mid(153, 113, panel(-65, -39, 130, 78, 'bark', 'stone') +
    coins(-24, -1, 10, 1.23) + G(30, 0, R(-31, -42, 62, 84, 'stone', 3) +
      L('M-22 -37L-17 -2L-5 4L-13 16', '#675749', 1.4), 8)), 'hidden gold cache smuggler'],
  ['dice', 'Bone dice on an upturned lid', 1.11, 1.1, () => mid(124, 123, roundWood(0, 0, 52) +
    sides(0, 0, G(-16, 5, R(-13, -13, 26, 26, 'bone', 4) +
      C(-6, -6, 2.8, 'coal', 'none') + C(6, 6, 2.8, 'coal', 'none') + C(0, 0, 2.8, 'coal', 'none'), 16)) + coins(0, -25, 4, .61)), 'game gambling dice tavern', 'detail'],
  ['notice', 'Rain-damaged notices', 1.5, 1.09, () => mid(139, 103, slats(122, 85, 4, 'bark') +
    repeat(3, i => G((i - 1) * 34, i % 2 ? -5 : 6, P('M-19 -28H19V18L6 27L-1 16L-13 23L-19 18Z', 'paper') +
      L('M-12 -12H13M-12 -6H10M-12 0H13M-12 6H2', '#825333', 1.4) + stud(0, -24, 3), i * 7 - 7))), 'notice board posters bills'],
  ['boots', 'Abandoned boot and scraps', .98, .83, () => mid(128, 109, G(-19, 1,
    P('M-24 -21Q-13 -38 17 -31L20 16Q17 44 -12 34L-23 23Z', 'leather') + E(0, 17, 18, 14, 'coal') +
    L('M-16 -21L8 -10L-12 0M6 -24L-16 -12L5 -2', honey, 1.8), -23) + folded(26, 0, 1.1, 'moss', 18)), 'shoe rag lost clothes', 'detail'],
]);

export const quarters = [...nobles, ...market, ...commerce, ...residential, ...financial, ...industrial, ...slums];
