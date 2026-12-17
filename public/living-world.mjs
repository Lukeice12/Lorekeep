import { h, icon, input, check, select, opt, area, clamp, mapOf, mapsOf } from './shared.mjs';
import { portrait } from './interiors/people.mjs';
import { crest } from './heraldry.mjs';
import { fogFor } from './exploration.mjs';
import { atlasWidth } from './atlas-scale.mjs';
import { restParty } from './adventure.mjs';
import {
  day,
  months,
  weekdays,
  timeText,
  dateText,
  dateParts,
  timestamp,
  duration,
  weatherTypes,
  weatherEffect,
  worldState,
  publicWeather,
  advanceTime,
  setClock,
  setWeather,
  forecast,
  climates,
  climateFor,
  saveClimate,
  weatherRegion,
  recurrences,
  upcomingFestivals,
  saveFestival,
  removeFestival,
  worldDay,
  terrain,
  pace,
  mounts,
  saveTravelSettings,
  travelEstimate,
  applyTravel,
  npcActivity,
  npcPlan,
  saveSchedule,
  addMemory,
  attitude,
  worldGroups,
  standing,
  changeStanding,
  issueWarrant,
  settleWarrant,
  eventQueue,
  saveEvent,
  resolveEvent,
} from './world-clock.mjs';

const choices = (values, chosen) => values.map((v) => opt(v, v, chosen)).join('');
const act = (action, symbol, label, key = '', cls = '', title = '') =>
  `<button type="button" class="${cls}" data-world="${action}" data-key="${h(key)}" ${title ? `aria-label="${h(title)}" title="${h(title)}"` : ''}>${symbol ? icon(symbol, 16) : ''}${h(label)}</button>`;
const number = (key, title, initial, min, max) =>
  input(key, title, initial, `type="number" step="1" min="${min}" max="${max}" required`);
const time = (key, label, value) => input(key, label, timeText(value), 'type="time" required');
const signed = (n) => (n > 0 ? '+' : '') + n;
const stamp = (at) => dateText(at) + ' · ' + timeText(at);
const keys = (c, type) =>
  c.entries.filter((e) => e.type === type).sort((a, b) => a.name.localeCompare(b.name));
const find = (c, key) => c.entries.find((e) => e.id === key);
const locations = (c, chosen, label = 'Any location') =>
  opt('', label, chosen) +
  keys(c, 'location')
    .map((e) => opt(e.id, e.name, chosen))
    .join('');
const powers = (c, chosen, blank = 'Unaffiliated') =>
  (blank ? opt('', blank, chosen) : '') +
  worldGroups(c)
    .map((g) => opt(g.key, g.name + ' · ' + (g.mapName || g.kind), chosen))
    .join('');
const dateInput = (at) => {
  const d = dateParts(at);
  return `<div class="lw-date">${number('date', 'Day', d.date, 1, 30)}
    ${select('month', 'Month', months.map((m, i) => opt(i, m, d.month)).join(''))}
    ${number('year', 'Year', d.year, 1, 9999)}${time('time', 'Time', at)}</div>`;
};
const formStamp = (v) => timestamp(+v.year, +v.month, +v.date, v.time);
const heading = (title, cta = '') => `<div class="lw-title"><h2>${h(title)}</h2>${cta}</div>`;
const hint = (title, body) => `<div class="lw-hint"><b>${h(title)}</b><p>${h(body)}</p></div>`;
const tabs = [
  ['almanac', 'CalendarDays', 'Calendar'],
  ['road', 'Route', 'Travel'],
  ['people', 'UsersRound', 'People'],
  ['factions', 'Flag', 'Factions'],
  ['events', 'Bell', 'Events'],
];
const due = (c) => eventQueue(c).filter((e) => e.at <= worldState(c).now);
const findGroup = (c, key) => worldGroups(c).find((g) => g.key === key);
const moon = (d) =>
  [
    'New moon',
    'Waxing crescent',
    'First quarter',
    'Waxing gibbous',
    'Full moon',
    'Waning gibbous',
    'Last quarter',
    'Waning crescent',
  ][Math.round(((d % 30) * 8) / 30) % 8];

