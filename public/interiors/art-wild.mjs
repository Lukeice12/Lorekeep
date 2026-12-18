import { art, G } from './prop-ink.mjs';
import { swarm } from './art-wild-ink.mjs';
import { bare, crown, needles, palm, log, roots } from './art-wild-trees.mjs';
import { plume, blooms, grasses, fungi, lily, cactus, litter } from './art-wild-plants.mjs';
import { rocks, gravel, crystals, basin, cleft, ripples } from './art-wild-earth.mjs';
import { features } from './art-wild-features.mjs';

const categories = {
  tree:'Wild trees', shrub:'Undergrowth', plant:'Undergrowth', flower:'Undergrowth', mushroom:'Undergrowth',
  rock:'Rocks & crystals', crystal:'Rocks & crystals', wood:'Roots & deadwood', root:'Roots & deadwood',
  scatter:'Ground scatter', water:'Wild terrain', terrain:'Wild terrain', landmark:'Wild landmarks', light:'Wild lights',
};
const labels = {
  tree:'tree canopy foliage', shrub:'bush shrub leaves', plant:'plant vegetation', flower:'flowers bloom plant',
  mushroom:'mushroom fungus fungi', rock:'rock stone boulder', crystal:'crystal gem mineral', wood:'wood trunk deadwood',
  root:'roots wood tree', scatter:'scatter debris ground', water:'water pool', terrain:'terrain ground', landmark:'landmark', light:'light glow luminous',
};

export const wildArt = [];
let biome;
function add(key, name, role, w, h, draw, tags = '', light) {
  const id = 'wild-' + biome + '-' + key;
  const layer = ['scatter','water','terrain'].includes(role) ? 'rug' : role==='light'?'detail':'prop';
  const words = [biome,labels[role],key.replaceAll('-',' '),tags,light?'glow luminous light':''].join(' ');
  wildArt.push({id, name, category:categories[role], w, h:+h.toFixed(2), layer,biome,role,
    tags:[...new Set(words.split(' ').filter(Boolean))],
    ...(light ? {light} : {}), ...(role==='tree' ? {canopy:true} : {}),
    draw:()=>art(100,100,G(50,50,draw(id))),
  });
}
function tree(key,name,w,leaf,form='adult',wood='old',trim='',h=w,light) {
  add(key,name,'tree',w,h,s=>crown(s,leaf,form,wood,trim),form+' broadleaf deciduous',light);
}
function fir(key,name,w,leaf,form='adult',snow=false) {
  add(key,name,'tree',w,w,s=>needles(s,leaf,form,snow),form+' conifer evergreen needles'+(snow?' snowy winter':''));
}
function frond(key,name,w,leaf,form) {
  add(key,name,'tree',w,w,s=>palm(s,leaf,form),'palm tropical '+(form||'adult'));
}
function bush(key,name,w,leaf,trim='',h=w) {
  add(key,name,'shrub',w,h,s=>crown(s,leaf,'shrub','old',trim),trim==='berry'?'berries fruit':'foliage');
}
function remains(key,name,w,wood,form='dead') {
  add(key,name,'wood',w,w,s=>bare(s,wood,form),'tree '+form);
}
function trunk(key,name,w,wood,coat) {
  add(key,name,'wood',w,w*.45,s=>log(s,wood,coat),'fallen log tree dead');
}
function root(key,name,w,wood,coat) {
  add(key,name,'root',w,w*.65,s=>roots(s,wood,coat),'exposed giant tangled');
}
function herb(key,name,w,hue,form,count,trim='',light) {
  add(key,name,'plant',w,w,s=>plume(s,hue,form,count,trim),form,light);
}
function bunch(key,name,w,hue,trim) {
  add(key,name,'plant',w,w*.8,s=>grasses(s,hue,trim),'grass reeds tuft');
}
function bloom(key,name,w,hue,palette,count,form,light) {
  add(key,name,'flower',w,w,s=>blooms(s,hue,palette,count,form),'wildflowers petals',light);
}
function caps(key,name,w,hue,type,count,light) {
  add(key,name,'mushroom',w,w,s=>fungi(s,hue,type,count),'caps '+type,light);
}
function scatter(key,name,w,hue,form,count=13) {
  add(key,name,'scatter',w,w*.8,s=>litter(s,hue,form,count),form);
}
function debris(key,name,w,hue,count=15,kind='chips') {
  add(key,name,'scatter',w,w*.8,s=>gravel(s,hue,count,kind),'gravel rubble '+kind);
}
function rock(key,name,w,h,hue,group,style='rock') {
  add(key,name,'rock',w,h,s=>rocks(s,hue,group,style),hue+' '+style);
}
function gem(key,name,w,hue,group,light) {
  add(key,name,'crystal',w,w,s=>crystals(s,hue,group),hue+' '+group,light);
}
function pool(key,name,w,h,edge,fill,style='pool',light) {
  const glow = {orb:'luxice','ice-prism':'luxice',crystals:'luxviolet',cauldron:'luxjade'}[light];
  add(key,name,['pit','lava'].includes(style)?'terrain':'water',w,h,s=>basin(s,edge,glow||fill,style),style,light);
}
function fault(key,name,w,hue,fill,kind,light) {
  add(key,name,'terrain',w,w*.45,s=>cleft(s,hue,fill,kind),'fissure crack '+kind,light);
}
function drift(key,name,w,hue,kind) {
  add(key,name,'terrain',w,w*.5,s=>ripples(s,hue,kind),kind);
}
function lights(key,name,w,tone,count,light) {
  add(key,name,'light',w,w,s=>swarm(s,tone,count),'motes floating sparks',light);
}
function feature(key,name,w,h,tags,light,role='landmark') {
  add(key,name,role,w,h,s=>features[key](s),tags,light);
}

