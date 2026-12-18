// This module is used by the DM editor and by store validation. There is no
// global registry of authored creatures. Each campaign owns its own records.
import { allFaces } from './faces.mjs';
import { parseDice, d20 } from './dice-model.mjs';
import { id } from './shared.mjs';

export const customSource = 'My creatures';
export const customPrefix = 'homebrew-';
export const maxFeatures = 32;
export const maxCreatures = 250;
export const maxFileBytes = 65536;
export const monsterSizes = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'];
export const creatureFamilies = ['Aberration', 'Beast', 'Celestial', 'Construct', 'Dragon', 'Elemental',
  'Fey', 'Fiend', 'Giant', 'Humanoid', 'Monstrosity', 'Ooze', 'Plant', 'Swarm', 'Undead'];
export const featureSections = ['Traits', 'Actions', 'Bonus Actions', 'Reactions', 'Legendary Actions', 'Lair Actions'];
export const creatureInfo = [
  ['senses', 'Senses'], ['languages', 'Languages'], ['resistances', 'Resistances'],
  ['immunities', 'Immunities'], ['conditionImmunities', 'Condition immunities'], ['vulnerabilities', 'Vulnerabilities'],
];
export const challengeRatings = [0, 0.125, 0.25, 0.5, ...Array.from({ length: 30 }, (_, i) => i + 1)];
const xp = [10, 25, 50, 100, 200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000,
  11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000,
  120000, 135000, 155000];
export const suggestedXP = cr => xp[challengeRatings.indexOf(cr)];
export const emptyFeature = (section = 'Actions') => ({ section, name: '', text: '', hit: null, rolls: [] });
export const emptyCreature = (group = 'Monsters') => ({
  name: '', group, family: group === 'Animals' ? 'Beast' : 'Monstrosity', size: 'Medium', alignment: '',
  face: group === 'Animals' ? 52 : 115, summary: '', cr: 1, xp: 200, ac: 12, maxHp: 15, hpRoll: '',
  initiativeBonus: 0, passive: 10, speed: '30 ft.', scores: [10, 10, 10, 10, 10, 10],
  skills: '', saves: '', ...Object.fromEntries(creatureInfo.map(([key]) => [key, ''])), features: [],
});

const bytes = value => new TextEncoder().encode(value).length;
const requireThat = (ok, message) => { if (!ok) throw Error(message); };
const exact = (obj, keys, label) => requireThat(obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k)), 'Unexpected or missing fields in ' + label + '.');
const number = (value, label, min, max) => requireThat(Number.isInteger(value) && value >= min && value <= max,
  label + ' must be a whole number from ' + min + ' to ' + max + '.');
function plain(value, label, max, required = false, lines = false) {
  requireThat(typeof value === 'string' && value.length <= max && (!required || value.trim()) &&
    !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value) &&
    (lines || !/[\r\n\t]/.test(value)), 'Use ' + (required ? '1–' : 'up to ') + max + ' plain-text characters for ' + label + '.');
}
function formula(value, label) {
  plain(value, label, 22, true);
  try { parseDice(value); } catch { throw Error('Check ' + label + '. Use a roll like 2d6+3 or a fixed number.'); }
}
const fields = Object.keys(emptyCreature());
const actionFields = Object.keys(emptyFeature());
export function checkCreature(c) {
  exact(c, fields, 'the creature');
  plain(c.name, 'the name', 100, true);
  requireThat(['Animals', 'Monsters'].includes(c.group) && creatureFamilies.includes(c.family) &&
    monsterSizes.includes(c.size), 'Select a category, creature type and size.');
  requireThat(challengeRatings.includes(c.cr), 'Choose a listed challenge rating.');
  for (const [field, label, min, max] of [
    ['xp', 'XP', 0, 1000000], ['ac', 'Armor Class', 0, 999], ['maxHp', 'Hit points', 1, 99999],
    ['initiativeBonus', 'Initiative', -999, 999], ['passive', 'Passive Perception', 0, 999], ['face', 'Portrait', 0, allFaces - 1],
  ]) number(c[field], label, min, max);
  plain(c.speed, 'speed', 80, true);
  plain(c.alignment, 'alignment', 80);
  plain(c.summary, 'the description', 1000, false, true);
  plain(c.skills, 'skills', 490);
  plain(c.saves, 'saving throws', 490);
  if (c.hpRoll !== '') formula(c.hpRoll, 'hit point dice');
  for (const [key, label] of creatureInfo) plain(c[key], label, 500);
  requireThat(Array.isArray(c.scores) && c.scores.length === 6, 'Provide all six ability scores.');
  for (const value of c.scores) number(value, 'Ability score', 1, 99);
  requireThat(Array.isArray(c.features) && c.features.length <= maxFeatures, 'Use up to ' + maxFeatures + ' actions and traits.');
  for (const f of c.features) {
    exact(f, actionFields, 'an action or trait');
    requireThat(featureSections.includes(f.section), 'Select a section for each feature.');
    plain(f.name, 'each action or trait name', 100, true);
    plain(f.text, 'the effect', 3000, false, true);
    if (f.hit !== null) number(f.hit, 'Attack bonus', -999, 999);
    requireThat(Array.isArray(f.rolls) && f.rolls.length <= 8, 'Use up to eight rolls per feature.');
    for (const die of f.rolls) formula(die, f.name);
    requireThat(f.text.trim() || f.hit !== null || f.rolls.length, 'Add an effect or a roll for ' + f.name + '.');
  }
  requireThat(bytes(JSON.stringify(c)) <= 49152, 'Keep each creature under 48 KiB.');
  return c;
}

