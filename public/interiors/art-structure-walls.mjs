import {art,R,C,E,P,L,G,wheel,repeat,star,poly,stud,nails,planks} from './prop-ink.mjs';
import {edge,pale,dark,pair,pins,ring,trim,panel,seal,register} from './art-structure-kit.mjs';

export const enclosures = [];
const cap = (x,y,t,side=22) => G(x,y,R(-side/2,-side/2,side,side,t,3)+
  R(-side*.34,-side*.34,side*.68,side*.68,'#fffae137',1,edge,1)+stud(0,0,side*.14));
const row = (n,y,h,t,offset=0) => {
  const w=198/n;
  return repeat(n+(offset?1:0),i=>{
    const l=Math.max(1,1+(i-offset)*w),r=Math.min(199,1+(i+1-offset)*w);
    return R(l,y,r-l,h,t,2.4,edge,1.3)+L(`M${l+2} ${y+h-3}V${y+2}H${r-3}`,pale,.8);
  });
};
function wall(k,t) {
  let body=R(.9,5,198.2,38,'#352932',2,edge,1.6);
  if (k==='field-wall'||k==='frost-wall') {
    body+=repeat(2,j=>repeat(9,i=>G(12+i*22,14+j*19,
      P('M-11 -5L-4 -9L10 -7L12 3L6 10L-12 7Z',i%3?t:k==='frost-wall'?'porcelain':'slate',edge,1.1)+
      L('M-9 4L-8 -4L-2 -7L7 -5',pale,1),i%2?7:-6)));
    if(k==='frost-wall') body+=repeat(8,i=>P(`M${7+i*25} 9l8 -7 11 6 -4 5 -11 -3Z`,'#edffffcc','none'));
  } else if (['clay-wall','keep-wall','slate-wall'].includes(k)) {
    const n=k==='clay-wall'?9:k==='keep-wall'?4:6;
    body+=repeat(k==='clay-wall'?3:2,i=>row(n,5+i*(n===9?12:19),n===9?13:19,t,i%2*.5));
    if(k==='keep-wall') body+=pair(s=>cap(100+s*82,24,'slate',32));
    if(k==='slate-wall') body+=L('M45 6L53 14L48 21L76 30M155 42L142 29L148 22L144 9',dark,2);
  } else if (k==='round-wall'||k==='thorn-wall'||k==='reed-wall') {
    const n=k==='reed-wall'?22:k==='thorn-wall'?10:13;
    body+=repeat(n,i=>{
      const w=196/n, x=2+w*(i+.5);
      return G(x,24,R(-w*.48,-19,w*.96,38,t,w*.24,edge,1.3)+L('M-2 -12V10',pale,.83)+
        (k==='thorn-wall'?P('M-7 -14L-1 -23L6 -14Z','bone',edge,1):
          E(0,0,w*.35,w*.32,t,edge,.98)));
    })+pair(s=>trim(`M2 ${24+s*10}h196`,k==='round-wall'?'#6a422c':'#d6a957',2.2));
  } else if (k==='stud-wall'||k==='truss-wall'||k==='paper-wall') {
    body+=R(2,7,196,34,t,1)+repeat(4,i=>G(4+i*48,10,
      k==='paper-wall'?R(0,0,47,28,'linen',1)+L('M0 9H47M0 19H47M12 0V28M24 0V28M36 0V28','#835232',1.2):
      planks(0,0,47,28,3,t)+(k==='truss-wall'?trim('M1 1L46 27M1 27L46 1','#6b3924',4):nails(5,5,37,18,2))))+
      repeat(5,i=>R(1+i*48,3,6,42,'walnut',1,edge,1));
  } else if(k==='factory-wall'||k==='dynamo-wall'||k==='fortress-wall') {
    body+=repeat(4,i=>G(2+49*i,6,panel(0,0,48,36,t,'steel')+nails(5,5,38,26,1.5)));
    if(k==='factory-wall') body+=pair(s=>R(3,20+s*7,194,8,'brass',3))+repeat(5,i=>R(12+42*i,10,8,28,'iron',2));
    else if(k==='dynamo-wall') body+=repeat(5,i=>G(19+40*i,24,seal('gear','iron',16)));
    else body+=repeat(6,i=>G(17+33*i,24,poly(0,0,14,4,'slate',0,edge,2)+stud(0,0,3)));
  } else if(k==='battlement'||k==='arrow-wall') {
    body+=row(7,11,30,t);
    if(k==='battlement') body+=repeat(6,i=>R(4+i*33,2,25,20,'stone',2));
    else body+=repeat(5,i=>G(20+i*40,24,P('M-7 12L-1 -3V-11H1V-3L7 12Z','coal')));
  } else {
    body+=row(5,5,38,t);
    const sigil=({'ivy-wall':'leaf','catacomb-wall':'skull','temple-wall':'sun','vein-wall':'gem','script-wall':'rune'})[k];
    body+=pair(s=>R(1,22+s*16,198,4,k==='ivy-wall'?'jade':'brass',1,edge,1));
    body+=repeat(5,i=>G(20+i*40,24,seal(sigil,t,12)));
    if(k==='ivy-wall') body+=repeat(16,i=>G(9+i*12,10+(i%2)*28,
      P('M-8 0Q-1 -11 8 -2Q-1 8 -8 0Z',i%2?'leaf':'moss',edge,.94),i*42));
    if(k==='vein-wall') body+=repeat(4,i=>G(40+i*40,24,poly(0,0,10,4,'crystal',0,edge,1),0,.6,1.8));
  }
  return art(200,48,body);
}
register(enclosures,'Modular walls','wall',[
  ['field-wall','Dry fieldstone wall','stone',4,.75,'cottage farm country'],
  ['frost-wall','Icebound barricade','ice',4,.85,'glacier snow'],
  ['clay-wall','Red brick partition','terra',3,.5,'city brick'],
  ['keep-wall','Keep curtain wall','stone',5,1.1,'castle'],
  ['slate-wall','Cracked slate wall','slate',3,.7,'dungeon ruins'],
  ['round-wall','Round log palisade','oak',4,.8,'timber fence'],
  ['thorn-wall','Tusked stockade','bark',4,1,'orcish'],
  ['reed-wall','Bound bamboo wall','bamboo',3,.5,'japanese'],
  ['stud-wall','Pine stud partition','pine',3,.5,'home timber'],
  ['truss-wall','Cross-braced half-timber','oak',3,.7,'tavern'],
  ['paper-wall','Shoji partition','walnut',3,.5,'japanese rice paper'],
  ['factory-wall','Pipework bulkhead','iron',4,.85,'factory steam'],
  ['dynamo-wall','Gearbox partition','brass',4,.85,'steampunk'],
  ['fortress-wall','Ironclad bulwark','steel',4,1,'dwarven hold'],
  ['battlement','Crenellated parapet','slate',4,1,'castle merlons'],
  ['arrow-wall','Arrow slit gallery','stone',4,.85,'castle'],
  ['ivy-wall','Vine relief wall','stone',4,.75,'elven forest'],
  ['catacomb-wall','Ossuary frieze','slate',4,.75,'undead dungeon bone'],
  ['temple-wall','Solar sanctuary wall','marble',4,.75,'celestial temple'],
  ['vein-wall','Amethyst barricade','slate',4,.8,'crystal'],
  ['script-wall','Inscribed basalt wall','slate',4,.75,'rune arcane'],
],wall,{buildKind:'wall',blocksSight:true,blocksMove:true,cover:'total'});

