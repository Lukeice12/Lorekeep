import { $, h, icon, id, opt, select, input, check, area, empty } from './shared.mjs';
import { taprooms } from './kingdoms.mjs';
import { atlasTemplates } from './embersea.mjs';
import { propSVG } from './interiors/props.mjs';
import { worldGroups, standing } from './world-clock.mjs';
import {
  MAX_COPPER, MAX_PRICE, MAX_QUANTITY, categories, rarities, denominations, coins, inCopper,
  editEconomy, logEntry, accounts, account, makeAccount, makeItem, quote, addItem, removeItem,
  moveCoins, splitCoins, moveItem, craft, decide,
} from './economy.mjs';

const glyphs = {
  party: 'Warehouse', pack: 'Backpack', chest: 'Box', merchant: 'Building2',
  Gear: 'Package', Material: 'TreePine', Consumable: 'HeartPulse', Magic: 'WandSparkles',
  Treasure: 'Gem', Quest: 'ScrollText', Service: 'Handshake',
};
const labels = { party: 'Party', pack: 'Pack', merchant: 'Shop', chest: 'Loot' };
const art = { party: 'treasure', pack: 'coins', merchant: 'strongbox', chest: 'chest' };
const button = (cmd, glyph, label, key = '', cls = '') =>
  `<button type="button" class="${cls}" data-vault="${cmd}" data-key="${h(key)}">${glyph ? icon(glyph, 16) : ''}${h(label)}</button>`;
const num = (key, title, value, min = 0, max = MAX_QUANTITY, step = 1) =>
  input(key, title, value, `type="number" min="${min}" max="${max}" step="${step}" required`);
const split = (...fields) => `<div class="split">${fields.join('')}</div>`;
const choose = (key, title, entries, value) =>
  select(key, title, entries.map((e) => Array.isArray(e) ? opt(e[0], e[1], value) : opt(e, e, value)).join(''));
const choices = (rows) => rows.map((r) => [r.id, (r.archived ? 'Archived · ' : '') + r.name]);
const sumWeight = (a) => +(a.items.reduce((n, i) => n + i.quantity * i.weight, 0).toFixed(2));
const searchBox = `<input type="search" data-vault-filter placeholder="Find an item…" aria-label="Find an item">`;
const publicAccount = (a) => a.kind === 'merchant' || a.kind === 'chest';
const installedArt = (name) =>
  `<img alt="" class="vault-art" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(propSVG(name))}">`;

// Original, editable starting points. Prices are local suggestions in copper.
const goods = {
  rope: ['Braided rope · 50 ft', 100, 6, 'Gear', 10],
  lantern: ['Storm lantern', 500, 3, 'Gear', 2],
  rations: ['Trail rations', 50, 12, 'Consumable', 2],
  travel: ['Waxed canvas cloak', 190, 4, 'Gear', 3],
  oil: ['Lantern oil', 10, 12, 'Consumable', 1],
  flask: ['Stoppered flask', 12, 8, 'Gear', 0.3],
  herbs: ['Brightleaf', 24, 10, 'Material', 0.1],
  salts: ['Shimmer salt', 30, 8, 'Material', 0.2],
  balm: ['Brightleaf salve', 105, 5, 'Consumable', 0.2, {
    description: 'A green balm that smells of citrus and pine.', material: 'Brightleaf', required: 3, fee: 10,
  }],
  dust: ['Lantern dust', 150, 6, 'Consumable', 0.1, {
    description: 'A pinch traces footprints in pale blue for one minute.', material: 'Shimmer salt', required: 2, fee: 30,
  }],
  elixir: ['Moonwell cordial', 750, 3, 'Magic', 0.2, {
    rarity: 'Uncommon', description: 'Your reflection can whisper one sentence to the next person who looks into this cup.',
  }],
  pearls: ['River pearl', 500, 3, 'Treasure', 0.1],
  brooch: ['Gilt heron brooch', 2200, 1, 'Treasure', 0.2, { rarity: 'Uncommon' }],
  quartz: ['Rose quartz', 140, 6, 'Material', 0.3],
  bell: ['Bell of Echoes', 12000, 1, 'Magic', 0.3, {
    alias: 'Silent brass bell', rarity: 'Rare',
    description: 'Ring at dusk to hear the last promise spoken within thirty feet.',
    secret: 'The engraver will recognise the mark beneath the clapper.',
  }],
  lens: ['Tideglass lens', 6500, 1, 'Magic', 0.6, {
    alias: 'Salt-crusted eyepiece', rarity: 'Rare',
    description: 'Look through it at low tide to see the shoreline as it was a century ago.',
  }],
  key: ['Antler key', 0, 1, 'Quest', 0.2, {
    description: 'A sliver of carved antler with four teeth.', secret: 'Fits the green door under the chapel.',
  }],
  ring: ['Signet of false spring', 15500, 1, 'Magic', 0.1, {
    alias: 'Leaf-patterned ring', rarity: 'Very rare',
    description: 'Once per dawn, coax a single dormant plant into bloom.',
  }],
  chart: ['Chart of the shoals', 320, 1, 'Gear', 0.1],
  compass: ['Boxwood compass', 600, 4, 'Gear', 0.5],
  incense: ['Gilded incense', 90, 4, 'Consumable', 0.1],
  bead: ['Amber prayer bead', 260, 3, 'Treasure', 0.1],
  silver: ['Silver trade bar', 2500, 2, 'Treasure', 5],
};
const stocks = {
  general: ['Outfitter', 'rope lantern rations travel oil flask'],
  herbs: ['Apothecary', 'herbs salts balm dust elixir flask'],
  jewels: ['Curiosity shop', 'quartz brooch pearls bell lens incense'],
  sea: ['Chandler', 'chart compass rope lantern oil rations'],
  empty: ['Empty shelves', ''],
};
const themes = {
  road: ['Roadside cache', 'rations rope oil travel herbs quartz compass', 150],
  tide: ['Sunken coffer', 'pearls chart lens compass silver salts brooch', 1350],
  crypt: ['Chapel reliquary', 'bell incense key bead elixir silver quartz', 2300],
  court: ['Royal strongbox', 'ring brooch silver pearls bead elixir lens', 6500],
  wild: ['Forager’s satchel', 'herbs salts balm rations ring flask dust', 240],
  empty: ['Empty container', '', 0],
};
function fromGoods(key, n) {
  const item = makeItem(...goods[key]);
  if (n) item.quantity = item.restock = n;
  return item;
}
export function generateStock(key) {
  const menu = taprooms.get(key);
  if (menu) return [0, 2].map((i) => makeItem(menu[i], menu[i + 1], 12, 'Consumable', 0.5));
  return stocks[key][1].split(' ').filter(Boolean).map((k) => fromGoods(k));
}
export function generateLoot(key, tier, random = Math.random) {
  const [, options, base] = themes[key];
  const pool = options.split(' ').filter(Boolean);
  const items = [];
  const count = tier + 1 + Math.floor(random() * 2);
  while (pool.length && items.length < count) {
    const [k] = pool.splice(Math.floor(random() * pool.length), 1);
    const max = Math.min(tier + 1, goods[k][2]);
    items.push(fromGoods(k, 1 + Math.floor(random() * max)));
  }
  return { items, balance: Math.round(base * tier * (0.5 + random())) };
}

