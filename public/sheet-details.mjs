import {validMutations} from './mutagen-state.mjs';
import {validStyle} from './sheet-style.mjs';
import {coinIcon} from './coin-view.mjs';
import { field, h, icon, input, opt, select } from './shared.mjs';
import { abilities } from './table-share.mjs';
import { d20, signed } from './dice-model.mjs';
import { validMeta } from './sheet-links.mjs';
import { validOrigins } from './creator/schema.mjs';
import { identity, story, storyLimit, backgroundLimits, companionFields, conditionNames, detailLimit, rowLimits } from './sheet-profile.mjs';
import { validWallet, reconcileBags } from './coin-model.mjs';
import { validModes } from './check-modes.mjs';

// These fields belong to the private sheet. Personal languages, background and
// coins never grant handout access, change a DM note or fund a market purchase.
const saves = Object.fromEntries(abilities.map((name, i) => [name.toLowerCase(), i]));
const skills = {
  acrobatics: 1, 'animal handling': 4, arcana: 3, athletics: 0, deception: 5, history: 3,
  insight: 4, intimidation: 5, investigation: 3, medicine: 4, nature: 3, perception: 4,
  performance: 5, persuasion: 5, religion: 3, 'sleight of hand': 1, stealth: 1, survival: 4,
};
const checks = { saves, skills };
export const modeKeys=[...Object.keys(skills),...Object.keys(saves),'initiative'];
const playKeys=['mutagens','cosmetics','gearScores','rollSources','rollChoices','hitRecovery','pact','restMax','origins','backgroundInfo','wallet','companions','conditions'];
const ranks = new Map([[0, 'None'], [0.5, 'Half'], [1, 'Proficient'], [2, 'Expertise']]);
export { checks, ranks, modifier };
const levels = Array.from({ length: 9 }, (_, i) => String(i + 1));
const coins = { cp: 'Copper', sp: 'Silver', ep: 'Electrum', gp: 'Gold', pp: 'Platinum' };
const training = {
  senses: 'Senses', defenses: 'Resistances, immunities & vulnerabilities',
  proficiencies: 'Armor, weapons, tools & other proficiencies', languages: 'Languages spoken or signed',
};
const texts = { hitDice: 'Hit dice', ...identity, ...training, ...story };
const textLimit = key => Object.hasOwn(training, key) ? 2000 : storyLimit(key);
const numbers = {
  xp: [0, 999999999], spellDc: [0, 999], spellAttack: [-999, 999], bonus: [-999, 999],
  override: [-999, 999], used: [0, 999], uses: [0, 999], max: [0, 999], quantity: [0, 999999],
  level: [0, 9], coin: [0, 999999999],
};
const lists = {
  inventory: { title: 'Inventory', noun: 'item', limit: rowLimits.inventory, numbers: ['quantity'], flags: ['equipped', 'attuned'] },
  spellbook: { title: 'Spellbook', noun: 'spell', limit: rowLimits.spellbook, numbers: ['level'], flags: ['prepared'] },
  features: { title: 'Features & feats', noun: 'feature', limit: rowLimits.features, numbers: ['uses', 'max'], flags: [] },
};
const keys = [
  ...Object.keys(texts), ...Object.keys(checks), ...Object.keys(lists), ...playKeys,
  'coins', 'slots', 'xp', 'inspiration', 'spellAbility', 'spellDc', 'spellAttack', 'attacksPerAction',
];
const allowed = (v, names) => v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype &&
  Object.keys(v).every(key => names.includes(key));
const integer = (n, [min, max]) => Number.isSafeInteger(n) && n >= min && n <= max;
const plain = (s, max, multiline = false) => typeof s === 'string' && s.length <= max &&
  !(multiline ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/ : /[\x00-\x1f\x7f]/).test(s);
const withinMax = (used, max) => used == null || max == null || used <= max;

