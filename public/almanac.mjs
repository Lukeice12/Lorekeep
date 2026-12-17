// Small, dependency-free clock used by player projections.
export const months = [
  'Seedwake',
  'Raincall',
  'Maybloom',
  'Highsun',
  'Honeygold',
  'Fireleaf',
  'Sheafall',
  'Redwind',
  'Veilfall',
  'Firstfrost',
  'Deepnight',
  'Thaw',
];
export const weekdays = ['Oak', 'Reed', 'Ash', 'Yew', 'Elm', 'Thorn'];
export const day = 1440;
export const skies = {
  Clear: [1, 24, 'A sharp horizon. Smoke columns and riders stand out on the road.'],
  Overcast: [1, 18, 'The light is flat. Tell direction by landmarks or a compass.'],
  Rain: [0.8, 6, 'The road turns to mud. Fresh tracks wash away within an hour.'],
  Storm: [0.5, 1, 'Thunder drowns out calls. Seek shelter before crossing exposed ground.'],
  Fog: [0.7, 0.25, 'Sound travels through the mist. Keep a guide at the head of the line.'],
  Snow: [0.6, 2, 'Drifts cover the trail. Fresh footprints betray anyone following the party.'],
  Heat: [0.8, 12, 'Mirages shimmer on the road. Refill water at every stop.'],
  Wind: [0.9, 10, 'Gusts smother open flames. A sheltered campsite is worth a detour.'],
};
export const weatherTypes = Object.keys(skies);

export const initialClock = (c) => ({ now: c.night ? 22 * 60 : 8 * 60, weather: 'Clear' });
export const timeText = (at) =>
  [Math.floor(at / 60) % 24, at % 60].map((n) => String(n).padStart(2, '0')).join(':');
export function dateParts(at) {
  const d = Math.floor(at / day),
    month = Math.floor(d / 30) % 12;
  return {
    year: Math.floor(d / 360) + 1,
    month,
    date: (d % 30) + 1,
    weekday: weekdays[d % 6],
    season: ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor(month / 3)],
  };
}
export function dateText(at) {
  const { date, month, year } = dateParts(at);
  return date + ' ' + months[month] + ', ' + year;
}

export const phaseAt = (at) => {
  const hour = (at % day) / 60;
  return hour < 5 || hour >= 20 ? 'Night' : hour < 7 ? 'Dawn' : hour < 18 ? 'Day' : 'Dusk';
};
// Never spread a world record into a player projection.
export function publicWeather(c) {
  const { now, weather } = c.world ?? initialClock(c);
  return {
    weather: weatherTypes.includes(weather) ? weather : 'Clear',
    time: timeText(now),
    date: dateText(now),
    phase: phaseAt(now),
  };
}
export function weatherEffect(c) {
  const [speed, visibility, detail] = skies[publicWeather(c).weather];
  return { speed, visibility, detail };
}
