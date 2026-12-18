// Lights are drawn as seen from above. Families share ironwork and glass,
// but have their own construction, signature silhouette and footprint.
import { art, R,C,E,P,L,G,wheel,repeat,star,poly,flame,taper,leaves,blossom,stud,nails,board,dice } from './prop-ink.mjs';
export const glowArt=[];
const ring=(r,m='brass',w=4)=>C(0,0,r,'none','#2f1e20',w+2)+C(0,0,r,'none',m,w)+C(-.3,-.4,r-1,'none','#ffffd04d',.8);
const wheelAt=(n,r,draw,turn=0)=>wheel(n,i=>G(0,-r,draw(i)),0,0,turn);
const studs=(n,r,sz=2)=>wheelAt(n,r,()=>stud(0,0,sz));
const jewel=(x,y,n,t='light')=>C(x,y,n+2,'gold')+C(x,y,n,t,'#55302c',1)+star(x-1,y-1,n*.64,'pearl');
const rod=(x1,y1,x2,y2,t='brass',w=6)=>{
  const d=`M${x1} ${y1}L${x2} ${y2}`;
  // A gradient applied to a perfectly vertical or horizontal path has an
  // empty SVG object bounding box. Keep these spindles legible as well.
  const solid={oak:'#b37a48',iron:'#647584',brass:'#c38c46',gold:'#edad51',bark:'#794a29',steel:'#93b0b0'};
  return L(d,'#301e23',w+2)+L(d,(x1===x2||y1===y2)?solid[t]||t:t,w)+L(d,'#ffe9b657',w*.22);
};
const line=(points,t='gold',w=3)=>L(points,'#26171d',w+2)+L(points,t,w);
const braid=(n,r,amp=8)=>wheel(n,()=>G(0,-r,L(`M0 0 Q${amp} -2 0 -12 Q-${amp} -2 0 0`,'gold',2.4)),0,0);
const petal=(fill='jade')=>P('M0 0 Q-16 -12 0 -31 Q15 -14 0 0Z',fill,'#30241c',1.45)+L('M0 0L1 -24M0 -11L6 -18M0 -8L-5 -14','#f5e5829a',1);
const pipes=(t='brass')=>rod(-29,-22,27,22,t,7)+rod(-29,22,27,-22,t,7);
const claw=(t='gold')=>P('M0 0 C-9 -5 -11 -14 -6 -23 L-5 -13 L0 -27 L4 -13 L10 -25 C13 -14 11 -5 0 0Z',t)+L('M-3 -6L-7 -16M1 -9V-19','#fff29a',1.4);
const rope=(s,t='straw')=>line(s,t,5)+L(s,'#59331bb5',1.2).replace('<path ','<path stroke-dasharray="2 3" ');
const drops=(n,r,t='luxice')=>wheelAt(n,r,()=>L('M0 2V-12','gold',1.8)+P('M0 -17L4 -11L0 -5L-4 -11Z',t,'#4d353d',1.3));
const wreath=(n,r,t)=>wheelAt(n,r,i=>G(0,0,petal(i%2?t:'moss'),58,.65));
const source=(key,name,light,role,w,h,body,tags='',extra={})=>{
  const draw=()=>art(120,120,G(60,60,body()));
  glowArt.push({id:'glow-'+key,name,category:'Lighting',light,role,w,h,draw,layer:'detail',tags:['light','lamp',role,light,...tags.split(' ').filter(Boolean)],...extra});
};
const add=(key,name,kind,w,h,body,tags='',opts={})=>source(key,name,kind,'lantern',w,h,body,tags,opts);
const taperCrown=n=>wheelAt(n,26,i=>G(0,0,taper(0,0,.81),i*30));
const wax=(x,y,r,t='linen')=>G(x,y,C(0,0,r,t)+C(-1,-1,r*.78,'#f8cb7c77','#9b6b46',1)+
  P(`M-${r} 0 q-2 ${r} 3 ${r+3} t5 -6 l3 5 q4 3 6 -5 q6 4 5 -4`,t,'#76542e',1)+flame(0,-3,r/12));
