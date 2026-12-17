import { atlasVenues } from './atlas-venues.mjs';
const cities=[
  ['river-crown','Crown of the Serein','capital city royal capital avenues gardens palace','grass','flagstone',
    'Twin palace avenues, a royal garden and the fountains of the old capital.'],
  ['the-iron-march','Ironmarch','fortified city fortress fort castle bastions battlements ramparts','field','cobble',
    'Gatehouses protect four walled wards around a public drill ground.'],
  ['tanglewater','Tanglewater','canal city canals dock waterfront harbour boats locks bridges','brickroad','boardwalk',
    'Two broad canals meet beside the opera. Follow the quays to the gambling houses.'],
  ['snow-stair','The Stair of Snow','mountain city alpine high peaks cliffs snow terraced','snow','oldroad',
    'A cliffside procession climbs past pine terraces, snow gates and the monastery.'],
  ['goldroot-deeps','Goldroot Below','underground city subterranean cavern cave mining tunnels','gloom','shale',
    'Ore carts and lamp-lit stone causeways cross a chain of inhabited caverns.'],
];
const roofStyles=['court','keep','guild','dome','tavern','slate','pine','clay','keep','pine','dome','thatch','guild','forge','slate','pine','spire','court','spire','spire'];
// The same public services are complemented by local guilds, homes and inns.
// Each substitution supplies two floors with its own ground-floor exit.
const districts=[
  {8:'swansmere-manor',11:'swans-court',12:'seven-seals',13:'black-grape-vintners',14:'meridian-society',18:'dogear-and-daughter'},
  {3:'gilded-wren',4:'shale-sleep',7:'needle-alley',9:'whitepass-guides',11:'keyhole',18:'wayfarers-hall',19:'mourners-end'},
  {6:'velvet-knot',8:'gull-window',9:'marmalade',10:'madder-house',15:'ruby-vault',17:'black-grape-vintners'},
  {3:'silent-chime',4:'whitepass-guides',7:'mourners-end',9:'orchard-rest',11:'shale-sleep',12:'wayfarers-hall',14:'foxglove-club'},
  {4:'keyhole',6:'moonblind-arcana',7:'needle-alley',9:'gilded-wren',10:'seven-seals',15:'ruby-vault',16:'silent-chime'},
];
// Addresses are unique within each city. Every lot has its own NPC, entrance,
// interior graph and stairs, even when two campaigns start with the same plan.
export const atlasTowns=cities.map(([key,name,tags,ground,road,description],mode)=>{
  const w=170,h=146;
  const sites=Array.from({length:20},(_,i)=>{
    const col=i%5,row=Math.floor(i/5),venue=(i*([1,7,9,13,17][mode])+mode*3)%20;
    const x=21+32*col+((row+col+mode)%3-1)*2;
    const y=[20,53,92,124][row]+((col+mode*row)%3-1)*2;
    const width=venue===10?22:14+((venue+mode)%4)*1.5;
    return [districts[mode][venue]||atlasVenues[venue].key,roofStyles[venue],x,y,width,row%2?180:0];
  });
  return {key,name,tags,description,category:'Cities',w,h,sites,
    build(api) {
      const {put,level,surface,trail,oval,wall}=api;
      level('City streets');
      surface(0,0,w,h,ground);
      const path=(style,size,...points)=>trail(style,size,points);
      const col=[37,69,101,133];
      if(mode===4) {
        for(const [,,x,y] of sites) {
          oval('shale',x,y,15,14);
          oval('flagstone',x,y,12,10);
        }
        for(const x of col) for(const y of [15,56,89,130]) {
          put('geode',x,y,17,2.4);put('crystals',x+2,y+2,0,1.8);
          put('mushrooms',x-2,y+2,0,1.6);
        }
      }
      if(mode===3) for(const y of [6,67,137]) {
        surface(3,y,164,5,'shale');
        for(let i=0;i<38;i++) put(i%3?'boulder':'snow-fir',6+i*4.25,y+2.5+Math.sin(i*1.6),i*37,1.65);
      }
      for (const x of col) path(road,mode===4?8:4,[x,6],[x,140]);
      for (const y of [36,73,108]) path(road,y===73?8:5,[4,y],[166,y]);
      if(mode===0) {
        for(const x of [37,133]) {
          surface(x-4,9,8,128,'marble');
          for(let y=13;y<=133;y+=8) {put('column',x-3,y,0,1.3);put('tree',x+4.5,y,0,1.2);}
        }
        for(const x of [21,53,85,117,149]) {
          oval('marble',x,73,9,8);
          oval('tile',x,73,7,6);
          put('lotus-font',x,73,0,1.75);
          for(const d of [-1,1]) put('bench',x+5*d,73,90*d,1.5);
        }
      }
      if(mode===1) {
        for(const y of [6,140]) for(const [a,b] of [[6,34],[40,130],[136,164]]) wall(a,y,b,y).h=1.5;
        for(const x of [6,164]) for(const [a,b] of [[6,68],[78,140]]) wall(x,a,x,b).h=1.5;
        for(const x of [6,37,133,164]) for(const y of [7,139]) {
          oval('stone',x,y,5,5);put('roof-keep',x,y,0,.36);
        }
        for(const x of [6,164]) {put('portico',x,73,90,2.5);put('sun-banner',x,66,0,1.8);}
        for(const x of [53,85,117]) {
          surface(x-10,67,20,12,'sand');
          for(const d of [-1,1]) {put('pavilion',x+6*d,73,0,1.55);put('covered-wagon',x+2*d,71,90);}
        }
      }
      if(mode===2) {
        surface(0,65,w,16,'water');surface(0,69,w,8,'deepwater');
        for(const x of [37,133]) {
          surface(x-5,0,10,h,'water');
          for(const y of [36,108]) {surface(x-7,y-3,14,6,'boardwalk');put('bridge',x,y,0,3);}
          for(const y of [18,51,93,128])put('rowboat',x,y,0,1.7);
        }
        for(const x of [21,69,101,149]) {
          surface(x-3,63,6,20,'boardwalk');
          put('bridge',x,73,90,3.8);put('lantern',x+2,65,0,1.65);put('lantern',x-2,81,0,1.65);
        }
        for(const x of [12,29,55,80,120,158])put('rowboat',x,73,78,2);
      }
      if(mode===3) for(const x of col) {
        put('stairs',x,69,0,2);put('stairs',x,138,0,2);
        for(const y of [29,44,100,115])put('snow-fir',x-4,y,0,1.65);
      }
      if(mode===4) for(const y of [36,108]) {
        for(const s of [-1,1])surface(5,y+1.15*s,160,.25,'walnut');
        for(const x of [18,49,75,111,144]) put('mine-cart',x,y,0,1.35);
      }
      for(const x of [18,49,81,113,145]) for (const y of [32,112]) {
        put('market-stall',x,y,y>70?180:0,1.2);
        put(mode===2?'fish-stall':mode===4?'geode':'produce',x,y+(y>70?-1.5:1.5),0,1.3);
      }
      const roofs=sites.map(([,style,x,y,size,angle])=>{
        const depth=style==='spire'?size:size*.8, sign=angle?-1:1;
        const end=y<73?36:108;
        path(road,2.7,[x,y],[x,end]);
        const sy=y+sign*(depth/2+1);
        put('post',x-3,sy,0,1.5);put('lantern',x-3,sy,0,1.4);
        put(mode===3?'snow-fir':mode===4?'crystals':'shrub',x+3,sy,0,1.4);
        return Object.assign(put('roof-'+style,x,y,angle),{w:size,h:depth});
      });
      return {roofs};
    }};
});

