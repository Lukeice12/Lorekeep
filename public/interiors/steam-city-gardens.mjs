import { town, canopy, wallRing, rail, regular, polar, sides, north } from './steam-city-drawing.mjs';
import { glassKeep } from './reaches-keep.mjs';

export function graindonedain(options) {
  const a=town(options,384,176,'pine','The High Boughs');
  const {plan,poly,put,line,lot}=a;
  // A continuous, jagged spine runs across the north. The tree roads
  // skirt the ravines to reach outlying hamlets on both slopes.
  const range=[[0,72],[17,61],[31,65],[48,44],[70,55],[92,93],[106,76],[117,65],[136,69],
    [158,43],[172,71],[197,54],[222,64],[245,55],[268,67],[287,85],[295,66],[309,73],
    [319,57],[332,62],[342,44],[363,67],[384,53]];
  for (const [style,drop] of [['shale',0],['tundra',8],['ice',22],['snow',32]])
    poly(style,[[0,0],[384,0],...range.map(([x,y])=>[x,y-drop]).reverse()]).blend=.65;
  const ridge=[[47,36],[50,21],[59,18],[61,12],[77,11],[81,4],[114,6],[119,12],
    [128,12],[133,22],[140,28],[139,47],[129,50],[121,61],[110,62],[103,70],
    [80,69],[75,63],[61,60],[59,52],[49,47]];
  for(const [style,k] of [['shale',1],['tundra',.93],['snow',.84],['ice',.77],['marble',.71]]) {
    const terrace=poly(style,ridge.map(([x,y])=>[192+(x-92)*k,36+(y-36)*k]));
    if(style==='marble') Object.assign(terrace,{name:'The summit',structure:'platform',walkable:true,elevation:40});
  }
  const decks=[
    [192,36,23],[128,31,16,'starwell-observatory','The High Boughs','guild'],
    [256,31,16,'gilt-lyre','Harp Hall','guild'],[152,78,15,'yarrow-cloister','The Moss Chapel'],
    [232,78,15,'rainbell-flower-house','Orchid House'],[119,112,13,'oriole-strings','The Stringmakers'],
    [265,112,13,'blue-poppy-apothecary','High Leaf Apothecary'],
    [163,133,15,'wayfarers-hall','High Road Inn','tavern'],[221,133,15,'willow-crown','The Branch Council','guild'],
    [192,100,15,'meridian-society','Bells of the Wind','slate'],
    [23,37,14,'whitepass-guides','The Western Pass','frost'],[72,22,14,'frostlintel','Icebark Lodge','frost'],
    [89,72,16,'willowbend-bowyer','The Bent Bough'],[37,90,17,'red-beam-hall','Old Cedar Hall','guild'],
    [70,131,14,'whistlewood-hut','Fern House'],[19,152,12,'quickpost','The Western Post','thatch'],
    [304,51,17,'last-ascent','Shrine of First Light','slate'],[352,26,14,'winter-hare','Cloud Pine Inn','frost'],
    [361,89,13,'under-apple-hill','Nest of Leaves'],[317,107,14,'dogear-and-daughter','The Bark Library','guild'],
    [281,154,14,'half-loaf','The Honeycomb','thatch'],[353,145,16,'briarbell-cottage','Sunward Cottage'],
  ];
  for(const [x,y,r,key] of decks) if(key) {
    a.oval('mossland',x,y,r+5,r+4).blend=.85;
    a.oval('needles',x,y,r+1);
  }
  canopy(a,decks,[
    [1,0],[0,2],[1,3],[2,4],[0,9,'Bellrope Bridge'],[3,9],[4,9],[3,5],[4,6],
    [5,7],[6,8],[7,9],[8,9],[7,8],
    [10,11],[11,1,'The Snow Line'],[10,13],[11,12],[12,1],[12,3],[12,5],[12,13],
    [13,14],[14,5],[14,15],[15,13],
    [2,16],[16,17,'Sunrise Walk'],[17,18],[18,19],[19,16],[16,4],[19,6],[19,20],
    [20,6],[19,21],[21,18],[20,21],
  ],40);
  for(const s of sides) {
    for (const [x,y,scale] of [[29,26,3.8],[29,40,3.4],[23,51,2.4],[10,56,1.9]])
      put('ice-prism',192+s*x,y,s*20,scale);
    for(const dy of [17,20,23]) put('crystals',192+s*14,36+dy,0,2.1);
  }
  const palace=glassKeep(options.locationId,'Dawn Crystal Castle',plan.width,plan.height);
  lot('dawn-crystal-castle','crystal',192,33,43,palace.name,0,12,'marble',palace);
  line('trail',6,[192,176],[192,160],[163,155],[163,147]);
  a.grove(310,['pine','mossland'],['tree','tree','pine','shrub','mushrooms'],1.6,3.4);
  a.grove(95,['snow','tundra','shale'],['snow-fir','snow-fir','boulder'],1.4,2.6);
  return plan;
}

