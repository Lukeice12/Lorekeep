import { C, E, G, L, P, repeat, wheel, star } from './prop-ink.mjs';
import { at, n, solid, placement, randomFor, glint, mote, ink, white, shadow } from './art-wild-ink.mjs';
import { palm, crown, roots } from './art-wild-trees.mjs';
import { flower, plume, fungi, lily } from './art-wild-plants.mjs';
import { rocks, crystals, basin } from './art-wild-earth.mjs';

const mirror = body => body + G(0,0,body,0,-1,1);
const patch = (x,y,s,seed,hue='fern',shape='fern')=>G(x,y,plume(seed,hue,shape,5),0,s);

function nest(seed, royal) {
  const rng = randomFor(seed);
  return E(0,2,38,36,'bark',ink,2) + E(0,0,30,30,'walnut',ink,1.7) +
    repeat(24,i=>G(0,0,P('M-16 -28Q-7 -26 11 -39L17 -41L14 -37L23 -35L7 -34L-3 -28L8 -27L-10 -25Z',
      i%3===0?'oak':i%3===1?'walnut':'straw','#412422',1.25) +
      L('M-10 -27L2 -29L11 -36M-7 -32L2 -33','#ffcd88',.88),i*15+rng()*9,.92,.79+rng()*.19)) +
    E(-1,0,21,20,shadow,'none') +
    placement(royal?[[0,1,1.1,-19]]:[[-9,-5,.82,35],[9,-4,.79,-28],[0,9,.72,87]],()=>
      P('M-10 -4Q-4 -21 5 -14Q15 -4 10 8C8 16 -6 19 -11 8Q-14 3 -10 -4Z',royal?'glass':'pearl',ink,1.7) +
      solid('M-9 -3Q-6 -15 3 -13Q-5 -10 -6 1Z','#fffbe8b8') +
      L('M-4 9l2 1M-7 6l1 1M6 -6l1 2M1 4l1 1M-3 -3l-.2 .2',royal?'#316276':'#99613e',2.2));
}

function court(seed) {
  const stone = P('M-6 7L-8 -4L-4 -10L5 -8L8 -1L6 8L0 10Z','slate',ink,1.5) +
    P('M-7 -3L-4 -9L5 -7L6 0L1 4L-6 2Z','stone',ink,1) +
    L('M-2 0L-1 -5L3 -3L-2 0','#466e57',1.1)+L('M-5 -4L-3 -7L2 -6',white,1.35);
  return C(0,0,36,'none','#50351d60',5) + C(0,0,29,'none','#ffe892af',1.25) +
    repeat(9,i=>G(...at(i*40,35),stone,i*40+7,.86+i%3*.075)) +
    G(0,0,roots(seed,'bog','fern'),-28,.51) +
    G(-2,-3,stone,-24,1.7,1.8) + patch(-17,11,.27,seed) + patch(14,-13,.2,seed,'olive');
}

function bower(seed) {
  return C(0,0,39,'none','#493122',4.3)+C(0,0,39,'none','gold',2.15)+
    wheel(12,()=>P('M-4 -39L0 -47L4 -39L0 -29Z','gold','#61311d',1.1) +
      C(0,-39,1.8,'emerald','#65371f',.55),0,0)+
    G(0,0,crown(seed,'lagoon','open','birch','pearl'),0,.92) +
    C(0,0,15,'gold',ink,1.5) + C(0,0,12.5,'pool',ink,1.2) + star(0,0,12,'gold',8) +
    mote(0,0,1.1,'light');
}

