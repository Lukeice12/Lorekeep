import {
  C, E, G, L, P, R, art, blossom, book, bottle, cushion, dish, flame, leaves, nails,
  planks, poly, quill, repeat, rim, roll, roundWood, stud, wheel,
} from './prop-ink.mjs';
import { mug } from './prop-taproom.mjs';
import { hart, sun } from './prop-court.mjs';
import {
  bar, collection, crest, folded, glint, honey, ink, item, mid, oval, panel,
  rail, sides, slats, tufted, worktop,
} from './art-homes-kit.mjs';

const pumps = (x, y, n, s = 1) => G(x, y, panel(-14 * n - 6, -23, n * 28 + 12, 46, 'iron', 'brass') +
  repeat(n, i => G((i - (n - 1) / 2) * 28, -1,
    L('M-8 9V17M-4 9V17M0 9V17M4 9V17M8 9V17', ink, 1.4) +
    C(0, -3, 10, 'gold') + R(-4, -15, 8, 28, 'brass', 3) + E(0, 10, 4, 3, 'coal', honey, 1.2) +
    R(-7, -21, 14, 12, ['teal', 'red', 'blue', 'leather'][i % 4], 4) + stud(0, -15, 3.2))), 0, s);
const drinks = (x, y, s = 1) => G(x, y, panel(-31, -19, 62, 38, 'teal', 'bark') +
  bottle(-17, -2, .92) + bottle(0, 4, .94, 'wine') + bottle(17, -3, .92, 'amber'), 0, s);
const barrel = (x, y, s = 1) => G(x, y, rim(0, 0, 31, 'iron') + roundWood(0, 0, 25) + C(10, -5, 5, 'bark') + stud(10, -5, 3), 0, s);
const wine = (x, y, s = 1) => G(x, y, C(0, 0, 15, 'gold') + C(0, 0, 12, 'wine') + L('M-8 -3Q-6 -9 2 -9', glint, 1.4), 0, s);
const bell = (x, y, s = 1) => G(x, y, C(0, 0, 18, 'walnut') + rim(0, -1, 15, 'brass') + stud(0, -2, 6), 0, s);
const till = (x, y, s = 1) => G(x, y, panel(-27, -20, 54, 40, 'coal', 'brass') +
  repeat(10, i => C(-16 + i % 5 * 8, i < 5 ? -7 : 4, 3.3, i % 2 ? 'bone' : 'gold', ink, 1)) + R(-14, 10, 28, 4, 'steel', 1), 0, s);
const barRail = (w, y, n = 5) => repeat(n, i => G(-w / 2 + i * w / (n - 1), y,
  R(-5, -12, 10, 22, 'brass', 2) + stud(0, -6))) + rail(-w / 2 - 9, y + 5, w + 18, 7, 'gold');
const bars = collection('bar', 'inn tavern ale drinks public house counter tap beer', [
  ['Roadside cask counter', 3.85, 1.35, () => mid(278, 102, sides(0, 0, barrel(-94, 0, 1.33)) +
    slats(251, 49, 3, 'pine') + nails(-107, -18, 214, 36) + mug(-56, -1, .41) + bottle(44, -3, 1.05) + bottle(69, 3, 1.16, 'wine'))],
  ['Brewer’s stout bar', 4.3, 1.35, () => mid(294, 97, slats(274, 65, 4) + rail(-138, 24, 276, 13) +
    sides(0, 0, rail(-137, -36, 12, 72)) + pumps(-76, -4, 2) + mug(-15, -3, .48, 'amber', -16) + drinks(73, -4))],
  ['Honey oak taproom bar', 4.7, 1.45, () => mid(325, 104, panel(-154, -45, 308, 81, 'oak') + slats(289, 56, 4) +
    barRail(265, 31) + drinks(-97, -5, 1.11) + folded(-36, -4, .91, 'linen', 8) + mug(14, -3, .45) + pumps(88, -4, 3))],
  ['Velvet rail cocktail bar', 5.2, 1.65, () => mid(350, 119, panel(-163, -49, 326, 90, 'walnut', 'brass', 31) +
    R(-150, 25, 300, 17, 'velvet', 8) + barRail(261, 38, 6) + pumps(-92, -7, 4, .9) + drinks(66, -8, .91) +
    wine(-12, -9, 1.16) + till(118, -6, .9))],
  ['Gilded vintner’s crescent', 5.45, 2.2, () => mid(351, 150,
    P('M-165 -20Q0 41 165 -20L141 38Q0 92 -141 38Z', 'bark') +
    P('M-167 -32L-135 -64Q0 6 135 -64L167 -32L142 30Q0 90 -142 30Z', 'gold') +
    P('M-156 -28L-132 -52Q0 10 132 -52L156 -28L136 23Q0 77 -136 23Z', 'marble') +
    L('M-132 18Q0 67 132 18', '#945b37', 1.8) + drinks(-105, -13, .91) +
    G(0, 11, pumps(0, 0, 3, .93)) + wine(71, 2) + wine(100, -8) + bottle(127, -18, 1.19, 'wine') + crest(0, 51, .84))],
  ['Palace champagne island', 5.8, 2.15, () => mid(355, 144, panel(-168, -61, 336, 122, 'marble', 'gold', 55) +
    R(-111, -24, 222, 48, 'bark', 23) + R(-104, -18, 208, 36, 'velvet', 18) +
    sides(0, 0, G(-130, 1, drinks(0, 0, .85), 90) + wine(-72, 39, .87) + wine(-43, 41, .91) + G(-58, -42, pumps(0, 0, 3, .62))) +
    crest(0, 41, 1.03) + leaves(0, -40, .72) + blossom(0, -40, 1.11, 'pearl'))],
]);

