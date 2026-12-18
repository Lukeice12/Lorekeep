// Character options adapted from SRD 5.2.1, pp. 20-102. See attribution.mjs.
import {checks} from '../sheet-details.mjs';
import {gear} from './gear.mjs';
import {subclasses} from './progression.mjs';
import {revisedOrigins} from './revised-feats.mjs';
import {revisedBackgrounds} from './revised-backgrounds.mjs';
import {moreBackgrounds} from './origins.mjs';
import {ancestryTraits} from './ancestries.mjs';
import {styleRules,boonRules} from './feats.mjs';
export const stats=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
export const skills=Object.keys(checks.skills);
export const letters=['STR','DEX','CON','INT','WIS','CHA'];
export const label=name=>String(name||'').replace(/(^| )\w/g,x=>x.toUpperCase()).replace(' Of ',' of ');
import {alchemistSpells} from './specialists.mjs';
export const classList={
  Artificer:[8,'23','3',2,'arcana,history,investigation,medicine,nature,perception,sleight of hand','LMS','simple',3,150,[
    [16,'*Studded Leather Armor','*Dagger','Thieves’ Tools','Tinker’s Tools','Dungeoneer’s Pack']]],
  Barbarian:[12,'02','0',2,'animal handling,athletics,intimidation,nature,perception,survival','LMS','martial',null,75,[
    [15,'*Greataxe','4 Handaxe','Explorer’s Pack']]],
  Bard:[8,'15','5',3,'','L','simple',5,90,[
    [19,'*Leather Armor','*2 Dagger','Instrument','Entertainer’s Pack']]],
  'Blood Hunter':[10,'13','03|13',3,'acrobatics,arcana,athletics,history,insight,investigation,religion,survival','LMS','martial',null,0,[
    [0,'*Longsword','Light Crossbow','20 Bolts','*Studded Leather Armor','Explorer’s Pack','Alchemist’s Supplies'],
    [0,'*Rapier','Light Crossbow','20 Bolts','*Scale Mail','Explorer’s Pack','Alchemist’s Supplies'],
    [0,'*2 Handaxe','Light Crossbow','20 Bolts','*Scale Mail','Explorer’s Pack','Alchemist’s Supplies']]],
  Cleric:[8,'45','4',2,'history,insight,medicine,persuasion,religion','LMS','simple',4,110,[
    [7,'*Chain Shirt','*Shield','*Mace','Amulet','Priest’s Pack']]],
  Druid:[8,'34','4',2,'animal handling,arcana,insight,medicine,nature,perception,religion,survival','LS','simple',4,50,[
    [9,'*Leather Armor','*Shield','*Sickle','Quarterstaff','Explorer’s Pack','Herbalism Kit']]],
  Fighter:[10,'02','0|1',2,'acrobatics,animal handling,athletics,history,insight,intimidation,persuasion,perception,survival','LMHS','martial',null,155,[
    [4,'*Chain Mail','*Greatsword','Flail','8 Javelin','Dungeoneer’s Pack'],
    [11,'*Studded Leather Armor','*Scimitar','*Shortsword','Longbow','20 Arrows','Quiver','Dungeoneer’s Pack']]],
  Monk:[8,'01','14',2,'acrobatics,athletics,history,insight,religion,stealth','','light',null,50,[
    [11,'*Spear','5 Dagger','Monk Tool','Explorer’s Pack']]],
  Paladin:[10,'45','05',2,'athletics,insight,intimidation,medicine,persuasion,religion','LMHS','martial',5,150,[
    [9,'*Chain Mail','*Shield','*Longsword','6 Javelin','Amulet','Priest’s Pack']]],
  Ranger:[10,'01','14',3,'animal handling,athletics,insight,investigation,nature,perception,stealth,survival','LMS','martial',4,150,[
    [7,'*Studded Leather Armor','*Scimitar','*Shortsword','Longbow','20 Arrows','Quiver','Sprig of mistletoe','Explorer’s Pack']]],
  Rogue:[8,'13','1',4,'acrobatics,athletics,deception,insight,intimidation,investigation,perception,persuasion,sleight of hand,stealth','L','finesse',null,100,[
    [8,'*Leather Armor','2 Dagger','*Shortsword','Shortbow','20 Arrows','Quiver','Thieves’ Tools','Burglar’s Pack']]],
  Sorcerer:[6,'25','5',2,'arcana,deception,insight,intimidation,persuasion,religion','','simple',5,50,[
    [28,'*Spear','2 Dagger','Crystal','Dungeoneer’s Pack']]],
  Warlock:[8,'45','5',2,'arcana,deception,history,intimidation,investigation,nature,religion','L','simple',5,100,[
    [15,'*Leather Armor','*Sickle','2 Dagger','Orb','Book','Scholar’s Pack']]],
  Wizard:[6,'34','3',2,'arcana,history,insight,investigation,medicine,nature,religion','','simple',3,55,[
    [5,'2 Dagger','*Quarterstaff','Robe','Spellbook','Scholar’s Pack']]],
};
export const classes=Object.keys(classList);
export const core=Object.fromEntries(classes.map(name=>{
  const [die,save,requirements,count,list,armor,weapon,stat,gold,packs]=classList[name];
  return [name,{name,die,saves:[...save].map(Number),requirements,count,skills:list?list.split(','):skills,
    armor,weapon,stat,gold,packs,subclass:subclasses[name][0]}];
}));
export const backgrounds={
  Acolyte:{stats:[3,4,5],skills:['insight','religion'],feat:'Magic Initiate',school:'Cleric',tool:'Calligrapher’s Supplies',
    packs:[[8,'Calligrapher’s Supplies','Book','Amulet','10 Parchment','Robe']]},
  Criminal:{stats:[1,2,3],skills:['sleight of hand','stealth'],feat:'Alert',tool:'Thieves’ Tools',
    packs:[[16,'2 Dagger','Thieves’ Tools','Crowbar','2 Pouch','Traveler’s Clothes']]},
  Sage:{stats:[2,3,4],skills:['arcana','history'],feat:'Magic Initiate',school:'Wizard',tool:'Calligrapher’s Supplies',
    packs:[[8,'Quarterstaff','Calligrapher’s Supplies','Book','8 Parchment','Robe']]},
  Soldier:{stats:[0,1,2],skills:['athletics','intimidation'],feat:'Savage Attacker',tool:'Gaming Set',
    packs:[[14,'Spear','Shortbow','20 Arrows','Gaming Set','Healer’s Kit','Quiver','Traveler’s Clothes']]},
  ...moreBackgrounds,
  ...revisedBackgrounds,
};
export const originFeats=['Alert','Crafter','Healer','Lucky','Magic Initiate','Musician','Savage Attacker','Skilled','Tavern Brawler','Tough',...revisedOrigins];
export const styles=Object.keys(styleRules);
export const boons=Object.keys(boonRules);
export const standardLanguages=['Common Sign Language','Draconic','Dwarvish','Elvish','Giant','Gnomish','Goblin','Halfling','Orc'];
export const languages=[...standardLanguages,'Abyssal','Celestial','Deep Speech','Druidic','Infernal','Primordial','Sylvan','Thieves’ Cant','Undercommon'];
export const tools=gear.filter(g=>g.group==='Tools').map(g=>g.name);
export const artisanTools=tools.filter(name=>!/Kit$|Navigator|Thieves/.test(name));
export const games=gear.filter(g=>g.group==='Gaming').map(g=>g.name);
export const instruments=gear.filter(g=>g.group==='Instrument').map(g=>g.name);
export const metamagic=['Careful','Distant','Empowered','Extended','Heightened','Quickened','Seeking','Subtle','Transmuted','Twinned'].map(n=>n+' Spell');
export const invocations={
  'Armor of Shadows':[1],'Eldritch Mind':[1],'Pact of the Blade':[1],'Pact of the Chain':[1],'Pact of the Tome':[1],
  'Agonizing Blast':[2,'damage'],'Devil’s Sight':[2],'Eldritch Spear':[2,'damage'],'Fiendish Vigor':[2],
  'Lessons of the First Ones':[2],'Mask of Many Faces':[2],'Misty Visions':[2],'Otherworldly Leap':[2],'Repelling Blast':[2,'attack'],
  'Ascendant Step':[5],'Eldritch Smite':[5,'Pact of the Blade'],'Gaze of Two Minds':[5],'Gift of the Depths':[5],
  'Investment of the Chain Master':[5,'Pact of the Chain'],'Master of Myriad Forms':[5],'One with Shadows':[5],
  'Thirsting Blade':[5,'Pact of the Blade'],'Whispers of the Grave':[7],
  'Gift of the Protectors':[9,'Pact of the Tome'],'Lifedrinker':[9,'Pact of the Blade'],
  'Visions of Distant Realms':[9],'Devouring Blade':[12,'Thirsting Blade'],'Witch Sight':[15],
};
export const draconic={Black:'Acid',Blue:'Lightning',Brass:'Fire',Bronze:'Lightning',Copper:'Acid',Gold:'Fire',Green:'Poison',Red:'Fire',Silver:'Cold',White:'Cold'};
export const giants=['Cloud’s Jaunt (Cloud Giant)','Fire’s Burn (Fire Giant)','Frost’s Chill (Frost Giant)','Hill’s Tumble (Hill Giant)','Stone’s Endurance (Stone Giant)','Storm’s Thunder (Storm Giant)'];
export const species={
  Dragonborn:['Draconic Ancestry','Breath Weapon','Damage Resistance','Darkvision','Draconic Flight'],
  Dwarf:['Darkvision','Dwarven Resilience','Dwarven Toughness','Stonecunning'],
  Elf:['Darkvision','Elven Lineage','Fey Ancestry','Keen Senses','Trance'],
  Gnome:['Darkvision','Gnomish Cunning','Gnomish Lineage'],
  Goliath:['Giant Ancestry','Large Form','Powerful Build'],
  Halfling:['Brave','Halfling Nimbleness','Luck','Naturally Stealthy'],
  Human:['Resourceful','Skillful','Versatile'],
  Orc:['Adrenaline Rush','Darkvision','Relentless Endurance'],
  Tiefling:['Darkvision','Fiendish Legacy','Otherworldly Presence'],
  ...ancestryTraits,
};
export const lineages={
  Drow:['Dancing Lights','Faerie Fire','Darkness'],
  'High Elf':['Prestidigitation','Detect Magic','Misty Step'],
  'Wood Elf':['Druidcraft','Longstrider','Pass without Trace'],
  Abyssal:['Poison Spray','Ray of Sickness','Hold Person'],
  Chthonic:['Chill Touch','False Life','Ray of Enfeeblement'],
  Infernal:['Fire Bolt','Hellish Rebuke','Darkness'],
};
export const grantLists={
  Artificer:alchemistSpells,
  Cleric:{3:['Aid','Bless','Cure Wounds','Lesser Restoration'],5:['Mass Healing Word','Revivify'],7:['Aura of Life','Death Ward'],9:['Greater Restoration','Mass Cure Wounds']},
  Paladin:{3:['Protection from Evil and Good','Shield of Faith'],5:['Aid','Zone of Truth'],9:['Beacon of Hope','Dispel Magic'],13:['Freedom of Movement','Guardian of Faith'],17:['Commune','Flame Strike']},
  Sorcerer:{3:['Alter Self','Chromatic Orb','Command','Dragon’s Breath'],5:['Fear','Fly'],7:['Arcane Eye','Charm Monster'],9:['Legend Lore','Summon Dragon']},
  Warlock:{3:['Burning Hands','Command','Scorching Ray','Suggestion'],5:['Fireball','Stinking Cloud'],7:['Fire Shield','Wall of Fire'],9:['Geas','Insect Plague']},
  Arid:{3:['Blur','Burning Hands','Fire Bolt'],5:['Fireball'],7:['Blight'],9:['Wall of Stone']},
  Polar:{3:['Fog Cloud','Hold Person','Ray of Frost'],5:['Sleet Storm'],7:['Ice Storm'],9:['Cone of Cold']},
  Temperate:{3:['Misty Step','Shocking Grasp','Sleep'],5:['Lightning Bolt'],7:['Freedom of Movement'],9:['Tree Stride']},
  Tropical:{3:['Acid Splash','Ray of Sickness','Web'],5:['Stinking Cloud'],7:['Polymorph'],9:['Insect Plague']},
};
export const xpLevels=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
export const xpLevel=xp=>xpLevels.filter(n=>xp>=n).length;
export const pointCost=[0,1,2,3,4,5,7,9];
export const standardArray=[15,14,13,12,10,8];
export const suggested={
  Barbarian:[15,13,14,10,12,8],Bard:[8,14,12,13,10,15],Cleric:[14,8,13,10,15,12],
  Druid:[8,12,14,13,15,10],Fighter:[15,14,13,8,10,12],Monk:[12,15,13,10,14,8],
  Paladin:[15,10,13,8,12,14],Ranger:[12,15,13,8,14,10],Rogue:[12,15,13,14,10,8],
  Artificer:[8,14,13,15,12,10],'Blood Hunter':[12,15,14,13,10,8],
  Sorcerer:[10,13,14,8,12,15],Warlock:[8,14,13,12,10,15],Wizard:[8,12,13,15,14,10],
};