// Both save paths and the server use the same allowlist, including every
// nested row. Missing fields are intentional for incomplete or imported sheets.
export function detailError(d) {
  if (!allowed(d, keys)) return 'Use only character detail fields.';
  if ('mutagens' in d&&!validMutations(d.mutagens))return 'Check the prepared and active mutagens.';
  if ('cosmetics' in d&&!validStyle(d.cosmetics))return 'Select a character style from the available designs.';
  if (!validModes(d,modeKeys)) return 'Check the advantage and disadvantage settings.';
  if ('gearScores' in d&&(!Array.isArray(d.gearScores)||d.gearScores.length!==6||!d.gearScores.every(v=>integer(v,[0,99])))) return 'Check the base ability scores.';
  if ('origins' in d && !validOrigins(d.origins)) return 'Check the imported class and background choices.';
  if ('backgroundInfo' in d) {
    const b=d.backgroundInfo;
    if (!allowed(b,[...Object.keys(backgroundLimits),'custom'])||typeof b.name!=='string'||!b.name.trim()||
        Object.entries(b).some(([k,v])=>k==='custom'?typeof v!=='boolean':!plain(v,backgroundLimits[k],backgroundLimits[k]>250)))
      return 'Check the imported background and its benefits.';
  }
  if ('restMax' in d && !integer(d.restMax,[1,99999])) return 'Check the original hit point maximum.';
  if ('hitRecovery' in d && !['all','half'].includes(d.hitRecovery)) return 'Choose how Hit Dice recover.';
  if ('pact' in d && (!allowed(d.pact,['level','used','max']) || !integer(d.pact.level,[1,5]) ||
      !integer(d.pact.max,[1,99]) || !integer(d.pact.used,[0,d.pact.max]))) return 'Check your Pact Magic slots.';
  for (const [k, label] of Object.entries(texts)) {
    if (k in d && !plain(d[k], textLimit(k), textLimit(k) > 250))
      return 'Check ' + label + ' and use up to ' + textLimit(k) + ' characters.';
  }
  if ('inspiration' in d && typeof d.inspiration !== 'boolean') return 'Check inspiration.';
  if ('attacksPerAction' in d && !integer(d.attacksPerAction,[1,99])) return 'Use 1 to 99 attacks per action.';
  if ('xp' in d && !integer(d.xp, numbers.xp)) return 'Use a whole, non-negative XP total.';
  if (('spellAbility' in d && (typeof d.spellAbility !== 'string' || !Object.hasOwn(saves, d.spellAbility))) ||
      ('spellAttack' in d && !integer(d.spellAttack, numbers.spellAttack)) ||
      ('spellDc' in d && !integer(d.spellDc, numbers.spellDc))) return 'Check the spellcasting ability, attack and save DC.';
  for (const [group, names] of Object.entries(checks)) {
    if (!(group in d)) continue;
    if (!allowed(d[group], Object.keys(names))) return 'Check the skill and saving throw names.';
    for (const [name, row] of Object.entries(d[group])) {
      if (!allowed(row, ['rank', 'bonus', 'override','stat','magic']) ||
          ('stat' in row && !integer(row.stat,[0,5])) || ('magic' in row && !integer(row.magic,numbers.bonus)) || ('rank' in row && !ranks.has(row.rank)) ||
          ['bonus', 'override'].some(k => k in row && !integer(row[k], numbers[k])))
        return 'Check the proficiency, bonus and override for ' + name + '.';
    }
  }
  if ('coins' in d && (!allowed(d.coins, Object.keys(coins)) ||
      !Object.values(d.coins).every(n => integer(n, numbers.coin)))) return 'Use whole, non-negative coin amounts.';
  if ('companions' in d && (!Array.isArray(d.companions)||d.companions.length>rowLimits.companions||d.companions.some(c=>
    !allowed(c,Object.keys(companionFields))||typeof c.name!=='string'||!c.name.trim()||
    Object.entries(c).some(([k,v])=>!plain(v,companionFields[k],k==='notes'))||
    ('ref' in c&&!/^(?:local|beyond)-[a-z0-9-]{1,39}$/.test(c.ref))||
    ('profileKey' in c&&!/^[a-z0-9-]{1,90}$/.test(c.profileKey))||
    ('edition' in c&&!['2014','2024'].includes(c.edition))||
    ('active' in c&&(c.active!=='form'||c.kind!=='Wild Shape'))||
    ('formMode' in c&&!['temporary','beast'].includes(c.formMode))||
    ('maxHp' in c&&!/^[1-9]\d{0,5}$/.test(c.maxHp)))))
    return 'Check the names and details of companion creatures.';
  const refs=d.companions?.map(c=>c.ref).filter(Boolean)||[];
  if(new Set(refs).size!==refs.length)return 'Check the links between companion creatures.';
  if(d.companions?.filter(c=>c.active).length>1)return 'Use one Wild Shape at a time.';
  if ('conditions' in d && (!Array.isArray(d.conditions)||d.conditions.length>conditionNames.length||
      !d.conditions.every(c=>conditionNames.includes(c)))) return 'Check the character conditions.';
  if ('slots' in d) {
    if (!allowed(d.slots, levels)) return 'Use spell slot levels 1 to 9.';
    for (const [level, row] of Object.entries(d.slots)) {
      if (!allowed(row, ['max', 'used']) || !Object.values(row).every(n => integer(n, numbers.used)) ||
          !withinMax(row.used, row.max)) return 'Check the used and maximum slots for level ' + level + '.';
    }
  }
  for (const [key, list] of Object.entries(lists)) {
    if (!(key in d)) continue;
    if (!Array.isArray(d[key]) || d[key].length > list.limit)
      return 'Keep up to ' + list.limit + ' entries in ' + list.title + '.';
    for (const row of d[key]) {
      if (!allowed(row, ['name', 'notes','meta', ...list.numbers, ...list.flags]) ||
          ('meta' in row && !validMeta(row.meta)) ||
          !plain(row.name, 120) || !row.name.trim() || ('notes' in row && !plain(row.notes, 1000, true)) ||
          list.numbers.some(k => k in row && !integer(row[k], numbers[k])) ||
          list.flags.some(k => k in row && typeof row[k] !== 'boolean') ||
          !withinMax(row.uses, row.max)) return 'Check the name, notes and values for each ' + list.noun + '.';
    }
  }
  if ('wallet' in d && !validWallet(d)) return 'Check your container coin allocations.';
  return JSON.stringify(d).length > detailLimit ? 'Shorten the character details before saving.' : '';
}

