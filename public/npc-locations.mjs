import { layerHidden } from './interiors/construction.mjs';
import { npcActivity } from './world-clock.mjs';

// DM only. Keep live references so even a large map is never copied into the directory.
export function npcLocations(c) {
  const locations = new Map(), schedules = new Map(), rows = new Map();
  for (const entry of c.entries) {
    if (entry.type === 'location') locations.set(entry.id, entry);
  }
  for (const person of c.world?.people || []) {
    if (person.slots.length) schedules.set(person.id, person.slots);
  }
  for (const entry of c.entries) {
    if (entry.type !== 'npc') continue;
    const slots = schedules.get(entry.id);
    const hint = slots ? npcActivity(c, entry) : entry;
    const location = locations.get(hint.locationId) ?? null;
    // A shift can explicitly defer to the NPC's codex location.
    const scheduled = !!location && !!slots?.find(s => s.time === hint.time)?.locationId;
    rows.set(entry.id, { entry, tokens: [], fighter: null, reserve: null, location, scheduled });
  }
  for (const plan of c.interiors || []) {
    for (const level of plan.floors) {
      for (const token of level.objects) {
        if (token.kind !== 'token') continue;
        const row = rows.get(token.entryId);
        if (row) row.tokens.push({ plan, level, token, hidden: !!token.hidden || layerHidden(level, token) });
      }
    }
  }
  for (const fighter of c.combat?.combatants || []) {
    const row = rows.get(fighter.entryId);
    if (row) row.fighter = fighter;
  }
  for (const { fighter } of c.combat?.reserves || []) {
    const row = rows.get(fighter.entryId);
    if (row) row.reserve = fighter;
  }
  return [...rows.values()].filter(row => row.tokens.length || row.fighter || row.reserve || row.location);
}
