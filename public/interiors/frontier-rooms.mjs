import { floor } from './model.mjs';
import { drawing } from './reaches-drawing.mjs';

// Draw in the building's own coordinates, then centre it on the shared town
// canvas. The three-square stoop gives returning travellers a real landing on
// both sides of the street door, even at the smallest houses.
function building(name, plan, w, h, entry, furnish, { loft, barn, mirror } = {}) {
  const ground = floor(name);
  const a = drawing(ground);
  const floors = [ground];
  const up = furnish(a);
  if (loft) {
    const upper = floor('Guest rooms');
    const down = loft(drawing(upper));
    up.toFloor = upper.id;
    down.toFloor = ground.id;
    floors.push(upper);
  }
  a.rect('boardwalk', entry, h + 1.65, 8, 3.3).name = 'Covered porch';
  for (const sign of [-1, 1]) a.put('post', entry + 3.7 * sign, h + 2.8);
  const door = barn ? a.put('build-barn-door', entry, h) : a.door(entry, h, 0, 2.2);
  if (furnish === saloon) door.arch = true;
  door.doorState = 'open';
  a.put('lantern', entry - 3.3, h + .7);
  a.put(barn ? 'rope-coil' : 'home-boots', entry + 3, h + 1, -8);
  for (const level of floors) for (const o of level.objects) {
    if (mirror) {
      o.x = w - o.x;
      o.angle = -o.angle;
      if (o.kind === 'prop') o.flip = true;
    }
    o.x += Math.floor((plan.width - w) / 2);
    o.y += Math.floor((plan.height - h - 3) / 2);
  }
  return { name, floors };
}

function seat(a, x, y, angle = 0, asset = 'chair') {
  a.put(asset, x, y, angle).interaction = { kind:'sit', approval:false };
}
function bed(a, x, y, asset = 'bed') {
  a.put(asset, x, y).interaction = { kind:'rest', approval:true };
}
function office(a, x, y, book = 'city-commerce-ledger') {
  a.put('desk', x, y);
  a.put(book, x + .42, y, 4, .9).onSurface = true;
  seat(a, x, y - 1.25);
}
function counter(a, x, y, goods) {
  a.put('city-commerce-counter', x, y);
  a.put('city-commerce-register', x - 1, y, 0, .87).onSurface = true;
  a.put(goods, x + .7, y, -8, .9).onSurface = true;
}
function booth(a, x, y, game) {
  a.put('round-rug', x, y, 0, 1.35);
  a.put(game ? 'home-poker' : 'table', x, y);
  if (!game) a.put('home-meal', x, y, 7).onSurface = true;
  for (const s of [-1, 1]) {
    seat(a, x + s * 2.15, y, s * 90);
    seat(a, x, y + s * 1.65, s > 0 ? 180 : 0);
  }
}

function saloon(a) {
  a.room('Public bar', 'oak', 11, 8, 22, 16);
  a.room('Back room', 'walnut', 25.5, 4, 7, 8);
  a.room('Chow house', 'brick', 25.5, 12, 7, 8);
  a.door(22, 5, 90);
  a.door(22, 12, 90);
  a.door(27, 8);
  for (const x of [4, 17, 25.5]) a.window(x, 16, 0, 2.6);
  for (const y of [5, 12]) a.window(0, y, 90, 2.5);
  a.window(29, 4, 90, 2);
  a.put('cask-rack', 2.2, 1.2);
  a.put('home-flagon-rack', 5.6, 1);
  a.put('west-longhorn', 8.6, 1, 0, 1.4);
  a.put('home-bottle-crate', 10.8, 1.1);
  for (const x of [3.8, 8.3]) a.put('west-whiskey-bar', x, 4);
  for (let i = 0; i < 6; i++) seat(a, 2.4 + i * 1.47, 5.35, 180, 'stool');
  a.put('home-spilt-ale', 4.5, 6.4, 12);
  a.put('home-cabaret', 16.8, 2.3, 0, 1.35);
  a.put('home-piano', 15.6, 1.6).onSurface = true;
  a.put('fiddle', 18.6, 2.4, -30).onSurface = true;
  a.put('stool', 15.6, 3);
  for (const x of [13.5, 20.1]) a.put('candelabra', x, 4.5);
  a.put('home-salon-booth', 20.1, 7.6, 90);
  a.put('home-dartboard', 1, 7.6);
  booth(a, 5.3, 10.9, true);
  booth(a, 16.6, 11.6, false);
  a.put('home-potbelly', 1.25, 14.6);
  a.put('west-hat', 7.3, 11, 8, .8).onSurface = true;
  a.put('runner', 11, 12.5);
  a.put('west-swing-doors', 11, 15.35, 0, 1.15);
  a.put('lantern', 1, 3);
  a.put('lantern', 20.8, 14.9);
  a.put('rug', 25.5, 4.3);
  office(a, 25.2, 3);
  a.put('strongbox', 27.8, 1.1);
  a.put('home-bar-mugs', 23.2, 1.25);
  a.put('armchair', 25, 6.6, 165);
  a.put('home-range', 23.6, 9.2);
  a.put('home-open-pantry', 25.6, 15, 180);
  a.put('sink', 28, 12.2, 90);
  a.put('table', 25.3, 11.8);
  a.put('home-stew', 25.5, 11.8).onSurface = true;
  a.put('lantern', 28.1, 9.5);
  a.put('home-hat-hook', 12.2, .8);
}

