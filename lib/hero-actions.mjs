import {mutationAction} from '../public/mutagen-state.mjs';
import { check, InputError, isObject } from './state.mjs';
import { playerView } from './players.mjs';
import {beastPool} from '../public/form-health.mjs';
import { activeActor } from '../public/adventure.mjs';
import { recordBattle } from '../public/battle.mjs';
import { vitals } from '../public/beyond-sync.mjs';
import { applySheetAction, sheetExpected } from '../public/hero-actions.mjs';
import {payBlood,castArcana} from './sheet-hemocraft.mjs';
import {changeCompanion} from './sheet-companions.mjs';
import {followSheet} from './sheet-combat.mjs';
import { customize } from './sheet-custom.mjs';
import { takeEquipment, useEquipment, storeSpell } from './sheet-gear.mjs';
import {draftFrom} from '../public/creator/draft.mjs';
import {derive} from '../public/creator/mechanics.mjs';

import { detailError, modeKeys, checks } from '../public/sheet-details.mjs';
import {story,storyLimit} from '../public/sheet-profile.mjs';
import { modes } from '../public/check-modes.mjs';
import { slotValue, useDice, recoveryPlan } from '../public/rest-rules.mjs';

const fields = {
  mutagen:['row','op','value'],
  blood:['row','op'],arcana:['row'],
  cosmetics:['value'],companion:['row','op','value'],
  journal:['name','value'], wallet:['value'], damage: ['amount'], heal: ['amount'], setHp: ['value'], setTemp: ['value'],
  shortRest: ['amount','rolls','autoHeal','resetMax','benefits'], checkMode:['name','value','adjust'], pact:['level','value'],
  longRest: ['recovery','resetMax'], changeMax:['value'], inspiration: ['value'],
  slot: ['level', 'value'], feature: ['row', 'name', 'value'],
  gearStore:['row','value'], gearUse:['row','op'], armory:['catalog','buy','quantity'], custom:['list','row','pin','value'], portrait:['value'],
};
const whole = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const stale = 'This resource changed. Refresh the sheet and try again.';

function findCharacter(state, campaignId, characterId) {
  const campaign = state.campaigns.find(c => c.id === campaignId);
  const entry = campaign?.entries.find(e => e.id === characterId && e.type === 'character');
  check(entry, 'Character not found.', 404);
  return { campaign, entry, actor: activeActor(campaign.combat, entry.id) };
}

function dmScope(member, campaignId) {
  if (member) check(member.role === 'dm' && member.campaignId === campaignId, 'DM access required.', 403);
  check(typeof campaignId === 'string' && campaignId, 'Choose a campaign.');
}

export function sheetWindow(state, payload, { member, rev = state.revision } = {}) {
  check(isObject(payload) && typeof payload.characterId === 'string' &&
    Object.keys(payload).every(k => k === 'campaignId' || k === 'characterId'), 'Choose a character.');
  dmScope(member, payload.campaignId);
  const { entry, actor } = findCharacter(state, payload.campaignId, payload.characterId);
  return { revision: rev, entry, actor: actor || null };
}

