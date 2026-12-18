// Lorekeep encounter notes. The book names identify the rules being summarized.
// Only the common SRD templates below reuse text from the installed catalog.
import { srd } from './bestiary-data.mjs';

const books = {
  br24: 'D&D Beyond Basic Rules (2024)',
  mcv1: 'Monstrous Compendium Vol. 1 · Spelljammer Creatures',
  fs: 'Frozen Sick',
  lmop: 'Lost Mine of Phandelver',
};
const experience = { 0.125: 25, 0.25: 50, 0.5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 7: 2900, 9: 5000, 15: 13000, 16: 15000 };
function identity(book, name) {
  return {
    key: book + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
    name, source: books[book], caption: books[book], edition: book === 'br24' ? '2024' : '2014',
  };
}
function profile(book, { name, speeds, hover, traits, actions, bonus, reactions, legendary, ...stats }) {
  const movement = Object.keys(speeds).filter(mode => speeds[mode] > 0);
  if (hover) movement.push('hover');
  const speed = Object.entries(speeds).map(([mode, feet]) =>
    (mode === 'walk' ? '' : mode + ' ') + feet + ' ft.' + (mode === 'fly' && hover ? ' (hover)' : '')
  ).join(', ');
  const features = [
    ['Traits', traits], ['Actions', actions], ['Bonus Actions', bonus],
    ['Reactions', reactions], ['Legendary Actions', legendary],
  ].filter(([, rows]) => rows?.length);
  return {
    ...identity(book, name),
    group: stats.family === 'Beast' ? 'Animals' : 'Monsters',
    skills: '', info: [], xp: experience[stats.cr], speed, movement, features, ...stats,
  };
}
// The adventures specify changes to existing 2014 creatures. Preserve their
// unmodified SRD actions without adding a second copy of the rules text.
function adapt(book, template, { name, info, traits, actions, ...changes }) {
  const base = srd.find(p => p.key === template);
  const parts = Object.fromEntries(base.features);
  if (traits) parts.Traits = [...(parts.Traits || []), ...traits];
  if (actions) parts.Actions = actions;
  return {
    ...base, ...identity(book, name), ...changes, xp: experience[changes.cr ?? base.cr],
    hpRoll: changes.hpRoll ?? (changes.maxHp ? changes.maxHp + ' HP (fixed)' : base.hpRoll),
    info: Object.entries({ ...Object.fromEntries(base.info), ...info }),
    features: ['Traits', 'Actions', 'Bonus Actions', 'Reactions'].filter(k => parts[k]).map(k => [k, parts[k]]),
  };
}
const magicResistance = ['Magic Resistance', 'Roll saves against magic with advantage.'];
const noNeeds = ['Unusual Nature', 'Needs no air, food, water or sleep.'];
const legendarySave = uses => [`Legendary Resistance (${uses}/day)`, 'Turn a failed save into a success.'];

// https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks
// The other seven special Pact of the Chain forms are already in SRD 5.2.1.
const tadpole = profile('br24', {
  name: 'Slaad Tadpole', family: 'Aberration', size: 'Tiny', alignment: 'chaotic neutral', face: 79,
  summary: 'A burrowing scout and a special familiar option for Pact of the Chain.',
  cr: 0.125, ac: 12, maxHp: 7, hpRoll: '3d4', speeds: { walk: 30, burrow: 10 },
  scores: [7, 15, 10, 3, 5, 3], initiativeBonus: 2, passive: 7, skills: 'Stealth +4',
  info: [['Senses', 'Darkvision 60 ft.'], ['Languages', 'Slaad (understands only)'],
    ['Resistances', 'Acid, cold, fire, lightning, thunder']],
  traits: [magicResistance],
  actions: [['Bite', 'Melee Attack Roll: +4, reach 5 ft. Hit: 1d6 + 2 piercing.']],
});

