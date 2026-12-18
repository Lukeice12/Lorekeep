import { h, $, icon, btn, opt, input, select, roll, id } from './shared.mjs';
import { portrait } from './interiors/people.mjs';
import { scoreSummary } from './characters.mjs';
import { profiles, matching, crText, index, newCopy, initiativeFor, editionOf, sourceOf, sourceLabel } from './bestiary-library.mjs';
import { upsertFighter } from './combat.mjs';
import { campaignCreatures, customSource, privateCreature } from './bestiary-homebrew.mjs';
import { authorActions, featureButtons } from './bestiary-author.mjs';

const sections = ['All', 'Races', 'Animals', 'Monsters'];
const starKey = 'lorekeep.bestiary.stars';
const limit = 24;
const blank = (group = 'All') => ({
  group,
  query: '',
  sort: 'featured',
  family: '',
  challenge: '',
  size: '',
  move: '',
  variant: '',
  edition: '',
  source: '',
  starred: false,
  offset: 0,
});
export const bestiaryState = blank;
function favorites() {
  try {
    return new Set(JSON.parse(localStorage.getItem(starKey) || '[]'));
  } catch {
    return new Set();
  }
}
const choices = (label, items, selected) =>
  opt('', label, selected) +
  items
    .map((item) => (typeof item === 'string' ? opt(item, item, selected) : opt(...item, selected)))
    .join('');
const levels = [
  ['0:0', 'CR 0'],
  ['0.125:0.5', 'CR ⅛ – ½'],
  ['1:4', 'CR 1 – 4'],
  ['5:10', 'CR 5 – 10'],
  ['11:16', 'CR 11 – 16'],
  ['17:30', 'CR 17 – 30'],
];
const sizes = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
const speeds = [
  ['fly', 'Flying'],
  ['swim', 'Swimming'],
  ['burrow', 'Burrowing'],
  ['climb', 'Climbing'],
  ['hover', 'Hovering'],
  ['walk', 'Walking'],
];
const sortBy = [
  ['featured', 'Featured'],
  ['name', 'Name A–Z'],
  ['asc', 'Lowest CR'],
  ['desc', 'Highest CR'],
];
const sources = [...new Set(profiles.map(sourceOf))].map(name =>
  [name, name.replace('Monstrous Compendium Vol. 1 · ', '').replace('D&D Beyond ', '')]);
const credit = `<details class="folio-credit"><summary>Sources & house rules</summary>
<p>This work includes material taken from the <a href="https://dnd.wizards.com/resources/systems-reference-document" target="_blank" rel="noopener noreferrer">System Reference Document 5.1</a> (“SRD 5.1”) by Wizards of the Coast LLC. The SRD 5.1 is licensed under the <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener noreferrer">Creative Commons Attribution 4.0 International License</a>. Lorekeep adapted the layout, categories and statistics from <a href="https://github.com/5e-bits/5e-database/tree/a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f/src/2014/en" target="_blank" rel="noopener noreferrer">5e-bits</a>.</p>
<p>This work includes material taken from the <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener noreferrer">System Reference Document 5.2.1</a> by Wizards of the Coast LLC, licensed under <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Stat blocks have been reformatted for the sheet and encounter builder.</p>
<p>Additional entries are Lorekeep play summaries for the <a href="https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks" target="_blank" rel="noopener noreferrer">2024 Basic Rules</a>, <a href="https://www.dndbeyond.com/sources/dnd/mcv1/spelljammer-creatures" target="_blank" rel="noopener noreferrer">Spelljammer Creatures</a>, <a href="https://www.dndbeyond.com/sources/dnd/wa/frozen-sick" target="_blank" rel="noopener noreferrer">Frozen Sick</a> and Lost Mine of Phandelver. Consult the named book for the full rules. Where an adventure modifies an SRD creature, the unchanged rules come from SRD 5.1.</p>
<p>Playable races and creatures marked House rules are optional original material. Challenge ratings are starting estimates. Portraits are illustrative and can be changed on individual records.</p></details>`;
function panel(s, authored, canAuthor) {
  const races = s.group === 'Races';
  const all = profiles.concat(authored);
  const tabs = canAuthor ? [...sections, customSource] : sections;
  const groupRows = group => group === customSource ? authored : group === 'All' ? all : all.filter(p=>p.group===group);
  const families = [
    ...new Set(groupRows(s.group).map(p=>p.family)),
  ].sort();
  const filter = (k, label, options) =>
    `<select aria-label="${label}" data-ref-filter="${k}">${choices(label, options, s[k])}</select>`;
  return `<article class="folio"><div class="folio-heading"><h1>Bestiary</h1>
 <div>${btn('refRandom', 'Dices', 'Random pick')}${btn('refFavorites', 'Star', 'Favorites', '', '', 'Show favorites')}${canAuthor ? btn('refImport','FileUp','Import') + btn('refCreate','Plus','Create creature','','gold') : ''}</div></div>
 <div class="folio-tabs">${tabs.map((k) => `<button type="button" data-do="refTab" data-id="${k}" aria-pressed="${s.group === k}">${k}<small>${groupRows(k).length}</small></button>`).join('')}</div>
 <div class="folio-filters"><label>${icon('Search', 18)}<input type="search" value="${h(s.query)}" id="ref-search" aria-label="Search bestiary" placeholder="Search by name, trait or ability…"></label>
 ${filter('family', races ? 'All families' : 'All types', families)}${filter('size', 'Any size', sizes)}
 ${races ? '' : (s.group===customSource ? '' : filter('edition','All rules',['2024','2014','House rules']) + filter('source','All sources',authored.length ? [...sources,customSource] : sources) + filter('variant','Any variant',['Regional','Age','Corrupted','Mount','Companion'])) + filter('challenge', 'Any CR', levels) + filter('move', 'Movement', speeds)}</div>
 <div class="folio-caption"><div id="ref-count" aria-live="polite"></div><label>${icon('ArrowDownUp', 15)}<select data-ref-filter="sort" aria-label="Sort bestiary">${sortBy
   .slice(0, races ? 2 : 4)
   .map(([v, name]) => opt(v, name, s.sort))
   .join('')}</select></label></div>
 <div id="ref-list"></div><div class="folio-pages"></div>${credit}</article>`;
}
const tag = (e) =>
  e.group === 'Races'
    ? 'Race'
    : e.group === 'Animals'
      ? e.family === 'Swarm'
        ? 'Swarm'
        : 'Animal'
      : e.family;
