import { C, E, G, L, P, R, repeat, wheel, poly, stud, nails, planks, leaves, blossom } from './prop-ink.mjs';
import { at, n, solid, placement, randomFor, ink, white, shadow } from './art-wild-ink.mjs';
import { flower } from './art-wild-plants.mjs';
import { mirror, band, studs, framed } from './art-depths-ink.mjs';

// A shaft and a lashed or forged head. Most tools are laid diagonally to
// leave room for the blade and a substantial, readable handle.
export function tool(type) {
  const grip=R(-2.1,-19,4.2,61,'oak',1.8,ink,1.42)+L('M-1 -16V36','#ffdfa0',.85)+
    R(-3,-22,6,9,'iron',1,ink,1.1)+stud(0,-17,1.4);
  const heads={
    scythe:()=>P('M-4 -21Q18 -42 50 -11Q23 -23 2 -12Z','steel',ink,1.55)+
      L('M5 -16Q17 -23 37 -17',white,1.4)+R(-13,10,14,4,'oak',1)+R(-15,8,4,9,'walnut',1),
    hoe:()=>G(0,-24,P('M-18 6L-16 -5L-9 -9L-4 -4H17L13 3H-4Z','iron',ink,1.55)+
      L('M-16 4L-14 -4L-9 -7M-2 -2H13',white,1.23)),
    shovel:()=>P('M-3 -17L-12 -20L-12 -32L0 -43L12 -32L12 -20L3 -17Z','iron',ink,1.52)+
      solid('M-10 -25L-10 -31L0 -41L10 -31L9 -28L0 -36Z','#e7e5cd')+L('M0 -21V-34',ink,1.52),
    fork:()=>R(-13,-23,26,5,'iron',1,ink,1.35)+repeat(4,i=>G(-12+8*i,-21,
      P('M-1 0L-2 -12L0 -23L2 -12L1 0Z','steel',ink,1.02)+L('M0 -15V-2',white,.8))),
    rake:()=>R(-25,-22,50,5,'walnut',1,ink,1.33)+repeat(9,i=>G(-22+5.5*i,-21,
      P('M-1 0L-2 -6L0 -12L2 -6L1 0Z','iron',ink,1.1))),
    axe:()=>P('M-8 -30L6 -28L20 -36Q26 -22 18 -12L4 -20L-8 -19Z','iron',ink,1.7)+
      solid('M16 -33L20 -35Q24 -21 18 -13L13 -16Q19 -21 16 -33Z','#c3d4cf')+
      L('M-6 -27L5 -25L15 -30',white,1.2),
    pick:()=>P('M-25 -14Q-2 -42 25 -17L26 -10Q0 -32 -26 -9Z','iron',ink,1.56)+
      L('M-20 -17Q0 -32 21 -17',white,1.4),
    hammer:()=>P('M-17 -32L-8 -33L-3 -29L6 -30L16 -34L20 -20L7 -17L-6 -21L-17 -18Z','iron',ink,1.45)+
      L('M-14 -29L-8 -30L-1 -26L8 -27L14 -30',white,1.54),
    broom:()=>P('M-7 -18L-12 -26L-18 -42L-8 -38L-5 -43L0 -39L4 -43L11 -36L15 -40L12 -29L5 -18Z','straw',ink,1.55)+
      R(-9,-25,19,4,'leather',1,ink,1.03)+L('M-5 -28L-11 -38M-1 -28L-4 -39M4 -28L7 -37M7 -28L10 -33','#83532b',1.1),
  };
  return G(type==='scythe'?-14:0,1,grip+heads[type](),type==='scythe'?19:31);
}

