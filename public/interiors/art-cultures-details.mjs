import {
  C, E, G, L, P, R, blossom, bottle, dish, flame, leaves, planks, poly, repeat,
  rim, roundWood, star, stud, wheel,
} from './prop-ink.mjs';
import { mug } from './prop-taproom.mjs';
import { blade, end, gear, ink, jewel, mark, pair, pale, scales, skull, stem, thread } from './art-cultures-craft.mjs';
import { centred, medallion, plank } from './art-cultures-furniture.mjs';

const spiral = (x, y, s, angle = 0) => G(x, y,
  stem('M-28 16C-17 26 10 29 18 10C32 -23 -12 -32 -16 -7C-18 7 -3 13 3 2', 'oak', 11) +
  L('M-29 12C-18 23 10 25 15 9C24 -20 -10 -27 -13 -6Q-13 6 1 1', '#ffd385', 1.8) +
  blade(6, -19, .81, 51, 'leaf') + blade(-12, -17, .72, -28) + blossom(-6, -17, .84, 'pearl'), angle, s);
const spout = (x, y, s = 1) => G(x, y, R(-12, -21, 24, 42, 'iron', 6) +
  L('M-8 9V17M-4 9V17M0 9V17M4 9V17M8 9V17', ink, 1.5) + C(0, -6, 11, 'brass') +
  R(-4, -14, 8, 24, 'gold', 3) + E(0, 10, 4, 3, 'coal', thread, 1.4) +
  R(-7, -21, 14, 11, 'velvet', 4) + stud(0, -15, 3), 0, s);

const fruit = (x, y) => G(x, y, blade(2, -11, .54, 72) + blade(-6, -8, .41, -48) +
  repeat(10, i => C(-10 + (i % 3) * 8 + Math.floor(i / 3) * 1.4, -5 + Math.floor(i / 3) * 6.6,
    5, i % 2 ? 'plum' : 'wine', ink, 1)));
const bills = (x, y) => G(x, y, repeat(3, i => G(0, 0,
  R(-10, -13, 19, 27, 'paper', 1, ink, 1.2) + L('M-7 -8H6M-7 -4H5M-7 0H2', '#643b26', .9) +
  C(5, 6, 3.9, 'red', ink, .8), i * 17 - 21)), -8);
const coins = (x, y) => G(x, y, repeat(6, i => G(Math.sin(i * 5) * 12, Math.cos(i * 2.8) * 10,
  C(0, 0, 5.2, i % 3 ? 'gold' : 'steel', ink, .9) + C(0, 0, 3.5, 'none', '#845128', .7))));
const loaf = (x, y) => G(x, y, E(0, 0, 22, 12, 'straw') +
  L('M-12 -6L-7 5M-3 -8L2 6M6 -7L12 4', '#80402a', 2.7) +
  L('M-11 -7L-6 4M-2 -9L3 5M7 -8L13 3', pale, 1.4), -12);