function hotel(a) {
  a.room('Hotel lobby', 'herringbone', 9.5, 8, 19, 16);
  a.room('Breakfast kitchen', 'brick', 24, 3.5, 10, 7);
  a.room('Dining room', 'oak', 24, 11.5, 10, 9);
  a.door(19, 12, 90, 2.4);
  a.door(24, 7);
  for (const x of [4, 15, 24]) a.window(x, 16, 0, 3);
  for (const y of [5, 11]) a.window(0, y, 90, 2.5);
  a.put('home-concierge', 5.5, 5, 0, 1.45);
  a.put('city-commerce-ledger', 6.7, 5).onSurface = true;
  a.put('home-key-rack', 5.5, 1, 0, 1.4);
  a.put('luggage', 1.3, 3.3, 90);
  a.put('home-clock', 8, 1.2);
  a.put('lantern', 1, 6);
  a.put('home-bookcase', 16.7, 1);
  a.put('home-potted-palm', 14.7, 3.2);
  a.put('rug', 5, 11, 0, 1.9);
  a.put('home-sofa-comfortable', 2, 11, -90);
  a.put('tea-table', 5, 11);
  a.put('home-coffee', 5, 11).onSurface = true;
  for (const s of [-1, 1]) seat(a, 6, 11 + 2 * s, s > 0 ? 160 : 20, 'armchair');
  a.put('runner', 10.5, 10, 0, 1.65);
  a.put('fireplace', 18, 7, 90, 1.4);
  a.put('hide', 15.7, 7);
  a.put('home-piano', 15.3, 14.8, 180);
  a.put('stool', 15.3, 13.4);
  a.put('lantern', 17.9, 14.8);
  a.put('home-range', 20.7, 1.5);
  a.put('home-open-pantry', 24, 1.1);
  a.put('sink', 27.5, 1.3);
  a.put('table', 24.7, 4.1);
  a.put('home-breakfast', 24.6, 4.1).onSurface = true;
  a.put('lantern', 20, 6);
  booth(a, 24, 11.8, false);
  a.put('home-counter-working', 27.9, 9, 90);
  a.put('lantern', 27.8, 14.9);
  return a.put('stairs', 12.3, 2);
}

function guestRooms(a) {
  a.room('Upstairs landing', 'walnut', 14.5, 3, 29, 6);
  const down = a.put('stairs', 12.3, 2);
  a.put('home-key-rack', 9.4, .8);
  a.put('home-concierge', 5, 3);
  a.put('lantern', 1, 1);
  a.put('home-potted-palm', 1.1, 4.8);
  a.put('sofa', 20, 1);
  a.put('home-clock', 27.7, 1);
  a.put('lantern', 27.9, 4.8);
  for (const [i, x] of [5, 15, 24.5].entries()) {
    const w = i === 2 ? 9 : 10;
    a.room('Room ' + (i + 1), i === 1 ? 'herringbone' : 'ash', x, 11, w, 10);
    a.door(x, 6);
    a.window(x, 16, 0, 2.4);
    bed(a, x - 2.5, 13.95, i === 1 ? 'home-bed-wealthy' : 'home-bed-comfortable');
    a.put('nightstand', x - .5, 14.9);
    a.put('home-wardrobe-working', x + 2.7, 7);
    a.put('washbasin', x + 3, 14.8);
    a.put('luggage', x - 2.8, 7.2);
    a.put('rug', x, 11);
    a.put('lantern', x + 3.7, 10.4);
  }
  return down;
}