function validateChange(entry, actor, command) {
  const { action, amount, value, level, row, name } = command;
  const maxHp = actor?.maxHp ?? entry.maxHp;
  switch (action) {
    case 'mutagen':
      check(whole(row,-1,2)&&['prepare','consume','suppress','resume','swap','expire','flush','heal'].includes(command.op),
        'Choose an available mutagen action.');
      check(command.op==='prepare'?Array.isArray(value)&&value.length<=3:
        command.op==='swap'?typeof value==='string'&&value.length<=20:!('value' in command),'Check your formula selection.');
      return;
    case 'blood':
      check(whole(row,0,99)&&['invoke','pay'].includes(command.op),'Choose a hemocraft action.');
      return;
    case 'arcana':
      check(whole(row,0,199),'Choose a patron spell.');
      return;
    case 'cosmetics':
      check(isObject(value)&&!detailError({...entry.details,cosmetics:value}),'Choose an available character style.');
      return;
    case 'companion':
      check(whole(row,-1,39)&&['save','remove','assume','dismiss','damage','heal'].includes(command.op),
        'Choose an available creature action.');
      return;
    case 'gearStore':
      check(whole(row,0,149)&&isObject(value),'Choose a spell and an item to store it in.');
      return;
    case 'gearUse':
      check(whole(row,0,149)&&typeof command.op==='string'&&command.op.length<=25,'Choose an available item action.');
      return;
    case 'journal':
      check(typeof name==='string'&&Object.hasOwn(story,name)&&typeof value==='string'&&value.length<=storyLimit(name)&&
        !detailError({...entry.details,[name]:value}),'Check the selected note and its length.');
      return;
    case 'wallet':
      check(isObject(value),'Check your coin amounts.');
      return;
    case 'inspiration':
      check(typeof value === 'boolean', 'Choose whether inspiration is available.');
      return;
    case 'changeMax':
      check(whole(value,1,99999) && whole(maxHp,1,99999),'Choose a maximum HP between 1 and 99,999.');
      return;
    case 'checkMode':
      check(modeKeys.includes(name) && [...modes,'auto'].includes(value),'Choose a valid check and roll mode.');
      if ('adjust' in command) {
        const group=Object.hasOwn(checks.skills,name)?'skills':'saves';
        check(name!=='initiative'&&!detailError({[group]:{[name]:command.adjust}}),'Check the skill or saving throw adjustments.');
      }
      return;
    case 'pact':
    case 'slot':
    case 'feature': {
      const slot = action !== 'feature';
      check(slot ? whole(level, 1, 9) : whole(row, 0, 99) && typeof name === 'string',
        'Choose a spell level or feature.');
      const item = slot ? slotValue(entry,level,action==='pact') : entry.details?.features?.[row];
      check(item && (slot || item.name === name), stale, 409);
      check(item.max > 0 && whole(value, 0, item.max), 'Check the number of uses spent.');
      return;
    }
    case 'setTemp':
      check(whole(value, 0, vitals.temporary), 'Check temporary HP.');
      return;
  }
  check(whole(maxHp, 1, vitals.hp), 'Set maximum HP on the sheet first.');
  if (action === 'shortRest' || action === 'longRest')
    check((actor || entry.resources)?.failure !== 3, 'Resolve failed death saves before resting.', 409);
  if ('resetMax' in command) check(typeof command.resetMax==='boolean','Choose whether to restore maximum HP.');
  if ('autoHeal' in command) check(typeof command.autoHeal==='boolean','Choose whether to apply healing.');
  if ('recovery' in command) check(['half','all'].includes(command.recovery),'Choose all or half Hit Dice.');
  if ('rolls' in command||'benefits' in command||'recovery' in command)
    check(((actor||entry.resources)?.hp??maxHp)>0,'Regain at least 1 HP before starting a rest.',409);
  if ('benefits' in command) {
    try {recoveryPlan(entry,command.benefits);}
    catch (error) {throw new InputError(error.message);}
  }
  if (action==='shortRest' && 'rolls' in command) {
    try { useDice(entry,command.rolls); }
    catch (error) { throw new InputError(error.message); }
  }
  if (action === 'setHp') check(whole(value, 0, beastPool(entry)?.maxHp??maxHp), 'Set HP between zero and maximum HP.');
  else if (action !== 'longRest')
    check(whole(amount, action === 'shortRest' ? 0 : 1, vitals.hp), 'Check the number of hit points.');
}

