// Only project named game fields. A character response can also include account,
// campaign, portrait URLs, HTML and arbitrary homebrew content.
import { bagsAndCurrency, characterProfile, description, explanation, itemInfo, spellInfo } from './beyond-profile.mjs';
import { backgroundLimits, detailLimit, normalText, rowLimits } from '../public/sheet-profile.mjs';
import { createHash } from 'node:crypto';
import { validOrigins } from '../public/creator/schema.mjs';
import { asAttack } from '../public/sheet-links.mjs';
import { parseDice, signed } from '../public/dice-model.mjs';
import { attackDamage, attackError, attackLimit } from '../public/sheet-attacks.mjs';
import {equipmentMatch} from '../public/creator/gear-match.mjs';
import {catalogItem,catalogMeta} from '../public/creator/armory.mjs';
import {gearBenefits,equipmentChecks} from '../public/creator/gear-effects.mjs';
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

// Keep conditional checks separate from numeric bonuses. In particular, a
// Goliath's grapple escape is only one possible use of Acrobatics or Athletics.
function checkSources(data,items,inventory) {
  const result=[], seen=new Set();
  function add(mod,source,item={}) {
    const mode=mod.type, key=slug(mod.subType);
    if (!source || !['advantage','disadvantage'].includes(mode) || !key || result.length>=120) return;
    const condition=clean(mod.restriction,250);
    // Don't turn an unparseable restriction into a permanent roll modifier.
    if (mod.restriction && !condition) return;
    const keys=[];
    if (key==='saving-throws') keys.push(...saves);
    for (const ability of saves)
      if (key===ability+'-saving-throws'||key===ability+'-saving-throw') keys.push(ability);
    for (const [i,name] of skillIds.entries())
      if (key===slug(name) || key==='ability-checks' || key===saves[skillStats[i]-1]+'-ability-checks') keys.push(name);
    if (['initiative','dexterity-ability-checks','ability-checks'].includes(key)) keys.push('initiative');
    for (const name of keys) {
      const row=compact({name,mode,source,condition,...item});
      const id=JSON.stringify(row);
      if (!seen.has(id) && result.length<120) result.push(row);
      seen.add(id);
    }
  }
  for (const group of sources.filter(k=>k!=='item')) {
    const origin=group==='race' ? clean(data.race?.fullName||data.race?.baseRaceName) : '';
    for (const m of rows(data.modifiers?.[group]))
      add(m,(group==='race' && m.componentId!=null && nameOf(rows(data.race?.racialTraits).find(f=>f.definition?.id===m.componentId)))||origin||({class:'Class feature',feat:'Feat',race:'Species trait',background:'Background'})[group]);
  }
  for (const [i,item] of items.entries()) {
    const row=inventory[i], def=item.definition;
    if (!row?.meta?.ref || !def) continue;
    const link={item:row.meta.ref,attune:def.canAttune===true||undefined};
    for (const m of rows(def.grantedModifiers)) add(m,row.name,link);
    if (int(def.stealthCheck)===2) add({type:'disadvantage',subType:'stealth'},row.name,link);
  }
  return result;
}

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
  const condition = rows(data.conditions).find(c => c.id === 4 || c.name==='Exhaustion');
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

// Inventory overrides use the character's instance ID, not the underlying
// weapon definition. Two copies of the same sword can have different names.
function itemEdits(data) {
  const values = new Map();
  for (const change of rows(data.characterValues)) {
    if (![8,9,19,22].includes(change.typeId) || !change.valueId) continue;
    const key = String(change.valueId);
    if (!values.has(key)) values.set(key,[]);
    values.get(key).push(change);
  }
  return item => {
    const matches=(values.get(String(item.id))||[]).filter(v=>v.valueTypeId==null ||
      String(v.valueTypeId)===String(item.entityTypeId));
    const read=(key,n)=>clean(matches.find(v=>v.typeId===key)?.value,n);
    const number=key=>matches.find(v=>v.typeId===key&&Number.isFinite(v.value)&&v.value>=0)?.value;
    return {name:read(8,120)||clean(item.customName)||nameOf(item), notes:normalText(matches.find(v=>v.typeId===9)?.value,940),
      cost:number(19),weight:number(22)};
  };
}