// The three timber families share age and damage search terms. Keep their
// scale differences in grid space so a brush can mix understory with old growth.
biome='forest';
tree('oak','Summer oak',4.6,'oak');
tree('oak-sapling','Oak sapling',1.45,'fern','sapling');
tree('oak-young','Young green oak',2.75,'oak','young');
tree('oak-giant','Giant split oak',6.9,'oak','giant');
remains('oak-dead','Dead oak snag',3.65,'old');
trunk('oak-fallen','Fallen mossy oak',4.8,'old','oak');
remains('oak-stump','Freshly cut oak stump',1.75,'old','stump');
remains('oak-burnt','Fire-scarred oak',3.2,'char','snag');
tree('birch','Silver birch',3.35,'birch','open','birch');
tree('birch-sapling','Birch sapling',1.3,'birch','sapling','birch');
tree('birch-young','Young silver birch',2.45,'fern','young','birch');
tree('birch-giant','Great forked birch',5.7,'birch','giant','birch');
remains('birch-dead','Dead white birch',3.25,'birch','snag');
trunk('birch-fallen','Fallen birch trunk',3.8,'birch','fern');
remains('birch-stump','Birch stump',1.4,'birch','stump');
remains('birch-burnt','Burnt birch skeleton',2.75,'char');
tree('beech','Broad copperwood',4.2,'hazel','adult','cedar','',4.65);
bush('blackberry','Wild blackberry bush',2.1,'pine','wine',1.6);
herb('bracken','Woodland bracken',1.45,'fern','fern',8);
bloom('bluebells','Bed of bluebells',1.4,'lilac','oak',7,'petal');
caps('toadstools','Scarlet toadstools',1.2,'flame','spotted',5);
rock('mossstone','Mossy split boulders',2.3,1.9,'moss','twins');
scatter('acorns','Oak mast and acorns',1.6,'hazel','acorn',8);
lights('fireflies','Dancing fireflies',3,'light',14,'candles');
feature('deer-spring','Deerwood spring',4.9,3.8,'water rocks fern pond');

