import { $, h, input, area, select, opt, icon, download } from './shared.mjs';
import { faceChoices, portrait, abilityNames } from './interiors/people.mjs';
import { parseDice, signed } from './dice-model.mjs';
import { crText } from './bestiary-library.mjs';
import {
  monsterSizes, creatureFamilies, featureSections, challengeRatings, suggestedXP, maxFeatures, creatureInfo,
  emptyCreature, emptyFeature, fromProfile, customPrefix, creatureFile, importCreature, maxFileBytes,
  saveCreature, privateCreature, checkCreature, featureRolls,
} from './bestiary-homebrew.mjs';

const numeric = (key, title, value, min, max, required = true) => input(key, title, value,
  'type="number" step="1" min="' + min + '" max="' + max + '"' + (required ? ' required' : ''));
const choices = (key, title, value, options) => select(key, title, options.map(v => opt(v, v, value)).join(''));
const editText = (key, label, value, max, extra = '') => input(key, label, value, 'maxlength="' + max + '" ' + extra);
const featureRow = f => '<fieldset class="creature-feature"><legend>Feature</legend>' +
  '<div class="creature-grid">' + choices('section', 'Section', f.section, featureSections) +
  editText('featureName', 'Name', f.name, 100, 'required placeholder="Claw, Keen hearing…"') +
  numeric('hit', 'To hit · optional', f.hit ?? '', -999, 999, false) +
  editText('rolls', 'Rolls · optional', f.rolls.join(', '), 190, 'placeholder="1d8+3, 1d4"') + '</div>' +
  area('effect', 'Effect', f.text, 'Reach, damage types, save DC, limits or a trait…', f.text.length > 200 ? 5 : 2) +
  '<div class="row spread wrap"><div class="creature-dice" aria-live="polite"></div>' +
  '<button class="subtle" type="button" data-remove-feature>' + icon('X', 15) + 'Remove</button></div></fieldset>';

const rollButton = (formula, person, title, label) =>
  '<button type="button" data-do="sheetRoll" data-id="' + h(formula) + '" data-person="' + h(person) +
  '" data-roll-title="' + h(title) + '" aria-label="Roll ' + h(title + ' ' + label) + '">' +
  icon('Dices', 14) + h(label) + '</button>';
export function featureButtons(person, feature) {
  const dice = featureRolls(feature);
  return dice.length ? '<div class="creature-dice">' + dice.map((die, i) =>
    rollButton(die, person, feature.name, !i && feature.hit !== null ? 'Hit ' + signed(feature.hit) : die)).join('') + '</div>' : '';
}

// Read the local NPC's editable copy, never the current template. A deleted
// template or an unrelated campaign with a similar name cannot alter a turn.
export function creatureShortcuts(e) {
  if (e?.type !== 'npc' || !e.bestiaryKey?.startsWith(customPrefix) || !e.actions) return '';
  const lines = [];
  for (const [, name, dice] of e.actions.matchAll(/^(.{1,100}) · Roll ([\dd+, -]{1,204})$/gim)) {
    let buttons;
    try {
      buttons = dice.split(',').slice(0, 9).map(die => {
        const { formula } = parseDice(die);
        return rollButton(formula, e.name, name, formula);
      }).join('');
    } catch { continue; }
    lines.push('<div><b>' + h(name) + '</b><div class="creature-dice">' + buttons + '</div></div>');
    if (lines.length === maxFeatures) break;
  }
  return lines.length ? '<section class="stack creature-rolls"><h3>Creature rolls</h3>' + lines.join('') + '</section>' : '';
}

