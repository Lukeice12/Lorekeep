import {check} from './input.mjs';
import {hemocraft,patronGrant} from '../public/hemocraft.mjs';
import {pactPool,spendSlot} from '../public/rest-rules.mjs';
import {castDice} from '../public/dice-model.mjs';
import {activeActor} from '../public/adventure.mjs';
import {applySheetAction} from '../public/hero-actions.mjs';

export function payBlood(campaign,sheet,{row,op}){
  const info=hemocraft(sheet,row);
  check(info?.options.some(o=>o.op===op&&o.enabled),'This hemocraft option is unavailable. Check your remaining uses.',409);
  const {cost,die,pool,souleater}=info;
  const name=sheet.details.features[row].name;
  if(pool)pool.uses=(pool.uses||0)+1;
  if(op==='invoke')return {message:name+' · 1 Maledict spent'};
  const actor=activeActor(campaign.combat,sheet.id);
  const hp=actor?.hp??sheet.resources?.hp??sheet.maxHp;
  check((actor?.maxHp??sheet.maxHp)>0&&hp>0,'Regain at least 1 HP before paying this cost.',409);
  check(!actor?.focus||actor.focusChecks?.length!==100,'Resolve pending concentration saves first.',409);
  if(cost.max)cost.uses=(cost.uses||0)+1;
  const roll=castDice(die);
  // No resistance or saving throw. Temporary hit points absorb damage before
  // current HP, and live concentration prompts use the full rolled amount.
  applySheetAction(campaign,sheet,{action:'damage',amount:roll.total});
  let message=name+' · '+roll.total+' necrotic damage';
  const slot=souleater&&pactPool(sheet);
  if(slot?.used){
    spendSlot(sheet,slot.level,true,slot.used-1);
    message+=' · 1 Pact slot restored';
  }
  return {roll,message};
}

export function castArcana(sheet,{row}){
  const grant=patronGrant(sheet,row);
  check(grant?.enabled,'This patron spell needs its daily use and any required Pact slot.',409);
  const {feature,slot}=grant;
  if(slot)spendSlot(sheet,slot.level,true,slot.used+1);
  feature.uses=(feature.uses||0)+1;
  return {message:sheet.details.spellbook[row].name+' · '+feature.name+(slot?' + 1 Pact slot':'')};
}