biome='ancient';
tree('oak','Ancient hollow oak',7.4,'olive','giant','bog','emerald',7.1,'mushrooms');
tree('elm','Cathedral elm',6.2,'pine','open','old','willow');
tree('yew','Old berry yew',5.8,'spruce','adult','cedar','berry');
root('buttress','Giant buttress roots',5.8,'bog','fern');
root('strangler','Strangler fig roots',4.6,'old','olive');
remains('hollow','Hollow elder stump',3.6,'bog','hollow');
trunk('nurse-log','Fern-covered nurse log',5.8,'cedar','fern');
herb('fiddlehead','Giant fiddleheads',2.7,'pine','fern',5);
caps('cups','Amber cup fungi',1.7,'gold','cup',8);
rock('lichen','Lichen-capped outcrop',3.35,2.1,'moss','ridge','slab');
scatter('bark','Shredded bark',2.2,'copper','twig',17);
pool('sinkhole','Root cellar sinkhole',3.8,3.2,'moss','pool','pit');
feature('druids-court','Druids’ stone court',6.2,6.2,'standing stones menhir circle roots');

biome='elven';
tree('mallorn','Golden mallorn',5.7,'gold','giant','birch','light',5.6,'candles');
tree('birch','Star-barked birch',3.8,'silver','open','birch','crystal',4.1,'orb');
tree('willow','Pearl willow',4.55,'lagoon','adult','birch','willow');
bush('winterberry','Ivory winterberry',1.95,'lagoon','pearl');
bloom('star-lilies','Star lilies',1.6,'silver','spruce',4,'star');
herb('silverfern','Silver lace fern',1.7,'silver','fern',7);
scatter('goldleaf','Fallen mallorn leaves',2.2,'gold','leaf',12);
root('silkwood','Silkwood roots',4.8,'birch','silver');
rock('moonstone','Moonstone steps',3.5,1.8,'quartz','trail','slab');
pool('moonwell','Clear moonwell',3.8,3.25,'chalk','glass','spring','orb');
lights('starlight','Starlight drift',3.2,'crystal',12,'orb');
feature('sun-bower','The sun bower',5.4,5.4,'tree gold sun shrine garden','candles');

biome='autumn';
tree('oak','Russet autumn oak',4.75,'copper');
tree('birch','Honey-gold birch',3.6,'gold','open','birch');
tree('maple','Scarlet maple',4.3,'flame','adult','cedar');
tree('apple','Cider apple tree',3.5,'hazel','young','old','berry');
fir('larch','Golden needle larch',3.9,'gold','open');
bush('rosehip','Rosehip thicket',2.2,'copper','berry',1.75);
scatter('maple-leaves','Maple leaf drift',2.3,'flame','leaf',15);
scatter('birch-leaves','Windblown birch leaves',2.5,'gold','leaf',8);
caps('chanterelle','Golden chanterelles',1.35,'gold','cup',5);
rock('flint','Rust-stained flint',2.1,1.8,'granite','solitary');
trunk('maple-fall','Maple windfall',4.3,'cedar','copper');
feature('pumpkins','Wild pumpkin patch',3.5,2.7,'vine orange gourds harvest');

biome='pine';
fir('spruce','Mountain spruce',4.2,'spruce');
fir('spruce-sapling','Spruce sapling',1.25,'pine','sapling');
fir('spruce-young','Young spruce',2.55,'spruce','young');
fir('spruce-giant','Giant Sitka spruce',6.6,'spruce','giant');
remains('spruce-dead','Dead spruce snag',3.2,'cedar','snag');
trunk('spruce-fallen','Fallen spruce',5.2,'cedar','spruce');
remains('spruce-stump','Spruce stump',1.6,'cedar','stump');
remains('spruce-burnt','Burnt spruce snag',3.2,'char','snag');
fir('cedar','Old red cedar',4.75,'pine','giant');
fir('pine','Longleaf pine',3.7,'olive','open');
bush('juniper','Juniper and cones',2,'spruce','glass',1.5);
rock('erratic','Glacial erratic',2.8,2.35,'flint','solitary','slab');
scatter('cones','Scattered pinecones',1.55,'copper','cone',7);
scatter('needles','Pine needle litter',2.4,'olive','twig',18);
caps('milkcap','Saffron milkcaps',1.6,'copper','spotted',7);
feature('osprey','Osprey nest',2.8,2.55,'nest eggs sticks bird');

