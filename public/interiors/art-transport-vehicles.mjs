import { C, E, G, L, P, R, repeat, wheel, poly, star, stud, nails, planks, leaves, blossom } from './prop-ink.mjs';
import { at, solid, placement, randomFor, glint, ink, white, shadow } from './art-wild-ink.mjs';
import { mirror, band, studs, framed, cog, crest, kit, wing } from './art-depths-ink.mjs';
import { bundle } from './art-field-camp.mjs';
import { straw } from './art-field-farm.mjs';
import { cargo, fitting } from './art-transport-harbour.mjs';
const both=body=>body+G(0,0,body,0,1,-1);

const wheelset=(x,y,r=1,iron=false)=>G(x,y,
  R(-18,-5,36,10,'bark',3,ink,1.67)+R(-16,-4,32,8,iron?'iron':'oak',2,ink,.98)+
  R(-6,-5,12,10,iron?'steel':'iron',2,ink,.87)+stud(0,0,2.38)+
  L('M-14 -2H-8M8 -2H14',white,.98),0,r);
function frame(steel=false) {
  return both(wheelset(-53,32,1,steel)+wheelset(21,32,.81,steel))+
    R(-60,-32,9,64,'iron',1)+R(17,-32,8,64,'iron',1)+
    framed(-65,-25,100,50,'bark',steel?'iron':'walnut',4)+planks(-59,-19,88,38,5,'oak')+
    both(R(25,11,45,5,'oak',1,ink,1.2)+R(46,8,4,11,'leather',1,ink,.9))+R(63,-18,6,36,'walnut',1);
}

function coachwork(style) {
  const ornate=style==='royal'||style==='hearse';
  const fill=({royal:'blue',hearse:'coal',stage:'red',taxi:'jade',carriage:'walnut'})[style];
  const metal=style==='hearse'?'steel':'brass';
  const panel=framed(-48,-24,67,48,fill,metal,8)+R(-41,-18,53,36,fill,8,ink,1.27)+
    both(R(-37,18,45,6,'glass',2,ink,1.05)+R(-18,17,4,9,metal,1,ink,.91))+
    both(C(27,22,5,'light',ink,1.19)+glint(26,21,.58))+
    R(21,-17,13,34,'leather',2,ink,1.3)+L('M29 -13V13',white,1.05);
  const mark=style==='hearse'?'necromancer':style==='royal'?'celestial':style==='taxi'?'elven':'castle';
  return panel+G(-14,0,crest(kit(mark),15))+
    (ornate?both(G(-14,14,mirror(P('M0 0L8 -3L19 -7L12 0L4 -1Z',metal,ink,.84)))):'')+
    (style==='stage'||style==='taxi'?G(-57,0,bundle('pack'),90,.42,.29):R(-63,-19,12,38,metal,2)+nails(-60,-15,6,30,1.51));
}

function siege(type) {
  const metal=type==='tank'?'iron':'walnut';
  if(type==='tank')return both(R(-69,23,138,16,'coal',6)+
    repeat(14,i=>R(-66+i*9.5,24,9,14,'iron',2,ink,1.15)))+
    framed(-65,-26,133,52,'moss','iron',8)+repeat(4,i=>R(-58,-17+i*9,25,5,'coal',1,ink,.85))+
    R(0,-6,72,12,'iron',2)+R(57,-8,14,16,'steel',2)+
    C(0,0,24,'iron',ink,1.75)+band(20,'brass',3)+studs(20,9)+crest(kit('dwarven'),15);
  const chassis=both(mirror(wheelset(33,28,.89)))+framed(-45,-21,90,42,'oak','walnut',4)+
    R(-40,-7,84,14,'bark',2);
  if(type==='ballista')return chassis+both(P('M-3 0L7 -17L26 -29L6 -34L-28 -36L-7 -29L-9 -18Z','walnut',ink,1.42)+
    L('M-26 -34L-51 0','#e3c991',1.8))+
    R(-57,-2,121,4,'oak',1,ink,1.27)+P('M50 -7L74 0L50 7L55 0Z','steel',ink,1.39)+G(-36,0,cog(8,8,'iron'));
  if(type==='catapult')return chassis+G(-21,0,R(-36,-6,103,12,'walnut',1)+R(-10,-19,10,38,'iron',1)+
    C(-28,0,17,'bark',ink,1.5)+poly(-28,0,13,9,'slate',13,ink,1)+G(49,0,cog(13,9,'brass')),-15);
  if(type==='ram')return chassis+R(-64,-14,112,28,'walnut',8)+
    L('M-53 -9L32 -7M-46 6L23 4','#e7b46b',1.37)+
    mirror(R(27,-16,10,32,'iron',1)+nails(30,-12,4,24,1.3))+
    P('M40 -14L55 -18L72 0L56 17L40 14Z','iron',ink,1.57)+G(54,0,crest(kit('orc'),12),90);
  return chassis+G(2,0,fitting('cannon'),90,1.03,1.58);
}

