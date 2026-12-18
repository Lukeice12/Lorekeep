import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../lib/state.mjs';
import { makeSeed } from '../seed.mjs';
import { kingdomsFor, saveKingdom, relation, taprooms } from '../public/kingdoms.mjs';
import { atlas, camera } from '../public/atlas.mjs';
import { politicalLayer } from '../public/heraldry.mjs';
import {
  emberseaCampaign,
  addEmbersea,
  atlasImage,
  siteFor,
  atlasTemplates,
  playableMap,
} from '../public/embersea.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';
import { projectTable } from '../public/table.mjs';

test('royal seats, every bar and every holding are linked without seeding extra maps or people', () => {
  const c = emberseaCampaign();
  const before = structuredClone(c);
  const all = kingdomsFor(c);
  assert.equal(all.length, 5);
  assert.equal(new Set(all.map((k) => k.capital)).size, 5);
  assert.deepEqual(all.flatMap((k) => k.sites).sort(), c.entries.map((e) => e.id).sort());
  for (const k of all) {
    const court = siteFor(c.entries.find((e) => e.id === k.capital)).maps.filter(
      (m) => m.type === 'Royal courts',
    );
    assert.equal(court.length, 1);
    for (const tie of k.relations)
      assert.equal(
        relation(
          all.find((o) => o.id === tie.id),
          k.id,
        ),
        tie.status,
      );
  }
  assert.equal(taprooms.size, 23);
  assert.deepEqual(
    new Set([...atlasTemplates.values()].filter((m) => m.type === 'Bars'||['hotel','adventurer','seaside'].includes(m.key)).map((m) => m.key)),
    new Set(taprooms.keys()),
  );
  assert.equal((politicalLayer(c, 'main').match(/class="realm-marker"/g) || []).length, 5);
  assert.deepEqual(c, before);
});

test('border changes transfer sites, preserve the capital and update both sides of diplomacy', () => {
  const c = makeSeed();
  const main = kingdomsFor(c);
  const map = addEmbersea(c, '/art/embersea.png');
  const [k, v] = kingdomsFor(c, map);
  const seat = v.capital;
  const claim = v.sites.find((id) => id !== seat);
  const removed = k.sites.find((id) => id !== k.capital);
  const edited = { ...k, sites: [claim], relations: [{ id: v.id, status: 'At war' }] };
  saveKingdom(c, map, edited);
  const updated = kingdomsFor(c, map);
  assert.deepEqual(kingdomsFor(c), main);
  assert(!updated.some((r) => r.sites.includes(removed)));
  assert.deepEqual(updated.find((o) => o.id === k.id).sites, [claim, k.capital]);
  assert(!updated.find((o) => o.id === v.id).sites.includes(claim));
  assert.equal(
    relation(
      updated.find((o) => o.id === v.id),
      k.id,
    ),
    'At war',
  );
  assert.throws(() => saveKingdom(c, map, { ...k, sites: [seat] }), /capital/);
  saveKingdom(c, map, edited, true);
  assert.equal(kingdomsFor(c, map).length, 4);
  assert(kingdomsFor(c, map).every((o) => !o.relations.some((t) => t.id === k.id)));
  assert(c.entries.some((e) => e.id === claim));
});

test('paint upgrades leave an uploaded map and an imported copy of the old atlas intact', () => {
  const legacy = '/api/assets/57ffeecf1f03b2695ed44b67c58c19c5c7000f9017ac146b552e6c9939153271.png';
  const c = emberseaCampaign(legacy);
  assert.equal(atlasImage(c, 'main'), '/art/embersea.png');
  assert.equal(c.map, legacy);
  c.customArtwork = true;
  assert.equal(atlasImage(c, 'main'), legacy);
  c.map = '/api/assets/' + '2'.repeat(64) + '.jpg';
  delete c.customArtwork;
  assert.equal(atlasImage(c, 'main'), c.map);
});

test('political overlays, notes, relationships, provenance and menus are DM-only', () => {
  const c = emberseaCampaign();
  const k = kingdomsFor(c)[0];
  saveKingdom(c, 'main', { ...k, name: 'The <Salt> Crown', notes: 'private treasury' });
  const atlasUI = { cam: { ...camera(), political: true }, mapId: 'main', politicalLayer, siteFor };
  assert.match(atlas(c, atlasUI), /The &lt;Salt&gt; Crown/);
  assert.doesNotMatch(politicalLayer(c, 'main', { hidden: true }), /realm-marker|realm-dot/);
  assert.doesNotMatch(politicalLayer(c, 'main', { pins: false }), /realm-marker|realm-dot/);
  const player = atlas(c, { ...atlasUI, player: true });
  const location = c.entries.find((e) => e.atlasKey === 'stillwinter');
  const plan = playableMap(c, location, 'winter-hare');
  plan.venueTemplate = 'winter-hare';
  c.interiors.push(plan);
  const view = JSON.stringify([
    player,
    projectTable(c, 'main'),
    projectInterior(c, plan.id, plan.floors[0].id),
  ]);
  assert.doesNotMatch(
    view,
    /realm-marker|politicalLayer|kingdoms|private treasury|winter-hare|royal sled|Rimehall|Whitebough|venueTemplate|atlasTemplate|realmLayer/i,
  );
});

test('the kingdom list survives a database roundtrip and rejects contradictory territorial claims', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-kingdoms-'));
  const store = await openStore({ file: join(dir, 'kingdoms.sqlite') });
  try {
    const state = store.read(),
      c = state.campaigns[0],
      k = kingdomsFor(c)[0];
    saveKingdom(c, 'main', { ...k, name: 'New river court' });
    store.write(state);
    const saved = store.read();
    const list = saved.campaigns[0].kingdoms;
    assert(list.some((k) => k.name === 'New river court'));
    list[0].sites.push(list[1].capital);
    assert.throws(() => store.write(saved), /one kingdom/);
    assert.equal(store.read().revision, saved.revision);
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
});
