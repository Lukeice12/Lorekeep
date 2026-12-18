import {classes,skills,stats,label,originFeats,tools,games,instruments,species,core} from './catalog.mjs';
import {subclassAt,supportsClassic} from './classic.mjs';
import {subclassesFor} from './choices.mjs';
import {ruleForFeat} from './feats.mjs';
import {spellIndex} from './spells.mjs';
import {effectLabels,wordEffects,validBrew} from './brew-rules.mjs';

export const trainingOptions=[...new Set([...tools,...games,...instruments])].sort();
export const brewSummary=v=>{
  if(v.brew==='Species')return v.size+' · '+v.speed+' ft. walking speed';
  if(v.brew==='Background')return 'Custom background · '+(v.skills.length||'Choose')+' skills';
  if(v.brew==='Subclass')return v.base+' · 20'+v.year+' · '+v.parts.length+' grants';
  return 'Bonus feat · Level '+v.min+'+';
};
export function partSummary(p){
  if(p.kind==='effect'){
    const v=p.value;
    const amt=wordEffects.includes(p.what)?label(v):['fly','swim','climb','vision'].includes(p.what)?v+' ft.':(v>0?'+':'')+v;
    return effectLabels[p.what]+' · '+amt;
  }
  if(p.kind==='spell')return [p.name,stats[p.stat],spellIndex.get(p.name)?.level===0?'Cantrip':
    {free:'One free cast per long rest',atWill:'At will',slot:'Always prepared'}[p.cast]].join(' · ');
  const m=p.meta;
  return [p.name,m.mode&&stats[m.stat-1]+' attack',m.save&&label(m.save)+' save',m.damage,m.damageType,
    p.max&&({pb:'Proficiency',ability:stats[m.stat-1]+' modifier'}[p.max]||p.max)+' uses',
    p.max&&({short:'Short rest',long:'Long rest',manual:'Manual'})[m.recovery]].filter(Boolean).join(' · ');
}
export function brewProblem(v){
  if(!validBrew(v))return 'Check the name, description, grants and levels. Give each feature its own name.';
  if(v.brew==='Subclass'){
    if(!classes.includes(v.base)||v.year===14&&!supportsClassic(v.base))return 'Choose an available class and printing.';
    const c={name:v.base,level:20,edition:v.year===14?2014:undefined};
    if(subclassesFor(v.base,c).includes(v.name)||core[v.base].subclass===v.name)return 'Give this subclass a distinct name to keep the printed rules separate.';
    const min=subclassAt(c);
    if(v.parts.some(p=>p.level<min))return 'This class chooses a subclass at level '+min+'. Set the first grant to that level or later.';
  }
  if(v.brew==='Species'&&Object.hasOwn(species,v.name))return 'Give your species a distinct name to keep the printed rules separate.';
  if(v.brew==='Background'&&(v.skills.some(n=>!skills.includes(n))||v.tool&&!trainingOptions.includes(v.tool)||v.feat&&!originFeats.includes(v.feat)))
    return 'Choose valid starting skills, training and an origin feat.';
  if(v.brew==='Feat'&&ruleForFeat(v.name))return 'This feat already exists. Use a distinct name for your version.';
  for(const p of v.parts){
    if(p.kind==='effect'&&['expert','skill'].includes(p.what)&&!skills.includes(p.value))return 'Choose a skill for each training effect.';
    if(p.kind==='spell'&&!spellIndex.has(p.name))return 'Choose a spell from the suggestions for '+p.name+'.';
  }
  return '';
}
