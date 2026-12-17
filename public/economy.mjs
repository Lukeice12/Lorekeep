import { id } from './shared.mjs';
import { knownToParty, partyAt, reached, fogFor } from './exploration.mjs';
import { barriers, clearRay } from './interiors/explore.mjs';
import { activeObjects, isBroken } from './interiors/construction.mjs';
import { projectInterior } from './interiors/schema.mjs';
import { validScene } from './table-share.mjs';

// All balances, quotes and fees are whole copper pieces. A purse is separate
// from a character sheet, so replacing a Beyond snapshot cannot reset it.
export const MAX_COPPER = 999_999_999_999;
export const MAX_QUANTITY = 9999;
export const MAX_PRICE = 99_999_999;
export const denominations = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };
export const categories = ['Gear', 'Consumable', 'Material', 'Treasure', 'Magic', 'Quest', 'Service'];
export const rarities = ['Common', 'Uncommon', 'Rare', 'Very rare', 'Legendary', 'Artifact'];
export const packId = (characterId) => 'hero:' + characterId;
export function coins(cp) {
  const parts = [];
  for (const key of ['gp', 'sp', 'cp']) {
    const n = Math.floor(cp / denominations[key]);
    if (n) parts.push(n.toLocaleString('en-US') + ' ' + key);
    cp %= denominations[key];
  }
  return parts.join(' ') || '0 cp';
}
export function inCopper(values) {
  let total = 0;
  for (const [k, rate] of Object.entries(denominations)) {
    const n = Number(values[k] || 0);
    require(uint(n, MAX_COPPER), 'Enter whole, non-negative amounts.');
    total += n * rate;
  }
  require(uint(total, MAX_COPPER), 'That sum is too large.');
  return total;
}

const blank = () => ({ accounts: [], catalog: [], requests: [], ledger: [] });
const object = (v) => v && typeof v === 'object' && !Array.isArray(v);
const uint = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const text = (s, max) => typeof s === 'string' && s.length <= max;
const title = (s) => text(s, 300) && s.trim();
const key = (s) => typeof s === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,132}$/.test(s);
const kinds = ['party', 'pack', 'merchant', 'chest'];
const actions = ['buy', 'sell', 'take', 'give', 'deposit', 'withdraw', 'use', 'identify'];
const cash = (type) => type === 'deposit' || type === 'withdraw';
const unitLimit = MAX_PRICE * 5;
const quantityOK = (n, type) => n > 0 && uint(n, cash(type) ? MAX_COPPER : MAX_QUANTITY);
function require(ok, message) {
  if (!ok) throw Error(message);
}
function rows(list, max, each) {
  require(Array.isArray(list) && list.length <= max, 'Invalid treasury list or too many records.');
  const seen = new Set();
  for (const row of list) {
    require(object(row) && key(row.id) && !seen.has(row.id), 'Invalid or duplicate treasury ID.');
    seen.add(row.id);
    each(row);
  }
}
function validateItem(item, merchant = false) {
  require(
    title(item.name) && text(item.description, 4000) && text(item.secret, 4000) &&
      text(item.alias, 300) && (!item.alias || item.alias.trim()) &&
      categories.includes(item.category) && rarities.includes(item.rarity) &&
      uint(item.quantity, MAX_QUANTITY) && (merchant || item.quantity > 0) &&
      uint(item.restock, MAX_QUANTITY) && uint(item.price, MAX_PRICE) &&
      Number.isFinite(item.weight) && item.weight >= 0 && item.weight <= 99999,
    'Invalid item. Check the name, quantity, price, weight and descriptions.',
  );
  require(
    text(item.material, 300) && quantityOK(item.required) && uint(item.fee, MAX_PRICE),
    'Invalid crafting recipe.',
  );
}
function validIntent(r) {
  return actions.includes(r.type) && key(r.characterId) && key(r.accountId) &&
    (cash(r.type) ? r.itemId === '' : key(r.itemId)) &&
    quantityOK(r.quantity, r.type) && uint(r.unit, unitLimit);
}
export function validateEconomy(c) {
  const book = c.economy;
  if (book === undefined) return;
  require(object(book), 'Invalid treasury.');
  rows(book.accounts, 4000, (a) => {
    require(
      kinds.includes(a.kind) && title(a.name) && uint(a.balance, MAX_COPPER) &&
        (a.kind === 'party') === (a.id === 'party') &&
        (a.kind === 'pack') === a.id.startsWith('hero:') &&
        (a.kind !== 'pack' || (key(a.characterId) && a.id === packId(a.characterId))),
      'Invalid purse or treasury balance.',
    );
    if (a.kind === 'merchant' || a.kind === 'chest') {
      require(
        typeof a.open === 'boolean' && uint(a.markup, 500) && uint(a.buyback, 100) &&
          text(a.notes, 4000) && ['locationId', 'planId', 'floorId', 'propId', 'npcId']
            .every((k) => a[k] === '' || key(a[k])),
        'Invalid shop or loot container.',
      );
    }
    rows(a.items, 2000, (item) => validateItem(item, a.kind === 'merchant'));
  });
  rows(book.catalog, 2000, (item) => validateItem(item));
  rows(book.requests, 500, (r) => {
    require(
      validIntent(r) && (r.scene === undefined || validScene(r.scene)) &&
        text(r.label, 1300) && text(r.itemName, 300) && title(r.accountName) &&
        ['Pending', 'Approved', 'Declined', 'Cancelled'].includes(r.status) &&
        uint(r.at, 8_640_000_000_000_000),
      'Invalid market request.',
    );
  });
  rows(book.ledger, 500, (r) => {
    require(text(r.label, 2000) && uint(r.at, 8_640_000_000_000_000), 'Invalid ledger entry.');
  });
}