// Each counter carries traces of its last guests, in addition to the local
// drinking service. Keep the centre clear when the section is set for food.
function counterSet(p) {
  const bowl = (x, y) => G(x, y, dish(0, 0, 17) + C(0, 0, 11, p.jewel));
  const flask = (x, y) => bottle(x, y, 1.28, p.jewel);
  const service = {
    'dark-elf': () => flask(-81, -2) + fruit(-47, -1) + G(0, -2, mark(p, 0, 0, .66)),
    'wood-elf': () => leaves(-85, -7, .74) + bowl(-60, 2) + fruit(-29, 0) + bottle(4, 2, .92),
    'high-elf': () => bowl(-62, 1) + bowl(-26, 2) + star(12, -3, 10, 'gold', 6),
    dwarven: () => G(-88, 0, rim(0, 0, 24, 'iron') + roundWood(0, 0, 19) + stud(9, -6, 4)) +
      mug(-44, 0, .44, 'amber', -12) + coins(-5, 1),
    beastfolk: () => G(-86, 0, horn(p), 0, .58) + loaf(-33, 1) + bowl(10, 0),
    orcish: () => skull(-89, 0, .94) + mug(-48, 0, .46, 'wine', 18) + G(-5, 0, scales(0, 0, .72)),
    goblin: () => G(-74, -1, planks(-35, -16, 70, 32, 2, 'pine') + flask(-13, 1) + bottle(13, 2, .92, 'wine'), 5) +
      coins(-12, 0) + gear(15, -3, 10),
    halfling: () => loaf(-80, -6) + fruit(-50, 5) + bowl(-15, 0) + blossom(14, -5, .76, 'berry'),
    gnomish: () => gear(-92, -6, 17) + gear(-66, 4, 12, 'steel') + flask(-33, 1) + bills(5, 1),
    dragonborn: () => flask(-80, -2) + fruit(-51, 1) + G(-10, -1, horn(p), -6, .61),
    tiefling: () => fruit(-83, 1) + bottle(-55, -4, 1, 'wine') + bowl(-24, 1) + coins(10, 2),
    celestial: () => pair(-58, 0, G(-23, 0, bowl(0, 0) + star(0, 0, 7))) + leaves(-10, -2, .68) + blossom(-10, 0, .9, 'pearl'),
    undead: () => skull(-84, -2, .87) + flask(-49, 1) + G(-6, 0, end(p, 0, 0, .75), 71),
    vampiric: () => fruit(-87, 2) + flask(-58, 0) + bowl(-24, 1) + blossom(3, 1, 1, 'velvet') + blossom(15, -5, .7, 'red'),
    pirate: () => mug(-100, -4, .45, 'wine', 14) + bills(-56, -5) + coins(-23, 1),
    nomadic: () => bowl(-83, -1) + bowl(-44, 0) + loaf(-3, 0),
    japanese: () => G(-70, 0, R(-41, -18, 82, 36, 'coal', 3) + repeat(3, i => G(-26 + i * 26, 0,
      dish(0, 0, 12) + C(0, 0, 7, 'amber')))) + blossom(0, 0, 1.13, 'pearl'),
    desert: () => bowl(-65, 0) + fruit(-33, -2) + blade(-5, 2, .79, -41, 'leaf') + blade(6, 0, .71, 41),
    steampunk: () => gear(-95, -2, 20, 'steel') + gear(-65, -3, 15) + flask(-34, 2) + mark(p, 0, 0, .79),
    tribal: () => bowl(-88, 0) + leaves(-50, 0, .77, 'leaf') + bottle(-27, 4, 1, 'amber') + coins(8, -2),
  };
  return service[p.id]?.();
}