function law(a) {
  a.room('Sheriff’s office', 'driftplank', 7, 7, 14, 14);
  a.room('Booking desk', 'stone', 19, 11, 10, 6);
  a.door(14, 11, 90);
  for (const x of [16.5, 21.5]) {
    a.room('Holding cell', 'granite', x, 4, 5, 8);
    a.put('build-cell-gate', x, 8).doorState = 'locked';
    a.put('build-prison-window', x, 0);
    for (const s of [-1, 1]) a.put('prison-bars', x + s * 1.67, 8, 0, .55);
    a.put('cot', x - 1.4, 2.2);
    a.put('bucket', x + 1.6, 1.1);
    a.put('chain', x + 1.5, 5.9);
  }
  a.window(0, 8, 90, 3);
  a.window(11, 14, 0, 2.4);
  a.put('rug', 6.5, 5, 0, 1.65);
  office(a, 6.5, 4, 'field-orders');
  a.put('west-rifle-rack', 2.4, 1.3, 0, 1.3);
  a.put('home-key-rack', 6.6, .9);
  a.put('bookcase', 11.8, 1);
  a.put('west-wanted', 1.3, 5, -90);
  a.put('home-potbelly', 12.7, 6.8);
  a.put('lantern', 10.1, 2);
  a.put('bench', 1.1, 11, 90);
  a.put('strongbox', 12.5, 12.7);
  for (const x of [5, 8]) seat(a, x, 6.8, 180);
  a.put('lantern', 1.3, 13);
  a.put('lantern', 19, 8.9);
  a.put('bench', 16.7, 13.25, 180);
  a.put('desk', 22.9, 11.3, 90);
  a.put('west-hat', 22.9, 11.4, 15, .9).onSurface = true;
}

function civic(a, role) {
  const court = role === 'court', bank = role === 'bank', rail = role === 'station';
  a.room(court ? 'Courtroom' : bank ? 'Banking hall' : rail ? 'Waiting room' : 'Postal hall',
    bank ? 'blackoctagon' : 'herringbone', 8, 7, 16, 14);
  a.room(bank ? 'Vault' : court ? 'Chambers' : rail ? 'Dispatch office' : 'Sorting room',
    bank ? 'ironmesh' : 'oak', 20, 4, 8, 8);
  a.room(bank ? 'Cashier' : court ? 'Deed records' : rail ? 'Baggage room' : 'Telegraph office',
    'ash', 20, 11, 8, 6);
  a.door(16, 4, 90).doorState = bank ? 'locked' : 'closed';
  a.door(16, 11, 90);
  a.window(0, 6, 90, 2.5);
  for (const x of [3.3, 12.6, 20]) a.window(x, 14, 0, 2.2);
  a.put('runner', 8, 10, 0, 1.4);
  if (court) {
    a.put('city-financial-judge', 8, 1.9);
    a.put('city-financial-witness', 4, 3);
    a.put('city-financial-jury', 14.45, 4, 90);
    for (const x of [4, 12]) a.put('desk', x, 6.1);
  } else {
    for (const x of [5, 8.5]) counter(a, x, 4.8, bank ? 'coins' : 'letters');
    a.put(bank ? 'city-financial-scales' : rail ? 'transit-station-time' : 'city-commerce-directory', 8, 1.3);
    a.put(bank ? 'city-financial-coffer' : 'city-commerce-parcel', 2.2, 1.5);
    a.put('home-bookcase', 13.5, 1);
    a.put(rail ? 'luggage' : 'bench', 1.3, 7.8, 90);
  }
  for (const x of [4.1, 11.9]) for (const y of [9, 11.35]) seat(a, x, y, 180, 'bench');
  a.put('home-potbelly', 14.7, 12.6);
  for (const [x, y] of [[1, 12.8], [14.9, 2.5], [17.1, 1.1], [17, 12]]) a.put('lantern', x, y);
  if (bank) {
    a.put('city-financial-vault', 20, 2.1, 0, 1.5);
    for (const x of [17.6, 20, 22.4]) a.put('city-financial-coffer', x, 6.7);
  } else {
    office(a, 19.8, 4);
    a.put(rail || role === 'post' ? 'west-telegraph' : 'city-financial-ballot', 22.8, 1.7);
    a.put('bookcase', 21, 7, 180);
  }
  if (rail) {
    for (const x of [18.5, 20.5, 22.5]) a.put('transit-cargo', x, 9.3);
    a.put('field-handcart', 22.3, 12.25, 90);
    a.put('luggage', 18.3, 13);
  } else {
    office(a, 20, 11.1, court ? 'letters' : 'book');
    a.put('bookshelf', 23, 11.5, 90);
    a.put('chest', 17.5, 13.1);
  }
}