// Work on a private copy and publish only a complete, validated transaction.
// The store's campaign revision protects this update against concurrent edits.
export function editEconomy(c, change) {
  const next = { ...c, economy: structuredClone(c.economy || blank()) };
  const result = change(next);
  validateEconomy(next);
  c.economy = next.economy;
  return result;
}
// Guest activity only edits the request queue. Preserve independent requests
// that arrive while a DM is working, but never combine two balance edits or
// silently choose between approval and cancellation of the same request.
export function mergeEconomy(before = blank(), local, remote) {
  require(local && remote, 'The treasury was removed elsewhere.');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const changed = (book) => ['accounts', 'ledger', 'catalog'].some((k) => !same(book[k], before[k]));
  const ours = changed(local);
  require(!ours || !changed(remote), 'Two transactions changed the treasury.');
  const index = (book) => new Map(book.requests.map((r) => [r.id, r]));
  const base = index(before), left = index(local), right = index(remote);
  const requests = [];
  for (const key of new Set([...left.keys(), ...right.keys()])) {
    const a = base.get(key), b = left.get(key), c = right.get(key);
    require(same(a, b) || same(a, c) || same(b, c), 'A request changed during review.');
    const row = same(a, b) ? c : b;
    if (row) requests.push(row);
  }
  requests.sort((a, b) => b.at - a.at);
  while (requests.length > 500) {
    const i = requests.findLastIndex((r) => r.status !== 'Pending');
    require(i >= 0, 'Too many requests are awaiting review.');
    requests.splice(i, 1);
  }
  const economy = { ...(ours ? local : remote), requests };
  validateEconomy({ economy });
  return economy;
}
export function logEntry(c, label) {
  const rows = c.economy.ledger;
  rows.unshift({ id: id(), at: Date.now(), label });
  if (rows.length > 500) rows.length = 500;
}
const character = (c, cid) => c.entries.find((e) => e.type === 'character' && e.id === cid);

// Virtual accounts keep a fresh campaign read-only until its first transaction.
// An orphaned pack stays recoverable by the DM if its character is deleted.
export function accounts(c) {
  const saved = new Map((c.economy?.accounts || []).map((a) => [a.id, a]));
  const take = (key, kind, name, extra = {}) => {
    const a = saved.get(key);
    saved.delete(key);
    return a ? { ...a, name } : { id: key, name, kind, ...extra, balance: 0, items: [] };
  };
  const list = [take('party', 'party', 'Party treasury')];
  for (const e of c.entries) {
    if (e.type === 'character') list.push(take(packId(e.id), 'pack', e.name, { characterId: e.id }));
  }
  for (const a of saved.values()) list.push(a.kind === 'pack' ? { ...a, archived: true } : a);
  return list;
}
export function account(c, key) {
  const saved = c.economy.accounts.find((a) => a.id === key);
  if (saved) {
    if (saved.kind === 'pack') saved.name = character(c, saved.characterId)?.name || saved.name;
    return saved;
  }
  const a = accounts(c).find((a) => a.id === key);
  require(a, 'This inventory no longer exists.');
  c.economy.accounts.push(a);
  return a;
}
export function makeAccount(kind, name, fields = {}) {
  return {
    id: id(), kind, name, balance: 0, items: [], open: false, markup: 100, buyback: 50,
    locationId: '', planId: '', floorId: '', propId: '', npcId: '', notes: '', ...fields,
  };
}
export function makeItem(name, price = 0, quantity = 1, category = 'Gear', weight = 0, fields = {}) {
  return {
    id: id(), name, category, price, weight, quantity, restock: quantity,
    description: '', alias: '', secret: '', rarity: 'Common',
    material: '', required: 1, fee: 0, ...fields,
  };
}
export const itemLabel = (item) => item.alias || item.name;
export const quote = (merchant, item, selling = false) =>
  Math.floor(item.price * (selling ? merchant.buyback : merchant.markup) / 100);
