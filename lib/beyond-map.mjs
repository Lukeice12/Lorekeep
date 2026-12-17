// Only project named game fields. A character response can also include account,
// campaign, private notes, portrait URLs, HTML and arbitrary homebrew content.
import { parseDice, signed } from '../public/dice-model.mjs';
import { attackDamage, attackError, attackLimit } from '../public/sheet-attacks.mjs';
import { saves } from '../public/rolls.mjs';

const sources = ['class', 'race', 'feat', 'background', 'item'];
const rows = list => Array.isArray(list) ? list.filter(v => v && typeof v === 'object' && !Array.isArray(v)) : [];
const grouped = group => sources.flatMap(key => rows(group?.[key]));
const int = (v, min = -999, max = 999) => {
  if (typeof v === 'string' && /^[+-]?\d{1,10}$/.test(v)) v = Number(v);
  return Number.isSafeInteger(v) && v >= min && v <= max ? v : undefined;
};
const flag = v => typeof v === 'boolean' ? v : undefined;
const clean = (v, max = 120) => {
  if (typeof v !== 'string' || /[<>]|\/\/|\b(?:www\.|data:|javascript:|mailto:|ddb\.ac\/)/i.test(v)) return '';
  return v.replace(/[\x00-\x1f\x7f\s]+/g, ' ').trim().slice(0, max).trimEnd().toWellFormed();
};
const nameOf = v => clean(v?.definition?.name || v?.name);
const slug = v => clean(v).toLowerCase().replace(/\s+/g, '-');
const listText = parts => [...new Set(parts.filter(Boolean))].join(', ').slice(0, 2000).toWellFormed();
const compact = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) =>
  v != null && v !== '' && (typeof v !== 'object' || Object.keys(v).length)));
const sum = (list, value) => list.reduce((n, row) => n + (value(row) ?? 0), 0);
const mod = n => n == null ? undefined : Math.floor((n - 10) / 2);
const numberOf = m => int(m.value ?? m.fixedValue);
const active = item => (item.equipped === true || item.definition?.canEquip === false) &&
  (!item.definition?.canAttune || item.isAttuned === true);
const grants = item => active(item) ? rows(item.definition?.grantedModifiers) : [];
const armorType = def => int(def?.armorTypeId, 1, 4) ||
  ['', 'light-armor', 'medium-armor', 'heavy-armor', 'shield'].indexOf(slug(def?.type));

// Beyond's numeric skill identifiers are grouped by their governing ability.
const skillIds = ['athletics', 'acrobatics', 'sleight of hand', 'stealth', 'arcana', 'history',
  'investigation', 'nature', 'religion', 'animal handling', 'insight', 'medicine', 'perception',
  'survival', 'deception', 'intimidation', 'performance', 'persuasion'];
const skillStats = [1, 2, 2, 2, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6];

