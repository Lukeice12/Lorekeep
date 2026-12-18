// A row can have an optional identity shared by the spellbook, equipment, or
// features and its attack shortcut. IDs are local to the character, never URLs.
import { parseDice } from './dice-model.mjs';
import {validPowers} from './authored-powers.mjs';
import {validEnchantment} from './enchantment.mjs';

export const actionTimes = {action:'Action',bonus:'Bonus action',reaction:'Reaction',other:'Other'};
export const collections = {inventory:'item',spellbook:'spell',features:'action',attacks:'attack'};
const choices = {
  save:['strength','dexterity','constitution','intelligence','wisdom','charisma'],
  kind:['weapon','item','spell','action','unarmed'],
  mode:['melee','ranged','other'], activation:Object.keys(actionTimes),
  recovery:['short','long','manual'],
};
const lengths={catalog:80,craft:120,base:120,damageType:60,range:80,description:6000,duration:100,components:100,school:60,
  source:120,category:100,rarity:60,material:400,area:90,casting:160,tags:250,attunement:300,properties:400,book:120};
const flags=['customized','mastery','proficient','concentration','ritual','autoEquip','managed','emptyMagic','granted','atWill','isContainer','canAttune','magic','consumable','canEquip','legacy','alwaysPrepared'];
const numeric={bundleSize:[1,999999],hit:[-999,999],dc:[1,999],stat:[1,6],bonus:[-999,999],shortRecover:[1,999],restValue:[0,999],shortMinimum:[1,999],costCp:[0,999999999],armor:[0,999],strength:[0,99],chargeMax:[1,999],chargesUsed:[0,999],capacity:[0,999999],ability:[1,6],castAt:[0,9]};
const plain=(s,n)=>typeof s==='string' && s.length<=n && !/[\x00-\x1f\x7f]/.test(s);
export function validStoredSpell(s){
  if(!s||Object.getPrototypeOf(s)!==Object.prototype||!plain(s.name,120)||!s.name.trim()||
    !Number.isInteger(s.level)||s.level<1||s.level>5)return false;
  const {name,level,...roll}=s;
  return Object.keys(roll).every(k=>['damage','damageType','hit','dc','save','legacy'].includes(k))&&validMeta(roll);
}
export function validMeta(meta) {
  if (!meta || typeof meta!=='object' || Object.getPrototypeOf(meta)!==Object.prototype) return false;
  if ('chargesUsed' in meta&&(!meta.chargeMax||meta.chargesUsed>meta.chargeMax)) return false;
  for (const [k,v] of Object.entries(meta)) {
    if(k==='powers'){
      if(!validPowers(v,meta))return false;
    }else if(k==='enchant'){
      if(!['weapon','item'].includes(meta.kind)||!validEnchantment(v)||meta.catalog)return false;
    }else if(k==='storedSpells'){
      if(!Array.isArray(v)||v.length>5||!v.every(validStoredSpell)||!meta.chargeMax||
        v.reduce((sum,s)=>sum+s.level,0)!==(meta.chargesUsed||0))return false;
    } else if (k==='catalog') {
      if (typeof v!=='string'||!/^(14|24)-[a-z0-9-]{1,77}$/.test(v)) return false;
    } else if (k==='ref'||k==='freeRef'||k==='container') {
      if (typeof v!=='string' || !/^[a-z][a-z0-9-]{1,48}$/.test(v)) return false;
    } else if (k==='weight') {
      if (!Number.isFinite(v) || v<0 || v>99999) return false;
    } else if (Object.hasOwn(choices,k)) {
      if (!choices[k].includes(v)) return false;
    } else if (flags.includes(k)) {
      if (typeof v!=='boolean') return false;
    } else if (Object.hasOwn(numeric,k)) {
      if (!Number.isSafeInteger(v) || v<numeric[k][0] || v>numeric[k][1]) return false;
    } else if (Object.hasOwn(lengths,k)) {
      if (k==='description' ? !plain(typeof v==='string'?v.replace(/[\n\r\t]/g,' '):v,lengths[k]) : !plain(v,lengths[k])) return false;
    } else if (k==='damage') {
      if (!plain(v,16) || !v) return false;
      try {
        const d=parseDice(v);
        if ((d.count?d.formula:String(d.mod))!==v) return false;
      } catch {return false;}
    } else return false;
  }
  return true;
}

