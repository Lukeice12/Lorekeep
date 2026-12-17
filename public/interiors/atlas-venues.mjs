// Each address specifies the public hall, its private upper floor, two suites,
// a local contact and a DM lead. Only materialize the chosen address.
const venues = [
  ['ink-court','The Court of Black Ink','Civic',48,34,'courthouse justice trial judge magistrate law',
    'Assize hall','Witness apartments','Records','Council','court','scribes','Linnet Vail','Clerk of assizes',
    'Two depositions on the same theft bear identical ink blots. The witness upstairs remembers signing only one.'],
  ['salt-lock','Saltlock Gaol','Civic',50,40,'prison jail gaol cells jailer',
    'Remand block','High custody','Stores','Watch','cells','cells','Orrin Sedge','Keeper of keys',
    'The newest cell has two numbers. The old one opens a holding room the governor has struck from the register.'],
  ['eight-vaults','Bank of Eight Seals','Civic',46,36,'bank vault mint money exchange',
    'Exchange floor','Private vaults','Records','Treasury','exchange','vault','Fera Brass','Chief cashier',
    'A customer left a sealed coffer as collateral. The register shows seven keys returned and the eighth still on loan.'],
  ['blue-hammam','The Blue Hammam','Civic',44,38,'bathhouse bath spa steam baths baths',
    'Warm pools','Perfume salon','Linen','Changing rooms','baths','salon','Sael Olin','Bath attendant',
    'A regular pays for a changing booth every day and never bathes. A message waits in the hem of a towel.'],
  ['saffron-stage','Saffron Street Opera','Civic',56,44,'theatre theater performing arts costumes music opera',
    'Orchestra and stalls','Dress circle','Dressing rooms','Stores','stage','gallery','Minra Vale','Stage manager',
    'The lead singer has vanished between acts. Only the understudy knows which balcony overlooks the escape stair.'],
  ['hearth-hospital','House of the Quiet Bell','Civic',54,38,'hospital infirmary medical ward healer clinic',
    'Receiving ward','Long-stay ward','Dispensary','Kitchen','ward','recovery','Alda Pen','Ward sister',
    'An anonymous patient wakes at each bell with a new memory. A visitor waits to claim the next one.'],
  ['red-slate','Red Slate School','Civic',44,32,'school classroom schoolhouse lesson education pupils',
    'Classrooms','Geography school','Library','Workshop','classroom','navigation','Bero Quin','Schoolmaster',
    'Three pupils drew the same undiscovered island independently. Their teacher has hidden each drawing in a different desk.'],
  ['birdsong-house','Birdsong Mansion','Estates',58,42,'mansion mansions estate noble luxury ball ballroom house',
    'Ballroom','Family apartments','Salon','Kitchen','ball','suite','Celia March','House steward',
    'The ballroom is booked tonight by an heir who died last winter. Someone has put fresh flowers in her room.'],
  ['thornbar-manor','Thornbar Hall','Estates',60,46,'fortified manor estate battlement fortified manor house castle',
    'Defended hall','Tower walk','Watch','Council','manor','watch','Sybil Thorn','Castellan',
    'The household prepares for a siege, but every locked door faces the garden. The gardener has the only spare key.'],
  ['regents-garden','The Regent’s Terraces','Estates',64,48,'royal gardens topiary garden estate palace greenhouse',
    'Royal gardens','Winter conservatory','Orangery','Salon','garden','orchard','Tali Sun','Royal gardener',
    'One of the trees bears letters instead of fruit. Read them in shade before the ink fades.'],
  ['opal-palace','Palace of Opal Rain','Estates',68,50,'royal palace palace courts royal audience throne apartments',
    'The pearl audience','Privy chambers','Council','Treasury','palace','suite','Toran Wind','Royal chamberlain',
    'A rain shower falls on the throne whenever the ruler tells a lie. A servant has quietly moved the throne.'],
  ['herring-den','The Herring Exchange','Underworld',48,34,'smuggler dens smugglers den contraband smuggling docks hideout',
    'Fish exchange','Hidden cargo loft','Stores','Navigation','fish','contraband','Kitt Eel','Night porter',
    'The dock tally includes an extra boat each new moon. Its cargo is addressed to a street swallowed by the sea.'],
  ['brass-game','House of the Brass Jack','Underworld',52,36,'gambling houses gambling house game casino cards roulette',
    'Public tables','High stakes room','Salon','Treasury','games','exchange','Marn Kite','Croupier',
    'The brass wheel stopped on an unmarked slot. The house owes a favour to whoever holds the matching ivory chip.'],
  ['cinder-ring','The Cinder Ring','Underworld',56,42,'fighting pits fighting pit arena wrestling contest',
    'Sand ring','Spectators’ gallery','Changing rooms','Dispensary','ring','gallery','Pell Soot','Ring announcer',
    'Every contestant has been paid to lose the next bout. The purse is hidden under the spectators’ seats.'],
  ['keyless-lodge','Guild of the Keyless','Underworld',50,38,'thieves guilds thieves guild hideout thief rogue secrets',
    'False locksmith shop','The night council','Workshop','Records','workshop','council','Nera Lock','Guild factor',
    'The lodge only opens for a key without teeth. A guest has left one inside a sealed envelope.'],
  ['willow-cloister','Willowglass Monastery','Sacred',58,44,'monasteries monastery cloister temple monks abbey',
    'Cloister garden','Scriptorium','Kitchen','Dormitory','cloister','scribes','Brother Reed','Keeper of books',
    'The monks copy a single unfinished sentence. A visitor has added a full stop to the oldest copy.'],
  ['twelve-lights','Cathedral of Twelve Lights','Sacred',62,50,'cathedral cathedrals sacred church temple basilica nave',
    'Grand nave','Choir loft','Chapel','Library','nave','choir','Ora Dawn','Cantor',
    'The choir cannot sing the final note until the twelfth light is restored. Its wick is missing from the reliquary.'],
  ['last-ascent','The Pilgrim’s Last Ascent','Sacred',52,42,'pilgrimage sites pilgrimage pilgrims sacred waystation sanctuary',
    'Pilgrim court','Shrine of arrival','Dormitory','Kitchen','pilgrims','shrine','Mori Wayside','Pilgrim guide',
    'A pair of muddy footprints begins at the shrine and ends at an empty bed. Nobody saw the traveller approach.'],
  ['veiled-choir','Sanctuary of the Veiled Choir','Sacred',54,44,'cult sanctuaries cult sanctuary ritual temple secret shrine',
    'Hall of veils','The unseen choir','Chapel','Records','cult','ritual','Yvra Glass','Choir sentinel',
    'Each mask bears a name on its inner face. The empty place at the altar is reserved for a visitor.'],
  ['cloud-academy','The Cloudwright Academy','Arcane schools',64,46,'magical academies academy wizard magic school laboratory astral',
    'Lecture rotunda','Practical astronomy','Library','Laboratory','academy','observatory','Aster Noon','Professor of tides',
    'A scale planet refused to follow its orbit and now casts a shadow over the real city. The lecture notes show where it will pass.'],
];

