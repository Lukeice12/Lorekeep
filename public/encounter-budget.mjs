// Raw bestiary XP is a planning aid. Terrain, tactics, action economy and the
// party's remaining resources all affect the actual difficulty at the table.
import { index, matching } from './bestiary-library.mjs';
import { customPrefix, customSource, privateCreature } from './bestiary-homebrew.mjs';
import { activeActor } from './adventure.mjs';

// A transparent planning heuristic, independent of any rules edition.
// Class text supports multiclass entries such as "Bard 3 / Rogue 2".
export function partyBudget(c, reserves=100) {
  if (!Number.isInteger(reserves) || reserves<0 || reserves>100) throw Error('Use 0–100% for remaining abilities.');
  const members=c.entries.filter(e=>e.type==='character').map(e=>{
    const levels=String(e.classLevel||'').match(/\b\d{1,2}\b/g)?.map(Number).filter(n=>n>0 && n<=20) || [];
    const level=Math.min(20,levels.reduce((a,b)=>a+b,0)||2);
    const actor=activeActor(c.combat,e.id), pool=actor||e.resources||{};
    const maxHp=actor?.maxHp || e.maxHp, hp=pool.hp ?? maxHp;
    const vitality=hp===0?0:maxHp?Math.min(1,(hp+(pool.temporary||0))/maxHp):1;
    const readiness=vitality===0?0:(.5+.5*vitality)*Math.max(0,1-(pool.exhaustion||0)/6);
    return {name:e.name,level,assumed:!levels.length,readiness,xp:Math.round((level*50+level*level*25)*readiness*(.5+reserves/200))};
  });
  const total=members.reduce((n,r)=>n+r.xp,0);
  return {members,target:members.length?Math.min(1000000,Math.max(1,total)):800,
    unavailable:members.filter(r=>!r.readiness).length,assumed:members.filter(r=>r.assumed).length};
}

const range = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;
function checkBudget(budget) {
  if (!range(budget, 1_000_000)) throw Error('Choose a target of 1 to 1,000,000 XP.');
}
const creature = (p) => p && p.group !== 'Races' && Number.isInteger(p.xp) && (p.xp > 0 || p.definition && p.xp === 0);
const row = ({ key, name, family, cr, xp }, count) => ({ key, name, family, cr, xp, count, totalXp: xp * count });

// Authored profiles come only from the active DM's campaign. A public
// request cannot provide its own catalog through the options parameter.
export const encounterProfile = (key, authored = []) => index.get(key) ||
  (typeof key === 'string' && key.startsWith(customPrefix) && authored.find(p => p.key === key));

export function guardTemplates(rows, authored) {
  const dependencies = rows.filter(r => r.key.startsWith(customPrefix)).map(({ key }) => {
    const p = encounterProfile(key, authored);
    if (!p) throw Error('A creature template is missing. Reopen the planner.');
    return [key, p.name, JSON.stringify(p.definition)];
  });
  if (!dependencies.length) return null;
  return campaign => {
    for (const [key, name, stamp] of dependencies) {
      const current = privateCreature(campaign, key);
      if (!current || JSON.stringify(current.definition) !== stamp)
        throw Error(name + ' was ' + (current ? 'edited' : 'deleted') + '. Close the planner and reload to review the current creatures.');
    }
  };
}

export function suggestEncounters({ budget, query = '', edition, maxCreatures = 8, limit = 8 }, authored = []) {
  checkBudget(budget);
  if (!range(maxCreatures, 20) || !range(limit, 100)) throw Error('Choose 1–20 creatures and 1–100 results.');
  const exact = query.trim().toLowerCase();
  return matching(edition === customSource ? { query, group: customSource } : { query, edition }, new Set(), authored)
    .filter((p) => creature(p) && p.xp <= budget)
    .map((p) => {
      const option = row(p, p.xp ? Math.min(maxCreatures, Math.floor(budget / p.xp)) : 1);
      return { ...option, remaining: budget - option.totalXp };
    })
    .sort((a, b) => (authored.length && exact ?
      Number(b.name.toLowerCase() === exact) - Number(a.name.toLowerCase() === exact) : 0) || a.remaining - b.remaining)
    .slice(0, limit);
}

export function estimateEncounter(creatures, budget, authored = []) {
  checkBudget(budget);
  if (!Array.isArray(creatures) || !creatures.length) throw Error('Select at least one creature.');
  let totalXp = 0, count = 0;
  const rows = creatures.map((item) => {
    const p = encounterProfile(item?.key, authored);
    if (!creature(p) || !range(item.count, 20)) throw Error('Choose a bestiary creature and a count of 1–20.');
    count += item.count;
    if (count > 20) throw Error('Add up to 20 creatures at once.');
    const result = row(p, item.count);
    totalXp += result.totalXp;
    return result;
  });
  return { creatures: rows, totalXp, remaining: budget - totalXp, count };
}
