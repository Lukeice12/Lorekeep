import { h, input, btn, icon, field, area } from './shared.mjs';
import { abilities } from './table-share.mjs';
import { mergeAttacks, readAttacks } from './sheet-attacks.mjs';
import { reconcileLinks, refreshBonuses } from './sheet-links.mjs';
import { attackFields, attacksFrom, reviewAttacks } from './attack-fields.mjs';
import { abilityRolls, attackRolls } from './dice-tray.mjs';

import { speciesInput, raceField, raceReference } from './species.mjs';
import { faceChoices } from './interiors/people.mjs';
import {beyondURL, writeVitals} from './beyond-sync.mjs';
import {beyondFields, beyondStatus, linkFrom, vitalsFields, vitalsFrom} from './beyond-ui.mjs';
import {pdfDetails,pdfReviewFields} from './pdf-profile.mjs';
import {detailFields, detailsSummary, detailsFrom} from './sheet-details.mjs';
export {beyondURL};
export const beyondLink = (e) =>
  beyondURL(e.beyond)
    ? `<a class="sheet-link" href="${h(beyondURL(e.beyond))}" target="_blank" rel="noopener noreferrer">${icon('ArrowUpRight', 16)}Open D&amp;D Beyond</a>`
    : '';
export { abilities };
export const scoreFields = (e) =>
  `<div class="score-edit">${abilities.map((n, i) => input('stat' + i, n.slice(0, 3).toUpperCase(), e.scores?.[i] ?? '', 'type="number" min="1" max="99"')).join('')}</div>`;
export const scoreSummary = (e) =>
  !e.scores?.some?.((n) => n != null)
    ? ''
    : `<div class="scores">${abilities.map((n, i) => `<div><small>${n.slice(0, 3).toUpperCase()}</small><b>${h(e.scores[i] ?? '—')}</b><em>${e.scores[i] == null ? '' : mod(Math.floor((e.scores[i] - 10) / 2))}</em></div>`).join('')}</div>`;