const suites = {
  Records:['writing-desk','letters','bookcase','scroll','book-stack','loose-keys'],
  Council:['pearl-inlay','royal-decree','high-chair','chair','chair','sun-banner'],
  Stores:['crate','travel-pack','barrel','sack','woodpile','chest'],
  Watch:['workbench','loose-keys','prison-bars','bench','strongbox','lantern'],
  Treasury:['safe-deposit','coins','safe-deposit','opal-coffer','strongbox','scales'],
  Linen:['table','folded-towels','wardrobe','silk-bolts','basket','tub'],
  'Changing rooms':['bench','folded-towels','silk-screen','wardrobe','gilt-mirror','bath'],
  'Dressing rooms':['vanity','mask-pair','gilt-mirror','silk-screen','silk-bolts','chair'],
  Dispensary:['alchemy','herbs','medicine-case','potions','medicine-case','sickbed'],
  Kitchen:['kitchen-counter','bread','oven','dish-rack','pantry','barrel'],
  Library:['desk','book','bookshelf','bookcase','globe','armchair'],
  Workshop:['sawhorse','loose-keys','workbench','grindstone','woodpile','anvil'],
  Salon:['tea-table','tea-service','peacock-divan','armchair','floor-lamp','harp'],
  Orangery:['lotus-font','flowers','palm','plant','garden','shrub'],
  Navigation:['chart-table','quill','globe','telescope','book-stack','ship-wheel'],
  Dormitory:['cot','travel-pack','bed','nightstand','wardrobe','bedroll'],
  Chapel:['altar','offering','statue','font','candelabra','pew'],
  Laboratory:['alchemy','geode','foundry-wheel','cauldron','medicine-case','orb'],
};
function suite(api,key,x,y) {
  const [a,b,c,d,e,f]=suites[key];
  api.put('rug',x,y,0,1.3);
  api.put(a,x,y);api.put(b,x+.25,y-.15);
  api.put(c,x-2.7,y-3.1);api.put(d,x+2.7,y-3.1);
  api.put(e,x-2.7,y+3.1);api.put(f,x+2.7,y+3.1);
  api.put('lantern',x-4,y);api.put('stool',x,y+1.65);
}
function arrange(api,purpose,cx,cy,span,depth) {
  const put=(key,x,y,r=0,s=1)=>api.put(key,cx+x,cy+y,r,s);
  const twin=(key,x,y,r=0,s=1)=>{for(const side of [-1,1]) put(key,side*x,y,side*r,s);};
  const row=(key,n,y,step,s=1)=>{for(let i=0;i<n;i++)put(key,(i-(n-1)/2)*step,y,0,s);};
  const oval=(material,x,y,w,h)=>Object.assign(api.oval(material,cx+x,cy+y,w,h),{layer:'indoor'});
  const ring=(key,r,n,scale=1)=>{for(let i=0;i<n;i++) {
    const a=2*Math.PI*i/n;
    put(key,r*Math.sin(a),-r*Math.cos(a),i*360/n,scale);
  }};
  const aisle=(asset,y=1)=>{for(let i=0;i<3;i++) twin(asset,4,y+i*2.9,0,1.1);};
  const dais=()=>{put('velvet-dais',0,-depth+4,0,1.7);twin('column',4.7,-depth+4,0,1.3);};
  switch(purpose) {
    case 'court': dais();put('judges-bench',0,-depth+4);put('high-chair',0,-depth+2.35,180);
      twin('lectern',3.3,-1);aisle('bench');break;
    case 'cells':
      for (const sign of [-1,1]) for (let i=0;i<3;i++) {
        const x=sign*(span-3.2), y=-8+i*7;
        api.room(cx+x-2.7,cy+y-2.8,5.4,5.6,'gloom').name='Cell '+(i+(sign<0?1:4));
        Object.assign(api.door(cx+x-sign*2.7,cy+y,90,1.6),{doorState:'locked'});
        put('cot',x+sign,y-1,90,.82);put('bucket',x+sign,y+1.6);put('grate',x-.75*sign,y+1.4,0,.7);
      } put('loose-keys',0,0);break;
    case 'exchange': row('judges-bench',3,-3,4.2);row('scales',3,-3,4.2);row('stool',3,-5,4.2);
      row('safe-deposit',3,-8,4);twin('bench',4,4);twin('post',2,1);break;
    case 'vault': for(const y of [-7,-2,3,8]) {twin('safe-deposit',4.75,y);twin('strongbox',4.7,y+1.5);}
      put('opal-coffer',0,-5);break;
    case 'baths': case 'salon':
      oval('tile',0,0,span-1,depth-2);put('lotus-font',0,0,0,1.4);
      for(const y of [-6,5]) {twin(purpose==='baths'?'pearl-bath':'peacock-divan',4,y,0,1.3);twin('folded-towels',4,y+2);}
      twin('silk-screen',span-1.6,0,90);break;
    case 'stage': case 'gallery': case 'choir':
      oval('walnut',0,-7,8,4);put('platform',0,-7,0,2);put(purpose==='choir'?'organ':'piano',0,-7,0,1.5);
      twin('harp',4,-7);twin('sun-banner',6,-8);aisle('pew',0);twin('mask-pair',3.5,-4);
      if(purpose==='gallery') Object.assign(api.surface(cx-8,cy-2,16,2,'oak'),{structure:'balcony',elevation:10});break;
    case 'ward': case 'recovery':
      for(const y of [-7,-2,3,8]) {twin('sickbed',5,y,90);twin('nightstand',7,y+1.7);twin('folded-towels',7,y+1.7);}
      put('medicine-case',0,-8);break;
    case 'classroom': case 'navigation': case 'academy':
      row('bookcase',4,-depth+1,3.1);put(purpose==='academy'?'astral-dial':'lectern',0,-6,0,1.4);
      for(const y of [-2,2,6]){twin(purpose==='navigation'?'chart-table':'school-desk',4,y);twin('chair',4,y+1.4);twin('chalk-slate',4,y,0,.66);}
      twin('globe',6,-6);break;
    case 'ball': case 'garden': case 'orchard': case 'cloister':
      if(purpose==='ball') {put('dance-floor',0,0,0,2.1);put('chandelier',0,0);twin('peacock-divan',7,-4,90);}
      else {oval('meadow',0,0,span-1,depth-2);put('lotus-font',0,0,0,1.65);ring('flowers',3.8,10,1.25);}
      for(const y of [-8,-3,3,8]) {twin(purpose==='orchard'?'tree':purpose==='ball'?'column':'hedge',span-2,y,90,1.25);}
      twin('bench',5,7);
      if(purpose==='garden')twin('moth-canopy',6,-8,0,1.3);
      break;
    case 'suite': put('opal-carpet',0,0,0,1.8);put('canopy-bed',0,-7,0,1.65);
      twin('nightstand',3.6,-7);twin('floor-lamp',5,-7);put('peacock-divan',0,5);
      twin('gilt-mirror',7,1,90);put('vanity',6,-4);put('perfume-tray',6,-4);break;
    case 'manor': case 'council': case 'palace': case 'watch':
      dais();put(purpose==='palace'?'lion-throne':'high-chair',0,-depth+4);twin('stag-banner',6,-depth+4);
      put('court-carpet',0,2,0,2);
      for(const y of [-4,0,4]) {twin('pearl-inlay',5.2,y);twin(purpose==='watch'?'letters':'banquet-service',5.2,y);twin('bench',5.2,y+1.6);}
      break;
    case 'fish': case 'contraband': case 'workshop':
      for(const y of [-7,-2,3,8]) {
        twin(purpose==='fish'?'fish-rack':purpose==='workshop'?'sawhorse':'crate',5,y,0,1.15);
        twin(purpose==='fish'?'wet-net':purpose==='workshop'?'loose-keys':'silk-bolts',5,y+1.75);
      } put('trapdoor',0,-6);break;
    case 'games': case 'ring':
      oval(purpose==='games'?'tile':'sand',0,0,7,7);
      if(purpose==='games'){put('gaming-wheel',0,0,0,1.5);ring('stool',3.1,8);twin('card-table',5,-6);twin('ivory-chips',5,-6);}
      else {ring('post',5.4,12,1.4);ring('bench',7.4,12,1.1);put('sun-banner',0,-9);}
      break;
    case 'scribes':
      for (const y of [-6,0,6]) {twin('writing-desk',4,y);twin('letters',4,y);twin('chair',4,y+1.6);twin('bookcase',span-1,y,90);}
      break;
    case 'nave': case 'pilgrims': case 'cult': case 'shrine':
      dais();put('altar',0,-depth+4,0,1.15);twin('statue',6,-depth+4,0,1.4);
      aisle(purpose==='pilgrims'?'bedroll':'pew',0);twin('font',6,-4);
      if(purpose==='cult'){put('summoning-seal',0,-4,0,1.45);twin('mask-pair',3,-4);}
      else put('runner',0,2,0,1.75);break;
    case 'ritual': case 'observatory':
      put(purpose==='ritual'?'summoning-seal':'astral-dial',0,0,0,1.7);
      ring(purpose==='ritual'?'brazier':'telescope',6.5,8,1.15);ring('geode',4.75,8);
      put('portal',0,-9);break;
  }
}