export function road(style) {
  if(['tank','ballista','catapult','ram','gun'].includes(style))return siege(style);
  if(style==='steam'||style==='motor') return both(mirror(wheelset(39,28,.83,true)))+
    R(-55,-24,116,48,'iron',9)+framed(-51,-20,63,40,style==='motor'?'red':'teal','brass',5)+
    R(-45,-14,47,28,'coal',3)+repeat(2,i=>R(-41+i*24,-12,14,24,'leather',4))+
    R(7,-18,6,36,'glass',2)+R(17,-17,37,34,'iron',4)+
    (style==='steam'?G(36,0,cog(14,11,'brass')):repeat(5,i=>R(22+i*6,-13,3,26,'coal',1,ink,.85)))+
    both(C(59,15,5.1,'light',ink,1.36)+glint(60,14,.67));
  if(['royal','hearse','stage','taxi','carriage'].includes(style))return frame()+coachwork(style);
  const deck=frame(style==='prison');
  if(style==='open')return deck;
  if(style==='covered')return deck+R(-66,-24,93,48,'linen',8)+
    repeat(6,i=>G(-58+i*15,0,P('M-2 -23Q3 0 -2 23H2Q7 0 2 -23Z','leather',ink,.94)+
    L('M0 -21Q5 0 0 20','#fff3c1',.84)));
  if(style==='prison')return deck+R(-62,-21,89,42,'coal',3)+repeat(11,i=>R(-60+i*8,-23,5,46,'iron',1,ink,.99))+
    both(R(-62,11,90,5,'iron',1))+G(-17,0,C(0,0,13,'iron',ink,1.19)+crest(kit('prison'),11));
  if(style==='market')return deck+repeat(7,i=>R(-62+i*13,-26,13,52,i%2?'linen':'red',2,ink,.91))+
    R(-63,-2,91,4,'walnut',1,ink,.96)+G(-16,0,C(0,0,12,'brass',ink,1.14)+star(0,0,9,'red',6));
  if(style==='hay')return deck+G(-27,-2,straw('bales'),-6,.67,.55)+G(9,1,straw('bale'),90,.45);
  if(style==='supply')return deck+G(-39,0,bundle('supplies'),0,.58)+G(5,1,cargo('net'),0,.46);
  const load=style==='ale'?['barrel','barrel','barrel']:style==='arms'?['iron','ballast','iron']:['box','crate','roped'];
  return deck+placement([[-46,1,.37],[-15,-1,.38],[13,1,.35]],i=>load[i]==='ballast'?fitting('ballast'):cargo(load[i]));
}

const propeller=G(0,0,mirror(P('M0 -2Q14 -9 24 -3Q20 4 0 2Z','walnut',ink,1.14))+
  C(0,0,5,'iron',ink,1.14)+stud(0,0,2.9),90);
export function plane(type) {
  const twin=type==='twin'||type==='bomber', mono=type==='racer'||type==='scout', sky=type==='glider';
  const fill=type==='bomber'?'moss':type==='scout'?'teal':sky?'linen':type==='racer'?'blue':'red';
  const engine=R(-18,-8,36,16,'iron',6)+R(5,-9,10,18,'brass',2)+G(19,0,propeller,0,.68);
  const wing= P(mono||sky?'M-15 -4L-38 -77Q-27 -84 -17 -78L36 -5Z':
    'M-16 -5L-9 -69L-4 -76L15 -77L21 -70L24 -4Z',fill,ink,1.67)+
    (mono||sky?L('M-26 -71L3 -15M-31 -66L-22 -62L-27 -55M-21 -48L-13 -50M-17 -38L-8 -41','#efd39c',1.24):
      repeat(6,i=>L('M-9 '+(-65+i*10)+'h27','#ffefc86c',1.32)))+
    (sky?'':G(mono?-19:5,-54,C(0,0,8,'linen',ink,1.1)+C(0,0,5,'blue',ink,.82)+C(0,0,2.3,'red','none')));
  return both(G(8,0,wing)+
    P('M-68 -2L-69 -27L-62 -31L-40 -5Z',fill,ink,1.85)+L('M-64 -21L-52 -8',white,1.55))+
    (twin?both(G(18,-29,engine)):'')+
    P('M-75 0L-63 -6L10 -14L49 -10L65 0L49 10L10 14L-63 6Z','brass',ink,1.74)+
    P('M-70 0L-60 -3L-29 -2L-12 0L-30 3L-60 3Z',fill,ink,1.04)+
    E(6,0,20,10,'coal',ink,1.23)+E(11,0,10,8,'glass',ink,1.15)+R(-5,-6,5,12,'leather',2,ink,.95)+
    (type==='biplane'?both(G(6,0,R(-7,-61,18,45,'terra',2,ink,1.25)+
      repeat(4,i=>L('M-5 '+(-58+i*12)+'h14',white,.93)))):'')+
    (twin||sky?'':G(61,0,propeller))+G(42,0,crest(kit(type==='bomber'?'orc':'castle'),8),90);
}