const traits = ['name', 'category', 'price', 'weight', 'description', 'alias', 'secret',
  'rarity', 'material', 'required', 'fee'];
export function addItem(a, item, quantity = item.quantity) {
  require(quantityOK(quantity), 'Enter a whole quantity from 1 to 9,999.');
  const stack = a.items.find((row) =>
    row.quantity + quantity <= MAX_QUANTITY && traits.every((k) => row[k] === item[k]));
  if (stack) {
    stack.quantity += quantity;
    return stack;
  }
  // Keep the ID of an item private to its current owner.
  const copy = { ...item, id: id(), quantity, restock: a.kind === 'merchant' ? 0 : quantity };
  a.items.push(copy);
  return copy;
}
export function removeItem(a, item, n) {
  require(quantityOK(n) && item && item.quantity >= n, 'There are not enough items left.');
  item.quantity -= n;
  if (!item.quantity && a.kind !== 'merchant') a.items.splice(a.items.indexOf(item), 1);
}
export function moveCoins(source, target, amount) {
  require(source !== target && uint(amount, MAX_COPPER) && amount > 0, 'Choose a destination and positive amount.');
  if (source) {
    require(source.balance >= amount, 'There are not enough coins.');
    source.balance -= amount;
  }
  if (target) {
    require(target.balance + amount <= MAX_COPPER, 'This purse cannot hold that many coins.');
    target.balance += amount;
  }
}
export function splitCoins(c, from, recipients, amount) {
  const source = account(c, from);
  require(recipients.length && new Set(recipients).size === recipients.length && uint(amount, source.balance),
    'Choose recipients and a sum available in this purse.');
  const share = Math.floor(amount / recipients.length);
  require(share, 'Allow at least one copper piece for each recipient.');
  const names = recipients.map((key) => {
    const target = account(c, key);
    require(target.kind === 'pack' && character(c, target.characterId), 'Choose active party members.');
    moveCoins(source, target, share);
    return target.name;
  });
  logEntry(c, source.name + ' paid ' + coins(share) + ' each to ' + names.join(', ').slice(0, 1300) +
    '. Remainder left in purse · ' + coins(amount % names.length));
  return share;
}
export function moveItem(source, target, item, quantity, unit = 0) {
  require(source !== target && uint(unit, unitLimit), 'Choose a different inventory and a valid price.');
  removeItem(source, item, quantity);
  if (unit) moveCoins(target, source, unit * quantity);
  addItem(target, item, quantity);
}
export function craft(c, ownerId, recipeId, batches) {
  const a = account(c, ownerId);
  const recipe = c.economy.catalog.find((i) => i.id === recipeId);
  require(recipe?.material && quantityOK(batches) && quantityOK(recipe.quantity * batches),
    'Choose a recipe and a valid batch size.');
  const ingredients = a.items.filter((i) =>
    !i.alias && i.name.trim().toLowerCase() === recipe.material.trim().toLowerCase());
  let needed = recipe.required * batches;
  require(ingredients.reduce((n, i) => n + i.quantity, 0) >= needed,
    'Missing material. Check the name and identify the ingredients first.');
  for (const i of ingredients) {
    const used = Math.min(needed, i.quantity);
    if (used) removeItem(a, i, used);
    needed -= used;
  }
  if (recipe.fee) moveCoins(a, null, recipe.fee * batches);
  addItem(a, recipe, recipe.quantity * batches);
  logEntry(c, a.name + ' crafted ' + recipe.quantity * batches + ' × ' + recipe.name +
    ' with ' + recipe.required * batches + ' × ' + recipe.material + ' and ' + coins(recipe.fee * batches));
}