const label = key => key[0].toUpperCase() + key.slice(1);
const path = key => 'detail.' + key;
const marker = key => `<input type="hidden" name="${path(key)}" value="1">`;
const keep = (key, value) => value !== undefined ? marker(key) : '';
const flag = (key, title, value) => `<label class="check">${keep(key + '.present', value)}
  <input type="checkbox" name="${path(key)}"${value ? ' checked' : ''}>${h(title)}</label>`;
function numeric(key, value, title, kind = key.split('.').at(-1)) {
  const [min, max] = numbers[kind];
  return `<input type="number" aria-label="${h(title)}" name="${path(key)}" value="${h(value)}" min="${min}" max="${max}">`;
}
function multiline(key, title, value, limit) {
  return field(title, `<textarea rows="${limit > 2000 ? 3 : 2}" name="${path(key)}" maxlength="${limit}">\n${h(value)}</textarea>`);
}

// FormData omits unchecked boxes. Preserve explicit false, empty containers
// and zeroes on an unchanged import without filling a sparse sheet with defaults.
export function detailsFrom(v) {
  const result = {};
  const get = k => v[path(k)];
  for (const k of playKeys) if (get(k)) result[k]=JSON.parse(get(k));
  const readNumber = (target, key, prefix = '') => {
    const raw = get(prefix + key);
    if (raw != null && raw !== '') target[key] = (key === 'rank' && raw === '0.5') ? 0.5 :
      /^[+-]?\d+$/.test(raw) ? Number(raw) : NaN;
  };
  const readFlag = (target, key, prefix = '') => {
    if (get(prefix + key) || get(prefix + key + '.present')) target[key] = !!get(prefix + key);
  };
  const readText = (target, key, prefix = '') => {
    if (get(prefix + key) || get(prefix + key + '.empty')) target[key] = get(prefix + key) || '';
  };
  for (const key of Object.keys(texts)) readText(result, key);
  for (const key of ['xp', 'spellDc', 'spellAttack','attacksPerAction']) readNumber(result, key);
  readText(result, 'spellAbility');
  readFlag(result, 'inspiration');
  const purse = {};
  for (const key of Object.keys(coins)) readNumber(purse, key, 'coins.');
  if (get('coins') || Object.keys(purse).length) result.coins = purse;
  for (const [group, names] of [['saves', Object.keys(saves)], ['skills', Object.keys(skills)], ['slots', levels]]) {
    const rows = {};
    for (const name of names) {
      const row = {}, prefix = group + '.' + name;
      for (const k of group === 'slots' ? ['max', 'used'] : ['rank', 'bonus', 'override','stat','magic'])
        readNumber(row, k, prefix + '.');
      if (get(prefix) || Object.keys(row).length) rows[name] = row;
    }
    if (get(group) || Object.keys(rows).length) result[group] = rows;
  }
  for (const [key, list] of Object.entries(lists)) {
    const rows = [];
    for (const field of Object.keys(v)) {
      const match = /^detail\.(inventory|spellbook|features)\.(\d+)\.name$/.exec(field);
      if (match?.[1] !== key) continue;
      const row = { name: v[field] }, prefix = key + '.' + match[2] + '.';
      for (const k of list.numbers) readNumber(row, k, prefix);
      for (const k of list.flags) readFlag(row, k, prefix);
      readText(row, 'notes', prefix);
      if (get(prefix+'meta')) row.meta=JSON.parse(get(prefix+'meta'));
      rows.push(row);
    }
    if (get(key) || rows.length) result[key] = rows;
  }
  reconcileBags(result);
  const error = detailError(result);
  if (error) throw Error(error);
  return result;
}

