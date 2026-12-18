import { art, G } from './prop-ink.mjs';
import { cargo, pier, fitting, deck, vessel } from './art-transport-harbour.mjs';
import { rail, engine, wagon, station } from './art-transport-rail.mjs';
import { road, plane, airship, airfield } from './art-transport-vehicles.mjs';
import { pipe, works } from './art-transport-industry.mjs';

export const transportArt=[];
const shelves={
  dock:'Docks & freight',ship:'Vessels',deck:'Ship fittings',road:'Road vehicles',
  rail:'Railways',air:'Airfields',industry:'Steam works',
};
const surfaces=new Set(['track','platform','deck','pier','runway','pipe','conveyor']);
const detail=new Set(['rigging','signal','cargo','helm','weapon']);
function set(transport,role,draw,W,H,tags,rows) {
  for(const [key,name,style,w,h=w,effect,light] of rows){
    const id='transit-'+key;
    const layer=surfaces.has(role)?'rug':detail.has(role)?'detail':'prop';
    transportArt.push({id,name,w,h,role,transport,layer,category:shelves[transport],
      tags:[...new Set([transport,role,...tags.split(' '),...key.split('-')])],
      ...(effect?{effect}:{}),...(light?{light}:{}),
      ...(role==='pier'?{structure:'bridge'}:{}),
      draw:()=>art(W,H,G(W/2,H/2,draw(style))),
    });
  }
}

set('rail','track',rail,100,100,'railroad rails track train station railway sleeper',[
  ['track','Straight railway track','straight',4],
  ['track-curve','Quarter-circle railway bend','curve',4],
  ['track-half','45° railway bend','half',4],
  ['track-diagonal','Diagonal rail section','diagonal',4],
  ['track-switch','Right-hand rail switch','switch',4],
  ['track-left','Left-hand rail switch','left',4],
  ['track-crossing','Right-angle rail crossing','crossing',4],
  ['track-end','Track end and buffer stop','end',4],
  ['level-crossing','Plank level crossing','grade',4],
  ['turntable','Locomotive turntable','swivel',4,4,'spin'],
]);
set('rail','locomotive',engine,180,57,'steam locomotive train engine railway',[
  ['locomotive','Cardinal steam engine','standard',6.9,2.1,'locomotive','lantern'],
  ['express','Royal blue express','express',7.4,2.1,'locomotive','lantern'],
  ['freight-engine','Freight shunter','freight',6.45,2.1,'steam','lantern'],
]);
set('rail','wagon',wagon,180,57,'train station railcar wagon railway freight',[
  ['tender','Coal tender','tender',5.35,2.1],['coach','Passenger coach','coach',7.25,2.1],
  ['saloon','Private saloon car','saloon',7.3,2.1],['boxcar','Sliding-door boxcar','boxcar',6.25,2.1],
  ['tanker','Boiler tank wagon','tank',6.8,2.1],['log-car','Timber flatcar','logs',6.65,2.1],
  ['freight-car','Loaded freight wagon','cargo',6.65,2.1],['flatcar','Empty goods flatcar','flat',6.65,2.1],
]);
set('rail','platform',station,164,57,'railway station train platform paving',[
  ['platform','Passenger platform and benches','platform',6,2.25],
  ['freight-platform','Loading platform and parcels','freight',6,2.25],
  ['station-canopy','Station canopy','canopy',6,2.25],
  ['platform-bay','Open platform section','bay',6,2.25],
]);
set('rail','signal',station,100,100,'station railway train signal control',[
  ['semaphore','Semaphore and signal lamp','signal',1.45,1.75,null,'mushrooms'],
  ['station-time','Railway concourse clock','clock',1.65,1.65,'clock'],
  ['points','Signal box lever frame','control',2.45,1.9],
]);

set('dock','pier',pier,150,57,'harbour port dock walkway plank timber pier',[
  ['pier','Timber fishing pier','straight',6,2.25],['wharf','Loaded merchant wharf','wharf',6,2.25],
  ['rope-pier','Rope-railed pier','rope',6,2.25],
]);
set('dock','pier',pier,100,100,'harbour port dock walkway plank timber pier',[
  ['pier-bend','Pier elbow','corner',4.5],['pier-fork','Pier junction','tee',4.5],
]);
set('dock','cargo',cargo,100,100,'harbour port warehouse goods market shipment cargo storage',[
  ['cargo','Cross-braced shipping crate','crate',1.5],['parcel','Rope-bound parcel','roped',1.15],
  ['manifest','Quayside manifest crate','marked',1.65],['tea','Pale tea chest','box',1.3],
  ['iron-box','Banded armaments box','iron',1.6],['fish','Fresh catch crate','fish',1.6,1.3],
  ['cloth','Imported silk rolls','cloth',1.8,1.45],['nets','Netted grain sacks','net',1.8,1.55],
  ['ore','Ore shipping tray','ore',1.85,1.45],['spices','Three spice sacks','spice',1.6],
  ['barrel','Waterfront cask','barrel',1.15],
]);
set('dock','rigging',fitting,100,100,'wharf harbour ship dock mooring',[
  ['bollard','Double mooring bollard','bollard',1.65,1.35],
  ['net','Stretched fishing net','net',2.3,2.15],['crane','Dockside lifting jib','crane',3.65,3.8,'cogs'],
]);

