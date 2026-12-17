import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSeed } from '../seed.mjs';
import { publicWeather } from '../public/almanac.mjs';
import { playerAtlas } from '../public/exploration.mjs';
import {
  worldState,
  worldDay,
  worldMinute,
  advanceTime,
  setClock,
  setWeather,
  forecast,
  saveClimate,
  climateFor,
  saveFestival,
  removeFestival,
  upcomingFestivals,
  weatherRegion,
  timestamp,
  day,
  saveEvent,
  eventQueue,
  resolveEvent,
  npcActivity,
  npcLocation,
  saveSchedule,
  addMemory,
  attitude,
  worldGroups,
  standing,
  changeStanding,
  issueWarrant,
  settleWarrant,
  travelEstimate,
  applyTravel,
  recordTravel,
  saveTravelSettings,
  validateWorld,
} from '../public/world-clock.mjs';

const party = () => {
  const c = makeSeed();
  c.entries.push(
    { id: 'guild', type: 'faction', name: 'The fishers' },
    { id: 'smith', type: 'npc', name: 'Lo', locationId: 'alder' },
    { id: 'bell', type: 'quest', name: 'Silence', status: 'Active' },
  );
  return c;
};
const guild = 'faction/guild',
  crown = 'kingdom/main/alderhold';
test('Regional forecasts retain temperate defaults, manual weather and the travel region across midnight', () => {
  const c = party();
  c.maps.push({ id: 'summit', name: 'High peaks', image: '' });
  const original = Array.from({ length: 10 }, (_, i) => forecast(c, i + 1));
  assert.equal(climateFor(c), 'Temperate');
  assert.equal(c.world, undefined);
  setWeather(c, 'Rain');
  saveClimate(c, 'summit', 'Alpine');
  assert.equal(c.world.weather, 'Rain');
  assert.equal(weatherRegion(c), 'summit');
  assert.deepEqual(
    original,
    Array.from({ length: 10 }, (_, i) => forecast(c, i + 1, 'main')),
  );
  assert.notDeepEqual(
    original,
    Array.from({ length: 10 }, (_, i) => forecast(c, i + 1)),
  );
  saveClimate(c, 'main', 'Arid');
  assert.equal(climateFor(c, 'summit'), 'Alpine');
  assert.equal(climateFor(c), 'Arid');
  const route = travelEstimate(c, 'summit', [], 1.5, { miles: 44 });
  const expected = forecast(c, Math.floor(route.arrival / day), 'summit');
  applyTravel(c, 'summit', [], 1.5, { miles: 44 });
  assert.equal(weatherRegion(c), 'summit');
  assert.equal(c.world.weather, expected);
  c.world.daily = false;
  setWeather(c, 'Heat');
  advanceTime(c, 100 * day);
  assert.equal(c.world.weather, 'Heat');
  assert.equal(forecast(c, worldDay(c) + 1, 'summit'), 'Heat');
  assert.throws(() => saveClimate(c, 'main', 'unknown'));
  c.maps = [];
  assert.equal(weatherRegion(c), 'main');
  validateWorld(c);
  assert.throws(() =>
    validateWorld({ world: { ...c.world, climates: [{ mapId: 'main', profile: '__proto__' }] } }),
  );
});
test('Named celebrations repeat at the same hour across years with no automatic events or player metadata', () => {
  const c = party();
  const start = timestamp(1, 11, 30, '23:30');
  setClock(c, start);
  const key = saveFestival(c, { name: 'SECRET moonrise', start, locationId: 'alder', detail: 'Hidden heir' });
  const monthly = saveFestival(c, { name: 'Market', start, repeat: 'Monthly' });
  saveFestival(c, { name: 'Parade', start, repeat: 'Seasonal' });
  assert.equal(upcomingFestivals(c)[0].at, start);
  advanceTime(c, 31);
  assert.deepEqual(
    upcomingFestivals(c).map((f) => f.at),
    [start + 30 * day, start + 90 * day, start + 360 * day],
  );
  advanceTime(c, 360 * day * 11);
  assert.equal(upcomingFestivals(c).find((f) => f.id === key).at, timestamp(13, 11, 30, '23:30'));
  saveFestival(c, { id: monthly, start, name: 'Fair day', repeat: 'Monthly' });
  assert.equal(upcomingFestivals(c)[0].name, 'Fair day');
  removeFestival(c, monthly);
  assert.equal(c.world.festivals.length, 2);
  assert.equal(c.world.events.length, 0);
  saveClimate(c, 'main', 'Arid');
  addMemory(c, 'smith', 'SECRET apprentice', 5);
  const projection = playerAtlas(c, 'main');
  assert.deepEqual(projection.mood, { sound: 'quiet', effects: true, ...publicWeather(c) });
  assert.doesNotMatch(JSON.stringify(projection), /SECRET|Hidden|Parade|forecast|climate|Arid|apprentice/);
  assert.doesNotMatch(JSON.stringify(publicWeather(c)), /SECRET|Hidden|Parade|forecast|climate/);
  assert.deepEqual(Object.keys(publicWeather(c)).sort(), ['date', 'phase', 'time', 'weather']);
  validateWorld(c);
  assert.throws(() => saveFestival(c, { name: 'Bad', repeat: 'Daily', start }));
  assert.throws(() =>
    validateWorld({ world: { ...c.world, festivals: [{ ...c.world.festivals[0], start: -1 }] } }),
  );
});
test('Old campaigns have read-only defaults, a private, deterministic calendar and explicit map lighting', () => {
  const c = { night: true };
  validateWorld(c);
  assert.deepEqual(publicWeather(c), {
    weather: 'Clear',
    time: '22:00',
    date: '1 Seedwake, 1',
    phase: 'Night',
  });
  assert.equal(c.world, undefined);
  setClock(c, timestamp(19, 11, 30, '23:59'));
  advanceTime(c, 1);
  assert.equal(publicWeather(c).date, '1 Seedwake, 20');
  assert.equal(worldDay(c), 19 * 360);
  assert.equal(worldMinute(c), 0);
  for (const [time, phase, night] of [
    ['04:59', 'Night', true],
    ['05:00', 'Dawn', false],
    ['07:00', 'Day', false],
    ['18:00', 'Dusk', false],
    ['20:00', 'Night', true],
  ]) {
    setClock(c, timestamp(20, 0, 1, time));
    assert.equal(publicWeather(c).phase, phase);
    assert.equal(c.night, night);
  }
  setClock(c, 480, false);
  advanceTime(c, 10);
  assert.equal(c.night, true);
  assert.throws(() => advanceTime(c, -10));
  assert.throws(() => advanceTime(c, 0.2));
  assert.throws(() => timestamp(1, 0, 31, '09:00'));
  assert.throws(() => timestamp(1, 0, 1, '24:00'));
  assert.throws(() => setWeather(c, 'SECRET'));
  const next = forecast(c, 17);
  const single = structuredClone(c);
  advanceTime(c, 17 * day);
  for (let i = 0; i < 17; i++) advanceTime(single, day);
  assert.equal(c.world.weather, next);
  assert.deepEqual(publicWeather(c), publicWeather(single));
  validateWorld(c);
});
test('A pending event needs a single explicit verdict, even after changing the clock or reloading', () => {
  const c = party();
  const first = saveEvent(c, {
    name: 'SECRET bells',
    at: 500,
    detail: 'SECRET thief',
    target: guild,
    delta: -25,
    questId: 'bell',
    questStatus: 'On hold',
    weather: 'Snow',
  });
  const second = saveEvent(c, { name: 'SECRET fog', at: 490, weather: 'Fog' });
  assert.deepEqual(
    eventQueue(c).map((e) => e.id),
    [second, first],
  );
  assert.throws(() => resolveEvent(c, first, true));
  advanceTime(c, 30);
  const copy = JSON.parse(JSON.stringify(c));
  assert.equal(standing(copy, guild).score, 0);
  assert.equal(copy.world.weather, 'Clear');
  resolveEvent(copy, second, false);
  resolveEvent(copy, first, true);
  assert.equal(copy.world.weather, 'Snow');
  assert.equal(copy.entries.find((e) => e.id === 'bell').status, 'On hold');
  assert.equal(standing(copy, guild).score, -25);
  assert.equal(eventQueue(copy).length, 0);
  assert.throws(() => resolveEvent(copy, first, true));
  setClock(copy, 480);
  advanceTime(copy, 30);
  assert.equal(eventQueue(copy).length, 0);
  assert.deepEqual(Object.keys(publicWeather(copy)).sort(), ['date', 'phase', 'time', 'weather']);
  assert.doesNotMatch(JSON.stringify(publicWeather(copy)), /SECRET/);
  validateWorld(copy);
});
test('Rotas wrap midnight, fall back to codex locations and combine private memory with group reputation', () => {
  const c = party();
  const person = c.entries.find((e) => e.id === 'smith');
  saveSchedule(c, 'smith', guild, [
    { time: 1080, activity: 'Prayers', locationId: 'mirror' },
    { time: 480, activity: 'Forge', locationId: '' },
  ]);
  assert.equal(npcLocation(c, person), 'alder');
  advanceTime(c, 600);
  assert.equal(npcLocation(c, 'smith'), 'mirror');
  advanceTime(c, 600);
  assert.equal(npcActivity(c, 'smith').activity, 'Prayers');
  assert.equal(person.locationId, 'alder');
  assert.throws(() => saveSchedule(c, 'smith', guild, [{ time: 0 }, { time: 0 }]));
  changeStanding(c, guild, 40, 'Debt');
  addMemory(c, 'smith', 'A promise', 15);
  assert.equal(attitude(c, 'smith').score, 35);
  assert.equal(standing(c, guild).price, 0.9);
  assert(worldGroups(c).some((g) => g.key === crown));
  c.entries = c.entries.filter((e) => e.id !== 'mirror');
  assert.equal(npcLocation(c, 'smith'), '');
  validateWorld(c);
});
test('Travel respects aspect, pace, mounts, changing weather, camp boundaries and prior legs', () => {
  const c = party(),
    trail = [
      { x: 1, y: 15 },
      { x: 1, y: 20 },
    ];
  const opt = { terrain: 'Road', mount: 'On foot', pace: 'Normal', automatic: true };
  assert.equal(recordTravel(c, 'main', trail, 1.5), null);
  assert.equal(c.world, undefined);
  saveTravelSettings(c, opt);
  c.world.daily = false;
  assert.equal(travelEstimate(c, 'main', trail).miles, 24);
  assert.equal(travelEstimate(c, 'main', trail, 3).minutes, 240);
  assert.equal(travelEstimate(c, 'main', trail, 1.5, { mount: 'Horse' }).minutes, 320);
  assert.equal(travelEstimate(c, 'main', trail, 1.5, { pace: 'Fast' }).minutes, 360);
  assert.equal(travelEstimate(c, 'main', trail, 1.5, { terrain: 'Marsh' }).minutes, 1920);
  setWeather(c, 'Storm');
  assert.equal(travelEstimate(c, 'main', trail).minutes, 1920);
  setWeather(c, 'Clear');
  assert.equal(recordTravel(c, 'main', trail).minutes, 480);
  assert.equal(recordTravel(c, 'main', trail), null);
  assert.throws(() => applyTravel(c, 'main', trail), /already/);
  const march = travelEstimate(c, 'main', [], 1.5, { miles: 3 });
  assert.equal(march.camps, 1);
  assert.equal(march.minutes, 1020);
  advanceTime(c, 480);
  assert.equal(travelEstimate(c, 'main', [], 1.5, { miles: 3 }).minutes, 60);
  c.world.daily = true;
  const trip = applyTravel(c, 'main', [], 1.5, { miles: 250 });
  assert(trip.weather.length > 1);
  assert.equal(c.world.now, trip.arrival);
  validateWorld(c);
});
test('Warrants prompt DM review on arrival and are closed independently of standing', () => {
  const c = party();
  issueWarrant(c, crown, 'Party', 'Toll evasion', 45, 20);
  assert.equal(standing(c, crown).bounty, 45);
  assert.equal(standing(c, crown).score, -20);
  applyTravel(c, 'main', [
    { x: 54, y: 43 },
    { x: 55, y: 43 },
  ]);
  assert.equal(eventQueue(c)[0].locationId, 'alder');
  assert.equal(eventQueue(c)[0].at, c.world.now);
  settleWarrant(c, c.world.crimes[0].id, 'Paid');
  assert.equal(standing(c, crown).bounty, 0);
  assert.equal(standing(c, crown).score, -20);
  assert.throws(() => settleWarrant(c, c.world.crimes[0].id, 'Paid'));
  validateWorld(c);
});
test('The persisted world rejects malformed times, duplicate shifts, injected weather and impossible scores', () => {
  for (const invalid of [
    { now: -1 },
    { weather: '<script>' },
    { daily: 'no' },
    { log: {} },
    { legs: [null] },
    { travel: { ...worldState({}).travel, pace: 'constructor' } },
    { standings: [{ key: guild, score: 101 }] },
    { events: [{ id: 'secret' }] },
    { crimes: [{}] },
    { march: { last: 30, used: 481 } },
    {
      people: [
        {
          id: 'smith',
          allegiance: '',
          memories: [],
          slots: Array(2).fill({ time: 50, activity: 'Sit', locationId: '' }),
        },
      ],
    },
  ]) {
    assert.throws(() => validateWorld({ world: { ...worldState({}), ...invalid } }), /Invalid living world/);
  }
});
