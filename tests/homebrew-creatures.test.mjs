import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, validateLibrary } from '../lib/state.mjs';
import { playerView } from '../lib/players.mjs';
import { createCampaign } from '../public/shared.mjs';
import { profiles, index, matching, newCopy } from '../public/bestiary-library.mjs';
import {
  creatureFile, importCreature, saveCreature, privateCreature, checkCreature, checkCreatureList,
  campaignCreatures, emptyCreature, emptyFeature, fromProfile, featureRolls, customSource, suggestedXP,
  maxFileBytes, maxFeatures, maxCreatures,
} from '../public/bestiary-homebrew.mjs';
import { creatureShortcuts } from '../public/bestiary-author.mjs';
import { estimateEncounter, suggestEncounters, guardTemplates } from '../public/encounter-budget.mjs';
import { tableServer } from './table-fixture.mjs';

const sample = () => ({
  ...emptyCreature('Animals'), name: 'Frost linnet', speed: '10 ft., fly 55 ft.', hpRoll: '3d6+3',
  features: [{ ...emptyFeature(), name: 'Chill peck', text: 'Reach 5 ft.', hit: 4, rolls: ['1d4+2', '1d6'] }],
});

test('all non-race source profiles create valid independent drafts, including noncombatants', () => {
  for (const p of profiles) {
    if (p.group === 'Races') continue;
    const snapshot = JSON.stringify(p);
    const draft = checkCreature(fromProfile(p));
    assert.equal(draft.name, p.name);
    assert.equal(draft.maxHp, p.maxHp);
    assert.equal(draft.face, p.face);
    const imported = importCreature(JSON.stringify(creatureFile(draft), null, 2));
    assert.deepEqual(imported, draft);
    draft.scores[0] = 90;
    draft.features.push(emptyFeature());
    assert.equal(JSON.stringify(p), snapshot);
  }
  assert.throws(() => fromProfile(index.get('race-elf')));
  assert.deepEqual([.125, .5, 1, 18, 30].map(suggestedXP), [25, 100, 200, 20000, 155000]);
});

test('campaign scoping and filtering never add authored blocks to the shared catalog or its cached terms', () => {
  const c = createCampaign('Test', 'Sea'), second = createCampaign('Other', 'Forest');
  const first = saveCreature(c, sample());
  const [p] = campaignCreatures(c);
  assert.ok(!index.has(p.key));
  assert.equal(privateCreature(second, p.key), undefined);
  assert.equal(matching({ group: customSource }).length, 0);
  const search = query => matching({ group: customSource, query, family: 'Beast', move: 'fly', challenge: '1:4' },
    new Set(), campaignCreatures(c));
  assert.equal(search('Chill peck').length, 1);
  const npc = newCopy(p, []);
  const draft = fromProfile(p);
  draft.features[0].name = 'Biting wind';
  draft.features[0].rolls = ['3d10'];
  saveCreature(c, draft, first.id);
  assert.equal(search('Chill peck').length, 0);
  assert.equal(search('Biting wind').length, 1);
  assert.equal(c.homebrewCreatures.length, 1);
  assert.equal(privateCreature(c, p.key).name, 'Frost linnet');
  assert.deepEqual(featureRolls(draft.features[0]), ['1d20+4', '3d10']);
  c.homebrewCreatures = [];
  assert.equal(npc.visible, false);
  assert.match(npc.actions, /Roll 1d20\+4, 1d4\+2, 1d6/);
  assert.match(creatureShortcuts(npc), /data-id="1d4\+2"/);
  assert.doesNotMatch(creatureShortcuts(npc), /3d10/);
  assert.throws(() => saveCreature(c, draft, first.id));
});

test('single-creature files have a closed schema with bounded names, stats, dice, text and portrait choices', () => {
  const clean = creatureFile(sample());
  assert.doesNotMatch(JSON.stringify(clean), /"(id|secret|notes|portrait|campaignId|visible|owner|tags|key)":/);
  for (const change of [
    { name: '' }, { name: '<img src=x>' }, { family: 'Unknown' }, { cr: 1.5 }, { xp: -1 }, { hpRoll: '1d0' },
    { ac: 1.25 }, { maxHp: 0 }, { speed: '' }, { face: 9999 }, { scores: [1,2,3] }, { saves: 'x'.repeat(491) },
    { id: 'foreign' }, { portrait: 'https://example.invalid' }, { secret: 'private' }, { notes: 'private' },
    { features: Array(maxFeatures + 1).fill(sample().features[0]) },
    { features: Array(maxFeatures).fill({ ...sample().features[0], text: 'a'.repeat(3000) }) },
  ]) assert.throws(() => importCreature(JSON.stringify({ ...clean, creature: { ...sample(), ...change } })));
  for (const change of [{ hit: 3.25 }, { section: 'script' }, { rolls: ['1d6+alert(1)'] }, { rolls: ['101d8'] },
    { rolls: Array(9).fill('1d8') }, { id: 'hidden' }, { text: '<script>bad()</script>' }]) {
    assert.throws(() => importCreature(JSON.stringify({ ...clean, creature: { ...sample(), features: [
      { ...sample().features[0], ...change },
    ] } })));
  }
  for (const text of ['<html>', '{"__proto__":{}}', ' '.repeat(maxFileBytes + 1),
    JSON.stringify({ ...clean, version: 2 }), JSON.stringify({ ...clean, notes: 'secret' })])
    assert.throws(() => importCreature(text));
  const row = { id: 'a', creature: sample() };
  assert.throws(() => checkCreatureList([row, row]));
  assert.throws(() => checkCreatureList(Array(maxCreatures + 1).fill(row)));
  const c = createCampaign('Test', 'World');
  validateLibrary([c]);
  c.homebrewCreatures = [{ ...row, creature: { ...sample(), campaignId: 'private' } }];
  assert.throws(() => validateLibrary([c]), /Unexpected/);
});

