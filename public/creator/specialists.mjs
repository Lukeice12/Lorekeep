// Level schedules and choice pools for the supplementary classes.
// Artificer follows the revised Eberron progression. Blood Hunter uses
// the Critical Role class, including the optional Wisdom variant.
export const specialistFeatures={
  Artificer:[["Spellcasting","Tinker’s Magic"],["Replicate Magic Item"],["Artificer Subclass"],["Ability Score Improvement"],["Subclass feature"],["Magic Item Tinker"],["Flash of Genius"],["Ability Score Improvement"],["Subclass feature"],["Magic Item Adept"],["Spell-Storing Item"],["Ability Score Improvement"],[],["Advanced Artifice"],["Subclass feature"],["Ability Score Improvement"],[],["Magic Item Master"],["Epic Boon"],["Soul of Artifice"]],
  'Blood Hunter':[["Hunter’s Bane","Blood Maledict"],["Fighting Style","Crimson Rite"],["Blood Hunter Subclass"],["Ability Score Improvement"],["Extra Attack"],["Brand of Castigation"],["Subclass feature"],["Ability Score Improvement"],["Grim Psychometry"],["Dark Augmentation"],["Subclass feature"],["Ability Score Improvement"],["Brand of Tethering"],["Hardened Soul"],["Subclass feature"],["Ability Score Improvement"],[],["Subclass feature"],["Ability Score Improvement"],["Sanguine Mastery"]],
};
export const specialistProgress={
  Artificer:{
    plans:[0,4,4,4,4,5,5,5,5,6,6,6,6,7,7,7,7,8,8,8],
    items:[0,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,6,6,6],
    cantrips:[2,2,2,2,2,2,2,2,2,3,3,3,3,4,4,4,4,4,4,4],
    prepared:[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15],
  },
  'Blood Hunter':{
    hemocraft:[4,4,4,4,6,6,6,6,6,6,8,8,8,8,8,8,10,10,10,10],
    curses:[1,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5],
  },
};
export const specialistDefaults={
  Artificer:['Alchemist',{"3":["Tools of the Trade","Alchemist Spells","Experimental Elixir"],"5":["Alchemical Savant"],"9":["Restorative Reagents"],"15":["Chemical Mastery"]}],
  'Blood Hunter':['Order of the Ghostslayer',{"3":["Rite of the Dawn","Curse Specialist"],"7":["Aether Walk"],"11":["Brand of Sundering"],"15":["Blood Curse of the Exorcist"],"18":["Rite Revival"]}],
};
export const alchemistSpells={"3":["Healing Word","Ray of Sickness"],"5":["Flaming Sphere","Acid Arrow"],"9":["Gaseous Form","Mass Healing Word"],"13":["Death Ward","Vitriolic Sphere"],"17":["Cloudkill","Raise Dead"]};
export const specialistPaths={
  "Artificer":{
    "Armorer":{"levels":{"3":["Tools of the Trade","Armorer Spells","Arcane Armor","Armor Model"],"5":["Extra Attack"],"9":["Improved Armorer"],"15":["Perfected Armor"]},"spells":{"3":["Magic Missile","Thunderwave"],"5":["Mirror Image","Shatter"],"9":["Hypnotic Pattern","Lightning Bolt"],"13":["Fire Shield","Greater Invisibility"],"17":["Passwall","Wall of Force"]},"source":"Eberron • Forge of the Artificer"},
    "Artillerist":{"levels":{"3":["Tools of the Trade","Artillerist Spells","Eldritch Cannon"],"5":["Arcane Firearm"],"9":["Explosive Cannon"],"15":["Fortified Position"]},"spells":{"3":["Shield","Thunderwave"],"5":["Scorching Ray","Shatter"],"9":["Fireball","Wind Wall"],"13":["Ice Storm","Wall of Fire"],"17":["Cone of Cold","Wall of Force"]},"source":"Eberron • Forge of the Artificer"},
    "Battle Smith":{"levels":{"3":["Tools of the Trade","Battle Smith Spells","Battle Ready","Steel Defender"],"5":["Extra Attack"],"9":["Arcane Jolt"],"15":["Improved Defender"]},"spells":{"3":["Heroism","Shield"],"5":["Shining Smite","Warding Bond"],"9":["Aura of Vitality","Conjure Barrage"],"13":["Aura of Purity","Fire Shield"],"17":["Banishing Smite","Mass Cure Wounds"]},"source":"Eberron • Forge of the Artificer"},
    "Cartographer":{"levels":{"3":["Tools of the Trade","Cartographer Spells","Adventurer’s Atlas","Mapping Magic"],"5":["Guided Precision"],"9":["Ingenious Movement"],"15":["Superior Atlas"]},"spells":{"3":["Faerie Fire","Guiding Bolt","Healing Word"],"5":["Locate Object","Mind Spike"],"9":["Call Lightning","Clairvoyance"],"13":["Banishment","Locate Creature"],"17":["Scrying","Teleportation Circle"]},"source":"Eberron • Forge of the Artificer"},
  },
  "Blood Hunter":{
    "Order of the Lycan":{"levels":{"3":["Heightened Senses","Hybrid Transformation"],"7":["Stalker’s Prowess"],"11":["Advanced Transformation"],"15":["Brand of the Voracious"],"18":["Hybrid Transformation Mastery","Blood Curse of the Howl"]},"source":"Critical Role"},
    "Order of the Mutant":{"levels":{"3":["Mutagencraft","Formulas"],"7":["Strange Metabolism"],"11":["Brand of Axiom"],"15":["Blood Curse of Corrosion"],"18":["Exalted Mutation"]},"source":"Critical Role"},
    "Order of the Profane Soul":{"levels":{"3":["Otherworldly Patron","Pact Magic","Rite Focus"],"7":["Mystic Frenzy","Revealed Arcana"],"11":["Brand of the Sapping Scar"],"15":["Unsealed Arcana"],"18":["Blood Curse of the Souleater"]},"source":"Critical Role"},
  },
};
export const itemPlans={
  2:["Alchemy Jug","Bag of Holding","Cap of Water Breathing","Common magic item (no potion, scroll or curse)","Goggles of Night","Manifold Tool","Repeating Shot","Returning Weapon","Rope of Climbing","Sending Stones","Shield +1","Wand of Magic Detection","Wand of Secrets","Wand of the War Mage +1","Weapon +1","Wraps of Unarmed Power +1"],
  6:["Armor +1","Boots of Elvenkind","Boots of the Winding Path","Cloak of Elvenkind","Cloak of the Manta Ray","Dazzling Weapon","Eyes of Charming","Eyes of Minute Seeing","Gloves of Thievery","Helm of Awareness","Lantern of Revealing","Mind Sharpener","Necklace of Adaptation","Pipes of Haunting","Repulsion Shield","Ring of Swimming","Ring of Water Walking","Sentinel Shield","Spell-Refueling Ring","Wand of Magic Missiles","Wand of Web","Weapon of Warning"],
  10:["Armor of Resistance","Dagger of Venom","Elven Chain","Ring of Feather Falling","Ring of Jumping","Ring of Mind Shielding","Shield +2","Uncommon Wondrous Item","Wand of the War Mage +2","Weapon +2","Wraps of Unarmed Power +2"],
  14:["Armor +2","Arrow-Catching Shield","Flame Tongue","Rare Wondrous Item","Ring of Free Action","Ring of Protection","Ring of the Ram"],
};
export const plansAt=level=>Object.entries(itemPlans).flatMap(([at,names])=>level>=at?names:[]);
export const specialistTools={
  Reanimator:['Alchemist’s Supplies'],
  Alchemist:['Alchemist’s Supplies','Herbalism Kit'],Armorer:['Smith’s Tools'],
  Artillerist:['Woodcarver’s Tools'],'Battle Smith':['Smith’s Tools'],
  Cartographer:['Calligrapher’s Supplies','Cartographer’s Tools'],
};
export const bloodCurses=['the Anxious','Binding','Bloated Agony','Exposure','the Eyeless','the Fallen Puppet','the Marked','the Muddled Mind']
  .map(s=>'Blood Curse of '+s);