// A source ID only needs to be stable within a character. Keep the opaque
// reference out of visible labels, including when a player renames the item.
const identity=(kind,id)=>kind+'-'+createHash('sha256').update(String(id)).digest('hex').slice(0,20);
function actionTime(a) {
  const type=int(a.activation?.activationType ?? a.activationType,1,99);
  return type && ({1:'action',3:'bonus',4:'reaction'}[type]||'other');
}
const recovery=limit=>({1:'short',2:'long'}[int(limit?.resetType)]);
function weapon(item, r) {
  const def = item.definition;
  if (!def || (def.filterType !== 'Weapon' && !def.attackType && !item.displayAsAttack) || def.categoryId === 0) return;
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
  const categoryName = ['','Simple','Martial','Martial firearm'][int(def.categoryId,1,3)];
  const mastery = properties.some(p=>/^(cleave|graze|nick|push|sap|slow|topple|vex)$/i.test(p));
  return {
    traits:[categoryName,...properties].filter(Boolean).join(', '),
    meta:compact({kind:'weapon',mode:ranged?'ranged':'melee',activation:'action',mastery:mastery||undefined,
      damageType:clean(def.damageType,60), hit:int(hit),ability:has('finesse')&&r.ability(2)>r.ability(1)||ranged&&!has('finesse')?2:1,proficient:trained,
      range:ranged?range:has('thrown')&&range?reach+' / thrown '+range:reach,
      damage:damageRoll(def.damage,adjust,def.fixedDamage),autoEquip:item.displayAsAttack==null||undefined}),
  };
}

// The service can return actions for several subclasses including features
// the character never took. Respect the active class feature list and level.
function grantedFeature(c,d) {
  return !(d.requiredLevel>c.level || d.hideInSheet || d.displayConfiguration?.hideInSheet ||
    (d.classId!=null && c.definition?.id!=null &&
      ![c.definition.id,c.subclassDefinition?.id].some(id=>String(id)===String(d.classId))));
}
function grantedActions(data, classes) {
  const features = new Map(), activeIds = new Set(), options = new Set();
  for (const c of classes) {
    for (const f of rows(c.classFeatures)) {
      const d=f.definition||f;
      if (d.id==null) continue;
      const key=String(d.id);
      features.set(key,d);
      if (!grantedFeature(c,d)) continue;
      activeIds.add(key);
    }
  }
  for (const option of rows(data.optionalClassFeatures)) {
    if (option.affectedClassFeatureId) activeIds.delete(String(option.affectedClassFeatureId));
    if (option.classFeatureId) activeIds.add(String(option.classFeatureId));
  }
  for (const row of rows(data.options?.class)) {
    if (!activeIds.has(String(row.componentId))) continue;
    if (row.definition?.id) options.add(String(row.definition.id));
  }
  const eligible = a => {
    if (!features.size || a.componentId==null) return true;
    const key=String(a.componentId);
    if (activeIds.has(key)||options.has(key)) return true;
    return !features.has(key) && a.componentTypeId!=null && Number(a.componentTypeId)!==12168134;
  };
  return sources.flatMap(group=>rows(data.actions?.[group]).filter(a=>group!=='class'||eligible(a)));
}

