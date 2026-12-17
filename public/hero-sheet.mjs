import { h, icon } from './shared.mjs';
import { abilities } from './table-share.mjs';
import { d20, signed } from './dice-model.mjs';
import { checks, ranks, modifier } from './sheet-details.mjs';
import { vitals } from './beyond-sync.mjs';
import { raceReference } from './species.mjs';

const tabs = {
  actions: 'Actions', spells: 'Spells', inventory: 'Inventory', features: 'Features & traits',
  background: 'Background', notes: 'Notes', extras: 'Extras',
};
const label = key => key[0].toUpperCase() + key.slice(1);
const abbr = i => abilities[i].slice(0, 3).toUpperCase();
const show = n => h(n ?? '—');
const bonus = n => Number.isSafeInteger(n) ? signed(n) : '—';
const prose = value => value ? `<p class="hs-text">${h(value)}</p>` : '';
const heading = (name, glyph) => `<h3 class="hs-heading">${glyph ? icon(glyph, 16) : ''}${h(name)}</h3>`;
const fact = (name, value) => value == null || value === '' ? '' :
  `<div class="hs-fact"><span class="hs-label">${h(name)}</span>${prose(String(value))}</div>`;
const title = name => `<h3 class="hs-title">${name}</h3>`;
const empty = text => `<div class="hs-empty">${h(text)}</div>`;

function command(key, glyph, name, disabled = false) {
  return `<button type="button" class="hs-tool" data-hero="${key}" aria-label="${h(name)}" title="${h(name)}"${disabled ? ' disabled' : ''}>
    ${icon(glyph, 16)}${key === 'close' ? '' : '<span>' + h(name) + '</span>'}</button>`;
}

function mast(e, { portrait, player, popped, preview, combatAction, locked }) {
  const sync = e.beyondSync;
  const status = sync && (sync.paused ? 'Sync paused' : sync.issue ? 'Sync interrupted' : 'Auto-sync on');
  const sub = [e.species, e.classLevel].filter(Boolean).join(' · ');
  const levels = e.classLevel?.split('/').map(s => /\b(\d{1,2})\s*$/.exec(s)?.[1]).map(Number);
  const level = levels?.every(n => n > 0) ? levels.reduce((total, n) => total + n, 0) : null;
  return `<div class="hs-mast">
    <div class="hs-profile">
      <div class="hs-face">${portrait || icon('UserRound', 28)}</div>
      <div class="hs-name">
        <div><h2 title="${h(e.name)}">${h(e.name || 'Adventurer')}</h2>${level ? '<span class="hs-level">Level ' + level + '</span>' : ''}</div>
        <div class="hs-subline">${h(sub || 'Player character')}${e.player ? ' · ' + h(e.player) : ''}
          ${!preview && status ? `<span class="hs-sync${sync.paused || sync.issue ? ' hs-paused' : ''}">${status}</span>` : ''}</div>
      </div>
    </div>
    <div class="hs-tools">
      ${preview ? '<span class="hs-level">Preview</span>' :
        command('edit', 'Pencil', 'Edit sheet') +
        (player ? '' : combatAction || '') +
        command('beyond', sync ? 'RefreshCw' : 'Link', sync ? 'Sync now' : 'Link Beyond') +
        command('shortRest', 'FlameKindling', 'Short rest', locked) +
        command('longRest', 'Moon', 'Long rest', locked) +
        command('dice', 'Dices', 'Dice tray') +
        (popped ? '' : command('pop', 'ArrowUpRight', 'Pop out'))}
      ${!player && !popped ? command('close', 'X', 'Close sheet') : ''}
    </div>
  </div>`;
}

// Keep the dice tray's follow-up damage and Shift/Alt roll behavior available
// on every calculated roll. A blank modifier must never become a +0 roll.
function roll({ e, preview }, name, value, damage, weapon) {
  const isDamage = typeof value === 'string';
  const display = isDamage ? h(value) : bonus(value);
  if (preview || (!isDamage && !Number.isSafeInteger(value)))
    return `<span class="hs-result">${display}</span>`;
  const formula = isDamage ? value : d20(value);
  const tip = h(name + ' · ' + formula);
  return `<button type="button" class="sheet-throw hs-result" data-do="sheetRoll" data-id="${h(formula)}"
    data-person="${h(e.name)}" data-roll-title="${h(name)}" title="${tip}" aria-label="${tip}"
    ${damage ? `data-follow="${h(damage)}" data-weapon="${h(weapon)}"` : ''}>${display}</button>`;
}

