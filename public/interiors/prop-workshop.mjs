// Hand-drawn overhead pieces. Keep recipes lazy until a shelf or camera
// reaches the item. The sprite baker uses these same vector originals.
import { R,C,E,P,L,G,wheel,repeat,art,poly,star,stud,nails,board,rim,cushion,cloth,bottle,dish,roundWood } from './prop-ink.mjs';
const brass=(x,y,r)=>C(x,y,r,'brass')+C(x,y,r*.64,'iron')+stud(x,y,r*.23);
const cog=(x,y,size,n=12)=>G(x,y,
  wheel(n,()=>R(-4,-39,8,11,'brass',1),0,0)+rim(0,0,33,'brass')+C(0,0,22,'coal')+
  wheel(6,()=>R(-2.5,-23,5,21,'gold',1,'none'),0,0)+brass(0,0,11),0,size/40);
const wood=(detail,w=160,h=90)=>art(w,h,board(5,5,w-10,h-10)+detail);
const folded=(x,y,c,a=0)=>G(x,y,R(-15,-21,30,42,c,3)+L('M-10 -15H9M-10 -10H6M-10 -5H9M-10 5H5M-10 10H9','#654432',1.8),a);
const bloom=(x,y,scale,color='velvet')=>G(x,y,wheel(7,()=>E(0,-11,6,11,color,'#4e2829',1),0,0)+stud(0,0,6),0,scale);
const gem=(x,y,r,c)=>poly(x,y,r,6,c,30)+poly(x,y,r*.6,6,'none',30,'#f8eab9',1.2)+star(x-r*.35,y-r*.21,r*.26,'pearl');
const plate=(x,y,c)=>dish(x,y,15)+C(x,y,9,c,'#8a5335',1);
const cards=(x,y,s)=>G(x,y,repeat(4,i=>G(0,0,R(-8,-28,16,30,'paper',1)+poly(0,-19,4,4,i%2?'velvet':'coal'),(i-1.5)*18)),0,s);
const coil=(x,y,r)=>G(x,y,repeat(4,i=>C(0,0,30-5*i,'none','#683b22',6)+C(0,0,30-5*i,'none','#d2a15f',3.3))+L('M15 0Q15 16 31 16T37 39','#e1b467',4),0,r/40);
const tile=(x,y,w,h,tone)=>R(x,y,w,h,tone,4,'#42312a',2)+R(x+4,y+4,w-8,h-8,'none','#ebca84',1.5);
const shelf=(items)=>wood(repeat(2,row=>repeat(5,i=>items(26+i*27,26+row*32,i+row*5)))+R(13,40,134,6,'walnut',1));
const seal=(x,y)=>C(x,y,9,'velvet')+star(x,y,6,'gold',5);
const jar=(x,y,i)=>bottle(x,y,.8,['emerald','wine','amber','glass','plum'][i%5]);

