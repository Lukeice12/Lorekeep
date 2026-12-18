// Each plan names the important objects first. Hints give them a natural
// facing. The room fitter has the final say when a door occupies that wall.
import {dungeonThemes,settings} from './decor-index.mjs';
import {trades,hospitality,realmStyles,townDistricts} from './decor-themes.mjs';
import {dungeonScenes,tradeExtras} from './decor-arrangements.mjs';
import {catalog} from './model.mjs';

export const roomTypes={
  residential:'Homes & lodging', service:'Kitchen & household', dining:'Food & drink', entertainment:'Games & entertainment',
  retail:'Shops & workshops', civic:'City & guilds', study:'School & magic', worship:'Sacred rooms',
  defense:'Castle & garrison', dungeon:'Adventures & dungeons', transport:'Stations & industry', region:'Regional interiors',
};
export const roomPlans=[], roomIndex=new Map();
// # marks a composed vignette. Normal asset IDs place individual objects.
// @ resolves either a cultural collection or a selected standard of living.
function register(id,name,type,back,focal,sides,small,options={}){
  const words=s=>s.split(' ').filter(Boolean);
  const preset={id,name,type,...(options.sleep?{capacity:['bedroom','attic','nursery','guest','priest'].includes(id)?1:2}:{}),back:words(back),focal:words(focal),sides:words(sides),small:words(small),...options};
  roomPlans.push(preset);roomIndex.set(id,preset);
}
function row(type,defs){
  for(const entry of defs)register(entry[0],entry[1],type,...entry.slice(2));
}
row('residential',[
  ['bedroom','Bedroom','@bed @wardrobe','@rug','home-bedside home-drawers @chest @desk @chair @screen','home-boots home-potted-palm home-bundle',{sleep:true}],
  ['nursery','Nursery','home-crib home-rocker','home-nursery-rug','home-trundle home-drawers home-bookcase home-game-toy','home-game-toy home-threadbare',{sleep:true}],
  ['kids','Children’s room','home-bunk @chest','home-nursery-rug','home-trundle school-desk home-bookcase home-rocker','home-game-toy home-bundle',{sleep:true}],
  ['couple','Double room','double-bed @wardrobe','@rug','home-bedside home-bedside home-dressing-table @screen @chair','home-hat-hook home-ottoman home-potted-palm',{sleep:true}],
  ['guest','Guest room','@bed home-bedside','#meal-tea','@wardrobe @chest luggage home-rocker','home-boots home-bundle @vessel',{sleep:true}],
  ['attic','Rented attic','cot home-open-drawer','home-patch-rug','home-potbelly @chest home-valet','field-rags home-boots home-broom',{wealth:'poor',sleep:true}],
  ['suite','Master suite','#suite-noble @wardrobe','@sofa','home-triptych vanity @screen @hearth @chest','home-potted-palm home-ottoman home-boots',{wealth:'noble',sleep:true}],
  ['royal','Royal bedchamber','#suite-royal royal-canopy','opal-carpet','home-dressing-table pearl-bath silk-screen @sofa home-wardrobe-royal','home-potted-palm home-ottoman',{wealth:'royal',sleep:true}],
  ['dorm','Bunkhouse','home-bunk home-bunk','@table','home-bunk @chest home-open-drawer home-bunk @wardrobe','home-boots home-patch-rug travel-pack',{sleep:true,capacity:4}],
  ['sitting','Sitting room','@hearth @sofa','tea-table','home-rocker @shelf @chair @chest @bench','home-potted-palm home-ottoman home-clock'],
  ['manor','Manor drawing room','@hearth home-piano','#meal-wine','@sofa home-curiosity home-bookcase @chair gilt-mirror','home-ottoman home-potted-palm',{wealth:'wealthy'}],
  ['family','Family cottage','@hearth @bed','#meal-porridge','home-range home-crib @wardrobe @desk home-bunk','woodpile home-broom home-boots',{sleep:true}],
  ['guesthouse','Common room','home-pub-fire home-bookcase','#meal-games','@bench @sofa home-drawers @shelf home-clock','home-ottoman @stool plant'],
  ['poor-cottage','One-room shack','home-potbelly #suite-poor','home-patch-rug','home-counter-poor home-trundle crate @stool','field-rags home-bundle sack',{wealth:'poor',sleep:true}],
]);
row('service',[
  ['kitchen','Home kitchen','home-range @counter home-double-sink','#meal-breakfast','home-open-pantry home-pots-rail home-spice-shelf home-pump @shelf','home-broom basket home-wood-box'],
  ['inn-kitchen','Inn kitchen','home-roasting-spit home-stone-oven','#work-sausage','@counter home-range home-double-sink home-open-pantry home-wood-box','home-bread-rack home-churn sack'],
  ['pantry','Dry pantry','home-open-pantry home-spice-shelf','home-counter-working','@shelf home-bread-rack crate sack home-open-pantry','home-apple-basket home-bottle-crate field-grain-sacks'],
  ['wine-cellar','Wine cellar','wine-rack cask-rack','barrel','home-beer-cellar wine-rack barrel home-bar-wash','home-bottle-crate keg field-bottles'],
  ['bath','Bathroom','@bath home-double-sink','home-patch-rug','home-privy @screen home-shower home-closet','home-laundry-basket home-towel-stand'],
  ['public-baths','Steam baths','home-shower home-shower','pearl-bath','@bath @bench @screen home-double-sink home-pump','home-towel-stand home-laundry-basket folded-towels'],
  ['laundry','Laundry','home-pump home-double-sink','home-washboard','home-washboard home-drawers home-curtain home-pots-rail','home-laundry-basket home-broom bucket'],
  ['sewing','Sewing room','loom @shelf','@table','spinning-wheel @chair home-rocker silk-bolts','home-sewing-box home-mending basket'],
  ['dressing','Dressing room','home-dressing-table home-triptych','home-ottoman','home-valet @wardrobe home-open-drawer @screen','home-laundry-basket home-hat-hook'],
  ['cellar','Storage cellar','@shelf crate','barrel','@shelf home-wood-box sack @chest crate field-supplies','bucket rope-coil home-bottle-crate'],
  ['stable','Stable','trough hay','field-hay-bale','field-rail-fence field-haystack field-grain-sacks field-rail-fence','bucket field-pitchfork hay'],
]);
row('dining',[
  ['dining','Dining room','@hearth @shelf','#meal-feast','@bench @chest home-curiosity home-counter-comfortable','plant home-clock home-broom'],
  ['banquet','Banquet hall','royal-canopy lion-throne','#meal-dinner','long-table pew long-table pew @shelf @hearth','sun-banner plant home-ottoman',{wealth:'royal'}],
  ['bakery-tea','Tea salon','home-bar-service trade-bakery-display','#meal-tea','home-salon-booth @bench @hearth #meal-dessert','vase home-potted-palm home-clock'],
  ['taproom','Taproom','back-bar ale-taps','#inn-roadside','home-booth home-beer-cellar #meal-play @hearth @shelf','barrel home-stag-sign keg'],
]);
for(const [id,[name,culture,wealth,meal,drink,game,sign,lamp]]of Object.entries(hospitality)){
  const food={roadside:'porridge',city:'dinner',adventurer:'games',pirate:'fish',elven:'wine',beastfolk:'feast',dwarven:'play',
    orcish:'feast',tea:'tea',hookah:'dessert',steam:'trick',syndicate:'play',vampire:'wine',hotel:'cake',seaside:'noon'}[id];
  const service={
    roadside:['breakfast','play','noon'],city:['wine','dessert','noon'],adventurer:['play','feast','treaty'],
    pirate:['play','dinner','trick'],elven:['dessert','treaty','dinner'],beastfolk:['fish','games','noon'],
    dwarven:['feast','dinner','trick'],orcish:['play','games','dinner'],tea:['dessert','cake','noon'],
    hookah:['tea','play','treaty'],steam:['wine','play','games'],syndicate:['trick','treaty','games'],
    vampire:['treaty','trick','dinner'],hotel:['wine','tea','dinner'],seaside:['fish','breakfast','wine'],
  }[id];
  const corner=id==='hookah'?'trade-tobacco-hookah':game;
  register('inn-'+id,name,'dining','#inn-'+id,'#meal-'+food,'#parlour-'+id+' @hearth @bench '+corner+' @shelf',sign+' @stool '+lamp,
    {culture,wealth,lamp,tables:true,service});
}
row('entertainment',[
  ['gambling','Gambling hall','home-roulette home-dartboard','#spilled-cards','home-hazard home-backgammon @bar @stool @chair','home-skittles dice @stool'],
  ['concert','Music hall','#stage-band home-piano','dance-floor','@bench @bench @bench home-bar-service @shelf','lute harp home-ottoman'],
  ['dance','Ballroom','home-orchestra @shelf','dance-floor','@bench @bench home-piano @sofa @screen','home-potted-palm plant vase'],
  ['cabaret','Cabaret','home-cabaret home-curtain','#meal-wine','home-booth home-salon-booth @bar @bench','home-ottoman @stool home-potted-palm'],
  ['salon','Private club','home-round-booth home-pub-fire','#meal-trick','@sofa gaming-wheel home-bar-pumps @bar','home-skittles @stool @screen'],
  ['arts','Painter’s studio','easel home-open-drawer','@table','home-valet @shelf @chair @desk home-curiosity','home-mending plant @stool'],
]);
for(const [trade,name] of Object.entries(trades)){
  const [stock,tool]=tradeExtras[trade];
  register('shop-'+trade,name,'retail','trade-'+trade+'-display','@bar',
    '#bench-'+trade+' trade-'+trade+'-work '+stock+' @shelf '+tool+' @chest','trade-'+trade+'-sign @stool '+stock,
    {trade,wares:'trade-'+trade+'-wares',lamp:['blacksmith','weaponsmith','armourer'].includes(trade)?'glow-smith':undefined});
}
row('civic',[
  ['entry','Reception hall','home-concierge home-key-rack','@rug','home-reception @shelf @bench home-clock','home-potted-palm luggage home-hat-hook'],
  ['guild','Adventurers’ guild','home-tavern-board @desk','#meal-treaty','home-bookcase @shelf @bench @chest @hearth','luggage field-banner @stool'],
  ['bank','Counting house','safe-deposit @shelf','#work-ledger','strongbox @desk trade-jeweller-display @chest','strongbox scales @stool'],
  ['palace','Audience chamber','lion-throne royal-canopy','court-carpet','statue build-ionic build-ionic @bench @bench','sun-banner vase @centerpiece',{wealth:'royal'}],
  ['court','Courtroom','judges-bench throne','lectern','pew pew pew @desk bookshelf','sun-banner @chair @stool'],
  ['council','Council chamber','sun-banner @shelf','#meal-treaty','@desk @bench @bench @shelf','@centerpiece home-clock plant'],
  ['records','Public record office','home-bookcase home-bookcase','writing-desk','@shelf @shelf @chair @desk','book-stack field-papers plant'],
  ['healing','Infirmary','medicine-case alchemy','@screen','sickbed sickbed sickbed home-double-sink @shelf','home-towel-stand bucket plant'],
]);
row('study',[
  ['wizard','Wizard’s workroom','bookcase alchemy','magic-circle','#work-arcana @shelf @desk telescope','book-stack globe potions'],
  ['library','Reading room','home-bookcase bookcase','#work-scrolls','bookcase @shelf @shelf @desk @chair','home-ottoman globe book-stack'],
  ['classroom','School classroom','lectern home-bookcase','school-desk','school-desk school-desk school-desk school-desk','@chair globe book-stack'],
  ['academy','Arcane classroom','lectern realm-vernie-apparatus','summoning-seal','school-desk school-desk home-bookcase school-desk','book-stack globe @stool'],
  ['observatory','Observatory','telescope astrolabe','astral-dial','@desk bookcase #work-astral @chair','moon-mirror globe @stool'],
  ['necropolis','Necromancer’s study','depth-soul-vat bookcase','depth-bone-circle','depth-ossuary depth-lich-tomb @desk','bone-pile depth-grimoire'],
  ['archive','Map room','bookcase home-curiosity','chart-table','@desk @bench home-bookcase trade-cartography-display','globe field-scrolls home-clock'],
]);
row('worship',[
  ['temple','Temple altar','altar statue','mosaic','pew pew pew pew font organ','urn offering @shrine'],
  ['chapel','Family chapel','@shrine','runner','pew pew offering @shelf','candles flowers urn'],
  ['crypt','Crypt','sarcophagus statue','mosaic','coffin coffin coffin bone-pile','urn field-wreath @lantern'],
  ['garden','Sacred garden','lotus-font @shrine','pond','@bench plant flowers wild-forest-bracken','plant field-wreath flowers'],
  ['priest','Priest’s cell','cot @shrine','mat','@desk @chair @shelf @chest','book-stack @lantern plant',{sleep:true}],
]);
row('defense',[
  ['armoury','Armoury','field-armourers trade-weaponsmith-display','workbench','trade-armourer-display forge grindstone anvil','field-arrows-cache field-shield @stool'],
  ['guards','Guard room','home-potbelly @shelf','#meal-play','@bench field-armourers cot @chest','field-shield field-bow @stool'],
  ['barrack','Barracks','home-bunk home-bunk','field-camp-table','home-bunk @chest home-bunk @chest','field-armour field-bed-kit @stool',{sleep:true,capacity:6}],
  ['strategy','War room','field-banner @shelf','#work-military','@desk @chair field-armourers home-bookcase','field-arrows-cache @stool @chest'],
  ['prison','Holding cell','cot depth-manacles','home-patch-rug','depth-ball-chain @stool field-rags','bucket bones @stool'],
  ['inquisition','Questioning chamber','depth-manacles @shelf','#scene-trial','chair @desk @screen','field-blood bucket @stool'],
  ['vault','Treasury','strongbox safe-deposit','depth-dragon-hoard','@chest @chest depth-bullion safe-deposit','coins strongbox @lantern'],
]);
for(const [key,[title,a,l,r,f]]of Object.entries(dungeonScenes))
  register('dungeon-'+key,dungeonThemes[key],'dungeon','depth-'+l,'depth-'+a,
    'depth-'+r+' depth-'+f+' build-broken-column','field-stone-debris field-bones depth-'+f,{dungeon:key,flavor:title});