function bar(p) {
  const tree = p.id === 'elven', log = p.id === 'beastfolk';
  const drinks = G(-85, -3, R(-29, -17, 58, 34, p.cloth, 4) + R(-26, -14, 52, 28, 'none', 2, thread, 1) +
    bottle(-17, -4, .87, 'wine') + bottle(0, 4, .84, 'amber') + bottle(17, -4, .88, 'emerald'), -3);
  const tavern = p.id === 'human' || p.id === 'dwarven' || p.id === 'steampunk';
  const top = tavern ? G(71, -3,
    R(-48, -22, 96, 46, p.trim, 6) + R(-44, -19, 88, 39, 'coal', 5) +
    repeat(3, i => spout((i - 1) * 28, 0, .94))) :
    p.id === 'japanese' || p.id === 'halfling' ? G(67, 1, tea(p), 0, .81) :
    G(p.id === 'pirate' ? 43 : 73, 0, serving(p), 0, .59);
  const counter = tree ?
    P('M-153 25C-119 60 -52 28 -3 31C45 34 100 59 141 24L142 -19Q115 -36 66 -21Q1 -10 -55 -32Q-95 -48 -131 -30Z', 'bark', ink, 3) +
    P('M-148 16C-126 43 -63 19 -8 24S93 47 141 14L135 -23Q116 -34 64 -26Q7 -18 -47 -34Q-103 -45 -134 -26Z', 'pine') +
    repeat(8, i => L(`M-126 ${i * 6 - 20}Q-96 ${i * 5 - 35} -50 ${i * 6 - 24}T41 ${i * 6 - 13}T125 ${i * 6 - 21}`, '#71321d90', 1.1)) +
    stem('M-120 36C-39 9 -15 29 40 35S121 42 129 32', 'jade', 6) +
    pair(0, 0, spiral(-134, -5, 1.1, -22) + blade(-115, 32, .82, 71, 'leaf') + blade(-96, 28, .74, 109) + blossom(-121, 34, .7, 'pearl')) :
    log ? P('M-149 -34L-73 -37L-30 -30L53 -38L143 -28V36L101 33L49 42L-11 34L-60 39L-146 32Z', 'bark') +
      P('M-147 -25L-86 -32L-46 -25L49 -31L149 -22V28L95 24L43 32L-39 26L-144 24Z', 'oak') +
      L(repeat(11, i => `M-130 ${i * 4 - 20}q72 ${12 - i} 112 0t145 3`), '#643722ad', 1.1) +
      pair(0, 0, G(-141, 0, roundWood(0, 0, 30) + repeat(4, i => C(0, 0, i * 5 + 4, 'none', cut, 1.3)), 0, .82, 1.29) + end(p, -124, -13)) :
      G(0, 0, plank(p), 0, 1.62, 1.12) +
      (p.id === 'pirate' ? end(p, -137, 0, 1.13) + mark(p, 103, 1, .83) : pair(0, 0, end(p, -135, 0, 1.16)));
  const rail = tavern ? repeat(5, i => G(-128 + i * 64, 34, R(-4, -7, 8, 19, 'brass', 2) + stud(0, -3))) +
    R(-139, 40, 278, 7, 'gold', 3) + L('M-134 42H132', pale, 1.4) : '';
  const place = counterSet(p) ?? (drinks +
    (tree ? blade(-32, -12, .81, -61) + blossom(-25, -9, .8, 'pearl') + blossom(-37, -3, .61, 'amber') :
      mug(-32, 1, .4, 'amber', -16)) +
    G(0, 0, R(-15, -12, 30, 24, 'linen', 2) + L('M-11 -10V10M-8 -10V10M11 -10V10', p.cloth, 1.5), 10));
  return centred(354, 114, counter + place + top + rail);
}
const cut = '#542719a6';
const tea = p => E(0, 0, 44, 32, p.edge) + E(0, 0, 40, 28, p.cloth, thread, 1.6) +
  G(-10, -1, E(-16, 0, 7, 12, 'none', ink, 7) + E(-16, 0, 7, 12, 'none', thread, 4) +
    P('M10 -6L28 -13L31 -9L13 5Z', p.face) + C(0, 0, 18, p.id === 'japanese' ? 'iron' : 'porcelain') +
    C(0, 0, 12, p.edge, thread, 1.6) + stud(0, 0, 4), 22) +
  repeat(2, i => G(i ? 21 : 18, i ? 10 : -13, dish(0, 0, 11) + C(0, 0, 7.5, 'amber', ink, 1.4)));
const horn = p => P('M44 -20Q19 37 -30 20L-35 -19Q1 13 44 -20Z', 'bone') +
  L('M-18 14Q6 21 29 -6M-1 6L5 19M5 5L11 17', '#854927', 1.5) +
  E(-24, 0, 21, 24, p.trim) + E(-25, 0, 16, 20, p.jewel) + L('M-37 -2Q-34 -15 -25 -16', pale, 2.8) +
  P('M31 -11L45 -22L38 -8Z', 'gold');