set('deck','deck',deck,152,70,'ship deck interior modular shipboard planks',[
  ['deck','Open deck section','deck',6,2.8],['bow','Tapered bow section','bow',6,2.8],
  ['stern','Stern and wheel','stern',6,2.8],['cabin','Captain’s sleeping cabin','quarters',6,2.8],
  ['hold','Open cargo deck','cargo',6,2.8],['gun-deck','Broadside gun deck','gun',6,2.8],
]);
set('deck','rigging',fitting,100,100,'ship deck rope rigging maritime',[
  ['mast','Mainmast and stays','mast',1.95],['anchor','Admiralty anchor','anchor',1.7,1.85],
  ['rope','Seaman’s rope coil','coil',1.45],['capstan','Shipboard capstan','capstan',2.3,2.3,'spin'],
  ['grating','Open hold grating','hatch',1.85],['hatch','Planked cargo hatch','hold',1.95],
  ['helm','Eight-spoke helm','wheel',1.65,1.65,'spin'],
]);
set('deck','weapon',fitting,100,100,'ship cannon artillery gun naval deck weapons',[
  ['cannon','Naval cannon carriage','cannon',1.5,2.2],['shot','Pyramid of round shot','ballast',1.2],
]);

set('ship','vessel',vessel,180,100,'ship vessel boat sea water harbour sailing',[
  ['skiff','Oared river skiff','skiff',4.3,2.4,'ripple'],['dinghy','Ship’s rope tender','dinghy',3.7,2.2,'ripple'],
  ['canoe','Trapper’s canoe','canoe',4.4,1.95,'ripple'],['longboat','Twelve-oar longboat','longboat',8.8,4.7,'splash'],
  ['sloop','Single-mast sloop','sloop',9.4,5.25,'ripple'],['galleon','Three-mast galleon','galleon',16.8,8.5,'ripple'],
  ['corsair','Black-sailed corsair','pirate',14.8,7.8,'ripple'],['galley','Scarlet war galley','galley',13.5,7.2,'splash'],
  ['barge','Flat-bottomed cargo barge','barge',10.4,5.45,'ripple'],
  ['freighter','Coastal freight boat','cargo',9.4,5.1,'ripple'],
  ['trawler','Harbour fishing boat','fishing',7.8,4.25,'ripple'],
  ['paddler','Twin-paddle steam launch','steam',11.4,6.1,'steam'],
]);

set('road','carriage',road,160,90,'carriage wagon street city horse transport coach',[
  ['carriage','Brougham carriage','carriage',4.2,2.35,null,'lantern'],
  ['stagecoach','Vermilion stagecoach','stage',4.7,2.55,null,'lantern'],
  ['royal-coach','Royal coach and gilding','royal',5.15,2.8,null,'lantern'],
  ['hearse','Black funeral coach','hearse',4.8,2.55,null,'lantern'],
  ['cab','Green hansom cab','taxi',3.95,2.2,null,'lantern'],
]);
set('road','wagon',road,160,90,'cart wagon road market streets caravan freight',[
  ['wagon','Open freight wagon','open',4.6,2.5],['prairie','Canvas-topped prairie wagon','covered',5,2.6],
  ['prison','Barred prison wagon','prison',5.2,2.65],['market','Striped market wagon','market',4.75,2.5],
  ['hay','Hay wagon','hay',4.65,2.5],['supplies','Expedition supply wagon','supply',4.5,2.45],
  ['ale','Brewer’s dray','ale',4.5,2.5],['munitions','Artillery supply cart','arms',4.8,2.55],
  ['goods','Crated goods wagon','cargo',4.55,2.45],
]);
set('road','vehicle',road,160,90,'motor street engine car steampunk vehicle',[
  ['steam-car','Brass steam roadster','steam',4.2,2.45,'steam','lantern'],
  ['motor','Red touring motorcar','motor',3.95,2.25,null,'lantern'],
]);
set('road','siege',road,160,90,'siege army weapons war military artillery',[
  ['tank','Tracked siege tank','tank',6.2,3.65,'smoke'],['ballista','Wheeled ballista','ballista',4.8,2.85],
  ['catapult','Stone-throwing catapult','catapult',4.6,3],['ram','Iron ram cart','ram',5.2,2.95],
  ['field-gun','Brass field gun','gun',4.1,2.55],
]);

