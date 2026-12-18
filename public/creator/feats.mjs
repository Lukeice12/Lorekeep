// Digits index STR, DEX, CON, INT, WIS, CHA. A minimum score is an OR
// across the listed abilities. Armor and class prerequisites are independent.
import {revisedFeats,revisedStyles,revisedBoons,revisedAdditional,revisedOriginTips} from './revised-feats.mjs';
import {olderFeats} from './older-feats.mjs';
import {settingFeats} from './setting-feats.mjs';
const general=(increase,tip,min='',requires='')=>({increase,tip,min,requires,level:4});
const any='012345',mental='345';
export const generalRules={
  'Ability Score Improvement':general(any,'Increase two abilities by 1, or one ability by 2. Neither increase can raise a score above 20.'),
  Actor:general('5','Gain advantage when impersonating a person through performance or deception. Reproduce voices and other sounds.','5'),
  Athlete:general('01','Climb at your walking speed, use only 5 feet to stand from prone and take a running jump after 5 feet.','01'),
  Charger:general('01','Dash farther. After moving at least 10 feet straight into a melee hit, add 1d8 or push the target back once on your turn.','01'),
  Chef:general('24','Train with cook’s utensils. Feed companions for an extra 1d8 when they spend Hit Dice on a short rest. Prepare treats that grant temporary HP.'),
  'Crossbow Expert':general('1','Ignore Loading on crossbows and the nearby-enemy penalty when firing them. Apply your ability modifier to a qualifying extra Light attack.','1'),
  Crusher:general('02','Once on your turn, move a target 5 feet on a bludgeoning hit if its size permits. A critical hit gives attackers advantage against it briefly.'),
  'Defensive Duelist':general('1','While holding a Finesse weapon, react to a melee hit by adding proficiency to AC against melee attacks until your next turn.','1'),
  'Dual Wielder':general('01','After attacking with a Light weapon, you can make a bonus attack with a different eligible melee weapon. Draw or stow two together.','01'),
  Durable:general('2','Gain advantage on death saves. Spend a Hit Die with a bonus action to regain HP equal to the roll.'),
  'Elemental Adept':general(mental,'Pick one energy type. Your spells bypass resistance to that damage and can treat a 1 on its damage dice as a 2. Repeat only with another type.','','magic'),
  'Fey Touched':general(mental,'Gain Misty Step and one level 1 Divination or Enchantment spell. Cast each free once per long rest or use slots. Use the increased ability.'),
  Grappler:general('01','Once on your turn, combine unarmed damage and a grapple. Attack a creature you grapple with advantage and move peers or smaller targets without a speed penalty.','01'),
  'Great Weapon Master':general('0','Add proficiency to Heavy weapon damage on qualifying Attack action hits. A melee critical hit or finishing blow can earn a bonus attack.','0'),
  'Heavily Armored':general('02','Gain heavy armor training.','', 'Medium armor'),
  'Heavy Armor Master':general('02','While wearing heavy armor, reduce the bludgeoning, piercing or slashing damage of a hit by your proficiency bonus.','','Heavy armor'),
  'Inspiring Leader':general('45','After a short or long rest, inspire up to six nearby allies including yourself. Each gains temporary HP equal to your level plus the improved ability’s modifier.','45'),
  'Keen Mind':general('3','Select an academic skill. Gain training or upgrade existing proficiency to Expertise. You can Study with a bonus action.','3'),
  'Lightly Armored':general('01','Gain training in light armor and shields.'),
  'Mage Slayer':general('01','A creature you damage has disadvantage on the resulting concentration save. Once per rest, turn a failed mental save into a success.'),
  'Martial Weapon Training':general('01','Gain proficiency with martial weapons.'),
  'Medium Armor Master':general('01','While wearing medium armor, add up to 3 Dexterity to AC instead of the usual limit of 2.','','Medium armor'),
  'Moderately Armored':general('01','Gain medium armor training.','','Light armor'),
  'Mounted Combatant':general('014','While mounted, redirect an attack from your mount to yourself. Protect your mount from area effects and gain advantage against certain smaller opponents.'),
  Observant:general('34','Train in one observation skill or gain Expertise if already trained. Use a bonus action to Search.','34'),
  Piercer:general('01','Once on your turn, reroll one die of piercing damage and use the new result. On a piercing critical hit, roll an additional damage die.'),
  Poisoner:general('13','Learn the poisoner’s kit. Ignore poison resistance when rolling damage. Spend an hour and supplies to brew doses and apply one as a bonus action.'),
  'Polearm Master':general('01','Strike with the opposite end of an eligible polearm as a bonus action. Spend a reaction to attack a creature entering your reach.','01'),
  Resilient:general(any,'Gain proficiency in saving throws for the ability you increase. Choose a save in which you lack proficiency.'),
  'Ritual Caster':general(mental,'Learn a number of level 1 ritual spells equal to your proficiency bonus. Once each long rest, perform a ritual without the added ten minutes.','345'),
  Sentinel:general('01','A successful opportunity attack stops movement. React when an adjacent creature Disengages or hits someone other than you.','01'),
  'Shadow Touched':general(mental,'Learn Invisibility and one level 1 Illusion or Necromancy spell. Each can be cast free once per long rest. Use the improved ability.'),
  Sharpshooter:general('1','Ranged weapon attacks ignore partial cover, long range penalties and disadvantage for a nearby enemy.','1'),
  'Shield Master':general('0','Bash once per turn after a qualifying hit with a shield equipped. React to take no damage when a Dexterity save would halve it.','','Shields'),
  'Skill Expert':general(any,'Train in one new skill and gain Expertise in a skill in which you are proficient.'),
  Skulker:general('1','Gain Blindsight out to 10 feet. You hide more easily in combat and a missed attack does not automatically reveal your location.','1'),
  Slasher:general('01','Reduce a target’s Speed by 10 feet on a slashing hit once per turn. A critical slashing hit hinders its attacks until your next turn.'),
  Speedy:general('12','Gain 10 feet of Speed. Dashing eases difficult terrain and opportunity attacks against you have disadvantage.','12'),
  'Spell Sniper':general(mental,'Your spell attacks ignore partial cover and nearby enemies. Extend the range of qualifying attack spells by 60 feet.','','magic'),
  Telekinetic:general(mental,'Learn an invisible Mage Hand and push or pull a nearby creature 5 feet as a bonus action. Use your increased ability for the save DC.'),
  Telepathic:general(mental,'Speak mentally to a creature you can see within 60 feet. Gain Detect Thoughts and cast it for free once per long rest.'),
  'War Caster':general(mental,'Gain advantage on saves to maintain concentration, use somatic components with occupied hands and substitute an eligible spell for an opportunity attack.','','magic'),
  'Weapon Master':general('01','Choose one weapon you are proficient with and use its mastery property. You can change your choice on a long rest.'),
};

