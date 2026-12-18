// Brief play reminders, written for the sheet. See attribution.mjs.
import {backgroundTips} from './origins.mjs';
import {ancestryTips,earlierAncestryTips} from './ancestry-guide.mjs';
import {optionTips} from './option-guide.mjs';
import {hunterStyles} from './critical.mjs';
import {featTips} from './feats.mjs';
import {subclassTips} from './subclass-guide.mjs';
import {specialistTips} from './specialist-guide.mjs';
import {revisedTips} from './revised-guide.mjs';
import {earlierTips} from './earlier-guide.mjs';
import {subclasses} from './progression.mjs';
import {extraSubclasses} from './subclasses.mjs';
import {core,stats,label} from './catalog.mjs';
export const tips={
  ...earlierTips,
  ...subclassTips,
  ...ancestryTips,
  ...backgroundTips,
  Crafter:'Choose three artisan tools. Pay 20% less for nonmagical items and make a short-lived useful item at a long rest.',
  Healer:'Spend a use of a healer’s kit and a willing creature’s Hit Die to restore its roll plus your proficiency bonus. Reroll 1s on healing dice once.',
  Lucky:'Spend a Luck Point for advantage on a d20 test or to impose disadvantage on an attack against you. Recover your points on a long rest.',
  Musician:'Choose three instruments. At the end of a short or long rest, play to grant Heroic Inspiration to a number of allies up to your proficiency bonus.',
  'Tavern Brawler':'Your unarmed strikes can use a d4. Reroll a 1 on that die once, use improvised weapons proficiently, and push 5 feet on an unarmed hit once on your turn.',
  Tough:'Your maximum HP increases by twice your level. The bonus grows by 2 with every additional level.',
  Rage:'While raging, use Strength with advantage, add rage damage to Strength attacks and resist bludgeoning, piercing and slashing. No heavy armor.',
  'Unarmored Defense':'When unarmored, add your class defense ability to 10 + Dexterity. A Monk must also leave the shield off.',
  'Weapon Mastery':'Mastered weapons show their property in Actions. Change the chosen weapons after a long rest.',
  'Danger Sense':'Roll Dexterity saves with advantage unless incapacitated.',
  'Reckless Attack':'Take advantage on Strength attacks until your next turn. Enemies also gain advantage against you.',
  'Primal Knowledge':'Learn another Barbarian skill. Rage lets you use Strength with certain physical and wilderness skills.',
  'Ability Score Improvement':'Increase an ability by 2 or two by 1, up to 20, or take an eligible feat.',
  'Extra Attack':'Attack twice with one Attack action. Multiple sources of Extra Attack do not add together.',
  'Fast Movement':'Add 10 ft. of movement outside heavy armor.',
  'Feral Instinct':'Roll initiative with advantage.',
  'Instinctive Pounce':'Move up to half your speed when you start a rage.',
  'Brutal Strike':'Trade the advantage from Reckless Attack for an extra damage die and a strike effect.',
  'Improved Brutal Strike':'Choose additional strike effects. At level 17 add a second die and choose two effects.',
  'Relentless Rage':'While raging, make a Constitution save when reduced to zero HP to keep fighting.',
  'Persistent Rage':'Rage lasts up to ten minutes. Once per long rest, initiative can replenish uses.',
  'Indomitable Might':'Use your Strength score as a floor for Strength checks and saves.',
  'Primal Champion':'Add 4 to Strength and Constitution, up to 25.',
  'Epic Boon':'Choose an eligible high-level feat or another feat for which you qualify.',
  Frenzy:'Reckless Attack can add a burst of damage once per turn while raging.',
  'Mindless Rage':'Rage suppresses fear and charm.',
  Retaliation:'React to a nearby attacker with a melee attack.',
  'Intimidating Presence':'Use a bonus action to frighten nearby enemies with a Wisdom save.',
  'Bardic Inspiration':'Give a nearby ally an inspiration die. They may add it to a failed d20 test within the hour.',
  Spellcasting:'Select spells on the Spells tab. Spell limits follow this class, even when multiclass slots are higher.',
  Expertise:'Double the proficiency contribution of your chosen trained skills.',
  'Jack of All Trades':'Add half proficiency, rounded down, to untrained skill checks.',
  'Font of Inspiration':'Recover Bardic Inspiration on a short rest. A spell slot can also restore a use.',
  Countercharm:'React when a nearby ally fails a save against charm or fear. They reroll with advantage.',
  'Magical Secrets':'You can choose new Bard spells from the Cleric, Druid and Wizard lists.',
  'Superior Inspiration':'Restore up to two uses of inspiration when initiative starts if below two.',
  'Words of Creation':'Power Word Heal and Power Word Kill are always ready. They can affect a second nearby target.',
  'Bonus Proficiencies':'Gain proficiency in three more skills.',
  'Cutting Words':'Spend Bardic Inspiration as a reaction to reduce a foe’s check, attack, or damage.',
  'Magical Discoveries':'Choose two more spells outside the Bard list. These do not spend prepared spell choices.',
  'Peerless Skill':'Spend Bardic Inspiration on your own failed check or attack.',
  'Divine Order':'Protector trains you in martial weapons and heavy armor. Thaumaturge adds a cantrip and improves Arcana and Religion.',
  'Channel Divinity':'Spend charges on a divine effect. A short rest restores one use and a long rest restores all.',
  'Sear Undead':'Deal radiant damage to creatures that fail against Turn Undead.',
  'Blessed Strikes':'Empower your weapon hits or increase the damage of Cleric cantrips.',
  'Improved Blessed Strikes':'Upgrade your chosen Blessed Strikes effect.',
  'Divine Intervention':'Call on divine aid for an eligible Cleric spell of level 5 or lower.',
  'Greater Divine Intervention':'You may request Wish through Divine Intervention. Track the longer recovery after doing so.',
  'Disciple of Life':'A spell slot spent restoring HP can heal another 2 + the slot level.',
  'Life Domain Spells':'Domain spells are ready without spending preparation choices.',
  'Preserve Life':'Spend Channel Divinity to divide healing among bloodied allies, up to half their maxima.',
  'Blessed Healer':'Using a slotted healing spell on another creature can also heal you.',
  'Supreme Healing':'Treat healing dice from your slotted spells as their maximum.',
  Druidic:'Speak the Druidic language and keep Speak with Animals ready.',
  'Primal Order':'Warden grants armor and weapon training. Magician adds a cantrip and improves Arcana and Nature.',
  'Wild Shape':'Transform into a known beast as a bonus action. Your forms and their limits improve with Druid level.',
  'Wild Companion':'Trade a spell slot or Wild Shape for a temporary animal familiar.',
  'Wild Resurgence':'Exchange a spell slot for Wild Shape or, once per long rest, trade a use for a first-level slot.',
  'Elemental Fury':'Choose stronger cantrips or elemental damage on a weapon or beast attack.',
  'Improved Elemental Fury':'Upgrade the range or damage of your Elemental Fury choice.',
  'Beast Spells':'Cast many Druid spells while transformed in Wild Shape.',
  Archdruid:'When initiative starts without Wild Shape, regain one use. Spare transformations may fuel spell slots.',
  'Circle of the Land Spells':'Choose a land after a long rest. Its spells are always ready.',
  'Land’s Aid':'Spend Wild Shape to harm a group and heal one creature within the area.',
  'Natural Recovery':'Once per long rest, recover low-level spell slots on a short rest. You can also cast a circle spell without a slot.',
  'Nature’s Ward':'Resist a damage type from your land and gain immunity to poison.',
  'Nature’s Sanctuary':'Spend Wild Shape to raise sheltering vegetation in a nearby area.',
  'Fighting Style':'Choose a combat specialty. The sheet includes conditional styles in weapon notes.',
  'Second Wind':'As a bonus action recover 1d10 + your Fighter level in HP.',
  'Action Surge':'On your turn take another action. This extra action cannot be Magic.',
  'Tactical Mind':'Spend Second Wind to add 1d10 to a failed check. Retain the use if you still fail.',
  'Tactical Shift':'Move up to half speed without provoking opportunity attacks when you use Second Wind.',
  Indomitable:'Reroll a failed save with a bonus equal to your Fighter level.',
  'Tactical Master':'Substitute Push, Sap or Slow for the mastery of a weapon you have mastered.',
  'Two Extra Attacks':'Make three attacks with the Attack action.',
  'Studied Attacks':'After missing, gain advantage on your next attack against the same target before your next turn ends.',
  'Three Extra Attacks':'Make four attacks with the Attack action.',
  'Improved Critical':'Weapon attacks and Unarmed Strikes can crit on a natural 19 or 20.',
  'Remarkable Athlete':'Gain advantage on initiative and Athletics. A critical hit can also let you move.',
  'Additional Fighting Style':'Select a different second fighting style.',
  'Heroic Warrior':'If you lack Heroic Inspiration in combat, gain it at the start of your turn.',
  'Superior Critical':'Expand your critical hit range to 18–20.',
  Survivor:'Gain advantage on death saves and restore HP while bloodied at the start of a turn.',
  'Martial Arts':'Unarmored without a shield, use Dexterity and your martial arts die for eligible attacks.',
  'Monk’s Focus':'Spend Focus on Flurry of Blows, Patient Defense and Step of the Wind.',
  'Unarmored Movement':'Gain extra speed when unarmored and without a shield.',
  'Uncanny Metabolism':'Once per long rest at initiative, refill Focus and recover HP.',
  'Deflect Attacks':'React to reduce physical attack damage. If reduced to zero, you can spend Focus to redirect the attack.',
  'Slow Fall':'React to reduce falling damage by five times your Monk level.',
  'Stunning Strike':'Once per turn on a qualifying hit, spend Focus to force a Constitution save against stunning.',
  'Empowered Strikes':'Your Unarmed Strikes may deal force damage.',
  Evasion:'For Dexterity saves that halve damage, take no damage on success and half on failure while able to act.',
  'Acrobatic Movement':'Run across liquids or up vertical surfaces during movement.',
  'Heightened Focus':'Improve Flurry of Blows, Patient Defense and Step of the Wind.',
  'Self-Restoration':'End charm, fear or poison on yourself at the end of a turn.',
  'Deflect Energy':'Extend Deflect Attacks to damage of any type.',
  'Disciplined Survivor':'Gain proficiency in every saving throw and spend Focus to reroll failures.',
  'Perfect Focus':'At initiative, restore Focus up to four if below four.',
  'Superior Defense':'Spend Focus to resist all damage except force for a short time.',
  'Body and Mind':'Add 4 to Dexterity and Wisdom, up to 25.',
  'Open Hand Technique':'On a Flurry hit, choose to deny reactions, push the target or knock it prone.',
  'Wholeness of Body':'Use a bonus action to heal yourself with a Martial Arts die and Wisdom.',
  'Fleet Step':'After a different bonus action, you can also use Step of the Wind.',
  'Quivering Palm':'Spend Focus on an unarmed hit to plant vibrations you can trigger for force damage.',
  'Lay On Hands':'Spend points from a healing pool equal to five times your Paladin level. Five points can remove poison.',
  'Paladin’s Smite':'Keep Divine Smite ready. Cast it once per long rest without a slot.',
  'Faithful Steed':'Keep Find Steed ready. Summon a mount once per long rest without a slot.',
  'Aura of Protection':'Add your Charisma modifier, at least +1, to saves for yourself and allies in your aura while conscious.',
  'Abjure Foes':'Spend Channel Divinity to frighten and hinder nearby enemies.',
  'Aura of Courage':'Protect allies in your aura against fear.',
  'Radiant Strikes':'Add 1d8 radiant damage on qualifying melee and unarmed hits.',
  'Restoring Touch':'Spend healing pool points to remove additional harmful conditions.',
  'Aura Expansion':'Your auras extend to 30 ft.',
  'Oath of Devotion Spells':'Oath spells are automatically prepared alongside your chosen spells.',
  'Sacred Weapon':'Spend Channel Divinity to add Charisma to weapon attacks and shed light.',
  'Aura of Devotion':'Your aura protects you and allies against charm.',
  'Smite of Protection':'Divine Smite gives allies in your aura half cover for a short time.',
  'Holy Nimbus':'Fill your aura with sunlight and sear enemies with radiant damage.',
  'Favored Enemy':'Hunter’s Mark is always prepared. Free casts scale with Ranger level.',
  'Deft Explorer':'Choose expertise in one trained skill and learn two languages.',
  Roving:'Gain 10 ft. of speed and matching climbing and swimming speeds outside heavy armor.',
  Tireless:'A short rest removes a level of exhaustion. You can also grant yourself temporary HP.',
  'Relentless Hunter':'Taking damage cannot break concentration on Hunter’s Mark.',
  'Nature’s Veil':'Use a bonus action to turn invisible until the end of your next turn.',
  'Precise Hunter':'Gain advantage on attacks against your marked target.',
  'Feral Senses':'Gain Blindsight out to 30 ft.',
  'Foe Slayer':'Use a d10 for the extra damage from Hunter’s Mark.',
  'Hunter’s Lore':'Identify the defenses and weaknesses of your marked enemy.',
  'Hunter’s Prey':'Choose a hunting technique and swap it after a rest.',
  'Defensive Tactics':'Choose a defensive response and swap it after a rest.',
  'Superior Hunter’s Prey':'Once a turn, spread marked damage to another nearby target.',
  'Superior Hunter’s Defense':'React to damage to resist that damage type.',
  'Sneak Attack':'Once per turn add damage with a finesse or ranged weapon when you have advantage or an eligible ally nearby.',
  'Thieves’ Cant':'Know Thieves’ Cant and one more language.',
  'Cunning Action':'Dash, Disengage or Hide as a bonus action.',
  'Steady Aim':'Trade movement for advantage on your next attack this turn.',
  'Cunning Strike':'Trade Sneak Attack dice for a poison, trip or withdrawal effect.',
  'Uncanny Dodge':'React to a visible attacker’s hit to halve the attack’s damage.',
  'Reliable Talent':'Treat a roll below 10 as 10 on checks using a trained skill or tool.',
  'Improved Cunning Strike':'Apply up to two effects on one Sneak Attack.',
  'Devious Strikes':'Gain new Cunning Strike options to daze, knock out or obscure a foe.',
  'Slippery Mind':'Gain proficiency in Wisdom and Charisma saves.',
  Elusive:'While able to act, opponents cannot have advantage on attacks against you.',
  'Stroke of Luck':'Turn a failed d20 test into a natural 20.',
  'Fast Hands':'Use a bonus action for certain item interactions and Sleight of Hand checks.',
  'Second-Story Work':'Climb at your normal speed and use Dexterity for jumps.',
  'Supreme Sneak':'Spend Sneak Attack dice to keep your hiding place when you strike.',
  'Use Magic Device':'Attune a fourth magic item and gain new ways to activate items and scrolls.',
  'Thief’s Reflexes':'Take another turn in the first round, 10 initiative counts later.',
  'Innate Sorcery':'As a bonus action empower your Sorcerer spells with better attack rolls and save DC for one minute.',
  'Font of Magic':'Exchange Sorcery Points for spell slots or expend slots for Sorcery Points.',
  Metamagic:'Spend Sorcery Points to modify a spell as you cast it.',
  'Sorcerous Restoration':'Once per long rest, a short rest can restore up to half your Sorcerer level in points, rounded down.',
  'Sorcery Incarnate':'Use two Metamagic choices during Innate Sorcery and spend points to activate it when out of uses.',
  'Arcane Apotheosis':'While Innate Sorcery lasts, use one Metamagic option each turn without spending points.',
  'Draconic Resilience':'Gain 1 HP per Sorcerer level and an unarmored AC option based on Dexterity and Charisma.',
  'Draconic Spells':'Keep the spells granted by your draconic heritage always ready.',
  'Elemental Affinity':'Choose a damage type to resist and strengthen when casting spells.',
  'Dragon Wings':'Manifest wings and a fly speed as a bonus action.',
  'Dragon Companion':'Keep Summon Dragon ready and cast it once per long rest without a slot or material cost.',
  'Eldritch Invocations':'Select magical techniques, checking level and pact prerequisites as you go.',
  'Pact Magic':'All Pact Magic slots use the same level. They recharge on short and long rests.',
  'Magical Cunning':'Spend one minute to restore up to half your Pact Magic slots, rounded up.',
  'Contact Patron':'Keep Contact Other Plane ready and use it to contact your patron safely.',
  'Mystic Arcanum':'Cast the selected high-level spell once per long rest without using a slot.',
  'Eldritch Master':'Magical Cunning can restore every Pact Magic slot.',
  'Dark One’s Blessing':'Gain temporary HP when you or a nearby ally downs an enemy.',
  'Fiend Spells':'Keep your patron’s spells always prepared.',
  'Dark One’s Own Luck':'Add 1d10 to an ability check or saving throw.',
  'Fiendish Resilience':'Choose a form of damage to resist after each rest.',
  'Hurl Through Hell':'Banish a target briefly on a hit and deal psychic damage.',
  'Ritual Adept':'Cast ritual spells from your book without preparing them.',
  'Arcane Recovery':'Once per long rest, recover slots after a short rest. Their combined levels cannot exceed half your Wizard level rounded up. Each must be level 5 or lower.',
  Scholar:'Choose expertise in one of your trained scholarly skills.',
  'Memorize Spell':'After a short rest exchange a prepared spell for another one in your spellbook.',
  'Spell Mastery':'Choose an action spell from each of levels 1 and 2 to cast without slots at base level.',
  'Signature Spells':'Choose two level 3 spells for automatic preparation and one free cast each per rest.',
  'Evocation Savant':'Add extra Evocation spells to your book as you unlock spell levels.',
  'Potent Cantrip':'A missed or resisted damaging cantrip can deal half damage.',
  'Sculpt Spells':'Protect chosen creatures from your evocation effects.',
  'Empowered Evocation':'Apply Intelligence to one damage roll of a Wizard evocation spell.',
  Overchannel:'Maximize the damage of a level 1–5 Wizard spell. Subsequent uses before resting cost HP.',
  Alert:'Add proficiency to initiative and optionally swap places with an ally.',
  'Magic Initiate':'Choose two cantrips and a level 1 spell from one list. The spell has one free cast per long rest.',
  'Savage Attacker':'Once per turn, roll a weapon’s damage dice twice and pick the better total.',
  Skilled:'Gain three skill or tool proficiencies.',
  Grappler:'Improve your unarmed grapples and attacks against a creature you grapple.',
  Archery:'Gain +2 to attacks with ranged weapons.',
  Defense:'Gain +1 AC while wearing armor you are trained to use.',
  'Great Weapon Fighting':'Treat 1s and 2s on damage dice as 3s when using an eligible weapon with two hands.',
  'Two-Weapon Fighting':'Include your ability modifier in the extra attack granted by the Light property.',
  ...featTips,
  ...specialistTips,
  ...optionTips,
};
for (const [cls,[primary,levels]] of Object.entries(subclasses)) {
  for (const [name,rule] of Object.entries({[primary]:{levels},...extraSubclasses[cls]})) {
    const overview=Object.entries(rule.levels).map(([level,names])=>'Level '+level+' · '+names.join(', ')).join('\n');
    tips[name]??=overview;
  }
}
for (const group of Object.values(revisedTips)) for (const [name,text] of Object.entries(group)) tips[name]??=text;
const note=name=>Object.hasOwn(tips,name)?tips[name]:'';
function classSummary(name) {
  const c=Object.hasOwn(core,name)&&core[name];
  if (!c) return '';
  const armor=Array.from(c.armor,k=>({L:'Light',M:'Medium',H:'Heavy',S:'Shields'})[k]).join(', ')||'None';
  const weapons={martial:'Simple and Martial',simple:'Simple',light:'Simple and Light Martial',
    finesse:'Simple and Martial with Finesse or Light'}[c.weapon];
  return [
    'Training for your first class. Adding '+name+' later grants a smaller set.',
    'Hit Die · d'+c.die,
    'Saving throws · '+c.saves.map(k=>stats[k]).join(' and '),
    'Armor · '+armor,
    'Weapons · '+weapons,
    'Skills · Choose '+c.count+' from '+c.skills.map(label).join(', ')
  ].join('\n');
}
export function tipFor(name,source) {
  if(Object.hasOwn(earlierAncestryTips,source)&&Object.hasOwn(earlierAncestryTips[source],name))return earlierAncestryTips[source][name];
  if(source==='Blood Hunter'&&Object.hasOwn(hunterStyles,name))return hunterStyles[name];
  if (name==='Shape Self'&&source==='Lorwyn Changeling') return ancestryTips['Shape Self (Lorwyn Changeling)'];
  if (Object.hasOwn(revisedTips,source)&&Object.hasOwn(revisedTips[source],name)) return revisedTips[source][name];
  if (name?.startsWith('Core ')&&name.endsWith(' Traits')) return classSummary(name.slice(5,-7));
  if (name?.endsWith(' Ability Score Improvements')) return 'Your background adjusts the starting scores you chose in Abilities. These increases are already included in your scores on this sheet.';
  if (name?.endsWith(' Subclass')) return 'Your subclass grants additional features as you gain levels in this class. Use Manage to see available choices and later levels.';
  if (name==='Psychic Blades'&&source==='College of Whispers') return earlierTips[name];
  if (name==='Spell Breaker'&&source==='Arcana Domain') return 'When a leveled healing spell restores an ally’s HP, you can also end a spell affecting that ally up to the level of the healing slot.';
  if (name==='Touch of Death'&&source==='Way of the Long Death') return 'When you reduce a creature within 5 feet to 0 HP, gain temporary HP equal to your Monk level plus Wisdom.';
  if (name==='Bonus Proficiencies'&&source&&source!=='College of Lore')
    return 'This subclass grants training in additional equipment or skills. Check Proficiencies & Training on your sheet for the combined list.';
  if (name==='Extra Attack'&&source==='Bladesinging') return 'Attack twice with the Attack action. You can cast one of your cantrips in place of one of those attacks.';
  const spelling=String(name||'').replaceAll("'",'’');
  const base=spelling.replace(/ \(.+\)$/,'');
  return note(name)||note(spelling)||note(base)||note(base.split(': ')[0]);
}
