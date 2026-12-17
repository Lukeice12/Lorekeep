import { $, h, icon, opt, input, select, empty } from './shared.mjs';
import { coins, quote, denominations, MAX_COPPER } from './economy.mjs';

const action = (name, label, glyph, key = '', cls = '') =>
  `<button type="button" class="${cls}" data-market="${name}" data-key="${h(key)}">${icon(glyph, 16)}${h(label)}</button>`;
const kind = { pack: 'My pack', party: 'Party treasury', merchant: 'Shop', chest: 'Loot' };
const verbs = {
  buy: 'Buy', sell: 'Sell', give: 'Give', take: 'Take', withdraw: 'Withdraw',
  deposit: 'Send coins', use: 'Use', identify: 'Identify',
};
const options = (rows, selected) => rows.map((r) => opt(r.id, r.name, selected)).join('');
const glyph = { pack: 'Backpack', party: 'Scale', merchant: 'Building2', chest: 'Box' };
function itemActions(a, item, canSell) {
  const button = (cmd, glyph, cls) => action(cmd, verbs[cmd], glyph, item.id, cls);
  if (a.kind === 'merchant') return button('buy', 'Handshake', 'gold');
  if (a.kind !== 'pack') return button('take', 'ArrowDown');
  return button('give', 'ArrowRightLeft') +
    (item.unidentified ? button('identify', 'Sparkles') : button('use', 'Check') +
      (canSell && item.price ? button('sell', 'Scale') : ''));
}
function card(a, item, canSell) {
  const details = item.unidentified ? 'Unidentified' : [item.category, item.rarity].join(' · ');
  return `<div class="vault-line">
    <i class="vault-qty">${item.quantity}×</i>
    <div class="grow"><b>${h(item.name)}</b>
    <small>${h(details)}${item.weight ? ' · ' + item.weight + ' lb' : ''}${item.price != null ? ' · ' + coins(item.price) + ' each' : ''}</small>
    ${item.description ? `<p class="prose">${h(item.description)}</p>` : ''}</div>
    <div class="row wrap vault-actions">${itemActions(a, item, canSell)}</div></div>`;
}
function receipts(view) {
  const rows = view.requests.filter((r, i) => r.status === 'Pending' || i < 10);
  return `<section class="vault-receipts panel"><h3>My requests</h3>${
    rows.map((r) => `<div class="vault-line">
      <div class="grow">${h(r.label)}<small>${h(new Date(r.at).toLocaleString())}</small></div>
      <span class="vault-state" data-state="${r.status}">${r.status}</span>
      ${r.status === 'Pending' ? action('cancel', 'Cancel', 'X', r.id, 'subtle') : ''}
    </div>`).join('') || '<p class="muted">Your last ten requests and any awaiting a decision will appear here.</p>'
  }</section>`;
}

