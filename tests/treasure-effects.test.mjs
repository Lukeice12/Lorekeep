import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogItem, catalogMeta, entryFor, gearRule } from '../public/creator/armory.mjs';
import { stock } from '../public/creator/armory-extras.mjs';
import { equipmentChecks, gearBenefits, gearScore } from '../public/creator/gear-effects.mjs';
import { dailyLimit, equipmentUses } from '../public/item-powers.mjs';
import { addClass, blankDraft, selectSpecies, suggest } from '../public/creator/draft.mjs';
import { projectBuild } from '../public/creator/project.mjs';
import { rollMode } from '../public/check-modes.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { takeEquipment, useEquipment } from '../lib/sheet-gear.mjs';
import { customize } from '../lib/sheet-custom.mjs';

function row(id, changes = {}) {
  const c = catalogItem(id);
  assert.ok(c, id);
  return { name: c.name, quantity: 1, equipped: true, attuned: c.attune, notes: '',
    meta: { ...catalogMeta(c), ref: 'gear-one' }, ...changes };
}
function sheetFor(id) {
  const sheet = { id: 'hero', type: 'character', maxHp: 30, resources: { hp: 9 }, details: { slots: { 1: { max: 2, used: 1 } } } };
  takeEquipment(sheet, { catalog: id, quantity: 1, buy: false });
  const item = sheet.details.inventory[0];
  const campaign = { entries: [sheet] };
  return { sheet, item, campaign, use: op => useEquipment(campaign, sheet, { row: 0, op }) };
}
const checks = id => equipmentChecks([row(id)]);
const option = (item, op) => equipmentUses(item).find(x => x.op === op);

test('daily items expose an edition-specific limit and recovery with no extra equipment entries', () => {
  let count = 0;
  for (const [id] of stock) {
    const limit = dailyLimit(id.slice(3), id.startsWith('14-'));
    if (!limit) continue;
    count++;
    const item = row(id);
    assert.equal(item.meta.chargeMax, limit, id);
    assert.ok(equipmentUses(item).some(x => x.cost === 1 && !x.disabled), id);
    item.meta.chargesUsed = limit;
    assert.ok(equipmentUses(item).every(x => !x.cost || x.disabled), id);
    assert.ok(option(item, 'renew')?.formula, id);
    assert.equal(detailError({inventory: [item]}) || '', '', id);
  }
  assert.ok(count >= 50);
  assert.equal(catalogItem('14-periapt-of-health').chargeMax, 0);
  assert.equal(catalogItem('24-robe-of-stars').chargeMax, 6);
  assert.equal(catalogItem('14-rust-bag-of-tricks').chargeMax, 3);
});

test('the revised periapt heals the active combatant once without consuming or unequipping the pendant', () => {
  const { sheet, item, campaign, use } = sheetFor('24-periapt-of-health');
  const fighter = { entryId: sheet.id, hp: 18, maxHp: 20, temporary: 3 };
  campaign.combat = { turn: 0, combatants: [fighter] };
  assert.throws(() => use('heal'), /attunement/);
  item.attuned = true;
  assert.throws(() => use('heal'));
  item.equipped = true;
  const initial = structuredClone(sheet.details.slots);
  assert.equal(use('heal').roll.formula, '2d4+2');
  assert.deepEqual([fighter.hp, sheet.resources.hp, fighter.temporary], [20, 20, 3]);
  assert.deepEqual([item.quantity, item.equipped, item.attuned, item.meta.chargesUsed], [1, true, true, 1]);
  assert.throws(() => use('heal'));
  use('renew');
  assert.throws(() => use('heal'), /full HP/);
  assert.equal(item.meta.chargesUsed, 0);
  assert.deepEqual(sheet.details.slots, initial);
});

