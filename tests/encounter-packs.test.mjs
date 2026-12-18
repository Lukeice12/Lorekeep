import test from 'node:test';
import assert from 'node:assert/strict';
import { encounterPacks } from '../public/encounter-packs.mjs';
import { privateBrief, combatBriefs } from '../public/encounter-brief.mjs';
import { estimateEncounter, partyBudget } from '../public/encounter-budget.mjs';
import { adventures } from '../public/bestiary-adventures.mjs';
import { index, initiativeFor, newCopy, sourceOf } from '../public/bestiary-library.mjs';
import { createCampaign, id } from '../public/shared.mjs';
import { upsertFighter } from '../public/combat.mjs';
import { playerView } from '../lib/players.mjs';

const plannerRows = scene => scene.roster.map(({ ref: key, count }) => ({ key, count }));

test('48 distinct encounters cover eight settings and every character level with plain DM text', () => {
  const packs = encounterPacks;
  assert.equal(packs.length, 48);
  const regions = new Set(packs.map(p => p.region));
  assert.equal(regions.size, 8);
  for (const region of regions) assert.equal(packs.filter(p => p.region === region).length, 6, region);
  assert.deepEqual(new Set(packs.map(p => p.level)), new Set(Array.from({ length: 20 }, (_, i) => i + 1)));
  for (const field of ['id', 'title', 'hook', 'field', 'tactics', 'twist']) {
    assert.equal(new Set(packs.map(p => p[field])).size, packs.length, field);
  }
  for (const p of packs) {
    assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const field of ['title', 'region', 'hook', 'field', 'tactics', 'twist']) {
      const text = p[field];
      assert.equal(typeof text, 'string', p.id);
      assert.ok(text && text.trim() === text && text.length <= 240, p.id);
      assert.doesNotMatch(text, /[<>\p{Cc}]|https?:|javascript:|\b(?:undefined|null)\b/iu, p.id);
    }
    assert.match(p.field, /\b\d+[- ](?:foot|feet)\b/, p.id);
  }
});

test('every actor resolves to a published profile and both SRDs and all supplemental creatures appear', () => {
  const refs = new Set();
  const sources = new Set();
  for (const { id, roster } of encounterPacks) {
    assert.equal(new Set(roster.map(row => row.ref)).size, roster.length, id);
    for (const { ref, count } of roster) {
      const p = index.get(ref);
      assert.equal(p?.key, ref, id + ' / ' + ref);
      assert.ok(p.xp > 0 && !p.homebrew && p.group !== 'Races', ref);
      assert.ok(Number.isInteger(count) && count > 0 && count <= 20, id);
      refs.add(ref);
      sources.add(sourceOf(p));
    }
  }
  for (const p of adventures) assert.ok(refs.has(p.key), p.key);
  for (const source of ['SRD 5.1', 'SRD 5.2.1']) assert.ok(sources.has(source), source);
});

test('four rested adventurers at the suggested level can fit each roster into the planner', () => {
  for (const p of encounterPacks) {
    const entries = Array.from({ length: 4 }, (_, n) => ({
      id: 'hero-' + n, type: 'character', classLevel: 'Fighter ' + p.level, maxHp: 10, resources: { hp: 10 },
    }));
    const { target, assumed, unavailable } = partyBudget({ entries });
    assert.equal(assumed + unavailable, 0);
    const estimate = estimateEncounter(plannerRows(p), target);
    assert.ok(estimate.count > 0 && estimate.count <= 20, p.id);
    // Keep room for terrain and multiple opponents at the earliest levels.
    // This guards against accidental level or count edits, not a balance guarantee.
    assert.ok(estimate.totalXp >= target * 0.4 && estimate.remaining >= 0, p.id);
    if (p.level < 5) assert.ok(estimate.totalXp <= target * 0.7, p.id);
    assert.ok(estimate.creatures.every(r => r.cr <= p.level + 3), p.id);
  }
});

test('private copies enter initiative independently without sharing foes or DM notes', () => {
  for (const scene of encounterPacks) {
    const campaign = createCampaign('Test', 'World');
    const estimate = estimateEncounter(plannerRows(scene), 1000000);
    for (const { key, count } of estimate.creatures) {
      const profile = index.get(key);
      for (let i = 0; i < count; i++) {
        const npc = newCopy(profile, campaign.entries);
        assert.equal(npc.visible, false);
        assert.equal(npc.bestiaryKey, key);
        assert.notEqual(npc.scores, profile.scores);
        campaign.entries.push(npc);
        upsertFighter(campaign.combat, {
          id: id(), entryId: npc.id, name: npc.name, ac: npc.ac, hp: npc.maxHp, maxHp: npc.maxHp,
          conditions: [], initiative: 10 + initiativeFor(profile),
        });
      }
    }
    const actors = campaign.combat.combatants;
    campaign.combat.title = scene.title;
    campaign.entries[0].secret = privateBrief(scene);
    assert.ok(combatBriefs(campaign).includes(scene.title));
    assert.equal(actors.length, estimate.count, scene.id);
    assert.equal(new Set(actors.map(a => a.name)).size, estimate.count);
    assert.equal(new Set(actors.map(a => a.entryId)).size, estimate.count);
    const view = playerView(campaign, { id: 'guest', name: 'Guest', characterId: null },
      { scene: null, combat: true, discord: '' });
    assert.deepEqual(view.entries, [], scene.id);
    const shared = JSON.stringify(view);
    for (const text of [scene.hook, scene.tactics, scene.twist, ...actors.map(a => a.entryId)]) {
      assert.equal(shared.includes(text), false, scene.id);
    }
    campaign.entries[0].visible = true;
    const revealed = playerView(campaign, { id: 'guest', name: 'Guest', characterId: null },
      { scene: null, combat: true, discord: '' });
    assert.equal(revealed.entries.length, 1);
    assert.ok(!JSON.stringify(revealed).includes(scene.twist), scene.id);
  }
});

test('editable combat briefs escape private text and do not display notes from another battle', () => {
  const scene = { ...encounterPacks[0], title: '<script>bad()</script>', twist: '<img src=x onerror=bad()>' };
  const c = { entries: [{ type: 'npc', id: 'lead', secret: privateBrief(scene) }],
    combat: { combatants: [{entryId: 'lead'}] } };
  const rendered = combatBriefs(c);
  assert.doesNotMatch(rendered, /<script|<img/);
  assert.match(rendered, /&lt;img/);
  c.combat.combatants = [{ entryId: 'other' }];
  assert.equal(combatBriefs(c), '');
});
