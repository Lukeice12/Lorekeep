import { randomUUID } from 'node:crypto';
import { check } from './input.mjs';
import { collections, relatedRow, asAttack, hasRoll, refreshBonuses } from '../public/sheet-links.mjs';
import {reconcileBags} from '../public/coin-model.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { attackError } from '../public/sheet-attacks.mjs';
import { checkUpload } from './portraits.mjs';
import {draftFrom} from '../public/creator/draft.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {updateEquipment} from '../public/creator/project.mjs';
import {magicLimits} from '../public/creator/choices.mjs';

// Each command edits one row on the latest copy. The client cannot choose a
// new source ID, point at another character or replace unrelated resources.
export function customize(sheet,{action,list,row,value,pin}) {
  if (action==='portrait') {
    if (value===null) delete sheet.sheetPortrait;
    else {
      checkUpload(value);
      sheet.sheetPortrait=value;
    }
    return;
  }
  check(typeof list==='string' && Object.hasOwn(collections,list) &&
    Number.isInteger(row) && row>=-1 && row<200 && typeof pin==='boolean','Choose a sheet entry.');
  const add=row===-1;
  check(!add||list!=='attacks','Create a weapon, action or spell first.');
  const prior=add?null:relatedRow(sheet,list,row);
  check(add||prior?.list===list,'This entry changed. Reopen it before saving.',409);
  const items=list==='attacks'?sheet.attacks:((sheet.details??={})[list]??=[]);
  const loadout=list==='inventory'&&(sheet.build||prior?.item.meta?.catalog||value?.meta?.catalog||value?.meta?.enchant||items.some(i=>i.meta?.catalog||i.meta?.enchant))?draftFrom(sheet):null;
  // Resolve base gear before splice can shift indices or replace a customized row.
  const before=loadout&&derive(loadout,sheet);
  if (value===null) {
    check(!add,'Choose an entry to remove.');
    const [removed]=items.splice(row,1);
    const plan=list==='inventory'&&removed.meta?.craft;
    if(plan&&sheet.build?.picks&&!items.some(i=>i.meta?.craft===plan)){
      for(const field of ['Artificer.infused','Artificer.crafted','Artificer.armorInfused']){
        const active=sheet.build.picks[field];
        if(active?.includes(plan))sheet.build.picks[field]=active.filter(n=>n!==plan);
      }
    }
    if (list==='inventory') reconcileBags(sheet.details);
    if (list!=='attacks' && prior.index>=0) sheet.attacks.splice(prior.index,1);
    if (loadout) updateEquipment(sheet,loadout,undefined,before);
    return;
  }
  const problem=list==='attacks'?attackError([value]):detailError({[list]:[value]});
  check(!problem,problem);
  const item=structuredClone(value);
  item.meta??={};
  const oldRef=prior?.item.meta?.ref;
  check(!item.meta.ref || item.meta.ref===oldRef,'Use the original link for this entry.');
  item.meta.ref=oldRef||'local-'+randomUUID();
  if (list!=='attacks') {
    const allowed={inventory:['item','weapon'],spellbook:['spell'],features:['action']}[list];
    check(allowed.includes(item.meta.kind),'Choose the right type of entry.');
  }
  if (add) items.push(item);
  else items[row]=item;
  if (list==='inventory') {
    if (item.meta.container) {
      const byRef=new Map(items.filter(i=>i.meta?.isContainer).map(i=>[i.meta.ref,i]));
      let parent=item.meta.container;
      const seen=new Set([item.meta.ref]);
      while (parent) {
        check(byRef.has(parent)&&!seen.has(parent),'Choose an existing container outside this item.');
        seen.add(parent);parent=byRef.get(parent).meta.container;
      }
    }
    reconcileBags(sheet.details);
  }
  if (loadout) updateEquipment(sheet,loadout,item.meta.ref,before);
  if (list==='spellbook'&&sheet.build&&prior?.item.meta?.managed&&!item.meta.customized&&item.prepared!==prior.item.prepared) {
    check(!prior.item.meta.granted,'Granted spells are always prepared.');
    const shared=sheet.build.classes.some(c=>c.name!=='Wizard'&&c.spells.includes(item.name));
    const wizard=!shared&&sheet.build.classes.find(c=>c.name==='Wizard'&&c.book.includes(item.name));
    if (wizard) {
      const ready=wizard.spells.filter(s=>s!==item.name);
      if (item.prepared) ready.push(item.name);
      check(ready.length<=magicLimits(sheet.build,wizard).prepared,'Unprepare another Wizard spell first.');
      wizard.spells=ready;
    }
    if (!item.prepared) pin=false;
    else if (item.meta.hit!=null) pin=true;
  }
  if (list!=='attacks') {
    // Equipping gear can add or remove a secondary attack before this one.
    const index=oldRef?sheet.attacks?.findIndex(a=>a.meta?.ref===oldRef)??-1:-1;
    if (pin) {
      const shortcut=asAttack(loadout?items[add?items.length-1:row]:item);
      check(hasRoll(shortcut),'Add a hit bonus, save DC or damage to show this in Attacks.');
      if (index!==-1) sheet.attacks[index]=shortcut;
      else (sheet.attacks??=[]).push(shortcut);
    } else if (index!==-1) sheet.attacks.splice(index,1);
  }
  refreshBonuses(sheet);
  const error=detailError(sheet.details||{})||attackError(sheet.attacks||[]);
  check(!error,error);
}
