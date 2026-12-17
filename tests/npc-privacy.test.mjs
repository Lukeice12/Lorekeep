import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createCampaignServer } from '../server.mjs';
import { createAccess } from '../lib/access.mjs';
import { playerView, updateSheet } from '../lib/players.mjs';
import { callTool } from '../lib/tools.mjs';
import { directPrompt } from '../public/assistant.mjs';
import { makeNPC, presets } from '../public/interiors/people.mjs';
import { presets as portraits } from '../public/interiors/player-presets.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';
import { detail } from '../public/records.mjs';
import { createCampaign, findEntries } from '../public/shared.mjs';
import { projectTable } from '../public/table.mjs';

const member = { id: 'guest', name: 'Rae', characterId: 'hero' };
const settings = { combat: true, scene: { type: 'floor', bid: 'inn', fid: 'hall' }, discord: '' };
const shared = { id: 'ally', type: 'npc', name: 'Brin', summary: 'Knows the river.' };
function example() {
  const c = createCampaign('Crossing', 'Vale');
  const npc = {
    ...makeNPC(2), ...shared, visible: true, met: true, notes: 'PRIVATE notes',
    actions: 'PRIVATE action', skills: 'PRIVATE skill', secret: 'PRIVATE history',
  };
  const hidden = { ...makeNPC(3), id: 'hidden', name: 'PRIVATE foe' };
  const hero = { id: 'hero', type: 'character', name: 'Fran', visible: false, maxHp: 28, ac: 13 };
  c.entries = [npc, hidden, hero];
  const objects = [npc, hidden].map(({ id }) => ({
    id: 'token-' + id, entryId: id, kind: 'token', x: 5, y: 7, w: 1, h: 1, angle: 0,
    note: 'PRIVATE token', hp: 83, scores: npc.scores,
  }));
  c.interiors = [{ id: 'inn', name: 'Inn', width: 20, height: 20, floors: [{ id: 'hall', name: 'Hall', objects }] }];
  const actor = {
    id: 'a', entryId: npc.id, name: 'PRIVATE alias', hp: 87, maxHp: 94, ac: 23, initiative: 31,
    conditions: ['PRIVATE condition'],
  };
  c.combat.combatants = [
    actor,
    { ...actor, id: 'b', entryId: hidden.id },
    { ...actor, id: 'c', entryId: hero.id, hp: 19, maxHp: 28, ac: 13, initiative: 8 },
  ];
  return c;
}

test('Sharing a met NPC reveals its description and token, with stats confined to DM views', () => {
  const c = example(), npc = c.entries[0];
  const table = projectTable(c, 'main');
  assert.deepEqual(table.entries, [{ ...shared, visible: true }]);
  const floor = projectInterior(c, 'inn', 'hall');
  assert.deepEqual(floor.entries, [{ ...shared, visible: true, face: npc.face }]);
  assert.equal(floor.interiors[0].floors[0].objects.length, 1);
  assert.doesNotMatch(JSON.stringify(floor), /PRIVATE|"hp"|"scores"/);
  const player = detail(c, npc, true);
  assert.match(player, /Knows the river/);
  assert.doesNotMatch(player, /npc-stats|PRIVATE|Live HP|Passive|Speed/);
  assert.match(detail(c, npc), /87 \/ 94/);
  assert.match(detail(c, npc), /PRIVATE action/);
  assert.deepEqual(findEntries([npc], 'PRIVATE', true), []);
  const store = { read: () => ({ campaigns: [c], revision: 1 }) };
  const args = { campaignId: c.id, audience: 'players', entryId: npc.id };
  assert.deepEqual(callTool(store, 'get_entry', args).entry, shared);
  const prompt = directPrompt(c, { safe: true, question: 'Recap', focus: npc.id });
  assert.match(prompt, /Knows the river/);
  assert.doesNotMatch(prompt, /PRIVATE|maxHp|armorClass|abilities/);
});