function anchorInfo(c, a) {
  const byType = (type, key) => c.entries.find((r) => r.type === type && r.id === key);
  const site = byType('location', a.locationId);
  const plan = c.interiors?.find((p) => p.id === a.planId);
  const floor = plan?.floors.find((f) => f.id === a.floorId);
  const prop = floor?.objects.find((p) => p.kind === 'prop' && p.id === a.propId);
  const npc = byType('npc', a.npcId);
  const missing = (a.locationId && !site) || (a.planId && !plan) || (a.floorId && !floor)
    || (a.propId && !prop) || (a.npcId && !npc);
  return [npc?.name, site?.name, plan?.name, floor?.name,
    prop && ((prop.name || prop.asset) + ' (' + prop.x + ', ' + prop.y + ')'),
    missing && 'Missing link · edit to update'].filter(Boolean).join(' · ');
}

function inventoryList(all, active) {
  const group = (title, items) => items.length ? `<section><small class="caps">${title}</small>
    ${items.map((a) => `<button type="button" data-vault="account" data-key="${h(a.id)}" aria-pressed="${a === active}">
      ${icon(glyphs[a.kind])}<span class="grow"><b>${h(a.name)}</b><small>${a.archived ? 'Archived · ' : publicAccount(a) ? (a.open ? 'Shared · ' : 'Private · ') : ''}${coins(a.balance)}</small></span>${icon('ChevronRight', 14)}</button>`).join('')}</section>` : '';
  return `<nav class="vault-index" aria-label="Inventories">
    ${group('Party', all.filter((a) => !publicAccount(a)))}
    ${group('Merchants', all.filter((a) => a.kind === 'merchant'))}
    ${group('Loot', all.filter((a) => a.kind === 'chest'))}
    <select aria-label="Choose inventory" data-vault-select>${all.map((a) => opt(a.id, labels[a.kind] + ' · ' + a.name, active.id)).join('')}</select>
  </nav>`;
}
function itemLine(item, a) {
  const shop = a?.kind === 'merchant';
  const unit = shop ? quote(a, item) : item.price;
  const details = [item.category, item.rarity !== 'Common' && item.rarity,
    item.weight && item.weight + ' lb', (shop ? 'Asking ' : '') + coins(unit), shop && 'Stock target ' + item.restock]
    .filter(Boolean).join(' · ');
  return `<div class="vault-line" data-match="${h([item.name, item.alias, item.category, item.rarity].join(' ').toLowerCase())}">
    <i class="vault-qty">${item.quantity}×</i>
    <div class="grow"><b>${h(item.name)}</b>
    <small>${h(details)}</small>
    ${item.alias ? `<small class="vault-hidden">${icon('Lock', 12)} Appears as ${h(item.alias)}</small>` : ''}
    ${!a && item.material ? `<small>${icon('Hammer', 13)} ${item.required} × ${h(item.material)} + ${coins(item.fee)}</small>` : ''}
    </div>
    <div class="row wrap vault-actions">
      ${a
        ? (item.quantity ? button('move', 'ArrowRightLeft', shop ? 'Sell' : 'Move', item.id) : '')
          + (item.alias ? button('identify', 'Sparkles', 'Identify', item.id) : '')
        : button('grant', 'Plus', 'Give', item.id) + (item.material ? button('craft', 'Hammer', 'Craft', item.id) : '')}
      ${button('edit', 'Pencil', 'Edit', item.id, 'subtle')}
    </div></div>`;
}
function accountPage(c, all, a) {
  const shop = a.kind === 'merchant', chest = a.kind === 'chest', linked = anchorInfo(c, a);
  const summary = a.items.reduce((n, i) => n + i.quantity, 0);
  const hasRestock = a.items.some((i) => i.quantity < i.restock);
  return `<div class="vault-layout">
    ${inventoryList(all, a)}
    <div class="vault-main">
      <section class="vault-hero">
        ${installedArt(art[a.kind])}<div class="grow">
        <small class="caps">${a.archived ? 'Archived pack' : publicAccount(a) ? (shop ? 'Merchant' : 'Loot container') + (a.open ? ' · Shared' : ' · DM only') : a.kind === 'pack' ? 'Character inventory' : 'Shared inventory'}</small>
        <h2>${h(a.name)}</h2>
        ${linked ? `<small>${icon('MapPin', 13)} ${h(linked)}</small>` : ''}
        <strong>${coins(a.balance)}</strong>
        <small>${summary} item${summary === 1 ? '' : 's'} · ${sumWeight(a)} lb${shop ? ' · Asks ' + a.markup + '% · Buys at ' + a.buyback + '%' : ''}</small>
        </div>
        <div class="row wrap vault-tools">
          ${button('coins', 'Scale', 'Manage coins', '', 'gold')}
          ${a.balance && all.some((b) => b !== a && b.kind === 'pack' && !b.archived) ? button('split', 'UsersRound', 'Split') : ''}
          ${chest && (a.balance || summary) ? button('collect', 'Backpack', 'Collect all') : ''}
          ${shop && hasRestock ? button('restock', 'RefreshCw', 'Restock') : ''}
          ${a.planId && c.interiors?.some((p) => p.id === a.planId) ? button('map', 'Map', 'Open map') :
            a.locationId && c.entries.some((e) => e.id === a.locationId && e.type === 'location') ? button('site', 'MapPin', 'Location') : ''}
          ${publicAccount(a) ? button('open', a.open ? 'EyeOff' : 'Eye', a.open ? 'Hide' : 'Share')
            + button('settings', 'Settings2', 'Edit ' + (shop ? 'shop' : 'chest')) : ''}
        </div>
      </section>
      <section class="panel vault-content">
        <div class="row wrap spread"><h3>${shop ? 'Stock' : 'Contents'}</h3>
          <div class="row wrap">${button('item', 'Plus', 'Add item')}${button('catalog', 'BookOpen', 'Item library')}</div>
        </div>
        ${a.items.length ? searchBox + a.items.map((i) => itemLine(i, a)).join('') :
          `<div class="vault-blank">${icon(glyphs[a.kind], 32)}<h3>${shop ? 'Empty shelves' : 'No items yet'}</h3>
          <p>${chest ? 'Add treasure here or move a stack from another inventory.' : 'Add a custom item or choose a starting item from the library.'}</p></div>`}
      </section>
      ${a.notes ? `<div class="private-box"><small class="caps">DM notes</small><p class="prose">${h(a.notes)}</p></div>` : ''}
      <small>${a.archived ? 'This character was removed. Move the remaining coins and items to another inventory.' :
        publicAccount(a) ? 'Players can only request trades or loot while this is shared. You review each request before stock or balances change.' :
        'Lorekeep tracks campaign items separately. Keep the original character sheet on D&amp;D Beyond.'}</small>
    </div></div>`;
}
function requestList(c, requests) {
  const name = (r) => c.entries.find((e) => e.type === 'character' && e.id === r.characterId)?.name || 'Former character';
  const pending = requests.filter((r) => r.status === 'Pending');
  const settled = requests.filter((r) => r.status !== 'Pending');
  const row = (r) => `<div class="vault-line"><div class="grow">
    <b>${h(name(r))}</b><p>${h(r.label)}</p><small>${h(new Date(r.at).toLocaleString())}</small></div>
    ${r.status === 'Pending' ? `<div class="row wrap vault-actions">${button('approve', 'Check', 'Approve', r.id, 'gold')}${button('decline', 'X', 'Decline', r.id)}</div>` : `<span class="vault-state" data-state="${r.status}">${r.status}</span>`}</div>`;
  return `<section class="panel vault-content"><h2>Waiting for review</h2>${pending.map(row).join('') ||
    '<p class="muted">No pending requests. Players with assigned characters can open Market at your table.</p>'}</section>
    ${settled.length ? `<section class="panel vault-content"><h3>Decisions</h3>${settled.map(row).join('')}</section>` : ''}`;
}
function catalogPage(items) {
  return `<section class="panel vault-content">
    <div class="row spread wrap"><h2>Item library</h2>
      <div class="row wrap">${button('starter', 'WandSparkles', 'Add starter set')}${button('item', 'Plus', 'New homebrew', '', 'gold')}</div>
    </div>
    <p class="muted">Give copies to any inventory or craft a batch from its recipe. Changing a template leaves existing copies intact.</p>
    ${items.length ? searchBox + items.map((i) => itemLine(i, null)).join('') : ''}
  </section>`;
}

