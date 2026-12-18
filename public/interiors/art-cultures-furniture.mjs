import {
  C, E, G, L, P, R, art, blossom, book, bottle, cushion, leaves, nails, pillow,
  planks, poly, quill, repeat, roll, star, stud, wheel,
} from './prop-ink.mjs';
import { blade, end, gear, ink, jewel, mark, pair, pale, skull, stem, thread } from './art-cultures-craft.mjs';

// Most of the furniture is drawn about its pivot, which also makes the feet
// and the caps at opposite ends easy to mirror without mirroring the light.
export const centred = (w, h, body) => art(w, h, G(w / 2, h / 2, body));
const edgeLight = '#fff0b69e', cut = '#38172680';
const fitted = (shape, fill, x, y, sw = 1.4) => G(0, 0, P(shape, fill, ink, sw), 0, x, y);
const flowing = ['elven', 'wood-elf', 'halfling', 'beastfolk'];
const grain = p => {
  if (['iron', 'marble', 'porcelain', 'slate', 'stone'].includes(p.face)) {
    return P('M-51 -21H-30L-52 15H-72ZM-23 -21H-18L-40 15H-45Z M35 -19H44L22 18H13Z', '#ffedca29', 'none') +
      (p.face === 'iron' ? nails(-62, -17, 124, 34, 2.7) + L('M-52 -20V20M52 -20V20', ink, 1.5) :
        L('M-72 7L-42 -6L-32 0L-11 -7M-45 -5L-43 -17M33 18L38 8L62 3L69 -9M40 8L48 13', cut, 1.1));
  }
  if (p.face === 'straw' || p.face === 'leather') return L(repeat(22, i => `M${i * 6 - 62} -18l-5 5 5 6 -5 6 5 6 -5 6 5 6`), edgeLight, 1.1) +
    L(repeat(6, i => `M-62 ${i * 6 - 16}h121`), cut, 1);
  if (p.id === 'japanese' || p.id === 'desert') return pair(0, 0, L('M-70 -17H-61L-66 -12V12L-61 17H-70M-59 -18H-11M-59 18H-11', thread, 1.1) +
    G(-54, 0, mark(p), 0, .35));
  const bend = flowing.includes(p.id) ? 7 : 2;
  return L(repeat(13, i => `M-73 ${-21 + i * 3.45}q19 ${Math.sin(i + .6) * bend} 38 0q11 ${i > 6 ? 6 : -6} 23 0t${74 - i % 4 * 3} 0`), cut, .84) +
    E(-23, 0, 9.5, 3.2, 'none', cut, 1.2) + E(-23, 0, 5, 1.5, cut, 'none') +
    L('M-73 -19Q-54 -17 -31 -20M11 13Q40 15 57 12M-63 7Q-44 4 -33 7', edgeLight, .93);
};
export const plank = p => P(p.long, p.edge, ink, 2.5) +
  fitted(p.long, p.trim, .965, .9) + fitted(p.long, p.face, .93, .8) +
  G(0, 0, L(p.long, edgeLight, 1.25), 0, .907, .749) +
  G(p.id === 'pirate' ? -9 : 0, 0, grain(p), 0, p.id === 'pirate' ? .74 : 1, p.id === 'pirate' ? .61 : .93);
export const medallion = (p, face = p.face) => P(p.round, p.edge, ink, 2.35) +
  fitted(p.round, p.trim, .905, .905) + fitted(p.round, face, .81, .81) +
  G(0, 0, L(p.round, edgeLight, 1.3), 0, .75);

function fur(x, y, s, color = 'bone') {
  return G(x, y, P(repeat(46, i => {
    const a = i * Math.PI / 23, r = (i % 2 ? 31 : 37) + 2.8 * Math.cos(i * 5);
    return `${i ? 'L' : 'M'}${Math.cos(a) * r} ${Math.sin(a) * r}`;
  }) + 'Z', color) + wheel(15, i => G(0, 0, P('M-6 -23L-1 -33L2 -23L6 -28L2 -16Z', '#6f342f70', 'none') +
    L('M4 -27L1 -21', '#fff4cc', 1.1), i % 2 ? 3 : -3), 0, 0) +
    E(-7, -4, 9, 6, '#935e3769', 'none') + E(9, 4, 5, 7, '#935e3769', 'none'), 0, s);
}
const tuft = p => G(0, 0, L(p.round, '#37172e77', 1.6), 0, .55) +
  pair(0, 0, P('M-24 -17L-8 -4L-22 -13ZM-25 16L-6 7L-19 18Z', '#1c0c2e55', 'none') +
    L('M-21 -15L-11 -10M-21 18L-10 12', edgeLight, 1.2)) + stud(0, 0, 4.2);
