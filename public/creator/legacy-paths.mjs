import {originalPath} from './original-paths.mjs';
import {classicSpellIndex} from './classic.mjs';
// Earlier paths adapted to the core 2024 progression. Features formerly
// earned at 1 or 2 start at 3. Clerics use the core Blessed Strikes choice.
// An expanded list adds options, whereas a grant is always prepared.
export const earlierPaths={
  Wizard:{
    "Order of Scribes":{"levels":{"3":["Wizardly Quill","Awakened Spellbook"],"6":["Manifest Mind"],"10":["Master Scrivener"],"14":["One with the Word"]},"source":"Tasha’s Cauldron of Everything"},
    "Blood Magic":{"levels":{"3":["Blood Channeling","Sanguine Burst"],"6":["Bond of Mutual Suffering"],"10":["Glyph of Hemorrhaging"],"14":["Thicker than Water"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "Chronurgy Magic":{"levels":{"3":["Chronal Shift","Temporal Awareness"],"6":["Momentary Stasis"],"10":["Arcane Abeyance"],"14":["Convergent Future"]},"source":"Explorer’s Guide to Wildemount"},
    "Graviturgy Magic":{"levels":{"3":["Adjust Density"],"6":["Gravity Well"],"10":["Violent Attraction"],"14":["Event Horizon"]},"source":"Explorer’s Guide to Wildemount"},
    "Bladesinging":{"levels":{"3":["Training in War and Song","Bladesong"],"6":["Extra Attack"],"10":["Song of Defense"],"14":["Song of Victory"]},"source":"Tasha’s Cauldron of Everything"},
    "War Magic":{"levels":{"3":["Arcane Deflection","Tactical Wit"],"6":["Power Surge"],"10":["Durable Magic"],"14":["Deflecting Shroud"]},"source":"Xanathar’s Guide to Everything"},
    "School of Necromancy":{"levels":{"3":["Necromancy Savant","Grim Harvest"],"6":["Undead Thralls"],"10":["Inured to Undeath"],"14":["Command Undead"]},"source":"Player’s Handbook (2014)","school":"Necromancy"},
    "School of Transmutation":{"levels":{"3":["Transmutation Savant","Minor Alchemy"],"6":["Transmuter’s Stone"],"10":["Shapechanger"],"14":["Master Transmuter"]},"source":"Player’s Handbook (2014)","school":"Transmutation"},
    "School of Enchantment":{"levels":{"3":["Enchantment Savant","Hypnotic Gaze"],"6":["Instinctive Charm"],"10":["Split Enchantment"],"14":["Alter Memories"]},"source":"Player’s Handbook (2014)","school":"Enchantment"},
    "School of Conjuration":{"levels":{"3":["Conjuration Savant","Minor Conjuration"],"6":["Benign Transportation"],"10":["Focused Conjuration"],"14":["Durable Summons"]},"source":"Player’s Handbook (2014)","school":"Conjuration"},
  },
  Fighter:{
    "Echo Knight":{"levels":{"3":["Manifest Echo","Unleash Incarnation"],"7":["Echo Avatar"],"10":["Shadow Martyr"],"15":["Reclaim Potential"],"18":["Legion of One"]},"source":"Explorer’s Guide to Wildemount"},
    "Arcane Archer":{"levels":{"3":["Arcane Archer Lore","Arcane Shot"],"7":["Magic Arrow","Curving Shot"],"15":["Ever-Ready Shot"]},"source":"Xanathar’s Guide to Everything"},
    "Cavalier":{"levels":{"3":["Bonus Proficiency","Born to the Saddle","Unwavering Mark"],"7":["Warding Maneuver"],"10":["Hold the Line"],"15":["Ferocious Charger"],"18":["Vigilant Defender"]},"source":"Xanathar’s Guide to Everything"},
    "Samurai":{"levels":{"3":["Bonus Proficiency","Fighting Spirit"],"7":["Elegant Courtier"],"10":["Tireless Spirit"],"15":["Rapid Strike"],"18":["Strength Before Death"]},"source":"Xanathar’s Guide to Everything"},
    "Rune Knight":{"levels":{"3":["Bonus Proficiencies","Rune Carver","Giant’s Might"],"7":["Runic Shield"],"10":["Great Stature"],"15":["Master of Runes"],"18":["Runic Juggernaut"]},"source":"Tasha’s Cauldron of Everything"},
    "Banneret":{"levels":{"3":["Rallying Cry"],"7":["Royal Envoy"],"10":["Inspiring Surge"],"15":["Bulwark"]},"source":"Sword Coast Adventurer’s Guide"},
  },
  Barbarian:{
    "Path of the Juggernaut":{"levels":{"3":["Thunderous Blows","Spirit of the Mountain"],"6":["Demolishing Might","Resolute Stance"],"10":["Hurricane Strike"],"14":["Unstoppable"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "Path of the Ancestral Guardian":{"levels":{"3":["Ancestral Protectors"],"6":["Spirit Shield"],"10":["Consult the Spirits"],"14":["Vengeful Ancestors"]},"source":"Xanathar’s Guide to Everything"},
    "Path of the Battlerager":{"levels":{"3":["Battlerager Armor"],"6":["Reckless Abandon"],"10":["Battlerager Charge"],"14":["Spiked Retribution"]},"source":"Sword Coast Adventurer’s Guide"},
    "Path of the Beast":{"levels":{"3":["Form of the Beast"],"6":["Bestial Soul"],"10":["Infectious Fury"],"14":["Call the Hunt"]},"source":"Tasha’s Cauldron of Everything"},
    "Path of the Giant":{"levels":{"3":["Giant’s Power","Giant’s Havoc"],"6":["Elemental Cleaver"],"10":["Mighty Impel"],"14":["Demiurgic Colossus"]},"source":"Bigby Presents - Glory of the Giants"},
    "Path of the Storm Herald":{"levels":{"3":["Storm Aura"],"6":["Storm Soul"],"10":["Shielding Storm"],"14":["Raging Storm"]},"source":"Xanathar’s Guide to Everything"},
    "Path of the Totem Warrior":{"levels":{"3":["Spirit Seeker","Totem Spirit"],"6":["Aspect of the Beast"],"10":["Spirit Walker"],"14":["Totemic Attunement"]},"source":"Player’s Handbook (2014)","spells":{"3":["Beast Sense","Speak with Animals"],"10":["Commune with Nature"]}},
    "Path of Wild Magic":{"levels":{"3":["Magic Awareness","Wild Surge"],"6":["Bolstering Magic"],"10":["Unstable Backlash"],"14":["Controlled Surge"]},"source":"Tasha’s Cauldron of Everything"},
  },
  Bard:{
    "College of Tragedy":{"levels":{"3":["Poetry in Misery","Sorrowful Fate"],"6":["Tale of Hubris","Impending Misfortune"],"14":["Nimbus of Pathos"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "College of Creation":{"levels":{"3":["Mote of Potential","Performance of Creation"],"6":["Animating Performance"],"14":["Creative Crescendo"]},"source":"Tasha’s Cauldron of Everything"},
    "College of Eloquence":{"levels":{"3":["Silver Tongue","Unsettling Words"],"6":["Unfailing Inspiration","Universal Speech"],"14":["Infectious Inspiration"]},"source":"Tasha’s Cauldron of Everything"},
    "College of Swords":{"levels":{"3":["Bonus Proficiencies","Fighting Style","Blade Flourish"],"6":["Extra Attack"],"14":["Master’s Flourish"]},"source":"Xanathar’s Guide to Everything"},
    "College of Whispers":{"levels":{"3":["Psychic Blades","Words of Terror"],"6":["Mantle of Whispers"],"14":["Shadow Lore"]},"source":"Xanathar’s Guide to Everything"},
    "College of Spirits":{"levels":{"3":["Guiding Whispers","Spiritual Focus","Tales from Beyond"],"6":["Spirit Session"],"14":["Mystical Connection"]},"source":"Van Richten’s Guide to Ravenloft","spells":{"3":["Guidance"]}},
  },
  Cleric:{
    "Blood Domain":{"levels":{"3":["Blood Domain Spells","Bonus Proficiency · Martial Weapons","Bloodletting Focus","Crimson Bond"],"6":["Blood Puppet","Sanguine Recall"],"17":["Vascular Corruption Aura"]},"spells":{"3":["False Life","Sleep","Hold Person","Ray of Enfeeblement"],"5":["Haste","Slow"],"7":["Blight","Stoneskin"],"9":["Dominate Person","Hold Monster"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "Moon Domain":{"levels":{"3":["Moon Domain Spells","Clarity of Catha","Blessing of the Full Moon"],"6":["Mind of Two Moons"],"17":["Eclipse of Ill Omen"]},"spells":{"3":["Faerie Fire","Silent Image","Invisibility","Moonbeam"],"5":["Hypnotic Pattern","Major Image"],"7":["Greater Invisibility","Hallucinatory Terrain"],"9":["Dream","Passwall"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "Arcana Domain":{"levels":{"3":["Arcana Domain Spells","Arcane Initiate","Arcane Abjuration"],"6":["Spell Breaker"],"17":["Arcane Mastery"]},"source":"Sword Coast Adventurer’s Guide","spells":{"3":["Detect Magic","Magic Missile","Magic Weapon","Arcanist’s Magic Aura"],"5":["Dispel Magic","Magic Circle"],"7":["Arcane Eye","Secret Chest"],"9":["Planar Binding","Teleportation Circle"]}},
    "Death Domain":{"levels":{"3":["Death Domain Spells","Bonus Proficiency","Reaper","Touch of Death"],"6":["Inescapable Destruction"],"17":["Improved Reaper"]},"source":"Dungeon Master’s Guide","spells":{"3":["False Life","Ray of Sickness","Blindness/Deafness","Ray of Enfeeblement"],"5":["Animate Dead","Vampiric Touch"],"7":["Blight","Death Ward"],"9":["Antilife Shell","Cloudkill"]}},
    "Forge Domain":{"levels":{"3":["Forge Domain Spells","Bonus Proficiencies","Blessing of the Forge","Artisan’s Blessing"],"6":["Soul of the Forge"],"17":["Saint of Forge and Fire"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Identify","Searing Smite","Heat Metal","Magic Weapon"],"5":["Elemental Weapon","Protection from Energy"],"7":["Fabricate","Wall of Fire"],"9":["Animate Objects","Creation"]}},
    "Grave Domain":{"levels":{"3":["Grave Domain Spells","Circle of Mortality","Eyes of the Grave","Path to the Grave"],"6":["Sentinel at Death’s Door"],"17":["Keeper of Souls"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Bane","False Life","Gentle Repose","Ray of Enfeeblement"],"5":["Revivify","Vampiric Touch"],"7":["Blight","Death Ward"],"9":["Antilife Shell","Raise Dead"]}},
    "Knowledge Domain":{"levels":{"3":["Knowledge Domain Spells","Blessings of Knowledge","Knowledge of the Ages"],"6":["Read Thoughts"],"17":["Visions of the Past"]},"source":"Player’s Handbook (2014)","spells":{"3":["Command","Identify","Augury","Suggestion"],"5":["Nondetection","Speak with Dead"],"7":["Arcane Eye","Confusion"],"9":["Legend Lore","Scrying"]}},
    "Nature Domain":{"levels":{"3":["Nature Domain Spells","Acolyte of Nature","Bonus Proficiency","Charm Animals and Plants"],"6":["Dampen Elements"],"17":["Master of Nature"]},"source":"Player’s Handbook (2014)","spells":{"3":["Animal Friendship","Speak with Animals","Barkskin","Spike Growth"],"5":["Plant Growth","Wind Wall"],"7":["Dominate Beast","Grasping Vine"],"9":["Insect Plague","Tree Stride"]}},
    "Order Domain":{"levels":{"3":["Order Domain Spells","Bonus Proficiencies","Voice of Authority","Order’s Demand"],"6":["Embodiment of the Law"],"17":["Order’s Wrath"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Command","Heroism","Hold Person","Zone of Truth"],"5":["Mass Healing Word","Slow"],"7":["Compulsion","Locate Creature"],"9":["Commune","Dominate Person"]}},
    "Peace Domain":{"levels":{"3":["Peace Domain Spells","Implement of Peace","Emboldening Bond","Balm of Peace"],"6":["Protective Bond"],"17":["Expansive Bond"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Heroism","Sanctuary","Aid","Warding Bond"],"5":["Beacon of Hope","Sending"],"7":["Aura of Purity","Resilient Sphere"],"9":["Greater Restoration","Telepathic Bond"]}},
    "Tempest Domain":{"levels":{"3":["Tempest Domain Spells","Bonus Proficiencies","Wrath of the Storm","Destructive Wrath"],"6":["Thunderous Strike"],"17":["Stormborn"]},"source":"Player’s Handbook (2014)","spells":{"3":["Fog Cloud","Thunderwave","Gust of Wind","Shatter"],"5":["Call Lightning","Sleet Storm"],"7":["Control Water","Ice Storm"],"9":["Destructive Wave","Insect Plague"]}},
    "Twilight Domain":{"levels":{"3":["Twilight Domain Spells","Bonus Proficiencies","Eyes of Night","Vigilant Blessing","Twilight Sanctuary"],"6":["Steps of Night"],"17":["Twilight Shroud"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Faerie Fire","Sleep","Moonbeam","See Invisibility"],"5":["Aura of Vitality","Tiny Hut"],"7":["Aura of Life","Greater Invisibility"],"9":["Circle of Power","Mislead"]}},
  },
  Druid:{
    "Circle of the Blighted":{"levels":{"3":["Defile Ground","Blighted Shape"],"6":["Call of the Shadowseeds"],"10":["Foul Conjuration"],"14":["Incarnation of Corruption"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "Circle of Dreams":{"levels":{"3":["Balm of the Summer Court"],"6":["Hearth of Moonlight and Shadow"],"10":["Hidden Paths"],"14":["Walker in Dreams"]},"source":"Xanathar’s Guide to Everything"},
    "Circle of Wildfire":{"levels":{"3":["Wildfire Spells","Summon Wildfire Spirit"],"6":["Enhanced Bond"],"10":["Cauterizing Flames"],"14":["Blazing Revival"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Burning Hands","Cure Wounds","Flaming Sphere","Scorching Ray"],"5":["Plant Growth","Revivify"],"7":["Aura of Life","Fire Shield"],"9":["Flame Strike","Mass Cure Wounds"]}},
    "Circle of the Shepherd":{"levels":{"3":["Speech of the Woods","Spirit Totem"],"6":["Mighty Summoner"],"10":["Guardian Spirit"],"14":["Faithful Summons"]},"source":"Xanathar’s Guide to Everything"},
    "Circle of Spores":{"levels":{"3":["Circle of Spores Spells","Halo of Spores","Symbiotic Entity"],"6":["Fungal Infestation"],"10":["Spreading Spores"],"14":["Fungal Body"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Chill Touch","Blindness/Deafness","Gentle Repose"],"5":["Animate Dead","Gaseous Form"],"7":["Blight","Confusion"],"9":["Cloudkill","Contagion"]}},
  },
  Monk:{
    "Way of the Astral Self":{"levels":{"3":["Arms of the Astral Self"],"6":["Visage of the Astral Self"],"11":["Body of the Astral Self"],"17":["Awakened Astral Self"]},"source":"Tasha’s Cauldron of Everything"},
    "Way of the Drunken Master":{"levels":{"3":["Bonus Proficiencies","Drunken Technique"],"6":["Tipsy Sway"],"11":["Drunkard’s Luck"],"17":["Intoxicated Frenzy"]},"source":"Xanathar’s Guide to Everything"},
    "Way of the Kensei":{"levels":{"3":["Path of the Kensei"],"6":["One with the Blade"],"11":["Sharpen the Blade"],"17":["Unerring Accuracy"]},"source":"Xanathar’s Guide to Everything"},
    "Way of the Long Death":{"levels":{"3":["Touch of Death"],"6":["Hour of Reaping"],"11":["Mastery of Death"],"17":["Touch of the Long Death"]},"source":"Sword Coast Adventurer’s Guide"},
    "Way of the Sun Soul":{"levels":{"3":["Radiant Sun Bolt"],"6":["Searing Arc Strike"],"11":["Searing Sunburst"],"17":["Sun Shield"]},"source":"Xanathar’s Guide to Everything"},
  },
  Paladin:{
    "Oath of Conquest":{"levels":{"3":["Oath of Conquest Spells","Conquering Presence","Guided Strike"],"7":["Aura of Conquest"],"15":["Scornful Rebuke"],"20":["Invincible Conqueror"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Armor of Agathys","Command"],"5":["Hold Person","Spiritual Weapon"],"9":["Bestow Curse","Fear"],"13":["Dominate Beast","Stoneskin"],"17":["Cloudkill","Dominate Person"]}},
    "Oath of the Crown":{"levels":{"3":["Oath of the Crown Spells","Champion Challenge","Turn the Tide"],"7":["Divine Allegiance"],"15":["Unyielding Saint"],"20":["Exalted Champion"]},"source":"Sword Coast Adventurer’s Guide","spells":{"3":["Command","Compelled Duel"],"5":["Warding Bond","Zone of Truth"],"9":["Aura of Vitality","Spirit Guardians"],"13":["Banishment","Guardian of Faith"],"17":["Circle of Power","Geas"]}},
    "Oathbreaker":{"levels":{"3":["Oathbreaker Spells","Control Undead","Dreadful Aspect"],"7":["Aura of Hate"],"15":["Supernatural Resistance"],"20":["Dread Lord"]},"source":"Dungeon Master’s Guide","spells":{"3":["Hellish Rebuke","Inflict Wounds"],"5":["Crown of Madness","Darkness"],"9":["Animate Dead","Bestow Curse"],"13":["Blight","Confusion"],"17":["Contagion","Dominate Person"]}},
    "Oath of Redemption":{"levels":{"3":["Oath of Redemption Spells","Emissary of Peace","Rebuke the Violent"],"7":["Aura of the Guardian"],"15":["Protective Spirit"],"20":["Emissary of Redemption"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Sanctuary","Sleep"],"5":["Calm Emotions","Hold Person"],"9":["Counterspell","Hypnotic Pattern"],"13":["Resilient Sphere","Stoneskin"],"17":["Hold Monster","Wall of Force"]}},
    "Oath of the Watchers":{"levels":{"3":["Oath of the Watchers Spells","Watcher’s Will","Abjure the Extraplanar"],"7":["Aura of the Sentinel"],"15":["Vigilant Rebuke"],"20":["Mortal Bulwark"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Alarm","Detect Magic"],"5":["Moonbeam","See Invisibility"],"9":["Counterspell","Nondetection"],"13":["Aura of Purity","Banishment"],"17":["Hold Monster","Scrying"]}},
  },
  Ranger:{
    "Drakewarden":{"levels":{"3":["Draconic Gift","Drake Companion"],"7":["Bond of Fang and Scale"],"11":["Drake’s Breath"],"15":["Perfected Bond"]},"source":"Fizban’s Treasury of Dragons","spells":{"3":["Thaumaturgy"]}},
    "Horizon Walker":{"levels":{"3":["Horizon Walker Magic","Detect Portal","Planar Warrior"],"7":["Ethereal Step"],"11":["Distant Strike"],"15":["Spectral Defense"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Protection from Evil and Good"],"5":["Misty Step"],"9":["Haste"],"13":["Banishment"],"17":["Teleportation Circle"]}},
    "Monster Slayer":{"levels":{"3":["Monster Slayer Magic","Hunter’s Sense","Slayer’s Prey"],"7":["Supernatural Defense"],"11":["Magic-User’s Nemesis"],"15":["Slayer’s Counter"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Protection from Evil and Good"],"5":["Zone of Truth"],"9":["Magic Circle"],"13":["Banishment"],"17":["Hold Monster"]}},
    "Swarmkeeper":{"levels":{"3":["Gathered Swarm","Swarmkeeper Magic"],"7":["Writhing Tide"],"11":["Mighty Swarm"],"15":["Swarming Dispersal"]},"source":"Tasha’s Cauldron of Everything","spells":{"3":["Faerie Fire","Mage Hand"],"5":["Web"],"9":["Gaseous Form"],"13":["Arcane Eye"],"17":["Insect Plague"]}},
  },
  Rogue:{
    "Inquisitive":{"levels":{"3":["Ear for Deceit","Eye for Detail","Insightful Fighting"],"9":["Steady Eye"],"13":["Unerring Eye"],"17":["Eye for Weakness"]},"source":"Xanathar’s Guide to Everything"},
    "Mastermind":{"levels":{"3":["Master of Intrigue","Master of Tactics"],"9":["Insightful Manipulator"],"13":["Misdirection"],"17":["Soul of Deceit"]},"source":"Xanathar’s Guide to Everything"},
    "Phantom":{"levels":{"3":["Whispers of the Dead","Wails from the Grave"],"9":["Tokens of the Departed"],"13":["Ghost Walk"],"17":["Death’s Friend"]},"source":"Tasha’s Cauldron of Everything"},
    "Scout":{"levels":{"3":["Skirmisher","Survivalist"],"9":["Superior Mobility"],"13":["Ambush Master"],"17":["Sudden Strike"]},"source":"Xanathar’s Guide to Everything"},
    "Swashbuckler":{"levels":{"3":["Fancy Footwork","Rakish Audacity"],"9":["Panache"],"13":["Elegant Maneuver"],"17":["Master Duelist"]},"source":"Xanathar’s Guide to Everything"},
  },
  Sorcerer:{
    "Runechild":{"levels":{"3":["Essence Runes","Runic Magic","Glyphs of Aegis"],"6":["Sigilic Augmentation","Manifest Inscriptions"],"14":["Runic Torrent"],"18":["Arcane Exemplar"]},"spells":{"3":["Longstrider","Protection from Evil and Good","Lesser Restoration","Protection from Poison"],"5":["Glyph of Warding","Magic Circle"],"7":["Death Ward","Freedom of Movement"],"9":["Greater Restoration","Telekinesis"]},"source":"Tal’Dorei Campaign Setting Reborn"},
    "Divine Soul":{"levels":{"3":["Divine Magic","Favored by the Gods"],"6":["Empowered Healing"],"14":["Angelic Form"],"18":["Unearthly Recovery"]},"source":"Xanathar’s Guide to Everything"},
    "Lunar Sorcery":{"levels":{"3":["Lunar Embodiment","Moon Fire"],"6":["Lunar Boons","Waxing and Waning"],"14":["Lunar Empowerment"],"18":["Lunar Phenomenon"]},"source":"Dragonlance: Shadow of the Dragon Queen","spells":{"3":["Shield","Ray of Sickness","Color Spray","Lesser Restoration","Blindness/Deafness","Alter Self","Sacred Flame"],"5":["Dispel Magic","Vampiric Touch","Phantom Steed"],"7":["Death Ward","Confusion","Hallucinatory Terrain"],"9":["Telepathic Bond","Hold Monster","Mislead"]}},
    "Shadow Magic":{"levels":{"3":["Eyes of the Dark","Strength of the Grave"],"6":["Hound of Ill Omen"],"14":["Shadow Walk"],"18":["Umbral Form"]},"source":"Xanathar’s Guide to Everything","spells":{"3":["Darkness"]}},
    "Storm Sorcery":{"levels":{"3":["Wind Speaker","Tempestuous Magic"],"6":["Heart of the Storm","Storm Guide"],"14":["Storm’s Fury"],"18":["Wind Soul"]},"source":"Xanathar’s Guide to Everything"},
  },
  Warlock:{
    "The Fathomless":{"levels":{"3":["Expanded Spell List","Tentacle of the Deep","Gift of the Sea"],"6":["Oceanic Soul","Guardian Coil"],"10":["Grasping Tentacles"],"14":["Fathomless Plunge"]},"source":"Tasha’s Cauldron of Everything","expanded":["Create or Destroy Water","Thunderwave","Gust of Wind","Silence","Lightning Bolt","Sleet Storm","Control Water","Summon Elemental","Arcane Hand","Cone of Cold"]},
    "The Genie":{"levels":{"3":["Expanded Spell List","Genie’s Vessel"],"6":["Elemental Gift"],"10":["Sanctuary Vessel"],"14":["Limited Wish"]},"source":"Tasha’s Cauldron of Everything","expanded":["Detect Evil and Good","Phantasmal Force","Create Food and Water","Phantasmal Killer","Creation","Wish"]},
    "The Hexblade":{"levels":{"3":["Expanded Spell List","Hexblade’s Curse","Hex Warrior"],"6":["Accursed Specter"],"10":["Armor of Hexes"],"14":["Master of Hexes"]},"source":"Xanathar’s Guide to Everything","expanded":["Shield","Wrathful Smite","Blur","Branding Smite","Blink","Elemental Weapon","Phantasmal Killer","Staggering Smite","Banishing Smite","Cone of Cold"]},
    "The Undead":{"levels":{"3":["Expanded Spell List","Form of Dread"],"6":["Grave Touched"],"10":["Necrotic Husk"],"14":["Spirit Projection"]},"source":"Van Richten’s Guide to Ravenloft","expanded":["Bane","False Life","Blindness/Deafness","Phantasmal Force","Phantom Steed","Speak with Dead","Death Ward","Greater Invisibility","Antilife Shell","Cloudkill"]},
    "The Undying":{"levels":{"3":["Expanded Spell List","Among the Dead"],"6":["Defy Death"],"10":["Undying Nature"],"14":["Indestructible Life"]},"source":"Sword Coast Adventurer’s Guide","expanded":["False Life","Ray of Sickness","Blindness/Deafness","Silence","Feign Death","Speak with Dead","Aura of Life","Death Ward","Contagion","Legend Lore"],"spells":{"3":["Spare the Dying"]}},
  },
};
export const genieSpells={
  Dao:["Sanctuary","Spike Growth","Meld into Stone","Stone Shape","Wall of Stone"],
  Djinni:["Thunderwave","Gust of Wind","Wind Wall","Greater Invisibility","Seeming"],
  Efreeti:["Burning Hands","Scorching Ray","Fireball","Fire Shield","Flame Strike"],
  Marid:["Fog Cloud","Blur","Sleet Storm","Control Water","Cone of Cold"],
};
export const divineAffinity={Good:'Cure Wounds',Evil:'Inflict Wounds',Law:'Bless',Chaos:'Bane',Neutrality:'Protection from Evil and Good'};
export const arcaneShots=['Banishing Arrow','Beguiling Arrow','Bursting Arrow','Enfeebling Arrow','Grasping Arrow','Piercing Arrow','Seeking Arrow','Shadow Arrow'];
export const runeOptions=['Cloud Rune','Fire Rune','Frost Rune','Stone Rune','Hill Rune','Storm Rune'];
export const totems=['Bear','Eagle','Elk','Tiger','Wolf'];
export const lunarSpells={'Full Moon':'Shield','New Moon':'Ray of Sickness','Crescent Moon':'Color Spray'};
export function expandedMagic(c,b) {
  const older=originalPath(c);
  if(older?.expanded)return older.expanded.slice(0,Math.ceil(c.level/2)*2);
  if (!c||c.level<(c.edition===2014&&c.name==='Warlock'?1:3)||!Object.hasOwn(earlierPaths,c.name)||!Object.hasOwn(earlierPaths[c.name],c.subclass)) return [];
  const common=earlierPaths[c.name][c.subclass].expanded||[];
  const kind=b?.picks?.['Warlock.genie']?.[0];
  const list=c.subclass==='The Genie'&&Object.hasOwn(genieSpells,kind)?[...common,...genieSpells[kind]]:common;
  return c.edition===2014?list.filter(name=>classicSpellIndex.get(name)?.level<=Math.ceil(c.level/2)):list;
}
export function importedPath(name,subclass) {
  // Beyond's class picker can shorten patron and school names or put the
  // source book in parentheses. Keep the actual imported label for homebrew.
  const text=subclass.replace(/\s*\((?:TCSR|CR|Legacy|2014|2024|XGtE|TCoE|PHB|SCAG|DMG|EGtW|VRGtR)\)$/i,'').replaceAll("'",'’').trim().toLowerCase();
  if (name==='Warlock') return text.replace(/^the /,'').replace(/ patron$/,'');
  if (name==='Blood Hunter') return text.replace(/^(?:order of )?(?:the )?/,'');
  if (name==='Paladin'&&/^(?:oath of )?(?:the )?open sea$/.test(text)) return 'open sea';
  if (name==='Monk'&&/^(?:(?:way|warrior) of )?(?:the )?cobalt soul$/.test(text)) return 'cobalt soul';
  if (name==='Druid') return text.replace(/^circle of (?:the )?stars$/,'stars');
  if (name==='Wizard') return text.replace(/^school of /,'').replace(/ magic$/,'')
    .replace(/^abjuration$/,'abjurer').replace(/^illusion$/,'illusionist').replace(/^divination$/,'diviner').replace(/^evocation$/,'evoker');
  if (name==='Sorcerer') return text.replace(/ sorcery$/,'').replace(/^draconic bloodline$/,'draconic').replace(/^aberrant mind$/,'aberrant').replace(/^clockwork soul$/,'clockwork');
  if (name==='Monk') return text.replace(/^way of /,'warrior of ').replace('the four elements','the elements');
  if (name==='Fighter'&&text==='purple dragon knight') return 'banneret';
  return text;
}
