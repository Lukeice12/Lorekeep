// Projection is at the guest HTTP boundary. Never send a complete entry to a player.
import { playerFace, allFaces } from '../public/faces.mjs';
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { projectTable } from '../public/table.mjs';
import { knownToParty } from '../public/exploration.mjs';
import { projectInterior } from '../public/interiors/schema.mjs';
import { beyondURL, rememberProgress } from '../public/characters.mjs';
import { attackError } from '../public/sheet-attacks.mjs';
import { reconcileLinks, refreshBonuses } from '../public/sheet-links.mjs';
import { checkUpload } from './portraits.mjs';
import { configError } from '../public/creator/schema.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { syncValid, readVitals, writeVitals, vitalsValid, numeric } from '../public/beyond-sync.mjs';
import { knownIdentity } from '../public/table-share.mjs';
import { playerSharing } from './sharing.mjs';
import { legacyFor } from '../public/legacy-state.mjs';
import { publicTurn } from '../public/interiors/march.mjs';
import { check, isObject } from './state.mjs';
import { activeActor, publicResources } from '../public/adventure.mjs';
import { marketView } from '../public/economy.mjs';
import { playerRolls } from '../public/rolls.mjs';

export const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('base64url');
const stringFields = ['classLevel', 'species', 'speed'];
const numbers = {
  ...numeric,
  face: [0, allFaces - 1],
};
const allowed = new Set(['name', 'beyond', 'scores', 'playbook', 'attacks', 'details', 'beyondSync','beyondPortrait', 'vitals', ...stringFields, ...Object.keys(numbers)]);
const valid = (v, [lo, hi]) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const text = (v, n) => typeof v === 'string' && v.length <= n && !/[\x00-\x1f\x7f]/.test(v);
const assigned = (c, member) =>
  member.role !== 'spectator' && member.characterId
    ? c.entries.find((e) => e.id === member.characterId && e.type === 'character')
    : undefined;

