import {art, G,C,P,R,L,E,star,poly,wheel,repeat,stud,nails,planks,flame,blossom,leaves} from './prop-ink.mjs';
import {twin,reflect,ring,ray,chain,studs,casework,jewel,gear,dial,petal,pillar,snow,wing,blade,sail,canvas,charge,districts} from './art-realms-ink.mjs';
// Local satellite views for the larger landmarks. None of these are
// baked onto the atlas. Every piece has a footprint and its own placement.
const lamps=(count,r,m='light')=>ray(count,r,C(0,0,4.7,'brass')+C(0,0,3.2,m,'#432a2a',.9));
const rough=(m,n=16,r=48)=>P(repeat(n,i=>{
  const a=i*Math.PI*2/n,l=r*(.86+.12*Math.sin(i*3+.4)+.065*Math.cos(i*1.35));
  return (i?'L':'M')+l*Math.sin(a)+' '+l*Math.cos(a);
})+'Z',m);
const roots=(t='bark',l='jade',f='berry')=>
  wheel(8,i=>G(0,0,P('M-16 -2C-12 -17 -32 -23 -24 -42C-16 -22 -3 -20 9 -26L19 -44Q22 -29 16 -18L14 -9L21 5Z',t)+
    L('M-7 -4C-1 -18 -19 -20 -21 -33M9 -21L13 -12L4 2','#ffce8b90',1.8),i%3*8,.9,i%2?1:.8),0,0)+
  ray(9,40,i=>G(0,0,leaves(0,0,i%3?.48:.42,l,6,i*32)+(i%2?'':blossom(3,3,.59,f))),25);
const splashes=(r=35,m='#e3fafe')=>ray(6,r,i=>G(0,0,L('M-9 2Q-8 -3 3 -2L8 0L12 -2',m,1.4)+C(-3,-6,1.5,m,'none'),i%2?8:-19));
const turret=(r,t='teal',m='marble',cut=8)=>G(0,0,
  poly(0,0,25,cut,m,0)+poly(0,0,22,cut,t,0)+poly(0,0,16,cut,t,0,'#2e181d',1.2)+poly(0,0,10,cut,t,0,'#361929',1.2)+
  wheel(cut,()=>L('M0 0V-21','#ffefc467',1.6)+L('M1 0V-19','#311e2e8a',1),0,0)+stud(0,0,4.2),0,r/25);
const garden=(t='stone',m='emerald',bl='berry')=>C(0,0,47,t)+ring(42,'brass',4)+C(0,0,39,m)+ray(9,36,i=>G(0,0,
  leaves(0,0,.49,'jade',6,i*29)+blossom(-3,4,.67,bl)+blossom(4,-4,.32,'pearl'),i*23));
const clockwork=(r=35)=>G(0,0,C(0,0,35,'coal')+ring(34,'brass',4)+
  G(-11,-9,gear(16,'steel'))+G(14,-12,gear(11))+G(8,11,gear(17,'brass',10))+G(-14,15,gear(9,'steel'))+
  ring(31,'iron',1.4)+studs(34,12,1.7),0,r/36);
const spreadIce=(t='ice')=>repeat(4,i=>G(-12+i*7,32-i*2,
  P('M-4 0L-10 -25L-3 -38L7 -28L8 -14L12 -1Z',t,'#354759',1.7)+
  P('M-3 -36L3 -12L-7 -22Z','#e7fffca1','none')+L('M5 -25L-7 -20M1 -20L2 -1','#e7ffff',1.35),-24+16*i,.9,i%2?.91:1.15));
const skydeck=()=>casework(86,86,'iron','brass',20)+twin(s=>G(38*s,0,R(-8,-27,16,54,'teal',6)+
  repeat(5,n=>R(-6,-19+n*8,12,6,n===1?'light':'glass',1,'#462834',1))))+
  gear(41,'brass',18)+ring(30,'steel',5)+lamps(8,28,'luxice')+turret(25,'teal','brass')+ring(12,'gold',4)+jewel('luxice',9);
const airplane=()=>P('M-51 -12L-44 -21L-9 -24H9L44 -21L51 -12L49 4L13 6H-13L-49 4Z','birch')+
  reflect(repeat(4,i=>R(11+i*9,-19.5,7,21,i%2?'teal':'silk',1,'#3f2a28',.95))+
    G(39,-7,charge('kana',8)))+
  P('M-25 43L-22 35L0 28L22 35L25 43Z','teal')+
  P('M0 47L-5 34L-11 -7L-8 -32L0 -40L8 -32L11 -7L5 34Z','brass')+
  E(0,-4,6,12,'pool')+E(-1,-6,3,7,'glass','#5d4930',1)+
  G(0,-40,R(-21,-2.5,42,5,'walnut',3)+stud(0,0,4),-12)+L('M0 22V42','#fff4d6',2);
