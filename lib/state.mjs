import {openShelves} from './sheet-library.mjs';
import {allFaces} from '../public/faces.mjs';
import {checkCreatureList} from '../public/bestiary-homebrew.mjs';
import { randomUUID } from 'node:crypto';
import { openCheckpoints } from './checkpoints.mjs';
import { changes } from '../public/changes.mjs';
import { lstatSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { MAX_TEXT_BYTES, openAssets, validateImage as image, writeAtomic } from './assets.mjs';
import { checkStoredPortrait } from './portraits.mjs';
import { check, InputError } from './input.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';
import { validFog } from '../public/exploration.mjs';
import { atlasWidth } from '../public/atlas-scale.mjs';
import { validSurvey } from '../public/frontier-boundaries.mjs';
import { validateResources } from '../public/adventure.mjs';
import { validateEconomy } from '../public/economy.mjs';
import { validateWorld, recordTravelEffects } from '../public/world-clock.mjs';
import { validateRolls } from '../public/rolls.mjs';
import { attackError } from '../public/sheet-attacks.mjs';
import { configError } from '../public/creator/schema.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { syncValid } from '../public/beyond-sync.mjs';
import { validateSharing } from '../public/table-share.mjs';
import { validateBattle, finalizeBattle } from '../public/battle.mjs';
import { processMechanisms, validateMechanisms } from '../public/mechanisms.mjs';
import { logSession, validateRun } from '../public/session-run.mjs';
import { validateLegacy } from '../public/legacy-state.mjs';
import { runScheduled,validateSimulation } from '../public/simulation.mjs';
import { rememberExploration } from '../public/interiors/explore.mjs';
import { unlinkDestinations } from '../public/interiors/construction.mjs';
import { validateAtmosphere } from '../public/ambience-state.mjs';
import { validTemplate } from '../public/interiors/tactics.mjs';

export { check, InputError };
export const TYPES = ['location', 'npc', 'faction', 'lore', 'item', 'quest', 'session', 'character'];
export const ICONS = ['castle', 'town', 'trees', 'mountain', 'tower', 'anchor', 'ruins', 'temple', 'cave', 'pin'];
export const DEFAULT_DB = fileURLToPath(new URL('../data/campaigns.sqlite', import.meta.url));

export function checkRevision(expected, actual) {
  check(Number.isSafeInteger(expected) && expected >= 0, 'A numeric revision is required.');
  if (actual !== expected) {
    throw new InputError('Campaigns changed. Read the latest state before saving.', 409, actual);
  }
}

export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function checkTree(value, depth = 0) {
  check(depth <= 32, 'Data is nested too deeply.');
  if (typeof value === 'number') check(Number.isFinite(value), 'Invalid numeric value.');
  if (Array.isArray(value)) {
    for (const child of value) checkTree(child, depth + 1);
  } else if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      check(!['__proto__', 'prototype', 'constructor'].includes(key), 'Invalid field name.');
      checkTree(child, depth + 1);
    }
  }
}

function text(value, field, max = 2_000_000) {
  check(typeof value === 'string' && value.length <= max, `Invalid ${field}. Use up to ${max} characters.`);
}

function strings(value, field) {
  check(Array.isArray(value), `${field} must be a list.`);
  for (const item of value) text(item, field, 500);
}

function records(items, field) {
  check(Array.isArray(items), `${field} must be a list.`);
  const index = new Map();
  for (const item of items) {
    check(isObject(item) && typeof item.id === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,127}$/.test(item.id),
      `Invalid ID in ${field}.`);
    check(!index.has(item.id), `Duplicate ID in ${field}.`);
    index.set(item.id, item);
    if (field !== 'Links') {
      text(item.name, 'name', 300);
      check(item.name.trim(), `A name is required in ${field}.`);
    }
  }
  return index;
}

