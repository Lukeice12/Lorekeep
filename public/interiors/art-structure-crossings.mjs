import {art,R,C,E,P,L,G,wheel,repeat,star,poly,stud,nails,planks,roundWood} from './prop-ink.mjs';
import {edge,pale,dark,pair,pins,ring,trim,panel,seal,register} from './art-structure-kit.mjs';

export const crossings = [];
const crown = (n,r,draw,offset=0) => wheel(n,i=>G(0,-r,draw(i)),0,0,offset);
const stone = t => ['stone','slate','marble','ice'].includes(t);
const metal = t => ['brass','iron','steel'].includes(t);
const timber = t => !stone(t)&&!metal(t);
function column(k,t) {
  let layers;
  if (['cut-post','mooring','timber-pier','bamboo-post','pine-pile'].includes(k)) {
    if(k==='cut-post')layers=roundWood(0,0,45,t)+ring(37,'#835630',3);
    if(k==='mooring')layers=roundWood(0,0,36,t)+repeat(3,i=>ring(37+4*i,'#cf985b',3))+
      G(25,27,R(-12,-7,24,14,'straw',6)+L('M-6 -6V6M0 -6V6M6 -6V6',edge,1),44);
    if(k==='timber-pier')layers=panel(-39,-39,78,78,t,'iron')+planks(-28,-28,56,56,4,t)+nails(-32,-32,64,64,4)+
      pair(s=>G(0,0,R(-39,-5,78,10,'iron',2),45*s))+stud(0,0,6);
    if(k==='bamboo-post')layers=crown(7,28,()=>C(0,0,12,t)+C(0,0,8,'moss'))+C(0,0,17,t)+C(0,0,12,'moss')+
      ring(41,'#ca9451',4);
    if(k==='pine-pile')layers=G(0,0,repeat(2,j=>repeat(2,i=>roundWood(i*40-20,j*40-20,20,t))))+nails(-20,-20,40,40,4);
  } else if (['doric','ionic','acanthus','obelisk','obelisk-flame','lotus-column','dwarf-pillar'].includes(k)) {
    layers=panel(-36,-36,72,72,t,k==='dwarf-pillar'?'brass':'#ece0bb')+
      G(0,0,poly(0,0,42,k==='dwarf-pillar'?8:4,t,0,edge,2));
    if(k==='doric')layers+=C(0,0,32,t)+ring(27,'#f3d9b3',3)+
      crown(18,23,()=>R(-1.6,-4,3.2,9,'#7a6656',1,edge,.7))+C(0,0,17,t);
    if(k==='ionic')layers+=C(0,0,29,t)+ring(23,'#b89871',2)+
      crown(4,42,()=>C(0,0,11,t)+L('M-7 6A9 9 0 1 1 7 3Q4 10 -2 6T-1 -3Q5 -3 3 2L0 2','#765844',2),45);
    if(k==='acanthus'||k==='lotus-column') {
      const lotus=k==='lotus-column';
      layers+=crown(lotus?8:12,17,()=>P('M0 9Q-14 -7 0 -25Q14 -6 0 9Z',lotus?'jade':'marble',edge,1.5)+
        L('M0 7V-18M0 -4L5 -12M0 -9L-4 -14',lotus?pale:'#826856',1.25));
      layers+=seal(lotus?'rose':'sun','gold',16);
    }
    if(k==='obelisk'||k==='obelisk-flame')layers+=wheel(4,i=>P('M0 0L-25 -25H25Z',i%2?t:i===2?'#40303b':'#d2ba92',edge,1.5),0,0)+
      (k==='obelisk-flame'?seal('eye','gold',14)+nails(-30,-30,60,60,4):'');
    if(k==='dwarf-pillar')layers+=poly(0,0,35,8,'iron',22.5)+crown(8,28,()=>stud(0,0,3.8))+seal('rune','brass',21);
  } else {
    layers=C(0,0,44,t)+ring(38,metal(t)?'#efc978':'#79646b',3);
    if(k==='iron-pipe')layers+=C(0,0,31,'coal')+crown(10,35,()=>stud(0,0,3))+pair(s=>R(-26,s*12-3,52,6,'steel',1));
    if(k==='clock-column')layers+=crown(8,35,()=>stud(0,0,3.5))+seal('gear','iron',33);
    if(k==='ice-pillar'||k==='gem-pillar')layers+=crown(k==='ice-pillar'?6:8,19,()=>poly(0,0,20,4,t,0,edge,1.5,.57*20))+
      seal(k==='ice-pillar'?'star':'gem','steel',18);
    if(k==='burial-pillar')layers+=crown(5,25,()=>seal('skull','stone',12))+C(0,0,14,'coal');
    if(k==='broken-column')layers+=P('M-29 -14L-14 -28L8 -10L22 -22L30 6L14 17L4 29L-29 15Z','stone')+
      L('M-22 -15L-6 4L-13 12M-6 4L8 4L16 18',edge,2.4)+
      repeat(6,i=>G(0,0,poly(0,-22+i,6+i%3,5,i%2?t:'stone'),i*50));
    if(k==='serpent-pillar')layers+=ring(26,'#59825b',7)+
      L('M-8 -22Q-42 6 -4 17Q30 18 14 -6Q0 -22 -12 -3','#c1cc71',7)+seal('eye','jade',11);
    if(k==='star-pillar')layers+=poly(0,0,36,16,'gold',0,edge,1,25)+seal('moon','blue',24);
  }
  return art(112,112,G(56,56,layers));
}
register(crossings,'Pillars & supports','column',[
  ['cut-post','Oak heartwood post','oak',.85,.85,'timber column'],
  ['mooring','Rope-bound bollard','walnut',1,1,'dock ship column'],
  ['timber-pier','Iron-strapped pier','oak',1.2,1.2,'timber column'],
  ['bamboo-post','Bundle column','bamboo',1,1,'japanese'],
  ['pine-pile','Four-pile support','pine',1.3,1.3],
  ['doric','Doric drum column','stone',1.45,1.45,'temple'],
  ['ionic','Ionic scroll column','marble',1.55,1.55,'temple'],
  ['acanthus','Acanthus capital','marble',1.5,1.5,'temple'],
  ['lotus-column','Lotus capital','stone',1.5,1.5,'temple'],
  ['obelisk','Basalt obelisk','slate',1.65,1.65,'desert'],
  ['obelisk-flame','Watchers’ obelisk','slate',1.7,1.7,'cult eye'],
  ['dwarf-pillar','Dwarven hold pillar','stone',1.6,1.6],
  ['iron-pipe','Riveted pipe support','iron',1.1,1.1,'factory'],
  ['clock-column','Gearshaft column','brass',1.35,1.35,'steampunk factory'],
  ['ice-pillar','Ice spire column','ice',1.4,1.4,'snow'],
  ['gem-pillar','Prism spire column','crystal',1.5,1.5],
  ['burial-pillar','Reliquary column','slate',1.6,1.6,'bone dungeon'],
  ['broken-column','Shattered column base','slate',1.45,1.45,'ruins rubble',{blocksSight:false,cover:'half'}],
  ['serpent-pillar','Serpent temple pillar','stone',1.6,1.6,'jungle'],
  ['star-pillar','Lunar observatory pillar','marble',1.5,1.5,'celestial'],
],column,{blocksMove:true,blocksSight:true,cover:'three-quarters'});

