import test from 'node:test';
import assert from 'node:assert/strict';
import { mapBeyondCharacter } from '../lib/beyond-map.mjs';
import { attackError, attackLimit } from '../public/sheet-attacks.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { vitalsValid } from '../public/beyond-sync.mjs';

const stats = (...values) => values.map((value, i) => ({ id: i + 1, value }));
const item = (name, def = {}, extra = {}) => ({ definition: { name, ...def }, quantity: 1, equipped: true, ...extra });
const bonus = (subType, value) => ({ type: 'bonus', subType, value });
const proficient = subType => ({ type: 'proficiency', subType });
const fields = ({meta,...row}) => row;
function map(input) {
  const sheet = mapBeyondCharacter(input);
  if (sheet.details) assert.equal(detailError(sheet.details), '');
  if (sheet.attacks) assert.equal(attackError(sheet.attacks), '');
  if (sheet.vitals) assert.ok(vitalsValid(sheet.vitals));
  assert.deepEqual(JSON.parse(JSON.stringify(sheet)), sheet);
  return sheet;
}

test('multiclass stats, score floors and overrides, class-specific HP, skills, saves and vitals', () => {
  const input = {
    name: '  Sola\n  Reed ', currentXp: 6400, inspiration: false,
    classes: [
      { definition: { name: 'Ranger', hitDice: 10 }, level: 3, hitDiceUsed: 1,
        classFeatures: [{ definition: { id: 45, name: 'Resilience' } }] },
      { definition: { name: 'Bard', hitDice: 8 }, level: 2, hitDiceUsed: 0 },
    ],
    race: { fullName: 'Wood Elf', size: 'Medium', weightSpeeds: { normal: { walk: 35, fly: 0 } } },
    stats: stats(8, 15, 13, 12, 14, 11).reverse(), bonusStats: [{ id: 2, value: 1 }], overrideStats: [{ id: 3, value: 16 }],
    modifiers: {
      race: [bonus('dexterity-score', 2), bonus('constitution-score', 1), { type: 'set', subType: 'darkvision', value: 60 },
        { type: 'language', subType: 'elvish', friendlySubtypeName: 'Elvish' }, { type: 'resistance', subType: 'cold' }],
      class: [{ ...bonus('hit-points-per-level', 1), componentId: 45 }, proficient('dexterity-saving-throws'),
        proficient('animal-handling'), proficient('perception'), { type: 'expertise', subType: 'perception' },
        { type: 'half-proficiency', subType: 'ability-checks' }, { ...bonus('initiative', null), statId: 5 }],
      feat: [bonus('hit-points-per-level', 2), bonus('passive-perception', 5), bonus('speed', 10)],
      item: [bonus('dexterity-score', 6)],
    },
    baseHitPoints: 30, bonusHitPoints: 2, removedHitPoints: 13, temporaryHitPoints: 4,
    deathSaves: { failCount: 0, successCount: 0 }, conditions: [{ id: 4, level: 2 }],
    inventory: [item('Belt', { canAttune: true, grantedModifiers: [{ type: 'set', subType: 'strength-score', value: 19 }] },
      { isAttuned: true }), item('Gloves', { canAttune: true, grantedModifiers: [bonus('dexterity-score', 6)] }, { isAttuned: false })],
    background: { definition: { name: 'Sailor' } }, currencies: { cp: 0, gp: 19, partyGold: 50 },
  };
  const original = structuredClone(input);
  const s = map(input);
  assert.deepEqual(input, original);
  assert.deepEqual(s.scores, [19, 18, 16, 12, 14, 11]);
  assert.equal(s.name, 'Sola Reed');
  assert.equal(s.classLevel, 'Ranger 3 / Bard 2');
  assert.equal(s.species, 'Wood Elf');
  assert.equal(s.speed, '45 ft.');
  assert.equal(s.maxHp, 60);
  assert.deepEqual(s.vitals, { hp: 47, temporary: 4, success: 0, failure: 0, exhaustion: 2 });
  assert.equal(s.proficiency, 3);
  assert.equal(s.initiativeBonus, 7);
  assert.equal(s.passive, 23);
  assert.equal(s.details.background, 'Sailor');
  assert.equal(s.details.hitDice, '2/3 d10, 2/2 d8');
  assert.equal(s.details.languages, 'Elvish');
  assert.equal(s.details.defenses, 'cold resistance');
  assert.equal(s.details.senses, 'Darkvision 60 ft.');
  assert.equal(s.details.xp, 6400);
  assert.equal(s.details.inspiration, false);
  assert.deepEqual(s.details.coins, { cp: 0, gp: 19 });
  assert.deepEqual(s.details.saves.dexterity, { rank: 1 });
  assert.deepEqual(s.details.skills['animal handling'], { rank: 1 });
  assert.deepEqual(s.details.skills.stealth, { rank: 0.5 });
  assert.deepEqual(s.details.skills.perception, { rank: 2 });
});