test('local database, portable backup, campaign export and checkpoint restore preserve the private library', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-creature-test-'));
  const file = join(dir, 'table.sqlite');
  let store = await openStore({ file, seed: () => createCampaign('Test', 'World') });
  t.after(async () => { store.close(); await rm(dir, { recursive: true, force: true }); });
  const state = store.read(), c = state.campaigns[0], campaignId = c.id;
  const row = saveCreature(c, sample());
  store.write(state);
  store.close();
  store = await openStore({ file });
  const data = store.read();
  assert.deepEqual(data.campaigns[0].homebrewCreatures, [row]);
  const backup = JSON.parse(await readFile(join(dir, store.backup().file), 'utf8'));
  validateLibrary(backup.campaigns);
  assert.deepEqual(backup.campaigns[0].homebrewCreatures, [row]);
  const exported = JSON.parse([...store.exportCampaign(campaignId)].join(''));
  assert.deepEqual(exported.campaigns[0].homebrewCreatures, [row]);
  const checkpoint = store.checkpoints({ action:'save', label:'Keep', campaignId, revision:data.revision });
  data.campaigns[0].homebrewCreatures = [];
  store.write(data);
  store.checkpoints({ action:'restore', campaignId, id:checkpoint.id, revision:store.read().revision });
  assert.deepEqual(store.read().campaigns[0].homebrewCreatures, [row]);
});

test('guest table, companion endpoints and visible copies never expose private authored templates', async t => {
  const server = await tableServer();
  t.after(() => server.close());
  const data = server.store.read(), c = data.campaigns[0];
  const row = saveCreature(c, sample());
  const npc = newCopy(campaignCreatures(c)[0], c.entries);
  npc.visible = true;
  c.entries.push(npc);
  server.store.write(data);
  const view = playerView(c, { id:'guest', name:'Guest', characterId:null }, { scene:null, combat:true, discord:'' });
  assert.match(JSON.stringify(view), /Frost linnet/);
  assert.ok(!JSON.stringify(view).includes(row.id));
  assert.doesNotMatch(JSON.stringify(view), /homebrewCreatures|Chill peck|1d4\+2/);
  await server.start();
  const player = await server.joinSeat(await server.invite('Guest','a'));
  const table = await server.guest('/api/table', null, player.cookie);
  assert.equal(table.status, 200);
  assert.doesNotMatch(table.raw, /homebrewCreatures|Chill peck|1d4\+2/);
  const companions = await server.guest('/api/sheet/companions', { characterId:'a' }, player.cookie);
  assert.equal(companions.status, 200);
  assert.doesNotMatch(companions.raw, /homebrewCreatures|Frost linnet|Chill peck/);
  for (const path of ['/bestiary-homebrew.mjs','/bestiary-author.mjs','/api/state']) {
    const reply = await server.guest(path, null, player.cookie);
    assert.ok([401,403,404].includes(reply.status), path);
  }
});

test('planner uses IDs for same-name creatures and rejects changed or missing templates without falling back', () => {
  const c = createCampaign('Test','World');
  const builtin = index.get('wolf');
  assert.equal(guardTemplates([{key:'wolf', count:1}], []), null);
  assert.ok(!suggestEncounters({ budget:500, edition:customSource }).length);
  const wolf = saveCreature(c, { ...sample(), name:'Wolf', xp:105 });
  const harmless = saveCreature(c, { ...sample(), name:'Pebble', cr:0, xp:0 });
  const authored = campaignCreatures(c);
  const key = authored[0].key;
  const query = { budget:500, query:'Wolf' };
  const both = suggestEncounters(query, authored);
  assert.ok(both.find(x=>x.key==='wolf'));
  assert.ok(both.find(x=>x.key===key));
  assert.deepEqual(suggestEncounters({...query, edition:customSource}, authored).map(x=>x.key), [key]);
  const tiny = suggestEncounters({...query, query:'Pebble'}, authored).find(x=>x.key===authored[1].key);
  assert.equal(tiny.count,1);
  assert.equal(tiny.totalXp,0);
  const rows = [{key,count:2},{key:'wolf',count:1}];
  assert.equal(estimateEncounter(rows,500,authored).totalXp,210+builtin.xp);
  assert.throws(()=>estimateEncounter(rows,500));
  const guard = guardTemplates(rows, authored);
  guard(c);
  saveCreature(c, { ...sample(), name:'Changed other creature' }, harmless.id);
  guard(c);
  saveCreature(c, { ...wolf.creature, maxHp:99 }, wolf.id);
  assert.throws(()=>guard(c), /Wolf was edited/);
  c.homebrewCreatures.shift();
  assert.throws(()=>guard(c), /Wolf was deleted/);
  assert.throws(()=>guardTemplates(rows,campaignCreatures(c)),/missing/);
  assert.throws(()=>estimateEncounter(rows,500,campaignCreatures(c)));
  assert.equal(index.get('wolf'), builtin);
});
