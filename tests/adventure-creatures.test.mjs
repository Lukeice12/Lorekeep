import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adventures } from '../public/bestiary-adventures.mjs';
import { draftProfile, editionOf, index, matching, profiles, sourceOf } from '../public/bestiary-library.mjs';
import { sprite } from '../public/faces.mjs';
import {
  availableCreatures, companionStats, createCard, creatureIndex, creatureRolls, profileOf,
} from '../public/companion-profiles.mjs';

const catalog = creatureIndex(profiles);
const spelljammer = 'Monstrous Compendium Vol. 1 · Spelljammer Creatures';
const names = filters => matching(filters).map(p => p.name).sort();

test('book filters preserve the two original SRD rosters and distinguish additional sources', () => {
  assert.equal(adventures.length, 42);
  assert.equal(matching({ source: 'SRD 5.1', edition: '2014' }).length, 334);
  assert.equal(matching({ source: 'SRD 5.2.1', edition: '2024' }).length, 330);
  assert.deepEqual(names({ source: 'D&D Beyond Basic Rules (2024)' }), ['Slaad Tadpole']);
  assert.equal(matching({ source: 'Frozen Sick' }).length, 13);
  assert.equal(matching({ source: 'Lost Mine of Phandelver' }).length, 18);
  assert.equal(matching({ source: spelljammer, edition: '2024' }).length, 0);
  assert.deepEqual(names({ source: spelljammer, edition: '2014' }), [
    'Asteroid Spider', 'Clockwork Horror', 'Eldritch Lich', 'Fractine', 'Gadabout',
    'Goon Balloon', 'Nightmare Beast', 'Puppeteer Parasite', 'Star Lancer', 'Yggdrasti',
  ]);
  assert.deepEqual(names({ query: 'spelljammer', move: 'fly', family: 'Celestial' }), ['Star Lancer']);
  assert.deepEqual(names({ source: spelljammer, move: 'walk', family: 'Celestial' }), []);
  assert.deepEqual(names({ source: 'Frozen Sick', move: 'swim', family: 'Beast' }), ['Giant Ice Frog', 'Old Croaker']);
  assert.deepEqual(names({ source: 'Lost Mine of Phandelver', move: 'hover', family: 'Aberration' }), ['Spectator']);
  assert.deepEqual(names({ query: 'Glasstaff' }), ['Evil Mage']);
  assert.deepEqual(names({ query: 'animated kitchen knife' }), ['Animated Knife']);
});

test('every additional profile has a usable token, copy, card, action and source', () => {
  for (const p of adventures) {
    assert.equal(index.get(p.key), p);
    assert.equal(sourceOf(p), p.source);
    assert.equal(editionOf(p), p.key.startsWith('br24-') ? '2024' : '2014');
    assert.ok(sprite(p) && p.summary && p.hpRoll && p.scores.length === 6 && p.movement.length, p.name);
    assert.ok(p.xp > 0 && p.maxHp > 0 && p.ac > 0 && p.passive > 0, p.name);
    assert.ok(p.features.find(([section]) => section === 'Actions')?.[1].length, p.name);
    const e = draftProfile(p);
    assert.equal(e.visible, false);
    assert.equal(e.bestiaryKey, p.key);
    assert.ok(e.actions.includes(p.source), p.name);
    assert.doesNotMatch(e.actions, /SRD 5|undefined/);
    assert.notEqual(e.scores, p.scores);
    const card = createCard({}, p, 'Companion');
    assert.equal(profileOf(catalog, {}, card), p);
    assert.equal(profileOf(catalog, {}, { species: p.name }), p);
  }
});

test('the revised pact offers eight special forms, including one Sphinx and one rollable Slaad', () => {
  const sheet = { details: { features: [{ name: 'Pact of the Chain' }] } };
  const filters = { kind: 'Familiar', year: '2024' };
  const special = availableCreatures(catalog, sheet, filters).filter(p => p.cr > 0);
  assert.deepEqual(special.map(p => p.name).sort(), [
    'Imp', 'Pseudodragon', 'Quasit', 'Skeleton', 'Slaad Tadpole', 'Sphinx of Wonder', 'Sprite', 'Venomous Snake',
  ]);
  assert.deepEqual(availableCreatures(catalog, {}, filters).filter(p => p.cr > 0), []);
  const tadpole = index.get('br24-slaad-tadpole');
  assert.equal(availableCreatures(catalog, sheet, { ...filters, move: 'burrow', query: 'slaad' })[0], tadpole);
  assert.equal(tadpole.ac, 12);
  assert.equal(tadpole.maxHp, 7);
  assert.deepEqual(tadpole.scores, [7, 15, 10, 3, 5, 3]);
  const bite = tadpole.features.find(([section]) => section === 'Actions')[1][0][1];
  assert.deepEqual(creatureRolls(bite, companionStats(sheet, tadpole, 'Familiar')), { hit: 4, dice: ['1d6+2'] });
});

test('encounter adjustments leave the original templates and their normal actions intact', () => {
  assert.equal(index.get('lmop-snarl').maxHp, 18);
  assert.equal(index.get('wolf').maxHp, 11);
  assert.equal(index.get('fs-hulil-lutan').speed, '15 ft.');
  assert.equal(index.get('fs-ferol-sal').scores[3], 16);
  assert.equal(index.get('wight').scores[3], 10);
  assert.match(draftProfile(index.get('fs-giant-ice-frog')).actions, /Immunities · Cold/);
  assert.doesNotMatch(draftProfile(index.get('giant-frog')).actions, /Immunities · Cold/);
  assert.equal(index.get('fs-damaged-flesh-golem').maxHp, 5);
  assert.doesNotMatch(draftProfile(index.get('fs-damaged-flesh-golem')).actions, /Multiattack/);
  assert.match(draftProfile(index.get('flesh-golem')).actions, /Multiattack/);
  assert.equal(index.get('fs-swarm-of-undead-snakes').family, 'Undead');
  assert.equal(index.get('swarm-of-poisonous-snakes').family, 'Swarm');
});
