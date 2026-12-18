import {draftEnchantment} from '../enchantment.mjs';
import {thirdChoices,thirdSchool,translatePath} from './original-paths.mjs';
import {included} from './source-groups.mjs';
import {originSource,pathSource,showSpell,visibleChoices} from './source-list.mjs';
import {customizeHeritage} from './custom-origin.mjs';
import {castDice} from '../dice-model.mjs';
import {mark} from '../beyond-sync.mjs';
import {classDice} from '../rest-rules.mjs';
import {defaultSettings,storyKeys} from './schema.mjs';
import {profileValue} from '../sheet-profile.mjs';
import {backgroundForBuilder} from '../sheet-background.mjs';
import {classes,core,backgrounds,suggested,skills,stats,giants,styles,games,boons,standardArray} from './catalog.mjs';
import {spellIndex,canonicalSpell} from './spells.mjs';
import {ruleForFeat} from './feats.mjs';
import {originFeats} from './catalog.mjs';
import {subclassesFor,savantSchool} from './choices.mjs';
import {classic,supportsClassic,subclassAt,basePath,forEdition} from './classic.mjs';
import {earlierOrigin,allocateOrigin} from './heritage.mjs';
import {importedPath} from './legacy-paths.mjs';
import {ancestryFor,availableSizes} from './ancestries.mjs';
import {many,baseClass,featLevels,skillLimit,masteryLimit,expertiseLimit,expertiseOptions,magicLimits,availableSpells,descriptors,masteryOptions,totalLevel,savantProgress} from './choices.mjs';
import {derive,newItem,lookup,takePack,suggestedPack,scoreSummary} from './mechanics.mjs';