const serving = p => {
  if (['japanese', 'desert', 'halfling', 'high-elf', 'nomadic'].includes(p.id)) return tea(p);
  if (['orcish', 'beastfolk', 'tribal', 'dragonborn'].includes(p.id)) return horn(p);
  if (['human', 'dwarven', 'pirate', 'steampunk', 'goblin'].includes(p.id))
    return G(-6, 0, mug(0, 0, .85, p.id === 'goblin' ? 'emerald' : p.id === 'pirate' ? 'wine' : 'amber', -17) +
      (p.id === 'human' ? '' : mark(p, 0, 6, .48)));
  if (p.id === 'elven' || p.id === 'wood-elf') return G(0, 0,
    wheel(6, () => blade(0, -18, 1, 21, 'leaf'), 0, 0) + C(0, 0, 25, 'gold') +
    C(0, 0, 21, p.jewel) + blossom(-7, -4, .82, 'pearl') + blossom(5, 7, .61, 'plum'));
  return G(0, 0, medallion(p, p.edge), 0, .93) + C(0, 0, 26, p.trim) +
    C(0, 0, 21, p.jewel) + L('M-16 -2Q-13 -16 2 -16', '#fff5c3cc', 2.6) +
    pair(0, 0, jewel(-29, 0, 5, p.jewel));
};
function vessel(p) {
  const swan = P('M-32 -19Q-54 -24 -42 0Q-48 -15 -31 -7Z', 'gold') +
    P('M32 -19Q54 -24 42 0Q48 -15 31 -7Z', 'gold');
  const additions = {
    dwarven: () => pair(0, 0, G(-32, 4, R(-6, -16, 12, 32, 'brass', 1) + stud(0, -10, 3) + stud(0, 10, 3), -8)),
    'dark-elf': () => pair(0, 0, G(-33, 0, end(p, 0, 0, .72), -15)),
    'wood-elf': () => blade(-27, 15, .81, -86, 'jade') + blossom(-31, 16, .7, 'amber'),
    orcish: () => G(1, 14, R(-4, -13, 8, 24, 'iron', 2) + stud(0, 2, 2.3), -9) +
      G(16, 9, R(-3, -11, 6, 20, 'iron', 2) + stud(0, 1, 2), -33),
    goblin: () => R(-39, 3, 18, 11, 'iron', 2) + stud(-34, 8) + stud(-26, 8),
    dragonborn: () => scales(8, 11, .64) + scales(24, 2, .53),
    tiefling: () => swan + jewel(0, 27, 7, 'wine'),
    celestial: () => star(0, 0, 10, 'gold', 6) + swan,
    undead: () => skull(0, 28, .56),
    vampiric: () => blossom(-29, 15, .95, 'velvet') + blossom(-20, 25, .71, 'red'),
    pirate: () => G(-34, 0, end(p, 0, 0, .84), -8) + coins(24, 20),
    steampunk: () => gear(-29, 13, 13),
    tribal: () => G(11, 12, end(p, 0, 0, .78), 61),
    halfling: () => blossom(-27, 18, .81, 'berry') + blade(-32, 14, .56, -51),
    'high-elf': () => mark(p, -26, 15, .54),
    desert: () => blade(-17, 15, .6, 62) + blade(-31, 13, .54, -44, 'leaf'),
    nomadic: () => pair(0, 0, G(-38, 6, end(p, 0, 0, .65), 15)),
  };
  return centred(108, 94, serving(p) + (additions[p.id]?.() ?? ''));
}

