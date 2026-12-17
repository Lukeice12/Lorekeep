// All dates are minutes since 1 Seedwake, year 1. Nothing follows the device
// clock. Reading an older campaign never creates data or changes map lighting.
import { id, mapsOf, clamp } from './shared.mjs';
import { atlasDistance, atlasWidth } from './atlas-scale.mjs';
import { kingdomsFor } from './kingdoms.mjs';

import { day, initialClock, weatherTypes, skies, publicWeather, phaseAt } from './almanac.mjs';
export {
  day,
  weatherTypes,
  weatherEffect,
  publicWeather,
  months,
  weekdays,
  timeText,
  dateParts,
  dateText,
} from './almanac.mjs';

const limit = day * 360 * 9999;
export const terrain = {
  Road: 1,
  Plains: 0.9,
  Forest: 0.7,
  Hills: 0.75,
  Mountains: 0.5,
  Marsh: 0.5,
  Desert: 0.6,
};
export const pace = { Slow: 2, Normal: 3, Fast: 4 };
export const mounts = { 'On foot': 1, Horse: 1.5, 'Pack mule': 1.15, Wagon: 0.85 };
const defaultTravel = { terrain: 'Road', pace: 'Normal', mount: 'On foot', automatic: false };
export const worldState = (c) =>
  c.world ?? {
    ...initialClock(c),
    daily: true,
    lighting: true,
    travel: { ...defaultTravel },
    march: null,
    legs: [],
    people: [],
    standings: [],
    crimes: [],
    events: [],
    log: [],
  };