const beam=(n,r,t='brass',w=7)=>wheel(n,()=>rod(0,0,0,-r,t,w),0,0);
const saucer=(m='brass')=>C(0,0,34,m)+ring(29,'gold',2)+C(0,0,22,'walnut');
const guard=()=>ring(29,'iron',4)+wheel(4,()=>L('M-25 -9Q0 -30 25 -9','#32252a',4)+L('M-25 -9Q0 -30 25 -9','#d59950',2),0,0,45);
const lampLens=(r=22,t='light')=>C(0,0,r,'gold')+C(0,0,r-4,t)+P(`M-${r*.68} -3Q-${r*.34} -${r*.87} 4 -${r*.69} Q-6 -${r*.3} -${r*.68} -3`,'#fff9cdca','none');
const wall=(shape='walnut')=>R(-43,-40,86,26,shape,6)+R(-34,-37,68,16,'#3a252777',4)+nails(-37,-34,74,14,2.4)+rod(0,-26,0,17,'brass',10);
const bracket=()=>wall('iron')+line('M-32 -28Q-33 9 0 14 Q32 8 32 -28');
const luminary=(r=32,m='gold',hue='light')=>C(0,0,r,m)+C(0,0,r-5,hue)+studs(8,r-2,1.8)+star(0,0,r*.58,'pearl',6);
const bars=()=>wheel(4,()=>L('M0 -31V-10','#241e26',6)+L('M0 -30V-9','brass',3.3),0,0,45)+stud(0,0,8);

// Hearthside and wall fittings
add('drip','Dripping beeswax taper','candle',.65,.65,()=>E(-3,4,34,27,'bone')+C(20,25,11,'linen')+C(-32,-12,7,'bone')+wax(-3,-5,21),'table wax cottage');
add('finger','Finger-loop chamberstick','candle',.82,.7,()=>G(32,0,ring(16,'brass',6))+G(-8,0,saucer()+taper(0,0,1.3)),'bedroom brass hand');
add('wake','Candles for the departed','candles',1.5,1.05,()=>R(-48,-34,96,68,'slate',10)+nails(-40,-26,80,52)+wax(-25,7,12)+wax(4,-11,15)+wax(29,12,10)+blossom(-23,-19,.72),'grave temple prayer');
add('votive','Petal votive float','candle',.85,.85,()=>C(0,0,45,'pool')+ring(44,'brass')+wheel(7,()=>G(0,-5,petal('plum'),0,1.17),0,0)+taper(0,0,1),'flower floating water');
add('branches','Antler candle rack','candelabra',1.7,1.1,()=>G(0,15,line('M0 23Q-7 -2 -32 -6L-42 -24M0 23Q7 -2 32 -6L42 -24M-19 -3L-23 -29M19 -3L23 -29M0 0V-30','bone',7)+
  taper(-36,-20,.93)+taper(36,-20,.93)+taper(0,-34,1.16)+stud(0,20,7)),'hunting trophy beastfolk');