function abilitiesRow(ctx) {
  return `<div class="sheet-checks hs-abilities">${abilities.map((name, i) => {
    const score = ctx.e.scores?.[i];
    return `<div class="hs-frame hs-ability">
      <span class="hs-label" title="${name}"><span>${name}</span><b>${abbr(i)}</b></span>
      ${roll(ctx, name + ' check', modifier(score))}
      <strong>${show(score)}</strong></div>`;
  }).join('')}</div>`;
}

function inspiration({ d, preview }) {
  const tip = d.inspiration ? 'Use inspiration' : 'Gain inspiration';
  const body = `${icon('Star', 24)}<span class="hs-label">Inspiration</span>`;
  return preview
    ? `<div class="hs-frame hs-star" data-lit="${!!d.inspiration}">${body}</div>`
    : `<button type="button" class="hs-frame hs-star" data-hero="inspiration" aria-pressed="${!!d.inspiration}"
        title="${tip}" aria-label="${tip}">${body}</button>`;
}

function hitPoints({ hp, maxHp, temporary, live, locked, preview }) {
  const numeric = (key, name, value, max) => {
    if (preview) return `<strong>${show(value)}</strong>`;
    return `<input type="number" inputmode="numeric" min="${key === 'amount' ? 1 : 0}" max="${h(max)}" step="1"
      aria-label="${name}" title="${name}" data-hp-input="${key}" value="${h(value)}" placeholder="${key === 'amount' ? '1' : '—'}"
      ${locked ? 'disabled' : ''} class="${String(value ?? '').length >= 5 ? 'hs-big-number' : ''}">`;
  };
  const hasMax = maxHp > 0;
  const description = locked ? 'DM controls HP' : live ? 'Live hit points' : 'Hit points';
  return `<div class="hs-frame hs-health">
    ${preview ? '' : `<div class="hs-adjust">
      <button type="button" data-hero="heal" ${locked ? 'disabled' : ''}>${icon('Plus', 12)}Heal</button>
      ${numeric('amount', 'Healing or damage amount', '', vitals.hp)}
      <button type="button" data-hero="damage" ${locked ? 'disabled' : ''}>${icon('Minus', 12)}Damage</button>
    </div>`}
    <div class="hs-pool">
      <div><span class="hs-label">Current</span>${numeric('hp', 'Current HP', hp, hasMax ? maxHp : vitals.hp)}</div>
      <span class="hs-divider">/</span>
      <div><span class="hs-label">Max</span><strong>${show(maxHp)}</strong></div>
      <div><span class="hs-label">Temp</span>${numeric('temporary', 'Temporary HP', temporary ?? 0, vitals.temporary)}</div>
      <div class="hs-hp-label">${locked ? icon('Lock', 11) : icon('Heart', 12)}${description}</div>
    </div>
  </div>`;
}

function top(ctx) {
  const { e } = ctx;
  const speed = String(e.speed || '—');
  return `<div class="hs-top">${abilitiesRow(ctx)}
    <div class="hs-essentials">
      <div class="hs-frame hs-stat"><span class="hs-label">Proficiency</span><strong>${bonus(e.proficiency)}</strong><span>Bonus</span></div>
      <div class="hs-frame hs-stat"><span class="hs-label">Speed</span>
        <strong class="${speed.length > 8 ? 'hs-speed-long' : ''}" title="${h(speed)}">${h(speed)}</strong>${icon('Footprints', 14)}</div>
      ${inspiration(ctx)}
    </div>
    ${hitPoints(ctx)}
  </div>`;
}

function check(ctx, group, key, index) {
  const saving = group === 'saves';
  const row = ctx.d[group]?.[key];
  const n = modifier(ctx.e.scores?.[index], ctx.e.proficiency, row);
  const name = label(key) + (saving ? ' save' : ' check');
  const rank = row?.rank || 0;
  const info = [name, rank ? ranks.get(rank) : 'Not proficient',
    row?.override != null ? 'Override ' + bonus(n) : row?.bonus && bonus(row.bonus) + ' bonus'].filter(Boolean).join(' · ');
  return `<div class="hs-check" title="${h(info)}">
      <i class="hs-dot" data-rank="${h(rank)}" role="img" aria-label="${h(info)}"></i>
      <span class="hs-label">${abbr(index)}</span>${saving ? '' : '<span>' + label(key) + '</span>'}
      ${roll(ctx, name, n)}
    </div>`;
}