const villages=[
  ['ternhook','Ternhook','fishing village coast harbour fishing settlement pier','beach','boardwalk',
    'A fish market, net lofts and a long pier at the mouth of a sheltered inlet.',
    ['Smokehouse','Net loft','Tide office','Harbour inn'],['fish-rack','wet-net','chart-table','bar'],'Nim Whelk','Quay keeper'],
  ['sable-cut','Sable Cut','mining village mountain mining settlement ore miners quarry','shale','gravel',
    'Ore carts wind down from a quarry to the assay hall and miners’ bunks.',
    ['Assay hall','Winch house','Forge','Miners’ bunks'],['scales','foundry-wheel','forge','cot'],'Joren Bell','Assayer'],
  ['pioneer-bank','Pioneer Bank','frontier village frontier settlement outpost camp stockade','pine','dirt',
    'A palisade and two watch platforms guard a new settlement on a forest trail.',
    ['Trail office','Supply house','Trading post','Ranger station'],['chart-table','crate','silk-bolts','travel-pack'],'Ty Finch','Trail scout'],
  ['amberfield','Amberfield','farming village farming settlement farm agriculture harvest fields','meadow','track',
    'Hedged fields, a grain store and a cider yard beside the village green.',
    ['Grain store','Cider press','Dairy','Farmhouse'],['sack','cask-rack','cheese','oven'],'Fia Dry','Orchard keeper'],
];
export const atlasVillages=villages.map(([key,name,tags,ground,road,description,rooms,focus,person,role],mode)=>({
  key,name,category:'Towns',w:94,h:74,tags,description,floors:5,addresses:4,
  build(api) {
    const {put,level,surface,trail,room,stair,wall}=api;
    level('Village lanes');
    surface(0,0,94,74,ground);
    if(mode===0) {
      api.poly('water',[[0,0],[94,0],[94,9],[60,13],[25,10],[14,23],[12,48],[18,74],[0,74]]);
      for(const y of [24,42,61]) {surface(3,y,26,3,'boardwalk');put('rowboat',8,y-3,90,1.8);put('rope-coil',6,y+1.5);}
    } else if(mode===1) {
      for(let i=0;i<4;i++) api.oval(['stone','gloom','shale','gloom'][i],14,36,13-i*2.7,30-i*5);
      for(let i=0;i<12;i++) {put('boulder',6+(i%3)*6,11+i*4.6,i*19,1.5);put('geode',9+(i%3)*6,11+i*4.6,i*22);}
      trail('boardwalk',3,[[13,38],[32,38],[42,37]]);
      for(const x of [14,22,29])put('mine-cart',x,38);
    } else if(mode===2) {
      for(const y of [6,68])wall(20,y,88,y).h=1;
      for(const x of [20,88]){wall(x,6,x,33);wall(x,42,x,68);put('platform',x,29);put('platform',x,46);}
      for(let i=0;i<18;i++)put('pine',4+(i%3)*5,6+i*3.5,i*36,1.7);
    } else {
      for(const y of [5,28,51]) {
        surface(3,y,17,18,'field');
        for(let i=0;i<4;i++) for(let j=0;j<3;j++)put('garden',6+i*3.8,y+3+j*5.7,90,1.2);
      }
    }
    for (const y of [11,37,63])trail(road,4,[[23,y],[90,y]]);
    for (const x of [28,54,80])trail(road,4,[[x,8],[x,67]]);
    const lots=[[40,22],[68,22],[40,52],[68,52]];
    for(const [i,[x,y]] of lots.entries()) {
      const roof=stair(['roof-thatch','roof-forge','roof-pine','roof-clay'][(i+mode)%4],x,y,y>37?180:0,i+1);
      roof.name=rooms[i];
      put(focus[i],x+6,y+(y>37?-8:8),0,1.3);put('lantern',x-6,y+(y>37?-8:8));
    }
    for(const x of [34,44,65,75]) {put('market-stall',x,33);put(mode===0?'fish':'produce',x,34);}
    for (let i=0;i<9;i++)put(mode===1?'boulder':'tree',84+(i%2)*5,9+i*6.9,17*i,1.3);
    put('well',54,37,0,1.7);put('cart',59,40,25,1.4);api.npc(5,person,50,37,false,role,description);
    for(const [i,title] of rooms.entries()) {
      level(title);
      const width=18+i*2;
      room(47-width/2,28,width,18,i%2?'oak':'stone').name=title;
      room(47+width/2,31,9,11,'walnut').name='Store room';
      api.door(47+width/2,36,90);
      api.door(47,46,0,2);
      api.window(43,28,0,2);api.window(51,28,0,2);
      for(const x of [42,47,52]) {put(focus[i],x,32,0,1.12);put('stool',x,33.8);}
      for(const x of [43,51]) {put('table',x,39);put(focus[(i+1)%4],x,39,0,.67);put('bench',x,40.5);}
      put('fireplace',47,29.3);put('rug',47,37,0,1.7);
      for(let j=0;j<4;j++)put(j%2?'barrel':'crate',47+width/2+2+j*1.5,33);
      put('chest',47+width/2+5,40);put('lantern',47+width/2+5,36);
      const exit=stair('stairs',47,44,0,0);exit.name='Return to the lanes';
    }
  },
}));
