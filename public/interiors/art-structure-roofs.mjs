import {art,R,C,P,L,G,wheel,repeat,star,poly,stud,nails} from './prop-ink.mjs';
import {edge,pale,dark,pair,pins,ring,trim,seal,register} from './art-structure-kit.mjs';

export const rooflines = [];
// Draw both pitches from the central ridge out. Courses are compound paths
// to keep the size and decode time low even on roofs with tiny slate tiles.
function gable(w,h,t,k) {
  const count = t==='straw'?17:t==='terra'?10:8, u=w/count, v=h/10;
  let body = R(-w/2,-h/2,w,h,'walnut',2,edge,2.7);
  for(const side of [-1,1]) {
    const rows = repeat(5,j=>{
      const y=j*v;
      const tiles = repeat(count+j%2,i=>{
        const x=Math.max(0,(i-(j%2)*.5)*u), end=Math.min(w,x+u*(i||!(j%2)?1:.5));
        const cut = (end-x)*.24;
        const lip = t==='terra' ? `q${-(end-x)/2} 3 ${x-end} 0` :
          t==='straw'?`l-${cut} 1l-${cut} -2L${x} ${y+v}` : `l-${cut} 1H${x+cut}L${x} ${y+v-1}`;
        return `M${x} ${y}H${end}V${y+v-1}${lip}Z`;
      });
      return P(tiles,t,'#2d1f24bf',.85)+
        L(repeat(count,i=>`M${(i+.29)*u} ${y+1}l-1 ${v*.57}`),'#ffe7be75',.9);
    });
    body+=G(-w/2,0,rows+R(0,0,w,h/2,side>0?'#200f2271':'#fffad21c',0,'none'),0,1,side);
  }
  body+=R(-w/2,-3.6,w,7.2,k==='canal'?'steel':'brass',1,edge,1.3)+pins(7,-w/2+6,0,w-12,1.53);
  return body;
}
function flue(x,y,t) {
  return G(x,y,R(-10,-11,22,25,'#28152283',2,'none')+R(-11,-13,20,22,t,2)+R(-7,-8,12,12,'coal',1)+
    L('M-8 7H7V-11',pale,1.2));
}
const hatch = (x,y) => G(x,y,P('M-13 9V-3L0 -12L13 -3V9Z','walnut')+R(-7,-4,14,10,'glass',1)+
  L('M0 -3V6M-5 1H5',edge,1.2)+trim('M-15 -1L0 -14L15 -1','#bf7144',3.3));
function pitchRoof(k,t) {
  let roof = gable(166,102,t,k);
  switch(k) {
    case 'tollhouse':
      roof+=flue(-61,-26,'terra')+hatch(38,23)+R(-34,46,68,14,'oak',2)+L('M-34 51H34M-34 56H34',edge);
      break;
    case 'hayloft':
      roof+=pair(s=>G(s*71,0,R(-4,-53,8,106,'oak',2)+pins(2,-2,0,4)))+
        G(0,21,gable(54,48,'walnut',k),90)+hatch(0,39);
      break;
    case 'canal':
      roof+=pair(s=>flue(s*62,-23,'slate'))+repeat(3,i=>hatch(i*42-42,27));
      break;
    case 'guild':
      roof+=G(-44,0,gable(113,44,'terra',k),90)+G(44,0,gable(113,44,'terra',k),90)+
        G(0,0,seal('gear','brass',19));
      break;
    case 'winter':
      roof+=P('M-81 -50H81V-28L57 -24L39 -28L8 -14L-18 -26L-38 -19L-65 -29L-81 -12Z'+
        ' M-82 49H82V31L46 36L24 25L14 38L-12 33L-35 42L-57 32L-72 41L-82 30Z','porcelain','#667991',1.35)+
        flue(56,-34,'slate');
      break;
    case 'sanctum':
      roof+=G(0,0,gable(118,59,'moss',k),90)+G(0,0,poly(0,0,33,8,'gold',22.5)+seal('sun','brass',24));
      break;
    case 'sawmill':
      roof+=repeat(3,i=>G(49*i-49,0,R(-12,-54,24,108,'walnut',3)+
        repeat(5,j=>R(-8,-47+19*j,16,14,'glass',2,edge,1.3))));
      break;
    case 'bathhouse':
      roof+=G(0,0,R(-57,-30,114,60,'brass',6)+R(-52,-25,104,50,'glass',3)+
        repeat(6,i=>R(-42+i*16,-25,3,50,'iron',1,edge,.8))+L('M-52 -9H52M-52 9H52',edge,2))+
        pair(s=>flue(69*s,-25,'stone'));
      break;
    case 'imperial':
      roof+=gable(126,65,'red',k)+gable(77,39,'teal',k)+seal('star','gold',14)+
        pair(s=>pair(j=>G(s*81,j*45,star(0,0,10,'gold'))));
      break;
    case 'greenhouse':
      roof+=repeat(8,i=>R(-78+i*19.7,-47,16,94,'glass',1,edge,1.2))+
        repeat(5,j=>R(-80,-41+j*20,160,2.5,'steel',.6,edge,1));
      break;
    case 'steamhall':
      roof+=repeat(4,i=>G(-61+i*41,0,R(-14,-49,28,98,'iron',2)+R(-10,-38,20,75,'brass',3)+
        C(0,0,13,'steel')+C(0,0,9,'coal')+nails(-9,-42,18,84,1.7)));
      break;
    case 'vineyard':
      roof+=G(-37,0,gable(110,52,'red',k),90)+pair(s=>G(s*64,21,C(0,0,20,'jade')+
        wheel(9,()=>P('M0 0L-5 -14L0 -19L6 -11Z','moss',edge,.89),0,0)))+hatch(21,27);
      break;
  }
  return art(190,130,G(95,65,roof));
}
register(rooflines,'Roof sections','roof',[
  ['tollhouse','Tollhouse tile roof','terra',6,4,'city gate'],
  ['hayloft','Hayloft thatch roof','straw',6,4,'farm'],
  ['canal','Canal house roof','slate',5.5,4,'water city'],
  ['guild','Twin gable guild roof','oak',7,5,'shop market'],
  ['winter','Snow-laden lodge roof','slate',6,4,'mountain'],
  ['sanctum','Solar chapel roof','teal',7,5,'temple celestial'],
  ['sawmill','Mill skylight roof','walnut',7,5,'workshop'],
  ['bathhouse','Glazed bathhouse roof','terra',6,4,'city'],
  ['imperial','Pagoda eaves','teal',7,5,'japanese temple'],
  ['greenhouse','Hothouse glazing','iron',6,4,'garden'],
  ['steamhall','Steam hall roof','slate',7,5,'factory steampunk'],
  ['vineyard','Vintner’s roof terrace','terra',6.5,4.5,'market'],
],pitchRoof,{structure:'roof',elevation:10});

