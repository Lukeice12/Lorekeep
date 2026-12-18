import {
  C, E, G, L, P, R, book, cloth, cushion, nails,
  planks, poly, quill, repeat, rim, roll, roundWood, star, stud, taper, wheel,
} from './prop-ink.mjs';
import { hart, sun } from './prop-court.mjs';
import { bar, crest, honey, ink, mid, oval, panel, rail, sides, slats, tufted, worktop } from './art-homes-kit.mjs';
import { jewel } from './art-cultures-craft.mjs';
import { chart, flask, helm, stock, sword, symbol } from './art-trades-stock.mjs';
import { canopy, coins, districtSet, fence, flag, flower, painting, post, stacks } from './art-city-kit.mjs';

const target = (x, y) => G(x, y, rim(0, 0, 32, 'walnut') + repeat(4, i =>
  C(0, 0, 26 - i * 6, i % 2 ? 'red' : 'linen', ink, 1.1)));
const arrow = (x, y, a, s = 1) => G(x, y, bar('M0 -29V27', 'pine', 3) +
  P('M0 -39L-6 -23L0 -26L6 -23Z', 'steel', ink, 1) + P('M-6 28L-6 17L0 12L6 17V28L0 23Z', 'red', ink, 1.2), a, s);
const military = districtSet('military', 'Garrison', 'soldier military barracks guard fort', [
  ['palisade', 'Sharpened garrison palisade', 3.6, 1.1, () => fence(11, 'oak', true), 'wall wood stake fort gate'],
  ['watch', 'Sentry lookout platform', 3.15, 3.15, () => mid(174, 174, slats(142, 142, 9) +
    wheel(4, () => rail(-73, -74, 146, 12, 'walnut') + post(-66, -66, .91, 'oak'), 0, 0) +
    G(-22, 21, cushion(-21, -19, 42, 42, 'leather'), 22) + helm(30, -23, .79) + sword(30, 18, 30, .88)), 'watchtower tower roof post'],
  ['weapon-rack', 'Guardroom halberd rack', 2.95, 1.46, () => mid(209, 113,
    sides(0, 0, rail(-85, -36, 12, 72)) + rail(-95, -20, 190, 15) + rail(-95, 20, 190, 15) +
    repeat(5, i => G((i - 2) * 32, 0, R(-3, -34, 6, 79, 'pine', 2) +
      P('M0 -48L7 -34H15Q5 -25 16 -18L-4 -24L-13 -21L-9 -29L-15 -34L-6 -33Z', 'steel') +
      R(-6, -23, 12, 7, 'brass', 1) + stud(0, 26, 3)))), 'arms polearm axe spear weapon stand'],
  ['targets', 'Archery range targets', 3.8, 1.45, () => mid(241, 97, rail(-108, -12, 216, 24) +
    repeat(3, i => target((i - 1) * 75, 0)) + arrow(-52, 6, -67, .68) + arrow(11, 12, -38, .68)), 'archer bullseye training bow'],
  ['training', 'Quintain and padded arms', 2.55, 1.46, () => mid(196, 123, roundWood(0, 0, 48) +
    G(0, 0, rail(-84, -8, 168, 16, 'oak') + stock('armourer', 0, -63, 0, .97) +
      R(49, -19, 35, 38, 'leather', 12) + L('M57 -12L75 12M57 12L75 -12', honey, 2.2), -15) +
    C(0, 0, 15, 'iron') + stud(0, 0, 8)), 'training dummy joust practice'],
  ['table', 'Commander’s campaign table', 3.75, 1.85, () => worktop(214, 100,
    chart(-8, -4, 1.71, 3) + roll(-78, 0, 1.11, 81) + helm(70, 5, 1.02) +
    repeat(5, i => G(-33 + 12 * i, Math.sin(i * 5) * 17, C(0, 0, 6, i % 2 ? 'red' : 'blue') + stud(0, 0, 2)))), 'map warfare command desk tactics'],
  ['banner', 'Crimson stag war standard', 2.1, 1.36, () => flag('velvet', hart(-3, 5, .82)), 'flag heraldry banner', 'prop', 'flag'],
  ['shield', 'Blue pavise and sword', 1.45, 1.57, () => mid(126, 138,
    P('M-44 -52Q0 -38 44 -52V7Q41 35 0 59Q-41 35 -44 7Z', 'iron') +
    P('M-37 -43Q0 -32 37 -43V6Q34 31 0 50Q-34 31 -37 6Z', 'blue', honey, 2) +
    star(0, 0, 26, 'gold', 6) + sword(4, -1, 38, 1.79)), 'armour guard protection'],
  ['stocks', 'Town square pillory', 2.67, 1.06, () => mid(204, 89,
    sides(0, 0, post(-79, 0, .95, 'oak')) + planks(-87, -20, 174, 40, 2, 'oak') +
    C(0, 0, 16, 'coal') + sides(0, 0, C(-43, 0, 10, 'coal') + rail(-70, -24, 11, 48, 'iron'))), 'prison stocks punishment jail'],
  ['tent', 'Officer’s field pavilion', 4.65, 3.2, () => canopy('blue', 'velvet', true), 'army camp tent'],
  ['quiver', 'Quiver and red-fletched arrows', .8, 1.15, () => mid(107, 148, repeat(6, i => arrow(i * 5 - 12, -25, i * 7 + 162, 1.28)) +
    P('M-23 -17H23L16 57Q0 68 -16 57Z', 'leather') + R(-24, -18, 48, 9, 'brass', 2) +
    G(0, 7, crest(0, 0, .62)) + rail(-15, 49, 30, 7, 'brass')), 'ammunition archery bow', 'detail'],
]);