function card(p, starred) {
  const kin = p.group === 'Races';
  return `<div class="folio-card"><button class="folio-entry" data-do="refView" data-id="${h(p.key)}" aria-label="${h(p.name)}">
 <span class="folio-art">${portrait(p)}<small>${kin ? 'Playable' : 'CR ' + crText(p.cr)}</small></span>
 <span class="folio-card-title"><small>${h(tag(p))} · ${h(kin ? p.family : p.size)}${kin?'':' · '+(p.definition?'Custom':editionOf(p))}</small><b>${h(p.name)}</b></span>
 <span class="folio-vitals">${kin ? icon('UserRound', 15) + p.size + icon('Footprints', 15) + p.speed : icon('Heart', 15) + p.maxHp + ' HP ' + icon('Shield', 15) + p.ac + ' AC'}${icon('ChevronRight', 16)}</span></button>
 <button type="button" class="folio-star" data-do="refStar" data-id="${h(p.key)}" aria-pressed="${starred}" title="Favorite ${h(p.name)}" aria-label="Favorite ${h(p.name)}">${icon('Star', 17)}</button></div>`;
}
export function renderBestiary(page, s, rebuild = true, campaign) {
  const authored = campaignCreatures(campaign);
  if (rebuild) {
    page.innerHTML = panel(s, authored, !!campaign);
    const search = $('#ref-search', page);
    search.oninput = () => {
      s.query = search.value;
      s.offset = 0;
      renderBestiary(page, s, false, campaign);
    };
    for (const el of page.querySelectorAll('[data-ref-filter]'))
      el.onchange = () => {
        s[el.dataset.refFilter] = el.value;
        s.offset = 0;
        renderBestiary(page, s, false, campaign);
      };
  }
  const stars = favorites(),
    found = matching(s, stars, authored),
    n = found.length;
  if (s.offset >= n) s.offset = Math.max(0, Math.floor((n - 1) / limit) * limit);
  const subset = found.slice(s.offset, s.offset + limit);
  const favorite = $('[data-do=refFavorites]', page);
  favorite.setAttribute('aria-pressed', String(s.starred));
  $('[data-do=refRandom]', page).disabled = !n;
  $('#ref-count', page).innerHTML =
    `<b>${n}</b> ${s.starred ? 'favorite' : 'result'}${n === 1 ? '' : 's'}${s.edition || s.source || s.variant || s.family || s.challenge || s.move || s.size || s.query || s.starred ? btn('refReset', 'X', 'Clear filters', '', 'subtle') : ''}`;
  $('#ref-list', page).innerHTML = n
    ? subset.map((e) => card(e, stars.has(e.key))).join('')
    : s.group===customSource && !authored.length && campaign ?
      '<div class="folio-empty"><h2>Make a creature for this campaign</h2><p>Start from scratch or open any monster or animal and choose Customize a copy. Only DMs can see these templates.</p><div class="row wrap">'+btn('refCreate','Plus','Create creature','','gold')+btn('refImport','FileUp','Import creature')+'</div></div>'
    : `<div class="folio-empty">${icon(s.starred ? 'Star' : 'Search', 32)}<h2>${s.starred ? 'No favorites here' : 'No matches'}</h2><p>${s.starred ? 'Use the star on a portrait to save it on this device.' : 'Try another name or broaden the filters.'}</p>${btn('refReset', 'RotateCcw', 'Clear filters')}</div>`;
  $('.folio-pages', page).innerHTML =
    n > limit
      ? `<button data-do="refPage" data-id="prev" ${!s.offset ? 'disabled' : ''}>${icon('ChevronLeft')} Previous</button><span>${1 + s.offset / limit} / ${Math.ceil(n / limit)}</span><button data-do="refPage" data-id="next" ${s.offset + limit >= n ? 'disabled' : ''}>Next ${icon('ChevronRight')}</button>`
      : '';
}
function profile(dialog, p, canAuthor) {
  const kin = p.group === 'Races';
  const stats = kin
    ? [
        ['Size', p.size],
        ['Speed', p.speed],
      ]
    : [
        ['Hit points', p.maxHp],
        ['Armor class', p.ac],
        ['Passive', p.passive],
        ['Initiative', (initiativeFor(p) >= 0 ? '+' : '') + initiativeFor(p)],
      ];
  const features = kin
    ? `<h3>Optional house trait</h3><p>${h(p.trait)}</p><small>Check with your DM before using this trait. New NPCs start with editable traveller stats.</small>`
    : `${scoreSummary(p)}<div class="folio-notes">${[
        ['Speed', p.speed],
        ['Hit points', p.hpRoll],
        ['Skills & saves', p.skills],
        ...p.info,
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => `<p><b>${h(k)}</b> ${h(v)}</p>`)
        .join('')}</div>
 ${p.features.map(([label, items]) => `<h3>${h(label)}</h3>${items.map(([t, v, action]) => `<p class="prose"><b>${h(t)}.</b> ${h(v)}</p>${action?featureButtons(p.name,action):''}`).join('')}`).join('')}`;
  dialog(
    p.name,
    `<div class="folio-detail"><div class="folio-hero">${portrait(p)}
 <div><small class="caps">${kin ? 'Playable race' : p.group === 'Animals' ? 'Animal' : 'Monster'} · ${kin||p.homebrew ? 'House rules' : h(editionOf(p) + ' · ' + sourceLabel(p))}</small><h3>${kin ? h(p.family) : 'CR ' + crText(p.cr) + ' · ' + p.xp.toLocaleString('en-US') + ' XP'}</h3>
 ${kin ? '' : `<span>${h([p.size + ' ' + p.family.toLowerCase(), p.alignment].filter(Boolean).join(' · '))}</span>`}</div></div>
 <div class="folio-actions">${kin ? btn('refCharacter', 'UserRoundPlus', 'Create character', p.key, 'gold') : btn('refCombat', 'Swords', 'Add to combat', p.key, 'gold')}${btn('refPlace', 'MapPinPlus', 'Place on map', p.key)}${btn('refCopy', 'BookOpen', kin ? 'Create NPC' : 'Add to codex', p.key)}</div>
 ${canAuthor && !kin ? '<div class="folio-author row wrap">'+(p.definition ? btn('refEdit','Pencil','Edit template',p.key)+btn('refCustomize','Copy','Duplicate',p.key)+btn('refExport','Download','Export',p.key)+btn('refDelete','Trash2','',p.key,'danger','Delete creature template') : btn('refCustomize','Copy','Customize a copy',p.key))+'</div>' : ''}
 <div class="folio-stat">${stats.map(([k, v]) => `<div><small>${k}</small><b>${h(v)}</b></div>`).join('')}</div>
 ${p.summary ? `<p>${h(p.summary)}</p>` : ''}${features}
 <div class="folio-private">${icon('Lock', 15)} New entries start private. Players never receive the stat block.</div>${credit}</div>`,
    null,
    '',
    { cls: 'folio-dialog' },
  );
}
export function referenceActions(page, s, host) {
  const {dialog} = host;
  const campaign = () => host.canAuthor() ? host.campaign() : undefined;
  const resolve = k => index.get(k) || privateCreature(campaign(), k);
  const show = k => {
    const p = resolve(k);
    if (!p) throw Error('This creature is no longer available.');
    profile(dialog,p,host.canAuthor());
  };
  const reopen = key => {
    Object.assign(s, blank(customSource));
    host.go('bestiary');
    if(key) show(key);
  };
  const render = () => {
    renderBestiary(page, s, true, campaign());
    page.scrollTop = 0;
  };
  return {
    ...authorActions(host,reopen,()=>reopen(),resolve,()=>s.group),
    refTab: (k) => {
      Object.assign(s, blank(k));
      render();
    },
    refReset: () => {
      Object.assign(s, blank(s.group));
      render();
    },
    refPage: (k) => {
      s.offset = Math.max(0, s.offset + (k === 'prev' ? -limit : limit));
      render();
    },
    refFavorites: () => {
      s.starred = !s.starred;
      s.offset = 0;
      render();
    },
    refStar: (k, b) => {
      const stars = favorites();
      if (stars.has(k)) stars.delete(k);
      else stars.add(k);
      localStorage.setItem(starKey, JSON.stringify([...stars]));
      if (s.starred) renderBestiary(page, s, false, campaign());
      else b.setAttribute('aria-pressed', String(stars.has(k)));
    },
    refRandom: () => {
      const found = matching(s, favorites(), campaignCreatures(campaign()));
      if (found.length) show(found[Math.floor(Math.random() * found.length)].key);
    },
    refView: show,
  };
}
export function encounterDialog(host, p) {
  const mod = initiativeFor(p);
  host.dialog(
    'Add to combat',
    `<div class="row">${portrait(p)}<div><b>${h(p.name)}</b><br><small>${p.maxHp} HP · AC ${p.ac} · Initiative ${mod >= 0 ? '+' : ''}${mod}</small></div></div>
 <div class="split">${input('count', 'How many?', 1, 'type="number" min="1" max="20" required')}${input('initiative', 'Initiative', '', 'type="number" step="any" placeholder="Roll individually"')}</div>
 <small>Enter the group’s initiative from Discord or leave it blank to roll for each creature. Each gets its own private codex entry and hit points.</small>`,
    (v) =>
      host.commit(
        (c) => {
          const count = Number(v.count);
          if (!Number.isInteger(count) || count < 1 || count > 20)
            throw Error('Choose between 1 and 20 creatures.');
          for (let i = 0; i < count; i++) {
            const e = newCopy(p, c.entries);
            c.entries.push(e);
            upsertFighter(c.combat, {
              id: id(),
              entryId: e.id,
              name: e.name,
              ac: e.ac,
              hp: e.maxHp,
              maxHp: e.maxHp,
              initiative: v.initiative === '' ? roll('1d20').total + mod : +v.initiative,
              conditions: [],
            });
          }
        },
        'Added to combat',
        () => host.go('combat'),
      ),
    'Add to combat',
  );
}
export function placementDialog(host, p, builder) {
  const plans = host.campaign().interiors || [];
  const selected = plans.find((plan) => plan.id === builder.bid) || plans[0];
  const choose = (bid, fid) => host.place(p, bid, fid);
  if (!selected) {
    host.dialog(
      'Place ' + p.name,
      `<p>Your first edit will save the example inn and its residents to this campaign. You can also create a different map in the builder first.</p>`,
      () => choose('', ''),
      'Use example inn',
    );
    return;
  }
  const floors = (plan) => plan.floors.map((f) => opt(f.id, f.name, builder.fid)).join('');
  host.dialog(
    'Place ' + p.name,
    select('placeMap', 'Local map', plans.map((a) => opt(a.id, a.name, selected.id)).join('')) +
      select('placeFloor', 'Floor', floors(selected)) +
      '<small>Click the floor to create a private token and its codex entry. Press Esc to cancel before placement.</small>',
    (v) => choose(v.placeMap, v.placeFloor),
    'Continue to map',
  );
  const map = $('[name=placeMap]');
  map.onchange = () => {
    $('[name=placeFloor]').innerHTML = floors(plans.find((a) => a.id === map.value));
  };
}