row('transport',[
  ['station','Rail station','transit-station-time home-reception','transit-platform','@bench @bench @bench transit-parcel','luggage transit-manifest @stool'],
  ['bridge','Ship’s bridge','transit-helm @shelf','chart-table','transit-cabin @chair globe @chest','transit-rope transit-manifest transit-parcel'],
  ['gun-deck','Gun deck','transit-gun-deck transit-grating','transit-mast','transit-cannon transit-cannon transit-cannon transit-cannon','transit-shot transit-rope transit-parcel'],
  ['hold','Smuggler’s cargo hold','transit-cargo transit-cloth','transit-hatch','transit-iron-box transit-ore transit-spices transit-barrel','transit-rope transit-parcel transit-nets'],
  ['hangar','Aircraft hangar','transit-turbine transit-panel','transit-biplane','transit-fuel transit-gears workbench @shelf','transit-parcel field-hammer @stool'],
  ['factory','Machinery hall','transit-boiler transit-valve','transit-press','transit-lathe transit-dynamo transit-pump transit-conveyor','transit-meter transit-battery transit-coil'],
  ['weapons-works','Armaments workshop','transit-weapons-bench transit-press','transit-ordnance','forge anvil grindstone transit-crucible','transit-ammo transit-shot @stool'],
]);
for(const [k,n] of Object.entries(settings)){
  const [culture,wealth]=realmStyles[k];
  const [flag,rug,lamp,landmark,feature,fixture,chair,desk]=[...catalog.values()].filter(r=>r.setting===k).map(r=>r.id);
  register('local-'+k,n+' guildhall','region',desk+' '+flag,'#office-'+k,chair+' @hearth @shelf @bench @shrine',lamp+' @stool @chest',
    {setting:k,culture,wealth,lamp});
}
for(const [key,name]of Object.entries(townDistricts)){
  const list=[...catalog.values()].filter(t=>t.district===key&&t.layer!=='detail'&&!t.buildKind).map(t=>t.id);
  if(list.length<3)continue;
  register('district-'+key,name+' hall','civic',list[1],list[0],list.slice(2,7).join(' '),'@stool @chest @lantern',{district:key});
}
