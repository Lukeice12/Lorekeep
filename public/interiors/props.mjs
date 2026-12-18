import { illustration } from './prop-ink.mjs';
import { furniture } from './prop-furniture.mjs';
import { sundries } from './prop-sundries.mjs';
import { places } from './prop-places.mjs';
import { craftGroups } from './prop-workshop.mjs';
import { steamArt } from './steam-city-art.mjs';
import { decorPacks } from './decor-packs.mjs';
import { finishDrawing, paintOptions } from './decor-finish.mjs';

// Dimensions are in grid squares. A rug is under furniture and a detail sits on top.
export const props = [];
function group(category, rows, defaultLayer = 'prop') {
  for (const [id, name, w, h, tags, layer = defaultLayer] of rows) {
    props.push({ id, name, category, w, h, tags: tags.split(' '), layer });
  }
}

group('Tables', [
  ['table', 'Oak table', 3, 1.6, 'dining kitchen common wood'],
  ['round-table', 'Round table', 2.4, 2.4, 'tavern dining circular'],
  ['long-table', 'Banquet table', 4.6, 1.6, 'dining long feast hall'],
  ['bar', 'Tavern bar', 5, 1.35, 'counter inn ale tap'],
  ['desk', 'Writing desk', 2.5, 1.4, 'office ledger study quill'],
  ['side-table', 'Marble side table', 1.2, 1.2, 'round end noble'],
  ['tea-table', 'Tea table', 2.1, 1.35, 'coffee porcelain service low'],
  ['card-table', 'Card table', 2, 2, 'games gambling poker octagonal'],
  ['picnic-table', 'Trestle & benches', 3.2, 2.45, 'outdoor picnic dining seating'],
]);

group('Seating', [
  ['chair', 'Oak chair', 1, 1, 'seat wood dining'],
  ['stool', 'Round stool', 1, 1, 'bar wooden low seat'],
  ['bench', 'Long bench', 2.5, 0.85, 'wooden seat tavern'],
  ['sofa', 'Velvet sofa', 3, 1.4, 'couch parlor lounge noble'],
  ['armchair', 'Wingback chair', 1.45, 1.45, 'reading armchair leather padded'],
  ['throne', 'Gilded throne', 1.7, 1.7, 'king queen royal noble seat'],
  ['pew', 'Chapel pew', 3.4, 1.05, 'church temple bench prayer'],
  ['cushion', 'Silk floor cushion', 1, 1, 'pillow low seat'],
  ['chaise', 'Chaise longue', 2.5, 1.25, 'lounge sofa couch fainting'],
  ['high-chair', 'Carved dining chair', 1, 1.15, 'noble seat upholstered'],
]);

group('Beds & baths', [
  ['bed', 'Single bed', 1.5, 2.6, 'sleep inn blanket pillow'],
  ['double-bed', 'Double bed', 2.4, 2.8, 'sleep bedroom quilt large'],
  ['canopy-bed', 'Four-poster bed', 2.8, 3.1, 'sleep canopy noble royal curtains'],
  ['cot', 'Camp cot', 1.2, 2.5, 'bed canvas sleep barracks'],
  ['bedroll', 'Travel bedroll', 1.1, 2.3, 'camp blanket sleeping bag'],
  ['hammock', 'Rope hammock', 3, 1.15, 'ship sleep bed camp'],
  ['crib', 'Baby cradle', 1.1, 1.65, 'cot crib nursery bed'],
  ['nightstand', 'Bedside cabinet', 1, 1, 'nightstand bedroom candle'],
  ['screen', 'Folding screen', 2.7, 0.85, 'privacy dressing divider bedroom'],
  ['bath', 'Copper bathtub', 1.45, 2.5, 'water soap tub bathing'],
  ['washbasin', 'Washstand', 1.3, 1, 'bowl bath soap towel basin'],
  ['vanity', 'Mirrored vanity', 2.2, 1.3, 'dressing mirror perfume bedroom'],
]);