function lantern(p) {
  const loop = C(0, -38, 9, 'none', ink, 6) + C(0, -38, 9, 'none', thread, 3);
  const fireflies = p.id === 'elven' || p.id === 'wood-elf' || p.id === 'beastfolk';
  let body;
  if (fireflies) {
    body = loop + E(0, 3, 32, 36, p.edge) + E(0, 3, 27, 33, 'pool', thread, 2) +
      repeat(12, i => G(Math.sin(i * 5) * 19, Math.cos(i * 3.3) * 23 + 4,
        C(0, 0, 4.2 + i % 3, '#d6c44c29', 'none') + C(0, 0, 2.3 + i % 3 * .58, 'light', 'none'))) +
      C(0, 2, 6, 'light', 'none') + pair(0, 0,
        L('M-5 -29C-24 -10 -24 14 -6 33M-12 -26Q-43 5 -11 32', ink, 3.8) +
        L('M-5 -29C-24 -10 -24 14 -6 33M-12 -26Q-43 5 -11 32', thread, 1.6)) +
      R(-14, -35, 28, 8, p.trim, 3) + R(-14, 32, 28, 8, p.trim, 3) +
      (p.id === 'beastfolk' ? pair(0, 0, end(p, -31, -3, .78)) :
        blade(-17, -29, .95, -60, p.id === 'elven' ? 'leaf' : 'jade') +
        blade(15, -29, .78, 68) + blossom(0, -28, .82, p.id === 'elven' ? 'pearl' : 'berry'));
  } else if (p.id === 'japanese' || p.id === 'nomadic') {
    body = loop + E(0, 0, 38, 36, p.cloth) + E(0, 0, 32, 32, 'light') +
      repeat(7, i => { const y = (i - 3) * 8, dx = Math.sqrt(35 * 35 - y * y);
        return L(`M${-dx} ${y}Q0 ${y + 6} ${dx} ${y}`, '#612421b0', 1.6); }) +
      R(-15, -37, 30, 8, 'coal', 2) + R(-15, 30, 30, 8, 'coal', 2) + mark(p, 0, 0, .76);
  } else {
    const tableLight = ['celestial', 'high-elf', 'dark-elf', 'desert', 'tiefling'].includes(p.id);
    body = tableLight ? wheel(6, () => G(0, -31, end(p, 0, 0, .52), 0), 0, 0) :
      loop + pair(0, 0, end(p, -33, 3, 1.08));
    body += G(0, 3, medallion(p, 'light'), 0, .88) +
      G(0, 3, wheel(4, () => P('M-6 -26L0 -16L6 -26Z', p.trim, ink, 1.3) + stud(0, -24, 2), 0, 0, 45)) +
      C(0, 4, 16, 'light', '#7b4022', 1.5) + flame(-1, 7, .98) + mark(p, 0, 30, .39);
  }
  return centred(108, 108, body);
}
function hearth(p) {
  const open = ['wood-elf', 'tribal', 'nomadic', 'beastfolk', 'orcish', 'goblin'].includes(p.id);
  const structure = open ?
    wheel(12, i => G(0, -41, poly(0, 0, 12 + i % 2, 6, i % 3 ? 'stone' : 'slate', 20) +
      L('M-8 -3L-2 -8H6', '#fff1beac', 1.4)), 0, 0) + C(0, 0, 36, 'coal') + G(0, -45, mark(p, 0, 0, .56)) :
    G(0, 0, plank(p), 0, .95, 1.42) + pair(0, 0, end(p, -72, -1, 1.22)) +
    G(0, 0, medallion(p, 'coal'), 0, 1.5, 1.14) + mark(p, 0, -38, .57);
  const fire = G(0, 6, E(0, 4, 31, 22, 'fire', '#7b2c26', 2) +
    pair(0, 0, G(0, 6, R(-31, -6, 62, 12, 'walnut', 4) + L('M-26 -2H20M-21 2H10', '#ffb060', 1.3) +
      E(-26, 0, 4.3, 5.8, 'pine'), 30)) + flame(-17, 2, 1.1) + flame(11, 6, 1.26) + flame(-3, -6, 1.43));
  return open ? centred(120, 120, structure + fire) : centred(210, 135, structure + fire);
}
function shrine(p) {
  const bloom = ['elven', 'wood-elf', 'halfling', 'japanese', 'tribal'].includes(p.id);
  const offerings = bloom ? leaves(0, 0, .71) + blossom(0, 0, 1.05, p.id === 'elven' ? 'pearl' : 'berry') :
    p.id === 'undead' || p.id === 'orcish' ? skull(0, 0, .85) :
    C(0, 0, 16, p.trim) + C(0, 0, 12, p.edge) + jewel(0, 0, 10, p.jewel);
  return centred(186, 128, G(0, 1, plank(p), 0, .83, 1.14) +
    G(0, 4, P('M-23 -37H23V43L0 54L-23 43Z', p.cloth) +
      L('M-19 -34V39L0 48L19 39V-34', thread, 1.8) + star(0, 35, 6)) +
    pair(0, 0, end(p, -68, -9, .85) + G(-47, 8, offerings)) +
    G(0, -14, medallion(p, p.edge), 0, .94) + mark(p, 0, -14, 1.16));
}