const names = {
  name: ['charactername', 'charactername2', 'charname', 'pcname', 'character'],
  player: ['playername', 'player'],
  classLevel: [
    'classlevel',
    'classandlevel',
    'classesandlevels',
    'classlevels',
    'classes',
    'characterclass',
    'class',
  ],
  level: ['level', 'characterlevel', 'totallevel'],
  species: ['species', 'race', 'racespecies', 'raceclass', 'ancestry'],
  maxHp: [
    'maxhp',
    'hpmax',
    'hitpointsmaximum',
    'hitpointmaximum',
    'maxhitpoints',
    'maximumhitpoints',
    'hpmaximum',
    'hitpointsmax',
    'hpm',
    'hpmax1',
    'hpmaximum1',
    'maximumhp',
    'hpmaxvalue',
  ],
  ac: ['ac', 'armorclass', 'armourclass', 'armorclassac', 'acvalue'],
  initiativeBonus: [
    'initiative',
    'initiativebonus',
    'init',
    'initbonus',
    'initiativemod',
    'initiativemodifier',
  ],
  passive: [
    'passiveperception',
    'passive1',
    'passive',
    'passivewisdomperception',
    'passiveperceptionwis',
    'passivewisdom',
    'passiveperc',
    'passiveperceptionwisdom',
  ],
  speed: ['speed', 'walkingspeed', 'basespeed'],
  proficiency: ['profbonus', 'proficiencybonus', 'proficiency', 'prof'],
};
const numberFields = new Set(['maxHp', 'ac', 'initiativeBonus', 'passive', 'proficiency']);
export function mapBeyondFields(fields) {
  const pairs = Array.from(fields);
  const all = new Map();
  for (const [key, value] of pairs) {
    const norm = key
      .split('.')
      .at(-1)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const text = String(value ?? '')
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/−/g, '-');
    if (text && norm && !all.has(norm)) all.set(norm, text);
  }
  const draft = {};
  for (const [key, aliases] of Object.entries(names)) {
    let value = aliases.map((k) => all.get(k)).find(Boolean);
    if (!value) continue;
    if (numberFields.has(key)) {
      if (!/^[+-]?\s*\d{1,5}(?:\s*(?:hp|hit points?))?$/i.test(value)) continue;
      value = Number.parseInt(value.replace(/\s+/g, ''), 10);
      if ((key === 'maxHp' && value <= 0) || (key === 'ac' && value < 0)) continue;
    } else value = value.slice(0, 250);
    draft[key] = value;
  }
  if (draft.level && !/\d/.test(draft.classLevel || ''))
    draft.classLevel = [draft.classLevel, draft.level].filter(Boolean).join(' ');
  delete draft.level;
  const scores = abilities.map((n) => {
    const full = n.toLowerCase(),
      short = full.slice(0, 3);
    const raw = [full + 'score', short + 'score', full, short]
      .map((k) => all.get(k))
      .find((v) => /^[1-9]\d?$/.test(v));
    return raw ? Number(raw) : null;
  });
  if (scores.some((n) => n != null)) draft.scores = scores;
  const details=pdfDetails(pairs);
  if (Object.keys(details).length) draft.details=details;
  const attacks = readAttacks(pairs);
  if (attacks.length) draft.attacks = attacks;
  return draft;
}
export function mergeSheet(old, parsed) {
  const merged = { ...old, ...parsed };
  if (parsed.scores) merged.scores = parsed.scores.map((n, i) => n ?? old?.scores?.[i] ?? null);
  if (parsed.details) {
    merged.details={...old?.details,...parsed.details};
    if (parsed.details.coins) merged.details.coins={...old?.details?.coins,...parsed.details.coins};
  }
  if (parsed.attacks) merged.attacks = mergeAttacks(old?.attacks, parsed.attacks);
  return merged;
}
const titles = {
  name: 'Name', classLevel: 'Class and level', species: 'Species', player: 'Player', maxHp: 'Max HP',
  ac: 'AC', speed: 'Speed', passive: 'Passive Perception', proficiency: 'Proficiency', initiativeBonus: 'Initiative',
};
export function sheetChanges(old, next) {
  const rows = [];
  function add(key, title, before, value) {
    if (value !== undefined && String(before ?? '') !== String(value ?? ''))
      rows.push({ key, title, before: before ?? '', value: value ?? '' });
  }
  for (const [key, title] of Object.entries(titles)) add(key, title, old?.[key], next[key]);
  if (next.scores) next.scores.forEach((value,i) => {
    if (value != null) add('stat' + i, abilities[i], old?.scores?.[i], value);
  });
  return rows;
}
export function bindPDFReview(form, old, parsed) {
  if (!form) return;
  form.querySelector('[data-pdf-review]')?.remove();
  const rows = sheetChanges(old, parsed).filter(row => form.elements.namedItem(row.key));
  for (const change of pdfReviewFields(old?.details,parsed.details)) {
    const target=form.elements.namedItem(change.key);
    if (!target) continue;
    target.value=change.value;
    rows.push(change);
  }
  rows.push(...reviewAttacks(form, old?.attacks, parsed.attacks));
  if (!rows.length) return;
  const group = document.createElement('section');
  group.dataset.pdfReview = '';
  group.className = 'stack pdf-review';
  group.innerHTML = `<div class="row wrap"><b>PDF changes</b><button type="button" class="push" data-all>Use all</button>
    <button type="button" data-none>Keep current</button></div><small>Check each value to use from this file. You can edit it below. Current HP, conditions and equipment stay unchanged.</small>
    ${rows.map(({title,before,value,attack},i) => attack == null
      ? `<label><input type="checkbox" checked value="${i}"><span>${h(title)}</span>
          <s>${h(before === '' ? '—' : before)}</s><span>→</span><strong>${h(value)}</strong></label>`
      : `<label><input type="checkbox" checked value="${i}" data-review-attack="${attack}">
          <span style="grid-column:2 / -1">${h(title)}<br>${before ? '<s>' + h(before) + '</s> → ' : ''}<strong>${h(value)}</strong></span></label>`
    ).join('')}`;
  const anchor = form.querySelector('.import-box,.import-notice');
  if (anchor) anchor.after(group);
  else form.querySelector('.modal-body')?.prepend(group);
  const apply = check => {
    const row = rows[+check.value];
    if (row.apply) return row.apply(check.checked);
    const target = form.elements.namedItem(row.key);
    target.value = check.checked ? row.value : row.before;
    target.dispatchEvent(new Event('input',{bubbles:true}));
  };
  group.onchange = event => apply(event.target);
  const all = value => group.querySelectorAll('input').forEach(check => {
    check.checked = value;
    apply(check);
  });
  group.querySelector('[data-all]').onclick = () => all(true);
  group.querySelector('[data-none]').onclick = () => all(false);
}
export function rememberProgress(record, old) {
  const changed = sheetChanges(old, record).filter(r => r.key !== 'player');
  if (!changed.length) return;
  const summary = changed.map(({ title, before, value }) =>
    title + ' ' + (before === '' ? '' : before + ' → ') + value).join(' · ').slice(0, 3000);
  record.progression = [{at: Date.now(), summary}, ...(old?.progression || [])].slice(0,60);
}
export const quickFields = (e) => `<details class="quick-fields"><summary>Spells, abilities &amp; resources</summary>
  <div class="stack">${area('spells','Spells',e.playbook?.spells,'Prepared spells, cantrips and save DC')}
  ${area('features','Abilities',e.playbook?.features,'Actions, reactions and class features')}
  ${area('supplies','Resources',e.playbook?.supplies,'Spell slots, charges and uses remaining')}
  <small>Track these by hand in Lorekeep. Refreshing a PDF leaves them in place.</small></div></details>`;
