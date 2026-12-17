import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';
import { makePlan } from '../public/interiors/model.mjs';
import { createCampaign } from '../public/shared.mjs';
const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lVN4AAAAASUVORK5CYII=';
async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-table-'));
  const store = await openStore({ file: join(dir, 'test.sqlite') });
  const initial = store.read(),
    c = initial.campaigns[0],
    { plan, entries } = makePlan('inn');
  c.notes = 'PRIVATE JOURNAL';
  c.interiors = [plan];
  c.entries.push(...entries);
  c.entries[0].secret = 'PRIVATE CODE';
  plan.floors[0].objects[0].note = 'PRIVATE STAIR';
  c.entries.push({
    id: 'hero',
    type: 'character',
    name: 'Ash',
    classLevel: 'Ranger 4',
    ac: 15,
    maxHp: 20,
    notes: 'PRIVATE LETTER',
    secret: 'PRIVATE PLOT',
    summary: 'A friend',
    tags: [],
    visible: false,
    beyond: 'https://www.dndbeyond.com/characters/123',
  });
  const fighter = {
    id: 'f',
    entryId: 'hero',
    name: 'PRIVATE ALIAS',
    hp: 12,
    maxHp: 20,
    ac: 15,
    initiative: 15,
    conditions: ['PRIVATE CONDITION'],
  };
  c.combat.combatants = [fighter, { ...fighter, id: 'g', entryId: entries[0].id, name: 'PRIVATE BOSS' }];
  initial.campaigns.push(createCampaign('UNRELATED', 'OTHER REGION', png));
  store.write(initial);
  const asset = store.read().campaigns[1].map;
  const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((r) => server.close(r));
    store.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (origin, path, method = 'GET', body, cookie, headers = {}) => {
    const r = await fetch(origin + path, {
      method,
      headers: { origin, 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const raw = await r.text();
    return {
      status: r.status,
      headers: r.headers,
      raw,
      json: raw && r.headers.get('content-type')?.includes('json') ? JSON.parse(raw) : null,
      cookie: r.headers.get('set-cookie')?.split(';')[0],
    };
  };
  const manage = async (action, extras = {}) =>
    request(base, '/api/room', 'POST', { action, campaignId: c.id, ...extras });
  const settings = { scene: null, combat: false, discord: '' };
  const preview = await manage('status');
  assert.equal(preview.json.running, false);
  const started = await manage('start', { ...settings, address: '127.0.0.1' });
  assert.equal(started.status, 200);
  const origin = started.json.origin;
  const guest = (...args) => request(origin, ...args);
  const invite = async (role = 'player', characterId = '') => {
    const issued = await manage('invite', { name: 'Guest', role, characterId });
    assert.equal(issued.status, 200);
    const joined = await guest('/api/join', 'POST', { token: issued.json.token });
    assert.equal(joined.status, 200);
    assert.match(joined.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
    assert.equal(joined.json.role, role);
    return { id: issued.json.members.at(-1).id, token: issued.json.token, cookie: joined.cookie };
  };
  return { guest, manage, invite, settings, store, plan, asset, base, origin, request };
}
test('HTTPS proxy requires the configured origin and issues a secure host-only cookie', async (t) => {
  const { manage, settings, request } = await setup(t);
  await manage('stop');
  const origin = 'https://table.example.test';
  const started = await manage('start', { ...settings, address: 'https', origin });
  assert.equal(started.status, 200);
  assert.equal(started.json.origin, origin);
  const local = 'http://127.0.0.1:' + started.json.port;
  const issued = await manage('invite', { name: 'Guest', role: 'player', characterId: '' });
  const redeem = (from) =>
    request(local, '/api/join', 'POST', { token: issued.json.token }, null, { origin: from });
  assert.equal((await redeem(local)).status, 403);
  const result = await redeem(origin);
  assert.equal(result.status, 200);
  assert.match(
    result.headers.get('set-cookie'),
    /^__Host-lorekeep=.*; Path=\/; HttpOnly; SameSite=Strict; Max-Age=43200; Secure$/,
  );
  assert.equal((await request(local, '/api/table', 'GET', undefined, result.cookie, { origin })).status, 200);
});
test('Guests need an invitation and only receive the published scene and their own sheet', async (t) => {
  const { guest, invite, manage, plan, settings, asset, store } = await setup(t);
  assert.equal((await guest('/api/table')).status, 401);
  const { token, cookie } = await invite('player', 'hero');
  assert.equal((await guest('/api/join', 'POST', { token })).status, 401);
  assert.equal(
    (await guest('/api/join', 'POST', { token }, null, { origin: 'https://other.invalid' })).status,
    403,
  );
  for (const path of [
    '/api/state',
    '/api/backup',
    '/api/export/example',
    '/api/assistant',
    '/api/settings/ai',
    '/api/room',
    '/api/health',
    asset,
    '/art/coast.png',
  ]) {
    assert([403, 404].includes((await guest(path, 'GET', undefined, cookie)).status), path);
  }
  for (const path of ['/api/state', '/api/room', '/api/assistant', '/api/settings/ai', '/api/backup']) {
    assert.equal(
      (await guest(path, path === '/api/state' ? 'PUT' : 'POST', { action: 'invite' }, cookie)).status,
      403,
    );
  }
  const get = () => guest('/api/table', 'GET', undefined, cookie);
  const first = await get();
  assert.equal(first.json.sheet.name, 'Ash');
  assert.equal(first.json.scene, null);
  assert.equal(first.json.combat, null);
  assert.doesNotMatch(first.raw, /PRIVATE|UNRELATED|Bram Alder|Copper Lantern|journal|revision|notes/);
  const opts = { ...settings, combat: true, scene: { type: 'floor', bid: plan.id, fid: plan.floors[0].id } };
  assert.equal((await manage('publish', opts)).status, 200);
  const next = await get();
  assert.equal(next.json.combat.own.hp, 12);
  assert.equal(next.json.combat.order.length, 1);
  assert.match(next.raw, /Copper Lantern/);
  assert.doesNotMatch(next.raw, /PRIVATE|UNRELATED|Guest rooms|Bram Alder|Cellar/);
  const state = store.read();
  state.campaigns[0].notes = 'PRIVATE changed';
  store.write(state);
  assert.equal(
    (await guest('/api/table', 'GET', undefined, cookie, { 'If-None-Match': next.headers.get('etag') }))
      .status,
    304,
  );
  await manage('publish', { ...settings, scene: { type: 'map', mapId: 'main' } });
  for (const path of [
    '/art/coast.png',
    '/art/coast-terrain.png',
    '/art/embersea.png',
    '/art/embersea-terrain.png',
    '/art/reaches.png',
    '/art/reaches-cover.png',
    '/art/reaches-terrain.png',
    '/reaches.mjs',
    '/atlas/reaches/index.mjs',
    '/atlas/reaches/lore.mjs',
    '/atlas/reaches/geography.mjs',
    '/reaches-roads.mjs',
    '/interiors/reaches-scenes.mjs',
    '/interiors/reaches-spans.mjs',
    '/meridian-lore.mjs',
    '/npc-locations.mjs',
    '/npc-roster.mjs',
    '/interiors/district-plans.mjs',
    '/interiors/district-art.mjs',
    '/interiors/district-art-trade.mjs',
    '/interiors/district-ui.mjs',
    '/embersea.mjs',
    asset,
  ]) {
    assert([403, 404].includes((await guest(path, 'GET', undefined, cookie)).status), path);
  }
  const dark = await guest('/api/table', 'GET', undefined, cookie, { 'If-None-Match': next.headers.get('etag') });
  assert.equal(dark.status,200);
  const cached = await guest('/api/table','GET',undefined,cookie,{'If-None-Match':dark.headers.get('etag')});
  assert.equal(cached.status,304);
  assert.equal(cached.headers.get('etag'),dark.headers.get('etag'));
  assert.equal(dark.json.scene.map, '');
  assert.equal(dark.json.scene.entries.length, 0);
  assert.doesNotMatch(dark.raw, /Whitepeak|Alderhold|coast\.png/);
  assert.doesNotMatch(
    (await guest('/api/table', 'GET', undefined, (await invite()).cookie)).raw,
    /Ranger 4|Bram Alder|dndbeyond.com|PRIVATE/,
  );
  assert.equal(
    (await manage('publish', { ...settings, discord: 'https://unrelated.invalid/abc' })).status,
    400,
  );
});
test('A player can create or refresh their own reviewed stats and cannot claim another record or edit DM data', async (t) => {
  const { guest, invite, manage, store } = await setup(t);
  const { id, cookie } = await invite();
  const get = async () => (await guest('/api/table', 'GET', undefined, cookie)).json;
  const save = (version, sheet) => guest('/api/sheet', 'PUT', { version, sheet }, cookie);
  const sheet = {
    name: 'Sybil',
    beyond: 'https://ddb.ac/characters/943/abc?secret=1',
    scores: [10, 17, null, null, 11, 12],
    maxHp: 20,
    ac: 14,
    face: 2,
  };
  const { version } = await get();
  for (const extra of [
    { id: 'hero' },
    { role: 'dm' },
    { visible: true },
    { secret: 'test' },
    { notes: 'no' },
    { portrait: 'file' },
  ]) {
    assert.equal((await save(version, { ...sheet, ...extra })).status, 403);
  }
  assert.equal((await save(version, { ...sheet, beyond: 'https://other.invalid/' })).status, 400);
  const saved = await save(version, sheet);
  assert.equal(saved.status, 200);
  const current = saved.json.sheet;
  assert.equal(current.beyond, 'https://www.dndbeyond.com/characters/943');
  assert.equal((await save(version, sheet)).status, 409);
  assert.equal(store.read().campaigns[0].entries.at(-1).visible, false);
  assert.equal((await save(saved.json.version, { ...sheet, maxHp: 33 })).status, 200);
  assert.equal((await get()).sheet.maxHp, 33);
  const stale = (await get()).version;
  await manage('update', { id, role: 'player', characterId: 'hero' });
  assert.equal((await save(stale, sheet)).status, 409);
  await save((await get()).version, { name: 'Ash the Elder', maxHp: 40 });
  const changed = store.read().campaigns[0].entries.find((e) => e.id === 'hero');
  assert.equal(changed.secret, 'PRIVATE PLOT');
  assert.equal(changed.maxHp, 40);
  assert.equal(store.read().campaigns[0].combat.combatants[0].hp, 12);
  assert(!JSON.stringify(store.read()).includes(cookie.split('=')[1]));
});
test('Co-DMs can run one campaign, without host privileges. Live demotion and removal affect existing sessions', async (t) => {
  const { guest, invite, manage, asset, store } = await setup(t);
  const { id, cookie } = await invite('dm');
  const read = () => guest('/api/state', 'GET', undefined, cookie);
  const write = (v) => guest('/api/state', 'PUT', v, cookie);
  const view = await read();
  const catalogue = () => guest('/meridian-lore.mjs', 'GET', undefined, cookie);
  assert.equal((await guest('/meridian-lore.mjs')).status, 403);
  const guide = await catalogue();
  assert.equal(guide.status, 200);
  assert.match(guide.raw, /reachSites/);
  assert.match(guide.raw, /Wintercrown/);
  assert.match(guide.raw, /Umberlog/);
  for (const path of ['/atlas/reaches/index.mjs','/atlas/reaches/lore.mjs',
    '/atlas/reaches/geography.mjs','/reaches.mjs','/interiors/reaches-scenes.mjs',
    '/art/reaches-terrain.png','/art/reaches.png','/art/reaches-cover.png']) {
    assert.equal((await guest(path,'GET',undefined,cookie)).status,200,path);
  }
  assert.match(view.raw, /PRIVATE JOURNAL/);
  assert.doesNotMatch(view.raw, /UNRELATED/);
  assert.equal(view.json.campaigns.length, 1);
  assert.equal((await guest('/api/room', 'POST', { action: 'invite', role: 'dm' }, cookie)).status, 403);
  assert.equal((await guest('/api/assistant', 'POST', {}, cookie)).status, 404);
  assert.equal((await guest('/api/settings/ai', 'POST', {action:'enable'}, cookie)).status, 404);
  assert.equal((await guest(asset, 'GET', undefined, cookie)).status, 404);
  assert.equal((await write({ ...store.read(), revision: view.json.revision })).status, 403);
  const elsewhere = store.read();
  elsewhere.campaigns[1].notes = 'An edit to another campaign';
  store.write(elsewhere);
  assert.equal((await read()).json.revision, view.json.revision);
  const other = structuredClone(view.json);
  other.campaigns[0].map = asset;
  assert.equal((await write(other)).status, 403);
  view.json.campaigns[0].notes = 'Updated by the co-DM';
  assert.equal((await write(view.json)).status, 200);
  assert.equal(store.read().campaigns[0].notes, 'Updated by the co-DM');
  assert.equal(store.read().campaigns[1].name, 'UNRELATED');
  assert.equal(store.read().campaigns[1].notes, 'An edit to another campaign');
  await manage('update', { id, role: 'player', characterId: '' });
  assert.equal((await read()).status, 403);
  assert.equal((await catalogue()).status, 403);
  assert.equal((await write(view.json)).status, 403);
  assert.equal((await guest('/api/table', 'GET', undefined, cookie)).status, 200);
  await manage('update', { id, role: 'dm', characterId: '' });
  assert.equal((await read()).status, 200);
  await manage('remove', { id });
  assert.equal((await read()).status, 401);
  const replacement = await invite();
  assert.equal((await guest('/api/logout', 'POST', {}, replacement.cookie)).status, 200);
  assert.equal((await guest('/api/table', 'GET', undefined, replacement.cookie)).status, 401);
  await manage('stop');
  assert.equal((await manage('status')).json.running, false);
});