add('crown','Five-wick travelling shrine','candelabra',1.3,1.3,()=>poly(0,0,47,5,'teal')+poly(0,0,38,5,'none',0,'gold',2.4)+beam(5,28)+taperCrown(5)+jewel(0,0,8,'wine'),'chapel shrine pilgrim');
add('scroll','Scrollwork torch sconce','wall-torch',1,1.3,()=>wall()+line('M0 -14Q25 -38 33 -12Q35 8 20 1M-1 -14Q-25 -38 -33 -12Q-35 8 -20 1','iron',5)+G(0,12,ring(23,'iron')+flame(-3,2,1.87)),'tavern wall iron torch');
add('keep','Garrison wall torch','wall-torch',.88,1.25,()=>wall('stone')+R(-10,-31,20,67,'oak',2)+G(0,8,poly(0,0,29,6,'iron')+studs(6,23,3)+flame(-2,-3,1.5)),'prison keep torch wall');
add('claw','Dragon talon wall fire','wall-torch',1.1,1.2,()=>wall('coal')+G(0,4,wheel(3,()=>G(0,-23,claw('brass')),0,0)+luminary(26,'brass','fire')+flame(0,2,1.5)),'dragon dragonborn claw wall torch');
add('bridge','Rope-bound bridge torch','standing-torch',1.3,1.3,()=>beam(3,42,'bark',10)+G(0,0,poly(0,0,33,6,'oak',30)+rope('M-31 -11Q0 -35 30 -9M-30 11Q0 35 31 9')+flame(-1,5,2.1)),'torch rope sentry');
add('sentinel','Shield-backed gate torch','standing-torch',1.55,1.55,()=>P('M-41 -33Q0 -54 41 -33L37 10L0 49L-37 10Z','iron')+P('M-35 -28Q0 -45 35 -28L32 8L0 40L-32 8Z','velvet','#f3c375',3)+
  G(0,-3,beam(4,29,'brass',4)+ring(20)+flame(0,2,1.7)),'gate guard castle');
add('sea','Caged ship sconce','wall-torch',1.12,1.25,()=>bracket()+G(0,9,C(0,0,27,'light')+flame(0,0,1.35)+guard()+rod(-32,2,32,2,'iron',4)),'ship dock wall lantern nautical');

// Lanterns, hand lamps and street fittings.
const knot=(x,y,n=3)=>G(x,y,C(0,0,n,'red')+L('M-3 -1H3M-3 1H3','gold',.8));
const paperLamp=(x,y,m='vermilion',s=1,n=3)=>G(x,y,
  E(0,0,29,34,m==='vermilion'?'red':m)+E(0,-1,22,32,m==='red'?'luxrose':'light')+
  repeat(7,i=>L(`M${-29+Math.abs(i-3)*2.65} ${-23+i*7.5}q${28-Math.abs(i-3)*2.65} 6 ${58-Math.abs(i-3)*5.3} 0`,'#602021ab',1.25))+
  R(-14,-35,28,8,'coal',3)+R(-13,28,26,8,'coal',3)+
  repeat(n,i=>G(0,35,L('M0 0L-1 14M0 0L2 12','#9d2d27',2)+knot(0,5),18*(i-(n-1)/2))),0,s);