function tower(k,t) {
  const square=['corner-keep','signal-post','tower-garden'].includes(k);
  let body = square ? R(-47,-47,94,94,t,3)+R(-39,-39,78,78,'slate',2) :
    C(0,0,48,t)+ring(44,'#60483e',2.4);
  if(square) {
    body+=wheel(4,()=>repeat(4,i=>R(-44+i*22,-49,17,13,'stone',2,edge,1.6)),0,0);
    if(k==='corner-keep')body+=G(0,0,gable(64,58,'slate',k))+flue(-16,9,'stone');
    if(k==='signal-post')body+=C(0,0,31,'iron')+wheel(8,()=>R(-2.5,-30,5,30,'brass',1),0,0)+
      seal('star','steel',15);
    if(k==='tower-garden')body+=R(-28,-28,56,56,'moss',3)+wheel(4,()=>G(18,-18,seal('leaf','jade',13)),0,0)+
      C(0,0,12,'water');
  } else if (k==='crenel-tower'||k==='alchemist'||k==='windmill') {
    body+=wheel(12,()=>R(-8,-50,16,13,t,2),0,0)+C(0,0,34,'walnut')+C(0,0,29,'stone');
    if(k==='crenel-tower')body+=repeat(4,i=>G(0,0,R(-19,-20+i*10,38,10,'stone',2),30))+
      G(7,4,R(-12,-14,24,28,'oak',1)+nails(-8,-10,16,20,2));
    if(k==='alchemist')body+=G(0,0,C(0,0,26,'glass')+ring(21,'#c7ab61',1.7)+
      wheel(6,()=>R(-1.6,-23,3.2,23,'brass',1),0,0)+seal('moon','blue',10));
    if(k==='windmill')body+=wheel(4,()=>G(0,0,R(-6,-46,13,39,'linen',1)+
      repeat(6,i=>R(-7,-43+i*6,15,2,'oak',0,edge,.7))+R(-8,-48,3,48,'walnut',1),16),0,0)+stud(0,0,8);
  } else {
    const count=k==='needle'?14:k==='conservatory'?8:12;
    body+=wheel(count,i=>G(0,0,P('M0 0L-12 -43Q0 -48 12 -43Z',t,edge,1)+
      L('M0 -12Q-2 -34 -8 -42M-6 -28H6M-4 -19H4',pale,1),0,12/count,1),0,0);
    if(k==='needle')body+=ring(36,'#a5acc2',2)+ring(20,'#8e748d',2)+seal('star','violet',13);
    if(k==='conservatory')body+=ring(30,'#d7aa54',2)+seal('leaf','jade',20);
    if(k==='watchfire')body+=wheel(4,()=>G(0,-36,seal('sun','brass',10)),0,0)+C(0,0,16,'iron')+C(0,0,10,'amber');
    if(k==='bell-tower')body+=ring(26,'#dcb466',2)+wheel(4,()=>G(0,-30,hatch(0,0)),0,0)+seal('moon','gold',13);
  }
  return art(106,106,G(53,53,body));
}
register(rooflines,'Towers & turrets','roof',[
  ['corner-keep','Square corner keep','stone',4,4,'castle tower'],
  ['signal-post','Signal tower terrace','slate',3.5,3.5,'tower watch'],
  ['tower-garden','Garden atop the tower','marble',4,4,'tower palace'],
  ['crenel-tower','Round crenellated tower','stone',3.8,3.8,'castle'],
  ['alchemist','Glass observatory tower','slate',4,4,'arcane study'],
  ['windmill','Windmill cap and sails','oak',4,4,'farm tower'],
  ['needle','Needle spire','violet',3,3,'wizard tower'],
  ['conservatory','Green glass cupola','glass',3.6,3.6,'garden tower'],
  ['watchfire','Beacon turret','terra',3.2,3.2,'signal tower'],
  ['bell-tower','Chapel bell tower','teal',3.8,3.8,'temple'],
],tower,{structure:'roof',elevation:15});