// https://www.dndbeyond.com/sources/dnd/mcv1/spelljammer-creatures
const spelljammer = [
  {
    name: 'Asteroid Spider', family: 'Monstrosity', size: 'Gargantuan', alignment: 'neutral evil', face: 80,
    summary: 'A ship hunter that pulls several targets into biting range in a single turn.',
    cr: 15, ac: 17, maxHp: 348, hpRoll: '24d20+96', speeds: { walk: 60, fly: 60 }, hover: true,
    scores: [26, 10, 18, 17, 13, 12], passive: 21, skills: 'CON +9 · WIS +6 · Perception +11 · Stealth +5',
    info: [['Senses', 'Darkvision 120 ft., blindsight 120 ft. with eyes shut']],
    traits: [
      ['False Appearance', 'Start combat curled up, still, eyes and mouth shut for advantage on initiative. An observer who has seen no activity needs DC 18 Investigation to spot the disguise.'],
      legendarySave(3), ['Unusual Nature', 'Needs no air.'],
    ],
    actions: [
      ['Multiattack', 'Use Web Strand twice, then Reel, then bite twice.'],
      ['Bite', 'Melee Attack: +13, reach 10 ft. Hit: 3d8 + 8 piercing and 3d6 acid.'],
      ['Web Strand', 'Ranged Attack: +13, 120 ft. Grapple one creature (escape DC 18), up to six total. Strand AC 12, 20 HP. Fire deals double. Bludgeoning, poison and psychic deal none.'],
      ['Reel', 'Pull all grappled targets up to 60 ft. directly inward.'],
    ],
    bonus: [['Snare Ship (1/day)', 'Choose a visible spelljamming ship within 120 ft. For 1 minute its helms stop working and exposed surfaces become difficult terrain. Dispel Magic DC 18 clears the web. Damage cannot.']],
  },
  {
    name: 'Clockwork Horror', family: 'Construct', size: 'Small', alignment: 'lawful evil', face: 148,
    summary: 'A climbing automaton that can take control of a ship at the helm.',
    cr: 2, ac: 18, maxHp: 60, hpRoll: '8d6+32', speeds: { walk: 30, climb: 30 },
    scores: [14, 14, 18, 13, 14, 10], passive: 16, skills: 'STR +4 · WIS +4 · Perception +6',
    info: [['Senses', 'Darkvision 120 ft.'], ['Languages', 'Thri-kreen, Ziklight'], ['Immunities', 'Lightning, poison'],
      ['Condition immunities', 'Blinded, charmed, deafened, exhaustion, frightened, paralyzed, petrified, poisoned']],
    traits: [
      ['Shutdown', 'Targeted by Dispel Magic, make a CON save against the caster’s DC. Failure means unconscious for 1 minute or until damaged.'],
      noNeeds,
    ],
    actions: [
      ['Multiattack', 'Bite once and saw twice, or fire two jolts.'],
      ['Bite', 'Melee Attack: +4, reach 5 ft. Hit: 1d8 + 2 piercing.'],
      ['Rotating Saw', 'Melee Attack: +4, reach 5 ft. Hit: 1d4 + 2 slashing.'],
      ['Lightning Jolt', 'Ranged Spell Attack: +4, 120 ft. Hit: 1d10 + 2 lightning.'],
      ['Helm Interface', 'Attach to a visible spelljamming helm within 5 ft. to attune immediately, replacing the pilot. No spellcasting required.'],
    ],
    bonus: [['Detach', 'Disconnect from the helm and end attunement.']],
  },
  {
    name: 'Eldritch Lich', family: 'Undead', size: 'Medium', alignment: 'neutral evil', face: 99,
    summary: 'A spellcaster that can stun two foes while casting a spell or striking in melee.',
    cr: 15, ac: 17, maxHp: 165, hpRoll: '22d8+66', speeds: { walk: 30, fly: 30 }, hover: true,
    scores: [11, 18, 16, 19, 14, 12], passive: 17, skills: 'INT +9 · WIS +7 · Arcana +14 · Perception +7',
    info: [['Senses', 'Truesight 120 ft.'], ['Languages', 'Common, Deep Speech, telepathy 120 ft.'],
      ['Resistances', 'Necrotic, poison'], ['Condition immunities', 'Charmed, exhaustion, frightened, paralyzed, poisoned']],
    traits: [
      ['Far Realm Parasite', 'After death, return in 2d4 days within 1d4 miles. Dying in a Magic Circle that confines undead changes the returning body to an otyugh with the same memories.'],
      legendarySave(4), noNeeds,
    ],
    actions: [
      ['Multiattack', 'Use the tentacle or cast a spell, plus two Psychic Whispers.'],
      ['Parasitic Tentacle', 'Melee Attack: +9, reach 10 ft. Hit: 6d6 + 4 piercing and 6d6 + 4 necrotic. DC 17 CON or poisoned. Repeat at turn end until successful. The third failure kills the target and replaces it with a gibbering mouther under the lich’s control on the same initiative.'],
      ['Psychic Whisper', 'One visible creature within 120 ft. makes a DC 17 WIS save. Failure deals 6d6 + 4 psychic and stuns through the end of the lich’s next turn.'],
      ['Spellcasting', 'INT, DC 17. At will — Detect Magic, Mage Hand, Prestidigitation. Twice each per day — Dispel Magic, Hunger of Hadar, Lightning Bolt. Once each per day — Arcane Eye, Dimension Door, Plane Shift (self).'],
    ],
    reactions: [['Far Realm Step', 'After taking damage, teleport with equipment to a visible open spot within 60 ft.']],
  },
  {
    name: 'Fractine', family: 'Construct', size: 'Large', alignment: 'neutral', face: 117,
    summary: 'A flying prison that can hold one creature and deflect damage back at an attacker.',
    cr: 9, ac: 14, maxHp: 110, hpRoll: '13d10+39', speeds: { walk: 0, fly: 60 }, hover: true,
    scores: [1, 13, 16, 18, 18, 11], passive: 18, skills: 'Perception +8',
    info: [['Senses', 'Blindsight only, 360 ft.'],
      ['Condition immunities', 'Blinded, charmed, deafened, exhaustion, frightened, grappled, paralyzed, petrified, poisoned, prone, restrained, stunned']],
    traits: [
      magicResistance, ['Scrying Focus', 'Can serve as a focus for Scrying or similar divination within 5 ft. of the caster.'],
      ['Two-Dimensionality', 'May share space. Creatures and objects count as difficult terrain. Ending a turn inside an object costs 1d10 force damage.'],
      ['Unusual Nature', 'Needs no air, water or sleep.'],
    ],
    actions: [['Extradimensional Touch', 'Melee Spell Attack: +5, reach 5 ft. Hit: 8d6 force.']],
    bonus: [['Imprison', 'One creature sharing its space, no larger than the fractine, must pass DC 16 DEX or enter a sealed demiplane. Capacity one. A captive needs no provisions and can escape by planar travel. Release as a bonus action or automatically on splitting or reaching 0 HP, into the nearest free space.']],
    reactions: [
      ['Mirrored Damage', 'After taking damage from a visible creature within 120 ft., deal 8d6 force to it, halved on a DC 16 CON save.'],
      ['Split', 'While Large, if at least 10 HP remain after bludgeoning, piercing, slashing or thunder damage, split in place into two Medium fractines with half the remaining HP each, rounded down.'],
    ],
  },
  {
    name: 'Gadabout', family: 'Plant', size: 'Medium', alignment: 'unaligned', face: 121, mount: true,
    summary: 'A willing traveler can steer this plant through vacuum and share its air.',
    cr: 0.125, ac: 11, maxHp: 11, hpRoll: '2d8+2', speeds: { walk: 10, fly: 60 }, hover: true,
    scores: [12, 10, 14, 1, 6, 1], passive: 8,
    info: [['Senses', 'Blindsight only, 10 ft.'], ['Vulnerabilities', 'Fire'],
      ['Condition immunities', 'Blinded, charmed, deafened, exhaustion, frightened, paralyzed, petrified']],
    traits: [
      ['Air Envelope', 'Above 0 HP in vacuum, supply air indefinitely for itself and one companion in its space.'],
      ['Unusual Nature', 'Needs no food or sleep.'],
    ],
    actions: [
      ['Multiattack', 'Strike twice with Branch.'],
      ['Branch', 'Melee Attack: +3, reach 5 ft. Hit: 1d4 + 1 slashing.'],
      ['Wrap', 'Move into the space of a willing Small or Medium creature within 5 ft. Grapple it (escape DC 0). It rides along and directs movement on the plant’s turns.'],
    ],
    reactions: [['Unwrap', 'When the rider attempts escape, move to the nearest free space.']],
  },
  {
    name: 'Goon Balloon', family: 'Aberration', size: 'Medium', alignment: 'chaotic evil', face: 118,
    summary: 'A climber that floats out of reach and releases poison when defeated.',
    cr: 0.125, ac: 10, maxHp: 6, hpRoll: '1d8+2', speeds: { walk: 20, climb: 20 }, hover: true,
    scores: [10, 11, 14, 11, 14, 4], passive: 16, skills: 'CON +4 · WIS +4 · Perception +6',
    info: [['Senses', 'Darkvision 60 ft.'], ['Languages', 'Deep Speech'], ['Vulnerabilities', 'Piercing']],
    traits: [
      ['Burst', 'At 0 HP, creatures within 10 ft. must pass DC 12 CON or be poisoned for 1 minute. Repeat at turn end to recover.'],
      ['Unusual Nature', 'Needs no air, food or water.'],
    ],
    actions: [
      ['Multiattack', 'Make two Claw attacks.'],
      ['Claw', 'Melee Attack: +2, reach 5 ft. Hit: 1d6 slashing.'],
      ['Scintillating Eye', 'One visible creature within 30 ft. takes 1d12 psychic, halved on a DC 12 WIS save.'],
    ],
    bonus: [['Float', 'Rise or descend up to 20 ft. without drawing opportunity attacks. Hover if aloft. Cannot be knocked prone in the air.']],
  },
  {
    name: 'Nightmare Beast', family: 'Monstrosity', size: 'Gargantuan', alignment: 'chaotic evil', face: 55,
    summary: 'A siege attacker with a long reach, a devastating gaze and a short-range teleport.',
    cr: 16, ac: 17, maxHp: 232, hpRoll: '15d20+75', speeds: { walk: 30, climb: 30 },
    scores: [26, 10, 21, 9, 12, 15], passive: 11,
    info: [['Senses', 'Darkvision 120 ft.'], ['Languages', 'Understands its creator, cannot speak']],
    traits: [legendarySave(2), ['Siege Monster', 'Double damage against structures and objects.']],
    actions: [
      ['Multiattack', 'Strike twice with Claw and once with Tusk.'],
      ['Claw', 'Melee Attack: +13, reach 15 ft. Hit: 1d12 + 8 slashing. Creatures must pass DC 21 STR or fall prone.'],
      ['Tusk', 'Melee Attack: +13, reach 15 ft. Hit: 2d8 + 8 slashing.'],
      ['Disintegration Gaze (Recharge 5–6)', 'One visible creature within 60 ft. takes 10d6 + 40 force, halved on a DC 18 CON save. At 0 HP the victim disintegrates, leaving its equipment intact.'],
    ],
    bonus: [['Teleport (2/day)', 'Teleport with equipment to a visible open spot within 120 ft.']],
    legendary: [
      ['Timing', 'Spend up to 3 actions, one option at the end of another creature’s turn. Refresh at the start of the beast’s turn.'],
      ['Tusk Attack', 'Strike once with Tusk.'],
      ['Charge (2 actions)', 'Move up to speed without drawing opportunity attacks, then strike twice with Tusk.'],
      ['Frightful Howl (2 actions)', 'Creatures in a 120 ft. cone must pass DC 18 WIS or become frightened for 1 minute. Repeat at turn end to recover.'],
    ],
  },
  {
    name: 'Puppeteer Parasite', family: 'Aberration', size: 'Tiny', alignment: 'neutral evil', face: 149,
    summary: 'An ambusher that heals by draining an attached host.',
    cr: 3, ac: 15, maxHp: 71, hpRoll: '11d4+44', speeds: { walk: 10, fly: 30 }, hover: true,
    scores: [2, 15, 18, 16, 10, 3], passive: 10, skills: 'DEX +4 · CON +6 · WIS +2 · Stealth +4',
    info: [['Senses', 'Blindsight only, 60 ft.'], ['Languages', 'Telepathy 30 ft.'], ['Vulnerabilities', 'Radiant'],
      ['Resistances', 'Fire, necrotic, poison'], ['Condition immunities', 'Charmed, frightened, poisoned']],
    traits: [['Unusual Nature', 'Needs no air or sleep.']],
    actions: [
      ['Cling', 'Melee Attack: +4, reach 5 ft. Hit: 3d6 + 2 necrotic and attach. Cannot repeat while attached. Spend 5 ft. of movement to detach, or someone within reach can spend an action and pass a DC 14 STR check to pry it off.'],
      ['Consume Life', 'The host takes 3d6 + 2 necrotic. Heal by the damage dealt. Does not work on constructs or undead.'],
    ],
    bonus: [['Suggestion (1/day)', 'Cast Suggestion without components, INT, DC 13.']],
  },
  {
    name: 'Star Lancer', family: 'Celestial', size: 'Large', alignment: 'neutral', face: 83, mount: true,
    summary: 'A flying mount that conceals its rider and hits harder after a straight approach.',
    cr: 2, ac: 15, maxHp: 60, hpRoll: '8d10+16', speeds: { walk: 0, fly: 50 },
    scores: [18, 15, 15, 10, 13, 8], passive: 13, skills: 'DEX +4 · CON +4 · Perception +3 · Stealth +4',
    info: [['Languages', 'Celestial, telepathy 120 ft.'], ['Resistances', 'Radiant']],
    traits: [['Flyby', 'Flying out of reach draws no opportunity attack.']],
    actions: [
      ['Horn', 'Melee Attack: +6, reach 5 ft. Hit: 1d6 + 4 piercing. Add 3d6 piercing after moving at least 20 ft. straight at the target immediately before the hit.'],
      ['Invisibility Cloak (3/day)', 'The lancer and one rider, including gear, turn invisible. Ends when concentration breaks or when the lancer or any rider attacks or casts a spell.'],
    ],
  },
  {
    name: 'Yggdrasti', family: 'Plant', size: 'Gargantuan', alignment: 'unaligned', face: 121,
    summary: 'A flying tree that channels incoming lightning through creatures caught in its roots.',
    cr: 7, ac: 15, maxHp: 112, hpRoll: '9d20+18', speeds: { walk: 30, fly: 60 }, hover: true,
    scores: [20, 10, 15, 3, 10, 3], passive: 10,
    info: [['Senses', 'Blindsight only, 120 ft.'], ['Resistances', 'Bludgeoning, piercing'], ['Immunities', 'Lightning'],
      ['Condition immunities', 'Blinded, deafened, exhaustion']],
    traits: [
      ['Cavities', 'Roll 1d4 + 2 for separate shelters. Each fits one Medium, two Small or eight Tiny occupants with three-quarters cover from outside.'],
      ['Lightning Conduit', 'Incoming lightning restores one discharge. Divide that damage evenly among grappled creatures instead of hurting the tree.'],
      ['Unusual Nature', 'Needs no air or sleep.'],
    ],
    actions: [
      ['Multiattack', 'Use Root twice and Lightning Discharge if available.'],
      ['Root', 'Melee Attack: +8, reach 20 ft. Hit: 2d6 + 5 bludgeoning. Grapple a creature hit (escape DC 15), one per root, four total.'],
      ['Lightning Discharge (3/day)', 'One creature within 120 ft. takes 7d8 lightning, halved on a DC 13 DEX save.'],
    ],
  },
].map(p => profile('mcv1', p));

