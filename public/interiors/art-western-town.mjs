import { art, R, C, E, P, L, G, wheel, repeat, stud, star, planks, poly } from './prop-ink.mjs';
import { edge, pale, dark, pair, trim, pins } from './art-structure-kit.mjs';

// Draw corrugations as compound paths. The ridges stay legible in the
// overview without needing textures or one SVG element per metal seam.
function tin(x, y, w, h, count, colour) {
  const u = w / count;
  const seams = offset => repeat(count, i => `M${(i + .5) * u + offset} 1v${h - 2}`);
  return G(x, y, R(0, 0, w, h, colour, 1, edge, 2.4) +
    L(seams(0), '#2c1f278c', 1.5) + L(seams(-1.3), '#ffeac190', 1) +
    L(repeat(count, i => `M${(i + .3) * u} ${h - 2}l.4 -${2 + i * 7 % 11}`), '#371e286b', .9) +
    L(`M1 ${h / 2}h${w - 2}M1 ${h - 4}h${w - 2}`, dark, 1) +
    L(`M1 ${h / 2 + 1}h${w - 2}`, pale, .8) +
    L(repeat(count, i => `M${(i + .5) * u} ${h / 2 - 2}v.35m0 ${h / 2 - 5}v.35`), edge, 1.8));
}

export function storefront() {
  // The blank panel is centred 1.25 squares south of the roof centre.
  // Its carved scrolls frame any of the interchangeable shop signs.
  return art(192, 132, G(96, 66,
    R(-88,-57,176,115,'bark',2) + planks(-88,43,176,17,3,'pine') +
    tin(-87,-60,174,79,20,'oak') +
    R(-86,-21,172,40,'#3921314d',1,'none') +
    R(-89,-23,178,6,'walnut',1) + pins(9,-83,-20,166,1.3) +
    G(-56,-39, P('M-7 6H11L21 16L4 18Z',dark,'none') +
      R(-10,-11,19,21,'terra',1) + R(-6,-7,11,13,'coal',1) +
      L('M-9 -4h3m12 6h2M-2 -10v3M0 7v2',edge,1)) +
    pair(s => G(s*81,-20,R(-4,-39,8,79,'walnut',1) + pins(2,-1,-34,2,1.1))) +
    P('M-91 46V16H-64V10H-48V6H-32Q0 -7 32 6H48V10H64V16H91V46Z','walnut') +
    P('M-88 42V20H-61V14H-45V10H-31Q0 -2 31 10H45V14H61V20H88V42Z','teal',edge,1.5) +
    L('M-87 22H-59V16H-43V12H-30Q0 1 30 12H43V16H59V22H87M-87 40H87','#f7d699',1.8) +
    R(-50,12,100,35,'walnut',2) + R(-47,14,94,30,'oak',2,edge,1.2) +
    L('M-44 17H44M-44 26H44M-44 36H44','#54232675',1) +
    L('M-41 19H5M-13 28H40M-38 38H24',pale,.8) +
    pair(s => G(s*67,31,
      P('M-13 0Q-5 -2 0 -7Q6 -1 13 0Q4 1 0 7Q-5 2 -13 0Z','brass',edge,1) +
      star(0,0,5,'bone',5) + stud(17,0,2.1),0,s,1)) +
    R(-92,45,184,6,'walnut',1) +
    pair(s => G(s*82,50,R(-5,-5,10,14,'oak',1) + stud(0,2))) +
    pair(s => G(s*34,50,R(-4,-4,8,12,'oak',1) + stud(0,1,1.8)))
  ));
}

