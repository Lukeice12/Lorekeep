import { C, E, G, L, P, R, bottle, nails, poly, repeat, roll, star, stud } from './prop-ink.mjs';
import { bar, basket, folded, glint, honey, ink, mid, oval, panel, rail, sides, slats, worktop } from './art-homes-kit.mjs';
import { stock, symbol } from './art-trades-stock.mjs';
import { workstation } from './art-trades-work.mjs';

// The signs are pictures. Keep their labels in the library so a market works
// in any language. The four role keys also serve the shop layout recipes.
const merchants = {
  general: ['General store', 'Provision crates', 'Grocer’s balance', 'Supplies for the road', 'Grain sack', 'bins', 'moss', 'grocer goods market provisions'],
  blacksmith: ['Blacksmith', 'Ironmongery rack', 'Bellows and coal forge', 'Smith’s spare tools', 'Forging hammer', 'rack', 'red', 'smithy forge iron coal metal'],
  weaponsmith: ['Weaponsmith', 'Blades for sale', 'Sword sharpening wheel', 'Matched duelling blades', 'Crossed swords', 'stand', 'blue', 'weapon forge armory sword blade'],
  armourer: ['Armourer', 'Helmets and shields', 'Helm shaping anvil', 'Shield and sallet', 'Silver helm', 'plinth', 'teal', 'armorer armor armour shield helmet smith'],
  jeweller: ['Jeweller', 'Velvet ring case', 'Lapidary’s bench', 'Gems and signet rings', 'Faceted sapphire', 'glass', 'violet', 'jeweler jewelry gem diamond goldsmith'],
  potions: ['Potion seller', 'Two rows of elixirs', 'Herbal brewing station', 'Satchel of tonics', 'Green elixir', 'shelf', 'blue', 'potion apothecary vial bottles medicine'],
  alchemy: ['Alchemist', 'Reagent ampoules', 'Coiled copper still', 'Three volatile reagents', 'Twin flasks', 'glass', 'teal', 'alchemy lab distill potion glass'],
  magic: ['Magic shop', 'Tower of scrying stones', 'Enchantment wheel', 'Loose spell focuses', 'Crystal shards', 'steps', 'violet', 'magic wizard arcane enchanting crystal'],
  scrolls: ['Scroll seller', 'Pigeonholes of spells', 'Vellum copying frame', 'Bound scroll order', 'Sealed scrolls', 'slots', 'red', 'scroll parchment scribe spell'],
  books: ['Bookseller', 'Bookseller’s tilted shelves', 'Screw book press', 'Newly bound books', 'Open folio', 'books', 'moss', 'books library bookshop binding'],
  bakery: ['Bakery', 'Baker’s bread bins', 'Kneading and proving table', 'Fresh crusty loaves', 'Twin loaves', 'bins', 'terra', 'baker bread pastry dough'],
  butcher: ['Butcher', 'Cuts on iron hooks', 'Meat block and hanging hook', 'Fresh cuts of meat', 'Marbled steak', 'hooks', 'red', 'butchery meat steak cleaver'],
  fishmonger: ['Fishmonger', 'Fresh catch on ice', 'Fish cleaning station', 'Catch from the quay', 'Silver fish', 'ice', 'teal', 'fish seafood sea food market'],
  florist: ['Florist', 'Tiered flower buckets', 'Bouquet tying table', 'Bouquets in paper', 'Garden roses', 'buckets', 'moss', 'flowers garden bouquet blooms'],
  tailor: ['Tailor', 'Dyed thread and fabric', 'Pattern cutting table', 'Skeins and spools', 'Needle and thread', 'bolts', 'blue', 'clothing fabric sewing pattern textile'],
  leatherworker: ['Leatherworker', 'Hides on stretching frames', 'Leather riveting bench', 'Tanned leather stack', 'Stretched hide', 'rack', 'walnut', 'tanner tannery leather hide belts'],
  furniture: ['Furniture maker', 'Fitted drawer samples', 'Saw and joinery bench', 'Carved panel samples', 'Inlaid cabinet', 'steps', 'teal', 'carpenter joiner wood chair cabinet'],
  pets: ['Pet shop', 'Treats and paw-print tags', 'Grooming table', 'Dog biscuits and tag', 'Golden paw', 'bins', 'blue', 'pet animal dog cat kennel grooming'],
  exotic: ['Exotic goods', 'Rare imports in glass', 'Amber specimen table', 'Curios from overseas', 'Plumes and amber', 'glass', 'violet', 'rare feather unusual goods exotic'],
  music: ['Music shop', 'Lutes on a rail', 'Instrument repair bench', 'Lute and tuning tools', 'Bard’s lute', 'stand', 'velvet', 'instrument bard luthier strings drum'],
  toys: ['Toymaker', 'Tops and painted blocks', 'Toy turner’s lathe', 'Spinning tops and blocks', 'Striped top', 'steps', 'red', 'toy children games toymaker lathe'],
  tobacco: ['Tobacconist', 'Pipes and cured leaves', 'Cigar rolling tray', 'Clay pipes and leaves', 'Bent pipe', 'slots', 'moss', 'pipe smoking cigar tobacco leaf'],
  antiques: ['Antiques', 'Collection of painted urns', 'Restorer’s pottery wheel', 'Glazed amphorae', 'Golden amphora', 'plinth', 'blue', 'vase antique urn pottery collector'],
  pawn: ['Pawnbroker', 'Unclaimed pledges', 'Assayer’s balance', 'Pawned trinkets', 'Three golden balls', 'glass', 'velvet', 'pawn loan money used treasure'],
  cartography: ['Map shop', 'Map and chart drawers', 'Chartmaker’s drafting table', 'Coastal survey folio', 'Island chart', 'shelf', 'teal', 'map cartographer atlas exploration compass'],
  hunting: ['Hunting lodge', 'Longbows and pelts', 'Fletching bench', 'Bow and bundled hide', 'Drawn bow', 'stand', 'moss', 'hunting hunter bow arrow fletcher'],
  fishing: ['Tackle shop', 'Hooks and fish lures', 'Fishing line winder', 'Braided line and tackle', 'Barbed hook', 'hooks', 'blue', 'fishing rod catch tackle bait'],
  outfitter: ['Outfitter', 'Expedition packs', 'Packing and fitting bench', 'Trail pack and bedroll', 'Traveller’s pack', 'rack', 'teal', 'outdoor explorer expedition backpack hiking'],
  smuggler: ['Smuggler', 'False-bottom contraband case', 'Secret compartment workbench', 'Concealed knife and vial', 'Masked broker', 'false', 'violet', 'smuggler black market fence hidden thief'],
  auction: ['Auction house', 'Fine lots on stands', 'Auctioneer’s desk and gavel', 'Lot of rare objects', 'Gavel', 'plinth', 'velvet', 'sale bid auctioneer gavel valuables'],
};