function actionMeta(action, r, custom) {
  const statId=int(action.abilityModifierStatId??action.statId,1,6), stat=r.ability(statId);
  const hit=int(action.fixedToHit)??(!action.saveStatId && stat!=null
    ? int(stat + (action.isProficient?r.proficiency:0) + (int(action.toHitBonus)??0)) : undefined);
  const dc=int(action.fixedSaveDc,1)??(action.saveStatId?int(8+stat+r.proficiency,1):undefined);
  const range=action.range;
  const units=distance(range?.range??range,range?.longRange??range?.long??action.longRange);
  const special=({1:'Self',2:'Touch',4:'Sight',5:'Unlimited'})[action.spellRangeType];
  const mode=({1:'melee',2:'ranged'})[action.rangeId??action.attackTypeRange];
  const kind=custom&&action.actionType===2?'spell':'action';
  const calculated=custom && hit!=null && int(action.fixedToHit)==null;
  // A non-damaging custom spell with a stat still gets its attack bonus.
  // Never synthesize a damage roll from just that bonus.
  const damage=damageRoll(action.dice||action,(int(action.damageBonus)??0)+
    (dc||action.isOffhand||action.isAbilityModifierDamage===false?0:stat??0),action.fixedValue);
  return compact({
    ref:identity(custom?'custom':'act',action.id??nameOf(action)),kind,mode,
    stat:calculated?statId:undefined,proficient:calculated&&action.isProficient?true:undefined,
    bonus:calculated?int(action.toHitBonus):undefined,
    save:saves[int(action.saveStatId,1,6)-1],
    activation:actionTime(action)||'other',customized:custom||undefined,range:units||special,
    recovery:recovery(action.limitedUse),hit,dc,damage,damageType:clean(action.damageType,60)||
      ({1:'Bludgeoning',2:'Piercing',3:'Slashing',4:'Necrotic',5:'Acid',6:'Cold',7:'Fire',8:'Lightning',
        9:'Thunder',10:'Poison',11:'Psychic',12:'Radiant',13:'Force'})[action.damageTypeId],
    description:custom&&int(action.actionType,1,3)?description(action.description||action.snippet):explanation(action,'feature'),
  });
}

function unarmed(r) {
  const ability=r.ability(1);
  if (ability==null || !r.proficiency) return;
  const hit=int(ability+r.proficiency+r.bonus('unarmed-attacks'));
  const damage=Math.max(1,1+ability+r.bonus('unarmed-damage'));
  return {name:'Unarmed Strike',hit:hit??null,dc:null,range:'5 ft.',notes:'',damage:String(damage),
    meta:{ref:'unarmed',kind:'unarmed',mode:'melee',activation:'action',damageType:'Bludgeoning',ability:1,proficient:true}};
}

function spellSlots(data, classes) {
  const slots = {};
  const ordinary = [];
  let pactPool;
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
  for (const [pool, levels,isPact] of [[data.spellSlots,standard,false],[data.pactMagic,pact,true]]) {
    const records = rows(pool);
    for (let level = 1; level <= 9; level++) {
      const current = records.find(s => s.level === level);
      const cap = int(levels?.[level - 1], 1);
      const max = int(current?.max, 1) ?? cap ?? int(current?.available, 1);
      const used = int(current?.used, 0, max);
      if (!max && !used) continue;
      if (isPact && level<=5 && max && max<=99)
        pactPool={level,max,used:used??0};
      const before = slots[level];
      slots[level] = compact({
        max: before ? int(before.max + max, 1) : max,
        used: before ? int(before.used + used, 0) : used,
      });
    }
  }
  return {slots,pact:pactPool};
}

