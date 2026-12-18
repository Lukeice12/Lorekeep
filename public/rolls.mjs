// Requests are assigned to a character, never a browser name or a Discord
// alias. The server resolves the authenticated seat again on each submission.
import { id } from './shared.mjs';
import { activeActor, adjustHealth } from './adventure.mjs';
import { ensureEncounter, encounterName, addCondition, resolveFocus, noteBattle } from './battle.mjs';

export const rollKinds = {
  initiative: 'Initiative',
  check: 'Skill check',
  save: 'Saving throw',
  roll: 'Custom dice',
};
export const skills =
  'acrobatics,animal handling,arcana,athletics,deception,history,insight,intimidation,investigation,medicine,nature,perception,performance,persuasion,religion,sleight of hand,stealth,survival'.split(
    ',',
  );
export const saves = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
const key = (v) => typeof v === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,127}$/.test(v);
const totalOK = (n) => Number.isSafeInteger(n) && Math.abs(n) <= 9999999;
const dateOK = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000;
const pc = (c, k) => c.entries.find((e) => e.type === 'character' && e.id === k);
const check = (v, message) => {
  if (!v) throw Error(message);
};
const sources = ['Player', 'DM', 'Pasted result', 'Discord bot'];
export const validMessageId = (s) => typeof s === 'string' && /^[1-9]\d{0,19}$/.test(s);