function pumpkins(seed) {
  const vine='M-38 15Q-11 24 -14 0C-17 -33 25 -37 36 -20Q40 -9 29 -6Q21 -6 27 -12M-14 3Q20 5 18 20Q16 32 29 30Q46 25 36 18Q28 13 27 21';
  return L(vine,'#28301d',4) + L(vine,'#90932e',2) +
    patch(-25,15,.47,seed,'olive','split') + patch(18,-12,.55,seed,'fern','split') +
    placement([[-18,-9,1.12,-29],[10,15,1.22,17],[24,-9,.82,-24],[-14,21,.66,12]],()=>
      E(0,2,16,15,shadow,'none') +
      repeat(8,i=>G(0,0,E(0,-6,5.5,9.5,'amber','#762c18',1.02)+
        L('M-2 -12Q-5 -9 -3 -5','#ffe880',1.4),i*45)) +
      P('M-3 2L-2 -2L-5 -6L-1 -8L3 -3L5 2L0 4Z','moss',ink,1.1));
}

function tracks() {
  const paw = P('M-5 4Q-7 0 -3 -3Q0 -7 4 -3L7 2Q10 10 3 8L0 7Q-7 10 -5 4Z','#628298','#d9eef4',1.2)+
    placement([[-7,-6,.92,-28],[-2.8,-10,1,-9],[3,-10,1,8],[7,-6,.92,25]],()=>
      E(0,0,2.1,3.8,'#577587','#d9eef4',1.1)+L('M0 -4L-.5 -6','#527184',1));
  return placement([[-36,15,1,72],[-19,-10,.9,89],[1,11,1,82],[20,-17,.95,91],[34,5,.9,78]],()=>paw);
}

function skull(mammoth=false) {
  const bone='#4a342f';
  const horn = mammoth ?
    P('M9 10Q18 32 28 20C41 2 28 -23 20 -29Q45 -17 40 14C37 31 16 41 5 18Z','bone',bone,1.7) +
    L('M16 23C29 32 43 2 30 -18M8 16L13 13',white,1.8) :
    P('M12 -14Q22 -11 31 -21L38 -37Q47 -21 34 -9Q28 -2 14 1Z','bark',ink,1.85) +
    L('M17 -12Q32 -12 38 -32M22 -13L26 -7M27 -17L31 -9M31 -20L35 -15','#cda675',1.6);
  return mirror(horn) +
    P('M-23 -7L-19 -18L-8 -23L0 -21L8 -23L19 -18L23 -7L20 -2L23 4L14 10L8 11L7 24L3 30L0 28L-4 30L-8 24L-9 12L-14 10L-23 4L-20 -2Z','bone',bone,2) +
    mirror(P('M8 -5Q15 -10 18 -5L17 2L11 7L6 4Z','#2e2228',bone,1.4)+
      solid('M8 -8L17 -13L19 -10L10 -7L5 -3Z',white)+
      P('M1 22L3 13L5 21L3 25Z','#4c362d',bone,.84) +
      L('M12 9L18 5L20 1M7 12L5 9M12 -15L8 -17','#986547',1.47)) +
    L('M-1 -21L-4 -16L1 -12L-1 -7L3 -3M-5 7L0 10L5 7M-3 25L0 21L2 25',bone,1.07) +
    solid('M-12 -17L-6 -18L-7 -12L-4 -10L-8 -11ZM1 -13L6 -16L6 -10L4 -8Z',white);
}

function fossil() {
  const spiral = 'M-26 9C-42 -26 7 -46 25 -20C47 13 8 41 -13 21C-31 6 -17 -19 3 -17C28 -14 25 17 6 16C-9 17 -13 -3 -1 -6Q11 -9 9 2Q5 9 1 4';
  return L(spiral,ink,10)+L(spiral,'#cb8e55',7.5)+L(spiral,'#ffe0a2',2.1)+
    repeat(22,i=> {
      const t = i*16+247;
      const r=31-i*.47;
      return G(...at(t,r),L('M-2 -3Q0 1 4 3','#74402a',1.42),t);
    });
}

