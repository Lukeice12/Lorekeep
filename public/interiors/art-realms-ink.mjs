// An assortment of small engravings for the seventeen cities. Local
// coordinates centre each design, which makes the heraldry reusable at
// very different scales, from canal boats to individual paving stones.
import {art, G,C,P,R,L,E,star,poly,wheel,repeat,stud,nails,planks,flame,blossom,leaves} from './prop-ink.mjs';
export const twin=fn=>fn(-1)+fn(1);
export const reflect=body=>body+G(0,0,body,0,-1,1);
export const ring=(r,m='gold',w=3)=>C(0,0,r,'none','#221f27',w+2.6)+C(0,0,r,'none',m,w)+
  C(-.1,-.38,r-.5,'none','#fff7cc59',.7);
export const ray=(n,r,body,phase=0)=>wheel(n,i=>G(0,-r,typeof body==='function'?body(i):body),0,0,phase);
export const chain=(d,w=6,t='#bf863c')=>L(d,'#231721',w+2.6)+L(d,t,w)+L(d,'#fff0c480',w*.22);
export const studs=(r,n=12,s=1.6)=>ray(n,r,stud(0,0,s));
export const casework=(w,h,mat='mahogany',trim='gold',r=5)=>R(-w/2,-h/2,w,h,'coal',r,'#271a1e',2.2)+
  R(-w/2+2,-h/2+2,w-4,h-4,trim,r,'#2d1820',1)+R(-w/2+5,-h/2+5,w-10,h-10,mat,r*.58,'#412628',1)+
  nails(-w/2+3.3,-h/2+3.3,w-6.6,h-6.6,1.35);
export const jewel=(m='crystal',r=14,n=6,spark=true)=>poly(0,0,r,n,m,0,'#2f2027',1.8)+
  wheel(n,(i)=>{
    const a=2*Math.PI/n;
    return P(`M0 1L0 -${r*.93}L${Math.sin(a)*r*.93} ${-Math.cos(a)*r*.93}Z`,
      ['#f5fff782','#ffffff22','#2a194948','#040c3e70','#ffffff51'][Math.floor(i/n*5)],'none');
  },0,0)+poly(0,0,r*.54,n,m,0,'#edeedd92',.8)+(spark?star(-r*.37,-r*.56,r*.25,'pearl'):'');
export const gear=(r=22,t='brass',n=12,mid='coal')=>G(0,0,
  wheel(n,()=>R(-3.6,-25,7.2,9,t,1.2,'#241820',1.5),0,0)+C(0,0,21,t,'#311e25',1.8)+
  C(0,0,15,mid,'#59331c',1.6)+ray(6,9,R(-1.7,-8,3.4,16,t,0,'#573021',.9))+ring(18,t,2.2)+
  C(0,0,6,t)+stud(0,0,3.5),0,r/25);
export const dial=(r=32,m='paper',hr=57)=>G(0,0,
  C(0,0,31,m)+ring(30,'brass',3.3)+ring(24,'iron',.88)+ray(36,24.5,i=>
  i%3?C(0,-1,.7,'#6a402b','none'):P('M0 4L-1.6 -2L0 -3L1.6 -2Z','coal','#3f1e20',.6))+
  G(0,0,P('M-3 -9L0 -21L3 -9L1 3L-1 3Z','iron','#281d22',1.2),hr)+
  G(0,0,P('M-2.8 -7L0 -17L2.8 -7L1 2H-1Z','red','#281d22',1.2),-46)+stud(0,0,2.4),0,r/33);
export const petal=(tone='jade',pale='#fff1bf95')=>P('M0 2C-11 -7 -12 -18 0 -33C10 -25 14 -8 0 2Z',tone,'#2b2427',1.35)+
  L('M0 0Q-2 -18 0 -29M0 -7L5 -14M0 -12L-7 -19M0 -17L5 -23',pale,1.2);
export const pillar=(r=13,t='marble',cut=8,core='brass')=>
  G(0,0,poly(0,0,16,cut,'stone',180/cut)+poly(0,0,13,cut,t,180/cut,'#513424',1.3)+
    poly(0,0,10,cut,core,180/cut,'#63442b',1.1)+stud(0,0,3.4),0,r/16);
export const snow=(n=6,r=21,c='#dff7fc')=>G(0,0,wheel(n,()=>
  L('M0 0V-21M-4 -18L0 -13L4 -18M-6 -13L0 -9L6 -13','#285270',4)+
  L('M0 0V-21M-4 -18L0 -13L4 -18M-6 -13L0 -9L6 -13',c,2),0,0)+stud(0,0,2.8),0,r/22);
export const wing=(tone='linen')=>repeat(4,i=>G(-3*i,4*i,
  P('M-1 0Q10 -12 34 -9Q29 -2 17 1Q12 8 0 6Z',tone,'#412329',1.2)+L('M3 3Q13 -4 25 -5','#75502e',.9),i*6));
export const blade=(length=40,broken=false)=>G(0,0,
  R(-3,4,6,19,'leather',2)+repeat(4,i=>L('M-3 '+(7+i*3)+'l6 -2','#ffcc7c',1.4))+stud(0,23,4)+
  P('M-7 6V-21'+(broken?'L-3 -34L0 -27L7 -40':'L0 -40L7 -21')+'V6Z','steel')+
  P(broken?'M0 5V-26L6 -36V5Z':'M0 5V-36L6 -21V5Z','#f1f8f57a','none')+
  P('M-17 1L-14 8L0 5L14 8L17 1L3 -1L0 -5L-3 -1Z','gold','#442523',1.5)+stud(0,2,3),0,length/40);
