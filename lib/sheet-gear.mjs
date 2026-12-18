import {check,InputError} from './input.mjs';
import {catalogItem,catalogMeta} from '../public/creator/armory.mjs';
import {chosenFeats} from '../public/creator/choices.mjs';
import {purchasePrice} from '../public/creator/mechanics.mjs';
import {adjustWallet} from '../public/coin-model.mjs';
import {customize} from './sheet-custom.mjs';
import {dailyLimit,equipmentUses,storable,storageLimit,storedLevels} from '../public/item-powers.mjs';
import {relatedRow,validStoredSpell} from '../public/sheet-links.mjs';
import {slotValue,spendSlot} from '../public/rest-rules.mjs';
import {castEffect} from '../public/creator/scaling.mjs';
import {castDice} from '../public/dice-model.mjs';
import {applySheetAction} from '../public/hero-actions.mjs';
import {activeActor} from '../public/adventure.mjs';
import {beastPool} from '../public/form-health.mjs';
import {detailError} from '../public/sheet-details.mjs';

// The client selects a catalog ID. Price, quantity per bundle, base weapon,
// bonuses and text come from the host, in the same revision as the purchase.
export function takeEquipment(sheet,{catalog,buy,quantity}){
  const c=catalogItem(catalog);
  check(c&&typeof buy==='boolean'&&Number.isInteger(quantity)&&quantity>0&&quantity<=999,
    'Choose an equipment entry and a quantity from 1 to 999.');
  check(!c.service||buy,'Pay for a service from your purse.');
  check(!buy||c.price!=null,'This item has no listed price. Add it as a grant.');
  check(quantity===1||!c.canEquip&&!c.chargeMax,'Add wearable and charged items one at a time.');
  const d=sheet.details??={};
  if(buy){
    const crafter=!c.magic&&!c.service&&sheet.build&&chosenFeats(sheet.build).includes('Crafter');
    const cp=quantity*purchasePrice(c.price,crafter?['Crafter']:[]);
    try {if(cp)adjustWallet(sheet,{op:'pay',from:'',amount:{cp}});}
    catch(e){throw new InputError(e.message);}
  }
  if(c.service)return;
  const items=d.inventory||[];
  const row=c.canEquip||c.chargeMax?-1:items.findIndex(i=>i.meta?.catalog===catalog&&i.name===c.name&&
    !i.meta.customized&&!i.meta.container&&!i.meta.isContainer&&!i.notes&&!i.attuned&&!i.equipped);
  const old=items[row];
  const value=old?{...old,quantity:old.quantity+c.size*quantity}:
    {name:c.name,equipped:false,attuned:false,quantity:c.size*quantity,notes:'',meta:catalogMeta(c)};
  customize(sheet,{action:'custom',list:'inventory',row,pin:false,value});
}

// A caster can place a spell without being attuned to the recipient item.
// Keep their actual effect and save DC even if the wearer changes later.
export function storeSpell(sheet,{row,value}){
  const item=sheet.details?.inventory?.[row],limit=storageLimit(item);
  check(Number.isInteger(row)&&row>=0&&limit&&(item.quantity??1)>0,'Choose an available spell storage item.');
  const free=limit-storedLevels(item);
  check(!item.meta?.chargesUsed||item.meta.storedSpells?.length,'Clear the old storage count first.');
  check(value&&Number.isInteger(value.level)&&value.level>0&&value.level<=free,'The selected spell does not fit.');
  const {level,index,pact}=value;
  let stored=value,pool;
  if(Object.hasOwn(value,'index')){
    check(Object.keys(value).every(k=>['index','level','pact'].includes(k))&&typeof pact==='boolean'&&
      Number.isInteger(index)&&index>=0,'Choose a spell and its slot.');
    const spell=sheet.details.spellbook?.[index];
    check(storable(spell,level),'Prepare a spell that fits this slot first.');
    pool=slotValue(sheet,level,pact);
    check(pool?.max>(pool?.used||0),'That spell slot is no longer available.');
    const m=spell.meta||{},damage=castEffect(spell,level).formula;
    stored={name:spell.name,level,...(damage?{damage}:{})};
    for(const k of ['hit','dc','save','damageType','legacy'])if(m[k]!=null)stored[k]=m[k];
    if(m.save&&stored.dc==null&&sheet.details.spellDc)stored.dc=sheet.details.spellDc;
  }
  check(validStoredSpell(stored),'Check the stored spell’s name, level, dice and casting details.');
  if(pool)spendSlot(sheet,level,pact,(pool.used||0)+1);
  const meta=item.meta??={};
  (meta.storedSpells??=[]).push(structuredClone(stored));
  meta.chargeMax=limit;
  meta.chargesUsed=storedLevels(item);
  const problem=detailError(sheet.details);
  check(!problem,problem);
  return {message:'Stored '+stored.name+' · '+meta.chargesUsed+' / '+limit+' levels'};
}