biome='snow';
fir('spruce','Snow-laden spruce',4.4,'spruce','adult',true);
fir('cedar','Hoarfrost cedar',5.45,'pine','giant',true);
fir('pine-young','Snowy young pine',2.3,'ice','young',true);
tree('oak','Snowbound oak',4.25,'snow','open','frost');
tree('birch','Frosted birch crown',3.65,'ice','young','birch','pearl');
remains('snag','Rime-covered snag',3.4,'frost');
trunk('spruce-fall','Snow-capped spruce log',4.4,'frost','snow');
bush('holly','Winter holly',1.85,'spruce','berry');
rock('snowcap','Snow-capped stones',2.65,2.35,'slate','twins','snow');
drift('drift','Wind-carved snowdrift',4,'frost','snow');
pool('ice-hole','Thawing fishing hole',2.85,2.4,'frost','pool');
scatter('snowflakes','Hoarfrost stars',1.9,'snow','flake',9);
feature('tracks','Wolf tracks in snow',3.6,1.55,'paw prints spoor trail',null,'scatter');
feature('bear-den','Snowbound bear den',4.5,3.9,'cave entrance burrow den');

biome='glacier';
rock('seracs','Cluster of seracs',4.45,3.2,'ice','ridge','spire');
rock('floes','Drifting ice floes',4,3.1,'frost','trail','floe');
rock('iceberg','Broken iceberg',4.4,4.2,'ice','stack','floe');
gem('needles','Blue ice needles',2.6,'ice','needles');
gem('prism','Glacier heart',3.8,'opal','obelisk','ice-prism');
debris('chips','Splintered ice chips',1.75,'ice',12,'splinter');
herb('frost-flower','Rime rosette',1.65,'ice','thorn',11,'silver');
fault('crevasse','Glacial crevasse',5.5,'ice','pool','rift');
pool('moulin','Glacial moulin',4.35,3.7,'ice','pool','whirl');
pool('sheet','Cracked ice sheet',4.7,3.5,'frost','glass','ice');
drift('ridges','Pressure ridges',4.6,'ice','surf');
feature('tusks','Mammoth in the ice',5,4.2,'bone fossil tusks frozen skull');

biome='grassland';
tree('hawthorn','Lonely hawthorn',3.35,'fern','windswept','old','pearl',3.05);
bush('gorse','Flowering gorse',2.15,'olive','amber',1.55);
bunch('rye','Wild rye',1.65,'grass','wheat');
bunch('fescue','Meadow fescue',1.45,'birch','plain');
bloom('daisies','Meadow daisies',1.65,'snow','fern',7,'daisy');
bloom('poppies','Field poppies',1.35,'flame','olive',5,'petal');
bloom('cornflowers','Cornflower clump',1.65,'moon','sage',4,'star');
scatter('tufts','Short grass tufts',2.1,'grass','tuft',11);
rock('fieldstone','Weathered fieldstone',2.1,1.45,'granite','twins','slab');
pool('wallow','Rain-fed wallow',3.3,2.25,'clay','water');
lights('pollen','Golden pollen cloud',2,'light',9,'candles');
feature('menhir','Windward menhir',3.2,3.1,'standing stone flowers carvings');

biome='savanna';
tree('acacia','Flat-crowned acacia',5,'hazel','open','bog','',3.7);
tree('baobab','Ancient baobab',6.6,'olive','giant','old','',5.9);
remains('acacia-snag','Lightning-struck acacia',3.2,'bog','snag');
bush('thorn','Buffalo thorn',2.3,'hazel','',1.55);
bunch('oats','Red oat grass',2.2,'copper','wheat');
bunch('elephant-grass','Elephant grass',2.5,'grass','plain');
herb('aloe','Flowering savanna aloe',1.8,'sage','thorn',8,'flame');
rock('kopje','Granite kopje',4.3,3.4,'ochre','shelf','slab');
rock('termite','Termite mounds',2.2,2.4,'clay','twins','spire');
pool('watering-hole','Dry season waterhole',5.5,3.4,'ochre','water');
scatter('straw','Trampled grass stalks',2,'grass','twig',14);
feature('buffalo','Sun-bleached buffalo skull',2.5,2.15,'bone horns skull remains');

