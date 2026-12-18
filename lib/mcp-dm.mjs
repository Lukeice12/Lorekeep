// DM-only operations. The transport validates schemas and checks the library
// revision before calling a writer, then commits the entire result once.
import { randomInt, randomUUID } from 'node:crypto';
import { check } from './input.mjs';
import { isLightSource } from '../public/interiors/lighting.mjs';
import { floorRules, paintMarks } from '../public/interiors/explore.mjs';
import { token } from '../public/interiors/model.mjs';
import { generatePlan } from '../public/interiors/generate.mjs';
import {
  worldState, publicWeather, dateParts, timestamp, setClock, advanceTime, setWeather, travelEstimate,
  worldGroups, standing, eventQueue, weatherEffect,
} from '../public/world-clock.mjs';
import { accounts, coins } from '../public/economy.mjs';
import { index, newCopy } from '../public/bestiary-library.mjs';
import { estimateEncounter, suggestEncounters } from '../public/encounter-budget.mjs';
import { upsertFighter, advance } from '../public/combat.mjs';
import {actorSheet} from '../public/form-health.mjs';
import { adjustHealth, keepResources } from '../public/adventure.mjs';

const page = (rows, { offset = 0, limit = 25 }, key) =>
  ({ total: rows.length, offset, [key]: rows.slice(offset, offset + limit) });
