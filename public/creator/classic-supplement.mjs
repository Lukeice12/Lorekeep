// Class, level, school and ritual facts checked against Wizards' free index:
// https://media.wizards.com/2015/downloads/dnd/DnD_SpellLists_1.0.pdf
// A compact overlay for mechanics that differ from their 2024 namesakes.
import {spellIndex} from './spells.mjs';

const names={Ba:'Bard',Cl:'Cleric',Dr:'Druid',Pa:'Paladin',Ra:'Ranger',So:'Sorcerer',Wa:'Warlock',Wi:'Wizard'};
const handbook=[
  ['Blade Ward',0,'Abjuration','Ba So Wa Wi'],
  ['Friends',0,'Enchantment','Ba So Wa Wi'],
  ['Dissonant Whispers',1,'Enchantment','Ba'],
  ['Cloud of Daggers',2,'Conjuration','Ba So Wa Wi'],
  ['Crown of Madness',2,'Enchantment','Ba So Wa Wi'],
  ['Phantasmal Force',2,'Illusion','Ba So Wi'],
  ['Feign Death',3,'Necromancy','Ba Cl Dr Wi',true],
  ['Power Word Heal',9,'Evocation','Ba'],
  ['Thorn Whip',0,'Transmutation','Dr'],
  ['Beast Sense',2,'Divination','Dr Ra',true],
  ['Grasping Vine',4,'Conjuration','Dr Ra'],
  ['Tsunami',8,'Conjuration','Dr'],
  ['Compelled Duel',1,'Enchantment','Pa'],
  ['Searing Smite',1,'Evocation','Pa'],
  ['Thunderous Smite',1,'Evocation','Pa'],
  ['Wrathful Smite',1,'Evocation','Pa'],
  ['Aura of Vitality',3,'Evocation','Pa'],
  ['Blinding Smite',3,'Evocation','Pa'],
  ['Crusader’s Mantle',3,'Evocation','Pa'],
  ['Elemental Weapon',3,'Transmutation','Pa'],
  ['Aura of Life',4,'Abjuration','Pa'],
  ['Aura of Purity',4,'Abjuration','Pa'],
  ['Staggering Smite',4,'Evocation','Pa'],
  ['Banishing Smite',5,'Abjuration','Pa'],
  ['Circle of Power',5,'Abjuration','Pa'],
  ['Destructive Wave',5,'Evocation','Pa'],
  ['Ensnaring Strike',1,'Conjuration','Ra'],
  ['Hail of Thorns',1,'Conjuration','Ra'],
  ['Cordon of Arrows',2,'Transmutation','Ra'],
  ['Conjure Barrage',3,'Conjuration','Ra'],
  ['Lightning Arrow',3,'Transmutation','Ra'],
  ['Conjure Volley',5,'Conjuration','Ra'],
  ['Swift Quiver',5,'Transmutation','Ra'],
  ['Chromatic Orb',1,'Evocation','So Wi'],
  ['Ray of Sickness',1,'Necromancy','So Wi'],
  ['Witch Bolt',1,'Evocation','So Wa Wi'],
  ['Arcane Gate',6,'Conjuration','So Wa Wi'],
  ['Armor of Agathys',1,'Abjuration','Wa'],
  ['Arms of Hadar',1,'Conjuration','Wa'],
  ['Hex',1,'Enchantment','Wa'],
  ['Hunger of Hadar',3,'Conjuration','Wa'],
  ['Telepathy',8,'Evocation','Wi']
];
const focus='Concentration, up to 1 minute';
const minute={duration:focus};
const updates={
  'Blade Ward':{duration:'1 round',note:'Resist bludgeoning, piercing and slashing from weapon attacks until the end of your next turn.'},
  Friends:{range:'Self',save:'',note:'Gain advantage on Charisma checks with one non-hostile creature. It recognizes the magical influence and becomes hostile when the spell ends.'},
  'Dissonant Whispers':{note:'On a failed save, the listener takes the full damage and must use its reaction to retreat if possible. Success halves the damage and prevents the retreat.'},
  'Cloud of Daggers':{note:'Choose a fixed 5-foot cube. The blades hit a creature that starts there or enters for the first time on a turn.'},
  'Phantasmal Force':{roll:'1d6',note:'The target perceives one illusion as real. A harmful illusion can deal its damage on your turn. The target can spend an action to investigate.'},
  'Power Word Heal':{range:'Touch',components:'V, S',note:'Restore a touched creature to full HP. Clear charm, fear, paralysis and stun. A prone target can react to stand. No effect on constructs or undead.'},
  'Grasping Vine':{range:'30 feet',attack:'',save:'dexterity',roll:'',type:'',note:'Grow a vine on the ground. Pull a creature within its 30-foot reach up to 20 feet toward it on a failed save. Repeat as a bonus action.'},
  Tsunami:{range:'Sight',note:'A huge moving wall of water lasts for six rounds. After the initial save, reduce the damage by 1d10 each round as the wave shrinks.'},
  'Searing Smite':{...minute,note:'Cast before hitting. The next melee weapon hit ignites the target. At the start of each turn it saves to extinguish the flames or takes 1d6 fire. Higher slots increase the initial hit only.'},
  'Thunderous Smite':{...minute,note:'Your first melee weapon hit during the spell makes a loud crack. A failed save pushes the target 10 feet and knocks it prone.'},
  'Wrathful Smite':{...minute,type:'Psychic',note:'Your next melee weapon hit can frighten the target. After the initial save it can spend an action on a Wisdom check to end the fear.'},
  'Aura of Vitality':{note:'On each turn you can use a bonus action to heal one creature within 30 feet of you.'},
  'Blinding Smite':{...minute,note:'Prime your next melee weapon hit with light. Blind the target on a failed save. It can save again at the end of its turns.'},
  'Crusader’s Mantle':{note:'Allies within 30 feet and you deal extra radiant damage on each weapon hit.'},
  'Aura of Life':{note:'In your 30-foot aura, allies resist necrotic damage and cannot have maximum HP reduced. A living ally starting its turn at 0 HP regains 1 HP.'},
  'Staggering Smite':{...minute,note:'Your next melee weapon hit can impose disadvantage on attacks and checks and prevent reactions until the end of the target’s next turn.'},
  'Banishing Smite':{save:'',note:'Infuse your next weapon hit. If the victim has 50 HP or fewer after damage, banish it. A native of this plane can return when concentration ends.'},
  'Destructive Wave':{note:'Roll another 5d6 of radiant or necrotic damage. Choose targets within 30 feet. A successful save halves both amounts and prevents falling prone.'},
  'Ensnaring Strike':{note:'On your next weapon hit, roots restrain the target on a failed save. It takes damage at the start of each turn until freed.'},
  'Hail of Thorns':{...minute,note:'Your next ranged weapon hit bursts into thorns. The victim and creatures within 5 feet of it save for half damage. Maximum 6d10.'},
  'Cordon of Arrows':{roll:'1d6',note:'Four planted projectiles guard a 30-foot radius. A trespasser can trigger one arrow at a time. Each higher slot level adds two projectiles.'},
  'Conjure Barrage':{roll:'3d8',type:'Weapon',note:'Fill a 60-foot cone with copies of your projectile. The damage uses the original projectile’s type. A successful save halves it.'},
  'Lightning Arrow':{...minute,note:'The next ranged weapon attack deals lightning instead of its normal damage, half on a miss. Nearby creatures within 10 feet save for half of a separate 2d8, plus 1d8 per higher level.'},
  'Conjure Volley':{type:'Weapon',note:'The 40-foot-radius volley deals the same type as your projectile, halved by a successful save.'},
  'Swift Quiver':{range:'Touch',note:'Touch a quiver. On following turns you can use a bonus action to fire twice with ammunition from it.'},
  'Chromatic Orb':{note:'Choose acid, cold, fire, lightning, poison or thunder for one ranged spell attack. Requires a diamond worth at least 50 gp.'},
  'Ray of Sickness':{save:'constitution',note:'After a hit the target must also save against being poisoned until the end of your next turn.'},
  'Witch Bolt':{range:'30 feet',roll:'1d12',note:'After hitting, spend your action each turn to repeat 1d12 damage. Lose the link if the target has total cover or leaves range, or you use the action for something else.'},
  'Armor of Agathys':{time:'Action',note:'A layer of frost supplies 5 temporary HP per slot level. While any remain, a creature hitting you in melee takes the full cold damage.'},
  Hex:{note:'Curse one target, hamper checks for one ability and deal extra necrotic damage on each attack hit. If the target drops to 0 HP, use a later bonus action to transfer the curse.'},
  'Hunger of Hadar':{note:'The area is dark and difficult to cross. A creature starting there takes 2d6 cold. One ending there must save or take a separate 2d6 acid.'}
};
const earlier=(name,source,changes={})=>{
  const spell={...spellIndex.get(name),...changes,name,source,legacy:true};
  spell.concentration=spell.duration.startsWith('Concentration');
  return spell;
};
export const oldHandbook=handbook.map(([name,level,school,classes,ritual=false])=>
  earlier(name,'Player’s Handbook (2014)',{level,school,classes:classes.split(' ').map(key=>names[key]),ritual,...updates[name]}));