function validateCampaign(campaign) {
  try { checkCreatureList(campaign.homebrewCreatures); }
  catch (error) { check(false, error.message); }
  text(campaign.region, 'region', 500);
  text(campaign.notes, 'campaign notes');
  if (campaign.night !== undefined) check(typeof campaign.night === 'boolean', 'Invalid night mode.');
  image(campaign.map, 'map');
  const maps = records(campaign.maps ?? [], 'Maps');
  check(!maps.has('main'), 'The primary map already uses the ID main.');
  for (const map of maps.values()) image(map.image, 'map');
  for (const record of [campaign, ...maps.values()]) {
    if (record.frontierSurvey !== undefined)
      check(record.atlasPack === 'frontier' && validSurvey(record.frontierSurvey), 'Invalid frontier boundaries.');
    if(record.kingdoms!=null){
      const kingdoms=records(record.kingdoms,'Kingdoms');
      const assigned=new Set();
      for(const k of kingdoms.values()){
        for(const key of ['ruler','court','trade','motto','summary','notes','device','colour','capital'])text(k[key],'kingdom '+key);
        strings(k.sites,'Kingdom locations');
        check(!k.capital||k.sites.includes(k.capital),'A capital must belong to its kingdom.');
        for(const site of k.sites){
          check(!assigned.has(site),'A location can only belong to one kingdom.');
          assigned.add(site);
        }
        check(Array.isArray(k.relations),'Diplomatic relations must be a list.');
        const ties=new Set();
        for(const tie of k.relations){
          check(isObject(tie)&&tie.id!==k.id&&!ties.has(tie.id)&&kingdoms.has(tie.id)&&['Neutral','Allied','Trading','Rivals','At war'].includes(tie.status),'Invalid diplomatic relation.');
          ties.add(tie.id);
        }
      }
    }
    if (record.exploration == null) continue;
    check(validFog(record.exploration, atlasWidth(record)), 'Invalid map exploration.');
    image(record.exploration.image, 'explored terrain');
  }
  const entries = records(campaign.entries, 'Entries');
  for (const entry of entries.values()) {
    check(TYPES.includes(entry.type), 'Unknown entry type.');
    for (const field of ['summary', 'notes', 'secret']) text(entry[field], field);
    check(typeof entry.visible === 'boolean', 'Visibility must be true or false.');
    strings(entry.tags, 'Tags');
    for (const field of ['icon', 'status', 'date']) {
      if (entry[field] != null) text(entry[field], field, 100);
    }
    if (entry.portrait != null) image(entry.portrait, 'portrait');
    for (const field of ['sheetPortrait','beyondPortrait']) if (entry[field]!=null) {
      check(entry.type==='character','Only characters can use a sheet portrait.');
      checkStoredPortrait(entry[field]);
    }
    if (entry.build!==undefined&&entry.type==='character') {
      const error=configError(entry.build);
      check(!error,error);
    }
    if (entry.type === 'character' && entry.details !== undefined) {
      const error=detailError(entry.details);
      check(!error,error);
    }
    if (entry.beyondSync !== undefined) check(entry.type==='character' &&
      syncValid(entry.beyondSync,entry.beyond),'Check the linked D&D Beyond sheet.');
    if (entry.type === 'character' && entry.attacks !== undefined) {
      const error = attackError(entry.attacks);
      check(!error, error);
    }
    if (entry.type === 'npc') {
      for (const [k, max] of Object.entries({role: 140, skills: 1000, speed: 80, actions: 2_000_000})) {
        if (entry[k] != null) text(entry[k], k, max);
      }
      if (entry.scores != null) {
        check(Array.isArray(entry.scores) && entry.scores.length === 6 &&
          entry.scores.every(n => n === null || (Number.isInteger(n) && n >= 1 && n <= 99)), 'Invalid NPC ability scores.');
      }
      for (const [k, lo, hi] of [['face', 0, allFaces-1], ['passive', 0, 999], ['initiativeBonus', -999, 999]]) {
        const value = entry[k];
        if (value != null) check(Number.isInteger(value) && value >= lo && value <= hi, 'Invalid NPC ' + k + '.');
      }
    }
    if (entry.maxHp != null) {
      check(Number.isSafeInteger(entry.maxHp) && entry.maxHp >= 1 && entry.maxHp <= 99999,
        'Use 1–99999 for maximum HP on an entry.');
    }
    if (entry.ac != null) {
      check(Number.isSafeInteger(entry.ac) && entry.ac >= 0 && entry.ac <= 999,
        'Use 0–999 for armor class on an entry.');
    }
    if (entry.mapId != null && entry.mapId !== '' && entry.mapId !== 'main') {
      check(maps.has(entry.mapId), 'The referenced map does not exist.');
    }
    if (entry.x != null || entry.y != null) {
      check([entry.x, entry.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100),
        'Use both x and y between 0 and 100 for map coordinates.');
    }
    if (entry.locationId != null && entry.locationId !== '') {
      check(entries.get(entry.locationId)?.type === 'location' && entry.id !== entry.locationId,
        'The referenced location does not exist or refers to itself.');
    }
    if (entry.objectives != null) {
      check(Array.isArray(entry.objectives), 'Objectives must be a list.');
      for (const objective of entry.objectives) {
        check(isObject(objective) && typeof objective.done === 'boolean', 'Invalid quest objective.');
        text(objective.text, 'objective', 10_000);
      }
    }
  }
  for (const link of records(campaign.links, 'Links').values()) {
    check(entries.has(link.from) && entries.has(link.to) && link.from !== link.to,
      'A relationship needs two different entries in the same campaign.');
    text(link.label, 'relationship label', 500);
  }
  try {
    checkInteriors(campaign);
    validateSharing(campaign);
    validateBattle(campaign);
    validateMechanisms(campaign);
    validateRun(campaign);
    validateLegacy(campaign);
    validateSimulation(campaign);
    for (const row of campaign.sharing?.handouts ?? []) if (row.image) image(row.image,'handout');
    for (const item of campaign.builderAssets ?? []) image(item.image,'builder artwork');
    validateEconomy(campaign);
    validateWorld(campaign);
    validateRolls(campaign);
    validateAtmosphere(campaign);
    for (const plan of campaign.interiors || [])
      for (const level of plan.floors)
        if (level.template !== undefined && !validTemplate(level.template)) throw Error('Invalid area template.');
    for (const e of campaign.entries) if (e.resources !== undefined) validateResources(e.resources);
  } catch (error) { throw new InputError(error.message); }
  const combat = campaign.combat;
  check(isObject(combat) && Number.isSafeInteger(combat.round) && combat.round > 0,
    'Combat round must be a positive integer.');
  const participants = records(combat.combatants, 'Combatants');
  check(Number.isSafeInteger(combat.turn) && combat.turn >= 0 && combat.turn < Math.max(1, participants.size),
    'Invalid combat turn.');
  for (const participant of participants.values()) {
    try { validateResources(participant); } catch (error) { throw new InputError(error.message); }
    for (const stat of ['hp', 'maxHp', 'ac']) {
      check(Number.isSafeInteger(participant[stat]), `Invalid ${stat} for combatant.`);
    }
    check(participant.maxHp > 0 && Number.isFinite(participant.initiative),
      'A combatant needs positive maximum HP and a numeric initiative.');
    strings(participant.conditions, 'Conditions');
  }
}