const short = (s) => typeof s !== 'string' ? '' : s.length <= 500 ? s : s.slice(0, 500) + '…';
const has = (args, names) => names.some((key) => Object.hasOwn(args, key));
function localFloor(c, { planId, floorId }) {
  const plan = c.interiors?.find((p) => p.id === planId);
  const floor = plan?.floors.find((f) => f.id === floorId);
  check(floor, 'Select an existing local map and floor using list_local_maps.');
  return { plan, floor };
}
function floorSummary(f) {
  const { mode, radius, movement, reveal, cover, nightSight = false } = floorRules(f);
  const squares = (runs) => (runs || []).reduce((n, [, a, b]) => n + b - a, 0);
  return {
    id: f.id, name: f.name, objects: f.objects.length,
    doors: f.objects.filter((o) => o.kind === 'door').length,
    occupants: f.objects.filter((o) => o.kind === 'token').length,
    lights: f.objects.filter(isLightSource).length,
    exploration: { mode, radius, movement, nightSight, revealedSquares: squares(reveal), coveredSquares: squares(cover) },
  };
}
function mapSummary(p) {
  const { id, name, width, height, locationId, generation } = p;
  return { id, name, width, height, locationId, generation, floors: p.floors.map(floorSummary) };
}
function generateMap(c, { campaignId, revision, fog = true, ...options }) {
  if (options.locationId) check(c.entries.some((e) => e.id === options.locationId && e.type === 'location'),
    'Choose a location in this campaign.');
  check(options.kind === 'dungeon' || options.levels === undefined, 'Only dungeons support a level count.');
  const { plan, entries } = generatePlan(options);
  if (fog) {
    for (const floor of plan.floors)
      floor.exploration = { mode: 'manual', radius: 8, movement: 'dm', reveal: [], cover: [] };
  }
  (c.interiors ??= []).push(plan);
  c.entries.push(...entries);
  return { map: mapSummary(plan), addedEntries: entries.map((e) => e.id) };
}
function listMaps(c, args) {
  const q = args.query?.trim().toLowerCase();
  const maps = (c.interiors || []).filter((p) => !q || p.name.toLowerCase().includes(q) ||
    p.floors.some((f) => f.name.toLowerCase().includes(q)));
  const result = page(maps, args, 'maps');
  result.maps = result.maps.map(mapSummary);
  return result;
}
function describeObject(o, person) {
  const { id, kind, x, y, w, h, angle, asset, style, toFloor, entryId } = o;
  const result = { id, kind, x, y, w, h, angle, name: o.name || person?.name, note: short(o.note),
    asset, style, toFloor, entryId, hidden: !!o.hidden, positionLocked: !!o.locked };
  if (kind === 'door') result.doorState = o.doorState || 'closed';
  if (isLightSource(o)) result.lit = !o.unlit;
  if (kind === 'token') Object.assign(result, {
    type: person?.type, sharedRecord: !!person?.visible, visionRadius: o.visionRadius,
    darkvision: o.darkvision, lightRadius: o.lightRadius, pending: !!o.request,
  });
  return result;
}
function inspectFloor(c, args) {
  const { plan, floor } = localFloor(c, args);
  const people = new Map(c.entries.map((e) => [e.id, e]));
  const rows = floor.objects.filter((o) => {
    if (args.objectId && o.id !== args.objectId) return false;
    switch (args.kind) {
      case 'light': return isLightSource(o);
      case 'passage': return !!o.toFloor;
      case 'note': return !!o.note;
      default: return !args.kind || o.kind === args.kind;
    }
  });
  const result = page(rows, args, 'objects');
  result.objects = result.objects.map((o) => describeObject(o, people.get(o.entryId)));
  return { planId: plan.id, name: plan.name, width: plan.width, height: plan.height,
    night: !!c.night, floor: floorSummary(floor), ...result };
}
function editObject(c, args) {
  const { floor } = localFloor(c, args);
  const o = floor.objects.find((o) => o.id === args.objectId);
  check(o, 'Object not found on that floor.');
  check(has(args, ['doorState', 'lit', 'hidden']), 'Supply a door state, light switch or visibility change.');
  if (args.doorState !== undefined) {
    check(o.kind === 'door', 'Select a door to change its state.');
    check(!(args.hidden ?? o.hidden) || !['open', 'broken'].includes(args.doorState),
      'Reveal the door before opening or breaking it.');
    o.doorState = args.doorState;
  }
  if (args.lit !== undefined) {
    check(isLightSource(o), 'Select a light source to change its switch.');
    o.unlit = !args.lit;
  }
  if (args.hidden !== undefined) o.hidden = args.hidden;
  return { object: describeObject(o, c.entries.find((e) => e.id === o.entryId)) };
}
function placeToken(c, args) {
  const { plan, floor } = localFloor(c, args);
  const person = c.entries.find((e) => e.id === args.entryId && ['npc', 'character'].includes(e.type));
  check(person, 'Select an NPC or character from this campaign.');
  const existing = floor.objects.filter((o) => o.kind === 'token' && o.entryId === person.id);
  check(existing.length <= 1, 'There are multiple tokens for this entry on the floor. Resolve them in the builder.');
  const o = existing[0] || { ...token(person.id, args.x, args.y), hidden: true };
  check(!o.locked, 'Unlock this token in the builder before moving it.');
  check(args.x >= o.w / 2 && args.x <= plan.width - o.w / 2 &&
    args.y >= o.h / 2 && args.y <= plan.height - o.h / 2, 'The token must fit inside the map.');
  Object.assign(o, { x: args.x, y: args.y });
  if (args.hidden !== undefined) o.hidden = args.hidden;
  for (const key of ['visionRadius', 'darkvision', 'lightRadius']) if (args[key] !== undefined) {
    check(person.type === 'character', 'Only characters provide player sight.');
    if (args[key] === null) delete o[key];
    else o[key] = args[key];
  }
  delete o.request;
  if (!existing.length) floor.objects.push(o);
  return { created: !existing.length, token: describeObject(o, person) };
}
function setExploration(c, args) {
  const { plan, floor } = localFloor(c, args);
  check(has(args, ['mode', 'movement', 'radius', 'nightSight', 'area']), 'Supply at least one exploration change.');
  let rules = { ...floorRules(floor) };
  for (const k of ['mode', 'movement', 'radius', 'nightSight']) if (args[k] !== undefined) rules[k] = args[k];
  if (args.area) {
    const { x, y, w, h, action } = args.area;
    check(rules.mode !== 'open', 'Choose manual, party or individual sight before painting fog.');
    check(x + w <= plan.width && y + h <= plan.height, 'The area must fit inside the map.');
    rules = paintMarks(plan, rules, args.area, action);
  }
  if (rules.movement !== 'ask') for (const o of floor.objects) delete o.request;
  floor.exploration = rules;
  return { floor: floorSummary(floor) };
}