function jaws(seed, horror) {
  const rng=randomFor(seed);
  if (!horror) {
    const jaw = P('M-30 0Q-25 -18 -14 -21L-10 -25Q-1 -29 7 -25Q25 -22 31 0Z','leaf',ink,1.56) +
      P('M-25 0Q-17 -21 3 -20Q17 -19 25 0Z','wine','#652936',1.25) +
      L('M-20 -6Q-10 -19 1 -16M10 -15L17 -10','#ef794a',1.36) +
      repeat(9,i=>G(...at(i*19-77,22),P('M-2 -2L0 -12L2 -2Z','bone','#332325',.86),i*19-77,.82,.59+.38*rng()));
    return plume(seed,'jungle','split',8) + G(0,0,jaw+G(0,0,jaw,180)+
      L('M-26 0Q-7 -4 0 0T26 0','#220d25',2.2)+mote(3,3,.65,'light'),-32);
  }
  return basin(seed,'rust','wine','pit') +
    P('M-34 -8Q-26 -34 0 -33Q30 -31 35 -7Q40 12 23 25Q-4 43 -28 19Q-36 11 -34 -8Z','wine',ink,1.8) +
    E(0,0,29,25,'wine',ink,1.75)+
    E(0,1,21,16,'#230d1e','#8d2023',1.3)+
    repeat(19,i=>{
      const a=i*360/19;
      const [x,y]=at(a,28);
      return G(x,y*.85,P('M-4 -1L-2 5L2 12L4 0Z','bone',ink,1.15)+
        L('M-2 1L0 7',white,1),a,.87+rng()*.31,.78+rng()*.55);
    }) + L('M-31 -6Q-25 -22 -12 -26M4 28L13 26M23 18L28 11','#ffcc7b',1.7);
}

function conch() {
  return G(0,0,P('M-43 4L-27 -4L-28 -11L-21 -10L-17 -23L-9 -18L1 -31L7 -24L18 -33L21 -22Q37 -25 36 -9L45 -1L36 5L37 15L25 14Q13 30 1 21L-1 14L-12 17L-15 12L-25 13L-23 8Z','bone',ink,1.9)+
    P('M-12 7Q2 -9 10 -11Q22 -17 29 -11Q38 3 23 12L15 17Q6 23 0 12Z','#dd7563','#70303e',1.55) +
    P('M1 9C21 -18 36 -6 23 5Q17 11 1 9Z','wine','#75253b',1.2) +
    L('M-16 -14Q-9 -15 -10 5M-10 -16Q1 -20 -1 -3M2 -22Q12 -23 8 -11M15 -22L16 -15M-25 -4Q-18 -9 -18 6','#ac654b',2.25) +
    L('M-22 -4L-17 -6M-14 -14L-10 -12M-6 -16L-2 -13M5 -20L8 -16M1 13Q10 23 26 10',white,1.9),-25,.94);
}

function starfish() {
  return placement([[-13,-7,1.22,22],[22,14,.86,-4],[17,-26,.52,48],[-26,22,.58,-34]],()=>
    P('M0 -23Q3 -7 6 -5L22 -5L8 4L14 20L0 10L-16 20L-9 4L-22 -7L-6 -5Z','terra','#682f29',1.45) +
    wheel(5,()=>L('M0 -4L0 -14','#ffb04e',2)+C(0,-9,1,white,'none'),0,0) +
    C(0,0,4,'amber','#aa4b22',1));
}

function coral(seed) {
  const stalk = 'M0 0L-1 -13L-7 -19L-7 -26L-13 -32M-7 -25L-5 -35M-1 -12L5 -20L4 -28L8 -34M4 -24L11 -26L15 -33M-6 -19L-12 -20L-18 -26M-1 -7L9 -11L14 -19';
  const branch = L(stalk,'#5c2835',6.5)+L(stalk,'#db5b41',4.4)+L(stalk,'#ffb375',1.45)+
    placement([[-13,-32,1],[-5,-35,1],[8,-34,1],[15,-33,1],[-18,-26,1],[14,-19,1]],()=>
      C(-.5,-.4,1.9,'#ffdfad','none'));
  const rng=randomFor(seed);
  return repeat(6,i=>G(0,0,branch,60*i+rng()*20,.82,.77+rng()*.34)) +
    G(-2,1,branch,42,.53);
}

