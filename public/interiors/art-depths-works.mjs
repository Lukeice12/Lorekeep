import { C, E, G, L, P, R, repeat, wheel, poly, stud, nails } from './prop-ink.mjs';
import { at, solid, randomFor, glint, ink, white } from './art-wild-ink.mjs';
import { rocks, gravel, basin, crystals } from './art-wild-earth.mjs';
import { mirror, orbit, band, studs, setGem, framed, filigree, rune, cog, crest } from './art-depths-ink.mjs';

export function gate(k,style) {
  const {body,metal,cloth}=k, secret=style==='secret', barred=style==='bars';
  const big=style==='giant';
  const hinge = R(-92,-21,17,42,body,3,ink,2.4)+R(-90,-17,13,34,metal,3)+
    L('M-89 -10H-78M-89 10H-78',ink,2.1)+ stud(-83,-2,4.2);
  const half = barred ? repeat(5,i=>R(6+i*14,-19,7,38,metal,2,ink,1.8))+
    R(1,-6,74,12,body,1)+repeat(4,i=>stud(9+i*19,0,2.9)) :
    R(0,-15,75,30,body,3)+R(4,-11,66,22,cloth,1)+
    P('M5 0L17 -8L65 -8L53 0L65 8H17Z',metal,ink,1.55)+
    L('M19 -4H51M19 4H51',ink,1.4)+R(62,-15,9,30,metal,2)+nails(11,-11,54,22,2.25);
  if(secret) return G(0,0,R(-93,-16,186,32,'bark',2)+repeat(5,i=>R(-92+i*37,-15,36,14,i===3?'slate':body,2,ink,1.45))+
    repeat(4,i=>R(-72+i*36,0,36,15,body,2,ink,1.4))+R(-92,0,19,15,body,1)+R(73,0,19,15,body,1)+
    L('M-5 -14L-9 -5L-4 0L-1 5L-8 13M34 14L32 10L37 5M-50 -14L-56 -8M-47 -14L-54 -7','#3a2f32',1.55)+
    G(18,7,crest(k,6),-10),0,.5,2.35);
  return G(0,0,(barred?'':R(-81,-15,162,30,body,2))+
    mirror(half+hinge)+
    (big?mirror(G(46,0,crest(k,12),90)):'')+
    C(0,0,big?23:17,metal,ink,2.3)+C(0,0,big?19:14,cloth,ink,1.4)+
    crest(k,big?17:12),0,.5,big?1.95:2.08);
}

export function deck(k,style) {
  const beam=style==='rope'?'pine':style==='glass'?'glass':k.body;
  return G(0,0,R(-42,-73,84,146,'bark',3)+
    repeat(12,i=>G(0,-66+i*12,R(-40,0,80,11,beam,1,ink,1.34)+
      L('M-30 3Q-7 1 11 4T30 3M-26 8H16','#ffefc66c',1.3)+stud(-31,5,1.55)+stud(31,5,1.55),
      style==='rope'?Math.sin(i*2.7)*3:0))+
    mirror(R(33,-74,9,148,style==='rope'?'straw':k.metal,2)+
      repeat(6,i=>G(38,-62+i*24,R(-7,-5,14,10,k.cloth,1)+stud(0,0,2.6)))+
      (style==='retract'?G(36,-66,cog(12,9,k.metal))+G(36,64,cog(12,9,k.metal)):''))+
    (style==='glass'?G(0,0,band(23,k.metal,4)+crest(k,18)):style==='retract'?
      G(0,-35,R(-20,-8,40,16,k.metal,3)+crest(k,11))+G(0,35,crest(k,13)):''),
    0,.94,.59);
}

export function plate(k,style) {
  const round = style==='round';
  const face = round ? C(0,0,43,k.body,ink,2.55) + band(38,k.metal,4) + studs(38,12) +
    C(0,0,32,k.cloth,ink,1.55) + filigree(26,12,k.metal) :
    framed(-43,-43,86,86,k.body,k.metal,7)+
    wheel(4,()=>P('M-32 -32H-12L-17 -27H-26V-16L-32 -11Z',k.metal,ink,1.26),0,0)+
    poly(0,0,36,4,k.cloth,0,ink,1.65) + poly(0,0,32,4,'none',0,'#fff6bd8b',1.1);
  return face+C(0,0,19,k.body,ink,1.6)+crest(k,16);
}

export function arm(k,style) {
  const lever = G(0,6,P('M-5 0L-4 -35H4L5 0Z',k.metal,ink,1.5)+L('M-2 -28V-3',white,1.15)+
    R(-14,-40,28,12,k.cloth,4,ink,1.4)+R(-11,-40,4,12,k.metal,1,ink,1.12)+
    R(7,-40,4,12,k.metal,1,ink,1.12)+L('M-5 -37H4',white,1.1),29);
  return framed(-34,-43,68,86,k.body,k.metal,8)+
    (style==='wheel'?G(0,0,cog(27,10,k.metal,k.body)+band(22,k.cloth,5)+crest(k,10)):
      R(-9,-32,18,59,'coal',6)+
      repeat(5,i=>G(-18,-24+i*12,L('M0 0L6 -1','#f5cf7a',1.62)))+
      P('M10 19L22 19L16 28Z',k.cloth,ink,1.15) +
      C(0,7,10,k.metal,ink,1.4)+lever+C(0,7,5,k.gem,ink,1.5)+G(-18,24,crest(k,9)));
}