const treehall=()=>roots()+C(0,0,37,'walnut')+wheel(8,()=>G(0,0,P('M-12 0L-14 -34L0 -39L14 -34L12 0Z','oak','#452222',1.1)+
  L('M-2 -8L-1 -35M7 -29L6 -19M-10 -31L-8 -17','#ffd99684',1.1)),0,0)+ring(32,'bark',3)+
  studs(32,16)+wheel(4,()=>G(0,-25,petal('jade'),58,.63),0,0)+C(0,0,21,'bark')+leaves(0,0,.78,'jade',10)+blossom(0,0,.84,'amber');
const ropeWalk=(t='oak',leaf='jade')=>twin(s=>chain('M-51 '+(s*31)+' Q0 '+(s*39)+' 51 '+(s*31),7,'#986131'))+
  repeat(10,i=>G(-42.75+i*9.5,Math.sin(i*8)*1.2,R(-4,-30,8.2,60,i%3?t:'pine',1.2,'#38241f',1.35)+
    L('M1 -27V-8L-1 0L0 20','#69352671',1.1)+twin(s=>stud(0,s*26,1.35)),i%2?2:-2))+
  twin(s=>G(0,s*35,chain('M-49 0Q0 '+(s*19)+' 49 0',3.3,'#c6a06b')+
    twin(n=>G(44*n,0,pillar(8,'bark')+leaves(0,0,.36,leaf,5)))));
const keep=(t,m='marble')=>casework(76,80,m,'stone',4)+casework(62,59,t,'brass',3)+
  wheel(4,()=>G(32,32,turret(16,t,m)),0,0)+G(0,35,R(-15,-8,30,17,m,3)+R(-10,-5,20,19,'walnut',1)+
  L('M-4 -1H5M-4 9H5','#301d26',2.4))+turret(25,t,m,4);
const lotusPool=()=>garden('stone','water','terra')+wheel(5,()=>G(0,-4,petal('linen'),0,.96),0,0)+
  wheel(5,()=>G(0,0,petal('terra'),0,.72),0,0,36)+jewel('amber',9,5);
const struts=(c='iron')=>wheel(4,i=>G(0,-35,R(-11,-13,22,31,c,3)+
  repeat(3,n=>R(-12,-10+n*7,24,3,'brass',1,'#492523',1))+stud(0,12,3)),0,0);
const desk=(region,kind=0)=>{
  const [,t,u]=districts[region];
  const stamp=G(0,26,charge(region,12));
  const folder=G(-17,2,R(-11,-20,22,40,'paper',1)+repeat(4,i=>L('M-7 '+(i*5-15)+'l12 1','#6b3428',1.25))+
    C(4,11,3.5,'velvet','#571f24',1),-10);
  return [
    ()=>casework(97,75,t,u)+G(0,-25,R(-28,-7,56,13,'coal',3)+repeat(7,n=>R(-24+n*7,-4,6,8,n%3?'bone':u,.4,'#43242d',.87)))+folder+G(19,5,dial(18,'paper'))+stamp,
    ()=>planks(-47,-38,94,75,7,'walnut')+R(-43,-32,86,60,t,5,u,2.1)+folder+G(24,-7,jewel('emerald',9))+G(10,9,jewel('amber',7))+G(19,19,jewel('plum',7))+stamp,
    ()=>G(0,0,casework(96,85,'stone',u,23))+G(25,1,repeat(3,n=>G(-5,17*(n-1),R(-13,-6,26,12,t,2)+nails(-10,-3,20,6,.86),n*3-6)))+folder+stamp,
    ()=>P('M-51 -21Q-51 -46 -13 -43L46 -37L53 -11L43 31L1 41L-47 34Z',t)+G(24,-8,leaves(0,0,.63,'jade',7)+blossom(1,1,.6,'pearl'))+folder+stamp,
  ][kind]();
};
const seat=(region,kind=0)=>{
  const [,t,u]=districts[region];
  const crest=G(0,-31,charge(region,14));
  const arm=G(0,2,R(-6,-22,13,56,u,5)+C(1,23,6,t)+stud(1,23,2.7));
  const seat=R(-29,-22,58,60,t,10)+R(-24,-17,48,50,'none',8,'#f2d89e67',1.6)+nails(-15,-6,30,27,1.4);
  return [
    ()=>casework(72,81,'walnut',u,13)+seat+twin(s=>G(32*s,0,arm))+P('M-39 -30Q0 -56 39 -30L34 -18H-34Z',u)+crest,
    ()=>C(0,2,43,'walnut')+C(0,2,38,u)+C(0,2,32,t)+studs(36,12)+G(0,-34,planks(-28,-5,56,10,2,'birch'))+crest,
    ()=>R(-30,20,60,24,u,6)+seat+reflect(G(34,0,arm)+G(36,-27,petal(t),28,.85))+crest,
    ()=>G(0,2,poly(0,0,50,8,u,22.5)+poly(0,0,43,8,t,22.5))+twin(s=>G(31*s,1,arm))+seat+crest,
  ][kind]();
};
const booth=(k,n,title)=>[
  ['seat',n,1.65,1.75,()=>seat(k,Object.keys(districts).indexOf(k)%4),'chair','furniture seat hall'],
  ['office',title,3.05,1.9,()=>desk(k,(Object.keys(districts).indexOf(k)+Math.floor(Object.keys(districts).indexOf(k)/4))%4),'desk','work desk office document station'],
];