function visibleItem(item, merchant) {
  const base = { id: item.id, name: itemLabel(item), quantity: item.quantity, weight: item.weight };
  if (merchant) base.price = quote(merchant, item);
  if (item.alias) return { ...base, unidentified: true };
  if (!merchant) base.price = item.price;
  return { ...base, category: item.category, description: item.description, rarity: item.rarity };
}
const purse = (a) => ({
  id: a.id, name: a.name, kind: a.kind,
  ...(a.kind === 'merchant' ? { buyback: a.buyback } : { balance: a.balance }),
  items: a.items.filter((i) => i.quantity).map((i) => visibleItem(i, a.kind === 'merchant' ? a : null)),
});
const visibleRecipient = (c, a) => a.kind === 'pack' && knownToParty(c, character(c, a.characterId));
export const linkedOffer = a => !!(a?.planId || a?.floorId || a?.propId || a?.npcId || a?.locationId);
// The published scene is chosen by the server, never by a market request.
// Only live, visible objects count. Memory or another player's line of sight
// cannot reach through a wall, closed door or window.
export function marketAccess(c, member, scene, projection) {
  const hero = character(c, member?.characterId);
  const place = scene?.type === 'floor' && c.interiors?.find(p => p.id === scene.bid);
  const level = place && place.floors.find(f => f.id === scene.fid);
  let visible, player, walls;
  return a => {
    if (!hero || member?.role==='spectator' || !['merchant','chest'].includes(a?.kind) || !a.open) return false;
    if (!linkedOffer(a)) return true;
    const site = a.locationId && c.entries.find(e => e.id === a.locationId && e.type === 'location');
    if (a.locationId && !site) return false;
    if (!level) {
      if (scene?.type !== 'map' || !site || (site.mapId || 'main') !== scene.mapId ||
          a.planId || a.floorId || a.propId || a.npcId || !knownToParty(c, site)) return false;
      const fog = fogFor(c, scene.mapId), point = partyAt(fog);
      return !!point && reached({...fog, trail: [{ ...point, link: false }]}, site);
    }
    if ((a.planId && a.planId !== place.id) || (a.floorId && a.floorId !== level.id) ||
        (a.locationId && a.locationId !== place.locationId) || (a.floorId && !a.planId) ||
        (a.propId && !a.floorId)) return false;
    if (!visible) {
      const view = projection || projectInterior(c, scene.bid, scene.fid, member);
      visible = view?.interiors?.[0]?.floors[0]?.objects || [];
      player = visible.find(o => o.kind === 'token' && o.entryId === hero.id);
    }
    if (!player) return false;
    const inReach = target => {
      if (Math.hypot(player.x-target.x, player.y-target.y) > 2) return false;
      walls ??= barriers(activeObjects(level), 'move');
      return clearRay(walls, player, target, true);
    };
    if (a.propId && (!visible.some(o => o.kind === 'prop' && o.id === a.propId && inReach(o)) ||
        isBroken(level.objects.find(o=>o.id===a.propId)))) return false;
    if (a.npcId && (!c.entries.some(e => e.id === a.npcId && e.type === 'npc') ||
        !visible.some(o => o.kind === 'token' && o.entryId === a.npcId && inReach(o)))) return false;
    return true;
  };
}
export function marketView(c, member, scene, projection) {
  const hero = character(c, member?.characterId);
  if (!hero || member.role === 'spectator') return null;
  const all = accounts(c);
  const mine = all.find((a) => a.id === packId(hero.id));
  const accessible = marketAccess(c, member, scene, projection);
  const privateOffers = new Set(all.filter(a => linkedOffer(a) && !accessible(a)).map(a => a.id));
  return {
    characterId: hero.id, name: hero.name, purse: purse(mine), party: purse(all[0]),
    shops: all.filter(accessible).map(purse),
    recipients: all.filter((a) => a !== mine && visibleRecipient(c, a)).map(({ id, name }) => ({ id, name })),
    requests: (c.economy?.requests || []).filter((r) => r.characterId === hero.id && !privateOffers.has(r.accountId))
      .map(({ id, label, at, status }) => ({ id, label, at, status })),
  };
}