const hanger=()=>G(0,-36,ring(12,'brass',4))+R(-21,-33,42,12,'iron',3)+R(-25,29,50,12,'iron',3);
const bell=(hue='light')=>hanger()+P('M-16 -23Q-32 8 -21 29H21Q31 7 16 -23Z',hue,'#5d3830',2)+L('M-12 -17Q-20 1 -16 18','#fffedfbd',3)+line('M-20 -26Q-41 0 -24 34M21 -26Q41 0 25 34','brass',4);
add('storm','Storm lantern','lantern',1,1.3,()=>bell()+flame(0,12,1.1)+line('M-20 -21L21 29M20 -21L-20 29','iron',2),'oil portable cabin');
add('whale','Whale-oil port lamp','lantern',1.1,1.2,()=>G(0,-3,bell()+R(-21,14,42,18,'teal',7)+R(-14,19,28,6,'brass',1)+flame(0,9,.96))+stud(0,39,7),'oil fisherman seaside');
add('mine','Prospector’s safety lamp','lantern',1.1,1.25,()=>hanger()+R(-24,-25,48,53,'light',8)+repeat(6,i=>rod(-19+i*7.5,-25,-19+i*7.5,26,'iron',1.7))+R(-28,-28,56,11,'brass',3)+R(-29,14,58,14,'brass',2)+nails(-22,-23,44,43),'mine brass gas');
add('tin','Star-pierced tin lamp','lantern',1,1,()=>poly(0,0,46,8,'iron',22.5)+wheelAt(8,31,()=>star(0,0,7,'light',5))+ring(23,'steel',2)+star(0,0,18,'light',8),'metal night');
add('wish','Floating wish lantern','lantern',1.1,1.1,()=>poly(0,0,47,4,'red',0)+poly(0,0,37,4,'light')+wheel(4,()=>L('M0 -46L0 -16','brass',3)+knot(0,-37),0,0)+flame(0,3,1.23),'paper festival floating');
add('tea','Tea-house paper light','lantern',1.2,1.5,()=>paperLamp(0,-6,'red',1.05)+star(0,-5,9,'gold',5),'japanese tea paper silk');
add('fish','String of carp lanterns','lantern',3.3,1.2,()=>line('M-55 -28Q0 -10 55 -28','bark',2.4)+paperLamp(-34,-4,'teal',.56,1)+paperLamp(0,5,'red',.73,2)+paperLamp(34,-4,'silk',.56,1),'festival paper lanterns japanese');
add('reed','Reed basket lamp','lantern',1.05,1.1,()=>lampLens(33)+wheel(12,()=>P('M-8 -31L-8 -42L5 -47L8 -34Z','straw','#633c26',1.3)+L('M-3 -41V-23','#c8ae65',2.5),0,0)+rope('M-33 -12Q-10 -25 28 -21M-29 17Q10 10 34 19'),'woven tropical');
add('pier','Harbour post lamp','street-lamp',1.6,1.6,()=>poly(0,0,47,6,'bark',30)+rope('M-37 -14L-18 -35L23 -33L38 -7L23 34L-19 35L-37 12Z')+luminary(26,'brass')+bars(),'wood dock gas');
add('gas','Gaslight on cast iron','street-lamp',1.5,1.5,()=>poly(0,0,49,8,'iron',22.5)+poly(0,0,38,8,'light',22.5)+wheel(8,()=>rod(0,-43,0,-13,'iron',3.8),0,0,22.5)+C(0,0,15,'iron')+stud(0,0,7),'victorian rain street');
add('boulevard','Twin boulevard lights','street-lamp',2.8,1.25,()=>line('M-37 0Q-25 -41 0 -15T37 0M-37 0Q-25 41 0 15T37 0','iron',5)+rod(-44,0,44,0,'brass',4)+G(-30,0,luminary(21))+G(30,0,luminary(21))+C(0,0,10,'iron')+stud(0,0,6),'city double street');
add('foundry','Foundry arc lamp','street-lamp',1.65,1.65,()=>pipes('iron')+R(-31,-31,62,62,'brass',6)+R(-26,-24,52,48,'luxice',5)+repeat(4,i=>L(`M-25 ${-18+i*11}H26`,'iron',3.5))+nails(-27,-27,54,54,3.8),'industrial electric street');
add('shrine','Stone garden tōrō','floor-lamp',1.7,1.7,()=>poly(0,0,54,4,'stone',45)+poly(0,0,42,4,'slate',45)+poly(0,0,37,4,'light',45)+bars()+poly(0,0,20,4,'stone',45)+C(0,0,9,'slate')+stud(0,0,4),'japanese stone');
add('fringe','Silk-fringed floor lamp','floor-lamp',1.3,1.3,()=>wheelAt(20,36,()=>P('M0 0L-4 -13L2 -11L4 -14L6 -3Z','red','#703031',1))+C(0,0,37,'velvet')+wheel(8,()=>P('M0 3L-12 -32Q0 -39 12 -32Z','amber','#8a4520',1.4),0,0)+ring(30,'gold',2)+lampLens(14),'reading velvet silk');
add('pearl','Lotus standard lamp','floor-lamp',1.6,1.6,()=>wheel(7,()=>G(0,1,petal('teal'),0,1.6),0,0)+wheel(7,()=>G(0,1,petal('linen'),0,1.15),0,0,26)+lampLens(17,'luxrose'),'flower bedroom elven');
add('crescent','Crescent arch lamp','floor-lamp',1.6,1.6,()=>P('M27 -44C-46 -41 -36 38 25 42C-34 74 -80 -39 -1 -48Z','gold')+line('M22 -41V-25','brass',2)+G(21,3,poly(0,0,28,6,'brass')+poly(0,0,23,6,'light')+star(0,0,16,'gold',6))+star(-33,4,10,'luxice'),'desert moon temple');