function stairs(k,t) {
  const helix=k.startsWith('helix');
  if (helix) {
    const n=k==='helix-iron'?17:k==='helix-wood'?12:14;
    const step = G(0,0,P(`M-3 -8L-11 -46Q0 -50 ${k==='helix-wood'?14:10} -46L3 -8Z`,t,edge,1.2)+
      L('M-1 -12L-7 -44',pale,.98)+(metal(t)?stud(0,-39,2):''),0,.87,1);
    return art(110,110,G(55,55,C(0,0,50,'coal')+repeat(n-2,i=>G(0,0,step,i*360/n))+
      ring(48,metal(t)?'#c0945b':'#735037',3)+C(0,0,10,t)+stud(0,0,4)+
      (k==='helix-stone'?crown(8,47,()=>C(0,0,3,'marble',edge,1)):'')));
  }
  const ladder = k.includes('ladder'), double = k==='return-stair', count=double?16:ladder?8:10;
  const handrails = (x,y,w,length,material) => pair(s=>G(x+s*w/2,y,
    R(-4,0,8,length,material,2)+repeat(3,j=>G(0,4+j*(length-8)/2,C(0,0,6,material)+stud(0,0,2.5)))));
  const flight = (width,stepCount,height) => repeat(stepCount,i=>{
    const f=i/(stepCount-1), h=height/stepCount;
    const w=width*(k==='fan-stair'?.58+f*.42:k==='ruin-stair'?.83+Math.sin(i*7)*.15:1);
    const y=i*h;
    let step = R(-w/2,y,w,h*(ladder?.44:1),t,1,edge,1.4)+L(`M${-w/2+2} ${y+2}h${w-4}`,pale,1.1);
    if(!ladder) step+=R(-w/2,y,w,h,'#101020'+Math.round(104*(1-f)).toString(16).padStart(2,'0'),0,'none');
    if (k==='ruin-stair')step+=L(`M${w*.23-i*4} ${y}l-9 5 4 3 -8 ${h-8}`,edge,1.4);
    if (k==='carpet-stair'||k==='royal-stair')step+=R(-w*.26,y,w*.52,h,k==='royal-stair'?'blue':'velvet',0,edge,.8)+
      pair(s=>L(`M${s*w*.235} ${y}v${h}`,'#edc473',1.5));
    if (k==='open-stair'||k==='iron-ladder')step+=pair(s=>stud(s*w*.42,y+3,1.8));
    if (k==='band-stair')step+=R(-w*.4,y+h*.63,w*.8,2,'brass',.5,edge,.5);
    if (k==='prism-stair')step+=pair(s=>poly(s*w*.33,y+h*.5,5,4,'crystal',0,edge,.7));
    return step;
  });
  let body = ladder ? '' : R(8,5,104,158,'coal',3);
  if(double) {
    body+=G(35,29,flight(45,9,130))+G(85,159,flight(45,9,130),180)+
      panel(11,7,98,22,t)+R(56,26,8,138,'brass',2);
  } else if (ladder) {
    body=G(60,12,flight(66,count,154));
    if(k==='rope-ladder')body+=pair(s=>G(60+s*30,0,trim('M0 5Q-4 45 0 85T0 163','#c69352',4)+
      repeat(8,i=>E(0,15+i*19.25,4,4,'straw',edge,1))));
    else body+=handrails(60,4,64,160,t);
  } else {
    body+=G(60,6,flight(98,count,155));
    if(k==='royal-stair'||k==='open-stair'||k==='temple-stair'||k==='quay-stair')
      body+=handrails(60,5,100,158,k==='royal-stair'?'gold':t);
    if(k==='temple-stair')body+=pair(s=>G(60+s*46,149,seal('sun','gold',12)));
    if(k==='quay-stair')body+=pair(s=>G(60+s*44,18,seal('anchor','brass',10)));
    if(k==='fan-stair')body+=pair(s=>trim(`M${60+s*31} 6L${60+s*52} 162`,'#deaa68',6));
  }
  return art(120,170,body);
}
register(crossings,'Stairs & ladders','stairs',[
  ['helix-stone','Spiral keep steps','stone',2.4,2.4],['helix-iron','Cast iron spiral','iron',2.1,2.1],
  ['helix-wood','Oak winding stair','oak',2,2],['return-stair','Switchback stairwell','stone',2.9,3.6],
  ['fan-stair','Flared marble steps','marble',3.3,3.4],['ruin-stair','Crumbling descent','slate',2.2,3.5],
  ['carpet-stair','Red runner stairs','walnut',2.2,3.5,'tavern'],['royal-stair','Palace blue staircase','marble',3,4],
  ['open-stair','Iron gallery stairs','iron',1.7,3.5,'factory'],['band-stair','Brass nosing stairs','oak',2,3],
  ['prism-stair','Glass sanctuary steps','ice',2,3.5,'crystal'],['temple-stair','Sun court steps','stone',3,4],
  ['quay-stair','Quayside steps','walnut',2.5,3.5],['rope-ladder','Rigging ladder','oak',.9,2.7,'ship'],
  ['iron-ladder','Boiler shaft ladder','steel',.9,2.4,'factory'],['pine-ladder','Loft ladder','pine',1,2.6,'farm'],
],stairs,{structure:'stairs',walkable:true,elevation:5,layer:'rug'});

