import test from 'node:test';
import assert from 'node:assert/strict';
import { nameLimit, playerNpcTags } from '../public/npc-tags.mjs';

const player = { id: 'seat', campaignId: 'harbor', role: 'player' };
function storage(t) {
  const saved = new Map(), original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: key => saved.delete(key),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  return saved;
}

test('Names belong to one browser seat, campaign and projected NPC identity', t => {
  const saved = storage(t);
  const tags = playerNpcTags(player);
  tags.save('alias.1', '  名字 🌿  ');
  assert.equal(playerNpcTags(player).names.get('alias.1'), '名字 🌿');
  assert.equal(tags.names.has('alias.2'), false);
  assert.equal(playerNpcTags({ ...player, id: 'other' }).names.size, 0);
  assert.equal(playerNpcTags({ ...player, campaignId: 'north' }).names.size, 0);
  assert.equal(playerNpcTags(player, true), null);
  for (const role of ['spectator', 'dm', undefined]) assert.equal(playerNpcTags({ ...player, role }), null);
  assert.equal(playerNpcTags({ ...player, id: '' }), null);
  tags.save('alias.1', null);
  assert.equal(saved.size, 0);
});

test('A portable local copy merges on the same seat without replacing newer tags or importing partial files', t => {
  const saved=storage(t);
  const original=playerNpcTags(player);
  original.save('first','Stranger');
  original.save('second','River');
  const file=original.backup();
  saved.clear();
  const current=playerNpcTags(player);
  current.save('first','Tessa');
  assert.throws(()=>playerNpcTags({...player,campaignId:'other-seat-scope'}).restore(file),/same remembered/);
  const malformed=JSON.parse(file);
  malformed.names.push(['bad','']);
  assert.throws(()=>current.restore(JSON.stringify(malformed)));
  assert.equal(current.names.size,1);
  assert.equal(current.restore(file),1);
  assert.equal(current.restore(file),0);
  assert.equal(current.names.get('first'),'Tessa');
  assert.equal(playerNpcTags(player).names.get('second'),'River');
});

test('Blank or invalid names, corrupted data and unavailable storage cannot silently replace a saved name', t => {
  const saved = storage(t);
  const tags = playerNpcTags(player);
  saved.set(tags.key, 'bad json');
  tags.load();
  assert.equal(tags.names.size, 0);
  saved.set(tags.key, JSON.stringify([null, {}, ['wrong', 123], ['npc', 'Only me']]));
  tags.load();
  assert.deepEqual([...tags.names], [['npc', 'Only me']]);
  for (const value of ['   ', '\u200b\u202e', 'x'.repeat(nameLimit + 1)])
    assert.throws(() => tags.save('npc', value), /private name/);
  localStorage.setItem = localStorage.removeItem = () => { throw Error('Storage disabled'); };
  assert.throws(() => tags.save('npc', 'Change'), /site storage/);
  assert.throws(() => tags.save('npc', null), /site storage/);
  assert.equal(tags.names.get('npc'), 'Only me');
  assert.equal(playerNpcTags(player).names.get('npc'), 'Only me');
});