export const uplands={
  kana:[
    ['sky-lift','Sky Tower lift',5.8,5.8,skydeck,'lift','steam brass dungeon elevator tower',{light:'orb',effect:'cogs',mechanism:'passage'}],
    ['ornithopter','Brass-wing mail plane',7.4,6.6,airplane,'aircraft','aerodrome aviation aircraft wood propeller'],
    ['frozen-engine','Engine under blue ice',3.6,3.4,()=>struts()+clockwork(39)+G(-14,4,spreadIce(),-38,.98)+G(13,0,spreadIce(),34,.82)+G(-15,19,snow(6,14)),'machine','freeze frost broken boiler steampunk',{effect:'mist'}],
    ...booth('kana','Engineer’s sprung chair','Flight dispatcher’s console'),
  ],
  graindonedain:[
    ['citadel','Seven-spire crystal castle',8.4,8.4,()=>rough('slate',13,48)+C(0,0,41,'marble')+ray(6,34,i=>G(0,0,jewel('crystal',18),0,.87,1.12))+ring(23,'gold',3)+jewel('luxice',21),'castle','elf giant crystal palace peak mountain',{light:'magic-crystal',effect:'crystal'}],
    ['bough','Crown of the elders',6.9,6.9,treehall,'platform','treehouse tree elven elevated bough',{structure:'platform',walkable:true,elevation:10}],
    ['sky-walk','Suspension walk',7.8,2.6,()=>ropeWalk(),'bridge','hanging bridge rope crossing',{structure:'bridge',walkable:true,elevation:10}],
    ...booth('graindonedain','High bough council seat','Gem grader’s worktop'),
  ],
  granda:[
    ['crater','Palace of the caldera',7.1,7.1,()=>rough('coal',18,54)+rough('terra',16,49)+rough('fire',14,43)+
      ray(5,31,i=>G(0,0,turret(15,'terra','slate',6)))+turret(25,'terra','gold')+G(0,-2,jewel('fire',10)),'palace','volcanic lava castle island',{light:'forge',effect:'embers'}],
    ['pool','Hibiscus spa pool',4.2,3.9,lotusPool,'pond','tropical spa lotus hot spring garden',{effect:'steam'}],
    ['canopy','Striped beach parasol',3.9,3.9,()=>wheel(12,i=>P('M0 0L-13 -45Q0 -57 13 -45Z',i%2?'terra':'linen','#773626',1.4)+L('M0 0L-10 -41M-10 -41Q0 -49 10 -41','#fff8e08c',1.7)+C(0,-33,1.4,i%2?'linen':'terra','none'),0,0)+blossom(0,0,1.42,'berry')+stud(0,0,4),'parasol','beach holiday hotel resort'],
    ...booth('granda','Palm verandah seat','Resort guest book'),
  ],
  ahenia:[
    ['rook','Blue pennant keep',5.1,5.4,()=>keep('blue'),'keep','small castle medieval walls'],
    ['fair','Pilgrim’s flower well',3.5,3.1,()=>garden('stone','pool','red')+ring(26,'stone',7)+splashes(18)+chain('M-25 -1H25',6,'#83472a')+E(7,3,9,11,'oak')+E(7,0,8,7,'water'),'well','town square medieval well',{effect:'ripple'}],
    ['toll','Watch gate',5.2,1.2,()=>casework(99,59,'walnut','steel')+repeat(7,i=>R(-34+10*i,-32,7,64,'iron',1))+twin(s=>G(39*s,0,turret(16,'blue','marble',6)))+G(0,2,charge('ahenia',16)),'gate','portcullis door wall checkpoint',{buildKind:'door'}],
    ...booth('ahenia','Oak court chair','Watch captain’s ledger'),
  ],
  akhmedella:[
    ['palace','Palace of hammered gold',9.4,8.2,()=>casework(83,83,'red','gold',7)+poly(0,0,51,8,'gold',22.5)+
      ray(8,37,i=>G(0,0,turret(14,'gold','brass',10)))+C(0,0,26,'gold')+ring(22,'brass',3)+star(0,0,20,'amber',10)+G(0,-1,jewel('emerald',11,8)),'palace','golden court castle treasury rich'],
    ['shack','Mended lower city shack',4.8,4,()=>G(0,0,planks(-43,-40,86,80,7,'bark')+R(-4,-44,8,87,'leather',2)+G(-21,0,R(-16,-32,33,57,'straw',1)+repeat(6,i=>L('M'+(-14+i*5)+' -30V24','#9f5d3187',2)),7)+G(17,4,planks(-18,-28,36,59,5,'walnut'),-8)+G(1,-2,R(-36,-6,72,12,'oak',1)+nails(-32,-3,64,6,1.2),18),-4),'roof','poor residential slums shanty roof',{structure:'roof',elevation:10}],
    ['steps','Stair of offerings',3.8,4.2,()=>repeat(7,i=>G(0,i*12-36,casework(49+i*9,16,i<3?'marble':'stone',i<3?'gold':'brass',1.8)))+R(-10,-43,20,86,'red',1,'#f2c466',1.8)+charge('akhmedella',9),'stairs','gold tiers stairs palace',{structure:'stairs',elevation:5,walkable:true}],
    ...booth('akhmedella','Throne of gold leaf','Steward’s tribute table'),
  ],
  nym:[
    ['ridge','House of the high passes',5.6,4.1,()=>rough('ice',15,54)+G(-14,-27,spreadIce('crystal'),-17,.82)+G(17,-24,spreadIce('ice'),28,.86)+G(-8,7,turret(24,'blue','porcelain',4))+G(13,17,turret(16,'slate','ice',4)),'mountain','glacier high trail watchtower'],
    ['buoy','Ice harbour bell',2.1,2.1,()=>C(0,0,48,'water')+splashes(36)+ring(28,'ice',7)+ray(4,27,G(0,0,jewel('slate',6)))+E(0,-1,18,22,'brass')+C(0,0,13,'luxice')+star(0,-1,9,'pearl',6),'buoy','dock ocean signal bell',{light:'ice-prism',effect:'ripple'}],
    ['winch','Cliff lift winch',3.2,2.8,()=>G(0,0,planks(-46,-37,92,74,7,'walnut'))+twin(s=>G(s*37,0,R(-7,-41,14,82,'iron',3)+stud(0,-35,3)+stud(0,35,3)))+gear(31)+G(12,1,chain('M-29 -11L16 9L29 37',6,'#6f5948'))+G(-10,1,snow(5,13)),'machine','harbour lift cable crane winch',{effect:'cogs',mechanism:'switch'}],
    ...booth('nym','Navigator’s fur stool','Avalanche station'),
  ],
};
const cathedral=()=>G(0,0,
  casework(40,100,'marble','brass',5)+casework(86,37,'marble','gold',8)+
  twin(s=>G(41*s,0,turret(13,'marble','gold',8))+G(0,s*41,turret(13,'marble','gold',8)))+
  G(0,0,poly(0,0,34,8,'marble')+ray(12,26,P('M-3 -4L0 -8L4 -5L0 3Z','glass','gold',1.2))+
    star(0,0,23,'gold',12)+jewel('light',13,8)),45);
