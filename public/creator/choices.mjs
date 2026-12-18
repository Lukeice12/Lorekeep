import {formChoices,shapeRule} from '../companion-rules.mjs';
import {restoreSchedule,olderNames,originalSelections,translatePath,pathAwards} from './original-paths.mjs';
import {earlierFeatFields,olderFeats} from './older-feats.mjs';
import {withOptions,optionalFields,optionalSpell,invocationChoices,opted} from './optional-classes.mjs';
import {customizeHeritage} from './custom-origin.mjs';
import {olderArtificer,artisanPaths,infusionsAt,armorInfusion,earlierArmorModels,artisanTools as toolsForSpecialist} from './earlier-artificer.mjs';
import {classic,subclassAt,basePath,legacyFeatures,classicStep,legacyLimits,fiendOptions,classicSpellIndex,
  classicWeapon,modernLevel} from './classic.mjs';
import {earlierOrigin,heritageFor} from './heritage.mjs';
import {earlierFields} from './classic-choices.mjs';
import {rawScores,statMod} from './score-model.mjs';
import {gearBenefits,gearScore} from './gear-effects.mjs';
import {core,stats,skills,tools,games,instruments,styles,originFeats,boons,metamagic,invocations,backgrounds,species,draconic,giants,lineages,languages} from './catalog.mjs';
import {classFeatures,subclasses,progress,slotTable} from './progression.mjs';
import {gear} from './gear.mjs';
import {spells,spellIndex} from './spells.mjs';
import {artisanTools,standardLanguages} from './catalog.mjs';
import {ancestryFor} from './ancestries.mjs';
import {generalRules,additionalFeatRules,ruleForFeat,featEnergy,bonusKey,initiates,fixedSchool,baseFeat} from './feats.mjs';
import {revisedFeat} from './revised-feats.mjs';
import {revisedFields,revisedFeatSkills,markStat} from './revised-benefits.mjs';
import {featFieldsFor} from './feat-benefits.mjs';
import {revisedChoices,revisedSkills,songWeapon} from './revised-choices.mjs';
import {extraSubclasses} from './subclasses.mjs';
import {expandedMagic,genieSpells,divineAffinity,arcaneShots,runeOptions,totems,lunarSpells} from './legacy-paths.mjs';
import {bloodCurses,formulaeAt,plansAt,patronSecrets,profaneSpells,hemocraftStat,featTiers,specialistTools} from './specialists.mjs';
import {knownRites,riteTargets,ritesAt,doseCount,hunterStyles} from './critical.mjs';
const maneuvers=['Ambush','Bait and Switch','Commander’s Strike','Commanding Presence','Disarming Attack','Distracting Strike',
  'Evasive Footwork','Feinting Attack','Goading Attack','Lunging Attack','Maneuvering Attack','Menacing Attack','Parry',
  'Precision Attack','Pushing Attack','Rally','Riposte','Sweeping Attack','Tactical Assessment','Trip Attack'];
const trickShots=['Bullying Shot','Dazing Shot','Deadeye Shot','Disarming Shot','Forceful Shot','Piercing Shot','Violent Shot','Winging Shot'];

export const pick=(b,key)=>b.picks[key]?.[0]||'';
export const many=(b,key)=>b.picks[key]||[];
export const levelOf=(b,name)=>b.classes.find(c=>c.name===name)?.level||0;
export const totalLevel=b=>b.classes.reduce((n,c)=>n+c.level,0);
export const baseClass=(name,level=1)=>({name,level,subclass:'',skills:[],expertise:[],masteries:[],cantrips:[],spells:[],book:[]});
// The existing SRD effects are specific to their own subclass. A different
// recognized path must not, for example, gain the Champion’s second style.
export const activeSubclass=c=>c.level>=subclassAt(c)&&c.subclass===(basePath(c)||core[c.name]?.subclass);
export const subclassesFor=(name,c)=>olderArtificer(c)?Object.keys(artisanPaths):olderNames(c,[...new Set([basePath(c)||core[name]?.subclass,...Object.keys(extraSubclasses[name]||{})].filter(Boolean))]);
export const pathFor=c=>olderArtificer(c)?Object.hasOwn(artisanPaths,c.subclass)?artisanPaths[c.subclass]:undefined:restoreSchedule(c,c&&Object.hasOwn(extraSubclasses[c.name]||{},c.subclass)?extraSubclasses[c.name][c.subclass]:undefined);
export const knownSubclass=c=>c.level>=subclassAt(c)&&(activeSubclass(c)||!!pathFor(c));
export const follows=(c,name)=>c?.level>=subclassAt(c)&&(c.subclass===name||classic(c)&&translatePath(c.subclass,true)===name)&&knownSubclass(c);
export const pathLevel=(b,name)=>b.classes.find(c=>follows(c,name))?.level||0;
export const savantSchool=c=>!classic(c)&&c.name==='Wizard'&&knownSubclass(c)?activeSubclass(c)?'Evocation':pathFor(c)?.school||'':'';
export const thirdCaster=c=>c.level>=3&&!!pathFor(c)?.third;
const profane=c=>follows(c,'Order of the Profane Soul')&&c.name==='Blood Hunter';
export const castingStat=(c,b)=>!c||classicHalf(c)&&c.level<2?null:thirdCaster(c)?(c.name==='Monk'?4:3):profane(c)?hemocraftStat(b):core[c.name]?.stat;
const classicHalf=c=>classic(c)&&['Paladin','Ranger'].includes(c.name);
export const casterLevel=c=>classicHalf(c)&&c.level<2?0:thirdCaster(c)?Math.ceil(c.level/3):core[c.name]?.stat==null||c.name==='Warlock'?0:
  ['Ranger','Paladin','Artificer'].includes(c.name)?Math.ceil(c.level/2):c.level;
