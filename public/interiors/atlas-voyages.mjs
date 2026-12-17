import { dice } from './prop-ink.mjs';

const regions = [
  ['whisper-fen','Whisper Fen','swamp swamps marsh bog wetland bayou','swamp','mud','water','reeds','lily-pads','stump','The raised walkway stops at a line of lanterns. At dusk a boat follows them to a drowned bell.'],
  ['painted-canyon','The Painted Narrows','canyon canyons gorge badlands cliff desert','clay','sandstone','shale','boulder','cactus','rubble','A rope crossing joins cliff dwellings above a gorge. The missing courier left a pack on the high ledge.'],
  ['icefold','Icefold Glacier','glacier glaciers ice crevasse winter snow','snow','ice','deepwater','snow-fir','ice-prism','boulder','One crevasse holds a frozen camp. At midday sunlight through the ice points to its missing guide.'],
  ['ash-caldera','The Weeping Caldera','volcanic volcano magma lava basalt caldera','ashland','shale','lava','boulder','geode','crystals','A broken pilgrim road crosses warm basalt. One shard of the old shrine still rings when the mountain stirs.'],
  ['twin-canopy','The Twin Canopy','jungle jungles rainforest tropical river','mossland','pine','water','palm','tree','shrub','The canopy shelters two trails. Stone birds mark the path to a ruined sky shrine.'],
  ['moon-salt','The Salt Moon Caravan','desert deserts dune oasis caravan dunes','dune','sand','sandstone','cactus','boulder','palm','The caravan master follows the longest shadow. In the moonlight a second camp appears below the ridge.'],
  ['sky-skein','Sky Skein Archipelago','floating islands sky skybridge air clouds magic','night','shale','meadow','tree','crystals','flowers','Seven floating islands drift on silk moorings. The island with the blue beacon has cut its last thread.'],
  ['paper-sky','The Folded Sky','pocket dimension pocket dimensions magic dimensional plane dream','gloom','night','marble','orb','column','moon-mirror','The same door opens on four versions of the courtyard. The brass dial chooses which afternoon it is.'],
  ['glass-boughs','Forest of Glass Boughs','enchanted forests enchanted forest woodland fairy fey magical','pine','mossland','meadow','tree','mushrooms','crystals','Trees shed memories like leaves. A missing child has been marking the trees with silver handprints.'],
  ['aurora-reef','The Aurora Reef','magical enchanted reef sea tropical coral tidal flats','deepwater','water','beach','palm','geode','reeds','A rising tide leaves a glowing reef. A bell beneath the smallest island sounds once for each approaching sail.'],
];
function organic(api,material,x,y,rx,ry,phase,steps=34) {
  const points=Array.from({length:steps},(_,i)=>{
    const a=2*Math.PI*i/steps, d=.88+.08*Math.sin(3*a+phase)+.04*Math.cos(7*a-phase);
    return [x+rx*d*Math.cos(a),y+ry*d*Math.sin(a)];
  });
  return api.poly(material,points);
}
export const atlasWilds=regions.map(([key,name,tags,ground,accent,feature,a,b,c,brief],mode)=>({
  key,name,tags,category:mode===9?'Coasts':'Wilderness',w:92,h:70,description:brief,
  build(api) {
    const {put,surface,trail,oval}=api, rnd=dice(21861+mode*369);
    api.level(name);
    Object.assign(surface(0,0,92,70,ground),{name,note:brief,layer:'terrain'});
    const cluster=(x,y,r,density)=>{
      for(let j=0;j<density;j++) {
        const theta=rnd()*Math.PI*2,len=rnd()*r;
        const u=x+len*Math.cos(theta),v=y+len*Math.sin(theta);
        if(u<5||v<5||u>87||v>65)continue;
        put([a,a,b,c][Math.floor(rnd()*4)],u,v,360*rnd(),.7+rnd()*1.25);
      }
    };
    if(mode===6||mode===9) {
      const islands=[[16,16,13,12],[46,12,16,11],[76,18,14,13],[46,36,19,14],[16,52,15,14],[46,58,14,10],[76,51,14,14]];
      for(const [i,[x,y,rx,ry]] of islands.entries()) {
        organic(api,accent,x,y,rx+1,ry+1,i);
        organic(api,feature,x,y-1,rx-1,ry-1,i);
        cluster(x+3,y-3,5,8);cluster(x-5,y+2,3,5);
        const relic=put(i===3?'portal':i%2?'crystals':'statue',x,y,0,1.7);
        relic.name=['Westwatch','North wind','Crown shelf','Threshold','Blue beacon','Sundial','Last mooring'][i];
      }
      if(mode===6) {
        for(const [i,j] of [[0,1],[1,2],[0,3],[2,3],[3,4],[3,6],[4,5],[5,6]]) {
          const [x,y]=islands[i],[u,v]=islands[j];
          const p=trail('boardwalk',1.8,[[x,y],[u,v]]);
          p.structure='bridge';p.elevation=25;
          put('post',x*.7+u*.3,y*.7+v*.3);put('post',x*.3+u*.7,y*.3+v*.7);
        }
      } else for(const [x,y,angle] of [[27,29,60],[64,17,14],[16,36,-35],[61,49,114]])put('rowboat',x,y,angle,1.6);
      return;
    }
    if(mode===7) {
      for(let i=0;i<8;i++) {
        const theta=i*Math.PI/4,x=46+Math.cos(theta)*33,y=35+Math.sin(theta)*25;
        trail('tile',2,[[46,35],[x,y]]);
        oval(accent,x,y,9,8);oval(feature,x,y,7,6);
        put(i%2?'moon-mirror':'portal',x,y,i*45,1.8);
        for(let j=0;j<6;j++)put(j%2?'orb':'column',x+5*Math.sin(j*Math.PI/3),y+4*Math.cos(j*Math.PI/3));
      }
      oval('tile',46,35,13,10);put('astral-dial',46,35,0,3.8);return;
    }
    for(let i=0;i<23;i++){
      const x=9+rnd()*74,y=8+rnd()*54;
      organic(api,accent,x,y,4+rnd()*4,3+rnd()*4,rnd()*6.28);
      if(Math.abs(x-46)>16)cluster(x,y,6,6);
    }
    const ribbon=Array.from({length:26},(_,j)=>[46+8*Math.sin(.31*j+mode)+4*Math.cos(.53*j),7+j*2.24]);
    trail(accent,12,ribbon);
    const river=trail(feature,mode===4?8:6,ribbon);
    if(mode===1)Object.assign(river,{structure:'cliff',elevation:-20});
    for(const j of [6,17]) {
      const [x,y]=ribbon[j];
      trail(mode===2?'snow':'trail',2.4,[[4,y+1],[x-8,y],[x+8,y],[88,y-5]]);
      const span=surface(x-6,y-1.6,12,3.2,mode===2?'ice':'boardwalk');
      span.structure='bridge';span.elevation=5;
      for(const sign of [-1,1]) for(const side of [-1,1])put('post',x+5.8*sign,y+1.5*side,0,1.2);
    }
    if(mode===3) {
      organic(api,'gloom',66,36,19,14,.4);organic(api,'lava',66,36,15,11,.4);
      organic(api,'shale',67,36,7,6,1.1);put('shrine',67,36,0,1.6);put('geode',69,37);
    } else if(mode===5) {
      oval('grass',71,34,13,9);oval('water',71,34,10,7);
      for(const x of [61,67,75,81])put('palm',x,26,0,1.6);
      for(const x of [61,69,77])put('covered-wagon',x,47,90,1.2);
    } else if(mode===0) {
      trail('boardwalk',2.1,[[20,10],[30,22],[22,32],[30,47],[22,58]]);
      put('rowboat',44,30,30,1.3);
      for(let i=0;i<11;i++)put('lantern',23+i%2*4,12+4*i);
    } else if(mode===8) {
      oval('meadow',68,35,13,12);put('magic-circle',68,35,0,2.1);
      for(let i=0;i<16;i++)put(i%2?'tree':'mushrooms',68+9*Math.cos(i*Math.PI/8),35+9*Math.sin(i*Math.PI/8),i*19,1.65);
    } else {
      const shrine=api.room(64,27,15,13,mode===2?'night':'moss');shrine.name='Way shrine';
      api.door(71.5,40,0,2);put('shrine',71,30);put('offering',71,32);
      for(const x of [66,76])for(const y of [29,37])put(mode===1?'column':mode===2?'ice-prism':'statue',x,y);
    }
    for(let i=0;i<15;i++) {cluster(6+i*5.6,5,3,2);cluster(6+i*5.6,64,3,2);}
    oval('dirt',19,35,8,6);put('tent',16,33);put('campfire',20,35);put('travel-pack',18,37);
    put('bedroll',22,37,35);put('bedroll',22,32,-45);
    api.npc(5,['Alin','Garran','Yrsa','Nell','Roe','Tala','Brin','Zia','Ellis'][mode]+' Reed',19,33,false,'Trail guide',brief.split('.')[0]+'.');
  },
}));