const gondola=(t='blue')=>P('M-52 -4Q-43 -4 -33 -14Q-14 -36 32 -17Q50 -7 53 7Q28 -1 17 13Q-22 33 -52 -4Z','walnut')+
  P('M-43 -3Q-8 -37 41 -1Q6 24 -43 -3Z',t)+G(0,-2,R(-17,-18,28,33,'mahogany',7,'#f8cb7e')+R(-14,-16,23,29,t,6)+
  charge('holy',9),12)+E(23,-4,7,9,'paper')+G(17,5,chain('M-3 -35L5 26',3,'#b67e4e')+P('M2 25L8 21L12 36L5 42Z','oak'),-34);
const orbit=(tone,glow)=>G(0,0,ring(41,'brass',3.3)+star(0,0,52,'gold',10)+ring(30,tone,4)+
  ray(10,32,C(0,0,4,tone)+stud(0,0,2.1),18)+jewel(glow,25,10));
const redSpire=()=>rough('wine',21,54)+ring(36,'coal',6)+
  wheel(7,()=>G(0,-33,P('M-9 13L-12 0L-4 -21L0 -10L6 -16L11 7L4 13Z','iron')+
  L('M-6 7L-3 -14L3 5','#9ebdd0',1.15)+C(2,5,2,'berry')),0,0)+turret(29,'coal','iron',7)+
  G(0,0,jewel('luxrose',10));
