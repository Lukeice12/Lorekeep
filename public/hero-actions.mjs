import { activeActor, adjustHealth, keepResources, restParty } from './adventure.mjs';
import { diceText, useDice, slotPools, spendSlot, hitPools, conMod, recoverOptional, recoveryOptions, resourceful, tireless } from './rest-rules.mjs';
import { checks, modifier } from './sheet-details.mjs';
import { mark } from './beyond-sync.mjs';
import { adjustWallet, coinBags, coinSettings } from './coin-model.mjs';
import { relatedRow } from './sheet-links.mjs';
import { profileValue } from './sheet-profile.mjs';

// Compare only the values this control depends on. An unrelated sheet edit
// or another character's turn should not invalidate the player's click.
export function sheetExpected(sheet, { action, level, row, list, name }, actor) {
  if (action==='journal') return mark([name,profileValue(sheet,name)]);
  if (action==='wallet') return mark([sheet.details?.coins,sheet.details?.wallet,coinSettings(sheet),sheet.details?.lifestyle??sheet.build?.lifestyle,
    coinBags(sheet.details).map(i=>[i.meta.ref,i.name])]);
  if (action==='portrait') return mark(sheet.sheetPortrait);
  if (action==='custom') {
    const link=relatedRow(sheet,list,row);
    return mark([list,row,link?.item,link?.attack]);
  }
  const details = sheet.details, pool = actor || sheet.resources || sheet.vitals || {};
  if (action==='checkMode') return mark([name,details?.rollChoices?.[name],details?.rollSources,details?.skills?.[name],details?.saves?.[name]]);
  if (action==='slot'||action==='pact') return mark(slotPools(sheet).filter(s=>s.level===level));
  if (action === 'feature') {
    const item = details?.features?.[row];
    return JSON.stringify([item?.uses ?? 0, item?.max]);
  }
  if (action === 'inspiration') return JSON.stringify(details?.inspiration ?? false);

  // Only a DM sees the internal combatant ID. A player's projection still
  // distinguishes live combat from the sheet's out-of-combat resource pool.
  const max = actor?.maxHp ?? sheet.maxHp;
  const fields = [actor ? actor.id ?? true : false, max];
  if (action==='changeMax'||action==='shortRest'||action==='longRest') fields.push(sheet.maxHp,details?.restMax);
  if (action==='shortRest'||action==='longRest')
    fields.push(mark([hitPools(sheet),details?.hitRecovery,conMod(sheet),slotPools(sheet),
      action==='shortRest'?[recoveryOptions(sheet),tireless(sheet)?pool.exhaustion:null]:[resourceful(sheet),details?.inspiration],
      (details?.features||[]).filter(f=>f.meta?.recovery==='short' || f.meta?.recovery==='long')]));
  if (action === 'setTemp') fields.push(pool.temporary ?? 0);
  // Damage and healing are relative. Apply both against the latest HP.
  if (['setHp','changeMax', 'shortRest', 'longRest'].includes(action))
    fields.push(pool.hp ?? max, pool.success ?? 0, pool.failure ?? 0);
  if (action === 'longRest')
    fields.push(pool.temporary ?? 0, pool.exhaustion ?? 0);
  return JSON.stringify(fields);
}

// Apply a validated action to a working copy. A direct HP correction leaves
// temporary HP intact and does not count as a hit for concentration purposes.
export function applySheetAction(campaign, entry, { action, amount, value, level, row, name, rolls, adjust, recovery, autoHeal, resetMax, benefits }) {
  if (action==='journal') {
    (entry.details??={})[name]=value;
    if (entry.build&&['organizations','enemies'].includes(name)) entry.build[name]=value;
    return;
  }
  if (action==='wallet') return adjustWallet(entry,value);
  if (action === 'inspiration') {
    (entry.details ??= {}).inspiration = value;
    return;
  }
  if (action==='checkMode') {
    const choices=((entry.details??={}).rollChoices??={});
    if (value==='auto') delete choices[name];
    else choices[name]=value;
    if (adjust) {
      const group=Object.hasOwn(checks.skills,name)?'skills':'saves';
      const rows=(entry.details[group]??={}), old=rows[name];
      if (name==='perception') {
        const mod=row=>modifier(entry.scores?.[row?.stat??4],entry.proficiency,row);
        const delta=mod(adjust)-mod(old);
        if (entry.passive!=null) entry.passive=Math.min(999,Math.max(0,entry.passive+delta));
      }
      rows[name]=adjust;
    }
    return;
  }
  if (action==='slot'||action==='pact') {
    spendSlot(entry,level,action==='pact',value);
    return;
  }
  if (action === 'feature') {
    entry.details.features[row].uses = value;
    return;
  }

  const actor = activeActor(campaign.combat, entry.id);
  const pool = actor || (entry.resources ??= {});
  if (action==='changeMax' || resetMax) {
    // A combatant's own maximum is a temporary combat effect. Never rewrite
    // the underlying base maximum as part of a live encounter.
    if (actor) actor.maxHp=resetMax ? entry.maxHp??actor.maxHp : value;
    else {
      const d=(entry.details??={});
      if (resetMax) entry.maxHp=d.restMax??entry.maxHp;
      else {
        d.restMax??=entry.maxHp;
        entry.maxHp=value;
      }
      if (entry.maxHp===d.restMax) delete d.restMax;
    }
    pool.hp=Math.min(pool.hp??entry.maxHp,actor?.maxHp??entry.maxHp);
    if (actor) keepResources(campaign,actor);
    if (action==='changeMax') return;
  }
  if (action === 'shortRest' || action === 'longRest') {
    // Reuse party rest rules, scoped to this one character.
    if (action==='shortRest'&&benefits) recoverOptional(entry,benefits);
    restParty({ entries: [entry], combat: campaign.combat }, action === 'longRest' ? 'long' : 'short',recovery);
    if (action === 'longRest') return;
    if (rolls?.length) {
      const result=useDice(entry,rolls);
      (entry.details??={}).hitDice=diceText(result.groups);
      if (autoHeal!==false) amount+=result.healing;
    }
    if (!amount) return;
  }
  if (action === 'setTemp') pool.temporary = value;
  else {
    const target = actor || { ...pool, hp: pool.hp ?? entry.maxHp, maxHp: entry.maxHp };
    if (action === 'setHp') target.hp = value;
    adjustHealth(target, action === 'setHp' ? 0 : action === 'damage' ? -amount : amount);
    if (!actor) {
      delete target.maxHp;
      entry.resources = target;
    }
  }
  if (actor) keepResources(campaign, actor);
}