function stable(a, specialty) {
  a.room('Livery aisle', 'driftplank', 11, 8, 22, 16);
  a.room('Tack room', 'oak', 25, 4, 6, 8);
  a.room('Feed store', 'ash', 25, 12, 6, 8);
  for (const y of [4, 12]) {
    a.door(22, y, 90);
    a.window(28, y, 90);
  }
  for (const s of [-1, 1]) {
    const x = 11 + 6.6 * s;
    for (const y of [5.4, 10.6]) a.put('field-rail-fence', x, y, 0, 2.3).blocksMove = true;
    for (const [i, y] of [2.7, 8, 13.3].entries()) {
      a.put('trough', x + 3.15 * s, y, 90);
      a.put('field-hay-pile', x + s, y + .95, i * 17, .85);
      if (i !== 1 || specialty === 'horses') a.put('west-saddle-horse', x - 1.1 * s, y, -s * 86, 1.18);
      else a.put('bucket', x - 1.1 * s, y + .8);
    }
    a.put('lantern', 11 + 2.5 * s, 9);
  }
  a.put('west-longhorn', 11, 1.5, 0, 1.65);
  a.put('field-hoofprints', 10.8, 10.7, -78);
  a.put('west-hitching-rail', 25, 1.35, 0, 1.3);
  a.put('rope-coil', 26.6, 3.5);
  a.put('trade-leatherworker-work', 25.5, 6.55);
  a.put('lantern', 23, 6.5);
  for (const y of [9.4, 14.7]) {
    a.put('field-hay-bale', 23.6, y, 0, 1.4);
    a.put('field-grain-sacks', 26.5, y);
  }
  a.put('field-pitchfork', 26.7, 12);
  a.put('lantern', 23, 10.6);
}

function stockExchange(a) {
  a.room('Stock auction', 'oak', 10, 8, 20, 16);
  a.room('Brand registrar', 'ash', 24, 4, 8, 8);
  a.room('Sorting pen', 'dirt', 24, 12, 8, 8);
  a.door(20, 5, 90);
  a.put('build-barn-door', 20, 12, 90);
  a.window(28, 4, 90);
  a.window(0, 8, 90, 4);
  a.put('west-longhorn', 10, 1.3, 0, 1.7);
  a.put('city-commerce-podium', 10, 3.4, 0, 1.3);
  a.put('west-corral', 10, 8.3, 0, 1.45);
  a.put('field-hay-pile', 7.3, 7.3);
  a.put('trough', 12.5, 7.3);
  for (const s of [-1, 1]) {
    for (const y of [4,8,12]) seat(a, 10 + 7.7 * s, y, s * 90, 'bench');
    a.put('lantern', 10 + 6 * s, 2);
    a.put('lantern', 10 + 6 * s, 14);
  }
  office(a, 24, 3.6);
  a.put('trade-leatherworker-work', 25.7, 6.8);
  a.put('strongbox', 21.3, 1);
  a.put('field-hay-bale', 25, 10, 0, 1.4);
  a.put('trough', 27, 13, 90);
  a.put('rope-coil', 23, 14.7);
  a.put('lantern', 21.2, 9.3);
}

function chapel(a) {
  a.room('Nave', 'ash', 7, 9, 14, 18);
  a.room('Vestry', 'oak', 17, 3, 6, 6);
  a.door(14, 4, 90);
  a.window(20, 3, 90);
  a.put('city-religion-altar', 7, 1.8);
  a.put('city-religion-lectern', 4.4, 4);
  a.put('organ', 11.7, 2);
  a.put('runner', 7, 10.7, 0, 2);
  for (const s of [-1, 1]) {
    for (const y of [7, 10, 15]) a.window(7 + s * 7, y, 90, 1.8);
    a.put('candelabra', 7 + s * 2.8, 1.5);
    for (const y of [6.8, 9, 11.2, 13.4]) seat(a, 7 + s * 3.65, y, 180, 'city-religion-pew');
    a.put('lantern', 7 + 6.25 * s, 11);
  }
  a.put('city-religion-font', 11.5, 16.3);
  a.put('city-religion-roses', 2.5, 16.6);
  a.put('home-wardrobe-working', 15.6, 1);
  a.put('desk', 18.8, 3.7, 90);
  a.put('book', 18.8, 4, 25).onSurface = true;
}