const brokenBlade=()=>rough('stone',16,49)+wheel(9,i=>G(0,-26,L('M-1 16L4 4L-1 -5L7 -15L4 -21','#2c2230',2.4)+
  L('M0 16L5 4L0 -4L8 -14L5 -20','#d6f9fa',1.2),i%4,1,i%3?.86:1.04),0,0)+
  G(0,-7,blade(56,true),178)+G(-27,20,P('M-8 -9L3 -13L5 2L8 15L-6 11L-3 2Z','steel')+
    L('M-2 7L2 -12','#fff8e6',2),23);
const fireflyTree=()=>roots('walnut','teal','ice')+G(0,-1,turret(32,'blue','ice',4))+
  G(-15,-10,R(-11,-15,22,30,'walnut',4)+R(-7,-12,14,24,'light',1)+L('M-8 0H8M0 -12V12','#64402a',1.6),26)+lamps(10,37,'luxjade');
const steelBridge=(t='iron',u='walnut')=>casework(101,83,u,t,2)+planks(-46,-32,92,64,7,u)+
  twin(s=>G(0,s*36,R(-52,-6,104,12,t,2)+repeat(8,i=>G(-42+12*i,0,stud(0,0,2.6)))))+
  G(0,0,twin(s=>chain('M'+(-36*s)+' -21L'+(36*s)+' 21',3.8,'#718992')));
const redGate=()=>twin(s=>G(28*s,2,pillar(15,'stone',8,'red')))+
  R(-51,-24,102,18,'red',4)+P('M-54 -38Q0 -17 54 -38L47 -21Q0 -12 -47 -21Z','coal')+
  R(-47,8,94,10,'mahogany',3,'#62301d',2)+twin(s=>G(29*s,0,R(-8,-20,16,50,'red',3)+
    G(0,29,casework(21,16,'coal','gold'))))+
  chain('M-18 17Q0 33 18 17',3,'#c7ab74')+R(-8,-16,16,21,'coal',2,'gold')+charge('xinagaom',7);
const carvedStairs=(t,m)=>repeat(8,i=>G(0,-41+i*12,
  R(-37,-6,74,13,i%2?t:m,1.3)+L('M-31 -3H31','#ededda96',1.2)))+
  twin(s=>G(s*37,0,R(-5,-44,10,88,'walnut',3)+twin(x=>G(0,x*42,pillar(8,m,6,t)))));
const gargoyle=(m='iron')=>reflect(G(2,-10,P('M0 -4C2 -29 25 -45 39 -33C27 -24 42 3 48 4L23 10L7 36L0 29Z',m)+
  L('M39 -32Q11 -34 3 -8M28 -24L44 1L12 -8M7 25L6 -15','#d4e6d3',1.1)))+
  P('M-23 -20L-12 -7L0 -10L12 -7L23 -20L17 6L23 15L10 19L6 40H-6L-10 19L-23 15L-17 6Z',m)+
  reflect(P('M5 8L18 2L9 14L3 13Z','luxrose')+P('M9 35L20 21L21 33L6 44Z','steel'))+P('M-7 19H7L0 27Z','coal');
