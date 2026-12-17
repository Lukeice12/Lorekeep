import assert from 'node:assert/strict';
import test from 'node:test';
import { createAccess } from '../lib/access.mjs';
import { InputError } from '../lib/input.mjs';

const campaign = id => ({ id, entries: [
  { id: 'elf', type: 'character' }, { id: 'mage', type: 'character' }, { id: 'inn', type: 'location' }
] });
const invite = (reg, c, fields) => reg.manage(c, { action: 'invite', name: 'Ash', role: 'player', ...fields });
const rejects = (fn, status) => assert.throws(fn, error => error instanceof InputError && error.status === status);

test('one invite redeems exactly once, returns only member identity and keeps secrets outside campaign data', () => {
  const c = campaign('north');
  const before = structuredClone(c);
  const reg = createAccess();
  const { token, members } = invite(reg, c, { name: '  Ash  ' });
  const id = members[0].id;
  assert.equal(members[0].status, 'invited');
  assert.equal(members[0].lastSeen, null);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  rejects(() => reg.authenticate(token), 401);
  reg.logout(token);
  const session = reg.redeem(token);
  assert.notEqual(session.token, token);
  rejects(() => reg.redeem(token), 401);
  rejects(() => reg.redeem(session.token), 401);
  rejects(() => reg.authenticate(id), 401);
  const expected = { campaignId: c.id, id, name: 'Ash', role: 'player', characterId: '' };
  assert.deepEqual(session.member, expected);
  session.member.role = 'dm';
  members[0].characterId = 'mage';
  assert.deepEqual(reg.authenticate(session.token), expected);
  const listed = reg.manage(c, { action: 'list' });
  assert.deepEqual(Object.keys(listed).sort(), ['members', 'version']);
  assert.deepEqual(Object.keys(listed.members[0]).sort(), [
    'characterId', 'expiresAt', 'id', 'lastSeen', 'name', 'role', 'status'
  ]);
  assert.equal(listed.members[0].status, 'active');
  assert.equal(listed.members[0].expiresAt, session.expiresAt);
  assert.ok(listed.members[0].lastSeen > 0);
  assert.deepEqual(c, before);
});

test('character and membership changes stay in their campaign and take effect on existing sessions', () => {
  const reg = createAccess();
  const a = campaign('north');
  const b = campaign('south');
  const first = invite(reg, a, { role: 'dm', characterId: 'elf' });
  const session = reg.redeem(first.token);
  const id = session.member.id;
  invite(reg, b, { characterId: 'elf' });
  invite(reg, a, { characterId: 'mage', name: 'Oak' });
  const v = reg.version();
  const update = { action: 'update', id, role: 'player', characterId: 'mage' };
  rejects(() => reg.manage(a, update), 409);
  for (const action of ['update', 'reissue', 'remove']) {
    rejects(() => reg.manage(b, { ...update, action }), 404);
  }
  rejects(() => reg.assign(b, id, 'elf'), 404);
  assert.equal(reg.version(), v);
  assert.deepEqual(reg.authenticate(session.token), session.member);
  assert.equal(reg.manage(b, { action: 'list' }).members.length, 1);
  reg.manage(a, { ...update, characterId: '' });
  assert.ok(reg.version() > v);
  assert.deepEqual(reg.authenticate(session.token), { ...session.member, role: 'player', characterId: '' });
  reg.assign(a, id, 'elf');
  assert.equal(reg.authenticate(session.token).characterId, 'elf');
  rejects(() => reg.assign(a, id, 'mage'), 409);
  reg.manage(a, { ...update, role: 'dm', characterId: 'elf' });
  assert.equal(reg.authenticate(session.token).role, 'dm');
  reg.manage(a, { action: 'remove', id });
  rejects(() => reg.authenticate(session.token), 401);
});

test('time-limited invitations and sessions expire at their absolute deadline including during use', () => {
  let time = 1700000000000;
  const reg = createAccess({ now: () => time });
  const c = campaign('north');
  const first = invite(reg, c);
  const { id, expiresAt } = first.members[0];
  assert.equal(expiresAt, time + 15 * 60 * 1000);
  time = expiresAt;
  rejects(() => reg.redeem(first.token), 401);
  assert.equal(reg.manage(c, { action: 'list' }).members[0].status, 'expired');
  const fresh = reg.manage(c, { action: 'reissue', id });
  time = fresh.members[0].expiresAt - 1;
  const session = reg.redeem(fresh.token);
  assert.equal(session.expiresAt, time + 12 * 60 * 60 * 1000);
  const activeVersion = reg.version();
  time = session.expiresAt - 1;
  reg.authenticate(session.token);
  assert.equal(reg.version(), activeVersion);
  time++;
  assert.ok(reg.version() > activeVersion);
  rejects(() => reg.authenticate(session.token), 401);
  const expired = reg.manage(c, { action: 'list' }).members[0];
  assert.equal(expired.status, 'expired');
  assert.equal(expired.lastSeen, time - 1);
});