// Resolve an intention only against the authenticated character and the
// currently published offer. Never take names, target purses or totals on trust.
function resolve(c, r, scene) {
  const hero = character(c, r.characterId);
  require(hero, 'This character is no longer assigned.');
  const list = accounts(c);
  const mine = list.find((a) => a.id === packId(hero.id));
  const other = list.find((a) => a.id === r.accountId);
  if (linkedOffer(other))
    require(marketAccess(c, {characterId: hero.id}, scene)(other), 'This offer is no longer available.');
  const trade = ['buy', 'sell'].includes(r.type);
  const outgoing = ['sell', 'give', 'deposit', 'use', 'identify'].includes(r.type);
  const self = ['use', 'identify'].includes(r.type);
  const allowed = trade ? other?.kind === 'merchant' && other.open
    : self ? other === mine
    : other?.kind === 'party' || (outgoing
      ? other && other !== mine && visibleRecipient(c, other)
      : other?.kind === 'chest' && other.open);
  require(allowed, 'This offer is no longer available.');
  const [source, target] = outgoing ? [mine, other] : [other, mine];
  const item = cash(r.type) ? null : source.items.find((i) => i.id === r.itemId && i.quantity);
  if (cash(r.type)) require(source.balance >= r.quantity, 'There are not enough coins.');
  else require(item && item.quantity >= r.quantity, 'This quantity is no longer available.');
  if (r.type === 'identify') require(item.alias && r.quantity === item.quantity, 'Identify the complete stack.');
  if (r.type === 'sell') require(!item.alias && other.buyback, 'This item cannot be sold here.');
  const unit = trade ? quote(other, item, outgoing) : 0;
  require(unit === r.unit && (r.type !== 'sell' || unit > 0), 'Check the current price before trading.');
  if (r.type === 'buy') require(mine.balance >= unit * r.quantity, 'There are not enough coins in your purse.');
  const name = item ? itemLabel(item) : '';
  const detail = item ? r.quantity + ' × ' + name : coins(r.quantity);
  const label = r.type[0].toUpperCase() + r.type.slice(1) + ' ' + detail +
    (self ? '' : (outgoing ? ' to ' : ' from ') + other.name) + (trade ? ' · ' + coins(unit * r.quantity) : '');
  return { source, target, name, accountName: other.name, label, linked: linkedOffer(other) };
}

export function marketAction(c, member, payload, scene) {
  const hero = character(c, member?.characterId);
  require(hero && member.role!=='spectator' && object(payload) && hero.id === payload.characterId, 'Check your character assignment.');
  const cancel = payload.type === 'cancel';
  const allowed = cancel ? ['characterId', 'type', 'requestId']
    : ['characterId', 'type', 'accountId', 'itemId', 'quantity', 'unit'];
  require(Object.keys(payload).length === allowed.length && allowed.every((k) => Object.hasOwn(payload, k)) &&
    (cancel ? key(payload.requestId) : validIntent(payload)), 'Invalid market request.');
  editEconomy(c, (draft) => {
    const requests = draft.economy.requests;
    const pending = requests.filter((r) => r.status === 'Pending' && r.characterId === hero.id);
    if (cancel) {
      const request = pending.find((r) => r.id === payload.requestId);
      require(request, 'That request is no longer pending.');
      request.status = 'Cancelled';
      return;
    }
    require(pending.length < 12, 'Wait for your DM to review a request before sending more.');
    require(!pending.some((r) => allowed.every((k) => r[k] === payload[k])),
      'That request is already waiting for your DM.');
    const { name, accountName, label, linked } = resolve(draft, payload, scene);
    // Closed requests are receipts. Retain the newest without ever dropping a pending one.
    if (requests.length >= 500) {
      const oldest = requests.findLastIndex((r) => r.status !== 'Pending');
      require(oldest >= 0, 'The DM needs to review the request queue.');
      requests.splice(oldest, 1);
    }
    requests.unshift({ ...payload, ...(linked ? { scene: {...scene} } : {}), label, itemName: name, accountName, id: id(), at: Date.now(), status: 'Pending' });
  });
  return marketView(c, member, scene);
}
export function decide(c, requestId, approve) {
  editEconomy(c, (draft) => {
    const r = draft.economy.requests.find((r) => r.id === requestId && r.status === 'Pending');
    require(r, 'That request is no longer pending.');
    if (approve) {
      const current = resolve(draft, r, r.scene);
      require(current.name === r.itemName && current.accountName === r.accountName,
        'The offer changed. Decline this request and ask the player to try again.');
      const source = account(draft, current.source.id), target = account(draft, current.target.id);
      const item = source.items.find((i) => i.id === r.itemId);
      if (cash(r.type)) moveCoins(source, target, r.quantity);
      else if (r.type === 'use') removeItem(source, item, r.quantity);
      else if (r.type === 'identify') item.alias = '';
      else moveItem(source, target, item, r.quantity, r.unit);
    }
    r.status = approve ? 'Approved' : 'Declined';
    const who = character(draft, r.characterId)?.name || 'Former character';
    logEntry(draft, r.status + ' · ' + who + ' · ' + r.label);
  });
}