function anchorFields(c, a) {
  const people = c.entries.filter((e) => e.type === 'npc');
  const sites = c.entries.filter((e) => e.type === 'location');
  return `<details class="vault-fields" ${anchorInfo(c, a) ? 'open' : ''}>
    <summary>${icon('MapPin', 15)} Link a place or person</summary>
    ${choose('locationId', 'Location', [['', 'Anywhere'], ...choices(sites)], a.locationId)}
    ${choose('planId', 'Saved local map', [['', 'No map'], ...choices(c.interiors || [])], a.planId)}
    <div data-anchor></div>
    ${choose('npcId', a.kind === 'merchant' ? 'Shopkeeper' : 'Custodian', [['', 'No NPC'], ...choices(people)], a.npcId)}
    <small>Map links and NPC names remain private to the DM.</small>
  </details>`;
}
const anchors = new Set(['chest', 'treasure', 'strongbox', 'sun-casket', 'crate', 'sack',
  'barrel', 'basket', 'luggage', 'dresser', 'wardrobe', 'coins', 'bar', 'desk']);

// A prop ID is local to its floor. A keeper can move between maps, so prefer
// the shop here but keep a previously linked merchant available after a move.
export function treasuryAnchor(c, anchor) {
  const plan = c.interiors?.find((p) => p.id === anchor?.planId);
  const floor = plan?.floors.find((f) => f.id === anchor.floorId);
  if (!floor || Boolean(anchor.npcId) === Boolean(anchor.propId)) return null;
  const npc = anchor.npcId && c.entries.find((e) => e.type === 'npc' && e.id === anchor.npcId);
  const object = floor.objects.find((o) => npc
    ? o.kind === 'token' && o.entryId === npc.id
    : o.kind === 'prop' && o.id === anchor.propId && anchors.has(o.asset));
  if (!object) return null;
  const kind = npc || ['bar', 'desk'].includes(object.asset) ? 'merchant' : 'chest';
  const sameFloor = (a) => a.planId === plan.id && a.floorId === floor.id;
  const score = (a) => (sameFloor(a) ? 4 : a.planId === plan.id ? 2 : 0) + Number(a.kind === kind);
  const matches = (c.economy?.accounts || []).filter((a) => publicAccount(a) && (npc
    ? a.kind === 'merchant' && a.npcId === npc.id
    : sameFloor(a) && a.propId === object.id)).sort((a, b) => score(b) - score(a));
  const fields = { locationId: plan.locationId || '', planId: plan.id, floorId: floor.id,
    npcId: npc?.id || '', propId: npc ? '' : object.id };
  return { kind, fields, matches, plan, floor };
}
function bindAnchors(form, c, a) {
  const fields = form.elements;
  function refresh(auto) {
    const plan = c.interiors?.find((p) => p.id === fields.planId.value);
    const rows = [];
    for (const f of plan?.floors || []) {
      rows.push([f.id + '/', f.name]);
      for (const o of f.objects) {
        if (o.kind !== 'prop' || !anchors.has(o.asset)) continue;
        rows.push([f.id + '/' + o.id, '↳ ' + (o.name || o.asset) + ' (' + o.x + ', ' + o.y + ')']);
      }
    }
    $('[data-anchor]', form).innerHTML = plan ? choose('anchor', 'Floor or container',
      [['', 'Whole map'], ...rows], a.floorId + '/' + a.propId) : '';
    if (auto && plan?.locationId) fields.locationId.value = plan.locationId;
    if (a.kind === 'merchant' && fields.preset) {
      function matchTavern() {
        const floorId = fields.anchor?.value.split('/')[0];
        const key = plan?.floors.find((floor) => floor.id === floorId)?.addressKey ||
          plan?.venueTemplate || plan?.atlasTemplate;
        if (taprooms.has(key)) {
          fields.preset.value = key;
          fields.preset.onchange();
        }
      }
      if (fields.anchor) fields.anchor.onchange = matchTavern;
      if (auto) matchTavern();
    }
  }
  fields.planId.onchange = () => refresh(true);
  refresh(false);
}

