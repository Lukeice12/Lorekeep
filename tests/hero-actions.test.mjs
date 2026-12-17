import test from 'node:test';
import assert from 'node:assert/strict';
import { request as httpRequest } from 'node:http';
import { once } from 'node:events';
import { createCampaign } from '../public/shared.mjs';
import { sheetExpected } from '../public/hero-actions.mjs';
import { undoBattle, undoEvent } from '../public/battle.mjs';
import { tableServer, display } from './table-fixture.mjs';

const play = '/api/sheet/play', windowPath = '/api/sheet/window';
const hero = state => state.campaigns[0].entries[0];
const active = state => state.campaigns[0].combat.combatants.at(-1);
const damage = { action: 'damage', amount: 5 };
const slot = { action: 'slot', level: 1, value: 2 };
const feature = { action: 'feature', row: 0, name: 'Song', value: 1 };
const longRest = { action: 'longRest' };
const request = (sheet, command, actor) =>
  ({ characterId: sheet.id, ...command, expected: sheetExpected(sheet, command, actor) });
const guestRequest = (view, command) =>
  request(view.sheet, command, view.combat?.own && { ...view.resources, ...view.combat.own });

async function setup(t, inCombat = false) {
  const table = await tableServer();
  t.after(table.close);
  const state = table.store.read();
  Object.assign(hero(state).resources, { temporary: 2, exhaustion: 2, focus: 'PRIVATE SPELL' });
  hero(state).details = {
    slots: { 1: { used: 1, max: 3 }, 3: { max: 1 }, 9: { used: 1 } },
    features: [{ name: 'Song', max: 2 }], hitDice: '3d8', notes: 'My notes',
  };
  if (inCombat) {
    const combat = state.campaigns[0].combat;
    const actor = { id: 'hidden-alias', entryId: 'a', name: 'PRIVATE ALIAS', hp: 18, maxHp: 32, temporary: 3,
      initiative: 13, ac: 14, conditions: ['PRIVATE CONDITION'], focus: 'PRIVATE SPELL' };
    combat.combatants.push({ ...actor, id: 'earlier', hp: 4 }, actor);
    combat.turn = 2;
  }
  const other = createCampaign('Unrelated', 'Another world');
  other.entries = [structuredClone(hero(state))];
  state.campaigns.push(other);
  table.store.write(state);
  const { origin } = await table.start();
  const join = async (role, id = '') => table.joinSeat(await table.invite(role, id, role));
  const player = await join('player', 'a');
  const view = async () => (await table.guest('/api/table', null, player.cookie)).data;
  const host = (path, command) => table.send(table.base, path, command);
  const post = command => table.guest(play, command, player.cookie);
  const act = async command => post(guestRequest(await view(), command));
  return { ...table, origin, join, player, view, post, act, host, otherId: other.id };
}

test('DM window reads one character and its active turn with the correct revision for each listener', async t => {
  const { host, guest, join, player, campaignId, otherId, store, send, base, manage } = await setup(t, true);
  const dm = await join('dm'), spectator = await join('spectator');
  const target = { campaignId, characterId: 'a' };
  const local = (await host(windowPath, target)).data;
  const remote = (await guest(windowPath, target, dm.cookie)).data;
  const revision = (await guest('/api/health', null, dm.cookie)).data.revision;
  assert.deepEqual(local, { revision: store.revision(), entry: hero(store.read()), actor: active(store.read()) });
  assert.deepEqual(remote, { ...local, revision });
  assert.equal((await host(windowPath, { ...target, campaignId: otherId })).data.actor, null);
  for (const id of ['absent', 'secret-ruler'])
    assert.equal((await host(windowPath, { ...target, characterId: id })).status, 404);
  assert.equal((await host(windowPath, { ...target, secret: true })).status, 400);
  for (const who of [player, spectator])
    assert.equal((await guest(windowPath, target, who.cookie)).status, 403);
  const command = { campaignId, ...request(local.entry, damage, local.actor) };
  for (const [path, body] of [[windowPath, target], [play, command]]) {
    assert.equal((await guest(path, { ...body, campaignId: otherId }, dm.cookie)).status, 403);
    assert.equal((await guest(path, null, dm.cookie, 'GET')).status, 405);
    assert.equal((await send(base, path, body, null, 'POST', { origin: 'https://other.invalid' })).status, 403);
    assert.equal((await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) })).status, 403);
  }
  assert.deepEqual((await guest(play, command, dm.cookie)).data, { ok: true });
  assert.equal(active(store.read()).hp, 16);
  await manage('update', { id: dm.id, role: 'spectator', characterId: '' });
  assert.equal((await guest(windowPath, target, dm.cookie)).status, 403);
  assert.equal((await guest(play, command, dm.cookie)).status, 403);
});