test('selected options may have isGranted false and proficiency-dependent bonuses follow level', () => {
  const choice = subType => ({ ...proficient(subType), isGranted: false });
  const s = map({
    classes: [{ level: 9, definition: { name: 'Fighter' } }], stats: stats(16, 14, 14, 10, 12, 8),
    modifiers: {
      class: [choice('athletics'), choice('animal-handling'), proficient('strength-saving-throws')],
      background: [choice('stealth'), choice('persuasion')], race: [choice('perception')],
      feat: [{ ...bonus('initiative', null), bonusTypes: [1] }, { ...bonus('strength-score', 2), isGranted: false }],
    },
  });
  assert.equal(s.scores[0], 18);
  assert.equal(s.initiativeBonus, 6);
  assert.equal(s.passive, 15);
  assert.deepEqual(s.details.skills, Object.fromEntries(
    ['athletics', 'animal handling', 'stealth', 'persuasion', 'perception'].map(k => [k, { rank: 1 }])));
  assert.deepEqual(s.details.saves, { strength: { rank: 1 } });
});

test('equipped armor, shield, finesse, magic, ranged and thrown weapons use different rules', () => {
  const hero = {
    classes: [{ definition: { name: 'Fighter' }, level: 6 }], stats: stats(14, 18, 10, 10, 10, 10),
    modifiers: { class: [proficient('martial-weapons'), proficient('simple-weapons'),
      bonus('ranged-weapon-attacks', 2), bonus('armored-armor-class', 1)] },
    inventory: [
      item('Mail', { armorTypeId: 2, armorClass: 14 }), item('Shield', { armorTypeId: 4, armorClass: 2 }),
      item('Plate', { armorTypeId: 3, armorClass: 18 }, { equipped: false }),
      item('Rapier +1', { categoryId: 2, attackType: 1, damage: { diceString: '1d8' }, damageType: 'Piercing',
        properties: [{ name: 'Finesse' }], grantedModifiers: [bonus('magic', 1)] }),
      item('Longbow', { categoryId: 2, attackType: 2, range: 150, longRange: 600, damage: { diceCount: 1, diceValue: 8 } }),
      item('Spear', { categoryId: 1, attackType: 1, range: 20, longRange: 60, properties: [{ name: 'Thrown' }],
        damage: { diceString: '1d6' } }),
      item('Stowed sword', { categoryId: 2, attackType: 1, damage: { diceString: '2d6' } }, { equipped: false }),
      item('Wand', {}, { limitedUse: { numberUsed: 3, maxUses: 5 } }),
    ],
  };
  const s = map(hero);
  assert.equal(s.ac, 19);
  assert.deepEqual(s.attacks.map(fields), [
    { name: 'Rapier +1', hit: 8, dc: null, damage: '1d8+5', range: '5 ft.', notes: 'Martial, Finesse' },
    { name: 'Longbow', hit: 9, dc: null, damage: '1d8+4', range: '150/600 ft.', notes: 'Martial' },
    { name: 'Spear', hit: 5, dc: null, damage: '1d6+2', range: '5 ft. / thrown 20/60 ft.', notes: 'Simple, Thrown' },
  ]);
  assert.equal(s.details.inventory[3].meta.damageType,'Piercing');
  assert.equal(s.attacks[0].meta.ref,s.details.inventory[3].meta.ref);
  assert.equal(s.details.inventory.length, 8);
  assert.deepEqual(fields(s.details.inventory[6]), { name: 'Stowed sword', quantity: 1, equipped: false, notes:'Martial' });
  const wand=s.details.inventory[7];
  assert.equal(wand.meta.chargeMax,5);
  assert.equal(wand.meta.chargesUsed,3);
  assert.ok(!wand.notes,'Changing a charge should never leave a stale charge count in the notes');
  hero.inventory[2].equipped = true;
  assert.equal(map(hero).ac, 21);
  hero.inventory[0].definition.grantedModifiers = [bonus('armor-class', 2)];
  hero.inventory[2].definition.grantedModifiers = [bonus('armor-class', 1)];
  assert.equal(map(hero).ac, 22);
  hero.inventory = [item('Leather', { armorTypeId: 1, armorClass: 11 })];
  assert.equal(map(hero).ac, 16);
  hero.inventory = [];
  hero.modifiers.class.push({ type: 'set', subType: 'unarmored-armor-class', statId: 1 });
  assert.equal(map(hero).ac, 16);
});