group('Storage', [
  ['chest', 'Banded chest', 1.5, 1, 'trunk treasure lock wooden'],
  ['treasure', 'Open treasure chest', 1.65, 1.25, 'gold loot gems coins hoard'],
  ['crate', 'Wooden crate', 1, 1, 'box goods storage cargo'],
  ['barrel', 'Ale barrel', 1, 1, 'cask beer wine tavern'],
  ['sack', 'Burlap sack', 0.85, 1, 'bag flour supplies grain'],
  ['wardrobe', 'Oak wardrobe', 2.2, 1.1, 'armoire cupboard clothes bedroom'],
  ['dresser', 'Chest of drawers', 1.8, 1, 'dresser linen clothes bureau'],
  ['cask-rack', 'Cask rack', 3.2, 1.55, 'wine ale barrels cellar brewery'],
  ['wine-rack', 'Bottle rack', 2.2, 0.95, 'wine cellar drink tavern'],
  ['basket', 'Woven basket', 1.1, 0.9, 'wicker hamper'],
  ['luggage', 'Leather luggage', 1.45, 1, 'suitcase travel baggage trunk'],
  ['woodpile', 'Stacked firewood', 2.2, 1, 'logs lumber wood pile fuel'],
]);

group(
  'Textiles',
  [
    ['rug', 'Medallion rug', 4, 2.6, 'carpet woven red dining'],
    ['round-rug', 'Round carpet', 3, 3, 'rug teal circle mandala'],
    ['runner', 'Royal runner', 1.7, 5, 'carpet rug long hall red'],
    ['hide', 'Spotted hide', 2.5, 2, 'pelt fur skin rug lodge'],
    ['sheepskin', 'Sheepskin', 1.6, 2.2, 'white fleece wool rug'],
    ['mat', 'Rush mat', 2, 1.3, 'woven straw reed rug doormat'],
    ['mosaic', 'Star mosaic', 3.2, 3.2, 'stone tiles floor inlay compass'],
    ['dance-floor', 'Parquet floor', 4, 4, 'ballroom dance wood tiles'],
  ],
  'rug',
);

group('Lighting', [
  ['candle', 'Candlestick', 0.5, 0.5, 'wax flame light', 'detail'],
  ['lantern', 'Brass lantern', 0.7, 0.7, 'lamp light flame', 'detail'],
  ['chandelier', 'Chandelier', 2, 2, 'hanging candles light noble', 'detail'],
  ['brazier', 'Coal brazier', 1.1, 1.1, 'fire flame light heat'],
  ['candles', 'Votive candles', 1.05, 0.75, 'wax light shrine cluster', 'detail'],
  ['floor-lamp', 'Standing lamp', 0.9, 0.9, 'light shade floor reading'],
  ['candelabra', 'Candelabrum', 1.3, 0.65, 'candles light gold dinner', 'detail'],
  ['campfire', 'Stone-ring fire', 1.65, 1.65, 'campfire logs outdoors heat flame'],
]);

group('Hearth & kitchen', [
  ['hearth', 'Stone hearth', 2.5, 1.3, 'fireplace fire cooking logs'],
  ['fireplace', 'Carved fireplace', 2.5, 1.3, 'hearth mantel fire noble'],
  ['stove', 'Iron stove', 1.8, 1.35, 'oven range cooking kitchen'],
  ['oven', 'Bread oven', 1.8, 1.8, 'bakery brick fire pizza'],
  ['kitchen-counter', 'Prep counter', 3, 1.3, 'kitchen cooking vegetables board'],
  ['sink', 'Scullery sink', 2, 1.15, 'kitchen washing bowl water'],
  ['pantry', 'Pantry shelves', 2.5, 1.1, 'jar food kitchen supplies cupboard'],
  ['pot', 'Stew pot', 1, 1, 'soup cooking food pan', 'detail'],
  ['pan', 'Frying pan', 1.15, 0.78, 'iron eggs cooking skillet', 'detail'],
  ['dish-rack', 'Dish rack', 1.3, 0.9, 'plates kitchen crockery', 'detail'],
]);

