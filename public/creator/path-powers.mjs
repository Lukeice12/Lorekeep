import {disciplines,divineStrike,translatePath} from './original-paths.mjs';
import {classicSpellIndex,classicStep} from './classic.mjs';
import {signed} from '../dice-model.mjs';
import {earlierTips} from './earlier-guide.mjs';

// Keep situational effects in their own actions. Shared costs spend the
// existing class resource instead of generating extra uses for each option.
const rules={
  'Divine Fury':'Choose radiant or necrotic damage when you take the path. During a rage, add this damage to your first weapon hit on each of your turns.',
  'Warrior of the Gods':'A spell bringing you back to life needs no material components if restoring life is its only effect.',
  'Fanatical Focus':'Once per rage you can reroll a failed save. Keep the second result.',
  'Zealous Presence':'Rally up to ten allies within 60 feet who can hear you. They have advantage on attacks and saves until your next turn begins.',
  'Rage Beyond Death':'During rage, zero HP does not knock you unconscious. Keep making death saves. Death from failed saves waits until rage ends and only occurs if you still have zero HP.',
  'Mantle of Inspiration':'Spend one Bardic Inspiration. Choose creatures you see within 60 feet who can see you. They gain temporary HP and can react to move up to their speed without provoking opportunity attacks.',
  'Enthralling Performance':'After a minute of performing, choose humanoids who watched or listened within 60 feet. On a failed Wisdom save they admire and champion you for up to an hour. Harm breaks the charm.',
  'Mantle of Majesty':'Cast Command without a slot as a bonus action. Concentrate up to one minute to repeat it as a bonus action each turn. Targets you have charmed automatically fail the save.',
  'Unbreakable Majesty':'For one minute, a creature’s first attack against you each turn requires a Charisma save. Failure blocks the attack against you. Success leaves it vulnerable to your next spell save before your next turn ends.',
  'Star Map':'While holding your map, you know Guidance and have Guiding Bolt prepared. Cast Guiding Bolt without a slot a number of times equal to proficiency per long rest.',
  'Starry Form':'Spend Wild Shape as a bonus action to shine for ten minutes. Archer fires on activation and as a bonus action, Chalice heals when you restore HP with a slot, and Dragon steadies mental checks and concentration.',
  'Cosmic Omen':'Roll a die after a long rest. Even grants Weal and odd grants Woe. Before a visible creature rolls an attack, check or save, react to add or subtract 1d6 respectively.',
  'Twinkling Constellations':'The Archer and Chalice now roll two dice. Dragon lets you hover and fly 20 feet. Switch constellations at the start of each turn.',
  'Full of Stars':'In Starry Form you resist piercing, slashing and bludgeoning damage.',
  'Psionic Power':'Track twice your proficiency bonus in energy dice. Die size depends on your level in this class. Refill on a long rest. Once between rests, use a bonus action to recover one expended die.',
  'Protective Field':'Spend an energy die to reduce damage to yourself or another visible creature within 30 feet. Add Intelligence to the roll, with at least 1 damage prevented.',
  'Psionic Strike':'Once on your turn, spend an energy die immediately after dealing weapon damage within 30 feet. Add force damage equal to the roll plus Intelligence.',
  'Telekinetic Movement':'Move a visible loose object up to Large or a willing creature other than yourself up to 30 feet. After the free use, spend one energy die per use until you rest.',
  'Telekinetic Adept':'Use your psionic energy for short flights and to knock enemies down or push them away.',
  'Psi-Powered Leap':'Gain a flying speed of twice your walking speed through the end of this turn. After the free use, spend an energy die to repeat before resting.',
  'Telekinetic Thrust':'After Psionic Strike, force a Strength save. On failure, knock the creature prone or move it horizontally up to 10 feet.',
  'Guarded Mind':'Resist psychic damage. At the start of your turn, you may spend an energy die to end every effect charming or frightening you.',
  'Bulwark of Force':'Give visible creatures within 30 feet half cover for up to one minute. After the free use, spend an energy die to repeat before a long rest.',
  'Telekinetic Master':'Cast Telekinesis using Intelligence without components. Each turn you concentrate, you can make a bonus-action weapon attack. After the free cast, spend an energy die to cast again.',
  'Implements of Mercy':'Gain proficiency in Insight and Medicine and with an herbalism kit.',
  'Hand of Healing':'Spend 1 ki to heal by touch. During Flurry of Blows you can trade one strike for this healing without spending additional ki.',
  'Hand of Harm':'Once during your turn, spend 1 ki on an unarmed hit to deal extra necrotic damage.',
  'Physician’s Touch':'Healing can end one disease or remove blindness, deafness, paralysis, poisoning or a stun. Harm can poison until the end of your next turn.',
  'Flurry of Healing and Harm':'Each flurry strike can become a heal. Once per turn you can add Hand of Harm to a flurry hit. Neither use costs ki beyond the flurry itself.',
  'Hand of Ultimate Mercy':'Spend 5 ki and touch a creature that died within the past 24 hours. Return it to life with the rolled HP and clear blindness, deafness, paralysis, poisoning and stuns.',
  'Oath of Glory Spells':'Your oath spells stay prepared without counting toward your preparation limit.',
  'Peerless Athlete':'Spend Channel Divinity. For ten minutes, gain advantage on Athletics and Acrobatics, double lifting and carrying capacity and add 10 feet to jumps.',
  'Inspiring Smite':'After dealing Divine Smite damage, spend Channel Divinity and a bonus action to divide temporary HP among yourself and chosen creatures within 30 feet.',
  'Aura of Alacrity':'Your speed increases by 10 feet. Allies beginning their turn nearby also gain 10 feet until that turn ends. The radius grows from 5 to 10 feet at level 18.',
  'Glorious Defense':'When you or a nearby visible ally is hit, add your Charisma bonus to their AC against that attack. If it misses, you can strike the attacker with a weapon in reach.',
  'Living Legend':'For one minute, gain advantage on Charisma checks, turn one miss per turn into a hit and react to reroll failed saves. Spend a level 5 slot to use again before a long rest.',
  'Dreadful Strikes':'Add psychic damage to a weapon hit. Each creature can take this extra damage once per turn.',
  'Fey Wanderer Magic':'Learn extra ranger spells without spending known spell choices. Fey Reinforcements adds Summon Fey at level 11.',
  'Otherworldly Glamour':'Gain one social skill and add your Wisdom modifier, at least +1, to Charisma checks.',
  'Beguiling Twist':'Gain advantage against charm and fear. When a creature you see within 120 feet resists either, react to charm or frighten a different target on a failed Wisdom save.',
  'Fey Reinforcements':'Learn Summon Fey and cast it once per long rest without a slot or material. You may waive concentration on a casting by reducing its duration to one minute.',
  'Misty Wanderer':'Gain free Misty Step castings equal to Wisdom, minimum one, per long rest. When casting it, you can take a willing creature within 5 feet along.',
  'Gloom Stalker Magic':'Learn the listed ranger spells without using your normal spell choices.',
  'Eyes of the Dark':'Gain 120 feet of darkvision. At sorcerer level 3 learn Darkness. When you cast it using 2 sorcery points, you can see through the resulting darkness.',
  'Divine Magic':'Choose from both cleric and sorcerer spells. Your affinity grants one bonus spell. When you gain another sorcerer level, you may exchange it for another cleric spell you qualify to learn.',
  'Dread Ambusher':'Add Wisdom to initiative. On your first turn of combat gain 10 feet of walking speed. If you take the Attack action, make an extra weapon attack that deals 1d8 extra on a hit.',
  'Umbral Sight':'Gain 60 feet of darkvision, or extend racial darkvision by 30 feet. In darkness you are invisible to creatures relying on darkvision to see you.',
  'Iron Mind':'Gain Wisdom save proficiency. If already proficient, choose Intelligence or Charisma instead.',
  'Stalker’s Flurry':'Once on your turn, after missing with a weapon attack, make one more weapon attack as part of the same action.',
  'Shadowy Dodge':'Before the roll, react to impose disadvantage on an attack against you if the attacker lacks advantage.',
  'Psi-Bolstered Knack':'After failing a check with a proficient skill or tool, add an energy die. Spend it only if the check now succeeds.',
  'Psychic Whispers':'Connect visible creatures mentally for the rolled number of hours. Each can communicate with you within one mile. The first use after a long rest costs no energy die.',
  'Soul Blades':'Spend energy dice to correct a missed blade attack or teleport by throwing a blade.',
  'Homing Strikes':'On a missed Psychic Blade attack, add an energy die to the attack roll. Spend it only on a hit.',
  'Psychic Teleportation':'Spend an energy die, roll it and throw a blade at an unoccupied space you see. Teleport there if it is within ten times the roll in feet.',
  'Psychic Veil':'Become invisible for up to an hour, until you deal damage or force a save. After the free use, spend one energy die to repeat before a long rest.',
  'Rend Mind':'After a Psychic Blade deals Sneak Attack damage, force a Wisdom save against a stun for up to a minute. Repeat the save each turn. Further attempts cost three energy dice until a long rest.',
  'Psionic Spells':'Gain extra sorcerer spells. Each sorcerer level allows one same-level exchange for a divination or enchantment from the sorcerer, warlock or wizard list.',
  'Telepathic Speech':'Connect to one visible creature for as many minutes as your sorcerer level. Communicate in a mutually understood language while within a number of miles equal to Charisma, minimum one.',
  'Psionic Sorcery':'For a leveled Psionic Spell, spend sorcery points equal to its level instead of using a slot. This waives verbal and somatic components and materials the spell does not consume.',
  'Psychic Defenses':'Resist psychic damage and gain advantage on saves against charm or fear.',
  'Revelation in Flesh':'For ten minutes, spend 1 sorcery point per adaptation to perceive invisible creatures, fly and hover, swim and breathe underwater, or squeeze through narrow gaps.',
  'Warping Implosion':'Teleport up to 120 feet. Creatures near the space you left save against force damage and a pull toward it. A success halves damage and prevents movement. Repeat for 5 sorcery points.',
  'Clockwork Magic':'Gain extra sorcerer spells. Each sorcerer level allows one same-level exchange for an abjuration or transmutation from the sorcerer, warlock or wizard list.',
  'Restore Balance':'Cancel advantage and disadvantage on one attack, save or ability check by a visible creature within 60 feet, before it rolls.',
  'Bastion of Law':'Spend 1–5 sorcery points to ward one creature. Each point gives it one d8 to spend against damage before your next long rest or until you create another ward.',
  'Trance of Order':'For a minute attacks against you cannot benefit from advantage. Treat d20 results below 10 as 10 on your attacks, saves and checks. Repeat for 5 sorcery points.',
  'Clockwork Cavalcade':'In a 30-foot cube, distribute 100 HP of healing, repair damaged objects and end chosen spells of level 6 or lower. Repeat for 7 sorcery points.',
  'Bonus Cantrips':'Know Light and Sacred Flame as warlock cantrips without spending your usual choices.',
  'Healing Light':'Spend dice from your healing pool to restore HP to a creature you see within 60 feet. Recover the pool on a long rest.',
  'Radiant Soul':'Resist radiant damage. When a spell deals fire or radiant damage, add Charisma to one such damage roll against one target.',
  'Celestial Resilience':'After a short or long rest, gain temporary HP equal to your warlock level plus Charisma. Up to five visible creatures within 30 feet gain half your level plus Charisma instead.',
  'Searing Vengeance':'At the start of your turn, replace a death save with half your maximum HP and stand if desired. Nearby chosen creatures take radiant damage and are blinded through this turn.',
  'Combat Inspiration':'Spend your inspiration die on weapon damage or use your reaction to add it to AC against one incoming attack. Decide before the DM declares the result.',
  'Battle Magic':'After casting a Bard spell with your action, you can make one weapon attack as a bonus action.',
  'Bonus Cantrip':'Learn Light without using a cantrip choice.',
  'Potent Spellcasting':'Add your Wisdom modifier to the damage of cleric cantrips.',
  'Radiance of the Dawn':'Spend Channel Divinity. Dispel magical darkness nearby and deal radiant damage to hostile creatures. A successful Constitution save halves the damage.',
  'Warding Flare':'Before you know the result, impose disadvantage on an attack against you from a visible creature within 30 feet that can be blinded.',
  'Improved Flare':'You can protect someone else from an attack using Warding Flare.',
  'Corona of Light':'Create bright light for 60 feet and dim light for 30 more. For one minute, nearby foes in the bright light have disadvantage on saves against fire or radiant spells.',
  'War Priest':'After using the Attack action, make one weapon attack as a bonus action.',
  'Guided Strike':'Spend Channel Divinity after seeing your attack roll but before the outcome. Add 10 to the roll.',
  'War God’s Blessing':'React to a nearby creature’s attack roll and spend Channel Divinity to increase the result by 10. Decide before the DM resolves it.',
  'Avatar of Battle':'Resist bludgeoning, slashing and piercing damage from nonmagical weapons.',
  'Blessing of the Trickster':'Touch another willing creature to give it advantage on Stealth for an hour or until you choose someone else.',
  'Invoke Duplicity':'Spend Channel Divinity and concentrate for up to one minute. Create an illusion of yourself within 30 feet, move it as a bonus action, and cast spells from it. Flanking a foe together can grant advantage.',
  'Improved Duplicity':'Maintain and move up to four doubles with one use of Invoke Duplicity.',
  'Circle Forms':'Use the Moon circle’s higher beast rating limit. The class restrictions on swimming and flying still apply.',
  'Combat Wild Shape':'You can change shape with a bonus action. In beast form, use a bonus action and spend a spell slot to restore 1d8 HP per level of the slot.',
  'Primal Strike':'Beast attacks count as magical against resistance or immunity to nonmagical attacks.',
  'Elemental Wild Shape':'Spend two Wild Shape uses together to become an air, earth, fire or water elemental.',
  'Thousand Forms':'Cast Alter Self at will.',
  'Know Your Enemy':'After at least a minute of study outside a fight, compare two traits such as Strength, AC, current HP or class levels with your own.',
  'Improved Combat Superiority':'Your superiority dice grow to d10s at level 10 and d12s at level 18.',
  'Weapon Bond':'Bind up to two weapons in separate one-hour rituals. While conscious you resist disarming. Call a bonded weapon on the same plane to your hand with a bonus action.',
  'War Magic':'Cast a cantrip with your action, then make one weapon attack as a bonus action.',
  'Improved War Magic':'Your bonus-action weapon attack now works after casting any spell with your action.',
  'Eldritch Strike':'A hit with your weapon hinders the target’s next save against one of your spells before the end of your next turn.',
  'Arcane Charge':'Teleport up to 30 feet before or after taking the extra action from Action Surge.',
  'Shadow Arts':'Learn Minor Illusion. Spend 2 ki to cast Darkness, Darkvision, Pass without Trace or Silence as an action without material components.',
  'Shadow Step':'Teleport from dim light or darkness to a similar unoccupied spot you see within 60 feet. Your next melee attack this turn has advantage.',
  Opportunist:'React when another creature hits a target within your reach and 5 feet of you. Make one melee attack on that target.',
  'Disciple of the Elements':'Learn Elemental Attunement and an elemental discipline. Each discipline lists its cost in ki. Learn another at monk levels 6, 11 and 17.',
  'Elemental Disciplines':'Learn another discipline you qualify for. You can also exchange one you know for another you can learn.',
  'Nature’s Wrath':'Spend Channel Divinity to entangle one visible creature within 10 feet. It chooses a Strength or Dexterity save. If restrained, it retries at the end of each turn.',
  'Turn the Faithless':'Spend Channel Divinity to turn fey and fiends within 30 feet who can hear you. A failed Wisdom save turns them for a minute or until damaged.',
  'Aura of Warding':'You and nearby friendly creatures resist damage dealt by spells.',
  'Elder Champion':'For one minute regain 10 HP at the start of your turn and cast one-action paladin spells as bonus actions. Nearby enemies have disadvantage on saves against your spells and Channel Divinity.',
  'Abjure Enemy':'Spend Channel Divinity. Frighten and immobilize one enemy on a failed Wisdom save, or halve its speed on a success. The effect lasts a minute or until damaged.',
  'Vow of Enmity':'Spend Channel Divinity. For a minute, gain advantage on attack rolls against a creature you see within 10 feet. The vow ends early when it drops or dies.',
  'Relentless Avenger':'After hitting with an opportunity attack, move up to half speed as part of the reaction without provoking.',
  'Soul of Vengeance':'Make a reaction melee attack on the target of your vow when it attacks, if in reach.',
  'Avenging Angel':'Grow wings for an hour with a flying speed of 60 feet. Enemies approaching or starting a turn within 30 feet face a Wisdom save against fear.',
  'Ranger’s Companion':'Choose a beast of CR ¼ or less, up to Medium. Apply your proficiency bonus to its AC, attacks, damage, trained skills and proficient saves. Its maximum HP is at least four times your Ranger level.',
  'Exceptional Training':'When the beast is not attacking, you can use a bonus action to command movement, Disengage or Help. Its weapon attacks count as magical.',
  'Bestial Fury':'When you order your companion to attack, it can attack twice or use Multiattack if available.',
  'Share Spells':'When you cast a spell on yourself, you may also affect your beast if it is within 30 feet.',
  Assassinate:'Attack with advantage against foes who have not yet acted in the encounter. Hits against surprised creatures are critical hits.',
  'Infiltration Expertise':'Spend seven days and 25 gp preparing the history, references and clothing for a new identity.',
  Impostor:'After three hours observing someone, imitate their writing, speech and mannerisms. If questioned, you have advantage on Deception to maintain the disguise.',
  'Death Strike':'A surprised creature you hit must make a Constitution save. Double the damage on failure.',
  'Mage Hand Legerdemain':'Your invisible hand can stow and retrieve objects on others, pick locks or disarm traps. Cunning Action can control it.',
  'Magical Ambush':'While you are hidden from a creature, it has disadvantage on saving throws against your spells this turn.',
  'Versatile Trickster':'Use your spectral hand to distract a creature within 5 feet of it. Gain advantage on attacks against that target this turn.',
  'Spell Thief':'React after a creature targets you with a spell or includes you in its area. A failed save can negate its effect on you and let you steal a spell you can cast for eight hours.',
  'Wild Magic Surge':'After you cast a leveled sorcerer spell, the DM can call for a d20 roll. On a 1, roll on your table’s d100 wild magic table.',
  'Tides of Chaos':'Gain advantage on one attack, save or ability check. A long rest resets it. The DM can also trigger a wild magic surge to restore it sooner.',
  'Bend Luck':'Spend 2 sorcery points to adjust another creature’s attack, check or save by 1d4 in either direction before the result is declared.',
  'Controlled Chaos':'Roll twice when using the wild magic table and choose either result.',
  'Spell Bombardment':'Once per turn, when a spell damage die rolls its highest face, reroll one such die and add that result.',
  'Fey Presence':'Choose charm or fear. Creatures in a 10-foot cube originating from you make a Wisdom save against the chosen effect until the end of your next turn.',
  'Misty Escape':'After taking damage, become invisible and teleport to a visible unoccupied space. Invisibility ends at your next turn or if you attack or cast a spell.',
  'Beguiling Defenses':'You cannot be charmed. React to an attempted charm and force the attacker to save against your own charm.',
  'Dark Delirium':'On a failed Wisdom save, charm or frighten one creature for up to a minute while concentrating. It perceives an illusory world until the effect ends or it takes damage.',
  'Awakened Mind':'Speak telepathically to a visible creature that understands a language, up to 30 feet away. You need no shared language.',
  'Entropic Ward':'Impose disadvantage on an attack against you. If it misses, gain advantage on your next attack against the attacker before your next turn ends.',
  'Thought Shield':'Resist psychic damage, keep your thoughts private and reflect psychic damage taken back on its source.',
  'Create Thrall':'Touch an incapacitated humanoid to charm it. Communicate on the same plane by telepathy. Removing the curse, ending the charm or choosing another thrall frees them.',
  'Arcane Ward':'Create a ward when you cast a leveled abjuration spell. Mark damage against the ward first. Further abjurations restore twice their level to the ward, up to its limit.',
  'Projected Ward':'Let your ward absorb damage to another visible creature within 30 feet.',
  'Improved Abjuration':'Add your proficiency bonus to ability checks made as part of casting an abjuration spell, including countering or dispelling magic.',
  'Spell Resistance':'Gain advantage on saving throws against spells and resist spell damage.',
  Portent:'After a long rest, roll and record your foretelling dice. Replace one attack roll, ability check or saving throw per turn before the roll is made.',
  'Expert Divination':'When casting a divination of level 2 or higher with a slot, reclaim one lower expended slot up to level 5.',
  'The Third Eye':'Choose darkvision, sight into the Ethereal Plane, reading any language or detection of invisible creatures and objects. The benefit ends when you rest or become incapacitated.',
  'Greater Portent':'Roll three foretelling dice after a long rest.',
  'Improved Minor Illusion':'Learn Minor Illusion for free and combine a sound and image in a single casting.',
  'Malleable Illusions':'With an action, reshape an ongoing illusion you can see if its duration is at least one minute.',
  'Illusory Self':'React to an attack on yourself. An illusory double intercepts the blow and the attack misses.',
  'Illusory Reality':'Use a bonus action to make one nonmagical, inanimate object in a leveled illusion real for one minute. It cannot directly cause damage.',
};
export function originalNote(c,name){
  if(c?.edition!==2014)return;
  if(name==='Psychic Blades'&&c.name==='Rogue')return 'When taking the Attack action, form a finesse blade in a free hand. You can throw it up to 60 feet. If your other hand is free, attack with a second blade as a bonus action using a d4.';
  if(name==='Expanded Spell List')return 'These spells are additional choices when learning warlock spells. They count against your normal limit if you select them.';
  if(c.name==='Monk'&&Object.hasOwn(earlierTips,name))return earlierTips[name].replaceAll('Focus Point','ki point');
  if(name.endsWith(' Savant'))return 'Copying spells of this school into your spellbook takes half the usual time and gold.';
  if(name==='Cloak of Shadows')return c.name==='Cleric'?'Use Channel Divinity to become invisible through the end of your next turn, until you attack or cast a spell.':
    'Use an action while in shadow to become invisible until you attack, cast a spell or enter bright light.';
  if(name==='Divine Strike')return 'Once on your turn, add the listed damage to a weapon hit. The damage rises to two dice at level 14.';
  if(name==='Relentless'&&c.name==='Fighter')return 'When initiative is rolled and you have no superiority dice, recover one die.';
  return Object.hasOwn(rules,name)?rules[name]:undefined;
}
const uses=(max=1,recovery='long')=>({max:Math.max(1,max),recovery});
const short=()=>uses(1,'short');
const bonus={activation:'bonus'},action={activation:'action'},reaction={activation:'reaction'};
const channel={note:'Spend Channel Divinity.'};
const psychicDie=n=>'1d'+(n>=17?12:n>=11?10:n>=5?8:6);
const roll=(dice,amount)=>dice+(amount?signed(amount):'');
function blade(r,dice,activation){
  const [str,dex]=r.mods,ability=Math.max(str,dex);
  return {activation,damage:roll(dice,ability),damageType:'Psychic',mode:'melee',hit:r.pb+ability,
    stat:dex>=str?2:1,proficient:true,range:'5 ft. or 60 ft. thrown'};
}
export const moonLimit=level=>Math.max(1,Math.floor(level/3));
export function originalPower(c,name,r){
  const n=c.level,[,dex,,int,wis,cha]=r.mods,sub=translatePath(c.subclass,true);
  const dc=(mod,save='wisdom')=>({save,dc:8+r.pb+mod});
  switch(name){
    case 'Warrior of the Gods':case 'Flurry of Healing and Harm':return {};
    case 'Zealous Presence':return {...bonus,...uses(),range:'60 ft.'};
    case 'Mantle of Inspiration':return {...bonus,range:'60 ft.',damage:String(n>=15?14:n>=10?11:n>=5?8:5),damageType:'Temporary HP',
      note:'Spend Bardic Inspiration · up to '+Math.max(1,cha)+' creatures.'};
    case 'Enthralling Performance':return {...short(),...dc(cha),range:'60 ft.',note:'One minute · up to '+Math.max(1,cha)+' humanoids.'};
    case 'Mantle of Majesty':return {...uses(),...bonus,...dc(cha),range:'60 ft.'};
    case 'Unbreakable Majesty':return {...short(),...bonus,...dc(cha,'charisma')};
    case 'Starry Form':return {...bonus,note:'Spend one Wild Shape.'};
    case 'Cosmic Omen':return {...uses(r.pb),...reaction,damage:'1d6',damageType:'Weal or woe',range:'30 ft.'};
    case 'Psionic Power':return {...uses(2*r.pb),damage:psychicDie(n),damageType:'Psionic Energy die'};
    case 'Telekinetic Thrust':return dc(int,'strength');
    case 'Psi-Powered Leap':return {...short(),...bonus};
    case 'Bulwark of Force':return {...uses(),...bonus,range:'30 ft.',note:'Up to '+Math.max(1,int)+' creatures.'};
    case 'Psychic Blades':if(c.name==='Rogue')return blade(r,'1d6','action');break;
    case 'Psi-Bolstered Knack':case 'Homing Strikes':return {damage:psychicDie(n),damageType:'Bonus'};
    case 'Psychic Whispers':return {...uses(),...action,damage:psychicDie(n),damageType:'Hours',note:'Up to '+r.pb+' creatures · track the free use here.'};
    case 'Psychic Teleportation':return {...bonus,damage:psychicDie(n),damageType:'Tens of feet'};
    case 'Psychic Veil':return {...uses(),...action};
    case 'Rend Mind':return {...uses(),...dc(dex)};
    case 'Hand of Healing':case 'Hand of Harm':return {damage:roll('1d'+classicStep(c,'martial'),wis),
      ...(name==='Hand of Harm'?{damageType:'Necrotic'}:{...action,range:'Touch',damageType:'Healing'}),
      note:name==='Hand of Harm'&&n<11?'Spend 1 ki.':'1 ki outside a qualifying flurry.'};
    case 'Hand of Ultimate Mercy':return {...action,...uses(),range:'Touch',damage:roll('4d10',wis),damageType:'Healing',note:'Spend 5 ki.'};
    case 'Peerless Athlete':return {...bonus,...channel};
    case 'Inspiring Smite':return {...bonus,...channel,range:'30 ft.',damage:'2d8+'+n,damageType:'Temporary HP'};
    case 'Aura of Alacrity':return {range:n>=18?'10 ft.':'5 ft.'};
    case 'Dread Ambusher':return {damage:'1d8',damageType:'Weapon',note:'Only on the extra attack during your first turn.'};
    case 'Beguiling Twist':return {...reaction,...dc(wis),range:'120 ft.'};
    case 'Telepathic Speech':return {...bonus,range:'30 ft.',note:n+' min · up to '+Math.max(1,cha)+' mi.'};
    case 'Revelation in Flesh':return bonus;
    case 'Warping Implosion':return {...uses(),...action,damage:'3d10',damageType:'Force',...dc(cha,'strength'),range:'30 ft. radius'};
    case 'Restore Balance':return {...uses(r.pb),...reaction,range:'60 ft.'};
    case 'Bastion of Law':return {...action,range:'30 ft.',damage:'1d8',damageType:'Reduction',note:'Roll once per ward die spent.'};
    case 'Clockwork Cavalcade':return {...uses(),...action,range:'30 ft. cube',damage:'100',damageType:'Healing'};
    case 'Celestial Resilience':return {damage:String(Math.max(0,n+cha)),damageType:'Temporary HP',range:'30 ft.',note:'Allies gain '+Math.max(0,Math.floor(n/2)+cha)+' each.'};
    case 'Searing Vengeance':return {...uses(),range:'30 ft.',damage:roll('2d8',cha),damageType:'Radiant'};
    case 'Wild Shape':if(sub==='Circle of the Moon')return {...(n<20?uses(2,'short'):{}),...bonus,
      note:(n===20?'Unlimited · ':'')+'Maximum CR '+moonLimit(n)+(n<4?' · no swimming or flying speed':n<8?' · no flying speed':'')};break;
    case 'Circle Forms':return {note:'Beasts up to CR '+moonLimit(n)};
    case 'Combat Wild Shape':return {...bonus,damage:'1d8',damageType:'Healing',note:'Per slot level.'};
    case 'Elemental Wild Shape':return {...bonus,note:'Spend two Wild Shape uses.'};
    case 'Death Strike':return dc(dex,'constitution');
    case 'Know Your Enemy':return {note:'Observe for one minute outside combat.'};
    case 'Combat Inspiration':return {note:'Uses Bardic Inspiration.'};
    case 'Warding Flare':return {...reaction,...uses(wis),range:'30 ft.'};
    case 'Corona of Light':return {...action,range:'60 ft.'};
    case 'War Priest':return {...bonus,...uses(wis)};
    case 'Invoke Duplicity':return {...action,...channel,range:'30 ft.'};
    case 'Cloak of Shadows':return {...action,...(c.name==='Cleric'?channel:{})};
    case 'War God’s Blessing':return {...reaction,...channel,range:'30 ft.'};
    case 'Guided Strike':return {...channel,damage:'10',damageType:'Attack bonus'};
    case 'Divine Strike':return {damage:n>=14?'2d8':'1d8',damageType:divineStrike[sub]||'Radiant'};
    case 'Nature’s Wrath':return {...action,...channel,range:'10 ft.'};
    case 'Turn the Faithless':return {...action,...channel,...dc(cha),range:'30 ft.'};
    case 'Vow of Enmity':return {...bonus,...channel,range:'10 ft.'};
    case 'Abjure Enemy':return {...action,...channel,...dc(cha),range:'60 ft.'};
    case 'Aura of Warding':return {range:n>=18?'30 ft.':'10 ft.'};
    case 'Elder Champion':return {...action,...uses(),damage:'10',damageType:'Healing'};
    case 'Avenging Angel':return {...action,...uses(),...dc(cha),range:'30 ft.'};
    case 'Ranger’s Companion':return {note:'At least '+n*4+' HP · +'+r.pb+' proficiency bonus'};
    case 'Wild Magic Surge':if(c.name==='Sorcerer')return {damage:'1d100',damageType:'Surge table'};break;
    case 'Tides of Chaos':return uses();
    case 'Bend Luck':return {...reaction,damage:'1d4',damageType:'Bonus or penalty',note:'Spend 2 sorcery points.'};
    case 'Fey Presence':return {...action,...short(),...dc(cha),range:'10 ft. cube'};
    case 'Misty Escape':return {...reaction,...short(),range:'60 ft.'};
    case 'Beguiling Defenses':return {...reaction,...dc(cha)};
    case 'Dark Delirium':return {...action,...short(),...dc(cha),range:'60 ft.'};
    case 'Entropic Ward':return {...reaction,...short()};
    case 'Shadow Step':return {...bonus,range:'60 ft.'};
    case 'Opportunist':return {...reaction,range:'5 ft.'};
    case 'Spell Thief':return {...reaction,...uses(),...dc(int,'intelligence')};
    case 'The Third Eye':return {...action,...short()};
    case 'Illusory Self':return {...reaction,...short()};
    case 'Illusory Reality':case 'Versatile Trickster':case 'War Magic':case 'Improved War Magic':return bonus;
  }
}
export function psionicActions(c,r,add){
  if(c.edition!==2014||c.level<3||!['Psi Warrior','Soulknife'].includes(c.subclass))return;
  const meta={legacy:true,source:c.subclass};
  add(c.name+' · Recover Psionic Energy',{...meta,...bonus,...short(),description:'Restore one spent '+c.name+' Psionic Energy die to the pool.'},c.name);
  if(c.subclass==='Soulknife')add('Psychic Blades · Second blade',{...meta,...blade(r,'1d4','bonus'),
    description:'Use your other free hand after attacking with a Psychic Blade.'},c.name);
}
export function monkActions(c,b,r,add){
  if(c.edition!==2014||c.name!=='Monk'||c.level<3)return;
  const source=translatePath(c.subclass,true);
  const ability=(name,cost,description,spell,damage,damageType,save)=>{
    const cast=classicSpellIndex.get(spell);
    const power=damage||cast?.roll,check=save||cast?.save;
    add(name,{legacy:true,source,activation:'action',description,note:cost+' ki',range:cast?.range,
      ...(power?{damage:power,damageType:damageType||cast.type}:{}),...(check?{save:check,dc:8+r.pb+r.mods[4]}:{})},source);
  };
  if(source==='Way of Shadow')for(const s of ['Darkness','Darkvision','Pass without Trace','Silence'])
    ability('Shadow Arts · '+s,2,'Spend 2 ki to cast '+s+' without material components.',s);
  if(source!=='Way of the Four Elements')return;
  add('Elemental Attunement',{source,legacy:true,activation:'action',description:'Produce a harmless nearby elemental effect, light or snuff a small flame, warm or cool material or reshape a small quantity of earth, fire, mist or water.'},source);
  for(const name of b.picks['Monk.disciplines']||[]){
    if(!Object.hasOwn(disciplines,name))continue;
    const [level,cost,desc,damage,type,spell,save]=disciplines[name];
    if(c.level>=level)ability(name,cost,desc,spell,damage,type,save);
  }
}
