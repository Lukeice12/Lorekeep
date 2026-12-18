// Ancestry-specific choices, fixed training and level gates. The 2014 entries
// are intended for a 2024 build, where ability increases belong to origin.
const old='2014 rules',ee='Elemental Evil (2015)',multiverse='Monsters of the Multiverse';
const small={sizes:['Small']},both={sizes:['Medium','Small']};
const magic=(name,at=1)=>[name,at];
const define=(names,rule={})=>({source:multiverse,traits:names.split('|'),...rule});
const legacy=(names,rule={})=>define(names,{source:old,...rule});
const element=(trait,rule={})=>define(trait,{source:ee,...rule});
const dark={vision:60},deep={vision:120},poison={resist:['Poison']};
const elf={...dark,skills:['perception'],weapons:['Longsword','Shortsword','Longbow','Shortbow']};
const dwarf={...dark,speed:25,...poison,tools:['Smith’s Tools','Brewer’s Supplies','Mason’s Tools'],
  weapons:['Battleaxe','Handaxe','Light Hammer','Warhammer'],stout:true};
const talents=['animal handling','medicine','nature','perception','stealth','survival'];
const longLimbs='Darkvision|Fey Ancestry|Keen Senses|Trance';
const spellborn=(name,spells,stat,rule={})=>define(name,{spells,stat,...rule});
const known=(name,rule={})=>define(name,{source:'Expanded rules',...rule});
const legacyDwarf='Darkvision|Dwarven Resilience|Dwarven Combat Training|Tool Proficiency|Stonecunning (2014)';
const legacyElf=longLimbs+'|Elf Weapon Training';
const infernal={...dark,resist:['Fire'],stat:5,spells:[magic('Thaumaturgy'),magic('Hellish Rebuke',3),magic('Darkness',5)],
  casting:{'Hellish Rebuke':{castAt:2,damage:'3d10',damageType:'Fire',activation:'reaction',save:'dexterity',note:'Innate cast at level 2 · 3d10 fire, half on a Dexterity save.'}}};
const bonusSkill={choices:1},sail={swim:true};
const lorwyn=(traits,rule)=>define(traits,{source:'Lorwyn: First Light',...rule});
const wyrm=(traits,colors,power)=>define('Draconic Ancestry|Breath Weapon|Draconic Resistance|'+traits,
  {source:'Fizban’s Treasury of Dragons',colors,at:{[power]:5}});
