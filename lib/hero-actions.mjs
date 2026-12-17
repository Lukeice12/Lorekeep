import { check, InputError, isObject } from './state.mjs';
import { playerView } from './players.mjs';
import { activeActor } from '../public/adventure.mjs';
import { recordBattle } from '../public/battle.mjs';
import { vitals } from '../public/beyond-sync.mjs';
import { applySheetAction, sheetExpected } from '../public/hero-actions.mjs';
import { customize } from './sheet-custom.mjs';

const fields = {
  damage: ['amount'], heal: ['amount'], setHp: ['value'], setTemp: ['value'],
  shortRest: ['amount'], longRest: [], inspiration: ['value'],
  slot: ['level', 'value'], feature: ['row', 'name', 'value'],
  custom:['list','row','pin','value'], portrait:['value'],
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
    case 'inspiration':
      check(typeof value === 'boolean', 'Choose whether inspiration is available.');
      return;
    case 'slot':
    case 'feature': {
      const slot = action === 'slot';
      check(slot ? whole(level, 1, 9) : whole(row, 0, 99) && typeof name === 'string',
        'Choose a spell level or feature.');
      const item = slot ? entry.details?.slots?.[level] : entry.details?.features?.[row];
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
  if (action === 'setHp') check(whole(value, 0, maxHp), 'Set HP between zero and maximum HP.');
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
  const custom=action==='custom'||action==='portrait';
  const live = actor && !custom && !['inspiration', 'slot', 'feature'].includes(action);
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
  if (custom) customize(target,payload);
  else try {
    applySheetAction(working, target, payload);
  } catch (error) {
    throw new InputError(player ? 'Unable to apply this change. Ask your DM for help.' : error.message);
  }
  if (live) recordBattle(campaign, working);
  store.write(next);
  return { ok: true };
}
