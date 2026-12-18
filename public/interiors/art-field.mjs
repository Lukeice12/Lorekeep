import { art, G, R, L, C, P, stud, roll, bottle, taper } from './prop-ink.mjs';
import { kit, crest, framed } from './art-depths-ink.mjs';
import { ruin,barrier,deck } from './art-depths-works.mjs';
import { table,tomb,hoard } from './art-depths-relics.mjs';
import { rocks,gravel } from './art-wild-earth.mjs';
import { roots,log } from './art-wild-trees.mjs';
import { plume, blooms } from './art-wild-plants.mjs';
import { fence,plot,tool,cart,mill,watercan,straw } from './art-field-farm.mjs';
import { tent,hearth,worktop,banner,bundle,bedroll,cookpot } from './art-field-camp.mjs';
import { warning,stain,note,tracks,scraps } from './art-field-traces.mjs';
import { weapon,monument,sign,scattered } from './art-field-relics.mjs';

export const fieldArt=[];
const shelves={
  farm:'Farm & field',camp:'Travellers’ camps',army:'War camps',graveyard:'Graveyards',
  ruins:'Ruins',battlefield:'Battlefield',trail:'Trail signs',evidence:'Clues & evidence',clutter:'Loose clutter',
};
const onGround=new Set(['plot','stain','track','decal','hazard','grave']);
const onTop=new Set(['note','tool','weapon','loot','clutter']);
let field;

function add(key,name,role,w,h,body,tags='',light,extra={}) {
  const id='field-'+key;
  const layer=onGround.has(role)?'rug':onTop.has(role)?'detail':'prop';
  fieldArt.push({id,name,role,w,h,field,layer,category:shelves[field],
    tags:[...new Set([field,role,...key.split('-'),...tags.split(' ')].filter(Boolean))],
    ...(light?{light}:{}),...extra,draw:()=>art(100,100,G(50,50,body(id))),
  });
}
function family(role,paint,tags,rows) {
  for(const [key,name,w,h=w,variant=key,light] of rows)
    add(key,name,role,w,h,()=>paint(variant),tags,light);
}

field='farm';
family('fence',fence,'farm pen wood fence boundary',[
  ['rail-fence','Timber rail fence',3.3,.65,'rail'],
  ['wattle-fence','Woven wattle fence',3.5,.7,'wattle'],
  ['broken-fence','Splintered fence',3.25,.78,'broken'],
]);
add('farm-gate','Farm gate','fence',2.45,.65,()=>fence('gate'),'wood fence hinged pen',null,{buildKind:'door'});
family('plot',plot,'farm crops vegetable garden field harvest',[
  ['furrows','Freshly tilled furrows',3.5,3.8,'furrow'],
  ['wheat','Golden wheat rows',3.5,4.2],
  ['corn','Sweetcorn patch',3.15,3.85],
  ['cabbages','Cabbage beds',3.1,3.6,'cabbage'],
  ['carrots','Carrot rows',2.8,3.45,'carrot'],
  ['vineyard','Grapevine trellises',3.1,4.2,'grape'],
  ['sunflowers','Sunflower rows',3.25,4.1,'sunflower'],
  ['pumpkins','Pumpkin field',3.4,3.45,'pumpkin'],
  ['onions','Red onion rows',2.95,3.65,'onion'],
  ['strawberries','Strawberry patch',2.85,3.2,'berry'],
]);
family('hay',straw,'straw fodder harvest barn',[
  ['haystack','Haystack and pitchfork',2.9,2.85,'stack'],
  ['hay-bale','Bound hay bale',1.8,1.05,'bale'],
  ['hay-pile','Stacked bales',2.4,2.35,'bales'],
]);
family('tool',tool,'tools farming garden harvest',[
  ['scythe','Harvest scythe',1.5,1.85],['hoe','Garden hoe',1.05,1.35],
  ['shovel','Iron spade',1.1,1.5],['pitchfork','Long pitchfork',1.3,1.75,'fork'],
  ['rake','Wooden hay rake',1.4,1.8],['axe','Woodcutter’s axe',1.08,1.4],
  ['pickaxe','Iron pickaxe',1.3,1.45,'pick'],['hammer','Fencing hammer',.95,1.1],
]);
family('cart',cart,'cart wheels farm transport',[
  ['handcart','Handcart with hoe',1.85,2.2,'cart'],['grain-cart','Hay handcart',2,2.35,'loaded'],
  ['plough','Wheeled plough',2.25,2.6],
]);
add('watering-can','Tin watering can','tool',1.05,1,watercan,'water garden');
add('windmill','Four-sail grain mill','mill',7.4,7.4,mill,'farm wind mill grain building roof');
add('grain-sacks','Sacks of seed grain','supplies',1.8,1.55,()=>bundle('sacks'),'sacks flour seed farm');
add('compost','Compost heap','decal',2.7,2.3,s=>G(0,0,rocks(s,'clay','twins'),0,.96)+
  G(-7,1,plume(s,'olive','grass',6),0,.64),'farm dirt soil manure pile');

