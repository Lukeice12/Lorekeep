import { activeActor, adjustHealth, keepResources, restParty } from './adventure.mjs';
import { mark } from './beyond-sync.mjs';
import { relatedRow } from './sheet-links.mjs';

// Compare only the values this control depends on. An unrelated sheet edit
// or another character's turn should not invalidate the player's click.
export function sheetExpected(sheet, { action, level, row, list }, actor) {
  if (action==='portrait') return mark(sheet.sheetPortrait);
  if (action==='custom') {
    const link=relatedRow(sheet,list,row);
    return mark([list,row,link?.item,link?.attack]);
  }
  const details = sheet.details, pool = actor || sheet.resources || sheet.vitals || {};
  const slot = level => {
    const item = details?.slots?.[level];
    return [item?.used ?? 0, item?.max];
  };
  if (action === 'slot') return JSON.stringify(slot(level));
  if (action === 'feature') {
    const item = details?.features?.[row];
    return JSON.stringify([item?.uses ?? 0, item?.max]);
  }
  if (action === 'inspiration') return JSON.stringify(details?.inspiration ?? false);

  // Only a DM sees the internal combatant ID. A player's projection still
  // distinguishes live combat from the sheet's out-of-combat resource pool.
  const max = actor?.maxHp ?? sheet.maxHp;
  const fields = [actor ? actor.id ?? true : false, max];
  if (action==='shortRest'||action==='longRest')
    fields.push(mark((details?.features||[]).filter(f=>f.meta?.recovery==='short' ||
      (action==='longRest' && f.meta?.recovery==='long'))));
  if (action === 'setTemp') fields.push(pool.temporary ?? 0);
  // Damage and healing are relative. Apply both against the latest HP.
  if (['setHp', 'shortRest', 'longRest'].includes(action))
    fields.push(pool.hp ?? max, pool.success ?? 0, pool.failure ?? 0);
  if (action === 'longRest')
    fields.push(pool.temporary ?? 0, pool.exhaustion ?? 0, Array.from({ length: 9 }, (_, i) => slot(i + 1)));
  return JSON.stringify(fields);
}

// Apply a validated action to a working copy. A direct HP correction leaves
// temporary HP intact and does not count as a hit for concentration purposes.
export function applySheetAction(campaign, entry, { action, amount, value, level, row }) {
  if (action === 'inspiration') {
    (entry.details ??= {}).inspiration = value;
    return;
  }
  if (action === 'slot') {
    entry.details.slots[level].used = value;
    return;
  }
  if (action === 'feature') {
    entry.details.features[row].uses = value;
    return;
  }

  const actor = activeActor(campaign.combat, entry.id);
  const pool = actor || (entry.resources ??= {});
  if (action === 'shortRest' || action === 'longRest') {
    // Reuse party rest rules, scoped to this one character.
    restParty({ entries: [entry], combat: campaign.combat }, action === 'longRest' ? 'long' : 'short');
    for (const f of entry.details?.features||[]) if (f.uses && (f.meta?.recovery==='short' ||
        (action==='longRest' && f.meta?.recovery==='long'))) f.uses=0;
    if (action === 'longRest') {
      for (const slot of Object.values(entry.details?.slots || {})) if (slot.used) slot.used = 0;
      return;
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