group(
  'Food & drink',
  [
    ['plate', 'Place setting', 0.7, 0.7, 'dinner dish cutlery'],
    ['feast', 'Roast platter', 1.6, 1, 'banquet food bird dinner meat'],
    ['bread', 'Bread board', 1.2, 0.85, 'loaf cheese food bakery'],
    ['fruit', 'Fruit bowl', 0.9, 0.9, 'apples grapes fruit food'],
    ['bottles', 'Wine bottles', 0.95, 0.75, 'ale drinks glass tavern'],
    ['tankard', 'Foaming tankard', 0.55, 0.55, 'mug beer ale tavern drink'],
    ['goblet', 'Golden goblet', 0.45, 0.45, 'wine cup chalice drink'],
    ['keg', 'Tapped keg', 1.25, 0.95, 'cask ale beer tavern barrel', 'prop'],
    ['pie', 'Lattice pie', 0.85, 0.85, 'baked pastry bakery food'],
    ['fish', 'Fish platter', 1.35, 0.8, 'seafood catch dinner food'],
    ['teapot', 'Tea service', 1.05, 0.85, 'kettle cup tea porcelain'],
    ['cheese', 'Cheese wheel', 0.75, 0.75, 'dairy food market wedge'],
  ],
  'detail',
);

group('Study', [
  ['bookcase', 'Filled bookcase', 2.5, 1, 'shelves library books bookshelf'],
  ['bookshelf', 'Library shelves', 3.5, 1.15, 'bookcase books library scrolls'],
  ['writing-desk', 'Cartographer’s table', 3, 1.65, 'map desk study compass'],
  ['lectern', 'Reading lectern', 1.2, 1.15, 'book church study stand podium'],
  ['book', 'Open book', 0.95, 0.68, 'tome pages spellbook study', 'detail'],
  ['book-stack', 'Stack of tomes', 0.85, 0.95, 'books library study', 'detail'],
  ['scroll', 'Unrolled scroll', 1, 0.83, 'parchment map letter', 'detail'],
  ['quill', 'Quill & ink', 0.7, 0.7, 'feather writing pen', 'detail'],
  ['globe', 'World globe', 1.25, 1.25, 'study map geography'],
  ['easel', 'Painter’s easel', 1.65, 1.1, 'art canvas studio painting'],
]);

group('Arcana', [
  ['cauldron', 'Bubbling cauldron', 1.5, 1.5, 'witch magic potion alchemy'],
  ['magic-circle', 'Summoning circle', 4, 4, 'ritual sigil spell floor', 'rug'],
  ['orb', 'Crystal ball', 0.9, 0.9, 'magic scrying fortune orb', 'detail'],
  ['alchemy', 'Alchemy bench', 2.7, 1.45, 'potion retort laboratory table'],
  ['potions', 'Potion vials', 1.1, 0.8, 'bottles alchemy magic', 'detail'],
  ['crystals', 'Crystal cluster', 1.25, 1.2, 'gem stone mineral magic'],
  ['portal', 'Arcane portal', 3, 3, 'gate teleport magic vortex'],
  ['astrolabe', 'Armillary sphere', 1.4, 1.4, 'stars brass astrolabe celestial'],
  ['telescope', 'Brass telescope', 1.8, 1.8, 'stars tripod observatory'],
  ['herbs', 'Drying herbs', 1.6, 0.9, 'flowers medicine apothecary plants', 'detail'],
]);

group('Temple', [
  ['altar', 'Draped altar', 2.4, 1.3, 'prayer temple shrine offering'],
  ['statue', 'Stone effigy', 1.6, 1.6, 'statue sculpture figure monument'],
  ['font', 'Baptismal font', 1.4, 1.4, 'chapel temple holy water bowl'],
  ['sarcophagus', 'Carved sarcophagus', 1.5, 2.7, 'tomb stone crypt burial'],
  ['coffin', 'Wooden coffin', 1.2, 2.5, 'casket vampire crypt tomb'],
  ['shrine', 'Wayside shrine', 1.8, 1.5, 'offering prayer sun temple'],
  ['offering', 'Offering bowl', 0.9, 0.9, 'coins flowers prayer shrine', 'detail'],
  ['urn', 'Funerary urn', 0.85, 0.85, 'ashes ceramic vessel tomb vase'],
  ['grave', 'Headstone & grave', 1.4, 2.5, 'tomb cemetery burial gravestone'],
]);