export function airship(type) {
  const sidecar=G(0,0,R(-30,-6,60,12,'walnut',4)+R(-11,-7,18,14,'iron',2)+
    repeat(4,i=>R(-26+i*13,-4,6,8,'glass',1,ink,.8))+G(-28,0,propeller,0,.61));
  const luxury=type==='liner', war=type==='gunship';
  const hue=luxury?'blue':war?'moss':type==='cargo'?'teal':'velvet';
  const hull=P('M-77 0Q-44 -39 31 -31Q71 -26 81 0Q71 26 31 31Q-44 39 -77 0Z','linen',ink,2.03)+
    both(P('M-74 0Q-18 -26 38 -21Q70 -17 78 0Q56 -12 -3 -9L-70 1Z',hue,ink,1.05)+
      L('M-53 -12Q6 -37 47 -25L66 -16','#976636',1.09))+
    repeat(6,i=>G(-47+i*21,0,E(0,0,4,[21,27,30,31,30,21][i],'none','#74432498',1.5)))+
    E(0,0,62,7,'none','#855125',1.44)+L('M-64 0H67','#84502a',1.02);
  return both(P('M-46 -7L-64 -36L-75 -34L-71 -4Z',hue,ink,1.64)+G(7,-33,sidecar))+
    hull+G(0,0,C(0,0,15,'brass',ink,1.62)+C(0,0,12,hue,ink,1.05)+
      crest(kit(luxury?'celestial':war?'orc':type==='cargo'?'sunken':'castle'),11))+
    (war?both(placement([[-34,-26,.34],[43,-24,.34]],()=>fitting('cannon'))):
      type==='cargo'?both(G(36,-27,cargo('net'),0,.29)):'');
}

export function airfield(type) {
  if(type==='balloon')return wheel(12,i=>P('M0 0L-11 -39Q0 -48 11 -39Z',i%2?'straw':'red',ink,1.24),0,0)+
    C(0,0,14,'brass',ink,1.42)+band(9,'walnut',2.8)+star(0,0,8,'gold',8);
  if(type==='rotor')return wheel(4,()=>P('M0 -4L-6 -37L-4 -44L6 -41L6 -8Z','iron',ink,1.42)+R(-5,-38,11,5,'straw',1,ink,.85),0,0,13)+
    cog(13,9,'brass');
  if(type==='sock')return C(-24,0,19,'slate',ink,1.85)+G(-24,0,band(14,'brass',3)+studs(14,7))+
    P('M-27 0L-8 -14L-7 12Z','iron',ink,1.37)+P('M-9 -14L44 -8L43 7L-9 13Z','linen',ink,1.33)+
    repeat(3,i=>G(-9+i*19,0,R(0,-13+i*3,11,25-i*5,'red',2,ink,.81)));
  if(type==='runway'||type==='threshold')return R(-49.3,-37,98.6,74,'slate',1,'none')+
    both(L('M-48 -33H48','#efe8d7',2))+
    (type==='threshold'?repeat(8,i=>R(-38,-27+i*7,48,4,'#fff6d8',1,'none')):
      repeat(3,i=>R(-44+i*32,-1.7,23,3.4,'#fff8dd',0,'none')));
  if(type==='pad')return C(0,0,45,'slate',ink,1.45)+C(0,0,38,'none','#f8ddb1',2.3)+
    L('M-13 -17V17M13 -17V17M-13 0H13','#fff5dc',6)+studs(41,12,1.55);
  if(type==='hangar')return R(-45,-33,90,66,'coal',6)+repeat(9,i=>R(-43+i*9.6,-31,9.5,62,'iron',1,ink,1.13))+
    R(-42,-3,84,6,'brass',1)+both(R(-34,13,68,9,'glass',1,ink,1.35)+repeat(6,i=>R(-31+i*11,12,2,11,'steel',1,ink,.74)));
  return G(0,0,airfield('rotor'),-22,.92)+G(0,0,band(22,'brass',3.3)+studs(23,9,1.47));
}
