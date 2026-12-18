import { addressBrief } from './steam-dress-addresses.mjs';
import { addressStyle, townStyle } from './steam-dress-palettes.mjs';
import { furnishBays } from './steam-dress-bays.mjs';
import { commission } from './steam-dress-scenes.mjs';
import { accentLight, changeArt, craft, dressShell, floorSeed, guard, isTable,
  lightRooms, localArt, offer, roomsOf, setDown } from './steam-dress-kit.mjs';

const common={
  nightstand:'home-bedside',dresser:'home-drawers',vanity:'home-dressing-table',
  'gilt-mirror':'home-triptych','folded-towels':'home-towel-stand',crib:'home-crib',
  'kitchen-counter':'home-counter-working',stove:'home-range',sink:'home-double-sink',
  oven:'home-stone-oven','dish-rack':'home-pots-rail',pantry:'home-open-pantry',
  'ale-taps':'home-bar-pumps','ale-flight':'home-bar-mugs','back-bar':'home-flagon-rack',
  'corner-bar':'home-bar-corner','cask-rack':'home-beer-cellar','wine-rack':'home-flagon-rack',
  'tavern-board':'home-tavern-board','tavern-sign':'home-stag-sign',pie:'home-torn-pie',
  spices:'home-spice-shelf',cheese:'home-cheese-fruit',fruit:'home-apple-basket',
  'tea-service':'home-tea-caddy',pot:'home-stockpot',chess:'home-draughts',
  woodpile:'home-wood-box',luggage:'home-bundle','fish-stall':'trade-fishmonger-display',
  'wet-net':'city-harbour-net',fish:'city-harbour-catch',rope:'city-harbour-ropes',
  'ship-wheel':'transit-helm',rowboat:'transit-dinghy','safe-deposit':'city-financial-coffer',
  scales:'city-financial-scales',coins:'home-loose-change','card-table':'home-poker',
  'gaming-wheel':'home-roulette',cards:'city-nightlife-cards',dice:'city-slums-dice',
  'judges-bench':'city-financial-judge','royal-decree':'city-financial-ballot',
  'school-desk':'city-academia-desks',quill:'city-academia-quills',telescope:'city-academia-telescope',
  globe:'city-academia-globe',astrolabe:'city-academia-orrery','magic-circle':'city-academia-circle',
  candles:'glow-votive',candelabra:'glow-branches','station-clock':'transit-station-time',
  'medicine-case':'field-medical',coffin:'field-grave-coffin',grave:'field-grave-slab',
  letters:'home-missive','loose-keys':'home-key-tag',drums:'city-entertainment-drums',
  piano:'home-piano','mask-pair':'city-entertainment-mask','travel-pack':'field-bed-kit',
};
const byCraft={rug:'rug',stool:'stool',bench:'bench',shelf:'shelf',screen:'screen',
  'silk-screen':'screen',vase:'vessel',hearth:'hearth',shrine:'shrine'};
const byGrade={wardrobe:'wardrobe',armchair:'chair',sofa:'sofa',chaise:'sofa',
  'double-bed':'bed','canopy-bed':'bed',tub:'bath',bath:'bath','pearl-bath':'bath'};
const sortedBySize=(a,b)=>b.w*b.h-a.w*a.h;
const bold=new Set(['court','bank','rail','school','science','shrine','magic','stage','watch']);
const supplies=new Set(['crate','sack','basket','barrel','cloth','potions','herbs','book-stack',
  'trade-tools','silk-bolts','produce','market-stall','opal-coffer','travel-pack','alchemy']);