function clock(c) {
  const w = worldState(c);
  const { year, month, date, weekday, season } = dateParts(w.now);
  return { ...publicWeather(c), year, month: month + 1, day: date, weekday, season, now: w.now, night: c.night === true,
    clockLighting: w.lighting, dailyWeather: w.daily, effects: weatherEffect(c) };
}
function worldBriefing(c, args) {
  const w = worldState(c);
  const groups = worldGroups(c).map(({ key, name, kind }) => ({ key, name, kind, ...standing(c, key) }));
  const events = eventQueue(c).map(({ id, at, name, detail, locationId, target, delta, questId, weather }) =>
    ({ id, at, name, detail: short(detail), locationId, target, delta, questId, weather, due: at <= w.now }));
  const warrants = w.crimes.filter((v) => v.status === 'Open');
  return { clock: clock(c), travel: w.travel, march: w.march,
    standings: page(groups, args, 'groups'), pending: page(events, args, 'events'),
    warrants: page(warrants, args, 'open'),
    journal: w.log.slice(0, 8).map(({ at, text }) => ({ at, text: short(text) })) };
}
function setWorld(c, args) {
  check(has(args, ['time', 'date', 'advanceMinutes', 'weather', 'night', 'clockLighting', 'dailyWeather']),
    'Supply a clock, weather or lighting change.');
  check(!(args.advanceMinutes && (args.time !== undefined || args.date)), 'Set a date or time, or advance minutes.');
  if (has(args, ['clockLighting', 'dailyWeather'])) {
    c.world ??= worldState(c);
    if (args.dailyWeather !== undefined) c.world.daily = args.dailyWeather;
    if (args.clockLighting !== undefined) c.world.lighting = args.clockLighting;
  }
  const current = clock(c);
  if (args.advanceMinutes) advanceTime(c, args.advanceMinutes);
  else if (args.date || args.time !== undefined || args.clockLighting === true) {
    const { year, month, day } = args.date || current;
    setClock(c, timestamp(year, month - 1, day, args.time ?? current.time), current.clockLighting);
  }
  if (args.weather) setWeather(c, args.weather);
  if (args.night !== undefined) c.night = args.night;
  return { clock: clock(c), dueEvents: eventQueue(c).filter((e) => e.at <= worldState(c).now).length };
}
function estimateTravel(c, args) {
  const { mapId = 'main', miles, terrain, pace, mount } = args;
  const map = mapId === 'main' ? c : c.maps?.find((m) => m.id === mapId);
  check(map, 'Map not found.');
  check(miles !== undefined || map.exploration?.trail?.length > 1, 'Supply miles or select an explored route.');
  const options = { ...worldState(c).travel };
  if (miles !== undefined) options.miles = miles;
  if (terrain) options.terrain = terrain;
  if (pace) options.pace = pace;
  if (mount) options.mount = mount;
  const { signature, ...estimate } = travelEstimate(c, mapId, map.exploration?.trail, map.exploration?.aspect, options);
  return { mapId, options, estimate };
}
function treasury(c, args) {
  const rows = accounts(c);
  const brief = ({ id, name, kind, balance, open, archived, items, locationId, planId, floorId, propId, npcId }) =>
    ({ id, name, kind, balance, coins: coins(balance), open, archived, itemStacks: items.length,
      locationId, planId, floorId, propId, npcId });
  if (args.accountId) {
    const a = rows.find((a) => a.id === args.accountId);
    check(a, 'Account not found.');
    const result = page(a.items, args, 'items');
    result.items = result.items.map(({ id, name, quantity, category, price, rarity, weight, description, alias, secret }) =>
      ({ id, name, quantity, category, price, rarity, weight, description: short(description), alias, secret: short(secret) }));
    return { account: brief(a), ...result };
  }
  const result = page(rows, args, 'accounts');
  result.accounts = result.accounts.map(brief);
  result.pending = (c.economy?.requests || []).filter((r) => r.status === 'Pending').length;
  result.recent = (c.economy?.ledger || []).slice(0, 8).map(({ at, label }) => ({ at, label: short(label) }));
  return result;
}

