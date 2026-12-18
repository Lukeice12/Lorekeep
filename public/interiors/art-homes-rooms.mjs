import {
  C, E, G, L, P, R, blossom, book, bottle, cloth, cushion, leaves, nails, pillow,
  planks, poly, repeat, rim, roundWood, star, stud, wheel,
} from './prop-ink.mjs';
import {
  bar, basket, collection, crest, dowels, drawer, folded, glint, honey, ink, item, mid, mirror, oval,
  panel, rail, sides, slats, tufted, worktop,
} from './art-homes-kit.mjs';

const straw = (x, y, angle = 0) => G(x, y, L('M-3 -8L1 8M2 -9L-1 5M3 -4L4 5', '#7b4527', 2.4) +
  L('M-3 -9L1 6M2 -9L-1 4M3 -4L4 4', '#f8d78e', 1.4), angle);
const pallet = () => mid(92, 161, repeat(26, i => straw(Math.sin(i * 2.7) * 35, Math.cos(i * 5.2) * 68, 51 * i)) +
  R(-33, -66, 66, 132, 'straw', 12) + L(repeat(8, i => `M${i * 7 - 25} -62v121`), '#b07839', 1.3) +
  R(-31, -27, 62, 89, 'moss', 3) + pillow(0, -44, 49, 26, -6) +
  P('M-30 -30L28 -26L32 -11L5 -14L-9 -6L-32 -11Z', 'linen') +
  G(9, 29, R(-10, -12, 20, 24, 'leather', 2) + L('M-12 -7H-7M-12 2H-7M-12 9H-7M7 -7H12M7 3H12M7 10H12', honey, 1.2), 14) +
  L('M-27 56L23 57M-24 52L-5 53M-24 -6L-20 1L-14 -3M19 48L23 43', '#493426', 1.5));

function quilt(width, color, paired = false, patch = false) {
  const u = width / 2;
  return R(-u, -64, width, 130, 'linen', 8) +
    (paired ? sides(0, 0, pillow(-u * .49, -42, u * .94, 31, -6)) : pillow(0, -42, width * .81, 32, -4)) +
    R(-u, -24, width, 87, color, 5) + R(-u + 4, -19, width - 8, 77, 'none', 3, glint, 1.3) +
    (patch ? repeat(4, i => repeat(4, j => G((i - 1.5) * (width - 13) / 4, j * 15 + 1,
      R(-(width - 13) / 8, -7.5, (width - 13) / 4, 15, ['teal', 'linen', 'moss', 'red', 'blue'][(j * 2 + i) % 5], 0, '#512b2780', 1) +
      L('M-5 -5L5 5M-5 5L5 -5', glint, 1.1)))) :
      sides(0, 0, L(`M${-u + 9} -8V53H-2M${-u + 14} -8V49H-2`, honey, 1.1) +
        L(`M${-u + 6} 46l8 -13M${-u + 10} 16l8 -22`, '#39152754', 2.3))) +
    P(`M${-u} -28Q0 -20 ${u} -27V-11Q0 -5 ${-u} -12Z`, 'linen', ink, 1.6) +
    L(`M${-u + 4} -16Q0 -9 ${u - 4} -15`, color, 1.4);
}
const bunk = (double = false) => mid(double ? 132 : 100, 177,
  (double ? G(-17, 7, dowels(82, 148, 'bark') + quilt(62, 'moss')) : '') +
  G(double ? 6 : 0, double ? -6 : 0, dowels(78, 149, 'oak') + quilt(60, double ? 'blue' : 'moss') +
    rail(-40, -74, 80, 11) + rail(-40, 63, 80, 11)) +
  (double ? G(47, 21, sides(0, 0, R(-13, -38, 6, 79, 'pine', 2)) +
    repeat(5, i => R(-8, -30 + i * 16, 16, 5, 'oak', 1, ink, 1.3)), 4) : ''));