group('Dungeon', [
  ['sun-casket', 'Sunburst coffer', 1.8, 1.35, 'treasure gold chest relic sun gem jewellery'],
  ['summoning-seal', 'Sixfold summoning seal', 4, 4, 'magic circle glyph summoning seal ritual runes', 'rug'],
  ['bone-pile', 'Skull mound', 2.6, 2.4, 'bone skull pile grave'],
  ['astral-dial', 'Astral dial', 3.3, 3.3, 'stars dial compass map brass orrery', 'rug'],
  ['organ', 'Pipe organ', 3, 2, 'music chapel pipe organ'],
  ['wyrm-skull', 'Ancient wyrm skull', 3.2, 2.8, 'dragon wyrm skull fossil shrine'],
  ['sluice-wheel', 'Sluice wheel', 2.4, 2.4, 'wheel water gate sewer'],
  ['clock-train', 'Exposed clockwork', 3.3, 3.3, 'clockwork gears brass clock'],
  ['ice-prism', 'Glacial prism', 2.7, 2.7, 'ice crystal prism frozen'],
  ['moon-mirror', 'Moon mirror', 2.6, 2.1, 'magic moon mirror glass'],
  ['bones', 'Scattered bones', 1.4, 1.1, 'skull remains skeleton', 'detail'],
  ['web', 'Corner cobweb', 1.8, 1.8, 'spider silk web', 'detail'],
  ['prison-bars', 'Iron bars', 3, 0.55, 'cell gate prison jail fence'],
  ['grate', 'Floor grate', 1.5, 1.5, 'drain sewer iron', 'rug'],
  ['pit', 'Broken chasm', 2.6, 2.1, 'hole abyss pit cave', 'rug'],
  ['rubble', 'Fallen rubble', 2, 1.35, 'debris rock broken stones'],
  ['chain', 'Coiled chain', 1.35, 1.1, 'iron links metal', 'detail'],
  ['mushrooms', 'Glowcaps', 1.3, 1, 'mushroom fungus cave glowing'],
  ['boulder', 'Boulder', 1.9, 1.55, 'rock cave stone'],
  ['nest', 'Clutch of eggs', 1.35, 1.1, 'monster nest dragon bird'],
]);

group('Workshop', [
  ['anvil', 'Iron anvil', 1.5, 1, 'smith forge metal'],
  ['workbench', 'Joiner’s bench', 3, 1.5, 'carpenter tools workshop wood'],
  ['forge', 'Coal forge', 2.5, 1.7, 'smith furnace coal fire'],
  ['bellows', 'Leather bellows', 1, 1.65, 'forge air smith'],
  ['grindstone', 'Grinding wheel', 1.45, 1.15, 'wheel stone smith'],
  ['loom', 'Weaver’s loom', 2.1, 2, 'cloth textile thread tailor'],
  ['spinning-wheel', 'Spinning wheel', 1.6, 1.25, 'wool yarn thread tailor'],
  ['leather', 'Tanning frame', 1.8, 2.2, 'leather hide rack tannery'],
  ['rope', 'Coil of rope', 1.1, 1.1, 'hank line ship cord', 'detail'],
]);

group('Market', [
  ['market-stall', 'Striped market stall', 3.4, 2.2, 'shop vendor awning street'],
  ['cart', 'Handcart', 1.9, 3, 'wagon wheels cargo street'],
  ['produce', 'Vegetable crates', 2.5, 1.15, 'food vegetables market grocer'],
  ['fish-stall', 'Fishmonger’s stall', 2.6, 1.2, 'market fish ice catch'],
  ['spices', 'Spice sacks', 1.85, 1.25, 'merchant spices market grain'],
  ['cloth', 'Bolts of cloth', 1.9, 1.25, 'fabric tailor market silk'],
  ['scales', 'Balance scales', 1.45, 0.9, 'brass trade market merchant', 'detail'],
  ['coins', 'Coin pile', 1, 0.75, 'loot gold money shop treasure', 'detail'],
  ['strongbox', 'Merchant’s strongbox', 1.2, 0.85, 'metal safe lock money chest'],
]);

group('Greenery', [
  ['plant', 'Potted fern', 1.2, 1.2, 'plant pot leaves indoor'],
  ['tree', 'Old oak', 3.5, 3.5, 'tree forest garden foliage'],
  ['hedge', 'Trimmed hedge', 3, 1, 'bush fence garden'],
  ['flowers', 'Flower box', 2, 0.85, 'garden window planter'],
  ['vase', 'Flower vase', 0.9, 0.9, 'bouquet flowers decor', 'detail'],
  ['palm', 'Potted palm', 1.75, 1.75, 'plant tropical pot leaves'],
  ['pine', 'Fir tree', 2.5, 2.5, 'evergreen pine winter forest'],
  ['shrub', 'Rosebush', 1.35, 1.35, 'roses bush flowers garden'],
  ['garden', 'Herb bed', 2.6, 1.65, 'vegetable plot garden soil'],
  ['hay', 'Hay bale', 1.7, 1.1, 'farm stable straw feed'],
]);