const rail = (x,y,length,paint,metallic) => G(x,y,R(0,-4,length,8,paint,2)+
  repeat(5,i=>G(3+i*(length-6)/4,0,metallic?R(-5,-6,10,12,'iron',1)+stud(0,0,2.4):
    C(0,0,6,paint)+C(0,0,3,'pine',edge,.8))));
const flagstones = (x,y,width,height,cols,rows,paint) => G(x,y,repeat(rows,j=>repeat(cols,i=>{
  const w=width/cols,h=height/rows;
  return R(i*w,j*h,w,h,paint,2,edge,1.4);
})));
function bridge(k,t) {
  const rope=k==='rope-bridge'||k==='vine-bridge', railOnly=k==='rail-bridge';
  let deck='';
  if (k==='pontoon')deck=repeat(4,i=>G(27+49*i,50,
    R(-16,-47,32,94,'walnut',13)+pair(s=>R(-16,s*36-3,32,6,'iron',1))));
  if (rope) deck+=repeat(13,i=>G(12+i*14.5,50,
    R(-6,-29,12,58,t,2)+pair(s=>stud(0,s*21,2.2)),Math.sin(i*9)*6));
  else if (railOnly) deck+=repeat(16,i=>R(5+12*i,20,8,60,'walnut',2))+
    pair(s=>R(2,47+s*17,196,6,'steel',1.5));
  else if(stone(t)) deck+=flagstones(4,17,192,66,k==='aqueduct'?9:6,3,t);
  else if(metal(t)) deck+=repeat(5,i=>G(4+i*38.4,17,
    panel(0,0,38.4,66,t,'steel')+nails(6,6,26,54,1.6)+
    (k==='grille-bridge'?repeat(6,j=>R(6,j*8+11,26,4,'coal',1,edge,1)):'')));
  else deck+=G(100,50,planks(-33,-97,66,194,16,t),90);
  if(rope) {
    for(const s of [-1,1]) {
      const path=`M7 ${50+37*s}Q100 ${50+4*s} 193 ${50+37*s}`;
      deck+=trim(path,k==='vine-bridge'?'#659651':'#cfa963',4)+
        pair(x=>C(100+x*90,50+s*36,8,'walnut')+stud(100+x*90,50+s*36,4));
      if(k==='vine-bridge')deck+=repeat(6,i=>G(21+i*31,50+s*(20+Math.abs(i-2.5)*5),seal('leaf','jade',7)));
    }
  } else if(!railOnly && k!=='pontoon') deck+=pair(s=>rail(5,50+s*34,190,t,metal(t)));
  if(k==='drawbridge')deck+=pair(s=>G(100,50+s*29,R(-94,-4,188,8,'iron',2)+pins(11,-90,0,180,2.6)))+R(6,10,12,80,'steel',2);
  if(k==='aqueduct')deck+=R(2,35,196,30,'water',0,edge,2)+repeat(14,i=>L(`M${5+i*13} ${41+i%4*5}q6 3 11 0`,'#bce3ed',1.5));
  if(k==='marble-bridge'||k==='prism-bridge')deck+=pair(s=>G(100+s*75,50,seal(k==='marble-bridge'?'sun':'gem',t,16)));
  if(k==='copper-bridge')deck+=pair(s=>G(100+s*38,50,seal('gear','iron',17)));
  if(k==='lift-bridge')deck+=pair(s=>G(100+s*16,50,R(-6,-40,12,80,'iron',2)+pins(2,-3,0,6)));
  if(k==='covered-bridge')deck+=repeat(3,i=>G(22+i*78,50,R(-6,-43,12,86,'mahogany',2)+
    pair(s=>R(-10,36*s-6,20,12,'brass',2))));
  if(k==='arch-bridge')deck+=pair(s=>G(100,50+s*36,repeat(7,i=>R(-86+i*25,-10,21,20,'stone',2))));
  if(k==='swing-bridge')deck+=G(100,50,C(0,0,27,'steel')+seal('gear','brass',20)+crown(8,23,()=>stud(0,0,2)));
  return art(200,100,deck);
}
register(crossings,'Bridges & spans','bridge',[
  ['rope-bridge','Rope suspension bridge','pine',6,2.2],['vine-bridge','Living root bridge','bark',5,2.2,'jungle'],
  ['rail-bridge','Trestle rail crossing','iron',6,2,'railway'],['pontoon','Barrel pontoon span','oak',5,2.6],
  ['drawbridge','Hinged drawbridge','oak',5,2.7,'castle'],['aqueduct','Aqueduct span','stone',6,2.4,'water'],
  ['marble-bridge','Temple processional bridge','marble',6,2.8],['prism-bridge','Frostspan crossing','ice',5,2.3],
  ['copper-bridge','Copper gear bridge','brass',5,2.4,'clockwork'],['lift-bridge','Twin lift span','steel',6,2.6],
  ['covered-bridge','Timber truss span','mahogany',6,2.6],['arch-bridge','Castle arch bridge','slate',6,2.7],
  ['swing-bridge','Turntable swing bridge','iron',5,2.3],['grille-bridge','Open grate catwalk','iron',4,1.6],
],bridge,{structure:'bridge',walkable:true,elevation:5,layer:'rug'});

