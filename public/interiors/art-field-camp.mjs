import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, planks, bottle, dish, taper, flame, book, roll } from './prop-ink.mjs';
import { at, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { rocks, gravel } from './art-wild-earth.mjs';
import { mirror, band, studs, framed, crest, kit, skull } from './art-depths-ink.mjs';
import { tool } from './art-field-farm.mjs';

export function tent(kind) {
  const full=kind==='command'||kind==='pavilion', awning=kind==='open';
  const cloth=({command:'red',army:'moss',pavilion:'blue',traveller:'linen',lean:'leather',open:'pine'})[kind];
  const peg= L('M0 0L-10 12','#522e1d',1.64)+C(0,0,2.1,'iron',ink,.85);
  if(full) return wheel(8,i=>G(0,0,
    P('M0 0L-18 -37L0 -33L18 -37Z',i%2?'linen':cloth,ink,1.3)+
    solid('M0 0L0 -33L18 -37Z','#31213a36')+
    L('M-16 -35L-2 -6M-12 -33L-1 -30','#ffe89c',1.03)+
    G(0,-45,L('M0 0V12','#623924',1.54)+stud(0,0,2.04))),0,0,22.5)+
    band(12,'gold',2.45)+C(0,0,9,cloth,ink,1.22)+star(0,0,8,'gold',8)+
    (kind==='command'?G(2,2,P('M0 0Q12 -14 24 -7L34 -10L31 -2L37 1Q22 12 0 0Z',cloth,ink,1.18)+
      L('M5 -1L21 -4L30 -4','#ffcd69',1.29)):wheel(4,()=>G(0,-24,star(0,0,5,'gold',6)),0,0,22.5));
  if(kind==='lean') return G(-4,-2,
    R(-36,-25,75,60,'bark',2)+mirror(R(28,-39,6,79,'oak',2,ink,1.5))+
    G(5,12,bedroll('hide'),83,.58)+P('M-37 -36Q-7 -32 37 -34L34 18L9 16L4 25L-3 15L-25 16L-25 20L-37 18Z',cloth,ink,1.7)+
    L('M-32 -31L-34 11M-15 -28L-19 10M5 -29V17M27 -30L28 12','#f3be75',1.24),6);
  return mirror(G(43,-41,peg)+G(43,41,peg,0,1,-1)+G(43,0,peg,42))+
    P('M-35 -34L-11 -31L0 -38L11 -31L35 -34L33 33L-33 33Z','bark',ink,2)+
    mirror(P('M0 -37Q15 -31 35 -34Q32 -17 35 1L33 32L9 29L0 22Z',cloth,ink,1.74)+
      solid('M2 -32Q12 -23 31 -30L27 -23L6 -16Z','#fff2c43f')+
      L('M5 -33Q11 -26 30 -28M4 13L23 24M5 -11L31 -19M29 -28L29 26','#fff4c18c',1.27)+
      L('M7 -29L6 18L18 23M21 -16L31 -14','#3c263279',1.36))+
    solid('M0 -37L32 -33L30 28L1 21Z','#3619243d')+
    P('M-18 29L0 6L18 29L3 38Z','bark',ink,1.28)+
    mirror(P('M0 5L12 27L23 31L7 34Z',cloth,ink,1.25))+
    R(-2,-37,4,43,'oak',1,ink,1.14)+stud(0,-36,3.18)+
    (kind==='army'?G(-17,3,crest(kit('castle'),9)):awning?R(-26,-13,52,22,'linen',2):'');
}

export function bedroll(style) {
  const cover=style==='army'?'moss':style==='hide'?'leather':'teal';
  return R(-24,-41,48,82,'bark',9,ink,1.64)+R(-22,-40,44,79,'linen',8,ink,1.38)+
    R(-20,-38,40,17,'linen',6,ink,1.25)+
    L('M-16 -34L-12 -31M13 -27L17 -25M-11 -23L-6 -26','#926849',1.27)+
    P('M-22 -13L-5 -19L20 -17L22 34L14 40L-18 38L-22 31Z',cover,ink,1.54)+
    P('M-22 -14L-5 -21L20 -18L22 -8L-5 -11L-22 -4Z',cover,ink,1.33)+
    L('M-16 -8L-4 -14L17 -12M-16 31L9 33M-13 12L9 18L15 21','#fff7cc8e',1.34)+
    L('M-16 6Q-10 2 3 3L17 0M-17 20L-2 24L12 23M-7 32L6 35','#220f275c',1.5)+
    (style==='army'?G(0,10,crest(kit('castle'),12)):style==='hide'?repeat(7,i=>G(...at(i*51,11,0,12),E(0,0,2,4,ink,'none'),51*i)):'');
}

export function hearth(kind) {
  const rng=randomFor(kind), cold=kind==='ash';
  const logs=repeat(3,i=>G(0,0,R(-5,-28,10,56,cold?'coal':'bark',2,ink,1.1)+
    L('M-1 -23V13M2 -14V21',cold?'#817a78':'#c48647',1.26),i*61+13));
  const ring=repeat(13,i=>G(...at(360*i/13,36),P('M-8 -3L-4 -8L5 -7L9 -1L5 7L-5 7Z',i%3?'slate':'stone',ink,1.32)+
    L('M-6 -2L-3 -6L4 -5',white,.98),360*i/13+rng()*24,.87+rng()*.23));
  const fire=placement([[-8,4,1.21,-22],[10,7,1.27,29],[0,0,1.54,8]],()=>flame(0,0));
  return C(0,0,34,'coal','#392924',1.6)+logs+ring+(cold?
    G(0,0,gravel(kind,'basalt',19),0,.76) : fire)+
    (kind==='pot'?G(0,0,cookpot(),0,.59):kind==='spit'?G(0,2,spit(),0,.91):'');
}

function spit() {
  return mirror(R(33,-14,5,28,'bark',1,ink,1.14)+R(29,-3,15,7,'iron',2,ink,1.1))+
    R(-42,-1,84,3,'steel',1,ink,1.1)+P('M-18 3Q-20 -9 -7 -12Q6 -16 15 -7L19 4Q13 17 -8 12Z','terra',ink,1.35)+
    L('M-11 -6L-7 2M-2 -9L3 0M7 -8L11 1','#6b261f',2.2)+L('M-14 -4L-8 -8M-5 -9L2 -10',white,1.25);
}

export function cookpot() {
  return mirror(R(26,-6,19,14,'iron',5,ink,1.5)+R(31,-3,10,8,'coal',3,ink,.98))+
    C(0,0,35,'coal',ink,2)+band(31,'iron',4.5)+C(0,0,26,'terra',ink,1.35)+
    placement([[3,11,1],[6,-10,1],[-13,-3,.82],[-12,14,.67],[16,2,.77],[-4,-13,.69]],i=>
      poly(0,0,5.6,6,i%2?'leaf':'straw',i*33,'#692818',1.04)+L('M-3 -1L1 -3',white,.8))+
    L('M-21 -5Q-16 -21 3 -22M-6 21L3 20','#ffda7e',1.45)+
    G(14,-15,R(-2,-30,4,34,'oak',1,ink,1.2)+E(0,3,6,8,'walnut',ink,1.2),42);
}

export function worktop(type) {
  let load='';
  if(type==='kitchen') load=G(-15,-2,cookpot(),12,.49)+G(19,5,dish(0,0,13))+bottle(23,-17,.66,'emerald')+
    G(4,-11,tool('axe'),26,.37);
  if(type==='map') load=G(0,0,R(-28,-20,56,40,'paper',1)+
    L('M-25 8L-18 1L-14 3L-8 -9L-3 -6L5 -13L23 -9M-14 18Q-1 0 21 3','#935526',1.49)+
    L('M-25 -5Q-12 0 -7 8T20 12','#547c8c',1.82)+star(16,-9,4),-9)+
    G(-24,0,roll(0,0,.81,78))+taper(30,-13,.67);
  if(type==='meal') load=placement([[-24,0,.81],[8,-9,.72],[23,11,.78]],()=>dish(0,0,14))+
    bottle(-4,7,.6,'wine')+G(3,-11,E(0,0,7,4,'straw',ink,.9),16);
  if(type==='field') load=G(-13,0,book(0,0,.57,9))+roll(17,-4,.64,-52)+bottle(25,11,.65,'wine');
  return R(-42,-31,84,63,'bark',3)+planks(-41,-29,82,57,5)+nails(-37,-25,74,49)+load;
}

export function bundle(type) {
  const sack= P('M-16 -13L-9 -18L-12 -25L-3 -23L5 -27L12 -24L9 -17Q20 -8 18 10Q19 22 3 22L-11 20Q-21 17 -16 -13Z','linen',ink,1.52)+
    L('M-11 -17L9 -17M-9 -14L-4 -4M8 -14L5 -6M-13 12L-7 18M10 17L15 9','#94613f',1.53)+
    E(0,1,7,8,'none','#a14531',1.66)+L('M0 6V-5M-4 -3L0 1L4 -3','#a14531',1.47);
  if(type==='sacks')return placement([[-18,-9,.97,-31],[17,-12,1,31],[5,18,1.03,81]],()=>sack);
  if(type==='pack')return R(-31,-22,62,54,'leather',12)+R(-25,-13,50,37,'walnut',4)+
    R(-29,-25,58,25,'leather',6)+mirror(R(12,-25,7,54,'bark',2)+R(11,-5,9,12,'brass',2)+stud(15,1,2.16))+
    R(-38,-40,76,21,'moss',8)+mirror(R(21,-40,7,21,'leather',1))+bottle(29,20,.62,'glass');
  if(type==='wood')return repeat(6,i=>G(0,-26+i*10,
    R(-34,-5,67,10,i%2?'walnut':'bark',3,ink,1.36)+E(-33,0,3.7,5.24,'oak',ink,1.13)+
    L('M-24 -2L6 -1L25 -3','#d69158',1.12),i%2?-6:5))+G(8,-5,tool('axe'),13,.74);
  return placement([[-24,1,.95],[21,3,1],[0,-17,.77]],i=>G(0,0,sack,i*19))+
    G(1,16,R(-31,-14,62,28,'moss',6)+mirror(R(13,-14,7,28,'leather',1)),12);
}

export function banner(k,fallen=false) {
  const pole=R(-3,-36,6,78,'oak',2,ink,1.16)+P('M0 -46L-6 -30L0 -33L6 -30Z','steel',ink,1.32);
  return G(-13,4,pole+P('M1 -30C12 -35 19 -23 33 -28L48 -27L39 -14L46 -2Q29 -2 23 0Q11 -8 1 -3Z',k.cloth,ink,1.5)+
    L('M5 -27Q13 -29 23 -25T41 -24M4 -7Q13 -11 22 -5L40 -6','#f4bf72',1.29)+G(19,-16,crest(k,9)),fallen?-52:7,.93);
}