test('Players keep their own sheet and combat stats while NPC stat edits leave the payload unchanged', () => {
  const c = example();
  const view = playerView(c, member, settings);
  assert.deepEqual(view.entries, [shared]);
  assert.equal(view.sheet.maxHp, 28);
  assert.deepEqual(view.combat.own, { hp: 19, maxHp: 28, ac: 13, initiative: 8 });
  assert.deepEqual(view.combat.order, [
    { name: 'Brin', mine: false, active: true },
    { name: 'Fran', mine: true, active: false },
  ]);
  const before = JSON.stringify(view);
  assert.doesNotMatch(before, /PRIVATE/);
  Object.assign(c.entries[0], { ac: 99, maxHp: 350, scores: [1, 2, 3, 4, 5, 6], skills: 'Changed' });
  Object.assign(c.combat.combatants[0], { hp: 1, ac: 2, maxHp: 3, initiative: 4, conditions: [] });
  assert.equal(JSON.stringify(playerView(c, member, settings)), before);
});

test('Neither a new assignment nor a stale assignment can make a shared or hidden NPC a player character', () => {
  const c = example();
  for (const characterId of ['ally', 'hidden']) {
    const stale = { ...member, characterId };
    assert.throws(() => createAccess().manage(c, { ...stale, action: 'invite', role: 'player' }), /character/);
    const view = playerView(c, stale, settings);
    assert.equal(view.sheet, null);
    assert.equal(view.combat.own, null);
    assert.deepEqual(view.combat.order, [{ name: 'Brin', mine: false, active: true }]);
    assert.throws(() => updateSheet(c, stale, { version: view.version, sheet: { name: 'Claim' } }), /assignment/);
  }
});

test('The guest portrait picker receives face indexes only, before joining and after each role change', async (t) => {
  assert.deepEqual(portraits, presets.map(({ face }) => ({ face })));
  const c = example();
  const store = { read: () => ({ campaigns: [c], revision: 1 }), revision: () => 1 };
  const server = await createCampaignServer(store, undefined, undefined, { guestPort: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const host = 'http://127.0.0.1:' + server.address().port;
  const post = async (origin, path, body) => {
    const r = await fetch(origin + path, {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    assert.equal(r.status, 200);
    return r;
  };
  const manage = async (action, opts) =>
    (await post(host, '/api/room', { campaignId: c.id, action, ...opts })).json();
  const { origin } = await manage('start', { ...settings, address: '127.0.0.1' });
  const path = '/interiors/npc-presets.mjs';
  const safe = await readFile(new URL('../public/interiors/player-presets.mjs', import.meta.url), 'utf8');
  const full = await readFile(new URL('../public/interiors/npc-presets.mjs', import.meta.url), 'utf8');
  const get = async (endpoint, cookie) => {
    const r = await fetch(origin + endpoint, { headers: cookie ? { cookie } : {} });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('cache-control'), /no-store/);
    return r.text();
  };
  assert.equal(await get(path), safe);
  assert.doesNotMatch(await get('/interiors/people.mjs'), /House round|Bram Alder/);
  const { token, members } = await manage('invite', { name: member.name, role: 'player' });
  const joined = await post(origin, '/api/join', { token });
  const cookie = joined.headers.get('set-cookie').split(';')[0];
  assert.equal(await get(path, cookie), safe);
  // The host may be serving files from a case-insensitive filesystem.
  const mixedCase = await fetch(origin + '/interiors/NPC-Presets.mjs?v=1', { headers: { cookie } });
  if (mixedCase.ok) assert.equal(await mixedCase.text(), safe);
  else assert([403, 404].includes(mixedCase.status));
  const view = JSON.parse(await get('/api/table', cookie));
  assert.deepEqual(view.entries, [shared]);
  assert.equal(view.combat.own, null);
  assert.doesNotMatch(JSON.stringify(view), /PRIVATE|"hp"|"ac"|"scores"|"initiative"/);
  const setRole = (role) => manage('update', { id: members[0].id, characterId: '', role });
  await setRole('dm');
  assert.equal(await get(path, cookie), full);
  await setRole('player');
  assert.equal(await get(path, cookie), safe);
});
