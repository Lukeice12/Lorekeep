import { recoverSheet, tireless } from './rest-rules.mjs';

import {activeActor,beastPool,formOf,setBeastHp} from './form-health.mjs';

// Adventure-day state is local to Lorekeep. Imported maximum HP remains authoritative.
export {activeActor};
export function keepResources(c, fighter) {
  const pc = c.entries.find(e => e.id === fighter.entryId && e.type === 'character');
  if (!pc || activeActor(c.combat, pc.id) !== fighter) return;
  const { hp, temporary = 0, exhaustion = 0, success = 0, failure = 0, focus = '', conditions = [] } = fighter;
  pc.resources = { hp, temporary, exhaustion, success, failure, focus, conditions: conditions.slice() };
}
export function adjustHealth(actor, amount, sheet) {
  if (!Number.isSafeInteger(amount)) throw Error('Use whole hit points.');
  const damage = -amount;
  if (amount < 0 && actor.temporary) {
    const absorbed = Math.min(actor.temporary, -amount);
    amount += absorbed;
    actor.temporary -= absorbed;
  }
  // A single hit can pass through temporary HP and a beast's HP before
  // reaching the Druid. Concentration still sees the original damage once.
  const beast=amount&&beastPool(sheet);
  if(beast){
    const left=beast.hp+amount;
    setBeastHp(beast,left);
    amount=Math.min(0,left);
  }
  actor.hp = Math.max(0, Math.min(actor.maxHp, actor.hp + amount));
  if (actor.hp === 0) {
    const form=formOf(sheet);
    if(form)delete form.active;
    actor.focus = '';
    delete actor.focusChecks;
  } else {
    if (actor.success || actor.failure) actor.success = actor.failure = 0;
    if (actor.focus && actor.id && damage > 0) {
      if ((actor.focusChecks?.length || 0) >= 100) throw Error('Resolve pending concentration saves first.');
      (actor.focusChecks ??= []).push({ damage, dc: Math.max(10, Math.floor(damage / 2)) });
    }
  }
}
export function restParty(c, kind, recovery) {
  if (!['long','short'].includes(kind)) throw Error('Choose a short or long rest.');
  for (const e of c.entries) {
    if (e.type !== 'character') continue;
    const active = activeActor(c.combat, e.id);
    const pool = active || e.resources;
    if (pool?.failure!==3) recoverSheet(e,kind==='long',recovery);
    if (!pool) continue;
    pool.focus = '';
    delete pool.focusChecks;
    if (kind==='short'&&pool.failure!==3&&pool.exhaustion&&tireless(e)) pool.exhaustion--;
    if (kind === 'long' && pool.failure !== 3) {
      pool.hp = active?.maxHp ?? e.maxHp ?? pool.hp;
      pool.temporary = pool.success = pool.failure = 0;
      pool.exhaustion = Math.max(0, (pool.exhaustion || 0) - 1);
    }
    if (active) keepResources(c, active);
  }
}
export function validateResources(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw Error('Invalid character resources.');
  for (const [k, max] of Object.entries({hp:9999999,temporary:9999999,exhaustion:6,success:3,failure:3}))
    if (a[k] !== undefined && (!Number.isSafeInteger(a[k]) || a[k] < 0 || a[k] > max)) throw Error('Invalid ' + k + '.');
  if (a.focus !== undefined && (typeof a.focus !== 'string' || a.focus.length > 120)) throw Error('Invalid concentration.');
  if (a.conditions != null && (!Array.isArray(a.conditions) || a.conditions.some(s => typeof s !== 'string' || s.length > 500))) throw Error('Invalid conditions.');
  if (a.concealed !== undefined && typeof a.concealed !== 'boolean') throw Error('Invalid initiative visibility.');
  if (a.ignoreTerrain !== undefined && typeof a.ignoreTerrain !== 'boolean') throw Error('Invalid terrain rule.');
  for (const k of ['walkRound','feetMoved','walkSpeed']) if (a[k] !== undefined &&
      (!Number.isSafeInteger(a[k]) || a[k]<0 || (k==='walkSpeed' && a[k]>999))) throw Error('Invalid movement budget.');
}
export function publicResources(c, member, includeCombat = false) {
  const pc = c.entries.find(e => e.id === member.characterId && e.type === 'character');
  if (!pc) return null;
  const active = activeActor(c.combat,pc.id);
  const pool = active ? (includeCombat && !active.concealed ? active : null) : pc.resources;
  if (!pool) return null;
  const { hp, temporary, success, failure, exhaustion } = pool;
  return { hp, temporary, success, failure, exhaustion };
}
