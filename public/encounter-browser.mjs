import { $, h, icon, input, select, opt, check } from './shared.mjs';
import { encounterPacks } from './encounter-packs.mjs';
import { estimateEncounter } from './encounter-budget.mjs';
import { index, editionOf, crText } from './bestiary-library.mjs';
import { portrait } from './interiors/people.mjs';
import { previewNotes } from './encounter-brief.mjs';

const num = n => n.toLocaleString('en-US');
const fold = text => text.toLowerCase().replace(/[’']/g, '');
const regions = [...new Set(encounterPacks.map(p => p.region))].sort();
const bands = [[1, 4], [5, 10], [11, 16], [17, 20]];
const scenes = encounterPacks.map(pack => {
  const { creatures, totalXp, count } = estimateEncounter(pack.roster.map(({ ref, count }) => ({ key: ref, count })), 1000000);
  const text = fold([pack.title, pack.region, pack.hook, pack.field, pack.tactics, pack.twist,
    ...creatures.flatMap(x => [x.name, x.family])].join(' '));
  return { pack, creatures, totalXp, count, text };
});

export const encounterTabs = () =>
  '<div class="plan-tabs" role="group" aria-label="Encounter builder">' +
  '<button type="button" data-plan-mode="edit" aria-pressed="true">' + icon('Swords') + 'Roster</button>' +
  '<button type="button" data-plan-mode="browse" aria-pressed="false">' + icon('BookOpen') +
  'Browse encounters <b>' + scenes.length + '</b></button></div>';

export function browserFields() {
  return '<section class="scene-browser" hidden>' +
    '<div class="scene-filters">' +
    input('packQuery', 'Search encounters', '', 'type="search" placeholder="Scene, creature or clue…" autocomplete="off"') +
    select('packRegion', 'Setting', opt('', 'All settings') + regions.map(r => opt(r, r)).join('')) +
    select('packLevel', 'Party level', opt('', 'All levels') + bands.map(([a, b]) => opt(String(a), a + '–' + b)).join('')) +
    '</div><div class="row wrap spread scene-count"><small role="status" data-pack-count></small>' +
    check('packFits', 'Within target XP', false) + '</div>' +
    '<div class="scene-split"><div class="scene-results" aria-label="Available encounters"></div>' +
    '<div class="scene-preview"></div></div></section>';
}

export function bindBrowser(form, party, stage, hasRoster) {
  const box = $('.scene-browser', form), list = $('.scene-results', box), preview = $('.scene-preview', box);
  const { packQuery, packRegion, packLevel, packFits, budget } = form.elements;
  const preferred = party.length ? Math.round(party.reduce((sum, p) => sum + p.level, 0) / party.length) : 1;
  const order = scenes.slice().sort((a, b) => Math.abs(a.pack.level - preferred) - Math.abs(b.pack.level - preferred));
  const target = () => budget.checkValidity() ? Number(budget.value) : null;
  let selected;
  function show() {
    const row = selected;
    preview.hidden = !row;
    if (!row) {
      preview.replaceChildren();
      return;
    }
    const { pack, creatures, totalXp, count } = row;
    const diff = target() - totalXp;
    preview.innerHTML = '<button type="button" class="scene-back subtle" data-back-list>' +
      icon('ChevronLeft') + 'All results</button>' +
      '<small class="caps">Level ' + pack.level + ' · ' + h(pack.region) + ' · ' + num(totalXp) + ' XP</small>' +
      '<h3 tabindex="-1">' + h(pack.title) + '</h3>' +
      '<div class="scene-cast">' + creatures.map(({ key, name, cr, count }) =>
        '<div>' + portrait(index.get(key)) + '<span>' + count + ' × ' + h(name) +
        '<small>CR ' + crText(cr) + ' · ' + editionOf(index.get(key)) + '</small></span></div>').join('') + '</div>' +
      '<div class="scene-action row spread wrap"><div><b>' + count + (count === 1 ? ' creature' : ' creatures') +
      '</b><small' + (diff < 0 ? ' class="scene-over"' : '') + '>' +
      (target() === null ? 'Set a valid target XP' : diff === 0 ? 'At target' : num(Math.abs(diff)) + ' XP ' +
        (diff < 0 ? 'over' : 'under') + ' target') + '</small></div>' +
      '<button type="button" class="gold" data-stage="' + h(pack.id) + '">' +
      (hasRoster() ? 'Replace roster' : 'Stage roster') + icon('ArrowRight', 16) + '</button></div>' + previewNotes(pack);
    preview.scrollTop = 0;
  }
  function results() {
    box.classList.remove('show-scene');
    const words = fold(packQuery.value.trim()).split(/\s+/);
    const range = bands.find(([a]) => a === Number(packLevel.value));
    const matches = order.filter(({ pack, text, totalXp }) =>
      (!packRegion.value || pack.region === packRegion.value) &&
      (!range || (pack.level >= range[0] && pack.level <= range[1])) &&
      (!packFits.checked || totalXp <= target()) && words.every(word => text.includes(word)));
    if (!matches.includes(selected)) selected = matches[0];
    $('[data-pack-count]', box).textContent = matches.length + ' of ' + scenes.length +
      ' · For four adventurers' + (party.length ? ' · Closest to level ' + preferred + ' first' : '');
    list.innerHTML = matches.map(row => {
      const { pack, totalXp } = row;
      return '<button type="button" data-pack="' + h(pack.id) + '" aria-pressed="' + (row === selected) + '">' +
        '<span class="scene-level">Lv ' + pack.level + '</span><span><b>' + h(pack.title) + '</b>' +
        '<small>' + h(pack.region) + ' · ' + num(totalXp) + ' XP</small></span>' + icon('ChevronRight', 15) + '</button>';
    }).join('') || '<div class="stack"><p>No encounters match these filters.</p>' +
      '<button type="button" data-pack-reset>Clear filters</button></div>';
    list.scrollTop = 0;
    show();
  }
  box.addEventListener('input', results);
  box.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-pack-reset')) {
      packQuery.value = packRegion.value = packLevel.value = '';
      packFits.checked = false;
      results();
      packQuery.focus();
    } else if (button.dataset.pack) {
      selected = scenes.find(row => row.pack.id === button.dataset.pack);
      $('[data-pack][aria-pressed=true]', list)?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      box.classList.add('show-scene');
      show();
      if (list.offsetParent === null) {
        $('.modal-body', form).scrollTop = 0;
        $('h3', preview).focus({ preventScroll: true });
      }
    } else if (button.hasAttribute('data-back-list')) {
      box.classList.remove('show-scene');
      $('[aria-pressed=true]', list)?.focus();
    } else if (selected && button.dataset.stage === selected.pack.id) {
      stage(selected.pack);
    }
  });
  return results;
}
