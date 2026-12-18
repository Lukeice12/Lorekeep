// Distinct names preserve a choice when a character mixes source years.
// Four feats unique to this book already live in setting-feats and Grappler
// has an open-rules entry. These are the remaining earlier versions.
const earlier={
  Actor:['5','Impersonation grants advantage on Performance and Deception. After listening for a minute, mimic a voice or creature. An Insight check can expose the imitation.'],
  Alert:['','Add 5 to initiative. While conscious you cannot be surprised, and being unseen alone gives an assailant no advantage against you.'],
  Athlete:['01','Spend 5 feet of movement to stand. Climbing costs no extra movement. A 5-foot run is enough for a running jump.'],
  Charger:['','Dash with your action, then use a bonus action to make a melee weapon attack or shove. A straight 10-foot run immediately beforehand adds 5 damage on a hit or sends a shoved target 10 feet away.'],
  'Crossbow Expert':['','Ignore Loading for crossbows you know how to use. Nearby foes do not hamper your ranged attacks. After a one-handed weapon attack with the Attack action, use a bonus action to fire a hand crossbow. Ammunition still needs a free hand.'],
  'Defensive Duelist':['','While holding a finesse weapon you can use proficiently, react to a melee hit by raising your AC against that attack by your proficiency bonus.',{min:'1'}],
  'Dual Wielder':['','While using a separate melee weapon in each hand, add 1 to AC. You can draw or stow two together and use two-weapon fighting with one-handed melee weapons that lack Light.'],
  Durable:['2','Whenever you spend a Hit Die, recover at least twice your Constitution modifier in HP, with a minimum of 2.'],
  'Elemental Adept':['','Pick an element. Your spells bypass resistance to that damage type and count a 1 on those damage dice as a 2. Take this feat again for a different element.',{requires:'spell'}],
  'Great Weapon Master':['','On a melee critical or a melee kill, you can make a bonus melee weapon attack. Before a proficient heavy melee attack, you may take −5 on the attack roll for +10 damage on a hit.'],
  Healer:['','Using a healer’s kit to stabilize someone also restores 1 HP. An action and one use of the kit can instead heal 1d6 + 4 + the target’s maximum Hit Dice. That target must rest before receiving this healing again.'],
  'Heavily Armored':['0','Gain heavy armor proficiency.',{requires:'Medium armor'}],
  'Heavy Armor Master':['0','While wearing heavy armor, reduce damage from nonmagical weapon cuts, punctures and impacts by 3.',{requires:'Heavy armor'}],
  'Inspiring Leader':['','After ten minutes of encouragement, up to six friendly listeners within 30 feet gain temporary HP equal to your level plus your Charisma modifier. A recipient must rest before benefiting again.',{min:'5'}],
  'Keen Mind':['3','Know where north lies and how long until the next sunrise or sunset. Accurately recall sights and sounds from the past month.'],
  'Lightly Armored':['01','Gain light armor proficiency.'],
  Lucky:['','Three times per long rest, roll one more d20 and choose which result to use for a check, save or attack, including an attack against you. Decide before the outcome is known.'],
  'Mage Slayer':['','React with a melee weapon attack when someone within 5 feet casts. You have advantage on saves against nearby casters. Damage you inflict makes concentration saves harder.'],
  'Magic Initiate':['','Choose a list and learn two cantrips and one first-level spell. Cast the spell at first level once per long rest. The chosen class determines your spellcasting ability.'],
  'Medium Armor Master':['','Medium armor allows up to +3 Dexterity to AC and no longer hinders Stealth.',{requires:'Medium armor'}],
  'Moderately Armored':['01','Gain proficiency with medium armor and shields.',{requires:'Light armor'}],
  'Mounted Combatant':['','While riding, direct attacks on your mount to yourself. Gain advantage in melee against unmounted creatures smaller than your mount. On a Dexterity save for half, your mount takes half on failure or none on success.'],
  Observant:['34','Add 5 to passive Perception and passive Investigation. Read the lips of a visible speaker in a language you know.'],
  'Polearm Master':['','After attacking only with a glaive, halberd, quarterstaff or spear, use the other end for a bonus attack. With those weapons or a pike, foes can provoke an opportunity attack by entering your reach.'],
  Resilient:['012345','Gain proficiency in saving throws for the ability you raised.'],
  'Ritual Caster':['','Start a ritual book with two first-level rituals from one class. You can copy other written rituals on that list up to half your level, rounded up, at two hours and 50 gp per spell level. These spells require the book and ritual casting.',{min:'34'}],
  'Savage Attacker':['','Once per turn, after rolling melee weapon damage, reroll the weapon dice and use either result.'],
  Sentinel:['','A hit with an opportunity attack stops the foe for the turn. Even disengaging can provoke one. React with a melee weapon attack if a nearby enemy attacks someone else who lacks this feat.'],
  Sharpshooter:['','Remove the long-range penalty and ignore partial cover with ranged weapons. You may take −5 to hit with a proficient ranged weapon for +10 damage.'],
  'Shield Master':['','Use your bonus action to shove with your shield after attacking. When an effect targets you alone, add your shield bonus to a Dexterity save. React to take no damage on a successful Dexterity save for half.'],
  Skilled:['','Choose three skill or tool proficiencies.'],
  Skulker:['','Hide in light obscurement. Missing with a hidden ranged attack does not give you away, and dim light does not hinder sight-based Perception.',{min:'1'}],
  'Spell Sniper':['','Learn an attack cantrip from one spell list. Double the range of spells requiring attack rolls, and ignore half or three-quarters cover with ranged spell attacks.',{requires:'spell'}],
  'Tavern Brawler':['02','Gain proficiency with improvised weapons and a d4 unarmed die. After an improvised or unarmed hit on your turn, try to grapple with a bonus action.'],
  Tough:['','Your maximum HP increases by 2 per character level, including future levels.'],
  'War Caster':['','Gain advantage on concentration saves caused by damage. Perform somatic components with weapons or shields in hand. Substitute a one-action spell against just the creature provoking an opportunity attack.',{requires:'spell'}],
  'Weapon Master':['01','Choose four simple or martial weapons and gain proficiency with them.'],
};
export const olderFeats=Object.fromEntries(Object.entries(earlier).map(([name,[increase,tip,requirements]])=>
  [name+' (2014)',{source:'Player’s Handbook (2014)',tip,...(increase?{increase}:{}),...requirements}]));
