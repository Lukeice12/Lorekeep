import { icons } from './icons.mjs';
import { unlinkObjectRefs } from './interiors/schema.mjs';
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
export const h = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
// Private-network HTTP may expose getRandomValues without randomUUID.
export function id() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0'),
  ).join('');
}
export const icon = (i, size = 18) =>
  '<svg class="icon" aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
  (Object.hasOwn(icons, i) ? icons[i] : icons.BookOpen) +
  '</svg>';
export const btn = (act, ic, label = '', val = '', cls = '', tip = '') =>
  `<button type="button" class="${cls} ${!label ? 'ico' : ''}" data-do="${act}" data-id="${h(val)}" ${tip ? 'title="' + h(tip) + '" aria-label="' + h(tip) + '"' : ''}>${ic ? icon(ic) : ''}${label ? '<span>' + h(label) + '</span>' : ''}</button>`;
export function nightToggle(c) {
  const night = c.night === true;
  const hint = night ? 'Return all campaign maps to daylight' : 'Set all campaign maps to night';
  return `<button type="button" class="night-toggle" data-do="night" aria-pressed="${night}" aria-label="Night mode" title="${hint}">${icon('Moon')}<span>Night</span></button>`;
}
export const types = {
  location: ['Location', 'Locations', 'MapPin'],
  npc: ['NPC', 'NPCs', 'UserRound'],
  character: ['Player character', 'Party', 'UsersRound'],
  faction: ['Faction', 'Factions', 'Flag'],
  item: ['Item', 'Items', 'Gem'],
  lore: ['Lore', 'Lore', 'BookOpen'],
  quest: ['Quest', 'Quests', 'ScrollText'],
  session: ['Session', 'Sessions', 'NotebookPen'],
};
export const markers = {
  castle: ['Castle', 'City', '#81422f'],
  town: ['House', 'Town', '#664737'],
  trees: ['Trees', 'Forest', '#285b44'],
  mountain: ['MountainSnow', 'Mountains', '#4c5662'],
  tower: ['TowerControl', 'Tower', '#385768'],
  anchor: ['Anchor', 'Port', '#275969'],
  ruins: ['Landmark', 'Ruins', '#733d34'],
  temple: ['Church', 'Temple', '#504462'],
  cave: ['Skull', 'Dungeon', '#712f34'],
  pin: ['MapPin', 'Landmark', '#354439'],
};
export const marker = (e) => (Object.hasOwn(markers, e.icon) ? markers[e.icon] : markers.pin);
export const entryIcon = (e) => (e.type === 'location' ? marker(e)[0] : types[e.type][2]);
export const opt = (value, name, selected) =>
  `<option value="${h(value)}" ${selected === value ? 'selected' : ''}>${h(name)}</option>`;
export const field = (title, body, cls = '') =>
  `<label class="field ${cls}"><span>${h(title)}</span>${body}</label>`;
export const input = (key, title, value = '', other = '') =>
  field(title, `<input name="${key}" value="${h(value)}" ${other}>`);
export const area = (key, title, value = '', placeholder = '', rows = 3) =>
  field(
    title,
    `<textarea rows="${rows}" name="${key}" placeholder="${h(placeholder)}">${h(value)}</textarea>`,
  );
export const select = (key, title, options) => field(title, `<select name="${key}">${options}</select>`);
export const check = (key, label, value) =>
  `<label class="check"><input type="checkbox" name="${key}" ${value ? 'checked' : ''}>${h(label)}</label>`;
export const mapsOf = (c) => [{ id: 'main', name: c.region, image: c.map }, ...(c.maps || [])];
export const mapOf = (c, key) => mapsOf(c).find((m) => m.id === key) || mapsOf(c)[0];
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const empty = (ic, name, text, action = '') =>
  `<div class="empty">${icon(ic, 36)}<h2>${h(name)}</h2><p>${h(text)}</p>${action}</div>`;
export const statuses = { quest: ['Active', 'On hold', 'Completed'], session: ['Planned', 'Played'] };
export const defaultCombat = () => ({ round: 1, turn: 0, combatants: [] });
export function createCampaign(name, region, map = '') {
  return {
    id: id(),
    name,
    region,
    map,
    maps: [],
    entries: [],
    links: [],
    notes: '',
    combat: defaultCombat(),
  };
}
export const asFile = async (file) => {
  if (!file?.size) return '';
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024)
    throw Error('Choose a PNG, JPEG or WebP under 12 MB.');
  const img = await createImageBitmap(file).catch(() => {
    throw Error('This image could not be opened.');
  });
  img.close();
  return new Promise((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result);
    reader.onerror = () => fail(Error('Unable to read this file.'));
    reader.readAsDataURL(file);
  });
};
export function download(data, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export function localDate() {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export const held = (e) => e.type === 'location' && Number.isFinite(e.x) && Number.isFinite(e.y);
export function findEntries(entries, value, publicOnly = false) {
  const q = value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return entries
    .filter((e) => {
      const full = [
        e.name,
        e.summary,
        e.type,
        ...(publicOnly
          ? []
          : [
              e.notes,
              e.secret,
              e.player,
              e.species,
              e.classLevel,
              e.role,
              e.skills,
              e.actions,
              e.tags.join(' '),
              e.status,
              e.date,
              ...(e.objectives || []).map((o) => o.text),
            ]),
      ]
        .join(' ')
        .toLowerCase();
      return q.every((term) => full.includes(term));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
export function delEntry(c, id) {
  unlinkObjectRefs(c, id);
  c.entries = c.entries.filter((e) => e.id !== id);
  if (c.tracker?.locationId === id) c.tracker.locationId = '';
  c.links = c.links.filter((l) => l.from !== id && l.to !== id);
  for (const e of c.entries) if (e.locationId === id) delete e.locationId;
}
export function roll(expr, random = Math.random) {
  const m = /^(\d{0,3})d(\d{1,5})([+-]\d{1,5})?$/i.exec(expr.replaceAll(' ', ''));
  if (!m || +(m[1] || 1) < 1 || +m[1] > 100 || +m[2] < 2 || +m[2] > 10000)
    throw Error('Use a dice formula like 2d6 + 3, with up to 100 dice.');
  const dice = Array.from({ length: +(m[1] || 1) }, () => Math.floor(random() * Number(m[2])) + 1);
  return { formula: expr, dice, total: dice.reduce((a, b) => a + b, Number(m[3] || 0)), mod: m[3] || '' };
}