function landing(k,t) {
  const balcony = k.endsWith('balcony'), round = ['duel-stage','turn-stage','ritual-stage','ring-stage'].includes(k);
  let body='';
  if (round) {
    body=timber(t)?roundWood(70,50,46,t):C(70,50,46,t);
    body+=G(70,50,ring(41,'#d7ad6c',2)+crown(k==='turn-stage'?12:8,37,()=>stud(0,0,2.6)));
    if(k==='duel-stage')body+=G(70,50,trim('M-20 21L20 -21M-20 -21L20 21','#f2d594',4)+ring(25,'#4e2525',2));
    if(k==='turn-stage')body+=G(70,50,seal('gear','brass',25));
    if(k==='ritual-stage')body+=G(70,50,poly(0,0,30,12,'violet',0,edge,1.6,19)+seal('eye','gold',16));
    if(k==='ring-stage')body+=G(70,50,ring(29,'#235b62',6)+ring(15,'#edc278',3));
  } else {
    body=R(5,9,130,82,'coal',4);
    if(timber(t)) body+=planks(8,12,124,76,8,t);
    else if(stone(t)) body+=flagstones(8,12,124,76,4,3,t);
    else body+=panel(7,11,126,78,t,'brass')+nails(14,18,112,64,3);
    if(balcony)body+=rail(7,89,126,t,metal(t))+pair(s=>G(70+s*61,9,rail(0,0,80,t,metal(t)),90));
    if(k==='box-balcony'||k==='royal-balcony')body+=R(27,12,86,66,k==='box-balcony'?'velvet':'blue',2)+
      G(70,46,seal(k==='box-balcony'?'rose':'sun','gold',21));
    if(k==='garden-balcony')body+=repeat(6,i=>G(20+i*20,77,seal('leaf','jade',9)));
    if(k==='clock-balcony')body+=repeat(4,i=>G(29+i*28,77,seal('gear','iron',10)));
    if(k==='watch-balcony')body+=repeat(4,i=>R(15+i*30,77,20,17,'stone',2));
    if(k==='ship-balcony'||k==='shrine-balcony')body+=G(70,50,seal(k==='ship-balcony'?'anchor':'moon','brass',23));
    if(k==='dock-stage')body+=repeat(2,j=>repeat(3,i=>roundWood(14+i*56,16+j*68,10,'walnut')));
    if(k==='court-stage')body+=panel(20,21,100,58,'velvet','brass')+R(48,77,44,21,'marble',2);
    if(k==='lift-stage')body+=repeat(9,i=>R(21+i*11,25,7,50,'coal',1))+pair(s=>G(70+s*55,50,seal('gear','brass',10)));
    if(k==='guard-stage')body+=repeat(5,i=>R(8+i*26,6,20,18,'stone',2))+pair(s=>R(70+54*s-8,20,16,63,t,2));
    if(k==='scaffold-stage')body+=pair(s=>G(70,50,R(-70,-5,140,10,'walnut',1)+pins(4,-63,0,126),s*30));
    if(k==='altar-stage')body+=panel(20,20,100,60,'marble')+G(70,50,seal('sun','brass',24));
  }
  return round ? art(100,100,G(-20,0,body)) : art(140,100,body);
}
register(crossings,'Balconies & galleries','balcony',[
  ['box-balcony','Opera box balcony','mahogany',3.2,2.2],['royal-balcony','Royal viewing balcony','marble',4,2.7],
  ['garden-balcony','Hanging garden balcony','oak',3.5,2.5,'elven'],['clock-balcony','Clocktower gallery','iron',3,2,'steampunk'],
  ['watch-balcony','Rampart lookout','slate',3,2.1,'castle'],['ship-balcony','Stern gallery','walnut',3,2.3,'ship'],
  ['shrine-balcony','Moon shrine gallery','stone',3.5,2.4],['cottage-balcony','Timber gallery','pine',3,2],
],landing,{structure:'balcony',walkable:true,elevation:10,layer:'rug'});
register(crossings,'Stages & platforms','platform',[
  ['duel-stage','Duel dais','oak',3,3],['turn-stage','Foundry turntable','iron',3,3],
  ['ritual-stage','Summoner’s plinth','slate',3,3,'arcane'],['ring-stage','Ceremony ring','marble',3,3],
  ['dock-stage','Mooring platform','oak',4,3,'ship dock'],['court-stage','Audience dais','marble',4,3],
  ['lift-stage','Mine lift platform','iron',3,2.4],['guard-stage','Tower gun deck','slate',3.4,2.5],
  ['scaffold-stage','Scaffold deck','pine',3.5,2.5],['altar-stage','Sun temple dais','stone',3,2.3],
],landing,{structure:'platform',walkable:true,elevation:5,layer:'rug'});