// https://www.dndbeyond.com/sources/dnd/wa/frozen-sick
const darkvision = 'Darkvision 60 ft.';
const feyAncestry = ['Fey Ancestry', 'Advantage on saves against charm. Magic cannot put this elf to sleep.'];
const dwarfResilience = ['Dwarven Resilience', 'Roll saves against poison with advantage.'];
const frozen = [
  adapt('fs', 'giant-frog', {
    name: 'Giant Ice Frog', face: 79, info: { Immunities: 'Cold' },
    summary: 'A cold-immune giant frog that restrains prey with its bite.',
  }),
  adapt('fs', 'giant-toad', {
    name: 'Old Croaker', face: 79, info: { Immunities: 'Cold' }, mount: true,
    summary: 'A cold-immune giant toad trained to ferry one rider across water.',
  }),
  adapt('fs', 'bandit', {
    name: 'Uttolot Bandit (Dwarf)', face: 47, info: { Senses: darkvision, Resistances: 'Poison' },
    traits: [dwarfResilience], summary: 'A bandit with darkvision and a dwarf’s defenses against poison.',
  }),
  adapt('fs', 'bandit', {
    name: 'Uttolot Bandit (Elf)', face: 47, info: { Senses: darkvision },
    traits: [feyAncestry], summary: 'A bandit who can see in the dark and stand watch through magical sleep.',
  }),
  adapt('fs', 'cult-fanatic', {
    name: 'Hulil Lutan', face: 51, alignment: 'neutral evil', speed: '15 ft.', maxHp: 33, hpRoll: '6d8+6',
    info: { Type: 'Medium Humanoid (Dwarf)', Senses: darkvision, Languages: 'Common, Dwarvish', Resistances: 'Poison' },
    traits: [dwarfResilience], summary: 'A dwarf priestess with reduced speed, offensive spells and two melee strikes.',
  }),
  adapt('fs', 'cultist', {
    name: 'Raegrin Mau', face: 51, alignment: 'neutral evil',
    info: { Type: 'Medium Humanoid (Elf)', Senses: darkvision, Languages: 'Common, Elvish' },
    traits: [feyAncestry], summary: 'An elven cultist who resists fear and charm.',
  }),
  adapt('fs', 'swarm-of-poisonous-snakes', {
    name: 'Swarm of Undead Snakes', group: 'Monsters', family: 'Undead', face: 76,
    info: { Type: 'Medium swarm of Tiny undead', Immunities: 'Poison',
      'Condition immunities': 'Charmed, frightened, grappled, paralyzed, petrified, poisoned, prone, restrained, stunned' },
    traits: [['Undead Nature', 'The snakes need no air, food, water or sleep.']],
    summary: 'A swarm that can deliver poison even though its own members are immune.',
  }),
  profile('fs', {
    name: 'Animated Knife', aliases: ['Animated Kitchen Knife'], family: 'Construct', size: 'Tiny', alignment: 'unaligned', face: 131,
    summary: 'An animated kitchen knife that can hide among ordinary utensils.',
    cr: 0.125, ac: 17, maxHp: 12, hpRoll: '5d4', speeds: { walk: 0, fly: 50 },
    scores: [12, 15, 11, 1, 5, 1], passive: 7, skills: 'DEX +4',
    info: [['Senses', 'Blindsight only, 60 ft.'], ['Immunities', 'Poison, psychic'],
      ['Condition immunities', 'Blinded, charmed, deafened, frightened, paralyzed, petrified, poisoned']],
    traits: [
      ['Antimagic Susceptibility', 'Incapacitated in an Antimagic Field. Against Dispel Magic, pass a CON save at the caster’s DC or fall unconscious for 1 minute.'],
      ['False Appearance', 'At rest on a surface, it passes for an ordinary knife.'],
    ],
    actions: [['Knife', 'Melee Attack: +4, reach 5 ft. Hit: 1d4 + 1 piercing.']],
  }),
  adapt('fs', 'flesh-golem', {
    name: 'Damaged Flesh Golem', face: 120, cr: 1, maxHp: 5,
    summary: 'Already berserk with only 5 HP left. One working arm limits the golem to a single slam.',
    actions: [['Slam', 'Melee Attack: +7, reach 5 ft. Hit: 2d8 + 4 bludgeoning.']],
  }),
  adapt('fs', 'wight', {
    name: 'Ferol Sal', face: 95, scores: [15, 14, 16, 16, 13, 15], info: { Languages: 'Draconic, Elvish' },
    summary: 'A wight with a scholar’s intellect who can drain life in place of a sword attack.',
  }),
  profile('fs', {
    name: 'Faerie Dragon (Older)', aliases: ['Green Faerie Dragon', 'Dew'], family: 'Dragon', size: 'Tiny', alignment: 'chaotic good', face: 88,
    summary: 'A stealthy dragon with a disorienting breath weapon. Dew uses the green spell list.',
    cr: 2, ac: 15, maxHp: 14, hpRoll: '4d4+4', speeds: { walk: 10, fly: 60 },
    scores: [3, 20, 13, 14, 12, 16], passive: 13, skills: 'Arcana +4 · Perception +3 · Stealth +7',
    info: [['Senses', darkvision], ['Languages', 'Draconic, Sylvan, telepathy 60 ft. with other faerie dragons']],
    traits: [
      magicResistance,
      ['Innate Spellcasting', 'CHA, DC 13, no material components. Once each per day at green — Dancing Lights, Mage Hand, Minor Illusion, Color Spray, Mirror Image, Suggestion. Add Major Image at blue, Hallucinatory Terrain at indigo and Polymorph at violet.'],
    ],
    actions: [
      ['Bite', 'Melee Attack: +7, reach 5 ft. Hit: 1 piercing.'],
      ['Euphoria Breath (Recharge 5–6)', 'One creature within 5 ft. must pass DC 11 WIS or lose reactions for 1 minute. At each turn start roll 1d6. On 1–4, move full speed randomly without actions or bonus actions. On 5–6, do nothing except repeat the save to recover.'],
    ],
    bonus: [['Superior Invisibility', 'Turn invisible with equipment while maintaining concentration.']],
  }),
  profile('fs', {
    name: 'Revenant', family: 'Undead', size: 'Medium', alignment: 'neutral', face: 95,
    summary: 'A relentless tracker that can paralyze its quarry and return in another body.',
    cr: 5, ac: 13, maxHp: 136, hpRoll: '16d8+64', speeds: { walk: 30 },
    scores: [18, 14, 18, 13, 16, 18], passive: 13, skills: 'STR +7 · CON +7 · WIS +6 · CHA +7',
    info: [['Senses', darkvision], ['Languages', 'Those known in life'], ['Resistances', 'Necrotic, psychic'],
      ['Immunities', 'Poison'], ['Condition immunities', 'Charmed, exhaustion, frightened, paralyzed, poisoned, stunned']],
    traits: [
      ['Regeneration', 'Regain 10 HP at turn start unless damaged by fire or radiant since the last turn. Starting at 0 HP without regenerating destroys this body.'],
      ['Rejuvenation', 'After 24 hours, return at full HP in a humanoid corpse on this plane. Wish can banish the disembodied soul in the meantime.'],
      ['Turn Immunity', 'Cannot be turned.'],
      ['Vengeful Tracker', 'Know the distance and direction to sworn targets even across planes, and when they die.'],
    ],
    actions: [
      ['Multiattack', 'Use Fist twice.'],
      ['Fist', 'Melee Attack: +7, reach 5 ft. Hit: 2d6 + 4 bludgeoning, plus 4d6 against a sworn target. May instead grapple a Large or smaller target (escape DC 14).'],
      ['Vengeful Glare', 'One visible sworn target within 30 ft. must pass DC 15 WIS or be paralyzed until hurt by the revenant or the end of its next turn, then frightened for 1 minute. Repeat at turn end to end fear, with disadvantage while the revenant is visible.'],
    ],
  }),
  profile('fs', {
    name: 'Young Remorhaz', family: 'Monstrosity', size: 'Large', alignment: 'unaligned', face: 123,
    summary: 'A burrowing ambusher that burns creatures fighting at close quarters.',
    cr: 5, ac: 14, maxHp: 93, hpRoll: '11d10+33', speeds: { walk: 30, burrow: 20 },
    scores: [18, 13, 17, 3, 10, 4], passive: 10,
    info: [['Senses', 'Darkvision 60 ft., tremorsense 60 ft.'], ['Immunities', 'Cold, fire']],
    traits: [['Heated Body', 'Touching it or hitting it in melee from within 5 ft. deals 2d6 fire to the attacker.']],
    actions: [['Bite', 'Melee Attack: +6, reach 5 ft. Hit: 3d10 + 4 piercing and 2d6 fire.']],
  }),
];