set('air','aircraft',plane,160,170,'airfield plane aircraft aviation aeroplane airport',[
  ['biplane','Vermilion biplane','biplane',6.35,7.25,'spin'],
  ['bomber','Olive twin-engine bomber','bomber',8.4,9.75,'spin'],
  ['twin','Twin-prop mail plane','twin',7.75,8.7,'spin'],
  ['glider','Canvas glider','glider',5.85,7.25],['racer','Blue air racer','racer',6.25,7,'spin'],
  ['scout','Teal scout plane','scout',6.6,7.65,'spin'],
]);
set('air','airship',airship,180,110,'steampunk zeppelin airship airfield balloon aircraft',[
  ['airship','Crimson patrol airship','airship',12.4,7.15,'steam'],
  ['sky-liner','Gilded sky liner','liner',16,9.8,'steam'],
  ['gunship','Armoured sky gunship','gunship',14,8.3,'smoke'],
  ['air-freight','Cargo dirigible','cargo',13.25,8,'steam'],
]);
set('air','airfield',airfield,100,100,'airfield airport aircraft equipment',[
  ['balloon','Striped observation balloon','balloon',5.8,5.8,'flag'],
  ['rotor','Detached propeller','rotor',2.25,2.25,'spin'],
  ['windsock','Striped windsock','sock',2.45,1.7,'flag'],
  ['hangar','Ribbed aircraft hangar','hangar',10,7.2],['turbine','Propeller test rig','gear',3.35,3.35,'spin'],
]);
set('air','runway',airfield,100,100,'airfield airport landing runway paving',[
  ['runway','Runway centre line','runway',6,6],['threshold','Runway threshold','threshold',6,6],
  ['pad','Rotor landing pad','pad',7.5],
]);

set('industry','pipe',pipe,100,100,'factory steam steampunk industrial plumbing pipe',[
  ['pipe','Brass pipe length','straight',2],['pipe-elbow','Brass pipe elbow','elbow',2],
  ['pipe-tee','Three-way pipe fitting','tee',2],['pipe-cross','Four-way pipe fitting','cross',2],
  ['twin-lines','Parallel supply pipes','pair',2],['burst-pipe','Burst water main','broken',2,2,'drip'],
  ['outlet','Open pipe outlet','end',2,2,'steam'],['meter','In-line pressure dial','meter',2],
  ['valve','Red steam valve','valve',2],['valve-wheel','Detachable valve wheel','wheel',1.1],
]);
set('industry','machine',works,100,100,'industry workshop steampunk factory machine forge',[
  ['boiler','Twin steam boiler','boiler',3.45,3.6,'steam','forge'],
  ['refinery','Oil refinery columns','refinery',4.3,4.6,'smoke'],['tank-vessel','Industrial pressure vessel','tank',3.25,2.45],
  ['fuel','Fuel drum pallet','fuel',2.5,2.2],['chimney','Iron smokestack','stack',2.65,2.65,'smoke'],
  ['pump','Duplex steam pump','pump',2.55,2.55,'steam'],
  ['hydraulic','Hydraulic rams','hydraulic',2.8,2.85,'steam'],['lift','Hydraulic freight lift','lift',3.5,3.6],
  ['press','Forging press','press',2.95,3.1,'steam'],['gears','Gearbox assembly','gears',2.65,2.4,'cogs'],
  ['lathe','Steam-driven lathe','lathe',3.1,2.45,'cogs'],['fan','Ventilation fan','fan',2.55,2.55,'spin'],
  ['saw','Sawmill blade and rail','saw',2.65,2.9,'spin'],['drill','Tunnelling auger','drill',3.5,2.25,'cogs'],
  ['dynamo','Lightning dynamo','dynamo',2.85,2.7,'lightning','orb'],
  ['coil','Arc induction coil','coil',2.2,2.2,'lightning','crystals'],
  ['crucible','Steelworks crucible','crucible',2.7,2.6,'embers','forge'],
  ['mould','Molten ingot moulds','mould',2.6,2.35,'embers','forge'],
  ['panel','Pressure control console','panel',2.3,2.15,null,'mushrooms'],
  ['battery','Galvanic battery bank','battery',2.7,2.6,'lightning','cauldron'],
]);
set('industry','conveyor',works,100,100,'factory steampunk conveyor roller belt',[
  ['conveyor','Roller conveyor','conveyor',3.8,2.65],['loaded-belt','Parcel conveyor','loaded',3.8,2.65],
]);
set('industry','workbench',works,100,100,'factory steampunk weapons military armaments tools smith',[
  ['ordnance','Ordnance assembly line','guns',3.6,3.15],['arms','Blade inspection rack','weapons',3.15,2.95],
  ['weapons-bench','Bladesmith’s finishing bench','forge',2.75,2.4],['ammo','Artillery ammunition bench','ammunition',2.85,2.45],
]);
