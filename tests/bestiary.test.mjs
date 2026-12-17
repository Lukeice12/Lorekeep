import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { profiles, matching, index, newCopy, draftProfile } from '../public/bestiary-library.mjs';
import { allFaces, playerFace, sprite } from '../public/faces.mjs';
import { playerView, updateSheet } from '../lib/players.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';
import { races } from '../public/species.mjs';
import { token } from '../public/interiors/model.mjs';

test('Every profile fits a campaign and its saved face belongs to an installed token sheet', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-bestiary-'));
  const store = await openStore({
    file: join(dir, 'library.sqlite'),
    seed: () => createCampaign('Test', 'World'),
  });
  t.after(async () => {
    store.close();
    await rm(dir, { recursive: true, force: true });
  });
  const next = store.read(),
    c = next.campaigns[0];
  assert.equal(index.size, 502);
  assert.equal(profiles.length, index.size);
  const art = new Set();
  for (const p of profiles) {
    assert(sprite(p), p.name);
    art.add(sprite(p).src);
    const e = draftProfile(p);
    assert.equal(e.visible, false);
    assert.equal(e.scores.length, 6);
    assert(e.maxHp > 0 && e.ac >= 0 && e.speed && e.actions, p.name);
    if (p.group === 'Races') assert(playerFace(p.face), p.name);
    c.entries.push(e);
  }
  for (const src of art) assert((await stat(new URL('../public' + src, import.meta.url))).size > 1000);
  assert.equal(sprite({ face: allFaces }), null);
  store.write(next);
  assert.deepEqual(store.read().campaigns[0].entries, c.entries);
});

test('Bestiary filters combine name, stat block, favorites, size, movement and challenge range', () => {
  assert.equal(matching({ group: 'Races' }).length, 76);
  assert.equal(matching({ group: 'Monsters' }).length, 267);
  assert.equal(matching({ group: 'Animals' }).length, 159);
  for (const variant of ['Age','Mount','Companion','Regional','Corrupted']) {
    const records=matching({variant});
    assert.equal(records.length,12);
    assert(records.every(p=>p.homebrew&&p.variant===variant&&p.xp>0&&p.summary));
  }
  assert.equal(
    matching({
      group: 'Monsters',
      family: 'Dragon',
      move: 'fly',
      size: 'Huge',
      query: 'red dragon',
      challenge: '17:30',
    })[0].key,
    'adult-red-dragon',
  );
  assert.equal(matching({ starred: true, query: 'pack tactics' }, new Set(['wolf', 'cow']))[0].key, 'wolf');
  assert.equal(matching({ challenge: '', size: '', move: '' }).length, 502);
  assert(matching({ challenge: '0:0' }).every((x) => x.cr === 0));
  assert.equal(matching({ sort: 'desc' })[0].cr, 30);
  assert.equal(matching({ query: 'gnome' })[0].name, 'Gnome');
  assert.equal(matching({ query: 'wolf', group: 'Animals' })[0].key, 'wolf');
  assert.match(draftProfile(index.get('adult-red-dragon')).actions, /Legendary Resistance \(3\/day\)/);
  assert.match(draftProfile(index.get('adult-red-dragon')).actions, /Fire Breath \(Recharge 5–6\)/);
  assert.match(draftProfile(index.get('lich')).actions, /LEGENDARY ACTIONS/);
});

test('Individual copies have distinct identities, keep private stats and project only safe token details', () => {
  const c = createCampaign('Game', 'West');
  const wolf = index.get('wolf');
  const one = newCopy(wolf, c.entries);
  c.entries.push(one);
  const two = newCopy(wolf, c.entries);
  c.entries.push(two);
  assert.equal(two.name, 'Wolf 2');
  assert.notEqual(one.id, two.id);
  one.scores[0] = 29;
  assert.equal(wolf.scores[0], 12);
  assert.equal(two.scores[0], 12);
  c.interiors = [
    {
      id: 'map',
      name: 'Den',
      width: 20,
      height: 30,
      floors: [{ id: 'hall', name: 'Hall', objects: c.entries.map((e) => token(e.id, 12, 12)) }],
    },
  ];
  assert.equal(projectInterior(c, 'map', 'hall').entries.length, 0);
  one.visible = true;
  const member = { id: 'p', name: 'Guest', characterId: null };
  const opts = { scene: { type: 'floor', bid: 'map', fid: 'hall' }, combat: true, discord: '' };
  const view = playerView(c, member, opts);
  assert.equal(view.scene.entries.length, 1);
  assert.equal(view.scene.entries[0].face, wolf.face);
  assert.doesNotMatch(
    JSON.stringify(view),
    /Wolf 2|scores|actions|skills|Pack Tactics|bestiaryKey|maxHp|initiative|passive|Hit points/,
  );
  const sheet = { name: 'Nim', species: 'Half-Elf', face: 196 };
  assert.throws(
    () => updateSheet(c, member, { version: view.version, sheet: { ...sheet, face: wolf.face } }),
    /Invalid/,
  );
  const heroID = updateSheet(c, member, { version: view.version, sheet });
  assert.equal(playerView(c, { ...member, characterId: heroID }, opts).sheet.face, 196);
  assert.equal(races.find((a) => a.name === sheet.species).face, 196);
});
