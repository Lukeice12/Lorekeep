import { art, R, C, E, P, L, G, wheel, repeat, stud, star, planks, bottle } from './prop-ink.mjs';
import { edge, pale, dark, pair, trim } from './art-structure-kit.mjs';

// Hand-lettered sign faces. Use paths even for the lettering, so map
// thumbnails and exported PNGs don't depend on a particular installed font.
const letters = {
  A:'M0 14L4 0L8 14M2 9H6M-1 14H2M6 14H9M3 0H5',
  B:'M0 0H5Q8 0 8 3.5Q8 7 5 7H1M5 7Q8 7 8 10.5Q8 14 5 14H0M1 0V14',
  D:'M0 0H4Q8 0 8 6V8Q8 14 4 14H0M1 0V14',
  E:'M8 3V0H0M1 0V14M1 7H6M6 6V8M0 14H8V11',
  F:'M8 3V0H0M1 0V14M1 7H6M6 6V8M0 14H3',
  H:'M0 0H2M1 0V14M0 14H2M6 0H8M7 0V14M6 14H8M1 7H7',
  I:'M1 0H7M4 0V14M1 14H7',
  K:'M0 0H2M1 0V14M0 14H2M8 0L1 8M4 5L8 14M6 0H9M6 14H9',
  L:'M0 0H3M1 0V14M0 14H8V10',
  N:'M0 0H2L7 14H8M1 0V14M0 14H2M7 14V0M6 0H8',
  O:'M4 0Q0 0 0 5V9Q0 14 4 14Q8 14 8 9V5Q8 0 4 0Z',
  R:'M0 0H5Q8 0 8 3.5Q8 7 5 7H1M1 0V14M0 14H3M4 7L8 14H9',
  S:'M8 3V0L7 1Q0 -2 0 3Q0 6 4 7Q8 8 8 11Q8 16 1 13L0 14V11',
  T:'M0 3V0H8V3M4 0V14M2 14H6',
  W:'M0 0L2 14L4 5L6 14L8 0M-1 0H1M7 0H9',
};
function signPaint(word,x,y,width,height,colour) {
  const span = word.length*13 - 5;
  const run = (offset, fill, thickness) => G(offset,offset,
    repeat(word.length, i=>G(i*13,0,L(letters[word[i]],fill,thickness))));
  return G(x-width/2,y-height/2,
    run(1.3,'#27151ba1',2.8) + run(0,colour,2.4),0,width/span,height/14);
}

export function saloonSign() {
  return art(170,68,G(85,34,
    P('M-80 -19H-54L-49 -24H-27Q0 -37 27 -24H49L54 -19H80V18H64L55 24H30Q0 36 -30 24H-55L-64 18H-80Z','walnut',edge,2.8) +
    P('M-76 -15H-52L-47 -20H-26Q0 -33 26 -20H47L52 -15H76V14H62L53 20H29Q0 32 -29 20H-53L-62 14H-76Z','red','#ffcc7c',2) +
    L('M-52 -16H-29Q0 -28 29 -16H52M-51 16H-30Q0 26 30 16H51','#ffc77f',1.2) +
    pair(s=>G(s*66,0,star(0,0,8,'gold',5) + stud(s*10,-15,2.2) + stud(s*10,14,2.2))) +
    signPaint('SALOON',0,-1,103,21,'#ffe9b0')
  ));
}

export function bankSign() {
  return art(150,66,G(75,33,
    R(-71,-23,142,48,'walnut',4) +
    P('M-67 -12L-55 -23H-31L0 -29L31 -23H55L67 -12V13L55 22H29L0 28L-29 22H-55L-67 13Z','teal','#301d20',2) +
    L('M-63 -10L-54 -18H-25L0 -24L25 -18H54L63 -10V10L54 18H25L0 23L-25 18H-54L-63 10Z','#e7c888',1.8) +
    pair(s=>G(s*51,0, P('M-7 -9L0 -13L7 -9ZM-7 11H7V13H-7Z','gold',edge,1) +
      L('M-6 -6H6M-4 -5V6M0 -5V6M4 -5V6M-6 8H6','#f5d992',2))) +
    signPaint('BANK',0,-1,67,22,'#ffecb4')
  ));
}

export function sheriffSign() {
  return art(126,108,G(63,54,
    C(0,0,39,'walnut',edge,2.6) + C(0,0,34,'blue','#d99c57',1.5) +
    star(0,0,48,'gold',6) + wheel(6,()=>stud(0,-46,4.4),0,0) +
    C(0,0,22,'brass',edge,1.3) + C(0,0,18,'none','#78331e',1.3) +
    star(0,0,15,'gold',5) +
    P('M-40 0H-59L-53 10L-59 21H-38L-32 15H32L38 21H59L53 10L59 0H40Z','mahogany',edge,1.8) +
    P('M-47 -10Q0 -16 47 -10V13Q0 9 -47 13Z','red','#492122',1.8) +
    L('M-45 -8Q0 -13 45 -8M-45 11Q0 7 45 11','#ffcf81',1.3) +
    signPaint('SHERIFF',0,-1,77,12,'#fff0c1')
  ));
}