function skills(ctx) {
  return `<div class="hs-frame hs-skills">
    <div class="hs-check hs-label"><span title="Proficiency">Prof</span><span>Mod</span><span>Skill</span><span>Bonus</span></div>
    ${Object.entries(checks.skills).map(([key, i]) => check(ctx, 'skills', key, i)).join('')}
    ${title('Skills')}
  </div>`;
}

function senses({ e, d }) {
  const scores = ['perception', 'investigation', 'insight'].map(key => {
    const mod = modifier(e.scores?.[checks.skills[key]], e.proficiency, d.skills?.[key]);
    const score = (key === 'perception' ? e.passive : null) ?? (mod == null ? null : 10 + mod);
    return `<div class="hs-sense"><strong>${show(score)}</strong>Passive ${label(key)}</div>`;
  });
  return `<div class="hs-frame hs-senses">${scores.join('')}
    ${d.senses ? '<div class="hs-scroll">' + prose(d.senses) + '</div>' : ''}
    ${title('Senses')}</div>`;
}

function training({ e, d }) {
  const lines = [
    ['Armor, weapons & tools', d.proficiencies],
    ['Languages', d.languages || e.knownLanguages],
    ['Hit dice', d.hitDice],
    ['Experience', d.xp == null ? null : d.xp.toLocaleString() + ' XP'],
  ];
  return `<div class="hs-frame hs-training"><div class="hs-scroll">${lines.map(([k, v], i) =>
    fact(k, i < 2 ? v || '—' : v)).join('')}</div>${title('Proficiencies & training')}</div>`;
}

function sidebar(ctx) {
  return `<div class="hs-sidebar">
    <div class="hs-frame hs-saves"><div>
      ${[0, 3, 1, 4, 2, 5].map(i => check(ctx, 'saves', abilities[i].toLowerCase(), i)).join('')}
    </div>${title('Saving throws')}</div>
    ${senses(ctx)}${training(ctx)}
  </div>`;
}

function combat(ctx) {
  const { d, e, hp, ac, success, failure, exhaustion, conditions, focus } = ctx;
  const effects = [conditions?.join(', '), exhaustion && 'Exhaustion ' + exhaustion, focus && 'Concentrating on ' + focus,
    (hp === 0 || success || failure) && `Death saves · ${success || 0} ✓ / ${failure || 0} ×`].filter(Boolean);
  return `<div class="hs-combat">
    <div class="hs-initiative"><span class="hs-label">Initiative</span>${roll(ctx, 'Initiative', e.initiativeBonus)}</div>
    <div class="hs-shield">
      <svg aria-hidden="true" viewBox="0 0 80 86" fill="none">
        <path d="M40 2Q54 9 73 10L78 21Q78 69 40 84Q2 69 2 21L7 10Q26 9 40 2Z" fill="#fffbef" stroke="#ab3535" stroke-width="3"/>
        <path d="M40 7Q56 14 70 14L74 22Q74 65 40 79Q6 65 6 22L10 14Q24 14 40 7Z" stroke="#ba8d5b"/>
      </svg><span class="hs-label">Armor</span><strong>${show(ac)}</strong><span class="hs-label">Class</span>
    </div>
    <div class="hs-frame hs-effects">
      ${fact('Defenses', d.defenses || 'None listed')}${fact('Conditions', effects.join('\n') || 'None')}
    </div>
  </div>`;
}

function counter({ preview }, type, key, name, spent, max) {
  if (max == null && spent == null) return '';
  spent ??= 0;
  const button = (index, used, symbol = '') => {
    const tip = h((used ? 'Restore ' : 'Use ') + name);
    return `<button type="button" class="hs-pip" data-hero="${type}" data-${type === 'slot' ? 'level' : 'row'}="${h(key)}"
      data-index="${index}" title="${tip}" aria-label="${tip}" aria-pressed="${used}">${symbol}</button>`;
  };
  // Slots have counts, not identities. Large pools use the same commands
  // at the boundary between spent and available instead of hundreds of pips.
  const large = max > 10;
  const pips = preview || !max ? '' : large
    ? (spent ? button(spent - 1, true, '−') : '') + (spent < max ? button(spent, false, '+') : '')
    : Array.from({ length: max }, (_, i) => button(i, i < spent)).join('');
  return `<div class="hs-counter${large ? ' hs-large' : ''}">
    ${pips}<span>${h(spent)}${max == null ? '' : ' / ' + h(max)} used</span>
  </div>`;
}