// All modules share a one-square depth, and the same rail offset. Open
// ends have only an ink seam. The cut cap closes a free end of the bar.
const run = (w, contents = '') => art(w, 100,
  R(2, 7, w - 4, 74, 'walnut', 1) + planks(3, 14, w - 6, 57, 3, 'oak', false) +
  L(`M3 9H${w - 3}M3 73H${w - 3}`, honey, 1.3) +
  repeat(Math.ceil(w / 100), i => G((i + .5) * 100, 79, R(-4, -7, 8, 18, 'brass', 2) + stud(0, -2))) +
  R(2, 88, w - 4, 7, 'gold', 1) + contents);
const corner = (round, inset) => {
  const face = round ? 'M2 7H60Q193 7 193 140V198H119V140Q119 81 60 81H2Z' :
    'M2 7H193V198H119V81H2Z';
  return art(200, 200, P(face, 'walnut') +
    P(round ? 'M2 14H60Q186 14 186 140V198H129V140Q129 71 60 71H2Z' : 'M2 14H186V198H129V71H2Z', 'oak') +
    repeat(2, i => { const y = 33 + i * 19;
      return L(round ? `M4 ${y}H60Q${200 - y} ${y} ${200 - y} 140V196` : `M4 ${y}H${200 - y}V196`, '#5d3324', 1.3); }) +
    (round ? '' : L('M193 7L119 81', ink, 1.5)) +
    R(42, 72, 8, 20, 'brass', 2) + R(108, 151, 20, 8, 'brass', 2) +
    bar(round ? 'M5 91H60Q109 91 109 140V195' : 'M5 91H109V195', 'gold', 5.2) + stud(46, 77) + stud(123, 155) +
    (inset ? G(142, 56, drinks(0, 0, .87), 45) + mug(70, 43, .47) : ''));
};
const modular = [
  item('bar-straight', 'Oak bar straight section', 'bar', 2, 1, 'comfortable', () => run(200), 'modular counter tavern'),
  item('bar-short', 'Oak bar single section', 'bar', 1, 1, 'comfortable', () => run(100), 'modular counter tavern short'),
  item('bar-pumps', 'Four-tap bar section', 'bar', 2, 1, 'comfortable', () => run(200, pumps(100, 41, 4, 1.13)), 'modular counter brewery tavern'),
  item('bar-wash', 'Bar sink section', 'bar', 2, 1, 'working', () => run(200,
    panel(42, 18, 79, 49, 'water', 'steel') + bar('M81 15V37', 'brass', 6) + E(81, 37, 4, 3, 'coal') + folded(153, 43, .87, 'linen', -7)), 'modular counter tavern scullery'),
  item('bar-corner', 'Right-angle bar turn', 'bar', 2, 2, 'comfortable', () => corner(false, false), 'corner modular counter tavern'),
  item('bar-curve', 'Quarter-circle bar turn', 'bar', 2, 2, 'comfortable', () => corner(true, false), 'corner curved modular counter tavern'),
  item('bar-service', 'Curved drinks station', 'bar', 2, 2, 'wealthy', () => corner(true, true), 'corner curved modular counter tavern'),
  item('bar-end', 'Rounded bar end cap', 'bar', 1, 1, 'comfortable', () => art(100, 100,
    P('M2 7H47A37 37 0 0 1 47 81H2Z', 'walnut') + P('M2 14H47A29 29 0 0 1 47 72H2Z', 'oak') +
    L('M3 33H73M3 52H74', '#60331f', 1.4) + bar('M5 91H48Q75 91 89 65', 'gold', 5) + rail(43, 73, 8, 20, 'brass')), 'modular counter tavern end'),
];