const section = (ic, title, body, count = '') => `<details class="sd-section">
  <summary>${icon(ic, 17)}<span>${h(title)}</span>${count ? '<small>' + h(count) + '</small>' : ''}${icon('ChevronDown', 15)}</summary>
  <div class="sd-body">${body}</div></details>`;
const grid = html => `<div class="sd-grid">${html}</div>`;
const display = n => Number.isSafeInteger(n) ? signed(n) : '—';
function modifier(score, proficiency, { rank = 0, bonus = 0, magic = 0, override } = {}) {
  if (override != null) return override;
  if (score == null || (rank && proficiency == null)) return null;
  return Math.floor((score - 10) / 2) + Math.floor(rank * (proficiency ?? 0)) + bonus + magic;
}
function checkFields(e, group) {
  const rows = e.details?.[group];
  return `${keep(group, rows)}<h3>${group === 'saves' ? 'Saving throws' : 'Skills'}</h3>
    ${Object.entries(checks[group]).map(([key, index]) => {
      const row = rows?.[key], id = group + '.' + key;
      const name = label(key) + (group === 'saves' ? ' save' : '');
      const rank = Array.from(ranks, ([n, text]) => opt(n === 0 && row?.rank == null ? '' : n, text, row?.rank)).join('');
      return `<div class="sd-check" data-check-row="${index}">
        ${keep(id, row)}<div><b>${label(key)}</b><small>${group === 'skills' ? abilities[index].slice(0, 3).toUpperCase() + ' · ' : ''}<output>${display(modifier(e.scores?.[index], e.proficiency, row))}</output></small></div>
        ${['magic','stat'].filter(k=>row?.[k]!=null).map(k=>`<input type="hidden" name="${path(id)}.${k}" value="${h(row[k])}">`).join('')}
        ${field('Training', `<select name="${path(id)}.rank" aria-label="${name} proficiency">${rank}</select>`)}
        ${field('Bonus', numeric(id + '.bonus', row?.bonus, name + ' bonus'))}
        ${field('Override', numeric(id + '.override', row?.override, name + ' override'))}</div>`;
    }).join('')}`;
}
function spellFields(d) {
  const options = opt('', 'Choose…', d.spellAbility) + Object.keys(saves).map(k => opt(k, label(k), d.spellAbility)).join('');
  return `${select(path('spellAbility'), 'Spellcasting ability', options)}
    ${grid(field('Save DC', numeric('spellDc', d.spellDc, 'Spell save DC')) +
      field('Attack bonus', numeric('spellAttack', d.spellAttack, 'Spell attack bonus')))}
    <small>Leave both blank to calculate them from the ability score and proficiency bonus.</small>
    ${keep('slots', d.slots)}<h3>Spell slots</h3>
    <div class="sd-slots">${levels.map(level => {
      const row = d.slots?.[level], key = 'slots.' + level;
      return `<div>${keep(key, row)}<b>Level ${level}</b>
        ${field('Used', numeric(key + '.used', row?.used, 'Level ' + level + ' slots used'))}
        ${field('Max', numeric(key + '.max', row?.max, 'Level ' + level + ' slots maximum'))}</div>`;
    }).join('')}</div>${listFields('spellbook', d.spellbook)}`;
}
const usage = (used, max) => used == null ? (max == null ? '' : max + ' max') : used + (max == null ? '' : ' / ' + max) + ' used';
function rowInfo(key, row) {
  const values = key === 'inventory' ? [row.quantity == null ? '' : '×' + row.quantity, row.equipped && 'Equipped', row.attuned && 'Attuned',
    row.meta?.chargeMax&&(row.meta.chargeMax-(row.meta.chargesUsed||0))+' / '+row.meta.chargeMax+' charges'] :
    key === 'spellbook' ? [row.level == null ? '' : row.level ? 'Level ' + row.level : 'Cantrip', row.prepared && 'Prepared'] :
    [usage(row.uses, row.max)];
  return values.filter(Boolean).join(' · ');
}
function listRow(key, row, i, open = false) {
  const list = lists[key], prefix = key + '.' + i + '.';
  const titles = { quantity: 'Quantity', level: 'Level (0 for cantrips)', uses: 'Uses spent', max: 'Maximum uses' };
  return `<details class="sd-entry" data-detail-row="${i}"${open ? ' open' : ''}>
    <summary><b>${h(row.name || 'New ' + list.noun)}</b><small>${h(rowInfo(key, row))}</small></summary>
    <div class="sd-body">
      ${input(path(prefix + 'name'), label(list.noun) + ' name', row.name, 'required maxlength="120"')}
      ${row.meta ? '<input type="hidden" name="'+path(prefix+'meta')+'" value="'+h(JSON.stringify(row.meta))+'">' : ''}
      ${grid(list.numbers.map(k => field(titles[k], numeric(prefix + k, row[k], titles[k]))).join('') +
        list.flags.map(k => flag(prefix + k, label(k), row[k])).join(''))}
      ${row.notes === '' ? marker(prefix + 'notes.empty') : ''}
      ${multiline(prefix + 'notes', label(list.noun) + ' notes', row.notes, 1000)}
      <button type="button" class="danger" data-detail-remove>${icon('Trash2', 15)}Remove ${list.noun}</button>
    </div></details>`;
}
function listFields(key, rows) {
  const list = lists[key], entries = rows || [];
  return `<div data-detail-list="${key}">${keep(key, rows)}
    <div class="row wrap"><h3>${list.title}</h3><button type="button" class="push" data-detail-add
      ${entries.length >= list.limit ? 'disabled' : ''}>${icon('Plus', 15)}Add ${list.noun}</button></div>
    <div data-detail-rows>${entries.map((row, i) => listRow(key, row, i)).join('')}</div></div>`;
}
function textFields(d, group) {
  return Object.entries(group).map(([k, title]) => {
    const limit = textLimit(k);
    return (d[k] === '' ? marker(k + '.empty') : '') + (limit > 250 ? multiline(k, title, d[k], limit) :
      input(path(k), title, d[k], 'maxlength="' + limit + '"'));
  }).join('');
}
function gearFields(d) {
  return `<h3>Coins</h3>${keep('coins', d.coins)}
    <div class="sd-coins">${Object.entries(coins).map(([k, title]) =>
      field(k.toUpperCase(), numeric('coins.' + k, d.coins?.[k], title + ' pieces', 'coin')).replace(k.toUpperCase(),coinIcon(k,14)+k.toUpperCase())).join('')}</div>
    <small>Sheet coins and equipment are separate from the campaign market.</small>
    ${listFields('inventory', d.inventory)}`;
}