export const craftGroups = {
  'Trades & institutions':[
    ['judges-bench','Magistrate’s bench',4,1.8,'court law verdict clerk magistrate',()=>wood(
      cloth(45,11,88,64,'teal')+folded(66,42,'paper',-6)+seal(75,53)+C(110,45,14,'walnut')+
      G(115,38,R(-3,0,6,33,'walnut',2)+R(-15,-5,30,12,'oak',3)+R(-9,-5,3,12,'brass'),-32)+
      repeat(2,i=>stud(i?148:30,40,8)),180,90)],
    ['sickbed','Healer’s cot',1.6,3,'hospital medical infirmary patient bed',()=>art(100,166,
      R(10,6,80,155,'iron',7)+cushion(15,10,70,145,'linen',false)+cushion(23,16,54,30,'porcelain',false)+
      cloth(16,54,68,95,'teal')+C(50,90,20,'linen')+P('M45 75H55V85H65V95H55V105H45V95H35V85H45Z','berry'))],
    ['medicine-case','Glass dispensary',2.8,1.4,'hospital alchemist medicine cabinet pharmacy apothecary',()=>shelf(jar)],
    ['safe-deposit','Deposit lockers',3.2,1.4,'bank metal coin safe vault',()=>shelf((x,y,i)=>R(x-12,y-13,24,26,'iron',2)+
      R(x-8,y-8,16,5,i===4?'steel':'brass',1)+C(x,y+5,3,'coal'))],
    ['school-desk','Pupil’s desk',2.2,1.3,'school academy ink slate education',()=>wood(
      tile(21,17,75,47,'coal')+L('M31 51L42 26L53 51M35 42H48M64 28V51Q92 48 73 38Q86 30 64 28','#eee8ce',2)+
      R(31,63,29,4,'bone',1)+C(122,42,15,'iron')+C(122,42,10,'pool'))],
    ['chart-table','Navigator’s table',3.3,1.9,'nautical map navigation captain chart',()=>wood(
      R(23,13,110,59,'paper',4)+P('M25 25L47 20L57 38L41 49L45 68H25ZM131 39L108 35L99 50L124 55L131 49Z','moss')+
      L('M45 54Q72 22 107 47M62 36L72 45M71 36L63 45','#8a3627',1.7)+star(102,27,12,'teal',8)+brass(135,61,11))],
    ['sawhorse','Joiner’s trestle',3.1,1.25,'joiner carpentry construction lumber workshop',()=>art(180,84,
      repeat(2,i=>G(i?145:34,42,R(-12,-34,24,68,'walnut',3)+nails(-7,-27,14,54,3)))+
      R(9,24,162,36,'oak',3)+L('M13 30H167M13 36Q72 43 159 32M16 50H167','#8d4a2d',1.7)+nails(24,33,130,17))],
    ['mine-cart','Ore trolley',2.25,1.6,'mining ore quarry rail wagon',()=>art(140,106,
      repeat(2,i=>G(i?108:32,53,R(-8,-47,16,94,'iron',3)+nails(-4,-43,8,86)))+
      tile(9,14,122,78,'iron')+R(17,21,106,63,'coal',3)+repeat(18,i=>poly(29+(i%6)*16,32+Math.floor(i/6)*19,
        9+i%3,6,i%5?'slate':'brass',i*33)))],
    ['fish-rack','Drying rack',3,1.4,'fishing village fish smokehouse catch',()=>wood(repeat(6,i=>G(28+i*20,42,
      P('M0 -25Q-16 -9 -3 13L-8 22L0 19L8 22L3 13Q16 -9 0 -25Z',i%2?'steel':'teal')+
      C(-2,-17,1.8,'coal')+L('M-6 -9L5 -12M-6 -4L5 -7M-5 1L4 -2','#e1d3ac',1))))],
    ['ship-wheel','Brass-banded helm',2,2,'ship naval deck steering pilot',()=>wheel(8,()=>R(-3,-45,6,45,'oak',2))+
      C(50,50,32,'none','#47281e',10)+C(50,50,32,'none','#c28149',6)+wheel(8,()=>stud(0,-32,3))+brass(50,50,12)],
    ['foundry-wheel','Foundry gear train',2.8,1.7,'ancient machine factory gear clockwork',()=>art(168,100,
      tile(7,9,154,82,'coal')+cog(51,50,39)+cog(112,38,26,10)+cog(131,72,17,8)+nails(15,17,138,66))],
    ['gaming-wheel','Wheel of fortunes',3,3,'casino gaming gambling roulette game',()=>rim(50,50,46,'walnut')+
      wheel(16,i=>P('M-7 -37L7 -37L3 -17H-3Z',i%2?'velvet':'coal')+stud(0,-31,1.8))+
      C(50,50,18,'teal')+wheel(4,()=>R(-2,-16,4,19,'brass',1))+stud(50,50,7)+C(35,25,3,'pearl')],
  ],
  'Luxury furnishings':[
    ['peacock-divan','Peacock divan',3.6,1.6,'luxury salon sofa brocade lounge noble',()=>art(195,100,
      tile(6,10,183,80,'gold')+cushion(15,18,165,68,'silk')+repeat(2,i=>cushion(11+148*i,16,24,70,'violet'))+
      repeat(5,i=>gem(50+i*24,46,6,'emerald')))],
    ['pearl-bath','Pearl bathing pool',3.6,2.4,'bathhouse bath spa marble water pool',()=>art(160,105,
      E(80,52,75,47,'marble')+E(80,52,66,40,'gold')+E(80,52,61,35,'water')+
      repeat(5,i=>C(84+i*8,45+Math.sin(i)*10,3+i%2,'glass','#d8f6dd',1))+bloom(40,42,.53,'pearl'))],
    ['silk-screen','Painted silk screen',3.5,1.1,'luxury dressing divider silks privacy',()=>art(210,74,
      repeat(3,i=>G(40+i*65,37,tile(-32,-22,64,44,'silk')+L('M-27 15Q-7 -20 27 9','#dbc580',2.2)+
        bloom(0,-3,.5,'pearl')+nails(-26,-16,52,32,1.8),i%2?-8:8)))],
    ['gilt-mirror','Gilt oval looking glass',1.8,2.4,'mirror luxury vanity estate salon glass',()=>art(110,150,
      E(55,75,49,68,'gold')+E(55,75,43,61,'walnut')+E(55,75,39,57,'glass')+
      L('M26 96L75 35M29 103L82 39M41 117L84 64','#fff9d87c',4)+gem(55,14,8,'plum')+stud(55,135,6))],
    ['perfume-tray','Perfumer’s silver tray',1.4,1,'luxury bedroom vanity perfume scent',()=>art(140,100,
      E(70,50,65,43,'steel')+E(70,50,57,36,'violet')+bottle(38,56,1.2,'plum')+
      bottle(68,39,1.35,'amber')+bottle(97,61,1.25,'emerald')+star(73,71,7,'pearl')),'detail'],
    ['pearl-inlay','Pearl-inlaid table',3.6,2,'luxury dining royal court inlay table',()=>wood(
      tile(16,15,128,55,'walnut')+repeat(7,i=>poly(29+17*i,43,9,4,i%2?'emerald':'pearl'))+
      L('M23 23H137M23 63H137','#ecc17d',2.5)+nails(20,19,120,47,3))],
    ['opal-carpet','Opal medallion carpet',4.2,5.6,'luxury rug mosaic carpet manor',()=>art(120,160,
      cloth(7,8,106,144,'violet')+cloth(15,19,90,122,'blue')+poly(60,80,41,4,'teal')+
      star(60,80,38,'gold',8)+gem(60,80,15,'plum')+repeat(4,i=>bloom(i%2?93:27,i<2?36:124,.39,'pearl'))),'rug'],
    ['velvet-dais','Crimson velvet dais',4.4,2.6,'luxury stage royal palace throne platform',()=>art(166,100,
      tile(6,6,154,88,'walnut')+cloth(13,12,140,75,'velvet')+tile(22,20,122,53,'red')+
      star(83,46,21,'gold',8)+nails(29,27,108,39,3)),'rug'],
    ['banquet-service','Porcelain banquet service',3.8,1.35,'luxury dining food plate dinner meal',()=>art(230,90,
      cloth(7,9,216,72,'silk')+repeat(4,i=>plate(38+i*51,45,i%2?'straw':'terra')+bottle(56+i*51,25,.48,'wine'))),'detail'],
    ['lotus-font','Golden lotus fountain',3.4,3.4,'garden oasis water fountain palace',()=>rim(50,50,46,'marble')+
      C(50,50,38,'water')+wheel(8,()=>P('M0 -34Q-18 -14 0 0Q18 -14 0 -34Z','gold'))+
      bloom(50,50,.92,'pearl')+gem(50,50,7,'emerald')],
    ['moth-canopy','Embroidered moon canopy',3.8,3.8,'noble estate magic moon drapery silk tent',()=>poly(50,50,46,12,'violet')+
      wheel(12,()=>P('M0 0L-10 -41Q0 -32 10 -41Z','silk','#e2ac64',1.2)+star(0,-29,4,'pearl'))+
      rim(50,50,13,'gold')+gem(50,50,8,'crystal')],
    ['opal-coffer','Opal jewellery coffer',1.8,1.15,'jewelry jewels luxury gold gem treasure chest',()=>art(154,100,
      tile(7,9,140,82,'gold')+tile(15,16,124,68,'velvet')+repeat(6,i=>gem(39+i%3*37,35+Math.floor(i/3)*28,12,
        ['crystal','plum','emerald','amber','pearl','wine'][i]))+nails(12,14,130,72))],
  ],
  'Everyday clutter':[
    ['letters','Unanswered letters',1.4,1.2,'papers mail desk writing clerk',()=>G(50,50,
      G(-17,2,folded(0,0,'linen'),-18)+folded(4,5,'paper',8)+folded(21,-4,'paper',19)+seal(24,3),0,1.02),'detail'],
    ['loose-keys','Jailer’s keys',1,1,'prison cell lock key ring',()=>C(44,30,22,'none','#43342b',8)+C(44,30,22,'none','#e4bc6a',4)+
      repeat(3,i=>G(28+i*17,45,C(0,0,7,'brass')+R(-2,6,5,33,'gold',1)+R(0,29,10,5,'brass',1),[22,4,-21][i])),'detail'],
    ['tea-service','Tea and biscuits',1.65,1.1,'tea biscuit afternoon snack tray food',()=>art(150,100,
      tile(8,9,134,82,'oak')+plate(40,49,'wine')+plate(80,49,'amber')+repeat(4,i=>C(108+i%2*13,37+Math.floor(i/2)*15,7,'straw'))),'detail'],
    ['silk-bolts','Bolts of silk',2.2,1.55,'cloth tailor trader textile fabric roll',()=>art(140,100,repeat(4,i=>G(25+30*i,49,
      R(-14,-38,28,76,['velvet','teal','blue','violet'][i],7)+L('M-12 -20H13M-12 21H13','#edc882',4)+
      E(0,-34,13,6,'linen')+E(0,-34,7,3,'walnut'),i%2?-4:4)))],
    ['rope-coil','Mooring coil',1.4,1.4,'ship harbour rope coil dock',()=>coil(47,45,45)],
    ['wet-net','Green fishing net',2.4,2.1,'harbour boat fishing net village',()=>R(13,14,74,72,'#28534c5b',8)+
      repeat(7,i=>L('M'+(15+i*11)+' 15L'+(18+i*11)+' 85M15 '+(17+i*11)+'H85','#bfab74',2.5))+
      repeat(4,i=>C(15+i*22,16,5,'oak'))],
    ['folded-towels','Folded towels',1.5,1,'hospital bathhouse linen laundry bath',()=>art(144,98,repeat(3,i=>G(72,40+i*8,
      tile(-55,-27,110,54,i%2?'teal':'linen')+L('M-35 -24V24M-30 -24V24','#6e9a98',3),[6,-7,3][i]))),'detail'],
    ['ivory-chips','Ivory gaming chips',1.1,1.05,'games chips casino cards gambling wager',()=>cards(37,76,1.2)+
      repeat(5,i=>C(63+i%2*15,23+i*12,10,i%2?'velvet':'pearl')+star(63+i%2*15,23+i*12,5,'gold',5)),'detail'],
    ['chalk-slate','Chalk slate',1.3,1,'classroom school lesson chalk board',()=>art(130,100,
      tile(7,8,116,84,'oak')+R(15,16,100,68,'coal',3)+L('M26 59L41 28L56 59ZM35 43H48M71 30H101M71 42H92M71 54H98','#ede9d1',2.6)+R(66,69,34,6,'bone',2)),'detail'],
    ['mask-pair','Festival masks',1.55,1.15,'theatre theater actor costume mask stage',()=>art(136,100,repeat(2,i=>G(i?91:44,i?57:42,
      P('M-33 -23Q0 -10 33 -23Q29 19 0 30Q-29 19 -33 -23Z',i?'gold':'pearl')+
      P('M-22 -8Q-12 7 -5 -3Q-12 -13 -22 -8ZM22 -8Q12 7 5 -3Q12 -13 22 -8Z','coal')+
      L(i?'M-12 9Q0 22 12 9':'M-12 16Q0 4 12 16','#532634',3),i?-15:15))),'detail'],
    ['travel-pack','Explorer’s pack',1.6,1.45,'camp bags backpack expedition adventurer kit luggage',()=>art(110,100,
      R(13,17,84,76,'leather',16)+R(24,10,62,50,'oak',8)+R(32,50,46,35,'walnut',9)+
      repeat(2,i=>R(30+i*40,13,9,65,'bark',2)+stud(35+i*40,60,5))+R(10,8,90,19,'moss',8)+nails(25,13,60,9,2))],
    ['geode','Split amethyst geode',1.45,1.25,'crystal mining gem rock cave magical',()=>poly(50,50,46,13,'slate',8)+
      poly(50,50,39,13,'plum',8)+wheel(11,i=>P('M-9 -32L0 -16L9 -32Z',i%2?'violet':'crystal'))+gem(50,50,16,'plum')],
  ],
};
export const workshopArt=Object.fromEntries(Object.values(craftGroups).flat().map(([key,,,,,draw])=>[key,draw]));