function stateBed(royal) {
  const fabric = royal ? 'velvet' : 'blue';
  return mid(174, 193,
    panel(-66, -76, 132, 155, 'walnut', 'brass', 12) + quilt(116, fabric, true) +
    (royal ? G(0, 19, poly(0, 0, 28, 12, 'gold', 0, ink, 1.8, 20) + poly(0, 0, 19, 8, 'velvet') + star(0, 0, 16, 'gold', 6)) :
      repeat(3, i => G(0, i * 18 + 1, crest(0, 0, .74)))) +
    sides(0, 0, P('M-69 -74L-38 -73Q-45 -38 -57 -17Q-42 33 -39 72L-69 77Q-63 25 -67 -20Z', fabric) +
      L('M-63 -65L-61 -24M-45 -68L-57 -25M-60 -9L-47 62M-63 0L-61 66', honey, 1.55) +
      R(-71, -23, 18, 12, 'gold', 3) + stud(-62, -17, 4) +
      repeat(2, i => C(-64, i ? 72 : -71, 10, 'walnut') + stud(-64, i ? 72 : -71, 6))) +
    P('M-66 -78Q-32 -75 0 -89Q32 -75 66 -78L39 -62Q0 -66 -39 -62Z', 'gold') +
    crest(0, -73, 1.04, 'brass') +
    (royal ? sides(0, 0, P('M-63 -70Q-31 -28 0 -67V-76Z', 'velvet') +
      L('M-54 -67Q-26 -45 -4 -66', honey, 1.8) + star(-25, -57, 5.3)) + stud(0, -68, 7) : '') +
    rail(-54, 64, 108, 11, 'walnut') + crest(0, 69, .79));
}
const beds = collection('bed', 'bedroom sleep blanket pillow', [
  ['Patched straw pallet', 1.2, 2.3, pallet],
  ['Joiner’s pine bed', 1.5, 2.65, () => bunk()],
  ['Patchwork cottage bed', 1.8, 2.7, () => mid(114, 173, dowels(98, 153, 'walnut') + quilt(79, 'teal', false, true) +
    rail(-49, 64, 98, 12, 'oak') + nails(-42, -69, 84, 138, 4))],
  ['Sage sleigh bed', 2.35, 2.95, () => mid(145, 178, dowels(128, 154) + quilt(110, 'silk', true) +
    repeat(2, i => G(0, i ? 70 : -70, P('M-62 -7Q0 -20 62 -7V8Q0 -2 -62 8Z', 'walnut') +
      L('M-57 -3Q0 -13 57 -3', honey, 1.5) + crest(0, -3, .72), i ? 180 : 0)) +
    folded(24, 37, .98, 'linen', -7))],
  ['Sapphire four-poster', 2.7, 3.1, () => stateBed(false)],
  ['Coronation tester bed', 3, 3.4, () => stateBed(true)],
]);

const pane = (x, w, wood = 'oak') => G(x, 0, panel(-w / 2, -34, w, 68, wood, 'walnut', 4) +
  L(`M${7 - w / 2} -11h${w - 14}M${7 - w / 2} 12h${w - 14}`, '#583525', 1.5) +
  stud(0, 19, 4.1));
const robes = (x, y) => G(x, y, repeat(5, i => G(-25 + 12 * i, 0,
  P('M-6 -16Q-2 -24 2 -16L7 16Q0 22 -6 15Z', ['velvet', 'moss', 'blue', 'linen', 'teal'][i], ink, 1.3) +
  L('M-3 -12L-1 13', glint, 1), i % 2 ? 3 : -7)));