// This module only receives the server projection. The DM catalogue, treasure
// tables and venue material are supplied separately on the host's route.
export function mountMarket(element, view, send) {
  if (!view) {
    element.innerHTML = `<article class="wide narrow">${empty('Backpack', 'Bring a character', 'Add a character on the Character tab or ask the host to assign your existing one.')}</article>`;
    return;
  }
  const last = $('.market-page', element);
  const all = [view.purse, view.party, ...view.shops];
  const merchants = view.shops.filter((a) => a.kind === 'merchant' && a.buyback);
  const active = all.find((a) => a.id === last?.dataset.account && last.dataset.hero === view.characterId)
    || view.shops[0] || view.purse;
  const root = document.createElement('article');
  root.className = 'wide narrow market-page';
  root.dataset.hero = view.characterId;
  element.replaceChildren(root);
  let busy = false;
  function show(a, message = '') {
    root.dataset.account = a.id;
    root.innerHTML = `<div class="page-title"><div><small class="caps">${h(view.name)}</small><h1>Pack &amp; market</h1></div>
      <div class="vault-total"><small>My purse</small><strong>${coins(view.purse.balance)}</strong></div></div>
      <small>These items and coins stay in Lorekeep. Your DM reviews every request. Update your D&amp;D Beyond sheet separately.</small>
      <div class="vault-counters">${all.map((r) => action('open',
        r.kind === 'pack' ? 'My pack' : r.name, glyph[r.kind], r.id, r === a ? 'on' : '')).join('')}</div>
      <section class="panel vault-content">
        <div class="row spread wrap">
          <div class="grow"><small class="caps">${kind[a.kind]}</small><h2>${h(a.name)}</h2>
          <small>${a.kind === 'merchant' ? (a.buyback ? 'Buys identified goods at ' + a.buyback + '% of base value.' : 'Sales only.') : coins(a.balance) + ' · ' + a.items.length + ' stacks'}</small></div>
          ${a.kind === 'pack' ? action('deposit', 'Send coins', 'ArrowRightLeft')
            : a.balance ? action('withdraw', 'Request coins', 'Scale') : ''}
        </div>
        ${a.items.map((i) => card(a, i, merchants.length)).join('') || '<p class="muted">No items here yet.</p>'}
      </section>
      <div class="vault-feedback" role="status">${h(message)}</div>
      ${receipts(view)}`;
  }
  function status(message) {
    const box = $('.vault-feedback', root);
    box.textContent = message;
    box.scrollIntoView({ block: 'nearest' });
  }
  async function submit(payload) {
    if (busy) return;
    busy = true;
    const pending = $('.market-order button[type=submit]', root);
    if (pending) pending.disabled = true;
    try {
      const current = await send({ ...payload, characterId: view.characterId });
      if (!root.isConnected) return;
      mountMarket(element, current, send);
      const box = $('.vault-feedback', element);
      if (box) {
        box.textContent = payload.type === 'cancel' ? 'Request cancelled.' : 'Sent to your DM for review.';
        box.scrollIntoView({ block: 'nearest' });
      }
    } catch (error) {
      const feedback = $('.market-order [role=alert]', root);
      if (feedback) feedback.textContent = error.message;
      else status(error.message);
    } finally {
      busy = false;
      if (pending) pending.disabled = false;
    }
  }
  function order(b, type, a, item) {
    const money = type === 'deposit' || type === 'withdraw';
    const targets = type === 'sell' ? merchants.filter((m) => quote(m, item, true) > 0) :
      ['give', 'deposit'].includes(type) ? [view.party, ...view.recipients] : [a];
    if (!targets.length) return status('No open shop offers a copper piece for this item.');
    const form = document.createElement('form');
    form.className = 'market-order';
    const num = type === 'identify' ? item.quantity : 1;
    const max = money ? MAX_COPPER : item.quantity;
    form.innerHTML = `<h3>${verbs[type]} ${h(item?.name || '')}</h3>
      <div class="row wrap">
        ${type === 'identify' ? '' : input('quantity', money ? 'Amount' : 'Quantity', num,
          `type="number" inputmode="numeric" min="1" max="${max}" required`)}
        ${money ? select('unit', 'Coin', Object.keys(denominations).map((k) => opt(k, k, 'gp')).join('')) : ''}
        ${['sell', 'give', 'deposit'].includes(type) ? select('target', 'To', options(targets)) : ''}
      </div>
      <output aria-live="polite"></output><small role="alert"></small>
      <div class="row wrap"><button type="submit" class="gold">Send request</button>${action('close', 'Cancel', 'X', '', 'subtle')}</div>`;
    b.closest('.vault-line,.vault-content > .row').after(form);
    const values = () => {
      const fields = Object.fromEntries(new FormData(form));
      const target = targets.find((m) => m.id === fields.target) || targets[0];
      const quantity = money ? +fields.quantity * denominations[fields.unit] : +(fields.quantity || num);
      const unit = type === 'sell' ? quote(target, item, true) : type === 'buy' ? item.price : 0;
      return { type, accountId: target.id, itemId: item?.id || '', quantity, unit };
    };
    form.oninput = () => {
      const { quantity, unit } = values();
      $('output', form).textContent = money ? coins(quantity) :
        type === 'identify' ? 'Reveal the identity of this stack to its owner.' :
        type === 'use' ? 'Remove ' + quantity + ' from your pack once approved.' :
        unit ? 'Total · ' + coins(unit * quantity) : 'No coins exchanged.';
    };
    form.onsubmit = (event) => {
      event.preventDefault();
      submit(values());
    };
    form.oninput();
    form.scrollIntoView({ block: 'nearest' });
    $('input,button', form)?.focus({ preventScroll: true });
  }
  root.onclick = (event) => {
    const b = event.target.closest('[data-market]');
    if (!b || busy) return;
    const { market: cmd, key } = b.dataset;
    const a = all.find((a) => a.id === root.dataset.account);
    $('.market-order', root)?.remove();
    $('.vault-feedback', root).textContent = '';
    if (cmd === 'close') return;
    if (cmd === 'open') return show(all.find((r) => r.id === key));
    if (cmd === 'cancel') return submit({ type: cmd, requestId: key });
    order(b, cmd, a, a.items.find((i) => i.id === key));
  };
  show(active);
}