export const atlasVenues=venues.map(([key,name,type,w,h,tags,lower,upper,west,east,main,high,person,role,note],i)=>({
  key,name,type,w,h,tags,category:'Interiors',floors:2,
  description:lower+', '+west.toLowerCase()+' and '+east.toLowerCase()+' with stairs to '+upper.toLowerCase(),
  build(api) {
    const cx=w/2,cy=h/2,span=Math.floor(w*.215),depth=cy-3;
    for(let n=0;n<2;n++) {
      const title=n?upper:lower, style=['marble','stone','tile','marble','walnut','ash','oak'][i%7];
      api.level(title);
      const centre=api.room(cx-span,3,span*2,h-6,n?'walnut':style);
      Object.assign(centre,{name:title,note});
      const arranged=n?high:main;
      arrange(api,arranged,cx,cy,span,depth);
      for(const sign of [-1,1]) {
        const width=cx-span-3, x=sign<0?3:cx+span;
        const inset=(i+(sign<0?2:0)+n*3)%5, y=4+inset, tall=h-8-2*inset;
        const group=sign<0?west:east, roomCentre=x+width/2;
        const split=tall>=30 && ((sign<0?0:1)+i+n)%2===0;
        for(let part=0;part<=(split?1:0);part++) {
          const height=split?tall/2:tall,top=y+part*height;
          const purpose=part?['Records','Library','Stores','Salon'][i%4]:group;
          const room=api.room(x,top,width,height,n?style:'oak');
          room.name=purpose;
          suite(api,purpose,roomCentre,top+height/2);
          api.window(x+(sign<0?0:width),top+height*.5,90,2.2);
          const door=api.door(cx+sign*span,top+height/2,90,2);
          if(purpose==='Treasury')door.doorState='locked';
          if(part===0)api.window(roomCentre,top,0,2.2);
          if(height>20) {
            api.put('bookshelf',roomCentre,top+1);
            api.put('bench',roomCentre,top+height-1.4);
            api.put('plant',roomCentre-3,top+height-1.5);
          }
        }
      }
      api.window(cx-4,3,0,2.2);api.window(cx+4,3,0,2.2);
      api.door(cx,h-3,0,2.5);
      api.put('portico',cx,h-2,0,1.2);
      const step=api.stair(i%2?'stairs':'spiral-stairs',cx+span-2.2,h-5.3,0,1-n);
      step.name='To '+(n?lower:upper);
      api.put('lantern',cx-span+1.4,h-4.5);
      if(!n) api.npc(i%16,person,cx-1.5,cy+depth-3,false,role,role+' at '+name+'.');
    }
  },
}));