const wardrobes = collection('wardrobe', 'clothes bedroom cupboard armoire', [
  ['Peg rail with worn coats', 1.85, .85, () => mid(160, 76, rail(-73, -23, 146, 12, 'bark') +
    repeat(4, i => G(-52 + 35 * i, -15, P('M0 0L-16 9L-12 37L1 43L15 34L14 12Z', ['moss', 'walnut', 'linen', 'blue'][i]) +
      L('M-7 11L-3 31M7 13L9 34', glint, 1.2) + stud(0, 1, 4), i * 5 - 8)))],
  ['Slatted pine armoire', 1.9, 1.1, () => mid(147, 90, G(0, 0, slats(74, 128, 10, 'pine'), 90) +
    rail(-65, -31, 130, 9) + rail(-65, 16, 130, 9) + R(-3, -37, 6, 75, 'walnut') + sides(0, 0, stud(-9, 1, 4)))],
  ['Panelled clothes press', 2, 1.15, () => mid(156, 92, panel(-72, -39, 144, 78, 'walnut') + pane(-33, 65) + pane(33, 65))],
  ['Open tailor’s armoire', 2.45, 1.3, () => mid(181, 102, panel(-82, -41, 164, 82, 'bark') +
    robes(-22, -4) + folded(36, -13, .94, 'teal') + folded(38, 12, .91) +
    sides(0, 0, G(-71, 2, pane(0, 23), -8)) + rail(-55, 24, 110, 8))],
  ['Marquetry linen press', 2.65, 1.25, () => mid(198, 104, panel(-91, -39, 182, 82, 'brass', 'bark', 11) +
    pane(-54, 50, 'walnut') + pane(54, 50, 'walnut') + pane(0, 57, 'walnut') +
    repeat(3, i => crest((i - 1) * 54, 0, .74)) + nails(-85, -30, 170, 61, 4))],
  ['Queen’s mirrored wardrobe', 3, 1.35, () => mid(222, 113, panel(-99, -42, 198, 84, 'velvet', 'gold', 12) +
    sides(0, 0, pane(-65, 53) + crest(-65, 1, .72)) + G(0, -1, mirror(0, 0, 1.32), 90) +
    sides(0, 0, rail(-101, -43, 10, 87, 'brass')))],
]);

const lowSeat = (color, arms = true) => mid(104, 106, R(-40, -31, 80, 73, 'bark', 7) +
  cushion(-35, -27, 70, 68, color) + rail(-42, -42, 84, 16) +
  (arms ? sides(0, 0, rail(-42, -30, 12, 60)) : '') + nails(-35, -35, 70, 68, 3.1));