export function barn() {
  return art(192,144,G(96,72,
    R(-86,-61,172,120,'walnut',3) +
    pair(s => G(0,-6, tin(0,-58,54,112,7,'red') + tin(54,-58,34,112,5,'mahogany') +
      R(51,-59,6,114,'birch',1) + R(84,-59,6,115,'walnut',1) +
      L('M5 -53H48M60 -53H82M6 48H48M61 48H82',pale,1.4) +
      P('M16 -54V-34L19 -46L23 -42L22 -54M40 52V35L43 49L45 44V52','#ffd1914a','none'),0,s,1)) +
    R(-4,-66,8,117,'birch',1) + R(-90,46,180,13,'mahogany',1) +
    L('M-85 49H85M-85 56H85',pale,1) +
    pair(s => G(0,0,trim('M87 49L54 40L0 23','#f3d9ac',5) +
      R(30,48,7,14,'birch',1),0,s,1)) +
    G(0,-20,R(-17,-18,38,39,dark,1,'none') + R(-17,-18,34,36,'walnut',2) +
      P('M-18 -16H18V16H-18Z','red') +
      P('M-18 -16H18L0 0H-18Z','#ffe0b149','none') +
      L('M-18 -16L18 16M-18 16L18 -16',edge,1.4) + stud(0,0,4)) +
    P('M-29 65V42L0 31L29 42V65Z','mahogany') +
    R(-23,43,46,21,'walnut',1) + L('M0 43V64M-23 44L-2 63M-2 44L-22 63M2 44L22 63M22 44L2 63','#ffe2ab',2.2) +
    trim('M-32 44L0 29L32 44','#ffe7bd',4.2) + star(0,38,4,'gold',5)
  ));
}

export function windpump() {
  const blade = P('M-1 -14L-5 -33Q0 -36 7 -34L3 -15Z','porcelain',edge,1.35) +
    P('M-5 -33Q0 -36 7 -34L6 -29Q0 -31 -4 -28Z','terra',edge,.7) +
    P('M3 -15L6 -29L3 -30L0 -16Z','#29385260','none') +
    L('M-3 -27L0 -17','#fff5dc',1.3);
  return art(112,128,G(56,64,
    E(-4,49,32,8,'#3d231b42','none') +
    pair(s => G(-5,0,
      trim('M-21 51L14 17L-8 -8M-18 29H18','#92502e',3.3) +
      trim('M24 55L7 -15','#c28249',5.5) + stud(15,27,2) +
      R(16,51,15,7,'walnut',1),0,s,1)) +
    trim('M-5 -19V44','#7a7b72',3) +
    L('M-11 38H1V50H-11Z',edge,2) + R(-12,33,14,7,'iron',1) +
    G(-8,-21,trim('M7 2L48 0','#816045',4) +
      P('M32 -5L56 -14L53 0L56 13L32 6Z','red') +
      L('M37 -4L50 -8M37 0H51M37 4L50 8','#ffdc99',1.4) +
      stud(39,0,2),-7) +
    G(-8,-21,C(0,0,21,'none',edge,2) +
      wheel(8,()=>L('M0 0L0 -18',edge,2),0,0) +
      wheel(16,()=>blade,0,0,3) +
      C(0,0,8,'iron') + C(0,0,5,'red',edge,1.3) + stud(0,0,2.5),-5,1.06,1)
  ));
}

export function waterTower() {
  const staves = repeat(14,i => {
    const x = i * 5.4 - 35.1, y = Math.sqrt(1 - (x / 39) ** 2);
    return `M${x} ${-16 + 23*y}v28`;
  });
  const hoop = y => G(0,y,P('M-39 0C-37 30 37 30 39 0V5C37 35 -37 35 -39 5Z','iron',edge,1.25) +
    L('M-36 8C-25 28 25 28 36 8',pale,1) + pair(s => stud(s * 20,21,1.4)));
  return art(112,128,G(56,64,
    E(0,52,40,7,'#40222247','none') +
    pair(s => G(0,0,trim('M-25 54L25 25','#a66034',5) +
      R(23,16,10,42,'walnut',1) + stud(28,48,1.9),0,s,1)) +
    R(-45,29,90,8,'oak',1) + pins(6,-41,33,82,1.5) +
    P('M-39 -25H39V8C37 43 -37 43 -39 8Z','oak',edge,2.2) +
    L(staves,'#50251fd1',1.3) + G(1.5,0,L(staves,pale,.8)) +
    P('M3 32C34 28 37 20 39 7V-27H23Q28 24 3 32Z','#35172854','none') +
    hoop(-17) + hoop(4) +
    E(0,-24,40,27,'pine',edge,2.4) + E(0,-24,35.8,23.5,'bark',edge,1.4) +
    E(0,-22,35,20,'water',edge,1.4) +
    L('M-27 -30Q-21 -38 -3 -39M18 -9Q24 -10 28 -16M15 -7L12 -7','#fdfbe2',1.4) +
    G(-33,23,L(repeat(9,i=>`M-5 ${-26+6*i}H5`),edge,3.8) +
      L(repeat(9,i=>`M-5 ${-26+6*i}H5`),'#efc985',1.8) +
      pair(s => R(s*6-1.6,-31,3.2,63,'pine',1,edge,1.4)),10) +
    G(32,14,C(0,0,7,'iron') + R(-3,-1,7,21,'steel',1) + R(-5,16,11,6,'iron',1) +
      E(.5,22,5.5,2.8,'coal',edge,1),-33)
  ));
}