export const styleRules={
  Archery:'Add 2 to attack rolls with ranged weapons.',
  'Blind Fighting':'Gain Blindsight to a distance of 10 feet.',
  Defense:'Gain 1 AC when wearing armor you are trained to use.',
  Dueling:'With one melee weapon in one hand and no other weapon wielded, deal 2 extra damage with it. A shield is fine.',
  'Great Weapon Fighting':'When you roll weapon damage while wielding an eligible weapon in both hands, treat each 1 or 2 as a 3.',
  Interception:'While holding a weapon or shield, react to a hit on someone within 5 feet. Reduce the damage by 1d10 plus your proficiency bonus.',
  Protection:'With a shield equipped, use a reaction to hinder attacks on an adjacent ally while you stay within 5 feet of them.',
  'Thrown Weapon Fighting':'Add 2 to damage when making a ranged attack by throwing a weapon with the Thrown property.',
  'Two-Weapon Fighting':'Include your ability modifier in the extra damage roll granted by the Light property.',
  'Unarmed Fighting':'Use a d6 for unarmed damage or a d8 with both hands free of weapons and shields. You can also hurt a grappled foe at the start of your turn.',
  ...revisedStyles,
};
const epic=(tip,increase=any)=>({increase,tip,level:19});
export const boonRules={
  ...revisedBoons,
  'Boon of Combat Prowess':epic('Once per turn, turn a missed attack into a hit.'),
  'Boon of Dimensional Travel':epic('After you Attack or take the Magic action, teleport up to 30 feet to an unoccupied space you can see.'),
  'Boon of Energy Resistance':epic('Choose two energy resistances. You can change them on a long rest and redirect a resisted energy attack with your reaction.'),
  'Boon of Fate':epic('After a nearby creature makes a d20 test, add or subtract 2d4 from its roll. Once used, this power refreshes at the start of your next turn.'),
  'Boon of Fortitude':epic('Gain 40 maximum HP. Once per turn when you regain HP, recover additional HP equal to your Constitution modifier.'),
  'Boon of Irresistible Offense':epic('Your damage ignores resistance. When your attack die shows 20, deal extra damage equal to the ability score used for that attack.','01'),
  'Boon of Recovery':epic('Once per long rest, survive a drop to 0 HP at 1 HP and recover half your maximum. You can also spend a limited bonus action to regain Hit Dice worth of HP.'),
  'Boon of Skill':epic('Gain proficiency in every skill and choose one for Expertise.'),
  'Boon of Speed':epic('Increase your Speed by 30 feet. Use a bonus action to Disengage and escape the Grappled condition.'),
  'Boon of Spell Recall':epic('When spending a level 1–4 slot, roll a d4. Keep that slot if the result matches its level.',mental),
  'Boon of the Night Spirit':epic('In dim light or darkness, gain broad damage resistance. As a bonus action, become invisible until you act or enter bright light.'),
  'Boon of Truesight':epic('Gain Truesight out to 60 feet. See through darkness, invisibility, visual illusions and transformations.'),
};
export const additionalFeatRules={
  ...settingFeats,
  ...olderFeats,
  ...revisedAdditional,
  'Grappler (2014)':{source:'Basic Rules (2014)',min:'0',tip:'Gain advantage against someone you are grappling. You can spend your action to pin them with another grapple check. If successful, both of you are restrained.'},
  'Firearm Specialist':{source:'Critical Role',tip:'Gain firearm proficiency. Once per rest, react to a misfire by rolling a d20 to exceed its score. A one-handed attack can allow a loaded Light firearm shot as a bonus action.'},
  'Svirfneblin Magic':{source:'Elemental Evil Player’s Companion',requires:'Deep Gnome',tip:'Cast Nondetection on yourself at will. Once per long rest each, cast Blindness/Deafness, Blur and Disguise Self using Intelligence.'},
};
export const featRules={...generalRules,...boonRules,...additionalFeatRules};
export const featTips={...revisedOriginTips,...styleRules,...Object.fromEntries(Object.entries(featRules).map(([name,r])=>[name,r.tip]))};
export const ruleForFeat=name=>Object.hasOwn(featRules,name)?featRules[name]:Object.hasOwn(revisedFeats,name)?revisedFeats[name]:undefined;
export const bonusKey=name=>'bonus.'+name.replace(/[^a-zA-Z0-9]/g,'');
export const featEnergy=['Acid','Cold','Fire','Lightning','Thunder'];
export const repeatable=new Set(['Ability Score Improvement','Skilled','Magic Initiate','Elemental Adept','Elemental Adept (2014)','Boon of Magic School Mastery']);

export const initiates=['Cleric','Druid','Wizard'].map(s=>'Magic Initiate ('+s+')');
const schools=new Map(initiates.map(name=>[bonusKey(name),name.slice(16,-1)]));
export const fixedSchool=key=>schools.get(key);
export const baseFeat=name=>initiates.includes(name)?'Magic Initiate':name;