function chimneys(seed, hot=false) {
  const rng=randomFor(seed);
  const chimney= P('M-12 -8Q-15 1 -11 9Q-14 15 1 17Q12 16 11 8L12 -7Z',hot?'coal':'amber',ink,1.25)+
    E(0,-6,12,10,hot?'slate':'straw',ink,1.12)+E(0,-6,8,6,hot?'fire':'walnut',ink,1.12) +
    L('M-10 -8Q-8 -15 1 -14M-9 2L-8 9M-4 5L-3 13M4 5L3 10',hot?'#898e9f':white,1.4) +
    (hot ? mote(0,-6,.62,'fire') : L('M-3 -8L1 -10M-2 2L1 3M5 8L6 10','#af652d',1.5));
  const body = placement([[-24,-12,.94,-21],[2,-22,1.1,2],[24,-9,.84,27],[-16,11,1.27,-21],[17,11,1.24,29],[-1,20,.96,8]],()=>chimney);
  return body+(hot?repeat(4,i=>G(-25+16*i,-6+rng()*21,
    solid('M-1 0C11 -17 -14 -22 -3 -41C-21 -23 3 -14 -7 -8Q-12 0 -1 0Z','#e7e8d897')+
    L('M-5 -2C5 -16 -12 -18 -6 -32','#fff8e4a8',1.5),12,.83)): '');
}

function clam() {
  const shell=repeat(9,i=>G(0,0,P('M0 0Q-16 -32 -8 -43Q-1 -53 7 -43Q17 -34 0 0Z','plum',ink,1.18)+
    L('M0 -3Q-11 -33 -4 -43M0 -17L1 -38','#f1b3ac',1.4),i*18-72,.89,.83));
  return G(0,-2,shell) + G(0,-3,shell,180,.93,.9) +
    E(0,1,29,18,'wine',ink,1.5)+ E(0,2,24,14,'plum','#ffc892',1.3)+
    C(0,0,16,'pearl',ink,1.5)+C(0,0,13,'luxice','none')+glint(-7,-5,1.5,'#fff')+glint(14,7,.8,'#fff');
}

function clouds() {
  return P('M-40 12Q-52 3 -40 -9Q-36 -14 -30 -13Q-32 -28 -18 -31Q-6 -38 3 -28Q23 -41 31 -15Q46 -14 46 2Q48 13 34 15Q31 30 17 26Q8 38 -8 29Q-31 41 -34 17Z',
    '#a1bacd','#465477',1.35) +
    solid('M-41 10Q-49 -1 -39 -9Q-31 -14 -27 -8Q-34 -22 -18 -29Q-7 -33 4 -24Q24 -35 29 -12Q46 -11 43 2Q31 -5 26 10Q11 20 1 13Q-19 27 -28 9Z','#d4e5e9') +
    solid('M-44 1Q-41 -11 -28 -8L-23 -4Q-28 -27 -15 -27Q-3 -32 4 -20Q26 -31 26 -9Q17 -15 8 -6Q-4 -1 -13 -10Q-17 0 -24 0Q-38 -5 -44 1Z','#fffdf0') +
    L('M-23 13Q-14 21 -3 10M1 -20Q9 -12 3 -6M12 -6Q24 -16 29 -3M-35 5Q-32 1 -25 6','#fff',1.64);
}

function island(seed) {
  return G(-4,6,clouds(),-18,.94,.71) +
    P('M-32 -11L-29 9L-19 19L-16 30L-9 25L0 44L9 29L15 34L19 17L29 10L32 -13Z','slate',ink,1.65) +
    solid('M-30 -9L-18 17L-13 20L-10 10L-1 39L4 13L9 19L14 12L19 9L20 -6Z','#442f3b99') +
    L('M-19 7L-17 16M-8 9L-3 25M9 10L6 20M22 4L20 11','#dce5d2',1.55) +
    G(-1,-10,rocks(seed,'moss','shelf','slab'),0,.79,.51)+
    P('M-17 -12Q1 -20 11 -7L14 8L10 36L5 28L7 9L0 -3L-14 -4Z','water','#284656',1.35) +
    L('M-13 -10Q1 -13 8 -8L11 7L9 27M1 -6L8 4','#ecffff',1.6) +
    G(-11,-23,crown(seed,'pink','young','birch'),0,.54)+
    G(18,19,clouds(),-18,.49,.3);
}