export function fence(style) {
  const gate=style==='gate', wattle=style==='wattle', rot=style==='broken';
  const post=R(-7,-16,14,32,'bark',2,ink,1.63)+R(-8,-8,16,16,'oak',2,ink,1.63)+
    E(0,0,5,4,'none','#6d3021',1.1)+E(.5,0,2,1.7,'bark','none')+L('M-5 -5L1 -6',white,1.13);
  let rails='';
  if(wattle) rails=repeat(8,i=>G(0,-10+i*3,
    P('M-83 -1Q-61 -6 -42 -1T0 -1T42 -1T83 -1V2Q62 -4 42 2T0 2T-42 2T-83 2Z',i%3?'oak':'walnut',ink,.76),0,i%2?-1:1,1));
  else if(rot) rails=repeat(2,i=>G(0,i?7:-7,
    P('M-80 -5H-11L-3 -2L-15 0L-8 5H-80ZM80 -5H8L15 0L4 5H80Z','oak',ink,1.3)+
    L('M-77 -2H-22M14 -2H74','#f2ca8b',1.42),i*4-2));
  else rails=repeat(2,i=>G(0,i?7:-7,R(-80,-5,160,10,'oak',1,ink,1.3)+
    L('M-75 -1Q-55 1 -18 -1T31 -1L77 -1','#7f4529',1.03)));
  if(gate) rails+=G(0,0,R(-64,-4,128,8,'walnut',1,ink,1.33)+nails(-59,-2,118,4,1.45),9)+
    R(41,-13,15,26,'iron',2,ink,1.4)+R(49,-4,24,7,'steel',1,ink,1.3)+stud(48,0,3.8);
  return G(0,0,rails+mirror(G(80,0,post))+
    (wattle?placement([[-42,0,.81],[0,0,.71],[42,0,.81]],()=>post):gate||rot?'':post),0,.53,2.4);
}

function crop(type,i) {
  const blade = P('M0 0Q-7 -6 0 -12Q6 -4 0 0Z',i%2?'leaf':'jade','#253923',.85)+
    L('M0 -1V-9','#e6e9a1',.84);
  const grain=P('M0 10L-1 1L-5 -5L-2 -4L-5 -9L-2 -8L-4 -14L-1 -12L0 -16L2 -12L5 -14L2 -7L5 -9L2 -4L5 -5L1 1Z',
    'straw','#63381d',.84)+L('M-3 -11L0 -8L3 -11M-3 -6L0 -3L3 -6M0 -12V3',white,.8);
  switch(type) {
    case 'wheat':return repeat(3,j=>G(-4+j*4,4+j%2*4,grain,(j-1)*21,.78));
    case 'corn':return wheel(6,j=>G(0,0,blade,j*4,.81,.97),0,0)+
      G(1,-2,E(0,0,3.8,7,'amber','#59351e',.87)+L('M-1 -4V5M-3 -3H2M-3 0H2M-2 3H2',white,.7),17);
    case 'cabbage':return wheel(6,()=>blade,0,0)+C(0,0,7,'leaf','#384521',.95)+
      L('M-5 -2Q3 -6 5 2M0 6Q-4 0 1 -1T4 2','#456b34',1.12);
    case 'carrot':return G(0,0,E(0,1,5,5,'terra',ink,.81)+wheel(4,()=>G(0,0,blade,0,.62,.83),0,0),i*31);
    case 'grape':return wheel(4,()=>G(0,1,blade,0,1,.97),0,0)+
      placement([[-3,-2,1],[2,1,1],[-3,3,1],[0,6,1]],()=>C(0,0,2.9,'plum',ink,.57)+C(-1,-1,.86,white,'none'));
    case 'sunflower':return wheel(3,()=>blade,0,0)+poly(0,0,9.5,24,'amber',0,'#673321',.75,6.3)+
      C(0,0,4.7,'bark',ink,.75)+L('M-3 -1L0 -3M1 1L2 0','#e69946',.98);
    case 'pumpkin':return G(0,0,wheel(6,()=>E(0,-4,4.3,6.6,'amber','#8a3d19',.82),0,0)+
      P('M-2 1L0 -6L3 -4L2 2Z','moss',ink,.86),i*43);
    case 'onion':return E(0,2,7,6,'plum',ink,1.08)+
      L('M-4 4Q-7 -2 0 -3M0 7Q-4 0 0 -3M2 5Q5 1 1 -3','#f5c2c1',.89)+G(0,-2,blade,-25,.49,.79);
    default:return wheel(5,()=>G(0,0,blade,0,.85,.77),0,0)+blossom(0,0,.55,'berry');
  }
}
export function plot(type) {
  const rng=randomFor(type);
  const tilled=type==='furrow', vineyard=type==='grape';
  const columns=tilled?5:vineyard?2:3;
  const count=ty=>ty==='wheat'?5:ty==='pumpkin'?3:4;
  return repeat(columns,i=>{
    const x=(i-(columns-1)/2)*(tilled?17:vineyard?42:28);
    return G(x,0,P('M-7 -42L-3 -45L6 -43L9 -31L6 -8L10 9L7 25L9 40L1 44L-8 42L-6 28L-9 10L-6 -20Z','#714327cc','#4d2e23',.87)+
      L('M-5 -39L0 -41L4 -39M-4 -25L-5 -11M-5 5L-3 9L-4 21M-4 29L-4 39','#d99556',1.52)+
      repeat(8,j=>G(3*rng(),-36+j*10,L('M-5 -2L0 0L4 -2','#46231f',1.3)+L('M-1 -2L2 -3','#a97243',1.14),rng()*30))+
      (vineyard?R(-3,-42,6,84,'oak',1)+nails(-2,-39,4,78,1.41):'')+
      (tilled?'':repeat(count(type),j=>G((rng()-.5)*5,-32+64*j/(count(type)-1),crop(type,4*i+j),rng()*42-21,.83+rng()*.19))));
  });
}

