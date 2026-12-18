import { createRequire } from 'node:module';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';
import { emberseaCampaign } from '../public/embersea.mjs';
const dir = await mkdtemp(join(tmpdir(), 'lorekeep-crowns-'));
const store = await openStore({ file: join(dir, 'map.sqlite'), seed: () => emberseaCampaign() });
const server = await createCampaignServer(store);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const b = await createRequire(import.meta.url)('playwright').chromium.launch({
  channel: 'chrome',
  headless: true,
});
const p = await b.newPage({ viewport: { width: 1370, height: 875 } });
const errors = [];
p.setDefaultTimeout(5000);
p.on('pageerror', (err) => errors.push(err.message));
const q = (s) => p.locator(s);
const act = (key, root = '') =>
  q(root + ' [data-do="' + key + '"]')
    .first()
    .click();
const close = () => act('close', 'dialog');
const submit = () => q('dialog [type=submit]').click();
const field = (k) => q('dialog [name="' + k + '"]');
const live = () => store.read().campaigns[0];
const crest = (key) => q('.realm-marker[data-id="' + key + '"]').click();
const layer = () => act('realmLayer');
const open = () => p.goto('http://127.0.0.1:' + server.address().port + '/');
try {
  await open();
  await layer();
  assert.equal(await q('.realm-marker').count(), 5);
  assert.equal(await q('.pin:visible').count(), 0);
  assert.equal(await q('.realm-dot').count(), 55);
  await q('.realm-dot[aria-label="The Nine Wakes"]').click();
  assert.equal(await q('#site-floor option').count(), 4);
  await close();
  await crest('crownlands');
  assert.match(await q('dialog').innerText(), /Palace of Bells/);
  await act('kingdomEdit', 'dialog');
  await field('ruler').fill('Lady Oriel');
  await field('notes').fill('Keep the moth key private.');
  await field('device').selectOption('moon');
  await field('colour').selectOption('violet');
  await field('tie0').selectOption('At war');
  await submit();
  await q('.realm-banner').waitFor();
  assert.equal(
    live()
      .kingdoms.find((k) => k.id === 'frostmarch')
      .relations.find((t) => t.id === 'crownlands').status,
    'At war',
  );
  await p.reload();
  await layer();
  await crest('crownlands');
  assert.match(await q('.realm-banner').innerText(), /Oriel/);
  await q('dialog [data-key=palace-of-bells]').click();
  assert((await q('#site-floor option').count()) > 1);
  await close();
  await act('bars');
  assert.equal(await q('.site-index button').count(), 20);
  await q('#site-kind').selectOption('Districts');
  assert.equal(await q('.site-index [data-key^="realm-quarter-"]').count(),17);
  await q('#site-kind').selectOption('Inns');
  for(const key of ['hotel','adventurer','seaside'])
    assert.equal(await q('.site-index [data-key="'+key+'"]').count(),1,key);
  await q('#site-kind').selectOption('Royal courts');
  assert.equal(await q('.site-index button').count(), 5);
  await q('#site-kind').selectOption('Bars');
  await q('#site-find').fill('last encore');
  await q('.site-index button').click();
  await q('.bar-item input').first().fill('4');
  await q('.bar-item input').last().fill('3');
  assert.equal(await q('.tab-total').innerText(), '6 sp 5 cp');
  await act('enterSite', 'dialog');
  await q('.stage canvas[tabindex]').waitFor();
  assert(live().interiors.some((p) => p.atlasTemplate === 'last-encore'));
  await act('barTab');
  await q('.tavern-card details summary').click();
  assert.match(await q('dialog').innerText(), /mirrors/);
  await close();
  await q('header [data-do=nav][data-id=atlas]').click();
  if (!(await q('.realm-marker').count())) await layer();
  await act('kingdomNew');
  await field('name').fill('The Eighth Isle');
  const target = live().entries.find((e) => e.atlasKey === 'golden-acre');
  await field('capital').selectOption(target.id);
  await submit();
  await q('.realm-guide').waitFor();
  assert.equal(await q('.realm-marker').count(), 6);
  assert(
    !live()
      .kingdoms.find((k) => k.id === 'crownlands')
      .sites.includes(target.id),
  );
  await q('dialog [data-section=Bars]').click();
  assert.equal(await field('locationId').inputValue(), target.id);
  assert.equal(await q('.map-card').count(), 20);
  await field('staff').uncheck();
  await field('name').fill('Plover and Crow');
  await submit();
  await q('.stage canvas[tabindex]').waitFor();
  assert(live().interiors.some((p) => p.venueTemplate && p.locationId === target.id));
  assert(live().entries.every((e) => e.type === 'location'));
  await q('header [data-do=nav][data-id=atlas]').click();
  if (!(await q('.realm-marker').count())) await layer();
  await act('bars');
  assert.equal(await q('.site-index button').count(), 21);
  await q('#site-find').fill('Plover and Crow');
  assert.equal(await q('.site-index button').count(), 1);
  assert.equal(await q('.site-index button').getAttribute('data-do'), 'openInterior');
  await close();
  await q('.realm-marker[aria-label="The Eighth Isle"]').click();
  await act('kingdomDelete', 'dialog');
  await submit();
  await q('.realm-guide').waitFor();
  assert.equal(live().kingdoms.length, 5);
  assert(live().interiors.some((p) => p.venueTemplate && p.locationId === target.id));
  await close();
  await p.setViewportSize({ width: 390, height: 844 });
  await crest('briarwood');
  assert(await q('dialog .modal-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await close();
  await layer();
  assert.equal(await q('.realm-marker').count(), 0);
  await act('player', 'header');
  await q('.atlas.veiled').waitFor();
  assert.equal(await q('.realm-marker,[data-do=realmLayer],.realm-regions').count(), 0);
  assert.doesNotMatch(await q('#page').innerText(), /Lady Oriel|moth key|Rimehall|Last Encore|Winter Hare/);
  assert.deepEqual(errors, []);
  console.log(
    'PASS Kingdom territory, two-way diplomacy, bars and billing, new court maps, custom venues, save and reload, mobile and DM privacy',
  );
} finally {
  await b.close();
  server.close();
  store.close();
  await rm(dir, { recursive: true, force: true });
}