export function spikes(k,style) {
  const count=k.mark==='snow'?3:style==='teeth'?4:5;
  const fang = k.mark==='snow'?'glass':k.mark==='horns'?'iron':style==='teeth'?'bone':'steel';
  const spike = E(0,0,6.7,5.6,'coal',ink,1.2) + P('M-5 -1L1 -10L5 -1L3 3L-2 4Z',
    fang,ink,1.23)+solid('M1 -9L3 1L0 3Z','#333548a1')+L('M-3 -1L0 -7',white,1.1);
  if(k.mark==='eye')return C(0,0,44,'velvet',ink,2)+C(0,0,41,'wine',ink,1.7)+
    orbit(12,33,()=>G(0,0,spike,180,1.13))+orbit(7,18,()=>G(0,0,spike,180,.92))+crest(k,11);
  return framed(-44,-44,88,88,k.body,k.metal) + repeat(count,i=>repeat(count,j=>{
    const gap = count===4 && i>0 && i<3 && j>0 && j<3;
    if(gap && k.mark==='horns')return '';
    return G(-29+58*i/(count-1),-26+56*j/(count-1),spike,j%2?-13:12,count===3?1.44:style==='teeth'?1.17:.96);
  }))+(k.mark==='horns'?crest(k,17):'');
}

export function blade(k,style) {
  const steel = P('M-26 12Q-21 26 0 24Q22 26 26 12L37 23Q0 58 -37 23Z','steel',ink,1.65)+
    L('M-30 24Q0 47 30 24M-23 27L-20 26M14 30L23 22','#fffcd7',1.8) +
    L('M-29 22L-25 20M-25 26L-21 22M20 30L25 25','#425869',1.2);
  if(style==='saw') return wheel(10,()=>G(0,0,P('M-9 -23L-14 -43L-3 -36L8 -26Z','steel',ink,1.28)+
    solid('M-9 -26L-13 -41L-8 -35L5 -27Z',white)),0,0)+
    C(0,0,30,'iron',ink,1.9)+band(26,'steel',3)+studs(21,8,2)+
    (k.mark==='horns'?crest(k,18):cog(17,9,k.metal));
  return G(-2,0,R(-4,-34,8,60,'iron',3)+L('M-1 -29L-1 21',white,1.2)+steel+
    C(0,21,7,'gold',ink,2)+stud(0,21,3.8)+G(0,-32,cog(12,9,k.metal)),21,.93);
}

export function collapse(k,seed,style) {
  const rng=randomFor(seed);
  return G(0,0,basin(seed,style==='ice'?'ice':'flint','pool','pit'),0,.96)+
    repeat(7,i=>G(...at(i*53,27),P('M-9 13L-14 3L-8 -10L1 -15L11 -11L13 -1L6 4L4 13L0 5Z',k.body,ink,1.26)+
      L('M-12 2L-7 -8L1 -13L9 -10',white,1.06)+L('M-5 0L1 -4L4 0L9 -3',ink,1),i*53,.61+rng()*.51))+
    G(0,0,gravel(seed,'slate',9),0,.88);
}

export function ruin(k,seed,style) {
  const pillar = poly(0,0,18,8,k.body,22.5,ink,1.3)+band(14,k.metal,1.93)+
    P('M-12 -5L-6 -12L7 -10L12 -3L8 -2L11 5L2 12L-8 9Z','stone',ink,1.25)+
    L('M0 -10L-2 -4L2 1L-2 3L0 9M-2 -4L-8 -5','#5f4b47',1.1);
  if(style==='column') return G(0,0,gravel(seed,k.mark==='snow'?'frost':'flint',15),0,1.04)+
    G(0,0,pillar,0,1.99)+(k.mark==='snow'?G(-13,10,crystals(seed,'ice','needles'),-36,.55):'');
  const wall = repeat(4,i=>G(-33+i*22,(i%2?1:-1)*3,R(-10,-14,21,28,k.body,3)+L('M-7 -10L6 -11',white,1.3),i*4-7))+
    G(-5,8,rocks(seed,'granite','trail'),0,.83,.68);
  return G(0,0,wall)+G(-23,-11,pillar,-13,1.06)+(style==='arch'?G(21,-10,pillar,24,1.05):'')+
    G(style==='arch'?0:11,-17,C(0,0,12,k.body,ink,1.2)+crest(k,10),-16);
}