function slots(ctx) {
  const rows = Object.entries(ctx.d.slots || {}).filter(([, row]) => row.max != null || row.used != null);
  if (!rows.length) return '';
  return `<section class="hs-limited">${heading('Spell slots', 'WandSparkles')}
    <div class="hs-slots">${rows.map(([level, row]) =>
      `<div><b>Level ${h(level)}</b>${counter(ctx, 'slot', level, 'level ' + level + ' spell slot', row.used, row.max)}</div>`
    ).join('')}</div></section>`;
}

function features(ctx, limitedOnly = false) {
  return (ctx.d.features || []).map((row, i) => {
    const track = counter(ctx, 'feature', i, row.name, row.uses, row.max);
    if (!track && limitedOnly) return '';
    return `<div class="hs-item"><div><b>${h(row.name)}</b>${track}</div>${prose(row.notes)}</div>`;
  }).join('');
}

function attacks(ctx) {
  const rows = ctx.e.attacks || [];
  if (!rows.length) return empty('No attacks recorded.');
  return `<div class="hs-attack-list">
    <div class="hs-attack hs-label"><span>Attack</span><span>Range</span><span>Hit / DC</span><span>Damage</span><span>Notes</span></div>
    ${rows.map(row => `<div class="hs-attack sheet-attack">
      <b>${icon('Sword', 16)}${h(row.name)}</b><span>${h(row.range || '—')}</span>
      <div>${Number.isInteger(row.hit) ? roll(ctx, row.name + ' · To hit', row.hit, row.damage, row.name) : row.dc == null ? '—' : ''}
      ${row.dc == null ? '' : '<span>DC ' + h(row.dc) + '</span>'}</div>
      <div>${row.damage ? roll(ctx, row.name + ' · Damage', row.damage) : '—'}</div>
      <span>${h(row.notes)}</span></div>`).join('')}
  </div>`;
}

function actions(ctx) {
  const casting = slots(ctx);
  const limited = features(ctx, true);
  const { features: abilities, supplies } = ctx.e.playbook || {};
  const filters = [['all', 'All'], ['attack', 'Attacks']];
  if (limited || casting) filters.push(['limited', 'Limited use']);
  if (abilities || supplies) filters.push(['abilities', 'Abilities']);
  const group = h('hs-action-' + ctx.e.id);
  return `<div class="hs-actions">
    ${filters.length > 2 ? `<div class="hs-filters" role="group" aria-label="Show actions">
      ${filters.map(([key, name]) => `<label><input type="radio" name="${group}" value="${key}" ${key === 'all' ? 'checked' : ''}><span>${name}</span></label>`).join('')}
    </div>` : ''}
    <section class="hs-attacks">${heading('Attacks', 'Swords')}${attacks(ctx)}</section>
    ${casting}
    ${limited ? '<section class="hs-limited">' + heading('Limited use', 'Sparkles') + limited + '</section>' : ''}
    ${abilities || supplies ? `<section class="hs-quick">${heading('Abilities', 'BookOpen')}${prose(abilities)}${fact('Resources', supplies)}</section>` : ''}
    <section class="hs-reference">${heading('Actions in combat', 'Shield')}
      ${prose('Attack, Dash, Disengage, Dodge, Help, Hide, Influence, Magic, Ready, Search, Study, Utilize.')}
      ${ctx.preview ? '' : '<div class="hs-tip">' + icon('Dices', 16) + 'Choose a modifier to roll. Hold Shift for advantage or Alt for disadvantage.</div>'}
    </section>
  </div>`;
}

function spells(ctx) {
  const { d, e } = ctx;
  const base = modifier(e.scores?.[checks.saves[d.spellAbility]], e.proficiency, { rank: 1 });
  const dc = d.spellDc ?? (base == null ? null : 8 + base);
  const casting = slots(ctx);
  const book = [...(d.spellbook || [])].sort((a, b) => (a.level ?? 10) - (b.level ?? 10));
  return `<div class="hs-spell-stats">
      ${fact('Ability', d.spellAbility ? label(d.spellAbility) : '—')}
      ${fact('Save DC', dc ?? '—')}
      <div class="hs-fact"><span class="hs-label">Spell attack</span>${roll(ctx, 'Spell attack', d.spellAttack ?? base)}</div>
    </div>
    ${casting || heading('Spell slots', 'WandSparkles') + empty(ctx.preview ? 'No spell slots recorded.' : 'Set maximum spell slots in Edit sheet → Spellcasting & spellbook.')}
    ${heading('Spellbook', 'BookOpen')}
    ${book.map(row => `<div class="hs-item"><div><b>${h(row.name)}</b>
      <span>${row.level == null ? '' : row.level ? 'Level ' + h(row.level) : 'Cantrip'}</span>
      ${row.prepared ? '<span class="hs-prepared">Prepared</span>' : ''}</div>${prose(row.notes)}</div>`).join('')}
    ${prose(e.playbook?.spells) || (!book.length ? empty('No spells recorded.') : '')}
    ${fact('Resources', e.playbook?.supplies)}`;
}