const draped = ['tiefling', 'vampiric', 'high-elf', 'celestial', 'desert'];
function bed(p) {
  const wild = ['wood-elf', 'beastfolk', 'tribal', 'orcish'].includes(p.id);
  const hammock = p.id === 'pirate' || p.id === 'nomadic';
  const coffin = p.id === 'undead' || p.id === 'vampiric';
  const shape = coffin ? 'M-29 -74H29L47 -40L31 76H-31L-47 -40Z' :
    hammock ? 'M-7 -80Q-58 -47 -36 32Q-35 55 0 81Q35 55 36 32Q58 -47 7 -80Z' :
    p.id === 'elven' ? 'M0 -84Q-50 -54 -43 -3Q-42 61 0 82Q42 61 43 -3Q50 -54 0 -84Z' :
    'M-35 -69H35Q43 -69 43 -57V61Q43 73 32 73H-32Q-43 73 -43 61V-57Q-43 -69 -35 -69Z';
  const foot = hammock || p.id === 'elven' ? 23 : coffin ? 27 : 36;
  const cover = `M-36 -18Q-1 -11 36 -20L${foot} 56Q2 65 -${foot} 56Z`;
  const backdrop = P(shape, p.edge, ink, 2.7) + fitted(shape, p.trim, .94, .96) + fitted(shape, 'linen', .84, .9);
  const head = hammock ? pair(0, 0, L('M-5 -81L-22 -49M-3 -79L-10 -58M-2 79L-21 53', '#58372f', 2.1)) + stud(0, -79, 6) + stud(0, 79, 6) :
    coffin || p.id === 'elven' ? mark(p, 0, -65, .49) :
    G(0, -66, plank(p), 0, .49, .405) + mark(p, 0, -66, .63) +
    pair(0, 0, end(p, -40, -48, .91) + end(p, -40, 53, .78));
  const coverPattern = wild ? fur(0, 19, .89, p.id === 'orcish' ? 'leather' : 'bone') :
    p.id === 'japanese' ? repeat(4, i => G(0, i * 13, L('M-30 0Q-12 5 0 0T30 0', thread, 1.4) +
      blossom(i * 13 - 21, 0, .55, 'pearl'))) :
    G(0, 18, fitted(p.round, p.edge, .61, .65) + G(0, 0, L(p.round, thread, 2), 0, .55, .59) + mark(p, 0, 0, .82)) +
    pair(0, 0, L(`M-30 -4L-${foot - 5} 49L-12 50`, edgeLight, 1.3) + star(-foot + 10, 44, 4.3, 'pearl'));
  const curtains = draped.includes(p.id) ? pair(0, 0,
    P('M-43 -65L-24 -62Q-24 -46 -36 -14L-30 43L-39 49Q-48 21 -40 -14Q-48 -36 -43 -65Z', p.cloth) +
    L('M-40 -58L-38 -19M-29 -57L-36 -24M-38 -8L-35 39', thread, 1.3) + R(-44, -18, 12, 9, p.trim, 3)) : '';
  return centred(116, 182, backdrop + head + pillow(0, -37, hammock ? 48 : 56, 32, wild ? -8 : 3) +
    P(cover, p.cloth) + P(`M-35 -15L-${foot} 55Q-1 67 ${foot} 55L${foot} 48Q-15 58 -24 40Z`, '#140f252f', 'none') +
    coverPattern + P('M-36 -22Q0 -13 36 -22L36 -7Q-5 1 -36 -7Z', wild ? 'leather' : 'linen', ink, 1.5) +
    L('M-33 -12Q-1 -5 32 -12', p.cloth, 2) + curtains +
    (foot === 36 ? G(0, 66, P(p.long, p.edge) + G(0, 0, L(p.long, thread, 3), 0, .84, .6), 0, .45, .22) +
      pair(0, 0, stud(-38, 65, 4.8)) : mark(p, 0, 62, .43)));
}