// A miniature landscape for the campaign clock. The sun crosses the pass
// between dawn and dusk. At night the beacon and the stars come out.
function sky(c) {
  const w = worldState(c),
    { phase, weather } = publicWeather(c);
  const night = phase === 'Night';
  const t = night ? ((w.now + 240) % day) / 540 : ((w.now % day) - 300) / 900;
  const x = 225 + t * 225,
    y = 124 - Math.sin(Math.PI * t) * 78;
  const dark = ['Storm', 'Rain', 'Overcast', 'Snow', 'Fog'].includes(weather);
  const palette = night
    ? ['#121d32', '#536282', '#bfac94', '#3f5066', '#26384b']
    : dark
      ? ['#2f4652', '#8aa0a3', '#e5dfc7', '#638188', '#425e62']
      : phase === 'Day'
        ? ['#244d59', '#8fb0a4', '#f8ca86', '#648681', '#365b5d']
        : ['#423659', '#cc8065', '#ffcf80', '#935b52', '#593d49'];
  const dots = Array.from({ length: 55 }, (_, i) => {
    const x = (i * 149) % 526,
      y = (i * i * 7 + 11 * i) % 125;
    return weather === 'Rain' || weather === 'Storm'
      ? `<path d="M${x} ${y}l-3 8" stroke="#ddedf2" opacity=".35"/>`
      : `<circle cx="${x}" cy="${y}" r="${weather === 'Snow' ? 1.65 : i % 4 === 1 ? 1.1 : 0.6}" fill="#f3f5e1" opacity=".82"/>`;
  }).join('');
  return `<svg class="lw-sky" viewBox="0 0 530 185" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
   <defs>
    <linearGradient id="lw-sunset" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${palette[0]}"/><stop offset=".52" stop-color="${palette[1]}"/><stop offset=".78" stop-color="${palette[2]}"/></linearGradient>
    <radialGradient id="lw-halo"><stop stop-color="#fff5c3" stop-opacity=".85"/><stop offset="1" stop-color="#ffdc8d" stop-opacity="0"/></radialGradient>
    <path id="lw-tree" d="M0 0l-4 12 3-2-6 10 5-2-8 12 9-3v6h2v-6l9 3-8-12 5 2-6-10 3 2z"/>
   </defs>
   <path fill="url(#lw-sunset)" d="M0 0h530v185H0z"/>
   ${!dark && night ? dots : ''}
   <g transform="translate(${x} ${y})" opacity="${dark ? 0.3 : 1}">
     <circle r="82" fill="url(#lw-halo)"/><circle r="28" fill="none" stroke="#ffedbc" stroke-width=".6" opacity=".8"/>
     ${night ? '<path d="M3-18a18 18 0 1 0 14 25A17 17 0 0 1 3-18" fill="#ffffec"/>' : '<circle r="18" fill="#fff5cc"/>'}
   </g>
   <g fill="#e2decc" opacity="${dark ? 0.48 : 0.22}"><path d="M95 50q44-4 73-3c45-17 58-2 86-3l47 6zM321 67q27-10 68-7 32-13 67-8l65 10zM403 27q15-8 43-6 15-6 47-3l37 9z"/></g>
   <path fill="${palette[3]}" d="M0 87l118 18 39-41 38 26 19-4 21 21 35-30 30 26 17-11 38 21 72-52 28 16 24-19 51 24v103H0z"/>
   <path fill="#ece3c8" opacity=".58" d="M130 92l27-28 29 20-23-8-5 9-3-10zM247 97l23-20 18 16-14-6-7 5-1-6zM393 86l34-25 28 16-26-8-1 8-11-3z"/>
   <path fill="${palette[4]}" d="M0 113l96-10 42 21 69-30 56 26 22-4 39 15 73-19 26 3 66-29 41-4v103H0z"/>
   <path fill="#f7dcaa" opacity=".5" d="M260 136l110-8-34 7 28 4-73 4 25-4z"/>
   <g fill="#192d30"><path d="M0 128l145-24 46 20 85 10 41 18 61-21 56-3 38-23 58-6v86H0z"/>
   <path d="M382 130v-24h12V89l-3-2v-7h4v3h4v-3h4v3h4v-3h4v7l-3 2v12h17v-25l-4 2 11-27 11 27-4-2v51z"/>
   <path d="M431 56V37h2q10 7 22-1-6 9-22 8v12z"/>
   <path fill="${night ? '#f5bc63' : palette[1]}" d="M430 80h3v7h-3zm-30 12h2v6h-2zm28 15h3v6h-3z"/>
   ${Array.from({ length: 32 }, (_, i) => `<use href="#lw-tree" transform="translate(${i * 17} ${139 + Math.sin(i * 0.68) * 15 - (i > 26 ? 40 : 0)}) scale(${0.5 + (i % 7) * 0.135})"/>`).join('')}</g>
   <path fill="#142322" d="M0 115q150 4 241 43t219-11l70-19v57H0z"/>
   <g fill="#112120">${[150, 178, 193, 468, 483, 516].map((x, i) => `<use href="#lw-tree" transform="translate(${x} ${100 + (i % 3) * 16}) scale(${2.8 - (i % 3) * 0.52})"/>`).join('')}</g>
   ${['Storm', 'Rain', 'Snow'].includes(weather) ? dots : ''}
   ${weather === 'Fog' ? '<path d="M0 60H530V185H0z" fill="#d0dfdf" opacity=".4"/>' : ''}
  </svg>`;
}

function clock(c) {
  const w = worldState(c),
    info = publicWeather(c),
    d = dateParts(w.now);
  return `<section class="lw-clock">
    ${sky(c)}
    <div class="lw-dial">
      <small class="caps">${d.weekday} · ${d.season} · ${info.phase}</small>
      <div class="lw-hour">${info.time}</div>
      <div class="lw-today">${info.date}</div>
    </div>
    <div class="lw-sky-actions">${act('weather', 'CloudSun', info.weather)}${act('clock', 'Settings2', 'Set clock')}</div>
    <div class="lw-steps">
      ${act('advance', 'Clock', '10 min', 10)}${act('advance', 'Plus', '1 hour', 60)}${act('advance', 'Plus', '1 day', day)}
      ${act('custom', 'Timer', 'Advance…')}${act('rest', 'FlameKindling', 'Rest')}
    </div>
  </section>`;
}