export function detailFields(e) {
  const d = e.details || {};
  return `<section class="sheet-details" data-detail-editor>
    <input type="hidden" name="detailFields" value="1">
    ${playKeys.filter(k=>d[k]!=null).map(k=>`<input type="hidden" name="${path(k)}" value="${h(JSON.stringify(d[k]))}">`).join('')}
    ${section('Dices', 'Skills & saving throws', `
      <small>Proficient adds your proficiency bonus once. Expertise adds it twice. Half rounds down. Bonus adds to the result. Override sets the final modifier.</small>
      ${checkFields(e, 'saves')}${checkFields(e, 'skills')}`)}
    ${section('WandSparkles', 'Spellcasting & spellbook', spellFields(d))}
    ${section('Backpack', 'Equipment & coins', gearFields(d))}
    ${section('ShieldCheck', 'Features & training', `
      ${input(path('attacksPerAction'),'Attacks per action',d.attacksPerAction,'type="number" min="1" max="99" placeholder="1"')}
      ${grid(input(path('hitDice'), 'Hit dice', d.hitDice, 'maxlength="250" placeholder="3 / 4 d8"') +
        field('Experience points', numeric('xp', d.xp, 'Experience points')))}
      ${d.hitDice === '' ? marker('hitDice.empty') : ''}${flag('inspiration', 'Inspiration', d.inspiration)}
      ${listFields('features', d.features)}${textFields(d, training)}
      <small>Personal languages and background are for your sheet. Your DM manages access to handouts.</small>`)}
    ${section('Feather', 'Background, traits & notes', grid(textFields(d, identity)) + textFields(d, story))}
  </section>`;
}