const pew = (w, n) => mid(w + 30, 83, slats(w, 55, 3, 'walnut') + rail(-w / 2 - 3, -31, w + 6, 12, 'oak') +
  sides(0, 0, rail(-w / 2 - 5, -34, 13, 68) + stud(-w / 2 + 1, -28, 4)) +
  repeat(n, i => G((i - (n - 1) / 2) * (w - 20) / n, 5, cushion(-22, -19, 44, 44, 'red', false))));
const religion = districtSet('religion', 'Temple', 'temple worship religion church cathedral altar', [
  ['altar', 'Sun cathedral high altar', 3.8, 1.92, () => mid(232, 126,
    panel(-107, -48, 214, 96, 'marble', 'gold', 11) + cloth(-42, -51, 84, 106, 'velvet') + sun(0, -1, 1.17) +
    sides(0, 0, G(-76, -6, taper(0, 0, 1.46) + taper(15, 24, .81) + taper(-15, 21, .76))) +
    crest(0, 44, .75)), 'sun chapel candles prayer', 'prop', undefined, 'altar'],
  ['pew', 'Five-seat cathedral pew', 4.3, 1.14, () => pew(265, 5), 'seating church bench row'],
  ['prayer', 'Kneeler and prayer book', 1.29, 1.57, () => mid(121, 145,
    sides(0, 0, rail(-46, -56, 12, 114, 'walnut')) + rail(-49, -57, 98, 46, 'oak') +
    book(0, -34, .84) + tufted(0, 32, 93, 44, 'blue') + crest(0, 5, .73)), 'prayer stall kneeling seat book'],
  ['confessional', 'Two-sided confessional', 2.5, 1.77, () => mid(190, 140,
    panel(-87, -62, 174, 124, 'bark', 'walnut', 14) + sides(0, 0, cushion(-72, -43, 55, 64, 'velvet')) +
    R(-10, -56, 20, 108, 'oak', 3) + repeat(10, i => R(-5, i * 10 - 49, 10, 5, 'coal', 1)) +
    sides(0, 0, repeat(6, i => R(-81 + i * 12, 28, 15, 29, 'violet', 7, ink, 1.3))) + star(0, -48, 11, 'gold', 6)), 'chapel priest confession booth curtain'],
  ['font', 'Scalloped baptism font', 1.82, 1.82, () => mid(137, 137, wheel(8, () =>
    E(0, -42, 19, 19, 'marble') + star(0, -52, 5), 0, 0) + rim(0, 0, 43, 'gold') +
    C(0, 0, 36, 'water') + flower(23, 14, .61, 'pearl')), 'water marble holy', 'prop', 'ripple'],
  ['reliquary', 'Jeweled saint’s reliquary', 1.73, 1.14, () => mid(170, 114,
    panel(-76, -43, 152, 86, 'gold', 'brass', 14) + panel(-62, -33, 124, 66, 'velvet', 'gold') +
    sides(0, 0, E(-43, 0, 13, 24, 'gold') + jewel(-43, 0, 10, 'plum')) + sun(0, 0, .83) + nails(-68, -35, 136, 70, 4)), 'holy saint relic chest treasure'],
  ['roses', 'Votive flowers and offerings', 1.83, .91, () => mid(166, 87,
    G(0, 4, oval(72, 32, 'velvet')) + sides(0, 0, flower(-42, 0, 1.16)) + coins(0, 2, 9, .92)), 'prayer temple rose bowl coins', 'detail'],
  ['symbol', 'Silver star holy symbol', .91, .91, () => mid(116, 116,
    C(0, -36, 14, 'none', ink, 9) + C(0, -36, 14, 'none', '#ddcdad', 5) + C(0, 8, 36, 'blue', honey, 3) +
    star(0, 8, 43, 'steel', 8) + jewel(0, 8, 14, 'crystal')), 'holy icon pendant amulet', 'detail'],
  ['lectern', 'Winged brass gospel stand', 1.83, 1.4, () => mid(167, 133,
    sides(0, 0, P('M-12 32Q-75 24 -74 -47Q-55 -18 -14 -21Z', 'gold') +
      L('M-65 -28L-25 0M-60 -14L-25 10M-53 0L-27 21', '#9c5c2f', 1.8)) +
    panel(-48, -39, 96, 78, 'walnut', 'brass') + book(0, -4, 1.09) + crest(0, 37, .82)), 'priest podium book altar'],
  ['mosaic', 'Rose window floor mosaic', 4.1, 4.1, () => mid(197, 197, rim(0, 0, 91, 'stone') + C(0, 0, 84, 'blue') +
    wheel(12, i => P('M0 -79Q-28 -56 0 -18Q28 -56 0 -79Z', i % 2 ? 'teal' : 'violet', honey, 1.85) +
      jewel(0, -54, 10, i % 2 ? 'crystal' : 'plum') + star(0, -32, 6), 0, 0) +
    rim(0, 0, 26, 'gold') + sun(0, 0, .59)), 'inlay marble glass cathedral tile', 'rug', 'sunbeam'],
  ['incense', 'Incense burner and chains', 1.15, 1.15, () => mid(125, 125,
    wheel(3, () => G(0, -6, repeat(4, i => E(0, i * -11 - 11, 6, 9, 'none', '#96602c', 3.2))), 0, 0) +
    rim(0, 0, 39, 'brass') + wheel(10, () => E(0, -26, 4, 7, 'coal'), 0, 0) +
    C(0, 0, 15, 'coal') + C(0, 0, 9, 'red')), 'censer ritual worship smoke', 'detail', 'smoke'],
]);

