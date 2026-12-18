// The pre-revision Artificer uses the 2014 rules family. Its infusions,
// preparation formula and subclass effects differ from the newer plans.
import {specialistPaths,alchemistSpells,specialistTools} from './specialists.mjs';

export const olderArtificer=c=>c?.name==='Artificer'&&c.edition===2014;
export const artisanLevels={
  1:['Magical Tinkering','Spellcasting'],2:['Infuse Item'],3:['Artificer Subclass','The Right Tool for the Job'],
  4:['Ability Score Improvement'],6:['Tool Expertise'],7:['Flash of Genius'],8:['Ability Score Improvement'],
  10:['Magic Item Adept'],11:['Spell-Storing Item'],12:['Ability Score Improvement'],14:['Magic Item Savant'],
  16:['Ability Score Improvement'],18:['Magic Item Master'],19:['Ability Score Improvement'],20:['Soul of Artifice']
};
const {Armorer,Artillerist,'Battle Smith':smith}=specialistPaths.Artificer;
const artisan=(levels,spells)=>({levels,spells,source:'Tasha’s Cauldron of Everything · 2014 rules'});
export const artisanPaths={
  Alchemist:artisan({3:['Tools of the Trade','Alchemist Spells','Experimental Elixir'],5:['Alchemical Savant'],
    9:['Restorative Reagents'],15:['Chemical Mastery']},{...alchemistSpells,13:['Blight','Death Ward']}),
  Armorer:artisan({...Armorer.levels,9:['Armor Modifications']},Armorer.spells),
  Artillerist:artisan(Artillerist.levels,Artillerist.spells),
  'Battle Smith':artisan(smith.levels,{...smith.spells,5:['Branding Smite','Warding Bond']})
};
export const artisanTools=c=>olderArtificer(c)&&c.subclass==='Alchemist'?['Alchemist’s Supplies']:specialistTools[c.subclass];
export const artisanStep=(level,k)=>{
  const items=level<2?0:2+Math.floor((level-2)/4);
  return k==='items'?items:k==='infusions'?items*2:k==='cantrips'?2+Number(level>=10)+Number(level>=14):0;
};
const types={
  2:['Armor of Magical Strength','Enhanced Arcane Focus','Enhanced Defense','Enhanced Weapon','Homunculus Servant',
    'Mind Sharpener','Repeating Shot','Returning Weapon'],
  6:['Boots of the Winding Path','Radiant Weapon','Repulsion Shield','Resistant Armor','Spell-Refueling Ring'],
  10:['Helm of Awareness'],14:['Arcane Propulsion Armor']
};
export const replicas={
  2:['Alchemy Jug','Bag of Holding','Cap of Water Breathing','Goggles of Night','Rope of Climbing','Sending Stones',
    'Wand of Magic Detection','Wand of Secrets','Common item (except potions and scrolls)'],
  6:['Boots of Elvenkind','Cloak of Elvenkind','Cloak of the Manta Ray','Eyes of Charming','Gloves of Thievery',
    'Lantern of Revealing','Pipes of Haunting','Ring of Water Walking'],
  10:['Boots of Striding and Springing','Boots of the Winterlands','Bracers of Archery','Brooch of Shielding',
    'Cloak of Protection','Eyes of the Eagle','Gauntlets of Ogre Power','Gloves of Missile Snaring',
    'Gloves of Swimming and Climbing','Hat of Disguise','Headband of Intellect','Helm of Telepathy',
    'Medallion of Thoughts','Necklace of Adaptation','Periapt of Wound Closure','Pipes of the Sewers',
    'Quiver of Ehlonna','Ring of Jumping','Ring of Mind Shielding','Slippers of Spider Climbing','Winged Boots'],
  14:['Amulet of Health','Arcane Propulsion Arm','Belt of Hill Giant Strength','Boots of Levitation','Boots of Speed',
    'Bracers of Defense','Cloak of the Bat','Dimensional Shackles','Gem of Seeing','Horn of Blasting',
    'Ring of Free Action','Ring of Protection','Ring of the Ram']
};
export function infusionsAt(level){
  const list=table=>Object.entries(table).flatMap(([at,names])=>level>=at?names:[]);
  return [...list(types),...list(replicas).map(n=>'Replicate · '+n)];
}
export const armorInfusion=n=>/Armor|Enhanced Defense|Enhanced Weapon|Repeating Shot|Radiant Weapon|Boots|Helm/.test(n)&&!n.startsWith('Replicate');
export const earlierArmorModels=['Guardian','Infiltrator'];
export const artisanNotes={
  'Magical Tinkering':'Use artisan’s tools to give a Tiny nonmagical object a small light, recorded message, scent, sound or still image. Keep up to your Intelligence modifier active, minimum one.',
  'Spellcasting':'Prepare Artificer spells after a long rest. Add your Intelligence modifier to half your Artificer level, rounded down, with a minimum of one prepared spell. Use your proficient tools or an infused item as a focus.',
  'Infuse Item':'After a long rest, enchant nonmagical gear using your known infusions. Use each infusion once at a time. Replicate Magic Item can be learned separately for different items.',
  'The Right Tool for the Job':'Work for an uninterrupted hour with tinkering tools or thieves’ tools to create one set of artisan’s tools. Creating another removes the earlier set.',
  'Tool Expertise':'Double your proficiency bonus on an ability check made using a tool you are proficient with.',
  'Magic Item Adept':'You may attune to four items. Craft a Common or Uncommon magic item in one quarter of the usual time at half the gold cost.',
  'Magic Item Savant':'You may attune to five items. Ignore requirements involving class, race, spells or level when using or attuning to magic items.',
  'Magic Item Master':'You may attune to six magic items.',
  'Flash of Genius':'Use a reaction to add your Intelligence modifier to one ability check or saving throw made by you or a visible creature within 30 feet. Refill on a long rest.',
  'Spell-Storing Item':'After a long rest, put a level 1 or 2 Artificer spell that takes one action in a weapon or focus. A creature holding the item can use an action to produce the effect. The user maintains concentration.',
  'Soul of Artifice':'Add one to each saving throw per attuned item. At zero HP, use a reaction to end an active infusion and stay at one HP instead, provided the blow did not kill you outright.',
  'Experimental Elixir':'Roll for each free dose at the end of a long rest. You can spend a spell slot and an action to create another dose with a chosen effect. Unused doses expire at your next long rest.',
  'Chemical Mastery':'Resist acid and poison damage. You cannot be poisoned. Cast Greater Restoration and Heal once each per long rest without a slot or the material costs.',
  'Restorative Reagents':'Drinking one of your elixirs also grants temporary HP. Use alchemist’s supplies for free Lesser Restoration castings up to your Intelligence modifier, minimum once per long rest.',
  'Tools of the Trade':'Gain training with your specialist tools. If already proficient, choose another set of artisan’s tools.',
  'Arcane Armor':'Use smith’s tools to turn a worn suit into a focus. It replaces missing limbs, ignores the armor’s Strength requirement and can be put on or removed with one action.',
  'Armor Model':'Switch your armor model during a short or long rest with smith’s tools. Use Intelligence for the integrated weapons.',
  'Armor Modifications':'Treat your chest, boots, helmet and integrated weapon as separate infusion targets. Two extra active infusions must be on your arcane armor.',
  'Perfected Armor':'Guardian can use a reaction to pull a nearby creature and strike it if it lands in reach. Infiltrator marks a hit target with light, setting up the next attack for advantage and 1d6 lightning.',
  'Steel Defender':'Command the defender with a bonus action. Without a command it normally Dodges. Repair it with Mending or revive it with smith’s tools and a spell slot.',
  'Battle Ready':'Gain proficiency with martial weapons. You may use Intelligence for attacks and damage with magic weapons.',
  'Explosive Cannon':'Increase cannon damage by 1d8. As an action, detonate a nearby cannon. Creatures within 20 feet of it make a Dexterity save for half damage.',
  'Fortified Position':'Allies within 10 feet of a cannon have half cover. Make and command up to two cannons at once, spending the creation resources for both.'
};
export function earlierNote(c,name){
  return olderArtificer(c)&&Object.hasOwn(artisanNotes,name)?artisanNotes[name]:'';
}