export const blankSix=(value=0)=>Array(6).fill(value);
const match=(set,key)=>set.find(n=>n.replaceAll('’',"'").toLowerCase()===key?.replaceAll('’',"'").toLowerCase());
export function blankDraft() {
  return {
    version:1,name:'',classes:[],settings:{...defaultSettings},picks:{},method:'array',base:[...standardArray],origin:blankSix(),adjust:blankSix(),override:blankSix(null),
    hitRolls:{},hpBonus:0,hpOverride:null,acBonus:0,speedBonus:0,initBonus:0,passiveBonus:0,castBonus:0,dcBonus:0,proficiencyBonus:0,
    background:'',species:'',size:'Medium',sourceClass:false,sourceOrigin:false,legacy:false,languages:'',lifestyle:'',gender:'',enemies:'',organizations:'',
    items:[],coins:{},story:{},xp:0,
  };
}
// Track only the parts that inform a build. A roll, a portrait change or
// damage during editing can be merged on the live record without losing HP.
export function buildMark(sheet={}) {
  const d=sheet.details||{};
  const {features,hitDice,slots,pact,inspiration,rollChoices,restMax,...identity}=d;
  return mark([sheet.id,sheet.name,sheet.classLevel,sheet.species,sheet.scores,sheet.speed,sheet.proficiency,sheet.initiativeBonus,
    sheet.ac,sheet.passive,sheet.maxHp,restMax,sheet.build,sheet.attacks,sheet.beyondSync?.id,identity,
    features?.map(({uses,...f})=>f),Object.entries(slots||{}).map(([k,s])=>[k,s.max]),pact?.max,pact?.level]);
}
export function rollStat() {
  const rolls=Array.from({length:4},()=>castDice('1d6').total);
  const omit=rolls.indexOf(Math.min(...rolls));
  return {rolls,omit,total:rolls.reduce((n,r,i)=>i===omit?n:n+r,0)};
}
export function selectBackground(b,name) {
  if(b.brews)b.brews=b.brews.filter(v=>v.brew!=='Background');
  if(name==='Custom Background') b.customBackground={name:'',feature:'',summary:'',benefit:'',equipment:''};
  else delete b.customBackground;
  b.background=name;
  for (const k of Object.keys(b.picks)) if (k.startsWith('background.')) delete b.picks[k];
  const bg=backgrounds[name];
  if(!earlierOrigin(b)) allocateOrigin(b,bg);
  if (!bg) return;
  const taken=[...b.classes.flatMap(c=>c.skills),...customizeHeritage(b).skills,...['species.skill','human.skill','elf.skill'].flatMap(k=>many(b,k))];
  b.picks['background.skills']=bg.skills.filter(k=>!taken.includes(k));

}
export function selectSpecies(b,name) {
  if(b.brews)b.brews=b.brews.filter(v=>v.brew!=='Species'||v.name===name);
  b.species=name;
  b.size=availableSizes(name)[0];
  if (earlierOrigin(b)) allocateOrigin(b);
  for (const k of Object.keys(b.picks)) if (/^(giant|gnome|dragon|human|elf|tiefling|species|variant)\./.test(k)) delete b.picks[k];
}
export function setRules(b,value) {
  b.settings.rules=value;
  b.settings.recovery=value==='2014'?'half':'all';
  if(!b.legacy)allocateOrigin(b,backgrounds[b.background]);
  if(earlierOrigin(b)&&!backgrounds[b.background]?.feat)delete b.picks['background.feat'];
}
export function changeEdition(b,c,value) {
  if(!supportsClassic(c?.name)||classic(c)===(value==='2014'))return;
  const corePath=c.subclass===(basePath(c)||core[c.name].subclass);
  if(value==='2014') c.edition=2014;else delete c.edition;
  if(c.level<subclassAt(c))c.subclass='';
  else if(corePath)c.subclass=basePath(c)||core[c.name].subclass;
  else c.subclass=translatePath(c.subclass,value==='2014');
  // Drop only picks that have no corresponding feature in this rule set.
  // Leave over-limit spell and skill choices visible for explicit review.
  const allowed=new Set(descriptors(b).filter(d=>d.section===c.name).map(d=>d.key));
  for (const k of Object.keys(b.picks))if(k.startsWith(c.name+'.')&&!allowed.has(k))delete b.picks[k];
  if(!masteryLimit(c))c.masteries=[];
  if(!expertiseLimit(c))c.expertise=[];
}
export function addClass(b,name,level=1) {
  if (!classes.includes(name)||b.classes.some(c=>c.name===name)||totalLevel(b)+level>20) return;
  const c=baseClass(name,level);
  if(!b.legacy&&earlierOrigin(b)&&supportsClassic(name))c.edition=2014;
  b.classes.push(c);
  if (b.classes.length===1 && b.method==='array'&&!b.legacy) b.base=[...suggested[name]];
  return c;
}
export function removeClass(b,index) {
  const [removed]=b.classes.splice(index,1);
  if (!removed) return;
  if(b.brews)b.brews=b.brews.filter(v=>v.brew!=='Subclass'||v.base!==removed.name);
  for (const k of Object.keys(b.picks)) if (k.startsWith(removed.name+'.')) delete b.picks[k];
  for (const k of Object.keys(b.hitRolls)) if (k.startsWith(removed.name+'.')) delete b.hitRolls[k];
}
export function spellProblems(b,c) {
  const set=new Set(availableSpells(b,c).map(s=>s.name));
  const bad={cantrips:[],spells:[],book:[]};
  const school=thirdSchool(c);let unrestricted=school?.limit;
  for (const key of Object.keys(bad)) for (const name of c[key]) {
    const s=forEdition(c,spellIndex.get(name));
    if (!set.has(name)||!s||(!s.level)!==(key==='cantrips')||key==='book'&&c.name!=='Wizard'||
        c.name==='Wizard'&&key==='spells'&&!c.book.includes(name)) bad[key].push(name);
    else if(school&&key==='spells'&&!school.schools.includes(s.school)&&unrestricted--<=0)bad.spells.push(name);
  }
  return bad;
}
// Cleanup is explicit when lowering a level. The draft keeps choices until
// the user elects to prune invalid picks or raises the level again.
export function pruneChoices(b,c) {
  const bad=spellProblems(b,c),limits=magicLimits(b,c);
  for (const key of Object.keys(bad))
    c[key]=c[key].filter(n=>!bad[key].includes(n)).slice(0,key==='book'?200:key==='cantrips'?limits.cantrips:limits.prepared);
  c.skills=c.skills.filter(s=>core[c.name].skills.includes(s)).slice(0,skillLimit(b,c));
  c.masteries=c.masteries.filter(s=>masteryOptions(b).includes(s)).slice(0,masteryLimit(c));
  c.expertise=c.expertise.filter(s=>expertiseOptions(b,c).includes(s)).slice(0,expertiseLimit(c));
  for (const d of descriptors(b).filter(d=>d.section===c.name))
    b.picks[d.key]=many(b,d.key).filter(x=>d.options.includes(x)||d.custom&&b.settings.homebrew).slice(0,d.limit);
}
export function normalizeChoices(b) {
  const keys=new Set(descriptors(b).map(d=>d.key));
  for (const k of Object.keys(b.picks)) if (!keys.has(k)||!b.picks[k].length) delete b.picks[k];
  for (const c of b.classes) if (c.level<subclassAt(c)) c.subclass='';
}
// Beyond exposes selected class options by their display names. Read only
// choices available to this class at this level, never the description prose.
function readCriticalOptions(b,c,options,known){
  if(c.name!=='Blood Hunter'&&!['Gunslinger','Way of the Cobalt Soul'].includes(c.subclass))return;
  const normalize=s=>s.toLowerCase().replaceAll("'",'’').replace(/\s*\((?:cr|legacy)\)$/,'')
    .replace(/^(?:hunter’s bane|hemocraft(?: ability)?|blood maledict|crimson rite|fighting style|otherworldly patron|trick shot|mutagen|formula|mystical erudition)\s*[:·–-]\s*/,'').trim();
  const selected=options.map(normalize),features=known.map(normalize);
  for(const d of descriptors(b)){
    if(d.section!==c.name||!/^Blood Hunter\.(?:ability|curses|style|rites|patron|formulas|form)$|^Fighter\.shots$|^Monk\.(?:erudition|languages)$/.test(d.key))continue;
    const labels=d.key.startsWith('Monk.')?selected:[...selected,...features];
    const matches=labels.map(label=>d.options.find(option=>{
      const value=normalize(option);
      if(value===label)return true;
      if(d.key==='Blood Hunter.patron')return 'the '+value===label;
      if(d.key==='Blood Hunter.form')return value+' form'===label;
      return d.key==='Blood Hunter.ability'&&label==='hunter’s bane ('+value+')';
    })).filter(Boolean);
    if(matches.length)b.picks[d.key]=[...new Set(matches)].slice(0,d.limit);
  }
}
// A raw import carries option labels and the source of each spell, but not a
// full set of builder picks. Restore unambiguous species choices only.
function readSpeciesOptions(b,d){
  if(!['Variant Human','Half-Elf','High Elf','Elf','Gnome','Tiefling','Dragonborn','Dragonborn (2014)'].includes(b.species))return;
  const labels=(d.origins?.options||[]).map(n=>n.replace(/^(?:Elven Lineage|Gnomish Lineage|Fiendish Legacy|Draconic Ancestry|Keen Senses|Skillful|Skill Versatility|Extra Language|Cantrip)\s*[:·–-]\s*/i,''));
  const trainedElsewhere=new Set([...(d.origins?.skills||[]),...(d.origins?.background||[])]);
  const innate=(d.spellbook||[]).filter(s=>!s.meta?.customized&&s.meta?.source===b.species);
  const keys=['species.skill','species.language','species.cantrip','elf.skill','elf.lineage','elf.stat','gnome.lineage','gnome.stat','tiefling.lineage','tiefling.stat','dragon.type'];
  const read=(spec)=>{
    if(!spec)return;
    const sources=spec.key.endsWith('.cantrip')?innate.filter(s=>!s.level).map(s=>canonicalSpell(s.name)):labels;
    const matches=[...new Set(sources.map(n=>match(spec.options,n)).filter(n=>n&&!trainedElsewhere.has(n)))];
    if(matches.length&&matches.length<=spec.limit)b.picks[spec.key]=matches;
  };
  for(const spec of descriptors(b))if(keys.includes(spec.key))read(spec);
  if(b.picks['elf.lineage']?.[0]==='High Elf')read(descriptors(b).find(d=>d.key==='elf.cantrip'));
  const explicit=many(b,'species.language');
  if(explicit.length){
    b.picks.languages=many(b,'languages').filter(n=>!explicit.includes(n));
    if(!b.picks.languages.length)delete b.picks.languages;
  }
}
function readClasses(b,sheet) {
  const d=sheet.details||{},origin=d.origins;
  const older=new Set((d.features||[]).filter(f=>f.meta?.legacy&&!f.meta?.customized&&ruleForFeat(f.name+' (2014)')).map(f=>f.name));
  const canonical=name=>older.has(name)?name+' (2014)':name;
  const known=d.features?.map(f=>canonical(f.name))||[];
  const granted=(origin?.feats||[]).map(canonical);
  const trained=skills.filter(k=>d.skills?.[k]?.rank>=1);
  const style=[...granted,...known].filter(n=>styles.includes(n));
  const learned=new Set([backgrounds[b.background]?.feat]),chosen=new Set();
  // Always-prepared spells come from class features, oaths or another grant.
  // They do not occupy the ordinary preparation or cantrip choices.
  const spells=(d.spellbook||[]).filter(s=>!s.meta?.customized&&!s.meta?.alwaysPrepared);
  for (const group of classDice(sheet)) {
    const name=match(classes,group.name),c=addClass(b,name,group.max);
    if (!c) continue;
    const cls=core[c.name], hint=origin?.classes.find(a=>a.name===name||name==='Blood Hunter'&&/^Blood Hunter \(CR\)$/i.test(a.name));
    if(hint?.edition===2014&&supportsClassic(name))c.edition=2014;
    if (c.level>=subclassAt(c)) {
      const provided=hint?.subclass||'';
      const short=n=>importedPath(name,n);
      const options=subclassesFor(c.name,c);
      c.subclass=options.find(n=>n===provided)||options.find(n=>short(n)===short(provided))||provided||
        options.find(n=>known.some(k=>short(k)===short(n)))||'';
    }
    const list=origin?.skills?.length?origin.skills:trained;
    c.skills=list.filter(k=>cls.skills.includes(k)&&!chosen.has(k)).slice(0,skillLimit(b,c));
    for (const k of c.skills) chosen.add(k);
    c.expertise=trained.filter(k=>d.skills[k].rank===2).slice(0,expertiseLimit(c));
    c.masteries=masteryOptions(b).filter(n=>(origin?.options||[]).some(opt=>opt.startsWith(n+' ('))||known.some(f=>f.endsWith('('+n+')'))).slice(0,masteryLimit(c));
    readCriticalOptions(b,c,origin?.options||[],known);
    if (name==='Fighter'||['Paladin','Ranger','Blood Hunter'].includes(name)&&c.level>=2) {
      // The service can list feat choices in reverse order. A style chosen
      // as an advancement remains independent from the class feature.
      const first=name==='Blood Hunter'?b.picks[name+'.style']?.[0]||style[0]:
        style.find(n=>n==='Great Weapon Fighting'&&c.masteries.includes('Greatsword'))||style[0];
      if (first) {b.picks[name+'.style']=[first];learned.add(first);}
    }
    const feats=Array.from(new Set([...granted,...known])).filter(x=>(ruleForFeat(x)||styles.includes(x))&&!learned.has(x));
    for (const l of featLevels(c)) {
      const feat=feats.shift();
      if (feat) {b.picks[name+'.feat'+l]=[feat];learned.add(feat);}
    }
    const limits=magicLimits(b,c);
    const options=new Set(availableSpells(b,c).map(s=>s.name));
    for (const spell of spells) {
      if(b.species&&spell.meta?.source===b.species&&!hint?.book.includes(spell.name))continue;
      const s=lookup(spell.name,spellIndex);
      if (!s||!options.has(s.name)) continue;
      if (hint?.book.length&&!hint.book.includes(spell.name)) continue;
      if (!s.level) {if (c.cantrips.length<limits.cantrips) c.cantrips.push(s.name);continue;}
      if (name==='Wizard') c.book.push(s.name);
      const ready=hint?.book.length?hint.spells.includes(spell.name):spell.prepared!==false;
      if (ready&&c.spells.length<limits.prepared) c.spells.push(s.name);
    }
    for (const k of ['spells','cantrips','book']) c[k]=Array.from(new Set(c[k]));
  }
  const bg=backgrounds[b.background];
  const opted=granted.filter(n=>originFeats.includes(n)&&n!==bg?.feat);
  if (!bg?.feat&&opted.length&&(!classic(b.classes[0])||bg?.featChoices||!['Human','Variant Human'].includes(b.species))) b.picks['background.feat']=[opted.shift()];
  if (b.species==='Human'&&opted.length) b.picks['human.feat']=[opted.shift()];
  if (b.species==='Variant Human'){
    const options=descriptors(b).find(d=>d.key==='species.feat')?.options||[];
    const candidates=granted.filter(n=>options.includes(n)&&!learned.has(n));
    const born=opted.shift()||(candidates.length===1&&candidates[0]);
    if(born){b.picks['species.feat']=[born];learned.add(born);}
  }
  const additional=[...new Set([...opted,...granted.filter(n=>n!=='Ability Score Improvement'&&
    (ruleForFeat(n)||styles.includes(n))&&!learned.has(n))])];
  if (additional.length) b.picks['extra.feats']=additional.slice(0,30);
  const bgSkills=origin?.background?.length?[...origin.background]:[...(bg?.skills||[]).filter(s=>trained.includes(s)&&!chosen.has(s)),
    ...trained.filter(s=>!chosen.has(s)&&!bg?.skills.includes(s))];
  if (bgSkills.length) b.picks['background.skills']=bgSkills.slice(0,2);
  if (b.background==='Soldier'&&!d.backgroundInfo?.tools) {
    const game=games.find(g=>d.proficiencies?.toLowerCase().includes(g.toLowerCase()));
    if (game) b.picks['background.tool']=[game];
  }
  if (b.species==='Goliath') {
    const power=giants.find(s=>[...known,...(origin?.options||[])].some(n=>match([s],n)));
    if (power) b.picks['giant.power']=[power];
  }
}
function reconcileEdits(b,sheet,newLink) {
  const d=sheet.details||{};
  // Carry actual sheet adjustments forward, including DM corrections,
  // rather than folding them into a newly rolled base score or granting HP.
  if (!b.classes.length) return;
  const baseScores=newLink&&d.gearScores;
  const scoreRows=baseScores?scoreSummary(b):derive(b,sheet).scoreRows;
  scoreRows.forEach((s,i)=>{
    const actual=(baseScores||sheet.scores)?.[i];
    if (actual==null||s.total===actual) return;
    if (b.override[i]!=null) b.override[i]=actual;
    else b.adjust[i]+=actual-s.total;
  });
  const result=derive(b,sheet);
  if (sheet.proficiency!=null) b.proficiencyBonus+=sheet.proficiency-result.pb;
  const r=derive(b,sheet);
  const delta=(key,actual,computed)=>{
    if (Number.isInteger(actual)&&Number.isInteger(computed)) b[key]+=actual-computed;
  };
  delta('acBonus',sheet.ac,r.ac);
  delta('initBonus',sheet.initiativeBonus,r.initiative);
  delta('passiveBonus',sheet.passive,r.passive);
  delta('speedBonus',parseInt(sheet.speed,10),r.speed);
  delta('castBonus',d.spellAttack,r.spellAttack);
  delta('dcBonus',d.spellDc,r.spellDc);
  const old=d.restMax??sheet.maxHp;
  if (old!=null) {
    if (b.hpOverride!=null) b.hpOverride=old;
    else b.hpBonus+=old-r.health.max;
  }
}
export const carriedItems=sheet=>(sheet.details?.inventory||[]).map((r,i)=>({
  ...draftEnchantment(r),...(r.meta?.catalog?{catalog:r.meta.catalog}:{}),...(r.meta?.craft?{craft:r.meta.craft}:{}),
  ...newItem(r.name,r.quantity??1,!!r.equipped),from:i,attuned:!!r.attuned,notes:r.notes||'',weight:r.meta?.weight??null,
}));
export function draftFrom(sheet) {
  if (!sheet) return blankDraft();
  const d=sheet.details||{},o=d.origins;
  const b={...blankDraft(),...structuredClone(sheet.build||{}),name:sheet.name||'',background:backgroundForBuilder(sheet),species:sheet.species||'',
    size:d.size||sheet.build?.size||'Medium',xp:d.xp||0,coins:{...d.coins},
    story:Object.fromEntries(storyKeys.filter(k=>profileValue(sheet,k)!=null).map(k=>[k,profileValue(sheet,k)])),
    items:carriedItems(sheet)};
  for (const k of ['gender','organizations','enemies','lifestyle']) if (d[k]!=null) b[k]=d[k];
  if(b.background==='Custom Background')b.customBackground=Object.fromEntries(['name','feature','summary','benefit','equipment']
    .map(k=>[k,d.backgroundInfo?.custom&&d.backgroundInfo?.name===d.background?d.backgroundInfo[k]||'':'']));
  b.settings={...defaultSettings,...o?.settings,...sheet.build?.settings};
  if (d.wallet?.ignoreWeight!=null) b.settings.ignoreCoins=d.wallet.ignoreWeight;
  if (sheet.build) {
    // A replacement import or the quick editor can change a character's
    // class independently of Manage. Don't reopen a discarded class list.
    const changed=classDice(sheet);
    if (changed.length!==b.classes.length||changed.some((v,i)=>v.name.toLowerCase()!==b.classes[i].name.toLowerCase())) {
      return draftFrom({...sheet,build:undefined});
    }
    for (const [i,v] of changed.entries()) b.classes[i].level=v.max;
  }
  if (!sheet.build) {
    b.method='manual';b.legacy=true;b.sourceClass=b.sourceOrigin=true;
    b.base=stats.map((_,i)=>o?.base?.[i]??d.gearScores?.[i]??sheet.scores?.[i]??10);
    b.override=[...(o?.override||blankSix(null))];
    if (o?.increases?.reduce((a,v)=>a+v,0)===3) b.origin=[...o.increases];
    const langs=(d.languages||'').split(/[,;\n]+/).map(x=>x.trim()).filter(x=>x&&!/^(Common|Thieves[’'] Cant|Druidic)$/i.test(x));
    b.picks.languages=langs.slice(0,2).filter(s=>s.length<=120);
    b.languages=langs.filter(s=>!b.picks.languages.includes(s)).join(', ');
    b.settings.recovery=d.hitRecovery||'all';
    readClasses(b,sheet);
    if(classic(b.classes[0])) {b.settings.rules='2014';b.settings.recovery=d.hitRecovery||'half';}
    readSpeciesOptions(b,d);
  } else {
    // Toggling preparation on the sheet must survive reopening Manage.
    for (const c of b.classes) {
      if (c.name!=='Wizard') {
        c.spells=c.spells.filter(name=>!d.spellbook?.some(s=>canonicalSpell(s.name)===name&&s.meta?.managed&&!s.meta.granted&&s.prepared===false));
        continue;
      }
      // Retain the selected order. A Wizard's learned list can have a
      // different order from the spells prepared today.
      c.spells=[...new Set([...c.spells,...c.book])].filter(name=>{
        const row=d.spellbook?.find(s=>canonicalSpell(s.name)===name);
        const shared=row?.meta?.granted||b.classes.some(other=>other!==c&&other.spells.includes(name));
        return shared?c.spells.includes(name):row?.prepared===true;
      });
    }
  }
  if (d.backgroundInfo?.name===d.background&&d.background&&sheet.build?.background!==b.background) {
    const info=d.backgroundInfo;
    // Only restore choices the builder actually offers for this origin.
    // Free-form descriptions like "one gaming set" are not selections.
    const choices={'background.tool':info.tools,'background.languages':info.languages,
      'background.local':info.feature,'background.feat':info.feat};
    for (const spec of descriptors(b)) {
      const source=choices[spec.key];
      if (!source) continue;
      const selected=source.split(/[,;\n]/).map(s=>match(spec.options,s.trim())).filter(Boolean);
      if (selected.length) b.picks[spec.key]=[...new Set(selected)].slice(0,spec.limit);
    }
  }
  reconcileEdits(b,sheet,!sheet.build);
  return b;
}

export function suggest(b) {
  const first=b.classes[0];
  if (!first) return;
  if (!b.background) {
    const bg=({Barbarian:'Soldier',Bard:'Criminal',Cleric:'Acolyte',Druid:'Sage',Fighter:'Soldier',Monk:'Criminal',
    Artificer:'Sage','Blood Hunter':'Soldier',Paladin:'Soldier',Ranger:'Criminal',Rogue:'Criminal',Sorcerer:'Sage',Warlock:'Acolyte',Wizard:'Sage'})[first.name];
    const candidate=earlierOrigin(b)?bg==='Criminal'?'Criminal / Spy':bg+' (2014)':bg;
    const next=[candidate,...Object.keys(backgrounds)].find(n=>Object.hasOwn(backgrounds,n)&&included(b.settings.sources,originSource('background',n)));
    if(next)selectBackground(b,next);
  }
  if (!b.species) {
    const next=[earlierOrigin(b)?'Human (2014)':'Human','Human','Human (2014)'].find(n=>included(b.settings.sources,originSource('species',n)));
    if(next)selectSpecies(b,next);
  }
  const inherited=customizeHeritage(b).skills;
  const background=backgrounds[b.background];
  if(!b.legacy&&background?.skills.length&&inherited.length)
    b.picks['background.skills']=many(b,'background.skills').filter(k=>!background.skills.includes(k)||!inherited.includes(k));
  const used=new Set([...many(b,'background.skills'),...b.classes.flatMap(c=>c.skills),...inherited,
    ...['species.skill','human.skill','elf.skill'].flatMap(k=>many(b,k))]);
  const fill=(arr,count,values,used)=>{for (const v of values) {
    if (arr.length>=count) break;
    if (arr.includes(v)||used?.has(v)) continue;
    arr.push(v);used?.add(v);
  }};
  for (const c of b.classes) {
    if (c.level>=subclassAt(c)&&!c.subclass) c.subclass=subclassesFor(c.name,c).find(n=>included(b.settings.sources,pathSource(c,n)))||'';
    fill(c.skills,skillLimit(b,c),core[c.name].skills,used);
    const limits=magicLimits(b,c);
    const spells=availableSpells(b,c).filter(s=>showSpell(b,c,s)).sort((a,v)=>v.level-a.level||Number(!!v.attack)-Number(!!a.attack));
    fill(c.cantrips,limits.cantrips,spells.filter(s=>s.level===0).map(s=>s.name));
    if (c.name==='Wizard') {
      for (const cap of savantProgress(c).open) {
        const free=spells.find(s=>s.level&&s.level<=cap&&s.school===savantSchool(c)&&!c.book.includes(s.name));
        if (free) c.book.push(free.name);
      }
      const extra=savantProgress(c).earned.length;
      for (let l=1;l<=c.level;l++) {
        const max=Math.min(9,Math.ceil(l/2));
        fill(c.book,4+2*l+extra,spells.filter(s=>s.level&&s.level<=max).map(s=>s.name));
      }
    }
    const grants=derive(b).grants;
    fill(c.spells,limits.prepared,thirdChoices(c,spells).filter(s=>s.level&&(!limits.book||c.book.includes(s.name))&&!grants.some(g=>g.name===s.name)).map(s=>s.name));
  }
  for (let pass=0;pass<4;pass++) {
    for (const d of descriptors(b)) {
      if (d.optional) continue;
      // Replacements depend on the primary artisan tool and on tool
      // choices granted by an origin feat. Resolve those first.
      if (d.key==='Artificer.replacements'&&pass<2) continue;
      const arr=b.picks[d.key]??=[];
      let opts=visibleChoices(b,d).options;
      if(arr.length<d.limit&&['background.tool','background.replacement','background.extra','species.tool'].includes(d.key)){
        const {training,languages}=derive(b).trained;
        const known=new Set([...training.split(', '),...languages.split(', ')]);
        const untrained=opts.filter(t=>!known.has(t));
        if(untrained.length>=d.limit-arr.length)opts=untrained;
      }
      if(/\.(?:language|languages|extraLanguages)$|^languages$/.test(d.key)){
        const prior=new Set(['Common',...customizeHeritage(b).languages,...Object.entries(b.picks).filter(([k])=>k!==d.key&&/\.(?:language|languages|extraLanguages)$|^languages$/.test(k)).flatMap(([,v])=>v)]);
        opts=opts.filter(t=>!prior.has(t));
      }
      if (d.key==='species.cantrip'&&b.species==='Khoravar') opts=['Friends',...opts];
      if (d.key==='species.cantrip'&&b.species==='Lorwyn-Shadowmoor Elf') opts=['Thorn Whip',...opts];
      if (d.key==='elf.cantrip'&&opts.includes('Prestidigitation')) opts=['Prestidigitation',...opts];
      if(/^(?:species|elf|human|background)\.(?:cantrips?|spell)$/.test(d.key)&&arr.length<d.limit){
        const known=new Set([...b.classes.flatMap(c=>[...c.cantrips,...c.spells]),...derive(b).grants.map(g=>g.name)]);
        // High elves start with Prestidigitation, then may exchange it at a rest.
        if(d.key==='elf.cantrip')known.delete('Prestidigitation');
        opts=[...opts.filter(x=>!known.has(x)),...opts.filter(x=>known.has(x))];
      }
      if (['human.feat','warlock.feat','species.feat'].includes(d.key)) opts=[...opts.includes('Skilled')?['Skilled']:[],...opts.filter(k=>k!==backgrounds[b.background]?.feat)];
      if (/\.(?:style|extraStyle)$/.test(d.key)) {
        const taken=new Set(Object.entries(b.picks).filter(([k])=>k!==d.key&&/\.(?:style|extraStyle|feat\d+)$/.test(k)).flatMap(([,v])=>v));
        opts=(opts.includes('Defense')?['Defense',...opts]:opts).filter(value=>!taken.has(value));
      }
      if (/^Bard\.(?:discoveries|secrets\d+)$/.test(d.key)&&b.classes.some(c=>classic(c)&&c.name==='Bard')) {
        const used=new Set(Object.entries(b.picks).filter(([k])=>k!==d.key&&/^Bard\.(?:discoveries|secrets\d+)$/.test(k)).flatMap(([,v])=>v));
        opts=opts.filter(s=>!used.has(s));
      }
      if (d.key.endsWith('.first')||d.key.endsWith('.second')) {
        const r=derive(b);
        opts=opts.filter(k=>r.scores[stats.indexOf(k)]<20).sort((x,y)=>r.scores[stats.indexOf(y)]-r.scores[stats.indexOf(x)]);
      }
      const expertise=d.key==='Ranger.canny'||d.key.endsWith('.expert');
      if(expertise)opts=opts.filter(k=>!b.classes.some(c=>c.expertise.includes(k)));
      fill(arr,d.limit,opts,!expertise&&opts.some(k=>skills.includes(k))?used:null);
    }
  }
  for (const c of b.classes) {
    const existing=new Set([...many(b,'Ranger.canny'),...b.classes.filter(x=>x!==c).flatMap(x=>x.expertise)]);
    fill(c.expertise,expertiseLimit(c),expertiseOptions(b,c).filter(k=>!existing.has(k)));
    const limits=magicLimits(b,c);
    const available=availableSpells(b,c).filter(s=>showSpell(b,c,s));
    fill(c.cantrips,limits.cantrips,available.filter(s=>!s.level).map(s=>s.name));
    // A suggested ability increase can unlock more prepared spells after
    // the initial list was chosen. Keep the existing picks, fill only gaps.
    if(c.spells.length<limits.prepared){
      const grants=new Set(derive(b).grants.map(g=>g.name));
      const eligible=available.filter(s=>s.level&&(!limits.book||c.book.includes(s.name))&&!grants.has(s.name));
      fill(c.spells,limits.prepared,thirdChoices(c,eligible).sort((a,v)=>v.level-a.level).map(s=>s.name));
    }
  }
  if (!b.sourceClass) takePack(b,'class',suggestedPack(b,first));
  if (!b.sourceOrigin) takePack(b,'background',0);
  // Use the final inventory, after styles, ability increases and package
  // choices. A multiclass character only receives the first class's gear.
  const known=new Set(b.classes.flatMap(c=>c.masteries));
  for(const c of b.classes)if(c.masteries.length<masteryLimit(c)){
    const allowed=masteryOptions(b);
    const owned=b.items.filter(i=>i.quantity&&allowed.includes(i.name));
    const preferred=[...owned.filter(i=>i.equipped),...owned.filter(i=>!i.equipped)].map(i=>i.name);
    fill(c.masteries,masteryLimit(c),[...preferred,...allowed],known);
  }
}
