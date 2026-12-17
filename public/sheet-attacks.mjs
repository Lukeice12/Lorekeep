import { parseDice } from './dice-model.mjs';
import { validMeta } from './sheet-links.mjs';

// The same bounds apply to manual entry, PDF imports and both save endpoints.
export const attackLimit = 100;
export const attackLengths = { name: 120, range: 80, notes: 400 };
const columns = ['name', 'hit', 'damage', 'range', 'notes', 'dc'];
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const plain = (s, length) => typeof s === 'string' && s.length <= length && !/[\x00-\x1f\x7f]/.test(s);

export function attackDamage(raw) {
  if (!raw) return '';
  try {
    const { formula, count, mod } = parseDice(raw.replaceAll('–', '-'));
    return count ? formula : String(mod);
  } catch {
    return '';
  }
}

export function attackError(rows) {
  if (!Array.isArray(rows) || rows.length > attackLimit) return 'Keep up to ' + attackLimit + ' attacks.';
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row) ||
        Object.keys(row).length !== columns.length + Number(Object.hasOwn(row,'meta')) ||
        !columns.every(k => Object.hasOwn(row, k)) || ('meta' in row && !validMeta(row.meta)) ||
        !Object.entries(attackLengths).every(([k, limit]) => plain(row[k], limit)))
      return 'Check the attack fields and shorten any long descriptions.';
    if (!row.name.trim()) return 'Give each attack a name.';
    if (row.hit !== null && !integer(row.hit, -999, 999)) return 'Use a whole attack bonus from −999 to +999.';
    if (row.dc !== null && !integer(row.dc, 1, 999)) return 'Use a save DC from 1 to 999.';
    if (!plain(row.damage, 16) || attackDamage(row.damage) !== row.damage)
      return 'Use damage dice like 2d6+4 or a fixed amount like 5.';
    if (row.hit === null && row.dc === null && !row.damage)
      return 'Enter a hit bonus, save DC or damage for ' + row.name + '.';
  }
  return '';
}

// Beyond mixes "Wpn Name", "Wpn1 AtkBonus", "Wpn1 Damage" and "Wpn Notes 1".
// Keep the row number when it precedes the column, follows it, or is omitted on row one.
const aliases = new Map(Object.entries({
  name: 'name', attackname: 'name', weaponname: 'name',
  hit: 'hit', tohit: 'hit', bonus: 'hit', atkbonus: 'hit', attackbonus: 'hit',
  hitbonus: 'hit', hitdc: 'hit', tohitbonus: 'hit', attack: 'hit', atk: 'hit',
  damage: 'damage', damagetype: 'damage', dmg: 'damage', dmgtype: 'damage', damagedice: 'damage',
  range: 'range', reach: 'range', rangereach: 'range', notes: 'notes', note: 'notes',
  dc: 'dc', savedc: 'dc',
}));
// Extract labelled ranges and standalone distances, not an effect such as
// "pushes the target 10 ft." in a weapon's notes.
const rangePattern = /(?:^|[,;·(]\s*|(?=\b(?:melee|ranged|range|reach)\b))((?:(?:melee|ranged|range|reach)\s*[:,]?\s*)?\d{1,4}(?:\s*\/\s*\d{1,4})?\s*(?:ft\b\.?|feet\b|foot\b))/i;
const savePattern = /^(?:(str|dex|con|int|wis|cha)\s*)?(DC\s*)?(\d{1,3})(?:\s*(str|dex|con|int|wis|cha))?$/i;

function readAttack(fields) {
  const { hit = '', dc = '', damage = '' } = fields;
  const save = savePattern.exec(dc || hit);
  const isSave = save && (dc || save[1] || save[2] || save[4]);
  const bonus = !dc && isSave ? null : /^([+-]?\s*\d{1,3})(?:\s*to hit)?$/i.exec(hit);
  const hitValue = bonus ? Number(bonus[1].replace(/\s/g, '')) : null;
  const saveValue = isSave && +save[3] > 0 ? +save[3] : null;
  // Only strip a damage type, never turn an unsupported sum into a partial roll.
  const parts = /^(\d{0,3}\s*d\s*\d{1,5}(?:\s*[+-]\s*\d{1,5})?|\d{1,5})(?:(?:\s+|\s*\/\s*)\(?([a-z][a-z .'-]*)\)?)?$/i.exec(damage);
  const formula = parts && attackDamage(parts[1]);
  if (hitValue == null && saveValue == null && !formula) return null;
  let name = fields.name, notes = fields.notes || '', range = fields.range || '';
  if (!name) return null;
  const suffix = /\s+((?:melee|ranged)\s*[:,]?\s*\d+(?:\/\d+)?\s*(?:ft\.?|feet))$/i.exec(name);
  if (suffix) {
    range ||= suffix[1];
    name = name.slice(0, suffix.index);
  }
  if (!range) range = notes.match(rangePattern)?.[1] || '';
  if (range && notes.includes(range)) {
    notes = notes.replace(range, '').replace(/\(\s*\)/g, '').replace(/,\s*,/g, ',')
      .replace(/^[\s,·:;-]+|[\s,·:;-]+$/g, '').trim();
  }
  const details = [formula ? parts[2] : damage, isSave && (save[1] || save[4]), notes];
  const row = {
    name: name.slice(0, attackLengths.name), hit: hitValue, damage: formula || '',
    range: range.slice(0, attackLengths.range),
    notes: details.filter(Boolean).join(' · ').slice(0, attackLengths.notes),
    dc: saveValue,
  };
  return attackError([row]) ? null : row;
}

export function readAttacks(pairs) {
  const rows = new Map();
  for (const [key, value] of pairs) {
    const label = key.toLowerCase().replace(/^.*\.(?=(?:wpn|weapon|attack|action))/, '').replace(/[^a-z0-9]/g, '');
    const match = /^(?:wpn|weapon(?:attack)?|attack|action)s?(\d{0,3})([a-z]+)(\d{0,3})$/.exec(label);
    if (!match || (match[1] && match[3])) continue;
    const column = aliases.get(match[2]);
    const number = Number(match[1] || match[3] || 1);
    if (!column || number > attackLimit) continue;
    const text = String(value ?? '').slice(0, 1000).replace(/\s+/g, ' ').trim().replace(/[−–]/g, '-');
    if (!text || /^[-—]+$/.test(text)) continue;
    if (!rows.has(number)) rows.set(number, {});
    rows.get(number)[column] ??= text;
  }
  return [...rows.keys()].sort((a, b) => a - b).map(n => readAttack(rows.get(n))).filter(Boolean).slice(0, attackLimit);
}

// Preserve hand-entered and omitted attacks. Identically named variants match
// once each in sheet order, so a refresh doesn't keep appending copies.
export function mergeAttacks(current = [], incoming = []) {
  const result = current.slice(), used = new Set();
  for (const next of incoming) {
    const i = current.findIndex((a, index) => !used.has(index) && a.name.toLowerCase() === next.name.toLowerCase());
    if (i < 0) {
      result.push(next);
      continue;
    }
    used.add(i);
    const old = current[i];
    result[i] = {
      ...next,
      hit: next.hit ?? (next.dc == null ? old.hit : null),
      dc: next.dc ?? (next.hit == null ? old.dc : null),
      damage: next.damage || old.damage, range: next.range || old.range, notes: next.notes || old.notes,
    };
  }
  return result;
}