export const playbookFrom = v => Object.fromEntries(['spells','features','supplies'].map(k => [k, (v[k] || '').trim()]));
export function quickSummary(e) {
  const sections = [['Spells',e.playbook?.spells],['Abilities',e.playbook?.features],['Resources',e.playbook?.supplies]];
  return `${sections.filter(([,v])=>v).map(([label,v])=>`<details class="quick-fields"><summary>${label}</summary><p class="prose">${h(v)}</p></details>`).join('')}
  ${e.progression?.length ? `<details class="quick-fields"><summary>Character history · ${e.progression.length}</summary>
  ${e.progression.map(r=>`<div><small>${h(new Date(r.at).toLocaleDateString())}</small><p>${h(r.summary)}</p></div>`).join('')}</details>` : ''}`;
}
export async function readSheet(file) {
  if (!file?.size || file.size > 20 * 1024 * 1024) throw Error('Choose a fillable PDF under 20 MB.');
  const data = new Uint8Array(await file.arrayBuffer());
  if (!new TextDecoder().decode(data.subarray(0, 1024)).includes('%PDF-'))
    throw Error('Choose the PDF exported by D&D Beyond.');
  const pdf = await import('./vendor/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  const load = pdf.getDocument({
    data,
    isEvalSupported: false,
    useSystemFonts: false,
    disableFontFace: true,
    enableXfa: false,
    disableAutoFetch: true,
  });
  load.onPassword = () => {
    void load.destroy();
  };
  try {
    const doc = await load.promise;
    const fields = await doc.getFieldObjects(),
      pairs = [];
    for (const [key, list] of Object.entries(fields || {}))
      for (const f of list || []) if (f?.type === 'text') pairs.push([key, f.value ?? f.defaultValue]);
    for (let i = 1; i <= Math.min(doc.numPages, 12); i++) {
      const page = await doc.getPage(i);
      for (const a of await page.getAnnotations()) {
        if (a.fieldType === 'Tx' && a.fieldName) pairs.push([a.fieldName, a.fieldValue]);
      }
    }
    const result = mapBeyondFields(pairs);
    if (!Object.keys(result).length) throw Error('No matching fields');
    return result;
  } catch {
    throw Error(
      'No readable character fields found. Use the original fillable export, or add the character manually.',
    );
  } finally {
    await load.destroy();
  }
}
export const characterInputs = (
  e, locked=false,
) => `${beyondFields(e)}
 <div class="split">${input('maxHp', 'Max HP', e.maxHp ?? '', 'type="number" min="1" max="99999"')}${input('ac', 'Armor class', e.ac ?? '', 'type="number" min="0" max="999"')}</div>
 ${vitalsFields(e,locked)}
 <div class="split">${input('player', 'Player', e.player, 'maxlength="250"')}${input('classLevel', 'Class and level', e.classLevel, 'maxlength="250" placeholder="Bard 3"')}</div>
 <div class="split">${speciesInput(e)}${input('speed', 'Speed', e.speed, 'maxlength="250" placeholder="30 ft."')}</div>
 <div class="split">${input('initiativeBonus', 'Initiative modifier', e.initiativeBonus ?? '', 'type="number" min="-999" max="999"')}${input('passive', 'Passive Perception', e.passive ?? '', 'type="number" min="0" max="999"')}</div>
 ${input('proficiency', 'Proficiency bonus', e.proficiency ?? '', 'type="number" min="-99" max="99"')}${raceField(e)}${scoreFields(e)}${detailFields(e)}${attackFields(e)}${quickFields(e)}${faceChoices(e)}
 ${input('knownLanguages','Handout languages · comma separated',e.knownLanguages,'maxlength="800"')}
 ${input('originStory','Handout background',e.originStory,'maxlength="250"')}
 <small>Only DMs can change handout access. Edit the character’s personal background under Story.</small>`;