export const rites={Flame:'Fire',Frozen:'Cold',Storm:'Lightning',Dead:'Necrotic',Oracle:'Psychic',Roar:'Thunder',Dawn:'Radiant'};
export const formulaeAt=level=>["Aether","Alluring","Celerity","Conversant","Cruelty","Deftness","Embers","Gelid","Impermeable","Mobility","Nighteye","Percipient","Potency","Precision","Rapidity","Reconstruction","Sagacity","Shielded","Unbreakable","Vermillion"]
  .filter(n=>level>=(['Aether','Cruelty','Precision'].includes(n)?11:n==='Reconstruction'?7:3));
export const patronSecrets={
  Archfey:['Blur','Slow'],Celestial:['Lesser Restoration','Revivify'],Fathomless:['Gust of Wind','Lightning Bolt'],
  Fiend:['Scorching Ray','Fireball'],Genie:['Phantasmal Force','Protection from Energy'],'Great Old One':['Detect Thoughts','Haste'],
  Hexblade:['Branding Smite','Blink'],Undead:['Blindness/Deafness','Speak with Dead'],Undying:['Silence','Bestow Curse'],
};
export const profaneSpells=[0,0,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,11];
export const hemocraftStat=b=>b?.picks?.['Blood Hunter.ability']?.[0]==='Wisdom'?4:3;
export const featTiers=(level,...steps)=>steps.filter(t=>level>=t).length;
export const lycanForm=b=>b.picks['Blood Hunter.form']?.[0]==='Hybrid'?
  b.classes.find(c=>c.name==='Blood Hunter'&&c.level>=3&&c.subclass==='Order of the Lycan')?.level||0:0;
