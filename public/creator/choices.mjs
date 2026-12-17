import {core,stats,skills,tools,games,instruments,styles,originFeats,boons,metamagic,invocations,backgrounds,species,draconic,giants,lineages,languages} from './catalog.mjs';
import {classFeatures,subclasses,progress,slotTable} from './progression.mjs';
import {gear} from './gear.mjs';
import {spells,spellIndex} from './spells.mjs';

export const pick=(b,key)=>b.picks[key]?.[0]||'';
export const many=(b,key)=>b.picks[key]||[];
export const levelOf=(b,name)=>b.classes.find(c=>c.name===name)?.level||0;
export const totalLevel=b=>b.classes.reduce((n,c)=>n+c.level,0);
export const baseClass=(name,level=1)=>({name,level,subclass:'',skills:[],expertise:[],masteries:[],cantrips:[],spells:[],book:[]});
export const activeSubclass=c=>c.level>=3&&c.subclass===core[c.name]?.subclass;
export const casterLevel=c=>core[c.name]?.stat==null||c.name==='Warlock'?0:
  ['Ranger','Paladin'].includes(c.name)?Math.ceil(c.level/2):c.level;
export const step=(c,column)=>progress[c.name]?.[column]?.[c.level-1]||0;
export const slotsFor=b=>slotTable[b.classes.reduce((n,c)=>n+casterLevel(c),0)]||[];
export function magicLimits(b,c) {
  const max=step(c,'pactLevel')||slotTable[casterLevel(c)]?.length||0;
  let cantrips=step(c,'cantrips');
  if (c.name==='Cleric'&&pick(b,'Cleric.order')==='Thaumaturge'||c.name==='Druid'&&pick(b,'Druid.order')==='Magician') cantrips++;
  return {max,prepared:step(c,'prepared'),cantrips,
    book:c.name==='Wizard'?6+2*(c.level-1):0,stat:core[c.name]?.stat};
}
// A learned Evocation spell can fill only one free award. Count the most
// restrictive awards first, including on an imported or copied spellbook.
export function savantProgress(c) {
  const earned=[],open=[];
  if (c.name==='Wizard'&&activeSubclass(c)) {
    const known=c.book.map(name=>spellIndex.get(name)).filter(s=>s?.level&&s.school==='Evocation'&&s.classes.includes('Wizard'))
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
export function magicalList(c,s) {
  return s.classes.includes(c.name)||c.name==='Bard'&&c.level>=10&&s.classes.some(k=>['Cleric','Druid','Wizard'].includes(k));
}
export function availableSpells(b,c) {
  const {max,cantrips}=magicLimits(b,c);
  if (!max&&!cantrips) return [];
  return spells.filter(s=>s.level<=max&&magicalList(c,s));
}
export function featuresOf(c,all=false) {
  const result=[];
  for (const [i,names] of (classFeatures[c.name]||[]).entries()) {
    const level=i+1;
    if (!all&&level>c.level) break;
    for (const name of names) if (name!=='Subclass feature') result.push({name,level});
    const [sub,table]=subclasses[c.name];
    if (sub===c.subclass) for (const name of table[level]||[]) result.push({name,level,sub:true});
    else if (names.includes('Subclass feature')) result.push({name:'Subclass feature',level,sub:true});
  }
  return result;
}
export function skillLimit(b,c) {
  if (c===b.classes[0]) return core[c.name]?.count||0;
  return ['Bard','Ranger','Rogue'].includes(c.name)?1:0;
}
export function expertiseLimit(c) {
  const levels={Bard:[2,9],Rogue:[1,6],Ranger:[2,9],Wizard:[2]}[c.name]||[];
  return levels.reduce((n,level)=>n+(c.level>=level?(level===2&&['Ranger','Wizard'].includes(c.name)?1:2):0),0);
}
export const masteryLimit=c=>step(c,'masteries')||(['Paladin','Ranger','Rogue'].includes(c.name)?2:0);
export const trainedWeapon=(b,item)=>!item?.mastery||item.group.startsWith('Simple')||b.classes.some((c,i)=>{
  if (i&&['Barbarian','Fighter','Ranger','Paladin'].includes(c.name)) return true;
  const type=core[c.name]?.weapon;
  return type==='martial'||type==='light'&&item.traits.includes('Light')||type==='finesse'&&/Light|Finesse/.test(item.traits)||
   c.name==='Cleric'&&pick(b,'Cleric.order')==='Protector'||c.name==='Druid'&&pick(b,'Druid.order')==='Warden';
});
export const masteryOptions=b=>gear.filter(g=>g.mastery&&trainedWeapon(b,g)).map(g=>g.name);
const spellNames=filter=>spells.filter(filter).map(s=>s.name);
const magicStats=stats.slice(3);
export const featLevels=c=>featuresOf(c).filter(f=>['Ability Score Improvement','Epic Boon'].includes(f.name)).map(f=>f.level);
export function featsOf(b) {
  const results=[];
  for (const c of b.classes) for (const level of featLevels(c)) {
    const key=c.name+'.feat'+level;
    results.push({key,level,name:pick(b,key),c});
  }
  return results;
}
export function originChoices(b) {
  const bg=backgrounds[b.background];
  const human=b.species==='Human';
  return [['background',bg?.feat||pick(b,'background.feat')],['human',human?pick(b,'human.feat'):''],
    ['warlock',levelOf(b,'Warlock')>=2&&many(b,'Warlock.invocations').includes('Lessons of the First Ones')?pick(b,'warlock.feat'):''],
    ...featsOf(b).map(f=>[f.key,f.name])].filter(([,n])=>originFeats.includes(n));
}
export function chosenFeats(b) {
  const found=[...originChoices(b).map(([,name])=>name),...featsOf(b).map(f=>f.name)];
  for (const c of b.classes) {
    if (c.name==='Fighter'||['Ranger','Paladin'].includes(c.name)&&c.level>=2) found.push(pick(b,c.name+'.style'));
    if (c.name==='Fighter'&&c.level>=7&&activeSubclass(c)) found.push(pick(b,'Fighter.extraStyle'));
  }
  return [...new Set(found.filter(Boolean))];
}
export function learnedSkills(b) {
  const trained=[...b.classes.flatMap(c=>c.skills),...many(b,'background.skills')];
  if (b.species==='Human') trained.push(pick(b,'human.skill'));
  if (b.species==='Elf') trained.push(pick(b,'elf.skill'));
  if (levelOf(b,'Barbarian')>=3) trained.push(pick(b,'Barbarian.skill'));
  if (b.classes.some(c=>c.name==='Bard'&&activeSubclass(c))) trained.push(...many(b,'Bard.bonus'));
  for (const [prefix,name] of originChoices(b)) if (name==='Skilled') trained.push(...many(b,prefix+'.skilled'));
  return [...new Set(trained)].filter(k=>skills.includes(k));
}
export function expertiseOptions(b,c) {
  return learnedSkills(b).filter(k=>c.name!=='Wizard'||['arcana','history','investigation','medicine','nature','religion'].includes(k));
}
export function featOptions(b,c,level) {
  const options=['Ability Score Improvement',...originFeats];
  if (!b.settings.featRules||b.classes.some(x=>x.name==='Fighter'||['Ranger','Paladin'].includes(x.name)&&x.level>=2)) options.push(...styles);
  if (!b.settings.featRules||level>=4) options.push('Grappler');
  if (!b.settings.featRules||level===19||totalLevel(b)>=19) options.push(...boons);
  return options;
}
export function invocationOptions(b,c) {
  const selected=many(b,'Warlock.invocations');
  const damage=c.cantrips.some(n=>spellIndex.get(n)?.roll);
  const attack=c.cantrips.some(n=>spellIndex.get(n)?.attack);
  return Object.entries(invocations).filter(([, [level,req]])=>c.level>=level&&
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
    if (feat==='Skilled') choice('skilled','Skill or tool proficiencies',[...skills,...tools,...instruments,...games],3);
    if (feat!=='Magic Initiate') return;
    const source=prefix==='background'&&backgrounds[b.background]?.school;
    if (!source) choice('school','Spell list',['Cleric','Druid','Wizard']);
    const cls=source||pick(b,prefix+'.school');
    choice('stat','Spellcasting ability',magicStats);
    if (cls) {
      choice('cantrips','Cantrips',spellNames(s=>s.level===0&&s.classes.includes(cls)),2);
      choice('spell','Level 1 spell',spellNames(s=>s.level===1&&s.classes.includes(cls)));
    }
  };
  const bg=backgrounds[b.background];
  if (b.background) {
    add('Background','Skills','background.skills','Background skills',skills,2);
    if (!bg) add('Background','Feat','background.feat','Origin feat',originFeats,1,true);
    if (!bg||b.background==='Soldier') add('Background','Skills','background.tool','Tool proficiency',bg?games:[...tools,...instruments,...games],1,!bg);
    origin('Background','Feat','background',bg?.feat||pick(b,'background.feat'));
  }
  const race=(key,title,values,limit=1)=>add('Species',b.species,key,title,values,limit);
  switch (b.species) {
    case 'Dragonborn':race('dragon.type','Draconic ancestry',Object.keys(draconic));break;
    case 'Elf':
      race('elf.lineage','Elven lineage',Object.keys(lineages).slice(0,3));
      race('elf.stat','Lineage spellcasting',magicStats);
      race('elf.skill','Keen Senses',['insight','perception','survival']);
      if (pick(b,'elf.lineage')==='High Elf') race('elf.cantrip','Wizard cantrip',spellNames(s=>!s.level&&s.classes.includes('Wizard')));
      break;
    case 'Gnome':race('gnome.lineage','Gnomish lineage',['Forest Gnome','Rock Gnome']);race('gnome.stat','Lineage spellcasting',magicStats);break;
    case 'Goliath':race('giant.power','Giant ancestry',giants);break;
    case 'Human':
      race('human.skill','Skillful',skills);race('human.feat','Versatile',originFeats);
      origin('Species','Human','human',pick(b,'human.feat'));break;
    case 'Tiefling':race('tiefling.lineage','Fiendish legacy',Object.keys(lineages).slice(3));race('tiefling.stat','Legacy spellcasting',magicStats);break;
  }
  if (b.species&&!Object.hasOwn(species,b.species)) add('Species','Homebrew','species.traits','Species traits',[],10,true,true);
  add('Species','Languages','languages','Languages in addition to Common',languages,2,true);
  for (const c of b.classes) {
    const n=c.name,l=c.level,first=c===b.classes[0],sub=activeSubclass(c);
    const more=(feature,k,title,options,limit=1,custom=false,optional=false)=>add(n,feature,n+'.'+k,title,options,limit,custom,optional);
    const magic=magicLimits(b,c);
    const cantripList=cls=>spellNames(s=>!s.level&&s.classes.includes(cls));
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
      if (l>=2) more('Wild Shape','forms','Known forms',['Badger','Cat','Rat','Wolf','Spider','Panther','Giant Rat','Riding Horse','Weasel','Mastiff',
        ...(l>=4?['Ape','Black Bear','Crocodile','Reef Shark']:[]),...(l>=8?['Brown Bear','Dire Wolf','Eagle','Giant Eagle','Owl','Raven']:[])],l>=8?8:l>=4?6:4,true,true);
    }
    if (n==='Monk'&&first) more('Core','tool','Tool or instrument',[...tools.slice(0,17),...instruments]);
    if (n==='Fighter'||l>=2&&['Paladin','Ranger'].includes(n)) {
      const other=n==='Paladin'?['Blessed Warrior']:n==='Ranger'?['Druidic Warrior']:[];
      more('Fighting Style','style','Fighting style',[...styles,...other],1,true);
      if (other.includes(pick(b,n+'.style'))) more('Fighting Style','cantrips','Cantrips',cantripList(n==='Ranger'?'Druid':'Cleric'),2);
    }
    if (n==='Fighter'&&sub&&l>=7) more('Additional Fighting Style','extraStyle','Second style',styles.filter(s=>s!==pick(b,'Fighter.style')),1,true);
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
      const inv=many(b,'Warlock.invocations');
      const damaging=c.cantrips.filter(k=>spellIndex.get(k)?.roll);
      if (inv.includes('Agonizing Blast')) more('Eldritch Invocations','agonizing','Agonizing Blast cantrip',damaging);
      if (inv.includes('Eldritch Spear')) more('Eldritch Invocations','spear','Eldritch Spear cantrip',damaging.filter(k=>/feet|ft\./i.test(spellIndex.get(k).range)));
      if (inv.includes('Repelling Blast')) more('Eldritch Invocations','repelling','Repelling Blast cantrip',c.cantrips.filter(k=>spellIndex.get(k)?.attack));
      if (inv.includes('Pact of the Tome')) {
        more('Eldritch Invocations','tome','Book of Shadows cantrips',spellNames(s=>!s.level),3);
        more('Eldritch Invocations','rituals','Book of Shadows rituals',spellNames(s=>s.level===1&&s.ritual),2);
      }
      if (inv.includes('Lessons of the First Ones')) {
        add(n,'Eldritch Invocations','warlock.feat','Origin feat',originFeats);
        origin(n,'Eldritch Invocations','warlock',pick(b,'warlock.feat'));
      }
      for (const level of [6,7,8,9]) if (l>=level*2-1)
        more('Mystic Arcanum (level '+level+' spell)','arcanum'+level,'Level '+level+' arcanum',spellNames(s=>s.level===level&&s.classes.includes(n)));
      if (sub&&l>=10) more('Fiendish Resilience','resist','Resistance',['Acid','Bludgeoning','Cold','Fire','Lightning','Necrotic','Piercing','Poison','Psychic','Slashing','Thunder']);
    }
    if (n==='Wizard') {
      const book=level=>c.book.filter(name=>spellIndex.get(name)?.level===level);
      if (l>=18) for (const level of [1,2]) more('Spell Mastery','mastery'+level,'Level '+level+' spell',book(level).filter(name=>spellIndex.get(name)?.time==='Action'));
      if (l>=20) more('Signature Spells','signature','Signature spells',book(3),2);
    }
    for (const level of featLevels(c)) {
      const key=n+'.feat'+level;
      const feature=level===19?'Epic Boon':'Ability Score Improvement';
      const name=pick(b,key);
      add(n,feature,key,'Level '+level+' feat',featOptions(b,c,level),1,true);
      if (name==='Ability Score Improvement') {
        add(n,feature,key+'.first','First +1',stats);
        add(n,feature,key+'.second','Second +1',stats);
      } else if (name==='Grappler'||boons.includes(name))
        add(n,feature,key+'.first','Increase by 1',name==='Grappler'?stats.slice(0,2):name==='Boon of Spell Recall'?magicStats:stats);
      origin(n,feature,key,name);
    }
  }
  return defs;
}
