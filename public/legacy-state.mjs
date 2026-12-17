// Private campaign records. Reads of older campaigns are side-effect free.
// All dates use the existing campaign calendar's absolute zero-based days.
import { day } from './almanac.mjs';

export const holdings=['House','Business','Stronghold','Farm','Workshop'];
export const staffRoles=['Hireling','Follower','Employee'];
export const transport=['Mount','Cart','Ship'];
export const activities=['Gather','Craft','Work','Study language','Research','Train'];
export const awards=['Achievement','Title'];
export const collections=['estates','staff','fleet','projects','tournaments','mail','inscriptions','kin','events','titles','rules'];
export const legacyState=c=>c.legacy ?? Object.fromEntries(collections.map(k=>[k,[]]));
export const today=c=>Math.floor((c.world?.now || 0)/day);
export const languages=e=>String(e?.knownLanguages||'').split(/[,;\n]/).map(s=>s.trim().toLowerCase()).filter(Boolean);
export const understands=(e,language)=>languages(e).includes(language.trim().toLowerCase());
export const validDay=n=>Number.isSafeInteger(n) && n>=0 && n<360*9999;
export const person=(c,key)=>c.entries.find(e=>e.id===key && ['npc','character'].includes(e.type));
export const hero=(c,key)=>c.entries.find(e=>e.id===key && e.type==='character');
export const legacyFor=(c,member)=>{
  const e=hero(c,member?.characterId);
  if (!c.legacy || !e || (member.role && member.role!=='player')) return null;
  const book=legacyState(c);
  const own=r=>r.owner===e.id && r.shared;
  const result={
    mail:book.mail.filter(r=>r.owner===e.id && r.day<=today(c)).map(({name,body,from,day})=>({name,body,from,day})),
    inscriptions:book.inscriptions.filter(r=>r.shared && understands(e,r.language))
      .map(({name,language,body})=>({name,language,body})),
    titles:book.titles.filter(own).map(({name,day})=>({name,day})),
    houses:book.estates.filter(own).map(({name,level})=>({name,level})),
    rules:book.rules.filter(r=>r.shared).map(({name,body})=>({name,body})),
  };
  return Object.values(result).some(rows=>rows.length) ? result : null;
};

const key=s=>typeof s==='string' && /^[a-z0-9_][a-z0-9_.:-]{0,127}$/i.test(s);
const maybe=s=>s==='' || key(s);
const text=(s,n=4000)=>typeof s==='string' && s.length<=n;
const title=(s,max=180)=>text(s,max) && !!s.trim();
const num=(n,max=99999999,min=0)=>Number.isSafeInteger(n) && n>=min && n<=max;
const flag=s=>typeof s==='boolean';
const owned=r=>maybe(r.owner) && maybe(r.location);
const dated=r=>validDay(r.day);
const common=r=>key(r.id) && title(r.name);
const opponent=v=>key(v) && v!=='';
const consistentBracket=r=>{
  if (!Array.isArray(r.entrants) || r.entrants.length<2 || r.entrants.length>32 || !r.entrants.every(opponent) ||
      new Set(r.entrants).size!==r.entrants.length || !Array.isArray(r.wins) || r.wins.length>=r.entrants.length) return false;
  const queue=[...r.entrants];
  for(const winner of r.wins) {
    if (!queue.splice(0,2).includes(winner)) return false;
    queue.push(winner);
  }
  return true;
};
const schemas={
  estates:r=>holdings.includes(r.kind) && owned(r) && num(r.level,20) && num(r.income) &&
    text(r.product,120) && num(r.quantity,9999) && (!r.quantity || title(r.product,120)) &&
    validDay(r.last) && (r.ready===null || validDay(r.ready)) && flag(r.shared) && text(r.notes),
  staff:r=>staffRoles.includes(r.kind) && maybe(r.npc) && maybe(r.station) && maybe(r.owner) &&
    num(r.wage) && validDay(r.last) && text(r.notes),
  fleet:r=>transport.includes(r.kind) && owned(r) && num(r.capacity,99999) && num(r.load,r.capacity) &&
    num(r.integrity,100) && num(r.speed,999,1) && num(r.distance,999999999) && text(r.notes),
  projects:r=>activities.includes(r.kind) && key(r.owner) && maybe(r.station) && maybe(r.recipe) &&
    validDay(r.started) && dated(r) && r.day>=r.started && text(r.output,120) && num(r.quantity,9999,1) &&
    num(r.reward) && (r.finished===null || validDay(r.finished) && r.finished>=r.day) && text(r.notes),
  tournaments:r=>dated(r) && maybe(r.festival) && num(r.prize) && text(r.title,120) && consistentBracket(r),
  mail:r=>dated(r) && title(r.from) && key(r.owner) && title(r.body,8000),
  inscriptions:r=>title(r.language,120) && title(r.body,8000) && flag(r.shared),
  kin:r=>key(r.parent) && key(r.child) && r.parent!==r.child && key(r.link) && text(r.notes),
  events:r=>dated(r) && maybe(r.record) && text(r.body,8000),
  titles:r=>dated(r) && key(r.owner) && awards.includes(r.kind) && text(r.notes) && flag(r.shared),
  rules:r=>title(r.body,8000) && flag(r.shared),
};
// A person may belong to more than one house. Detect cycles across house
// boundaries too, without recursive descent through untrusted imports.
export function pedigree(rows) {
  const edges=new Map(), depth=new Map(), pending=new Map();
  for(const r of rows) {
    if (!edges.has(r.parent)) edges.set(r.parent,new Set());
    if (edges.get(r.parent).has(r.child)) throw Error('This parent and child are already linked.');
    edges.get(r.parent).add(r.child);
    pending.set(r.child,(pending.get(r.child)||0)+1);
    if (!pending.has(r.parent)) pending.set(r.parent,0);
  }
  const queue=[...pending.keys()].filter(k=>!pending.get(k));
  for (const k of queue) {
    if (!depth.has(k)) depth.set(k,0);
    for(const child of edges.get(k)||[]) {
      depth.set(child,Math.max(depth.get(child)||0,depth.get(k)+1));
      pending.set(child,pending.get(child)-1);
      if (!pending.get(child)) queue.push(child);
    }
  }
  if (queue.length!==pending.size) throw Error('A family tree cannot contain a cycle.');
  return depth;
}
export function validateLegacy(c) {
  if (c.legacy===undefined) return;
  const ids=new Set();
  for (const name of collections) {
    const rows=c.legacy?.[name];
    if (!Array.isArray(rows) || rows.length>2000) throw Error('Invalid campaign legacy list · '+name+'.');
    for (const r of rows) {
      if (!r || !common(r) || !schemas[name](r) || ids.has(r.id))
        throw Error('Invalid '+name+' record. Check names, amounts, dates and references.');
      ids.add(r.id);
    }
  }
  pedigree(c.legacy.kin);
}