// Spells printed in later 2014-era supplements that now have a newer entry.
const other={
  'Elemental Evil Player’s Companion':['Ice Knife','Thunderclap','Vitriolic Sphere'],
  'Xanathar’s Guide to Everything':['Charm Monster','Dragon’s Breath','Mind Spike','Toll the Dead','Word of Radiance','Steel Wind Strike','Synaptic Static'],
  'Tasha’s Cauldron of Everything':['Mind Sliver','Summon Beast','Summon Fey','Summon Undead','Summon Aberration','Summon Construct','Summon Elemental','Summon Celestial','Summon Fiend']
};
// Do not send an older selection to the text or range of the revised SRD spell.
// The Elemental Evil spells also appeared in Xanathar's Guide.
const reprints={
  'Ice Knife':{note:'Make a ranged spell attack for piercing damage. Hit or miss, the target and creatures within 5 feet of it save separately against the cold burst. The burst starts at 2d6 and gains 1d6 per higher slot.'},
  Thunderclap:{range:'5 feet'},
  'Vitriolic Sphere':{note:'Fill a 20-foot radius with acid. A successful save halves the initial damage. On failure, take another 5d4 acid at the end of the next turn.'},
  'Charm Monster':{note:'A failed save makes the creature friendly until the spell ends or your party harms it. A creature fighting your group saves with advantage. It knows afterward that it was charmed.'},
  'Dragon’s Breath':{note:'Give a willing creature a choice of acid, cold, fire, lightning or poison breath. It can use its action to breathe a 15-foot cone. Creatures in the cone save for half.'},
  'Mind Spike':{range:'60 feet',note:'On a failed save, track the target on the same plane while concentrating, even if it hides or becomes invisible. Success halves the psychic damage and prevents tracking.'},
  'Word of Radiance':{range:'5 feet'}
};
export const oldReprints=Object.entries(other).flatMap(([source,spells])=>spells.map(n=>earlier(n,source,reprints[n])));