const service=new Set(['shop','clinic','gaming','factory','tea','post','ale','dock','hotel']);
const job=new Set(['workbench','bellows','loom','spinning-wheel','anvil','grindstone','easel','alchemy','sawhorse']);
const formal=new Set(['noble','royal','wealthy']);
function furniture(key,s,b,variation){
  const high=formal.has(s.grade);
  const house=role=>'home-'+role+'-'+s.grade;
  if(byCraft[key])return craft(s,byCraft[key]);
  if(byGrade[key])return house(byGrade[key]);
  switch(key){
    case 'column':return s.column;
    case 'cart':return s.region==='kana'?'transit-motor':s.region==='dashnormantica'?'transit-munitions':null;
    case 'bookcase':case 'bookshelf':
      return b.type==='school'||b.trade==='books'?'city-academia-library':variation?craft(s,'shelf'):'home-bookcase';
    case 'chest':return b.type==='factory'?'transit-iron-box':craft(s,'chest');
    case 'strongbox':return b.type==='bank'?'city-financial-coffer':'transit-iron-box';
    case 'cot':case 'bed':return variation?craft(s,'bed'):house('bed');
    case 'chair':return variation?craft(s,'chair'):house('chair');
    case 'throne':case 'lion-throne':case 'high-chair':return localArt(s,'seat');
    case 'pew':return b.type==='shrine'?'city-religion-pew':craft(s,'bench');
    case 'altar':return b.type==='shrine'?'city-religion-altar':craft(s,'shrine');
    case 'lectern':return b.type==='shrine'?'city-religion-lectern':'city-academia-lectern';
    case 'font':return 'city-religion-font';
    case 'fountain':return high?'city-nobles-fountain':null;
    case 'desk':case 'writing-desk':return bold.has(b.type)?localArt(s,'office'):craft(s,'desk');
    case 'table':case 'long-table':return variation?craft(s,'table'):house('table');
    case 'bar':return b.type==='shop'?house('counter'):variation?craft(s,'bar'):house('bar');
    case 'fireplace':return b.type==='ale'?'home-pub-fire':craft(s,'hearth');
    case 'round-rug':case 'mosaic':return localArt(s,'roundel');
    case 'candle':return s.region==='leinum'||s.region==='xinagaom'?'glow-bottle':'glow-finger';
    case 'lantern':return variation?craft(s,'lantern'):s.lamp;
    case 'brazier':case 'campfire':return s.flame;
    case 'floor-lamp':return s.lamp;
    case 'chandelier':return s.pendant;
    case 'sun-banner':case 'stag-banner':return localArt(s,'standard');
    case 'goblet':case 'tankard':case 'cider-jug':case 'teapot':return s.drink;
    case 'feast':case 'bread':return s.meal;
    case 'tree':case 'pine':case 'snow-fir':case 'palm':return s.tree;
    case 'plant':case 'flowers':case 'shrub':return s.fern;
    case 'orb':case 'crystals':return s.region==='lilium'?'glow-fairy':'glow-crystal';
    case 'crate':return b.type==='dock'||b.type==='rail'?'transit-cargo':null;
    case 'barrel':return b.type==='factory'?'transit-fuel':b.type==='dock'?'transit-barrel':null;
    case 'workbench':return b.type==='factory'?'city-industrial-workbench':null;
    case 'brew-kettle':case 'cauldron':return b.type==='magic'?'trade-alchemy-work':null;
    default:return common[key];
  }
}

const skyLights=new Set(['leinum','xinagaom']);
function refit(placed,style,b,seed){
  const stock=service.has(b.type);
  let onDisplay=false,working=false;
  for(const [o,key] of placed){
    if(o.asset!==key||guard(o)||o.hidden||o.structure||o.interaction)continue;
    let art;
    // Keep individual clues recognisable. Sell the local trade on the
    // counters and in the workshops instead of filling circulation space.
    if(!o.name&&!o.note){
      if(stock&&job.has(key)&&!working&&o.w>=1.45){
        art=b.work;working=!!art;
      }else if(stock&&supplies.has(key)&&!onDisplay){
        art=b.goods;onDisplay=!!art;
      }
    }
    const choice=(seed+floorSeed(key))%2;
    art ||= furniture(key,style,b,choice);
    if(art)changeArt(o,art);
    else if(['court-carpet','bedroll','runner','sheepskin','cushion','mat'].includes(key)){
      o.fabric=style.fabric;
      if(style.grade==='poor')o.wear='worn';
    }else if(['railing','post','chart-table','side-table','round-table','tea-table'].includes(key))o.finish=style.wood;
    if(key==='clock-train')o.motion='cogs';
    if(skyLights.has(style.region)&&key==='lantern')o.motion='fireflies';
    if(key==='ice-prism')o.motion='crystal';
    if(key==='fountain')o.motion='ripple';
    if(style.frost&&['snow-fir','woodpile'].includes(key))o.wear='frozen';
  }
}

function regionalLight(f,rooms,s,seed){
  const area=rooms[0]?.w*rooms[0]?.h||0;
  if(area<45)return;
  // Fireflies survive the war along the eastern snow line. The flocks in
  // the south are pink-white, and gather at the edges of the crystal city.
  const key=({leinum:'realm-leinum-swarm',xinagaom:'glow-bottle',
    lilium:'realm-lilium-fairy',graindonedain:'wild-elven-starlight'})[s.region];
  if(!key)return;
  const light=offer(f,rooms[0],key,(seed+3)%4,area>115?.78:.61,true);
  if(!light){
    if(skyLights.has(s.region)){
      const jar=f.objects.find(o=>!o.hidden&&o.asset?.startsWith('glow-'));
      if(jar)jar.motion='fireflies';
    }
    return;
  }
  light.motion=['leinum','xinagaom'].includes(s.region)?'fireflies':'fairies';
  accentLight(light,Math.min(53,Math.round(Math.sqrt(area)*3.2)),s.cool,88,41);
}