const festivals = [
  [
    14,
    'The lantern sowing',
    'Every household floats a wish downstream. One lantern drifts against the current.',
  ],
  [104, 'The long fair', 'The travelling fair opens at sunrise. A visitor recognises a face on an old coin.'],
  [194, 'Feast of crows', 'After harvest, the poor sit at the high table. A farmer claims the empty throne.'],
  [284, 'The quiet watch', 'Bells fall silent for the winter dead. One toll comes from a sealed tower.'],
];
function festivalAfter(at) {
  const year = Math.floor(at / (day * 360));
  const [offset, name, detail] = festivals.find(([d]) => (year * 360 + d) * day + 480 >= at) || [
    festivals[0][0] + 360,
    ...festivals[0].slice(1),
  ];
  return { at: (year * 360 + offset) * day + 480, name, detail };
}
function agenda(c, compact = false) {
  const list = eventQueue(c),
    w = worldState(c);
  const prompt = festivalAfter(w.now);
  return `<section class="lw-panel">
    ${heading(compact ? 'Coming up' : 'Event timeline', act('event', 'Plus', 'New event', '', 'gold'))}
    <div class="lw-agenda">${
      (compact ? list.slice(0, 3) : list)
        .map((e) => {
          const ready = w.now >= e.at;
          const progress = ready ? 100 : clamp(((w.now - e.start) * 100) / (e.at - e.start), 0, 100);
          return `<button type="button" data-world="review" data-key="${h(e.id)}" class="lw-deadline ${ready ? 'lw-due' : ''}">
       ${icon(ready ? 'Bell' : 'Clock')}<span class="grow">
        <small>${ready ? 'Review now' : 'In ' + duration(e.at - w.now)} · ${stamp(e.at)}</small>
        <b>${h(e.name)}</b>${compact ? '' : `<small>${h(find(c, e.locationId)?.name || '')}</small>`}
        <i class="lw-track"><i style="width:${progress}%"></i></i></span>${icon('ChevronRight', 15)}</button>`;
        })
        .join('') ||
      '<p class="lw-body">Set a deadline for a quest, a change of power or a turn in the weather. You decide the outcome when it falls due.</p>'
    }</div>
    ${compact && list.length > 3 ? act('tab', 'ArrowRight', 'All events · ' + list.length, 'events', 'subtle') : ''}
    ${
      prompt.at < 9999 * 360 * day && !w.events.some((e) => e.at === prompt.at && e.name === prompt.name)
        ? `<div class="lw-inspiration"><small class="caps">Festival idea · ${dateText(prompt.at)}</small>
       <h3>${prompt.name}</h3><p>${prompt.detail}</p><div class="lw-cluster">${act('festival', 'Calendar', 'Plan festival')}${act('repeatIdea', 'RotateCw', 'Make recurring')}</div></div>`
        : ''
    }
  </section>`;
}
function festivalList(c) {
  const upcoming = upcomingFestivals(c);
  return `<section class="lw-panel lw-festivals">${heading('Festivals', act('holiday', 'Plus', 'Add festival'))}
   ${
     upcoming
       .map(
         (f) => `<button class="lw-deadline" type="button" data-world="editHoliday" data-key="${h(f.id)}">
      ${icon('Star', 17)}<span class="grow">
      <small>${f.at === null ? 'No dates left' : stamp(f.at)} · ${h(f.repeat)}</small>
      <b>${h(f.name)}</b>${f.locationId ? '<small>' + h(find(c, f.locationId)?.name || 'Former location') + '</small>' : ''}
      </span>${icon('ChevronRight', 15)}</button>`,
       )
       .join('') ||
     '<p class="lw-body">Mark a monthly market, a harvest feast or a holiday that returns each year.</p>'
   }
  </section>`;
}
function calendar(c, state) {
  const w = worldState(c),
    today = worldDay(c);
  const first = state.month ?? today - (today % 30);
  const d = dateParts(first * day);
  const queue = eventQueue(c),
    fx = weatherEffect(c);
  const marked = new Set(queue.map((e) => Math.floor(e.at / day)));
  const holidays = upcomingFestivals(c, first * day).filter(
    (f) => f.at !== null && f.at < (first + 30) * day,
  );
  const region = mapOf(c, weatherRegion(c));
  return `<div class="lw-grid"><div class="lw-column">
    <section class="lw-panel">
      ${heading(
        months[d.month] + ' · ' + d.year,
        `<div class="lw-cluster">${act('month', 'ChevronLeft', '', -30, 'ico', 'Previous month')}${act('month', '', 'Today', 0, 'subtle')}${act('month', 'ChevronRight', '', 30, 'ico', 'Next month')}</div>`,
      )}
      <div class="lw-days">${weekdays.map((n) => '<small>' + n + '</small>').join('')}
      ${Array.from({ length: 30 }, (_, i) => {
        const d = i + first,
          isToday = d === today,
          has = marked.has(d);
        const names = holidays
          .filter((f) => Math.floor(f.at / day) === d)
          .map((f) => f.name)
          .join(', ');
        return `<button type="button" data-world="date" data-key="${d}" ${isToday ? 'aria-current="date"' : ''}
         aria-label="${dateText(d * day)}${has ? ', event scheduled' : ''}${names ? ', ' + h(names) : ''}" ${names ? 'title="' + h(names) + '"' : ''}
         class="${isToday ? 'today' : d < today ? 'past' : ''}">${i + 1}${has ? '<i></i>' : ''}${names ? icon('Star', 11) : ''}</button>`;
      }).join('')}</div>
      <div class="lw-title"><small>${icon('Moon', 14)} ${moon(today)} today</small>
        ${holidays.length ? '<small>' + icon('Star', 12) + ' Festival</small>' : ''}<small><i class="lw-dot"></i> Event scheduled</small></div>
    </section>
    <section class="lw-panel">${heading('Weather', act('weather', 'Settings2', 'Change'))}
      <small class="caps">${h(region.name)} · ${climateFor(c)}</small>
      <p class="lw-body"><b>${w.weather}</b> · ${Math.round(fx.speed * 100)}% travel speed · ${fx.visibility} mi sight</p>
      <p class="lw-body">${fx.detail}</p>
      ${w.daily ? `<div class="lw-outlook">${[1, 2, 3].map((v) => `<div><small>${weekdays[(today + v) % 6]}</small><b>${forecast(c, today + v)}</b></div>`).join('')}</div>` : '<small>Weather stays fixed until you change it.</small>'}
    </section>
  </div><div class="lw-column">${agenda(c, true)}${festivalList(c)}</div></div>`;
}

function roadData(c, ui, prefs = worldState(c).travel) {
  const fog = fogFor(c, ui.mapId);
  const trail = fog?.trail || [];
  const trip = travelEstimate(c, ui.mapId, trail, fog?.aspect, prefs);
  const already = worldState(c).legs.some((l) => l.mapId === ui.mapId && l.signature === trip.signature);
  return { fog, trip, already };
}
const routeFields = (prefs) => `<div class="lw-route">
  ${select('terrain', 'Terrain', choices(Object.keys(terrain), prefs.terrain))}
  ${select('pace', 'Pace', choices(Object.keys(pace), prefs.pace))}
  ${select('mount', 'Transport', choices(Object.keys(mounts), prefs.mount))}</div>`;