export function validateLibrary(campaigns) {
  checkTree(campaigns);
  const index = records(campaigns, 'Campaigns');
  check(index.size, 'Keep at least one campaign.');
  for (const campaign of index.values()) validateCampaign(campaign);
}

function serialize(campaigns, assets) {
  validateLibrary(campaigns);
  for (const c of campaigns) {
    unlinkDestinations(c);
    rememberExploration(c);
  }
  assets.normalize(campaigns);
  const json = JSON.stringify(campaigns);
  check(Buffer.byteLength(json) <= MAX_TEXT_BYTES - 64, 'Library text and metadata exceed 64 MiB.', 413);
  return json;
}

export function backupDirectory(file) {
  const directory = join(dirname(resolve(file)), 'backups');
  mkdirSync(directory, { recursive: true });
  check(lstatSync(directory).isDirectory(), 'The backup directory must be a local folder.');
  return directory;
}

// Each read gets one consistent snapshot. The revision condition and the write
// run in a single SQLite statement, including when another process is open.
export async function openStore({
  file = process.env.DND_DB_PATH || DEFAULT_DB,
  seed,
  refreshSteam = false,
  refreshFrontier = false
} = {}) {
  file = resolve(file);
  mkdirSync(dirname(file), { recursive: true });
  const assets = openAssets(file);
  const db = new DatabaseSync(file, { timeout: 5000 });
  try {
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS library (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        revision INTEGER NOT NULL,
        campaigns TEXT NOT NULL CHECK (json_valid(campaigns))
      ) STRICT;
      CREATE TABLE IF NOT EXISTS host_preferences (
        name TEXT PRIMARY KEY,
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1))
      ) STRICT;
    `);
    const current = db.prepare('SELECT revision FROM library WHERE id = 1');
    const read = db.prepare('SELECT revision, campaigns FROM library WHERE id = 1');
    const save = db.prepare('UPDATE library SET campaigns = ?, revision = revision + 1 WHERE id = 1 AND revision = ?');
    if (!current.get()) {
      const makeSeed = seed ?? (await import('../seed.mjs')).makeSeed;
      db.prepare('INSERT OR IGNORE INTO library VALUES (1, 1, ?)').run(serialize([makeSeed()], assets));
    }
    // Databases created before file-backed assets held the image data inline.
    // Commit the compact row only after every image is durable on disk.
    if (db.prepare('PRAGMA user_version').get().user_version === 0) {
      const row = read.get();
      if (row.campaigns.includes('data:image/')) {
        const compact = serialize(JSON.parse(row.campaigns), assets);
        if (row.campaigns !== compact) save.run(compact, row.revision);
      }
      db.exec('PRAGMA user_version = 1');
    }
    // Keep a small history of ordinary edits for other open DM windows.
    // Large imports and writes from another process fall back to a fresh read.
    const journal = [];
    let bytes = 0;
    // Host preferences never enter campaign snapshots, imports or revision history.
    const ai = db.prepare("SELECT enabled FROM host_preferences WHERE name = 'assistant'");
    const saveAI = db.prepare("INSERT OR REPLACE INTO host_preferences VALUES ('assistant', ?)");
    const listeners=new Set();
    const store = {
      shelves:openShelves(db),
      onWrite(listener) {
        listeners.add(listener);
        return ()=>listeners.delete(listener);
      },
      assistantEnabled: () => ai.get()?.enabled === 1,
      setAssistantEnabled: enabled => saveAI.run(enabled ? 1 : 0),
      revision: () => current.get().revision,
      since(base) {
        const revision = current.get().revision;
        if (!Number.isSafeInteger(base) || base < 1 || base >= revision) return this.read();
        const steps = journal.filter(step=>step.revision > base);
        if (steps.length !== revision-base || steps.some((s,i)=>s.revision !== base+i+1)) return this.read();
        return {revision, base, steps:steps.map(s=>JSON.parse(s.patch))};
      },
      read() {
        const row = read.get();
        return { revision: row.revision, campaigns: JSON.parse(row.campaigns) };
      },
      write(state, options={}) {
        check(isObject(state), 'Expected a campaign library.');
        checkRevision(state.revision, current.get().revision);
        const previous = store.read().campaigns;
        if (!options.restore && Array.isArray(state.campaigns) && state.campaigns.some(c=>c?.mechanisms?.length||c?.run?.started||c?.simulation?.auto?.length)) {
          validateLibrary(state.campaigns);
          for (const c of state.campaigns) {
            const prior=previous.find(row=>row.id===c.id);
            if (prior) {
              runScheduled(prior,c);
              finalizeBattle(prior,c,processMechanisms);
              recordTravelEffects(prior,c);
              logSession(prior,c);
            }
          }
        }
        const json = serialize(state.campaigns, assets);
        const patch = JSON.stringify(changes(previous, state.campaigns));
        if (!save.run(json, state.revision).changes) checkRevision(state.revision, current.get().revision);
        if (patch.length < 524288) {
          journal.push({revision:state.revision+1,patch});
          bytes += patch.length;
          while (bytes>1048576 || journal.length>24) bytes-=journal.shift().patch.length;
        }
        for (const notify of listeners) {
          try {notify(previous,state.campaigns);} catch { /* A closed view cannot roll back a completed save. */ }
        }
        return { revision: state.revision + 1, campaigns: state.campaigns };
      },
      asset: assets.describe,
      exportCampaign(id) {
        const campaign = JSON.parse(read.get().campaigns).find(c => c.id === id);
        check(campaign, 'Campaign not found.', 404);
        return assets.snapshot({ version: 1, campaigns: [campaign] });
      },
      backup() {
        const row = read.get();
        const directory = backupDirectory(file);
        const timestamp = new Date().toISOString().replaceAll(':', '-');
        const name = `campaigns-${timestamp}-r${row.revision}-${randomUUID().slice(0, 8)}.json`;
        const chunks = assets.snapshot({ revision: row.revision, campaigns: JSON.parse(row.campaigns) });
        writeAtomic(join(directory, name), chunks);
        return { revision: row.revision, file: `backups/${name}` };
      },
      close: () => db.close()
    };
    store.checkpoints = openCheckpoints(db,store.read, state=>store.write(state,{restore:true}),checkRevision);
    // Only the app/server starting a host may upgrade old maps. A tool
    // opening the DB for a read must never touch a campaign.
    const marker='age-of-steam-decor-v2';
    if(refreshSteam&&!db.prepare('SELECT enabled FROM host_preferences WHERE name=?').get(marker)){
      const row=read.get();
      if(row.campaigns.includes('"steam-')&&row.campaigns.includes('"atlasTemplate"')){
        try{
          const {refreshSteamLibrary}=await import('./steam-redecorate.mjs');
          refreshSteamLibrary(db,row,save,validateLibrary,marker);
        }catch(error){
          console.warn('Age of Steam map upgrade deferred. Kept the saved library unchanged.',error.message);
        }
      }
    }
    const frontierMarker = 'long-divide-settlements-v1';
    if (refreshFrontier && !db.prepare('SELECT enabled FROM host_preferences WHERE name=?').get(frontierMarker)) {
      const row = read.get();
      if (row.campaigns.includes('"frontier"')) {
        try {
          const {refreshFrontierLibrary} = await import('./frontier-settlement.mjs');
          refreshFrontierLibrary(db,row,save,validateLibrary,frontierMarker);
        } catch (error) {
          console.warn('Long Divide settlement upgrade deferred. Your campaign was preserved.',error.message);
        }
      }
    }
    return store;
  } catch (error) {
    db.close();
    throw error;
  }
}
