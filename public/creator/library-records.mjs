// Bookmarks name a built-in rule. Personal templates are opt-in copies of
// single rows, never entire character records or the campaign that owns them.
import {validBrew} from './brew-rules.mjs';
import {validMeta,calculatedHit,hasRoll,asAttack} from '../sheet-links.mjs';
import {mark} from '../beyond-sync.mjs';
import {catalogItem,catalogMeta} from './armory.mjs';

const plain=o=>!!o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const number=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const safe=(s,max,multi=false)=>typeof s==='string'&&s.length<=max&&
  !(multi?/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(s);
export const shelfTypes={inventory:['weapon','item'],features:['action'],spellbook:['spell']};
export const rowKind={inventory:'Equipment',features:'Feature',spellbook:'Spell'};
// Only reusable rules belong in a template. Never save notes, the creator,
// current charges/uses, inventory links, sheet identifiers or sync metadata.
const baseFields=['kind','category','base','range','damage','damageType','description','activation','mode','source',
  'stat','proficient','bonus','hit','save','dc','ability','recovery','shortRecover','shortMinimum','restValue','isContainer',
  'chargeMax','capacity','magic','consumable','canAttune','canEquip','legacy','armor','strength','weight','costCp','bundleSize',
  'duration','components','ritual','concentration','school','material','area','casting','attunement','rarity','properties','book'];
const fields=[...baseFields,'powers','enchant'];
// Old shelves use this digest as their key. Appending two empty array
// entries would change every saved rule's identity, including spells.
const signature=meta=>(meta.powers||meta.enchant?fields:baseFields).map(k=>meta[k]);
export const recordId=record=>record.brew?'brew-'+mark(record):record.link||'copy-'+mark(record.meta.catalog?
  [record.list,record.name,record.meta.catalog]:[record.list,record.name,record.level,record.max,signature(record.meta)]);
// A catalog copy keeps its nickname and an edition-specific public rule ID.
// Resolve everything else on this device, including attunement and charges.
export const templateMeta=record=>record.meta.catalog?catalogMeta(catalogItem(record.meta.catalog)):record.meta;
export function validRecord(record) {
  if(record?.brew)return !!validBrew(record);
  if(exact(record,['link']))return safe(record.link,210)&&/^(class|subclass|background|species|feat|spell|gear):.+/.test(record.link);
  if(!plain(record)||typeof record.list!=='string'||!Object.hasOwn(shelfTypes,record.list))return false;
  const {name,list,meta}=record;
  const keys=['list','name','meta'];
  if(list==='spellbook'){if(!number(record.level,9))return false;keys.push('level');}
  if(list==='features'){if(!number(record.max,999))return false;keys.push('max');}
  if(!exact(record,keys)||!safe(name,120)||!name.trim()||!validMeta(meta)||!shelfTypes[list].includes(meta.kind))return false;
  if(Object.hasOwn(meta,'catalog')){
    const item=catalogItem(meta.catalog);
    return list==='inventory'&&!!item&&!item.service&&exact(meta,['kind','catalog'])&&catalogMeta(item).kind===meta.kind;
  }
  return Object.keys(meta).every(k=>fields.includes(k));
}
export function templateFrom(list,row){
  if(!Object.hasOwn(shelfTypes,list)||!row?.name)return;
  const prior=row.meta||{};
  if(prior.kind==='unarmed')return;
  if(list==='inventory'&&prior.catalog){
    const item=catalogItem(prior.catalog);
    if(!item||item.service)return;
    const record={list,name:row.name,meta:{kind:catalogMeta(item).kind,catalog:item.id}};
    if(validRecord(record))return record;
    return;
  }
  const meta=Object.fromEntries(fields.filter(k=>prior[k]!=null).map(k=>[k,prior[k]]));
  meta.kind||=list==='inventory'?'item':shelfTypes[list][0];
  const record={list,name:row.name,meta};
  if(list==='spellbook')record.level=row.level||0;
  if(list==='features')record.max=row.max||0;
  if(validRecord(record))return meta.powers||meta.enchant?structuredClone(record):record;
}
export function templatesOf(sheet){
  const found=new Map();
  for(const list of Object.keys(shelfTypes)){
    for(const row of sheet?.details?.[list]||[]){
      const record=templateFrom(list,row);
      if(record)found.set(recordId(record),record);
    }
  }
  return [...found.values()];
}
export function freshCopy(record,sheet){
  if(!validRecord(record)||record.link||record.brew)throw Error('Choose a reusable entry from the library.');
  const {list,name}=record,meta=record.meta.catalog?templateMeta(record):{...structuredClone(record.meta),customized:true};
  const value={name,meta};
  if(list==='inventory')Object.assign(value,{quantity:1,equipped:false,attuned:false});
  if(list==='spellbook'){
    Object.assign(value,{level:record.level,prepared:true});
    const ability=['strength','dexterity','constitution','intelligence','wisdom','charisma'].indexOf(sheet.details?.spellAbility)+1;
    if(ability){
      if(meta.hit!=null&&(meta.proficient||meta.ability))meta.stat=ability;
      meta.ability=ability;
      if(meta.dc!=null&&sheet.details.spellDc)meta.dc=sheet.details.spellDc;
    }
  }
  if(list==='features'&&record.max)Object.assign(value,{max:record.max,uses:0});
  if(meta.hit!=null)meta.hit=calculatedHit(sheet,meta)??meta.hit;
  const pin=hasRoll(meta)&&((list==='inventory'&&meta.kind==='weapon')||(list==='spellbook'&&meta.hit!=null)||list==='features');
  return {list,value,pin};
}
export function includeCopies(sheet,records=[]){
  for(const record of records){
    const {list,value,pin}=freshCopy(record,sheet);
    const used=new Set([...Object.keys(shelfTypes).flatMap(k=>sheet.details[k]||[]),...sheet.attacks].map(r=>r.meta?.ref));
    let i=1;
    while(used.has('local-'+recordId(record)+'-'+i))i++;
    value.meta.ref='local-'+recordId(record)+'-'+i;
    sheet.details[list].push(value);
    if(pin)sheet.attacks.push(asAttack(value));
  }
}
export const validCopies=rows=>Array.isArray(rows)&&rows.length<=100&&rows.every(r=>validRecord(r)&&!r.link&&!r.brew)&&
  JSON.stringify(rows).length<=300000;