group('Outdoors', [
  ['tent', 'Trail tent', 3.6, 3, 'camp canvas bedroll triangle'],
  ['pavilion', 'Striped pavilion', 4.3, 4.3, 'festival fair bazaar tent camp'],
  ['covered-wagon', 'Canvas wagon', 2.4, 3.72, 'cart wheels horse caravan travel'],
  ['snow-fir', 'Frosted fir', 3, 3, 'tree snow forest winter evergreen pine'],
  ['stump', 'Tree stump', 1.25, 1.25, 'wood logging forest oak'],
  ['cactus', 'Flowering cactus', 1.5, 1.5, 'desert sand plants succulent'],
  ['reeds', 'Marsh reeds', 1.65, 1.65, 'grass aquatic shore pond wetland'],
  ['lily-pads', 'Water lilies', 1.8, 1.8, 'pond aquatic lily swamp flowers', 'rug'],
]);

group('Architecture', [
  ['stairs', 'Stone stairs', 2, 3, 'steps staircase up down'],
  ['spiral-stairs', 'Spiral staircase', 2.7, 2.7, 'round stairs tower steps'],
  ['ladder', 'Wooden ladder', 1, 2.45, 'rungs climbing steps'],
  ['column', 'Fluted column', 1.25, 1.25, 'pillar stone marble'],
  ['post', 'Timber post', 0.8, 0.8, 'beam wood support pillar'],
  ['trapdoor', 'Trapdoor', 1.6, 1.6, 'hatch cellar floor', 'rug'],
  ['door', 'Oak threshold', 1.6, 0.5, 'door gate entrance'],
  ['portico', 'Stone archway', 2.8, 1, 'arch entrance gate stone'],
  ['platform', 'Raised dais', 4, 2.2, 'steps stage platform floor', 'rug'],
  ['railing', 'Balustrade', 3, 0.6, 'rail balcony barrier fence'],
]);

group('Town buildings', [
  ['roof-clay', 'Terracotta townhouse', 15, 12, 'roof town house clay tile'],
  ['roof-slate', 'Slate row house', 15, 12, 'roof town house slate blue tile'],
  ['roof-thatch', 'Thatched cottage', 15, 12, 'roof cottage hut inn farm house straw'],
  ['roof-pine', 'Mosswood lodge', 15, 12, 'roof shop home lodge house timber green'],
  ['roof-tavern', 'Red gabled inn', 20, 16, 'roof tavern inn winehouse hall red gable'],
  ['roof-guild', 'Copper guildhall', 20, 16, 'roof guild hall green temple bank academy'],
  ['roof-frost', 'Snowbound chalet', 15, 12, 'roof cottage cabin winter house snow'],
  ['roof-forge', 'Chimney works', 15, 12, 'roof forge blacksmith workshop mill smithy'],
  ['roof-court', 'Courtyard villa', 15, 12, 'roof villa desert courtyard house market'],
  ['roof-dome', 'Turquoise dome', 20, 16, 'roof dome market desert palace temple'],
  ['roof-spire', 'Amethyst turret', 14, 14, 'roof spire tower wizard magic observatory'],
  ['roof-keep', 'Four-turret keep', 25, 20, 'roof keep castle manor palace fort'],
]);
group('Water', [
  ['fountain', 'Tiered fountain', 3, 3, 'garden water courtyard'],
  ['well', 'Stone well', 2, 2, 'water rope bucket'],
  ['tub', 'Wooden washtub', 1.35, 1.35, 'laundry bath water barrel'],
  ['bucket', 'Water bucket', 0.8, 0.8, 'pail mop water'],
  ['trough', 'Horse trough', 2.6, 0.95, 'water stable animals'],
  ['pond', 'Lily pond', 3.6, 2.65, 'water garden koi pool'],
  ['bridge', 'Plank footbridge', 3.5, 1.55, 'water crossing wood'],
  ['rowboat', 'Rowboat', 1.7, 3.6, 'boat dock water ship'],
]);