export function purlpurn(options) {
  const a=town(options,166,146,'autumn','The High Walk');
  const {put,line,lot}=a;
  const decks=[
    [24,22,14,'pippin-press','Amber Treehouses'],[82,18,13,'thimblewick-candle-kiosk','Beeswax House'],
    [142,25,15,'under-apple-hill','Red Leaf Cottage'],[146,81,13,'tide-and-quill','The Canopy Chartroom'],
    [121,123,15,'oriole-strings','The Singing Elm'],[47,123,14,'half-loaf','Chestnut Bakery'],
    [19,75,13,'whistlewood-hut','Squirrel Lodge'],
  ];
  for(const [style,r] of [['needles',52],['grass',47],['meadow',43]])
    a.oval(style,83,71,r,r*.81);
  line('trail',5,[0,75],[25,75],[83,71],[146,81],[166,81]);
  line('trail',5,[83,110],[83,146]);
  line('cobble',6,[36,81],[130,81]);
  line('cobble',6,[83,45],[83,125]);
  canopy(a,decks,decks.map((_,i)=>[i,(i+1)%decks.length,i===0?'The High Walk':undefined]),25,true);
  lot('swansmere-manor','keep',83,58,28,'Chestnut Keep',0,12,'cobble');
  lot('orchard-rest','tavern',54,64,16,'The Windfall',0,10,'trail');
  lot('buttercrust-oven','clay',111,66,16,'Chestnut Mill',0,10,'trail');
  lot('briarbell-cottage','pine',65,94,15,'The Huntsman’s Rest',north,7,'trail');
  lot('quickpost','slate',101,94,15,'The Ground Post',north,7,'trail');
  a.square(83,81,9,'sandstone','well','Acorn Well',2.4);
  for(const x of [44,119]) {
    put('covered-wagon',x,81,90,1.8);
    for(const y of [74,88]) put('copper-beech',x,y,0,2.1);
  }
  a.grove(135,['needles','autumn','grass'],['copper-beech','copper-beech','tree','mushrooms'],1.4,2.7);
  return a.plan;
}

export function ahenia(options) {
  const a=town(options,113,97,'meadow','Apple Gate and the green');
  const {put,line,row,lot}=a;
  a.poly('grass',[[18,8],[95,8],[105,18],[105,79],[95,89],[18,89],[8,79],[8,18]]);
  line('trail',6,[0,48.5],[113,48.5]);
  line('trail',6,[56.5,0],[56.5,97]);
  wallRing(a,56.5,48.5,48,40,7);
  for (const [style,w] of [['pebbles',7],['water',5]])
    line(style,w,[40,12],[40,36],[44,39],[69,39],[73,36],[73,12]);
  a.walk([56.5,35],[56.5,43],8,'boardwalk',5,'The little drawbridge');
  for(const x of [40,73]) for(const y of [16,25,32]) put('lily-pads',x,y,0,1.4);
  lot('tideward-hall','keep',56.5,26,24,'The Little Keep',0,0);
  row(30,48.5,'trail',[[27,17,'clover-kettle','tavern','The Green Goose'],[86,17,'cinderbell','forge','Apple Gate Smithy']]);
  row(68,48.5,'trail',[[25,15,'half-loaf','thatch','Hayrick Cottage'],[42,13,'quickpost','pine','Little Post'],
    [72,14,'buttercrust-oven','clay','Apple Pie House'],[88,14,'briarbell-cottage','thatch','Orchard Cottage']]);
  a.square(56.5,48.5,10,'grass','fountain','Goose Green',2);
  for(const s of sides) {
    for(const x of [18,34,79,95]) put('tree',x,48.5+7*s,0,1.6);
    for(const x of [23,32,81,90]) put('garden',x,s<0?16:80,0,1.8);
    for(const x of [46,67]) put('flowers',x,48.5+s*2,90,2);
  }
  put('portico',56.5,88,0,3.5).name='Apple Gate';
  a.grove(32,['meadow'],['tree','shrub','flowers'],1.1,1.8);
  return a.plan;
}

