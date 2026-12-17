import test from 'node:test';
import assert from 'node:assert/strict';
import { domestic } from '../public/bestiary-animals.mjs';
import { srd } from '../public/bestiary-data.mjs';

const portraits = {
  Cow: 160, Sheep: 161, Pig: 162, Chicken: 163, Goose: 164, Donkey: 165, Hare: 166, Hedgehog: 167,
  Squirrel: 168, Raccoon: 169, Skunk: 170, Ferret: 171, Beaver: 172, Otter: 173, Seal: 174, Dolphin: 175,
  Leopard: 181, Parrot: 184, Dove: 185, Rooster: 186, Peacock: 187, Swan: 188, Penguin: 189,
  'Honey Bee': 190, Ladybug: 191, Gecko: 192, Tortoise: 193, Chameleon: 194, Panda: 195,
  'Red Fox': 54, Duck: 63, Sheepdog: 68,
};

test('all 32 homebrew animals have their assigned portraits and distinct catalogue keys', () => {
  assert.equal(domestic.length, 32);
  assert.deepEqual(Object.fromEntries(domestic.map((r) => [r.name, r.face])), portraits);
  const keys = new Set(srd.map((r) => r.key));
  const names = new Set(srd.map((r) => r.name.toLowerCase()));
  for (const { name, key } of domestic) {
    assert.equal(key, name.toLowerCase().replaceAll(' ', '-'));
    assert.ok(!keys.has(key) && !names.has(name.toLowerCase()), name);
    keys.add(key);
    names.add(name.toLowerCase());
  }
});

test('homebrew entries follow the editable bestiary format with individual traits and actions', () => {
  const fields = [...Object.keys(srd[0]), 'face', 'summary', 'homebrew'].sort();
  const prose = new Set();
  for (const row of domestic) {
    assert.deepEqual(Object.keys(row).sort(), fields, row.name);
    assert.equal(row.group, 'Animals');
    assert.equal(row.family, 'Beast');
    assert.equal(row.homebrew, true);
    assert.equal(row.alignment, 'unaligned');
    assert.match(row.summary, /^[^\d\n]{1,120}\.$/, row.name);
    assert.ok(!prose.has(row.summary), row.name);
    prose.add(row.summary);
    assert.deepEqual(row.features.map(([label]) => label), ['Traits', 'Actions']);
    for (const [, features] of row.features) {
      assert.ok(features.length, row.name);
      for (const [label, body] of features) {
        assert.ok(label.trim() && body.trim(), row.name);
        assert.ok(!prose.has(body), label);
        prose.add(body);
      }
    }
    for (const [label, text] of row.info) assert.ok(label.trim() && text.trim(), row.name);
    assert.deepEqual(JSON.parse(JSON.stringify(row)), row);
  }
});

test('challenge, movement, ability scores, hit dice and passive Perception agree with the stat blocks', () => {
  const xp = { 0: 10, 0.125: 25, 0.25: 50, 0.5: 100, 1: 200 };
  for (const row of domestic) {
    assert.ok(Object.hasOwn(xp, row.cr), row.name);
    assert.equal(row.xp, xp[row.cr]);
    assert.ok(Number.isInteger(row.ac) && row.ac > 0, row.name);
    assert.equal(row.scores.length, 6);
    assert.ok(row.scores.every((s) => Number.isInteger(s) && s >= 1 && s <= 30), row.name);
    const [, count, die, bonus] = /^(\d+)d(\d+)([+-]\d+)?$/.exec(row.hpRoll);
    assert.equal(+die, { Tiny: 4, Small: 6, Medium: 8, Large: 10 }[row.size], row.name);
    assert.equal(Number(bonus || 0), +count * Math.floor((row.scores[2] - 10) / 2), row.name);
    assert.equal(row.maxHp, Math.max(1, Math.floor(+count * (+die + 1) / 2 + Number(bonus || 0))), row.name);
    const perception = row.skills.match(/Perception ([+-]\d+)/);
    const wisdom = Math.floor((row.scores[4] - 10) / 2);
    if (perception) assert.equal(+perception[1], wisdom + 2, row.name);
    assert.equal(row.passive, 10 + (perception ? +perception[1] : wisdom), row.name);
    const speeds = row.speed.split(', ').map((part) => {
      assert.match(part, /^(?:(?:swim|climb|fly) )?[1-9]\d* ft\.$/, row.name);
      return part.match(/^[a-z]+/)?.[0] || 'walk';
    });
    assert.deepEqual(row.movement, speeds);
  }
  assert.deepEqual(domestic.find((r) => r.key === 'dolphin').movement, ['swim']);
});