export function checkCreatureList(list) {
  if (list === undefined) return;
  requireThat(Array.isArray(list) && list.length <= maxCreatures, 'Keep up to ' + maxCreatures + ' creatures in each campaign.');
  const keys = new Set();
  for (const row of list) {
    exact(row, ['id', 'creature'], 'a saved creature');
    requireThat(typeof row.id === 'string' && /^[a-z0-9][a-z0-9_-]{0,80}$/i.test(row.id) &&
      !keys.has(row.id), 'Check saved creature identifiers.');
    keys.add(row.id);
    checkCreature(row.creature);
  }
  requireThat(bytes(JSON.stringify(list)) <= 4194304, 'Keep the campaign creature library under 4 MiB.');
}

export function saveCreature(campaign, creature, editId) {
  const list = [...(campaign.homebrewCreatures || [])];
  const row = { id: editId || id(), creature: structuredClone(checkCreature(creature)) };
  if (editId) {
    const at = list.findIndex(item => item.id === editId);
    requireThat(at >= 0, 'This creature is no longer in the campaign.');
    list[at] = row;
  } else list.push(row);
  checkCreatureList(list);
  campaign.homebrewCreatures = list;
  return row;
}

// Import one strictly typed data document. IDs, local notes, links and arbitrary
// asset URLs have no place in this format, including on nested action records.
const format = 'lorekeep-creature';
export function creatureFile(creature) {
  return { format, version: 1, creature: structuredClone(checkCreature(creature)) };
}
export function importCreature(text) {
  requireThat(typeof text === 'string' && bytes(text) <= maxFileBytes, 'Choose one creature JSON file up to 64 KiB.');
  let doc;
  try { doc = JSON.parse(text); } catch { throw Error('Choose a valid Lorekeep creature JSON file.'); }
  exact(doc, ['format', 'version', 'creature'], 'the creature file');
  requireThat(doc.format === format && doc.version === 1, 'This is not a supported Lorekeep creature file.');
  return checkCreature(doc.creature);
}

const cleanRolls = text => {
  const rolls = new Set();
  for (const [die] of text.matchAll(/\b\d{1,3}d\d{1,5}(?:\s*[-+−]\s*\d{1,5})?\b/gi)) {
    try { rolls.add(parseDice(die).formula); } catch { /* Leave unusual printed notation in the effect. */ }
    if (rolls.size === 8) break;
  }
  return Array.from(rolls);
};

// Only published catalog fields are copied here. Never read a codex NPC's
// private biography, references, combat condition or other campaign fields.
export function fromProfile(p) {
  if (p.definition) return structuredClone(p.definition);
  requireThat(p.group === 'Monsters' || p.group === 'Animals', 'Start from a monster or animal.');
  const c = emptyCreature(p.group);
  for (const k of ['name', 'family', 'size', 'alignment', 'face', 'summary', 'cr', 'xp', 'ac', 'maxHp', 'passive', 'speed'])
    if (p[k] != null) c[k] = p[k];
  c.scores = [...p.scores];
  c.initiativeBonus = p.initiativeBonus ?? Math.floor((p.scores[1] - 10) / 2);
  c.hpRoll = p.hpRoll?.includes('(fixed)') ? '' : p.hpRoll || '';
  const parts = (p.skills || '').split(' · ');
  const save = part => /^(?:STR|DEX|CON|INT|WIS|CHA)\s/.test(part);
  c.skills = parts.filter(s => !save(s)).join(' · ');
  c.saves = parts.filter(save).join(' · ');
  for (const [label, value] of p.info) {
    const field = creatureInfo.find(([, title]) => label === title);
    if (field) c[field[0]] = value;
    else c.features.push({ ...emptyFeature('Traits'), name: label, text: value });
  }
  for (const [section, items] of p.features) for (const [name, text] of items) {
    const attack = text.match(/\b(?:Attack(?: Roll)?|to hit)\s*:\s*([+\-]\s*\d+)/i);
    c.features.push({ section: section.replace('Legendary actions', 'Legendary Actions'), name, text,
      hit: attack ? Number(attack[1].replace(/\s/g, '')) : null, rolls: cleanRolls(text) });
  }
  return c;
}

export const featureRolls = f => [...(f.hit === null ? [] : [d20(f.hit)]), ...f.rolls.map(s => parseDice(s).formula)];
export function creatureProfile({ id, creature: c }) {
  const movement = ['swim', 'fly', 'climb', 'burrow', 'hover'].filter(m => c.speed.toLowerCase().includes(m));
  if (/^(?:walk\s+)?[1-9]/i.test(c.speed) || c.speed.toLowerCase().includes('walk')) movement.push('walk');
  const features = featureSections.flatMap(label => {
    const rows = c.features.filter(f => f.section === label).map(f => [f.name, f.text, f]);
    return rows.length ? [[label, rows]] : [];
  });
  return { ...c, key: customPrefix + id, source: customSource, homebrew: true, definition: c,
    skills: [c.saves, c.skills].filter(Boolean).join(' · '), movement, features,
    info: creatureInfo.filter(([key]) => c[key]).map(([key, title]) => [title, c[key]]) };
}
export const campaignCreatures = campaign => (campaign?.homebrewCreatures || []).map(creatureProfile);
export const privateCreature = (campaign, key) => {
  if (!key?.startsWith(customPrefix)) return;
  const row = campaign?.homebrewCreatures?.find(r => customPrefix + r.id === key);
  return row && creatureProfile(row);
};