function seat(p, back) {
  const tree = p.id === 'elven', beast = p.id === 'beastfolk';
  const base = tree ? blade(0, 2, 2, 5, 'leaf') : medallion(p, back ? p.cloth : p.face);
  const hanging = pair(0, 0, stem('M-2 -46Q-35 -43 -37 6Q-37 26 -18 33', 'walnut', 3) +
    L('M-31 -16L-9 -44M-34 -9L-3 -44', thread, 1.3) + blade(-31, -15, .81, 24) + blossom(-29, 21, .72, 'pearl')) +
    C(0, -44, 4.5, 'gold') + C(0, -44, 1.8, 'walnut', 'none');
  const seatTop = () => {
    const bolts = wheel(4, () => stud(0, -30, 2.4), 0, 0, 45);
    if (['goblin', 'orcish', 'wood-elf', 'pirate', 'halfling'].includes(p.id)) return (
      G(0, 0, grain(p), 11, .33, .85) + L('M-25 -9H24M-24 10H24', '#603522c9', 1.4) +
      bolts + (p.id === 'pirate' ? '' : mark(p, 0, 0, .52)));
    if (p.id === 'steampunk' || p.id === 'gnomish') return (
      C(0, 0, 27, 'leather') + C(0, 0, 23, 'none', thread, 1.5) + tuft(p) +
      gear(16, 16, 10, p.trim, 9));
    if (p.id === 'undead' || p.id === 'dwarven') return (
      fitted(p.round, p.cloth, .67, .67) + G(0, 0, L(p.round, edgeLight, 1.7), 0, .6) +
      bolts + mark(p, 0, 0, .66));
    return bolts + mark(p, 0, 0, .76);
  };
  if (!back) return centred(106, 106, tree ? base + hanging :
    beast ? medallion(p) + fur(0, 0, .96) :
    p.id === 'human' ? planks(-35, -31, 70, 62, 3, 'oak') + pair(0, 0, end(p, -36, 0, 1.12)) :
    p.id === 'japanese' ? G(0, 0, cushion(-38, -38, 76, 80, 'red'), 7) + mark(p, 0, -1, .7) :
    base + (draped.includes(p.id) || p.id === 'nomadic' ? fitted(p.round, p.cloth, .76, .76) + tuft(p) : seatTop()));
  return centred(116, 120,
    G(0, 10, base, 0, .98, .93) +
    (tree ? G(0, 4, hanging) : beast ? fur(0, 10, .91) : G(0, 10, tuft(p))) +
    G(0, -29, plank(p), 0, .49, .44) + mark(p, 0, -32, .78) +
    pair(0, 0, end(p, -38, -4, 1.08, -6) + stud(-35, 29, 4.5)));
}
function bench(p) {
  const rustic = ['human', 'beastfolk', 'wood-elf', 'orcish', 'goblin'].includes(p.id);
  return centred(242, 98,
    pair(0, 0, R(-85, -42, 16, 84, p.edge, 4) + stud(-77, -36) + stud(-77, 36)) +
    G(0, 0, plank(p), 0, 1.13, .8) +
    (rustic ? p.id === 'beastfolk' ? pair(0, 0, fur(-47, -2, .77)) :
      L('M-85 -7H85M-85 7H85', cut, 2) + nails(-68, -14, 136, 28, 2.8) :
      repeat(3, i => G((i - 1) * 55, 0, fitted(p.round, p.cloth, .68, .59) + G(0, 0, tuft(p), 0, .8, .64)))) +
    pair(0, 0, end(p, -95, 0, .99)));
}
function table(p) {
  const oval = ['halfling', 'celestial', 'high-elf', 'tribal', 'gnomish'].includes(p.id);
  const slice = ['beastfolk', 'wood-elf'].includes(p.id);
  const body = oval || slice ? G(0, 0, medallion(p), 0, 1.85, 1.45) +
    (slice ? repeat(9, i => G(-5, 0, L(p.round, '#763318b0', 1.5), 0, 1.42 - i * .15, 1.11 - i * .116)) +
      L('M-47 -39L-31 -17L-22 -14M52 34L29 14L21 18M-67 17L-49 14', ink, 1.75) :
      G(0, 0, L(p.round, thread, 1.1), 0, 1.21, .94) +
      repeat(12, i => G(49 * Math.sin(i * Math.PI / 6), -38 * Math.cos(i * Math.PI / 6),
        i % 3 ? star(0, 0, 3.2, p.trim) : mark(p, 0, 0, .29), 30 * i))) :
    G(0, 0, plank(p), 0, 1, 1.29) +
      (p.id === 'human' ? planks(-79, -33, 158, 66, 4) + nails(-74, -27, 148, 54, 2.5) :
        p.id === 'goblin' ? G(-36, -4, planks(-21, -19, 42, 38, 2, 'pine') + nails(-16, -14, 32, 28), -9) :
        p.id === 'japanese' ? G(0, 0, R(-47, -23, 94, 46, 'straw', 1) +
          L(repeat(23, i => `M${-43 + 4 * i} -21v42`), cut, 1)) :
        p.id === 'pirate' ? L('M-70 -12Q-15 -15 45 -11M-70 12Q-15 15 45 11', cut, 1.5) :
          p.id === 'elven' ? pair(0, 0, L('M-69 11Q-51 26 -31 17Q-44 17 -48 12M-63 -16Q-52 -9 -41 -13', '#8a5529', 1.1) +
            blade(-58, 12, .48, -45, 'moss')) :
          pair(0, 0, G(-58, 0, mark(p), 0, .41) + L('M-46 -17H-8M-46 17H-8', edgeLight, 1.2))) +
      (p.id === 'pirate' ? end(p, -79, 0) + C(56, 0, 6, 'brass') : pair(0, 0, end(p, -82, 0, .97)));
  return oval || slice ? centred(172, 140, body) : centred(216, 119, body);
}
function chest(p) {
  const tall = p.id === 'undead' || p.id === 'vampiric' || p.id === 'dark-elf';
  const body = tall ? G(0, 0, medallion(p), 0, 1.62, 1.12) :
    G(0, 0, plank(p), 0, .81, 1.18);
  const bindings = p.id === 'pirate' || p.id === 'nomadic' || p.id === 'human' ?
    pair(0, 0, R(-48, -39, 13, 79, p.id === 'human' ? 'iron' : 'leather', 3) +
      repeat(4, i => stud(-42, -33 + 22 * i, 2.7))) : pair(0, 0, end(p, -49, -1, 1.15));
  const panel = p.id === 'goblin' || p.id === 'human' || p.id === 'pirate' ? planks(-35, -25, 70, 32, 3, p.face) :
    R(-32, -25, 64, 31, p.face, 4, cut, 1.4) + R(-29, -22, 58, 25, 'none', 3, edgeLight, 1);
  return centred(174, 112, body + panel + bindings + mark(p, 0, -11, .55) +
    stem('M-51 11H51', p.edge, 4.5) + R(-13, 6, 26, 26, p.trim, 5) +
    R(-9, 9, 18, 19, 'brass', 3, '#69402a', 1) + C(0, 16, 3.5, 'coal', ink, 1) +
    P('M-1 16L-3 24H3L1 16Z', ink, 'none') + L('M-7 11H5', pale, 1.4));
}

