import {opted,optionalGrants} from './optional-classes.mjs';
import {startingKit,wealthDice} from './classic-equipment.mjs';
import {equipmentMatch} from './gear-match.mjs';
import {castDice} from '../dice-model.mjs';
import {customizeHeritage} from './custom-origin.mjs';
import {core,stats,languages,pointCost,skills,backgrounds,instruments,draconic,grantLists,lineages} from './catalog.mjs';
import {revisedTraining,revisedGrants,revisedDefenses} from './revised-benefits.mjs';
import {schoolStats} from './older-feats.mjs';
import {revisedEntries,pactFor,pick,many,activeSubclass,totalLevel,levelOf,step,chosenFeats,featsOf,learnedSkills,originChoices,slotsFor,invocationsOf} from './choices.mjs';
import {extendedMagic,otherResistances} from './feat-benefits.mjs';
import {gearIndex} from './gear.mjs';
import {catalogItem,gearRule} from './armory.mjs';
import {carryFactor,inventoryLoad} from '../container-load.mjs';
import {armorFromGear,charged,gearBenefits,gearScore} from './gear-effects.mjs';
import {spellIndex,findSpell} from './spells.mjs';
import {ancestryFor,racialSpells,gemElements} from './ancestries.mjs';
import {rawScores,statMod} from './score-model.mjs';
import {artisanTools} from './earlier-artificer.mjs';
import {classic,classicLevel,modernLevel,legacyGrants,subclassAt} from './classic.mjs';
import {allegiance,vestigeDamage,revisedMagic} from './revised-choices.mjs';
import {castingStat,pathFor,pathLevel,follows} from './choices.mjs';
import {patronSecrets,hemocraftStat,lycanForm,specialistTools} from './specialists.mjs';
import {divineAffinity,lunarSpells} from './legacy-paths.mjs';
import {pathAwards} from './original-paths.mjs';

