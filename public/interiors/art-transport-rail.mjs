import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, planks, bottle, book } from './prop-ink.mjs';
import { at, pt, n, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { mirror, band, studs, framed, cog, crest, kit } from './art-depths-ink.mjs';
import { cargo } from './art-transport-harbour.mjs';

// Centres at the midpoints of four-square tiles. Gauge = 25 drawing units
// (one square) throughout. The western entry to each bend is horizontal.
const line=(d,weight=4.4)=>L(d,ink,weight+1.4)+L(d,'#788793',weight)+L(d,'#e5e3c9',weight*.34);
const tie=R(-3.3,-19,6.6,38,'walnut',.85,ink,1.08)+L('M-1 -16V11','#bc7751',.79)+
  R(-3.4,-16,6.8,7,'iron',1,ink,.64)+R(-3.4,9,6.8,7,'iron',1,ink,.64);
const sleepers=repeat(8,i=>G(-43.75+12.5*i,0,tie));
const pair=line('M-49.47 -12.5H49.47M-49.47 12.5H49.47');
function bend(angle=90) {
  // The 45° exit lands at (-½, +½) squares relative to the tile centre.
  // One diagonal tile rotated 90° can then be added one square east
  // and two south. Subsequent diagonal centres step three squares.
  if(angle===45) {
    const r=12.5/(1-Math.SQRT1_2);
    const rows=repeat(3,i=>{
      const a=i*15+7.5;
      return G(...at(a,r,-r,r),tie,a);
    });
    const arc=[r-12.5,r+12.5].map(radius=>
      'M-49.47 '+(r-radius)+'H'+(-r)+'A'+radius+' '+radius+' 0 0 1 '+pt(45,radius,-r,r)).join('');
    return {rows,rail:line(arc)};
  }
  const count=angle===90?6:3;
  const rows=repeat(count,i=>{
    const a=angle*(i+.5)/count;
    return G(...at(a,50,-50,50),tie,a);
  });
  const arc=[37.5,62.5].map(r=>{
    const [x,y]=at(angle,r,-50,50);
    return 'M-49.47 '+(50-r)+'A'+r+' '+r+' 0 0 1 '+x+' '+(angle===90?49.47:y);
  }).join('');
  return {rows,rail:line(arc)};
}

export function rail(type) {
  const curve=bend(type==='half'?45:90);
  const buffer=G(13,0,mirror(R(8,-18,12,36,'iron',1.8)+nails(11,-14,6,28,1.24))+
    R(-7,-22,14,44,'red',1.7)+repeat(4,i=>G(0,-16+i*10,P('M-5 -3L5 2V6L-5 1Z','linen','none'))));
  const cross=G(0,0,sleepers,90)+sleepers+G(0,0,pair,90)+pair+
    repeat(4,i=>G(i%2?-12.5:12.5,i<2?-12.5:12.5,
      P('M-4 -1H-1V-4H1V-1H4V1H1V4H-1V1H-4Z','steel',ink,.8)));
  const turnout=curve.rows+sleepers+pair+curve.rail+
    G(28,27,R(-12,-5,24,10,'iron',1,ink,1.2)+G(-4,0,R(-2,-3,4,16,'brass',1,ink,.98)+
      C(0,13,3.8,'red',ink,1.18),-34));
  const lines={
    straight:()=>sleepers+pair,
    curve:()=>curve.rows+curve.rail,
    half:()=>curve.rows+curve.rail,
    switch:()=>turnout,
    left:()=>G(0,0,turnout,0,1,-1),
    crossing:()=>cross,
    diagonal:()=>G(0,0,sleepers+pair,-45,1.061,1),
    end:()=>G(-10,0,sleepers+pair,0,.79,1)+buffer,
    grade:()=>G(0,0,planks(-24,-48,48,96,12,'oak'),0,1,1)+sleepers+pair+
      G(0,-23,R(-33,-3,66,6,'red',1,ink,.87)+repeat(7,i=>R(i*9-30,-2,4,4,'linen',0,'none'))),
    swivel:()=>C(0,0,46,'stone',ink,1.43)+band(42,'iron',3.3)+studs(42,16,1.68)+
      C(0,0,37,'coal',ink,1.62)+G(0,0,sleepers+pair,22,.81,1)+cog(9,8,'brass'),
  };
  return '<g stroke-linecap="butt">'+lines[type]()+'</g>';
}

const opposite=body=>body+G(0,0,body,0,1,-1);
const wheelset= R(-13,-3.3,26,6.6,'coal',2,ink,1.12)+R(-10,-2.8,20,5.6,'steel',2,ink,.98)+
  R(-4,-3.2,8,6.4,'iron',1,ink,.8)+stud(0,0,1.65);
function chassis() {
  return mirror(R(61,-5,26,10,'coal',2)+R(81,-9,6,18,'iron',1)+
    opposite(G(54,22,wheelset)+G(25,22,wheelset)))+
    R(-74,-20,148,40,'coal',3,ink,1.9)+R(-70,-18,140,36,'iron',2);
}

function cab(fill,metal) {
  return framed(-22,-21,44,42,fill,metal,4)+
    R(-15,-15,30,30,fill,2,ink,1.35)+R(-11,-9,22,18,'coal',2,ink,1.4)+
    repeat(5,i=>R(-9+i*4,-8,2.4,16,metal,.7,ink,.64))+
    opposite(R(-17,15,34,4,'glass',1.1,ink,.7));
}

export function engine(type) {
  const royal=type==='express', freight=type==='freight';
  const fill=royal?'blue':freight?'walnut':'red', metal=freight?'iron':'brass';
  const stack= C(0,0,13,metal,ink,1.46)+C(0,0,10,'iron',ink,1.35)+
    C(0,0,7,'coal',ink,1.19)+L('M-6 0Q-5 -6 0 -6','#a5b1b1',1.32);
  return chassis()+R(-32,-17,96,34,royal?'blue':'iron',9,ink,1.52)+
    repeat(5,i=>G(-22+18*i,0,R(-3,-18,6,36,metal,1,ink,1.18)+nails(-1.3,-14,2.55,28,1.09)))+
    opposite(R(-28,12,88,4,metal,1,ink,1)+R(-28,17,60,3,fill,1,ink,.95))+
    G(-49,0,cab(fill,metal))+
    G(46,0,stack)+G(12,0,C(0,0,11,metal,ink,1.34)+C(0,0,8,fill,ink,.95)+
      (royal?star(0,0,6,'gold',7):stud(0,0,4.27)))+
    G(-14,0,freight?cog(8,9,metal):C(0,0,7,metal,ink,1.35)+stud(0,0,3.1))+
    P('M68 -20L86 0L68 20L65 14V-14Z',metal,ink,1.26)+
    repeat(5,i=>L('M68 '+(-15+i*7.5)+'L81 '+(-4+i*2),'#45272a',1.68))+
    C(68,0,5,'light',ink,1.25)+glint(68,0,.96);
}

export function wagon(type) {
  const rng=randomFor(type), coach=type==='saloon'||type==='coach';
  const body=coach?'blue':type==='boxcar'?'terra':'walnut';
  const frame=chassis()+framed(-74,-20,148,40,body,'iron',3);
  if(coach)return frame+opposite(repeat(10,i=>G(-58+i*13,15,R(-5,-3,10,6,'glass',1,ink,.77))))+
    R(-68,-11,136,22,type==='saloon'?'velvet':'teal',4,ink,1.3)+
    repeat(6,i=>G(i*22-55,0,R(-7,-7,14,14,'brass',2,ink,1.05)+
      (type==='saloon'?C(0,0,5.45,'glass',ink,.86):R(-5,-5,10,10,'coal',1,ink,.77)+
        L('M-3 -3V3M0 -3V3M3 -3V3','#c6bd92',1.02))));
  if(type==='tank')return frame+R(-63,-20,126,40,'iron',17)+
    mirror(R(35,-21,8,42,'brass',2)+nails(37,-16,4,32,1.22))+
    R(-16,-19,32,38,'red',2)+band(12,'steel',2.24)+cog(10,8,'brass');
  if(type==='boxcar')return frame+repeat(12,i=>R(-66+i*11,-17,11,34,'terra',.7,ink,.85))+
    mirror(P('M8 -14L13 -15L60 13L55 15Z','iron',ink,.88)+R(58,-18,6,36,'iron',1,ink,1.1))+
    G(0,0,framed(-12,-17,24,34,'terra','iron',2));
  if(type==='tender')return frame+R(-68,-16,136,32,'coal',3,ink,1.2)+
    repeat(39,i=>poly(-60+i%13*10+rng()*3,-9+Math.floor(i/13)*9+rng()*2,4+rng()*2.2,6,'slate',rng()*80,ink,.81));
  if(type==='logs')return frame+repeat(5,i=>G(0,-13+i*6.5,
    R(-62,-3,124,6,'oak',2,ink,1.02)+E(61,0,2.9,3.11,'pine',ink,.65)+L('M-55 -1H30','#87532e',.86),i%2?1:-1))+
    mirror(R(42,-19,6,38,'leather',1));
  return frame+planks(-68,-16,136,32,4,'oak')+
    (type==='cargo'?placement([[-46,0,.37],[0,0,.37],[46,0,.37]],i=>cargo(['crate','iron','box'][i])):'');
}

export function station(type) {
  if(type==='signal')return G(0,0,C(0,0,25,'iron',ink,1.88)+band(20,'brass',3)+
    R(-7,-42,14,79,'iron',2)+R(-9,-39,18,24,'coal',4)+C(0,-30,6,'red',ink,1.3)+
    C(0,-19,5,'luxjade',ink,1.12)+G(0,3,R(-3,-5,42,10,'red',1)+R(23,-5,7,10,'linen',1,ink,.83)+stud(0,0,5),-31));
  if(type==='clock')return C(0,0,42,'brass',ink,1.88)+C(0,0,36,'paper',ink,1.61)+
    wheel(12,()=>L('M0 -32V-25',ink,2.25),0,0)+L('M-17 -12L0 0L9 -25',ink,3.1)+stud(0,0,5);
  if(type==='control')return framed(-42,-33,84,66,'walnut','brass',4)+
    repeat(5,i=>G(-28+14*i,0,R(-4,-23,8,46,'coal',2)+G(0,i%3?-5:6,
      R(-2,-14,4,27,'steel',1)+R(-5,-16,10,9,i%2?'red':'teal',2)+stud(0,2,2.5),i%2?13:-12)));
  const deck=framed(-79,-24,158,48,'stone','slate',3)+
    repeat(15,i=>R(-73+i*10,13,6,7,'straw',.4,ink,.7))+
    repeat(7,i=>R(-74+i*21,-18,21,29,'stone',.8,ink,.73));
  if(type==='platform')return deck+repeat(2,i=>G(-34+i*66,-4,
    R(-21,-7,42,13,'bark',2)+planks(-20,-6,40,11,3,'oak')+nails(-17,-4,34,8,1.27)));
  if(type==='freight')return deck+placement([[-50,-3,.41],[-12,-2,.4],[19,-5,.34],[49,-2,.39]],i=>cargo(['box','roped','barrel','crate'][i]));
  if(type==='canopy')return deck+R(-73,-20,146,34,'teal',2)+repeat(12,i=>R(-71+i*12,-20,11,34,i%2?'teal':'silk',1,ink,.82))+
    R(-75,-7,150,6,'brass',1,ink,1.32);
  return deck;
}