// No await between the authenticated snapshot and the store's revision-checked
// write. A stale browser cannot replace a character or another campaign.
export function playSheet(store, state, payload, member, settings) {
  check(isObject(payload), 'Choose a sheet action.');
  const { action, characterId } = payload;
  const player = member?.role === 'player';
  if (player) {
    check(!Object.hasOwn(payload, 'campaignId') && member.characterId && characterId === member.characterId,
      'Use your assigned character.', 403);
  } else dmScope(member, payload.campaignId);
  check(typeof action === 'string' && Object.hasOwn(fields, action), 'Choose a sheet action.');
  const allowed = ['campaignId', 'characterId', 'action', 'expected', ...fields[action]];
  check(typeof characterId === 'string' && typeof payload.expected === 'string' &&
    Object.keys(payload).every(k => allowed.includes(k)), 'Send only the selected sheet action.');

  const { campaign, entry, actor } = findCharacter(state, player ? member.campaignId : payload.campaignId, characterId);
  const custom=action==='custom'||action==='portrait'||action==='armory';
  const formChange=action==='companion'&&(payload.op==='assume'||['damage','heal'].includes(payload.op)&&entry.details?.companions?.[payload.row]?.active);
  const live = actor && (action!=='mutagen'||payload.op==='heal') && !custom && (action!=='companion'||formChange) && (action!=='gearUse'||payload.op==='heal') && !['gearStore','arcana','cosmetics','journal','wallet','inspiration', 'slot', 'pact','checkMode','feature'].includes(action);
  let visibleActor = actor;
  if (player && live) {
    // Re-evaluate the exact projection for this seat, including split scenes,
    // before comparing anything about the actor, even its maximum HP.
    const view = playerView(campaign, member, settings);
    check(view.combat?.own, 'This control is unavailable. Refresh the sheet or ask your DM.', 403);
    visibleActor = { ...view.resources, ...view.combat.own };
  }
  if (!custom) validateChange(entry, actor, payload);
  check(payload.expected === sheetExpected(entry, payload, visibleActor), stale, 409);
  const next = structuredClone(state);
  const working = next.campaigns[state.campaigns.indexOf(campaign)];
  const target=working.entries[campaign.entries.indexOf(entry)];
  let result;
  if(action==='mutagen'){
    try {
      result=mutationAction(target,payload,actor||target.resources);
      if(result.amount)applySheetAction(working,target,{action:'heal',amount:result.amount});
    } catch (error) {throw new InputError(error.message);}
  }
  else if(action==='blood')result=payBlood(working,target,payload);
  else if(action==='arcana')result=castArcana(target,payload);
  else if(action==='companion')changeCompanion(working,target,payload,player);
  else if(action==='gearUse') result=useEquipment(working,target,payload);
  else if(action==='gearStore') result=storeSpell(target,payload);
  else if (action==='armory') takeEquipment(target,payload);
  else if (custom) customize(target,payload);
  else try {
    applySheetAction(working, target, payload);
    // A transfer can cross an encumbrance threshold without changing the
    // coin total. Reuse the pre-edit draft so the old speed isn't treated
    // as a manual override of the new load.
    if(action==='wallet'&&payload.value.op!=='lifestyle'&&
        (entry.build?.settings.weight??entry.details?.origins?.settings?.weight)==='variant'){
      const b=draftFrom(entry);
      if(b.classes.length){
        const before=derive(b,entry);
        b.coins=target.details.coins;
        b.settings.ignoreCoins=target.details.wallet.ignoreWeight;
        const after=derive(b,target);
        if(before.speed!==after.speed)target.speed=entry.build?after.speedText:entry.speed?.replace(/^\d+/,String(after.speed));
      }
    }
  } catch (error) {
    throw new InputError(player && action!=='wallet' ? 'Unable to apply this change. Ask your DM for help.' : error.message);
  }
  const spentItem=action==='gearUse'&&payload.op!=='renew'&&entry.details?.inventory?.[payload.row]?.meta;
  if (actor&&((custom&&payload.list==='inventory')||(spentItem?.powers&&spentItem.consumable))) {
    // The tracker owns HP in combat, including for a hidden or split scene.
    if (entry.resources) target.resources=structuredClone(entry.resources);
    followSheet(campaign,working,entry,target,member,settings);
  }
  if (live) recordBattle(campaign, working);
  store.write(next);
  return {ok:true,...result};
}