group('Music & games', [
  ['piano', 'Grand piano', 2.35, 2.8, 'music keys instrument'],
  ['harp', 'Concert harp', 1.6, 1.55, 'music strings bard instrument'],
  ['lute', 'Lute', 0.8, 1.65, 'music strings bard instrument', 'detail'],
  ['drums', 'Drum pair', 1.7, 1.15, 'music percussion bard instrument'],
  ['chess', 'Chessboard', 1.1, 1.1, 'game pieces checkers', 'detail'],
  ['dice', 'Dice & cup', 0.95, 0.8, 'game gambling tavern', 'detail'],
  ['cards', 'Hand of cards', 1, 0.75, 'game gambling tarot deck', 'detail'],
]);

group('Royal court', [
  ['lion-throne', 'Lionheart throne', 2, 2, 'kingdom royal seat chair king queen carved lion'],
  ['sun-banner', 'Banner of the dawn', 1.4, 2.1, 'sun banner flag kingdom red heraldry standard royal'],
  ['stag-banner', 'Banner of the hart', 1.4, 2.1, 'stag banner flag kingdom green heraldry standard deer'],
  ['royal-canopy', 'Velvet state canopy', 4, 2.3, 'throne curtain kingdom court royal drape pavilion'],
  ['court-carpet', 'Processional carpet', 3, 5, 'royal rug runner blue gold kingdom court', 'rug'],
  ['crown', 'Sapphire coronet', 0.9, 0.8, 'royal treasure king queen crown jewel regalia', 'detail'],
  ['royal-decree', 'Sealed proclamation', 1.1, 0.9, 'royal decree charter wax scroll paper seal', 'detail'],
]);

group('Public house', [
  ['back-bar', 'Mirrored back bar', 4, 1.2, 'bar tavern inn wine spirits bottles shelves'],
  ['corner-bar', 'Corner ale counter', 3.2, 3.2, 'l bar tavern taproom counter inn corner'],
  ['tavern-sign', 'Golden Hart inn sign', 1.6, 1.3, 'bar tavern stag sign pub inn hanging'],
  ['ale-taps', 'Brass ale pumps', 1.65, 0.75, 'bar taps beer ale tavern brewery draught', 'detail'],
  ['ale-flight', 'Ale tasting flight', 1.8, 0.8, 'bar drinks pub tavern tray beer ale mugs', 'detail'],
  ['cider-jug', 'Stoneware cider jug', 0.9, 0.9, 'bar cider jar pitcher tavern drink', 'detail'],
  ['tavern-board', 'Ploughman’s board', 1.6, 1, 'bar tavern food cheese bread grapes snack', 'detail'],
  ['mead-horn', 'Silver mead horn', 1.2, 0.8, 'bar tavern mead drinking horn feast', 'detail'],
  ['fiddle', 'Fiddle and bow', 1.8, 0.9, 'bard music violin bow stage instrument tavern', 'detail'],
]);

for (const [category, rows] of Object.entries(craftGroups))
  group(category, rows.map(([id,name,w,h,tags,,layer])=>[id,name,w,h,tags,layer]));
group('City landmarks', steamArt.map(([id,name,w,h,tags,,layer])=>[id,name,w,h,tags,layer]));
const drawings = { ...furniture, ...sundries, ...places };
export const classicProps = props.slice();
for (const pack of decorPacks) {
  for (const { draw, ...meta } of pack) {
    if (Object.hasOwn(drawings,meta.id)) throw new Error('Duplicate decoration ' + meta.id);
    drawings[meta.id] = draw;
    props.push(meta);
  }
}
export const propMetadata = new Map(props.map((item) => [item.id, item]));
const applicable=new Map();
export function propPaints(id){
  if(!propMetadata.has(id))return {};
  if(!applicable.has(id))applicable.set(id,paintOptions(drawings[id]()));
  return applicable.get(id);
}
export function propSVG(id, unlit = false, finish = null) {
  const prop = propMetadata.get(id);
  return prop ? illustration(prop,finishDrawing(drawings[id](),prop,finish),unlit) : '';
}