export {statMod};
export const coinValues={pp:1000,gp:100,ep:50,sp:10,cp:1};
export const copper=coins=>Object.entries(coinValues).reduce((n,[k,v])=>n+v*(coins[k]||0),0);
export const costText=cp=>cp%100===0?cp/100+' GP':cp%10===0?cp/10+' SP':cp+' CP';
export const purchasePrice=(price,feats)=>feats.includes('Crafter')?Math.ceil(price*4/5):price;
export const pointsUsed=b=>b.base.reduce((n,v)=>n+(pointCost[v-8]??999),0);
export function buy(coins,price) {
  if (price>copper(coins)) return false;
  // Pay from small denominations first. Only break a larger coin as needed.
  for (const [k,v] of Object.entries(coinValues).reverse()) {
    const spend=Math.min(coins[k]||0,Math.floor(price/v));
    if (spend) {coins[k]-=spend;price-=spend*v;}
  }
  if (price) {
    const [k,v]=Object.entries(coinValues).reverse().find(([k,v])=>coins[k]&&v>price);
    coins[k]--;
    let change=v-price;
    for (const [m,amt] of Object.entries(coinValues)) {
      if (change>=amt) coins[m]=(coins[m]||0)+Math.floor(change/amt);
      change%=amt;
    }
  }
  return true;
}
export function lookup(name,map) {
  if (!name) return;
  if (map===spellIndex) return findSpell(name);
  const exact=map.get(name);
  if (exact) return exact;
  const normalize=s=>s.replaceAll("'",'’').trim().toLowerCase();
  const key=normalize(name);
  for (const [k,v] of map) if (normalize(k)===key) return v;
}
export function itemRule(item,sheet) {
  const prior=sheet?.details?.inventory?.[item.from]?.meta;
  const c=catalogItem(item.catalog||prior?.catalog);
  if(c)return gearRule(c,charged(c,item));
  return lookup(prior?.base,gearIndex)||lookup(item.name,gearIndex);
}
export function newItem(name,quantity=1,equipped=false) {
  return {from:-1,name,quantity,equipped,attuned:false,notes:'',weight:null};
}
// A style or Dexterity build can favor the Fighter's second package.
// Only quick creation calls this. Taking an explicit package keeps it.
export function suggestedPack(b,c) {
  if(c.name!=='Fighter'||classic(c))return 0;
  const style=pick(b,'Fighter.style');
  if(style==='Great Weapon Fighting')return 0;
  const [str,dex]=scoreSummary(b);
  return style==='Archery'||style==='Two-Weapon Fighting'||dex.mod>str.mod||str.total<13?1:0;
}
const needsBothHands=g=>g.name==='Lance'||/Two-Handed|Ammunition/.test(g.traits);
// Stars in the package identify suggested weapons, including alternatives.
// Resolve only newly generated entries. Existing gear has first claim on
// armor and hands, including anything the player equipped before taking a kit.
function readyStartingGear(b,contents) {
  const c=b.classes[0],style=pick(b,c.name+'.style');
  const [str,dex,con]=scoreSummary(b),natural=ancestryFor(b)?.ac;
  const unarmored=natural==='scales'?13+dex.mod:natural==='hide'?12+con.mod:0;
  const worn=b.items.filter(i=>i.equipped&&i.quantity>0).map(i=>itemRule(i)).filter(Boolean);
  const hasWeapon=worn.some(g=>g.die),hasShield=worn.some(g=>g.group==='Shield');
  const weapons=[];
  let shield;
  for(const entry of contents){
    const g=itemRule(entry);
    if(g?.die)weapons.push({entry,g,ready:entry.equipped});
    else if(g?.group==='Shield'){
      shield=entry;
      if(hasShield||hasWeapon)entry.equipped=false;
    }else if(g?.ac){
      const armored=g.ac+(g.group==='Heavy Armor'?0:g.group==='Medium Armor'?Math.min(2,dex.mod):dex.mod)+(style==='Defense'?1:0);
      if(worn.some(w=>w.ac&&w.group!=='Shield')||natural==='shell'||unarmored>armored)entry.equipped=false;
    }
  }
  for(const {entry} of weapons)entry.equipped=false;
  if(hasWeapon||!weapons.length)return;
  const usable=weapons.filter(w=>!hasShield||!needsBothHands(w.g));
  const named=name=>usable.find(w=>w.entry.name===name);
  const light=w=>!w.g.ranged&&w.g.traits.includes('Light');
  let main;
  if(style==='Archery')main=named('Longbow')||named('Light Crossbow')||named('Shortbow');
  else if(style==='Dueling')main=usable.find(w=>!w.g.ranged&&!needsBothHands(w.g));
  else if(style==='Two-Weapon Fighting')main=usable.find(light);
  if(!classic(c)){
    if(c.name==='Druid')main=named('Quarterstaff');
    if(dex.mod>str.mod){
      if(['Sorcerer','Warlock','Wizard'].includes(c.name))main=named('Dagger');
      if(c.name==='Blood Hunter'&&!style)main=named('Light Crossbow');
    }
  }
  main??=usable.find(w=>w.ready)||usable[0];
  if(!main)return;
  main.entry.equipped=true;
  if(needsBothHands(main.g)){
    if(shield)shield.equipped=false;
    return;
  }
  if(hasShield||shield?.equipped||style==='Dueling'||!light(main))return;
  const second=usable.find(w=>w!==main&&light(w)&&(main.ready&&w.ready||style==='Two-Weapon Fighting'||c.name==='Rogue'));
  if(second)second.entry.equipped=true;
}
export function packContents(b,pack,section) {
  const alt={Instrument:pick(b,'Bard.instruments')||'Lute','Monk Tool':pick(b,'Monk.tool')||'Flute','Gaming Set':pick(b,'background.tool')||'Dice Set'};
  alt['Background Tool']=pick(b,'background.tool')||(backgrounds[b.background]?.tool==='Musical Instrument'?'Lute':'Smith’s Tools');
  alt['Background Symbol']=pick(b,'background.symbol')||'Amulet';
  alt['Background Focus']=pick(b,'background.focus')||'Crystal';
  alt['Background Game']=pick(b,'background.game')||'Dice Set';
  alt['Service Firearm']=pick(b,'background.firearm')||'Musket';
  const contents=pack.slice(1).map(text=>{
    const [,worn,n,name]=/^(\*)?(?:(\d+) )?(.+)$/.exec(text);
    return newItem(alt[name]||name,+n||1,!!worn);
  });
  const older=section==='class'&&classic(b.classes[0]);
  if(older||section==='background'&&backgrounds[b.background]?.older&&b.settings.rules==='2014'){
    for(const entry of contents){
      const match=equipmentMatch(entry.name,14);
      if(match?.year===14)entry.catalog=match.id;
      if(older&&b.classes[0].name==='Druid'&&entry.name==='Shield')entry.notes='Wooden shield';
    }
  }
  if(section==='class')readyStartingGear(b,contents);
  return contents;
}
export function takePack(b,section,index) {
  const source=section==='class'?core[b.classes[0].name]:backgrounds[b.background];
  const field=section==='class'?'sourceClass':'sourceOrigin';
  if (!source||b[field]) return;
  const older=section==='class'&&classic(b.classes[0]);
  if(older&&index==='wealth'){
    if(b.sourceOrigin)return;
    const {dice,factor}=wealthDice(b.classes[0].name);
    const gp=castDice(dice+'d4').total*factor;
    b.coins.gp=(b.coins.gp||0)+gp;
    b.sourceClass=b.sourceOrigin=true;
    return gp;
  }
  const pack=older?startingKit(b,proficiencies(b),scoreSummary(b).map(v=>v.total)).pack:index==='gold'?[source.gold??50]:source.packs[index];
  if (!pack) return;
  const contents=packContents(b,pack,section);
  b.items.push(...contents);
  b.coins.gp=(b.coins.gp||0)+pack[0];
  if(section==='background'&&index!=='gold'&&source.silver)b.coins.sp=(b.coins.sp||0)+source.silver;
  b[field]=true;
}
import {activeBrews,brewBonuses} from './brew-rules.mjs';
export const scoreSummary=(b,before='')=>rawScores(b,featsOf(b),before);
export function hitPoints(b,con,effects=gearBenefits(b.items)) {
  const rolls=[];
  for (const [index,c] of b.classes.entries()) {
    const die=core[c.name]?.die??8;
    for (let l=1;l<=c.level;l++) {
      const first=index===0&&l===1,key=c.name+'.'+l;
      const fixed=first?die:die/2+1;
      const face=!first&&b.settings.hp==='rolled'?(b.hitRolls[key]??fixed):fixed;
      rolls.push({name:c.name,key,level:l,die,first,fixed,face});
    }
  }
  const health=(pickFace,modifier=con)=>rolls.reduce((n,r)=>n+Math.max(1,pickFace(r)+modifier),0);
  const feats=chosenFeats(b);
  const brew=brewBonuses(b);
  const added=(effects.hp||0)+(brew.hp||0)+(brew.hpLevel||0)*rolls.length+(effects.berserker?rolls.length:0)+(feats.includes('Boon of Fortitude')?40:0)+rolls.length*((b.species==='Dwarf'?1:ancestryFor(b)?.hp||0)+(feats.includes('Tough')||feats.includes('Tough (2014)')?2:0))+
    b.classes.reduce((n,c)=>n+(c.name==='Sorcerer'&&activeSubclass(c)?c.level:0),0);
  const raw=health(r=>r.face,0),earned=health(r=>r.face),other=b.hpBonus+added;
  return {rolls,raw,con:earned-raw,added,fixed:health(r=>r.fixed)+other,
    average:Math.floor(health(r=>r.first?r.die:(r.die+1)/2)+other),possible:health(r=>r.die)+other,
    normal:earned+other,max:b.hpOverride??Math.max(1,earned+other)};
}
export function proficiencies(b) {
  const names=new Set(),armor=new Set(),weapon=new Set(['Simple weapons']),langs=new Set(['Common',...many(b,'languages')]);
  const heritage=customizeHeritage(b);
  for(const name of heritage.languages)langs.add(name);
  const primary=b.classes[0];
  if(classic(primary)&&['Druid','Sorcerer','Wizard'].includes(primary.name)&&!b.classes.slice(1).some(c=>!classic(c)||['Barbarian','Fighter','Ranger','Paladin'].includes(c.name))){
    weapon.delete('Simple weapons');
    weapon.add(primary.name==='Druid'?'Clubs, daggers, darts, javelins, maces, quarterstaffs, scimitars, sickles, slings, spears':'Daggers, darts, slings, quarterstaffs, light crossbows');
  }
  const skillSet=new Set(learnedSkills(b)),expert=new Set(b.classes.flatMap(c=>c.expertise));
  if(opted(b,'Ranger','Deft Explorer')){
    const canny=pick(b,'Ranger.canny');
    if(skillSet.has(canny))expert.add(canny);
    for(const lang of many(b,'Ranger.extraLanguages'))langs.add(lang);
  }
  revisedTraining(b,revisedEntries(b),{names,langs,expert});
  const training={L:'Light armor',M:'Medium armor',H:'Heavy armor',S:'Shields'};
  const race=ancestryFor(b);
  if (pathLevel(b,'Bladesinger')) weapon.add('Martial melee weapons except Heavy or Two-Handed');
  if (pathLevel(b,'Banneret (2024)')) langs.add(pick(b,'Fighter.language'));
  if (pathLevel(b,'College of the Moon')) langs.add('Druidic');
  if (pathLevel(b,'College of Spirits (2024)')) names.add('Playing Cards');
  if (pathLevel(b,'Knowledge Domain (2024)')) {
    names.add(pick(b,'Cleric.artisan'));
    for (const k of many(b,'Cleric.learning')) expert.add(k);
  }
  if (pathLevel(b,'Bladesinging')) {armor.add('Light armor');weapon.add(pick(b,'Wizard.blade'));}
  if (pathLevel(b,'College of Swords')) {armor.add('Medium armor');weapon.add('Scimitar');}
  if (pathLevel(b,'The Hexblade')) {armor.add('Medium armor');armor.add('Shields');weapon.add('Martial weapons');}
  if (pathLevel(b,'Blood Domain')) weapon.add('Martial weapons');
  if (pathLevel(b,'Rune Knight')) {langs.add('Giant');names.add('Smith’s Tools');}
  if (pathLevel(b,'Cavalier')||pathLevel(b,'Samurai')) {
    const option=pick(b,'Fighter.pathSkill');
    if (languages.includes(option)) langs.add(option);
  }
  if (pathLevel(b,'Banneret')>=7) expert.add('persuasion');
  if (pathLevel(b,'Path of the Giant')) langs.add('Giant');
  if (pathLevel(b,'Nature Domain')||pathLevel(b,'Order Domain')||pathLevel(b,'Forge Domain')||
      pathLevel(b,'Tempest Domain')||pathLevel(b,'Twilight Domain')) armor.add('Heavy armor');
  if (pathLevel(b,'Forge Domain')) names.add('Smith’s Tools');
  if (pathLevel(b,'Tempest Domain')||pathLevel(b,'Death Domain')||pathLevel(b,'Twilight Domain')) weapon.add('Martial weapons');
  if (pathLevel(b,'Knowledge Domain')) {
    for (const k of many(b,'Cleric.learning')) expert.add(k);
    for (const k of many(b,'Cleric.languages')) langs.add(k);
  }
  if (pathLevel(b,'Circle of the Shepherd')) langs.add('Sylvan');
  if (pathLevel(b,'Way of the Drunken Master')) names.add('Brewer’s Supplies');
  if (pathLevel(b,'Way of the Kensei')) {
    names.add(pick(b,'Monk.art'));
    for (const k of many(b,'Monk.kensei')) weapon.add(k);
  }
  if (pathLevel(b,'Drakewarden')) langs.add('Draconic');
  if (pathLevel(b,'Mastermind')) {
    names.add('Disguise Kit');names.add('Forgery Kit');names.add(pick(b,'Rogue.game'));
    for (const k of many(b,'Rogue.languages')) langs.add(k);
  }
  if ((pathLevel(b,'Phantom')||pathLevel(b,'Phantom (2024)'))&&!skills.includes(pick(b,'Rogue.whispers'))) names.add(pick(b,'Rogue.whispers'));
  if (pathLevel(b,'Scout')) {expert.add('nature');expert.add('survival');}
  if (pathLevel(b,'Storm Sorcery')) langs.add('Primordial');
  if (pathLevel(b,'College of Valor')) {
    armor.add('Medium armor');armor.add('Shields');weapon.add('Martial weapons');
  }
  if (pathLevel(b,'Battle Master')) names.add(pick(b,'Fighter.studentTool'));
  if (pathLevel(b,'Gunslinger')) {weapon.add('Firearms');names.add('Tinker’s Tools');}
  if (pathLevel(b,'Warrior of Mercy')||pathLevel(b,'Way of Mercy')) names.add('Herbalism Kit');
  if (pathLevel(b,'Assassin')) {names.add('Disguise Kit');names.add('Poisoner’s Kit');}
  if (pathLevel(b,'Way of the Cobalt Soul')>=6) {
    for (const n of many(b,'Monk.languages')) langs.add(n);
    const previous=learnedSkills({...b,picks:{...b.picks,'Monk.erudition':[]}});
    for (const skill of many(b,'Monk.erudition')) if (previous.includes(skill)) expert.add(skill);
  }
  for (const n of heritage.weapons) weapon.add(n);
  for (const n of heritage.armor) armor.add(n);
  for (const n of heritage.training) names.add(n);
  if (race?.language) langs.add(pick(b,'species.language'));
  if (race?.instrument) names.add(pick(b,'species.instrument'));
  if (race?.toolCount||race?.tools) for (const n of many(b,'species.tool')) names.add(n);
  for (const [i,c] of b.classes.entries()) {
    const n=c.name;
    const value=i?({Artificer:'LMS','Blood Hunter':'LMS',Barbarian:'S',Fighter:'LMS',Bard:'L',Cleric:'LMS',Druid:'LS',Paladin:'LMS',Ranger:'LMS',Rogue:'L',Warlock:'L'})[n]:core[n]?.armor;
    for (const ch of value||'') armor.add(training[ch]);
    if(classic(c)){
      if(n==='Cleric'&&(activeSubclass(c)||follows(c,'War Domain')))armor.add('Heavy armor');
      if(follows(c,'War Domain'))weapon.add('Martial weapons');
      if(n==='Druid')armor.add('Medium armor');
      if(!i&&['Rogue','Bard'].includes(n))weapon.add('Hand crossbows, longswords, rapiers, shortswords');
      if(n==='Sorcerer'&&activeSubclass(c))langs.add('Draconic');
    }
    if (!classic(c)&&['Cleric','Druid'].includes(n)&&['Protector','Warden'].includes(pick(b,n+'.order'))) {
      armor.add(n==='Cleric'?'Heavy armor':'Medium armor');weapon.add('Martial weapons');
    }
    if (core[n]?.weapon==='martial') weapon.add('Martial weapons');
    if (n==='Blood Hunter') names.add('Alchemist’s Supplies');
    if (n==='Artificer') {
      names.add('Tinker’s Tools');
      if (!i||classic(c)) names.add('Thieves’ Tools');
      if (!i)names.add(pick(b,'Artificer.tool'));
      if (c.level>=3&&Object.hasOwn(specialistTools,c.subclass)) {
        for (const t of artisanTools(c)) names.add(t);
        for (const t of many(b,'Artificer.replacements')) names.add(t);
      }
      if (follows(c,'Battle Smith')) weapon.add('Martial weapons');
      if (follows(c,'Armorer')) armor.add('Heavy armor');
      if (!classic(c)&&follows(c,'Artillerist')) weapon.add('Martial ranged weapons');
    }
    if (!i&&n==='Rogue'&&!classic(c)) weapon.add('Finesse and Light martial weapons');
    if (!i&&n==='Monk') {weapon.add(classic(c)?'Shortswords':'Light martial weapons');names.add(pick(b,'Monk.tool'));}
    if (n==='Druid') {if (!i) names.add('Herbalism Kit');langs.add('Druidic');}
    if (n==='Rogue') {names.add('Thieves’ Tools');langs.add('Thieves’ Cant');if(!classic(c))langs.add(pick(b,'Rogue.language'));}
    if (n==='Ranger'&&(classic(c)?!opted(b,c,'Favored Foe'):c.level>=2)) for (const lang of many(b,'Ranger.languages')) langs.add(lang);
    if (n==='Bard') for (const x of many(b,'Bard.instruments')) names.add(x);
  }
  if (pick(b,'background.tool')) for (const n of many(b,'background.tool')) names.add(n);
  else if(!backgrounds[b.background]?.custom)names.add(backgrounds[b.background]?.tool);
  for (const n of backgrounds[b.background]?.fixedLanguages||[]) langs.add(n);
  for (const n of backgrounds[b.background]?.weapons||[]) weapon.add(n);
  for (const n of backgrounds[b.background]?.tools||[]) names.add(n);
  if(b.background==='Criminal / Spy'&&(levelOf(b,'Rogue')||levelOf(b,'Artificer')))names.add(pick(b,'background.replacement'));
  if (backgrounds[b.background]?.languages) for (const n of many(b,'background.languages')) langs.add(n);
  if (backgrounds[b.background]?.custom) for (const n of many(b,'background.extra')) (languages.includes(n)?langs:names).add(n);
  for (const [prefix,name] of originChoices(b)) {
    if (name==='Crafter'||name==='Musician') for (const n of many(b,prefix+(name==='Crafter'?'.craft':'.music'))) names.add(n);
    if (name==='Tavern Brawler') weapon.add('Improvised weapons');
  }
  for (const [key,feat] of originChoices(b)) if (feat==='Skilled') for (const n of many(b,key+'.skilled')) if (!skills.includes(n)) names.add(n);
  for (const {key,name} of featsOf(b)) {
    if (name==='Chef') names.add('Cook’s Utensils');
    if (name==='Poisoner') names.add('Poisoner’s Kit');
    if (name==='Firearm Specialist'||name==='Gunner') weapon.add('Firearms');
    if (name==='Prodigy'||name==='Artificer Initiate') names.add(pick(b,key+'.tool'));
    if (name==='Prodigy') {langs.add(pick(b,key+'.language'));expert.add(pick(b,key+'.expert'));}
    if (name==='Linguist') for (const language of many(b,key+'.languages')) langs.add(language);
    if (name==='Fey Teleportation') langs.add('Sylvan');
    if (name==='Martial Weapon Training') weapon.add('Martial weapons');
    if (name==='Heavily Armored'||name==='Heavily Armored (2014)') armor.add('Heavy armor');
    if (name==='Lightly Armored (2014)') armor.add('Light armor');
    if (name==='Moderately Armored (2014)') {armor.add('Medium armor');armor.add('Shields');}
    if (name==='Weapon Master (2014)') for(const w of many(b,key+'.weapons'))weapon.add(w);
    if (name==='Tavern Brawler (2014)') weapon.add('Improvised weapons');
    if (name==='Skilled (2014)') for(const k of many(b,key+'.skilled'))if(!skills.includes(k))names.add(k);
    if (name==='Moderately Armored') armor.add('Medium armor');
    if (name==='Lightly Armored') {armor.add('Light armor');armor.add('Shields');}
    if (name==='Skill Expert'||name==='Boon of Skill') expert.add(pick(b,key+'.expert'));
    if (name==='Keen Mind'||name==='Observant') {
      const skill=pick(b,key+'.skill');
      if (b.classes.some(c=>c.skills.includes(skill))||Object.entries(b.picks).some(([k,v])=>k!==key+'.skill'&&/\.(skill|skills|skilled|bonus)$/.test(k)&&v.includes(skill))||race?.skills?.includes(skill)) expert.add(skill);
    }
  }
  const brew=brewBonuses(b);
  for(const [key,set] of [['expert',expert],['armor',armor],['weapon',weapon],['language',langs],['tool',names]]){
    for(const n of brew[key]||[])set.add(n);
  }
  if (weapon.has('Martial weapons')) {weapon.delete('Light martial weapons');weapon.delete('Finesse and Light martial weapons');}
  const join=s=>[...s].filter(Boolean).join(', ');
  return {armor,weapon,skillSet,expert,training:join([...armor,...weapon,...names]),languages:join([...langs,b.languages])};
}