// One large, trade-specific object for the centre of each room. These pieces
// also provide the little storytelling details a player sees when zooming in.
const focal = {
  human: () => G(0, 0, planks(-47, -38, 94, 76, 5, 'walnut') + G(-8, -6, roundWood(0, 0, 35) +
    wheel(8, () => stud(0, -30), 0, 0) + spout(0, 0, 1.04)) + mug(25, 16, .44, 'amber', 17), -6),
  elven: () => C(0, 0, 37, 'water') + wheel(5, i => G(0, -31,
    blade(-4, 0, 1.02, 46, i % 2 ? 'leaf' : 'jade') + blossom(9, -6, .87, 'pearl')), 0, 0) +
    spiral(0, 5, .82) + C(4, 2, 9, 'crystal'),
  'dark-elf': () => wheel(8, () => P('M0 0L-6 -32L0 -50L6 -32Z', 'iron') +
    L('M0 -47V-9M0 -41Q12 -24 29 -29M0 -30Q9 -16 21 -21', '#bdd0e2', 1.15), 0, 0) +
      C(0, 0, 26, 'plum') + L('M-19 -6Q-13 -20 2 -20', pale, 1.5),
  'wood-elf': () => leaves(0, 0, 1.53) + leaves(0, 0, 1.13, 'moss', 9, 20) +
    G(-11, 8, roundWood(0, 0, 23) + repeat(4, i => C(0, 0, i * 4 + 3, 'none', cut, 1.3))) +
    repeat(3, i => blossom(3 + 13 * i, [-26, -11, 4][i], 1.1, i % 2 ? 'berry' : 'amber')),
  'high-elf': p => wheel(6, () => end(p, 0, -31, .62), 0, 0) +
    C(0, 0, 31, 'gold') + C(0, 0, 26, 'pool') + mark(p, 0, 0, .93) + star(-12, -11, 4, 'pearl'),
  dwarven: p => G(0, 0, medallion(p), 0, 1.1) +
    P('M-49 0L-22 -16H11V-21H44V21H11V16H-22Z', 'iron') +
    L('M-39 0L-19 -12H13M15 -16H39V10', '#fff0d4', 2) + G(15, 5, mark(p, 0, 0, 1.23), -15),
  beastfolk: p => pair(0, 0, G(-24, -18, end(p, 0, 0, 1.17), -32)) +
    G(0, 10, roundWood(0, 0, 37) + furDrum(p)),
  orcish: p => G(0, 0, medallion(p), 0, 1.05) + pair(0, 0, G(-20, -7, end(p, 0, 0, 1.24), -33)) +
    skull(0, 6, 1.25) + P('M-6 -7L0 4L5 -12L-1 -8Z', 'red', 'none'),
  goblin: () => G(-12, 6, rim(0, 0, 34, 'iron') + C(0, 0, 26, 'emerald') +
    repeat(8, i => C(15 * Math.cos(i * 2.4), 16 * Math.sin(i * 2.4), 3 + i % 3, 'leaf', '#145544', 1))) +
    G(20, -16, gear(0, 0, 25, 'brass', 8) + bottle(0, 0, 1.4, 'emerald')) + bottle(32, 19, 1.1, 'amber'),
  halfling: () => roundWood(0, 0, 46) + dish(0, 0, 38) + C(0, 0, 30, 'straw') + C(0, 0, 25, 'berry') +
    repeat(2, i => G(0, 0, repeat(5, j => { const y = (j - 2) * 10, dx = Math.sqrt(675 - y * y);
      return R(-dx, y - 2.3, dx * 2, 5, 'straw', 1, '#8a492b', 1); }), i ? 62 : -26)) +
    blade(-28, 27, .73, -45) + blossom(-25, 28, .87, 'pearl'),
  gnomish: () => wheel(3, () => R(-5, -46, 10, 47, 'walnut', 2) + stud(0, -40, 4), 0, 0) +
    gear(0, 0, 27) + G(0, 0, R(-9, -37, 18, 76, 'brass', 4) + R(-13, -39, 26, 40, 'iron', 3) +
      R(-15, -42, 30, 8, 'gold', 2) + R(-7, 33, 14, 13, 'coal', 3) + L('M-8 -28V-3M-4 4V27', pale, 2), 41),
  dragonborn: () => wheel(10, i => blade(0, -37, .82, 47, i % 2 ? 'leather' : 'straw'), 0, 0) +
    repeat(3, i => G([-15, 15, 0][i], [-9, -9, 14][i], E(0, 0, 15, 21, i === 1 ? 'teal' : 'red') +
      scales(0, -1, .56) + L('M-10 -8L-5 -14', pale, 1.6), [15, -15, 5][i])),
  tiefling: p => pair(0, 0, G(-27, -4, end(p, 0, 0, 1.4), -15)) + C(0, 4, 27, 'gold') +
    C(0, 4, 23, 'plum') + G(0, 4, P('M-18 0Q0 -20 18 0Q0 20 -18 0Z', 'bone') + E(0, 0, 5, 10, 'wine')),
  celestial: () => wheel(12, i => G(0, 0, star(0, -39, i % 2 ? 6 : 12, 'gold')), 0, 0) +
    rim(0, 0, 32, 'gold') + C(0, 0, 26, 'pearl') + star(0, 0, 22, 'gold', 8) + jewel(0, 0, 8, 'crystal'),
  undead: p => wheel(4, () => G(0, -31, end(p, 0, 0, .85), 90), 0, 0, 45) +
    C(0, 0, 35, 'slate') + C(0, 0, 29, 'pool') + skull(0, 0, 1.23) +
    pair(0, 0, C(-11, 2, 3, 'emerald', 'none')),
  vampiric: p => G(0, 0, medallion(p), 0, 1, 1.16) +
    E(0, 0, 29, 37, 'coal', thread, 2) + E(0, 0, 24, 32, 'wine') +
    L('M-19 4L6 -26M-15 9L11 -22M-14 15L1 -3', '#ffedf566', 2.9) + mark(p, 0, 26, .95) +
    pair(0, 0, blossom(-22, -24, 1.04, 'red')),
  pirate: () => wheel(8, () => R(-3, -49, 6, 49, 'oak', 2) + E(0, -44, 4, 7, 'walnut') + stud(0, -36), 0, 0) +
    C(0, 0, 33, 'none', ink, 12) + C(0, 0, 33, 'none', '#ba7138', 8) + wheel(8, () => stud(0, -33, 3), 0, 0) +
    C(0, 0, 17, 'brass') + star(0, 0, 13, 'blue', 8) + stud(0, 0, 5),
  nomadic: p => G(-8, 0, R(-20, -42, 40, 84, 'leather', 12) + pair(0, 0, R(-29, -24, 17, 48, 'walnut', 6) +
    L('M-25 -16V15', thread, 1.8)) + repeat(2, i => R(-28, i ? 22 : -30, 56, 9, 'brass', 2)) + mark(p)) +
    G(24, 6, R(-10, -30, 20, 60, 'teal', 5) + R(-12, -7, 24, 14, 'leather', 3) + stud(0, 0, 4), 14),
  japanese: () => E(0, 8, 44, 33, 'blue') + E(0, 8, 39, 28, 'bark') +
    stem('M-3 15Q-12 0 7 -10L13 -28M-4 9L-26 -11M0 3L25 8', 'walnut', 7) +
    repeat(4, i => G([-25, 13, 26, -5][i], [-12, -25, 7, 16][i], leaves(0, 0, .77, 'jade', 8, i * 33) +
      blossom(-3, -3, .65, i % 2 ? 'pearl' : 'plum') + blossom(8, 5, .41, 'plum'))),
  desert: () => rim(0, 0, 46, 'terra') + C(0, 0, 39, 'water') + wheel(8, () => poly(0, -41, 5, 4, 'teal', 0, thread, 1.3), 0, 0) +
    wheel(7, () => blade(0, -15, .81, 20, 'gold'), 0, 0) + blossom(0, 0, 1.65, 'pearl') + C(0, 0, 6, 'water'),
  steampunk: p => G(-7, 7, gear(0, 0, 36, 'brass', 14)) + gear(25, -24, 20, 'steel') +
    stem('M-41 -25H-17V-4H18V30H37', 'brass', 8) + mark(p, -11, 1, 1.25) + end(p, 36, 16, .78),
  tribal: p => G(-14, 1, roundWood(0, 0, 34) + furDrum(p)) +
    G(25, -14, roundWood(0, 0, 24) + G(0, 0, furDrum(p), 0, .7)) +
    G(21, 20, R(-2, -26, 5, 49, 'walnut', 2) + E(0, -21, 7, 9, 'bone'), 46),
};
const furDrum = p => C(0, 0, 28, 'bone') + wheel(12, () => P('M-7 -26L0 -32L7 -26L0 -21Z', 'leather', ink, 1.3), 0, 0) +
  mark(p, 0, 0, .83);
const centerpiece = p => centred(114, 114, focal[p.id](p));
export const details = { bar, vessel, lantern, hearth, shrine, centerpiece };