function dwelling(a, style) {
  a.room('Kitchen and parlour', style, 5, 6, 10, 12);
  a.room('Bedroom', 'ash', 13.5, 4, 7, 8);
  a.room('Washhouse', 'brick', 13.5, 10, 7, 4);
  a.door(10, 4, 90);
  a.door(10, 10, 90);
  a.window(0, 7, 90, 2);
  a.window(7, 0, 0, 2);
  a.window(17, 4, 90);
  a.put('home-range', 1.4, 1.2);
  a.put('home-counter-working', 4, 1);
  a.put('bread', 4, 1, 4).onSurface = true;
  a.put('home-pump', 8.7, 1.2);
  a.put('home-table-working', 5.1, 5.5);
  a.put('home-coffee', 5, 5.5).onSurface = true;
  seat(a, 3.25, 5.5, -90);
  seat(a, 6.95, 5.5, 90);
  a.put('home-rocker', 1.5, 9.6, -32);
  a.put('lantern', 1.1, 4);
  a.put('home-patch-rug', 5, 9);
  a.put(style === 'oak' ? 'home-sewing-box' : 'home-wood-box', 8.7, 11);
  bed(a, 15.5, 2.1, 'home-bed-working');
  a.put('nightstand', 13.9, 1.1);
  a.put('sheepskin', 13.8, 4.5, 80);
  a.put('dresser', 12, 7);
  a.put('chest', 15.7, 7);
  a.put('home-bath-working', 15.65, 10);
  a.put('washbasin', 12.5, 9);
  a.put('lantern', 13, 11.35);
}

// Stock and workstations describe the trade even when its sign is renamed.
const shops = {
  store: ['General merchandise', 'trade-general-display','trade-outfitter-display','cloth','trade-general-wares','field-grain-sacks','crate'],
  guns: ['Gunsmith', 'west-rifle-rack','trade-hunting-display','transit-weapons-bench','west-hat','transit-ammo','west-rifle-rack'],
  harness: ['Saddlery', 'trade-leatherworker-display','west-hitching-rail','leather','rope','home-boots','west-hat'],
  doctor: ['Surgery', 'home-open-pantry','home-spice-shelf','sickbed','herbs','field-medical','washbasin'],
  bakery: ['Bakehouse', 'home-bread-rack','home-pastry-case','home-dough-trough','bread','home-stone-oven','field-grain-sacks'],
  textiles: ['Dry goods', 'trade-tailor-display','cloth','loom','home-sewing-box','cloth','trade-tailor-work'],
  trade: ['Freight office', 'trade-general-display','trade-outfitter-display','transit-cargo','letters','city-commerce-bales','transit-iron-box'],
  fish: ['Fish market', 'trade-fishmonger-display','city-harbour-net','trade-fishmonger-work','fish','city-harbour-catch','barrel'],
  orchard: ['Fruit market', 'produce','home-apple-basket','transit-press','fruit','cask-rack','home-apple-basket'],
  grain: ['Feed and seed', 'field-grain-sacks','trade-general-display','scales','bread','field-grain-sacks','field-handcart'],
  salt: ['Salt merchant', 'trade-general-display','trade-fishing-display','scales','sack','wild-badlands-salt','barrel'],
};

function shop(a, key) {
  const [name, left, right, feature, goods, stock, supply] = shops[key];
  a.room(name, key === 'doctor' ? 'tile' : 'oak', 7, 6, 14, 12);
  a.room(key === 'doctor' ? 'Dispensary' : 'Stockroom', 'brick', 17, 6, 6, 12);
  a.door(14, 5.5, 90);
  for (const x of [3, 11, 17]) a.window(x, 12, 0, 2);
  a.window(0, 6, 90, 2);
  a.put(left, 2.1, 1.15);
  a.put(right, 5.8, 1.1);
  a.put('home-bookcase', 11.6, 1);
  a.put('lantern', 9, 1);
  counter(a, 4.7, 4.6, goods);
  a.put('stool', 4.5, 3.1);
  a.put(feature, 11.2, 6, 0, 1.1);
  a.put('bench', 1.1, 8.6, 90);
  a.put('home-potbelly', 12.7, 10.7);
  a.put('lantern', 1, 10.7);
  a.put('runner', 7, 8.5);
  a.put(stock, 17, 2);
  a.put(supply, 17.5, 7.35);
  a.put('workbench', 17.4, 10.65);
  a.put('lantern', 15, 9.5);
  a.put(key === 'doctor' ? 'home-mortar' : 'home-missive', 18, 10.5, 8).onSurface = true;
}