function encounterOptions(c, args) {
  const { budget, query, maxCreatures, limit, creatures } = args;
  return {
    budget, suggestions: suggestEncounters({ budget, query, maxCreatures, limit }),
    estimate: creatures && estimateEncounter(creatures, budget),
    guidance: 'Raw bestiary XP only. Check party resources, terrain and number of turns before adding opponents.',
  };
}
function initiative(c) {
  const { round, turn, combatants } = c.combat;
  return { round, turn, current: combatants[turn]?.id, combatants };
}
function addEncounter(c, args) {
  const entryIds = args.entryIds || [];
  check(entryIds.length || args.creatures?.length, 'Choose existing characters or bestiary creatures.');
  check(new Set(entryIds).size === entryIds.length, 'Choose each character only once.');
  const party = entryIds.map((id) => {
    const e = c.entries.find((row) => row.id === id && ['character', 'npc'].includes(row.type));
    check(e && Number.isSafeInteger(e.maxHp) && Number.isSafeInteger(e.ac),
      'Choose existing characters or NPCs with maximum HP and AC.');
    check(!c.combat.combatants.some((a) => a.entryId === id), 'That character is already in initiative.');
    return e;
  });
  let estimate;
  if (args.creatures?.length) {
    estimate = estimateEncounter(args.creatures, args.budget);
    check(estimate.remaining >= 0, 'This roster exceeds the XP budget. Review it with plan_encounter.');
    for (const { key, count } of estimate.creatures) {
      for (let i = 0; i < count; i++) {
        const npc = newCopy(index.get(key), c.entries);
        c.entries.push(npc);
        party.push(npc);
      }
    }
  }
  const added = [];
  for (const e of party) {
    const { hp, temporary, exhaustion, success, failure, focus, conditions } = e.resources || {};
    const bonus = Number.isSafeInteger(e.initiativeBonus) ? e.initiativeBonus : 0;
    const actor = {
      id: randomUUID(), entryId: e.id, name: e.name, maxHp: e.maxHp, hp: Math.min(hp ?? e.maxHp, e.maxHp),
      ac: e.ac, initiative: randomInt(1, 21) + bonus, conditions: conditions?.slice() || [],
      temporary: temporary || 0, exhaustion: exhaustion || 0, success: success || 0, failure: failure || 0,
      focus: focus || '',
    };
    upsertFighter(c.combat, actor);
    added.push(actor.id);
  }
  return { added, estimate, ...initiative(c) };
}
function manageCombat(c, args) {
  const { action, actorId, changes } = args;
  const battle = c.combat;
  check(battle.combatants.length, 'No active encounter.');
  if (action === 'next' || action === 'previous') {
    check(!actorId && !changes, 'Next and previous only change the turn.');
    advance(battle, action === 'next' ? 1 : -1);
  } else {
    const actor = battle.combatants.find((a) => a.id === actorId);
    check(actor, 'Choose a current combatant ID from campaign_context.');
    if (action === 'set_turn') {
      check(!changes, 'Use update to edit a combatant.');
      battle.turn = battle.combatants.indexOf(actor);
    } else {
      check(changes && Object.keys(changes).length, 'Supply at least one combatant change.');
      const { hpDelta, ...fields } = changes;
      Object.assign(actor, fields);
      if (hpDelta !== undefined) adjustHealth(actor, hpDelta,actorSheet(c,actor));
      if (fields.initiative !== undefined) upsertFighter(battle, actor);
      keepResources(c, actor);
    }
  }
  return initiative(c);
}

export const dmTools = {
  generate_map: generateMap,
  list_local_maps: listMaps,
  inspect_floor: inspectFloor,
  edit_floor_object: editObject,
  place_token: placeToken,
  set_floor_exploration: setExploration,
  world_briefing: worldBriefing,
  set_world: setWorld,
  estimate_travel: estimateTravel,
  inspect_treasury: treasury,
  plan_encounter: encounterOptions,
  add_encounter: addEncounter,
  manage_combat: manageCombat,
};
