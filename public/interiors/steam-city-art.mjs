// Player-safe engravings for the street editor and the overview sheet.
import { art, C, E, G, L, P, R, poly, repeat, star, stud, wheel, dice } from './prop-ink.mjs';

const ink = '#34202b', gilt = '#f9d797', shade = '#210e2377';
const pair = (x,y,body) => G(x,y,body) + G(x,y,body,0,-1,1);

function dial(x,y,r) {
  return G(x,y,C(0,0,45,'brass',ink,3) + C(0,0,40,'coal') + C(0,0,37,'paper') +
    wheel(60,i=>i%5 ? L('M0 -34v2',ink,1) : P('M-2 -34H2L0 -25Z','coal'),0,0) +
    L('M-17 -12L4 3M-4 6L17 -26',ink,4) + L('M0 0L16 -24','#be7742',1) + stud(0,0,5),0,r/45);
}

function plane() {
  return art(200,160,G(100,79,
    pair(0,0,
      P('M0 -34L80 -27Q93 -26 93 -14L92 4Q91 11 76 12L4 3Z','straw',ink,3) +
      P('M9 -26L89 -20L91 -7L9 -13Z','red','none') +
      L('M13 -29L75 -24M14 0L83 8',gilt,1.8) +
      repeat(8,i=>L('M'+(16+i*9)+' '+(-30+i*.75)+'l-1 35','#63311f99',1.2)) +
      C(72,-7,11,'blue',gilt,1.6)+C(72,-7,7,'paper','none')+C(72,-7,4,'red','none') +
      P('M1 43L28 50Q39 57 33 65L7 63Z','red')+L('M12 49L29 54',gilt,2)) +
    P('M-10 -52Q0 -61 10 -52Q20 -43 13 1L5 61L0 71L-5 61L-13 1Q-20 -43 -10 -52Z','brass',ink,3) +
    R(-13,-49,26,17,'iron',5) + repeat(4,i=>L('M-11 '+(-47+i*4)+'h22','#e9cea1',1.5)) +
    pair(0,-56,P('M0 -1Q13 -16 35 -7Q22 1 0 2Z','walnut'))+stud(0,-56,6) +
    E(0,-8,10,16,'coal') + E(0,-13,7,9,'glass') + L('M-8 -7H8',gilt,2) +
    P('M-10 21L0 27L10 21L8 32L0 38L-8 32Z','red') + R(-2,43,4,22,'blue',2)));
}

function engine() {
  return art(250,75,
    R(7,13,229,50,'coal',3) +
    repeat(2,i=>G(0,i?63:5,
      R(12,0,213,7,'iron',2) + repeat(10,k=>R(16+k*21,-1,13,9,'coal',3)+stud(22+k*21,4,1.6)))) +
    R(10,12,57,51,'brass',6) + R(15,16,46,43,'coal',4) +
    repeat(18,i=>poly(21+i%4*10,21+Math.floor(i/4)*8,5.5,6,'slate',i*11,ink,.8)) +
    R(78,17,144,41,'brass',13) + R(84,20,131,35,'teal',12) +
    repeat(5,i=>R(120+i*19,16,5,43,'gold',2)) +
    R(72,7,45,61,'red',6) + repeat(5,i=>L('M'+(78+i*8)+' 12v51','#ffc57e',1.2)) +
    R(85,17,15,41,'glass',4) + L('M85 37h15','brass',4) +
    C(147,37,11,'gold')+C(147,37,7,'iron') + C(195,37,16,'brass') +
    C(195,37,11,'coal') + E(224,37,6,16,'gold') +
    P('M232 9L244 37L232 66Z','red') + L('M233 24L240 37L233 51',gilt,2));
}