export function straw(type) {
  const rng=randomFor(type), round=type==='stack';
  if(round) return C(0,0,38,'straw',ink,1.75)+repeat(41,i=>{
    const a=360*i/41;
    return G(0,0,P('M-4 -29L-4 -39L-1 -36L1 -45L3 -39L4 -42L4 -29Z',i%2?'straw':'#d7a343','#6b421d',.67)+
      L('M-2 -41L0 -30M2 -37L3 -32',white,.92),a,.87,.83+rng()*.2);
  }) + repeat(4,i=>G(0,0,C(0,0,31-6*i,'straw','#9c6926',1.3)+
    L('M-15 -12Q-1 -21 13 -10M-18 7Q-8 18 2 15','#ffe99d',1.52),i*53,1-i*.11))+
    G(0,0,tool('fork'),-11,.86);
  const bale=R(-17,-34,34,68,'straw',5,ink,1.8)+repeat(15,i=>G(-15+2*i,-25+rng()*6,
    L('M0 -5L1 8L0 14L1 27L-1 39L0 50',i%3?'#ac712e':'#ffe19b',.87)))+
    repeat(2,i=>R(-18,-18+i*33,36,5,'leather',1,ink,1.17)+L('M-16 '+(-16+i*33)+'h30','#edba72',.99));
  return type==='bales'?G(-18,-4,bale,-7)+G(18,6,bale,11)+G(0,1,bale,81,.83):G(0,0,bale,90,1.07,1.24);
}

export function cart(type) {
  const wheelA=G(0,0,R(-4,-24,8,48,'bark',3)+R(-2.8,-19,5.6,38,'iron',2,ink,.9)+stud(0,0,2.6));
  if(type==='plough')return G(0,0,mirror(R(15,-38,5.6,67,'walnut',2)+G(18,-12,wheelA,0,.85,.72))+
    R(-23,-19,46,8,'oak',1)+ R(-4,-20,8,59,'walnut',1)+
    P('M-26 7L0 22L26 7L20 21L0 42L-20 21Z','iron',ink,1.6)+
    L('M-22 12L0 26L22 12',white,1.62)+stud(0,-15,3.5),12);
  return mirror(R(17,-4,5,47,'oak',2)+G(36,-8,wheelA))+
    framed(-31,-39,62,61,'bark','walnut',4)+planks(-24,-33,48,48,6,'oak')+
    (type==='loaded'?G(0,-10,straw('bales'),0,.58):G(3,-7,tool('hoe'),-8,.57));
}

export function watercan() {
  return G(0,0,L('M-16 -12C-43 -13 -47 25 -17 22',ink,7)+L('M-16 -12C-43 -13 -47 25 -17 22','#748797',4)+
    P('M13 -14L35 -28L39 -22L15 4Z','iron',ink,1.65)+G(35,-25,E(0,0,7,11,'steel',ink,1.55)+
      repeat(3,i=>C(0,-5+i*5,1.32,'coal','none')),22)+
    C(0,3,25,'iron',ink,1.83)+C(0,3,20,'water',ink,1.3)+R(-4,-21,8,48,'steel',3,ink,1.4)+nails(-1,-17,2,40,1.38),-11);
}
export function mill() {
  const vane=R(-2,-42,4,45,'walnut',1,ink,1.3)+R(1,-42,13,30,'pine',1,ink,1.34)+
    repeat(6,i=>L('M1 '+(-39+i*5)+'h13','#6e4428',1.14))+L('M7 -41V-13','#704423',1.1);
  return C(1,2,36,shadow,'none')+C(0,0,34,'stone',ink,1.98)+
    wheel(14,i=>P('M0 0L-7 -28L0 -32L7 -28Z',i%2?'terra':'red','#572523',1),0,0)+
    band(24,'walnut',2)+studs(25,12,1.8)+wheel(4,()=>vane,0,0,22)+
    C(0,0,9,'iron',ink,1.63)+stud(0,0,4.2);
}