export function bonusSpells(b) {
  const rows=[];
  let owner;
  const grant=(source,stat,names,free=false,atWill=false)=>{
    for (const name of names||[]) {
      const s=spellIndex.get(name);
      if (s) rows.push({source,stat,name,...(classic(owner)||!owner&&(b.settings.rules==='2014'||source.endsWith(' (2014)'))?{edition:2014}:{}),free:!!s.level&&free,atWill:!!s.level&&atWill});
    }
  };
  for (const c of b.classes) {
    const n=c.name,stat=castingStat(c,b);
    owner=c;
    revisedMagic(b,c,grant);
    if (follows(c,'Arcane Archer')) grant('Arcane Archer Lore',3,many(b,'Fighter.archerCantrip'));
    if (follows(c,'Path of the Giant')) grant('Giant’s Power',4,many(b,'Barbarian.giantSpell'));
    if (follows(c,'College of Spirits')&&c.level>=6) grant('Spirit Session',5,many(b,'Bard.spiritSpell'));
    if (follows(c,'Death Domain')) grant('Reaper',4,many(b,'Cleric.reaper'));
    if (follows(c,'Nature Domain')) grant('Acolyte of Nature',4,many(b,'Cleric.nature'));
    if (follows(c,'Arcana Domain')||follows(c,'Arcana Domain (2024)')) {
      grant(follows(c,'Arcana Domain')?'Arcane Initiate':'Student of Arcana',4,many(b,'Cleric.initiate'));
      if (c.level>=17) for (let k=6;k<=9;k++) grant(follows(c,'Arcana Domain')?'Arcane Mastery':'Magical Mastery',4,many(b,'Cleric.arcane'+k));
    }
    if (follows(c,'Divine Soul')) {
      const gift=divineAffinity[pick(b,'Sorcerer.affinity')];
      grant('Divine Magic',5,[classic(c)&&c.level>=2&&gift&&pick(b,'Sorcerer.divineSpell')||gift]);
    }
    if (follows(c,'The Fathomless')&&c.level>=10) grant('Grasping Tentacles',5,['Black Tentacles'],true);
    if (n==='Artificer') {
      if(!classic(c))grant('Tinker’s Magic',stat,['Mending']);
      if (follows(c,'Alchemist')&&c.level>=9) grant('Restorative Reagents',stat,['Lesser Restoration'],true);
      if (follows(c,'Alchemist')&&c.level>=15) grant('Chemical Mastery',stat,classic(c)?['Greater Restoration','Heal']:['Tasha’s Bubbling Cauldron'],true);
      if (follows(c,'Cartographer')&&c.level>=15) grant('Superior Atlas',stat,['Find the Path'],true);
    }
    if (n==='Blood Hunter'&&follows(c,'Order of the Profane Soul')) {
      const patron=pick(b,'Blood Hunter.patron');
      const [first,second]=Object.hasOwn(patronSecrets,patron)?patronSecrets[patron]:[];
      if (first&&c.level>=7) grant('Revealed Arcana',stat,[first]);
      if (second&&c.level>=15) grant('Unsealed Arcana',stat,[second],true);
    }
    if (c.level>=subclassAt(c)) {
      const school=stat??(follows(c,'Banneret (2024)')?5:n==='Fighter'?3:4);
      for (const {name} of pathAwards(c,b,pathFor(c))) {
        const free=follows(c,'Reanimator')&&c.level>=15&&name==='Raise Dead'||
          follows(c,'Lunar Sorcery')&&name===lunarSpells[pick(b,'Sorcerer.moon')]||
          follows(c,'Cartographer')&&name==='Faerie Fire'||follows(c,'Illusionist')||follows(c,'Circle of the Stars')||follows(c,'Circle of Stars')||follows(c,'Psi Warrior')||
          follows(c,'Fey Wanderer')&&(c.level>=11&&name==='Summon Fey'||c.level>=15&&name==='Misty Step')||
          follows(c,'Archfey Patron')&&name==='Misty Step';
        grant(c.subclass,school,[name],free);
      }
    }
    if (classic(c)) {
      legacyGrants(c,b,stat,grant);optionalGrants(b,c,stat,grant);
      if(follows(c,'Circle of the Moon')&&c.level>=14)grant('Thousand Forms',4,['Alter Self'],false,true);
      if(follows(c,'Light Domain'))grant(c.subclass,4,['Light']);
      if(follows(c,'School of Illusion'))grant(c.subclass,3,['Minor Illusion']);
    }
    else {
      if (activeSubclass(c)) {
        const table=grantLists[n==='Druid'?pick(b,'Druid.land'):n];
        for (const [l,names] of Object.entries(table||{})) if (c.level>=+l) grant(c.subclass,stat,names);
        if (n==='Bard'&&c.level>=6) grant('Magical Discoveries',stat,many(b,'Bard.discoveries'));
      }
      if (n==='Paladin') {
        if (c.level>=2) grant('Paladin’s Smite',stat,['Divine Smite'],true);
        if (c.level>=5) grant('Faithful Steed',stat,['Find Steed'],true);
      }
      if (c.level>=2&&['Ranger','Paladin'].includes(n)&&['Druidic Warrior','Blessed Warrior'].includes(pick(b,n+'.style')))
        grant(pick(b,n+'.style'),stat,many(b,n+'.cantrips'));
      if (n==='Ranger') grant('Favored Enemy',stat,['Hunter’s Mark']);
      if (n==='Druid') grant('Druidic',stat,['Speak with Animals']);
      if (n==='Bard'&&c.level===20) grant('Words of Creation',stat,['Power Word Heal','Power Word Kill']);
      if (n==='Cleric'&&c.level===20) grant('Greater Divine Intervention',stat,['Wish']);
    }
    if (n==='Warlock') {
      for (let l=6;l<=9;l++) if (c.level>=l*2-1) grant('Mystic Arcanum',stat,many(b,'Warlock.arcanum'+l),true);
      for (const feature of invocationsOf(b)) {
        const spell={'Armor of Shadows':'Mage Armor','Ascendant Step':'Levitate','Fiendish Vigor':'False Life','Gift of the Depths':'Water Breathing',
          'Mask of Many Faces':'Disguise Self','Master of Myriad Forms':'Alter Self','Misty Visions':'Silent Image','One with Shadows':'Invisibility',
          'Otherworldly Leap':'Jump','Pact of the Chain':'Find Familiar','Visions of Distant Realms':'Arcane Eye','Whispers of the Grave':'Speak with Dead'}[feature];
        if (classic(c)){
          const ability={'Beast Speech':'Speak with Animals','Eldritch Sight':'Detect Magic','Chains of Carceri':'Hold Monster',
            'Sculptor of Flesh':'Polymorph','Bewitching Whispers':'Compulsion','Dreadful Word':'Confusion',
            'Mire the Mind':'Slow','Minions of Chaos':'Conjure Elemental','Sign of Ill Omen':'Bestow Curse','Thief of Five Fates':'Bane'}[feature];
          if(ability)grant(feature,stat,[ability],false,['Beast Speech','Eldritch Sight','Chains of Carceri'].includes(feature));
          if(['One with Shadows','Pact of the Chain'].includes(feature)){
            if(feature==='Pact of the Chain')grant(feature,stat,[spell]);
            continue;
          }
        }
        if (spell) grant(feature,stat,[spell],feature==='Gift of the Depths',feature!=='Gift of the Depths');
        if (feature==='Pact of the Tome'){
          grant(feature,stat,many(b,'Warlock.tome'));
          if(!classic(c))grant(feature,stat,many(b,'Warlock.rituals'));
          else if(invocationsOf(b).includes('Book of Ancient Secrets'))
            grant('Book of Ancient Secrets',stat,[...many(b,'Warlock.rituals'),...many(b,'Warlock.inscribed')]);
        }
      }
    }
    if (n==='Wizard'&&c.level>=18) {
      grant('Spell Mastery',stat,[pick(b,'Wizard.mastery1'),pick(b,'Wizard.mastery2')],false,true);
      if (c.level===20) grant('Signature Spells',stat,many(b,'Wizard.signature'),true);
    }
  }
  owner=undefined;
  for (const [prefix,name] of originChoices(b)) if (name==='Magic Initiate') {
    const stat=Math.max(3,stats.indexOf(pick(b,prefix+'.stat')));
    grant(name,stat,[...many(b,prefix+'.cantrips'),pick(b,prefix+'.spell')],true);
  }
  const level=totalLevel(b);
  revisedGrants(b,revisedEntries(b),originChoices(b),grant,{
    pb:2+Math.floor((level-1)/4)+b.proficiencyBonus,level,highest:Math.max(slotsFor(b).length,pactFor(b)?.level||0),
  });
  const awarded=featsOf(b);
  for (const {key,name} of awarded) {
    extendedMagic(b,key,name,awarded,grant);
    if(['Magic Initiate (2014)','Ritual Caster (2014)','Spell Sniper (2014)'].includes(name)){
      const school=pick(b,key+'.school'),casting=schoolStats[school];
      if(Number.isInteger(casting)){
        if(name==='Ritual Caster (2014)')grant(name,casting,[...many(b,key+'.rituals'),...many(b,key+'.copied')]);
        else grant(name,casting,[...many(b,key+'.cantrips'),...(name==='Magic Initiate (2014)'?[pick(b,key+'.spell')]:[])],true);
      }
    }
    const stat=Math.max(3,stats.indexOf(pick(b,key+'.first')));
    if (name==='Fey Touched'||name==='Shadow Touched')
      grant(name,stat,[name==='Fey Touched'?'Misty Step':'Invisibility',pick(b,key+'.spell')],true);
    if (name==='Telekinetic') grant(name,stat,['Mage Hand']);
    if (name==='Telepathic') grant(name,stat,['Detect Thoughts'],true);
    if (name==='Ritual Caster') grant(name,stat,many(b,key+'.rituals'));
    if (name==='Svirfneblin Magic') {
      grant(name,3,['Nondetection'],false,true);
      grant(name,3,['Blindness/Deafness','Blur','Disguise Self'],true);
    }
  }
  const race=ancestryFor(b);
  if (race) {
    const stat=race.stat??Math.max(3,stats.indexOf(pick(b,'species.stat')));
    const free=racialSpells(b,level);
    if (race.cantrip||race.cantrips||b.species==='Kobold'&&pick(b,'species.legacy')==='Draconic Sorcery') free.push(pick(b,'species.cantrip'));
    grant(b.species,stat,free,true);
  }
  if (['Tiefling','Elf'].includes(b.species)) {
    const key=b.species.toLowerCase(),name=pick(b,key+'.lineage'),stat=Math.max(3,stats.indexOf(pick(b,key+'.stat')));
    const names=(lineages[name]||[]).slice(0,level>=5?3:level>=3?2:1);
    if (name==='High Elf') names[0]=pick(b,'elf.cantrip')||'Prestidigitation';
    if (key==='tiefling') names.push('Thaumaturgy');
    grant(name||b.species,stat,names,true);
  }
  if (b.species==='Gnome') {
    const name=pick(b,'gnome.lineage'),stat=Math.max(3,stats.indexOf(pick(b,'gnome.stat')));
    if (name) grant(name,stat,name==='Forest Gnome'?['Minor Illusion','Speak with Animals']:['Mending','Prestidigitation'],true);
  }
  for(const {rule,parts} of activeBrews(b)){
    owner=rule.brew==='Subclass'?b.classes.find(c=>c.name===rule.base):undefined;
    for(const p of parts)if(p.kind==='spell')grant(rule.name,p.stat,[p.name],p.cast==='free',p.cast==='atWill');
  }
  return rows;
}

