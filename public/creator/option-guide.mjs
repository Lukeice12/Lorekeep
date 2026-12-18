// Short play reminders for selectable class abilities. Resource costs refer
// to the parent pool so a new option never creates a second set of dice.
import {specialistTips} from './specialist-guide.mjs';
import {subclassTips} from './subclass-guide.mjs';
import {formulaeAt} from './specialists.mjs';
export const maneuverTips={
  Ambush:'Add your superiority die to Initiative or Dexterity (Stealth). You must be able to act.',
  'Bait and Switch':'Spend 5 feet of movement to trade places with a willing, capable neighbor. Neither provokes. Give one of you the die as an AC bonus until your next turn starts.',
  'Commander’s Strike':'Give up an attack. An ally who can see or hear you can react to attack with a weapon or unarmed strike. Add your die to their damage.',
  'Commanding Presence':'Add the die to a Charisma check using Intimidation, Performance or Persuasion.',
  'Disarming Attack':'On a hit, add the die to damage. A failed Strength save makes the target drop one object you choose.',
  'Distracting Strike':'Add the die to a hit. The next attack by someone else against that foe has advantage before your next turn starts.',
  'Evasive Footwork':'Disengage as a bonus action. Increase your AC by the die until your next turn starts.',
  'Feinting Attack':'As a bonus action, feint at a creature within 5 feet. Gain advantage on your next attack against it this turn and add the die on a hit.',
  'Goading Attack':'Add the die to damage. On a failed Wisdom save the target attacks anyone else with disadvantage through your next turn.',
  'Lunging Attack':'Dash as a bonus action. Move at least 5 feet straight into a melee hit with your Attack action this turn to add the die to damage.',
  'Maneuvering Attack':'Add the die to damage. An ally who can see or hear you can react to move up to half speed. The struck enemy can’t make an opportunity attack against that move.',
  'Menacing Attack':'Add the die to a hit. On a failed Wisdom save the target is frightened of you through your next turn.',
  Parry:'React to a melee hit to reduce its damage by the die plus your choice of Strength or Dexterity modifier.',
  'Precision Attack':'After missing an attack, add the die to the attack roll to try to turn it into a hit.',
  'Pushing Attack':'Add the die to damage. A Large or smaller target that fails a Strength save moves up to 15 feet directly away from you.',
  Rally:'Spend a bonus action on an ally within 30 feet who can see or hear you. Give temporary HP equal to the die plus half your Fighter level, rounded down.',
  Riposte:'When a foe misses you in melee, react to make a melee attack against it. Add the die on a hit.',
  'Sweeping Attack':'After a melee hit, choose another target within reach and 5 feet of the first. If your roll would also hit it, deal the die in the same damage type.',
  'Tactical Assessment':'Add the die to History, Investigation or Insight.',
  'Trip Attack':'Add the die to damage. A Large or smaller target falls prone on a failed Strength save.',
};
export const shotTips={
  'Bullying Shot':'Spend grit to intimidate with your firearm. Roll Charisma (Intimidation) with advantage.',
  'Dazing Shot':'On a hit the target makes a Constitution save. Failure gives it disadvantage on attacks through its next turn.',
  'Deadeye Shot':'Spend grit before firing to roll your attack with advantage.',
  'Disarming Shot':'A hit forces a Strength save. On failure, a held object you choose flies 10 feet away from you.',
  'Forceful Shot':'On a hit a failed Strength save pushes the target 15 feet away from you.',
  'Piercing Shot':'Raise misfire by 1. On a hit, attack each creature directly behind the target in normal range with disadvantage. Only the first shot can misfire.',
  'Violent Shot':'Each grit point increases misfire by 2 and adds another weapon die on a hit. Spend additional points before rolling.',
  'Winging Shot':'On a hit the target makes a Strength save or falls prone.',
};
export const metamagicTips={
  'Careful Spell':'Protect up to your Charisma modifier in creatures, at least one. They pass their saves and avoid damage a successful save would normally halve.',
  'Distant Spell':'Double a range of at least 5 feet, or turn touch into 30 feet.',
  'Empowered Spell':'Reroll damage dice up to your Charisma modifier, at least one. Keep the new rolls. Compatible with another Metamagic option.',
  'Extended Spell':'Double a duration of at least 1 minute to a maximum of 24 hours. Save with advantage to keep concentration on this spell.',
  'Heightened Spell':'Pick one target. It makes saves against this spell with disadvantage.',
  'Quickened Spell':'Use a bonus action for an action spell. You can’t also cast a level 1 or higher spell before or after it on this turn.',
  'Seeking Spell':'After a spell attack misses, reroll its d20 and use that roll. Compatible with another Metamagic option.',
  'Subtle Spell':'Skip words, gestures and ordinary materials. You still need costly or consumed components.',
  'Transmuted Spell':'Switch one eligible damage type for another from acid, cold, fire, lightning, poison or thunder.',
  'Twinned Spell':'If upcasting would add a creature, treat the spell as one level higher for that casting.',
};
export const invocationTips={
  'Armor of Shadows':'Cast Mage Armor on yourself at will. It ends if you put on armor.',
  'Eldritch Mind':'Use advantage on Constitution saves to maintain concentration.',
  'Pact of the Blade':'Use a bonus action to summon a melee weapon or bond with an eligible magic weapon. You can use Charisma for attacks and damage and choose necrotic, psychic or radiant damage.',
  'Pact of the Chain':'Cast Find Familiar as a Magic action without a slot. Special familiar forms are available. Trade one attack to let your familiar attack as a reaction.',
  'Pact of the Tome':'After either rest, create a Book of Shadows with three cantrips and two level 1 rituals. They count as Warlock spells while you carry it.',
  'Agonizing Blast':'Apply your Charisma modifier to the damage rolls of the Warlock cantrip you chose.',
  'Devil’s Sight':'See normally in dim light and darkness within 120 feet, even when magic creates it.',
  'Eldritch Spear':'Extend your chosen damaging cantrip by 30 feet per Warlock level. Its original range must be at least 10 feet.',
  'Fiendish Vigor':'Cast False Life on yourself at will. Use the maximum temporary HP instead of rolling.',
  'Lessons of the First Ones':'Gain an origin feat you qualify for. A later selection must grant a different feat.',
  'Mask of Many Faces':'Cast Disguise Self without using a slot. Physical contact can reveal the illusion.',
  'Misty Visions':'Cast Silent Image without using a slot. Concentrate to maintain the illusion.',
  'Otherworldly Leap':'Cast Jump on yourself without using a slot.',
  'Repelling Blast':'A hit with your chosen Warlock cantrip can push a Large or smaller creature directly away by up to 10 feet.',
  'Ascendant Step':'Cast Levitate on yourself without using a slot.',
  'Eldritch Smite':'Once per turn, spend a Pact Magic slot after hitting with your pact weapon. Add 1d8 Force plus 1d8 per slot level. You can knock a Huge or smaller foe prone.',
  'Gaze of Two Minds':'Touch a willing creature as a bonus action to use its senses. Renew each turn with a bonus action. Within 60 feet you may cast from either position.',
  'Gift of the Depths':'Breathe underwater and swim at your walking speed. Cast Water Breathing once per long rest without a slot.',
  'Investment of the Chain Master':'Give your familiar a 40-foot swim or fly speed and your spell save DC. Command attacks as a bonus action. It can change physical damage to necrotic or radiant. React to resist incoming damage for it.',
  'Master of Myriad Forms':'Cast Alter Self at will. The transformation requires concentration.',
  'One with Shadows':'In dim light or darkness, cast Invisibility on yourself without using a slot.',
  'Thirsting Blade':'Take two attacks with the Attack action when using your pact weapon.',
  'Whispers of the Grave':'Cast Speak with Dead without spending a spell slot.',
  'Gift of the Protectors':'Record up to your Charisma modifier in names, at least one. Once per long rest a listed creature that would fall to 0 HP without dying outright stays at 1 HP.',
  Lifedrinker:'Once per turn, add 1d6 necrotic, psychic or radiant damage to a pact weapon hit. You may spend a Hit Die to heal for its roll plus Constitution, at least 1 HP.',
  'Visions of Distant Realms':'Cast Arcane Eye without spending a spell slot.',
  'Devouring Blade':'Thirsting Blade now lets you attack three times with your pact weapon.',
  'Witch Sight':'You have Truesight out to 30 feet.',
};
export const giantTips={
  'Cloud’s Jaunt':'Use a bonus action to teleport to a vacant spot you can see within 30 feet.',
  'Fire’s Burn':'After an attack hits and deals damage, spend one use to deal an additional 1d10 fire damage to that target.',
  'Frost’s Chill':'After a damaging hit, add 1d6 cold damage and slow the target by 10 feet until your next turn starts.',
  'Hill’s Tumble':'When your attack hits and deals damage, you can knock a Large or smaller target prone.',
  'Stone’s Endurance':'React to damage by subtracting 1d12 plus your Constitution modifier from it.',
  'Storm’s Thunder':'When a creature within 60 feet damages you, react to deal it 1d8 thunder damage.',
};
export const optionTips={...maneuverTips,...shotTips,...metamagicTips,...invocationTips,...giantTips,
  'Starry Form · Archer':'When you take the Archer form, fire a ranged spell attack. Make another shot as a bonus action on later turns while the form lasts.',
  'Starry Form · Chalice':'After spending a spell slot to heal a creature, restore extra HP to yourself or one creature within 30 feet.',
  'Starry Form · Dragon':'Treat a d20 roll under 10 as a 10 on Intelligence and Wisdom checks and saves to maintain concentration. From Druid level 10, also fly and hover at 20 feet.',
  'Blighted Sapling · Claws':'Your sapling attacks a target in reach using your spell attack modifier. It can make two claw attacks from Druid level 14.',
  'Cast through Manifest Mind':'While the spectral mind is present, use its position and senses as the origin of a Wizard spell you cast on your turn.',
  'Reactive Resistance':'When acid, cold, fire, lightning or poison would harm you, use your reaction for resistance against that instance of damage.',
};
const curses=Object.fromEntries(Object.entries(specialistTips).filter(([name])=>name.startsWith('Blood Curse of ')));
const mutagens=Object.fromEntries(formulaeAt(20).map(name=>[name,specialistTips[name]]));
const classOptions=names=>Object.fromEntries(names.map(name=>[name,subclassTips[name]]));
const openSea=classOptions(['Marine Layer','Fury of the Tides']);
const cobalt=classOptions(['Extort Truth','Mind of Mercury','Debilitating Barrage']);
const optionGroups={
  'Blood Maledict':{...curses,'Rite Focus':specialistTips['Rite Focus']},Mutagencraft:mutagens,
  'Channel Divinity':openSea,'Paladin · Channel Divinity':openSea,Ki:cobalt,'Monk’s Focus':cobalt,
  'Combat Superiority':maneuverTips,'Martial Adept':maneuverTips,'Adept Marksman':shotTips,
  Metamagic:metamagicTips,'Metamagic Adept':metamagicTips,
  'Eldritch Invocations':invocationTips,'Eldritch Adept':invocationTips,
};
export function optionGroup(name) {return Object.hasOwn(optionGroups,name)?optionGroups[name]:null;}
export function optionCost(name) {
  if (Object.hasOwn(curses,name)||name==='Rite Focus') return {units:1,label:'1 Blood Maledict'};
  if (Object.hasOwn(mutagens,name)) return {units:1,label:'1 dose'};
  if (Object.hasOwn(openSea,name)) return {units:1,label:'1 Channel Divinity'};
  if (Object.hasOwn(cobalt,name)) return name==='Debilitating Barrage'?{units:3,label:'3 points'}:{units:1,label:'1 point'};
  if (Object.hasOwn(maneuverTips,name)) return {units:1,label:'1 superiority die'};
  if (Object.hasOwn(shotTips,name)) return {units:1,label:'1 grit'};
  if (Object.hasOwn(metamagicTips,name)) return ['Heightened Spell','Quickened Spell'].includes(name)?
    {units:2,label:'2 Sorcery Points'}:{units:1,label:'1 Sorcery Point'};
}