biome='desert';
frond('dates','Date palm',3.85,'olive','fan');
frond('date-sapling','Young date palm',2.1,'palm','sapling');
add('pear','Prickly pear clump','plant',1.9,1.9,s=>cactus(s,'sage','pear'),'cactus succulent');
add('barrel','Golden barrel cacti','plant',1.7,1.7,s=>cactus(s,'olive','barrel'),'cactus succulent');
add('saguaro','Saguaro cactus','plant',2.45,2.45,s=>cactus(s,'palm','column'),'cactus succulent');
herb('agave','Desert agave',1.85,'lagoon','blade',12);
bloom('rose','Sand roses',1.45,'pink','sage',3,'petal');
drift('dunes','Crescent dunes',5.2,'ochre','sand');
rock('sandstone','Sandstone ledges',3.9,2.25,'ochre','ridge','mesa');
debris('mica','Mica and sand chips',1.8,'salt',16);
pool('seep','Brackish desert seep',3.2,2.35,'salt','water');
feature('oasis','Spring under the palms',6.4,5.4,'oasis water sand palm trees');

biome='badlands';
rock('butte','Eroded red butte',4.3,3.8,'canyon','stack','mesa');
rock('hoodoo','Hoodoo pillars',3.7,2.8,'rust','ridge','spire');
rock('mesa','Banded mesa shelf',4.7,3.4,'canyon','shelf','mesa');
rock('ore','Exposed copper seam',2.4,1.8,'rust','twins','ore');
debris('chips','Red shale fragments',2.3,'canyon',18);
bush('sagebrush','Scrub sagebrush',1.8,'sage','',1.3);
herb('yucca','Serrated yucca',1.45,'grass','thorn',13);
remains('dead-tree','Sun-dried snag',3.15,'bone','snag');
fault('arroyo','Steep dry arroyo',5.5,'canyon','bark','rift');
drift('loess','Red dust banks',4.3,'canyon','sand');
gem('salt','Salt crystals',2.1,'salt','fan');
feature('ammonite','Ammonite bed',3.8,3.5,'shell spiral fossil stone');

biome='jungle';
tree('kapok','Towering kapok',6.9,'jungle','giant','bog','',6.65);
tree('fig','Strangler fig',5.55,'fern','open','bog','amber');
frond('banana','Wild banana palm',4.2,'jungle');
herb('monstera','Split-leaf monstera',2.45,'jungle','split',9);
herb('bromeliad','Scarlet bromeliad',1.8,'fern','blade',10,'flame');
herb('fern','Tree fern',3.15,'palm','fern',9);
bloom('orchid','Orchid spray',1.65,'amethyst','lagoon',5,'star');
root('liana','Knotted lianas',5.35,'bog','jungle');
rock('jade','Jade boulders',3.4,2.4,'jade','twins');
scatter('fronds','Fallen jungle fronds',2.4,'jungle','leaf',9);
pool('cenote','Hidden cenote',5.1,4.7,'jade','pool');
feature('flytrap','Giant flytrap',3.7,3.55,'plant carnivorous monster teeth');