export const collection=(sheet,list)=>list==='attacks'?sheet.attacks:sheet.details?.[list];
export function relatedRow(sheet,list,row) {
  if (!Object.hasOwn(collections,list)) return;
  const item=collection(sheet,list)?.[row];
  if (!item) return;
  const ref=item.meta?.ref;
  if (list==='attacks' && ref) {
    for (const source of ['inventory','spellbook','features']) {
      const index=collection(sheet,source)?.findIndex(r=>r.meta?.ref===ref) ?? -1;
      if (index>=0) return {list:source,row:index,item:collection(sheet,source)[index],index:row,attack:item};
    }
  }
  const index=list==='attacks'?row:ref?sheet.attacks?.findIndex(a=>a.meta?.ref===ref)??-1:-1;
  return {list,row,item,index,attack:sheet.attacks?.[index]};
}
export function asAttack(item) {
  const m=item.meta||{};
  return {name:item.name,hit:m.hit??null,dc:m.dc??null,damage:m.damage||'',range:m.range||'',
    notes:(item.notes||'').replace(/\s+/g,' ').trim().slice(0,400).trimEnd().toWellFormed(),...(m.ref?{meta:{ref:m.ref}}:{})};
}
export function hasRoll(row) {
  return row && (Number.isSafeInteger(row.hit)||Number.isSafeInteger(row.dc)||!!row.damage);
}
export function calculatedHit(sheet,m) {
  const score=sheet.scores?.[m?.stat-1];
  if (!Number.isInteger(score) || (m.proficient && !Number.isInteger(sheet.proficiency))) return;
  const hit=Math.floor((score-10)/2)+(m.proficient?sheet.proficiency:0)+(m.bonus||0);
  if (Number.isInteger(hit) && Math.abs(hit)<=999) return hit;
}
// A merged sheet may still share rows with either input. Copy only the rows
// whose calculated modifier actually changed, including their attack buttons.
export function refreshBonuses(sheet) {
  const linked=new Map();
  for (const list of Object.keys(collections)) {
    const items=collection(sheet,list);
    if (!items) continue;
    let updated;
    for (const [i,row] of items.entries()) {
      const m=row.meta;
      const hit=linked.get(m?.ref)??calculatedHit(sheet,m);
      if (hit==null) continue;
      const loose=list==='attacks';
      if (!loose && m.ref) linked.set(m.ref,hit);
      if (hit===(loose?row.hit:m.hit)) continue;
      updated??=items.slice();
      updated[i]=loose?{...row,hit}:{...row,meta:{...m,hit}};
    }
    if (!updated) continue;
    if (list==='attacks') sheet.attacks=updated;
    else sheet.details={...sheet.details,[list]:updated};
  }
}
// Reconcile the legacy full editor with the named shortcuts. An attack-only
// edit should not lose homebrew information, a source rename, or long notes.
export function reconcileLinks(before, sheet) {
  for (const [index,attack] of (sheet.attacks||[]).entries()) {
    const ref=attack.meta?.ref;
    if (!ref) continue;
    const link=relatedRow(sheet,'attacks',index);
    const old=before.attacks?.find(a=>a.meta?.ref===ref);
    if (!old) continue;
    const item=link.item;
    // Typing over a calculated bonus in the full editor switches to Manual.
    // Keep an updated formula received through the linked-sheet preview.
    if (attack.hit!==old.hit && item.meta?.stat &&
        (link.list==='attacks'||item.meta.hit!==attack.hit)) {
      delete item.meta.stat;
      delete item.meta.proficient;
      delete item.meta.bonus;
    }
    if (link.list==='attacks') continue;
    for (const field of ['name','notes']) {
      if (attack[field]!==old[field]) {
        if (asAttack(item)[field]!==attack[field]) item[field]=attack[field];
      } else if (item[field] != null) attack[field]=asAttack(item)[field];
    }
    for (const field of ['hit','dc','damage','range']) {
      if (attack[field]===old[field]) continue;
      if (attack[field]==null||attack[field]==='') delete item.meta[field];
      else item.meta[field]=attack[field];
    }
  }
}