// Suspended fixtures. The plan view leaves the space between branches
// transparent so the table, mosaic or dancers below stay visible.
const chandelier=(key,name,n,m,leaf,hung,plate,more,w=2.6,tag='')=>
  add(key,name,w>3?'grand-chandelier':'chandelier',w,w,()=>more()+wheel(n,()=>G(0,0,leaf(m)),0,0)+
    wheelAt(n,38,()=>hung(m))+plate(),'chandelier ceiling hanging '+tag);
const hub=()=>ring(14,'brass')+jewel(0,0,9);
const brassArm=m=>line('M0 0Q-16 -23 -6 -37L0 -39M0 -12Q11 -22 5 -33Q0 -38 -3 -32',m,3);
const disc=()=>taper(0,0,.79);
const empty=()=>'';
const spear=m=>rod(0,-5,0,-38,m,5)+poly(0,-19,7,4,'luxice');
const tear=()=>P('M0 -15Q20 4 0 13Q-20 4 0 -15Z','luxice')+L('M-3 -8L-5 3L1 7','#edffff',2);
chandelier('waggon','Beeswax wagon wheel',8,'oak',m=>rod(0,0,0,-38,m,6),disc,hub,()=>ring(37,'walnut',9)+ring(42,'iron',2.4),2.65,'tavern wagon');
chandelier('antlers','Huntsman’s chandelier',5,'bone',m=>line('M0 -6Q-15 -18 1 -40M-8 -25L-19 -31L-20 -40M-9 -18Q10 -17 13 -27',m,4.4),disc,()=>jewel(0,0,12,'wine'),empty,2.7,'antler beastfolk hunting');
chandelier('sailor','Ship’s mess chandelier',6,'brass',m=>rope('M0 0L0 -38'),()=>G(0,0,lampLens(13)+bars(),0,.52),hub,()=>ring(39,'brass',5)+ring(28,'iron',4)+studs(12,28),2.45,'rope ship captain');
chandelier('ball','Ballroom crystal cascade',10,'steel',brassArm,tear,()=>luminary(15,'steel','luxice'),()=>ring(25,'gold',2.3)+star(0,0,32,'pearl',10),3.7,'crystal royal');
chandelier('fleur','Hanging lily garden',7,'jade',m=>G(0,-6,petal(m),0,1.3),()=>blossom(0,0,1.35,'luxrose')+star(0,0,4,'pearl'),()=>luminary(16,'gold','luxjade'),()=>wreath(8,20,'leaf'),2.45,'flower elven');
chandelier('orbits','Scholar’s orrery light',4,'brass',spear,m=>jewel(0,0,9,'luxice'),()=>lampLens(16),()=>ring(45)+ring(27,'iron',2.5)+
  G(0,0,E(0,0,22,44,'none','gold',3),45)+G(0,0,E(0,0,22,44,'none','gold',3),-45),2.75,'study wizard');
chandelier('swan','Swan-neck candle branches',6,'gold',brassArm,disc,hub,()=>ring(30,'brass',2)+drops(6,33),2.9,'opera');
chandelier('crypt','Sepulchral pendant',5,'iron',m=>line('M0 -7L9 -22L0 -40L-9 -22Z',m,4),m=>jewel(0,0,8,'luxjade'),()=>star(0,0,19,'emerald',5),()=>poly(0,0,34,5,'none',0,'iron',5),1.9,'crypt tomb gothic');
chandelier('empire','Imperial ruby tiers',12,'gold',spear,disc,()=>luminary(17,'brass','luxrose'),()=>ring(39,'gold',5)+ring(29,'brass',3)+C(0,0,23,'wine')+studs(12,21),4.4,'palace royal');
chandelier('chapel','Nave cross light',4,'brass',m=>R(-6,-45,12,40,m,3)+G(0,-26,rod(-15,0,15,0,'brass',7)+taper(-14,0,.6)+taper(14,0,.6)),disc,()=>star(0,0,23,'light',8),()=>ring(20,'iron',3),3.35,'temple');
chandelier('elixir','Apothecary’s hanging flasks',6,'teal',m=>line('M0 0Q-20 -22 0 -43Q17 -27 13 -17',m,3),()=>jewel(0,0,8,'luxviolet'),()=>lampLens(12,'luxjade'),()=>braid(6,10),2.2,'magic potion');
chandelier('banquet','Marquess’s candle crown',9,'gold',m=>G(0,-7,petal('blue'),0,1.15),disc,()=>jewel(0,0,10,'luxice'),()=>ring(32,'gold',6)+drops(9,37,'plum')+ring(21,'brass'),3.7,'dining noble hall');