export const gemElements={Amethyst:'Force',Crystal:'Radiant',Emerald:'Psychic',Sapphire:'Thunder',Topaz:'Necrotic'};
export const ancestryRules={
  Aasimar:define('Celestial Resistance|Darkvision|Healing Hands|Light Bearer|Celestial Revelation',
    {source:'Player’s Handbook (2024)',...both,...dark,resist:['Radiant','Necrotic'],spells:[magic('Light')],stat:5,at:{'Celestial Revelation':3}}),
  'Dragonborn (2014)':legacy('Draconic Ancestry|Breath Weapon|Damage Resistance',{dragon:true}),
  'Hill Dwarf':legacy(legacyDwarf+'|Dwarven Toughness',{...dwarf,hp:1}),
  'Mountain Dwarf':legacy(legacyDwarf+'|Dwarven Armor Training',{...dwarf,armor:['Light armor','Medium armor']}),
  'High Elf':legacy(legacyElf+'|Cantrip|Extra Language',{...elf,cantrip:'Wizard',stat:3,language:true}),
  'Wood Elf':legacy(legacyElf+'|Fleet of Foot|Mask of the Wild',{...elf,speed:35}),
  Drow:legacy(longLimbs+'|Sunlight Sensitivity|Drow Magic|Drow Weapon Training',
    {...deep,skills:['perception'],weapons:['Rapier','Shortsword','Hand Crossbow'],spells:[magic('Dancing Lights'),magic('Faerie Fire',3),magic('Darkness',5)],stat:5}),
  'Eladrin Elf':legacy(legacyElf+'|Fey Step',{...elf,shortStep:true,stat:3,spells:[magic('Misty Step')],casting:{'Misty Step':{pool:'Fey Step'}}}),
  'Forest Gnome':legacy('Darkvision|Gnome Cunning|Natural Illusionist|Speak with Small Beasts',
    {...dark,...small,speed:25,spells:[magic('Minor Illusion')],stat:3}),
  'Rock Gnome':legacy('Darkvision|Gnome Cunning|Artificer’s Lore|Tinker',{...dark,...small,speed:25,training:['Tinker’s Tools']}),
  'Half-Elf':legacy('Darkvision|Fey Ancestry|Skill Versatility',{...dark,choices:2,language:true}),
  'Half-Orc':legacy('Darkvision|Menacing|Relentless Endurance|Savage Attacks',{...dark,skills:['intimidation']}),
  'Lightfoot Halfling':legacy('Luck|Brave|Halfling Nimbleness|Naturally Stealthy',{...small,speed:25}),
  'Stout Halfling':legacy('Luck|Brave|Halfling Nimbleness|Stout Resilience',{...small,speed:25,...poison}),
  'Human (2014)':legacy('Extra Language',{language:true}),
  'Variant Human':legacy('Skillful|Bonus Feat|Extra Language',{...bonusSkill,feat:true,language:true}),
  'Tiefling (2014)':legacy('Darkvision|Hellish Resistance|Infernal Legacy',infernal),
  'Feral Tiefling':legacy('Darkvision|Hellish Resistance|Infernal Legacy',infernal),
  'Variant Aasimar':legacy('Darkvision|Celestial Resistance|Celestial Legacy',
    {...dark,resist:['Radiant','Necrotic'],stat:5,spells:[magic('Light'),magic('Lesser Restoration',3),magic('Daylight',5)]}),
  'Aarakocra (2014)':element('Flight|Talons',{speed:25,fly:50,natural:[4,'Slashing']}),
  'Deep Gnome (2014)':element('Darkvision|Gnome Cunning|Stone Camouflage',{...deep,...small,speed:25}),
  'Air Genasi (2014)':element('Unending Breath|Mingle with the Wind',{stat:2,spells:[magic('Levitate')],
    casting:{Levitate:{noMaterial:true,note:'This innate cast requires no material component.'}}}),
  'Earth Genasi (2014)':element('Earth Walk|Merge with Stone',{stat:2,spells:[magic('Pass without Trace')],
    casting:{'Pass without Trace':{noMaterial:true,note:'This innate cast requires no material component.'}}}),
  'Fire Genasi (2014)':element('Darkvision|Fire Resistance|Reach to the Blaze',
    {...dark,resist:['Fire'],stat:2,spells:[magic('Produce Flame'),magic('Burning Hands',3)]}),
  'Water Genasi (2014)':element('Acid Resistance|Amphibious|Call to the Wave|Swim',
    {resist:['Acid'],swim:30,stat:2,spells:[magic('Shape Water'),magic('Create or Destroy Water',3)],
      casting:{'Create or Destroy Water':{castAt:2,note:'Innate cast at level 2 · Up to 20 gallons or a 35-foot cube.'}}}),
  'Goliath (2014)':element('Natural Athlete|Stone’s Endurance|Powerful Build|Mountain Born',{skills:['athletics'],powerful:true,resist:['Cold']}),
  Aarakocra:spellborn('Flight|Talons|Wind Caller',[magic('Gust of Wind',3)],null,{fly:true,natural:[6,'Slashing']}),
  'Air Genasi':spellborn('Darkvision|Unending Breath|Lightning Resistance|Mingle with the Wind',
    [magic('Shocking Grasp'),magic('Feather Fall',3),magic('Levitate',5)],null,{...both,...dark,speed:35,resist:['Lightning']}),
  'Earth Genasi':spellborn('Darkvision|Earth Walk|Merge with Stone',[magic('Blade Ward'),magic('Pass without Trace',5)],null,{...both,...dark}),
  'Fire Genasi':spellborn('Darkvision|Fire Resistance|Reach to the Blaze',
    [magic('Produce Flame'),magic('Burning Hands',3),magic('Flame Blade',5)],null,{...both,...dark,resist:['Fire']}),
  'Water Genasi':spellborn('Darkvision|Acid Resistance|Amphibious|Call to the Wave',
    [magic('Acid Splash'),magic('Create or Destroy Water',3),magic('Water Walk',5)],null,{...both,...dark,...sail,resist:['Acid']}),
  'Deep Gnome':spellborn('Darkvision|Gift of the Svirfneblin|Gnomish Magic Resistance|Svirfneblin Camouflage',
    [magic('Disguise Self',3),magic('Nondetection',5)],null,{...deep,...small}),
  Duergar:spellborn('Darkvision|Duergar Magic|Dwarven Resilience|Psionic Fortitude',
    [magic('Enlarge/Reduce',3),magic('Invisibility',5)],null,{...deep,...poison}),
  Eladrin:define(longLimbs+'|Fey Step',{...dark,skills:['perception'],season:true}),
  Fairy:spellborn('Fairy Magic|Flight',[magic('Druidcraft'),magic('Faerie Fire',3),magic('Enlarge/Reduce',5)],null,{...small,fly:true}),
  Firbolg:spellborn('Firbolg Magic|Hidden Step|Powerful Build|Speech of Beast and Leaf',
    [magic('Detect Magic'),magic('Disguise Self')],null,{powerful:true}),
  Githyanki:spellborn('Astral Knowledge|Githyanki Psionics|Psychic Resilience',
    [magic('Mage Hand'),magic('Jump',3),magic('Misty Step',5)],null,{resist:['Psychic'],language:true,...bonusSkill}),
  Githzerai:spellborn('Githzerai Psionics|Mental Discipline|Psychic Resilience',
    [magic('Mage Hand'),magic('Shield',3),magic('Detect Thoughts',5)],null,{resist:['Psychic']}),
  Triton:spellborn('Amphibious|Control Air and Water|Darkvision|Emissary of the Sea|Guardian of the Depths',
    [magic('Fog Cloud'),magic('Gust of Wind',3),magic('Water Walk',5)],null,{...dark,...sail,resist:['Cold']}),
  'Yuan-ti':spellborn('Darkvision|Magic Resistance|Poison Resilience|Serpentine Spellcasting',
    [magic('Poison Spray'),magic('Animal Friendship'),magic('Suggestion',3)],null,{...both,...dark,...poison}),
  Bugbear:define('Darkvision|Fey Ancestry|Long-Limbed|Powerful Build|Sneaky|Surprise Attack',{...dark,skills:['stealth'],powerful:true}),
  Centaur:define('Charge|Equine Build|Hooves|Natural Affinity',{speed:40,powerful:true,natural:[6,'Bludgeoning'],options:talents.filter(k=>!['perception','stealth'].includes(k)),...bonusSkill}),
  Goblin:define('Darkvision|Fey Ancestry|Fury of the Small|Nimble Escape',{...small,...dark}),
  Harengon:define('Hare-Trigger|Leporine Senses|Lucky Footwork|Rabbit Hop',{...both,skills:['perception'],quick:true}),
  Hobgoblin:define('Darkvision|Fey Ancestry|Fey Gift|Fortune from the Many',dark),
  Kenku:define('Expert Duplication|Kenku Recall|Mimicry',{...both,choices:2}),
  Kobold:define('Darkvision|Draconic Cry|Kobold Legacy',{...small,...dark}),
  Lizardfolk:define('Bite|Hold Breath|Hungry Jaws|Natural Armor|Nature’s Intuition',
    {choices:2,options:talents,...sail,natural:[6,'Slashing'],ac:'scales'}),
  Minotaur:define('Horns|Goring Rush|Hammering Horns|Labyrinthine Recall',{natural:[6,'Piercing']}),
  Satyr:define('Ram|Magic Resistance|Mirthful Leaps|Reveler',
    {speed:35,natural:[6,'Bludgeoning'],skills:['performance','persuasion'],instrument:true}),
  'Sea Elf':define(longLimbs+'|Child of the Sea|Friend of the Sea',{...dark,...sail,skills:['perception'],resist:['Cold']}),
  'Shadar-kai':define(longLimbs+'|Blessing of the Raven Queen|Necrotic Resistance',{...dark,skills:['perception'],resist:['Necrotic']}),
  Tabaxi:define('Cat’s Claws|Cat’s Talents|Darkvision|Feline Agility',
    {...both,...dark,climb:true,skills:['perception','stealth'],natural:[6,'Slashing']}),
  Tortle:define('Claws|Hold Breath|Natural Armor|Nature’s Intuition|Shell Defense',
    {...both,natural:[6,'Slashing'],options:talents,...bonusSkill,ac:'shell'}),
  Kender:known('Fearless|Kender Aptitude|Taunt',{...small,...bonusSkill,options:['insight','investigation','sleight of hand','stealth','survival']}),
  'Astral Elf':known('Astral Fire|Darkvision|Fey Ancestry|Keen Senses|Starlight Step|Astral Trance',
    {...dark,skills:['perception'],...bonusSkill,cantrips:['Dancing Lights','Light','Sacred Flame']}),
  Autognome:known('Armored Casing|Built for Success|Healing Machine|Mechanical Nature|Sentry’s Rest|Specialized Design',
    {...small,...poison,ac:'scales',toolCount:2}),
  Giff:known('Astral Spark|Firearms Mastery|Hippo Build',{powerful:true,...sail,weapons:['Musket','Pistol']}),
  Hadozee:known('Dexterous Feet|Glide|Hadozee Dodge',{...both,climb:true}),
  Plasmoid:known('Amorphous|Darkvision|Hold Breath|Natural Resilience|Shape Self',{...both,...dark,resist:['Acid','Poison']}),
  'Thri-kreen':known('Chameleon Carapace|Darkvision|Secondary Arms|Sleepless|Thri-kreen Telepathy',{...both,...dark,ac:'scales'}),
  Owlin:known('Darkvision|Flight|Silent Feathers',{...both,...deep,fly:true,skills:['stealth']}),
  Changeling:define('Changeling Instincts|Shape-Shifter',{...both,choices:2,options:['deception','insight','intimidation','performance','persuasion']}),
  Kalashtar:known('Dual Mind|Mental Discipline|Mind Link|Severed from Dreams',{resist:['Psychic']}),
  Shifter:define('Bestial Instincts|Darkvision|Shifting',{...dark,...bonusSkill,options:['acrobatics','athletics','intimidation','survival']}),
  Warforged:known('Constructed Resilience|Integrated Protection|Sentry’s Rest|Specialized Design',{...poison,protection:1,...bonusSkill,toolCount:1}),
  Dhampir:known('Ancestral Legacy|Darkvision|Deathless Nature|Spider Climb|Vampiric Bite',{...both,...dark,speed:35,climb:true,choices:2}),
  Hexblood:known('Ancestral Legacy|Darkvision|Eerie Token|Hex Magic',{...both,...dark,spells:[magic('Disguise Self'),magic('Hex')],choices:2}),
  Reborn:known('Ancestral Legacy|Deathless Nature|Knowledge from a Past Life',{...both,...poison,choices:2}),
  Leonin:legacy('Darkvision|Claws|Hunter’s Instincts|Daunting Roar',{...dark,speed:35,natural:[4,'Slashing'],...bonusSkill,options:['athletics','intimidation','perception','survival']}),
  Verdan:legacy('Black Blood Healing|Limited Telepathy|Persuasive|Telepathic Insight',{...both,skills:['persuasion']}),
  Loxodon:legacy('Powerful Build|Loxodon Serenity|Natural Armor|Trunk|Keen Smell',{powerful:true,ac:'hide'}),
  'Simic Hybrid':legacy('Darkvision|Animal Enhancement',dark),
  Vedalken:legacy('Vedalken Dispassion|Tireless Precision|Partially Amphibious',
    {...bonusSkill,toolCount:1,options:['arcana','history','investigation','medicine','performance','sleight of hand']}),
  Locathah:legacy('Natural Armor|Observant & Athletic|Leviathan Will|Limited Amphibiousness',
    {ac:'scales',swim:30,skills:['perception','athletics']}),
  Grung:legacy('Arboreal Alertness|Amphibious|Poison Immunity|Poisonous Skin|Standing Leap|Water Dependency',
    {...small,skills:['perception'],speed:25,climb:25,immune:['Poison']}),
  'Yuan-ti Pureblood':legacy('Darkvision|Magic Resistance|Poison Immunity|Innate Spellcasting',
    {...dark,immune:['Poison'],stat:5,spells:[magic('Poison Spray'),magic('Animal Friendship'),magic('Suggestion',3)]}),
  'Chromatic Dragonborn':wyrm('Chromatic Warding',['Black','Blue','Green','Red','White'],'Chromatic Warding'),
  'Gem Dragonborn':wyrm('Psionic Mind|Gem Flight',Object.keys(gemElements),'Gem Flight'),
  'Metallic Dragonborn':wyrm('Metallic Breath Weapon',['Brass','Bronze','Copper','Gold','Silver'],'Metallic Breath Weapon'),
  Boggart:lorwyn('Darkvision|Fey Ancestry|Fury of the Small|Nimble Escape',{...small,...dark}),
  Faerie:lorwyn('Fairy Magic|Flight|Faerie Realm',
    {...small,fly:true,spells:[magic('Druidcraft'),magic('Faerie Fire',3),magic('Enlarge/Reduce',5)]}),
  Flamekin:lorwyn('Darkvision|Fire Resistance|Reach to the Blaze',
    {...both,...dark,resist:['Fire'],spells:[magic('Produce Flame'),magic('Burning Hands',3),magic('Flame Blade',5)]}),
  Kithkin:lorwyn('Brave|Kithkin Nimbleness|Luck|Naturally Stealthy',small),
  'Lorwyn Changeling':lorwyn('Shape Self|Darkvision|Delightful Imitator|Unpredictable Movement',
    {...both,...deep,...bonusSkill,options:['deception','performance']}),
  'Lorwyn-Shadowmoor Elf':lorwyn('Darkvision|Elven Lineage|Fey Ancestry|Keen Senses|Trance',
    {...dark,...bonusSkill,options:['insight','perception','survival']}),
  Rimekin:lorwyn('Cold Fire Magic|Cold Resistance|Darkvision',
    {...both,...dark,resist:['Cold'],spells:[magic('Ray of Frost'),magic('Ice Knife',3),magic('Flame Blade',5)]}),
  Khoravar:define('Darkvision|Fey Ancestry|Fey Gift (Khoravar)|Lethargy Resilience|Skill Versatility',
    {source:'Eberron: Forge of the Artificer',...both,...dark,cantrip:['Cleric','Druid','Wizard']}),
  Bariaur:define('Darkvision|Ram (Bariaur)|Stable Stance|Wanderer’s Instincts',
    {source:'D&D Beyond Drops',...dark,speed:35,...bonusSkill,options:['animal handling','arcana','nature','survival']}),
  Duskling:define('Darkvision|Enhanced Jump|Inner Magic',{source:'D&D Beyond Drops',...dark}),
  Lupin:define('Darkvision|Feral Pounce|Howl|Werewolf Instincts',
    {source:'Ravenloft: The Horrors Within',...both,...dark,...bonusSkill,options:['perception','stealth','survival'],natural:[0,'Slashing']}),
};
export const ancestryTraits=Object.fromEntries(Object.entries(ancestryRules).map(([name,rule])=>[name,rule.traits]));
export function ancestryFor(b) {
  const rule=Object.hasOwn(ancestryRules,b.species)?ancestryRules[b.species]:undefined;
  const choice=b.picks?.['species.lineage']?.[0];
  if (b.species==='Faerie'&&choice==='Shadowmoor') return {...rule,...deep};
  if (b.species==='Lorwyn-Shadowmoor Elf') return choice==='Shadowmoor Elf'?
    {...rule,...deep,spells:[magic('Starry Wisp'),magic('Heroism',3),magic('Gentle Repose',5)]}:
    {...rule,cantrip:'Druid',spells:[magic('Command',3),magic('Silence',5)]};
  if (b.species==='Khoravar') return b.picks?.['species.versatility']?.[0]==='Tool'?{...rule,toolCount:1}:{...rule,...bonusSkill};
  if (b.species==='Duskling'&&b.picks?.['species.inner']?.[0]==='Mobility') return {...rule,speed:40,swim:true,climb:true};
  return rule;
}
export const availableSizes=species=>ancestryRules[species]?.sizes||(['Human','Tiefling'].includes(species)?both.sizes:
  ['Gnome','Halfling'].includes(species)?small.sizes:['Medium']);
export const racialSpells=(b,level)=>(ancestryFor(b)?.spells||[]).filter(([,at])=>level>=at).map(([name])=>name);
export function innateCast(source,name){
  if(source==='Svirfneblin Magic'&&name==='Nondetection')
    return {noMaterial:true,range:'Self',note:'Only on yourself, without a material component.'};
  if(!Object.hasOwn(ancestryRules,source))return;
  const rules=ancestryRules[source].casting;
  return rules&&Object.hasOwn(rules,name)?rules[name]:undefined;
}