test('the robe restores stars at dusk, and old catalog copies acquire their tracker on first spend', () => {
  const { item, use } = sheetFor('14-robe-of-stars');
  delete item.meta.chargeMax;
  delete item.meta.chargesUsed;
  item.equipped = true;
  assert.equal(gearBenefits([item]).saves, 0);
  assert.throws(() => use('power-0'));
  item.attuned = true;
  assert.equal(gearBenefits([item]).saves, 1);
  for (let i=0; i<6; i++) assert.equal(use('power-0').roll.formula, '1d4+1');
  assert.throws(() => use('power-0'));
  use('power-1');
  assert.equal(item.meta.chargesUsed, 6);
  assert.match(option(item, 'renew').label, /dusk/);
  const result = use('renew');
  assert.equal(result.roll.formula, '1d6');
  assert.equal(item.meta.chargesUsed, 6 - result.roll.total);
});

test('one-use lightning, three bag draws and a rolled necklace spend real charges and respect their limits', () => {
  const javelin = sheetFor('24-javelin-of-lightning');
  assert.equal(javelin.use('power-0').roll.formula, '4d6');
  assert.throws(() => javelin.use('power-0'));
  assert.equal(javelin.use('renew').roll.total, 1);
  const bag = sheetFor('14-gray-bag-of-tricks');
  for (let i=0; i<3; i++) assert.equal(bag.use('power-0').roll.formula, '1d8');
  assert.throws(() => bag.use('power-0'));
  assert.equal(bag.use('renew').roll.total, 3);
  const necklace = sheetFor('24-necklace-of-fireballs');
  assert.equal(necklace.use('initialize').roll.formula, '1d6+3');
  assert.throws(() => necklace.use('initialize'));
  const beads = necklace.item.meta.chargeMax;
  assert.equal(necklace.use('power-'+(beads-1)).roll.formula, Math.min(7+beads,12)+'d6');
  assert.throws(() => necklace.use('power-0'));
  assert.throws(() => necklace.use('renew'));
});

test('spell costs, conditional defenses and damage dice use the right rules year', () => {
  for (const year of [14,24]) {
    const legacy = year === 14;
    const item = key => row(year + '-' + key);
    assert.equal(option(item('wand-of-fear'), 'power-1').cost, legacy ? 2 : 3);
    assert.equal(option(item('wand-of-web'), 'power-0').note, legacy ? 'DC 15' : 'DC 13');
    assert.equal(!!option(item('staff-of-power'), 'power-9'), legacy);
    assert.equal(!!option(item('wand-of-binding'), 'power-2'), legacy);
    assert.equal(option(item('staff-of-charming'), 'power-3').cost, 1);
    assert.equal(option(item('ring-of-the-ram'), 'power-5').formula, '1d20+15');
    assert.equal(option(item('ring-of-shooting-stars'), 'power-4').cost, 3);
    assert.deepEqual(gearBenefits([item('ring-of-warmth')]).resist, legacy ? ['Cold'] : []);
    assert.equal(option(item('ring-of-warmth'), 'bonus')?.formula, legacy ? undefined : '2d8');
    assert.equal(checks(year+'-ioun-stone-awareness').length, legacy ? 0 : 2);
    assert.equal(checks(year+'-black-dragon-scale-mail').filter(x => x.condition?.includes('breath')).length, 6);
    assert.equal(checks(year+'-staff-of-the-magi').length, 6);
    assert.equal(checks(year+'-rod-of-alertness').length, 2);
    const boots = item('boots-of-elvenkind');
    assert.equal(rollMode({inventory:[boots],rollSources:equipmentChecks([boots])}, 'stealth').mode, legacy ? 'normal' : 'advantage');
    const mail = item('black-dragon-scale-mail');
    mail.attuned = false;
    const sources = equipmentChecks([mail]);
    assert.equal(sources.length, 1);
    assert.equal(rollMode({inventory:[mail],rollSources:sources}, 'stealth').mode, 'disadvantage');
    assert.equal(gearRule(catalogItem(year+'-rod-of-lordly-might')).enchantment, 3);
    assert.equal(option(item('arrow-of-slaying'), 'consume').formula, '6d10');
  }
  assert.doesNotMatch(catalogItem('14-ioun-stone-absorption').description, /Fortitude/);
  assert.match(catalogItem('14-ioun-stone-absorption').description, /20 levels/);
});