export function lilium(options) {
  const a=town(options,152,152,'meadow','The crystal gardens');
  const {put,oval,poly,line,lot}=a;
  const houses=[
    ['twelve-lights','Chapel of Petals'],['moonblind-arcana','The Prismatic Lens'],
    ['milepost-mercantile','Fairy Market'],['rainbell-flower-house','The Dew Collectors'],
    ['orchard-rest','The Glass Slipper'],['neroli-and-rain','The Flower Press'],
    ['facets-of-amber','Crystal Cutters'],['starwell-observatory','The Moon Pool'],
  ];
  for(const [style,r] of [['marble',67],['grass',64],['marble',43],['water',36],['ice',31],['marble',23],['night',20]])
    oval(style,76,76,r);
  for (let i=0;i<8;i++) {
    const d=i*45-90, [x,y]=polar(76,76,54,d);
    const angle=Math.round((d+90)/90)*90;
    line('marble',4.5,[x,y],polar(76,76,38,d));
    a.walk(polar(76,76,21,d),polar(76,76,38,d),4.3,'marble',5,'Crystal Walk');
    const [key,name]=houses[i];
    lot(key,'white',x,y,19,name,angle,0);
    const [u,v]=polar(76,76,52,d+22.5);
    poly('marble',regular(u,v,8,6,30));
    put('crystals',u,v,0,6.1);
    a.ring('orb',u,v,5.8,5,1.45);
    put('ice-prism',...polar(76,76,28,d+22.5),d+22.5,2.7);
    for(const r of [45,62,69]) {
      const p=polar(76,76,r,d+22.5);
      put('mushrooms',...p,d,1.7);
      put('orb',p[0]+1.5,p[1]-1,d,.95).name='Fairy light';
    }
  }
  lot('veiltower','darksteel',76,75,29,'The Dark Tower',0,6,'night');
  for(const y of [26,126]) {
    a.market(20,y,['flowers','herbs','potions']);
    a.market(120,y,['crystals','silk-bolts','spices']);
  }
  a.grove(125,['meadow','grass'],['tree','flowers','shrub','mushrooms'],1.1,2.5);
  return a.plan;
}

export function vernie(options) {
  const a=town(options,190,134,'grass','The colleges and the east rookery');
  const {put,rect,line,row,lot,light}=a;
  rect('dirt',146,67,88,134);
  rect('mud',174,67,32,134);
  rect('flagstone',95,67,14,134);
  for (const y of [34,101]) {
    line('marble',7,[0,y],[95,y]);
    line('track',5,[95,y],[190,y]);
  }
  for(const x of [20,47,74]) line('sandstone',4,[x,34],[x,101]);
  for(const x of [125,146,170]) line('trail',4,[x,0],[x,134]);
  rect('oldroad',95,67,190,6);
  for(const [y,u] of [[0,28],[40,60],[74,94],[107,134]]) a.wall([101,y],[101,u],1.2);
  for(const y of [17,117]) {
    lot(y===17?'wrenwick':'blacktide','spire',95,y,18,y===17?'The Watchtowers':'The South Watch',y===17?0:north,8,'flagstone');
    for(const x of [84,106]) put('brazier',x,y,0,2);
  }
  row(17,34,'marble',[[21,26,'cloud-academy','white','West College'],[61,28,'joined-moons','dome','College of the Twin Moons']]);
  row(116,101,'marble',[[21,26,'birdsong-house','court','Chancellor’s House'],[61,26,'swansmere-manor','keep','Lily Hall']]);
  for(const x of [20,74]) for(const y of [49,85]) {
    a.oval('marble',x,y,10,9);
    put('magic-circle',x,y,0,3.1);
    a.ring('orb',x,y,7.6,6,1.7);
  }
  a.square(47,67,18,'marble','lotus-font','The College Fountain',3.3);
  for(const s of sides) {
    for(const x of [12,25,37,57,69,82]) {
      put('hedge',x,67+s*7,0,2.1);
      put('flowers',x,67+s*5.3,0,2);
    }
    lot(s<0?'ninth-orbit':'red-slate','guild',95,67+s*17,17,s<0?'Hall of Spells':'East School',s<0?0:north,8,'flagstone');
    for(const y of [33,67,101]) light(95+s*7,y,2,'orb');
  }
  row(19,34,'trail',[[117,14,'half-loaf','thatch','East Rookery'],[136,12,'quickpost','pine','The Pigeon Post'],
    [157,15,'thimblewick-candle-kiosk','thatch','The Candle Stub'],[181,13,'crooked-cabinet','clay','Student Salvage']]);
  row(49,34,'trail',[[117,13,'whistlewood-hut','pine','Chalk House'],[136,14,'last-penny','tavern','The Back Bench'],
    [158,16,'dogear-and-daughter','slate','Used Spellbooks'],[181,12,'penny-lock-and-key','forge','The Bent Key']]);
  row(85,101,'trail',[[117,15,'briarbell-cottage','thatch','East Rooms'],[136,13,'cinderbell','forge','Copper Pot'],
    [157,14,'spindle-and-hem','pine','Patched Robes'],[181,13,'buttercrust-oven','thatch','Crust and Crumb']]);
  row(117,101,'trail',[[119,17,'blue-poppy-apothecary','clay','The Potion Shed'],[145,16,'blackcap','thatch','The Cellar'],
    [172,16,'needle-alley','pine','The Rag Shop']]);
  a.market(118,61,['bread','book','herbs','potions','cheese','cloth','bookshelf','chalk-slate','potions','fruit','herbs']);
  rail(a,[0,34],[190,34],'College tram line');
  for (const x of [38,152]) {
    put('locomotive',x,34,x===38?0:180,1.3);
    put('station-clock',x,29,0,1.65);
  }
  a.grove(45,['grass'],['tree','shrub','flowers'],1.2,1.9);
  a.grove(60,['dirt','mud'],['crate','barrel','stump','woodpile','cart'],1.3,1.8);
  return a.plan;
}
