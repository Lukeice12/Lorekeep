import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, planks, book, roll } from './prop-ink.mjs';
import { at, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { mirror, band, studs, framed, cog, crest, kit } from './art-depths-ink.mjs';
import { bundle } from './art-field-camp.mjs';
import { tool } from './art-field-farm.mjs';
const both=body=>body+G(0,0,body,0,1,-1);
const rope=d=>L(d,'#492d22',3.65)+L(d,'#d7ad6e',1.97);
const post=(x,y)=>G(x,y,C(0,0,7,'bark',ink,1.3)+C(0,0,5,'oak',ink,1)+C(-.4,.4,3,'none','#703619',.83)+
  L('M-3 -2L-2 -3L1 -3',white,.9));
const straps=mirror(R(18,-36,8,72,'iron',1,ink,1.22)+nails(20,-32,4,64,1.4));

export function cargo(type) {
  if(type==='barrel')return C(0,0,39,'bark',ink,2.1)+C(0,0,35,'oak',ink,1.4)+
    band(31,'iron',4)+studs(31,10,1.4)+R(-18,-16,36,32,'oak',3,ink,.96)+
    L('M-24 -12H24M-27 1H27M-21 14H21','#552b1d',1.12)+C(12,-5,4,'bark',ink,1.06);
  if(type==='fish')return R(-38,-31,76,62,'oak',3)+R(-33,-26,66,52,'bark',1)+
    repeat(4,i=>G(0,i*12-18,P('M-26 0Q-16 -9 14 -2L26 -7L23 0L26 7L14 3Q-16 9 -26 0Z',
      i%2?'steel':'teal',ink,1.12)+C(-19,-1,1.23,ink,'none')+L('M-12 -4Q-9 0 -12 4',ink,1.08),i*3-5,i%2?1:-1,1));
  if(type==='cloth')return R(-37,-31,74,62,'bark',4)+repeat(4,i=>G(0,-24+i*16,
    R(-35,-8,70,16,['teal','red','violet','silk'][i],4,ink,1.32)+E(-33,0,4,7,'linen',ink,1.12)+
    E(-33,0,1.7,3.8,'bark','none')+L('M-26 -4H29','#fff0d376',1.05)))+
    mirror(R(17,-34,6,68,'leather',2));
  if(type==='net')return G(0,0,bundle('sacks'),0,.96)+
    repeat(5,i=>G(-28+i*14,0,L('M-7 -29L6 27M7 -29L-7 27','#dfba7d',1.43)))+
    rope('M-34 -26Q-1 -37 36 -26L32 27L-34 28Z');
  if(type==='ore')return framed(-39,-31,78,62,'coal','oak',3)+repeat(20,i=>
    poly(-26+i%5*13,-18+Math.floor(i/5)*12,7.3,6,i%4?'slate':'gold',i*33,ink,1.01));
  if(type==='spice')return repeat(3,i=>G(...at(i*120,21),C(0,0,21,'linen',ink,1.44)+C(0,0,17,['terra','amber','moss'][i],ink,1.22)+
    repeat(12,j=>G(...at(j*131,3+j*.97),L('M-1 0L2 1','#ffefaf99',1.26),j*61))));
  const c=framed(-37,-35,74,70,'walnut','bark',2)+planks(-32,-31,64,62,7,type==='box'?'pine':'oak');
  if(type==='iron')return c+straps+R(-37,-6,74,12,'iron',2)+nails(-28,-3,56,6,1.76)+
    G(0,0,crest(kit('dwarven'),13));
  if(type==='roped')return c+rope('M-28 -29L31 28M31 -29L-28 28M-34 -23L35 25M-35 22L33 -24')+post(0,1);
  if(type==='marked')return c+R(-21,-14,42,28,'paper',1)+G(0,0,crest(kit('sunken'),12))+nails(-16,-11,32,22);
  return c+(type==='crate'?mirror(G(0,0,R(-4,-43,8,86,'oak',1,ink,1.16),43))+
    nails(-25,-26,50,52,1.83):R(-5,-36,10,72,'walnut',1)+R(-37,-5,74,10,'walnut',1))+
    stud(0,0,3.2);
}

export function pier(type) {
  const panel=R(-71,-23,142,46,'bark',2)+repeat(15,i=>G(-65+i*9.3,0,
    R(-4.6,-21,9.3,42,i%4?'oak':'walnut',1,ink,1.02)+
    L('M-2 -18V12M1 -8V16','#613422a1',.84)+stud(0,-15,1.21)+stud(0,15,1.21)));
  if(type==='corner'||type==='tee')return G(0,0,
    G(0,-23,panel,0,.61,.8)+G(type==='tee'?0:-23,10,panel,90,.5,.77)+
    mirror(post(38,-37)+post(38,-9))+post(type==='tee'?-14:-37,39)+post(type==='tee'?14:-9,39));
  return panel+mirror(post(64,-18)+post(64,18))+
    (type==='wharf'?placement([[-40,0,.47],[-6,-2,.42],[23,1,.44],[45,3,.32]],i=>
      cargo(['crate','iron','barrel','net'][i])):type==='rope'?
      both(rope('M-64 -19Q-30 -6 0 -20Q30 -7 64 -19')+post(0,-20)):mirror(post(20,-20)+post(20,20)));
}

function wheelAt(r,hue='oak') {
  return G(0,0,wheel(8,()=>R(-2.2,-37,4.4,39,hue,2,ink,.95)+C(0,-38,3.4,'walnut',ink,.84),0,0)+
    band(26,hue,6)+band(22,'brass',1.18)+studs(26,8,1.74)+C(0,0,10,'walnut',ink,1.33)+stud(0,0,5.25),0,r/42);
}

export function fitting(type) {
  if(type==='wheel')return wheelAt(45);
  if(type==='anchor')return G(0,0,crest(kit('sunken'),43),19);
  if(type==='mast')return band(28,'iron',5)+studs(28,12,2)+wheel(4,()=>R(-5,-43,10,29,'walnut',1.7)+stud(0,-37,2),0,0,45)+
    C(0,0,20,'oak',ink,1.57)+C(0,0,15,'none','#8c4728',1.25)+C(0,0,11,'none','#8c4728',1.25)+
    L('M2 -17L1 -5L-4 -1M-12 8L-5 4','#6d3021',1.47);
  if(type==='ballast')return repeat(6,i=>G(...at(i*60,25),C(0,0,12.76,'coal',ink,1.26)+
    L('M-8 -3Q-8 -8 -2 -9','#acbfc8',2.14)))+C(0,0,14,'iron',ink,1.66);
  if(type==='coil')return G(0,0,repeat(6,i=>band(5+i*5,'straw',3.61))+
    rope('M-1 -3C-18 -9 20 -35 29 -15S34 21 24 24Q7 39 21 41Q35 41 36 28'),0,1.04);
  if(type==='capstan')return wheel(6,()=>R(-3.2,-43,6.4,44,'oak',2,ink,1.25)+stud(0,-36,1.8),0,0)+
    C(0,0,27,'bark',ink,1.6)+band(22,'brass',5)+studs(22,9,1.72)+cog(15,9,'iron');
  if(type==='bollard')return framed(-35,-26,70,52,'iron','slate',6)+
    mirror(G(17,0,C(0,0,14,'coal',ink,1.34)+C(0,-2,10.7,'iron',ink,1.12)))+
    rope('M-34 25Q-10 14 29 -11C42 -18 25 -31 5 -11S-17 19 -28 10C-43 -4 -28 -23 -12 -15L34 24');
  if(type==='hatch'||type==='hold')return framed(-40,-39,80,78,'bark','oak',4)+R(-31,-31,62,62,'coal',1)+
    (type==='hatch'?repeat(7,i=>G(-27+i*9,0,R(-2,-30,4,60,'iron',1,ink,.74)))+
      repeat(5,i=>R(-31,-24+i*12,62,3,'iron',1,ink,.65)):G(0,0,planks(-27,-27,54,54,6,'walnut')))+
    R(-8,23,16,8,'brass',1)+C(0,26,4,'iron',ink,1.04);
  if(type==='crane')return G(0,0,R(-12,-38,24,71,'walnut',2)+
    R(-8,-43,16,84,'iron',2)+R(-3,-39,6,74,'brass',1)+
    G(0,17,cog(22,11))+G(0,-34,cog(10,8,'iron'))+rope('M-8 -35L-16 16M8 -35L18 17')+
    G(0,-34,E(0,1,5,7,'coal',ink,1.14)),47);
  if(type==='net')return framed(-35,-36,70,72,'teal','bark',5)+
    repeat(7,i=>G(-25+i*8.4,0,L('M-5 -29L4 29M5 -29L-4 29','#f2d89b',1.23)))+
    repeat(7,i=>G(0,-26+i*8.4,L('M-28 0H28','#c18a51',1.22)));
  return G(0,0,R(-26,-13,52,26,'oak',2)+mirror(R(18,-22,9,44,'bark',2)+stud(22,0,4.2))+
    R(-13,-30,26,60,'iron',7)+R(-10,-39,20,45,'coal',3)+R(-12,-39,24,7,'iron',2)+
    R(-11,-24,22,6,'brass',1)+C(0,13,12,'iron',ink,1.61)+stud(0,23,5),10);
}

export function deck(type) {
  const hull=R(-73,-32,146,64,'bark',3)+planks(-71,-30,142,60,8,'oak')+
    both(R(-73,-30,146,5,'walnut',1)+repeat(8,i=>stud(-68+i*19,-28,1.14)));
  const quarters=mirror(R(35,-25,4,50,'bark',1)+G(54,0,R(-13,-22,26,44,'blue',3)+R(-12,-20,24,12,'linen',3)));
  if(type==='quarters')return hull+quarters+G(0,0,book(0,0,.6,-15))+G(0,14,roll(0,0,.73,16));
  if(type==='gun')return hull+placement([[-48,1,.55],[-17,-2,.55],[17,0,.55],[48,-1,.55]],()=>fitting('cannon'));
  if(type==='cargo')return hull+placement([[-47,0,.58],[-4,-3,.55],[36,-11,.38],[47,11,.36]],i=>cargo(['crate','roped','barrel','box'][i]));
  if(type==='bow')return P('M-68 -28Q27 -39 72 0Q30 38 -68 28Z','walnut',ink,1.66)+
    P('M-65 -24Q22 -34 64 0Q19 33 -65 24Z','oak',ink,1.33)+
    L('M-63 -15H30M-63 -8H47M-63 0H58M-63 8H47M-63 15H30','#734128',1.01)+
    G(-21,0,fitting('capstan'),0,.54)+G(36,0,crest(kit('sunken'),11));
  if(type==='stern')return hull+G(20,0,wheelAt(21))+mirror(G(54,0,fitting('hatch'),0,.37));
  return hull;
}

export function vessel(kind) {
  const small=['skiff','dinghy','longboat','canoe'].includes(kind), steamer=kind==='steam', barge=kind==='barge';
  const sea='M-81 -9Q-88 -30 -54 -29L11 -31Q54 -30 85 0Q54 30 11 31L-54 29Q-88 30 -81 9Z';
  const hull=barge?R(-82,-28,164,56,'bark',6)+planks(-76,-23,152,46,8,'oak'):
    P(sea,'bark',ink,2.2)+G(0,0,P(sea,small?'oak':'walnut','#d69f59',1.95),0,.94,.88)+
    both(L('M-71 -13Q-68 -26 -44 -23H18Q48 -23 69 -5','#e8bf7c',1.28)+
      L('M-72 -7H59M-68 -14H43M-56 -19H27','#6b3424',1.01));
  const oars=both(repeat(6,i=>G(-52+i*19,-11,R(-1,-30,2,26,'oak',1,ink,.87)+
    P('M-2 -35L2 -35L3 -26L0 -23L-3 -27Z','pine',ink,.86),15)));
  const seats=repeat(kind==='canoe'?2:4,i=>G(-47+i*(kind==='canoe'?73:29),0,
    R(-4,-21,8,42,'oak',1,ink,1.2)+nails(-2,-17,4,34,1.14)));
  const full=(x,y,colour,angle=0)=>G(x,y, P('M-19 -34Q6 -29 14 -37Q28 0 14 37Q0 31 -19 34Q-9 0 -19 -34Z',
    colour,ink,1.32)+solid('M-17 -32Q-4 -25 6 -29Q16 0 6 29L-17 32Q-7 0 -17 -32Z','#fff7cc49')+
    L('M-7 -29Q3 0 -7 28M4 -30Q15 0 4 30','#5b353699',1.06)+R(-18,-38,4,76,'oak',1,ink,.84)+
    G(-15,0,fitting('mast'),0,.22),angle);
  const canopy=R(-68,-18,36,36,'teal',4,ink,1.36)+R(-64,-14,28,28,'bark',2,ink,1)+G(-50,0,wheelAt(12));
  if(small)return (kind==='longboat'?oars:'')+hull+seats+(kind==='skiff'?G(-4,0,R(-1,-35,3,68,'oak',1)+R(-4,25,9,16,'pine',1),42):
    kind==='dinghy'?G(49,0,fitting('coil'),0,.31):kind==='canoe'?G(-12,0,bundle('pack'),0,.4):'');
  if(steamer)return both(G(-14,28,wheelAt(17,'terra')))+hull+canopy+R(-23,-19,69,38,'iron',6)+
    placement([[-6,0,.43],[23,0,.43]],()=>fitting('mast'))+G(57,0,fitting('capstan'),0,.31);
  if(kind==='cargo'||barge)return hull+(barge?'':canopy)+
    placement(barge?[[-57,-1,.58],[-18,1,.57],[29,-3,.47],[53,11,.32]]:[[-14,0,.48],[18,-3,.45],[47,0,.35]],
      i=>cargo(['roped','barrel','crate','net'][i]));
  if(kind==='galley')return oars+hull+canopy+full(8,0,'red')+G(0,0,crest(kit('castle'),12));
  if(kind==='fishing')return hull+canopy+G(1,0,fitting('net'),0,.54)+G(42,0,cargo('fish'),0,.42);
  if(kind==='sloop')return hull+canopy+G(23,0,full(0,0,'linen',-9))+P('M37 -14L72 0L35 20Z','linen',ink,1.08);
  const pirate=kind==='pirate';
  return hull+canopy+full(-25,0,pirate?'coal':'linen',-5)+full(13,0,pirate?'coal':'linen',3)+
    full(50,0,pirate?'red':'linen',7)+G(10,0,crest(kit(pirate?'necromancer':'castle'),12));
}