field='camp';
family('tent',tent,'tent campsite camp canvas shelter',[
  ['traveller-tent','Traveller’s ridge tent',3.4,3.9,'traveller'],
  ['lean-to','Forest lean-to',3.3,2.95,'lean'],['pavilion','Merchant’s blue pavilion',5.1,5.1],
]);
family('bedroll',bedroll,'sleep bedding blanket camp',[
  ['bedroll','Traveller’s teal bedroll',1.45,2.3,'camp'],
  ['hide-roll','Hide sleeping roll',1.5,2.25,'hide'],
]);
family('fire',hearth,'camp fire hearth cooking stone ring',[
  ['campfire','Traveller’s campfire',2.05,2,'fire','campfire'],
  ['cookfire','Stew over hot coals',2.25,2.15,'pot','campfire'],
  ['spit','Meat on the spit',2.3,2.1,'spit','campfire'],
  ['cold-fire','Cold fire ring',1.8,1.8,'ash'],
]);
add('cookpot','Iron pot of stew','clutter',1.05,1.05,cookpot,'camp kitchen soup meal');
add('camp-table','Camp mess table','table',2.65,1.85,()=>worktop('meal'),'camp kitchen dining meal');
family('supplies',bundle,'camp gear supplies luggage',[
  ['pack','Adventurer’s backpack',1.1,1.2],['firewood','Kindling and hatchet',1.8,1.6,'wood'],
  ['supplies','Expedition supplies',2.25,1.95],
]);
add('rope-bridge','Camp rope bridge','bridge',2.1,4.8,()=>deck(kit('goblin'),'rope'),'camp rope crossing',null,{structure:'bridge'});
add('log-seat','Camp log seat','bench',2.85,.85,s=>log(s,'old','plain'),'camp seating fallen timber');
add('abandoned','Abandoned pack and letter','scene',1.8,1.65,()=>scattered('abandoned'),'evidence abandoned campsite note clue');

field='army';
add('army-tent','Army field tent','tent',3.85,4.5,()=>tent('army'),'camp shelter barracks canvas');
add('command-tent','Crimson command tent','tent',6.3,6.3,()=>tent('command'),'army officer camp pavilion');
add('bed-kit','Soldier’s bed kit','bedroll',1.55,2.45,()=>bedroll('army'),'army camp sleeping roll blanket');
add('war-map','Candlelit campaign map','table',3.1,2.15,()=>worktop('map'),'army strategy command table','desk');
add('field-kitchen','Field kitchen','table',3.15,2.1,()=>worktop('kitchen'),'army camp cooking stew supplies');
add('field-desk','Quartermaster’s field desk','table',2.5,1.75,()=>worktop('field'),'camp army desk office papers');
add('banner','Crown army standard','banner',1.6,2.2,()=>banner(kit('castle')),'army camp victory flag');
add('palisade','Sharpened camp palisade','fence',3.75,1.1,()=>barrier(kit('orc'),'stakes'),'army fort wall stake fence');
add('armourers','Camp repair station','table',2.3,1.9,s=>table(kit('dwarven'),s,'tools'),'army camp armour tools');
add('medical','Surgeon’s field table','table',2.6,1.85,s=>table(kit('laboratory'),s,'tools')+G(5,2,stain('blood'),0,.57),'army camp treatment blood');
add('arrows-cache','Bundled camp arrows','supplies',1.4,1.35,()=>G(0,0,scattered('arrows'),-31,.94)+
  R(-13,-6,26,12,'leather',2)+stud(0,0,3),'army archery weapons quiver');
add('cook-supplies','Camp cook’s packs','supplies',2.35,1.85,()=>G(-9,-7,bundle('sacks'),0,.78)+
  G(17,9,cookpot(),0,.55),'camp kitchen pot supplies rations');