// Resolve the power and roll together on the host. A retry with an old
// inventory stamp cannot spend a second dose or heal the character twice.
export function useEquipment(campaign,sheet,{row,op}){
  const item=sheet.details?.inventory?.[row];
  check(Number.isInteger(row)&&row>=0&&item,'Choose an existing piece of equipment.');
  const use=equipmentUses(item,sheet).find(x=>x.op===op);
  check(use&&!use.disabled,'Check the item’s quantity, equipped state, attunement and remaining charges.');
  const m=item.meta;
  const roll=use.formula?castDice(use.formula):null;
  let message=use.label+' · '+item.name;
  if(use.effect)message+=' · '+use.effect;
  if(op==='heal'||op==='consume'){
    if(op==='heal'){
      const actor=activeActor(campaign.combat,sheet.id);
      const form=beastPool(sheet);
      const maximum=form?.maxHp??actor?.maxHp??sheet.maxHp,was=form?.hp??actor?.hp??sheet.resources?.hp??maximum;
      check(Number.isInteger(maximum)&&maximum>0,'Set maximum HP before using a healing item.');
      check((actor||sheet.resources)?.failure!==3,'The character cannot receive healing right now.');
      check(was<maximum,'Already at full HP. The item was not spent.');
      applySheetAction(campaign,sheet,{action:'heal',amount:roll.total});
      message='Healed '+Math.min(maximum-was,roll.total)+' HP · '+item.name;
    }else message='Used '+item.name;
    if(!use.cost){
      item.quantity=(item.quantity??1)-1;
      if(!item.quantity){item.equipped=false;item.attuned=false;}
      message+=' · '+item.quantity+' left';
    }
  }else if(op==='clearStorage'){
    m.chargesUsed=0;
  }else if(op.startsWith('release-')){
    const [stored]=m.storedSpells.splice(Number(op.slice(8)),1);
    m.chargesUsed=storedLevels(item);
    message='Cast '+stored.name+' · Level '+stored.level+' · '+item.name;
  }else if(op==='initialize'){
    if(roll.total)Object.assign(m,{chargeMax:roll.total,chargesUsed:0});
    else m.emptyMagic=true;
    message=item.name+' · '+roll.total+' initial charges';
  }else if(op==='renew'){
    const restored=m.powers?m.chargesUsed:Math.min(m.chargesUsed,roll.total);
    m.chargesUsed-=restored;
    message=item.name+' · Restored '+restored+' · '+(m.chargeMax-m.chargesUsed)+' / '+m.chargeMax;
  }
  if(use.cost){
    // Older catalog copies can predate an item's new daily tracker.
    if(!m.chargeMax&&m.catalog)m.chargeMax=dailyLimit(m.catalog.slice(3),m.catalog.startsWith('14-'));
    if(op.startsWith('restore-')){
      const level=Number(op.split('-')[1]),pact=op.endsWith('-pact');
      const pool=slotValue(sheet,level,pact);
      check(pool?.used>0&&level<=3,'Only a spent level 1–3 slot can be restored.');
      spendSlot(sheet,level,pact,pool.used-1);
    }
    m.chargesUsed=(m.chargesUsed||0)+use.cost;
    const left=m.chargeMax-m.chargesUsed;
    message+=' · '+left+' / '+m.chargeMax+' charges';
    // The table decides how to handle breakage, including exceptional items.
    if(!m.powers&&!left&&/last charge.{0,50}(?:d20|roll)|d20.{0,50}last charge/is.test(m.description||'')){
      const save=castDice('1d20').total;
      const staff=m.catalog?.slice(3);
      message+=' · Final charge d20 = '+save;
      if(save===20&&(staff==='staff-of-power'||staff==='staff-of-the-magi')){
        const restored=Math.min(m.chargesUsed,castDice(staff==='staff-of-power'?'1d8+2':'1d12+1').total);
        m.chargesUsed-=restored;
        message+=' · Restored '+restored+' charges';
      }else if(save===1&&staff!=='staff-of-the-magi')message+=' · Check the item’s breakage rule';
    }
  }
  if(m?.powers&&m.consumable&&op!=='renew'){
    // Let an empty stack lose its equipment benefits just as if it were
    // put away by hand. Preserve any shortcut to the base weapon attack.
    const value={...item,quantity:(item.quantity??1)-1};
    if(!value.quantity){value.equipped=false;value.attuned=false;}
    const pin=relatedRow(sheet,'inventory',row).index>=0;
    customize(sheet,{list:'inventory',row,value,pin});
    message+=' · '+value.quantity+' left';
  }
  const problem=detailError(sheet.details);
  check(!problem,problem);
  return {message,...(roll?{roll}:{})};
}