const chairs = collection('chair', 'dining seat living room', [
  ['Uneven milking stool', .9, .9, () => mid(92, 92, wheel(3, () => C(0, -35, 7, 'bark'), 0, 0) +
    G(0, 0, planks(-31, -30, 62, 60, 3, 'pine') + nails(-24, -23, 48, 46, 2.7), -7))],
  ['Spindle back chair', 1, 1.05, () => mid(97, 104, slats(69, 66, 4) +
    repeat(5, i => R(-32 + 14 * i, -40, 8, 20, 'walnut', 3)) + rail(-39, -43, 78, 9) + nails(-28, -24, 56, 49))],
  ['Green country chair', 1.1, 1.15, () => lowSeat('moss', false)],
  ['Walnut reading chair', 1.35, 1.35, () => lowSeat('leather')],
  ['Velour barrel chair', 1.35, 1.4, () => mid(112, 115, oval(44, 44, 'violet', 'walnut') +
    P('M-40 25Q-57 -36 -15 -45Q39 -58 47 -8L42 25L29 21Q37 -18 13 -25Q-34 -34 -29 21Z', 'violet') +
    L('M-37 16Q-47 -40 0 -39Q44 -41 37 15', honey, 1.8) + cushion(-27, -18, 54, 54, 'violet'))],
  ['Peacock audience chair', 1.65, 1.65, () => mid(124, 128, repeat(7, i => G(0, 8, E(0, -39, 11, 25, 'teal') +
    E(0, -50, 7, 11, 'gold') + E(0, -51, 4, 7, 'blue', ink, 1), (i - 3) * 16)) + cushion(-36, -18, 72, 72, 'silk') +
    sides(0, 0, rail(-44, -15, 13, 61, 'gold')) + crest(0, -19, .9))],
]);
const divan = (color, count, wing = false) => {
  const w = count * 51;
  return mid(w + 58, 112, panel(-w / 2 - 14, -36, w + 28, 78, color, 'walnut', 13) +
    tufted(0, -30, w + 23, 35, color) + repeat(count, i => cushion(-w / 2 + i * 51, -14, 51, 55, color)) +
    sides(0, 0, cushion(-w / 2 - 18, -28, 21, 69, color, false) + stud(-w / 2 - 8, 27, 3.7)) +
    (wing ? sides(0, 0, G(-w / 2 + 19, 2, pillow(0, 0, 35, 33), 28)) + crest(0, -31, .75) : ''));
};
const sofas = collection('sofa', 'sofa couch lounge living seating', [
  ['Plank settle', 2.4, .94, () => mid(205, 86, slats(180, 51, 3) + sides(0, 0, rail(-83, -35, 12, 69)) + rail(-93, -34, 186, 12))],
  ['Farmhouse settle with throw', 2.65, 1.1, () => mid(212, 94, slats(182, 69, 4, 'pine') +
    rail(-96, -37, 192, 13) + sides(0, 0, rail(-92, -30, 12, 68)) + folded(-51, 2, 1.37, 'moss', 5) + pillow(57, -3, 42, 28, 8))],
  ['Russet love seat', 2.25, 1.45, () => divan('red', 2)],
  ['Deep leather sofa', 3, 1.5, () => divan('leather', 3)],
  ['Rosewood fainting couch', 3.1, 1.35, () => mid(232, 106, P('M-100 -30Q-73 -55 0 -26L95 -23Q116 -1 94 32H-85Q-111 24 -100 -30Z', 'walnut') +
    tufted(7, 5, 177, 52, 'violet') + cushion(-97, -31, 32, 68, 'violet') + pillow(-51, 1, 44, 38, 22) +
    crest(-58, -31, .89) + stud(95, 4, 5))],
  ['Gilded conversation sofa', 3.6, 1.5, () => divan('velvet', 4, true)],
]);
const tables = collection('table', 'dining supper household meal', [
  ['Sawhorse supper board', 2.55, 1.2, () => mid(189, 93, sides(0, 0, rail(-65, -40, 12, 80, 'bark')) +
    G(0, 0, slats(171, 53, 3, 'pine'), -2) + nails(-60, -21, 120, 41))],
  ['Kitchen drop-leaf table', 2.45, 1.65, () => mid(166, 115, sides(0, 0, E(-49, 0, 27, 49, 'oak') +
    L('M-67 -29V27M-58 -40V40', ink, 1.3)) + slats(96, 98, 6) + sides(0, 0, rail(-51, -47, 8, 94, 'walnut')))],
  ['Cottage oak breakfast table', 2.15, 2.15, () => mid(110, 110, roundWood(0, 0, 48, 7) +
    wheel(4, () => P('M-7 -40L0 -32L7 -40Z', 'brass', ink, 1), 0, 0, 45))],
  ['Elliptical cherry table', 3.4, 1.95, () => mid(197, 117, oval(92, 50, 'walnut', 'oak') +
    repeat(9, i => { const y = (i - 4) * 8, a = 74 * Math.sqrt(1 - y * y / 1550);
      return L(`M${-a} ${y}q${a * .62} 3 ${a} 0t${a} 0`, '#f4c57859', 1.05); }))],
  ['Lily marble salon table', 2.4, 2.4, () => mid(126, 126, wheel(8, () => E(0, -39, 17, 18, 'gold'), 0, 0) +
    rim(0, 0, 50, 'marble') + wheel(8, () => blossom(0, -43, .63, 'pearl'), 0, 0) +
    L('M-29 -12L-17 -17L-8 -10L4 -11M20 20L17 9L33 4', '#a8a18e', 1.5))],
  ['State banquet high table', 5, 1.85, () => mid(302, 115, panel(-143, -46, 286, 92, 'walnut', 'gold', 13) +
    cloth(-131, -34, 262, 68, 'linen') + cloth(-26, -49, 52, 98, 'blue') + crest(0, -32, .63) + crest(0, 32, .63) +
    nails(-136, -39, 272, 78, 3.5))],
]);
const stacks = (x, y, n) => G(x, y, repeat(n, i => G(11 * i, i % 2, R(-5, -16, 11, 33, ['red', 'teal', 'moss', 'leather', 'blue'][i % 5], 1, ink, 1.3) +
  L('M-3 -12H4M-3 -9H4M-3 10H4', honey, 1.2) + (i % 3 ? '' : stud(0, 0, 2)), i === n - 1 ? 7 : 0)));