field='graveyard';
family('grave',monument,'cemetery grave burial tomb memorial',[
  ['grave','Fresh earthen grave',1.45,2.45,'plain'],['grave-cross','Wooden grave cross',1.45,2.25,'cross'],
  ['grave-roses','Roses on a grave',1.65,2.45,'roses'],['grave-war','Soldier’s grave',1.6,2.5,'war'],
  ['grave-candle','Vigil candles on a grave',1.65,2.45,'candle','candles'],
  ['grave-web','Cobwebbed grave',1.65,2.45,'spider'],['grave-open','Open grave',1.8,2.55,'open'],
  ['grave-old','Overgrown grave',1.7,2.5,'old'],['grave-slab','Moonstone grave slab',1.65,2.45,'slab'],
]);
add('grave-coffin','Weathered open coffin','coffin',1.85,2.75,()=>tomb(kit('ancient'),'open'),'cemetery body burial bones');
add('wreath','Memorial wreath','clutter',1.3,1.3,s=>G(0,0,blooms(s,'pink','pine',6),0,.97)+
  G(0,13,roll(0,0,.73,19)),'cemetery flowers offering message');

field='ruins';
add('ruined-wall','Collapsed fieldstone wall','ruin',3.75,1.95,s=>ruin(kit('ancient'),s,'wall'),'stone masonry rubble');
add('gateposts','Abandoned gateposts','ruin',3.75,2.35,s=>ruin(kit('castle'),s,'arch'),'gate stone rubble arch');
add('pillar','Vine-covered column','ruin',2.2,2.15,s=>ruin(kit('elven'),s,'column')+
  G(-16,-9,plume(s,'jungle','broad',6),0,.59),'ruin ivy marble weathered');
add('fallen-roof','Fallen roof timbers','ruin',3.65,2.7,s=>G(0,0,rocks(s,'granite','shelf'),0,.91)+
  G(-3,4,log(s,'old','plain'),-19,.87,.52),'building debris wood beams rubble');
add('stone-debris','Tumbled masonry','ruin',3.4,2.6,s=>rocks(s,'chalk','ridge','slab'),'stone wall ruined broken rubble');
add('foundation','Ruined foundations','ruin',4.15,3.85,s=>G(-8,-18,rocks(s,'flint','ridge'),0,.83,.5)+
  G(-26,6,rocks(s,'flint','trail'),90,.78,.45),'stone wall ruin corner');
add('root-wall','Roots through flagstones','ruin',3.3,2.25,s=>G(0,0,rocks(s,'slate','shelf','slab'),0,.92)+
  G(0,0,roots(s,'bog','fern'),-15,.91,.75),'stone forest roots ruins broken tiles');
add('debris','Masonry fragments','decal',2.8,2.3,s=>gravel(s,'granite',19),'debris stone rubble ruined ground');

field='battlefield';
family('weapon',weapon,'battle fallen weapon adventuring gear',[
  ['sword','Fallen longsword',1.6,1.85],['broken-sword','Snapped longsword',1.5,1.55,'broken'],
  ['knife','Dropped hunting knife',1,1.15],['spear','Discarded spear',.72,2.5],
  ['shield','Crown infantry shield',1.2],['split-shield','Split shield',1.3,1.25,'broken-shield'],
  ['helmet','Dented iron helmet',.95],['bow','Discarded longbow',1.1,2.1],
]);
family('clutter',scattered,'battle weapons loot fight',[
  ['arrows','Scattered arrows',1.8,1.45],['volleys','Spent volley',2.6,2.15],
  ['duel','Crossed swords',1.8,1.9],['armour','Abandoned armour',2.15,1.95],
]);
family('scene',scattered,'encounter aftermath remains battlefield',[
  ['skeleton','Fallen soldier’s skeleton',1.8,2.5],['bones','Heap of bleached bones',1.85,1.65],
  ['burnt-bones','Charred remains',1.9,1.85,'ash'],['shroud','Tattered burial shroud',1.85,2.35,'burial'],
  ['fight','Signs of a fight',2.65,2.45,'battle'],['victory','Standard of victory',2.6,2.85],
]);
add('fallen-standard','Fallen war standard','decal',2.15,1.75,()=>banner(kit('orc'),true),'battle banner cloth flag');