export const sail=(c='linen',t=0)=>G(0,0,
  P('M-34 -11Q-14 -20 34 -11Q29 5 35 13Q0 5 -34 13Q-28 -2 -34 -11Z',c)+
  repeat(5,i=>L(`M${-21+i*10.4} -11q-3 9 0 17`,'#52363469',1))+
  L('M-32 -8Q0 -15 32 -8','#fff3cab0',1.5)+chain('M-36 11Q-1 5 36 11',2.5),t);
export function canvas(draw,w=120,h=w) {return ()=>art(w,h,G(w/2,h/2,draw()))}
export const districts={
  kana:['Kana','teal','brass','luxice','gear'],graindonedain:['Graindonedain','jade','marble','luxice','bough'],
  granda:['Granda','terra','brass','fire','volcano'],ahenia:['Ahenia','blue','gold','light','keep'],
  akhmedella:['Akhmedella','red','gold','light','scarab'],holy:['Holy City','marble','gold','light','sun'],
  rain:['City of Rain','blue','steel','light','clock'],blood:['City of Blood','velvet','iron','luxrose','blood'],
  leinum:['Leinum','blue','birch','luxjade','moth'],xinagaom:['Xinagaom','velvet','steel','luxrose','gate'],
  satus:['Satus','slate','bone','luxice','sword'],lilium:['Lilium','marble','violet','luxviolet','lily'],
  vernie:['Vernie','violet','gold','luxviolet','eye'],purlpurn:['Purlpurn','terra','straw','light','maple'],
  nym:['Nym','ice','steel','luxice','mountain'],zenopolitan:['Zenopolitan','teal','bone','luxjade','paw'],
  dashnormantica:['Dashnormantica','iron','brass','fire','guns'],
};
// Heraldic charges also serve as inlaid emblems on local furniture.
export function charge(region,r=19) {
  const [,t,u,,mark]=districts[region];
  const art={
    gear:()=>reflect(G(3,-9,wing('steel'),-12,.52))+gear(15),
    bough:()=>reflect(G(1,8,petal('leaf'),54,.65))+G(0,-6,jewel('crystal',12),0,.76,1.24),
    volcano:()=>P('M-20 14L-9 -7H6L20 14Z','coal')+P('M-10 -7L-4 -4L-6 7L1 0L7 6L5 -7Z','amber')+G(0,-12,star(0,0,7,'gold',6)),
    keep:()=>P('M-18 17V-9H-10V-2H-6V-17H6V-2H10V-9H18V17Z','marble')+
      P('M-5 17V9A5 5 0 0 1 5 9V17Z','walnut')+L('M-18 -9H-10M-6 -16H6M10 -9H18','#dfaa52',3.5),
    scarab:()=>reflect(G(4,-8,wing('teal'),-8,.48))+E(0,2,8,12,'emerald')+C(0,-11,6,'gold')+L('M0 -5V14','#eecd81',1.8),
    sun:()=>star(0,0,21,'gold',9)+C(0,0,9,'amber')+star(0,0,7,'pearl'),
    clock:()=>dial(18),
    blood:()=>reflect(G(3,-8,P('M0 2L5 -4L18 -8L14 4L8 11L4 6L0 15Z','iron'),0,.96))+P('M0 -14Q-3 -7 -8 5A9 9 0 1 0 8 5Z','wine')+L('M-5 9L-4 4','#ffbbb5',2.2),
    moth:()=>reflect(P('M2 -4Q14 -21 19 -10Q23 -2 8 1Q18 7 11 14Q6 17 2 6Z','ice')+C(12,-7,3,'pearl')+L('M1 -6Q9 -20 10 -14','#efd89d',1.8))+E(0,1,3.5,12,'gold'),
    gate:()=>P('M-20 -17Q0 -11 20 -17L17 -10H-17Z','coal')+twin(s=>R(s*10-2,-10,4,26,'red',0,'#25151c',1.2))+R(-17,-5,34,4,'red')+C(0,7,5,'amber'),
    sword:()=>G(0,-5,blade(23,true),180)+twin(s=>G(12*s,7,P('M-6 6L3 -3L6 7Z','stone'))),
    lily:()=>wheel(5,()=>G(0,0,petal('porcelain'),0,.59),0,0)+jewel('plum',7,5),
    eye:()=>star(0,0,20,'gold',5)+P('M-16 0Q0 -16 16 0Q0 15 -16 0Z','pearl')+C(0,0,6.6,'violet')+C(0,0,2,'coal'),
    maple:()=>P('M-1 18L-1 11L-11 13L-8 9L-20 0L-15 -1L-16 -9L-7 -5L-8 -15L-3 -11L0 -20L4 -12L9 -16L7 -4L16 -9L15 -1L20 1L9 9L12 13L2 11L2 18Z','amber')+
      L('M0 13V-9M0 7L-9 0M0 5L9 -1','#7f301d',1.25),
    mountain:()=>P('M-20 14L-4 -17L4 -4L9 -10L21 14Z','slate')+P('M-12 -2L-4 -17L5 -2L-2 -5L-5 2L-6 -4Z','ice'),
    paw:()=>P('M-10 5Q0 -7 10 5C19 16 10 20 0 15C-10 21 -20 14 -10 5Z','bone')+twin(s=>E(5*s,-10,3.6,7,'bone')+E(14*s,-5,3.4,6,'pearl')),
    guns:()=>twin(s=>G(0,0,R(-4,-20,8,36,'steel',2)+R(-6,-18,12,4,'brass',1)+R(-4,7,8,10,'walnut'),s*43))+gear(10),
  };
  return G(0,0,art[mark](),0,r/21);
}
