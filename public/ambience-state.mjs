import { publicWeather } from './almanac.mjs';

export const soundscapes = {
  quiet: 'Silence', bells: 'Market bells', hearth: 'Crackling hearth', birds: 'Woodland birds',
  cavern: 'Echoing caverns', waves: 'Rolling surf', wind: 'Highland wind', dunes: 'Desert strings',
  ether: 'Astral choir', crickets: 'Night insects', rain: 'Rainfall', drums: 'Battle drums',
};
export const paintings = [
  ['Canal district', 'bells'], ['The fireside', 'hearth'], ['Emerald wood', 'birds'],
  ['The sealed stair', 'cavern'], ['Watchtower bay', 'waves'], ['Winter lights', 'wind'],
  ['The amber market', 'dunes'], ['Isles of glass', 'ether'], ['Camp under stars', 'crickets'],
];

export function validateAtmosphere(c) {
  const a = c.atmosphere;
  if (a === undefined) return;
  if (!a || typeof a.sound !== 'string' || !Object.hasOwn(soundscapes,a.sound) ||
      typeof a.effects !== 'boolean') throw Error('Choose a soundscape and weather setting.');
  if (a.cue == null) return;
  const {id,art,title,body} = a.cue;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,72}$/.test(id) ||
      !Number.isInteger(art) || !paintings[art] || typeof title !== 'string' ||
      title.length > 100 || typeof body !== 'string' || body.length > 800)
    throw Error('Invalid scene card. Use a short title and up to 800 characters of narration.');
}

// Only the card the DM actively put on stage can leave the host.
export function sceneMood(c) {
  if (!c.atmosphere && !c.world) return undefined;
  const {sound='quiet', effects=true, cue} = c.atmosphere || {};
  const view = { sound, effects, ...publicWeather(c) };
  if (cue) view.cue = {id:cue.id, art:cue.art, title:cue.title, body:cue.body};
  return view;
}