test('spell sources, preparation, slots, class features, action counters and save DCs', () => {
  const light = { definition: { name: 'Light', level: 0 }, prepared: false };
  const spell = { definition: { name: 'Frost cone', level: 2, school: 'Evocation', requiresSavingThrow: true,
    saveDcAbilityId: 2, range: { rangeValue: 30 }, modifiers: [{ type: 'damage', friendlySubtypeName: 'Cold', die: { diceString: '3d6' } }] } };
  const s = map({
    classes: [{ id: 77, level: 3, definition: { name: 'Wizard', spellCastingAbilityId: 4,
      spellRules: { levelSpellSlots: [[], [2], [3], [4, 2]] } },
      classFeatures: [{ definition: { name: 'Arcane Recovery' } }, { definition: { name: 'Future', requiredLevel: 4 } }] }],
    stats: stats(10, 14, 12, 18, 12, 8), modifiers: { feat: [bonus('spell-save-dc', 1)] },
    classSpells: [{ characterClassId: 77, spells: [light, spell], alwaysPreparedSpells: [spell], cantrips: [light] }],
    spells: { race: [{ definition: { name: 'Fog', level: 1, concentration: true } }] },
    spellSlots: [{ level: 1, used: 2, available: 0 }, { level: 2, used: 0, available: 0 }],
    actions: { class: [{ name: 'Arcane Recovery', limitedUse: { maxUses: 1, numberUsed: 0 } }] },
    customActions: [{ name: 'Shock', displayAsAttack: true, fixedToHit: 5, diceCount: 1, diceType: 4, damageBonus: -1,
      range: 15, limitedUse: { maxUses: -1, useProficiencyBonus: true, numberUsed: 1 } }],
    feats: [{ definition: { name: 'Keen Mind' } }],
  });
  assert.equal(s.details.spellAbility, 'intelligence');
  assert.equal(s.details.spellDc, 15);
  assert.equal(s.details.spellAttack, 6);
  assert.deepEqual(s.details.slots, { 1: { max: 4, used: 2 }, 2: { max: 2, used: 0 } });
  assert.deepEqual(s.details.spellbook.map(fields), [{ name: 'Light', level: 0, prepared: true },
    { name: 'Frost cone', level: 2, prepared: true, notes: 'Evocation · 30 ft.' },
    { name: 'Fog', level: 1, notes: 'Concentration' }]);
  assert.deepEqual(s.details.features.map(fields), [
    { name: 'Arcane Recovery', uses: 0, max: 1 }, { name: 'Shock', uses: 1, max: 2 }, { name: 'Keen Mind' },
  ]);
  const {dc,damage,save,damageType}=s.details.spellbook[1].meta;
  assert.deepEqual({dc,damage,save,damageType},{dc:15,damage:'3d6',save:'dexterity',damageType:'Cold'});
  assert.deepEqual(s.attacks.map(fields), [
    { name: 'Shock', hit: 5, damage: '1d4-1', dc: null, range: '15 ft.', notes: '' },
  ]);
});

test('mixed casters use their spell progression, separating pact slots and rounding rules', () => {
  const caster = (name, level, divisor, table) => ({ level, definition: { name,
    spellRules: { multiClassSpellSlotDivisor: divisor, levelSpellSlots: table } } });
  const hero = {
    classes: [caster('Wizard', 2, 1, [[], [2], [3], [4, 2], [4, 3]]),
      caster('Ranger', 3, 2, [[], [2], [2], [3]]), caster('Warlock', 1, 0, [[], [1]])],
    spellSlots: [{ level: 1, used: 0 }, { level: 2, used: 1 }], pactMagic: [{ level: 1, used: 1 }],
  };
  assert.deepEqual(map(hero).details.slots, { 1: { max: 5, used: 1 }, 2: { max: 3, used: 1 } });
  hero.classes[1].definition.spellRules.levelSpellSlots[1] = [0];
  assert.deepEqual(map(hero).details.slots, { 1: { max: 5, used: 1 }, 2: { max: 2, used: 1 } });
});