export const schoolStats={Bard:5,Cleric:4,Druid:4,Sorcerer:5,Warlock:5,Wizard:3};

// A stand-alone spellcasting feat uses its own list even on a revised class.
export function earlierFeatFields(b,name,key,sub,spells,gear,training) {
  if(name==='Weapon Master (2014)')sub('weapons','Weapon proficiencies',
    gear.filter(g=>/^(Simple|Martial) /.test(g.group)&&!g.modernOnly).map(g=>g.name),4);
  if(name==='Skilled (2014)')sub('skilled','Skill or tool proficiencies',training,3);
  const ritual=name==='Ritual Caster (2014)',sniper=name==='Spell Sniper (2014)';
  if(!ritual&&!sniper&&name!=='Magic Initiate (2014)')return;
  const list=[...spells.values()];
  const choices=(cls,test)=>list.filter(s=>s.classes.includes(cls)&&test(s)).map(s=>s.name).sort();
  const attack=s=>!s.level&&s.attack;
  const schools=Object.keys(schoolStats).filter(cls=>!sniper||choices(cls,attack).length);
  sub('school','Spell list',schools);
  const school=b.picks[key+'.school']?.[0];
  if(!schools.includes(school))return;
  const known=test=>choices(school,test);
  if(ritual){
    sub('rituals','Starting rituals',known(s=>s.level===1&&s.ritual),2);
    const cap=Math.ceil(b.classes.reduce((n,c)=>n+c.level,0)/2);
    const added=known(s=>s.ritual&&s.level<=cap&&!b.picks[key+'.rituals']?.includes(s.name));
    if(added.length)sub('copied','Copied into ritual book',added,Math.min(30,added.length),true);
  }else if(sniper)sub('cantrips','Attack cantrip',known(attack));
  else{
    sub('cantrips','Cantrips',known(s=>!s.level),2);
    sub('spell','Level 1 spell',known(s=>s.level===1));
  }
}
export function earlierFeatPower(name,r) {
  const rule=Object.hasOwn(olderFeats,name)&&olderFeats[name];
  if(!rule)return;
  const extra=({
    'Lucky (2014)':{max:3,recovery:'long'},
    'Charger (2014)':{activation:'bonus',damage:'5',damageType:'Extra'},
    'Healer (2014)':{activation:'action',damage:'1d6+4',damageType:'Healing',note:'Add the target’s total number of Hit Dice.'},
    'Inspiring Leader (2014)':{damage:String(Math.max(0,r.level+r.mods[5])),damageType:'Temporary HP'},
    'Defensive Duelist (2014)':{activation:'reaction',note:'+'+r.pb+' melee AC'},
    'Tough (2014)':{note:'+'+r.level*2+' maximum HP'},
    'Polearm Master (2014)':{damage:'1d4'+(r.mods[0]>0?'+':'')+(r.mods[0]||''),damageType:'Bludgeoning',activation:'bonus'},
    'Dual Wielder (2014)':{},'Crossbow Expert (2014)':{activation:'bonus'},'Shield Master (2014)':{activation:'bonus'},
    'Sentinel (2014)':{activation:'reaction'},'Mage Slayer (2014)':{activation:'reaction'},
  })[name];
  return {legacy:true,description:rule.tip,...extra};
}