// Stone fire pits, grates, braziers and cookfires.
const coal=(r=33)=>C(0,0,r,'coal')+wheelAt(9,r*.68,i=>poly(0,0,8,5,i%2?'fire':'bark',i*19,'#431817',1.2));
const grate=()=>repeat(5,i=>rod(-19+i*9.5,-25,-19+i*9.5,26,'iron',2.9));
const firewood=(n=3)=>wheel(n,()=>R(-6,-31,12,62,'bark',4)+L('M1 -29L-2 23','#e9996297',2)+R(-5,-33,10,7,'pine',3),0,0,12);
const blaze=(s=1)=>G(0,1,flame(-16,5,1.1)+flame(14,7,1)+flame(-3,1,1.93),0,s);
const pier=(n=8,m='slate')=>wheelAt(n,38,i=>G(0,0,poly(0,0,15,i%2?7:5,i%3?m:'stone',18*i)+L('M-10 -4L-6 -9L4 -11','#faf0cb6e',2.3),0,1,.79));
const flames=(key,name,light,body,tags,w=2,h=w)=>source(key,name,light,'hearth',w,h,body,'fire hearth '+tags,{layer:'prop'});
flames('drift','Driftwood fire ring','campfire',()=>pier(10)+coal(26)+firewood()+blaze(.96),'camp beach seaside',2.6);
flames('cookpot','Traveller’s pot fire','campfire',()=>pier(9)+firewood(2)+flame(0,20,1.44)+G(0,-9,C(0,0,25,'iron')+C(0,0,18,'terra')+E(-6,-4,5,3,'moss')+C(5,5,4,'pine')+L('M-22 0Q-3 -30 20 -4','steel',3))+beam(3,43,'bark',5),'stew camp kitchen',2.3);
flames('standing','Woodpile bonfire','bonfire',()=>pier(12,'coal')+firewood(4)+G(0,0,firewood(3),52,1.2)+blaze(1.34),'beacon festival pyre',4.25);
flames('pyre','Ceremonial funerary pyre','bonfire',()=>repeat(7,i=>R(-46,i*12-42,92,11,i%2?'pine':'bark',3))+repeat(4,i=>G(-30+i*20,0,R(-6,-49,12,98,'walnut',3)))+flame(-23,-10,1.6)+flame(18,-12,1.7)+blaze(1.27),'burial stacked logs',3.3,4);
flames('iron','Three-legged iron brazier','brazier',()=>beam(3,49,'iron',8)+coal()+ring(37,'iron',6)+studs(9,38,3)+blaze(),'orcs ritual',1.75);
flames('tower','Beacon basket','bonfire',()=>poly(0,0,46,8,'slate',22.5)+coal()+guard()+studs(8,41,3)+blaze(1.3),'castle war watch tower',2.75);
flames('coal','Round copper warmer','brazier',()=>pipes()+ring(39,'brass',9)+coal(35)+grate()+flame(2,7,1.3),'heater copper home',1.55);
flames('serpent','Twin serpent brazier','brazier',()=>ring(35,'gold',10)+coal()+wheel(2,()=>P('M0 -37Q35 -43 34 -18Q52 -22 49 -6L40 0L32 -3L26 -18Q27 -31 0 -32Z','jade')+stud(41,-10,3),0,0)+blaze(),'serpent temple',2.25);
flames('grill','Skewer grill','hearth',()=>R(-48,-34,96,68,'iron',8)+R(-40,-26,80,52,'fire',5)+repeat(4,i=>G(0,-19+13*i,rod(-49,0,51,0,'steel',2)+repeat(5,j=>R(-35+j*15,-5,11,10,(i+j)%3?'terra':'moss',3,'#562e22',1.7))))+flame(-24,17,1.02),'food market bbq',2.8,1.7);
flames('hearth','Inglenook fire','fireplace',()=>R(-51,-43,102,84,'stone',5)+R(-42,-33,84,66,'coal',3)+repeat(4,i=>R(-48+i*24,-45,24,17,i%2?'stone':'slate',3))+G(0,3,firewood(2),65,1.15)+grate()+blaze(1.18)+R(-45,34,90,10,'iron',2),'tavern chimney mantel',3.6,2.35);
flames('smith','Open bellows furnace','forge',()=>R(-50,-45,100,90,'iron',6)+nails(-44,-39,88,78,4)+poly(0,0,44,8,'brass',22.5)+poly(0,0,38,8,'coal',22.5)+coal(33)+grate()+blaze(1.12)+G(20,22,rod(-24,-30,18,21,'steel',4),-12),'blacksmith foundry',3.4,2.9);
flames('geyser','Volcanic fire vent','forge',()=>pier(9,'coal')+poly(0,0,39,14,'fire',3,'#4e1713',1.4,22)+wheel(4,()=>L('M0 0L-4 -21L2 -24L-1 -44','#ffaf3d',3),0,0)+flame(0,0,1.87),'volcanic lava fissure dungeon',3.2);