const placemat = (x, y, angle = 0) => G(x, y, R(-20, -14, 40, 28, 'linen', 2, ink, 1.1) +
  dish(0, 0, 12) + L('M-15 -8V9M15 -8V9', '#69412d', 1.5), angle);
const booth = (color, four) => mid(186, 152,
  repeat(2, i => G(0, i ? 47 : -47, tufted(0, 0, 161, 41, color) +
    rail(-81, -20, 162, 8, 'walnut'), i ? 180 : 0)) +
  panel(-68, -34, 136, 68, four ? 'marble' : 'oak', 'walnut', 7) +
  (four ? sides(0, 0, placemat(-32, -14) + placemat(-32, 14, 180)) : placemat(-19, -13) + placemat(23, 13, 180)) + wine(49, -10, .67));
const sign = (color, emblem, shape) => mid(157, 127,
  rail(-69, -53, 138, 10) + P(shape, 'walnut', ink, 2.8) +
  G(0, 2, P(shape, color, honey, 2), 0, .91, .86) +
  sides(0, 0, E(-40, -36, 6, 13, 'none', ink, 6) + E(-40, -36, 6, 13, 'none', '#e3b15b', 3.6)) + emblem);
const house = [
  item('booth', 'Two-place taproom booth', 'booth', 3, 2.45, 'comfortable', () => booth('leather', false), 'tavern seating dining bench'),
  item('salon-booth', 'Four-place supper booth', 'booth', 3.45, 2.85, 'wealthy', () => booth('velvet', true), 'inn dining seats'),
  item('round-booth', 'Horseshoe lounge booth', 'booth', 3.2, 2.8, 'noble', () => mid(198, 174,
    P('M-58 72C-125 2 -79 -77 0 -77C79 -77 125 2 58 72L36 42C78 -5 43 -43 0 -43C-43 -43 -78 -5 -36 42Z', 'walnut') +
    repeat(9, i => G(0, 5, cushion(-17, -76, 34, 33, 'teal'), (i - 4) * 31)) +
    roundWood(0, 6, 40) + drinks(0, 5, .76)), 'salon tavern seat couch circular'),
  item('reception', 'Guest ledger and service bell', 'reception', 3.25, 1.45, 'comfortable', () => worktop(211, 85,
    book(-24, -2, .99, -4) + quill(20, 0, .71) + bell(72, -3, 1.13) + roll(-73, 1, .81, 83)), 'inn desk hotel front counter'),
  item('concierge', 'Concierge marble desk', 'reception', 3.8, 1.65, 'noble', () => mid(252, 113,
    panel(-119, -49, 238, 98, 'marble', 'gold', 22) + R(-60, -35, 120, 65, 'velvet', 6) + book(-9, -3, 1.07) +
    quill(40, 6, .66) + till(-86, 2, .81) + bell(84, 0, 1.1) + crest(0, 41, .87)), 'inn desk hotel counter'),
  item('key-rack', 'Innkeeper’s room key rack', 'tavern', 2.25, .88, 'working', () => worktop(187, 67, repeat(7, i =>
    G(i * 22 - 66, -14, C(0, 0, 7, 'none', '#fdca68', 3.1) + R(-2.2, 6, 4.4, 24, 'gold', 1, ink, 1) +
      R(0, 23, 8, 7, 'brass', 1, ink, 1) + stud(0, -4, 3.1), i % 2 ? 10 : -6)), 'walnut'), 'inn hotel keys reception'),
  item('tavern-board', 'Hanging silver mug sign', 'sign', 1.65, 1.35, 'working', () => sign('red', mug(-6, 8, .78), 'M-65 -28H65V31L38 47H-38L-65 31Z'), 'ale beer inn pub tavern'),
  item('stag-sign', 'Green hart lodging sign', 'sign', 1.65, 1.35, 'comfortable', () => sign('teal', hart(0, 17, 1.03),
    'M-64 -25H64L68 6L53 40L0 55L-53 40L-68 6Z'), 'inn hotel stag tavern heraldry'),
  item('sun-sign', 'Sunrise hostel sign', 'sign', 1.65, 1.35, 'wealthy', () => sign('blue', sun(0, 8, 1.12),
    'M-58 -27Q-92 46 0 53Q92 46 58 -27Z'), 'inn lodging pub hotel'),
  item('flagon-rack', 'Bar back with hanging cups', 'tavern', 3.1, 1.05, 'working', () => worktop(242, 74,
    repeat(6, i => mug(-94 + 37 * i, 0, .39, i % 3 ? 'amber' : 'wine', -38)) + rail(-113, 18, 226, 10), 'walnut'), 'ale bar mugs tavern'),
  item('beer-cellar', 'Triangular cask stack', 'tavern', 2.15, 1.95, 'comfortable', () => mid(161, 148,
    sides(0, 0, rail(-64, 13, 11, 51)) + barrel(-34, 24, 1.15) + barrel(34, 24, 1.15) + barrel(0, -29, 1.15)), 'barrel wine brewery ale storage'),
  item('pub-fire', 'Inglenook with log seats', 'hearth', 3.6, 1.6, 'comfortable', () => mid(240, 113,
    panel(-64, -48, 128, 96, 'coal', 'stone') + sides(0, 0, R(-109, -40, 38, 81, 'walnut', 9) +
      cushion(-106, -37, 32, 74, 'red', false)) + repeat(4, i => G(0, 11, R(-46, -7, 92, 14, 'walnut', 4), i * 14 - 21)) +
    flame(-26, 4, 1.29) + flame(20, 2, 1.45) + flame(0, -4, 1.82)), 'inn fire warm fireplace', 'prop', 'hearth'),
];