function inventory({ d }) {
  const coins = ['cp', 'sp', 'ep', 'gp', 'pp'];
  return `<div class="hs-coins">${coins.map(k => fact(k.toUpperCase(), d.coins?.[k] ?? '—')).join('')}</div>
    ${heading('Equipment', 'Backpack')}
    ${d.inventory?.map(row => `<div class="hs-item"><div>
      <b>${h(row.name)}</b><span>${[row.quantity != null && '×' + h(row.quantity), row.equipped && 'Equipped', row.attuned && 'Attuned'].filter(Boolean).join(' · ')}</span>
      </div>${prose(row.notes)}</div>`).join('') || empty('No items recorded.')}
    <div class="hs-tip">Sheet coins and equipment are separate from the campaign market.</div>`;
}

function tabContent(ctx, tab) {
  const { d, e } = ctx;
  switch (tab) {
    case 'actions': return actions(ctx);
    case 'spells': return spells(ctx);
    case 'inventory': return inventory(ctx);
    case 'features': return heading('Features & traits', 'Sparkles') +
      (features(ctx) + fact('Abilities', e.playbook?.features) + fact('Resources', e.playbook?.supplies) +
        raceReference(e.species) || empty('No features recorded.'));
    case 'background': {
      const identity = ['background', 'alignment', 'faith', 'size', 'age', 'height', 'weight', 'eyes', 'hair', 'skin']
        .map(k => fact(label(k), d[k])).join('');
      const story = fact('Appearance', d.appearance) + fact('Personality traits', d.traits) +
        ['ideals', 'bonds', 'flaws', 'allies', 'backstory'].map(k => fact(label(k), d[k])).join('');
      const access = fact('Campaign background', e.originStory) + fact('Campaign languages', e.knownLanguages);
      return heading('Background', 'Feather') + (identity ? '<div class="hs-identity">' + identity + '</div>' : '') +
        (story + access || (identity ? '' : empty('No background recorded.')));
    }
    case 'notes': return heading('Character notes', 'NotebookPen') + (prose(d.notes) || empty('No character notes recorded.'));
    case 'extras': return `<div class="hs-extras">${ctx.extra || empty('No additional tools available.')}</div>`;
  }
}

function book(ctx) {
  const active = Object.hasOwn(tabs, ctx.tab) ? ctx.tab : 'actions';
  return `<div class="hs-frame hs-book">
    <div class="hs-tabs" role="tablist" aria-label="Character sheet sections">
      ${Object.entries(tabs).map(([key, name]) => `<button type="button" role="tab" data-hero="tab" tabindex="${key === active ? 0 : -1}"
        data-value="${key}" aria-selected="${key === active}">${name}</button>`).join('')}
    </div>
    <div class="hs-content" role="tabpanel" aria-label="${tabs[active]}" tabindex="0">${tabContent(ctx, active)}</div>
  </div>`;
}

// Portrait, combat action and Extras are trusted app markup. Character text is
// escaped here, including values from imported sheets and custom dice labels.
export function heroSheet(e, options = {}) {
  const ctx = {
    hp: e.resources?.hp ?? e.vitals?.hp ?? e.maxHp, maxHp: e.maxHp,
    temporary: e.resources?.temporary ?? e.vitals?.temporary, ac: e.ac,
    ...options, e, d: e.details || {},
  };
  return `<section class="hero-sheet" aria-label="${h(e.name)} character sheet">
    ${mast(e, ctx)}
    <div class="hs-deck">
      ${top(ctx)}
      <div class="hs-body">
        ${sidebar(ctx)}
        ${skills(ctx)}
        <div class="hs-focus">${combat(ctx)}${book(ctx)}</div>
      </div>
    </div>
  </section>`;
}
