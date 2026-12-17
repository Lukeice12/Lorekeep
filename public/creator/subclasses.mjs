// Additional subclass feature schedules. The primary options live in
// progression.mjs. Spells in a schedule are granted at that class level,
// independently of preparation capacity or total character level.
import {specialistPaths} from './specialists.mjs';
import {revisedPaths} from './revised-paths.mjs';
import {earlierPaths} from './legacy-paths.mjs';
export const extraSubclasses={
  ...specialistPaths,
  "Barbarian":{
    "Path of the Wild Heart":{"levels":{"3":["Animal Speaker","Rage of the Wilds"],"6":["Aspect of the Wilds"],"10":["Nature Speaker"],"14":["Power of the Wilds"]},"spells":{"3":["Beast Sense","Speak with Animals"],"10":["Commune with Nature"]}},
    "Path of the World Tree":{"levels":{"3":["Vitality of the Tree"],"6":["Branches of the Tree"],"10":["Battering Roots"],"14":["Travel Along the Tree"]}},
    "Path of the Zealot":{"levels":{"3":["Divine Fury","Warrior of the Gods"],"6":["Fanatical Focus"],"10":["Zealous Presence"],"14":["Rage of the Gods"]}},
  },
  "Bard":{
    "College of Dance":{"levels":{"3":["Dazzling Footwork"],"6":["Inspiring Movement","Tandem Footwork"],"14":["Leading Evasion"]}},
    "College of Glamour":{"levels":{"3":["Beguiling Magic","Mantle of Inspiration"],"6":["Mantle of Majesty"],"14":["Unbreakable Majesty"]},"spells":{"3":["Charm Person","Mirror Image"],"6":["Command"]}},
    "College of Valor":{"levels":{"3":["Combat Inspiration","Martial Training"],"6":["Extra Attack"],"14":["Battle Magic"]}},
  },
  "Cleric":{
    "Light Domain":{"levels":{"3":["Light Domain Spells","Radiance of the Dawn","Warding Flare"],"6":["Improved Warding Flare"],"17":["Corona of Light"]},"spells":{"3":["Burning Hands","Faerie Fire","Scorching Ray","See Invisibility"],"5":["Daylight","Fireball"],"7":["Arcane Eye","Wall of Fire"],"9":["Flame Strike","Scrying"]}},
    "Trickery Domain":{"levels":{"3":["Blessing of the Trickster","Trickery Domain Spells","Invoke Duplicity"],"6":["Trickster’s Transposition"],"17":["Improved Duplicity"]},"spells":{"3":["Charm Person","Disguise Self","Invisibility","Pass without Trace"],"5":["Hypnotic Pattern","Nondetection"],"7":["Confusion","Dimension Door"],"9":["Dominate Person","Modify Memory"]}},
    "War Domain":{"levels":{"3":["Guided Strike","War Domain Spells","War Priest"],"6":["War God’s Blessing"],"17":["Avatar of Battle"]},"spells":{"3":["Guiding Bolt","Magic Weapon","Shield of Faith","Spiritual Weapon"],"5":["Crusader’s Mantle","Spirit Guardians"],"7":["Fire Shield","Freedom of Movement"],"9":["Hold Monster","Steel Wind Strike"]}},
  },
  "Druid":{
    "Circle of the Moon":{"levels":{"3":["Circle Forms","Circle of the Moon Spells"],"6":["Improved Circle Forms"],"10":["Moonlight Step"],"14":["Lunar Form"]},"spells":{"3":["Cure Wounds","Moonbeam","Starry Wisp"],"5":["Conjure Animals"],"7":["Fount of Moonlight"],"9":["Mass Cure Wounds"]}},
    "Circle of the Sea":{"levels":{"3":["Circle of the Sea Spells","Wrath of the Sea"],"6":["Aquatic Affinity"],"10":["Stormborn"],"14":["Oceanic Gift"]},"spells":{"3":["Fog Cloud","Gust of Wind","Ray of Frost","Shatter","Thunderwave"],"5":["Lightning Bolt","Water Breathing"],"7":["Control Water","Ice Storm"],"9":["Conjure Elemental","Hold Monster"]}},
    "Circle of the Stars":{"levels":{"3":["Star Map","Starry Form"],"6":["Cosmic Omen"],"10":["Twinkling Constellations"],"14":["Full of Stars"]},"spells":{"3":["Guidance","Guiding Bolt"]}},
  },
  "Fighter":{
    "Battle Master":{"levels":{"3":["Combat Superiority","Student of War"],"7":["Know Your Enemy"],"10":["Improved Combat Superiority"],"15":["Relentless"],"18":["Ultimate Combat Superiority"]}},
    "Eldritch Knight":{"levels":{"3":["Spellcasting","War Bond"],"7":["War Magic"],"10":["Eldritch Strike"],"15":["Arcane Charge"],"18":["Improved War Magic"]},"third":true},
    "Psi Warrior":{"levels":{"3":["Psionic Power","Protective Field","Psionic Strike","Telekinetic Movement"],"7":["Telekinetic Adept"],"10":["Guarded Mind"],"15":["Bulwark of Force"],"18":["Telekinetic Master"]},"spells":{"18":["Telekinesis"]}},
    "Gunslinger":{"levels":{"3":["Firearm Proficiency","Gunsmith","Adept Marksman"],"7":["Quickdraw"],"10":["Rapid Repair"],"15":["Lightning Reload"],"18":["Vicious Intent","Hemorrhaging Critical"]},"source":"Critical Role"},
  },
  "Monk":{
    "Warrior of Mercy":{"levels":{"3":["Hand of Harm","Hand of Healing","Implements of Mercy"],"6":["Physician’s Touch"],"11":["Flurry of Healing and Harm"],"17":["Hand of Ultimate Mercy"]}},
    "Warrior of Shadow":{"levels":{"3":["Shadow Arts"],"6":["Shadow Step"],"11":["Improved Shadow Step"],"17":["Cloak of Shadows"]},"spells":{"3":["Darkness","Minor Illusion"]}},
    "Warrior of the Elements":{"levels":{"3":["Elemental Attunement","Manipulate Elements"],"6":["Elemental Burst"],"11":["Stride of the Elements"],"17":["Elemental Epitome"]},"spells":{"3":["Elementalism"]}},
    "Way of the Cobalt Soul":{"levels":{"3":["Extract Aspects"],"6":["Extort Truth","Mystical Erudition"],"11":["Mind of Mercury"],"17":["Debilitating Barrage"]},"source":"Critical Role"},
  },
  "Paladin":{
    "Oath of Glory":{"levels":{"3":["Oath of Glory Spells","Inspiring Smite","Peerless Athlete"],"7":["Aura of Alacrity"],"15":["Glorious Defense"],"20":["Living Legend"]},"spells":{"3":["Guiding Bolt","Heroism"],"5":["Enhance Ability","Magic Weapon"],"9":["Haste","Protection from Energy"],"13":["Compulsion","Freedom of Movement"],"17":["Legend Lore","Yolande’s Regal Presence"]}},
    "Oath of the Ancients":{"levels":{"3":["Oath of the Ancients Spells","Nature’s Wrath"],"7":["Aura of Warding"],"15":["Undying Sentinel"],"20":["Elder Champion"]},"spells":{"3":["Ensnaring Strike","Speak with Animals"],"5":["Misty Step","Moonbeam"],"9":["Plant Growth","Protection from Energy"],"13":["Ice Storm","Stoneskin"],"17":["Commune with Nature","Tree Stride"]}},
    "Oath of Vengeance":{"levels":{"3":["Oath of Vengeance Spells","Vow of Enmity"],"7":["Relentless Avenger"],"15":["Soul of Vengeance"],"20":["Avenging Angel"]},"spells":{"3":["Bane","Hunter’s Mark"],"5":["Hold Person","Misty Step"],"9":["Haste","Protection from Energy"],"13":["Banishment","Dimension Door"],"17":["Hold Monster","Scrying"]}},
    "Oath of the Open Sea":{"levels":{"3":["Oath of the Open Sea Spells","Marine Layer","Fury of the Tides"],"7":["Aura of Liberation"],"15":["Stormy Waters"],"20":["Mythic Swashbuckler"]},"spells":{"3":["Create or Destroy Water","Expeditious Retreat"],"5":["Augury","Misty Step"],"9":["Call Lightning","Freedom of the Waves"],"13":["Control Water","Freedom of Movement"],"17":["Commune with Nature","Freedom of the Winds"]},"source":"Critical Role"},
  },
  "Ranger":{
    "Beast Master":{"levels":{"3":["Primal Companion"],"7":["Exceptional Training"],"11":["Bestial Fury"],"15":["Share Spells"]}},
    "Fey Wanderer":{"levels":{"3":["Dreadful Strikes","Fey Wanderer Spells","Otherworldly Glamour"],"7":["Beguiling Twist"],"11":["Fey Reinforcements"],"15":["Misty Wanderer"]},"spells":{"3":["Charm Person"],"5":["Misty Step"],"9":["Summon Fey"],"13":["Dimension Door"],"17":["Mislead"]}},
    "Gloom Stalker":{"levels":{"3":["Dread Ambusher","Gloom Stalker Spells","Umbral Sight"],"7":["Iron Mind"],"11":["Stalker’s Flurry"],"15":["Shadowy Dodge"]},"spells":{"3":["Disguise Self"],"5":["Rope Trick"],"9":["Fear"],"13":["Greater Invisibility"],"17":["Seeming"]}},
  },
  "Rogue":{
    "Arcane Trickster":{"levels":{"3":["Spellcasting","Mage Hand Legerdemain"],"9":["Magical Ambush"],"13":["Versatile Trickster"],"17":["Spell Thief"]},"spells":{"3":["Mage Hand"]},"third":true},
    "Assassin":{"levels":{"3":["Assassinate","Assassin’s Tools"],"9":["Infiltration Expertise"],"13":["Envenom Weapons"],"17":["Death Strike"]}},
    "Soulknife":{"levels":{"3":["Psionic Power","Psi-Bolstered Knack","Psychic Whispers","Psychic Blades"],"9":["Soul Blades"],"13":["Psychic Veil"],"17":["Rend Mind"]}},
  },
  "Sorcerer":{
    "Aberrant Sorcery":{"levels":{"3":["Psionic Spells","Telepathic Speech"],"6":["Psionic Sorcery","Psychic Defenses"],"14":["Revelation in Flesh"],"18":["Warping Implosion"]},"spells":{"3":["Arms of Hadar","Calm Emotions","Detect Thoughts","Dissonant Whispers","Mind Sliver"],"5":["Hunger of Hadar","Sending"],"7":["Black Tentacles","Summon Aberration"],"9":["Telepathic Bond","Telekinesis"]}},
    "Clockwork Sorcery":{"levels":{"3":["Clockwork Spells","Restore Balance"],"6":["Bastion of Law"],"14":["Trance of Order"],"18":["Clockwork Cavalcade"]},"spells":{"3":["Aid","Alarm","Lesser Restoration","Protection from Evil and Good"],"5":["Dispel Magic","Protection from Energy"],"7":["Freedom of Movement","Summon Construct"],"9":["Greater Restoration","Wall of Force"]}},
    "Wild Magic Sorcery":{"levels":{"3":["Wild Magic Surge","Tides of Chaos"],"6":["Bend Luck"],"14":["Controlled Chaos"],"18":["Tamed Surge"]}},
  },
  "Warlock":{
    "Archfey Patron":{"levels":{"3":["Archfey Spells","Steps of the Fey"],"6":["Misty Escape"],"10":["Beguiling Defenses"],"14":["Bewitching Magic"]},"spells":{"3":["Calm Emotions","Faerie Fire","Misty Step","Phantasmal Force","Sleep"],"5":["Blink","Plant Growth"],"7":["Dominate Beast","Greater Invisibility"],"9":["Dominate Person","Seeming"]}},
    "Celestial Patron":{"levels":{"3":["Celestial Spells","Healing Light"],"6":["Radiant Soul"],"10":["Celestial Resilience"],"14":["Searing Vengeance"]},"spells":{"3":["Aid","Cure Wounds","Guiding Bolt","Lesser Restoration","Light","Sacred Flame"],"5":["Daylight","Revivify"],"7":["Guardian of Faith","Wall of Fire"],"9":["Greater Restoration","Summon Celestial"]}},
    "Great Old One Patron":{"levels":{"3":["Awakened Mind","Great Old One Spells","Psychic Spells"],"6":["Clairvoyant Combatant"],"10":["Eldritch Hex","Thought Shield"],"14":["Create Thrall"]},"spells":{"3":["Detect Thoughts","Dissonant Whispers","Phantasmal Force","Hideous Laughter"],"5":["Clairvoyance","Hunger of Hadar"],"7":["Confusion","Summon Aberration"],"9":["Modify Memory","Telekinesis"]}},
  },
  "Wizard":{
    "Abjurer":{"levels":{"3":["Abjuration Savant","Arcane Ward"],"6":["Projected Ward"],"10":["Spell Breaker"],"14":["Spell Resistance"]},"spells":{"10":["Counterspell","Dispel Magic"]},"school":"Abjuration"},
    "Diviner":{"levels":{"3":["Divination Savant","Portent"],"6":["Expert Divination"],"10":["The Third Eye"],"14":["Greater Portent"]},"school":"Divination"},
    "Illusionist":{"levels":{"3":["Illusion Savant","Improved Illusions"],"6":["Phantasmal Creatures"],"10":["Illusory Self"],"14":["Illusory Reality"]},"spells":{"3":["Minor Illusion"],"6":["Summon Beast","Summon Fey"]},"school":"Illusion"},
  },
};
for (const [cls,paths] of Object.entries(earlierPaths)) Object.assign(extraSubclasses[cls],paths);
for (const [cls,paths] of Object.entries(revisedPaths)) Object.assign(extraSubclasses[cls],paths);