function mechanics(data, inventory, classes) {
  const level = classes.length && classes.every(c => int(c.level, 1, 20))
    ? int(sum(classes, c => int(c.level)), 1, 20) : undefined;
  const armor = inventory.filter(x => x.equipped === true && armorType(x.definition) > 0);
  const worn = armor.filter(x => armorType(x.definition) !== 4);
  const heavy = worn.some(x => armorType(x.definition) === 3);
  const shield = armor.some(x => armorType(x.definition) === 4);
  // The aggregate item modifiers can duplicate the actual granted modifiers.
  // Resolve from inventory so putting an item away or unattuning removes its effects.
  const applies = m => {
    // Chosen options (e.g. skills selected at character creation) are already
    // in the character's modifier lists, but have isGranted=false in v5.
    if (typeof m.subType !== 'string') return false;
    if (!m.restriction) return true;
    if (typeof m.restriction !== 'string') return false;
    if (/^(if not already higher|unless your speed is already higher)$/i.test(m.restriction)) return true;
    if (m.subType.endsWith('-score')) return /maximum|already increased|saving throw proficiency/i.test(m.restriction);
    return !heavy && /^while you aren['’]t wearing heavy armor\.?$/i.test(m.restriction);
  };
  // Armor enchantments belong to the piece they modify. If several suits or
  // shields are equipped, compare their totals instead of stacking their magic.
  const armorBonus = new Map(armor.map(item => [item, 0]));
  const modifiers = sources.filter(k => k !== 'item').flatMap(k => rows(data.modifiers?.[k])).filter(applies);
  for (const item of inventory) for (const m of grants(item)) {
    if (!applies(m)) continue;
    if (armorBonus.has(item) && m.type === 'bonus' && m.subType === 'armor-class')
      armorBonus.set(item, armorBonus.get(item) + (numberOf(m) ?? 0));
    else modifiers.push(m);
  }
  // Avoid repeatedly scanning every modifier for every weapon and spell.
  const index = new Map();
  for (const m of modifiers) {
    if (typeof m.type !== 'string') continue;
    const key = m.type + ':' + m.subType;
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(m);
  }
  const find = (type, ...keys) => keys.flatMap(key => key ? index.get(type + ':' + key) || [] : []);
  const values = rows(data.characterValues);
  const custom = (type, id) => int(values.find(v => v.typeId === type && (id == null || int(v.valueId) === id))?.value);
  const stat = (list, id) => int(rows(list).find(s => s.id === id)?.value);
  const scores = saves.map((name, i) => {
    const id = i + 1, key = name + '-score';
    const override = int(stat(data.overrideStats, id), 1, 99);
    if (override) return override;
    const base = int(stat(data.stats, id), 1, 99);
    if (!base) return null;
    const bonuses = find('bonus', key);
    const increase = sum(find('bonus', 'ability-score-maximum').filter(m => m.statId === id),
      m => numberOf(m) > 20 ? numberOf(m) - 20 : numberOf(m));
    let cap = Math.max(base, 20 + increase);
    for (const m of bonuses) {
      const max = /maximum (?:of |is now )?(\d+)/i.exec(m.restriction)?.[1];
      if (max) cap = Math.max(cap, Number(max));
    }
    let score = Math.min(cap, base + sum(bonuses, numberOf)) + (stat(data.bonusStats, id) ?? 0);
    for (const m of find('set', key)) score = Math.max(score, numberOf(m) ?? 0);
    return int(score, 1, 99) ?? null;
  });
  const ability = id => mod(scores[int(id, 1, 6) - 1]);
  const proficiency = level ? int(2 + Math.floor((level - 1) / 4) + sum(find('bonus', 'proficiency-bonus'), numberOf), -99, 99) : undefined;
  const attuned = inventory.filter(item => item.isAttuned === true).length;
  const amount = m => {
    // A healing or damage die is not a permanent bonus to the sheet total.
    if (m.dice || m.die) return 0;
    const kinds = Array.isArray(m.bonusTypes) ? m.bonusTypes : [];
    return (numberOf(m) ?? ability(m.statId) ?? 0) +
      (kinds.includes(1) ? proficiency ?? 0 : 0) + (kinds.includes(2) && m.subType === 'saving-throws' ? attuned : 0);
  };
  const bonus = (...keys) => sum(find('bonus', ...keys), amount);
  const rank = (...keys) => find('expertise', ...keys).length ? 2 : find('proficiency', ...keys).length ? 1 :
    find('half-proficiency', ...keys).length ? 0.5 : 0;
  return { level, scores, ability, proficiency, modifiers, find, custom, bonus, rank, armorBonus, worn, shield };
}

function checks(r, saving) {
  const checks = {};
  (saving ? saves : skillIds).forEach((name, i) => {
    const id = saving ? i + 1 : i + 2;
    const key = saving ? name + '-saving-throws' : slug(name);
    const keys = saving ? [key, 'saving-throws'] : [key, 'ability-checks', saves[skillStats[i] - 1] + '-ability-checks'];
    const customRank = [undefined, 0, 0.5, 1, 2][r.custom(saving ? 41 : 26, id)];
    const rank = customRank ?? (r.rank(...keys) || undefined);
    const bonus = r.bonus(...keys) + (r.custom(saving ? 39 : 24, id) ?? 0) + (r.custom(saving ? 40 : 25, id) ?? 0);
    const row = compact({ rank, bonus: int(bonus || undefined), override: r.custom(saving ? 38 : 23, id) });
    if (Object.keys(row).length) checks[name] = row;
  });
  return checks;
}

function armorClass(r) {
  if (r.custom(1) != null) return int(r.custom(1), 0);
  const dex = r.ability(2);
  let base, shield = 0, maxDex = 2;
  for (const m of r.find('set', 'ac-max-dex-armored-modifier')) maxDex = Math.max(maxDex, numberOf(m) ?? 0);
  for (const [item, extra] of r.armorBonus) {
    const ac = int(item.definition.armorClass, 0) + extra;
    const type = armorType(item.definition);
    if (!Number.isSafeInteger(ac)) continue;
    if (type === 4) shield = Math.max(shield, ac);
    else if (type === 3 || dex != null)
      base = Math.max(base ?? 0, ac + (type === 3 ? 0 : type === 2 ? Math.min(dex, maxDex) : dex));
  }
  if (!r.worn.length && dex != null) {
    const dexAC = r.find('ignore', 'unarmored-dex-ac-bonus').length ? 0 : dex;
    base = 10 + dexAC;
    for (const m of r.find('set', 'unarmored-armor-class')) {
      if (r.shield && m.statId === 5) continue;
      base = Math.max(base, 10 + dexAC + (numberOf(m) || 0) + (r.ability(m.statId) || 0));
    }
    for (const m of r.find('set', 'minimum-base-armor')) base = Math.max(base, numberOf(m) || 0);
  }
  return int(base + shield + r.bonus('armor-class', r.worn.length ? 'armored-armor-class' : 'unarmored-armor-class')
    + (r.custom(2) ?? 0) + (r.custom(3) ?? 0), 0);
}

function speeds(data, r) {
  const parts = [];
  const speeds = data.race?.weightSpeeds;
  const general = r.bonus('speed') + (r.worn.length || r.shield ? 0 : r.bonus('unarmored-movement'));
  for (const [i, type] of ['walk', 'burrow', 'climb', 'fly', 'swim'].entries()) {
    const key = ['walking', 'burrowing', 'climbing', 'flying', 'swimming'][i];
    let base = int(speeds?.normal?.[type], 0);
    for (const m of r.find('set', 'innate-speed-' + key)) base = Math.max(base ?? 0, numberOf(m) ?? 0);
    const override = rows(data.customSpeeds).find(v => v.movementId === i + 1)?.distance ?? speeds?.override?.[type];
    const feet = int(override, 0) ?? (base ? int(base + general + r.bonus('speed-' + key), 0) : undefined);
    if (feet || (feet === 0 && !i)) parts.push((i ? type + ' ' : '') + feet + ' ft.');
  }
  return parts.join(', ');
}

function health(data, r, classes) {
  let maxHp = int(data.overrideHitPoints, 1, 99999);
  const base = int(data.baseHitPoints, 1, 99999);
  if (!maxHp && base && r.level && r.ability(3) != null) {
    const levels = new Map();
    for (const c of classes) for (const f of rows(c.classFeatures))
      if (f.definition?.id != null) levels.set(f.definition.id, int(c.level));
    const extra = sum(r.find('bonus', 'hit-points-per-level'), m => (numberOf(m) ?? 0) * (levels.get(m.componentId) ?? r.level));
    maxHp = int(base + r.ability(3) * r.level + extra + r.bonus('hit-points') + (int(data.bonusHitPoints, -99999, 99999) ?? 0), 1, 99999);
  }
  const removed = int(data.removedHitPoints, 0, 9999999);
  const condition = rows(data.conditions).find(c => c.id === 4);
  const vitals = compact({
    hp: maxHp && removed != null ? Math.max(0, maxHp - removed) : undefined,
    temporary: int(data.temporaryHitPoints, 0, 99999),
    success: int(data.deathSaves?.successCount, 0, 3), failure: int(data.deathSaves?.failCount, 0, 3),
    exhaustion: condition ? int(condition.level, 0, 6) : Array.isArray(data.conditions) ? 0 : undefined,
  });
  return { maxHp, vitals };
}

function damageRoll(dice, adjustment, fixed) {
  const count = int(dice?.diceCount, 1, 100), sides = int(dice?.diceValue ?? dice?.diceType, 2, 10000);
  const base = clean(dice?.diceString) || (count && sides ? count + 'd' + sides : String(int(fixed ?? dice?.fixedValue, 0, 99999) ?? ''));
  const formula = attackDamage(base);
  if (!formula || !Number.isSafeInteger(adjustment)) return '';
  const parsed = parseDice(formula);
  const total = parsed.mod + adjustment;
  return attackDamage(parsed.count ? parsed.count + 'd' + parsed.sides + (total ? signed(total) : '') : String(Math.max(0, total)));
}

function distance(normal, long) {
  const feet = int(normal, 1, 9999), far = int(long, 1, 9999);
  return feet ? feet + (far > feet ? '/' + far : '') + ' ft.' : '';
}

function weapon(item, r) {
  const def = item.definition;
  if (!def || item.displayAsAttack === false || (!item.equipped && !item.displayAsAttack) ||
      (def.filterType !== 'Weapon' && !def.attackType && !item.displayAsAttack) || def.categoryId === 0) return;
  const properties = rows(def.properties).map(p => clean(p.name)).filter(Boolean);
  const has = key => properties.some(name => slug(name) === key);
  const ranged = def.attackType === 2 || (!def.attackType && !has('thrown') && int(def.range) > 10);
  const kind = ranged ? 'ranged-weapon' : 'melee-weapon';
  const category = ['', 'simple-weapons', 'martial-weapons', 'martial-firearms'][int(def.categoryId, 1, 3)];
  const type = slug(def.type);
  const trained = flag(item.isProficient) ?? flag(def.isProficient) ??
    !!r.rank(category, type, type && type + 's', slug(def.name), 'weapons');
  const stat = has('finesse') ? Math.max(r.ability(1), r.ability(2)) : r.ability(ranged ? 2 : 1);
  const magic = sum(grants(item).filter(m => m.type === 'bonus' && m.subType === 'magic' && !m.restriction), numberOf);
  const hit = stat + magic + (trained ? r.proficiency : 0) + r.bonus('weapon-attacks', kind + '-attacks');
  const adjust = stat + magic + r.bonus('weapon-damage', kind + '-damage');
  const range = distance(def.range, def.longRange);
  const reach = distance(has('reach') ? 10 : 5);
  return {
    name: nameOf(item), hit: int(hit) ?? null, dc: null, damage: damageRoll(def.damage, adjust, def.fixedDamage),
    range: ranged ? range : has('thrown') && range ? reach + ' / thrown ' + range : reach,
    notes: clean([clean(def.damageType), ...properties].filter(Boolean).join(' · '), 400),
  };
}

function actionAttack(action, r) {
  if (!action.displayAsAttack) return;
  const stat = r.ability(action.abilityModifierStatId ?? action.statId);
  const hit = int(action.fixedToHit) ?? (!action.saveStatId && stat != null
    ? int(stat + (action.isProficient ? r.proficiency : 0) + (int(action.toHitBonus) ?? 0)) : undefined);
  const dc = int(action.fixedSaveDc, 1) ?? (action.saveStatId ? int(8 + stat + r.proficiency, 1) : undefined);
  const range = action.range;
  return {
    name: nameOf(action), hit: hit ?? null, dc: dc ?? null,
    range: distance(range?.range ?? range, range?.longRange ?? range?.long ?? action.longRange),
    notes: saves[int(action.saveStatId, 1, 6) - 1] || '',
    damage: damageRoll(action.dice || action, (int(action.damageBonus) ?? 0) +
      (dc || action.isOffhand ? 0 : stat ?? 0), action.fixedValue),
  };
}

function spellSlots(data, classes) {
  const slots = {};
  const ordinary = [];
  let pact;
  for (const c of classes) {
    const rules = c.subclassDefinition?.spellRules || c.definition?.spellRules;
    const table = rules?.levelSpellSlots;
    const level = int(c.level, 1, 20);
    const levels = table?.[level];
    if (!Array.isArray(levels) || !levels.some(n => int(n, 1))) continue;
    if (slug(nameOf(c)) === 'warlock') {
      pact = levels;
      continue;
    }
    const divisor = int(rules.multiClassSpellSlotDivisor, 1, 3);
    // Half casters with spellcasting from level one round up. Legacy
    // Paladins and Rangers have no first-level slots and round down.
    const round = divisor === 2 && int(table[1]?.[0], 1) ? Math.ceil : Math.floor;
    ordinary.push({ table, levels, divisor, effective: round(level / divisor) });
  }
  // The "available" field can be zero even for active levels. Use the
  // character's own full caster table when combining multiple spellcasters.
  const effective = sum(ordinary, c => c.effective);
  const standard = ordinary.length === 1 ? ordinary[0].levels :
    ordinary.find(c => c.divisor === 1)?.table[int(effective, 1, 20)];
  for (const [pool, levels] of [[data.spellSlots, standard], [data.pactMagic, pact]]) {
    const records = rows(pool);
    for (let level = 1; level <= 9; level++) {
      const current = records.find(s => s.level === level);
      const cap = int(levels?.[level - 1], 1);
      const max = int(current?.max, 1) ?? cap ?? int(current?.available, 1);
      const used = int(current?.used, 0, max);
      if (!max && !used) continue;
      const before = slots[level];
      slots[level] = compact({
        max: before ? int(before.max + max, 1) : max,
        used: before ? int(before.used + used, 0) : used,
      });
    }
  }
  return slots;
}

function spellcasting(data, classes, r, attack) {
  const castId = c => int(c.subclassDefinition?.spellCastingAbilityId ?? c.definition?.spellCastingAbilityId, 1, 6);
  const caster = classes.filter(castId).sort((a, b) => int(b.level) - int(a.level))[0];
  const primary = caster && castId(caster);
  const spellAttack = id => int(r.ability(id) + r.proficiency + r.bonus('spell-attacks'));
  const spellDc = id => int(8 + r.ability(id) + r.proficiency + r.bonus('spell-save-dc'), 0);
  const book = new Map();
  function add(spell, id, prepared) {
    const def = spell.definition ?? spell;
    const name = nameOf(spell), level = int(def.level, 0, 9);
    if (!name || book.size >= 200) return;
    const key = name.toLowerCase() + '/' + level;
    const prev = book.get(key);
    const ready = (prev?.prepared || spell.alwaysPrepared === true || prepared || level === 0)
      ? true : flag(spell.prepared) ?? prev?.prepared;
    const range = distance(spell.range?.rangeValue ?? def.range?.rangeValue);
    const notes = [clean(def.school), def.concentration && 'Concentration', def.ritual && 'Ritual', range].filter(Boolean).join(' · ');
    book.set(key, compact({ name, level, prepared: ready, notes }));
    if (prev || spell.displayAsAttack === false || (!spell.displayAsAttack && !def.requiresAttackRoll && !def.requiresSavingThrow)) return;
    const stat = int(spell.spellCastingAbilityId, 1, 6) ?? id;
    const damage = rows(def.modifiers).filter(m => m.type === 'damage');
    const first = damage.length === 1 ? damage[0] : undefined;
    attack({
      name, hit: def.requiresAttackRoll ? spellAttack(stat) ?? null : null, range,
      dc: def.requiresSavingThrow ? int(spell.overrideSaveDc, 1) ?? int(spellDc(stat), 1) ?? null : null,
      damage: first && (level || !def.scaleType) ? damageRoll(first.die || first.dice, first.usePrimaryStat ? r.ability(stat) : 0, first.value) : '',
      notes: [saves[int(def.saveDcAbilityId, 1, 6) - 1], clean(first?.friendlySubtypeName)].filter(Boolean).join(' · '),
    });
  }
  for (const group of rows(data.classSpells)) {
    const source = classes.find(c => c.id === group.characterClassId);
    const id = source ? castId(source) : primary;
    for (const key of ['spells', 'alwaysKnownSpells', 'alwaysPreparedSpells', 'cantrips'])
      for (const spell of rows(group[key])) add(spell, id, key === 'alwaysPreparedSpells');
  }
  for (const spell of grouped(data.spells)) add(spell, primary);
  return compact({
    spellAbility: saves[primary - 1], spellAttack: spellAttack(primary), spellDc: spellDc(primary),
    slots: spellSlots(data, classes), spellbook: [...book.values()],
  });
}

function limitedUse(limit, r) {
  if (!limit) return {};
  let max = int(limit.maxUses, 0);
  if (limit.statModifierUsesId) {
    const n = r.ability(limit.statModifierUsesId);
    max = limit.operator === 2 ? max * n : (max ?? 0) + n;
  }
  if (limit.useProficiencyBonus)
    max = limit.proficiencyBonusOperator === 2 ? max * r.proficiency : (max ?? 0) + r.proficiency;
  max = int(max, 0);
  return compact({ max, uses: int(limit.numberUsed, 0, max) });
}

function features(data, classes, actions, r) {
  const found = new Map();
  function add(row, level) {
    const def = row?.definition ?? row;
    const name = nameOf(row);
    if (!name || found.size >= 100 || def.hideInSheet || def.displayConfiguration?.hideInSheet ||
        (int(def.requiredLevel, 1, 20) > level)) return;
    const key = name.toLowerCase();
    const counters = limitedUse(row.limitedUse, r);
    if (!found.has(key) || Object.keys(counters).length) found.set(key, { name, ...counters });
  }
  for (const action of actions) add(action, r.level);
  for (const feat of rows(data.feats)) add(feat, r.level);
  for (const c of classes) {
    add(c.subclassDefinition, int(c.level));
    for (const f of rows(c.classFeatures)) add(f, int(c.level));
  }
  for (const f of rows(data.race?.racialTraits)) add(f, r.level);
  return [...found.values()];
}

function inventoryRow(item, r) {
  const { uses, max } = limitedUse(item.limitedUse, r);
  const charges = max ? (uses == null ? max + ' charges' : (max - uses) + '/' + max + ' charges') : '';
  return compact({
    name: nameOf(item), quantity: int(item.quantity, 0, 999999), equipped: flag(item.equipped),
    attuned: flag(item.isAttuned), notes: charges,
  });
}

function training(data, r) {
  const labels = m => clean(m.friendlySubtypeName || m.friendlySubTypeName) || clean(m.subType).replaceAll('-', ' ');
  const tools = [], defenses = [], languages = [], senses = [];
  for (const m of r.modifiers) {
    const label = labels(m);
    if (!label) continue;
    if (m.type === 'language') languages.push(label);
    if (['resistance', 'immunity', 'vulnerability'].includes(m.type)) defenses.push(label + ' ' + m.type);
    if (m.type === 'proficiency' && !skillIds.includes(m.subType.replaceAll('-', ' ')) &&
        !m.subType.endsWith('saving-throws') && m.subType !== 'initiative') tools.push(label);
  }
  for (const [i, name] of ['Blindsight', 'Darkvision', 'Tremorsense', 'Truesight'].entries()) {
    let base = 0;
    for (const m of r.find('set', slug(name))) base = Math.max(base, numberOf(m) ?? 0);
    const custom = rows(data.customSenses).find(m => m.senseId === i + 1);
    const range = int(custom?.distance, 0) ?? int(base + r.bonus(slug(name)), 0);
    if (range) senses.push(name + ' ' + range + ' ft.');
  }
  return compact({ senses: listText(senses), languages: listText(languages),
    defenses: listText(defenses), proficiencies: listText(tools) });
}

function hitDice(classes) {
  return classes.map(c => {
    const count = int(c.level, 1, 20), die = int(c.definition?.hitDice, 2, 100);
    const spent = int(c.hitDiceUsed, 0, count);
    return count && die ? (spent == null ? '' : (count - spent) + '/') + count + ' d' + die : '';
  }).filter(Boolean).join(', ').slice(0, 250);
}

export function mapBeyondCharacter(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const classes = rows(data.classes).slice(0, 20), gear = rows(data.inventory);
  const r = mechanics(data, gear, classes);
  const skills = checks(r, false);
  const trained = rank => rank ? Math.floor(r.proficiency * rank) : 0;
  const perception = skills.perception;
  const perceptionBonus = perception?.override ?? (r.ability(5) + trained(perception?.rank) + (perception?.bonus || 0));
  const passive = int(10 + perceptionBonus + r.bonus('passive-perception'), 0);
  const initKeys = ['initiative', 'ability-checks', 'dexterity-ability-checks'];
  const initiativeBonus = int(r.ability(2) + trained(r.rank(...initKeys)) + r.bonus(...initKeys));
  const classLevel = classes.filter(nameOf).map(c => [nameOf(c), int(c.level, 1, 20)].filter(Boolean).join(' ')).join(' / ');
  const sheet = compact({
    name: clean(data.name, 250), classLevel: clean(classLevel, 250),
    species: clean(data.race?.fullName || data.race?.baseRaceName || data.race?.name, 250),
    scores: r.scores.some(n => n != null) ? r.scores : undefined,
    proficiency: r.proficiency, passive, initiativeBonus, ac: armorClass(r),
    speed: speeds(data, r), ...health(data, r, classes),
  });
  const attacks = [];
  const attack = row => {
    if (row && attacks.length < attackLimit && !attackError([row])) attacks.push(row);
  };
  const actions = [...grouped(data.actions), ...rows(data.customActions)];
  for (const item of gear) {
    if (attacks.length === attackLimit) break;
    attack(weapon(item, r));
  }
  for (const action of actions) attack(actionAttack(action, r));
  const details = compact({
    background: clean(data.background?.hasCustomBackground ? data.background.customBackground?.name : data.background?.definition?.name),
    size: clean(data.race?.size), xp: int(data.currentXp, 0, 999999999), inspiration: flag(data.inspiration),
    hitDice: hitDice(classes), skills, saves: checks(r, true),
    coins: compact(Object.fromEntries(['cp', 'sp', 'ep', 'gp', 'pp'].map(k => [k, int(data.currencies?.[k], 0, 999999999)]))),
    ...training(data, r), ...spellcasting(data, classes, r, attack),
  });
  // An absent source is unknown. A known empty list lets sync remove entries
  // the player removed on Beyond, without erasing independently added rows.
  if (Array.isArray(data.inventory) || Array.isArray(data.customItems))
    details.inventory = [...gear, ...rows(data.customItems)].filter(nameOf).slice(0, 150).map(item => inventoryRow(item, r));
  const featuresList = features(data, classes, actions, r);
  if (featuresList.length || Array.isArray(data.feats) || Array.isArray(data.actions?.class))
    details.features = featuresList;
  if (!details.spellbook && (Array.isArray(data.classSpells) || Array.isArray(data.spells?.class))) details.spellbook = [];
  if (attacks.length || Array.isArray(data.inventory) || Array.isArray(data.customActions)) sheet.attacks = attacks;
  // Escaped names can take twice their plain length in JSON. Give the
  // structured rows priority over generated labels on unusually large sheets.
  if (JSON.stringify(details).length > 160000) {
    for (const row of [...(details.spellbook || []), ...(details.inventory || [])]) delete row.notes;
  }
  if (Object.keys(details).length) sheet.details = details;
  return sheet;
}