const plaques = [
  'M-63 -25H63V22L46 40H-46L-63 22Z',
  'M-57 -29Q0 -17 57 -29V19L42 34L0 48L-42 34L-57 19Z',
  'M-37 -29H37L64 -5L52 33L0 46L-52 33L-64 -5Z',
  'M-60 -27H60Q76 40 0 46Q-76 40 -60 -27Z',
  'M-49 -30L0 -25L49 -30L64 6L39 29L0 48L-39 29L-64 6Z',
  'M-58 -27L-37 -23L0 -33L37 -23L58 -27Q44 8 61 34Q31 22 0 46Q-31 22 -61 34Q-44 8 -58 -27Z',
  'M-47 -27H47Q67 -27 67 0Q67 27 47 27L36 42H-36L-47 27Q-67 27 -67 0Q-67 -27 -47 -27Z',
  'M-44 -29H44L63 -8V16L44 36H-44L-63 16V-8Z',
  'M-63 -26Q-51 -19 -33 -28L0 -23L33 -28Q51 -19 63 -26L60 23L37 40L0 34L-37 40L-60 23Z',
  'M-54 -26L-22 -25L0 -33L22 -25L54 -26L66 8L47 33H27L0 47L-27 33H-47L-66 8Z',
];
function sign(key, color, index) {
  const cut = plaques[index % plaques.length], trim = index % 3 === 1 ? 'iron' : 'brass';
  return mid(157, 125,
    rail(-68, -54, 136, 10, 'walnut') + sides(0, 0, stud(-64, -49, 5)) +
    G(0, 3, P(cut, 'bark', ink, 2.8)) + P(cut, trim) + G(0, 1, P(cut, color, ink, 1.8), 0, .91, .86) +
    G(0, 1, L(cut, honey, 1.1), 0, .855, .77) +
    sides(0, 0, E(-35, -36, 5.5, 13, 'none', ink, 6.5) + E(-35, -36, 5.5, 13, 'none', '#dfb466', 3.4) +
      (index % 2 ? stud(-43, 3, 3.2) : star(-43, 3, 5.2, 'gold', 4))) +
    symbol(key, 0, 5, 1.05));
}
function display(key, layout, color) {
  const row = (n, width, y, s, offset = 0) => repeat(n, i =>
    stock(key, i + offset, (i - (n - 1) / 2) * (width / n), y, s, i % 2 ? 3 : -3));
  const glass = L('M-80 27L-34 -28M-71 27L-25 -28M28 27L73 -28', '#fdfbf395', 2.7);
  const feet = sides(0, 0, rail(-85, -42, 13, 84));
  switch (layout) {
    case 'bins': return mid(230, 114, feet + slats(210, 78, 4) + repeat(3, i => G((i - 1) * 65, 0,
      panel(-32, -35, 64, 70, 'bark', 'pine') + stock(key, i, -7, -9, .74, -15) + stock(key, i + 2, 8, 10, .71, 18))));
    case 'rack': return mid(220, 112, feet + rail(-100, -32, 200, 17) + rail(-100, 19, 200, 16) +
      repeat(4, i => G((i - 1.5) * 46, 0, stock(key, i, 0, 0, .9) + stud(0, -26, 4.1))));
    case 'stand': return mid(226, 110, feet + panel(-97, -25, 194, 50, color) +
      row(6, 181, 0, 1.22) + rail(-98, 16, 196, 8, 'brass') +
      repeat(7, i => stud(i * 30 - 90, 20, 2.3)));
    case 'plinth': return mid(231, 110, panel(-107, -37, 214, 75, 'walnut', 'brass', 13) +
      repeat(3, i => G((i - 1) * 67, 0, poly(0, 0, i === 1 ? 44 : 34, 8, 'gold', 22.5) +
        poly(0, 0, i === 1 ? 38 : 30, 8, color, 22.5) + stock(key, i, 0, 0, i === 1 ? 1.21 : .9))));
    case 'glass': return worktop(211, 89, panel(-95, -35, 190, 70, color, 'brass', 7) +
      row(4, 172, 0, .83) + glass + nails(-98, -36, 196, 72, 3.4), 'walnut');
    case 'shelf': return worktop(212, 94, row(5, 178, -20, .66) + row(5, 178, 17, .67, 4) +
      rail(-95, -5, 190, 7) + rail(-95, 31, 190, 7), 'bark');
    case 'steps': return mid(224, 120, panel(-83, -51, 166, 60, color) + row(4, 146, -27, .73) +
      panel(-104, -5, 208, 58, 'walnut', 'brass') + row(5, 192, 22, .77, 3));
    case 'slots': return worktop(205, 91, row(5, 170, -2, .92) +
      repeat(4, i => rail(-55 + i * 34, -32, 8, 65, 'oak')), 'walnut');
    case 'books': return worktop(214, 97, repeat(2, j => G(0, (j - .5) * 39, repeat(14, i =>
      G(-86 + i * 13, 0, R(-6, -16, 12, 32, ['red', 'moss', 'leather', 'blue', 'teal'][(i + 2 * j) % 5], 1, ink, 1.4) +
        L('M-4 -11H4M-4 -8H4M-4 9H4', honey, 1.1) + stud(0, 0, 1.9), j ? 5 : -5)))) + rail(-97, -4, 194, 8), 'bark');
    case 'hooks': return mid(230, 110, feet + rail(-104, -39, 208, 16, 'iron') +
      repeat(4, i => G((i - 1.5) * 47, 0, bar('M0 -33V-5Q-4 6 -10 -3', 'steel', 3.8) + stud(0, -31, 3) +
        stock(key, i, 0, 11, .96, i % 2 ? 11 : -14))));
    case 'ice': return worktop(200, 83, repeat(10, i => poly(-75 + i % 5 * 36, i < 5 ? -13 : 14, 17, 7, 'glass', i * 17, glint, 1)) +
      repeat(5, i => stock(key, i, -70 + i * 35, -2, 1.01, 33)), 'steel');
    case 'buckets': return mid(232, 111, slats(205, 70, 5) + repeat(7, i => G(i * 29 - 87, i % 2 ? 19 : -17,
      C(0, 0, 25, 'iron') + C(0, 0, 21, 'bark') + stock(key, i, 0, 0, 1.1, i * 31))));
    case 'bolts': return worktop(207, 89, repeat(3, i => folded(-68 + i * 43, -1, 1.09, ['teal', 'red', 'linen'][i], 83)) +
      stock(key, 2, 54, -3, .92, 0) + stock(key, 3, 78, 5, .76, 11));
    case 'false': return mid(216, 112, panel(-98, -44, 196, 88, 'bark', 'oak') + row(4, 157, 0, .95) +
      G(37, 2, slats(102, 74, 5, 'pine') + nails(-44, -30, 88, 60, 2.3), -6) + rail(-95, 31, 190, 10));
  }
}
function wares(key, color) {
  switch (key) {
    case 'general': return mid(143, 111, basket(0, 0, 1.53) + stock(key, 0, -18, 1, 1.24) + stock(key, 2, 13, -7, 1.05, -36) + bottle(22, 16, 1.23));
    case 'music': return mid(134, 101, stock(key, 0, -16, 0, 1.59, 43) + G(30, 5, R(-3, -23, 6, 45, 'oak', 2) +
      bar('M-10 -25V-9Q0 3 10 -9V-25', 'steel', 4), 22));
    case 'cartography': return mid(142, 106, stock(key, 0, -6, -4, 1.72, -7) + roll(27, 21, 1.22, -13));
    case 'florist': return mid(134, 115, P('M-52 -16L-9 49L45 -14Z', 'paper') + stock(key, 1, -24, -12, .98) +
      stock(key, 2, 22, -20, 1.07) + stock(key, 0, 2, 2, .94) + R(-21, 27, 30, 8, 'red', 2));
    case 'fishing': return mid(140, 111, repeat(5, i => C(-13, 0, 38 - i * 5, 'none', '#61391e', 5.5) +
      C(-13, 0, 38 - i * 5, 'none', '#e3b46e', 3.4)) + stock(key, 1, 25, -2, 1.42, 22));
    case 'outfitter': return mid(142, 108, stock(key, 0, -11, 0, 1.63) + G(32, 4, R(-12, -32, 24, 64, 'moss', 7) +
      R(-14, -18, 28, 8, 'leather', 2) + R(-14, 11, 28, 8, 'leather', 2), 14));
    case 'jeweller': case 'pawn': case 'auction': return mid(152, 116, oval(68, 47, color) +
      stock(key, 0, -31, 6, .84, -8) + stock(key, 1, 2, -11, .92, 14) + stock(key, 3, 32, 10, .78));
    case 'fishmonger': case 'weaponsmith': case 'scrolls': return mid(140, 110, repeat(3, i => stock(key, i, -34 + 32 * i, 0, 1.41, 22)));
    case 'leatherworker': case 'books': case 'furniture': return mid(123, 108, stock(key, 0, -14, -7, 1.21, -20) + stock(key, 2, 14, 9, 1.19, 8));
    case 'blacksmith': case 'armourer': case 'hunting': case 'smuggler': return mid(140, 110,
      stock(key, 0, -17, -4, 1.34, -15) + stock(key, 1, 23, 4, 1.38, 21));
    default: return mid(142, 111, stock(key, 0, -31, 10, .98, -14) + stock(key, 1, 1, -19, 1.04, 5) + stock(key, 2, 31, 13, 1, 15));
  }
}
// A slightly offset top view lets the long stem, water level and coal tray
// all read separately. The hose runs behind the bottle and out to the seat.
function hookah() {
  const hose = 'M-6 2C28 -15 20 -46 41 -46C77 -46 62 47 26 48C12 48 7 39 15 34Q22 29 32 22';
  return mid(148, 143,
    L(hose, ink, 10.6) + L(hose, '#8a2839', 7) + L(hose, '#f4aa68', 1.6) +
    G(32, 22, P('M-6 6L-5 -14L-2 -24H2L5 -14L6 6Z', 'gold') +
      R(-6, -10, 12, 14, 'leather', 3) + L('M-3 -8H3M-3 -4H3M-3 0H3', honey, 1.5), 43) +
    G(-24, 0,
      E(0, 37, 31, 16, 'brass') + E(0, 34, 27, 14, 'teal') +
      P('M-11 -7C-12 8 -40 5 -34 31C-30 52 30 52 34 31C40 5 12 8 11 -7Z', 'glass', ink, 2.8) +
      P('M-32 19Q1 32 32 19Q39 44 0 45Q-37 44 -32 19Z', 'teal', ink, 1.6) +
      L('M-28 33Q0 50 28 33M-31 21Q0 34 31 21', honey, 2) +
      repeat(5, i => G((i - 2) * 11.6, 34 - Math.pow(i - 2, 2) * 1.31, poly(0, 0, 3.8, 4, 'gold', 0, ink, .8), (2 - i) * 6)) +
      L('M-27 21Q-24 13 -15 10M-27 26L-25 29', '#fffce7', 3) + C(12, 16, 2.8, 'pearl', 'none') +
      G(18, 3, R(-6, -13, 12, 24, 'gold', 3) + R(-8, -9, 16, 5, 'brass', 2), 60) +
      E(0, 4, 15, 6, 'gold') + R(-6, -27, 12, 31, 'brass', 4) + E(0, -9, 10, 6, 'gold') +
      E(0, -23, 27, 10, 'brass') + E(0, -26, 26, 8, 'gold') + E(0, -26, 19, 5, 'walnut') +
      P('M-16 -46L-9 -28Q0 -21 9 -28L16 -46Z', 'terra') + E(0, -46, 17, 8, 'gold') +
      E(0, -46, 14, 6, 'coal') + G(-7, -47, R(-4, -4, 8, 7, 'fire', 2, ink, 1.4), -12) +
      G(5, -46, R(-5, -4, 10, 8, 'fire', 2, ink, 1.4), 16)));
}
export const tradeArt = Object.entries(merchants).flatMap(([trade, data], index) => {
  const [shop, displayName, tool, bundle, emblem, layout, color, keywords] = data;
  const add = (role, title, w, h, draw) => ({
    id: 'trade-' + trade + '-' + role, trade, role, name: title,
    category: role === 'work' ? 'Trades & institutions' : role === 'sign' ? 'Shop signs' : 'Shops & markets',
    w, h, draw, layer: role === 'wares' ? 'detail' : 'prop',
    tags: [...new Set([trade, role, ...('shop store ' + shop + ' ' + keywords + ' ' + title).toLowerCase().split(/[^a-z]+/).filter(Boolean)])],
    ...(trade === 'blacksmith' && role === 'work' ? { light: 'forge' } : {}),
  });
  return [
    add('display', displayName, 2.8, 1.35, () => display(trade, layout, color)),
    add('work', tool, 2.6, 1.5, () => workstation(trade)),
    add('wares', bundle, 1.2, .95, () => wares(trade, color)),
    add('sign', emblem + ' shop sign', 1.5, 1.2, () => sign(trade, color, index)),
    ...(trade === 'tobacco' ? [add('hookah', 'Turquoise and brass hookah water pipe', 1.72, 1.65, hookah)] : []),
  ];
});