const spines = (p, x, y, count) => G(x, y, repeat(count, i =>
  G(i * 8, i % 3, R(-4, -14, 8, 28 - i % 3, [p.cloth, 'leather', p.edge, 'moss', 'red'][i % 5], 1, ink, 1.1) +
    L('M-3 -10H3M-3 -7H3M-3 7H3', thread, 1) + (i % 2 ? stud(0, -1, 1.6) : ''), i === count - 1 ? 7 : 0)));
function shelf(p) {
  const contents = {
    human: () => spines(p, -61, 0, 9) + roll(39, -7, .81) + roll(42, 9, .88, -3),
    elven: () => leaves(-42, -1, .81) + roll(-1, -6, .76, 5) + roll(4, 6, .8, -4) + spines(p, 33, 1, 4),
    'wood-elf': () => leaves(-42, 3, .81) + leaves(-11, -4, .62) + blossom(-12, -6, .86, 'red') + roll(33, -5, .84) + roll(32, 8, .81),
    undead: () => skull(-48, -2, .77) + skull(-18, 0, .72) + spines(p, 6, 1, 7),
    steampunk: () => gear(-45, 1, 18) + gear(-17, -4, 12, 'steel') + spines(p, 4, -2, 7),
    gnomish: () => spines(p, -61, 0, 6) + gear(0, 4, 15) + gear(22, -5, 12, 'steel') + bottle(49, 1, 1.23, 'glass'),
    japanese: () => repeat(4, i => roll(-51 + i * 33, 0, .77, 90)),
    pirate: () => roll(-47, -8, .9) + roll(-45, 7, .84) + spines(p, -12, -1, 4) + bottle(39, -1, 1.1, 'wine'),
  };
  const stock = contents[p.id]?.() ?? (['dwarven', 'high-elf', 'celestial', 'vampiric', 'tiefling'].includes(p.id) ?
    spines(p, -60, 0, 5) + G(0, 0, mark(p, 0, 0, .82)) + spines(p, 24, 0, 5) :
    repeat(5, i => bottle(-50 + i * 25, i % 2 ? 3 : -4, .94, [p.jewel, 'amber', p.cloth, 'glass', p.jewel][i], 35 - i * 16)));
  return centred(224, 97, plank(p) + R(-68, -21, 136, 42, 'bark', 5) + stock +
    R(-73, 16, 146, 8, p.face, 2) + L('M-69 18H69', edgeLight, 1.4) + pair(0, 0, end(p, -81, 0, 1.07)));
}
function desk(p) {
  const chart = p.id === 'pirate' || p.id === 'nomadic' || p.id === 'desert';
  const scrolls = p.id === 'japanese' || p.id === 'elven' || p.id === 'celestial';
  const sheet = (x, y, a, face = 'paper') => G(x, y, R(-17, -22, 34, 44, face, 2, ink, 1.4) +
    L(repeat(7, i => `M-12 ${-16 + i * 5}h${i % 3 ? 24 : 14}`), '#653f2d', 1.1) +
    C(10, 14, 5, 'velvet', ink, 1) + star(10, 14, 3), a);
  const loose = {
    orcish: () => sheet(-17, 1, -6, 'linen') + G(6, -1, end(p, 0, 0, .8), 22),
    beastfolk: () => sheet(-20, -1, -9) + sheet(-1, 1, 14, 'linen') + G(14, -4, end(p, 0, 0, .7), 24),
    goblin: () => sheet(-31, 2, 11) + gear(-6, -6, 14, 'iron') + gear(15, 6, 10) + bottle(4, 9, .66, 'emerald'),
    'wood-elf': () => sheet(-14, 0, -9) + leaves(5, 0, .62) + blossom(5, -4, .91, 'amber'),
    halfling: () => book(-17, -1, .77, 7) + bottle(21, 7, .82, 'amber'),
    gnomish: () => sheet(-27, 0, 8) + sheet(-1, 0, -7, 'glass') + gear(-2, -2, 13),
    steampunk: () => G(-11, 0, R(-33, -19, 66, 38, 'blue', 1) + C(-13, 1, 12, 'none', pale, 1.2) +
      C(11, -3, 8, 'none', pale, 1.2) + L('M-27 1H28M-14 -14V14M11 -16V11M4 13H28', pale, 1.1), -5),
    vampiric: () => sheet(-32, 0, -6) + sheet(-7, 0, 9, 'linen') + blossom(15, 5, 1.02, 'velvet'),
    undead: () => sheet(-18, 2, 4) + skull(9, -6, .75),
    'dark-elf': () => G(-10, 0, R(-22, -24, 44, 48, 'coal', 3) + R(-18, -20, 36, 40, 'violet', 2, thread, 1.2) + mark(p, 0, 0, .72), -10),
    'high-elf': () => sheet(-23, 0, -4) + sheet(-1, 0, 9, 'linen') + star(12, -9, 10, 'gold', 6),
    tribal: () => G(-7, 0, R(-34, -22, 68, 44, 'straw', 3) +
      L(repeat(14, i => `M${i * 4 - 28} -18v36`), cut, .84) + mark(p, 0, 0, .8), -7),
  };
  const paper = loose[p.id]?.() ?? (chart ? G(-13, 0, R(-42, -26, 84, 52, 'paper', 1) +
    P('M-41 -19L-25 -22L-29 -9L-16 -5L-21 12L-41 19ZM41 -9L33 -1L28 22L40 25Z', 'moss', ink, 1) +
    star(24, -12, 9, 'blue', 8) + L('M-30 11Q-16 18 2 -7L13 -3M11 -7L16 0M16 -7L11 0', '#884330', 1.8), -5) :
    scrolls ? G(-9, 0, R(-32, -25, 64, 50, 'paper', 1) + roll(-30, 0, 1, 90) + roll(29, 0, 1, 90) +
      mark(p, 0, -2, .84) + L('M-16 18H16', '#8d4737', 1.3), 5) : book(-11, 0, .94, -6));
  const tools = p.id === 'gnomish' || p.id === 'steampunk' ? gear(43, -9, 16) + gear(57, 8, 9, 'steel') :
    p.id === 'japanese' ? C(49, -9, 11, 'coal') + G(44, 5, R(-2, -15, 5, 32, 'pine', 1) + P('M-2 -15L0 -25L3 -15Z', 'coal'), 24) :
      quill(chart ? 40 : 48, 4, .72, 4);
  return centred(220, 122, G(0, 0, plank(p), 0, 1, 1.28) + pair(0, 0, end(p, -83, 0)) +
    (chart ? '' : roll(-61, -2, .86, 85)) + paper + tools);
}

