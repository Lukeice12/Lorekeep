import {randomUUID} from 'node:crypto';
import {check,isObject,InputError} from './state.mjs';
import {profiles} from '../public/bestiary-library.mjs';
import {creatureIndex,profileOf,shapeAvailability,companionStats} from '../public/companion-profiles.mjs';
import {companionHp,formChoices,classInfo} from '../public/companion-rules.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {rowLimits} from '../public/sheet-profile.mjs';
import {activeActor} from '../public/adventure.mjs';
import {applySheetAction} from '../public/hero-actions.mjs';

// Players see only companion rules, never the DM's bestiary or any campaign
// entry. These records are handed out after the assignment check, not as JS
// on the public invite page. DMs can add a wider range of extra creatures.
const companionTypes=new Set(['Air Elemental','Earth Elemental','Fire Elemental','Water Elemental',
  'Imp','Pseudodragon','Quasit','Sprite','Skeleton','Slaad Tadpole','Sphinx of Wonder','Venomous Snake',
  'Pegasus','Griffon','Hippogriff','Nightmare','Worg','Blink Dog','Mastiff','Peryton','Unicorn','Warhorse Skeleton',
  'Homunculus','Flying Sword','Animated Armor','Awakened Shrub','Awakened Tree','Pixie','Faerie Dragon']);
const full=creatureIndex(profiles);
const playerBook=creatureIndex(full.catalog.filter(p=>p.family==='Beast'&&!/^(?:fs-old-|lmop-)/.test(p.key)||companionTypes.has(p.name)));
export function companionCatalog(state,command,member){
  const player=member?.role==='player';
  check(isObject(command)&&typeof command.characterId==='string'&&Object.keys(command).every(k=>
    k==='characterId'||(!player&&k==='campaignId')),'Choose a character.');
  if(member)check(player?member.characterId===command.characterId:member.role==='dm'&&member.campaignId===command.campaignId,
    'Open your assigned character.',403);
  const c=state.campaigns.find(c=>c.id===(player?member.campaignId:command.campaignId));
  check(c?.entries.some(e=>e.id===command.characterId&&e.type==='character'),'Character not found.',404);
  return (player?playerBook:full).catalog;
}

const editable=['kind','name','species','size','hp','maxHp','armor','speed','notes','profileKey'];
function editCard(sheet,rows,row,value,book){
  const old=rows[row];
  check(!old?.active,'Leave Wild Shape before editing the form.');
  check(isObject(value)&&Object.keys(value).every(k=>editable.includes(k)&&typeof value[k]==='string')&&
    value.name?.trim(),'Give your creature a name.');
  const card={...value,name:value.name.trim(),ref:old?.ref||'local-'+randomUUID()};
  if(old?.edition)card.edition=old.edition;
  const error=detailError({companions:[card]});
  check(!error,error);
  if(card.profileKey){
    const p=profileOf(book,sheet,card);
    check(p&&p.name===card.species,'Choose a creature from the available list.');
    if(p.edition)card.edition=p.edition;
    else delete card.edition;
  }
  if(card.maxHp)check(/^\d{1,6}$/.test(card.hp)&&+card.hp<=+card.maxHp,'Set current HP between 0 and the maximum.');
  if(card.kind==='Wild Shape')card.formMode=classInfo(sheet,'Druid')?.edition===2014?'beast':'temporary';
  if(row===-1){
    check(rows.length<rowLimits.companions,'Remove a creature to make room first.');
    rows.push(card);
  }else rows[row]=card;
}
function assume(campaign,sheet,card,book){
  const p=profileOf(book,sheet,card);
  check(p&&card.kind==='Wild Shape','Choose a Wild Shape from the listed forms.');
  const {cost,error,rule,counter}=shapeAvailability(sheet,p);
  check(!error,error);
  const actor=activeActor(campaign.combat,sheet.id);
  const hp=(actor||sheet.resources)?.hp??actor?.maxHp??sheet.maxHp;
  check(hp>0,'Regain at least 1 HP before taking Wild Shape.');
  const stats=companionStats(sheet,p,card.kind);
  if(!rule.unlimited)counter.uses=(counter.uses||0)+cost;
  card.ref??='local-'+randomUUID();
  Object.assign(card,{active:'form',formMode:rule.earlier?'beast':'temporary',hp:String(stats.maxHp),maxHp:String(stats.maxHp),
    armor:String(stats.ac),speed:p.speed,size:p.size,profileKey:p.key});
  if(!rule.earlier&&sheet.build&&formChoices(classInfo(sheet,'Druid')).includes(p.name)){
    const choices=((sheet.build.picks??={})['Druid.forms']??=[]);
    if(!choices.includes(p.name)&&choices.length<rule.known)choices.push(p.name);
  }
  if(stats.temporary>((actor||sheet.resources)?.temporary||0))
    applySheetAction(campaign,sheet,{action:'setTemp',value:stats.temporary});
}
export function changeCompanion(campaign,sheet,{row,op,value},player){
  const d=sheet.details??={},rows=d.companions??=[],old=rows[row];
  const book=player?playerBook:full;
  check(old||row===-1&&op==='save','That creature is no longer on the sheet.',409);
  if(op==='save')editCard(sheet,rows,row,value,book);
  else if(op==='remove'){
    check(!old.active,'Leave Wild Shape before removing this creature.');
    rows.splice(row,1);
  }else if(op==='assume')assume(campaign,sheet,old,book);
  else if(op==='dismiss'){
    check(old.active==='form','That form is no longer active.',409);
    delete old.active;
  }else{
    check(op==='damage'||op==='heal','Choose a creature action.');
    check(Number.isSafeInteger(value)&&value>=1&&value<=999999,'Use a positive whole number of hit points.');
    check(!(old.kind==='Wild Shape'&&old.formMode==='temporary'),'Use the HP controls on your character sheet.');
    const {hp,max}=companionHp(old,profileOf(book,sheet,old));
    check(max>0&&hp!=null,'Set a maximum HP first.');
    if(old.active){
      check((activeActor(campaign.combat,sheet.id)?.maxHp??sheet.maxHp)>0,'Set your character’s HP first.');
      try{applySheetAction(campaign,sheet,{action:op,amount:value});}
      catch(error){throw new InputError(error.message);}
      return;
    }
    check(old.kind!=='Wild Shape','Take this form before adjusting its HP.');
    old.maxHp=String(max);
    const left=op==='damage'?hp-value:hp+value;
    old.hp=String(Math.max(0,Math.min(max,left)));
  }
  const problem=detailError(d);
  check(!problem,problem);
}
