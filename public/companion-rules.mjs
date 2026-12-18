// Deliberately small enough for the creator and live sheet. The complete
// creature rules are only needed in the picker and in an open creature card.
import {beastForms} from './beast-forms.mjs';
import {classDice} from './rest-rules.mjs';

export const creatureKinds=['Companion','Familiar','Mount','Pet','Wild Shape','Beast Companion','Summon','Sidekick','Hireling','Other'];
export const shapeRule=c=>{
  const earlier=c?.edition===2014,n=c?.level||0;
  const moon=c?.subclass==='Circle of the Moon'&&n>=(earlier?2:3);
  const max=n<2?0:moon?Math.max(1,Math.floor(n/3)):n>=8?1:n>=4?.5:.25;
  return {earlier,n,moon,max,known:earlier?30:n>=8?8:n>=4?6:4,temporary:earlier?0:n*(moon?3:1),
    fly:n>=8,swim:!earlier||n>=4,unlimited:earlier&&n>=20,elemental:moon&&earlier&&n>=10};
};
const permitted=(rule,cr,move)=>rule.n>=2&&cr<=rule.max&&(rule.fly||!(move&2))&&(rule.swim||!(move&1));
export const eligibleForm=(rule,p)=>p?.family==='Beast'&&permitted(rule,p.cr,Number(p.movement.includes('swim'))+2*Number(p.movement.includes('fly')))||
  !!(rule.elemental&&/^(Air|Earth|Fire|Water) Elemental$/.test(p?.name));
export function formChoices(c){
  const r=shapeRule(c);
  return beastForms.filter(([id,,,cr,flags])=>id.startsWith('srd24-')!==r.earlier&&permitted(r,cr,flags)).map(row=>row[1]);
}
export const smallBeast=(size,cr)=>['Tiny','Small','Medium'].includes(size)&&cr<=.25;
export const rangerForms=beastForms.filter(([id,,size,cr])=>!id.startsWith('srd24-')&&smallBeast(size,cr)).map(row=>row[1]);
export function classInfo(sheet,name){
  const selected=sheet.build?.classes?.find(c=>c.name===name);
  if(selected?.level)return selected;
  const linked=sheet.details?.origins?.classes?.find(c=>c.name.toLowerCase()===name.toLowerCase());
  const match=classDice(sheet).find(c=>c.name.toLowerCase()===name.toLowerCase());
  if(!match)return;
  const earlier=linked?.edition===2014||sheet.details?.hitRecovery==='half'||sheet.details?.features?.some(f=>f.meta?.legacy&&f.name==='Wild Shape');
  return {name,level:match.max,edition:earlier?2014:2024,
    subclass:linked?.subclass||(sheet.details?.features?.some(f=>f.name==='Circle Forms'||f.name==='Circle of the Moon')?'Circle of the Moon':'')};
}
export function shapeState(sheet){
  const rule=shapeRule(classInfo(sheet,'Druid'));
  const counter=sheet.details?.features?.find(f=>/^Wild Shape(?:\s*\(.*\))?$/i.test(f.name)&&f.max!=null);
  const active=sheet.details?.companions?.find(c=>c.active==='form');
  const choices=sheet.build?.picks?.['Druid.forms']||[];
  return {rule,counter,active,choices,left:rule.unlimited?Infinity:Math.max(0,(counter?.max||0)-(counter?.uses||0))};
}
export const hpNumber=(v,fallback)=>/^\d{1,6}$/.test(String(v))?Number(v):fallback;
export function companionHp(c,p){
  const pair=typeof c?.hp==='string'&&c.hp.match(/^(\d{1,6})\s*\/\s*(\d{1,6})$/);
  const hp=pair?+pair[1]:hpNumber(c?.hp,p?.maxHp);
  const max=hpNumber(c?.maxHp,pair?+pair[2]:p?.maxHp??hp);
  return {hp:hp??max,max:Math.max(hp||0,max||0)};
}
export const activeForm=sheet=>sheet.details?.companions?.find(c=>c.active==='form');
export function cardHP(c){
  const {hp,max}=companionHp(c);
  return c.kind==='Wild Shape'&&c.formMode==='temporary'?'Uses character HP':max?hp+' / '+max+' HP':c.hp?c.hp+' HP':'';
}