function tripPreview(c, trip) {
  const loc = find(c, trip.destination);
  return `<div class="lw-trip">
    <small class="caps">${loc ? h(loc.name) : 'Journey'} · ${trip.miles.toFixed(1)} mi</small>
    <h3>${duration(trip.minutes)} door to door</h3>
    <p>Arrival · ${stamp(trip.arrival)}</p>
    <small>${duration(trip.moving)} moving · ${trip.camps} ${trip.camps === 1 ? 'camp' : 'camps'} · ${trip.weather.join(' → ')}</small>
    <p>${trip.detail}</p></div>`;
}
function road(c, ui) {
  const { fog, trip, already } = roadData(c, ui);
  const w = worldState(c),
    t = w.travel;
  const previous = fog?.trail?.at(-2),
    last = fog?.trail?.at(-1);
  const coord = (pt) =>
    h(
      c.entries.find(
        (e) => e.type === 'location' && (e.mapId || 'main') === ui.mapId && e.x === pt.x && e.y === pt.y,
      )?.name || [pt.x, pt.y].map((n) => n.toFixed(1) + '%').join(', '),
    );
  return `<div class="lw-grid"><section class="lw-panel">
    ${heading('Atlas trail', act('go', 'Map', 'Atlas', 'atlas'))}
    <small class="caps">${h(mapOf(c, ui.mapId).name)} · ${climateFor(c, ui.mapId)}</small>
    ${
      trip.minutes
        ? `<h3>${coord(previous)} → ${coord(last)}</h3>
      ${
        already
          ? hint(
              'Already logged',
              'This leg is part of the campaign clock. Move the party again for another estimate.',
            )
          : tripPreview(c, trip) + act('travel', 'Footprints', 'Review journey', '', 'gold')
      }`
        : hint(
            'No current leg',
            'Choose Travel on the atlas and move between two points to estimate the latest leg. You can also travel a distance without moving any pins.',
          )
    }
    ${act('distance', 'Route', 'Travel by distance')}
    <small>This map spans ${atlasWidth(c, ui.mapId).toLocaleString('en-US')} miles from west to east. When undoing a journey, you can rewind the clock if no later changes prevent it.</small>
  </section>
  <section class="lw-panel">
    ${heading('Travel rules', act('rules', 'Pencil', 'Edit'))}
    <dl class="lw-pairs">${[
      ['Terrain', t.terrain],
      ['Pace', t.pace],
      ['Transport', t.mount],
      ['Current speed', trip.speed.toFixed(2) + ' mph'],
      ['March remaining', duration(480 - (w.march?.used || 0))],
      ['Advance on move', t.automatic ? 'On' : 'Off'],
    ]
      .map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`)
      .join('')}</dl>
    <p class="lw-body">Each eight hours of travel adds a sixteen-hour camp before continuing. Taking a long rest also starts a fresh march.</p>
    <small>Travel accounts for changes in weather. Use Rest to recover party resources.</small>
  </section></div>`;
}
function people(c, state) {
  const list = keys(c, 'npc');
  if (state.location && !keys(c, 'location').some((l) => l.id === state.location)) state.location = '';
  const shown = list.filter((npc) => !state.location || npcActivity(c, npc).locationId === state.location);
  return `<section class="lw-panel">${heading('Who is here now?', act('new', 'UserRoundPlus', 'New NPC', 'npc', 'gold'))}
    <div class="lw-filters">${select('where', 'Current location', locations(c, state.location, 'All locations'))}
    <small>${shown.length} of ${list.length} NPCs · ${timeText(worldState(c).now)}</small></div>
    <div class="lw-people">${shown
      .map((e) => {
        const current = npcActivity(c, e),
          plan = npcPlan(c, e.id),
          feels = attitude(c, e.id);
        const group = findGroup(c, plan.allegiance);
        const place = find(c, current.locationId);
        return `<div class="lw-npc">
        <div class="lw-title"><div class="lw-identity">${portrait(e)}<div><h3>${h(e.name)}</h3>
         <small>${h(group?.name || e.role || 'Unaffiliated')} · ${feels.rank} (${signed(feels.score)})</small></div></div>
         ${act('detail', 'BookOpen', '', e.id, 'subtle ico', 'View ' + e.name)}</div>
        <p>${icon('MapPin', 15)} ${h(place?.name || 'No known location')}</p>
        <small>${current.time == null ? 'No daily schedule' : 'From ' + timeText(current.time) + ' · ' + h(current.activity)}</small>
        ${plan.memories.length ? `<p class="lw-memory">${h(plan.memories[0].text)}</p>` : ''}
        <div class="lw-cluster">${act('schedule', 'Clock', 'Schedule', e.id)}${act('memory', 'Brain', 'Memories · ' + plan.memories.length, e.id)}</div>
      </div>`;
      })
      .join('')}</div>
    ${
      shown.length
        ? ''
        : hint(
            list.length ? 'No one is here at this hour' : 'Give a face to the town',
            list.length
              ? 'Try another location or advance the clock.'
              : 'Add a private NPC, assign a daily routine and note what the party has done for them.',
          )
    }
    <small>Schedules repeat daily. They update this directory without moving map tokens or sharing private locations.</small>
  </section>`;
}
function factions(c) {
  const groups = worldGroups(c),
    w = worldState(c);
  const warrants = w.crimes.filter((m) => m.status === 'Open');
  return `<section class="lw-panel">
    ${heading('Party reputation', act('new', 'Flag', 'New faction', 'faction', 'gold'))}
    ${
      groups.length
        ? `<div class="lw-people">${groups
            .map((g) => {
              const rep = standing(c, g.key);
              const members = w.people.filter((p) => p.allegiance === g.key && find(c, p.id)?.type === 'npc');
              return `<div class="lw-npc"><div class="lw-identity">
        ${g.kind === 'Kingdom' ? crest(g) : `<i class="lw-flag">${icon('Flag', 23)}</i>`}
        <div><small>${h(g.kind + (g.mapName ? ' · ' + g.mapName : ''))}</small><h3>${h(g.name)}</h3></div></div>
        <div class="lw-title"><b>${rep.rank} · ${signed(rep.score)}</b><small>Ask ${Math.round(rep.price * 100)}%</small></div>
        <i class="lw-track"><i style="width:${(100 + rep.score) / 2}%"></i></i>
        <p class="lw-body">${rep.detail}</p>
        ${members.length ? `<small>Members · ${members.map((p) => h(find(c, p.id).name)).join(', ')}</small>` : ''}
        ${rep.bounty ? `<small class="lw-alert">Open warrants · ${rep.bounty} gp</small>` : ''}
        <div class="lw-cluster">${act('standing', 'Handshake', 'Standing', g.key)}${act('crime', 'Scale', 'Crime', g.key)}
        ${g.kind === 'Faction' ? act('detail', 'BookOpen', '', g.id, 'ico subtle', 'Open faction') : ''}</div>
      </div>`;
            })
            .join('')}</div>`
        : hint(
            'No powers in this campaign',
            'Create a faction or define a kingdom in the atlas. You can then record favours, debts and crimes.',
          )
    }
  </section>
  <section class="lw-panel">${heading('Warrants · ' + warrants.length)}
    ${
      w.crimes
        .map(
          (m) => `<div class="lw-title lw-record"><div>
       <small>${dateText(m.at)} · ${h(groups.find((g) => g.key === m.target)?.name || 'Former authority')}</small>
       <b>${h(m.subject)} · ${m.amount} gp</b><p>${h(m.charge)}</p></div>
       ${m.status === 'Open' ? act('settle', 'Scale', 'Resolve', m.id) : `<small>${m.status}</small>`}</div>`,
        )
        .join('') ||
      '<p class="lw-body">No warrants filed. Record a crime with the faction or kingdom that issued the bounty.</p>'
    }
  </section>`;
}
function history(c) {
  const w = worldState(c);
  const resolved = w.events.filter((e) => e.status !== 'Pending');
  return `<div class="lw-grid">${agenda(c)}
    <div class="lw-column">
     <section class="lw-panel">${heading('Resolved events')}
      ${
        resolved
          .slice()
          .reverse()
          .map(
            (e) => `<details class="lw-record"><summary>${h(e.name)} · ${e.status}</summary>
        <p>${h(e.detail)}</p><small>${h(effects(c, e).join(' · '))}</small></details>`,
          )
          .join('') || '<small>No decisions recorded yet.</small>'
      }
     </section>
     <section class="lw-panel">${heading('World journal')}
       ${w.log.length ? `<small>Last ${w.log.length} changes · DM only</small>` : ''}
       ${w.log.map((e) => `<div class="lw-record"><small>${stamp(e.at)}</small><p>${h(e.text)}</p></div>`).join('') || '<p class="lw-body">Time, journeys, decisions and shifts in reputation appear here.</p>'}
     </section>
    </div>
  </div>`;
}

function effects(c, e) {
  return [
    e.target &&
      (findGroup(c, e.target)?.name || 'Former authority') +
        (e.delta ? ' · ' + signed(e.delta) + ' standing' : ''),
    e.weather && 'Weather → ' + e.weather,
    e.questId && (find(c, e.questId)?.name || 'Former quest') + ' → ' + e.questStatus,
  ].filter(Boolean);
}

export function mountWorld(page, host) {
  const { campaign, ui, dialog, commit, report, go, confirmAction } = host;
  const c = campaign();
  if (ui.player) {
    page.replaceChildren();
    return;
  }
  if (ui.world?.campaign !== c.id) ui.world = { campaign: c.id, tab: 'almanac', month: null, location: '' };
  const state = ui.world,
    w = worldState(c);
  const open = (title, body, save = null, label = 'Save') => {
    dialog(title, body, save, label, { cls: 'lw-dialog' });
    const form = document.querySelector('.lw-dialog form');
    form.querySelector('.modal-body').addEventListener('click', dispatch);
    return form;
  };
  function dispatch(ev) {
    const target = ev.target.closest('[data-world]');
    if (!target || target.disabled || ui.player) return;
    Promise.resolve()
      .then(() => actions[target.dataset.world](target.dataset.key, target))
      .catch(report);
  }
  function paint() {
    const ready = due(c).length;
    const views = { almanac: calendar, road: () => road(c, ui), people, factions, events: history };
    page.innerHTML = `<article class="wide lw">
      <div class="lw-title"><h1>Living world</h1><button type="button" data-do="nav" data-id="simulation">Simulation</button>
        ${ready ? act('tab', 'Bell', 'Review · ' + ready, 'events', 'lw-alert') : '<small class="caps">' + icon('Lock', 13) + ' DM tools</small>'}</div>
      ${clock(c)}
      <div class="lw-tabs" role="group" aria-label="Living world sections">
        ${tabs.map(([key, glyph, label]) => `<button type="button" data-world="tab" data-key="${key}" aria-pressed="${state.tab === key}">${icon(glyph, 17)}${label}</button>`).join('')}
      </div>${views[state.tab](c, state)}</article>`;
    page.querySelector('.lw').addEventListener('click', dispatch);
    const filter = page.querySelector('[name=where]');
    if (filter)
      filter.onchange = () => {
        state.location = filter.value;
        paint();
      };
  }
  const jump = (minutes) =>
    commit(
      (draft) => {
        advanceTime(draft, minutes);
        state.month = null;
      },
      'Advanced ' + duration(minutes),
    );
  function weatherDialog() {
    const region = weatherRegion(c);
    const form = open(
      'Weather',
      select('weather', 'Current weather', choices(weatherTypes, w.weather)) +
        check('daily', 'Change with the season at each midnight', w.daily) +
        `<div class="private-box">
        ${select(
          'region',
          'Forecast region',
          mapsOf(c)
            .map((m) => opt(m.id, m.name, region))
            .join(''),
        )}
        ${select('climate', 'Regional climate', choices(climates, climateFor(c)))}
        <small>Each atlas keeps its climate. Forecasts follow this region until you log travel on another map. Today’s weather stays as selected.</small>
       </div>
       <small>Weather affects travel time. Sight distances guide the DM and leave explored terrain unchanged.</small>`,
      (v) =>
        commit((draft) => {
          setWeather(draft, v.weather);
          saveClimate(draft, v.region, v.climate);
          draft.world.daily = !!v.daily;
        }, 'Weather saved'),
      'Save weather',
    );
    form.elements.region.onchange = () => {
      form.elements.climate.value = climateFor(c, form.elements.region.value);
    };
  }
  function holidayForm(f = {}) {
    const next = f.id ? upcomingFestivals(c).find((holiday) => holiday.id === f.id) : null;
    const form = open(
      f.id ? 'Edit festival' : 'New festival',
      input(
        'name',
        'Festival or holiday',
        f.name,
        'required autofocus maxlength="160" placeholder="Night of a Hundred Boats"',
      ) +
        '<small class="caps">First celebration</small>' +
        dateInput(f.start ?? w.now) +
        select('repeat', 'Repeats', choices(Object.keys(recurrences), f.repeat || 'Yearly')) +
        select('locationId', 'Location', locations(c, f.locationId, 'Across the region')) +
        area(
          'detail',
          'Customs and traditions',
          f.detail,
          'What do locals celebrate? How can the party join in?',
        ) +
        '<small>Festivals mark the calendar. Plan a separate event for any consequences at a particular celebration.</small>' +
        (next?.at != null
          ? `<div class="private-box"><small>Next · ${stamp(next.at)}</small>
         ${act('occasion', 'Bell', 'Plan event for this date', f.id)}</div>`
          : '') +
        (f.id ? act('deleteHoliday', 'Trash2', 'Remove festival', f.id, 'danger subtle') : ''),
      (v) =>
        commit((draft) => {
          const key = saveFestival(draft, { ...v, id: f.id, start: formStamp(v) });
          const at = upcomingFestivals(draft).find((f) => f.id === key).at;
          if (at != null) state.month = Math.floor(at / (30 * day)) * 30;
        }, 'Festival saved'),
      'Save festival',
    );
    const plan = form.querySelector('[data-world=occasion]');
    if (plan)
      form.oninput = () => {
        plan.disabled = true;
        plan.textContent = 'Save edits before planning an event';
      };
  }
  function newEvent(record = {}) {
    const now = w.now,
      at = Math.max(now, record.at ?? now + day);
    open(
      record.id ? 'Edit event' : 'New world event',
      input(
        'name',
        'Event name',
        record.name,
        'required autofocus maxlength="400" placeholder="The council votes"',
      ) +
        dateInput(at) +
        select('locationId', 'Location', locations(c, record.locationId, 'No specific location')) +
        area('detail', 'What happens?', record.detail, 'What will change if the party does nothing?') +
        `<div class="private-box">
        <small class="caps">Consequences · DM review</small>
        <div class="split">${select('target', 'Kingdom or faction', powers(c, record.target, 'None'))}
        ${number('delta', 'Standing change', record.delta ?? 0, -100, 100)}</div>
        <div class="split">${select(
          'questId',
          'Quest',
          opt('', 'None', record.questId) +
            keys(c, 'quest')
              .map((e) => opt(e.id, e.name, record.questId))
              .join(''),
        )}
        ${select('questStatus', 'New quest status', choices(['On hold', 'Active', 'Completed'], record.questStatus))}</div>
        ${select('weather', 'Weather', opt('', 'Keep current weather', record.weather) + choices(weatherTypes, record.weather))}
        <small>When time runs out, review this event to apply, change or dismiss these effects.</small>
      </div>`,
      (v) =>
        commit((draft) => {
          saveEvent(draft, { ...v, id: record.id, at: formStamp(v), delta: +v.delta });
          state.month = null;
        }, 'Event saved'),
      'Save event',
    );
  }

  function reviewEvent(key) {
    const e = w.events.find((x) => x.id === key);
    if (!e) return;
    const ready = e.at <= w.now,
      changes = effects(c, e);
    open(
      e.name,
      `<small class="caps">${ready ? 'Decision due' : 'Upcoming'} · ${stamp(e.at)}</small>
      ${e.locationId ? `<p>${icon('MapPin')} ${h(find(c, e.locationId)?.name || 'Former location')}</p>` : ''}
      <p class="prose">${h(e.detail)}</p>
      <div class="private-box"><b>Consequences</b>
        ${changes.map((text) => `<p>${h(text)}</p>`).join('') || '<p>Record the outcome in the journal. Nothing else changes.</p>'}
      </div>
      <div class="lw-cluster">${act('editEvent', 'Pencil', 'Edit event', key)}
      ${act('dismissEvent', 'X', 'Dismiss event', key, 'danger')}</div>
      ${ready ? '' : `<small>Advance ${duration(e.at - w.now)} to this deadline. Other events that come due stay open for review.</small>`}`,
      () => (ready ? commit((draft) => resolveEvent(draft, key, true), 'Event applied') : jump(e.at - w.now)),
      ready ? 'Apply outcome' : 'Advance to event',
    );
  }
  function schedule(key) {
    const person = find(c, key),
      plan = npcPlan(c, key);
    let next = 0;
    function shift(slot) {
      const n = next++;
      return `<div class="lw-shift" data-shift="${n}"><div class="lw-shift-head">
       ${time('start' + n, 'From', slot.time)}
       ${select('place' + n, 'Location', locations(c, slot.locationId, 'Codex location'))}
       ${act('removeShift', 'Trash2', '', '', 'ico subtle danger', 'Remove activity')}</div>
       ${input('task' + n, 'Activity', slot.activity, 'required maxlength="300" placeholder="Opens the bakery"')}</div>`;
    }
    const form = open(
      person.name + ' · Daily schedule',
      select('allegiance', 'Allegiance', powers(c, plan.allegiance)) +
        '<small>A shift lasts until the next one starts, even across midnight. An empty schedule uses the codex location.</small>' +
        `<div class="lw-shifts">${plan.slots.map(shift).join('')}</div>` +
        act('addShift', 'Plus', 'Add activity'),
      (v) => {
        const slots = [...form.querySelectorAll('[data-shift]')].map((row) => {
          const n = row.dataset.shift;
          return {
            time: timestamp(1, 0, 1, v['start' + n]),
            locationId: v['place' + n],
            activity: v['task' + n],
          };
        });
        return commit((draft) => saveSchedule(draft, key, v.allegiance, slots), 'Schedule saved');
      },
      'Save schedule',
    );
    actions.addShift = () => {
      const used = [...form.querySelectorAll('[type=time]')].map((input) => input.value);
      const hour = Array.from({ length: 24 }, (_, i) => (8 + i * 4 + Math.floor(i / 6)) % 24).find(
        (i) => !used.includes(timeText(i * 60)),
      );
      form.querySelector('.lw-shifts').insertAdjacentHTML('beforeend', shift({ time: (hour ?? 8) * 60 }));
      form.querySelector('.lw-shift:last-child input[name^=task]').focus();
    };
  }
  function memories(key) {
    const plan = npcPlan(c, key),
      feel = attitude(c, key);
    open(
      find(c, key).name + ' · Memories',
      `
      <small>${feel.rank} · ${signed(feel.score)} trust · Personal memories plus half the group’s standing</small>
      ${area('memory', 'New memory', '', 'Returned the stolen bell without asking for payment.')}
      ${number('delta', 'Trust change · −100 to +100', 0, -100, 100)}
      ${plan.memories
        .map(
          (m) => `<div class="lw-record">
       <div class="lw-title"><small>${stamp(m.at)} · ${signed(m.delta)}</small>
       ${act('forget', 'Trash2', '', m.id, 'subtle danger ico', 'Forget memory')}</div><p class="prose">${h(m.text)}</p></div>`,
        )
        .join('')}`,
      (v) => commit((draft) => addMemory(draft, key, v.memory, +v.delta), 'Memory saved'),
      'Add memory',
    );
  }
  function planTrip(manual) {
    const { fog } = roadData(c, ui);
    const form = open(
      manual ? 'Travel by distance' : 'Review atlas journey',
      (manual
        ? input('miles', 'Miles', 24, 'type="number" step="any" min="0.01" max="100000" required')
        : '') +
        routeFields(w.travel) +
        '<div class="lw-estimate" aria-live="polite"></div>' +
        `<small>${manual ? 'This advances the clock without moving the atlas marker.' : 'Apply travel time to the last leg of the atlas trail.'} Any events along the way will await your review.</small>`,
      (v) =>
        commit((draft) => {
          const options = manual ? { ...v, miles: +v.miles } : v;
          applyTravel(draft, ui.mapId, manual ? [] : fog.trail, fog?.aspect, options);
          state.month = null;
        }, 'Journey logged'),
      'Log journey',
    );
    const repaint = () => {
      const output = form.querySelector('.lw-estimate');
      const v = Object.fromEntries(new FormData(form));
      if (manual) v.miles = +v.miles;
      try {
        output.innerHTML = tripPreview(
          c,
          travelEstimate(c, ui.mapId, manual ? [] : fog.trail, fog?.aspect, v),
        );
      } catch (error) {
        output.textContent = error.message;
      }
    };
    form.oninput = repaint;
    repaint();
  }
  const actions = {
    tab: (key) => {
      state.tab = key;
      paint();
      (page.closest('#page') || page).scrollTop = 0;
    },
    month: (key) => {
      const today = worldDay(c);
      state.month = +key ? clamp((state.month ?? today - (today % 30)) + +key, 0, 9999 * 360 - 30) : null;
      paint();
    },
    go,
    detail: (key) => host.detail(key),
    new: (type) => host.editEntry(null, { type, locationId: type === 'npc' ? state.location : '' }),
    advance: (key) => jump(+key),
    custom: () =>
      open(
        'Advance time',
        `<div class="lw-amounts">${number('days', 'Days', 0, 0, 3599640)}${number('hours', 'Hours', 2, 0, 23)}${number('mins', 'Minutes', 0, 0, 59)}</div>
      <small>New deadlines appear in the event timeline for your review.</small>`,
        (v) => jump(+v.days * day + +v.hours * 60 + +v.mins),
        'Advance time',
      ),
    clock: () =>
      open(
        'Set the calendar',
        dateInput(w.now) +
          check('lighting', 'Follow the clock for map lighting', w.lighting) +
          '<small>Dawn starts at 05:00 and night falls at 20:00. Manual map lighting lasts until the clock moves. Changing the date leaves earlier decisions, journeys and journal entries intact.</small>',
        (v) =>
          commit((draft) => {
            setClock(draft, formStamp(v), !!v.lighting);
            state.month = null;
          }, 'Clock set'),
        'Set clock',
      ),
    weather: weatherDialog,
    rest: () =>
      open(
        'Rest the party',
        select(
          'kind',
          'Duration',
          opt('short', 'Short rest · 1 hour', 'short') + opt('long', 'Long rest · 8 hours', 'short'),
        ) +
          '<p>Both rests end concentration. Spend hit dice manually on a short rest. A long rest also restores tracked HP, clears temporary HP and reduces exhaustion by one for surviving characters.</p>' +
          '<small>World time and pending events continue during the rest.</small>',
        (v) =>
          commit((draft) => {
            advanceTime(draft, v.kind === 'long' ? 480 : 60, v.kind === 'long' ? 'Long rest' : 'Short rest');
            restParty(draft, v.kind);
            state.month = null;
          }, 'Rest complete'),
        'Take rest',
      ),
    date: (key) => {
      const d = +key;
      const events = w.events.filter((e) => Math.floor(e.at / day) === d);
      const celebrations = upcomingFestivals(c, d * day).filter(
        (f) => f.at !== null && Math.floor(f.at / day) === d,
      );
      const now = worldDay(c);
      open(
        dateText(d * day),
        `<small>${weekdays[d % 6]} · ${moon(d)}${d >= now ? ' · ' + forecast(c, d) : ''}</small>
        ${celebrations
          .map(
            (f) => `<div class="lw-inspiration">
          <small class="caps">${icon('Star', 13)} ${timeText(f.at)} · ${f.repeat}</small>
          <h3>${h(f.name)}</h3><p class="prose">${h(f.detail)}</p>
          ${act('editHoliday', 'Pencil', 'Edit festival', f.id)}</div>`,
          )
          .join('')}
        ${
          events
            .map((e) =>
              e.status === 'Pending'
                ? act('review', 'Bell', timeText(e.at) + ' · ' + e.name, e.id)
                : `<p>${h(e.name)} · ${e.status}</p>`,
            )
            .join('') || (celebrations.length ? '' : '<p>No events scheduled.</p>')
        }
        <div class="lw-cluster">${d >= now ? act('event', 'Plus', 'Add event on this date', d) : ''}
        ${act('holiday', 'Star', 'Add festival', d)}</div>
        ${d > now ? `<small>Advance by ${d - now} days to ${timeText(w.now)} on this date.</small>` : ''}`,
        d > now ? () => jump((d - now) * day) : null,
        'Advance to date',
      );
    },
    holiday: (key) => holidayForm({ start: key ? +key * day + (w.now % day) : w.now }),
    editHoliday: (key) => holidayForm(w.festivals.find((f) => f.id === key)),
    repeatIdea: () => {
      const idea = festivalAfter(w.now);
      holidayForm({ ...idea, start: idea.at });
    },
    occasion: (key) => {
      const { at, name, detail, locationId } = upcomingFestivals(c).find((f) => f.id === key);
      newEvent({ at, name, detail, locationId });
    },
    deleteHoliday: (key) =>
      confirmAction(
        'Remove festival?',
        'Remove this recurring celebration from the calendar. Separately planned events will stay in the timeline.',
        () => commit((draft) => removeFestival(draft, key), 'Festival removed'),
        'Remove festival',
      ),
    festival: () => newEvent(festivalAfter(w.now)),
    event: (key) => newEvent(key ? { at: +key * day + (w.now % day) } : {}),
    editEvent: (key) => newEvent(w.events.find((e) => e.id === key)),
    review: reviewEvent,
    dismissEvent: (key) =>
      confirmAction(
        'Dismiss event?',
        'Keep a record of the event without applying its effects.',
        () => commit((draft) => resolveEvent(draft, key, false), 'Event dismissed'),
        'Dismiss event',
      ),
    schedule,
    memory: memories,
    removeShift: (_, target) => target.closest('.lw-shift').remove(),
    forget: (key) =>
      confirmAction(
        'Forget memory?',
        'Remove this memory and its effect on trust.',
        () =>
          commit((draft) => {
            const person = draft.world.people.find((p) => p.memories.some((m) => m.id === key));
            person.memories = person.memories.filter((m) => m.id !== key);
          }, 'Memory removed'),
        'Forget',
      ),
    travel: () => planTrip(false),
    distance: () => planTrip(true),
    rules: () =>
      open(
        'Travel rules',
        routeFields(w.travel) +
          check('automatic', 'Advance time when the party moves on the atlas', w.travel.automatic) +
          '<small>Even moves with the path hidden count as travel. The initial party placement is free. Leave this off to review journeys one at a time.</small>',
        (v) =>
          commit(
            (draft) => saveTravelSettings(draft, { ...v, automatic: !!v.automatic }),
            'Travel rules saved',
          ),
        'Save rules',
      ),
    standing: (key) =>
      open(
        findGroup(c, key).name + ' · Standing',
        `<small>${standing(c, key).rank} · ${signed(standing(c, key).score)} now</small>
       ${number('delta', 'Change by · score stays between −100 and +100', 5, -200, 200)}
       ${input('reason', 'Reason', '', 'maxlength="300" placeholder="Repaired the village bridge"')}
       <small>At ±25 and ±60, new prices and reactions apply. Members inherit half of their group’s standing.</small>`,
        (v) => commit((draft) => changeStanding(draft, key, +v.delta, v.reason), 'Standing updated'),
        'Update standing',
      ),
    crime: (key) =>
      open(
        'Record a crime',
        `<small class="caps">${h(findGroup(c, key).name)}</small>${input('subject', 'Accused', 'The party', 'required maxlength="300"')}
       ${input('charge', 'Charge', '', 'required maxlength="300" placeholder="Breaking the curfew"')}
       <div class="split">${number('amount', 'Bounty · gp', 25, 1, 9999999)}${number('penalty', 'Standing penalty', 10, 0, 100)}</div>
       <small>Arriving at a controlled site with an open warrant adds a scene to the timeline for review.</small>`,
        (v) =>
          commit(
            (draft) => issueWarrant(draft, key, v.subject, v.charge, +v.amount, +v.penalty),
            'Warrant issued',
          ),
        'Issue warrant',
      ),
    settle: (key) =>
      open(
        'Resolve warrant',
        select('status', 'Outcome', choices(['Paid', 'Pardoned'], 'Paid')) +
          '<small>This closes the bounty. Record any payment separately in the party ledger. Standing stays at its current value.</small>',
        (v) => commit((draft) => settleWarrant(draft, key, v.status), 'Warrant closed'),
        'Resolve warrant',
      ),
  };
  paint();
}