export const step=(c,column)=>classic(c)?classicStep(c,column):progress[c.name]?.[column]?.[c.level-1]||0;
// Profane Soul and Warlock share a single short-rest pool. Other casters
// still use the standard slot table. Spells known stay with their class.
export function pactFor(b) {
  const lock=levelOf(b,'Warlock'),hunter=b.classes.find(profane)?.level||0;
  if (lock) {
    const shared={...b.classes.find(c=>c.name==='Warlock'),level:lock+Math.floor(hunter/3)};
    return {level:step(shared,'pactLevel'),max:step(shared,'pactCount'),cantrips:step(shared,'cantrips')};
  }
  if (hunter) return {level:1+featTiers(hunter,7,13,19),max:hunter>=6?2:1,cantrips:hunter>=10?3:2};
}
export function slotsFor(b) {
  const casters=b.classes.filter(c=>casterLevel(c)>0);
  return slotTable[casters.reduce((n,c)=>n+(casters.length>1&&thirdCaster(c)?Math.floor(c.level/3):
    casters.length>1&&classicHalf(c)?Math.floor(c.level/2):casterLevel(c)),0)]||[];
}
const thirdPrepared=[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13];
export function magicLimits(b,c) {
  const max=step(c,'pactLevel')||slotTable[casterLevel(c)]?.length||0;
  if (thirdCaster(c)) return {max,prepared:thirdPrepared[c.level-1],cantrips:c.level>=10?3:2,book:0,stat:castingStat(c,b)};
  if (classic(c)) {
    const stat=castingStat(c,b);
    const mod=stat==null?0:statMod(gearScore(gearBenefits(b.items),rawScores(b,featsOf(b))[stat].total,stat));
    const limits=legacyLimits(c,max,stat,mod);
    if (c.name==='Warlock'&&b.classes.some(profane))
      limits.cantrips=Math.max(0,(pactFor(b)?.cantrips||0)-b.classes.find(profane).cantrips.length);
    return limits;
  }
  let cantrips=step(c,'cantrips');
  if (profane(c)||c.name==='Warlock') {
    const other=b.classes.find(x=>x.name!==c.name&&(x.name==='Warlock'||profane(x)));
    cantrips=Math.max(0,(pactFor(b)?.cantrips||0)-(other?.cantrips.length||0));
    if (profane(c)) return {max:1+featTiers(c.level,7,13,19),prepared:profaneSpells[c.level-1],cantrips,book:0,stat:hemocraftStat(b)};
  }
  if (c.name==='Cleric'&&pick(b,'Cleric.order')==='Thaumaturge'||c.name==='Druid'&&pick(b,'Druid.order')==='Magician') cantrips++;
  return {max,prepared:step(c,'prepared'),cantrips,
    book:c.name==='Wizard'?6+2*(c.level-1):0,stat:castingStat(c,b)};
}
// A learned Evocation spell can fill only one free award. Count the most
// restrictive awards first, including on an imported or copied spellbook.
export function savantProgress(c) {
  const earned=[],open=[];
  const school=savantSchool(c);
  if (school) {
    const known=c.book.map(name=>spellIndex.get(name)).filter(s=>s?.level&&s.school===school&&s.classes.includes('Wizard'))
      .sort((a,b)=>a.level-b.level);
    const max=slotTable[c.level].length;
    for (let i=1;i<=max;i++) {
      const cap=Math.max(2,i);
      if (known[0]?.level<=cap) earned.push(known.shift().name);
      else open.push(cap);
    }
  }
  return {earned,open};
}
const chronurgy=new Set(['Gift of Alacrity','Temporal Shunt','Reality Break','Time Ravage']);
const graviturgy=new Set(['Magnify Gravity','Immovable Object','Gravity Sinkhole','Gravity Fissure','Dark Star','Ravenous Void']);
const dunamancy=s=>s.source==='Explorer’s Guide to Wildemount';
export function magicalList(c,s,b,expanded=expandedMagic(c,b)) {
  if (classic(c)&&optionalSpell(b,c,s.name))return true;
  if (classic(c)&&c.name==='Warlock'&&fiendOptions(c).includes(s.name)) return true;
  if (dunamancy(s)) return c.name==='Wizard'&&(follows(c,'Chronurgy Magic')&&!graviturgy.has(s.name)||
    follows(c,'Graviturgy Magic')&&!chronurgy.has(s.name));
  if (b&&backgrounds[b.background]?.spells?.includes(s.name)) return true;
  if (s.classes.includes('Cleric')&&follows(c,'Divine Soul')) return true;
  if (c.name==='Warlock'&&s.level<=5&&expanded.includes(s.name)) return true;
  if (profane(c)) return s.classes.includes('Warlock');
  if (c.name==='Artificer'&&!classic(c)&&s.name==='Mending') return false;
  if (thirdCaster(c)) return s.classes.includes(c.name==='Monk'?'Sorcerer':'Wizard')&&!(c.name==='Rogue'&&s.name==='Mage Hand');
  return s.classes.includes(c.name)||!classic(c)&&c.name==='Bard'&&c.level>=10&&s.classes.some(k=>['Cleric','Druid','Wizard'].includes(k));
}
const classicList=[...classicSpellIndex.values(),...spells.filter(s=>s.source&&!classicSpellIndex.has(s.name)&&
  !/2024|Forge of the Artificer|Heroes of Faerûn|Arcana Unleashed|D&D Beyond Drops/.test(s.source))];
export const spellsFor=c=>classic(c)?classicList:spells;
// Class features can be the source of a grant even when its label is
// neither the class nor its subclass. An origin or another class's spell
// remains a valid choice for this class, with its own casting ability.
const spellFeatures={
  Paladin:['Paladin’s Smite','Faithful Steed'],Ranger:['Favored Enemy','Primal Awareness'],
  Druid:['Druidic'],Bard:['Words of Creation','Magical Discoveries','Additional Magical Secrets','Magical Secrets'],
  Cleric:['Greater Divine Intervention'],Wizard:['Signature Spells']
};
export const classSpellGrant=(c,g)=>!!g&&(g.source===c.name||g.source===c.subclass||
  !!spellFeatures[c.name]?.includes(g.source)||c.name==='Wizard'&&!classic(c)&&g.source==='Spell Mastery');
export function availableSpells(b,c) {
  const {max,cantrips}=magicLimits(b,c);
  if (!max&&!cantrips) return [];
  const expanded=expandedMagic(c,b);
  const additions=new Set(revisedEntries(b).flatMap(({rule})=>rule.expanded||[]));
  // Avoid spending a learned spell or cantrip on a subclass award. Keep
  // explicit selections on existing sheets visible until the player edits them.
  const awarded=classic(c)?new Set(pathAwards(c,b,pathFor(c)).map(a=>a.name)):null;
  return spellsFor(c).filter(s=>s.level<=max&&(!awarded?.has(s.name)||c.cantrips.includes(s.name)||c.spells.includes(s.name))&&
    (additions.has(s.name)||magicalList(c,s,b,expanded)));
}
export function featuresOf(c,all=false,b) {
  if (classic(c)) return withOptions(b,c,legacyFeatures(c,all,pathFor(c)),all);
  const result=[];
  for (const [i,names] of (classFeatures[c.name]||[]).entries()) {
    const level=i+1;
    if (!all&&level>c.level) break;
    for (const name of names) if (name!=='Subclass feature') result.push({name,level});
    const [sub,base]=subclasses[c.name],table=sub===c.subclass?base:pathFor(c)?.levels;
    if (table) for (const name of table[level]||[]) result.push({name,level,sub:true});
    else if (names.includes('Subclass feature')) result.push({name:'Subclass feature',level,sub:true});
  }
  return result;
}
export function skillLimit(b,c) {
  if (c===b.classes[0]) return core[c.name]?.count||0;
  return !olderArtificer(c)&&['Artificer','Bard','Ranger','Rogue'].includes(c.name)?1:0;
}
export function expertiseLimit(c) {
  const levels=classic(c)?({Bard:[3,10],Rogue:[1,6]}[c.name]||[]):{Bard:[2,9],Rogue:[1,6],Ranger:[2,9],Wizard:[2]}[c.name]||[];
  return levels.reduce((n,level)=>n+(c.level>=level?(level===2&&['Ranger','Wizard'].includes(c.name)?1:2):0),0);
}
export const masteryLimit=c=>classic(c)?0:step(c,'masteries')||(['Paladin','Ranger','Rogue'].includes(c.name)?2:0);
import {brewBonuses} from './brew-rules.mjs';
const brewTrained=(b,item)=>b.brews?.length&&brewBonuses(b).weapon?.some(n=>n===item.name||
  n==='Martial weapons'&&item.group.startsWith('Martial')||n==='Simple weapons'&&item.group.startsWith('Simple'));