biome='beach';
frond('coconut','Coconut palm',4.2,'palm');
frond('fan','Coastal fan palm',3.9,'lagoon','fan');
frond('palm-sapling','Young coconut palm',1.85,'fern','sapling');
trunk('driftwood','Salt-bleached driftwood',3.65,'bone','plain');
bunch('sea-oats','Sea oats',1.7,'sage','wheat');
herb('wrack','Stranded kelp',1.7,'olive','kelp',5);
rock('breakers','Wave-worn rocks',3.5,1.9,'chalk','ridge');
debris('shells','Seashell scatter',2,'salt',9,'shell');
debris('pebbles','Beach pebbles',1.8,'flint',12);
drift('surf','Foamy surf',4.6,'foam','surf');
pool('tidepool','Low-tide pool',3.6,2.7,'chalk','water');
feature('conch','Queen conch',2.65,2.4,'shell pink spiral reef');
feature('starfish','Sunflower sea stars',2.2,1.9,'starfish shells sand',null,'scatter');

biome='swamp';
tree('mangrove','Red mangrove',4.75,'olive','open','bog','willow');
tree('cypress','Bald cypress',4.2,'pine','windswept','bog');
root('mangrove-roots','Stilt roots',4.8,'bog','lagoon');
bunch('rushes','Broadleaf cattails',2.15,'olive','rush');
bunch('cotton','Bog cotton',1.75,'sage','fluff');
add('pads','Pink water lily raft','plant',2.6,2.45,s=>lily(s,'olive','pink'),'water lily pads pond');
caps('inkcaps','Bog inkcaps',1.35,'rot','cup',6);
scatter('duckweed','Duckweed drift',2.4,'olive','leaf',16);
rock('bog-iron','Bog iron',2.3,1.7,'rust','solitary','ore');
pool('mire','Blackwater mire',4.4,3.35,'moss','pool');
lights('wisps','Marsh will-o’-wisps',3,'emerald',10,'mushrooms');
feature('lotus','Giant shield lotus',3.7,3.5,'water lily flower pads pond');

biome='mountain';
fir('larch','Alpine larch',3.25,'sage','open');
fir('fir','Blue mountain fir',4.35,'spruce','young');
bush('juniper','Creeping juniper',1.85,'pine','',1.25);
bloom('edelweiss','Alpine edelweiss',1.1,'silver','sage',4,'star');
rock('crag','Granite crag',4.3,3.4,'granite','shelf','spire');
rock('scree','Fallen scree',3.1,1.85,'slate','trail');
rock('cairn','Summit cairn',2.35,2.25,'flint','cairn','slab');
rock('snow','Snow line ridge',4.35,2.85,'slate','ridge','snow');
debris('shale','Loose shale',2.4,'slate',16,'splinter');
fault('rift','Earthquake rift',5.7,'slate','coal','rift');
pool('tarn','Mountain tarn',5,3.4,'slate','water','spring');
feature('eyrie','Gryphon eyrie',4.3,3.9,'nest eggs cliff rocks');

biome='volcanic';
rock('basalt','Basalt organ pipes',4.4,3,'basalt','ridge','slab');
rock('scoria','Scoria bombs',2.7,2.1,'rust','twins');
rock('pumice','Pale pumice shelf',3.5,2.5,'salt','shelf');
gem('obsidian','Obsidian blades',2.9,'abyss','needles');
gem('sulfur','Sulfur blooms',2,'sulfur','bloom');
remains('cinder','Cinderwood stump',1.65,'char','hollow');
debris('glass','Volcanic glass',2.1,'basalt',15,'splinter');
fault('lava','Lava fissure',5.25,'basalt','fire','rift','forge');
pool('magma','Molten lava pool',4.4,3.6,'basalt','fire','lava','campfire');
pool('caldera','Collapsed caldera',5.8,5.1,'rust','pool','pit');
lights('sparks','Ember shower',2.65,'fire',19,'brazier');
feature('vent','Fumarole field',4.65,3.8,'steam smoke vent fire lava','brazier');