function screen(p) {
  const wood = ['japanese', 'wood-elf', 'halfling', 'elven'].includes(p.id);
  return centred(252, 108, repeat(3, i => G((i - 1) * 74, 0,
    R(-37, -32, 74, 64, p.edge, 3) + R(-31, -28, 62, 56, wood ? 'linen' : p.cloth, 1) +
    R(-27, -24, 54, 48, 'none', 0, thread, 1.3) +
    (wood ? L('M-31 16Q-15 14 -5 -1L12 -11L31 -9M0 -5L5 -25M-11 5L-22 -12', '#604035', 2.4) +
      blade(-14, 10, .56, 113, 'jade') + blossom(-20, -8, .82, p.id === 'japanese' ? 'berry' : 'amber') +
      blossom(6, -17, .81, 'plum') + blossom(17, -6, .94, 'red') :
      G(0, 0, L(p.round, edgeLight, 1.8), 0, .58, .54) + mark(p, 0, 0, .86, (i - 1) * 8)) +
    G(-35, 0, end(p, 0, 0, .91), 0, .7, 1) + (i === 2 ? end(p, 35, 0, .92) : ''), i % 2 ? 12 : -12)));
}
function rug(p) {
  if (p.id === 'beastfolk' || p.id === 'orcish') return centred(234, 162,
    P('M-53 -41L-80 -69L-101 -63L-78 -29L-95 -7L-76 25L-99 52L-88 65L-46 44Q0 68 46 44L88 65L99 52L76 25L95 -7L78 -29L101 -63L80 -69L53 -41Q0 -68 -53 -41Z', p.face) +
    G(0, 0, fur(0, 0, 1, p.id === 'beastfolk' ? 'bone' : 'leather'), 0, 2.26, 1.57) + mark(p, 0, 0, 1.6));
  const circle = ['high-elf', 'celestial', 'halfling', 'desert', 'dark-elf', 'gnomish', 'tribal'].includes(p.id);
  const textile = circle ?
    G(0, 0, medallion(p, p.cloth), 0, 1.73) + wheel(12, i => G(0, -43, poly(0, 0, 10, 4, i % 2 ? p.face : p.edge, 0, thread, 1.4) +
      star(0, 0, 5, 'pearl')), 0, 0) + C(0, 0, 30, p.edge, thread, 2) + mark(p, 0, 0, 1.22) :
    pair(0, 0, L(repeat(31, i => `M-97 ${i * 4 - 60}l-9 ${i % 2 ? -1 : 1}`), '#dfbe85', 2.3)) +
    R(-97, -65, 194, 130, p.cloth, 2) + R(-93, -61, 186, 122, 'none', 1, thread, 1.6) +
    R(-79, -47, 158, 94, p.edge, 0, thread, 2) + G(0, 0, fitted(p.long, p.cloth, .76, 1)) +
    pair(0, 0, end(p, -61, 0, .99) + L('M-85 -46V46', thread, 2) +
      repeat(6, i => poly(-86, i * 18 - 45, 5.3, 4, p.trim, 0, ink, .8))) +
    repeat(2, i => G(0, i ? 54 : -54, L(repeat(18, j => `M${j * 9 - 81} 0l4 -4 5 4 -5 4Z`), thread, 1.25))) +
    G(0, 0, medallion(p, p.cloth), 0, 1.02, .94) + mark(p, 0, 0, 1.29);
  return circle ? centred(164, 164, textile) : centred(226, 146, textile);
}
export const furniture = { bed, chair: p => seat(p, true), stool: p => seat(p, false), bench, table, chest, desk, shelf, screen, rug };