function readFeature(row) {
  const val = k => $('[name="' + k + '"]', row).value.trim();
  return { section: val('section'), name: val('featureName'), text: val('effect'),
    hit: val('hit') === '' ? null : Number(val('hit')),
    rolls: val('rolls') ? val('rolls').split(',').map(die => parseDice(die).formula) : [] };
}
function readDraft(form) {
  const data = new FormData(form), next = emptyCreature();
  for (const [k, field] of Object.entries(next)) {
    if (!Array.isArray(field)) next[k] = typeof field === 'number' ? Number(data.get(k)) : data.get(k).trim();
  }
  next.scores = abilityNames.map((_, i) => Number(data.get('score' + i)));
  next.features = [...form.querySelectorAll('.creature-feature')].map(readFeature);
  if (next.hpRoll) next.hpRoll = parseDice(next.hpRoll).formula;
  return checkCreature(next);
}
function formHTML(c) {
  return '<div class="creature-editor"><div class="creature-stamp">' + portrait(c) +
    '<div><small class="caps">Private campaign template</small><p>Play copies keep their own stats. Only DMs can see or change this template.</p></div></div>' +
    '<div class="creature-grid identity">' + editText('name', 'Creature name', c.name, 100, 'required autofocus placeholder="Give the creature a name"') +
    select('group', 'Category', opt('Monsters', 'Monster', c.group) + opt('Animals', 'Animal', c.group)) +
    choices('family', 'Creature type', c.family, creatureFamilies) + choices('size', 'Size', c.size, monsterSizes) +
    editText('alignment', 'Alignment · optional', c.alignment, 80) +
    editText('speed', 'Speed', c.speed, 80, 'required placeholder="30 ft., fly 60 ft."') + '</div>' +
    faceChoices(c, true) + area('summary', 'Description', c.summary, 'An introduction for the stat block…', 2) +
    '<h3>Combat</h3><div class="creature-grid combat-values">' +
    select('cr', 'Challenge rating', challengeRatings.map(v => opt(v, 'CR ' + crText(v), c.cr)).join('')) +
    numeric('xp', 'XP', c.xp, 0, 1000000) + numeric('ac', 'Armor Class', c.ac, 0, 999) +
    numeric('maxHp', 'Hit points', c.maxHp, 1, 99999) +
    editText('hpRoll', 'HP dice · optional', c.hpRoll, 22, 'placeholder="2d8+6"') +
    numeric('initiativeBonus', 'Initiative bonus', c.initiativeBonus, -999, 999) + numeric('passive', 'Passive Perception', c.passive, 0, 999) +
    '</div><small>Choosing a CR suggests XP. You can edit the award.</small>' +
    '<h3>Abilities</h3><div class="creature-scores">' + c.scores.map((value, i) =>
      '<div>' + numeric('score' + i, abilityNames[i].slice(0, 3).toUpperCase(), value, 1, 99) +
      '<small data-mod="' + i + '"></small></div>').join('') + '</div>' +
    '<div class="creature-grid">' + editText('skills', 'Skills', c.skills, 490, 'placeholder="Perception +4, Stealth +6"') +
    editText('saves', 'Saving throws', c.saves, 490, 'placeholder="DEX +5, WIS +3"') +
    creatureInfo.map(([key, title]) => editText(key, title, c[key], 500)).join('') + '</div>' +
    '<div><h3>Actions and traits</h3><p>Give attacks a signed bonus. Separate damage or healing rolls with commas, such as 2d6+3, 1d4.</p></div>' +
    '<div class="creature-features">' + c.features.map(featureRow).join('') + '</div>' +
    '<div class="row wrap">' + [['Actions', 'Add action'], ['Traits', 'Add trait'], ['Reactions', 'Add reaction']].map(([key, label]) =>
      '<button type="button" data-add-feature="' + key + '">' + icon('Plus', 15) + label + '</button>').join('') + '</div></div>';
}

