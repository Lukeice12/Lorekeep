import {originalPath} from './original-paths.mjs';
import {bookGroup,included} from './source-groups.mjs';
import {backgrounds,core} from './catalog.mjs';
import {ancestryRules} from './ancestries.mjs';
import {ruleForFeat,additionalFeatRules,baseFeat} from './feats.mjs';
import {extraSubclasses} from './subclasses.mjs';
import {spellIndex} from './spells.mjs';
import {classic,basePath,forEdition} from './classic.mjs';
import {features} from './rule-index.mjs';
const openFeats=new Set(features.filter(([year,type])=>year===24&&type==='Feat').map(r=>r[2]));
const basic14=new Set(['Dragonborn (2014)','Hill Dwarf','High Elf','Rock Gnome','Half-Elf','Half-Orc','Lightfoot Halfling','Human (2014)','Tiefling (2014)']);
const addedSpecies=new Set(['Mountain Dwarf','Wood Elf','Eladrin Elf','Variant Human','Variant Aasimar','Stout Halfling']);
const extraOrigins=new Set(['Criminal / Spy','Folk Hero','Haunted One','Noble (2014)','Sage (2014)','Soldier (2014)']);
const baseOrigins=new Set(['Acolyte','Criminal','Sage','Soldier']);
export function originSource(kind,name){
  if(kind==='species'){
    if(basic14.has(name))return 'basic14';
    if(addedSpecies.has(name))return 'free';
    const row=ancestryRules[name];
    return row?bookGroup(row.source)||'extended14':'basic24';
  }
  if(name==='Acolyte (2014)')return 'basic14';
  if(extraOrigins.has(name)||name==='Custom Background')return 'free';
  if(baseOrigins.has(name))return 'basic24';
  const bg=backgrounds[name];
  return bookGroup(bg?.source)||(bg?.older?'core14':'core24');
}
export function classSource(c){
  if(c.name==='Artificer')return classic(c)?'extended14':'extended24';
  if(c.name==='Blood Hunter')return 'critical';
  return classic(c)?'basic14':'basic24';
}
export function pathSource(c,name){
  if(c.name==='Artificer'&&classic(c))return classSource(c);
  if(name===(basePath(c)||core[c.name]?.subclass))return classSource(c);
  if(c.name==='Blood Hunter')return 'critical';
  const earlier=originalPath({...c,subclass:name});
  if(earlier)return bookGroup(earlier.source)||'core14';
  return bookGroup(extraSubclasses[c.name]?.[name]?.source)||'core24';
}
export function featSource(name){
  if(name==='Grappler (2014)')return 'basic14';
  if(openFeats.has(baseFeat(name)))return 'basic24';
  if(name==='Firearm Specialist')return 'critical';
  if(name==='Svirfneblin Magic'||name==='Elemental Adept')return 'free';
  return bookGroup(ruleForFeat(name)?.source)||(Object.hasOwn(additionalFeatRules,name)?'extended14':'core24');
}
export function spellGroup(s){
  if(s.legacy&&s.source?.startsWith('SRD'))return 'basic14';
  return bookGroup(s.source)||'basic24';
}
export const includeSpell=(sources,s)=>included(sources,spellGroup(s))||
  s.source==='Elemental Evil Player’s Companion'&&included(sources,'extended14');
export function showSpell(b,c,s){
  if(b.settings.sources==='starter'&&!classic(c)&&s.source==='2014 basic rules')return false;
  return includeSpell(b.settings.sources,s);
}
export function visibleChoices(b,d){
  const s=b.settings.sources;
  if(!s||s==='all')return d;
  if(!/(?:\.feat\d*|\.style|\.extraStyle|\.feats)$/.test(d.key)){
    if(!d.options?.length||!spellIndex.has(d.options[0])||!d.options.every(n=>spellIndex.has(n)))return d;
    const c=b.classes.find(c=>c.name===d.section)||b.classes[0];
    return {...d,options:d.options.filter(n=>showSpell(b,c,forEdition(c,spellIndex.get(n)))||b.picks[d.key]?.includes(n))};
  }
  if(d.key==='Blood Hunter.style'||/\.(?:style|extraStyle)$/.test(d.key)&&b.classes.some(c=>c.name===d.section&&classic(c)))return d;
  return {...d,options:d.options.filter(n=>included(s,featSource(n))||n==='Ability Score Improvement'||b.picks[d.key]?.includes(n))};
}
export function showClass(settings,name){
  return included(settings.sources,classSource({name,edition:+settings.rules}));
}