const extras = [
  item('bunk', 'Barracks bunk with ladder', 'bed', 1.9, 2.7, 'working', () => bunk(true), 'double dorm hostel bunk beds bunkbed'),
  item('trundle', 'Half-open trundle bed', 'bed', 2.55, 2.95, 'comfortable', () => mid(159, 181,
    G(29, 8, dowels(76, 148, 'pine') + quilt(57, 'red')) + G(-26, -6, dowels(84, 150) + quilt(65, 'teal', false, true))), 'child children guest'),
  item('crib', 'Wicker bassinet', 'crib', 1.1, 1.65, 'comfortable', () => mid(107, 154,
    G(0, 0, basket(0, 0, 1.48), 90) + cushion(-34, -47, 68, 98, 'linen', false) +
    pillow(0, -30, 50, 23, 3) + cloth(-29, -9, 58, 50, 'blue') + star(0, 17, 12, 'gold', 5)), 'cradle nursery baby'),
  item('rocker', 'Curved cradle on runners', 'crib', 1.3, 1.8, 'wealthy', () => mid(122, 161,
    repeat(2, i => G(0, i ? 44 : -44, bar('M-53 -8Q0 17 53 -8', 'walnut', 8))) + dowels(78, 133, 'oak') +
    G(0, 0, quilt(64, 'silk'), 0, .93, .8) + crest(0, -59, .87)), 'baby nursery'),
  item('dressing-table', 'Powder and pins vanity', 'vanity', 2.15, 1.25, 'wealthy', () => mid(184, 116,
    panel(-83, -23, 166, 68, 'walnut', 'brass', 12) + mirror(0, -19, 1.3) + drawer(0, 29, 64, 24) +
    bottle(-55, 0, 1.1, 'plum') + bottle(-44, 21, .71, 'glass') + folded(55, 11, .96, 'linen', 12)), 'perfume mirror dressing room'),
  item('triptych', 'Three-glass duchess vanity', 'vanity', 2.65, 1.5, 'noble', () => mid(220, 137,
    panel(-95, -14, 190, 69, 'marble', 'gold', 19) + sides(0, 0, mirror(-58, -16, 1.01, -24) +
      drawer(-59, 34, 60, 26, 'walnut')) + G(0, -19, mirror(0, 0, 1.17), 90) + blossom(-16, 28, .9, 'plum') + bottle(12, 31, 1, 'crystal'))),
  item('drawers', 'Six-drawer bureau', 'dresser', 2.2, 1.1, 'comfortable', () => mid(182, 91,
    panel(-84, -38, 168, 76, 'bark') + repeat(6, i => drawer((i % 3 - 1) * 51, i < 3 ? -16 : 16, 51, 32, 'pine'))), 'linen bedroom'),
  item('open-drawer', 'Open sock drawer', 'dresser', 1.9, 1.3, 'working', () => mid(146, 106,
    drawer(0, -28, 126, 35, 'pine') + panel(-62, -10, 124, 54, 'bark') + folded(-34, 9, .92) + folded(3, 13, .82, 'red', -9) +
    folded(35, 7, .78, 'moss', 6) + rail(-63, 32, 126, 13)), 'clothes laundry'),
  item('bedside', 'Bedside cup and book', 'nightstand', 1, 1, 'comfortable', () => worktop(90, 90,
    book(-8, 8, .67, -11) + C(20, -20, 12, 'porcelain') + C(20, -20, 8, 'amber')), 'bedroom table'),
  item('valet', 'Valet stand and coat', 'attire', 1.4, 1.1, 'wealthy', () => mid(116, 87,
    R(-10, -33, 20, 66, 'walnut', 4) + bar('M-44 3L0 -29L44 3Z', 'brass', 4) +
    P('M-43 1L-14 -24L0 -4L14 -24L43 1L33 27L4 33L0 22L-4 33L-33 27Z', 'blue') +
    L('M-15 -19L-5 12V28M15 -19L5 12V28', honey, 1.6) + stud(0, 4, 2.8) + stud(0, 14, 2.8)), 'clothes suit coat rack', 'prop'),
  item('nursery-rug', 'Moon and stars nursery rug', 'rug', 2.7, 2.7, 'comfortable', () => mid(142, 142,
    rim(0, 0, 63, 'blue') + wheel(14, () => star(0, -49, 5, 'gold', 5), 0, 0) +
    P('M13 -35Q-20 1 22 29C-37 47 -59 -33 13 -35Z', 'gold') + star(19, -6, 18, 'pearl', 5))),
  item('patch-rug', 'Mended rag rug', 'rug', 2.5, 1.6, 'poor', () => mid(158, 104,
    repeat(12, i => E(0, 0, 71 - i * 5, 44 - i * 3.4, ['moss', 'linen', 'red', 'leather'][i % 4], '#553129', 1.3)) +
    L('M-48 21L-34 14M-54 15L-39 9M-58 9L-43 3', honey, 1.5))),
  item('corner-settee', 'L-shaped window seat', 'sofa', 2.6, 2.6, 'wealthy', () => mid(170, 170,
    P('M-77 -77H76V-14H-14V76H-77Z', 'walnut') + repeat(5, i => cushion(i < 3 ? -64 + i * 46 : -64,
      i < 3 ? -64 : -64 + (i - 2) * 46, 46, 50, 'silk')) + pillow(-43, -43, 42, 33, -29)), 'lounge booth corner'),
  item('bookcase', 'Household library', 'bookcase', 2.65, 1.15, 'comfortable', () => worktop(189, 79,
    stacks(-74, -3, 8) + stacks(27, -3, 5) + rail(-79, 14, 158, 10) + R(11, -30, 9, 52, 'walnut', 1), 'bark'), 'books shelves'),
  item('curiosity', 'Curiosity cabinet', 'cabinet', 2.5, 1.25, 'wealthy', () => worktop(178, 86,
    panel(-76, -32, 152, 64, 'bark') + stacks(-62, -4, 3) + bottle(-14, -2, 1.37, 'plum') +
    C(23, 0, 17, 'crystal') + star(54, 2, 14, 'gold', 6) + L('M-68 21L-30 -25M-56 22L-23 -20M0 22L35 -25', '#fffae784', 2), 'walnut'), 'glass display collectibles'),
  item('clock', 'Pendulum hall clock', 'cabinet', 1.45, 1.1, 'noble', () => mid(128, 104,
    panel(-54, -31, 108, 70, 'oak', 'walnut', 9) + G(0, -5, rim(0, 0, 36, 'brass') +
      C(0, 0, 30, 'linen') + wheel(12, () => L('M0 -27V-22', ink, 1.9), 0, 0) + L('M-14 -10L0 0L17 -13', ink, 3) +
      stud(0, 0, 4)) + crest(0, -39, .7)), 'grandfather time'),
  item('piano', 'Walnut upright piano', 'music', 2.9, 1.45, 'wealthy', () => mid(200, 104,
    panel(-92, -44, 184, 88, 'walnut', 'bark', 7) + rail(-88, -12, 176, 9, 'brass') + crest(0, -26, 1.16) +
    repeat(22, i => R(-77 + i * 7, -1, 7, 33, 'bone', .8, ink, .84)) +
    repeat(21, i => [2, 6].includes(i % 7) ? '' : R(-72.5 + i * 7, -1, 5, 19, 'coal', 1, ink, .7))), 'keys instrument parlor'),
  item('sewing-box', 'Open sewing box', 'chest', 1.4, .94, 'working', () => worktop(130, 77,
    panel(-54, -29, 108, 52, 'bark') + repeat(5, i => G(-39 + i * 18, -9,
      R(-7, -12, 14, 25, ['red', 'blue', 'silk', 'moss', 'linen'][i], 3) + R(-8, -12, 16, 4, 'pine', 1) + R(-8, 9, 16, 4, 'pine', 1))) +
    R(-47, 5, 94, 5, 'oak') + L('M-29 17L4 13M-7 12L37 17', '#e1e8e1', 1.6)), 'thread tailor needle spools'),
  item('ottoman', 'Buttoned footstool', 'stool', 1.2, .92, 'wealthy', () => mid(117, 86,
    panel(-49, -30, 98, 65, 'walnut', 'brass', 12) + tufted(0, -2, 97, 60, 'teal')), 'ottoman seat'),
  item('potted-palm', 'Palm in a porcelain pot', 'plant', 1.4, 1.4, 'noble', () => mid(122, 122,
    rim(0, 0, 31, 'porcelain') + C(0, 0, 23, 'bark') + leaves(0, 0, 1.68, 'jade', 9) + leaves(0, 0, .96, 'moss', 7, 29)), 'plant garden palm'),
];
export const rooms = [...beds, ...wardrobes, ...chairs, ...sofas, ...tables, ...extras];