// Match the dice tray's sheetThrow contract so the same click, Shift and Alt
// handling works on both the DM and player views.
function roll(e, title, value, preview) {
  if (preview || !Number.isSafeInteger(value)) return `<b>${display(value)}</b>`;
  const formula = d20(value), tip = h(title + ' · ' + formula);
  return `<button type="button" class="sheet-throw" data-do="sheetRoll" data-id="${formula}"
    data-person="${h(e.name)}" data-roll-title="${h(title)}" aria-label="${tip}" title="${tip}">${signed(value)}</button>`;
}
function checkSummary(e, group, preview) {
  const saving = group === 'saves';
  return `<h3>${saving ? 'Saving throws' : 'Skills'}</h3>
    <div class="sd-rolls">${Object.entries(checks[group]).map(([key, index]) => {
      const row = e.details?.[group]?.[key], score = modifier(e.scores?.[index], e.proficiency, row);
      const caption = [!saving && abilities[index].slice(0, 3).toUpperCase(), row?.rank && ranks.get(row.rank),
        row?.override != null ? 'Override' : row?.bonus && signed(row.bonus) + ' bonus'].filter(Boolean).join(' · ');
      return `<div><div>${label(key)}${caption ? '<small>' + h(caption) + '</small>' : ''}</div>
        ${roll(e, label(key) + (saving ? ' save' : ' check'), score, preview)}</div>`;
    }).join('')}</div>`;
}
function listSummary(key, rows) {
  if (!rows?.length) return '';
  return `<h3>${lists[key].title}</h3><div>${rows.map(row => {
    const header = `<b>${h(row.name)}</b><small>${h(rowInfo(key, row))}</small>`;
    return row.notes ? `<details class="sd-entry"><summary>${header}</summary><p class="prose">${h(row.notes)}</p></details>`
      : `<div class="sd-item">${header}</div>`;
  }).join('')}</div>`;
}
const fact = (title, value) => value == null || value === '' ? '' :
  `<div><small>${h(title)}</small><div class="prose">${h(value)}</div></div>`;
const facts = (d, group) => Object.entries(group).map(([k, title]) => fact(title, d[k])).join('');
function spellSummary(e, d, preview) {
  const base = modifier(e.scores?.[saves[d.spellAbility]], e.proficiency, { rank: 1 });
  const attack = d.spellAttack ?? base;
  const stats = (d.spellAbility ? fact('Spellcasting ability', label(d.spellAbility)) : '') +
    fact('Save DC', d.spellDc ?? (base == null ? null : 8 + base)) +
    (attack == null ? '' : `<div><small>Spell attack</small>${roll(e, 'Spell attack', attack, preview)}</div>`);
  const slots = levels.map(k => fact('Level ' + k, usage(d.slots?.[k]?.used, d.slots?.[k]?.max))).join('');
  return (stats ? grid(stats) : '') + (slots ? '<h3>Spell slots</h3>' + grid(slots) : '') + listSummary('spellbook', d.spellbook);
}
export function detailsSummary(e, { preview = false } = {}) {
  const d = e.details || {};
  const count = key => d[key]?.length ? d[key].length + ' ' + lists[key].noun + (d[key].length === 1 ? '' : 's') : '';
  const rolls = e.scores?.some(n => n != null) || Object.keys(d.saves || {}).length || Object.keys(d.skills || {}).length;
  const casting = spellSummary(e, d, preview);
  const purse = Object.keys(coins).map(k => fact(k.toUpperCase(), d.coins?.[k])).join('');
  const gear = (purse ? `<div class="sd-coins">${purse}</div>` : '') + listSummary('inventory', d.inventory);
  const stats = fact('Hit dice', d.hitDice) + fact('Experience points', d.xp) +
    fact('Inspiration', d.inspiration == null ? null : d.inspiration ? 'Available' : 'None');
  const features = (stats ? grid(stats) : '') + listSummary('features', d.features) + facts(d, training);
  const appearance = facts(d, identity);
  const bio = (appearance ? grid(appearance) : '') + facts(d, story);
  const body = [
    rolls && section('Dices', 'Skills & saving throws', checkSummary(e, 'saves', preview) + checkSummary(e, 'skills', preview)),
    casting && section('WandSparkles', 'Spellcasting & spellbook', casting, count('spellbook')),
    gear && section('Backpack', 'Equipment & coins', gear, count('inventory')),
    features && section('ShieldCheck', 'Features & training', features, count('features')),
    bio && section('Feather', 'Background, traits & notes', bio),
  ].filter(Boolean).join('');
  return body ? `<section class="sheet-details sd-read">${body}</section>` : '';
}