const academy = districtSet('academia', 'Academy', 'school magic academy study scholar classroom', [
  ['lectern', 'Professor’s demonstration bench', 3.25, 1.55, () => worktop(216, 101,
    book(-12, 0, 1.05) + roll(-76, 0, 1.2, 85) + quill(41, 5, .78) + flask(74, 0, 'plum', .97)), 'desk wizard teacher podium'],
  ['desks', 'Three pupil desks', 4.29, 1.55, () => mid(288, 117,
    repeat(3, i => G((i - 1) * 90, 0, cushion(-22, 9, 44, 43, 'moss') +
      panel(-42, -48, 84, 71, 'pine', 'walnut') + (i % 2 ? roll(0, -10, 1.05, 7) : book(-4, -16, .69, i === 2 ? 9 : -4))))), 'student seats classroom benches'],
  ['board', 'Geometer’s slate board', 3.14, 1.42, () => worktop(218, 87, R(-94, -35, 188, 63, 'coal', 1) +
    L('M-82 18L-62 -25L-35 18ZM-61 -24V18M-74 0H-48M22 18L71 -19L77 17ZM39 2H74M58 -10V17', '#d2e8de', 1.3) +
    C(-5, -3, 22, 'none', '#f7d8b7', 1.2) + star(-5, -3, 21, 'steel', 5) +
    R(46, 28, 24, 5, 'bone', 1), 'walnut'), 'chalkboard blackboard slate geometry classroom'],
  ['orrery', 'Astrologer’s planetary orrery', 2.72, 2.72, () => mid(189, 189, rim(0, 0, 84, 'brass') + C(0, 0, 76, 'pool') +
    wheel(24, i => star(0, -70, i % 3 ? 2 : 4, 'pearl'), 0, 0) + repeat(4, i => G(0, 0,
      C(0, 0, 27 + i * 12, 'none', honey, 1.1) + bar(`M0 0L${28 + i * 12} 1`, 'gold', 2.3) +
      C(28 + i * 12, 1, [6, 10, 8, 11][i], ['teal', 'terra', 'crystal', 'violet'][i]), i * 139 + 20)) + sun(0, 0, .71)), 'celestial planets sky astronomy wizard'],
  ['telescope', 'Observatory refractor', 2.45, 2.45, () => mid(181, 181, wheel(3, () =>
    R(-7, -78, 14, 78, 'walnut', 3) + stud(0, -69, 4), 0, 0, 20) + rim(0, 0, 31, 'brass') +
    G(0, 0, R(-11, -19, 22, 85, 'gold', 4) + R(-18, -64, 36, 83, 'blue', 5) +
      repeat(3, i => rail(-20, -64 + i * 33, 40, 10, 'brass')) + R(-8, 62, 16, 15, 'iron', 3) +
      R(-22, -72, 44, 13, 'glass', 4), 37)), 'stars observatory lens telescope instrument'],
  ['star-chart', 'Northern constellation chart', 1.57, 1.2, () => mid(155, 124, panel(-65, -51, 130, 102, 'pool', 'brass') +
    C(0, 0, 43, 'none', honey, 1.5) + C(0, 0, 30, 'none', honey, .9) + L('M-30 -21L-16 7L4 13L20 -19L37 1L4 13L-16 29', '#92e5ee', 1.6) +
    [[-30,-21],[-16,7],[4,13],[20,-19],[37,1],[-16,29]].map(([x,y]) => star(x, y, 5.3, 'pearl')).join('') +
    sides(0, 0, roll(-59, 0, 2, 90))), 'stars astronomy map scroll', 'detail'],
  ['library', 'Library stacks with rolling ladder', 3.6, 1.52, () => worktop(249, 102,
    stacks(-104, -21, 23) + stacks(-104, 17, 23) + rail(-114, -6, 228, 9) +
    G(38, 1, sides(0, 0, rail(-23, -42, 7, 85, 'pine')) + repeat(5, i => R(-17, i * 17 - 36, 34, 6, 'oak', 1)), 12), 'bark'), 'books bookcase shelf reading scrolls'],
  ['circle', 'Apprentice spell practice circle', 3.3, 3.3, () => mid(167, 167, C(0, 0, 70, '#33345369', '#e3b464', 3) +
    poly(0, 0, 64, 6, 'none', 0, '#aeeced', 2) + poly(0, 0, 64, 6, 'none', 30, '#aeeced', 2) +
    wheel(6, () => jewel(0, -64, 10, 'plum'), 0, 0) + star(0, 0, 47, 'crystal', 6) +
    C(0, 0, 16, 'pool')), 'wizard arcane magic summoning', 'rug', 'runes'],
  ['potions', 'Students’ potion station', 2.65, 1.21, () => worktop(193, 81,
    repeat(3, i => flask(-64 + i * 32, 0, ['emerald', 'plum', 'amber'][i], .86)) + book(49, -1, .77, 9), 'slate'), 'alchemy lab elixirs desk'],
  ['quills', 'Ink pots and spare quills', 1.09, .81, () => mid(135, 102,
    quill(-32, 8, .91, -24) + quill(7, 5, 1.01, 0) + quill(36, 17, .81, 13)), 'writing ink pen feather', 'detail'],
  ['globe', 'Brass meridian globe', 1.65, 1.65, () => mid(132, 132, rim(0, 0, 48, 'brass') + C(0, 0, 40, 'water') +
    P('M-32 -19L-11 -35L0 -31L-8 -14L-1 -5L-9 13L-23 4ZM4 -14L29 -19L37 2L22 7L15 26L0 31L8 4Z', 'moss') +
    G(0, 0, E(0, 0, 14, 40, 'none', '#f1efbc8f', 1.5) + bar('M0 -53V53', 'brass', 5.4) +
      stud(0, -54, 5) + stud(0, 54, 5), -27)), 'cartography geography world atlas'],
]);