const purpose=[
  [/ward|surgery|sick|clinic|hospital/i,'trade-potions-display'],
  [/dorm|guest|suite|lodging|bedroom|chamber|sleep/i,'home-valet'],
  [/kitchen|bake|larder|pantry|scullery/i,'home-pots-rail'],
  [/office|counting|registry|planning|consulting|study/i,'city-commerce-ledger'],
  [/archive|library|record|scribe|scriptorium|reading|map room/i,'trade-scrolls-display'],
  [/prayer|chapel|vestry|altar|priest/i,'city-religion-prayer'],
  [/stores|cargo|baggage|store room|warehouse/i,'transit-cargo'],
  [/dining|banquet|refectory/i,'home-royal-setting'],
  [/bath|washing|washroom|laundry/i,'home-towel-stand'],
  [/laboratory|laboratories|workroom|mixing/i,'trade-alchemy-work'],
  [/armoury|guard|barracks|garrison/i,'city-military-weapon-rack'],
  [/cellar|barrels|wine/i,'home-bottle-crate'],
  [/forge|smithy/i,'city-industrial-toolbox'],
];
function setDressing(f,rooms,tables,s,b,seed){
  const stock=service.has(b.type);
  const primary=rooms[0];
  const art=new Set(f.objects.map(o=>o.asset));
  const phase=seed%4;
  if(primary){
    if(!art.has(b.feature))offer(f,primary,b.feature,phase,primary.w*primary.h>85?1:.8,true);
    if(b.work&&!art.has(b.work))offer(f,rooms[1]||primary,b.work,(phase+1)%4,.9);
    const count=Math.min(rooms.length,4);
    for(let i=1;i<count;i++){
      const room=rooms[i];
      if(room.w*room.h<36)continue;
      let extra=purpose.find(([re])=>re.test(room.name||''))?.[1];
      if(extra==='home-valet'&&s.grade==='poor')extra='home-bundle';
      if(extra==='home-royal-setting'&&!formal.has(s.grade))extra=s.meal;
      if(!extra&&i===1)extra=s.stock;
      if(!extra||art.has(extra))continue;
      offer(f,room,extra,(phase+i)%4,.88);
      art.add(extra);
    }
    if(primary.w*primary.h>100){
      const signature=bold.has(b.type)?localArt(s,'standard'):stock?s.stock:s.fern;
      if(!art.has(signature))offer(f,primary,signature,(phase+2)%4,.92);
    }
    if(primary.w*primary.h>180&&b.trade&&!art.has('trade-'+b.trade+'-wares'))
      offer(f,primary,'trade-'+b.trade+'-wares',phase,.9);
    regionalLight(f,rooms,s,seed);
  }
  let sold=false;
  for(const [i,t] of tables.slice(0,5).entries()){
    const item=i===0?b.goods:i%3===0?s.drink:i%2?s.meal:s.stock;
    if(!item)continue;
    const shown=setDown(f,t,item,i?1.06:1.41);
    if(shown&&i===0)sold=true;
  }
  if(!sold&&b.goods&&!art.has(b.goods)&&primary&&stock)
    offer(f,primary,b.goods,(phase+3)%4,1.08);
}

export function dressSteamRoom(plan,f,slug,brief=addressBrief(f),{landmarks=true}={}){
  if(!brief||!townStyle(slug))return;
  const s=addressStyle(slug,f,brief);
  const seed=floorSeed(slug+'/'+f.name+'/'+f.addressKey);
  const rooms=roomsOf(f);
  const props=f.objects.filter(o=>o.kind==='prop');
  const tables=props.filter(o=>isTable(o)&&!o.hidden&&!guard(o)).sort(sortedBySize);
  const placed=props.map(o=>[o,o.asset]);
  dressShell(f,s,brief,rooms);
  if(landmarks)commission(plan,f,s);
  if(f.name==='Survey Office · Star platform'){
    const compass=props.find(o=>o.asset==='astrolabe'&&!guard(o));
    if(compass)changeArt(compass,'transit-meter');
  }
  refit(placed,s,brief,seed);
  setDressing(f,rooms,tables,s,brief,seed);
  furnishBays(f,s,brief,rooms,seed);
  // A hanging lamp and a table candle should not have equal reach.
  lightRooms(f,s,rooms,seed);
}

export function dressSteamRooms(plan,slug){
  for(const f of plan.floors.slice(1))dressSteamRoom(plan,f,slug);
  return plan;
}