test('Giant’s Bane uses the correct prerequisites without stacking or stripping the legacy +1 enchantment', () => {
  const hammer = row('14-hammer-of-thunderbolts'), belt = row('14-belt-of-hill-giant-strength');
  const gloves = row('14-gauntlets-of-ogre-power');
  const strength = items => gearScore(gearBenefits(items), 14, 0);
  assert.equal(gearRule(catalogItem('14-hammer-of-thunderbolts'), false).enchantment, 1);
  assert.equal(strength([hammer,belt]), 21);
  assert.equal(strength([gloves,belt,hammer]), 25);
  const sheet = { details: { inventory: [hammer,belt] } };
  assert.ok(equipmentUses(hammer,sheet)[0].disabled);
  sheet.details.inventory.push(gloves);
  assert.equal(equipmentUses(hammer,sheet)[0].disabled, false);
  hammer.meta.canAttune=false;
  hammer.attuned=false;
  assert.ok(equipmentUses(hammer,sheet)[0].disabled);
  const revised = row('24-hammer-of-thunderbolts-maul');
  assert.equal(strength([revised,gloves]), 23);
  assert.equal(strength([revised,belt,gloves,revised]), 25);
  assert.equal(strength([revised,row('24-belt-of-giant-strength-storm')]), 30);
  gloves.attuned = false;
  assert.equal(strength([revised,gloves]), 14);
});

test('recalculation applies only the active passives and reverses them when the wearer puts equipment away', () => {
  const build = blankDraft();
  build.name='Myrtle';
  addClass(build,'Fighter',5);
  selectSpecies(build,'Human');
  suggest(build);
  build.items=['24-cloak-of-arachnida','24-robe-of-stars','14-hew'].map(id=>({
    ...entryFor(catalogItem(id)),equipped:true,attuned:!id.endsWith('hew'),
  }));
  const sheet = projectBuild(build);
  assert.match(sheet.speed,/Climb/);
  assert.match(sheet.details.defenses,/Poison resistance/);
  const [cloak,robe,axe] = sheet.details.inventory;
  const saves = sheet.details.saves.strength.bonus;
  assert.equal(option(axe,'bonus').formula,'13');
  assert.equal(option(axe,'versatile').formula,'15');
  for (const [index,item] of [cloak,robe].entries())
    customize(sheet,{action:'custom',list:'inventory',row:index,pin:false,value:{...item,equipped:false}});
  assert.doesNotMatch(sheet.speed,/Climb/);
  assert.doesNotMatch(sheet.details.defenses||'',/Poison resistance/);
  assert.equal(sheet.details.saves.strength.bonus||0,saves-1);
  assert.ok(!detailError(sheet.details));
});

test('the Lost Mine staves retain separate class-list notes, final-charge rolls and recovery times', () => {
  for(const id of ['14-staff-of-defense','14-spider-staff']){
    const { item,use }=sheetFor(id);
    assert.throws(()=>use('power-1'));
    item.attuned=true;
    assert.throws(()=>use('power-1'),/equipped/);
    item.equipped=true;
    assert.match(option(item,'power-1').note,/class spell list/);
    item.meta.chargesUsed=8;
    assert.match(use('power-1').message,/Final charge d20/);
    assert.throws(()=>use('power-0'));
    assert.equal(option(item,'renew').label,id.includes('spider')?'Recover at dusk':'Recover at dawn');
    assert.equal(use('renew').roll.formula,'1d6+4');
  }
});

test('enchanted ammunition marks a hit once and removes only the used piece', () => {
  for (const year of [14,24]) for (const bonus of [1,2,3]) {
    const {item,use}=sheetFor(year+'-ammunition-plus-'+bonus);
    item.quantity=2;
    const action=option(item,'consume');
    assert.equal(action.label,'Record a hit');
    assert.ok(action.note.startsWith('+'+bonus+' to attack and damage'));
    use('consume');
    assert.equal(item.quantity,1);
    use('consume');
    assert.throws(()=>use('consume'));
  }
});