function rail(k,t) {
  const n=({'picket':13,'post-rail':5,'rope-line':4,'chain-line':5,'cattle-fence':4,'castle-rail':8,
    'lance-rail':10,'rose-rail':6,'frost-rail':9,'iron-grille':14,'bamboo-rail':15,'vine-rail':5,
    'dock-rail':4,'dwarf-rail':6,'chapel-rail':6,'gear-rail':7})[k];
  let body='';
  if(k==='chain-line'||k==='rope-line'||k==='vine-rail') {
    const path = 'M9 19'+repeat(n-1,()=>`q${91/(n-1)} 25 ${182/(n-1)} 0`);
    body=trim(path,k==='rope-line'?'#ba8650':k==='vine-rail'?'#57864f':'#758598',5);
    if(k==='chain-line')body+=repeat(4,i=>repeat(5,j=>E(13+i*45.5+j*8.6,22+8*Math.sin(.82*j),5,3,'none','#352931',1.6)));
    if(k==='vine-rail')body+=repeat(8,i=>G(20+i*22.4,28,seal('leaf','jade',8)));
  } else {
    body=pair(s=>R(4,17+s*8,192,6,t,1.5));
    if(k==='cattle-fence'||k==='dwarf-rail')body+=repeat(n-1,i=>G(9+i*182/(n-1),12,
      trim(`M0 0L${182/(n-1)} 17M0 17L${182/(n-1)} 0`,k==='dwarf-rail'?'#c7933d':'#a9673a',3)));
  }
  body+=repeat(n,i=>G(9+i*182/(n-1),20,(()=>{
    if(k==='picket'||k==='lance-rail'||k==='frost-rail') return P('M-6 15V-8L0 -18L6 -8V15Z',t,edge,1.4)+
      (k==='lance-rail'?poly(0,-8,8,4,'gold',0,edge,1):L('M-3 -7V11',pale,1))+stud(0,3,1.6);
    if(k==='bamboo-rail')return R(-4,-12,8,24,t,4)+L('M-4 -3H4M-4 4H4',edge,1.4);
    if(k==='iron-grille')return R(-3,-13,6,26,t,2)+stud(0,0,2);
    if(k==='rose-rail'||k==='gear-rail'||k==='chapel-rail')return R(-4,-15,8,30,t,2)+
      seal(k==='rose-rail'?'rose':k==='gear-rail'?'gear':'star',t,10);
    if(k==='dock-rail'||k==='rope-line')return C(0,0,8,t)+ring(5,'#e5bf7d',1.6)+stud(0,0,2);
    if(k==='castle-rail')return G(0,0,cap(0,0,t,15),45);
    return cap(0,0,t,16);
  })()));
  return art(200,40,body);
}
register(enclosures,'Rails & fences','rail',[
  ['picket','Cottage picket fence','birch',3,.48],['post-rail','Double timber railing','walnut',3,.5],
  ['rope-line','Quayside rope rail','oak',3,.55,'water ship'],['chain-line','Hanging chain barrier','iron',3,.5],
  ['cattle-fence','Pasture split rail','oak',4,.58,'farm'],['castle-rail','Castle balustrade','stone',3,.55],
  ['lance-rail','Gilded spear fence','iron',3,.6],['rose-rail','Rose garden railing','iron',3,.5],
  ['frost-rail','Glacial tooth fence','ice',3,.67],['iron-grille','Prison bar segment','steel',3,.5],
  ['bamboo-rail','Bamboo garden fence','bamboo',3,.5,'japanese'],['vine-rail','Living vine rail','bark',3,.58,'elven'],
  ['dock-rail','Mooring post rail','walnut',3,.6],['dwarf-rail','Dwarven crossrail','iron',3,.5],
  ['chapel-rail','Sanctuary rail','marble',3,.55],['gear-rail','Clockwork railing','brass',3,.5],
],rail,{buildKind:'wall',blocksSight:false,blocksMove:true,cover:'half'});

