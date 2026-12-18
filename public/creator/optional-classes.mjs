// Optional 2014 rules are opt-in per feature. An old saved selection must
// never switch off a core feature when the class or its level has changed.
import {classic,classicStep,earlierInvocations} from './classic.mjs';
import {core,languages} from './catalog.mjs';

const spells=(n,l=1)=>[l,'Additional '+n+' Spells','Expand the list of spells available to this class. Preparation limits still apply.'];
const styles=l=>[l,'Fighting Style Options','Add more styles to the Fighting Style choice.'];
const versatility=[4,'Martial Versatility','When a class level grants an ability score improvement, you can change your style. A Battle Master can also exchange a maneuver.'];
const cantrip=[4,'Cantrip Versatility','At a class level with an ability score improvement you can trade a cantrip for another from your list.'];
const harness=[2,'Harness Divine Power','Use a bonus action and spend Channel Divinity to refill one expended spell slot.'];
const options={
  Barbarian:[
    [3,'Primal Knowledge','Train in one more barbarian skill at 3rd level and another at 10th.'],
    [7,'Instinctive Pounce','When you start raging, you may also move up to half your speed.']
  ],
  Bard:[spells('Bard'),[2,'Magical Inspiration','An inspired creature can spend the die to increase a spell’s healing or damage for one target.'],
    [4,'Bardic Versatility','When you receive an ability score improvement from Bard, you can exchange a cantrip or move Expertise to a different trained skill.']],
  Cleric:[spells('Cleric'),harness,cantrip,[8,'Blessed Strikes','Once between the starts of your turns, add radiant damage to a weapon hit or a damaging cantrip.','Divine Strike','Potent Spellcasting']],
  Druid:[spells('Druid'),[2,'Wild Companion','Spend Wild Shape to call a temporary fey familiar without paying the material cost.'],cantrip],
  Fighter:[styles(1),[3,'Maneuver Options','Choose from an expanded set of maneuvers when learning one.'],versatility],
  Monk:[[2,'Dedicated Weapon','After a rest, designate a weapon you are proficient with as a monk weapon. Heavy and special weapons do not qualify.'],
    [3,'Ki-Fueled Attack','Spending ki during your action can unlock one bonus strike with an unarmed attack or monk weapon.'],
    [4,'Quickened Healing','Spend 2 ki as an action to recover hit points.'],[5,'Focused Aim','On a miss, spend 1 to 3 ki. Each point adds 2 to the attack roll.']],
  Paladin:[spells('Paladin',2),styles(2),[3,...harness.slice(1)],versatility],
  Ranger:[[1,'Deft Explorer','Canny gives one trained skill expertise and adds two languages. Roving unlocks at 6 and Tireless at 10.','Natural Explorer'],
    [1,'Favored Foe','On a hit, mark the target for up to a minute while concentrating. Apply the extra die on your first damaging hit on each of your turns.','Favored Enemy'],
    spells('Ranger',2),styles(2),[2,'Spellcasting Focus','Use a druidic focus for ranger spells.'],
    [3,'Primal Awareness','Learn a nature spell at levels 3, 5, 9, 13 and 17. Each has one free casting per long rest.','Primeval Awareness'],
    versatility,[10,'Nature’s Veil','Vanish as a bonus action. Your invisibility ends when your next turn begins.','Hide in Plain Sight']],
  Rogue:[[3,'Steady Aim','Before moving, spend your bonus action for advantage on your next attack this turn. Your speed becomes zero until the turn ends.']],
  Sorcerer:[spells('Sorcerer'),[3,'Metamagic Options','Seeking Spell and Transmuted Spell become available.'],
    [4,'Sorcerous Versatility','At a sorcerer ability score improvement, switch a cantrip or a Metamagic choice.'],
    [5,'Magical Guidance','Spend a sorcery point to reroll a failed ability check. Use the new roll.']],
  Warlock:[spells('Warlock'),[2,'Eldritch Invocation Options','Adds invocations filtered by your pact and warlock level.'],
    [3,'Pact Boon Option','Unlock the Pact of the Talisman as a pact boon.'],
    [4,'Eldritch Versatility','At a warlock ability score improvement, exchange a cantrip, your boon, or one arcanum of a matching level.']],
  Wizard:[spells('Wizard'),[3,'Cantrip Formulas','After a long rest, trade one wizard cantrip for another from your spellbook’s formulas.']]
};
export const classOptions=(b,c)=>b?.settings?.optionalFeatures&&classic(c)?options[c.name].filter(([l])=>l<=c.level):[];
export function opted(b,c,name){
  if(typeof c==='string')c=b?.classes?.find(v=>v.name===c);
  return !!c&&!!b?.picks?.[c.name+'.optional']?.includes(name)&&classOptions(b,c).some(([,n])=>name===n);
}
export function withOptions(b,c,base,all=false){
  if(!b?.settings?.optionalFeatures||!classic(c))return base;
  const rows=classOptions(b,c).filter(([,n])=>opted(b,c,n));
  const replaces=rows.flatMap(row=>row.slice(3));
  if(opted(b,c,'Deft Explorer')){
    if(all||c.level>=6)rows.push([6,'Roving','Increase walking speed by 5 feet and gain equal climbing and swimming speeds.']);
    if(all||c.level>=10)rows.push([10,'Tireless','Gain temporary hit points. A short rest also removes one level of exhaustion.']);
  }
  return [...base.filter(f=>!replaces.includes(f.name)),
    ...rows.map(([level,name,description])=>({name,level,description,optional:true}))].sort((a,v)=>a.level-v.level);
}
const expanded={
  Bard:'Command|Color Spray|Aid|Enlarge/Reduce|Mirror Image|Mass Healing Word|Slow|Phantasmal Killer|Rary’s Telepathic Bond|Telepathic Bond|Heroes’ Feast|Dream of the Blue Veil|Prismatic Spray|Antipathy/Sympathy|Prismatic Wall',
  Cleric:'Aura of Vitality|Spirit Shroud|Aura of Life|Aura of Purity|Summon Celestial|Sunbeam|Sunburst|Power Word Heal',
  Druid:'Protection from Evil and Good|Augury|Continual Flame|Enlarge/Reduce|Summon Beast|Aura of Vitality|Elemental Weapon|Revivify|Summon Fey|Divination|Fire Shield|Summon Elemental|Cone of Cold|Flesh to Stone|Symbol|Incendiary Cloud',
  Paladin:'Gentle Repose|Prayer of Healing|Warding Bond|Spirit Shroud|Summon Celestial',
  Ranger:'Entangle|Searing Smite|Aid|Enhance Ability|Gust of Wind|Magic Weapon|Summon Beast|Elemental Weapon|Meld into Stone|Revivify|Summon Fey|Dominate Beast|Summon Elemental|Greater Restoration',
  Sorcerer:'Booming Blade|Green-Flame Blade|Lightning Lure|Mind Sliver|Sword Burst|Grease|Tasha’s Caustic Brew|Flame Blade|Flaming Sphere|Magic Weapon|Tasha’s Mind Whip|Intellect Fortress|Vampiric Touch|Fire Shield|Bigby’s Hand|Arcane Hand|Dream of the Blue Veil|Flesh to Stone|Otiluke’s Freezing Sphere|Freezing Sphere|Tasha’s Otherworldly Guise|Blade of Disaster|Demiplane',
  Warlock:'Booming Blade|Green-Flame Blade|Lightning Lure|Mind Sliver|Sword Burst|Intellect Fortress|Spirit Shroud|Summon Fey|Summon Shadowspawn|Summon Undead|Summon Aberration|Mislead|Planar Binding|Teleportation Circle|Summon Fiend|Tasha’s Otherworldly Guise|Dream of the Blue Veil|Blade of Disaster|Gate|Weird',
  Wizard:'Booming Blade|Green-Flame Blade|Lightning Lure|Mind Sliver|Sword Burst|Tasha’s Caustic Brew|Augury|Enhance Ability|Tasha’s Mind Whip|Intellect Fortress|Speak with Dead|Spirit Shroud|Summon Fey|Summon Shadowspawn|Summon Undead|Divination|Summon Aberration|Summon Construct|Summon Elemental|Summon Fiend|Tasha’s Otherworldly Guise|Dream of the Blue Veil|Blade of Disaster'
};
for(const [n,list] of Object.entries(expanded))expanded[n]=new Set(list.split('|'));
export const optionalSpell=(b,c,name)=>!!expanded[c.name]?.has(name)&&opted(b,c,'Additional '+c.name+' Spells');
export function extraStyles(b,c){
  if(!opted(b,c,'Fighting Style Options'))return [];
  return ['Blind Fighting',...({Fighter:['Interception','Superior Technique','Thrown Weapon Fighting','Unarmed Fighting'],
    Paladin:['Blessed Warrior','Interception'],Ranger:['Druidic Warrior','Thrown Weapon Fighting']}[c.name]||[])];
}
const addedInvocations=[
  ['Bond of the Talisman',12,'Talisman'],['Eldritch Mind',2],['Far Scribe',5,'Tome'],['Gift of the Protectors',9,'Tome'],
  ['Investment of the Chain Master',2,'Chain'],['Protection of the Talisman',7,'Talisman'],['Rebuke of the Talisman',2,'Talisman'],
  ['Undying Servitude',5]
];
export function invocationChoices(b,c){
  const boon=b.picks['Warlock.boon']?.[0];
  const base=earlierInvocations(c,boon);
  if(!opted(b,c,'Eldritch Invocation Options'))return base;
  return [...base,...addedInvocations.filter(([,l,p])=>l<=c.level&&(!p||boon==='Pact of the '+p)).map(row=>row[0])];
}
export function optionalFields(b,c,more,skills,weapons,maneuvers){
  const rows=classOptions(b,c);
  if(rows.length)more('Optional class features','optional','Use these features',rows.map(([,n])=>n),rows.length,false,true);
  if(opted(b,c,'Deft Explorer')){
    more('Deft Explorer','canny','Canny · Expertise',skills);
    more('Deft Explorer','extraLanguages','Canny · Languages',languages,2,true);
  }
  if(opted(b,c,'Primal Knowledge'))more('Primal Knowledge','primal','Additional skills',core.Barbarian.skills.filter(k=>!c.skills.includes(k)),1+Number(c.level>=10));
  if(opted(b,c,'Dedicated Weapon'))more('Dedicated Weapon','dedicated','Designated weapon',weapons(),1,false,true);
  if(opted(b,c,'Fighting Style Options')){
    const picks=['style','extraStyle'].map(k=>b.picks[c.name+'.'+k]?.[0]);
    if(picks.includes('Superior Technique'))more('Fighting Style','technique','Maneuver',maneuvers);
  }
}
export function optionalGrants(b,c,stat,grant){
  if(opted(b,c,'Primal Awareness'))grant('Primal Awareness',stat,
    ['Speak with Animals','Beast Sense','Speak with Plants','Locate Creature','Commune with Nature'].slice(0,Math.ceil(c.level/4)),true);
  if(opted(b,c,'Wild Companion'))grant('Wild Companion',stat,['Find Familiar']);
  const style=b.picks[c.name+'.style']?.[0];
  if(opted(b,c,'Fighting Style Options')&&['Druidic Warrior','Blessed Warrior'].includes(style))grant(style,stat,b.picks[c.name+'.cantrips']);
  if(opted(b,c,'Eldritch Invocation Options')&&b.picks['Warlock.invocations']?.includes('Undying Servitude'))grant('Undying Servitude',stat,['Animate Dead'],true);
}
export function optionalPower(c,name,r){
  const l=c.level,pb=r.pb;
  const uses=(max=pb)=>({max,recovery:'long'});
  switch (name){
    case 'Favored Foe':return {...uses(),damage:'1d'+(l>=14?8:l>=6?6:4),damageType:'Extra damage'};
    case 'Tireless':return {...uses(),activation:'action',damage:'1d8'+(r.mods[4]>0?'+':'')+(r.mods[4]||''),damageType:'Temporary HP'};
    case 'Nature’s Veil':return {...uses(),activation:'bonus'};
    case 'Blessed Strikes':return {damage:'1d8',damageType:'Radiant'};
    case 'Quickened Healing':return {activation:'action',damage:'1d'+classicStep(c,'martial')+'+'+pb,damageType:'Healing'};
    case 'Wild Companion':return {activation:'action',note:'Lasts '+Math.floor(l/2)+' hours.'};
    case 'Harness Divine Power':return {activation:'bonus',...uses(1+(c.name==='Cleric'?Number(l>=6)+Number(l>=18):Number(l>=7)+Number(l>=15))),
      note:'Restore a level '+Math.ceil(pb/2)+' slot or lower.'};
    case 'Steady Aim':case 'Ki-Fueled Attack':return {activation:'bonus'};
    default:return {};
  }
}