export const features = {
  'deer-spring': s=>basin(s,'moss','water','spring') + patch(-23,-17,.45,s) +
    patch(19,22,.58,s,'oak','grass')+G(15,-9,lily(s,'oak','snow'),0,.29),
  'druids-court': court,
  'sun-bower': bower,
  pumpkins, tracks,
  osprey:s=>nest(s,false),
  'bear-den':s=>basin(s,'slate','pool','pit') + G(0,-18,rocks(s,'slate','ridge','snow'),0,.96,.8) +
    G(1,21,tracks(),-22,.66,.54),
  tusks:s=>basin(s,'frost','glass','ice')+G(-2,-3,skull(true),-13,.75)+
    P('M-22 8L-10 11L-4 20L16 25L2 30L-19 25Z','#97d4e486','#e7ffff',1.45),
  menhir:s=>rocks(s,'flint','solitary','slab') +
    P('M0 -26L14 -5L0 12L-14 -5ZM0 -16L-6 -5L0 3L6 -5Z','#3c4248','#5f635f',1.03)+
    L('M0 -6V22M0 15L-6 10M0 19L8 11','#41424a',2.45)+
    patch(-25,20,.4,s,'fern','grass')+flower(-27,20,.53,'gold')+flower(-15,24,.46,'snow'),
  buffalo:()=>skull(),
  oasis:s=>basin(s,'ochre','water','spring')+ G(-22,-17,palm(s,'palm'),-15,.59) +
    G(25,19,palm(s,'olive','fan'),22,.45) + patch(-21,21,.36,s,'grass','grass'),
  ammonite:s=>G(0,0,rocks(s,'ochre','solitary','slab'),0,1) + G(-3,-8,fossil(),-25,.71),
  flytrap:s=>jaws(s,false),
  conch, starfish,
  lotus:s=>lily(s,'jungle','lilac',true)+G(0,-1,flower(0,0,1.05,'pink',8,'star'),22),
  eyrie:s=>rocks(s,'slate','shelf','spire')+G(1,-2,nest(s,true),0,.76),
  vent:s=>G(0,0,rocks(s,'basalt','shelf'),0,.96)+chimneys(s,true),
  cathedral:s=>rocks(s,'basalt','shelf','spire')+G(-16,-4,crystals(s,'sapphire','fan'),-19,.6)+
    G(7,3,crystals(s,'amethyst','needles'),18,.88)+G(21,19,crystals(s,'opal','fan'),62,.49),
  'fairy-ring':s=>fungi(s,'flame','ring',13)+patch(0,0,.37,s,'moon','grass')+mote(1,-3,1.32,'emerald'),
  eye:s=>G(0,0,roots(s,'blight','rot'),37,.91)+G(0,0,roots(s,'blight','poison'),-38,.91)+
    P('M-36 0Q-2 -40 35 0Q3 36 -36 0Z','wine',ink,2.2)+
    P('M-26 0Q2 -29 27 0Q3 26 -26 0Z','bone',ink,1.6)+
    C(0,0,13,'luxjade',ink,1.65)+P('M0 -12Q-10 -1 0 13Q10 1 0 -12Z',ink,ink,1.1)+glint(-6,-5,.92),
  barrow:s=>basin(s,'moss','pool','pit')+G(0,0,skull(),0,.72)+G(0,14,roots(s,'bog','ash'),2,.92,.62),
  maw:s=>jaws(s,true),
  geode:s=>basin(s,'quartz','plum','geode')+G(3,3,crystals(s,'amethyst','bloom'),-23,.43),
  'stag-coral':coral,
  sponge:s=>chimneys(s,false),
  pearl:clam, clouds, island,
};