export function headframe() {
  const wheelHouse = C(0,0,18,'none',edge,5) + C(0,0,18,'none','#d67c42',2.4) +
    wheel(8,()=>L('M0 -3V-16',edge,2.8),0,0) + C(0,0,6,'iron') + stud(0,0,3);
  return art(128,128,G(64,64,
    repeat(11,i => G(-45+9*i,-6-(i%3)*3,poly(0,0,14+i%4,6,i%2?'stone':'terra',20) +
      P('M-12 0L-5 -10L6 -9L-4 -1Z',pale,'none') +
      P('M-12 2L-4 -1L8 4L6 11L-6 10Z','#612b244d','none'),i*23)) +
    P('M-32 28V0Q0 -42 32 0V28Z','coal') +
    repeat(5,i => R(-16-i*2.7,14+i*9,32+i*5.4,5,'walnut',.6,edge,1.1)) +
    pair(s => G(0,0, trim('M9 10L20 58','#82929b',3.6) +
      trim('M41 36L24 -45M-30 -8L24 -37','#95552c',7) +
      R(25,-10,8,40,'oak',1) + stud(29,23) +
      R(31,28,21,9,'walnut',1),0,s,1)) +
    R(-36,-12,72,8,'pine',1) + R(-34,-46,68,8,'oak',1) + pins(4,-29,-42,58,1.9) +
    L('M-46 23L-18 -34M18 -34L39 26M0 -28V9',edge,2) +
    G(0,-35,wheelHouse) +
    G(0,0,P('M-10 3Q0 -12 10 3L8 16H-8Z','iron') + E(0,3,10,3,'bark',edge,1.2) +
      L('M-9 10H9',pale,1.3)) +
    G(-39,12,R(-7,-8,14,19,'brass',2) + R(-5,-5,10,12,'amber',1,edge,1) +
      L('M-8 -8Q0 -22 8 -8M-8 9H8',edge,2)) +
    pair(s=>G(45*s,28,
      P('M-11 12L-9 5L-5 3L-2 0L2 2L4 -1L10 3L12 12Z','stone',edge,1.3) +
      L('M-8 6L-5 8L-3 5L1 7L5 3L9 5M1 7V11M5 3L4 0',dark,1.2) +
      L('M-8 5L-5 4M-2 2L1 3M5 1L8 3',pale,1),0,s,1))
  ));
}

export function telegraph() {
  const insulator = R(-2,-6,4,10,'walnut',1,edge,1) + E(0,-5,5,4,'glass',edge,1.5) +
    E(0,-8,3.7,3.5,'emerald',edge,1) + L('M-2 -9L0 -10','#f8ffee',1);
  return art(84,98,G(42,49,
    E(0,39,13,5,'#4022224d','none') + R(-6,-39,12,82,'walnut',2) +
    pair(s=>G(0,0,trim('M0 12L27 -13','#b46d3b',4),0,s,1)) +
    R(-8,24,16,5,'iron',1) + R(-8,34,16,5,'iron',1) +
    repeat(2,i=>G(0,i*20-30,
      R(-36,-3,72,7,'oak',1) + stud(0,0,2.3) +
      pair(s=>G(s*28,0,insulator) + G(s*14,0,insulator)))) +
    E(0,-38,6,5,'pine',edge,1.4) + E(0,-38,3,2,'none',dark,.9) +
    L('M-29 -38Q-40 -11 -28 -18M28 -38Q39 -11 28 -18M14 -18Q24 9 -3 13Q-18 13 -14 -18',edge,1.4)
  ));
}