field='trail';
family('marker',sign,'wood trail sign road marker direction',[
  ['signpost','Roadside signpost',1.8,1.7,'arrow'],['fork-sign','Crossroads signs',2.2,1.95,'crossroads'],
  ['marker','Red trail blaze',1.2,1.5],['danger','Skull warning board',1.7,1.75,'warning'],
  ['pennant','Wayfarer’s pennant',1.2,1.7,'pole'],['cairn','Trail marker cairn',1.95,1.75],
]);
family('track',tracks,'footprints tracks spoor trail ground decal',[
  ['bootprints','Muddy bootprints',3,1.8,'boot'],['hoofprints','Horse hoofprints',3.65,2.1,'hoof'],
  ['pawprints','Wolf pawprints',2.5,1.5,'paw'],['snow-paws','Pale frost tracks',2.65,1.55,'snow'],
  ['clawed-prints','Three-toed tracks',3.2,1.85,'claw'],['bloody-prints','Bloody bootprints',2.9,1.75,'bloody'],
  ['wheel-ruts','Wagon wheel ruts',2.55,3.8,'cart'],['drag-marks','Drag marks',3.4,1.85,'drag'],
]);
field='evidence';
family('note',note,'readable note paper letter clue handwriting',[
  ['torn-note','Torn bloody note',.95,.85,'torn'],['warning','Warning notice',1.05,1],
  ['orders','Sealed orders',1.05,1.15],['letter','Wax-sealed envelope',1,.8],
  ['receipt','Merchant’s receipt',.85,1.05],['treasure-map','Marked treasure map',1.4,1.15,'map'],
]);
family('hazard',warning,'clue trap hazard evidence warning sign',[
  ['tripwire','Glimmering tripwire',2.3,.85,'wire'],['chalk','Chalk skull warning',1.75,1.6],
  ['claw-marks','Deep claw scratches',1.55,1.45,'claw'],['disturbed','Disturbed earth',2.6,1.7,'pit'],
]);
family('scene',scattered,'clue evidence aftermath encounter',[
  ['theft','Slashed purse and knife',1.85,1.65],['escape','Escaped prisoner’s shackles',1.9,1.65,'shackles'],
  ['tipped-ink','Overturned inkwell',1.55,1.35,'writing'],['brawl','Broken bottle and spill',1.95,1.65,'spill'],
  ['den','Predator’s feeding site',2.25,1.75,'boneset'],
]);
family('stain',stain,'stain spill ground decal evidence',[
  ['blood','Blood spatter',1.65,1.35],['blood-trail','Blood droplet trail',2.7,1.2,'trail'],
  ['smear','Smeared blood',2.3,1.5],['mud','Wet mud stain',1.9,1.5],
  ['spilled-ale','Spilled ale and cup ring',1.3,1.15,'ale'],['scorch','Scorch marks',2.55,2.25],
  ['oil','Oil slick',1.75,1.6],['water','Spilled water',1.55,1.3],
  ['acid','Bubbling acid stain',1.9,1.7],['ink','Ink blot',.95,.85],['wine','Spilled wine',1.3,1.15],
  ['ash','Ash and cinders',2,1.85],
]);
field='clutter';
family('clutter',scraps,'loose debris scatter clutter',[
  ['papers','Loose papers',1.65,1.45],['cloth','Torn crimson cloth',1.55,1.25],
  ['rags','Discarded rags',1.55,1.35],['splinters','Wood splinters',1.75,1.45],
  ['shattered-glass','Shattered glass',1.45,1.25,'glass'],['broken-pot','Broken terracotta pot',1.3,1.2,'pots'],
  ['broken-plate','Blue porcelain shards',1.3,1.15,'tile'],
]);
add('coins','Dropped coins','loot',1.15,1,()=>scattered('coins'),'gold money treasure gems');
add('broom','Straw broom','tool',1.15,1.5,()=>tool('broom'),'cleaning home');
add('scrolls','Loose dispatches','clutter',1.3,1.1,()=>roll(0,-11,1.07,21)+roll(0,8,1.16,-21)+roll(5,13,.83,33),'paper readable scroll letter');
add('bottles','Discarded glass bottles','clutter',1.25,1.1,()=>bottle(-13,10,1.4,'emerald',21)+
  bottle(11,-15,1.3,'glass',-12)+bottle(16,12,1.15,'wine',13),'glass drink wine floor debris');
add('charcoal','Burnt wood fragments','decal',1.85,1.55,s=>gravel(s,'basalt',13,'splinter'),'fire ash camp charcoal debris');