const curtain = (x, s = 1) => G(x, 0, P('M-26 -45H25L7 -6L24 45L-11 38L-28 47L-13 -6Z', 'velvet') +
  L('M-19 -37L-9 -7L-19 38M-2 -38L-5 -6L-5 32M15 -38L1 -8L14 38', honey, 1.5) +
  R(-17, -12, 29, 13, 'gold', 3) + stud(-2, -5, 4), 0, s, 1);
const theatreMask = (x, y, color, smile, a) => G(x, y,
  P('M-26 -27Q0 -17 26 -27Q33 19 0 34Q-33 19 -26 -27Z', color) + sides(0, 0,
    P('M-20 -7Q-12 -14 -4 -2Q-14 3 -20 -7Z', 'coal') + L('M-18 -14L-6 -11', '#693d32', 2)) +
  P(smile ? 'M-12 9Q0 27 12 9Q0 14 -12 9Z' : 'M-12 17Q0 -1 12 17Q0 11 -12 17Z', 'coal'), a);
const entertainment = districtSet('entertainment', 'Playhouses', 'theatre stage playhouse entertainment music art', [
  ['stage', 'Thrust stage and apron', 5.9, 3.95, () => mid(293, 199,
    panel(-137, -91, 274, 118, 'walnut') + planks(-130, -84, 260, 100, 8) +
    panel(-69, 13, 138, 72, 'oak') + planks(-62, 18, 124, 59, 4) +
    sides(0, 0, repeat(3, i => stud(-125 + i * 22, 20, 5))) + rail(-74, 78, 148, 12, 'brass')), 'performance dance actor platform'],
  ['curtain', 'Red velvet theatre drapes', 4.8, 2.12, () => mid(252, 119, rail(-118, -51, 236, 10, 'brass') +
    curtain(-88) + curtain(88, -1) + repeat(3, i => G((i - 1) * 58, 0,
      P('M-35 -43H35Q0 8 -35 -43Z', 'velvet') + L('M-27 -39Q0 -9 27 -39', honey, 1.8))) + crest(0, -40, 1.06)), 'curtain theatre', 'prop', 'curtain'],
  ['box', 'Opera box with gilt rail', 3.3, 1.74, () => mid(218, 122,
    panel(-101, -53, 202, 97, 'velvet', 'walnut') + repeat(3, i => cushion((i - 1) * 54 - 25, -39, 50, 56, 'violet')) +
    P('M-99 11Q0 43 99 11V33Q0 68 -99 33Z', 'gold') + crest(0, 36, .86, 'brass')), 'noble seats theatre balcony'],
  ['seats', 'Scalloped theatre seats', 4.5, 1.43, () => mid(270, 93,
    repeat(5, i => G((i - 2) * 49, (i - 2) ** 2 * -4 + 8,
      panel(-22, -30, 44, 60, 'walnut') + cushion(-20, -20, 40, 49, 'velvet') + R(-23, -30, 46, 12, 'velvet', 5), (2 - i) * 7))), 'theater audience chairs row bench'],
  ['puppet', 'Painted puppet booth', 2.9, 1.94, () => mid(199, 133,
    panel(-87, -55, 174, 111, 'blue', 'gold') + curtain(-67, .67) + curtain(67, -.67) +
    star(0, -11, 29, 'gold', 7) + rail(-87, 30, 174, 18, 'oak') + crest(0, 39, 1.13)), 'puppet show booth street performer'],
  ['conductor', 'Conductor’s music stand', 1.35, 1.13, () => mid(144, 117, rim(0, 0, 46, 'iron') +
    panel(-59, -35, 118, 71, 'walnut') + book(-2, -3, 1.21) + bar('M-40 29L44 -19', 'bone', 3)), 'orchestra book baton lectern'],
  ['drums', 'Street busker’s drums', 1.82, 1.38, () => mid(160, 122, repeat(3, i => G([-34, 29, 24][i], [-2, -24, 24][i],
    rim(0, 0, 33, 'leather') + C(0, 0, 25, 'bone') + wheel(8, () => stud(0, -29, 2.6), 0, 0), 0, i ? .8 : 1.14)) +
    bar('M-47 -31L24 29M-37 31L9 -21', 'pine', 4)), 'music drum instrument'],
  ['mask', 'Comedy and tragedy masks', 1.22, .9, () => mid(153, 117,
    theatreMask(-28, -6, 'bone', true, -21) + theatreMask(29, 6, 'gold', false, 21)), 'stage theatre disguise mask', 'detail'],
  ['tickets', 'Tickets and a handful of change', .9, .67, () => mid(141, 98, repeat(4, i => G(-24 + i * 11, 0,
    R(-16, -32, 32, 64, 'paper', 3) + L('M-12 12H12M-12 16H12M-9 -26V4', '#91543d', 1.4) + star(3, -8, 8, 'red'), i * 18 - 24)) + coins(34, 9, 5)), 'admission coins', 'detail'],
  ['paintings', 'Paintings at the street exhibition', 2.86, 1.27, () => mid(240, 121,
    painting(-64, 0, .87, -9) + painting(63, 1, .91, 8, 'teal') + painting(0, 5, .94, -4, 'violet')), 'art market painting gallery frame'],
  ['palette', 'Artist’s palette and brushes', 1.1, .91, () => mid(133, 116,
    P('M-19 38C-82 18 -51 -60 24 -39C55 -31 63 10 34 8Q6 10 12 28Q5 53 -19 38Z', 'pine') +
    E(-16, 22, 8, 11, 'walnut') + repeat(5, i => G(0, 0, E(-29, -7, 9, 8, ['red', 'teal', 'blue', 'amber', 'violet'][i]), i * 34)) +
    G(17, 3, R(-3, -38, 6, 88, 'walnut', 2) + P('M-6 -26L-4 -45L3 -46L6 -26Z', 'linen'), 43)), 'art painter paint brushes', 'detail'],
]);
export const civic = [...military, ...religion, ...academy, ...entertainment];