export function saveSheet(e, v) {
  const before={...e};
  const url = beyondURL(v.beyond);
  if (v.beyond && !url) throw Error('Use a D&D Beyond character link or a numeric character ID.');
  e.beyond = url;
  if (before.beyond!==url) delete e.beyondPortrait;
  if (v.linkState) {
    const link=linkFrom(v);
    if (link) e.beyondSync=link;
    else delete e.beyondSync;
    if (link && v.linkPortrait) e.beyondPortrait=v.linkPortrait;
  }
  if ('vital.hp' in v) writeVitals(e,vitalsFrom(v));
  if (v.detailFields) e.details=detailsFrom(v);
  if ('attackFields' in v) e.attacks = attacksFrom(v);
  if (v.detailFields && 'attackFields' in v) reconcileLinks(before,e);
  if ('spells' in v) e.playbook = playbookFrom(v);
  for (const k of ['knownLanguages', 'originStory']) if (k in v) e[k] = v[k];
  if (v.face != null && v.face !== '') e.face = +v.face;
  if ('stat0' in v) e.scores = abilities.map((_, i) => (v['stat' + i] ? Number(v['stat' + i]) : null));
  for (const k of ['classLevel', 'player', 'species', 'speed']) e[k] = v[k] || '';
  for (const key of ['initiativeBonus', 'passive', 'proficiency']) {
    if (v[key]) e[key] = +v[key];
    else delete e[key];
  }
  refreshBonuses(e);
}
const mod = (value) => (value == null ? '—' : (value >= 0 ? '+' : '') + value);
export function sheetSummary(e, actor) {
  return `<div class="sheet-info"><h3>${h([e.species, e.classLevel].filter(Boolean).join(' · ') || 'Player character')}</h3>
 ${e.player ? `<small>Played by ${h(e.player)}</small>` : ''}
 <div class="stat-grid">${[
   [actor?'Live HP':e.resources?.hp!=null?'Current HP':'Max HP', actor ? actor.hp+' / '+actor.maxHp : e.resources?.hp!=null ? [e.resources.hp,e.maxHp].filter(v=>v!=null).join(' / ') : e.maxHp],
   ...((actor || e.resources)?.temporary ? [['Temp HP',(actor || e.resources).temporary]]:[]),
   ['AC', e.ac],
   ['Initiative', mod(e.initiativeBonus)],
   ['Perception', e.passive],
   ['Speed', e.speed],
   ['Proficiency', mod(e.proficiency)],
 ]
   .map(([label, val]) => `<div><small>${label}</small><b>${h(val ?? '—')}</b></div>`)
   .join('')}</div>
 ${beyondStatus(e)}${abilityRolls(e,abilities)}${attackRolls(e)}${detailsSummary(e)}${raceReference(e.species)}${quickSummary(e)}<div class="row wrap">${beyondLink(e)}${btn('pdf', 'FileUp', 'Refresh from PDF', e.id)}</div>
 ${e.importedOn && !e.beyondSync ? `<small>PDF snapshot from ${h(e.importedOn)}. Refresh after leveling up.</small>` : ''}</div>`;
}
export const pdfDialog = (
  e,
) => `<p>On D&amp;D Beyond, choose <b>Manage → Export to PDF</b>. Select that fillable PDF here.</p>
 ${field('Character sheet', '<input name="file" type="file" accept=".pdf,application/pdf" required>')}
 ${input('beyond', 'Beyond link or character ID · optional', e?.beyond, 'placeholder="Paste the shared character link"')}
 <p class="muted">The browser reads stats and attacks locally. Choose which changes to save. Existing combat turns and hit points stay as they are.</p>`;