const steps = R(72,124,36,14,'stone',2)+L('M73 130H107M73 134H107','#5b413e',1.2);
function tower(dark) {
  const cladding = dark ? 'coal':'blue', trim = dark ? 'iron':'brass', light = dark ? '#da5849':'#ffe49f';
  return art(180,144,steps + R(12,11,158,115,cladding,9,ink,3) +
    repeat(4,i=>{
      const x=14+i*10, y=12+i*7, w=180-x*2, h=128-y*2;
      return R(x,y,w,h,trim,5,ink,2) + R(x+3,y+3,w-6,h-6,cladding,4) +
        repeat(2,j=>G(90,64,
          repeat(11-i,k=>R(6-w/2+k*(w-14)/(11-i),6-h/2,4,3,k%4===0?'#39404b':light,.5,ink,.5)) +
          repeat(6,k=>R(5-w/2,10-h/2+k*(h-17)/6,3,4,light,1,ink,.6)),j*180));
    }) +
    pair(90,69,repeat(2,i=>G(61,i?38:-40,
      poly(0,0,16,8,trim,22.5)+C(0,0,12,cladding)+poly(0,0,8,4,trim,45)+stud(0,0,3)))) +
    (dark ? poly(90,64,43,16,'iron',0,ink,2,23)+poly(90,64,30,8,'coal',22.5)+
      poly(90,64,23,8,'slate',0,ink,1.6,12)+poly(90,64,12,8,'wine',22.5)+star(90,64,7,'berry')
      : dial(90,64,32)) +
    R(75,115,30,11,trim,2) + repeat(5,i=>L('M'+(79+5.4*i)+' 118v5',ink,2)));
}

function palace(style) {
  const crystal = style==='crystal', gold = style==='gold';
  const tile = crystal?'glass':gold?'gold':'porcelain', trim = crystal?'steel':gold?'brass':'marble';
  function cupola(x,y,r) {
    return G(x,y,C(1,3,43,shade,'none') +
      poly(0,0,42,12,trim,15)+C(0,0,36,tile,ink,1.5)+
      wheel(12,i=>P('M0 -35L9 -32L0 0L-9 -32Z',i<5?'#16204433':'#fffad557','#6c5533a3',.9) +
        (crystal ? P('M0 -44L6 -28L0 -9L-6 -28Z','crystal','#423162',1.2) : stud(0,-38,1.8)),0,0) +
      C(0,0,15,crystal?'crystal':'gold',ink,1)+star(0,0,12,crystal?'pearl':gold?'emerald':'teal',6),0,r/43);
  }
  return art(180,144,steps+
    R(10,12,160,113,trim,7,ink,2.7)+R(14,16,152,105,tile,4)+
    pair(90,69,R(30,-43,36,86,'marble',4) + repeat(6,i=>R(39,-38+i*13,21,8,
      crystal?'crystal':gold?'teal':'glass',3,ink,1)) + R(42,-3,26,7,trim,1)) +
    repeat(2,i=>repeat(9,j=>R(45+j*10.4,i?108:19,7,10,'glass',3,ink,1))) +
    pair(90,69,cupola(62,-41,21)+cupola(62,40,22)) +
    cupola(90,66,46) + R(72,112,36,12,trim,2)+R(80,113,20,11,'walnut',3)+stud(90,118,2.4));
}

function leaves() {
  const random=dice(981);
  return art(120,120,G(60,60,
    C(1,4,44,'bark') + wheel(10,i=>G(0,-29,C(0,0,24,i%2?'terra':'berry',ink,1.5)),0,0)+
    repeat(72,i=>{
      const a=i*2.399, r=Math.sqrt(72-i)*5.2;
      const x=r*Math.cos(a),y=r*Math.sin(a);
      return G(x,y,
        P('M0 10L-3 6L-7 7L-6 2L-10 -1L-7 -4L-8 -9L-3 -7L0 -13L4 -7L9 -9L7 -3L11 0L6 3L6 8L2 6Z',
          ['straw','amber','terra','berry','red'][Math.floor(random()*5)],'#6a2524',1.3)+
        L('M0 10V-8M0 3L6 -3M0 0L-4 -5',gilt,.95),i*93,.6+random()*.4);
    })));
}

