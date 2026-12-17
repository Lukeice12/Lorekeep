import { randomUUID } from 'node:crypto';
import { check } from './input.mjs';
import { collections, relatedRow, asAttack, hasRoll, refreshBonuses } from '../public/sheet-links.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { attackError } from '../public/sheet-attacks.mjs';
import { checkUpload } from './portraits.mjs';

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
  if (value===null) {
    check(!add,'Choose an entry to remove.');
    items.splice(row,1);
    if (list!=='attacks' && prior.index>=0) sheet.attacks.splice(prior.index,1);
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
  if (list!=='attacks') {
    const index=prior?.index??-1;
    if (pin) {
      const shortcut=asAttack(item);
      check(hasRoll(shortcut),'Add a hit bonus, save DC or damage to show this in Attacks.');
      if (index!==-1) sheet.attacks[index]=shortcut;
      else (sheet.attacks??=[]).push(shortcut);
    } else if (index!==-1) sheet.attacks.splice(index,1);
  }
  refreshBonuses(sheet);
  const error=detailError(sheet.details||{})||attackError(sheet.attacks||[]);
  check(!error,error);
}