biome='cavern';
rock('stalagmites','Limestone stalagmites',3.7,2.75,'granite','shelf','spire');
rock('flowstone','Flowstone terraces',4.3,2.8,'chalk','ridge','slab');
rock('vein','Gold-bearing rock',2.65,2.4,'slate','solitary','ore');
gem('spar','Cave spar',2.3,'quartz','fan');
caps('lamps','Lantern fungi',1.85,'sea','glow',7,'mushrooms');
caps('mushrooms','Violet cave trumpets',2.05,'amethyst','cup',9);
herb('blindfern','Pallid cave fern',1.5,'silver','fern',5);
debris('grit','Cave grit',1.75,'granite',19);
pool('spring','Underground spring',3.8,3.2,'slate','water','spring','orb');
pool('chasm','Bottomless shaft',4.1,3.25,'basalt','pool','pit');
lights('glowworms','Glow-worm colony',3.2,'emerald',19,'mushrooms');
feature('cathedral','Crystal cathedral',5.4,4.8,'geode crystal stalagmites cave','crystals');

biome='feywild';
tree('moonwillow','Moonwillow',5.6,'moon','adult','birch','willow',5.3,'orb');
tree('cherry','Eternal cherry blossom',4.5,'pink','giant','birch','pearl',4.8);
bush('dreamthorn','Dreamthorn roses',2.1,'amethyst','berry');
bloom('sunburst','Sunburst flowers',1.8,'gold','moon',5,'star');
herb('fan','Elfin fan fern',2.1,'lagoon','fern',5,'pink');
caps('parasols','Amethyst parasols',2.4,'amethyst','glow',4,'crystals');
scatter('petals','Drifting sakura petals',2.6,'pink','petal',18);
rock('wishstone','Rose quartz wishing stone',2.65,2.45,'rose','solitary');
gem('dreamglass','Dreamglass spray',2.25,'rose','fan','crystals');
pool('mirror','Mirror of dreams',4.4,3.8,'amethyst','plum','whirl','crystals');
lights('pixies','Pixie procession',2.8,'plum',13,'crystals');
feature('fairy-ring','Moonlit fairy ring',5.2,5.2,'mushroom circle ring lights fairy','mushrooms');

biome='corrupted';
tree('blight','Blighted thorn tree',4.7,'rot','open','blight','emerald',4.4,'mushrooms');
tree('poison','Venom fruit tree',3.75,'poison','windswept','blight','wine');
root('veins','Pulsing roots',4.7,'blight','rot');
remains('withered','Withered heartwood',3.65,'blight');
herb('thorns','Spite thorns',2.15,'rot','thorn',9,'poison');
caps('spores','Venom spore caps',1.9,'poison','spotted',9);
rock('sickstone','Sickly green rock',2.75,2.25,'jade','twins','spire');
gem('shards','Poison glass',2.4,'emerald','needles','mushrooms');
scatter('blightleaf','Blighted leaves',2.6,'rot','leaf',14);
pool('ooze','Caustic ooze',3.9,3.15,'abyss','emerald','spring','cauldron');
lights('cloud','Spore cloud',2.65,'emerald',16,'mushrooms');
feature('eye','The waking eye',4.6,4.2,'eye eldritch horror tendrils','mushrooms');

biome='haunted';
tree('willow','Mourning willow',4.8,'ash','open','bone','willow');
remains('gibbet','Gibbet tree',4.25,'bone');
trunk('birch','Ghost birch windfall',4.25,'birch','ash');
remains('hollow','Wailing hollow stump',2.7,'bone','hollow');
root('grasp','Grasping roots',4.5,'bone','ash');
bloom('asphodel','Ghostly asphodel',1.65,'silver','ash',6,'petal');
caps('ghostcaps','Ghost caps',1.45,'silver','glow',6,'mushrooms');
scatter('twigs','Brittle grey twigs',1.9,'ash','twig',15);
rock('slab','Split grave slabs',3.3,2.2,'slate','shelf','slab');
pool('drowned','Drowned hollow',4,3.6,'flint','pool','whirl');
lights('souls','Wandering souls',3.4,'crystal',9,'orb');
feature('barrow','Thorn-choked burial mound',4.6,4.1,'skull thorn barrow bones');