export function mountTreasury(page, host) {
  const c = host.campaign(), state = host.ui.treasury;
  const arriving = state.anchor;
  if (arriving) {
    state.origin = arriving;
    delete state.anchor;
  }
  const origin = state.origin && treasuryAnchor(c, state.origin);
  if (arriving) {
    state.tab = 'inventory';
    state.account = origin?.matches[0]?.id || 'party';
    if (!origin) host.notify('The selected map object is no longer available.');
  }
  const all = accounts(c), catalog = c.economy?.catalog || [];
  const requests = c.economy?.requests || [], ledger = c.economy?.ledger || [];
  const a = all.find((a) => a.id === state.account) || all[0];
  const pending = requests.filter((r) => r.status === 'Pending').length;
  const tab = state.tab || 'inventory';
  const save = (change, message) => host.commit((next) => editEconomy(next, change), message);
  const selectAccount = (key) => Object.assign(state, { account: key, tab: 'inventory' });
  const switchTab = (name) => {
    state.tab = name;
    mountTreasury(page, host);
  };
  const requireItem = (d, key) => {
    const source = account(d, a.id), item = source.items.find((i) => i.id === key);
    if (!item) throw Error('This item has changed. Reopen the inventory.');
    return { source, item };
  };
  const tabs = [
    ['inventory', 'Backpack', 'Inventories'], ['catalog', 'BookOpen', 'Item library'],
    ['requests', 'Bell', 'Requests' + (pending ? ' (' + pending + ')' : '')], ['ledger', 'History', 'Ledger'],
  ];
  const content = () => {
    if (tab === 'catalog') return catalogPage(catalog);
    if (tab === 'requests') return requestList(c, requests);
    if (tab === 'ledger') return ledger.length ? `<section class="panel vault-content"><h2>Recent transactions</h2>
      ${ledger.map((r) => `<div class="vault-line">${icon('History', 16)}<div class="grow">${h(r.label)}<small>${h(new Date(r.at).toLocaleString())}</small></div></div>`).join('')}
      <small>Up to 500 entries, newest first. Only the DM sees this ledger.</small></section>` :
      empty('History', 'No transactions yet', 'Add items, pay expenses or settle a player request to begin.');
    return accountPage(c, all, a);
  };
  page.innerHTML = `<article class="wide treasury-page">
    ${origin ? `<div class="row wrap vault-origin">
      ${button('return', 'ArrowLeft', 'Back to map')}
      <small class="grow">${h(origin.plan.name)} · ${h(origin.floor.name)}</small>
      ${!origin.matches.length ? button('linked', 'Plus', origin.kind === 'merchant' ? 'Link a new shop' : 'Link a new chest')
        : origin.matches.length > 1 ? choose('linkedAccount', 'Linked inventories', choices(origin.matches), a.id) : ''}
    </div>` : ''}
    <div class="page-title"><h1>Treasury</h1>
      <div class="row">${button('merchant', 'Building2', 'New shop')}${button('chest', 'Dices', 'Generate loot', '', 'gold')}</div>
    </div>
    <div class="tabs">${tabs.map(([key, glyph, label]) => button('tab', glyph, label, key,
      (tab === key ? 'on' : '') + (key === 'requests' && pending ? ' vault-pending' : ''))).join('')}</div>
    ${content()}</article>`;
  const root = $('.treasury-page', page);
  const linked = $('[name=linkedAccount]', root);
  if (linked) linked.onchange = () => {
    selectAccount(linked.value);
    switchTab('inventory');
  };
  const finder = $('[data-vault-filter]', root);
  if (finder) finder.oninput = () => {
    const text = finder.value.toLowerCase().trim();
    for (const row of root.querySelectorAll('[data-match]')) row.hidden = !row.dataset.match.includes(text);
  };
  const selectPurse = $('[data-vault-select]', root);
  if (selectPurse) selectPurse.onchange = () => {
    selectAccount(selectPurse.value);
    switchTab('inventory');
  };

  function accountEditor(kind, saved, link) {
    const shop = kind === 'merchant';
    const target = saved || makeAccount(kind, shop ? 'The Wayfarer’s Shelf' : 'Roadside cache',
      link || { locationId: c.tracker?.locationId || '' });
    const presets = Object.entries(shop ? stocks : themes).map(([k, [title]]) => [k, title]);
    if (shop) {
      for (const [k] of taprooms) presets.push([k, 'Bar · ' + (atlasTemplates.get(k)?.name || k)]);
    }
    const standings = shop ? worldGroups(c).map((g) => {
      const { rank, price } = standing(c, g.key);
      return [g.key, g.name + ' · ' + rank + ' (' + Math.round(price * 100) + '%)'];
    }) : [];
    const preset = saved ? '' : choose('preset', shop ? 'Starting stock' : 'Loot table', presets) +
      (shop ? num('float', 'Starting till · gp', 50, 0, 999999) :
        split(choose('tier', 'Hoard size', [['1', 'Small'], ['2', 'Medium'], ['3', 'Large']]),
          button('reroll', 'Dices', 'Roll again'))) +
      '<div class="vault-preview" aria-live="polite"></div>';
    let generated;
    host.dialog((saved ? 'Edit ' : 'New ') + (shop ? 'shop' : 'loot container'),
      input('name', shop ? 'Shop name' : 'Container name', target.name, 'autofocus required maxlength="300"') +
      preset +
      (shop ? split(num('markup', 'Asking price · % of base', target.markup, 0, 500),
        num('buyback', 'Buyback · % of base', target.buyback, 0, 100)) +
        (standings.length ? choose('standing', 'Use current party reputation',
          [['', 'Set prices manually'], ...standings]) + '<small>This copies the current rate into the asking price. A 0% buyback turns off player sales.</small>' : '') : '') +
      anchorFields(c, target) +
      check('open', shop ? 'Open this shop to players' : 'Reveal this chest to players', target.open) +
      area('notes', 'DM notes', target.notes, 'Private even when shared', 2) +
      (saved ? button('deleteAccount', 'Trash2', shop ? 'Delete shop' : 'Delete chest', '', 'danger') : ''),
      (v) => save((d) => {
        const [floorId = '', propId = ''] = (v.anchor || '').split('/');
        const row = saved ? account(d, saved.id) : {
          ...target, ...generated, balance: shop ? +v.float * 100 : generated.balance,
        };
        Object.assign(row, {
          name: v.name, locationId: v.locationId, planId: v.planId, floorId, propId,
          npcId: v.npcId, open: !!v.open, notes: v.notes,
        });
        if (shop) Object.assign(row, { markup: +v.markup, buyback: +v.buyback });
        if (!saved) d.economy.accounts.push(row);
        logEntry(d, (saved ? 'Updated ' : 'Created ') + row.name + ' · ' + coins(row.balance));
        selectAccount(row.id);
      }, shop ? 'Shop saved' : 'Loot saved'),
      saved ? 'Save changes' : shop ? 'Create shop' : 'Create chest');
    const form = $('#form'), fields = form.elements;
    if (fields.standing) {
      fields.standing.onchange = () => {
        if (fields.standing.value) fields.markup.value = Math.round(standing(c, fields.standing.value).price * 100);
      };
      fields.markup.oninput = () => { fields.standing.value = ''; };
    }
    if (!saved) {
      let automaticName = target.name;
      function preview() {
        const key = fields.preset.value;
        const nextName = shop ? atlasTemplates.get(key)?.name ||
          ({ general: target.name, herbs: 'Root & Mortar', jewels: 'The Moth Cabinet', sea: 'Saltwind Stores', empty: 'New shop' })[key]
          : themes[key][0];
        if (fields.name.value === automaticName) fields.name.value = nextName;
        automaticName = nextName;
        generated = shop ? { items: generateStock(key) } : generateLoot(key, +fields.tier.value);
        $('.vault-preview', form).innerHTML = (shop ? '' : `<b>${coins(generated.balance)}</b>`) +
          (generated.items.map((i) => `<div class="row spread"><span>${i.quantity} × ${h(i.name)}${i.alias ? ' · unidentified' : ''}</span><small>${coins(i.price)}</small></div>`).join('') || '<small>No items. Add your own after saving.</small>');
      }
      fields.preset.onchange = preview;
      if (!shop) {
        fields.tier.onchange = preview;
        $('[data-vault=reroll]', form).onclick = preview;
      }
      preview();
    } else {
      $('[data-vault=deleteAccount]', form).onclick = () => host.confirmAction('Delete ' + saved.name + '?',
        'This removes the inventory, including ' + coins(saved.balance) + ' and ' + saved.items.length +
          ' stacks. Move anything you want to keep first.',
        () => save((d) => {
          d.economy.accounts = d.economy.accounts.filter((r) => r.id !== saved.id);
          for (const req of d.economy.requests)
            if (req.status === 'Pending' && req.accountId === saved.id) req.status = 'Declined';
          logEntry(d, 'Removed ' + saved.name);
          selectAccount('party');
        }, 'Inventory removed'));
    }
    bindAnchors(form, c, target);
    if (link && shop) fields.anchor?.onchange?.();
  }

  function moneyDialog(splitMode) {
    const others = all.filter((r) => r !== a && !r.archived);
    const party = others.filter((r) => r.kind === 'pack');
    const modes = [['receive', 'Add income'], ['spend', 'Pay expense']];
    if (others.length) modes.push(['transfer', 'Transfer']);
    const breakdown = { gp: Math.floor(a.balance / 100), sp: Math.floor(a.balance % 100 / 10), cp: a.balance % 10 };
    host.dialog(splitMode ? 'Split coins' : 'Manage coins',
      `<p>${h(a.name)} · <b>${coins(a.balance)}</b></p>` +
      (splitMode ? '' : choose('mode', 'Transaction', modes) +
        (others.length ? choose('to', 'Recipient', choices(others)) : '')) +
      `<div class="vault-coins">${Object.keys(denominations).map((k) =>
        num(k, k.toUpperCase(), splitMode ? breakdown[k] || 0 : 0, 0, MAX_COPPER)).join('')}</div>` +
      '<small>1 pp = 10 gp · 1 gp = 2 ep = 10 sp = 100 cp. Balances use exact copper equivalents.</small>' +
      (splitMode ? `<div class="vault-fields">${party.map((r, i) => check('share' + i, r.name, true)).join('')}</div>` :
        input('memo', 'Reason', '', 'maxlength="300" placeholder="Supplies, a reward, lodging…"')) +
      '<output class="vault-summary" aria-live="polite"></output>',
      (v) => save((d) => {
        const amount = inCopper(v);
        if (splitMode) return splitCoins(d, a.id, party.filter((_, i) => v['share' + i]).map((r) => r.id), amount);
        const here = account(d, a.id);
        const from = v.mode === 'receive' ? null : here;
        const to = v.mode === 'spend' ? null : v.mode === 'transfer' ? account(d, v.to) : here;
        moveCoins(from, to, amount);
        logEntry(d, [from?.name || 'Income', '→', to?.name || 'Expense', '·', coins(amount), v.memo].filter(Boolean).join(' '));
      }, splitMode ? 'Coins divided' : 'Balance updated'), splitMode ? 'Distribute' : 'Record transaction');
    const form = $('#form');
    form.oninput = () => {
      const v = Object.fromEntries(new FormData(form));
      if (form.elements.to) form.elements.to.closest('label').hidden = v.mode !== 'transfer';
      const box = $('output', form);
      try {
        const amount = inCopper(v);
        const n = party.filter((_, i) => v['share' + i]).length;
        box.textContent = splitMode ? n ? coins(Math.floor(amount / n)) + ' each · ' + coins(amount % n) + ' remainder' : 'Choose recipients.'
          : 'Total · ' + coins(amount);
      } catch (e) { box.textContent = e.message; }
    };
    form.oninput();
  }

  function editItem(existing, library) {
    const item = existing || makeItem('');
    const shop = !library && a.kind === 'merchant';
    const sources = [...c.entries.filter((e) => e.type === 'item').map((e) =>
      makeItem(e.name, 0, 1, 'Gear', 0, { description: e.summary.slice(0, 4000) })),
      ...Object.keys(goods).map((k) => fromGoods(k, 1))];
    host.dialog((existing ? 'Edit ' : 'New ') + (library ? 'homebrew item' : shop ? 'stock' : 'item'),
      (existing ? '' : choose('from', 'Start from', [['', 'Blank item'], ...choices(sources)])) +
      input('name', 'Item name', item.name, 'autofocus required maxlength="300"') +
      split(choose('category', 'Category', categories, item.category), choose('rarity', 'Rarity', rarities, item.rarity)) +
      split(num('quantity', library ? 'Yield per batch' : 'Quantity', item.quantity, shop ? 0 : 1),
        num('weight', 'Weight each · lb', item.weight, 0, 99999, 'any')) +
      split(num('price', 'Base value each · cp', item.price, 0, MAX_PRICE), shop ?
        num('restock', 'Restock up to', item.restock) : '<output class="vault-summary"></output>') +
      area('description', 'Description after identification', item.description, 'What the owner can learn', 2) +
      `<div class="private-box">
        ${input('alias', 'Unidentified name', item.alias, 'maxlength="300" placeholder="Leave blank for identified items"')}
        <small>Enter an alias to hide the real name, description, rarity and base value. Shop asking prices remain visible.</small>
        ${area('secret', 'DM notes', item.secret, 'Always private', 2)}
      </div>` +
      (library ? `<details class="vault-fields" ${item.material ? 'open' : ''}>
        <summary>${icon('Hammer', 15)} Crafting recipe</summary>
        ${input('material', 'Material name', item.material, 'maxlength="300" placeholder="Exact item name in the crafter’s inventory"')}
        ${split(num('required', 'Units per batch', item.required, 1), num('fee', 'Cost per batch · cp', item.fee, 0, MAX_PRICE))}
        <small>Leave the material blank to disable crafting.</small>
        </details>` : check('template', 'Also save a copy to the item library', false)) +
      (existing ? button('deleteItem', 'Trash2', library ? 'Delete template' : 'Remove stack', '', 'danger') : ''),
      (v) => save((d) => {
        const updated = {
          ...item, name: v.name, category: v.category, rarity: v.rarity, quantity: +v.quantity,
          price: +v.price, weight: +v.weight, restock: shop ? +v.restock : +v.quantity,
          description: v.description, alias: v.alias, secret: v.secret,
          ...(library ? { material: v.material, required: +v.required, fee: +v.fee } : {}),
        };
        const items = library ? d.economy.catalog : account(d, a.id).items;
        if (existing) Object.assign(items.find((i) => i.id === item.id), updated);
        else items.push(updated);
        if (v.template) d.economy.catalog.push({ ...updated, id: id(), quantity: updated.quantity || 1 });
        logEntry(d, (library ? 'Item library' : a.name) + ' · ' + (existing ? 'Updated ' : 'Added ') +
          updated.quantity + ' × ' + updated.name);
      }, 'Item saved'), existing ? 'Save changes' : 'Add item');
    const form = $('#form'), fields = form.elements;
    if (fields.from) fields.from.onchange = () => {
      const row = sources.find((i) => i.id === fields.from.value) || item;
      for (const [k, value] of Object.entries(row)) if (fields.namedItem(k)) fields.namedItem(k).value = value;
      form.oninput();
    };
    form.oninput = () => {
      const output = $('output', form);
      if (output) output.textContent = coins(+fields.price.value) + ' each';
    };
    form.oninput();
    if (existing) $('[data-vault=deleteItem]', form).onclick = () => host.confirmAction(
      'Remove ' + existing.name + '?', library ? 'Copies already given out will remain.' : 'This removes the whole stack.',
      () => save((d) => {
        const items = library ? d.economy.catalog : account(d, a.id).items;
        const index = items.findIndex((i) => i.id === existing.id);
        if (index < 0) throw Error('This item is already gone.');
        items.splice(index, 1);
        logEntry(d, (library ? 'Item library' : a.name) + ' · Removed ' + existing.name);
      }, 'Item removed'));
  }

  function libraryUse(item, crafting) {
    const targets = all.filter((r) => !r.archived);
    host.dialog((crafting ? 'Craft ' : 'Give ') + item.name,
      choose('to', crafting ? 'Craft from this inventory' : 'Destination', choices(targets), a.id) +
      num('quantity', crafting ? 'Batches' : 'Quantity', crafting ? 1 : item.quantity, 1) +
      (crafting ? `<p>Each batch makes ${item.quantity} × ${h(item.name)} and consumes ${item.required} × ${h(item.material)} plus ${coins(item.fee)}.</p>` :
        item.alias ? `<small>Appears as ${h(item.alias)} until identified.</small>` : ''),
      (v) => save((d) => {
        if (crafting) craft(d, v.to, item.id, +v.quantity);
        else {
          const to = account(d, v.to);
          const stack = addItem(to, item, +v.quantity);
          if (to.kind === 'merchant') stack.restock = Math.max(stack.quantity, stack.restock);
          logEntry(d, 'Gave ' + v.quantity + ' × ' + item.name + ' to ' + to.name);
        }
        selectAccount(v.to);
      }, crafting ? 'Crafted' : 'Item given'), crafting ? 'Craft' : 'Give item');
  }

  function transfer(item) {
    const others = all.filter((r) => r !== a && !r.archived);
    const destinations = [...choices(others), ['', 'Use or discard']];
    host.dialog('Move ' + item.name,
      `<p>${h(a.name)} · ${item.quantity} available</p>` +
      choose('to', 'Destination', destinations) +
      split(num('quantity', 'Quantity', 1, 1, item.quantity), num('unit', 'Price each · cp', 0, 0, MAX_PRICE * 5)) +
      '<output class="vault-summary"></output><small>A zero price moves the stack for free. Shop rates fill in automatically and can be negotiated here.</small>',
      (v) => save((d) => {
        const { source, item: current } = requireItem(d, item.id);
        const to = v.to ? account(d, v.to) : null, n = +v.quantity;
        const unit = to ? +v.unit : 0;
        if (to) moveItem(source, to, current, n, unit);
        else removeItem(source, current, n);
        logEntry(d, source.name + ' → ' + (to?.name || 'Used or discarded') + ' · ' + n + ' × ' +
          current.name + (unit ? ' · ' + coins(unit * n) : ''));
      }, 'Inventory updated'), 'Confirm');
    const form = $('#form'), fields = form.elements;
    form.oninput = () => {
      const to = others.find((r) => r.id === fields.to.value);
      $('output', form).textContent = !to ? 'These items will be removed.' :
        +fields.unit.value ? to.name + ' pays ' + coins(+fields.unit.value * +fields.quantity.value) : 'No coins exchanged.';
    };
    fields.to.onchange = () => {
      const to = others.find((r) => r.id === fields.to.value);
      fields.unit.value = !to ? 0 : a.kind === 'merchant' ? quote(a, item) :
        to.kind === 'merchant' ? quote(to, item, true) : 0;
      fields.unit.disabled = !to;
      form.oninput();
    };
    fields.to.onchange();
  }
  function collect() {
    host.dialog('Collect ' + a.name, choose('to', 'Move all coins and items to',
      choices(all.filter((r) => !publicAccount(r) && !r.archived))) +
      `<p>${coins(a.balance)} and ${a.items.length} stacks. This empties the chest and hides it from players.</p>`,
      (v) => save((d) => {
        const source = account(d, a.id), to = account(d, v.to);
        if (source.balance) moveCoins(source, to, source.balance);
        for (const i of [...source.items]) moveItem(source, to, i, i.quantity);
        source.open = false;
        logEntry(d, to.name + ' collected ' + coins(a.balance) + ' and ' + a.items.length + ' stacks from ' + source.name);
        selectAccount(to.id);
      }, 'Chest collected'), 'Collect all');
  }
  async function handle(cmd, key) {
    const library = tab === 'catalog';
    const item = (library ? catalog : a.items).find((i) => i.id === key);
    switch (cmd) {
      case 'return':
        delete state.origin;
        return host.open(origin.plan.id, origin.floor.id);
      case 'linked': return accountEditor(origin.kind, null, origin.fields);
      case 'tab': return switchTab(key);
      case 'catalog': return switchTab('catalog');
      case 'account':
        selectAccount(key);
        return switchTab('inventory');
      case 'coins': return moneyDialog(false);
      case 'split': return moneyDialog(true);
      case 'merchant':
      case 'chest': return accountEditor(cmd);
      case 'settings': return accountEditor(a.kind, a);
      case 'map': return host.open(a.planId, a.floorId);
      case 'site': return host.detail(a.locationId);
      case 'collect': return collect();
      case 'item': return editItem(null, library);
      case 'edit': return editItem(item, library);
      case 'move': return transfer(item);
      case 'grant': return libraryUse(item, false);
      case 'craft': return libraryUse(item, true);
      case 'starter': return save((d) => {
        const missing = Object.keys(goods).filter((k) => !catalog.some((i) => i.name === goods[k][0]));
        if (!missing.length) throw Error('All starter items are already in your library.');
        d.economy.catalog.push(...missing.map((k) => fromGoods(k, 1)));
        logEntry(d, 'Added ' + missing.length + ' starter items to the library');
      }, 'Starter items added');
      case 'approve':
      case 'decline': return host.commit((d) => decide(d, key, cmd === 'approve'),
        cmd === 'approve' ? 'Request approved' : 'Request declined');
      case 'identify': return host.dialog('Identify ' + item.alias + '?',
        `<p>This reveals ${h(item.name)} and its description to anyone who can see this stack. Your DM notes stay private.</p>`,
        () => save((d) => {
          requireItem(d, key).item.alias = '';
          logEntry(d, a.name + ' · Identified ' + item.name);
        }, 'Item identified'), 'Identify');
      case 'restock': return save((d) => {
        const shop = account(d, a.id);
        for (const item of shop.items) item.quantity = Math.max(item.quantity, item.restock);
        logEntry(d, 'Restocked ' + shop.name + ' to its inventory targets');
      }, 'Stock replenished');
      case 'open': {
        const toggle = () => save((d) => {
          account(d, a.id).open = !a.open;
          logEntry(d, (a.open ? 'Hid ' : 'Shared ') + a.name);
        }, a.open ? 'Hidden from players' : 'Shared with players');
        if (a.open) return toggle();
        return host.dialog('Share ' + a.name + '?',
          '<p>Assigned players can see the name and contents and request transactions. Map links and DM notes stay private.</p>',
          toggle, 'Share with players');
      }
    }
  }
  root.onclick = (event) => {
    const b = event.target.closest('[data-vault]');
    if (b) handle(b.dataset.vault, b.dataset.key).catch(host.report);
  };
  if (arriving && origin && !origin.matches.length) accountEditor(origin.kind, null, origin.fields);
}