const playingCards = (x, y, a = 0) => G(x, y, repeat(3, i => G(0, 0, R(-9, -24, 18, 28, 'paper', 1.5, ink, 1.15) +
  poly(0, -13, 5, 4, i % 2 ? 'coal' : 'velvet', 0, ink, .8) + C(-5, -19, 1.4, ink, 'none'), i * 21 - 21)), a);
const chips = (x, y, s = 1) => G(x, y, repeat(8, i => G(13 * Math.sin(i * 4.3), 9 * Math.cos(i * 5),
  C(0, 0, 6, ['teal', 'red', 'gold'][i % 3], ink, 1.1) + C(0, 0, 4, 'none', glint, .93))), 0, s);
const die = (x, y, r = 1, a = 0, value = 5) => G(x, y, R(-12, -12, 24, 24, 'bone', 4) +
  (value % 2 ? C(0, 0, 2.5, ink, 'none') : '') + (value >= 2 ? C(-6, -6, 2.45, ink, 'none') + C(6, 6, 2.45, ink, 'none') : '') +
  (value >= 4 ? C(-6, 6, 2.45, ink, 'none') + C(6, -6, 2.45, ink, 'none') : ''), a, r);
const stage = (rich, curve, setup = '') => mid(282, 151,
  (curve ? G(0, 0, oval(128, 64, 'oak', 'walnut')) : panel(-133, -65, 266, 120, 'walnut', 'bark')) +
  (curve ? repeat(9, i => {
    const y = (i - 4) * 11, x = 119 * Math.sqrt(1 - y * y / (56 * 56));
    return L(`M${-x} ${y}H${x}`, '#622f23', 1.3) + L(`M${2 - x} ${y + 1.3}H${x - 3}`, glint, 1) +
      L(`M${7 - x} ${y + 5}q${x * .52} 2 ${x * .95} 0t${x - 18} 0`, '#6b392976', .84);
  }) : planks(-126, -59, 252, 108, 8)) +
  (rich ? sides(0, 0, P('M-130 -61H-80L-108 -28L-85 43L-130 55Q-118 -18 -130 -61Z', 'velvet') +
    L('M-123 -51L-115 -28L-112 34M-91 -56L-111 -30L-97 37', honey, 1.5) + R(-123, -30, 21, 12, 'gold', 3)) +
    rail(-134, -65, 268, 12, 'gold') + crest(0, -54, .91) : '') +
  repeat(2, i => rail(-60 - i * 9, 45 + i * 11, 120 + 18 * i, 12, 'oak')) + setup);