export function sheetFor(c, member) {
  const e = assigned(c, member);
  if (!e) return null;
  const sheet = { id: e.id, name: e.name, beyond: typeof e.beyond === 'string' ? beyondURL(e.beyond) : '' };
  for (const key of ['sheetPortrait','beyondPortrait']) if (e[key]) sheet[key]=e[key];
  if (e.build&&!configError(e.build)) sheet.build=structuredClone(e.build);
  if (e.details && !detailError(e.details)) sheet.details=structuredClone(e.details);
  if (e.beyondSync && syncValid(e.beyondSync,e.beyond)) sheet.beyondSync=structuredClone(e.beyondSync);
  if (!activeActor(c.combat,e.id) && e.resources) sheet.vitals=readVitals(e);
  // attackError validates the complete nested allowlist, including the
  // opaque link to a spell or item. Retain the same link as the DM sheet.
  if (e.attacks && !attackError(e.attacks)) sheet.attacks=structuredClone(e.attacks);
  if (e.playbook) {
    const { spells, features, supplies } = e.playbook;
    sheet.playbook = { spells, features, supplies };
  }
  if (e.progression) sheet.progression = e.progression.map(({at,summary})=>({at,summary}));
  if (e.knownLanguages) sheet.knownLanguages = e.knownLanguages;
  if (e.originStory) sheet.originStory = e.originStory;
  for (const k of stringFields) if (typeof e[k] === 'string') sheet[k] = e[k];
  for (const [k, range] of Object.entries(numbers))
    if (valid(e[k], range) && (k !== 'face' || playerFace(e[k]))) sheet[k] = e[k];
  if (Array.isArray(e.scores) && e.scores.length === 6)
    sheet.scores = e.scores.map((n) => (valid(n, [1, 99]) ? n : null));
  return sheet;
}
// The bulk editor carries these fields through hidden inputs. Only the
// focused play actions may grant a profile, assume a form or spend a dose.
// Beyond imports contain ordinary companion rows and can refresh their
// names, notes and HP without gaining a protected profile or an active form.
function bulkDetails(input,previous) {
  const details=isObject(input)&&Object.getPrototypeOf(input)===Object.prototype?{...input}:input;
  if(isObject(details))for(const key of ['companions','mutagens'])
    if(!Object.hasOwn(details,key)&&previous?.[key])details[key]=previous[key];
  const error=detailError(details);
  check(!error,error);
  check(isDeepStrictEqual(details.mutagens,previous?.mutagens),'Manage mutagens on the character sheet.',403);
  const available=[...previous?.companions||[]];
  for(const row of details.companions||[]){
    if(!row.profileKey&&!row.formMode&&!row.active&&!row.ref?.startsWith('local-'))continue;
    const index=available.findIndex(old=>
      (row.ref===old.ref||!old.ref&&row.ref?.startsWith('beyond-'))&&
      ['profileKey','formMode','active','kind','species'].every(k=>row[k]===old[k])&&
      (!row.active||['hp','maxHp','armor','speed','size','edition'].every(k=>row[k]===old[k])));
    check(index>=0,'Manage creature profiles and Wild Shape on the character sheet.',403);
    available.splice(index,1);
  }
  check(!available.some(row=>row.active),'Leave Wild Shape before replacing an active form.',409);
  return structuredClone(details);
}
export function updateSheet(c, member, payload) {
  check(member.role !== 'spectator', 'Player access required.', 403);
  check(
    isObject(payload) &&
      isObject(payload.sheet) &&
      Object.keys(payload).every((k) => ['sheet', 'version', 'pdf'].includes(k)),
    'Send the reviewed sheet.',
  );
  const current = assigned(c, member);
  check(
    payload.version === digest([member.id, sheetFor(c, member)]),
    'This sheet or its assignment changed. Reopen the sheet before saving.',
    409,
  );
  check(!member.characterId || current, 'Character assignment changed.', 409);
  const { sheet } = payload;
  check(
    Object.keys(sheet).every((k) => allowed.has(k)),
    'Only character sheet fields can be changed.',
    403,
  );
  check(text(sheet.name, 250) && sheet.name.trim(), 'Enter a character name.');
  const record = current ?? {
    id: randomUUID(),
    type: 'character',
    visible: false,
    player: member.name,
    summary: '',
    notes: '',
    secret: '',
    tags: [],
  };
  const patch = { name: sheet.name.trim() };
  if ('details' in sheet) {
    patch.details=bulkDetails(sheet.details,current?.details);
  }
  if ('vitals' in sheet) {
    check(!activeActor(c.combat,record.id),'HP and death saves are managed by the combat tracker during combat.',409);
    check(vitalsValid(sheet.vitals),'Check hit points, exhaustion and death saves.');
    const draft={resources:record.resources && {...record.resources}};
    writeVitals(draft,sheet.vitals);
    patch.resources=draft.resources ?? null;
  }
  if ('attacks' in sheet) {
    const error = attackError(sheet.attacks);
    check(!error, error);
    patch.attacks = structuredClone(sheet.attacks);
  }
  if ('playbook' in sheet) {
    const keys=['spells','features','supplies'];
    check(isObject(sheet.playbook) && Object.keys(sheet.playbook).length===3 &&
      keys.every(k=>typeof sheet.playbook[k]==='string' && sheet.playbook[k].length<=4000),
      'Use up to 4,000 characters for each quick reference.');
    patch.playbook = Object.fromEntries(keys.map(k=>[k,sheet.playbook[k].trim()]));
  }
  for (const k of stringFields)
    if (k in sheet) {
      check(text(sheet[k], 250), 'Shorten the character details.');
      patch[k] = sheet[k].trim();
    }
  if ('beyond' in sheet) {
    check(
      text(sheet.beyond, 500) && (!sheet.beyond || beyondURL(sheet.beyond)),
      'Paste a D&D Beyond character link or ID.',
    );
    patch.beyond = beyondURL(sheet.beyond);
  }
  if ('beyondSync' in sheet) {
    check(sheet.beyondSync===null || syncValid(sheet.beyondSync,patch.beyond ?? record.beyond),'Check the linked sheet.');
    patch.beyondSync=sheet.beyondSync;
  } else if ('beyond' in patch && patch.beyond!==record.beyond) patch.beyondSync=null;
  if ('beyond' in patch && patch.beyond!==record.beyond) patch.beyondPortrait=null;
  if ('beyondPortrait' in sheet) {
    check(patch.beyondSync,'Link the character before using this portrait.');
    checkUpload(sheet.beyondPortrait);
    patch.beyondPortrait=sheet.beyondPortrait;
  }
  for (const [k, range] of Object.entries(numbers))
    if (k in sheet) {
      check(
        sheet[k] === null || (valid(sheet[k], range) && (k !== 'face' || playerFace(sheet[k]))),
        'Invalid value for ' + k + '.',
      );
      patch[k] = sheet[k];
    }
  if ('scores' in sheet) {
    check(
      Array.isArray(sheet.scores) &&
        sheet.scores.length === 6 &&
        sheet.scores.every((n) => n === null || valid(n, [1, 99])),
      'Use six ability scores from 1 to 99.',
    );
    patch.scores = sheet.scores;
  }
  const before = current && {...current};
  if (patch.attacks && patch.details) reconcileLinks(record,patch);
  for (const [key, value] of Object.entries(patch))
    if (value === null) delete record[key];
    else record[key] = value;
  refreshBonuses(record);
  if (payload.pdf === true) record.importedOn = new Date().toISOString().slice(0, 10);
  rememberProgress(record,before);
  if (!current) c.entries.push(record);
  return record.id;
}
export function publishedScene(c, scene, member) {
  if (!scene) return null;
  if (scene.type === 'floor') return projectInterior(c, scene.bid, scene.fid, member);
  // projectTable normally falls back to the main map. A deleted shared map must go dark.
  if (scene.type === 'map' && (scene.mapId === 'main' || c.maps?.some((m) => m.id === scene.mapId)))
    return projectTable(c, scene.mapId, member);
  return null;
}
export function settingsFor(c, payload) {
  const { scene, combat, discord } = payload;
  check(typeof combat === 'boolean', 'Choose whether to share combat.');
  check(
    typeof discord === 'string' &&
      (discord === '' || /^https:\/\/discord\.com\/channels\/\d{1,22}\/\d{1,22}$/.test(discord)),
    'Use a Discord channel link like https://discord.com/channels/123/456.',
  );
  if (scene === null) return { scene: null, combat, discord };
  check(isObject(scene) && publishedScene(c, scene), 'Select an existing map or floor.');
  return {
    scene:
      scene.type === 'map'
        ? { type: 'map', mapId: scene.mapId }
        : { type: 'floor', bid: scene.bid, fid: scene.fid },
    combat,
    discord,
  };
}
function liveCombat(c, member, scene) {
  const { combatants, round, turn } = c.combat;
  // A stale assignment must never turn an NPC into a player's own combatant.
  const character = assigned(c, member);
  const seen = scene?.display === 'interior' ? new Set(scene.entries.map(e => e.id)) : null;
  const visible = new Map(c.entries
    .filter(e => e === character || (knownToParty(c, e) &&
      (e.type === 'character' || (e.type === 'npc' && (!seen || seen.has(e.id))))))
    .map(e => [e.id,knownIdentity(e,character?.id).name]));
  const own = character && activeActor(c.combat, character.id);
  // Never use custom combatant aliases, initiative, enemy health or private condition labels.
  const order = combatants.flatMap((a, i) =>
    visible.has(a.entryId) && !a.concealed && (a.entryId !== character?.id || a === own)
      ? [{ name: visible.get(a.entryId), mine: a === own, active: i === turn }] : [],
  );
  if (!order.length) return null;
  return {
    round,
    order,
    own: own && !own.concealed ? { hp: own.hp, maxHp: own.maxHp, ac: own.ac, initiative: own.initiative } : null,
  };
}
export function playerView(c, member, settings) {
  if (!assigned(c, member)) member = {...member, characterId:''};
  const sheet = sheetFor(c, member);
  const scene = publishedScene(c, settings.scene, member);
  const combat = settings.combat && !(settings.scene?.type==='floor' && !scene) ? liveCombat(c, member, scene) : null;
  const market = marketView(c, member, settings.scene, scene);
  const entries = c.entries.filter(e => knownToParty(c,e)).map(e => {
    const { id,type,name,summary } = knownIdentity(e,member.characterId);
    const entry = { id,type,name,summary };
    if (type === 'quest') entry.objectives = (e.objectives || []).filter(o=>o.revealed===true)
      .map(({text,done})=>({text,done}));
    return entry;
  });
  // Keep the seat's opaque reference through an introduction. Only the
  // allowed description and name change. Private browser labels still match
  // the same NPC in the codex and on every floor.
  // Clearing an alias in Introductions leaves an empty string on the record.
  const masked = new Map(c.entries.filter(e=>e.type==='npc' && e.unknownAs != null)
    .map(e=>[e.id,'alias.'+digest([member.id,e.id])]));
  for (const entry of [...entries,...(scene?.entries || [])]) {
    if (masked.has(entry.id)) entry.id = masked.get(entry.id);
  }
  for (const o of scene?.interiors?.[0]?.floors[0]?.objects || []) if (masked.has(o.entryId)) {
    o.entryId = masked.get(o.entryId);
    o.id = 'actor.'+digest([member.id,o.id]);
  }
  return {
    name: member.name,
    campaign: c.name,
    sheet,
    version: digest([member.id, sheet]),
    entries,
    scene,
    sceneRef: scene ? settings.scene : null,
    camera: settings.camera || null,
    ready: settings.ready || null,
    turn: combat?.own ? publicTurn(c.combat,assigned(c,member)) : null,
    ...playerSharing(c,member,scene && settings.scene),
    legacy: legacyFor(c,member),
    resources: publicResources(c, member, !!combat?.own),
    market,
    rolls: playerRolls(c, member),
    discord: settings.discord,
    combat,
  };
}
export function allowedImages(c) {
  return new Set(
    [c.map, ...(c.maps || []).map((m) => m.image), ...c.entries.flatMap((e) => [e.portrait,e.sheetPortrait,e.beyondPortrait]),
      ...(c.sharing?.handouts || []).map(r=>r.image), ...(c.builderAssets || []).map(r=>r.image)].filter(
      (url) => typeof url === 'string' && url.startsWith('/api/assets/'),
    ),
  );
}