export const basin={
  holy:[
    ['basilica','White clay cathedral',8.4,8.4,cathedral,'cathedral','clay shrine church canal cathedral dome',{light:'chandelier',effect:'sunbeam'}],
    ['helios','Wheel of the sun',4.4,4.4,()=>orbit('marble','light'),'sun','giant floating rotating sun crystal sacred',{light:'bonfire',effect:'spin',layer:'detail'}],
    ['canal','Canal procession barge',5.75,2.3,()=>G(0,0,gondola('marble'),0,1,1.32),'boat','canal barge clay priest river transport'],
    ...booth('holy','Cantor’s seat','Scribe’s marble lectern'),
  ],
  rain:[
    ['big-bell','Blackwood clock tower',4.25,4.25,()=>casework(79,79,'walnut','brass')+twin(s=>G(0,32*s,chain('M-43 0H43',4,'#352f2d')))+
      wheel(4,()=>G(36,36,turret(13,'iron','brass',5)),0,0)+clockwork(38)+dial(29,'paper',132),'clock','victorian clock tower steeple',{effect:'clock'}],
    ['gutter','Rainwater drain',3.6,2.3,()=>rough('water',20,49)+splashes(33)+G(1,0,casework(65,67,'coal','iron')+
      repeat(6,i=>R(-24+i*9,-26,4,52,'iron',.4,'#25151c',1)),5),'drain','gutter rain puddle sewer storm',{layer:'rug',effect:'splash'}],
    ['umbrella','Forgotten umbrella',1.6,1.8,()=>chain('M-19 -16L7 36Q21 61 34 40',5,'#613426')+G(-6,-6,
      poly(0,0,46,8,'blue',22.5)+wheel(8,i=>P('M0 0L-17 -41Q0 -36 17 -41Z',i%3===0?'teal':'blue','#c6b896',1.25),0,0)+stud(0,0,5),13),'parasol','park rain umbrella wood',{effect:'rain'}],
    ...booth('rain','Detective’s leather seat','Constable’s case notes'),
  ],
  blood:[
    ['iron','Blacksteel watch',6.9,6.9,redSpire,'tower','city pool iron tower crime',{light:'orb',effect:'embers'}],
    ['sump','Crimson tide',5.8,5.6,()=>rough('wine',21,53)+rough('#821c35',17,39)+G(-6,8,E(0,0,22,13,'#391528','none'))+
      splashes(32,'#f77a83')+repeat(7,n=>G(Math.cos(n*5)*22,Math.sin(n*5)*21,C(0,0,n%2?3:5,'berry','#471226',1.2)+C(-1,-1,1,'#ffb386','none'))),'pool','blood lake river surface crime dark',{layer:'rug',effect:'bubbles'}],
    ['gargoyle','Listener in the eaves',2.3,2.3,()=>gargoyle(),'ward','dark steel gargoyle roof spy',{light:'orb',mechanism:'puzzle'}],
    ...booth('blood','Knife-arm club chair','Fence’s pay office'),
  ],
  leinum:[
    ['cabin','Frost lantern cabin',4.8,4.8,fireflyTree,'roof','wood snowy cottage winter lodge firefly',{structure:'roof',elevation:10,light:'firefly-jar',effect:'fireflies'}],
    ['swarm','Lantern shepherd’s swarm',3.7,3.8,()=>repeat(9,i=>G((i%3-1)*32+Math.sin(i*3)*6,(Math.floor(i/3)-1)*33+Math.cos(i*2)*4,
      reflect(G(3,-1,E(0,-4,4,9,'ice','#427858',1),34))+E(0,4,4.8,8,'luxjade','#506335',1)+C(0,-5,3,'bark'),i*137,.84+(i%3)*.11)),'light','firefly floating winter lights',{light:'firefly-jar',effect:'fireflies',layer:'detail'}],
    ['sledge','Pelts on a snow sledge',3.6,2,()=>twin(s=>G(0,31*s,chain('M-45 0H35Q48 0 46 -9',5,'#8e4835')))+G(-6,0,planks(-37,-27,74,54,5,'pine'))+
      G(-10,-5,R(-22,-18,45,36,'linen',8)+R(-16,-13,31,26,'bone',9)+twin(s=>R(9*s-2,-19,4,38,'leather',1)),12)+G(22,4,snow(6,13)),'sledge','snow pelt transport sleigh'],
    ...booth('leinum','Fleece kitchen seat','Firefly keeper’s log'),
  ],
  xinagaom:[
    ['vermillion','Vermilion winter gate',4.6,1.15,redGate,'gate','border japanese torii shrine entrance snow',{buildKind:'door',arch:true,doorState:'open'}],
    ['sundered','Shattered guard bridge',5.3,2.5,()=>steelBridge('red','bark')+P('M-20 -32L-9 -5L-13 9L-4 32L-6 12L9 -6L8 5L24 -32Z','coal')+
      G(18,9,snow(6,18))+G(-27,-2,blade(26,true),39),'bridge','war damage broken boards river crossing',{structure:'bridge',walkable:true,elevation:5}],
    ['frost-drum','Winter war drum',1.8,1.8,()=>C(0,0,46,'velvet')+ring(40,'iron',4)+studs(40,16)+C(0,0,34,'linen')+G(0,0,charge('xinagaom',19))+
      twin(s=>G(11*s,0,chain('M0 1V37',4,'#7d4426')+C(0,-1,5.2,'walnut'),s*26)),'drum','winter army instrument war'],
    ...booth('xinagaom','Shogun’s red camp chair','Quartermaster’s orders'),
  ],
  satus:[
    ['sword','Fallen colossus blade',6.9,8.8,brokenBlade,'monument','sword ancient broken mountain ruins'],
    ['ascent','Pilgrim’s ascent',2.8,4.1,()=>carvedStairs('slate','stone'),'stairs','cliff pass path pilgrims stairs',{structure:'stairs',elevation:5,walkable:true}],
    ['wind-shelter','Highland wind shelter',3.8,3.7,()=>rough('slate',13,50)+G(-5,0,
       P('M-35 33L-23 -36L7 -41L45 -33L34 38L0 27Z','straw')+G(2,-3,planks(-30,-10,60,21,2,'walnut'),69))+
       G(-23,17,leaves(0,0,.62,'moss')),'shelter','poor mountain shelter roof straw',{structure:'roof',elevation:10}],
    ...booth('satus','Pilgrim’s stone seat','Caretaker’s rough desk'),
  ],
};
const eyeOfWater=()=>rough('pool',24,52)+wheel(5,i=>G(0,0,P('M-42 -12Q-44 -52 1 -49Q21 -48 32 -33Q-7 -50 -25 -21L-31 6Z',i%2?'glass':'water','#202640',1.7)+
 L('M-36 -16Q-32 -48 9 -43','#c9ecee',2.2)),0,0)+ring(24,'iron',3.3)+C(0,0,22,'coal')+C(0,0,19,'#101019')+C(0,0,9,'#03060a')+
 ray(7,28,star(0,0,3,'pearl'));