export function wantedBoard() {
  const notice = P('M-32 -36L-14 -34L-13 -36L18 -35L28 -37L32 -27L30 8L33 23L29 32L8 34L4 32L-27 36L-32 30L-30 21Z','paper','#55352b',1.6) +
    L('M-27 -12H27M-26 19H26M-27 21H26M-19 27H19','#63382c',1.7) +
    signPaint('WANTED',0,-21,50,9,'#59231d') +
    P('M-20 17Q-17 11 -9 9L-8 -1L-19 -3Q-23 -7 -13 -6L-10 -5L-7 -11L6 -11L10 -5L17 -6Q21 -1 9 -1L7 9Q18 11 20 17Z','#492725','none') +
    P('M-7 5L-2 2L5 3L8 2L5 9L-1 14L-6 9Z','#a73c26','none') +
    L('M-5 0L-2 1M2 1L5 0M-5 -6H6M-11 13L-8 16M11 13L8 16','#f5d19c',1.15) +
    pair(s=>G(s*24,7,star(0,0,3.8,'brass',5) + stud(0,-38,1.9)));
  return art(130,104,G(65,52,
    pair(s=>R(s*49-5,-43,10,91,'walnut',2)) +
    planks(-58,-38,116,72,5,'oak') + R(-61,-44,122,8,'walnut',1) +
    pair(s => G(s*37,0,
      R(-14,-24,29,44,'linen',1,edge,1.1) +
      L('M-11 -18H11M-10 -16H10M-11 -4H7M-10 0H10M-9 5H9M-10 9H9','#834a31',1.3) +
      C(5,14,4,'red',edge,.8) + stud(0,-22,1.5),s*11)) +
    G(0,-1,notice,-4)
  ));
}

export function swingDoors() {
  const leaf = P('M7 -28Q22 -29 33 -21Q39 -15 60 -16V19Q39 16 20 25L7 25Z','oak',edge,2.1) +
    R(12,-13,41,27,'walnut',1,edge,1.5) +
    repeat(5,i=>R(13,-11.5+i*5,39,4,'pine',.6,edge,1)) +
    L('M7 -24Q23 -24 32 -17M10 21L23 19M55 -13V16',pale,1.2) +
    R(3,-29,7,56,'walnut',1) + R(56,-28,11,56,'walnut',2) +
    pair(s=>G(59,12*s,R(-5,-3,10,7,'brass',1,edge,1) + stud(-1,0,1.4))) +
    star(18,-20,4,'gold',5);
  return art(144,72,G(72,36,pair(s=>G(0,0,leaf,0,s,1))));
}

export function rifleRack() {
  const rifle = R(-2,-34,4,43,'steel',.6,edge,1.4) +
    P('M-4 -12H2L3 10L1 16L7 33L-4 35L-3 15L-6 5Z','walnut',edge,1.5) +
    R(-4,1,7,9,'brass',1,edge,1.2) + E(3,12,3,4,'none',edge,1.4) +
    L('M-3 -31H3M-4 -8H2M-3 32L6 30',edge,2.4) +
    L('M-1 19L-2 29M0 -29V-14',pale,1);
  return art(120,84,G(60,42,
    R(-55,-27,110,59,'bark',3) + planks(-50,-22,100,47,3,'oak') +
    R(-54,-18,108,5,'walnut',1) +
    repeat(5,i=>G(-42+20*i,-1,rifle,5)) +
    R(-56,15,112,8,'leather',2) + pair(s=>stud(50*s,19,2.2)) +
    star(0,19,5,'gold',5)
  ));
}

export function whiskeyBar() {
  const glass = C(0,0,5,'glass',edge,1.1) + C(0,0,3.4,'amber','#713722',.8) + L('M-4 0L-3 -2',pale,1);
  return art(180,60,G(90,30,
    R(-87,-25,174,52,'walnut',5) + planks(-84,-23,168,41,4,'mahogany') +
    R(-85,-24,170,6,'brass',1,edge,1.2) + R(-85,14,170,6,'oak',2,edge,1.5) +
    trim('M-78 20V24H78V20','#e0b367',2.4) +
    pair(s=>G(46*s,19,R(-3,-4,6,12,'brass',1,edge,1) + stud(0,0,1.5))) +
    R(-43,-14,83,24,'teal',2,edge,1.5) + R(-40,-11,77,18,'none',1,'#e4b677',1) +
    G(17,-2,star(0,0,7,'brass',6) + L('M-15 0H-9M9 0H15','#e8bd7c',1.1)) +
    repeat(3,i=>G(-32+i*12,-2,glass)) +
    G(-63,-3,E(0,0,17,13,'walnut',edge,1.4) + E(0,0,15,11,'none',pale,1) +
      bottle(-7,-3,.55,'emerald') + bottle(6,-3,.52,'wine') + bottle(0,4,.63,'amber')) +
    G(61,-2,L('M-9 -8H1M-9 -5H1','#e6ce93',1) + C(-9,2,6,'none','#e3c28d8c',1) +
      bottle(6,-5,.68,'amber',18) + G(1,6,glass))
  ));
}
