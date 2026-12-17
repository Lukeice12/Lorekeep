import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';
import { createDiscordReader } from '../lib/discord.mjs';
import { upsertFighter } from '../public/combat.mjs';
import { makeSeed } from '../seed.mjs';
import {
  validMessageId,
  parseAvrae,
  commandFor,
  createRoll,
  recordRoll,
  playerRolls,
  submitRoll,
  reviewRoll,
  applyInitiative,
  validateRolls,
} from '../public/rolls.mjs';

function seed() {
  const c = makeSeed();
  for (const id of ['lark', 'fox'])
    c.entries.push({
      id,
      type: 'character',
      name: id,
      notes: '',
      secret: '',
      summary: '',
      tags: [],
      visible: false,
      initiativeBonus: 3,
      maxHp: 12,
      ac: 17,
      resources: { hp: 9, focus: 'Moonlight', conditions: ['Dazed'] },
    });
  createRoll(c, { characterId: 'fox', kind: 'check', arg: 'perception', prompt: 'PRIVATE gate', dc: 19 });
  createRoll(c, { characterId: 'lark', kind: 'initiative', prompt: 'Your turn', dc: 16 });
  return c;
}
const lark = { role: 'player', characterId: 'lark' };
const env = {
  LOREKEEP_DISCORD_TOKEN: 'TEST_TOKEN',
  LOREKEEP_DISCORD_DICE_BOT_ID: '888',
  LOREKEEP_DISCORD_CHANNEL_ID: '999',
};
const message = {
  id: '111',
  timestamp: '2025-03-01T10:00:00Z',
  channel_id: '999',
  author: { bot: true, id: '888' },
  content: 'SECRET <@1948> 1d20 (15) + 2 = **17**',
};
test('Avrae command generation and conservative parsing of a single total', () => {
  assert.equal(parseAvrae(message.content), 17);
  assert.equal(parseAvrae('**Total:** `−13`'), -13);
  assert.equal(parseAvrae('**Total:** 0'), 0);
  for (const sample of [
    '<@1234> three rolls',
    '1d20 (6) + 2',
    '= 10\n= 15',
    '=5.2',
    'Total: 7+5',
    '= 12345678',
  ])
    assert.equal(parseAvrae(sample), null);
  assert.equal(commandFor('check', 'animal handling'), '!check "animal handling"');
  assert.equal(commandFor('save', 'dexterity'), '!save dexterity');
  assert.equal(commandFor('roll', '2d8+6'), '!roll 2d8+6');
  assert.equal(commandFor('initiative', '-1'), '!roll 1d20-1');
  for (const arg of ['!roll @everyone', '1d6\n!import', '10000d6', 'd1', '0d8'])
    assert.throws(() => commandFor('roll', arg));
  assert(!validMessageId('123/x'));
});
test('Player submissions are character scoped and a DM must separately accept and apply initiative', () => {
  const c = seed(),
    [{ id }, other] = c.rolls;
  assert.equal(playerRolls(c, lark).length, 1);
  assert.deepEqual(playerRolls(c, { role: 'player', characterId: '' }), []);
  assert.doesNotMatch(JSON.stringify(playerRolls(c, lark)), /SECRET|PRIVATE|"dc":|fox/);
  for (const v of [
    { id: other.id, total: 7 },
    { id, total: 2.5 },
    { id, total: 15, source: 'Discord bot' },
  ])
    assert.throws(() => submitRoll(c, lark, v));
  submitRoll(c, lark, { id, total: 19 });
  assert.throws(() => submitRoll(c, lark, { id, total: 1 }));
  assert.throws(() => applyInitiative(c, id, upsertFighter));
  reviewRoll(c, id, 'Accepted');
  assert.equal(c.combat.combatants.length, 0);
  applyInitiative(c, id, upsertFighter);
  const [actor] = c.combat.combatants;
  assert.equal(actor.initiative, 19);
  assert.equal(actor.hp, 9);
  assert.equal(actor.focus, 'Moonlight');
  assert.throws(() => applyInitiative(c, id, upsertFighter));
  actor.hp = 5;
  const repeat = createRoll(c, { characterId: 'lark', kind: 'initiative' });
  recordRoll(c, repeat, 11, 'Discord bot', '612');
  reviewRoll(c, repeat, 'Accepted');
  applyInitiative(c, repeat, upsertFighter);
  assert.equal(c.combat.combatants.length, 1);
  assert.equal(c.combat.combatants[0].hp, 5);
  assert.equal(c.combat.combatants[0].initiative, 11);
  assert.throws(() => recordRoll(c, other.id, 5, 'Discord bot', '612'));
  validateRolls(c);
  for (const invalid of [
    { command: '!wrong' },
    { status: 'Requested' },
    { dc: 40000 },
    { applied: 'yes' },
    { result: { total: 'x' } },
  ])
    assert.throws(() => validateRolls({ rolls: [{ ...c.rolls[0], ...invalid }] }));
  assert.throws(() => validateRolls({ rolls: [...c.rolls, c.rolls[0]] }));
});
test('The reader is restricted to the configured author and channel and contains failures and throttling', async () => {
  let time = 0,
    count = 0;
  const fake = async (url, options) => {
    assert.equal(url, 'https://discord.com/api/v10/channels/999/messages?limit=25');
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bot TEST_TOKEN');
    count++;
    return Response.json([
      message,
      { ...message, author: { bot: false, id: '888' } },
      { ...message, channel_id: '111' },
      { ...message, webhook_id: '444' },
      { ...message, author: { bot: true, id: '404' } },
      { ...message, content: '11' },
      { ...message, id: '112', content: '', embeds: [{ fields: [{ name: 'Total', value: '5' }] }] },
    ]);
  };
  const read = createDiscordReader({ env, fetchImpl: fake, now: () => time });
  const { results } = await read();
  assert.deepEqual(
    results.map((m) => m.total),
    [17, 5],
  );
  assert.doesNotMatch(JSON.stringify(results), /SECRET|TOKEN|1948|888|999/);
  await assert.rejects(read(), (e) => e.status === 429);
  assert.equal(count, 1);
  await assert.rejects(createDiscordReader({ env: {}, fetchImpl: fake })(), (e) => e.status === 409);
  await assert.rejects(
    createDiscordReader({
      env,
      fetchImpl: async () => {
        throw Error('SECRET');
      },
    })(),
    (e) => e.status === 502 && !e.message.includes('SECRET'),
  );
  const limited = createDiscordReader({
    env,
    now: () => time,
    fetchImpl: async () => new Response('', { status: 429, headers: { 'retry-after': '90' } }),
  });
  await assert.rejects(limited(), (e) => e.status === 429);
  time += 20000;
  await assert.rejects(limited(), /Wait before/);
});
test('Private host is the only Discord reader. Guests can submit exactly one number on their assigned character.', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-rolls-'));
  const store = await openStore({ file: join(dir, 'test.sqlite'), seed });
  let count = 0;
  const server = await createCampaignServer(store, undefined, undefined, {
    guestPort: 0,
    discord: {
      env,
      fetchImpl: async () => {
        count++;
        return Response.json([message]);
      },
    },
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    store.close();
    await rm(dir, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = async (origin, path, body, cookie = '', source = origin) =>
    fetch(origin + path, {
      method: 'POST',
      headers: { origin: source, 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(body),
    });
  const c = store.read().campaigns[0],
    [{ id }, other] = c.rolls;
  const room = async (data) => (await post(base, '/api/room', { campaignId: c.id, ...data })).json();
  const { origin } = await room({
    action: 'start',
    address: '127.0.0.1',
    scene: null,
    combat: false,
    discord: '',
  });
  const joinSeat = async (role, characterId) => {
    const r = await room({ action: 'invite', name: role, role, characterId });
    const x = await post(origin, '/api/join', { token: r.token });
    return { cookie: x.headers.get('set-cookie').split(';')[0], id: r.members.at(-1).id };
  };
  const player = await joinSeat('player', 'lark'),
    dm = await joinSeat('dm', '');
  const read = async (path, cookie) => await fetch(origin + path, { headers: { cookie } });
  for (const cookie of [player.cookie, dm.cookie]) {
    assert(
      [403, 404].includes((await post(origin, '/api/discord/rolls', { action: 'read' }, cookie)).status),
    );
  }
  assert.equal((await read('/rolls-dm.mjs', player.cookie)).status, 403);
  assert.equal((await read('/rolls-dm.mjs', dm.cookie)).status, 200);
  assert.equal((await post(base, '/api/discord/rolls', { action: 'read' }, '', origin)).status, 403);
  assert.equal((await post(base, '/api/discord/rolls', { action: 'read', channel: 'other' })).status, 400);
  assert.equal(count, 0);
  const preview = await (await post(base, '/api/discord/rolls', { action: 'read' })).json();
  assert.equal(preview.results[0].total, 17);
  assert.equal(count, 1);
  const table = await (await read('/api/table', player.cookie)).json();
  assert.equal(table.rolls.length, 1);
  assert.doesNotMatch(JSON.stringify(table), /PRIVATE|SECRET|TEST_TOKEN/);
  assert.equal((await post(origin, '/api/rolls', { id: other.id, total: 17 }, player.cookie)).status, 403);
  assert.equal((await post(origin, '/api/rolls', { id, total: 17 }, dm.cookie)).status, 403);
  const res = await post(origin, '/api/rolls', { id, total: 17 }, player.cookie);
  assert.equal(res.status, 200);
  assert.equal((await res.json())[0].total, 17);
  assert.equal((await post(origin, '/api/rolls', { id, total: 15 }, player.cookie)).status, 403);
  assert.equal(store.read().campaigns[0].rolls[0].status, 'Submitted');
  await room({ action: 'update', id: player.id, role: 'player', characterId: 'fox' });
  const updated = await (await read('/api/table', player.cookie)).json();
  assert.equal(updated.rolls.length, 1);
  assert.equal(updated.rolls[0].id, other.id);
  assert.equal(count, 1);
});