// Arcane and industrial lights.
const facets=(x,y,n=18,t='luxviolet')=>G(x,y,P('M0 -28L15 -12L12 12L0 28L-14 13L-16 -10Z',t)+P('M0 -28L5 -12L2 15L0 28L-8 9L-8 -8Z','#fffffc71','none')+L('M-16 -10L5 -12L15 -12M-14 13L2 15L12 12M5 -12L2 15','#6b4c9373',1.3)+L('M-12 -7L-10 6M-1 -22L-7 -12','#fff5dc',2),0,n/28);
const wing=()=>P('M1 0Q-25 -37 -34 -19Q-43 -2 1 4Z','linen')+P('M1 2Q-22 26 -31 14Q-39 1 0 -3Z','silk')+L('M0 0L-31 -14M0 0L-26 8','#613743',1);
const moth=()=>wing()+G(0,0,wing(),0,-1,1)+E(0,-10,8,15,'coal')+E(0,5,11,17,'luxjade')+L('M-4 -21L-9 -30M4 -21L10 -30','#382735',2);
const fireflies=()=>{const random=dice(82);return repeat(15,i=>G(0,0,G(0,-12-random()*33,moth(),i*37,.135+random()*.09),i*137))};
const starburst=()=>wheel(12,()=>P('M-7 -18L0 -51L7 -18Z','gold','#713e17',1.4)+L('M0 -25V-42','#fffdd6',1.8),0,0);
add('fairy','Golden firefly','firefly-jar',1.05,1.05,()=>G(0,4,moth(),25,1.28),'insect magical leinum');
add('swarm','Swarm of lantern moths','firefly-jar',3.3,3.3,()=>fireflies()+G(1,4,moth(),10,.4),'swarm leinum snow');
add('bottle','Fairy in a bottle','firefly-jar',1.1,1.3,()=>R(-29,-35,58,79,'glass',19)+R(-20,-48,40,17,'oak',3)+R(-25,-36,50,10,'brass',4)+G(0,5,moth(),30,.68)+
  star(-17,25,5,'light')+star(17,-14,4,'light')+L('M-22 -13Q-26 -8 -22 13','#fff9dfb4',4),'bottled fairy lilium');