export function derive(b,sheet={},temporary) {
  const effects=gearBenefits(b.items);
  const brew=brewBonuses(b),homeSpecies=activeBrews(b).find(({rule})=>rule.brew==='Species')?.rule;
  const level=totalLevel(b),scoreRows=scoreSummary(b).map((r,i)=>{
    const normal=gearScore(effects,r.total,i);
    const total=temporary?.scores[i]?Math.min(30,normal+temporary.scores[i]):normal;
    return total===r.total?r:{...r,total,gear:total-r.total,mod:statMod(total)};
  }),scores=scoreRows.map(r=>r.total),mods=scoreRows.map(r=>r.mod);
  const [str,dex,con,,wis,cha]=mods;
  const revised=revisedEntries(b);
  const feats=chosenFeats(b),pb=2+Math.floor((level-1)/4)+b.proficiencyBonus+effects.pb;
  const trained=proficiencies(b);
  const health=hitPoints(b,con,effects);
  const worn=b.items.filter(i=>i.equipped&&i.quantity>0).map(i=>itemRule(i,sheet)).filter(Boolean);
  const armor=worn.find(g=>g.ac&&g.group!=='Shield'),shield=worn.some(g=>g.group==='Shield');
  const monk=levelOf(b,'Monk'),barb=levelOf(b,'Barbarian'),ranger=levelOf(b,'Ranger'),paladin=levelOf(b,'Paladin'),fighter=levelOf(b,'Fighter');
  const sorc=b.classes.find(c=>c.name==='Sorcerer'&&activeSubclass(c));
  const firstDefense=b.classes.find(c=>['Monk','Barbarian'].includes(c.name))?.name;
  const race=ancestryFor(b);
  const adapt=b.species==='Simic Hybrid'?[pick(b,'species.adaptation'),level>=5?pick(b,'species.enhanced'):'']:[];
  let baseAC=10+dex;
  if (armor) baseAC=armor.ac+(armor.group==='Heavy Armor'?0:armor.group==='Medium Armor'?Math.min(dex,feats.includes('Medium Armor Master')||feats.includes('Medium Armor Master (2014)')?3:2):dex);
  else {
    if(effects.robe)baseAC=Math.max(baseAC,15+dex);
    if (firstDefense==='Barbarian') baseAC=Math.max(baseAC,10+dex+con);
    if (firstDefense==='Monk'&&!shield) baseAC=Math.max(baseAC,10+dex+wis);
    const bulwark=revised.find(f=>f.name==='Infernal Bulwark');
    if (!shield&&bulwark) baseAC=Math.max(baseAC,10+dex+(mods[stats.indexOf(pick(b,bulwark.key+'.first'))]||0));
    if (pathLevel(b,'Oath of the Noble Genies')) baseAC=Math.max(baseAC,10+dex+cha);
    if (pathLevel(b,'College of Dance')&&!shield) baseAC=Math.max(baseAC,10+dex+cha);
    if (sorc) baseAC=Math.max(baseAC,classic(sorc)?13+dex:10+dex+cha);
    if (race?.ac==='scales'||feats.includes('Dragon Hide')) baseAC=Math.max(baseAC,13+dex);
    if (race?.ac==='hide') baseAC=Math.max(baseAC,12+con);
  }
  if (race?.ac==='shell') baseAC=17;
  const armorTrained=armor&&(armor.trained||trained.armor.has(armor.group.replace('Armor','armor')));
  const form=lycanForm(b),hunter=levelOf(b,'Blood Hunter');
  const bladesinger=pathLevel(b,'Bladesinger');
  const song=(bladesinger||pathLevel(b,'Bladesinging'))&&pick(b,'Wizard.song')==='Active'&&
    (!armor||!bladesinger&&armor.group==='Light Armor')&&!shield&&!worn.some(w=>w.traits?.includes('Two-Handed'));
  const benefits=pathLevel(b,'Transmuter')&&pick(b,'Wizard.bearer')==='Me'?many(b,'Wizard.benefits'):[];
  const wrath=pick(b,'Ranger.wrath')==='Transformed'?pathLevel(b,'Hollow Warden'):0;
  const stone=pathLevel(b,'School of Transmutation')>=6?pick(b,'Wizard.stone'):'';
  const storm=pathLevel(b,'Path of the Storm Herald')>=6?pick(b,'Barbarian.terrain'):'';
  const adaptation=pathLevel(b,'Path of the Beast')>=6?pick(b,'Barbarian.beastAdapt'):'';
  const model=armor&&pathLevel(b,'Armorer')?pick(b,'Artificer.armor'):'';
  const revenant=feats.includes('Revenant Blade')&&worn.some(w=>w.name==='Double-Bladed Scimitar');
  const dual=feats.includes('Dual Wielder (2014)')&&!shield&&worn.filter(g=>g.die&&!g.ranged&&!g.traits?.includes('Two-Handed')).length>=2;
  const ac=baseAC+(brew.ac||0)+(dual?1:0)+armorFromGear(effects,armor,shield)+(revenant?1:0)+(wrath>=11?2:wrath?1:0)+(shield?2:0)+(armorTrained&&feats.includes('Defense')?1:0)+b.acBonus+(form&&armor?.group!=='Heavy Armor'?1:0)+
    (race?.protection||0)+(adapt.includes('Carapace')&&armor?.group!=='Heavy Armor'?1:0)+(song?Math.max(1,mods[3]):0)+
    (pathLevel(b,'Forge Domain')>=6&&armor?.group==='Heavy Armor'?1:0)+(pathLevel(b,'Circle of the Blighted')>=14?2:0);
  const {weight}=inventoryLoad(b.items,{prior:sheet.details?.inventory,coins:b.coins,wallet:sheet.details?.wallet,
    legacy:b.settings.rules==='2014',ignoreCoins:b.settings.ignoreCoins,weightOf:i=>i.weight??itemRule(i,sheet)?.weight});
  const carry=scores[0]*carryFactor(b.size,b.species==='Goliath'||race?.powerful||benefits.includes('Mighty Build'));
  const penalty=!effects.stride&&b.settings.weight==='variant'?(weight>10*carry?20:weight>5*carry?10:0):0;
  let speed=homeSpecies?homeSpecies.speed:race?.speed||(b.species==='Goliath'||b.species==='Elf'&&pick(b,'elf.lineage')==='Wood Elf'?35:30);
  if (barb>=5&&armor?.group!=='Heavy Armor') speed+=10;
  const roving=opted(b,'Ranger','Deft Explorer')&&ranger>=6;
  if (roving) speed+=5;
  if (modernLevel(b,'Ranger')>=6&&armor?.group!=='Heavy Armor') speed+=10;
  if (feats.includes('Speedy')) speed+=10;
  for (const {rule} of revised) speed+=rule.speed||0;
  if (feats.includes('Mobile')) speed+=10;
  if (feats.includes('Squat Nimbleness')) speed+=5;
  if (hunter>=10) speed+=5;
  if (pathLevel(b,'Order of the Lycan')>=7) speed+=10;
  if (model==='Infiltrator') speed+=5;
  if(effects.propulsion)speed+=5;
  if (song) speed+=10;
  if (stone==='Speed'||benefits.includes('Speed')) speed+=10;
  if (pathLevel(b,'Scout')>=9) speed+=10;
  if (feats.includes('Boon of Speed')) speed+=30;
  if (pathLevel(b,'Oath of Glory')>=7) speed+=10;
  if (monk&&!armor&&!shield) speed+=step(b.classes.find(c=>c.name==='Monk'),'movement');
  speed=Math.max(effects.stride?30:0,speed+b.speedBonus+(effects.speed||0)+(brew.speed||0)+(temporary?.speed||0)-penalty-(!effects.stride&&!model&&!race?.stout&&armor?.required>scores[0]&&b.settings.weight!=='variant'?10:0));
  const move=[speed+' ft.'];
  const movement=(name,distance)=>{
    const gearDistance=name==='Fly'?effects.fly:name==='Climb'?effects.climbFeet:0;
    const actual=Math.max(distance===true?speed:distance||0,gearDistance||0,brew[name.toLowerCase()]||0,name==='Fly'?temporary?.fly||0:0);
    if(actual)move.push(name+' '+actual+' ft.');
  };
  const flight=!armor||armor.group==='Light Armor'?race?.fly:0;
  movement('Fly',effects.flyWalk?Math.max(speed,typeof flight==='number'?flight:0):flight);
  const aspect=pathLevel(b,'Path of the Wild Heart')>=6?pick(b,'Barbarian.aspect'):'';
  const invocations=invocationsOf(b);
  const swim=Math.max(effects.swim,effects.swimWalk?speed:0,pathLevel(b,'The Fathomless')?40:0,race?.swim===true?speed:race?.swim||0,invocations.includes('Gift of the Depths')?speed:0);
  movement('Swim',swim||feats.includes('Child of the Sea')||adaptation==='Swimming'||storm==='Sea'||
    aspect==='Salmon'||pathLevel(b,'Circle of the Sea')>=6||adapt.includes('Underwater Adaptation')||roving||modernLevel(b,'Ranger')>=6&&armor?.group!=='Heavy Armor');
  movement('Climb',effects.climb||race?.climb||adaptation==='Climbing'||aspect==='Panther'||feats.includes('Athlete')||feats.includes('Athlete (2014)')||!!pathLevel(b,'Thief')||adapt.includes('Nimble Climber')||roving||modernLevel(b,'Ranger')>=6&&armor?.group!=='Heavy Armor');
  const remarkable=b.classes.some(c=>classic(c)&&c.name==='Fighter'&&activeSubclass(c)&&c.level>=7);
  const initiative=dex+b.initBonus+(effects.initiative||0)+(brew.initiative||0)+(feats.includes('Alert (2014)')?5:0)+effects.checks+(feats.includes('Alert')||race?.quick||pathLevel(b,'Gunslinger')>=7?pb:remarkable?Math.ceil(pb/2):levelOf(b,'Bard')>=2?Math.floor(pb/2):0)+
    (pathLevel(b,'Gloom Stalker')?wis:0)+(pathLevel(b,'Chronurgy Magic')||pathLevel(b,'War Magic')?mods[3]:0)+
    (pathLevel(b,'Swashbuckler')?cha:0)+(pathLevel(b,'Oath of the Watchers')>=7?pb:0);
  const ranks={};
  for (const key of skills) ranks[key]=trained.expert.has(key)?2:trained.skillSet.has(key)?1:levelOf(b,'Bard')>=2?0.5:0;
  const passive=10+wis+(brew.passive||0)+Math.floor(ranks.perception*pb)+b.passiveBonus+effects.checks+(effects.skillBonus||0)+(feats.includes('Observant (2014)')?5:0);
  const primary=b.classes.filter(c=>castingStat(c,b)!=null).sort((a,b)=>b.level-a.level)[0];
  const grants=bonusSpells(b);
  const spellStat=castingStat(primary,b)??grants[0]?.stat;
  const spellAttack=spellStat!=null?mods[spellStat]+pb+b.castBonus+effects.spellAttack:undefined;
  const spellDc=spellStat!=null?8+mods[spellStat]+pb+b.dcBonus+effects.spellDc:undefined;
  const attackCount=fighter>=20?4:fighter>=11||invocations.includes('Devouring Blade')&&levelOf(b,'Warlock')>=12?3:
    [fighter,monk,paladin,ranger,barb,hunter,pathLevel(b,'Armorer'),pathLevel(b,'Battle Smith')].some(l=>l>=5)||
    ['College of Valor','College of Swords','Bladesinging','Bladesinger'].some(n=>pathLevel(b,n)>=6)?2:
    invocations.includes('Thirsting Blade')&&levelOf(b,'Warlock')>=5?2:1;
  const resist=otherResistances(b,featsOf(b)),senses=[...effects.senses];
  resist.push(...effects.resist,...brew.resist||[]);
  senses.push(...brew.sense||[]);
  let vision=['Dwarf','Orc'].includes(b.species)||b.species==='Elf'&&pick(b,'elf.lineage')==='Drow'?120:
    ['Dragonborn','Tiefling','Elf','Gnome'].includes(b.species)?60:race?.vision||0;
  vision=Math.max(vision,brew.vision||0);
  if (aspect==='Owl') vision+=60;
  if (feats.includes('Keenness of the Stone Giant')) vision+=60;
  if (pathLevel(b,'Gloom Stalker')) vision+=classicLevel(b,'Ranger')&&vision?30:60;
  if (pathLevel(b,'Warrior of Shadow')) vision+=60;
  if (stone==='Darkvision'||benefits.includes('Darkvision')) vision=Math.max(60,vision);
  if (pathLevel(b,'Twilight Domain')) vision=Math.max(300,vision);
  if (pathLevel(b,'Shadow Magic')||pathLevel(b,'Shadow Sorcery')) vision=Math.max(120,vision);
  if (feats.includes('Shadow Pact')) vision=vision?vision+30:60;
  if (feats.includes('Infernal Pact')) {
    vision=Math.max(vision,30);
    senses.push('Magical darkness 30 ft.');
  }
  if (feats.includes('Boon of Communication')) senses.push('Telepathy 120 ft.');
  vision=Math.max(vision,effects.visionMin)+effects.darkvision+(temporary?.darkvision||0);
  if (vision) senses.push('Darkvision '+vision+' ft.');
  if (modernLevel(b,'Ranger')>=18) senses.push('Blindsight 30 ft.');
  else if (pathLevel(b,'Shadow Sorcery')||feats.includes('Blind Fighting')||feats.includes('Skulker')) senses.push('Blindsight 10 ft.');
  if(pathLevel(b,'The Great Old One'))senses.push('Telepathy 30 ft.');
  if (pathLevel(b,'Knowledge Domain (2024)')>=6) senses.push('Telepathy 60 ft.');
  if (benefits.includes('Tremorsense')) senses.push('Tremorsense 30 ft.');
  if (feats.includes('Boon of Truesight')) senses.push('Truesight 60 ft.');
  for (const f of featsOf(b)) if (f.name==='Boon of Energy Resistance') resist.push(...many(b,f.key+'.energy'));
  if (levelOf(b,'Warlock')>=2&&invocations.includes('Devil’s Sight')) senses.push('Devil’s Sight 120 ft.');
  if (modernLevel(b,'Warlock')>=15&&invocations.includes('Witch Sight')) senses.push('Truesight 30 ft.');
  if (b.species==='Dwarf') resist.push('Poison');
  if (b.species==='Dragonborn'||race?.dragon||race?.colors) resist.push((b.species==='Gem Dragonborn'?gemElements:draconic)[pick(b,'dragon.type')]);
  if (race?.resist) resist.push(...race.resist);
  if (b.species==='Tiefling') resist.push(({Abyssal:'Poison',Chthonic:'Necrotic',Infernal:'Fire'})[pick(b,'tiefling.lineage')]);
  if (sorc?.level>=6&&(!classic(sorc)||Object.hasOwn(draconic,pick(b,'Sorcerer.dragon')))) resist.push(classic(sorc)?draconic[pick(b,'Sorcerer.dragon')]+' (spend 1 sorcery point for 1 hour)':pick(b,'Sorcerer.element'));
  if (pathLevel(b,'War Domain')>=17) {
    if(classicLevel(b,'Cleric'))resist.push('Nonmagical weapon bludgeoning / piercing / slashing');
    else resist.push('Bludgeoning','Piercing','Slashing');
  }
  if(pathLevel(b,'Oath of the Ancients')>=7&&classicLevel(b,'Paladin')||pathLevel(b,'School of Abjuration')>=14)resist.push('Spell damage');
  if (pathLevel(b,'Oath of the Ancients')>=7) resist.push('Necrotic','Psychic','Radiant');
  if (pathLevel(b,'Aberrant Sorcery')>=6||pathLevel(b,'Aberrant Mind')>=6||pathLevel(b,'Great Old One Patron')>=10||pathLevel(b,'The Great Old One')>=10||pathLevel(b,'Psi Warrior')>=10) resist.push('Psychic');
  if (pathLevel(b,'Celestial Patron')>=6||pathLevel(b,'The Celestial')>=6) resist.push('Radiant');
  if (pathLevel(b,'Circle of the Blighted')>=14) resist.push('Necrotic');
  if (pathLevel(b,'Abjurer')>=14) resist.push('Spell damage');
  if (b.classes.some(c=>!classic(c)&&c.name==='Druid'&&activeSubclass(c)&&c.level>=10)) resist.push(({Arid:'Fire',Polar:'Cold',Temperate:'Lightning',Tropical:'Poison'})[pick(b,'Druid.land')]);
  if (b.classes.some(c=>c.name==='Warlock'&&activeSubclass(c)&&c.level>=10)) resist.push(pick(b,'Warlock.resist'));
  const immune=[...race?.immune||[],...effects.immune];
  if(b.species==='Elf'||['High Elf','Wood Elf','Eladrin Elf','Half-Elf'].includes(b.species))immune.push('Magical sleep');
  if(pathLevel(b,'The Archfey')>=10)immune.push('Charmed');
  if(classicLevel(b,'Paladin')>=3)immune.push('Disease');
  if(classicLevel(b,'Monk')>=10||b.classes.some(c=>classic(c)&&c.name==='Druid'&&activeSubclass(c)&&c.level>=10))immune.push('Poison','Disease');
  revisedDefenses(b,revised,resist,immune);
  if (['Acid','Cold','Fire','Lightning','Thunder'].includes(stone)) resist.push(stone);
  if (pathLevel(b,'Winter Walker')) resist.push('Cold');
  if (pathLevel(b,'Oath of the Noble Genies')>=7) resist.push(pick(b,'Paladin.ward'));
  if (pathLevel(b,'Necromancer')||pathLevel(b,'Undead Patron')>=10) resist.push('Necrotic');
  if (pathLevel(b,'Banneret (2024)')>=18) immune.push('Charmed','Frightened');
  if (pathLevel(b,'Scion of the Three')) resist.push(allegiance[pick(b,'Rogue.allegiance')]?.[1]);
  if (pathLevel(b,'Vestige Patron')>=6) {
    const damage=vestigeDamage[pick(b,'Warlock.form')];
    if (damage) resist.push(damage+' (within 30 ft. of vestige)');
  }
  for (const type of benefits) if (['Acid','Cold','Fire','Lightning','Poison','Thunder'].includes(type)) resist.push(type);
  if (storm) resist.push(({Sea:'Lightning',Desert:'Fire',Tundra:'Cold'})[storm]);
  if (pathLevel(b,'Forge Domain')>=17) {immune.push('Fire');resist.push('Nonmagical bludgeoning / piercing / slashing in heavy armor');}
  else if (pathLevel(b,'Forge Domain')>=6) resist.push('Fire');
  if (pathLevel(b,'Oathbreaker')>=15) resist.push('Nonmagical bludgeoning / piercing / slashing');
  if (pathLevel(b,'Drakewarden')>=7&&pick(b,'Ranger.essence')) resist.push(pick(b,'Ranger.essence')+' (while drake is present)');
  if (pathLevel(b,'School of Necromancy')>=10||pathLevel(b,'The Undead')>=10) resist.push('Necrotic');
  if (pathLevel(b,'The Fathomless')>=6) resist.push('Cold');
  if (pathLevel(b,'The Genie')>=6) resist.push(({Dao:'Bludgeoning',Djinni:'Thunder',Efreeti:'Fire',Marid:'Cold'})[pick(b,'Warlock.genie')]);
  if (pathLevel(b,'Storm Sorcery')>=18) immune.push('Lightning','Thunder');
  else if (pathLevel(b,'Storm Sorcery')>=6) resist.push('Lightning','Thunder');
  if (pathLevel(b,'Circle of Spores')>=14) immune.push('Blinded / deafened / frightened / poisoned');
  if (pathLevel(b,'Order of the Mutant')>=7) immune.push('Poison damage and poisoned condition');
  if (pathLevel(b,'Alchemist')>=15) {resist.push('Acid','Poison');immune.push('Poisoned condition');}
  if (form) resist.push('Nonmagical bludgeoning / piercing / slashing (except silvered weapons)');
  return {level,scoreRows,scores,mods,pb,effects,feats,trained,ranks,health,ac,speed,initiative,passive,worn,weight,capacity:carry*15,penalty,armor,armorTrained,shield,
    bloodStat:hemocraftStat(b),form,model,song,benefits,revised,attuned:b.items.some(i=>i.attuned),
    slots:slotsFor(b),attackCount,spellStat,spellAttack,spellDc,grants,
    speedText:move.join(', '),defenses:[...[...new Set(resist.filter(Boolean))].map(s=>s+' resistance'),...immune.map(s=>s+' immunity')],senses};
}