const games = [
  item('stage', 'Plank minstrel stage', 'stage', 4.6, 2.45, 'working', () => stage(false, false), 'inn performance music'),
  item('cabaret', 'Curtained cabaret stage', 'stage', 5.5, 2.9, 'wealthy', () => stage(true, false), 'theater theatre music bard'),
  item('round-stage', 'Oval dancing dais', 'stage', 4.9, 2.6, 'comfortable', () => stage(false, true), 'inn music dance platform'),
  item('orchestra', 'Chamber musicians’ riser', 'stage', 5.5, 2.85, 'noble', () => stage(true, true,
    repeat(3, i => G(i * 58 - 58, 0,
      panel(-21, -19, 42, 38, 'walnut') + book(0, -3, .49), i * 11 - 11))), 'orchestra music bard'),
  item('hazard', 'Hazard dice table', 'game', 2.2, 2.2, 'working', () => mid(138, 138, roundWood(0, 0, 61) +
    C(0, 0, 45, 'moss') + C(0, 0, 39, 'none', honey, 1.5) + die(-13, 4, .83, 24) + die(11, -9, .92, -7, 3) + chips(19, 21, .71)), 'tavern gambling dice'),
  item('poker', 'High stakes card table', 'game', 3.1, 2.05, 'wealthy', () => mid(210, 145, oval(97, 63, 'teal', 'walnut') +
    E(0, 0, 80, 46, 'none', honey, 1.4) + sides(0, 0, playingCards(-58, 6, 82) + chips(-39, 23, .79)) +
    playingCards(0, -26, 180) + playingCards(0, 37) + chips(0, -1)), 'poker gambling tavern casino'),
  item('roulette', 'Roulette and betting cloth', 'game', 3.5, 1.85, 'noble', () => mid(244, 133,
    panel(-115, -56, 230, 112, 'moss', 'walnut', 20) + G(-55, 0, rim(0, 0, 46, 'gold') +
      wheel(18, i => P('M-6 -39H6L4 -21H-4Z', i % 2 ? 'red' : 'coal', honey, .7), 0, 0) + C(0, 0, 15, 'walnut') + stud(0, 0, 8)) +
    repeat(24, i => R(3 + i % 6 * 15, -32 + Math.floor(i / 6) * 16, 15, 16, i % 3 ? 'coal' : 'red', 1, honey, .85)) + chips(14, 20, .79)), 'casino wheel gaming'),
  item('draughts', 'Draughts board in play', 'game', 1.35, 1.35, 'comfortable', () => mid(130, 130, panel(-58, -58, 116, 116, 'pine') +
    repeat(64, i => G(-42 + i % 8 * 12, -42 + Math.floor(i / 8) * 12,
      (Math.floor(i / 8) + i) % 2 ? R(-6, -6, 12, 12, 'walnut', 0, 'none') +
        (i % 5 && (i < 25 || i > 37) ? C(0, 0, 5, i < 25 ? 'bone' : 'red', ink, 1) : '') : ''))), 'checkers board strategy', 'detail'),
  item('backgammon', 'Travel backgammon set', 'game', 1.7, 1.1, 'wealthy', () => worktop(174, 108,
    repeat(2, i => G(0, 0, repeat(12, j => G(j * 12 - 66, -42,
      P('M-6 0H6L0 35Z', j % 2 ? 'red' : 'blue', ink, .8) +
      repeat((j * 3 + i) % 4, k => C(0, k * 10 + 5, 5, i ? 'coal' : 'bone', ink, .9)))), i * 180)) +
    rail(-4, -45, 8, 90) + die(19, -3, .48, 15), 'pine'), 'dice board gaming', 'detail'),
  item('hand', 'Abandoned card hand', 'game', 1.2, .83, 'working', () => mid(125, 87,
    G(-20, 21, playingCards(0, 0), -11, 1.83) + chips(28, 6, 1.31) + die(26, -18, .72, 16, 3)), 'cards chips bet gambling', 'detail'),
  item('dartboard', 'Cork dartboard and darts', 'game', 1.45, 1.45, 'comfortable', () => mid(128, 128,
    rim(0, 0, 55, 'walnut') + wheel(16, i => P('M-9 -45L9 -45L0 0Z', i % 2 ? 'linen' : 'coal', ink, .7), 0, 0) +
    C(0, 0, 33, 'none', '#a3322c', 4) + C(0, 0, 19, 'none', '#537749', 4) + C(0, 0, 8, 'red') +
    G(4, -3, bar('M0 0L32 -27', 'steel', 2.3) + P('M19 -17L24 -32L30 -27L41 -27L33 -17Z', 'teal'), -4)), 'tavern dart target'),
  item('skittles', 'Ninepins lane', 'game', 1.9, 3.7, 'working', () => mid(137, 255,
    G(0, 0, slats(235, 113, 7, 'pine'), 90) + sides(0, 0, rail(-62, -119, 10, 238)) +
    repeat(9, i => G((i % 3 - 1) * 28, -92 + Math.floor(i / 3) * 26, C(0, 0, 10, 'bone') + C(0, 0, 6, 'red') + stud(0, 0, 3))) +
    C(17, 77, 18, 'pool')), 'bowling inn game'),
];
export const inn = [...bars, ...modular, ...house, ...games];