test('Concurrent windows compose relative damage and reject stale setters without replacing unrelated edits', async t => {
  const { store, campaignId, view, host, post } = await setup(t);
  const first = await view();
  const initial = hero(store.read());
  const set = { action: 'setHp', value: 13 };
  const hostAction = command => host(play, { campaignId, ...request(initial, command) });
  const changed = store.read();
  hero(changed).details.notes = 'Changed while the window was open';
  changed.campaigns[1].notes = 'Keep this too';
  store.write(changed);
  const hits = await Promise.all([hostAction(damage), post(guestRequest(first, damage))]);
  assert.deepEqual(hits.map(r => r.data), [{ ok: true }, { ok: true }]);
  assert.equal(hero(store.read()).resources.hp, 2);
  assert.equal(hero(store.read()).resources.temporary, 0);
  assert.equal((await hostAction(set)).status, 409);
  assert.equal((await post(guestRequest(first, { action: 'setTemp', value: 6 }))).status, 409);
  const casts = await Promise.all([hostAction(slot), post(guestRequest(first, slot))]);
  assert.deepEqual(casts.map(r => r.status).sort(), [200, 409]);
  assert.equal((await hostAction(feature)).status, 200);
  assert.equal((await hostAction(feature)).status, 409);
  assert.equal((await post(guestRequest(first, { action: 'inspiration', value: true }))).status, 200);
  const latest = store.read();
  assert.equal(hero(latest).details.notes, 'Changed while the window was open');
  assert.equal(hero(latest).details.inspiration, true);
  assert.equal(hero(latest).details.slots[1].used, 2);
  assert.equal(hero(latest).details.features[0].uses, 1);
  assert.equal(latest.campaigns[1].notes, 'Keep this too');
  assert.equal(latest.campaigns[1].entries[0].resources.hp, 10);
  assert.deepEqual(hero(latest).resources.conditions, ['Enchanted']);
});

test('Corrections, healing and personal rests preserve temporary HP, hit dice and feature uses as appropriate', async t => {
  const { act, view, post, store } = await setup(t);
  const ok = async command => assert.deepEqual((await act(command)).data, { ok: true });
  await ok({ action: 'setHp', value: 4 });
  await ok({ action: 'setTemp', value: 9 });
  await ok({ action: 'shortRest', amount: 3 });
  const rested = hero(store.read());
  assert.equal(rested.resources.hp, 7);
  assert.equal(rested.resources.focus, '');
  assert.equal(rested.resources.temporary, 9);
  assert.equal(rested.resources.exhaustion, 2);
  assert.equal(rested.details.slots[1].used, 1);
  await ok({ action: 'heal', amount: 100 });
  assert.equal(hero(store.read()).resources.hp, 28);
  await ok({ action: 'setHp', value: 0 });
  await ok(feature);
  await ok({ action: 'inspiration', value: true });
  const state = store.read();
  Object.assign(hero(state).resources, { success: 1, failure: 2 });
  state.campaigns[0].entries[1].resources = { hp: 3, temporary: 4 };
  store.write(state);
  const stale = guestRequest(await view(), longRest);
  await ok(slot);
  assert.equal((await post(stale)).status, 409);
  await ok(longRest);
  const latest = store.read(), pc = hero(latest);
  assert.deepEqual(pc.resources, { hp: 28, temporary: 0, success: 0, failure: 0, exhaustion: 1,
    focus: '', conditions: ['Enchanted'] });
  assert.deepEqual(pc.details.slots, { 1: { used: 0, max: 3 }, 3: { max: 1 }, 9: { used: 0 } });
  assert.equal(pc.details.features[0].uses, 1);
  assert.equal(pc.details.hitDice, '3d8');
  assert.equal(pc.details.inspiration, true);
  assert.deepEqual(latest.campaigns[0].entries[1].resources, { hp: 3, temporary: 4 });
  Object.assign(pc.resources, { hp: 0, failure: 3 });
  store.write(latest);
  assert.equal((await act(longRest)).status, 409);
  assert.equal((await act({ action: 'shortRest', amount: 5 })).status, 409);
});