test('reissue replaces either kind of credential, logout ends access and shutdown clears grants', () => {
  const reg = createAccess();
  const c = campaign('north');
  const first = invite(reg, c, { characterId: 'elf' });
  const id = first.members[0].id;
  const again = () => reg.manage(c, { action: 'reissue', id }).token;
  const second = again();
  rejects(() => reg.redeem(first.token), 401);
  const session = reg.redeem(second);
  const third = again();
  rejects(() => reg.authenticate(session.token), 401);
  const latest = reg.redeem(third);
  reg.logout(latest.token);
  reg.logout(latest.token);
  rejects(() => reg.authenticate(latest.token), 401);
  const signedOut = reg.manage(c, { action: 'list' }).members[0];
  assert.equal(signedOut.status, 'signed-out');
  assert.equal(signedOut.expiresAt, null);
  rejects(() => invite(reg, c, { characterId: 'elf' }), 409);
  const active = reg.redeem(again());
  const pending = invite(reg, c);
  const otherProcess = createAccess();
  rejects(() => otherProcess.redeem(pending.token), 401);
  rejects(() => otherProcess.authenticate(active.token), 401);
  reg.clear();
  rejects(() => reg.authenticate(active.token), 401);
  rejects(() => reg.redeem(pending.token), 401);
  assert.deepEqual(reg.manage(c, { action: 'list' }).members, []);
});

test('pruning removes both credential types and breaks deleted or retyped character links', () => {
  const reg = createAccess();
  const c = campaign('north');
  const other = campaign('south');
  const first = reg.redeem(invite(reg, c, { characterId: 'elf' }).token);
  const second = reg.redeem(invite(reg, c, { characterId: 'mage' }).token);
  const gone = reg.redeem(invite(reg, other).token);
  const unclaimed = invite(reg, other).token;
  const original = structuredClone(c);
  c.entries = [{ id: 'elf', type: 'npc' }, { id: 'fresh', type: 'character' }];
  const version = reg.version();
  reg.prune([c]);
  assert.ok(reg.version() > version);
  reg.prune([original, other]);
  rejects(() => reg.authenticate(gone.token), 401);
  rejects(() => reg.redeem(unclaimed), 401);
  assert.equal(reg.authenticate(first.token).characterId, '');
  assert.equal(reg.authenticate(second.token).characterId, '');
  const current = reg.version();
  rejects(() => reg.assign(c, first.member.id, 'mage'), 400);
  rejects(() => reg.assign(c, first.member.id, 'elf'), 400);
  assert.equal(reg.version(), current);
  reg.assign(c, first.member.id, 'fresh');
  assert.ok(reg.version() > current);
  rejects(() => reg.assign(c, second.member.id, 'fresh'), 409);
});

test('malformed input does not create, change or authorize memberships', () => {
  const reg = createAccess();
  const c = campaign('north');
  for (const fields of [
    { role: 'host' }, { role: [] }, { name: '' }, { name: 7 }, { name: 'X\nY' },
    { name: 'a'.repeat(101) }, { characterId: null }, { characterId: 'inn' }, { characterId: 'missing' }
  ]) rejects(() => invite(reg, c, fields), 400);
  for (const request of [null, [], '', {}, { action: 'promote' }]) {
    rejects(() => reg.manage(c, request), 400);
  }
  assert.equal(reg.version(), 0);
  const first = invite(reg, c);
  const id = first.members[0].id;
  for (const payload of [
    { role: 'host', characterId: '' }, { characterId: 'elf' }, { role: 'dm' },
    { role: 'dm', characterId: {} }
  ]) rejects(() => reg.manage(c, { action: 'update', id, ...payload }), 400);
  for (const token of ['', null, {}, 123, id, '!'.repeat(43), 'abc'.repeat(10000)]) {
    rejects(() => reg.redeem(token), 401);
    rejects(() => reg.authenticate(token), 401);
  }
  assert.equal(reg.version(), first.version);
  assert.equal(reg.redeem(first.token).member.role, 'player');
});