function door(k,t) {
  let body=R(2,6,140,36,'coal',3)+R(10,9,124,30,t,2);
  if(k==='portcullis'||k==='cell-gate'||k==='grating') {
    body=R(6,7,132,34,'#1b1524ac',1)+repeat(k==='cell-gate'?11:8,i=>G(19+i*(k==='cell-gate'?10.5:15),24,
      R(-3,-17,6,34,t,1)+(k==='portcullis'?P('M-6 13H6L0 22Z','steel',edge,1):'')))+
      pair(s=>R(10,22+s*10,124,4,k==='grating'?'brass':'iron',1,edge,1));
    if (k==='grating')body+=trim('M14 8L129 40M14 40L129 8','#a78853',3);
  } else if(k==='round-hatch'||k==='vault-gate'||k==='floodgate'||k==='boiler-door') {
    body+=nails(19,13,106,22,2.3)+pair(s=>G(72+s*37,24,panel(-19,-11,38,22,t,'steel')+
      (k==='floodgate'?repeat(3,j=>R(-14+j*10,-8,6,16,'slate',1)) : pins(3,-11,0,22))));
    body+=G(72,24,C(0,0,21,t,edge,2)+ring(16,'#eabb72',2)+
      (k==='round-hatch'?C(0,0,13,'glass'):k==='boiler-door'?seal('gear','brass',15):
      wheel(k==='vault-gate'?8:4,()=>R(-1.6,-16,3.2,16,'steel',1,edge,1),0,0)+stud(0,0,7)));
    if (k==='boiler-door')body+=pair(s=>G(72+s*40,24,C(0,0,9,'iron')+C(0,0,6,'glass')));
  } else if(k==='screen-door'||k==='silk-door') {
    body+=pair(s=>panel(73+s*30-29,9,56,30,k==='screen-door'?'linen':'velvet','walnut'))+
      repeat(7,i=>L(`M${25+i*15} 12V37`,'#733929',2))+L('M14 24H130','#733929',2);
    if(k==='silk-door')body+=pair(s=>G(72+s*29,24,seal('rose','gold',11)));
  } else {
    const two = !['cottage-door','barn-door','tavern-door','sunken-door'].includes(k);
    body+=planks(11,10,122,28,two?3:4,t);
    if (two) body+=pair(s=>panel(72+s*30-28,10,56,28,t,k==='palace-door'?'gold':'brass'));
    const iron = ['barn-door','fort-door','abyss-door','tavern-door'].includes(k);
    if (iron)body+=pair(s=>G(72+s*38,24,R(-6,-18,12,36,'iron',2)+pins(2,-3,0,6)));
    if (k==='barn-door')body+=trim('M15 12L129 36M15 36L129 12','#875534',5);
    if (k==='cottage-door')body+=pair(s=>R(72+s*40,9,7,30,'walnut',1))+stud(110,24,5);
    if (k==='fort-door')body+=R(14,20,116,8,'iron',2)+pins(7,20,24,104,1.8);
    if (k==='sunken-door')body+=L('M21 13L38 19L29 32M76 10L99 19L90 32L120 34',dark,2.4);
    const motif=({'tavern-door':'lock','palace-door':'sun','canopy-door':'leaf','crypt-door':'skull',
      'abyss-door':'eye','sunken-door':'anchor','arcane-door':'rune','chamber-door':'moon',
      'gem-door':'gem','dragon-door':'star'})[k];
    if(motif) {
      body+=G(72,24,seal(motif,iron?'iron':'gold',17));
      if (['palace-door','crypt-door','canopy-door','dragon-door'].includes(k))
        body+=pair(s=>G(72+s*38,24,seal(motif,t,10)));
      if(k==='dragon-door')body+=pair(s=>G(72+s*55,24,poly(0,0,10,6,'red')));
    }
  }
  body+=pair(s=>G(72+s*64,24,R(-7,-21,14,42,'slate',2)+R(-3.6,-17,7.2,34,'brass',1,edge,1)+stud(0,0,3.2)));
  return art(144,48,body);
}
register(enclosures,'Doors & gates','door',[
  ['cottage-door','Plank cottage door','oak',1.2,.46],['barn-door','Crossbuck barn gate','pine',3,.7],
  ['tavern-door','Inn latch door','walnut',1.5,.5],['fort-door','Iron bar gate','oak',2.6,.64],
  ['portcullis','Spiked portcullis','iron',3,.65],['cell-gate','Jail cell gate','iron',1.6,.5],
  ['grating','Brass grille gate','steel',2,.52],['round-hatch','Porthole door','brass',1.4,.58,'ship'],
  ['vault-gate','Combination vault gate','iron',2.2,.71],['boiler-door','Boiler room bulkhead','steel',2,.64],
  ['floodgate','Winding sluice gate','slate',3,.8],['screen-door','Sliding paper door','pine',2,.47,'japanese shoji'],
  ['silk-door','Silk lattice doors','mahogany',2,.55],['palace-door','Doors of the sun','mahogany',2.8,.74,'royal palace'],
  ['canopy-door','Leaf seal doors','bark',2.4,.63,'elven'],['crypt-door','Bone seal doors','stone',2.3,.73,'undead crypt'],
  ['abyss-door','Watchful eye gate','walnut',2.6,.72,'dungeon'],['sunken-door','Wreck cabin door','oak',1.4,.5,'sea pirate'],
  ['arcane-door','Runed threshold','slate',2,.64,'magic'],['chamber-door','Moon chamber doors','walnut',2,.56],
  ['gem-door','Prismatic doors','marble',2.3,.62],['dragon-door','Dragon court gate','red',2.8,.73],
],door,{buildKind:'door'});