test('Live player actions use the current duplicate turn, queue concentration and support battle undo', async t => {
  const { view, act, store } = await setup(t, true);
  const before = store.read();
  const result = await act(damage);
  assert.deepEqual(result.data, { ok: true });
  const state = store.read(), campaign = state.campaigns[0];
  assert.equal(campaign.combat.combatants[1].hp, 4);
  assert.equal(active(state).hp, 16);
  assert.equal(active(state).temporary, 0);
  assert.deepEqual(active(state).focusChecks, [{ damage: 5, dc: 10 }]);
  assert.equal(hero(state).resources.hp, 16);
  assert.equal((await view()).combat.own.hp, 16);
  assert.doesNotMatch(JSON.stringify(await view()), /PRIVATE SPELL|PRIVATE CONDITION|hidden-alias|focusChecks/);
  undoBattle(campaign, undoEvent(campaign).id);
  assert.deepEqual(active(state), active(before));
  assert.deepEqual(hero(state).resources, hero(before).resources);
  store.write(state);
  assert.equal((await act({ action: 'setHp', value: 0 })).status, 200);
  assert.equal(active(store.read()).focus, '');
  assert.equal(active(store.read()).temporary, 3);
  assert.equal((await act(longRest)).status, 200);
  assert.equal(active(store.read()).hp, 32);
  assert.equal(hero(store.read()).resources.hp, 32);
  assert.equal(active(store.read()).temporary, 0);
});

test('Concealed combat, private initiative and split seats never accept live actor changes or echo hidden state', async t => {
  const { player, view, post, act, store, manage } = await setup(t, true);
  const open = await view();
  const commands = [damage, { action: 'setTemp', value: 7 }, { action: 'shortRest', amount: 2 }, longRest];
  async function blocked() {
    const first = store.revision();
    const current = await view();
    assert.equal(current.resources, null);
    for (const command of commands) {
      const reply = await post(guestRequest(open, command));
      assert.equal(reply.status, 403);
      assert.doesNotMatch(reply.raw, /PRIVATE|combat|actor|hidden-alias|18|32/);
    }
    assert.equal(store.revision(), first);
  }
  await manage('publish', { ...display, combat: false });
  await blocked();
  await manage('publish', display);
  await manage('split', { id: player.id, scene: null });
  await blocked();
  await manage('reunite');
  const state = store.read();
  active(state).concealed = true;
  store.write(state);
  await blocked();
  assert.deepEqual((await act(slot)).data, { ok: true });
  assert.deepEqual(active(store.read()), active(state));
});

test('Actions enforce assignment, scope, field allowlists and numeric bounds before committing', async t => {
  const { join, player, store, campaignId, view, post, guest, manage } = await setup(t);
  const spectator = await join('spectator'), unassigned = await join('player');
  const first = await view(), command = guestRequest(first, damage);
  const revision = store.revision();
  for (const seat of [spectator, unassigned]) assert.equal((await guest(play, command, seat.cookie)).status, 403);
  assert.equal((await guest(play, command)).status, 401);
  assert.equal((await guest(play, command, player.cookie, 'POST', { origin: 'https://other.invalid' })).status, 403);
  assert.equal((await post({ ...command, characterId: 'b' })).status, 403);
  assert.equal((await post({ ...command, campaignId })).status, 403);
  for (const change of [
    { ...damage, amount: 0 }, { ...damage, amount: -1 }, { ...damage, amount: '2' }, { ...damage, amount: 1.5 },
    { action: 'heal', amount: 10000000 }, { action: 'setTemp', value: -1 }, { action: 'setHp', value: 29 },
    { action: 'inspiration', value: 1 }, { ...slot, level: '1' }, { ...slot, level: 10 }, { ...slot, value: 4 },
    { ...feature, value: -1 }, { ...feature, row: '0' }, { ...feature, value: 3 }, { ...damage, secret: true },
    { action: 'constructor' }, { ...damage, expected: undefined },
  ]) {
    const payload = { ...guestRequest(first, change), ...change };
    assert.equal((await post(payload)).status, 400, JSON.stringify(change));
  }
  assert.equal((await post(guestRequest(first, { ...feature, name: 'Other' }))).status, 409);
  assert.equal(store.revision(), revision);
  await manage('update', { id: player.id, role: 'player', characterId: 'b' });
  assert.equal((await post(command)).status, 403);
  const switched = await view();
  assert.equal(switched.sheet.id, 'b');
  assert.deepEqual((await post(guestRequest(switched, damage))).data, { ok: true });
  assert.equal(store.read().campaigns[0].entries[1].resources.hp, 15);
  assert.equal(hero(store.read()).resources.hp, 10);
});