add('nest','Firefly nest','firefly-jar',2,2,()=>wreath(11,24,'jade')+C(0,0,29,'bark')+G(0,0,fireflies(),0,.72)+star(0,0,9,'luxjade'),'beastfolk basket forest');
add('crystal','Suspended violet obelisk','magic-crystal',2.4,2.4,()=>ring(38,'marble',7)+studs(8,38,3)+drops(6,33,'luxviolet')+facets(0,0,34),'gem floating');
add('dawn','Sun of the Holy City','cathedral-chandelier',5.5,5.5,()=>starburst()+ring(32,'gold',5)+studs(12,34,2)+luminary(26)+facets(0,0,27,'light'),'holy solar sun crystal cathedral giant rotating',{setting:'holy',effect:'spin'});
add('tide','Moonpool glass pearl','moon-mirror',1.5,1.5,()=>wreath(7,22,'teal')+ring(28,'steel')+lampLens(27,'luxice')+studs(4,28,5),'underwater pool temple');
add('coral','Living coral lantern','orb',2,2,()=>wheel(5,()=>G(0,-12,claw('terra'),15,1.35),0,0)+C(0,0,29,'luxice')+wheelAt(5,20,()=>E(0,0,4,8,'pearl'))+star(0,0,11,'light',5),'underwater sea shell');
add('runic','Dwarven rune furnace','forge',2.1,2.1,()=>poly(0,0,48,8,'slate',22.5)+poly(0,0,39,8,'brass',22.5)+poly(0,0,28,8,'fire',22.5)+wheelAt(8,32,()=>L('M-5 4L-1 -5L4 2L5 -4','#3d2326',2.2))+star(0,0,21,'gold',4),'dwarf rune');
add('evil','Soul lamp','summoning-seal',1.5,1.5,()=>poly(0,0,43,6,'coal',30)+G(0,0,star(0,0,42,'jade',6))+P('M-21 -10Q-20 -35 0 -30Q25 -34 22 -6L16 11L12 12L10 26H-11L-12 11Z','bone')+E(-10,-5,7,9,'luxjade')+E(10,-5,7,9,'luxjade')+L('M0 17V26M-6 17V26M6 17V26','#231b25',2),'skull undead tomb');
add('pollen','Firecap colony','mushrooms',1.9,1.8,()=>repeat(7,i=>G(0,0,C(0,-27,13,i%2?'luxjade':'luxice')+E(-5,-33,4,3,'pearl','none'),i*360/7))+lampLens(22,'luxjade'),'glowing mushroom fey');
add('arc','Copper-caged Tesla arc','magic-crystal',2.4,2.4,()=>pipes()+C(0,0,38,'iron')+ring(31,'brass',6)+beam(4,33,'brass',4)+wheel(4,()=>P('M-9 -7L0 -29L6 -16H14L3 -1Z','luxviolet','#e8f4ff',1.8),0,0)+lampLens(14,'luxice'),'industry kana power electricity');
add('beacon','Harbour lighthouse lens','lighthouse-beacon',4,4,()=>C(0,0,46,'stone')+ring(38,'brass')+studs(12,38,3)+lampLens(32)+P('M15 -15L47 -26V26L15 15Z','brass')+E(45,0,7,25,'light')+L('M22 -10L37 -15M22 10L37 15','#8d451b',2.5),'harbour beam cone coast');
add('search','Watchtower searchlight','lighthouse-beacon',2.8,2,()=>G(-10,0,C(0,0,43,'iron')+studs(8,38,3.5)+R(-29,-29,52,58,'brass',3)+R(-22,-29,8,58,'coal',2))+P('M-3 -19L38 -37V37L-3 19Z','iron')+E(38,0,12,38,'luxice')+R(-4,-21,9,42,'brass',2),'mechanical directional spot beam');
add('veil','Invisible light source','floor-lamp',1,1,()=>ring(34,'brass')+lampLens(20)+wheel(8,()=>rod(0,-31,0,-49,'gold',4),0,0),'invisible custom map emitter',{invisible:true});
