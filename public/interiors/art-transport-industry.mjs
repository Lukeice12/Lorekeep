import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, planks, flame } from './prop-ink.mjs';
import { at, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { mirror, orbit, band, studs, framed, cog, crest, kit } from './art-depths-ink.mjs';
import { weapon } from './art-field-relics.mjs';
import { tool } from './art-field-farm.mjs';
import { cargo, fitting } from './art-transport-harbour.mjs';
import { engine } from './art-depths-works.mjs';
const both=body=>body+G(0,0,body,0,1,-1);
const pipes=d=>L(d,ink,18.5)+L(d,'#795133',15.8)+L(d,'#cd9051',11)+L(d,'#fee4a4',3.65);
const flange=R(-4,-13,8,26,'iron',1,ink,1.27)+stud(0,-9,1.84)+stud(0,9,1.84);
const segment=R(-49.3,-9,98.6,18,'brass',0,'none')+L('M-49 -9H49M-49 9H49',ink,1.35)+
  mirror(G(41,0,flange));
const valve=C(0,0,18,'iron',ink,1.43)+wheel(4,()=>R(-1.88,-22,3.76,23,'red',1,ink,.88),0,0,25)+
  band(20,'red',4.4)+studs(20,4,1.64,25)+stud(0,0,5.1);

function gauge() {
  return C(0,0,16,'iron',ink,1.23)+C(0,0,13,'paper',ink,1.19)+
    L('M5 -10L9 -7L11 -3','#a73229',2.45)+
    repeat(9,i=>G(0,0,L('M0 -12V-9',ink,.94),-117+i*29))+
    L('M-2 2L8 -7','#87292a',1.72)+stud(0,0,2.1);
}

export function pipe(kind) {
  const corner=pipes('M-49.3 0H-20Q0 0 0 20V49.3')+G(-41,0,flange)+G(0,41,flange,90);
  const routes={
    straight:()=>segment+mirror(G(20,0,R(-2,-11,4,22,'brass',1,ink,1.05))),
    elbow:()=>corner,
    tee:()=>pipes('M0 0V49.3')+G(0,41,flange,90)+segment+G(0,11,flange,90),
    cross:()=>G(0,0,segment,90)+segment+C(0,0,16,'brass',ink,1.32)+band(12,'iron',2.4)+studs(12,6,1.32),
    pair:()=>both(G(0,17,segment))+R(-7,-28,14,56,'iron',2)+nails(-3,-23,6,46,1.62),
    broken:()=>mirror(G(-41,0,flange)+P('M-49 -9H-10L-6 -5L-13 0L-3 5L-12 9H-49Z','brass',ink,1.22))+
      G(1,11,solid('M0 0Q-10 14 0 15Q10 14 0 0Z','#468aa4')+L('M-2 10L0 6',white,1.1)),
    end:()=>R(-49,-9,48,18,'brass',0,ink,1.14)+G(-41,0,flange)+
      C(0,0,23,'iron',ink,1.44)+studs(18,9)+C(0,0,14,'coal',ink,1.12)+L('M-8 -5L-2 -10','#86949c',1.54),
    meter:()=>segment+G(0,0,gauge(),0,1.28),
    valve:()=>segment+valve,
    wheel:()=>G(0,0,valve,0,1.87),
  };
  return '<g stroke-linecap="butt">'+routes[kind]()+'</g>';
}

function cylinder(fill='iron') {
  return R(-19,-38,38,76,fill,17,ink,1.41)+
    both(R(-20,17,40,6,'brass',1,ink,1.22)+stud(-14,20,1.44)+stud(14,20,1.44))+
    band(12,'iron',2.5)+C(0,0,10,'brass',ink,1.21)+studs(9,6,1.31);
}
function belt(load) {
  return framed(-46,-25,92,50,'coal','iron',3)+
    repeat(12,i=>R(-42+i*7,-20,6.8,40,'steel',2,ink,.89))+
    both(R(-45,18,90,5,'iron',1,ink,.86)+repeat(10,i=>stud(-40+i*9,20,1.35)))+
    (load?placement([[-23,0,.42],[14,2,.4]],i=>cargo(i?'crate':'iron')):'');
}

function boiler(type) {
  return mirror(G(22,0,cylinder(type==='refinery'?'iron':'walnut')))+
    G(0,-24,R(-31,-5,62,10,'brass',3)+mirror(G(23,0,flange,0,.74)))+
    G(0,23,R(-27,-5,54,10,'brass',3)+mirror(G(21,0,flange,0,.74)))+
    (type==='refinery'?G(-21,0,valve,0,.65)+G(21,0,gauge(),0,.9):
      C(0,0,19,'iron',ink,1.66)+C(0,0,15,'fire',ink,1.21)+
      repeat(5,i=>R(-12+i*5,-13,3,26,'coal',1,ink,.76))+G(21,-22,gauge(),0,.83));
}

export function works(kind) {
  const base=framed(-42,-39,84,78,'iron','coal',5);
  switch(kind) {
    case 'boiler':case 'refinery':return boiler(kind);
    case 'tank':return G(0,0,cylinder('teal'),90,1.44,1.12)+G(0,0,gauge(),0,.79);
    case 'fuel':return framed(-43,-30,86,60,'bark','iron',4)+placement([[-24,-10,.41],[5,-9,.45],[26,5,.36],[-11,13,.4]],()=>cargo('barrel'));
    case 'stack':return C(0,0,44,'iron',ink,1.66)+band(38,'terra',6)+studs(39,12,1.8)+
      band(30,'steel',4)+C(0,0,26,'coal',ink,1.73)+C(0,0,22,'none','#100a19',2.4)+L('M-19 -5Q-16 -17 0 -19','#677685',1.45);
    case 'pump':return base+G(0,-16,segment,0,.85,1)+G(0,16,segment,0,.85,1)+
      mirror(R(11,-25,15,51,'iron',2)+G(19,1,valve,0,.62));
    case 'hydraulic':return base+repeat(3,i=>G(-25+i*25,0,
      R(-6,-43,12,77,'steel',3)+R(-10,-39,20,9,'iron',1)+R(-9,-12+i*6,18,40-i*6,'brass',1)+
      R(-11,21,22,12,'iron',2)+stud(0,27,3)))+R(-37,-31,74,7,'red',2);
    case 'lift':return base+mirror(G(32,0,segment,90,.91,.74))+
      framed(-27,-26,54,52,'slate','brass',4)+L('M-13 5L0 -9L13 5M-13 14L0 0L13 14',white,3.1);
    case 'press':return base+mirror(R(28,-33,8,66,'steel',2))+R(-38,-26,76,18,'iron',2)+
      R(-25,-14,50,12,'brass',1)+R(-37,18,74,13,'coal',2)+G(0,11,crest(kit('dwarven'),11))+
      nails(-32,-20,64,43,2.8);
    case 'gears':return engine(kit('factory'),'gears')+G(24,-14,cog(8,7,'iron'));
    case 'lathe':return base+R(-37,-18,74,36,'coal',2)+R(-35,-5,70,10,'steel',3)+
      R(-27,-15,11,30,'brass',2)+R(18,-12,9,24,'iron',2)+R(-11,-9,19,18,'oak',2)+G(11,23,cog(12,9,'brass'));
    case 'fan':return base+C(0,0,35,'coal',ink,1.53)+
      wheel(6,()=>P('M-4 0Q-23 -18 -3 -31Q7 -34 11 -22Q-3 -17 6 0Z','steel',ink,1.15),0,0)+
      band(31,'iron',3)+band(18,'iron',2.25)+stud(0,0,6.35);
    case 'saw':return G(0,0,belt(false),90,.91,1.3)+
      wheel(14,()=>P('M-7 -26L-13 -37L7 -28Z','steel',ink,.96),0,0)+
      C(0,0,27,'steel',ink,1.47)+C(0,0,21,'iron',ink,1.14)+band(16,'brass',2)+cog(10,9,'iron');
    case 'conveyor':case 'loaded':return belt(kind==='loaded');
    case 'drill':return framed(-43,-30,57,60,'iron','coal',4)+G(-16,0,cog(22,12,'brass'))+
      P('M4 -16L46 0L4 16Z','steel',ink,1.61)+repeat(5,i=>G(10+i*6,0,L('M-2 -10L2 10',ink,2.26),28,1,.97-i*.17));
    case 'dynamo':return base+both(G(0,15,R(-33,-9,66,18,'coal',2)+
      repeat(11,i=>R(-31+i*5.8,-11,5,22,'brass',2,ink,.93))))+
      C(0,0,14,'luxice',ink,1.52)+P('M5 -12L-7 1H-1L-5 11L7 -3H2Z','gold',ink,1);
    case 'coil':return band(33,'brass',7)+studs(33,12,1.92)+repeat(5,i=>band(5+i*4.9,'steel',2.55))+
      C(0,0,10,'luxviolet',ink,1.28)+L('M-34 -21L-18 -14L-22 -8L-5 -3M7 2L16 9L14 17L31 23','#e4e6ff',1.85);
    case 'crucible':return C(0,0,39,'coal',ink,1.63)+band(35,'iron',4.2)+studs(35,12)+
      C(0,0,28,'fire',ink,1.43)+G(0,-1,flame(0,0,1.54))+mirror(R(33,-7,11,14,'iron',1.25));
    case 'mould':return base+R(-34,-29,68,58,'bark',2)+repeat(3,i=>R(-29+21*i,-25,17,49,'fire',3,ink,1.39)+
      L('M'+(-26+21*i)+' -20v32','#fff0ad',1.5));
    case 'guns':return G(0,0,belt(false),0,1,1.45)+placement([[-23,0,.62],[0,0,.62],[23,0,.62]],()=>fitting('cannon'));
    case 'weapons':return framed(-38,-33,76,66,'walnut','iron',4)+
      repeat(5,i=>G(-29+i*14.5,0,weapon(i%2?'spear':'sword'),i%2?-15:-27,.79))+
      R(-35,-6,70,9,'leather',2)+nails(-31,-4,62,4,1.21);
    case 'forge':return framed(-42,-34,84,68,'bark','oak',3)+G(-16,-4,tool('hammer'),-62,.71)+
      G(16,6,weapon('sword'),-3,.77)+G(-17,15,weapon('helmet'),0,.39);
    case 'ammunition':return framed(-42,-33,84,66,'walnut','iron',4)+
      G(-17,0,fitting('ballast'),0,.59)+G(19,0,cargo('iron'),0,.47);
    case 'panel':return base+G(-18,-16,gauge(),0,.98)+G(17,-15,gauge(),-25,.84)+
      repeat(5,i=>G(-28+i*14,18,R(-5,-10,10,20,'coal',2,ink,1.1)+C(0,i%2?4:-4,4.1,i%2?'red':'luxjade',ink,.94)));
    case 'battery':return base+repeat(4,i=>G(-28+i*18.6,0,
      R(-8,-26,16,52,'coal',3)+R(-6,-19,12,38,'luxjade',2,ink,.83)+
      both(R(-8,17,16,8,'brass',1,ink,1.05)+stud(0,22,1.6))))+
      R(-36,-4,72,8,'steel',1)+G(0,0,cog(12,8,'brass'));
  }
}
