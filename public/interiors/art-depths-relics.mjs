import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, book, bottle, roll, flame, taper } from './prop-ink.mjs';
import { at, pt, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { plume, fungi, flower } from './art-wild-plants.mjs';
import { rocks, gravel, basin, crystals } from './art-wild-earth.mjs';
import { mirror, orbit, band, studs, setGem, framed, filigree, rune, cog, crest, skull, wing } from './art-depths-ink.mjs';

function coin(i) {
  return C(0,0,4,i%5?'gold':'steel','#522f21',.87)+C(0,0,2.7,'none','#703b298f',.73)+
    L('M-3 -1Q-2 -3 0 -3M-.5 1L.5 -1',white,.89);
}
function jewel(i) {
  return poly(0,0,5.7,6,['emerald','wine','crystal','glass'][i%4],17,ink,1.04)+
    L('M-4 -1L0 -3L4 -1L-2 2L0 -3M-2 2L1 4',white,.86);
}

export function hoard(k,seed,style) {
  const rng=randomFor(seed);
  const sparse=style==='loose', big=style==='mountain';
  const pieces=repeat(sparse?17:big?78:45,i=>{
    const a=137*i+rng()*30, r=Math.sqrt(1-i/(sparse?17:big?78:45))*37;
    return G(...at(a,r),style==='gems'||i%7===0?jewel(i):coin(i),rng()*360,.87+rng()*.51);
  });
  const ornaments=G(7,-9,C(0,0,12.5,k.metal,ink,1.4)+C(0,0,10,k.cloth,ink,1.05)+crest(k,9),-19) +
    G(-11,10,P('M-13 6L-16 -7L-8 -2L0 -12L7 -2L15 -7L12 6Z','gold',ink,1.4)+
      R(-14,4,27,5,'brass',1,ink,1.2)+setGem(0,0,3.8,k.gem),28);
  return (sparse?'':E(-1,1,39,35,'#684025a8','none')) + pieces + (big||style==='royal'?ornaments:'')+
    glint(-22,-17,1.1)+glint(17,-4,.79)+glint(14,22,.94);
}

export function coffer(k,seed,style) {
  const open=style==='open'||style==='mimic';
  const frame=framed(-41,-32,82,64,k.body,k.metal,6)+mirror(R(20,-32,8,64,k.metal,1,ink,1.35)+nails(23,-26,.6,52,1.86));
  if(!open) return frame+R(-39,-6,78,11,k.cloth,2,ink,1.24)+mirror(stud(33,0,2.55))+
    C(0,0,20,k.metal,ink,1.8)+C(0,0,16,k.cloth,ink,1.26)+crest(k,13)+
    P('M-6 14H6L4 29H-4Z',k.metal,ink,1.13)+C(0,20,2.32,ink,'none')+L('M0 21V25',ink,1.75);
  const teeth=repeat(9,i=>G(-28+7*i,0,P('M-4 0L1 11L4 0Z','bone',ink,1.1),i%2?7:-8));
  return G(0,-26,frame,0,1,.54)+G(0,12,frame,0,1,.98)+R(-33,-12,66,47,'bark',2.4)+
    (style==='mimic'?R(-31,-10,62,43,'wine',2)+G(0,-10,teeth)+G(0,33,teeth,180)+
      P('M-12 8Q0 3 14 12C-6 18 2 47 -20 40Q-35 35 -17 23Q-16 13 -12 8Z','velvet',ink,1.44)+
      L('M-8 12Q-15 35 -22 34','#f19289',1.64)+mirror(G(15,-26,crest({...k,mark:'eye'},11),-18)) :
      G(0,11,hoard(k,seed,'gems'),0,.79,.55))+
    R(-9,33,18,8,k.metal,1)+stud(0,37,2.4);
}

export function bones(k,seed,style) {
  const rng=randomFor(seed);
  const bone=P('M-12 -3Q-16 -9 -20 -6Q-25 -3 -20 0Q-24 5 -19 6Q-15 6 -12 2L12 2Q17 8 20 5Q24 3 20 -1Q24 -5 19 -6Q15 -7 12 -3Z','bone',ink,1.46) +
    L('M-17 -4L-13 -2L10 -2M15 -2L19 -4',white,1.2);
  const ribCount=k.mark==='dragon'?8:k.mark==='web'?5:7;
  if(style==='ribs') return repeat(ribCount,i=>G(0,-29+i*60/(ribCount-1),
    mirror(P('M0 -3Q32 -8 34 8Q26 0 0 2Z','bone',ink,1.23)+L('M4 -2Q19 -4 24 -1',white,1.08))+
    R(-4,-6,8,11,'bone',3,ink,1.26),4*Math.sin(i),1-i*.045,1))+
    G(0,-28,k.mark==='dragon'?crest({...k,metal:'bone'},18):skull(),0,1.07) +
    (k.mark==='web'?G(9,5,web(k,seed,'fine'),12,.82):'');
  const count=style==='ossuary'?9:5;
  return repeat(count,i=>G(...at(i*131,15+rng()*8),bone,rng()*180,.68+rng()*.39))+
    (style==='ossuary'?placement([[-18,-9,.96,-23],[15,-14,1.14,31],[-5,12,1.32,-8]],()=>skull()):
      G(4,-4,skull(style==='cursed'?k.glow:'coal'),23,1.34));
}

export function nest(k,seed,style) {
  const rng=randomFor(seed);
  const egg= E(0,2,10,14,shadow,'none') + P('M-9 -4Q-4 -18 3 -14Q11 -9 10 5Q8 15 0 15Q-14 14 -9 -4Z',k.gem,ink,1.37) +
    L('M-7 0Q-6 -9 -2 -10M3 9L5 6',white,1.39)+L('M-2 5L-1 6M5 0L6 2M0 -7L1 -5','#493143',1.56);
  if(style==='web') return web(k,seed,'thick')+
    placement([[-18,9,.88,-38],[9,17,1,36],[6,-12,1.29,-22]],()=>egg+L('M-10 4L8 -3M-4 10L7 -8M-5 -3L7 9','#dddce6',1.12));
  if(style==='pods') return repeat(9,i=>G(...at(i*137,7+2.65*i),egg,i*57,.56+.42*rng()))+
    repeat(5,i=>G(0,0,L('M-21 -23Q-4 -13 1 -21T23 0','#892134',2.25),i*72));
  return E(0,1,40,38,k.body,ink,2.1)+
    repeat(18,i=>G(0,0,P('M-15 -24Q0 -38 22 -37L16 -29L6 -28L8 -25L-12 -21Z',i%3?k.metal:k.cloth,ink,1.24)+
      L('M-5 -27Q4 -32 15 -34',white,1.09),20*i+rng()*5))+
    placement([[1,-12,1.13,18],[-13,9,.92,-54],[11,11,.83,26]],()=>egg);
}

export function web(k,seed,style) {
  const rng=randomFor(seed), rays=style==='thick'?10:8;
  const outer=Array.from({length:rays},()=>31+rng()*15);
  const mesh=repeat(rays,i=>'M0 0L'+pt(360*i/rays,outer[i]))+repeat(5,j=>{
    const t=.16+j*.176;
    return 'M'+pt(0,outer[0]*t)+repeat(rays,i=>'Q'+pt(360*(i+.5)/rays,24*t)+' '+pt(360*(i+1)/rays,outer[(i+1)%rays]*t))+'Z';
  });
  return L(mesh,'#45405cbb',2.19)+L(mesh,'#ecf7fdd9',1.09)+
    repeat(8,i=>G(...at(i*41,10+rng()*19),C(0,0,1.2,'pearl','none')));
}

export function restraints(k,style) {
  const manacle=band(11,k.metal,4.55)+R(-4,7,9,10,'iron',2,ink,1.4)+stud(0,12,2.1);
  const chains=repeat(13,i=>{
    const a=189-i*16.5;
    return G(...at(a-90,27),E(0,0,6.6,3.55,'none',ink,4.24)+E(0,0,6.6,3.55,'none','iron',2.41),a-75);
  });
  return G(0,1,chains)+G(27,0,manacle,105)+
    (style==='ball'?C(-19,0,23,'coal',ink,1.85)+G(-19,0,band(14,'iron',2)+studs(14,7,1.4)+stud(0,0,4)):
      G(-27,0,manacle,-93));
}

export function table(k,seed,style) {
  const top=framed(-43,-32,86,64,k.body,k.metal,6)+R(-36,-25,72,50,k.cloth,3,ink,1.26)+
    L('M-33 -22H33V22H-33Z','#ffdf9a',1.05);
  const books=book(-5,-1,.64,-15)+roll(21,9,.57,56)+
    G(-19,11,L('M-12 7L8 -7','#3a2a19',2.45)+P('M-7 2Q-8 -9 11 -10Q5 -2 -7 2Z','paper',ink,1.16));
  const tools=repeat(5,i=>G(-22+11*i,-12,R(-2,-6,4,31,'steel',1,ink,.88)+
    R(-3,12,6,11,i%2?'walnut':'iron',1,ink,.9)+stud(0,16,1.12),i%2?9:-6));
  if(style==='study') return top+books+bottle(28,-14,.57,k.gem);
  if(style==='tools') return top+G(0,0,tools,k.mark==='tusk'?18:k.mark==='key'?-17:0)+
    G(23,9,C(0,0,12,k.body,ink,1.1)+crest(k,10),15)+bottle(-25,7,.64,k.gem);
  if(style==='alchemy') return top+mirror(G(24,0,R(-8,-20,16,40,k.body,1.9)+
    repeat(3,i=>bottle(0,-13+13*i,.47,['wine','emerald','crystal'][i]))))+
    C(0,0,15,k.metal,ink,1.5)+C(0,0,12,k.glow,ink,1.12)+crest(k,9);
  return top+mirror(taper(30,-15,.69)+taper(30,14,.62))+
    C(0,0,20,k.body,ink,1.65)+band(18,k.metal,2.35)+crest(k,14,true);
}

export function tomb(k,style) {
  const shell=P('M-16 -44H16L29 -30L21 42H-21L-29 -30Z',k.body,ink,2.24)+
    P('M-14 -39H14L24 -28L17 37H-17L-24 -28Z',k.cloth,k.metal,2.64)+
    mirror(L('M15 -34L20 -28L14 33',white,1.2)+stud(16,-26,2.12)+stud(12,30,2.12));
  if(style==='open') return G(-8,0,shell)+G(-9,-1,bones(k,'ossuary','ribs'),0,.5,.75)+
    G(19,1,shell+G(0,-14,crest(k,14))+R(-4,1,8,29,k.metal,2),8,.76,.93);
  return shell+G(0,-11,C(0,0,18,k.body,ink,1.13)+crest(k,15))+
    P('M-11 7H11L0 32Z',k.metal,ink,1.32)+G(0,12,rune(2,ink),0,1.53);
}

export function altar(k,seed,style) {
  const m=k.metal;
  if(style==='pool') return G(0,0,basin(seed,k.mark==='eye'?'rust':'jade',k.glow,'spring'),0,.98)+crest(k,17);
  if(style==='pyre') return G(0,0,rocks(seed,'basalt','twins'),0,.91)+
    repeat(5,i=>G(0,0,R(-5,-31,10,62,'bark',2,ink,1.3)+L('M-2 -27V26','#b4814c',1),i*37))+
    placement([[2,-5,1.78,-7],[-13,6,1.09,-28],[15,9,.99,21]],()=>flame(0,0));
  const stone=poly(0,0,44,8,k.body,22.5,ink,1.7)+poly(0,0,38,8,m,22.5,ink,1.7)+
    poly(0,0,34,8,k.cloth,22.5,ink,1.19)+studs(37,8,2)+band(25,m,3);
  if(style==='offering') return stone+ C(0,0,21,'bark',ink,1.2)+G(0,0,hoard(k,seed,'loose'),0,.51);
  if(style==='idol') return stone+orbit(4,31,()=>G(0,0,taper(0,0,.62),0,.87))+
    C(0,0,20,k.body,ink,1.21)+crest(k,18,true);
  return stone+C(0,0,21,k.glow,ink,1.45)+
    E(-4,-9,4,3,'none','#ffffffa8',1.49)+C(8,3,2.45,'none',white,1.16)+C(2,8,1.2,white,'none')+
    crest(k,12);
}

export function talisman(k,style) {
  if(style==='standard') return P('M-30 -34H30V42L0 28L-30 42Z',k.cloth,ink,1.9)+
    L('M-25 -26V34L0 22L25 34V-26',k.metal,2.54)+R(-40,-39,80,8,k.metal,3)+
    mirror(stud(37,-35,4)+R(19,-40,6,13,'leather',1))+G(0,-4,crest(k,22));
  if(style==='key') return G(1,1,P('M-5 -19H5V15H16V23H10V28H16V37H-5Z',k.metal,ink,1.95)+
    L('M-2 -15V32H13',white,1.43)+G(0,-18,C(0,0,20,k.metal,ink,1.61)+C(0,0,16,k.cloth,ink,1.2)+crest(k,14)),34);
  if(style==='mask') return mirror(P('M0 -35L19 -31L37 -21L26 -12L28 5L19 19L5 34L0 40Z',k.metal,ink,1.68)+
    P('M3 -3L25 -10L17 4L7 5Z',k.cloth,ink,1.31)+L('M8 13L16 10L10 19M5 -15L21 -20',ink,1.62))+
    G(0,-21,crest(k,10))+setGem(0,19,4.5,k.gem,k.metal);
  if(style==='wings') return mirror(G(0,1,wing(k.metal),-12,1.86,1.6))+
    C(0,0,21,k.body,ink,1.72)+crest(k,18,true);
  return band(32,k.metal,5)+orbit(12,33,i=>setGem(0,0,2.3,i%3?k.gem:k.cloth,k.metal))+
    C(0,0,26,k.body,ink,1.45)+filigree(23,10,k.metal)+crest(k,17);
}

export function growth(k,seed,style) {
  if (style==='fungus') return G(0,0,plume(seed,'fern','broad',7),0,.89)+G(0,0,fungi(seed,'sea','glow',6),0,.86);
  if (style==='roots') return G(0,0,plume(seed,'fern','thorn',12),0,.93)+
    G(0,0,crest(k,16))+G(-20,-8,flower(0,0,.8,'pink',6))+G(13,17,flower(0,0,.66,'pink',5));
  if (style==='brain') return G(0,0,plume(seed,'blood','kelp',10),0,.96)+
    mirror(P('M0 -27C10 -35 19 -31 20 -23C30 -19 36 2 28 8Q30 27 15 27Q2 36 0 27Z','velvet',ink,1.67)+
      L('M7 -23Q20 -25 16 -13T24 1Q29 5 17 12M4 23Q9 13 14 19T21 16M5 -16Q12 -10 6 -3T11 9','#f18c84',2.49))+
    crest(k,15,true);
  return G(0,0,plume(seed,'lagoon','kelp',11),0,.94)+G(0,0,crystals(seed,'opal','fan'),0,.69)+
    placement([[-21,9,1.1],[12,21,.74]],()=>crest(k,10));
}
