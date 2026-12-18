// Natural-history plates. Local coordinates run from -50 to 50 around the
// centre of the object. Everything is drawn with light from the north-west.
import { C, G, L, P, dice, repeat } from './prop-ink.mjs';

export const rad = Math.PI / 180;
export const n = value => Math.round(value * 10) / 10;
export const at = (a, r, x = 0, y = 0) => [n(x + Math.sin(a * rad) * r), n(y - Math.cos(a * rad) * r)];
export const pt = (a, ...args) => at(a, ...args).join(' ');
export const solid = (d, color) => P(d, color, 'none');
export const ink = '#292535', white = '#fff6cf', shadow = '#20172850';
export const placement = (rows, paint) => rows.map(([x, y, s, a = 0, sy], i) =>
  G(x, y, paint(i), a, s, sy)).join('');

// Each ramp gives outline, deep shade, body, sunny face and edge light.
export function ramps(dict) {
  return Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, v.split(' ').map(c => '#' + c)]));
}
export const leaves = ramps({
  oak: '263628 304d34 598043 90ad4a d7da71',
  birch: '2c3929 466338 7a9e3f b1c253 f6e680',
  hazel: '353027 51492b 818135 b5ad4a ffe690',
  fern: '16352b 225335 468645 88ba4a e1ed75',
  pine: '182e2b 20473a 386853 69995d b8ce7c',
  spruce: '12292b 193f40 32645e 5f9381 a1d0a6',
  ice: '213347 38617a 6596ad b8dce2 f4ffff',
  snow: '374659 5a839b 96b8cc d8e7ed fffef2',
  gold: '522d24 91411e d97b21 f5b731 ffe287',
  flame: '532031 91212a cf3c21 f27b26 ffcb61',
  copper: '47252a 753123 ac5024 db8634 ffd984',
  grass: '3e3924 71642f 9c8b3c d0bc58 ffe191',
  sage: '29352c 3e5942 698862 9fb37a e5ecae',
  palm: '203125 2c5535 508937 96b63c e3db71',
  jungle: '112b29 114537 1d7651 52ac56 b7d85f',
  lagoon: '123440 135058 228577 62ba86 b8e893',
  olive: '282e29 3f4b29 646d36 949841 d3c960',
  plum: '301c37 532351 95406e cf6d8f ffa995',
  pink: '4a2843 8b4564 d97388 f9adab ffe5d6',
  amethyst: '281d3a 42245d 753881 ad69be f5bdef',
  moon: '1c2a43 244262 306c8e 66bebe bcffe7',
  sea: '0e3946 155466 1b898e 3dcdc4 b9ffff',
  lilac: '382540 645085 9485b8 d1b3d6 ffe7eb',
  silver: '303745 4a6672 819e9f c1d7bc fff5c3',
  rot: '2e1b31 483451 744365 a37377 eacb88',
  blood: '291422 4c1424 871629 d5342b ff8642',
  ash: '27222d 373340 595460 908279 d1bfa4',
  poison: '202d28 35532e 678829 9ece38 e6ff74',
});

export function randomFor(key) {
  let seed = 5381;
  for (const c of key) seed = Math.imul(seed, 33) ^ c.charCodeAt(0);
  return dice(seed);
}

// A loose scatter within a disc. Independent streams keep the layout stable
// when detail inside one of the individual leaves or stones is edited.
export function spray(seed, count, radius, min, max, paint) {
  const rng = randomFor(seed + '/spray');
  return repeat(count, i => {
    const a = i * 137.5 + rng() * 48;
    const [x,y] = at(a, radius * Math.sqrt((i + rng()) / count));
    const s = n(min + rng() * (max - min));
    return G(x,y,paint(i), Math.round(a + 150 * rng()), s);
  });
}

export function glint(x, y, r = 1, hue = white) {
  return G(x,y,solid('M0 -7L1 -1L5 0L1 1L0 7L-1 1L-5 0L-1 -1Z', hue) +
    C(0,0,1.3,'#fff','none'), 0, r);
}

export function mote(x, y, r = 1, tone = 'emerald') {
  const hue = ({emerald:'luxjade',crystal:'luxice',plum:'luxviolet'})[tone] || tone;
  return G(x,y,'<g opacity=".23">'+C(0,0,8,hue,'none') + C(0,0,5,hue,'none')+'</g>' +
    C(0,0,3.8,hue,'none') + C(-.5,-.4,1.6,hue,'none'),0,r);
}

export function swarm(seed, tone = 'light', count = 15) {
  const rng = randomFor(seed);
  return repeat(count, i => {
    const a = 360 * i / count, r = 12 + 23 * rng();
    const [x,y] = at(a, r);
    const s = .54 + .82 * rng();
    return G(x,y,(i % 3 ? '' : L('M-3 2Q-8 -2 -6 -4M3 2Q9 0 7 -3','#edffc898',1.8)) +
      mote(0,0,1,tone) + (i % 4 ? '' : glint(0,0,.98)), a,s);
  });
}