function monument() {
  return art(100,184,
    E(50,148,42,27,'slate')+E(50,146,34,21,'stone') +
    P('M39 106L38 64L46 58L54 66L62 54L61 106Z','steel',ink,3) +
    P('M50 104V65L56 70L59 64V104Z','#365674','none') +
    P('M46 51L35 58L25 8L47 21L57 47L51 56Z','steel',ink,3) +
    L('M29 15L44 31L50 51M43 69V99','#fffdeb',2.4) +
    R(41,104,18,51,'walnut',5) + repeat(5,i=>L('M42 '+(118+i*6)+'l16 -5','gold',3)) +
    P('M9 115L15 96L35 102L50 94L65 102L85 96L91 115L78 108L50 117L22 108Z','gold',ink,3) +
    poly(50,107,10,4,'glass') + C(50,155,12,'brass') + star(50,155,9,'blue'));
}

function solarGem() {
  return art(120,120,
    C(60,60,40,'light','#b55826',2)+
    wheel(12,i=>P(i%2?'M-8 -28L0 -47L8 -28Z':'M-7 -29L0 -56L7 -29Z','gold','#784426',1.4)+
      P('M0 -44L4 -31H0Z','#fff2c4','none'),60,60) +
    P('M60 17L85 54L60 103L35 54Z','amber',ink,2.4) +
    P('M60 17L66 59L35 54Z','#fff4ba','none')+
    P('M60 103L66 59L85 54Z','#aa4319','none')+
    L('M60 20L66 59L60 99M37 54L66 59L83 54','#fffece',2)+star(54,48,9,'pearl'));
}

function gate() {
  return art(180,90,
    pair(90,45,R(46,-27,14,62,'red',4) + C(53,19,12,'coal') + C(53,19,8,'red') +
      E(35,12,8,14,'light') + L('M28 6h14M28 16h14M35 26v6',ink,1.6)) +
    R(17,34,146,10,'red',2) + P('M10 15Q90 26 170 15L164 28Q90 39 16 28Z','red') +
    P('M5 5Q90 20 175 5L171 16Q90 30 9 16Z','coal') + L('M12 14Q90 27 168 14',gilt,2) +
    R(81,19,18,27,'brass',2)+R(84,22,12,21,'coal',1)+star(90,33,6));
}

function parasol() {
  return art(100,100,wheel(10,i=>P('M0 0L-13 -40Q0 -51 13 -40Z',i%2?'paper':'red',ink,1.5)+
    P('M0 0V-45L13 -40Z','#340e2844','none'),50,50)+stud(50,50,5));
}

function islet() {
  return art(170,130,
    E(85,65,81,61,'wine','#350d24',3)+E(85,65,75,54,'wine','#bd3544',1.5)+
    repeat(13,i=>G(85,65,L('M-12 -45Q-5 -48 4 -46M7 -45L10 -44','#ff89815e',1.8),i*83,.4+i*.06)) +
    repeat(7,i=>E(42+(i*19)%89,33+(i*17)%64,4+i%3,1.9,'none','#fec2a37d',1.3)));
}

// Keep the catalogue metadata together with the drawing it describes.
export const steamArt = [
  ['brass-plane','Brass aeroplane',10,8,'flight wings propeller airfield biplane',plane],
  ['locomotive','Steam locomotive',10,3,'railroad station train railway',engine],
  ['station-clock','Station clock',3,3,'time dial brass watch',()=>art(100,100,dial(50,50,45))],
  ['roof-clock','Clock tower',15,12,'roof tower city steampunk skyline',()=>tower(false)],
  ['roof-darksteel','Darksteel tower',15,12,'roof spire iron fortress',()=>tower(true)],
  ['roof-crystal','Crystal citadel',25,20,'roof palace castle ice',()=>palace('crystal')],
  ['roof-gold','Gilded palace',25,20,'roof royal gold dome',()=>palace('gold')],
  ['roof-white','White clay cupolas',15,12,'roof domes marble temple',()=>palace('white')],
  ['copper-beech','Copper beech',4,4,'tree autumn leaves orange',leaves],
  ['broken-monument','Broken sword monument',5,9.2,'statue plinth ruins',monument],
  ['sun-crystal','Floating sun crystal',4,4,'gold solar gem magic',solarGem],
  ['lantern-gate','Paper lantern gate',8,4,'vermilion shrine torii arch',gate],
  ['parasol','Striped parasol',3,3,'beach umbrella shade',parasol],
  ['red-basin','Blood pool',17,13,'red water reservoir basin',islet,'rug'],
];