test('explicit overrides, zeroes, missing inputs and unsupported formulas do not create false rolls', () => {
  assert.deepEqual(map(null), {});
  assert.deepEqual(map({ name: 'Scout', baseHitPoints: 10, stats: [{ id: 1, value: 8 }] }),
    { name: 'Scout', scores: [8, null, null, null, null, null] });
  const s = map({
    name: 'Briar', stats: stats(10, 8, 12, 12, 8, 14), overrideHitPoints: 30, removedHitPoints: 45,
    customSpeeds: [{ movementId: 1, distance: 25 }], currentXp: 0, conditions: [],
    characterValues: [{ typeId: 1, value: '17' }, { typeId: 26, valueId: '14', value: 4 },
      { typeId: 23, valueId: 14, value: 0 }, { typeId: 39, valueId: '1', value: -1 }],
    inventory: [item('Blade', { attackType: 1, damage: { diceString: '2d4+1d6' } })],
  });
  assert.equal(s.ac, 17);
  assert.equal(s.maxHp, 30);
  assert.equal(s.passive, 10);
  assert.equal(s.initiativeBonus, -1);
  assert.equal(s.speed, '25 ft.');
  assert.equal(s.details.xp, 0);
  assert.deepEqual(s.vitals, { hp: 0, exhaustion: 0 });
  assert.deepEqual(s.details.skills.perception, { rank: 2, override: 0 });
  assert.deepEqual(s.details.saves.strength, { bonus: -1 });
  assert.equal(s.attacks[0].damage, '');
  assert.deepEqual(map({ inventory: [], classSpells: [], feats: [] }),
    { attacks: [], details: { inventory: [], spellbook: [], features: [] } });
});

test('personal sheet fields are allowlisted without account data, raw rule descriptions or permissions', () => {
  const secret = 'PRIVATE';
  const s = map({
    name: 'Ari', username: secret, avatarUrl: secret, readonlyUrl: secret, campaign: { dmUsername: secret },
    userId: 42, notes: { backstory: 'A new story', dmNotes: secret }, traits: { flaws: 'Late', secret }, knownLanguages: secret, originStory: secret,
    player: secret, details: { coins: { gp: 10 } }, secret, face: 14, hair: 'Black', age: 20, faith: 'Moon',
    modifiers: { forged: [proficient(secret)] },
    background: { definition: { name: 'Acolyte', description: secret } },
    spells: { race: [{ definition: { name: 'Ward', level: 1, description: secret, snippet: secret } }] },
    inventory: [item('Arrow', { notes: secret }, { notes: secret }), item('<img src="PRIVATE">'), item('https://host/PRIVATE')],
    customActions: [{ name: 'Jump', description: secret, notes: secret }],
    characterValues: [{ typeId: 45, value: secret, notes: secret }],
  });
  const plain=structuredClone(s);
  for (const list of ['spellbook','inventory','features']) plain.details[list]=plain.details[list].map(fields);
  assert.deepEqual(plain, { name: 'Ari', attacks: [], details: {
    background: 'Acolyte', backstory:'A new story',flaws:'Late',hair:'Black',age:'20',faith:'Moon',spellbook: [{ name: 'Ward', level: 1 }], features: [{ name: 'Jump' }],
    inventory: [{ name: 'Arrow', quantity: 1, equipped: true }],
  } });
  assert.doesNotMatch(JSON.stringify(s), /PRIVATE|https|<img/);
});

test('invalid optional data is ignored and oversized lists stay inside the save limits', () => {
  const list = Array.from({ length: 210 }, (_, i) => ({ name: i + '"'.repeat(240) }));
  const s = map({
    name: 'A'.repeat(300), stats: [false, null, 'x', { id: 1, value: -1 }],
    temporaryHitPoints: 100000, deathSaves: { failCount: 4 }, conditions: [{ id: 4, level: 100 }],
    currencies: { gp: '1.5', cp: -1 }, modifiers: { feat: [{}], race: {} }, classes: false,
    inventory: list.map(v => item(v.name, {}, { quantity: 1000000, isAttuned: true })),
    classSpells: [{ spells: list.map(v => ({ definition: { ...v, level: 2, school: '"'.repeat(120) } })) }],
    customActions: list.map(v => ({ ...v, displayAsAttack: true, fixedToHit: 0, limitedUse: { maxUses: 3, numberUsed: 1 } })),
  });
  assert.equal(s.name.length, 250);
  assert.equal(s.scores, undefined);
  assert.equal(s.vitals, undefined);
  assert.equal(s.details.coins, undefined);
  assert.equal(s.attacks.length, attackLimit);
  assert.equal(s.details.inventory.length, 150);
  assert.equal(s.details.inventory[0].name.length, 120);
  assert.equal(s.details.spellbook.length, 200);
  assert.equal(s.details.features.length, 100);
});
