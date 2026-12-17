import { h, input, area, icon, id } from '../shared.mjs';
import { faceIndex, sprite, playerFace, allFaces, characterImage } from '../faces.mjs';
import { speciesInput, raceField, raceByName } from '../species.mjs';
import { presets } from './npc-presets.mjs';
import { activeActor } from '../adventure.mjs';

export { presets };
export const abilityNames = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
export function makeNPC(index, locationId = null) {
  const p = presets[index];
  return {
    id: id(),
    type: 'npc',
    ...p,
    scores: [...p.scores],
    locationId: locationId || null,
    notes: '',
    secret: '',
    visible: false,
    tags: [p.role],
  };
}
export { faceIndex, characterImage };
export function portrait(e, cls = '') {
  const tile = sprite(e);
  const picture=characterImage(e);
  const attr =
    !picture && tile
      ? ` style="background-image:url(${tile.src});background-size:${tile.count * 100}% ${tile.count * 100}%;background-position:${(tile.x * 100) / (tile.count - 1)}% ${(tile.y * 100) / (tile.count - 1)}%"`
      : '';
  return `<i class="tokenpic ${cls}"${attr}>${picture ? `<img src="${h(picture)}" alt="">` : tile ? '' : icon('UserRound', 22)}</i>`;
}
export function faceChoices(e, npc = false, open = false) {
  const face = faceIndex(e);
  const range = (first, end) =>
    Array.from({ length: end - first }, (_, i) => {
      const n = first + i;
      return `<label><input type="radio" aria-label="Portrait ${n + 1}" name="face" value="${n}" ${face === n ? 'checked' : ''}>${portrait({ face: n })}</label>`;
    }).join('');
  return `<details class="face-choices" ${open ? 'open' : ''}><summary>Token portrait</summary><div>${range(0, 52) + range(196, allFaces)}</div>${npc ? `<details class="face-choices" ${face !== null && !playerFace(face) ? 'open' : ''}><summary>Animal and monster portraits</summary><div>${range(52, 196)}</div></details><small>A custom portrait takes priority.</small>` : ''}</details>`;
}
const signed = (n) => (n > 0 ? '+' + n : String(n));
const stat = (key, title, value, min = -50, max = 100) =>
  input(key, title, value ?? '', `type="number" min="${min}" max="${max}"`);
export function npcFields(e) {
  return `<div class="split">${input('role', 'Role or occupation', e.role, 'maxlength="140" placeholder="Archivist"')}${input('speed', 'Speed', e.speed, 'maxlength="80" placeholder="30 ft."')}</div>
 ${speciesInput(e)}${raceField(e)}
 <div class="split">${stat('passive', 'Passive Perception', e.passive, 0, 999)}${stat('initiativeBonus', 'Initiative modifier', e.initiativeBonus, -999, 999)}</div>
 <div class="score-edit">${abilityNames.map((name, i) => stat('stat' + i, name, e.scores?.[i], 1, 99)).join('')}</div>
 ${input('skills', 'Skills & saves', e.skills, 'maxlength="1000" placeholder="Insight +4, Investigation +5"')}
 ${area('actions', 'Actions & traits', e.actions, 'Features, spells, limits and effects…', 3)}
 ${faceChoices(e, true, !e.portrait && !e.bestiaryKey)}`;
}
export function saveNPC(e, v) {
  // Retarget only unchanged template fields when a DM switches ancestry.
  const source = raceByName(e.species);
  const target = raceByName(v.species);
  if (source && source.key === e.bestiaryKey && source !== target) {
    if (e.summary === source.summary) e.summary = target?.summary || '';
    const prefix = 'Optional house trait · ';
    if (v.actions === prefix + source.trait) v = { ...v, actions: target ? prefix + target.trait : '' };
    e.tags = e.tags.flatMap((t) => (t === source.family ? (target ? [target.family] : []) : [t]));
    if (target) e.bestiaryKey = target.key;
    else delete e.bestiaryKey;
  }
  for (const k of ['role', 'skills', 'actions', 'speed', 'species']) e[k] = v[k] || '';
  for (const k of ['initiativeBonus', 'passive', 'face'])
    if (v[k] != null && v[k] !== '') e[k] = +v[k];
    else delete e[k];
  e.scores = abilityNames.map((_, i) => (v['stat' + i] ? Number(v['stat' + i]) : null));
}
export function statBlock(e, combat) {
  const active = activeActor(combat, e.id);
  const hp = active ? active.hp + ' / ' + active.maxHp : e.maxHp;
  const scores = Array.isArray(e.scores) ? e.scores : [];
  return `<div class="npc-stats">
 <div class="stats-row">${[
   ['Heart', active ? 'Live HP' : 'HP', hp],
   ['Shield', 'AC', active?.ac ?? e.ac],
   ['Footprints', 'Speed', e.speed],
   ['Eye', 'Passive', e.passive],
   ['Dices', 'Init', e.initiativeBonus == null ? null : signed(+e.initiativeBonus)],
 ]
   .map(([ic, t, n]) => `<div><small>${t}</small><b>${h(n || n === 0 ? n : '—')}</b></div>`)
   .join('')}</div>
 ${scores.some((n) => n != null) ? `<div class="scores">${abilityNames.map((k, i) => `<div><small>${k}</small><b>${h(scores[i] ?? '—')}</b><em>${scores[i] != null ? signed(Math.floor((scores[i] - 10) / 2)) : ''}</em></div>`).join('')}</div>` : ''}
 ${active?.conditions?.length ? `<small>${h(active.conditions.join(' · '))}</small>` : ''}
 ${e.skills ? `<p>${h(e.skills)}</p>` : ''}${e.actions ? `<p class="prose">${h(e.actions)}</p>` : ''}</div>`;
}