function vessel(key,name,levels,shipWidth,description) {
  const w=82,h=50;
  return {key,name,w,h,category:'Coasts',tags:'multi deck multi-deck ships ship sailing naval sea vessel captain hold',description,floors:levels.length,
    build(api) {
      for(const [i,title] of levels.entries()) {
        api.level(title);
        const {put,surface,wall,door,stair}=api;
        const deck=shipWidth-i*1.12,x=5+i*1.8,tip=77-i*2.5;
        const outline=[[x,25-deck+3],[x+7,25-deck],[tip-24,25-deck],[tip-10,25-deck*.64],
          [tip,25],[tip-10,25+deck*.64],[tip-24,25+deck],[x+7,25+deck],[x,25+deck-3]];
        const ocean=surface(0,0,w,h,'deepwater');ocean.name=title;ocean.note=description;
        const hull=api.poly(i?'walnut':'oak',outline);hull.layer='indoor';hull.name=title;
        outline.forEach(([a,b],j)=>wall(a,b,...outline[(j+1)%outline.length]).h=.32);
        for(const side of [-1,1])for(let n=0;n<6;n++) {
          const px=16+n*6,py=25+side*(deck-1.35);
          put(i===0?'railing':i===1?'hammock':'crate',px,py,0,i===0?1.8:1);
          if(!i && n%2===1)put('rope-coil',px,py-side*1.5);
        }
        wall(24,25-deck,24,25+deck);door(24,25,90,2);
        if(!i) {
          put('ship-wheel',17,25,90,1.5);put('chart-table',14,20,90);put('stool',16,20);
          put('telescope',16,30,120);put('lantern',20,25);
          for (const px of [33,52]) {put('column',px,25,0,2.5);put('rope-coil',px+2.5,25);}
          put('rowboat',42,19,90,1.25);put('rowboat',42,31,90,1.25);put('wet-net',60,25);
          api.npc(2,key==='high-tide'?'Captain Ash':'Captain Wren',20,22,false,'Shipmaster',description);
        } else if(i===1) {
          put('canopy-bed',15,22,90);put('opal-carpet',18,25);put('pearl-inlay',17,29);put('letters',17,29);
          for(const px of [33,46,57]) {
            put('long-table',px,25);put('banquet-service',px,25);put('bench',px,23);put('bench',px,27);
          }
          put('stove',28,25);put('cask-rack',62,25,90);
        } else {
          put(i===2?'safe-deposit':'foundry-wheel',16,25,90,1.5);put('strongbox',20,21);
          for(const x of [29,37,45,53]) for(const y of [22,25,28]) put(i===2?['barrel','crate','silk-bolts'][y%3]:y===25?'foundry-wheel':'post',x,y,0,1.35);
          put('lantern',60,25);put('sack',18,29);put('chest',14,29);
        }
        for(const j of [i-1,i]) if(j>=0 && j<levels.length-1)
          stair('stairs',j%2?54:31,25+(j%2?5:-5),i===j?0:180,i===j?i+1:i-1).name='To '+levels[i===j?i+1:i-1];
      }
    }};
}
const coasts=[
  ['admirals-basin','Admiral’s Basin','naval port naval ports harbour shipyard dry dock fleet',
    'The admiral’s chart room overlooks three working piers. A visitor waits below the tide office.', 'Signal tower','Naval stores'],
  ['blue-archive','The Drowned Archive','underwater ruins submerged temple sea city reef ocean',
    'A submerged avenue ends at the doors of a library. The pearl elevator still descends into its flooded stacks.', 'Coral gallery','Sunken stacks'],
  ['cutlass-inlet','Gullshadow Inlet','pirate hideout pirate hideouts smuggler cove treasure island',
    'A concealed landing and a camp lead to a salt cave. The crew keeps a second ledger beneath the treasure room.', 'Sea caves','Captain’s refuge'],
];
export const atlasVoyages=[
  vessel('high-tide','The High Tide',['Weather deck','Crew and officers','Cargo hold','Bilge machinery'],13,
    'A four-deck trading ship carrying a new tide engine. Its captain wants to know why the bilge runs backwards.'),
  vessel('white-wing','The White Wing',['Main deck','Mess and berths','Silk hold'],10,
    'A three-deck courier sloop with a sheltered helm, crew hammocks and sealed bales of enchanted silk.'),
  ...coasts.map(([key,name,tags,description,first,second],mode)=>({
    key,name,tags,description,category:'Coasts',w:88,h:68,floors:3,
    build(api) {
      const {put,level,surface,stair,room,door,oval}=api;
      level(['Naval docks','Drowned avenue','Hidden beach'][mode]);
      Object.assign(surface(0,0,88,68,'deepwater'),{name,note:description});
      if(mode===0) {
        surface(0,0,88,33,'flagstone');surface(0,30,88,5,'boardwalk');
        for(const x of [15,43,71]) {
          surface(x-3,30,6,32,'boardwalk');
          for(let j=0;j<4;j++) {put('post',x-2.5,36+j*7);put('post',x+2.5,36+j*7);put('rope-coil',x+1,36+j*7);}
          for(const y of [40,54])put('rowboat',x-7,y,0,2.5);
          room(x-10,5,20,17,'oak').name='Dock office';
          door(x,22,0,2);put('chart-table',x,12);put('ship-wheel',x+6,10);put('bookcase',x-5,10);
          for(const d of [-1,1]) {put('crate',x+d*5,25);put('barrel',x+d*7,25);}
        }
      } else if(mode===1) {
        organic(api,'water',44,34,40,33,1.7);surface(12,28,64,12,'moss');
        oval('tile',44,34,17,18);put('lotus-font',44,34,0,2);
        for(let i=0;i<12;i++) {
          const a=i*Math.PI/6;put(i%3?'column':'rubble',44+14*Math.cos(a),34+14*Math.sin(a),i*28,1.6);
          put('geode',44+22*Math.cos(a),34+22*Math.sin(a),i*17,1.4);
        }
      } else {
        organic(api,'beach',44,34,43,32,1);organic(api,'grass',44,31,36,26,1);
        for(let i=0;i<22;i++)put(i%3?'palm':'boulder',44+27*Math.cos(i*.285),31+17*Math.sin(i*.285),i*35,1.4);
        for(const x of [31,43,55]) {put('tent',x,26);put('campfire',x,30);put('crate',x-2,33);put('barrel',x+2,33);}
        surface(40,42,6,21,'boardwalk');put('rowboat',48,58,0,1.7);
      }
      stair(mode===1?'portal':'stairs',30,32,0,1).name='To '+first;
      api.npc(4,['Rian Deep','Wisp-of-Salt','Polly Harbour'][mode],36,30,false,['Harbour pilot','Archivist','Lookout'][mode],description);
      for(const [i,title] of [first,second].entries()) {
        level(title);
        const base=room(22,18+i*2,44,31-i*4,mode===1?'moss':mode===2?'gloom':'oak');
        base.name=title;base.note=i?'The marked chest is empty. Its false bottom conceals a chart of the return route.':'The quartermaster’s seal appears on a box shipped before the port existed.';
        for(const x of [28,39,50,61]) for(const y of [24,42]) {
          put([['chart-table','crate'],['bookshelf','moon-mirror'],['cask-rack','treasure']][mode][i],x,y);
          put(mode===1?'crystals':i?'barrel':'stool',x+2.3,y);
          put('lantern',x-2.5,y);
        }
        put(mode===1?'astral-dial':'long-table',44,33,0,1.7);
        put(mode===2?'coins':'letters',44,33);put('bench',44,36);
        if(!i)stair(mode===1?'portal':'stairs',30,32,180,0).name='Back to shore';
        stair('spiral-stairs',58,32,i?180:0,i?1:2).name='To '+(i?first:second);
      }
    },
  })),
];