export const trainedWeapon=(b,item)=>!item?.die||brewTrained(b,item)||customizeHeritage(b).weapons.includes(item.name)||pathLevel(b,'College of Valor')>0||b.classes.some((c,i)=>{
  if (i&&['Barbarian','Fighter','Ranger','Paladin','Blood Hunter'].includes(c.name)) return true;
  if (classic(c)&&follows(c,'War Domain'))return true;
  if (['Blood Domain','Death Domain','Tempest Domain','Twilight Domain','The Hexblade'].some(n=>follows(c,n))) return true;
  if (follows(c,'College of Swords')&&item.name==='Scimitar'||follows(c,'Bladesinging')&&item.name===pick(b,'Wizard.blade')||
      follows(c,'Way of the Kensei')&&many(b,'Monk.kensei').includes(item.name)) return true;
  if (follows(c,'Bladesinger')&&songWeapon(item)) return true;
  if (follows(c,'Battle Smith')||!classic(c)&&follows(c,'Artillerist')&&item.group==='Martial Ranged') return true;
  if (classic(c)) return classicWeapon(c,item,!i);
  if (item.group.startsWith('Simple')) return true;
  const type=core[c.name]?.weapon;
  return type==='martial'||type==='light'&&item.traits.includes('Light')||type==='finesse'&&/Light|Finesse/.test(item.traits)||
   c.name==='Cleric'&&pick(b,'Cleric.order')==='Protector'||c.name==='Druid'&&pick(b,'Druid.order')==='Warden';
})||['Pistol','Musket'].includes(item.name)&&backgrounds[b.background]?.firearm||
  featsOf(b).some(f=>f.name==='Martial Weapon Training'||f.name==='Weapon Master (2014)'&&many(b,f.key+'.weapons').includes(item.name)||['Firearm Specialist','Gunner'].includes(f.name)&&['Pistol','Musket'].includes(item.name));