function bindForm(form) {
  const list = $('.creature-features', form), fields = form.elements;
  const mods = () => abilityNames.forEach((_, i) => {
    const node = fields['score' + i];
    $('[data-mod="' + i + '"]', form).textContent = node.checkValidity() ? signed(Math.floor((Number(node.value) - 10) / 2)) : '—';
  });
  const sync = row => {
    const output = $('.creature-dice', row);
    try {
      const f = readFeature(row);
      output.innerHTML = featureRolls(f).map(die => rollButton(die, fields.name.value, f.name || 'Preview', die)).join('');
    } catch { output.textContent = 'Check the dice notation.'; }
  };
  function numberRows() {
    const rows = [...list.children];
    rows.forEach((row, i) => {
      $('legend', row).textContent = 'Feature ' + (i + 1);
      $('[data-remove-feature]', row).setAttribute('aria-label', 'Remove feature ' + (i + 1));
    });
    for (const el of form.querySelectorAll('[data-add-feature]')) el.disabled = rows.length >= maxFeatures;
  }
  form.addEventListener('input', ({ target }) => {
    if (target.name === 'cr') fields.xp.value = suggestedXP(Number(fields.cr.value));
    if (target.name === 'group' && fields.group.value === 'Animals' && !['Beast', 'Swarm'].includes(fields.family.value)) fields.family.value = 'Beast';
    if (target.name === 'face') $('.creature-stamp .tokenpic', form).outerHTML = portrait({ face: Number(target.value) });
    if (target.name.startsWith('score')) mods();
    const row = target.closest('.creature-feature');
    if (row) sync(row);
    if (target.name === 'name') for (const button of list.querySelectorAll('[data-person]')) button.dataset.person = target.value;
  });
  form.addEventListener('click', event => {
    const add = event.target.closest('[data-add-feature]');
    if (add && list.children.length < maxFeatures) {
      list.insertAdjacentHTML('beforeend', featureRow(emptyFeature(add.dataset.addFeature)));
      numberRows();
      $('[name=featureName]', list.lastElementChild).focus();
    }
    if (event.target.closest('[data-remove-feature]')) {
      event.target.closest('.creature-feature').remove();
      numberRows();
      $('[data-add-feature]', form).focus({preventScroll:true});
    }
  });
  mods();
  numberRows();
  for (const row of list.children) sync(row);
}

export function authorActions(host, onSaved, onRemoved, resolve, group) {
  const local = key => {
    const p = privateCreature(host.campaign(), key);
    if (!p) throw Error('This template is no longer available.');
    return p;
  };
  const editor = (c, editId, title = 'Create creature') => {
    const campaignId = host.campaign().id;
    host.dialog(title, formHTML(c), () => {
      if (!host.canAuthor() || campaignId !== host.campaign().id) throw Error('Reopen the Bestiary for this campaign.');
      const draft = readDraft(form);
      let saved;
      return host.commit(campaign => {
        saved = saveCreature(campaign, draft, editId);
      }, editId ? 'Creature updated' : 'Creature saved', () => onSaved(customPrefix + saved.id));
    }, editId ? 'Save changes' : 'Save creature', { cls: 'creature-workshop' });
    const form = $('#form');
    bindForm(form);
  };
  const actions = {
    refCreate: () => editor(emptyCreature(group() === 'Animals' ? 'Animals' : 'Monsters')),
    refCustomize: key => {
      const c = fromProfile(resolve(key));
      c.name = c.name.slice(0, 92) + (key.startsWith(customPrefix) ? ' copy' : ' variant');
      editor(c, undefined, 'Customize a copy');
    },
    refEdit: key => editor(fromProfile(local(key)), key.slice(customPrefix.length), 'Edit creature'),
    refDelete: key => {
      const p = local(key);
      host.confirmAction('Delete creature template?', p.name + ' will leave this campaign’s Bestiary. Existing NPCs, tokens and combatants will keep their stats.',
        () => host.commit(c => {
          c.homebrewCreatures = c.homebrewCreatures.filter(row => customPrefix + row.id !== key);
        }, 'Creature template deleted', onRemoved), 'Delete template');
    },
    refExport: key => {
      const p = local(key);
      const filename = p.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 64);
      download(creatureFile(p.definition), 'lorekeep-' + (filename || 'creature') + '.json');
    },
    refImport: () => host.dialog('Import creature',
      '<p>Choose one Lorekeep creature JSON file, up to 64 KiB. Review its stats before saving a new private template.</p>' +
      '<label class="field"><span>Creature file</span><input type="file" name="creatureFile" accept=".json,application/json" required></label>',
      async (_, data) => {
        const file = data.get('creatureFile');
        if (!file?.size || file.size > maxFileBytes) throw Error('Choose a creature file up to 64 KiB.');
        const draft = importCreature(await file.text());
        if (host.canAuthor()) editor(draft, undefined, 'Review imported creature');
      }, 'Review creature'),
  };
  return Object.fromEntries(Object.entries(actions).map(([name, fn]) => [name, key => host.canAuthor() && fn(key)]));
}