const coalWorks=()=>struts('slate')+casework(73,76,'iron','brass')+G(20,0,repeat(3,i=>G(0,-25+25*i,
  C(0,0,12,'iron')+C(0,0,8,'coal')+C(0,0,4,'fire'))))+G(-14,0,
  R(-15,-29,30,58,'mahogany',8)+repeat(7,i=>R(-12,-25+i*7,24,6,i%2?'amber':'fire',1,'#48262a',1))+gear(15));
const island=()=>rough('straw',18,51)+ray(5,32,i=>G(0,0,leaves(0,0,.7,'jade',8,i*17)+blossom(3,3,.6,'red')))+
  C(0,0,31,'bark')+wheel(10,i=>P('M0 0L-10 -25L-5 -32L0 -29L6 -34L11 -25Z',i%2?'birch':'straw','#63372e',1),0,0)+C(0,0,15,'teal')+charge('zenopolitan',10);
const coral=(u,t)=>wheel(7,i=>G(0,-10,
  L('M2 5Q-10 -12 -3 -20L-9 -32M-3 -20L-1 -23L6 -28M-4 -9L10 -23L14 -19','#3d2930',8)+
  L('M2 5Q-10 -12 -3 -20L-9 -32M-3 -20L-1 -23L6 -28M-4 -9L10 -23L14 -19',i%2?u:t,5)+
  C(-9,-32,3,'pearl','#7a5042',1),0,.87,i%2?1.03:.78),0,0)+leaves(0,0,.55,'teal');
const gun=()=>R(-20,-8,40,52,'walnut',3)+
  twin(s=>G(s*23,8,R(-8,-28,16,56,'bark',2.5)+repeat(6,i=>R(-9,i*9-24,18,4,'steel',.9,'#41232d',1))))+
  G(0,-9,R(-13,-36,26,74,'iron',9)+repeat(3,i=>R(-16,i*27-36,32,8,'brass',1))+R(-9,-42,18,5,'coal',3))+
  G(0,20,charge('dashnormantica',9));
const practice=()=>casework(87,86,'violet','brass',14)+G(-22,1,
    R(-14,-33,28,66,'paper',1)+repeat(6,i=>L('M-11 '+(i*5-27)+'h20','#533925',1.2))+G(0,16,charge('vernie',11)))+
  G(14,-7,C(0,0,23,'iron')+ring(19,'brass',3)+C(0,0,15,'luxviolet')+star(0,0,11,'pearl',5))+G(21,27,jewel('emerald',9));