export function seal(k,seed,style) {
  const rng=randomFor(seed), count=style==='sun'?12:style==='runes'?8:6;
  const color=k.glow;
  if(style==='mirror') return G(0,0,poly(0,0,45,8,k.metal,22.5,ink,1.8) +
    poly(0,0,39,8,k.body,22.5,ink,1.35) + poly(0,0,34,8,color,22.5,ink,1.4) +
    solid('M-29 -2L2 -30H13L-24 8ZM-17 20L25 -20L28 -13L-11 24Z','#ffffff69')+
    orbit(8,38,()=>stud(0,0,2.3)) + crest(k,14) + glint(-17,-8,1.27),0,.9,1);
  if(style==='dial') return cog(45,14,k.metal,k.cloth)+
    C(0,0,30,k.body,ink,1.4)+orbit(12,25,i=>rune(i,white))+
    C(0,0,19,k.cloth,ink,1.44)+crest(k,14,true)+
    G(0,0,P('M-3 0L0 -30L3 0L0 11Z',k.metal,ink,1.4) +setGem(0,0,4,color),57);
  const points = repeat(count,i=>(i?'L':'M')+at(360*i*(count===8?3:2)/count,31).join(' '))+'Z';
  return C(0,0,43,k.body,ink,2)+band(40,k.metal,2.6)+
    C(0,0,36,k.cloth,ink,1.2)+ L(points,'#f8c478',1.7)+
    G(0,0,L(points,'#ffe9b680',1.1),count===6?60:180/count)+
    orbit(count,31,i=>setGem(0,0,3.3,i%2?color:k.gem,k.metal))+
    orbit(count,28,i=>rune(i+Math.floor(rng()*8),white),180/count)+
    C(0,0,19,k.body,ink,1.55)+band(18,k.metal,2.3)+crest(k,15,true);
}

export function engine(k,style) {
  const horizontal = framed(-43,-36,86,72,k.body,k.metal,6);
  if(style==='pipes') return horizontal+repeat(4,i=>G(-28+i*19,0,
    R(-5,-41,10,82,i%2?'iron':k.metal,3)+R(-7,-26,14,5,k.metal,1)+R(-7,21,14,5,k.metal,1)))+
    G(-10,-7,cog(20,10,k.metal))+G(15,9,cog(13,8,k.metal))+G(-10,-7,crest(k,11));
  if(style==='gears') return horizontal+R(-37,-28,74,56,'coal',4)+
    G(-17,-7,cog(21,11,k.metal))+G(12,12,cog(15,8,'steel'))+G(22,-13,cog(12,8,k.metal))+
    G(-11,20,cog(9,7,'iron'))+G(-17,-7,crest(k,11));
  if(style==='piston') return horizontal+repeat(3,i=>G(-24+24*i,0,
    R(-9,-30,18,60,'coal',2)+R(-5,-35,10,58,'steel',1)+R(-9,-39,18,11,k.metal,3)+
    R(-8,12-12*(i%2),16,21,k.metal,1)+stud(0,23-12*(i%2),3.7)))+
    R(-35,-12,70,7,'iron',1)+nails(-28,-10,56,3,1.5);
  return horizontal+R(-29,-25,58,50,'coal',3)+
    repeat(3,i=>G(-18+18*i,0,R(-7,-24,14,48,k.body,1)+
      repeat(3,j=>G(0,-15+15*j,rune((i*3+j)%8,i===j?'#ffffdd':'#e9b955'),0,1.5))))+
    mirror(G(36,0,P('M-8 0L3 -5V5Z',k.metal,ink,1.2)))+G(0,0,band(7,k.metal,1.3));
}

export function barrier(k,style) {
  const barred = style==='stakes';
  if(barred) return repeat(7,i=>G(-34+i*11,-2,
    P('M-4 35L-5 -23L0 -43L5 -23L4 38Z','oak',ink,1.52)+solid('M-4 -23L0 -42L4 -23Z','#e7c68d') +
    L('M-2 -19V33','#6c4029',1.05),-9+3*i,1,.88+(i%3)*.06))+
    repeat(2,i=>R(-42,-18+i*33,84,8,'walnut',1)+repeat(7,j=>stud(-34+j*11,-14+i*33,1.86)));
  return repeat(8,i=>G(-37+i*10.4,0,
    P('M-3 -36L3 -36V13L6 15L0 37L-6 15L-3 13Z',k.metal,ink,1.55)+L('M-1 -32V11',white,1),0,.94))+
    R(-45,-26,90,8,k.body,1)+R(-45,2,90,8,k.body,1)+repeat(8,i=>nails(-37+i*10.4,-22,.8,28,1.5))+
    G(0,-8,C(0,0,15,k.body,ink,1.67)+crest(k,13));
}

export function focus(k,seed,style) {
  if(style==='shard') return G(0,0,crystals(seed,k.mark==='snow'?'ice':'amethyst','fan'),0,.97)+setGem(0,-4,7,k.glow,k.metal);
  if(style==='gem') return G(0,0,crystals(seed,'emerald','bloom'),0,.89)+G(0,0,crest(k,18,true));
  const ring=band(29,k.metal,4)+studs(29,8,2);
  return orbit(4,31,()=>P('M-12 -10L-8 10L0 14L8 10L12 -10L1 -4Z',k.metal,ink,1.54)+stud(0,-2,2.7),45)+
    C(0,0,31,k.body,ink,1.75)+ring+C(0,0,24,k.glow,ink,1.5)+
    crest(k,19)+glint(-14,-11,1.28)+glint(17,4,.86);
}