test('A request started on one seat assignment cannot finish against its replacement', { timeout: 5000 }, async t => {
  const { player, origin, store, manage } = await setup(t);
  const body = JSON.stringify(request(store.read().campaigns[0].entries[1], damage));
  // Wait for the listener's first authenticated snapshot before sending the
  // final byte. Avoid using a timer to guess when authentication happened.
  const seen = Promise.withResolvers(), revision = store.revision;
  store.revision = () => { seen.resolve(); return revision(); };
  const req = httpRequest(origin + play, { method: 'POST', headers: {
    origin, cookie: player.cookie, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
  } });
  const response = once(req, 'response');
  try {
    req.write(body.slice(0, -1));
    await seen.promise;
    store.revision = revision;
    assert.equal((await manage('update', { id: player.id, role: 'player', characterId: 'b' })).status, 200);
    req.end(body.slice(-1));
    const [result] = await response;
    result.resume();
    assert.equal(result.statusCode, 403);
    assert.equal(store.read().campaigns[0].entries[1].resources, undefined);
  } finally {
    store.revision = revision;
    req.destroy();
  }
});

test('Journal and money belong to one sheet, reject stale input, and never touch the party market or expose notes',async t=>{
  const {act,post,view,store,guest,join,host,campaignId}=await setup(t,true);
  const old=store.read(),account=structuredClone(old.campaigns[0].economy);
  const spectator=await join('spectator'),other=await join('player','b');
  const personal={action:'journal',name:'backstory',value:'An old promise\nOld friends.'};
  const oldCmd=guestRequest(await view(),personal);
  assert.equal((await post(oldCmd)).status,200);
  assert.equal((await post({...oldCmd,value:'Stale text'})).status,409);
  assert.equal((await guest(play,oldCmd,spectator.cookie)).status,403);
  assert.equal((await guest(play,oldCmd,other.cookie)).status,403);
  assert.equal((await act({...personal,name:'secret'})).status,400);
  assert.equal((await act({...personal,value:'x'.repeat(32769)})).status,400);
  assert.equal((await act({...personal,name:'notes',value:'x'.repeat(32768)})).status,200);
  const command={action:'wallet',value:{op:'add',from:'',amount:{gp:21,sp:6}}};
  const snapshot=guestRequest(await view(),command);
  assert.equal((await post(snapshot)).status,200);
  assert.equal((await post(snapshot)).status,409);
  for (const amount of [{gp:-5},{gp:1.75},{gp:'7'},{gp:1,credit:44},{gp:0},{pp:1e9}])
    assert.equal((await act({...command,value:{...command.value,amount}})).status,400);
  assert.equal((await act({...command,value:{op:'remove',from:'',amount:{gp:22}}})).status,400);
  assert.equal((await act({...command,value:{op:'move',from:'',to:'admin',amount:{gp:5}}})).status,400);
  assert.equal((await guest(play,snapshot,other.cookie)).status,403);
  assert.equal((await guest(play,snapshot,spectator.cookie)).status,403);
  assert.equal((await host(play,{...snapshot,campaignId})).status,409);
  const now=store.read(),d=hero(now).details;
  assert.equal(d.backstory,personal.value);
  assert.deepEqual(d.coins,{gp:21,sp:6});
  assert.deepEqual(now.campaigns[0].economy,account);
  assert.equal(hero(now).secret,hero(old).secret);
  assert.equal(hero(now).notes,hero(old).notes);
  for(const seat of [other,spectator]) {
    const data=(await guest('/api/table',null,seat.cookie)).data;
    assert.doesNotMatch(JSON.stringify(data),/An old promise|Old friends/);
  }
});