const works = {
  forge: ['Farrier’s forge', 'forge', 'bellows', 'anvil', 'west-hitching-rail', 'grindstone'],
  silver: ['Silver assay', 'forge', 'transit-mould', 'city-financial-scales', 'transit-ore', 'wild-badlands-ore'],
  gold: ['Gold assay', 'transit-crucible', 'west-gold-pan', 'scales', 'transit-ore', 'strongbox'],
  logging: ['Saw floor', 'transit-saw', 'sawhorse', 'field-axe', 'city-industrial-timber', 'woodpile'],
  coal: ['Coal shed', 'transit-fuel', 'city-industrial-coal', 'scales', 'field-pickaxe', 'transit-ore'],
  copper: ['Smelting floor', 'forge', 'transit-crucible', 'transit-mould', 'transit-ore', 'anvil'],
  oil: ['Pump house', 'transit-pump', 'transit-tank-vessel', 'transit-valve-wheel', 'field-oil', 'barrel'],
  stone: ['Stone yard', 'wild-mountain-shale', 'field-pickaxe', 'grindstone', 'field-stone-debris', 'field-hammer'],
  ferry: ['Boat shed', 'transit-canoe', 'transit-net', 'sawhorse', 'city-harbour-ropes', 'transit-cargo'],
};

function workshop(a, key) {
  const [name, machine, tools, task, stock, spare] = works[key];
  a.room(name, key === 'ferry' ? 'teakdeck' : 'stone', 9, 7, 18, 14);
  a.room('Accounts', 'walnut', 21.5, 3.5, 7, 7);
  a.room('Deliveries', 'driftplank', 21.5, 10.5, 7, 7);
  for (const y of [4, 10]) {
    a.door(18, y, 90);
    a.window(0, y, 90, 2.3);
    a.window(25, y, 90);
  }
  a.put(machine, 4, 2.8, 0, 1.3);
  a.put(tools, 11, 2.8);
  a.put('workbench', 16.7, 2, 90);
  a.put(task, 6.4, 7.1, -12, 1.2);
  a.put('trough', 1.25, 7, 90);
  a.put(spare, 14.6, 8.1);
  a.put(stock, 3.5, 11.8);
  a.put('field-handcart', 15.8, 12, -24);
  a.put('city-industrial-toolbox', 16, 5.6);
  for (const [x, y] of [[7.5, 1], [1, 13], [14, 12], [24, 8]]) a.put('lantern', x, y);
  office(a, 21.5, 3.3);
  a.put('strongbox', 23.7, 1);
  a.put('bookcase', 22, 6.25);
  a.put('crate', 19.3, 8.2);
  a.put(stock, 21.7, 11);
  a.put('rope-coil', 23.8, 12.6);
}

export function frontierRooms(plan, name, role, random) {
  const rooms = (...args) => building(name, plan, ...args);
  switch (role) {
    case 'hotel': return rooms(29, 16, 10.5, hotel, { loft:guestRooms });
    case 'saloon': return rooms(29, 16, 11, saloon);
    case 'law': return rooms(24, 14, 6.5, law);
    case 'station':
    case 'bank':
    case 'court':
    case 'post': return rooms(24, 14, 8, a => civic(a, role));
    case 'chapel': return rooms(20, 18, 7, chapel);
    case 'house': return rooms(17, 12, 5, a => dwelling(a, random() < .5 ? 'oak' : 'driftplank'), { mirror:random() < .5 });
    case 'livery':
    case 'horses': return rooms(28, 16, 11, a => stable(a, role), { barn:true });
    case 'cattle': return rooms(28, 16, 10, stockExchange, { barn:true });
    default:
      if (Object.hasOwn(works, role)) return rooms(25, 14, 9, a => workshop(a, role), { barn:true });
      return rooms(20, 12, 7, a => shop(a, role), { mirror:random() < .5 });
  }
}