export const coast={
  lilium:[
    ['nocturne','Dark tower of the hollow',6.9,6.9,()=>poly(0,0,52,10,'marble')+ray(10,38,i=>G(0,0,jewel('crystal',12),0,.81,1.3))+ring(26,'slate',6)+turret(29,'coal','violet',10)+
      G(0,0,jewel('luxviolet',10,5)),'tower','white crystal central dark tower',{light:'magic-crystal',effect:'fairies'}],
    ['fairy','Bloom of the lantern fairies',2.4,2.4,()=>leaves(0,0,1.18,'teal')+ray(6,32,blossom(0,0,1.5,'porcelain'))+lamps(6,32,'luxviolet')+charge('lilium',22),'flower','fairies flower magic night',{light:'crystals',effect:'fairies'}],
    ['oracle','Moonwell of glass',3.45,3.8,()=>C(0,0,44,'marble')+ring(39,'crystal',5)+C(0,0,34,'pool')+ray(7,37,G(0,0,jewel('ice',10,5)))+splashes(20)+G(0,0,charge('lilium',14)),'well','magical fountain water temple shrine',{effect:'ripple'}],
    ...booth('lilium','Mother-of-pearl seat','Glimmer court register'),
  ],
  vernie:[
    ['sink','The inverted sea',7.9,7.9,eyeOfWater,'portal','giant hole dungeon water sea whirlpool passage',{effect:'portal',mechanism:'passage',layer:'rug'}],
    ['hall','School of the wandering eye',5.7,5.7,()=>casework(75,84,'mahogany','gold')+turret(39,'violet')+G(28,27,turret(22,'violet'))+
      G(-29,-25,turret(22,'blue'))+G(0,0,C(0,0,20,'coal')+charge('vernie',16)),'school','magic school wizard college academy'],
    ['apparatus','Elementary levitation station',3.2,2.6,practice,'desk','wizard academy spell experiments student',{light:'crystals',effect:'arcana'}],
    ...booth('vernie','Lecturer’s plum seat','Old city tutorial desk'),
  ],
  purlpurn:[
    ['red-leaves','Autumn court canopy',6.7,6.7,()=>roots('bark','terra','amber')+G(0,0,keep('terra','gold'),25,.62)+G(-8,26,charge('purlpurn',15)),'platform','autumn tree castle walk platform',{structure:'platform',walkable:true,elevation:10,effect:'leaves'}],
    ['walkway','Festival bough bridge',6.9,2.1,()=>ropeWalk('mahogany','terra')+G(-9,-17,charge('purlpurn',9))+G(13,6,charge('purlpurn',11)),'bridge','treehouse crossing village',{structure:'bridge',walkable:true,elevation:10}],
    ['cider','Crimson apple press',3,2.6,()=>casework(98,89,'walnut','brass')+G(-19,0,E(0,0,21,34,'bark')+repeat(13,i=>G(12*Math.cos(i*2.7),19*Math.sin(i*1.59),C(0,0,6,i%3?'red':'amber','#5e2422',1.2)+L('M-3 -2L-2 -3','#fff1bb',1.3))))+
      G(20,0,R(-13,-29,26,58,'oak',2)+twin(s=>R(-16,s*17-4,32,8,'steel'))+dial(13)),'machine','cider tavern autumn apples'],
    ...booth('purlpurn','Acorn-backed stool','Canopy tax desk'),
  ],
  zenopolitan:[
    ['palm','Pavilion of the beast clans',6.6,6.4,island,'hall','beastfolk palm hut island tropical council'],
    ['reef','Crown of talking coral',3.7,3.7,()=>coral('#db6653','#f0a33d')+G(2,-4,jewel('luxjade',12)),'coral','private passage ocean reef sea creatures',{light:'firefly-jar',effect:'bubbles'}],
    ['shark','Outrigger with a shark prow',6.4,2.95,()=>G(0,-12,gondola('teal'),-4,.93,1.38)+
      twin(s=>G(23*s,10,chain('M0 -19L4 22',4,'#c38f4f')))+P('M-39 26Q-5 38 41 22Q32 47 -1 44Q-32 44 -39 26Z','bone')+
      G(-13,-14,charge('zenopolitan',12))+G(29,-14,P('M-8 -10L8 -21L5 -12L22 -3L13 7L-10 5Z','slate')+C(7,-7,2.2,'pearl')),'boat','dock beastfolk canoe fishing shark'],
    ...booth('zenopolitan','Shell-backed clan seat','Reef guide’s chart desk'),
  ],
  dashnormantica:[
    ['works','Boilers of the arms district',5.4,5.2,coalWorks,'machine','steam weapon works factory arms boiler',{light:'forge',effect:'steam'}],
    ['gun','Dockside siege howitzer',3.6,4.7,gun,'cannon','gun cannon weapons artillery steampunk fort'],
    ['turntable','Rail yard turntable',6,6,()=>C(0,0,48,'walnut')+clockwork(47)+G(0,0,repeat(12,i=>R(-45+i*8,-23,5,46,'walnut',1))+
      twin(s=>R(-53,s*11-3,106,6,'steel',1)),-13)+G(0,0,charge('dashnormantica',8)),'track','station railroad steam switch tracks',{layer:'rug',effect:'cogs',mechanism:'switch'}],
    ...booth('dashnormantica','Riveted foreman’s chair','Harbour manifests'),
  ],
};