const edit = (c) => (c.world ??= worldState(c));
export const worldDay = (c) => Math.floor(worldState(c).now / day);
export const worldMinute = (c) => worldState(c).now % day;
export function timestamp(year, month, date, time) {
  if (
    !integer(year, 1, 9999) ||
    !integer(month, 0, 11) ||
    !integer(date, 1, 30) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    throw Error('Choose a valid date and time.');
  return (
    ((year - 1) * 360 + month * 30 + date - 1) * day + Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
  );
}
// Weighted seasonal decks. A day has the same forecast across refreshes and
// stepping an hour at a time gives the same sky as jumping an entire week.
const seasons = [
  ['Clear', 'Rain', 'Overcast', 'Rain', 'Fog', 'Clear', 'Wind', 'Storm'],
  ['Clear', 'Heat', 'Clear', 'Heat', 'Overcast', 'Clear', 'Storm', 'Wind'],
  ['Wind', 'Rain', 'Overcast', 'Fog', 'Clear', 'Overcast', 'Storm', 'Fog'],
  ['Snow', 'Clear', 'Snow', 'Fog', 'Overcast', 'Snow', 'Wind', 'Storm'],
];
// Each region keeps its own seasonal profile. The campaign still has one
// current sky, which the DM can override until the next midnight or lock.
const climateDecks = {
  Temperate: seasons,
  Coastal: [
    ['Rain', 'Wind', 'Fog', 'Rain', 'Overcast', 'Clear', 'Fog', 'Storm'],
    ['Clear', 'Clear', 'Wind', 'Heat', 'Fog', 'Clear', 'Rain', 'Wind'],
    ['Storm', 'Rain', 'Overcast', 'Fog', 'Wind', 'Rain', 'Storm', 'Fog'],
    ['Rain', 'Overcast', 'Wind', 'Fog', 'Snow', 'Rain', 'Wind', 'Storm'],
  ],
  Alpine: [
    ['Snow', 'Wind', 'Overcast', 'Snow', 'Fog', 'Clear', 'Wind', 'Storm'],
    ['Clear', 'Rain', 'Clear', 'Fog', 'Overcast', 'Clear', 'Storm', 'Wind'],
    ['Wind', 'Snow', 'Overcast', 'Fog', 'Clear', 'Snow', 'Storm', 'Wind'],
    ['Snow', 'Wind', 'Snow', 'Snow', 'Clear', 'Snow', 'Snow', 'Storm'],
  ],
  Arid: [
    ['Clear', 'Wind', 'Heat', 'Clear', 'Wind', 'Clear', 'Heat', 'Rain'],
    ['Heat', 'Clear', 'Heat', 'Heat', 'Wind', 'Heat', 'Heat', 'Clear'],
    ['Wind', 'Clear', 'Heat', 'Heat', 'Clear', 'Clear', 'Wind', 'Storm'],
    ['Clear', 'Wind', 'Overcast', 'Clear', 'Rain', 'Clear', 'Wind', 'Clear'],
  ],
  Tropical: [
    ['Clear', 'Heat', 'Rain', 'Fog', 'Rain', 'Heat', 'Overcast', 'Rain'],
    ['Storm', 'Rain', 'Heat', 'Rain', 'Overcast', 'Storm', 'Heat', 'Storm'],
    ['Rain', 'Fog', 'Storm', 'Rain', 'Wind', 'Rain', 'Overcast', 'Storm'],
    ['Heat', 'Clear', 'Rain', 'Clear', 'Wind', 'Fog', 'Clear', 'Heat'],
  ],
};
export const climates = Object.keys(climateDecks);
export function weatherRegion(c) {
  const key = c.world?.forecastMap;
  return key && c.maps?.some((m) => m.id === key) ? key : 'main';
}
export function climateFor(c, mapId = weatherRegion(c)) {
  return c.world?.climates?.find((r) => r.mapId === mapId)?.profile || 'Temperate';
}
export function saveClimate(c, mapId, profile) {
  if (!climates.includes(profile) || !mapsOf(c).some((m) => m.id === mapId))
    throw Error('Choose a current atlas region and a valid climate.');
  const w = edit(c);
  w.forecastMap = mapId;
  w.climates = (w.climates || []).filter((r) => r.mapId !== mapId);
  if (profile !== 'Temperate') w.climates.push({ mapId, profile });
}
export function forecast(c, d, mapId = weatherRegion(c)) {
  const w = worldState(c);
  if (!w.daily || d === worldDay(c)) return w.weather;
  const seed = Math.imul(d + 37, 0x45d9f3b);
  return climateDecks[climateFor(c, mapId)][Math.floor((d % 360) / 90)][((seed >>> 15) ^ seed) & 7];
}

// Recurring observances are projected from one start date. A time skip
// never creates copies or applies a world event behind the DM's back.
export const recurrences = { Yearly: 360, Seasonal: 90, Monthly: 30 };
export function upcomingFestivals(c, at = worldState(c).now) {
  return (c.world?.festivals || [])
    .map((festival) => {
      const period = recurrences[festival.repeat] * day;
      const cycles = Math.max(0, Math.ceil((at - festival.start) / period));
      const next = festival.start + cycles * period;
      return { ...festival, at: next < limit ? next : null };
    })
    .sort((a, b) => (a.at ?? limit) - (b.at ?? limit));
}
function festivalOK(f) {
  return (
    name(f.name, 160) &&
    string(f.detail) &&
    optional(f.locationId) &&
    timestampOK(f.start) &&
    typeof f.repeat === 'string' &&
    Object.hasOwn(recurrences, f.repeat)
  );
}
export function saveFestival(c, values) {
  const { name, detail = '', locationId = '', start, repeat = 'Yearly' } = values;
  const festival = { name, detail, locationId, start, repeat };
  if (!festivalOK(festival))
    throw Error('Choose a name, starting date and repeat interval. Notes can be up to 5,000 characters.');
  const list = (edit(c).festivals ??= []);
  if (values.id) {
    const existing = list.find((f) => f.id === values.id);
    if (!existing) throw Error('This festival no longer exists.');
    Object.assign(existing, festival);
    return existing.id;
  }
  const key = id();
  list.push({ ...festival, id: key });
  return key;
}
export function removeFestival(c, key) {
  const w = worldState(c);
  if (!w.festivals?.some((f) => f.id === key)) throw Error('This festival no longer exists.');
  w.festivals = w.festivals.filter((f) => f.id !== key);
}
function note(w, text) {
  w.log.unshift({ at: w.now, text });
  if (w.log.length > 150) w.log.length = 150;
}
export function setWeather(c, weather) {
  if (!weatherTypes.includes(weather)) throw Error('Unknown weather.');
  const w = edit(c);
  if (weather !== w.weather) note(w, 'Weather changed to ' + weather.toLowerCase() + '.');
  w.weather = weather;
  return publicWeather(c);
}
function moveClock(c, at) {
  if (!integer(at, 0, limit - 1)) throw Error('Choose a date between years 1 and 9999.');
  const w = edit(c);
  w.weather = forecast(c, Math.floor(at / day));
  if (w.march && (at < w.now || at - w.march.last >= 480)) w.march = null;
  w.now = at;
  if (w.lighting) c.night = phaseAt(at) === 'Night';
  return publicWeather(c);
}
export function setClock(c, at, lighting = true) {
  edit(c).lighting = lighting;
  const info = moveClock(c, at);
  note(c.world, 'Calendar set to ' + info.date + ' · ' + info.time + '.');
  return info;
}
export function duration(minutes) {
  return (
    [
      minutes >= day && Math.floor(minutes / day) + 'd',
      minutes % day >= 60 && Math.floor((minutes % day) / 60) + 'h',
      minutes % 60 && (minutes % 60) + 'm',
    ]
      .filter(Boolean)
      .join(' ') || '0m'
  );
}
export function advanceTime(c, minutes, label = 'Time passed') {
  if (!integer(minutes, 1, limit - 1)) throw Error('Advance by a positive whole number of minutes.');
  const result = moveClock(c, worldState(c).now + minutes);
  note(c.world, label + ' · ' + duration(minutes));
  return result;
}

// A location on a daily rota is a DM hint. It never relocates a token on a
// hidden floor or changes a codex entry's shared fields.
export function npcActivity(c, npcOrId) {
  const npc = typeof npcOrId === 'string' ? c.entries.find((e) => e.id === npcOrId) : npcOrId;
  if (npc?.type !== 'npc') return { locationId: '', activity: '' };
  const plan = worldState(c).people.find((p) => p.id === npc.id);
  const slot = plan?.slots.findLast((s) => s.time <= worldMinute(c)) || plan?.slots.at(-1);
  const place = slot?.locationId || npc.locationId;
  const locationId = place && c.entries.some((e) => e.id === place && e.type === 'location') ? place : '';
  return { locationId, activity: slot?.activity || npc.role || '', time: slot?.time };
}
export const npcLocation = (c, npcOrId) => npcActivity(c, npcOrId).locationId;
export function npcPlan(c, key) {
  return (
    worldState(c).people.find((p) => p.id === key) || { id: key, allegiance: '', slots: [], memories: [] }
  );
}
function ensurePerson(c, key) {
  if (!c.entries.some((e) => e.id === key && e.type === 'npc')) throw Error('This NPC no longer exists.');
  const person = npcPlan(c, key),
    w = edit(c);
  if (!w.people.includes(person)) w.people.push(person);
  return person;
}
export function saveSchedule(c, key, allegiance, slots) {
  if (new Set(slots.map((s) => s.time)).size !== slots.length)
    throw Error('Use different start times for each activity.');
  if (slots.some((s) => !s.activity.trim())) throw Error('Give every shift an activity.');
  Object.assign(ensurePerson(c, key), { allegiance, slots: [...slots].sort((a, b) => a.time - b.time) });
}
export function addMemory(c, key, text, delta) {
  if (!text.trim()) throw Error('Describe the memory.');
  const person = ensurePerson(c, key);
  person.memories.unshift({ id: id(), at: c.world.now, text, delta });
}
export function worldGroups(c) {
  return [
    ...c.entries
      .filter((e) => e.type === 'faction')
      .map((e) => ({
        ...e,
        key: 'faction/' + e.id,
        kind: 'Faction',
        mapId: '',
        sites: e.locationId ? [e.locationId] : [],
      })),
    ...mapsOf(c).flatMap((m) =>
      kingdomsFor(c, m.id).map((k) => ({
        ...k,
        key: 'kingdom/' + m.id + '/' + k.id,
        kind: 'Kingdom',
        mapId: m.id,
        mapName: m.name,
      })),
    ),
  ];
}
export function disposition(score) {
  if (score >= 60)
    return {
      rank: 'Allied',
      price: 0.8,
      detail: 'Trusted with private roads, safe houses and introductions.',
    };
  if (score >= 25)
    return { rank: 'Friendly', price: 0.9, detail: 'A contact offers directions and a fairer price.' };
  if (score <= -60)
    return { rank: 'Hostile', price: 1.5, detail: 'Doors close. A sponsor must vouch for the party.' };
  if (score <= -25)
    return { rank: 'Wary', price: 1.2, detail: 'Expect a deposit and questions at the gate.' };
  return { rank: 'Neutral', price: 1, detail: 'Ordinary terms. A favour could open doors.' };
}
export function standing(c, key) {
  const w = worldState(c),
    score = w.standings.find((s) => s.key === key)?.score ?? 0;
  const bounty = w.crimes.reduce(
    (total, x) => total + (x.target === key && x.status === 'Open' ? x.amount : 0),
    0,
  );
  return { ...disposition(score), score, bounty };
}
export function attitude(c, key) {
  const p = npcPlan(c, key);
  const score = clamp(
    p.memories.reduce((s, m) => s + m.delta, 0) + Math.trunc(standing(c, p.allegiance).score / 2),
    -100,
    100,
  );
  return { ...disposition(score), score };
}
export function changeStanding(c, key, delta, reason) {
  const group = worldGroups(c).find((g) => g.key === key);
  if (!group || !integer(delta, -200, 200))
    throw Error('Choose a current kingdom or faction and a valid change.');
  const w = edit(c);
  let rep = w.standings.find((s) => s.key === key);
  if (!rep) w.standings.push((rep = { key, score: 0 }));
  const before = rep.score;
  rep.score = clamp(before + delta, -100, 100);
  note(w, group.name + ' · ' + before + ' → ' + rep.score + (reason ? ' · ' + reason : ''));
}
export function issueWarrant(c, target, subject, charge, amount, penalty) {
  if (!charge.trim() || !subject.trim() || !integer(amount, 1, 9999999) || !integer(penalty, 0, 100))
    throw Error('Provide an accused party, a charge, a positive bounty and a valid penalty.');
  changeStanding(c, target, -penalty, 'Warrant for ' + subject + ' · ' + charge + ' · ' + amount + ' gp');
  const w = edit(c);
  w.crimes.unshift({ id: id(), at: w.now, target, subject, charge, amount, status: 'Open' });
}
export function settleWarrant(c, key, status) {
  const crime = worldState(c).crimes.find((x) => x.id === key && x.status === 'Open');
  if (!crime || !['Paid', 'Pardoned'].includes(status)) throw Error('Select an open warrant.');
  crime.status = status;
  note(c.world, status + ' · ' + crime.subject + ' · ' + crime.charge + ' · ' + crime.amount + ' gp');
}

// Dates determine readiness. Only the DM's explicit decision changes a
// faction, quest or sky. Clearing a deadline is idempotent across reloads.
export function eventQueue(c) {
  return worldState(c)
    .events.filter((e) => e.status === 'Pending')
    .sort((a, b) => a.at - b.at);
}
export function saveEvent(c, values) {
  if (!values.name?.trim()) throw Error('Give the event a name.');
  if (values.delta && !values.target) throw Error('Choose who changes their opinion of the party.');
  if (!integer(values.at, worldState(c).now, limit - 1)) throw Error('Set the deadline for now or later.');
  const w = edit(c);
  const existing = values.id && w.events.find((e) => e.id === values.id && e.status === 'Pending');
  if (values.id && !existing) throw Error('Only pending events can be changed.');
  const row = {
    id: existing?.id || id(),
    start: existing?.start ?? w.now,
    at: values.at,
    status: 'Pending',
    name: values.name,
    detail: values.detail || '',
    locationId: values.locationId || '',
    target: values.target || '',
    delta: values.delta || 0,
    weather: values.weather || '',
    questId: values.questId || '',
    questStatus: values.questStatus || 'On hold',
  };
  if (row.at < row.start) row.start = w.now;
  if (existing) Object.assign(existing, row);
  else w.events.push(row);
  return row.id;
}
export function resolveEvent(c, key, apply) {
  const w = worldState(c),
    event = w.events.find((e) => e.id === key && e.status === 'Pending');
  if (!event || (apply && event.at > w.now)) throw Error('That event is not ready for resolution.');
  if (apply) {
    const quest = c.entries.find((e) => e.id === event.questId && e.type === 'quest');
    if (event.questId && !quest) throw Error('The quest was removed. Edit the event to choose another.');
    if (event.delta) changeStanding(c, event.target, event.delta, event.name);
    if (event.weather) setWeather(c, event.weather);
    if (quest) quest.status = event.questStatus;
  }
  event.status = apply ? 'Applied' : 'Dismissed';
  note(w, event.status + ' · ' + event.name);
}

// Measure the last two trail points on the selected chart.
// The fog "link" checkbox only controls drawing a corridor of known terrain.
export function travelEstimate(c, mapId, trail, aspect = 1.5, options = {}) {
  const w = worldState(c),
    prefs = { ...w.travel, ...options };
  const a = trail?.at(-2),
    b = trail?.at(-1);
  const miles = options.miles ?? (a && b ? atlasDistance(a, b, atlasWidth(c, mapId), aspect) : 0);
  if (!Number.isFinite(miles) || miles < 0 || miles > 100000)
    throw Error('Choose a trip up to 100,000 miles.');
  const base = terrain[prefs.terrain] * pace[prefs.pace] * mounts[prefs.mount];
  if (!Number.isFinite(base) || base <= 0) throw Error('Choose terrain, pace and transport.');
  let remaining = miles,
    moving = 0,
    minutes = 0,
    camps = 0,
    used = w.march?.used || 0;
  const weather = new Set();
  while (remaining > 1e-8) {
    if (used === 480) {
      minutes += Math.max(0, 960 - (minutes ? 0 : w.now - w.march.last));
      camps++;
      used = 0;
    }
    const at = w.now + minutes;
    const sky = forecast(c, Math.floor(at / day), mapId);
    weather.add(sky);
    const speed = base * skies[sky][0];
    const step = Math.min(
      480 - used,
      day - (at % day),
      Math.max(1, Math.ceil((remaining * 60) / speed - 1e-8)),
    );
    remaining -= (step * speed) / 60;
    moving += step;
    minutes += step;
    used += step;
  }
  const destination =
    options.miles == null &&
    b &&
    c.entries.find(
      (e) => e.type === 'location' && (e.mapId || 'main') === mapId && e.x === b.x && e.y === b.y,
    );
  const detail = {
    Slow: 'The party can hide its approach and forage between stops.',
    Normal: 'A steady march leaves time to spot tracks and landmarks.',
    Fast: 'Consider a −5 penalty to passive Perception on the road.',
  }[prefs.pace];
  return {
    miles,
    moving,
    minutes,
    camps,
    used,
    detail,
    destination: destination?.id || '',
    weather: [...weather],
    signature: a && b ? [trail.length, a.x, a.y, b.x, b.y].join('/') : '',
    arrival: w.now + minutes,
    speed: base * skies[w.weather][0],
  };
}
export function saveTravelSettings(c, options) {
  const { terrain, pace, mount, automatic } = options;
  edit(c).travel = { terrain, pace, mount, automatic };
}
// A later edit to an arrival prompt or the clock must survive a map undo.
const travelFields = ['now','weather','forecastMap','march','legs'];
function captureLeg(c) {
  const clock = worldState(c);
  return structuredClone({night:c.night, ...Object.fromEntries(travelFields.map(k=>[k,clock[k]]))});
}
// Record only fields that a time tick can alter. A later manual change to
// any one of them disallows a clock rewind, preserving the newer decision.
const legFields={
  rule:['remaining','progress','last','status','reason','detected','pendingFor'],
  object:['x','y','hidden','unlit','lightRadius'],
  campaign:['alerts']
};
function legTarget(c,change) {
  if(!change||!Object.hasOwn(legFields,change.kind)||!legFields[change.kind].includes(change.field))return;
  if(change.kind==='campaign')return c;
  if(change.kind==='rule')return c.mechanisms?.find(r=>r.id===change.id);
  return c.interiors?.find(p=>p.id===change.bid)?.floors.find(f=>f.id===change.fid)?.objects.find(o=>o.id===change.id);
}
const matchesLeg=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
export function recordTravelEffects(before,c) {
  const leg=c.journeyUndo?.at(-1);
  if(!leg||leg.signature===before.journeyUndo?.at(-1)?.signature||leg.after?.now!==c.world?.now||
    leg.before?.now!==worldState(before).now||!c.mechanisms?.length)return;
  const edits=[],seen=new Set();
  function record(ref) {
    const key=JSON.stringify(ref);
    if(seen.has(key))return;
    seen.add(key);
    const fields=legFields[ref.kind],query={...ref,field:fields[0]};
    const a=legTarget(before,query),b=legTarget(c,query);
    if(!a||!b)return;
    for(const field of fields)if(!matchesLeg(a[field],b[field]))
      edits.push({...ref,field,from:structuredClone(a[field]??null),to:structuredClone(b[field]??null)});
  }
  record({kind:'campaign'});
  for(const r of c.mechanisms) {
    record({kind:'rule',id:r.id});
    if(!['fuel','patrol','reset'].includes(r.when))continue;
    for(const id of [r.source,...(r.homes||[]).map(o=>o.id)])record({kind:'object',bid:r.bid,fid:r.fid,id});
  }
  // A repopulation that revives a combatant belongs to combat history.
  // Never partially rewind a fight or duplicate an unbounded undo record.
  if(!matchesLeg(before.combat,c.combat)||JSON.stringify(edits).length>128000)leg.locked=true;
  else if(edits.length)leg.effects=edits;
}
export function reversibleLeg(c,mapId,trail) {
  const undo = c.journeyUndo?.at(-1), w=c.world;
  if (!w || !undo || undo.locked || undo.mapId!==mapId || !Array.isArray(undo.events) || !trail || trail.length<2) return;
  if(undo.effects&&(!Array.isArray(undo.effects)||undo.effects.some(p=>{
    const current=legTarget(c,p);
    return !current||!matchesLeg(current[p.field],p.to);
  })))return;
  const [a,b]=trail.slice(-2);
  if (undo.signature!==[trail.length,a.x,a.y,b.x,b.y].join('/')) return;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if (!same(captureLeg(c),undo.after) || !same(w.log[0],undo.note) ||
      undo.events.some(e=>!same(e,w.events.find(row=>row.id===e.id)))) return;
  return undo;
}
export function rewindLeg(c,mapId,trail) {
  const undo=reversibleLeg(c,mapId,trail);
  if (!undo) throw Error('This journey has changed. Check the calendar before undoing the route.');
  const w=c.world, before=undo.before;
  for(const change of undo.effects||[]) {
    const dest=legTarget(c,change);
    if(change.from===null)delete dest[change.field];
    else dest[change.field]=change.from;
  }
  for (const key of travelFields) {
    if (before[key]===undefined) delete w[key]; else w[key]=before[key];
  }
  if (before.night===undefined) delete c.night; else c.night=before.night;
  w.log.shift();
  if (undo.dropped) w.log.push(undo.dropped);
  w.events=w.events.filter(e=>!undo.events.some(r=>r.id===e.id));
  c.journeyUndo.pop();
  if (!c.journeyUndo.length) delete c.journeyUndo;
}
export function applyTravel(c, mapId, trail, aspect, options = {}) {
  const trip = travelEstimate(c, mapId, trail, aspect, options),
    w = worldState(c);
  const leg = w.legs.find((l) => l.mapId === mapId);
  if (!trip.minutes) throw Error('Choose two different points on the atlas.');
  if (trip.signature && leg?.signature === trip.signature)
    throw Error('The clock already includes this leg.');
  const log =
    trip.miles.toFixed(1) +
    ' mi · ' +
    (options.terrain || w.travel.terrain) +
    ' · ' +
    (options.mount || w.travel.mount) +
    ' · ' +
    trip.camps +
    (trip.camps === 1 ? ' camp' : ' camps');
  if (trip.arrival >= limit) throw Error('The journey ends after year 9999.');
  const before=captureLeg(c), count=w.events.length, dropped=w.log[149];
  edit(c).forecastMap = mapId || 'main';
  advanceTime(c, trip.minutes, log);
  c.world.march = { last: trip.arrival, used: trip.used };
  if (trip.signature) {
    if (leg) leg.signature = trip.signature;
    else c.world.legs.push({ mapId, signature: trip.signature });
  }
  // Arrival is a prompt, never a covert disposition change or deduction.
  if (trip.destination) {
    for (const group of worldGroups(c).filter((g) => g.sites.includes(trip.destination))) {
      const { bounty, rank } = standing(c, group.key);
      if (bounty || rank === 'Hostile' || rank === 'Allied')
        saveEvent(c, {
          name:
            group.name +
            (bounty
              ? ' · A notice at the gate'
              : rank === 'Allied'
                ? ' · A familiar banner'
                : ' · Barred gates'),
          at: trip.arrival,
          locationId: trip.destination,
          target: group.key,
          detail: bounty
            ? 'A clerk checks an open warrant worth ' + bounty + ' gp. Who recognises the party?'
            : rank === 'Allied'
              ? 'An old friend offers shelter and a warning about the road ahead.'
              : 'A guard demands a local sponsor before the party can enter.',
        });
    }
  }
  if (trip.signature) {
    const stack = c.journeyUndo ??= [];
    stack.push({mapId,signature:trip.signature,before,dropped,after:captureLeg(c),
      note:c.world.log[0],events:structuredClone(c.world.events.slice(count))});
    if (stack.length>20) stack.shift();
  }
  return trip;
}
export function recordTravel(c, mapId, trail, aspect = 1.5) {
  if (!c.world?.travel?.automatic || trail.length < 2) return null;
  const trip = travelEstimate(c, mapId, trail, aspect);
  if (!trip.minutes || c.world.legs.some((l) => l.mapId === mapId && l.signature === trip.signature))
    return null;
  return applyTravel(c, mapId, trail, aspect);
}

function integer(n, lo, hi) {
  return Number.isSafeInteger(n) && n >= lo && n <= hi;
}
const timestampOK = (n) => integer(n, 0, limit - 1);
const string = (s, max = 5000) => typeof s === 'string' && s.length <= max;
const name = (s, max = 300) => string(s, max) && !!s.trim();
const validId = (s) => typeof s === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,127}$/.test(s);
const optional = (s) => s === '' || validId(s);
const groupKey = (s) => {
  if (!string(s, 270)) return false;
  const [kind, a, b, extra] = s.split('/');
  return (
    validId(a) &&
    ((kind === 'faction' && b === undefined) || (kind === 'kingdom' && validId(b) && extra === undefined))
  );
};
const object = (o) => o && typeof o === 'object' && !Array.isArray(o);
function rows(list, key, valid) {
  const seen = new Set();
  return (
    Array.isArray(list) &&
    list.every((r) => {
      if (!object(r) || !valid(r)) return false;
      if (key && (seen.has(r[key]) || (key === 'id' && !validId(r.id)))) return false;
      if (key) seen.add(r[key]);
      return true;
    })
  );
}
export function validateWorld(c) {
  const w = c.world;
  if (w === undefined) return;
  const check = (v, field) => {
    if (!v) throw Error('Invalid living world ' + field + '.');
  };
  check(
    object(w) &&
      timestampOK(w.now) &&
      weatherTypes.includes(w.weather) &&
      typeof w.daily === 'boolean' &&
      typeof w.lighting === 'boolean',
    'clock or weather',
  );
  const t = w.travel;
  check(w.forecastMap === undefined || validId(w.forecastMap), 'forecast region');
  check(
    w.climates === undefined ||
      rows(w.climates, 'mapId', (r) => validId(r.mapId) && climates.includes(r.profile)),
    'climate',
  );
  check(w.festivals === undefined || rows(w.festivals, 'id', festivalOK), 'recurring festival');
  check(
    object(t) &&
      Object.hasOwn(terrain, t.terrain) &&
      Object.hasOwn(pace, t.pace) &&
      Object.hasOwn(mounts, t.mount) &&
      [t.terrain, t.pace, t.mount].every((v) => typeof v === 'string') &&
      typeof t.automatic === 'boolean',
    'travel settings',
  );
  check(
    w.march === null || (object(w.march) && integer(w.march.last, 0, w.now) && integer(w.march.used, 1, 480)),
    'travel time',
  );
  check(
    rows(w.legs, 'mapId', (l) => validId(l.mapId) && name(l.signature, 250)),
    'travel history',
  );
  check(
    rows(
      w.people,
      'id',
      (p) =>
        (p.allegiance === '' || groupKey(p.allegiance)) &&
        rows(
          p.memories,
          'id',
          (m) => timestampOK(m.at) && name(m.text, 5000) && integer(m.delta, -100, 100),
        ) &&
        rows(
          p.slots,
          'time',
          (s) => integer(s.time, 0, day - 1) && optional(s.locationId) && name(s.activity, 300),
        ) &&
        p.slots.every((s, i) => !i || s.time > p.slots[i - 1].time),
    ),
    'NPC schedule or memory',
  );
  check(
    rows(w.standings, 'key', (s) => groupKey(s.key) && integer(s.score, -100, 100)),
    'reputation',
  );
  check(
    rows(
      w.crimes,
      'id',
      (x) =>
        timestampOK(x.at) &&
        groupKey(x.target) &&
        name(x.subject) &&
        name(x.charge) &&
        integer(x.amount, 1, 9999999) &&
        ['Open', 'Paid', 'Pardoned'].includes(x.status),
    ),
    'warrant',
  );
  check(
    rows(
      w.events,
      'id',
      (e) =>
        timestampOK(e.start) &&
        timestampOK(e.at) &&
        e.at >= e.start &&
        ['Pending', 'Applied', 'Dismissed'].includes(e.status) &&
        name(e.name, 400) &&
        string(e.detail) &&
        optional(e.locationId) &&
        optional(e.questId) &&
        ['Active', 'Completed', 'On hold'].includes(e.questStatus) &&
        (e.weather === '' || weatherTypes.includes(e.weather)) &&
        integer(e.delta, -100, 100) &&
        ((!e.target && e.target === '' && !e.delta) || groupKey(e.target)),
    ),
    'event',
  );
  check(
    rows(w.log, '', (l) => timestampOK(l.at) && name(l.text, 6000)),
    'journal',
  );
}