function selectedSpell(spell,c) {
  // For a known-spell list, the service sends prepared=false even for
  // selected spells. A wizard's book, by contrast, includes unprepared rows.
  const table=c?.definition?.spellRules?.levelSpellKnownMaxes;
  return !!(spell.countsAsKnownSpell && int(table?.[c?.level],1) && slug(nameOf(c))!=='wizard');
}
function spellcasting(data, classes, r, attack, customSpells) {
  const castId = c => int(c.subclassDefinition?.spellCastingAbilityId ?? c.definition?.spellCastingAbilityId, 1, 6);
  const caster = classes.filter(castId).sort((a, b) => int(b.level) - int(a.level))[0];
  const primary = caster && castId(caster);
  const spellAttack = id => int(r.ability(id) + r.proficiency + r.bonus('spell-attacks'));
  const spellDc = id => int(8 + r.ability(id) + r.proficiency + r.bonus('spell-save-dc'), 0);
  const book = new Map(), pinned=new Set(), excluded=new Set();
  function add(spell, id, prepared, origin) {
    const def = spell.definition ?? spell;
    const name = nameOf(spell), level = int(def.level, 0, 9);
    if (!name || book.size >= rowLimits.spellbook-customSpells.length) return;
    const key = name.toLowerCase() + '/' + level;
    const prev = book.get(key);
    const ready = (prev?.prepared || spell.alwaysPrepared === true || prepared || level === 0)
      ? true : flag(spell.prepared) ?? prev?.prepared;
    const special=clean(def.range?.origin,40);
    const range = distance(spell.range?.rangeValue ?? def.range?.rangeValue) || (special!=='Ranged' ? special : '');
    const notes = [clean(def.school), def.concentration && 'Concentration', def.ritual && 'Ritual', range].filter(Boolean).join(' · ');
    const stat = int(spell.spellCastingAbilityId, 1, 6) ?? id;
    const damage = rows(def.modifiers).filter(m => m.type === 'damage');
    const healing=rows(def.modifiers).find(m=>m.type==='bonus'&&['hit-points','temporary-hit-points'].includes(m.subType));
    const first = damage.length === 1 ? damage[0] : !damage.length?healing:undefined;
    const meta=compact({
      ...spellInfo(def,spell,origin),ability:stat,ref:identity('spell',def.id??key),kind:'spell',activation:actionTime(def)||actionTime(spell),
      mode:def.requiresAttackRoll ? (def.attackType===1?'melee':'ranged') : undefined,range,
      hit:def.requiresAttackRoll ? spellAttack(stat) : undefined,
      dc:def.requiresSavingThrow ? int(spell.overrideSaveDc,1)??int(spellDc(stat),1) : undefined,
      damage:first && (level || !def.scaleType) ? damageRoll(first.die||first.dice,first.usePrimaryStat?r.ability(stat):0,first.value) : '',
      damageType:first&&first===healing?'Healing':clean(first?.friendlySubtypeName,60),
      school:clean(def.school,60), concentration:flag(def.concentration)||undefined,ritual:flag(def.ritual)||undefined,
      components:Array.isArray(def.components)?def.components.map(n=>['','V','S','M'][n]).filter(Boolean).slice(0,3).join(', '):'',
      duration:clean([int(def.duration?.durationInterval,1),clean(def.duration?.durationUnit||def.duration?.durationType)].filter(Boolean).join(' '),100),
    });
    const save=saves[int(def.saveDcAbilityId,1,6)-1];
    if (save && meta.dc) meta.save=save;
    book.set(key, compact({ name, level, prepared:ready, notes, meta:{...prev?.meta,...meta} }));
    // A saving throw or damage die alone does not make a spell an attack.
    // Keep its DC and damage available in Spells instead.
    if (spell.displayAsAttack===false) excluded.add(key);
    else if (spell.displayAsAttack===true || (def.requiresAttackRoll===true && ready!==false)) pinned.add(key);
  }
  for (const group of rows(data.classSpells)) {
    const source = classes.find(c => c.id === group.characterClassId);
    const id = source ? castId(source) : primary;
    for (const key of ['spells','alwaysKnownSpells','alwaysPreparedSpells','cantrips'])
      for (const spell of rows(group[key])) add(key==='alwaysPreparedSpells'?{...spell,alwaysPrepared:true}:spell,
        id,selectedSpell(spell,source),nameOf(source));
  }
  for (const group of sources) for (const spell of rows(data.spells?.[group]))
    add(spell,primary,false,group==='race'?clean(data.race?.fullName):group==='class'?nameOf(caster):({item:'Item',feat:'Feat',background:'Background'})[group]);
  for (const key of pinned) if (!excluded.has(key)) attack(asAttack(book.get(key)));
  return compact({
    spellAbility:saves[primary-1],spellAttack:spellAttack(primary),spellDc:spellDc(primary),
    ...spellSlots(data,classes),spellbook:[...book.values(),...customSpells],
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

// Beyond also sends hidden selectors for campaign rewards that the character
// has never taken. Keep a selector if any choice or granted effect is present.
function selectedFeats(data) {
  const pending=new Set(), selected=new Set();
  for (const choice of rows(data.choices?.feat)) {
    if (choice.componentId==null) continue;
    const empty=choice.optionValue==null||choice.optionValue==='';
    (empty?pending:selected).add(String(choice.componentId));
  }
  for (const group of [data.options,data.modifiers,data.actions,data.spells])
    for (const row of rows(group?.feat)) if (row.componentId!=null) selected.add(String(row.componentId));
  return rows(data.feats).filter(feat=>{
    const def=feat.definition||feat;
    const id=String(def.id??feat.definitionId);
    return !pending.has(id)||selected.has(id)||def.isHomebrew||
      !rows(def.categories).some(category=>category.tagName==='__DISGUISE_FEAT');
  });
}

function features(data, classes, actions, r) {
  const found = new Map();
  function add(row, level, source) {
    const def = row?.definition ?? row;
    const name = nameOf(row);
    if (!name || found.size >= rowLimits.features || def.hideInSheet || def.displayConfiguration?.hideInSheet ||
        (int(def.requiredLevel, 1, 20) > level)) return;
    const key = name.toLowerCase();
    const counters = limitedUse(row.limitedUse, r);
    // A second copy on a feat or racial trait may supply a counter, but it
    // must not replace the linked action, damage or activation time.
    const prior=found.get(key);
    const help=explanation(def,'feature',source);
    const earlier=def.isLegacy===true||source==='Feat'&&def.isLegacy==null&&!def.isHomebrew&&Number(def.sources?.[0]?.sourceId)===2;
    const meta=compact({source:clean(source),description:help,legacy:earlier||undefined,...prior?.meta});
    found.set(key,compact({name,...counters,...prior,meta}));
  }
  for (const a of actions) {
    if (found.size >= rowLimits.features) break;
    const key=a.name.toLowerCase();
    if (found.has(key) && (a.meta.customized||found.get(key).meta.customized) && found.get(key).meta.ref!==a.meta.ref)
      found.set(key+' '+a.meta.ref,a);
    else found.set(key,a);
  }
  for (const feat of rows(data.feats)) add(feat, r.level,'Feat');
  const replaced=new Set(rows(data.optionalClassFeatures).map(f=>String(f.affectedClassFeatureId)).filter(k=>/^\d+$/.test(k)));
  for (const c of classes) {
    add(c.subclassDefinition, int(c.level),nameOf(c));
    for (const f of rows(c.classFeatures)) {
      const def=f.definition||f;
      if (grantedFeature(c,def)&& !replaced.has(String(def.id))) add(f,int(c.level),nameOf(c));
    }
  }
  for (const f of rows(data.race?.racialTraits)) add(f, r.level,data.race?.fullName||'Species');
  for (const row of found.values()) {
    if (row.max && row.meta?.recovery==='long' &&
        /^(channel divinity|rage|second wind|wild shape)$/i.test(row.name) &&
        classes.some(c=>int(c.definition?.sources?.[0]?.sourceId,145,99999))) row.meta.shortRecover=1;
  }
  return [...found.values()];
}

// Match the underlying definition, never a nickname or a homebrew lookalike.
// Prefer the source edition when both versions exist. A character's own
// rolls, notes, prices and current uses take precedence over stock defaults.
function matchEquipment(item,base){
  const def=item.definition;
  if(!def||def.isHomebrew||item.isHomebrew||!base)return;
  const legacy=def.isLegacy??[2,3,7].includes(Number(def.sources?.[0]?.sourceId));
  const match=equipmentMatch(base,legacy?14:24);
  const c=catalogItem(match?.id);
  if(!c||c.service||def.magic===false&&c.magic||def.magic===true&&!c.magic)return;
  const meta=catalogMeta(c);
  meta.managed=false;
  if(c.chargeMax)meta.chargesUsed=int(item.chargesUsed,0,c.chargeMax)||0;
  return meta;
}

function inventoryRow(item,r,edit,index,attack) {
  const { uses, max }=limitedUse(item.limitedUse??item.definition?.limitedUse,r);
  const base=nameOf(item), weaponRow=weapon(item,r), customized=edit.name!==base||!!edit.notes;
  const catalog=matchEquipment(item,base);
  const meta=compact({ref:identity('gear',item.id??index+'-'+base),kind:'item',...catalog,...itemInfo(item,edit,{max,uses}),...weaponRow?.meta,
    base:customized&&edit.name!==base?base:catalog?.base,customized:customized||!item.definition||undefined});
  const row=compact({name:edit.name,quantity:int(item.quantity,0,999999),equipped:flag(item.equipped),
    attuned:flag(item.isAttuned),notes:normalText([weaponRow?.traits,edit.notes,!item.definition&&normalText(item.notes,1000)].filter(Boolean).join(' · '),1000),meta});
  if (weaponRow && (item.displayAsAttack===true || (item.displayAsAttack!==false && item.equipped))) attack(asAttack(row));
  return row;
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

function backgroundProfile(data) {
  const b=data.background,custom=b?.customBackground;
  const def=b?.definition||b;
  const base=clean(def?.name,250)||clean(b?.name,250)||clean(b,250)||clean(data.backgroundName,250);
  const customName=clean(custom?.name,250);
  const useCustom=b?.hasCustomBackground===true||(!base&&b?.hasCustomBackground!==false&&!!customName);
  const own=useCustom?custom:null;
  const given=own?.featuresBackground;
  const rules=given?.definition||given||(!useCustom||!customName?def:null);
  const name=useCustom?customName||base||clean(rules?.name,250)||'Custom background':base;
  if (!name||Object.hasOwn(Object.prototype,name)) return {};

  const grants=rows(data.modifiers?.background);
  const training=(key,select,fallback)=>{
    const labels=grants.filter(select).map(m=>clean(m.friendlySubtypeName||m.friendlySubTypeName)||
      clean(m.subType).replaceAll('-',' ').replace(/\b[a-z]/g,s=>s.toUpperCase()));
    return normalText(listText(labels),backgroundLimits[key])||description(fallback,backgroundLimits[key]);
  };
  const prof=m=>m.type==='proficiency'&&!!slug(m.subType);
  const skill=m=>skillIds.includes(slug(m.subType).replaceAll('-',' '));
  const book=rows(rules?.sources).find(s=>s.sourceType===1)||rows(rules?.sources)[0];
  const title=clean(book?.sourceName||book?.name)||({145:'PHB-2024',2:'PHB-2014'})[int(book?.sourceId,1,99999)];
  const page=int(book?.pageNumber,1,9999);
  const feature=clean(own?.featureName,250)||clean(rules?.featureName,250);
  const featList=rules?.featList;
  const selected=Array.isArray(featList?.featIds)&&rows(data.feats).find(f=>featList.featIds.includes(f.definition?.id??f.id));
  const feat=nameOf(selected)|| (rules?.featureIsFeat?feature:'')||clean(featList?.name,250);
  const abilities=Array.isArray(rules?.primaryAbilities)?[...new Set(rules.primaryAbilities.map(id=>saves[int(id,1,6)-1])
    .filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1)))].join(', '):'';
  const homebrew=useCustom||def?.isHomebrew===true;
  const summary=own?.description||(homebrew?rules?.description:int(rules?.id,1,Number.MAX_SAFE_INTEGER)?
    rules.shortDescription||rules.snippet||rules.description:'');
  const fields=compact({
    custom:homebrew||undefined,source:title&&[title,page&&'p. '+page].filter(Boolean).join(' · '),
    summary:description(summary,backgroundLimits.summary),abilities,
    feat,feature:!rules?.featureIsFeat&&feature!==feat?feature:'',
    benefit:description(own?.featureDescription||rules?.featureDescription,backgroundLimits.benefit),
    skills:training('skills',m=>prof(m)&&skill(m),rules?.skillProficienciesDescription),
    tools:training('tools',m=>prof(m)&&!skill(m)&&!slug(m.subType).endsWith('saving-throws')&&slug(m.subType)!=='initiative',
      rules?.toolProficienciesDescription),
    languages:training('languages',m=>m.type==='language',rules?.languagesDescription),
    equipment:description(rules?.equipmentDescription,backgroundLimits.equipment),
  });
  return {background:name,...(Object.keys(fields).length?{backgroundInfo:{name,...fields}}:{})};
}

// Beyond models the 2024 background increases as a feat. A later level-up
// feat can also raise a score and must not be attributed to the background.
function originIncreases(data) {
  const direct=rows(data.modifiers?.background),feats=rows(data.modifiers?.feat);
  const ids=new Set(rows(data.feats).filter(f=>/ Ability Score Improvements?$/i.test(nameOf(f)))
    .map(f=>f.definition?.id??f.definitionId??f.id).filter(id=>id!=null).map(String));
  const bonus=m=>m.type==='bonus'&&saves.some(s=>m.subType===s+'-score');
  const linked=feats.filter(m=>bonus(m)&&ids.has(String(m.componentId)));
  const grants=direct.some(bonus)?direct:linked.length?linked:feats;
  return saves.map(s=>Math.min(2,sum(grants.filter(m=>m.subType===s+'-score'&&m.type==='bonus'),m=>int(m.value??m.fixedValue,0,2))));
}

function earlierClass(c) {
  const d=c.definition;
  if (!['Artificer','Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard'].includes(nameOf(c))) return false;
  return d?.isLegacy===true||d?.isLegacy==null&&Number(d?.sources?.[0]?.sourceId)===2;
}
function originChoices(data,classes) {
  const hasBackground=!!data.background&&rows(data.modifiers?.background).length>0;
  if (!classes.length&&!hasBackground) return;
  const p=data.preferences||{};
  const settings=compact({
    advancement:['','milestone','xp'][int(p.progressionType,1,2)],
    display:['','score','modifier'][int(p.abilityScoreDisplayType,1,2)],
    weight:['','standard','variant','off'][int(p.encumbranceType,1,3)],
    showUnarmed:flag(p.showUnarmedStrike),scaling:flag(p.showScaledSpells),
    multiclass:flag(p.enforceMulticlassRules),featRules:flag(p.enforceFeatRules),
  });
  const includeSettings=Object.keys(settings).length>0;
  if (!data.choices&&!data.options&&!data.overrideStats&&!includeSettings&&!hasBackground&&!classes.some(earlierClass)) return;
  const scores=key=>saves.map((_,i)=>int(rows(data[key]).find(s=>s.id===i+1)?.value,1,99)??null);
  const skills=type=>[...new Set(rows(data.modifiers?.[type]).filter(m=>m.type==='proficiency')
    .map(m=>slug(m.subType).replaceAll('-',' ')).filter(s=>skillIds.includes(s)))];
  const choices={
    ...(includeSettings?{settings}:{}),
    base:scores('stats'),override:scores('overrideStats'),
    increases:originIncreases(data),
    skills:skills('class'),background:skills('background'),
    options:grouped(data.options).map(nameOf).filter(Boolean).slice(0,60),
    feats:rows(data.feats).map(nameOf).filter(Boolean).slice(0,60),
    classes:classes.filter(nameOf).map(c=>{
      const list=rows(data.classSpells).filter(g=>c.id!=null && g.characterClassId===c.id).flatMap(g=>rows(g.spells));
      const names=group=>[...new Set(group.map(nameOf).filter(Boolean))].slice(0,200);
      return {name:nameOf(c),subclass:nameOf(c.subclassDefinition),...(earlierClass(c)?{edition:2014}:{}),
        spells:names(list.filter(s=>s.prepared || selectedSpell(s,c) || s.definition?.level===0)),
        book:names(list)};
    }),
  };
  if (validOrigins(choices)) return choices;
}

export function mapBeyondCharacter(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  if (Array.isArray(data.feats)) data={...data,feats:selectedFeats(data)};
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
  const actions=grantedActions(data,classes);
  const edits=itemEdits(data);
  const items=[...gear,...rows(data.customItems)].filter(nameOf).slice(0,rowLimits.inventory);
  const inventory=items.map((item,i)=>inventoryRow(item,r,edits(item),i,attack));
  const custom=rows(data.customActions);
  if (Array.isArray(data.inventory) && data.actions && data.preferences?.showUnarmedStrike!==false &&
      ![...actions,...custom].some(a=>slug(nameOf(a))==='unarmed-strike')) attack(unarmed(r));
  const customSpells=[],actionRows=[];
  function addAction(a,isCustom) {
    const name=nameOf(a);
    if (!name || a.hideInSheet || a.displayConfiguration?.hideInSheet ||
        (isCustom && /^Custom Action \d+$/i.test(name) && !a.displayAsAttack && !a.description && !a.diceCount && !a.activationType)) return;
    const meta=actionMeta(a,r,isCustom);
    const notes=saves[int(a.saveStatId,1,6)-1]||'';
    const spell=meta.kind==='spell';
    if (spell?customSpells.length>=rowLimits.spellbook:actionRows.length>=rowLimits.features) return;
    const row=compact({name,notes,meta,...(spell?{level:int(a.spellLevel??a.level,0,9)}:limitedUse(a.limitedUse,r))});
    (spell?customSpells:actionRows).push(row);
    if (a.displayAsAttack===true&&(slug(name)!=='unarmed-strike'||data.preferences?.showUnarmedStrike!==false)) attack(asAttack(row));
  }
  for (const action of actions) addAction(action,false);
  for (const action of custom) addAction(action,true);
  const extra=r.find('set','extra-attacks').map(numberOf).filter(n=>n>0);
  const details = compact({
    ...backgroundProfile(data),
    ...characterProfile(data), xp: int(data.currentXp, 0, 999999999), inspiration: flag(data.inspiration),
    hitDice: hitDice(classes), origins:originChoices(data,classes), skills, saves: checks(r, true),
    attacksPerAction:extra.length?int(1+Math.max(...extra),1,99):undefined,
    ...bagsAndCurrency(data,items,inventory),
    ...training(data, r), ...spellcasting(data, classes, r, attack,customSpells),
  });
  // An absent source is unknown. A known empty list lets sync remove entries
  // the player removed on Beyond, without erasing independently added rows.
  if (Array.isArray(data.inventory) || Array.isArray(data.customItems)) details.inventory=inventory;
  if (Array.isArray(data.conditions)) details.conditions??=[];
  if (Array.isArray(data.creatures)) details.companions??=[];
  const effects=checkSources(data,items,inventory);
  for(const e of equipmentChecks(inventory)){
    if(effects.length<120&&!effects.some(s=>s.item===e.item&&s.name===e.name&&s.mode===e.mode))effects.push(e);
  }
  if(effects.length)details.rollSources=effects;
  // Save the underlying ability array only while an identified item changes
  // a score. A fixed 19 from an amulet must never become the base Constitution.
  if(r.scores.every(Number.isInteger)){
    const boosted=new Set(items.filter((item,i)=>{
      if(!inventory[i].meta.catalog||!active(item))return false;
      const bonus=gearBenefits([{...inventory[i],quantity:1,equipped:true}]);
      return bonus.floor.some(Boolean)||bonus.increase.some(Boolean);
    }));
    if(boosted.size){
      const base=mechanics(data,gear.filter(item=>!boosted.has(item)),classes).scores;
      if(base.every(Number.isInteger)&&base.some((v,i)=>v!==r.scores[i]))details.gearScores=base;
    }
  }
  const featuresList = features(data, classes, actionRows, r);
  if (featuresList.length || Array.isArray(data.feats) || Array.isArray(data.actions?.class))
    details.features = featuresList;
  if (!details.spellbook && (Array.isArray(data.classSpells) || Array.isArray(data.spells?.class))) details.spellbook = [];
  if (attacks.length || Array.isArray(data.inventory) || Array.isArray(data.customActions)) sheet.attacks = attacks;
  // Trim only exceptionally large optional text. Preserve dice, row links
  // and personal writing before spending space on generated descriptions.
  const allRows=['features','spellbook','inventory'].flatMap(key=>details[key]||[]);
  let excess=JSON.stringify(details).length-detailLimit;
  for (const field of ['description','tags','material','properties','attunement','notes']) {
    if (excess<=0) break;
    for (const row of allRows) {
      const obj=field==='notes'?row:row.meta;
      if (!obj?.[field]) continue;
      excess-=JSON.stringify(obj[field]).length+field.length+3;
      delete obj[field];
      if (excess<=0) break;
    }
  }
  if (Object.keys(details).length) sheet.details = details;
  return sheet;
}