export const masteryOptions=b=>gear.filter(g=>g.mastery&&trainedWeapon(b,g)).map(g=>g.name);
const spellNames=filter=>spells.filter(s=>!dunamancy(s)&&!s.classes.includes('Dimir Operative')&&filter(s)).map(s=>s.name);
const magicStats=stats.slice(3);
export const featLevels=c=>featuresOf(c).filter(f=>['Ability Score Improvement','Epic Boon'].includes(f.name)).map(f=>f.level);
export function featsOf(b) {
  const results=[];
  const granted=backgrounds[b.background]?.feat||pick(b,'background.feat');
  if (granted&&!originFeats.includes(granted)&&ruleForFeat(granted)&&b.classes.length) results.push({key:'background',name:granted,c:b.classes[0],level:1,background:true});
  for (const c of b.classes) for (const level of featLevels(c)) {
    const key=c.name+'.feat'+level;
    results.push({key,level,name:pick(b,key),c});
  }
  const born=ancestryFor(b)?.feat&&pick(b,'species.feat');
  if (born&&!originFeats.includes(born)&&ruleForFeat(born)&&b.classes.length)results.push({key:'variant',name:born,c:b.classes[0],level:1});
  if (b.classes.length) for (const name of many(b,'extra.feats')) {
    results.push({key:bonusKey(name),level:totalLevel(b),name,c:b.classes[0],bonus:true});
  }
  return results;
}
export function invocationsOf(b) {
  const extra=featsOf(b).filter(f=>f.name==='Eldritch Adept').map(f=>pick(b,f.key+'.invocation'));
  const chosen=levelOf(b,'Warlock')?many(b,'Warlock.invocations'):[];
  const boon=b.classes.some(c=>classic(c)&&c.name==='Warlock'&&c.level>=3)?pick(b,'Warlock.boon'):'';
  return [...new Set([...chosen,...extra,boon].filter(Boolean))];
}
export function originChoices(b) {
  const bg=backgrounds[b.background];
  const human=b.species==='Human';
  return [['background',bg?.feat||pick(b,'background.feat')],['human',human?pick(b,'human.feat'):''],
    ['species',ancestryFor(b)?.feat?pick(b,'species.feat'):''],
    ['warlock',levelOf(b,'Warlock')>=2&&invocationsOf(b).includes('Lessons of the First Ones')?pick(b,'warlock.feat'):''],
    ...featsOf(b).map(f=>[f.key,baseFeat(f.name)])].filter(([,n])=>originFeats.includes(n));
}
// Include only active grants. Hidden choices from an earlier class, race
// or prerequisite must not continue to supply spells and skill bonuses.
export function revisedEntries(b) {
  const active=new Map(originChoices(b));
  for (const {key,name} of featsOf(b)) {
    active.set(key,name);
    if (name==='Fighting Initiate') active.set(key+'.style',pick(b,key+'.style'));
  }
  for (const c of b.classes) {
    if (c.name==='Fighter'||['Ranger','Paladin'].includes(c.name)&&c.level>=2) active.set(c.name+'.style',pick(b,c.name+'.style'));
    if (c.name==='Fighter'&&c.level>=(classic(c)?10:7)&&activeSubclass(c)) active.set('Fighter.extraStyle',pick(b,'Fighter.extraStyle'));
  }
  const entries=[];
  for (const [key,name] of active) {
    const rule=revisedFeat(name);
    if (rule) entries.push({name,key,rule});
  }
  return entries;
}
export function chosenFeats(b) {
  const found=[...originChoices(b).filter(([k])=>!fixedSchool(k)).map(([,name])=>name),...featsOf(b).map(f=>f.name)];
  for (const f of featsOf(b)) if (f.name==='Fighting Initiate') found.push(pick(b,f.key+'.style'));
  for (const c of b.classes) {
    if (c.name==='Fighter'||['Ranger','Paladin','Blood Hunter'].includes(c.name)&&c.level>=2||follows(c,'College of Swords')) found.push(pick(b,c.name+'.style'));
    if (c.name==='Fighter'&&c.level>=(classic(c)?10:7)&&activeSubclass(c)) found.push(pick(b,'Fighter.extraStyle'));
  }
  return [...new Set(found.filter(Boolean))];
}
export function learnedSkills(b) {
  const brew=brewBonuses(b);
  const trained=[...b.classes.flatMap(c=>c.skills),...many(b,'background.skills'),...brew.skill||[],...brew.expert||[]];
  if (b.species==='Human') trained.push(pick(b,'human.skill'));
  if (b.species==='Elf') trained.push(pick(b,'elf.skill'));
  const rule=ancestryFor(b);
  if (rule?.skills) trained.push(...customizeHeritage(b).skills);
  if (rule?.choices||b.species==='Kobold'&&pick(b,'species.legacy')==='Craftiness') trained.push(...many(b,'species.skill'));
  if (opted(b,'Barbarian','Primal Knowledge')) trained.push(...many(b,'Barbarian.primal'));
  if (modernLevel(b,'Barbarian')>=3) trained.push(pick(b,'Barbarian.skill'));
  if (b.classes.some(c=>c.name==='Bard'&&activeSubclass(c))) trained.push(...many(b,'Bard.bonus'));
  revisedSkills(b,trained);
  revisedFeatSkills(b,revisedEntries(b),trained);
  if (pathLevel(b,'Battle Master')&&modernLevel(b,'Fighter')) trained.push(pick(b,'Fighter.studentSkill'));
  if (pathLevel(b,'Bladesinging')||pathLevel(b,'Way of the Drunken Master')) trained.push('performance');
  if (pathLevel(b,'Scout')) trained.push('nature','survival');
  if (pathLevel(b,'Arcana Domain')) trained.push('arcana');
  if (pathLevel(b,'Banneret')>=7) trained.push('persuasion');
  if (pathLevel(b,'Arcane Archer')) trained.push(pick(b,'Fighter.archerSkill'));
  if (pathLevel(b,'Samurai')||pathLevel(b,'Cavalier')) trained.push(pick(b,'Fighter.pathSkill'));
  if (pathLevel(b,'Knowledge Domain')) trained.push(...many(b,'Cleric.learning'));
  if (pathLevel(b,'Order Domain')||pathLevel(b,'Nature Domain')||pathLevel(b,'Peace Domain')) trained.push(pick(b,'Cleric.domainSkill'));
  if (pathLevel(b,'Phantom')) trained.push(pick(b,'Rogue.whispers'));
  if (pathLevel(b,'Warrior of Mercy')||pathLevel(b,'Way of Mercy')) trained.push('insight','medicine');
  if (pathLevel(b,'Fey Wanderer')) trained.push(pick(b,'Ranger.glamour'));
  if (pathLevel(b,'Way of the Cobalt Soul')>=6) trained.push(...many(b,'Monk.erudition'));
  for (const [prefix,name] of originChoices(b)) if (name==='Skilled') trained.push(...many(b,prefix+'.skilled'));
  for (const {key,name} of featsOf(b)) {
    if (['Skill Expert','Keen Mind','Observant','Squat Nimbleness','Prodigy'].includes(name)) trained.push(pick(b,key+'.skill'));
    if (name==='Skilled (2014)') trained.push(...many(b,key+'.skilled'));
    if (name==='Boon of Skill') trained.push(...skills);
  }
  return [...new Set(trained)].filter(k=>skills.includes(k));
}
export function expertiseOptions(b,c) {
  return learnedSkills(b).filter(k=>c.name!=='Wizard'||['arcana','history','investigation','medicine','nature','religion'].includes(k));
}
export function featOptions(b,c,level,bonus=false) {
  const options=['Ability Score Improvement',...originFeats];
  if (!b.settings.featRules||pathLevel(b,'College of Swords')||b.classes.some(x=>x.name==='Fighter'||['Ranger','Paladin','Blood Hunter'].includes(x.name)&&x.level>=2)) options.push(...styles);
  if (!b.settings.featRules||level>=4||totalLevel(b)>=4) options.push(...Object.keys(generalRules).slice(1));
  options.push(...Object.keys(additionalFeatRules).filter(name=>!b.settings.featRules||ruleForFeat(name).requires!=='Deep Gnome'||b.species.startsWith('Deep Gnome')));
  if ((bonus||!classic(c))&&(!b.settings.featRules||level===19||totalLevel(b)>=19)) options.push(...boons);
  return options;
}
const spearEligible=s=>s?.roll&&parseInt(s.range,10)>=10&&/feet|ft\./i.test(s.range);
export function invocationOptions(b,c) {
  if(classic(c))return invocationChoices(b,c);
  const selected=invocationsOf(b);
  const damage=c.cantrips.some(n=>spellIndex.get(n)?.roll);
  const attack=c.cantrips.some(n=>spellIndex.get(n)?.attack);
  const spear=c.cantrips.some(n=>spearEligible(spellIndex.get(n)));
  return Object.entries(invocations).filter(([name, [level,req]])=>c.level>=level&&(name!=='Eldritch Spear'||spear)&&
    (!req||selected.includes(req)||req==='damage'&&damage||req==='attack'&&attack)).map(([n])=>n);
}
// Each descriptor feeds the choice UI, the completion report, and the same
// validation on the host. A dormant choice never grants a higher-level benefit.
export function descriptors(b) {
  const defs=[];
  const add=(section,feature,key,title,options,limit=1,custom=false,optional=false)=>{
    if (limit>0) defs.push({section,feature,key,title,options,limit,custom,optional});
  };
  const origin=(section,feature,prefix,feat)=>{
    const choice=(k,title,options,count=1)=>add(section,feature,prefix+'.'+k,title,options,count);
    if (feat==='Crafter') choice('craft','Crafting proficiencies',artisanTools,3);
    if (feat==='Musician') choice('music','Musical instruments',instruments,3);
    if (feat==='Skilled') choice('skilled','Skill or tool proficiencies',[...skills,...tools,...instruments,...games],3);
    if (feat!=='Magic Initiate') return;
    const source=fixedSchool(prefix)||prefix==='background'&&backgrounds[b.background]?.school;
    if (!source) choice('school','Spell list',['Cleric','Druid','Wizard']);
    const cls=source||pick(b,prefix+'.school');
    choice('stat','Spellcasting ability',magicStats);
    if (cls) {
      choice('cantrips','Cantrips',spellNames(s=>s.level===0&&s.classes.includes(cls)),2);
      choice('spell','Level 1 spell',spellNames(s=>s.level===1&&s.classes.includes(cls)));
    }
  };
  const featFields=(section,feature,key,name)=>{
    const sub=(k,title,options,limit=1,optional=false)=>add(section,feature,key+'.'+k,title,options,limit,false,optional);
    const feat=ruleForFeat(name);
    if (name==='Ability Score Improvement') {
      sub('first','First +1',stats);sub('second','Second +1',stats);
    } else if (feat?.increase) {
      const fixed=feat.fromMark&&markStat(b,revisedEntries(b));
      const usable=fixed?[fixed]:[...feat.increase].map(n=>stats[+n]);
      sub('first','Increase by 1',name==='Resilient'?usable.filter(n=>!core[b.classes[0]?.name]?.saves.includes(stats.indexOf(n))):usable);
    }
    if(Object.hasOwn(olderFeats,name))earlierFeatFields(b,name,key,sub,classicSpellIndex,gear,[...skills,...tools,...instruments,...games]);
    if (name==='Elemental Adept'||name==='Elemental Adept (2014)') sub('element','Damage type',featEnergy);
    if (name==='Boon of Energy Resistance') sub('energy','Energy resistances',[...featEnergy,'Necrotic','Psychic','Radiant'],2);
    if (name==='Keen Mind') sub('skill','Lore proficiency',['arcana','history','investigation','nature','religion']);
    if (name==='Observant') sub('skill','Observation proficiency',['insight','investigation','perception']);
    if (name==='Skill Expert') sub('skill','Skill proficiency',skills);
    if (['Skill Expert','Boon of Skill'].includes(name)) sub('expert','Expertise',learnedSkills(b));
    if (name==='Weapon Master') sub('mastery','Weapon mastery',masteryOptions(b));
    if (name==='Ritual Caster') sub('rituals','Ritual spells',spellNames(s=>s.level===1&&s.ritual),Math.max(1,2+Math.floor((totalLevel(b)-1)/4)+b.proficiencyBonus));
    if (['Fey Touched','Shadow Touched'].includes(name)) {
      const schools=name==='Fey Touched'?['Divination','Enchantment']:['Illusion','Necromancy'];
      sub('spell',schools.join(' or ')+' spell',spellNames(s=>s.level===1&&schools.includes(s.school)));
    }
    if (Object.hasOwn(additionalFeatRules,name)) featFieldsFor(b,key,name,sub,spellNames,{
      maneuvers,trained:()=>learnedSkills(b),pb:2+Math.floor((totalLevel(b)-1)/4)+b.proficiencyBonus,
      warlock:()=>{const c=b.classes.find(c=>c.name==='Warlock');return c?invocationOptions(b,c):[];},
    });
    if (name==='Fighting Initiate'&&revisedFeat(pick(b,key+'.style'))) featFields(section,feature,key+'.style',pick(b,key+'.style'));
    if (revisedFeat(name)) revisedFields(b,key,name,sub,spellNames,{
      trained:()=>learnedSkills(b),origins:()=>originChoices(b),
      spellList:c=>thirdCaster(c)?c.name==='Monk'?'Sorcerer':'Wizard':profane(c)?'Warlock':c.name,
    });
    origin(section,feature,key,baseFeat(name));
  };
  const bg=backgrounds[b.background];
  const originLanguages=key=>languages.filter(n=>!earlierOrigin(b)||b.settings.customizeOrigin||
    !['Common Sign Language','Thieves’ Cant','Druidic'].includes(n)||many(b,key).includes(n));
  if (b.background) {
    const training=[...tools,...instruments,...games];
    const taken=[...b.classes.flatMap(c=>c.skills),...customizeHeritage(b).skills];
    const allowed=bg?.options;
    const replace=bg?.skills.some(k=>taken.includes(k))||allowed?.filter(k=>!taken.includes(k)).length<2;
    add('Background','Skills','background.skills','Background skills',allowed&&!replace?allowed:skills,2);
    if (!bg?.feat&&(!earlierOrigin(b)||bg?.featChoices)) add('Background','Feat','background.feat',bg?.featChoices?'Background feat':'Origin feat',bg?.featChoices||originFeats,1,!bg);
    const groups={'Artisan’s Tools':artisanTools,'Musical Instrument':instruments,'Gaming Set':games,'Any tool':training,
      'Instrument or game':[...instruments,...games],'Instrument or artisan’s tools':[...instruments,...artisanTools],
      'Underworld tools':[...games,...instruments,'Thieves’ Tools']};
    const toolOptions=bg?.toolOptions?.flatMap(t=>groups[t]||[t])||groups[bg?.tool];
    if (!bg||toolOptions&&!(bg.custom&&earlierOrigin(b))) add('Background','Skills','background.tool','Tool proficiency',toolOptions||training,bg?.toolCount||1,!bg);
    if(b.background==='Criminal / Spy'&&(levelOf(b,'Rogue')||levelOf(b,'Artificer')))
      add('Background','Skills','background.replacement','Replace duplicate Thieves’ Tools',
        training.filter(n=>n!=='Thieves’ Tools'&&n!==pick(b,'background.tool')));
    if (bg?.firearm) add('Background','Skills','background.firearm','Service firearm',['Musket','Pistol']);
    if (bg?.featureChoices) add('Background','Skills','background.local','Background feature',bg.featureChoices);
    if (pick(b,'background.local')==='Professional Courtesy') add('Background','Skills','background.district','Home district',['Upper City','Lower City','Outer City']);
    if (pick(b,'background.local')==='City Guard') add('Background','Skills','background.service','Service',['Flaming Fist','Watch']);
    if (bg?.tribe) add('Background','Skills','background.tribe','Ashari tribe',['Pyrah · Fire','Terrah · Earth','Vesrah · Water','Zephrah · Air']);
    if (bg?.focus) add('Background','Skills','background.focus','Arcane focus',['Crystal','Wand']);
    if (bg?.symbol) add('Background','Skills','background.symbol','Holy symbol',['Amulet','Emblem','Reliquary']);
    if (bg?.game) add('Background','Skills','background.game','Starting gaming set',games);
    if (bg?.languages) {
      const options=bg.languageOptions||originLanguages('background.languages');
      const allowed=bg.requiredLanguages?[...bg.requiredLanguages,...options.filter(x=>!bg.requiredLanguages.includes(x))]:options;
      add('Background','Skills','background.languages',bg.requiredLanguages?'Languages including at least one exotic language':'Background languages',allowed,bg.languages);
    }
    if (bg?.custom) add('Background','Skills','background.extra',earlierOrigin(b)?'Two tools or languages':'Extra tool or language',[...training,...originLanguages('background.extra')],earlierOrigin(b)?2:1,true,!earlierOrigin(b));
    featFields('Background','Feat','background',bg?.feat||pick(b,'background.feat'));
  }
  const race=(key,title,values,limit=1)=>add('Species',b.species,key,title,values,limit);
  switch (b.species) {
    case 'Dragonborn':race('dragon.type','Draconic ancestry',Object.keys(draconic));break;
    case 'Elf':
      race('elf.lineage','Elven lineage',Object.keys(lineages).slice(0,3));
      race('elf.stat','Lineage spellcasting',magicStats);
      race('elf.skill','Keen Senses',['insight','perception','survival']);
      if (pick(b,'elf.lineage')==='High Elf') race('elf.cantrip','Wizard cantrip after a Long Rest',spellNames(s=>!s.level&&s.classes.includes('Wizard')));
      break;
    case 'Gnome':race('gnome.lineage','Gnomish lineage',['Forest Gnome','Rock Gnome']);race('gnome.stat','Lineage spellcasting',magicStats);break;
    case 'Goliath':race('giant.power','Giant ancestry',giants);break;
    case 'Human':
      race('human.skill','Skillful',skills);race('human.feat','Versatile',originFeats);
      featFields('Species','Human','human',pick(b,'human.feat'));break;
    case 'Tiefling':race('tiefling.lineage','Fiendish legacy',Object.keys(lineages).slice(3));race('tiefling.stat','Legacy spellcasting',magicStats);break;
  }
  const rule=ancestryFor(b);
  if(b.settings.customizeOrigin)customizeHeritage(b,add);
  if (rule) {
    if (rule.dragon||rule.colors) race('dragon.type','Draconic ancestry',rule.colors||Object.keys(draconic));
    if (b.species==='Khoravar') race('species.versatility','Skill versatility',['Skill','Tool']);
    if (b.species==='Duskling') race('species.inner','Inner magic',['Ardor','Mobility','Vigor']);
    if (b.species==='Faerie') race('species.lineage','Realm',['Lorwyn','Shadowmoor']);
    if (b.species==='Lorwyn-Shadowmoor Elf') race('species.lineage','Elven lineage',['Lorwyn Elf','Shadowmoor Elf']);
    if (rule.choices) race('species.skill','Skill training',rule.options||skills,rule.choices);
    if (rule.language) race('species.language','Extra language',originLanguages('species.language'));
    if (rule.season) race('species.season','Season',['Autumn','Winter','Spring','Summer']);
    if (rule.instrument) race('species.instrument','Instrument',instruments);
    if (rule.tools||rule.toolCount) race('species.tool','Tool training',!b.settings.customizeOrigin&&rule.tools||[...tools,...instruments,...games],rule.toolCount||1);
    if (rule.feat) {
      const selected=pick(b,'species.feat');
      const available=[...originFeats,...Object.keys(additionalFeatRules).filter(n=>!b.settings.featRules||n===selected||
        !(ruleForFeat(n)?.level>1)&&ruleForFeat(n)?.requires!=='Deep Gnome')];
      race('species.feat','Bonus feat',available);
      featFields('Species',b.species,originFeats.includes(selected)?'species':'variant',selected);
    }
    if (b.species==='Kobold') {
      race('species.legacy','Kobold Legacy',['Craftiness','Defiance','Draconic Sorcery']);
      if (pick(b,'species.legacy')==='Craftiness') race('species.skill','Craftiness',['arcana','investigation','medicine','sleight of hand','survival']);
    }
    if (b.species==='Shifter') race('species.shift','Shifting form',['Beasthide','Longtooth','Swiftstride','Wildhunt']);
    if (b.species==='Simic Hybrid') {
      const base=['Manta Glide','Nimble Climber','Underwater Adaptation'];
      race('species.adaptation','First enhancement',base);
      if (totalLevel(b)>=5&&pick(b,'species.adaptation')) race('species.enhanced','Second enhancement',[...base,'Grappling Appendages','Carapace','Acid Spit'].filter(x=>x!==pick(b,'species.adaptation')));
    }
    const list=rule.cantrip||(b.species==='Kobold'&&pick(b,'species.legacy')==='Draconic Sorcery'?'Sorcerer':'');
    if (rule.cantrips||list) {
      const eligible=s=>!s.level&&[list].flat().some(c=>s.classes.includes(c));
      const options=b.species==='High Elf'&&earlierOrigin(b)?classicList.filter(s=>eligible(s)&&!dunamancy(s)).map(s=>s.name):spellNames(eligible);
      race('species.cantrip','Innate cantrip',rule.cantrips||options);
    }
    if ((rule.spells||rule.cantrips||list||rule.season)&&rule.stat==null) race('species.stat','Species spellcasting ability',magicStats);
  }
  if (b.species&&!Object.hasOwn(species,b.species)) add('Species','Homebrew','species.traits','Species traits',[],10,true,true);
  if(!heritageFor(b)) {
    const options=earlierOrigin(b)||b.settings.customizeOrigin?originLanguages('languages'):
      languages.filter(n=>standardLanguages.includes(n)||many(b,'languages').includes(n));
    add('Species','Languages','languages','Languages in addition to Common',options,2,true);
  }
  for (const c of b.classes) {
    const n=c.name,l=c.level,first=c===b.classes[0],sub=activeSubclass(c);
    const more=(feature,k,title,options,limit=1,custom=false,optional=false)=>add(n,feature,n+'.'+k,title,options,limit,custom,optional);
    const magic=magicLimits(b,c);
    const cantripList=cls=>spellNames(s=>!s.level&&s.classes.includes(cls));
    const path=x=>follows(c,x);
    revisedChoices(b,c,more,cantripList);
    if (path('Bladesinging')) {
      more('Training in War and Song','blade','One-handed melee weapon',gear.filter(w=>w.mastery&&!w.ranged&&!w.traits.includes('Two-Handed')).map(w=>w.name));
      more('Bladesong','song','Current state',['Inactive','Active']);
    }
    if (path('School of Transmutation')&&l>=6) more('Transmuter’s Stone','stone','Stone benefit',['Given to another creature','Darkvision','Speed','Constitution saves','Acid','Cold','Fire','Lightning','Thunder']);
    if (path('Arcane Archer')) {
      more('Arcane Archer Lore','archerSkill','Lore skill',['arcana','nature']);
      more('Arcane Archer Lore','archerCantrip','Cantrip',['Druidcraft','Prestidigitation']);
      more('Arcane Shot','arrows','Magic arrows',arcaneShots,2+featTiers(l,7,10,15,18));
    }
    if (path('Cavalier')) more('Bonus Proficiency','pathSkill','Rider training',['animal handling','history','insight','performance','persuasion',...languages]);
    if (path('Samurai')) {
      more('Bonus Proficiency','pathSkill','Samurai training',['history','insight','performance','persuasion',...languages]);
      if (l>=7&&core[b.classes[0].name].saves.includes(4)) more('Elegant Courtier','courtSave','Saving throw',['Intelligence','Charisma']);
    }
    if (path('Rune Knight')) more('Rune Carver','runes','Giant runes',runeOptions.slice(0,l>=7?6:4),2+featTiers(l,7,10,15));
    if (path('Path of the Beast')) {
      more('Form of the Beast','beastAttack','Natural weapon during rage',['Bite','Claws','Tail']);
      if (l>=6) more('Bestial Soul','beastAdapt','Adaptation',['Swimming','Climbing','Leaping']);
    }
    if (path('Path of the Giant')) {
      more('Giant’s Power','giantSpell','Cantrip',['Druidcraft','Thaumaturgy']);
      if (l>=6) more('Elemental Cleaver','cleaver','Element for this rage',['Acid','Cold','Fire','Lightning','Thunder']);
    }
    if (path('Path of the Storm Herald')) more('Storm Aura','terrain','Environment',['Desert','Sea','Tundra']);
    if (path('Path of the Totem Warrior')) {
      more('Totem Spirit','totem','Totem animal',totems);
      if (l>=6) more('Aspect of the Beast','aspectBeast','Animal aspect',totems);
      if (l>=14) more('Totemic Attunement','totemBond','Attuned animal',totems);
    }
    if (path('College of Swords')) more('Fighting Style','style','Fighting style',['Dueling','Two-Weapon Fighting']);
    if (path('College of Spirits')&&l>=6) more('Spirit Session','spiritSpell','Seance spell',spellNames(s=>s.level&&s.level<=Math.min(magic.max,2+Math.floor((totalLevel(b)-1)/4))&&['Divination','Necromancy'].includes(s.school)),1,false,true);
    if (path('Arcana Domain')||path('Arcana Domain (2024)')) {
      more(path('Arcana Domain')?'Arcane Initiate':'Student of Arcana','initiate','Wizard cantrips',cantripList('Wizard'),2);
      if (l>=17) for (const k of [6,7,8,9]) more(path('Arcana Domain')?'Arcane Mastery':'Magical Mastery','arcane'+k,'Wizard spell · level '+k,spellNames(s=>s.classes.includes('Wizard')&&s.level===k));
    }
    if (path('Death Domain')) more('Reaper','reaper','Necromancy cantrip',spellNames(s=>!s.level&&s.school==='Necromancy'));
    if (path('Knowledge Domain')) {
      more('Blessings of Knowledge','learning','Skills with expertise',['arcana','history','nature','religion'],2);
      more('Blessings of Knowledge','languages','Languages',languages,2,true);
    }
    if (path('Nature Domain')) {
      more('Acolyte of Nature','domainSkill','Skill',['animal handling','nature','survival']);
      more('Acolyte of Nature','nature','Druid cantrip',cantripList('Druid'));
    }
    if (path('Peace Domain')) more('Implement of Peace','domainSkill','Skill',['insight','performance','persuasion']);
    if (path('Order Domain')) more('Bonus Proficiencies','domainSkill','Skill',['intimidation','persuasion']);
    if (path('Circle of the Shepherd')) more('Spirit Totem','totem','Spirit',['Bear','Hawk','Unicorn']);
    if (path('Way of the Kensei')) {
      more('Path of the Kensei','kensei','Kensei weapons',gear.filter(w=>w.mastery&&(!/Heavy|Special/.test(w.traits)||w.name==='Longbow')).map(w=>w.name),2+featTiers(l,6,11,17));
      more('Path of the Kensei','art','Artisan’s tools',['Painter’s Supplies','Calligrapher’s Supplies']);
    }
    if (path('Drakewarden')) more('Drake Companion','essence','Draconic essence',['Acid','Cold','Fire','Lightning','Poison']);
    if (path('Mastermind')) {
      more('Master of Intrigue','game','Gaming set',games);
      more('Master of Intrigue','languages','Languages',languages,2,true);
    }
    if (path('Phantom')||path('Phantom (2024)')) more('Whispers of the Dead','whispers','Skill or tool',[...skills,...tools]);
    if (path('Divine Soul')) {
      more('Divine Magic','affinity','Divine affinity',Object.keys(divineAffinity));
      const gift=divineAffinity[pick(b,'Sorcerer.affinity')];
      if(classic(c)&&l>=2&&gift)more('Divine Magic','divineSpell','Optional replacement for '+gift,
        spellsFor(c).filter(s=>s.level>0&&s.level<=magic.max&&s.classes.includes('Cleric')&&s.name!==gift&&!c.spells.includes(s.name)).map(s=>s.name),1,false,true);
    }
    if (path('Lunar Sorcery')) more('Lunar Embodiment','moon','Lunar phase',Object.keys(lunarSpells));
    if (path('The Genie')) more('Genie’s Vessel','genie','Genie kind',Object.keys(genieSpells));
    if (path('The Hexblade')) more('Hex Warrior','hex','Chosen weapon',gear.filter(w=>w.mastery&&!w.traits.includes('Two-Handed')).map(w=>w.name),1,false,true);
    if (n==='Artificer') {
      if (first) more('Core','tool','Artisan’s tools',artisanTools.filter(t=>t!=='Tinker’s Tools'));
      if (l>=3&&Object.hasOwn(specialistTools,c.subclass)) {
        const known=new Set([pick(b,n+'.tool'),'Tinker’s Tools',pick(b,'background.tool'),backgrounds[b.background]?.tool,
          ...backgrounds[b.background]?.tools||[],...many(b,'species.tool'),...ancestryFor(b)?.training||[],
          ...originChoices(b).flatMap(([prefix,feat])=>feat==='Crafter'?many(b,prefix+'.craft'):[])]);
        if (levelOf(b,'Blood Hunter')) known.add('Alchemist’s Supplies');
        const tools=toolsForSpecialist(c),count=tools.filter(t=>known.has(t)).length;
        if (count) more(path('Reanimator')?'Reanimator’s Skill Set':'Tools of the Trade','replacements','Replace duplicate tools',artisanTools.filter(t=>!known.has(t)&&!tools.includes(t)),count);
      }
      if (l>=2&&classic(c)) {
        const base=many(b,n+'.infusions'),extra=follows(c,'Armorer')&&l>=9;
        more('Infuse Item','infusions','Infusions known',infusionsAt(l),step(c,'infusions'),true);
        more('Infuse Item','infused','Active infusions',base,step(c,'items'),false,true);
        if(extra)more('Armor Modifications','armorInfused','Extra infusions on arcane armor',
          base.filter(t=>armorInfusion(t)&&!many(b,n+'.infused').includes(t)),2,false,true);
      }else if (l>=2) {
        const extra=follows(c,'Armorer')&&l>=9;
        const available=plansAt(l),base=many(b,n+'.plans');
        more('Replicate Magic Item','plans','Magic item plans',available,step(c,'plans'),true);
        if (extra) more('Improved Armorer','armorPlan','Extra armor plan',available.filter(t=>/Armor|Shield|Elven Chain/.test(t)&&!base.includes(t)),1,true);
        more('Replicate Magic Item','crafted','Currently replicated',extra?[...base,...many(b,n+'.armorPlan')]:base,step(c,'items')+Number(extra),false,true);
      }
      if (follows(c,'Armorer')) more('Armor Model','armor','Armor model',classic(c)?earlierArmorModels:['Dreadnaught','Guardian','Infiltrator']);
      if (l>=11) more('Spell-Storing Item','stored','Stored spell',spellsFor(c).filter(s=>s.level>0&&s.level<=(classic(c)?2:3)&&s.classes.includes(n)&&
        /^(?:1 )?action$/i.test(s.time)&&(classic(c)||!['Arcane Lock','Continual Flame','Magic Mouth','Revivify','Glyph of Warding'].includes(s.name))).map(s=>s.name),1,false,true);
    }
    if (n==='Blood Hunter') {
      more('Hunter’s Bane','ability','Hemocraft ability',['Intelligence','Wisdom']);
      more('Blood Maledict','curses','Blood curses',bloodCurses,step(c,'curses'));
      if (l>=2) {
        more('Fighting Style','style','Fighting style',Object.keys(hunterStyles),1,true);
        more('Crimson Rite','rites','Rites known',ritesAt(l),1+featTiers(l,7,14));
        const known=knownRites(b,c);
        for(const target of riteTargets(b,c))more('Crimson Rite',target.key,'Rite for '+target.label,known,1,false,true);
      }
      if (follows(c,'Order of the Lycan')) {
        more('Hybrid Transformation','form','Current form',['Natural','Hybrid']);
        if(pick(b,n+'.form')==='Hybrid')more('Hybrid Transformation','claws','Predatory Strikes damage',['Bludgeoning','Slashing'],1,false,true);
      }
      if (follows(c,'Order of the Mutant')) {
        more('Formulas','formulas','Mutagen formulas',formulaeAt(l),4+featTiers(l,7,11,15,18));
        const known=many(b,n+'.formulas').filter(x=>formulaeAt(l).includes(x));
        if(known.length)for(let i=1;i<=doseCount(c);i++)more('Mutagencraft','dose'+i,'Prepared dose '+i,known,1,false,true);
      }
      if (profane(c)) more('Otherworldly Patron','patron','Patron',Object.keys(patronSecrets),1,true);
    }
    if (follows(c,'Path of the Wild Heart')&&l>=6) more('Aspect of the Wilds','aspect','Animal aspect',['Owl','Panther','Salmon']);
    const techniques=classic(c)&&!opted(b,c,'Maneuver Options')?maneuvers.filter(n=>!['Ambush','Bait and Switch','Commanding Presence','Tactical Assessment'].includes(n)):maneuvers;
    if (follows(c,'Battle Master')) {
      if(!classic(c))more('Student of War','studentSkill','Student of War skill',core.Fighter.skills);
      more('Student of War','studentTool','Student of War tool',artisanTools);
      more('Combat Superiority','maneuvers','Maneuvers',techniques,3+[7,10,15].filter(i=>l>=i).length*2);
    }
    if (follows(c,'Gunslinger')) more('Adept Marksman','shots','Trick shots',trickShots,2+[7,10,15,18].filter(i=>l>=i).length);
    if (follows(c,'Way of the Cobalt Soul')&&l>=6) {
      const count=[6,11,17].filter(i=>l>=i).length;
      more('Mystical Erudition','erudition','Study or expertise',['arcana','history','investigation','nature','religion'],count);
      more('Mystical Erudition','languages','Languages',languages,count);
    }
    if (!classic(c)&&follows(c,'Beast Master')) more('Primal Companion','companion','Primal beast',['Beast of the Land','Beast of the Sea','Beast of the Sky']);
    if (follows(c,'Fey Wanderer')) more('Otherworldly Glamour','glamour','Social skill',['deception','performance','persuasion']);
    if (follows(c,'Gloom Stalker')&&l>=7&&core[b.classes[0].name].saves.includes(4)) more('Iron Mind','ironMind','Additional save',['Intelligence','Charisma']);
    if (classic(c)) {
      if (b.settings.optionalFeatures) optionalFields(b,c,more,learnedSkills(b),()=>gear.filter(g=>g.die&&!/Heavy|Special/.test(g.traits)&&trainedWeapon(b,g)).map(g=>g.name),techniques);
      earlierFields(b,c,more,magic,step(c,'invocations'));
      originalSelections(c,more,b,spellsFor(c));
    }
    else {
      if (n==='Barbarian'&&l>=3) more('Primal Knowledge','skill','Additional proficiency',core[n].skills);
      if (n==='Bard') {
        more('Core','instruments','Musical instruments',instruments,first?3:1);
        if (sub) {
          more('Bonus Proficiencies','bonus','Additional proficiencies',skills,3);
          if (l>=6) more('Magical Discoveries','discoveries','Additional spells',spellNames(s=>s.level<=magic.max&&s.classes.some(k=>['Cleric','Druid','Wizard'].includes(k))),2);
        }
      }
      if (n==='Cleric') {
        more('Divine Order','order','Divine order',['Protector','Thaumaturge']);
        if (l>=7) more('Blessed Strikes','strikes','Blessed Strikes',['Divine Strike','Potent Spellcasting']);
      }
      if (n==='Druid') {
        more('Primal Order','order','Primal order',['Magician','Warden']);
        if (sub) more('Circle of the Land Spells','land','Land type',['Arid','Polar','Temperate','Tropical']);
        if (l>=7) more('Elemental Fury','fury','Elemental Fury',['Potent Spellcasting','Primal Strike']);
        if (l>=2) more('Wild Shape','forms','Known forms',formChoices(c),shapeRule(c).known,true,true);
      }
      if (n==='Monk'&&first) more('Core','tool','Tool or instrument',[...tools.slice(0,17),...instruments]);
      if (n==='Fighter'||l>=2&&['Paladin','Ranger'].includes(n)) {
        const other=n==='Paladin'?['Blessed Warrior']:n==='Ranger'?['Druidic Warrior']:[];
        more('Fighting Style','style','Fighting style',[...styles,...other],1,true);
        if (other.includes(pick(b,n+'.style'))) more('Fighting Style','cantrips','Cantrips',cantripList(n==='Ranger'?'Druid':'Cleric'),2);
      }
      if (n==='Fighter'&&sub&&l>=7) more('Additional Fighting Style','extraStyle','Second style',styles.filter(s=>s!==pick(b,'Fighter.style')),1,true);
      if (n==='Fighter'||l>=2&&['Ranger','Paladin'].includes(n)) {
        if (revisedFeat(pick(b,n+'.style'))) featFields(n,'Fighting Style',n+'.style',pick(b,n+'.style'));
        if (n==='Fighter'&&sub&&l>=7&&revisedFeat(pick(b,n+'.extraStyle'))) featFields(n,'Additional Fighting Style',n+'.extraStyle',pick(b,n+'.extraStyle'));
      }
      if (n==='Ranger') {
        if (l>=2) more('Deft Explorer','languages','Additional languages',languages,2,true);
        if (sub) more('Hunter’s Prey','prey','Hunter’s Prey',['Colossus Slayer','Horde Breaker']);
        if (sub&&l>=7) more('Defensive Tactics','defense','Defensive Tactics',['Escape the Horde','Multiattack Defense']);
      }
      if (n==='Rogue') more('Thieves’ Cant','language','Additional language',languages,1,true);
      if (n==='Sorcerer') {
        if (l>=2) more('Metamagic','metamagic','Metamagic',metamagic,l>=17?6:l>=10?4:2);
        if (sub&&l>=6) more('Elemental Affinity','element','Damage type',['Acid','Cold','Fire','Lightning','Poison']);
      }
      if (n==='Warlock') {
        more('Eldritch Invocations','invocations','Invocations',invocationOptions(b,c),step(c,'invocations'));
        const inv=invocationsOf(b);
        const damaging=c.cantrips.filter(k=>spellIndex.get(k)?.roll);
        if (inv.includes('Agonizing Blast')) more('Eldritch Invocations','agonizing','Agonizing Blast cantrip',damaging);
        if (inv.includes('Eldritch Spear')) more('Eldritch Invocations','spear','Eldritch Spear cantrip',damaging.filter(k=>spearEligible(spellIndex.get(k))));
        if (inv.includes('Repelling Blast')) more('Eldritch Invocations','repelling','Repelling Blast cantrip',c.cantrips.filter(k=>spellIndex.get(k)?.attack));
        if (inv.includes('Pact of the Tome')) {
          more('Eldritch Invocations','tome','Book of Shadows cantrips',spellNames(s=>!s.level),3);
          more('Eldritch Invocations','rituals','Book of Shadows rituals',spellNames(s=>s.level===1&&s.ritual),2);
        }
        if (inv.includes('Lessons of the First Ones')) {
          add(n,'Eldritch Invocations','warlock.feat','Origin feat',originFeats);
          featFields(n,'Eldritch Invocations','warlock',pick(b,'warlock.feat'));
        }
        for (const level of [6,7,8,9]) if (l>=level*2-1)
          more('Mystic Arcanum (level '+level+' spell)','arcanum'+level,'Level '+level+' arcanum',spellNames(s=>s.level===level&&(s.classes.includes(n)||expandedMagic(c,b).includes(s.name))));
        if (sub&&l>=10) more('Fiendish Resilience','resist','Resistance',['Acid','Bludgeoning','Cold','Fire','Lightning','Necrotic','Piercing','Poison','Psychic','Slashing','Thunder']);
      }
      if (n==='Wizard') {
        const book=level=>c.book.filter(name=>spellIndex.get(name)?.level===level);
        if (l>=18) for (const level of [1,2]) more('Spell Mastery','mastery'+level,'Level '+level+' spell',book(level).filter(name=>spellIndex.get(name)?.time==='Action'));
        if (l>=20) more('Signature Spells','signature','Signature spells',book(3),2);
      }
    }
    for (const level of featLevels(c)) {
      const key=n+'.feat'+level;
      const feature=level===19&&n!=='Blood Hunter'&&!classic(c)?'Epic Boon':'Ability Score Improvement';
      const name=pick(b,key);
      add(n,feature,key,'Level '+level+' feat',featOptions(b,c,level),1,true);
      featFields(n,feature,key,name);
    }
  }
  if (b.classes.length) {
    add('Feats','Pool','extra.feats','Additional feats',[...featOptions(b,b.classes[0],totalLevel(b),true),...initiates],30,false,true);
    for (const name of many(b,'extra.feats')) featFields('Feats',name,bonusKey(name),name);
  }
  return defs;
}