biome='bloodlands';
tree('crimson','Bloodbark tree',5.4,'blood','giant','blight','wine');
tree('thorn','Crimson needle tree',3.6,'flame','windswept','blight');
root('arteries','Veined blood roots',4.8,'blight','blood');
bush('berries','Bloodberry thicket',2.15,'blood','amber',1.7);
bloom('poppies','Blackheart poppies',1.8,'blood','ash',6,'petal');
caps('teeth','Devil’s tooth fungus',1.5,'blood','spotted',6);
rock('jasper','Jasper escarpment',3.8,2.35,'rust','ridge','mesa');
gem('garnet','Splintered garnets',2.4,'ruby','bloom');
scatter('petals','Scarlet petal trail',2.25,'blood','petal',15);
fault('wound','Open earth wound',4.75,'rust','wine','rift');
pool('pool','Bloodspring',4.35,3.4,'rust','wine');
feature('maw','The hungry earth',4.9,4.65,'teeth fangs maw pit blood');

biome='crystal';
gem('rose','Rose quartz bouquet',2.65,'rose','bloom');
gem('amber','Amber spire',3.5,'sun','obelisk','candles');
gem('emerald','Emerald fan',2.8,'emerald','fan','mushrooms');
gem('sapphire','Sapphire needles',2.25,'sapphire','needles','orb');
gem('amethyst','Amethyst outgrowth',3.35,'amethyst','bloom','crystals');
gem('opal','Opaline pillar',3.9,'opal','obelisk','orb');
rock('facets','Faceted quartz ledge',3.8,2.4,'quartz','ridge','spire');
debris('shards','Violet crystal splinters',1.8,'amethyst',17,'splinter');
herb('frond','Prismatic fern',1.85,'lilac','fern',6,'moon');
bloom('glass','Glass anemones',1.85,'sea','amethyst',4,'star','orb');
pool('basin','Sapphire basin',4.6,3.6,'sapphire','glass','spring','ice-prism');
feature('geode','Giant split geode',5.1,4.5,'rock amethyst crystals geode','crystals');

biome='underwater';
herb('kelp','Ribbon kelp',2.5,'lagoon','kelp',9);
herb('seagrass','Swaying eelgrass',1.65,'jungle','grass',9);
herb('anemone','Crown anemone',1.85,'plum','kelp',13,'gold');
bloom('polyps','Sun coral polyps',1.7,'gold','plum',7,'star');
rock('reef','Coral reef shelf',4.5,3.1,'coral','shelf','mesa');
rock('vents','Deep sea chimneys',2.8,2.3,'basalt','twins','spire');
debris('fragments','Coral fragments',2.4,'coral',13,'splinter');
debris('cowries','Cowrie bed',2.05,'quartz',12,'shell');
pool('current','Spinning undertow',4.2,3.8,'foam','pool','whirl');
lights('plankton','Bioluminescent plankton',3.1,'crystal',18,'orb');
feature('stag-coral','Staghorn coral',2.8,2.6,'reef branching coral',null,'plant');
feature('sponge','Tube sponges',2.55,2.35,'reef sponge colony',null,'plant');
feature('pearl','Giant pearl clam',3.85,3.6,'seashell giant clam pearl','orb');

biome='sky';
tree('cloud','Cloud cherry',4.4,'lilac','adult','birch','crystal',4.65,'orb');
tree('windpine','Wind-bent pine',3.8,'silver','windswept','birch','',3.15);
herb('plume','Feather fern',2.2,'snow','fern',7);
bloom('stars','Dawn stars',1.95,'gold','ice',6,'star');
scatter('feathers','Cloud petals',2.4,'lilac','petal',10);
rock('steps','Floating marble steps',4.3,2.35,'frost','trail','slab');
gem('sunstone','Sunstone corona',3.15,'sun','bloom','candles');
drift('cloud-bank','Rolling cloud bank',5.6,'frost','surf');
pool('vortex','Eye of the sky',4.7,4.3,'opal','glass','whirl','orb');
lights('starfall','Falling stars',3.3,'crystal',16,'orb');
feature('clouds','Silver-lined clouds',4.6,2.8,'clouds sky mist',null,'terrain');
feature('island','Garden in the clouds',6.3,5.8,'floating island clouds tree waterfall');