// Lost Mine of Phandelver (2014), appendix B and encounter adjustments.
// The five non-SRD encounter types also appear in the 2014 Basic Rules.
const phandelver = [
  adapt('lmop', 'zombie', {
    name: 'Ash Zombie', face: 95,
    summary: 'The first blow against this zombie can hinder everyone close to it.',
    traits: [['Ash Puff', 'On first taking damage, living creatures within 5 ft. must pass DC 10 CON or suffer disadvantage on attacks, saves and ability checks for 1 minute. Repeat at turn end to recover.']],
  }),
  adapt('lmop', 'orc', {
    name: 'Brughor Axe-Biter', face: 101, maxHp: 30,
    summary: 'A hardier orc who can close the gap to a foe before swinging a greataxe.',
  }),
  adapt('lmop', 'bugbear', {
    name: 'King Grol', face: 102, maxHp: 45,
    summary: 'A bugbear leader who hits hardest from ambush and has extra staying power.',
  }),
  adapt('lmop', 'goblin', {
    name: 'Lhupo', face: 100, maxHp: 12,
    summary: 'A goblin priest who relies on stealth and a shortbow in combat.',
  }),
  adapt('lmop', 'wolf', {
    name: 'Snarl', face: 52, maxHp: 18,
    summary: 'A sturdy wolf that can knock enemies down and gains an edge fighting beside an ally.',
  }),
  adapt('lmop', 'hobgoblin', {
    name: 'Targor Bloodsword', face: 198, maxHp: 20,
    summary: 'An armored hobgoblin who deals extra damage when an ally engages the same foe.',
  }),
  adapt('lmop', 'goblin', {
    name: 'Yeemik', face: 100, maxHp: 12,
    summary: 'A goblin leader who can slip out of reach after attacking.',
  }),
  adapt('lmop', 'goblin', {
    name: 'Yegg', face: 100, maxHp: 12,
    summary: 'A goblin cook with extra hit points and a quick escape.',
  }),
  profile('lmop', {
    name: 'Evil Mage', aliases: ['Iarno Albrek', 'Glasstaff', 'Hamun Kost'],
    family: 'Humanoid', size: 'Medium', alignment: 'lawful evil', face: 49,
    summary: 'A low-level wizard who can hold a target in place or teleport out of danger.',
    cr: 1, ac: 12, maxHp: 22, hpRoll: '5d8', speeds: { walk: 30 },
    scores: [9, 14, 11, 17, 12, 11], passive: 11, skills: 'INT +5 · WIS +3 · Arcana +5 · History +5',
    info: [['Type', 'Medium Humanoid (Human)'], ['Languages', 'Common, Draconic, Dwarvish, Elvish']],
    traits: [['Spellcasting', 'Wizard 4, INT, DC 13, spell attacks +5. At will — Light, Mage Hand, Shocking Grasp. Level 1 (4 slots) — Charm Person, Magic Missile. Level 2 (3 slots) — Hold Person, Misty Step.']],
    actions: [['Quarterstaff', 'Melee Attack: +1, reach 5 ft. Hit: 1d8 - 1 bludgeoning.']],
  }),
  profile('lmop', {
    name: 'Mormesk the Wraith', family: 'Undead', size: 'Medium', alignment: 'neutral evil', face: 96,
    summary: 'A weaker wraith whose attacks can lower a victim’s maximum hit points.',
    cr: 3, ac: 13, maxHp: 45, hpRoll: '6d8+18', speeds: { walk: 0, fly: 60 },
    scores: [6, 16, 16, 12, 14, 15], passive: 12,
    info: [['Senses', darkvision], ['Languages', 'Common, Infernal'],
      ['Resistances', 'Acid, cold, fire, lightning, thunder, plus bludgeoning, piercing and slashing from nonmagical attacks without silver'],
      ['Immunities', 'Necrotic, poison'], ['Condition immunities', 'Charmed, grappled, paralyzed, petrified, poisoned, prone, restrained']],
    traits: [
      ['Incorporeal Movement', 'Can pass through creatures or objects but cannot stop inside them.'],
      ['Sunlight Sensitivity', 'In sunlight, roll attacks and sight-based Perception checks with disadvantage.'],
    ],
    actions: [['Life Drain', 'Melee Attack: +5, reach 5 ft. Hit: 3d8 + 3 necrotic. DC 13 CON or lose the same amount from maximum HP until a long rest. A maximum of 0 kills the target.']],
  }),
  profile('lmop', {
    name: 'Nezznar the Black Spider', family: 'Humanoid', size: 'Medium', alignment: 'neutral evil', face: 39,
    summary: 'A drow wizard who can cast defensive spells and deliver poison with a staff.',
    cr: 2, ac: 11, maxHp: 27, hpRoll: '6d8', speeds: { walk: 30 },
    scores: [9, 13, 10, 16, 14, 13], passive: 14, skills: 'INT +5 · WIS +4 · Arcana +5 · Perception +4 · Stealth +3',
    info: [['Type', 'Medium Humanoid (Elf)'], ['Senses', 'Darkvision 120 ft.'], ['Languages', 'Elvish, Undercommon'], ['Defense', 'AC 14 with Mage Armor']],
    traits: [
      feyAncestry, ['Sunlight Sensitivity', 'Attack at disadvantage if either Nezznar or the target is in sunlight.'],
      ['Innate Spellcasting', 'No materials. Dancing Lights at will. Darkness and Faerie Fire (DC 12) once each per day.'],
      ['Spellcasting', 'Wizard 4, INT, DC 13, spell attacks +5. At will — Mage Hand, Ray of Frost, Shocking Grasp. Level 1 (4 slots) — Mage Armor, Magic Missile, Shield. Level 2 (3 slots) — Invisibility, Suggestion.'],
    ],
    actions: [['Spider Staff', 'Melee Attack: +1, reach 5 ft. Hit: 1d6 - 1 bludgeoning and 1d6 poison.']],
  }),
  profile('lmop', {
    name: 'Redbrand Ruffian', family: 'Humanoid', size: 'Medium', alignment: 'neutral evil', face: 47,
    summary: 'A street fighter who can make two quick sword attacks.',
    cr: 0.5, ac: 14, maxHp: 16, hpRoll: '3d8+3', speeds: { walk: 30 },
    scores: [11, 14, 12, 9, 9, 11], passive: 9, skills: 'Intimidation +2',
    info: [['Type', 'Medium Humanoid (Human)'], ['Languages', 'Common']],
    actions: [['Multiattack', 'Make two melee attacks.'], ['Shortsword', 'Melee Attack: +4, reach 5 ft. Hit: 1d6 + 2 piercing.']],
  }),
  profile('lmop', {
    name: 'Sildar Hallwinter', family: 'Humanoid', size: 'Medium', alignment: 'neutral good', face: 46,
    summary: 'An armored swordsman who can parry a blow he sees coming.',
    cr: 1, ac: 16, maxHp: 27, hpRoll: '5d8+5', speeds: { walk: 30 },
    scores: [13, 10, 12, 10, 11, 10], passive: 12, skills: 'STR +3 · CON +3 · Perception +2',
    info: [['Type', 'Medium Humanoid (Human)'], ['Languages', 'Common']],
    actions: [
      ['Multiattack', 'Make two melee attacks.'],
      ['Longsword', 'Melee Attack: +3, reach 5 ft. Hit: 1d8 + 1 slashing.'],
      ['Heavy Crossbow', 'Ranged Attack: +2, 100/400 ft. Hit: 1d10 piercing.'],
    ],
    reactions: [['Parry', 'While wielding a melee weapon, add 1d6 AC against one melee hit from a visible attacker.']],
  }),
  profile('lmop', {
    name: 'Banshee', aliases: ['Agatha'], family: 'Undead', size: 'Medium', alignment: 'chaotic evil', face: 96,
    summary: 'A spirit that senses life at great distances and can fell nearby listeners with a wail.',
    cr: 4, ac: 12, maxHp: 58, hpRoll: '13d8', speeds: { walk: 0, fly: 40 }, hover: true,
    scores: [1, 14, 10, 12, 11, 17], passive: 10, skills: 'WIS +2 · CHA +5',
    info: [['Senses', darkvision], ['Languages', 'Common, Elvish'],
      ['Resistances', 'Acid, fire, lightning, thunder, plus bludgeoning, piercing and slashing from nonmagical attacks'],
      ['Immunities', 'Cold, necrotic, poison'],
      ['Condition immunities', 'Charmed, exhaustion, frightened, grappled, paralyzed, petrified, poisoned, prone, restrained']],
    traits: [
      ['Detect Life', 'Sense the direction of living creatures within 5 miles, excluding constructs and undead.'],
      ['Incorporeal Movement', 'Pass through creatures and objects as difficult terrain. Ending a turn inside an object deals 1d10 force to the banshee.'],
    ],
    actions: [
      ['Corrupting Touch', 'Melee Spell Attack: +4, reach 5 ft. Hit: 3d6 + 2 necrotic.'],
      ['Horrifying Visage', 'Non-undead creatures within 60 ft. that see the banshee must pass DC 13 WIS or become frightened for 1 minute. Repeat at turn end, with disadvantage if she is in sight. Success or recovery grants 24 hours of immunity.'],
      ['Wail (1/day)', 'Outside sunlight, affect listeners within 30 ft. except constructs and undead. DC 13 CON. Failure drops the listener to 0 HP. Success deals 3d6 psychic.'],
    ],
  }),
  profile('lmop', {
    name: 'Flameskull', family: 'Undead', size: 'Tiny', alignment: 'neutral evil', face: 94,
    summary: 'A hovering spellcaster that can return after destruction unless the remains are treated.',
    cr: 4, ac: 13, maxHp: 40, hpRoll: '9d4+18', speeds: { walk: 0, fly: 40 }, hover: true,
    scores: [1, 17, 14, 16, 10, 11], passive: 12, skills: 'Arcana +5 · Perception +2',
    info: [['Senses', darkvision], ['Languages', 'Common'], ['Resistances', 'Lightning, necrotic, piercing'],
      ['Immunities', 'Cold, fire, poison'], ['Condition immunities', 'Charmed, frightened, paralyzed, poisoned, prone']],
    traits: [
      magicResistance,
      ['Rejuvenation', 'Return at full HP after 1 hour unless the remains receive holy water, Dispel Magic or Remove Curse.'],
      ['Spellcasting', 'Wizard 5, INT, DC 13, spell attacks +5. No somatic or material components. Mage Hand at will. Level 1 (3 slots) — Magic Missile, Shield. Level 2 (2 slots) — Blur, Flaming Sphere. Level 3 (1 slot) — Fireball.'],
    ],
    actions: [
      ['Multiattack', 'Fire two rays.'],
      ['Fire Ray', 'Ranged Spell Attack: +5, 30 ft. Hit: 3d6 fire.'],
      ['Illumination', 'Switch between 15 ft. of dim light and 15 ft. of bright light followed by 15 ft. of dim light.'],
    ],
  }),
  profile('lmop', {
    name: 'Nothic', family: 'Aberration', size: 'Medium', alignment: 'neutral evil', face: 158,
    summary: 'A watchful predator that can read secrets or strike at range with a gaze.',
    cr: 2, ac: 15, maxHp: 45, hpRoll: '6d8+18', speeds: { walk: 30 },
    scores: [14, 16, 16, 13, 10, 8], passive: 12, skills: 'Arcana +3 · Insight +4 · Perception +2 · Stealth +5',
    info: [['Senses', 'Truesight 120 ft.'], ['Languages', 'Undercommon']],
    traits: [['Keen Sight', 'Advantage on sight-based Perception checks.']],
    actions: [
      ['Multiattack', 'Strike with Claw twice.'],
      ['Claw', 'Melee Attack: +4, reach 5 ft. Hit: 1d6 + 3 slashing.'],
      ['Rotting Gaze', 'One visible creature within 30 ft. must pass DC 12 CON or take 3d6 necrotic.'],
      ['Weird Insight', 'Beat a visible creature’s Deception with Insight to discover one fact about it. Range 30 ft. A creature immune to charm wins automatically.'],
    ],
  }),
  profile('lmop', {
    name: 'Spectator', family: 'Aberration', size: 'Medium', alignment: 'lawful neutral', face: 118,
    summary: 'A hovering guard that can aim different rays at two intruders and reflect spells.',
    cr: 3, ac: 14, maxHp: 39, hpRoll: '6d8+12', speeds: { walk: 0, fly: 30 }, hover: true,
    scores: [8, 14, 14, 13, 14, 11], passive: 16, skills: 'Perception +6',
    info: [['Senses', 'Darkvision 120 ft.'], ['Languages', 'Deep Speech, Undercommon, telepathy 120 ft.'], ['Condition immunities', 'Prone']],
    actions: [
      ['Bite', 'Melee Attack: +1, reach 5 ft. Hit: 1d6 - 1 piercing.'],
      ['Eye Rays', 'Choose up to two different rays against one or two visible creatures within 90 ft. All saves use DC 13.'],
      ['Confusion Ray', 'WIS or lose reactions through the end of the next turn. On that turn stay still and attack a random creature in range, or do nothing if unable.'],
      ['Paralyzing Ray', 'CON or paralyzed for 1 minute. Repeat at turn end to recover.'],
      ['Fear Ray', 'WIS or frightened for 1 minute. Repeat at turn end to recover, with disadvantage while the spectator is visible.'],
      ['Wounding Ray', 'Deal 3d10 necrotic, halved on a successful CON save.'],
      ['Create Food and Water', 'Provide its own supplies for 24 hours.'],
    ],
    reactions: [['Spell Reflection', 'After saving against a spell or being missed by a spell attack, redirect it to a visible creature within 30 ft., possibly the caster. Resolve with a new save or attack roll.']],
  }),
  profile('lmop', {
    name: 'Twig Blight', family: 'Plant', size: 'Small', alignment: 'neutral evil', face: 121,
    summary: 'A motionless ambusher that can locate prey without sight or hearing.',
    cr: 0.125, ac: 13, maxHp: 4, hpRoll: '1d6+1', speeds: { walk: 20 },
    scores: [6, 13, 12, 4, 8, 3], passive: 9, skills: 'Stealth +3',
    info: [['Senses', 'Blindsight only, 60 ft.'], ['Languages', 'Common (understands only)'],
      ['Vulnerabilities', 'Fire'], ['Condition immunities', 'Blinded, deafened']],
    traits: [['False Appearance', 'Passes for a dead shrub while still.']],
    actions: [['Claws', 'Melee Attack: +3, reach 5 ft. Hit: 1d4 + 1 piercing.']],
  }),
];

export const adventures = [tadpole, ...spelljammer, ...frozen, ...phandelver];
