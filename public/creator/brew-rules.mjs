// Rules from a private library are plain data. No expressions, code, HTML,
// arbitrary field paths, character references, remote URLs or saved counters.
import {validMeta} from '../sheet-links.mjs';
export const brewTypes=['Subclass','Species','Background','Feat'];
export const effectLabels={
  hp:'Maximum HP',hpLevel:'HP per character level',ac:'Armor Class',initiative:'Initiative',passive:'Passive Perception',
  speed:'Walking speed bonus',fly:'Flying speed',climb:'Climbing speed',swim:'Swimming speed',vision:'Darkvision',
  str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma',
  skill:'Skill proficiency',expert:'Expertise',armor:'Armor training',weapon:'Weapon training',tool:'Other training',
  language:'Language',resist:'Damage resistance',sense:'Sense'
};
export const scoreKeys=['str','dex','con','int','wis','cha'];
export const wordEffects=['skill','expert','armor','weapon','tool','language','resist','sense'];
const plain=o=>!!o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const number=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const label=(s,n=120)=>typeof s==='string'&&s.length<=n&&!!s.trim()&&!/[\x00-\x1f\x7f]/.test(s)&&!Object.hasOwn(Object.prototype,s);
const prose=(s,len)=>typeof s==='string'&&s.length<=len&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s);
const validLevel=n=>number(n,1,20);
function validPart(p){
  if(!plain(p)||!validLevel(p.level))return false;
  if(p.kind==='effect'){
    if(!exact(p,['kind','level','what','value'])||typeof p.what!=='string'||!Object.hasOwn(effectLabels,p.what))return false;
    if(wordEffects.includes(p.what)){
      if(!label(p.value,80))return false;
      if(p.what==='armor')return ['Light armor','Medium armor','Heavy armor','Shields'].includes(p.value);
      return true;
    }
    const distance=['fly','climb','swim','vision'].includes(p.what);
    return number(p.value,distance?1:-100,distance||p.what==='hp'?999:100);
  }
  if(p.kind==='spell')return exact(p,['kind','level','name','stat','cast'])&&label(p.name)&&
    number(p.stat,0,5)&&['slot','free','atWill'].includes(p.cast);
  if(p.kind!=='feature'||!exact(p,['kind','level','name','meta','max'])||!label(p.name)||
    !(number(p.max,0,999)||p.max==='pb'||p.max==='ability')||!validMeta(p.meta))return false;
  const m=p.meta;
  return Object.keys(m).every(k=>['description','activation','recovery','stat','mode','damage','damageType','range','save'].includes(k))&&
    (!p.max||m.recovery)&&(!(m.save||m.mode||p.max==='ability')||m.stat)&&!(m.save&&m.mode)&&
    (!m.mode||['melee','ranged'].includes(m.mode))&&!!(m.description?.trim()||m.damage||m.mode||m.save||p.max);
}
const common=['brew','name','source','description','parts'];
export function validBrew(v){
  if(!plain(v)||!brewTypes.includes(v.brew)||!label(v.name,100)||!(v.source===''||label(v.source,100))||
    !prose(v.description,4000)||!Array.isArray(v.parts)||v.parts.length>40||!v.parts.every(validPart)||
    !v.parts.length&&!v.description.trim()||JSON.stringify(v).length>60000)return false;
  const names=v.parts.filter(p=>p.kind==='feature').map(p=>p.name.toLowerCase());
  if(names.includes(v.name.toLowerCase())||new Set(names).size!==names.length)return false;
  if(v.brew==='Species')return exact(v,[...common,'speed','size'])&&number(v.speed,0,999)&&['Small','Medium','Large'].includes(v.size);
  if(v.brew==='Subclass')return exact(v,[...common,'base','year'])&&label(v.base,40)&&[14,24].includes(v.year);
  if(v.brew==='Background')return exact(v,[...common,'skills','tool','feat','equipment'])&&
    Array.isArray(v.skills)&&v.skills.length<=2&&new Set(v.skills).size===v.skills.length&&v.skills.every(s=>label(s,40))&&
    (v.tool===''||label(v.tool))&&(v.feat===''||label(v.feat))&&prose(v.equipment,2000);
  return exact(v,[...common,'min'])&&validLevel(v.min);
}
export const brewSlot=v=>v.brew==='Subclass'?'Subclass · '+v.base:v.brew==='Feat'?'Feat · '+v.name.toLowerCase():v.brew;
export const validBrews=rows=>Array.isArray(rows)&&rows.length<=32&&rows.every(validBrew)&&
  new Set(rows.map(brewSlot)).size===rows.length;
export function selectedBrew(b,v){
  if(v.brew==='Species')return b.species===v.name;
  if(v.brew==='Background')return b.background==='Custom Background';
  if(v.brew==='Subclass')return b.classes.some(c=>c.name===v.base&&c.subclass===v.name&&v.year===(c.edition===2014?14:24));
  return v.brew==='Feat';
}
export const brewLevel=(b,v)=>v.brew==='Subclass'?b.classes.find(c=>c.name===v.base)?.level||0:b.classes.reduce((n,c)=>n+c.level,0);
export const selectedBrews=b=>(b.brews||[]).filter(v=>selectedBrew(b,v));
export function activeBrews(b){
  if(!b.brews?.length)return [];
  return selectedBrews(b).map(v=>({rule:v,level:brewLevel(b,v)}))
    .filter(({rule,level})=>level>=(rule.min||1))
    .map(({rule,level})=>({rule,level,parts:rule.parts.filter(p=>p.level<=level)}));
}
export function brewBonuses(b){
  const out=Object.create(null);
  for(const {parts} of activeBrews(b))for(const p of parts){
    if(p.kind!=='effect')continue;
    const k=p.what;
    if(wordEffects.includes(k))(out[k]??=[]).push(p.value);
    else if(['fly','climb','swim','vision'].includes(k))out[k]=Math.max(out[k]||0,p.value);
    else out[k]=(out[k]||0)+p.value;
  }
  return out;
}
export function brewFeatures(b,r,add){
  for(const {rule,parts} of activeBrews(b)){
    const source=rule.brew==='Subclass'?rule.base:rule.brew;
    const row=add(rule.name,{description:rule.description,category:rule.brew,book:rule.source||'Homebrew'},source);
    // The core class may already have reserved a row for the chosen path.
    if(rule.brew==='Subclass'&&row?.name===rule.name)Object.assign(row.meta,{source,description:rule.description,category:rule.brew,book:rule.source||'Homebrew'});
    for(const p of parts){
      if(p.kind!=='feature')continue;
      const m={...p.meta,book:rule.source||'Homebrew',category:'Homebrew'};
      const mod=r.mods[m.stat-1]??0;
      if(p.max)m.max=p.max==='pb'?Math.max(1,r.pb):p.max==='ability'?Math.max(1,mod):p.max;
      if(m.mode)Object.assign(m,{proficient:true,hit:r.pb+mod});
      if(m.save)m.dc=8+r.pb+mod;
      // 'stat' drives the attack recalculator. Refer to the source
      // ability separately for save effects and ability-sized pools.
      if(m.stat&&!m.mode){m.ability=m.stat;delete m.stat;}
      add(p.name,m,rule.name);
    }
  }
}
