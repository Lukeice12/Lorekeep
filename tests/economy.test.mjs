import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../lib/state.mjs';
import { createCampaign, delEntry } from '../public/shared.mjs';
import { generateStock, generateLoot, treasuryAnchor } from '../public/treasury-dm.mjs';
import {
  editEconomy, validateEconomy, marketAction, marketView, account, accounts, makeAccount, makeItem,
  packId, inCopper, coins, decide, splitCoins, craft, moveItem, quote, mergeEconomy, MAX_COPPER,
} from '../public/economy.mjs';

const member = { characterId: 'ana' };
const second = { characterId: 'berto' };
const record = (id, type = 'character', visible = false) => ({
  id, name: id, type, visible, summary: '', secret: 'Never sent', notes: '', tags: [],
});
function setup() {
  const c = createCampaign('Test', 'Far shore');
  c.entries = [record('ana'), record('berto', 'character', true), record('hidden-hero'), record('npc', 'npc')];
  const shop = makeAccount('merchant', 'At the quay', {
    balance: 500, markup: 120, open: true, notes: 'Secret proprietor',
    items: [makeItem('Red glass', 30, 2), makeItem('Hidden name', 40, 1, 'Magic', 1, {
      alias: 'Stained ring', description: 'Hidden description', secret: 'Curse on the ring',
    })],
  });
  const chest = makeAccount('chest', 'Hidden vault', { balance: 110 });
  editEconomy(c, (draft) => {
    draft.economy.accounts.push(shop, chest);
    for (const id of ['ana', 'berto']) account(draft, packId(id)).balance = 150;
    account(draft, packId('hidden-hero')).items.push(makeItem('Hidden gold'));
  });
  const buy = {
    type: 'buy', characterId: 'ana', accountId: shop.id, itemId: shop.items[0].id, quantity: 2, unit: 36,
  };
  return { c, buy, shop, chest };
}
const request = (c, data, who = member) => marketAction(c, who, data).requests[0].id;
test('virtual purses, exact denominations, filtered projections and strict ownership', () => {
  const c = { entries: [record('hero')] };
  assert.equal(accounts(c).length, 2);
  assert.equal(c.economy, undefined);
  assert.equal(inCopper({ pp: 2, gp: 7, ep: 3, sp: 4, cp: 2 }), 2892);
  assert.equal(coins(2892), '28 gp 9 sp 2 cp');
  assert.throws(() => inCopper({ cp: -1 }));
  const { c: campaign, buy, chest } = setup();
  assert.equal(marketView(campaign, { characterId: 'npc' }), null);
  const projected = marketView(campaign, member);
  assert.doesNotMatch(JSON.stringify(projected), /Hidden|Curse|Secret|hidden-hero|Never sent/);
  assert.equal(projected.shops[0].items[1].name, 'Stained ring');
  assert.equal(projected.recipients.length, 1);
  const before = structuredClone(campaign);
  for (const change of [{ quantity: 0 }, { quantity: -1 }, { quantity: 1.5 }, { quantity: 10000 },
    { quantity: '2' }, { unit: 0 }, { balance: 999 }, { characterId: 'berto' }, { type: 'approve' },
    { type: 'withdraw', itemId: '', accountId: chest.id, unit: 0 }]) {
    assert.throws(() => request(campaign, { ...buy, ...change }));
  }
  assert.deepEqual(campaign, before);
});
test('simultaneous purchase quotes are reviewed once, with exact funds and stock conservation', () => {
  const { c, buy, shop } = setup();
  const id = request(c, buy);
  const secondId = request(c, { ...buy, characterId: 'berto' }, second);
  assert.throws(() => request(c, buy), /already/);
  assert.equal(marketView(c, member).requests.length, 1);
  assert.equal(account(c, shop.id).items[0].quantity, 2);
  assert.throws(() => marketAction(c, second, { type: 'cancel', characterId: 'berto', requestId: id }));
  decide(c, id, true);
  assert.equal(account(c, shop.id).items[0].quantity, 0);
  assert.equal(account(c, shop.id).balance, 572);
  const p = marketView(c, member).purse;
  assert.equal(p.balance, 78);
  assert.equal(p.items[0].quantity, 2);
  const after = structuredClone(c);
  assert.throws(() => decide(c, id, true));
  assert.throws(() => decide(c, secondId, true));
  assert.deepEqual(c, after);
  decide(c, secondId, false);
  assert.equal(marketView(c, second).requests[0].status, 'Declined');
  const sell = request(c, { ...buy, type: 'sell', itemId: p.items[0].id, quantity: 1, unit: 15 });
  decide(c, sell, true);
  assert.equal(marketView(c, member).purse.balance, 93);
  assert.equal(account(c, shop.id).balance, 557);
  assert.equal(account(c, shop.id).items[0].quantity, 1);
});
test('stale prices, closed merchants, deleted heroes and cancellation fail safely', () => {
  const { c, buy, shop } = setup();
  const id = request(c, buy);
  account(c, shop.id).markup = 110;
  assert.throws(() => decide(c, id, true), /price/);
  account(c, shop.id).open = false;
  assert.throws(() => decide(c, id, true), /available/);
  marketAction(c, member, { type: 'cancel', characterId: 'ana', requestId: id });
  assert.throws(() => decide(c, id, true));
  delEntry(c, 'ana');
  validateEconomy(c);
  assert.equal(marketView(c, member), null);
  assert.equal(accounts(c).find((a) => a.id === packId('ana')).archived, true);
});
test('merge unrelated market requests without losing a cancellation or double-spending', () => {
  const { c, buy } = setup();
  const id = request(c, buy);
  const dm = structuredClone(c), guest = structuredClone(c);
  decide(dm, id, true);
  request(guest, { ...buy, characterId: 'berto' }, second);
  const merged = mergeEconomy(c.economy, dm.economy, guest.economy);
  assert.equal(merged.requests.length, 2);
  assert.equal(merged.requests.find((r) => r.id === id).status, 'Approved');
  assert.deepEqual(merged.accounts, dm.economy.accounts);
  marketAction(guest, member, { type: 'cancel', characterId: 'ana', requestId: id });
  assert.throws(() => mergeEconomy(c.economy, dm.economy, guest.economy), /changed during review/);
  account(guest, packId('berto')).balance++;
  assert.throws(() => mergeEconomy(c.economy, dm.economy, guest.economy), /Two transactions/);
});
test('loot claims, identification, player gifts, withdrawals and remainder-preserving splits', () => {
  const { c, chest, buy } = setup();
  const stash = account(c, chest.id);
  stash.open = true;
  stash.items.push(makeItem('True name', 200, 1, 'Magic', 1, { alias: 'Old pin', secret: 'Never sent' }));
  const intent = { ...buy, type: 'take', quantity: 1, itemId: stash.items[0].id, unit: 0, accountId: stash.id };
  const approve = (data) => decide(c, request(c, { ...intent, ...data }), true);
  approve({});
  const p = marketView(c, member).purse;
  assert.doesNotMatch(JSON.stringify(p), /True name|Never sent|price/);
  const itemId = p.items[0].id;
  approve({ type: 'identify', accountId: p.id, itemId });
  assert.equal(marketView(c, member).purse.items[0].name, 'True name');
  approve({ type: 'give', accountId: packId('berto'), itemId });
  assert.equal(marketView(c, second).purse.items[0].name, 'True name');
  approve({ type: 'withdraw', itemId: '', quantity: 60 });
  approve({ type: 'deposit', itemId: '', quantity: 51, accountId: 'party' });
  assert.equal(account(c, chest.id).balance, 50);
  editEconomy(c, (d) => splitCoins(d, 'party', [packId('ana'), packId('berto')], 51));
  assert.equal(account(c, 'party').balance, 1);
  assert.equal(marketView(c, member).purse.balance, 184);
  assert.equal(marketView(c, second).purse.balance, 175);
});
test('crafting checks materials, fees, batches and leaves no partial writes on failure', () => {
  const { c } = setup();
  const recipe = makeItem('Dust', 80, 2, 'Magic', 0.1, { material: 'Salt', required: 2, fee: 10 });
  c.economy.catalog.push(recipe);
  const ownerId = packId('ana');
  account(c, ownerId).items.push(makeItem('Salt', 2, 4));
  editEconomy(c, (d) => craft(d, ownerId, recipe.id, 2));
  assert.equal(account(c, ownerId).balance, 130);
  assert.equal(account(c, ownerId).items[0].name, 'Dust');
  assert.equal(account(c, ownerId).items[0].quantity, 4);
  const before = structuredClone(c);
  assert.throws(() => editEconomy(c, (d) => craft(d, ownerId, recipe.id, 1)));
  assert.throws(() => editEconomy(c, (d) => {
    const source = account(d, ownerId);
    moveItem(source, account(d, 'party'), source.items[0], 4, 99);
  }));
  assert.deepEqual(c, before);
});
test('stock presets include tavern prices only, seeded loot preserves distinct draws', () => {
  const menu = generateStock('winter-hare');
  assert.deepEqual(menu.map((i) => i.price), [4, 12]);
  assert.doesNotMatch(JSON.stringify(menu), /hatch|cellar|stair/);
  const loot = generateLoot('crypt', 3, () => 0.2);
  assert.equal(new Set(loot.items.map((i) => i.name)).size, 4);
  assert.equal(loot.balance, 4830);
  assert.equal(quote({ markup: 130 }, menu[1]), 15);
});
test('builder links use floor-local prop IDs and follow a keeper without exposing character tokens', () => {
  const { c, shop, chest } = setup();
  const objects = [
    { id: 'box', kind: 'prop', asset: 'chest' }, { id: 'post', kind: 'prop', asset: 'post' },
    { id: 'friend', kind: 'token', entryId: 'ana' }, { id: 'keeper', kind: 'token', entryId: 'npc' },
  ];
  c.interiors = [{ id: 'hall', locationId: '', floors: [{ id: 'ground', objects }, { id: 'cellar', objects }] }];
  const anchor = { planId: 'hall', floorId: 'ground', propId: 'box' };
  Object.assign(chest, anchor);
  Object.assign(shop, { planId: 'hall', floorId: 'cellar', npcId: 'npc' });
  assert.equal(treasuryAnchor(c, anchor).matches[0].id, chest.id);
  assert.equal(treasuryAnchor(c, { ...anchor, floorId: 'cellar' }).matches.length, 0);
  assert.equal(treasuryAnchor(c, { ...anchor, propId: 'post' }), null);
  assert.equal(treasuryAnchor(c, { ...anchor, floorId: 'removed' }), null);
  assert.equal(treasuryAnchor(c, { ...anchor, propId: '', npcId: 'ana' }), null);
  assert.equal(treasuryAnchor(c, { ...anchor, propId: '', npcId: 'npc' }).matches[0].id, shop.id);
});
test('SQLite round trip preserves private treasury and rejects corrupt balances, stock and intents', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-money-'));
  const { c, buy } = setup();
  request(c, buy);
  const store = await openStore({ file: join(dir, 'test.sqlite'), seed: () => c });
  try {
    assert.deepEqual(store.read().campaigns[0].economy, c.economy);
    for (const poison of [
      (b) => b.accounts[0].balance = MAX_COPPER + 1,
      (b) => b.accounts[0].items[0].quantity = -1,
      (b) => b.accounts.push(b.accounts[0]),
      (b) => b.requests[0].type = 'mint',
    ]) {
      const state = store.read();
      poison(state.campaigns[0].economy);
      assert.throws(() => store.write(state));
    }
    assert.equal(store.read().revision, 1);
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
});