function glass(k,t) {
  const pane = ({'ruby-window':'wine','emerald-window':'emerald','violet-window':'plum','frost-window':'ice',
    'prism-window':'crystal','amber-window':'amber','oriel':'water'})[k] || 'glass';
  let body=R(3,6,138,34,t,3)+R(8,10,128,26,pane,1,edge,1.5)+
    L('M12 30L23 14M21 31L28 21M91 31L102 14M111 24L118 14','#ebffff88',2);
  if(k==='oriel'||k==='bow-window') {
    body+=P('M10 28L35 45H109L134 28Z',pane,edge,2)+L('M35 44L43 28M109 44L101 28','#473127',3);
    if(k==='bow-window')body+=repeat(4,i=>G(31+i*27,18,C(0,0,14,t)+C(0,0,10,'glass')));
  } else if (k==='ship-window'||k==='watch-window') {
    const n=k==='watch-window'?2:4;
    body+=R(10,8,124,30,t,2)+repeat(n,i=>G(72+(i-(n-1)*.5)*118/n,23,C(0,0,16,'brass')+C(0,0,12,pane)+
      (n===2?L('M-11 0H11M0 -11V11',edge,2):'')));
  } else if (k==='loop-window') {
    body+=R(12,9,120,28,t,2)+repeat(4,i=>R(23+i*30,11,8,24,'glass',3));
  } else if(k==='prison-window'||k==='factory-window') {
    body+=repeat(k==='prison-window'?8:5,i=>R(16+i*(k==='prison-window'?15:25),7,5,32,t,1));
    if(k==='factory-window')body+=R(8,21,128,4,t,1);
  } else if(k==='lancet'||k==='tudor-window'||k==='frost-window') {
    const n = k==='lancet'?4:6;
    body+=repeat(n,i=>G(72+(i-(n-1)*.5)*(120/n),23,
      k==='lancet'?P('M-11 12V0Q-11 -11 0 -18Q11 -11 11 0V12Z',pane):
      poly(0,0,k==='frost-window'?10:12,4,pane,0,edge,1.7),0,.89,1.15));
    if(k==='frost-window')body+=repeat(4,i=>G(29+29*i,22,star(0,0,7,'pearl',6)));
  } else if (k==='shuttered'||k==='greenhouse-window') {
    body+=pair(s=>G(72+s*48,23,k==='shuttered'?planks(-13,-14,26,28,5,t):
      P('M-12 7Q-15 -15 12 -9Q8 10 -12 7Z','jade')));
    body+=L('M72 10V36M42 10V36M102 10V36',edge,3);
  } else {
    const feature=({'ruby-window':'rose','emerald-window':'leaf','violet-window':'moon','prism-window':'gem','amber-window':'sun'})[k];
    const n = k==='prism-window'?5:k==='amber-window'?2:3;
    body+=repeat(n,i=>G(72+(i-(n-1)*.5)*118/n,23,
      poly(0,0,15,4,pane,0,edge,1.4)+seal(feature,t,10),0,k==='emerald-window'?1.26:1));
    if(k==='violet-window') body+=pair(s=>G(72+s*19,23,star(0,0,8,'pearl',6)));
  }
  body+=pair(s=>G(72+s*66,23,R(-5,-19,10,38,t,2)+stud(0,-13,2)+stud(0,13,2)));
  return art(144,48,body);
}
register(enclosures,'Windows & glass','window',[
  ['oriel','Oriel bay window','walnut',2.4,.82],['bow-window','Roundel bay window','marble',2.9,.9],
  ['ship-window','Bank of portholes','brass',2.4,.65,'ship'],['watch-window','Lookout lights','steel',1.6,.53],
  ['loop-window','Guardroom arrowslits','slate',1.7,.53],['prison-window','Barred cell window','iron',1.6,.5],
  ['factory-window','Factory transom','iron',2.6,.64],['lancet','Gothic lancet window','stone',2.4,.72],
  ['tudor-window','Leaded diamond window','walnut',2,.58],['frost-window','Frosted snowflake panes','steel',2,.55],
  ['shuttered','Louvred sash window','oak',1.8,.55],['greenhouse-window','Conservatory panes','pine',2.5,.61],
  ['ruby-window','Crimson rose glass','gold',2.2,.67],['emerald-window','Emerald leaf glass','walnut',2.2,.65],
  ['violet-window','Twilight stained glass','iron',2,.62],['prism-window','Prismatic clerestory','steel',2.9,.68],
  ['amber-window','Dawn sanctuary glass','brass',2,.62],
],glass,{buildKind:'window'});