function refreshCheck(row) {
  const form = row.closest('form');
  const number = el => el?.value ? Number(el.value) : null;
  const score = number(form.elements.namedItem('stat' + row.dataset.checkRow));
  const proficiency = number(form.elements.namedItem('proficiency'));
  const read = suffix => number(row.querySelector('[name$=".' + suffix + '"]'));
  row.querySelector('output').textContent = display(modifier(score, proficiency, {
    rank: read('rank') || 0, bonus: read('bonus') || 0, override: read('override'),
  }));
}
function updateDetail(event) {
  const el = event.target;
  if (/^(stat[0-5]|proficiency)$/.test(el.name)) {
    el.form?.querySelectorAll('[data-detail-editor] [data-check-row]').forEach(refreshCheck);
    return;
  }
  if (!el.closest('[data-detail-editor]')) return;
  const check = el.closest('[data-check-row]');
  if (check) return refreshCheck(check);
  if (/\.(max|used|uses)$/.test(el.name)) {
    const counter = el.closest('.sd-slots > div, [data-detail-row]');
    const spent = counter.querySelector('[name$=".used"], [name$=".uses"]');
    spent.max = counter.querySelector('[name$=".max"]').value || String(numbers.max[1]);
  }
  const row = el.closest('[data-detail-row]');
  if (!row) return;
  const key = row.closest('[data-detail-list]').dataset.detailList, list = lists[key];
  const data = {};
  for (const control of row.querySelectorAll('input:not([type="hidden"])')) {
    if (control.value) data[control.name.split('.').at(-1)] = control.type === 'checkbox' ? control.checked :
      control.type === 'number' ? control.valueAsNumber : control.value;
  }
  row.querySelector('summary b').textContent = data.name || 'New ' + list.noun;
  row.querySelector('summary small').textContent = rowInfo(key, data);
}
function editList(event) {
  const button = event.target.closest('[data-detail-add], [data-detail-remove]');
  if (!button?.closest('[data-detail-editor]')) return;
  const list = button.closest('[data-detail-list]'), key = list.dataset.detailList;
  const rows = list.querySelector('[data-detail-rows]'), add = list.querySelector('[data-detail-add]');
  if (button === add) {
    if (rows.childElementCount >= lists[key].limit) return;
    const last = rows.lastElementChild?.dataset.detailRow;
    rows.insertAdjacentHTML('beforeend', listRow(key, {}, last == null ? 0 : Number(last) + 1, true));
    rows.lastElementChild.querySelector('input[required]').focus();
  } else {
    button.closest('[data-detail-row]').remove();
  }
  add.disabled = rows.childElementCount >= lists[key].limit;
  if (button !== add) add.focus();
}

// Character forms are also rebuilt when the DM changes an entry's type.
if (typeof document !== 'undefined') {
  document.addEventListener('click', editList);
  document.addEventListener('input', updateDetail);
  document.addEventListener('toggle', event => {
    const section = event.target;
    if (section.open && section.matches('[data-detail-editor] > .sd-section'))
      section.querySelectorAll('[data-check-row]').forEach(refreshCheck);
  }, true);
  document.addEventListener('invalid', event => {
    if (!event.target.closest('[data-detail-editor]')) return;
    for (let node = event.target.closest('details'); node; node = node.parentElement.closest('details')) node.open = true;
  }, true);
}