// Only an explicit total or the result of an equation qualifies. Never guess
// from a mention, timestamp, individual die, modifier or a multi-roll reply.
export function parseAvrae(raw) {
  if (typeof raw !== 'string' || raw.length > 12000) return null;
  const plain = raw.replace(/https?:\/\/\S+/gi, '').replace(/[*_`~]/g, '').replaceAll('−', '-');
  const matches = [...plain.matchAll(/(?:\btotal\b\s*[:=]?|=)\s*([+-]?\d{1,7})(?![\d.,\w])/gi)];
  if (matches.length !== 1) return null;
  const hit = matches[0];
  if (/^\s*[-+*/=]/.test(plain.slice(hit.index + hit[0].length).split('\n')[0])) return null;
  return Number(hit[1]);
}
export function commandFor(kind, arg) {
  check(typeof arg === 'string', 'Enter a roll.');
  if (kind === 'initiative') {
    check(/^-?\d{1,3}$/.test(arg), 'Use an initiative modifier from −999 to +999.');
    return '!roll 1d20' + (+arg > 0 ? '+' + arg : +arg < 0 ? arg : '');
  }
  if (kind === 'check' && skills.includes(arg))
    return '!check ' + (arg.includes(' ') ? '"' + arg + '"' : arg);
  if (kind === 'save' && saves.includes(arg)) return '!save ' + arg;
  if (kind === 'roll') {
    const m = /^(\d{0,3})d(\d{1,5})([+-]\d{1,5})?$/i.exec(arg);
    check(
      m && +(m[1] || 1) >= 1 && +(m[1] || 1) <= 100 && +m[2] >= 2 && +m[2] <= 10000,
      'Use a dice expression such as 2d6+3, with up to 100 dice and 10,000 sides.',
    );
    return '!roll ' + arg;
  }
  throw Error('Choose a supported roll.');
}
export function createRoll(c, input) {
  const character = pc(c, input.characterId);
  check(character, 'Select a current player character.');
  const kind = input.kind;
  const arg =
    kind === 'initiative' ? String(character.initiativeBonus ?? 0) : (input.arg || '').trim().toLowerCase();
  const prompt = (input.prompt || '').trim();
  check(prompt.length <= 240, 'Use up to 240 characters for the request.');
  const dc = input.dc == null || input.dc === '' ? null : Number(input.dc);
  check(dc === null || (Number.isInteger(dc) && dc >= 1 && dc <= 999), 'Use a DC from 1 to 999.');
  const row = {
    id: id(),
    characterId: character.id,
    name: character.name,
    kind,
    arg,
    command: commandFor(kind, arg),
    prompt,
    dc,
    at: Date.now(),
    status: 'Requested',
    result: null,
    reviewed: null,
    applied: false,
  };
  if (input.groupId) {
    check(key(input.groupId),'Invalid roll group.');
    row.groupId=input.groupId;
  }
  if (c.combat?.combatants?.length) {
    row.encounterId=ensureEncounter(c.combat);
    row.encounter=encounterName(c.combat);
  }
  if (input.plan && ['check','save'].includes(kind)) {
    check(validPlan(input.plan) && dc!==null,'Choose a private DC and valid effect for this request.');
    row.plan=structuredClone(input.plan);
  }
  (c.rolls ??= []).unshift(row);
  return row.id;
}
export function createRollGroup(c,characterIds,input) {
  const targets=[...new Set(characterIds)];
  check(targets.length && targets.every(k=>pc(c,k)),'Choose at least one current party member.');
  const groupId=targets.length>1?id():'';
  return targets.map(characterId=>createRoll(c,{...input,characterId,groupId}));
}
export function rollGroups(rows) {
  const groups=new Map();
  for (const r of rows) if (r.groupId) {
    if (!groups.has(r.groupId)) groups.set(r.groupId,{id:r.groupId,sample:r,rows:[],waiting:[],review:[],accepted:[]});
    const g=groups.get(r.groupId);
    g.rows.push(r);
    if (r.status==='Requested') g.waiting.push(r.name);
    else if (r.status==='Submitted') g.review.push(r.name);
    else if (r.status==='Accepted') g.accepted.push(r);
  }
  return [...groups.values()];
}
const damageOK=n=>Number.isSafeInteger(n) && n>=0 && n<=9999999;
const conditionOK=s=>typeof s==='string' && s.length<=120;
const roundsOK=n=>Number.isSafeInteger(n) && n>=0 && n<=999;
function validPlan(p) {
  return p && damageOK(p.damage) && conditionOK(p.condition) && roundsOK(p.rounds) &&
    ['none','half','full'].includes(p.onPass);
}
export function proposedEffect(r) {
  const pass=r.dc!=null && r.result?.total>=r.dc;
  const p=r.plan || {damage:0,onPass:'none',condition:'',rounds:1};
  return {damage:!pass || p.onPass==='full'?p.damage:p.onPass==='half'?Math.floor(p.damage/2):0,
    condition:pass?'':p.condition,rounds:p.rounds};
}
export function applyRollEffect(c,requestId,{damage=0,condition='',rounds=0,concentration=''}={}) {
  const r=pending(c,requestId,'Accepted');
  check(!r.applied && r.kind!=='initiative' && r.encounterId && r.encounterId===c.combat.encounterId,
    'Choose an unapplied, accepted roll from this encounter.');
  const actor=activeActor(c.combat,r.characterId);
  check(actor && pc(c,r.characterId),'The requested character must be in initiative.');
  check(damageOK(damage) && conditionOK(condition) && roundsOK(rounds),'Check damage, condition and duration.');
  check(['','passed','failed'].includes(concentration),'Choose a concentration outcome.');
  if (concentration) {
    check(actor.focusChecks?.[0]?.requestId===r.id,'This concentration check has already ended.');
    resolveFocus(actor,concentration==='passed');
  }
  if (damage) adjustHealth(actor,-damage,pc(c,r.characterId));
  if (condition.trim()) addCondition(c.combat,actor,condition,rounds);
  r.applied=true;
  r.effect={damage,condition:condition.trim(),rounds,concentration};
  noteBattle(c,actor.name+' · Discord '+rollKinds[r.kind]+' · '+r.result.total+' · '+
    [damage && damage+' damage',condition,concentration && 'concentration '+concentration].filter(Boolean).join(' · '));
}
export function playerRolls(c, member) {
  if (!pc(c, member.characterId)) return [];
  return (c.rolls || [])
    .filter((r) => r.characterId === member.characterId && r.status !== 'Cancelled')
    .map(({ id, kind, command, prompt, status, result }) => ({
      id,
      kind,
      command,
      prompt,
      status,
      total: result?.total ?? null,
    }));
}
function pending(c, requestId, status) {
  const row = c.rolls?.find((r) => r.id === requestId);
  check(row?.status === status, 'That roll is no longer available.');
  return row;
}
export function recordRoll(c, requestId, total, source = 'DM', messageId = '') {
  const r = pending(c, requestId, 'Requested');
  check(totalOK(total), 'Enter a whole number between −9,999,999 and 9,999,999.');
  check(sources.includes(source), 'Choose a known source.');
  if (source === 'Discord bot') {
    check(validMessageId(messageId), 'Choose a Discord result.');
    check(!c.rolls.some((x) => x.result?.messageId === messageId), 'That Discord result is already logged.');
  } else check(messageId === '', 'Only imported results have a Discord message ID.');
  r.result = { total, source, messageId, at: Date.now() };
  r.status = 'Submitted';
}
export function submitRoll(c, member, payload) {
  check(
    member.role === 'player' &&
      pc(c, member.characterId) &&
      payload &&
      typeof payload === 'object' &&
      !Array.isArray(payload) &&
      Object.keys(payload).length === 2 &&
      key(payload.id) &&
      totalOK(payload.total) &&
      c.rolls?.some(
        (x) => x.characterId === member.characterId && x.id === payload.id && x.status === 'Requested',
      ),
    'Choose an open request for your current character and enter a whole number.',
  );
  recordRoll(c, payload.id, payload.total, 'Player');
}
export function reviewRoll(c, requestId, status) {
  check(['Accepted', 'Declined', 'Cancelled'].includes(status), 'Choose a roll decision.');
  const row = pending(c, requestId, status === 'Cancelled' ? 'Requested' : 'Submitted');
  row.status = status;
  row.reviewed = Date.now();
  if (status!=='Accepted') {
    const actor=activeActor(c.combat,row.characterId);
    for (const save of actor?.focusChecks||[]) if (save.requestId===row.id) delete save.requestId;
  }
}
export function applyInitiative(c, requestId, upsert) {
  const row = pending(c, requestId, 'Accepted');
  check(
    row.kind === 'initiative' && !row.applied,
    'Choose an accepted initiative roll that has not been applied.',
  );
  const character = pc(c, row.characterId);
  check(!row.encounterId || row.encounterId===c.combat.encounterId,'That roll belongs to a different encounter.');
  check(character, 'The character is no longer in the party.');
  const current = activeActor(c.combat, character.id);
  const maxHp = character.maxHp;
  check(current || maxHp, 'Set maximum HP on the character sheet before joining combat.');
  const res = character.resources || {};
  const fighter = current || {
    id: id(),
    entryId: character.id,
    name: character.name,
    ac: character.ac ?? 10,
    maxHp,
    hp: res.hp ?? maxHp,
    conditions: res.conditions?.slice() || [],
    temporary: res.temporary ?? 0,
    focus: res.focus || '',
    exhaustion: res.exhaustion ?? 0,
    success: res.success ?? 0,
    failure: res.failure ?? 0,
  };
  upsert(c.combat, { ...fighter, initiative: row.result.total });
  row.applied = true;
}
export function validateRolls(c) {
  if (c.rolls === undefined) return;
  const message = 'Invalid campaign roll history.';
  check(Array.isArray(c.rolls), message);
  const ids = new Set(),
    messages = new Set();
  for (const r of c.rolls) {
    check(
      r &&
        key(r.id) &&
        !ids.has(r.id) &&
        key(r.characterId) &&
        typeof r.name === 'string' &&
        r.name.trim() &&
        r.name.length <= 300 &&
        typeof r.prompt === 'string' &&
        r.prompt.length <= 240 &&
        dateOK(r.at) &&
        (r.dc === null || (Number.isInteger(r.dc) && r.dc >= 1 && r.dc <= 999)) &&
        r.command === commandFor(r.kind, r.arg) &&
        ['Requested', 'Submitted', 'Accepted', 'Declined', 'Cancelled'].includes(r.status) &&
        typeof r.applied === 'boolean' &&
        (r.groupId===undefined || key(r.groupId)) &&
        (r.encounterId===undefined || (key(r.encounterId) && typeof r.encounter==='string' && r.encounter.length<=120)) &&
        (r.plan===undefined || (r.dc!==null && ['save','check'].includes(r.kind) && validPlan(r.plan))) &&
        (r.effect===undefined || (r.applied && r.kind!=='initiative' && r.encounterId && r.effect &&
          damageOK(r.effect.damage) && conditionOK(r.effect.condition) && roundsOK(r.effect.rounds) &&
          ['','passed','failed'].includes(r.effect.concentration))) &&
        (!r.applied || ((r.kind === 'initiative' || !!r.effect) && r.status === 'Accepted')),
      message,
    );
    ids.add(r.id);
    check(['Requested', 'Submitted'].includes(r.status) ? r.reviewed === null : dateOK(r.reviewed), message);
    const result = r.result;
    if (r.status === 'Requested' || r.status === 'Cancelled') check(result === null, message);
    else {
      check(result && dateOK(result.at) && totalOK(result.total) && sources.includes(result.source), message);
      if (result.source === 'Discord bot') {
        check(validMessageId(result.messageId) && !messages.has(result.messageId), message);
        messages.add(result.messageId);
      } else check(result.messageId === '', message);
    }
  }
}
