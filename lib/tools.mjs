import { randomInt, randomUUID } from 'node:crypto';
import { knownToParty } from '../public/exploration.mjs';
import { knownIdentity, publicEntryId } from '../public/table-share.mjs';
import { changes as diff, applyChanges } from '../public/changes.mjs';
import { studioReads, studioWrites, settings } from '../public/studio-tools.mjs';
import { purposes, means } from '../public/studio-map.mjs';
import { mounts, pace, terrain, weatherTypes } from '../public/world-clock.mjs';
import { mapThemes } from '../public/interiors/generate.mjs';
import { dmTools } from './mcp-dm.mjs';
import { check, checkRevision, ICONS, InputError, isObject, TYPES, validateLibrary } from './state.mjs';

const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const string = (maxLength = 100_000) => ({ type: 'string', maxLength });
const list = (items, maxItems = 200) => ({ type: 'array', items, maxItems });
const choice = values => ({ type: 'string', enum: values });
const boolean = { type: 'boolean' };
const id = { ...string(128), minLength: 1 };
const name = { ...string(300), minLength: 1 };
const type = choice(TYPES);
const audience = { ...choice(['dm', 'players']), description: 'Defaults to dm. Choose players for visible entries and public summaries only.' };
const read = { campaignId: id, audience };
const baseWrite = { campaignId: id, revision: { type: 'integer', minimum: 0, description: 'Latest library revision from a read.' } };
const write = { ...baseWrite, preview: {...boolean, description:'Set true to review without saving. Confirm the returned previewId with apply_preview.'} };
const difficulty = choice(['easy','standard','hard']);
const politics = {groupKey: {...string(300),minLength:1}, delta:{type:'integer',minimum:-100,maximum:100}, reason:string(300)};
const requiredWrite = ['campaignId', 'revision'];
const integer = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const privateRead = { campaignId: id, audience: choice(['dm']) };
const paging = { offset: integer(0, Number.MAX_SAFE_INTEGER), limit: integer(1, 100) };
const floor = { planId: id, floorId: id };
const floorWrite = [...requiredWrite, 'planId', 'floorId'];
const position = { type: 'number', minimum: 0, maximum: 512 };
const sightRange = { type: ['integer', 'null'], minimum: 1, maximum: 36 };
const creatures = list(object({ key: id, count: integer(1, 20) }, ['key', 'count']), 20);
const budget = integer(1, 1_000_000);
const coordinate = { type: ['number', 'null'], minimum: 0, maximum: 100 };
const session = {
  name, date: { ...string(10), description: 'YYYY-MM-DD' }, summary: string(), notes: string(),
  secret: string(), visible: boolean, tags: list(string(500)), status: choice(['Played', 'Planned'])
};
const fields = {
  ...session,
  status: { ...string(100), description: 'Use Active, On hold or Completed for quests. Use Planned or Played for sessions.' },
  maxHp: { type: ['integer', 'null'], minimum: 1, maximum: 99999 },
  ac: { type: ['integer', 'null'], minimum: 0, maximum: 999 },
  objectives: list(object({ text: string(10_000), done: boolean, revealed:boolean }, ['text', 'done'])),
  locationId: { ...string(128), description: 'Existing location ID or an empty string to clear it.' },
  icon: choice(ICONS), mapId: { ...id, description: 'Use main or an existing map ID.' }, x: coordinate, y: coordinate
};

function tool(name, description, properties, required, writable = false) {
  return {
    name, description, inputSchema: object(properties, required),
    annotations: { readOnlyHint: !writable, destructiveHint: writable &&
      !['create_entry', 'link_entries', 'save_session', 'generate_map'].includes(name), openWorldHint: false }
  };
}

export const tools = [
  tool('list_campaigns', 'List local campaigns, IDs and the current library revision. Start here.', {}, []),
  tool('campaign_context', 'Prepare a session with party, unresolved quests, sessions, locations, NPCs, region maps, interiors, combat and DM notes. Choose audience players for a public recap.', read, ['campaignId']),
  tool('search_entries', 'Search entries by text or type. An empty query browses the campaign. DM searches include secrets, notes, tags and objectives.', {
    ...read, query: string(500), type, offset: { type: 'integer', minimum: 0 },
    limit: { type: 'integer', minimum: 1, maximum: 100 }
  }, ['campaignId']),
  tool('get_entry', 'Read an entry by ID, including relationships, location and private material for the DM.', { ...read, entryId: id }, ['campaignId', 'entryId']),
  tool('create_entry', 'Create one entry, hidden by default. For a map pin, supply both x and y as percentages.', {
    ...write, entry: object({ type, ...fields }, ['type', 'name'])
  }, [...requiredWrite, 'entry'], true),
  tool('update_entry', 'Update only the supplied fields. Read get_entry first. Lists replace existing lists. Set both x and y to null to unpin.', {
    ...write, entryId: id, changes: object(fields)
  }, [...requiredWrite, 'entryId', 'changes'], true),
  tool('link_entries', 'Create a directed relationship from one existing entry ID to another.', {
    ...write, from: id, to: id, label: { ...string(500), minLength: 1 }
  }, [...requiredWrite, 'from', 'to', 'label'], true),
  tool('save_session', 'Create a private session plan or recap and link its participants or topics in one save. Set status to Planned for prep. Defaults to Played.', {
    ...write, ...session, relatedEntryIds: list(id)
  }, [...requiredWrite, 'name'], true),
  tool('list_local_maps', 'DM only. Browse saved local maps and floor IDs, dimensions, fog, light and occupant counts. Filter by map or floor name.', {
    ...privateRead, ...paging, query: string(300)
  }, ['campaignId']),
  tool('generate_map', 'Save a new editable map with a reproducible seed. Town themes are river, frost, oasis and forest. Dungeon themes are crypt, arcane, forge and fungal. Levels apply to dungeons. Optional staff start private. Never publishes the map.', {
    ...write, kind: choice(Object.keys(mapThemes)), seed: { ...string(100), minLength: 1 }, name, locationId: id,
    theme: choice(Object.values(mapThemes).flatMap(Object.keys)), size: choice(['small', 'medium', 'large']),
    density: choice(['sparse', 'balanced', 'dense']), levels: integer(1, 5), staff: boolean,
    fog: { ...boolean, default: true, description: 'Cover every floor with manual fog. Set false to start with open floors.' }
  }, [...requiredWrite, 'kind', 'seed'], true),
  tool('inspect_floor', 'DM only. Inspect local objects, including hidden ones. Filter by kind or objectId. Positions use five-foot squares from the top left. Use get_entry for occupant details.', {
    ...privateRead, ...floor, ...paging, objectId: id,
    kind: choice(['room', 'wall', 'floor', 'door', 'window', 'prop', 'token', 'text', 'light', 'passage', 'note'])
  }, ['campaignId', 'planId', 'floorId']),
  tool('edit_floor_object', 'Change a door, light switch or object visibility. Hidden rooms also conceal their contents. Changes can affect a live player view.', {
    ...write, ...floor, objectId: id, doorState: choice(['open', 'closed', 'locked', 'broken']), lit: boolean, hidden: boolean
  }, [...floorWrite, 'objectId'], true),
  tool('place_token', 'DM placement. Move an unlocked token or create a hidden token on this floor. Leaves other floors and the record sharing flag untouched. Pass hidden false explicitly to show a new token. Vision uses squares or null for default.', {
    ...write, ...floor, entryId: id, x: position, y: position, hidden: boolean,
    visionRadius: sightRange, darkvision: sightRange, lightRadius: sightRange
  }, [...floorWrite, 'entryId', 'x', 'y'], true),
  tool('set_floor_exploration', 'Set fog, sight radius in squares, guest control or one rectangular reveal, cover or restore mark. Open shows the whole visible floor. Free allows assigned players to move their own shared character and use nearby unlocked doors. Leaving ask clears pending moves.', {
    ...write, ...floor, mode: choice(['open', 'manual', 'party', 'individual']),
    movement: choice(['dm', 'ask', 'free']), radius: integer(1, 36),
    nightSight: { ...boolean, description: 'In party or individual mode, require light or darkvision beyond adjacent squares.' },
    area: object({ action: choice(['reveal', 'cover', 'restore']), x: integer(0, 511), y: integer(0, 511),
      w: integer(1, 512), h: integer(1, 512) }, ['action', 'x', 'y', 'w', 'h'])
  }, floorWrite, true),
  tool('world_briefing', 'DM only. Calendar, weather, party travel, warrants, standings, pending events and latest journal notes. Paging applies separately to each list.', {
    ...privateRead, ...paging
  }, ['campaignId']),
  tool('estimate_travel', 'DM only. Preview travel time and camps for miles or the most recent explored atlas leg. Does not advance the clock.', {
    ...privateRead, mapId: id, miles: { type: 'number', minimum: 0, maximum: 100000 },
    terrain: choice(Object.keys(terrain)), pace: choice(Object.keys(pace)), mount: choice(Object.keys(mounts))
  }, ['campaignId']),
  tool('set_world', 'Advance minutes or set date and time (HH:MM). Months and days start at 1. Optionally change weather, daily forecasts or lighting. Manual night overrides the current clock until it advances. Due events stay pending.', {
    ...write, advanceMinutes: integer(1, 5183481599), time: string(5), weather: choice(weatherTypes),
    date: object({ year: integer(1, 9999), month: integer(1, 12), day: integer(1, 30) }, ['year', 'month', 'day']),
    night: boolean, clockLighting: boolean, dailyWeather: boolean
  }, requiredWrite, true),
  tool('inspect_treasury', 'DM only. Inspect party, character, merchant and chest accounts, pending request count and recent transactions. Supply accountId for its inventory, including secrets. Balances and prices use copper.', {
    ...privateRead, ...paging, accountId: { ...string(133), minLength: 1 }
  }, ['campaignId']),
  tool('plan_encounter', 'DM only. Find groups within a raw XP target, optionally filtered by bestiary query. Supply creatures to also estimate a mixed group. Does not change the campaign.', {
    ...privateRead, budget, query: string(200), maxCreatures: integer(1, 20), limit: integer(1, 100), creatures
  }, ['campaignId', 'budget']),
  tool('add_encounter', 'Roll initiative and add existing entryIds and/or up to 20 private bestiary creatures. Use plan_encounter first and provide a budget for new creatures. Preserves existing combatants.', {
    ...write, budget, creatures, entryIds: list(id, 20)
  }, requiredWrite, true),
  tool('manage_combat', 'Move to the next or previous turn, select actorId with set_turn, or update one actorId. Negative hpDelta deals damage to temporary HP first. A supplied conditions list replaces prior conditions.', {
    ...write, action: choice(['next', 'previous', 'set_turn', 'update']), actorId: id,
    changes: object({ hpDelta: integer(-9999999, 9999999), temporary: integer(0, 9999999), exhaustion: integer(0, 6),
      initiative: { type: 'number', minimum: -9999, maximum: 9999 }, concealed: boolean, focus: string(120),
      success: integer(0, 3), failure: integer(0, 3), conditions: list(string(500), 50) })
  }, [...requiredWrite, 'action'], true),
  tool('inspect_continuity','DM only. Flag conflicting records, stale plans, broken links, unresolved quests, promises and session reminders. Optional text filter.',
    {...privateRead,query:string(300)},['campaignId']),
  tool('campaign_history','DM only. Find cited history across sessions, world log, NPC memories, session events and the codex. Optional linked entry and text filters.',
    {...privateRead,query:string(300),entryId:id,limit:integer(1,100)},['campaignId']),
  tool('prepare_session','DM only. Plan a timed session around a goal, place and optional entry with contacts, open threads and deadlines.',
    {...privateRead,locationId:id,entryId:id,minutes:integer(15,720),goal:string(500)},['campaignId']),
  tool('suggest_scene_encounter','DM only. Suggest a local encounter and alternatives based on location, hour, weather, party HP, levels and remaining ability percentage.',
    {...privateRead,locationId:id,difficulty,reserves:integer(0,100)},['campaignId']),
  tool('improvise_npc','DM only. Draft dialogue from an NPC’s role, voice, job, memories and party standing. Review for spoilers.',
    {...privateRead,npcId:id,question:string(500)},['campaignId','npcId']),
  tool('inspect_map_connectivity','DM only. Inspect rooms, doors, exits and misplaced objects. Reachability is a grid estimate with doors open.',
    {...privateRead,...floor},['campaignId','planId','floorId']),
  tool('simulate_politics','DM only. Estimate the effects of a nonzero reputation shift on a group, related kingdoms, prices and contacts. Use a group key from world_briefing.',
    {...privateRead,...politics},['campaignId','groupKey','delta']),
  tool('apply_consequences','Preview a political shift and related reputation changes. Use apply_preview after approval.',
    {...baseWrite,...politics},[...requiredWrite,'groupKey','delta'],true),
  tool('extend_dungeon','Preview a connected, fogged floor and a hidden staircase on the source floor. Keep all existing geometry. Confirm with apply_preview.',
    {...baseWrite,...floor,name},floorWrite,true),
  tool('furnish_building','Preview furniture in empty rooms on one floor, with optional roomId. Existing objects are preserved. Confirm with apply_preview.',
    {...baseWrite,...floor,roomId:id,purpose:choice(Object.keys(purposes)),wealth:choice(means)},[...floorWrite,'purpose','wealth'],true),
  tool('generate_loot','Preview rolled items and coins in a closed chest. Infer theme from location unless specified. Confirm the exact roll with apply_preview.',
    {...baseWrite,locationId:id,theme:choice(Object.keys(settings)),name,difficulty},requiredWrite,true),
  tool('record_promise','Preview a private, trackable quest for a commitment or loose end. Optionally link a source entry. Confirm with apply_preview.',
    {...baseWrite,name,kind:choice(['Promise','Loose end']),body:{...string(3000),minLength:1},entryId:id},[...requiredWrite,'name','body'],true),
  tool('apply_preview','Save an approved preview from this MCP process, once, at its original revision. Returns a host checkpoint ID for recovery.',
    {...baseWrite,previewId:id},[...requiredWrite,'previewId'],true),
  tool('roll_dice', 'Roll a local dice expression such as d20, 2d6+3 or 1d8-1. Maximum 100 dice and 10000 sides.', {
    expression: string(40)
  }, ['expression'])
];

// Keep validation in sync with the small JSON Schema subset advertised above.
function validate(value, schema, path = 'arguments') {
  const kinds = [schema.type].flat();
  const kind = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  check(kinds.includes(kind) || (kinds.includes('integer') && Number.isSafeInteger(value)), `Invalid type for ${path}.`);
  if (schema.enum) check(schema.enum.includes(value), `Invalid ${path}. Choose from ${schema.enum.join(', ')}.`);
  if (kind === 'string') {
    check(value.trim().length >= (schema.minLength ?? 0) && value.length <= (schema.maxLength ?? Infinity),
      `Invalid length for ${path}.`);
  } else if (kind === 'number') {
    check(Number.isFinite(value) && value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity),
      `${path} is out of range.`);
  } else if (kind === 'array') {
    check(value.length <= schema.maxItems, `Too many items in ${path}.`);
    value.forEach((item, index) => validate(item, schema.items, `${path}[${index}]`));
  } else if (kind === 'object') {
    for (const key of schema.required) check(Object.hasOwn(value, key), `Missing ${path}.${key}.`);
    for (const [key, child] of Object.entries(value)) {
      check(Object.hasOwn(schema.properties, key), `Unknown field in ${path}.`);
      validate(child, schema.properties[key], `${path}.${key}`);
    }
  }
}

function roll(expression) {
  const match = /^(\d{0,3})d(\d{1,5})([+-]\d{1,5})?$/i.exec(expression.replaceAll(' ', ''));
  check(match, 'Expected one dice expression such as 2d6+3.');
  const count = Number(match[1] || 1), sides = Number(match[2]), modifier = Number(match[3] || 0);
  check(count >= 1 && count <= 100 && sides >= 2 && sides <= 10000, 'Use 1–100 dice with 2–10000 sides.');
  const rolls = Array.from({ length: count }, () => randomInt(1, sides + 1));
  return { expression, rolls, modifier, total: rolls.reduce((sum, n) => sum + n, modifier) };
}

function addEntry(campaign, fields) {
  const defaults = {
    quest: { status: 'Active', objectives: [] },
    session: { status: 'Planned', date: '' },
    location: { icon: 'pin', mapId: 'main' }
  };
  const entry = {
    id: randomUUID(), summary: '', notes: '', secret: '', visible: false, tags: [],
    ...defaults[fields.type], ...fields
  };
  campaign.entries.push(entry);
  return entry;
}

function addLink(campaign, from, to, label) {
  check(!campaign.links.some(link => link.from === from && link.to === to && link.label === label),
    'That relationship already exists.');
  const link = { id: randomUUID(), from, to, label };
  campaign.links.push(link);
  return link;
}

function checkEntry(entry) {
  if (entry.type === 'session') {
    check(['Planned', 'Played'].includes(entry.status), 'Use Planned or Played for a session.');
    if (entry.date) {
      const date = new Date(entry.date);
      check(/^\d{4}-\d{2}-\d{2}$/.test(entry.date) && Number.isFinite(date.getTime())
        && date.toISOString().slice(0, 10) === entry.date, 'Use a valid YYYY-MM-DD session date.');
    }
  }
  if (entry.type === 'quest') {
    check(['Active', 'On hold', 'Completed'].includes(entry.status), 'Use Active, On hold or Completed for a quest.');
  }
}

function edit(campaign, name, args) {
  if (name === 'link_entries') return { link: addLink(campaign, args.from, args.to, args.label) };
  let entry;
  if (name === 'create_entry') {
    entry = addEntry(campaign, args.entry);
  } else if (name === 'update_entry') {
    entry = campaign.entries.find(item => item.id === args.entryId);
    check(entry, 'Entry not found.');
    check(Object.keys(args.changes).length, 'Supply at least one change.');
    Object.assign(entry, args.changes);
  } else if (name === 'save_session') {
    const { campaignId, revision, relatedEntryIds = [], ...fields } = args;
    entry = addEntry(campaign, { type: 'session', status: 'Played', ...fields });
    for (const id of new Set(relatedEntryIds)) addLink(campaign, entry.id, id, 'Features');
  }
  checkEntry(entry);
  return { entryId: entry.id, type: entry.type, name: entry.name, visible: entry.visible };
}

const clip = (value, limit = 500) => value.length <= limit ? value : value.slice(0, limit) + '…';
const brief = ({ id, name, type, status, summary, visible, date, locationId }) =>
  ({ id, name, type, status, summary: clip(summary), visible, date, locationId });
function publicEntry(e) {
  const {name,type,summary} = knownIdentity(e);
  const entry = {id:publicEntryId(e), name, type, summary};
  const shown = type==='quest' && e.objectives?.filter(o=>o.revealed===true);
  if (shown?.length) entry.objectives=shown.map(({text,done})=>({text,done}));
  return entry;
}

function inspect(c, name, args) {
  // Filter and project before searching or selecting, so hidden text cannot
  // affect results, counts or lookups in the players view.
  const players = args.audience === 'players';
  const entries = players ? c.entries.filter(e => knownToParty(c,e)).map(publicEntry) : c.entries;
  const card = players ? e => ({ ...e, summary: clip(e.summary) }) : brief;
  if (name === 'get_entry') {
    const entry = entries.find(e => e.id === args.entryId);
    check(entry, 'Entry not found.');
    if (players) return { entry };
    const { portrait, ...details } = entry;
    const names = new Map(entries.map(e => [e.id, e.name]));
    const links = c.links.filter(l => l.from === entry.id || l.to === entry.id)
      .map(l => ({ ...l, fromName: names.get(l.from), toName: names.get(l.to) }));
    const atLocation = entries.filter(e => e.locationId === entry.id).map(({ id, type, name }) => ({ id, type, name }));
    return { entry: details, hasPortrait: Boolean(portrait) || Number.isInteger(entry.face), location: names.get(entry.locationId), atLocation, links };
  }
  if (name === 'search_entries') {
    const { query = '', type, offset = 0, limit = 25 } = args;
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hits = entries.filter(e => {
      if (type && e.type !== type) return false;
      if (!terms.length) return true;
      const values = [e.name, e.summary, e.type];
      if (players) values.push(...(e.objectives || []).map(o=>o.text));
      if (!players) values.push(e.notes, e.secret, e.role, e.skills, e.actions, e.status, e.date, ...e.tags, ...(e.objectives ?? []).map(o => o.text));
      const text = values.join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    }).sort((a, b) => a.name.localeCompare(b.name));
    return { total: hits.length, offset, entries: hits.slice(offset, offset + limit).map(card) };
  }
  const byType = type => entries.filter(e => e.type === type);
  const sessions = byType('session');
  const quests = byType('quest');
  const overview = {
    party: byType('character').slice(0, 30).map(card),
    locations: byType('location').slice(0, 30).map(card),
    npcs: byType('npc').slice(0, 30).map(card)
  };
  if (players) return { ...overview, quests: quests.slice(0, 30).map(card), sessions: sessions.slice(-5).map(card) };
  sessions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return {
    name: c.name, notes: clip(c.notes, 10_000), tracker: c.tracker,
    maps: [{ id: 'main', name: c.region }, ...(c.maps ?? []).map(({ id, name }) => ({ id, name }))],
    counts: Object.fromEntries(TYPES.map(type => [type, byType(type).length])),
    ...overview, combat: c.combat,
    interiors: (c.interiors ?? []).slice(0, 40).map(b => ({
      id: b.id, name: b.name, locationId: b.locationId, width: b.width, height: b.height,
      floors: b.floors.slice(0, 20).map(f => ({
        id: f.id, name: f.name, rooms: f.objects.filter(o => o.kind === 'room').length,
        occupants: f.objects.filter(o => o.kind === 'token').slice(0, 30).map(o => o.entryId)
      }))
    })),
    openQuests: quests.filter(e => e.status !== 'Completed').slice(0, 30)
      .map(e => ({ ...brief(e), objectives: e.objectives })),
    plannedSessions: sessions.filter(e => e.status === 'Planned').reverse().slice(0, 5).map(brief),
    recentSessions: sessions.filter(e => e.status !== 'Planned').slice(0, 5).map(brief)
  };
}

// Store only the proposed edits, never a second campaign. A preview is scoped
// to one open database, revision and campaign and has a short bounded life.
const previews = new WeakMap();
function pending(store) {
  if (!previews.has(store)) previews.set(store,new Map());
  const cache=previews.get(store);
  for (const [key,p] of cache) if (p.expires < Date.now()) cache.delete(key);
  return cache;
}
function previewResult(store, name, campaignId, revision, result, edits) {
  const cache=pending(store), previewId=randomUUID();
  const bytes=Buffer.byteLength(JSON.stringify([edits,result]));
  check(bytes<=32*1024*1024,'The proposed change is too large to preview. Make a smaller edit.');
  let total=bytes;
  for (const row of cache.values()) total+=row.bytes;
  while(cache.size>=8 || total>32*1024*1024) {
    const first=cache.keys().next().value;
    total-=cache.get(first).bytes;
    cache.delete(first);
  }
  cache.set(previewId,{name,campaignId,revision,edits,result,expires:Date.now()+15*60*1000,bytes});
  const modifications=edits.slice(0,80).map(edit=>{
    const [path,value,removed,added]=edit;
    if (edit.length===1) return {path,remove:true};
    if (edit.length===4) return {path,start:value,removed,added:added.length,sample:clip(JSON.stringify(added),400)};
    return {path,value:clip(JSON.stringify(value),400)};
  });
  return {campaignId,revision,...structuredClone(result),preview:true,previewId,tool:name,modifications,
    editCount:edits.length,review:'Review this proposal with the DM. Use apply_preview within 15 minutes to save the exact result.'};
}

export function callTool(store, name, args = {}) {
  const spec = tools.find(t => t.name === name);
  check(spec && isObject(args), 'Invalid tool name or arguments.');
  if (spec.inputSchema.properties.audience?.enum.length===1 && args.audience != null)
    check(args.audience==='dm','Invalid audience. This tool is DM only.');
  validate(args, spec.inputSchema);
  if (name === 'roll_dice') return roll(args.expression);
  const state = store.read();
  const { revision, campaigns } = state;
  if (name === 'list_campaigns') {
    return { revision, campaigns: campaigns.map(c => ({ id: c.id, name: c.name, region: c.region, entries: c.entries.length })) };
  }
  const index = campaigns.findIndex(c => c.id === args.campaignId);
  const campaign = campaigns[index];
  check(campaign, 'Campaign not found.');
  const readonly = spec.annotations.readOnlyHint;
  if (!readonly) checkRevision(args.revision, revision);
  const preview = !readonly && (args.preview===true || Object.hasOwn(studioWrites,name));
  if (Object.hasOwn(args,'preview')) { args={...args}; delete args.preview; }
  const target=preview ? structuredClone(campaign) : campaign;
  const helpers=Object.hasOwn(dmTools,name)?dmTools:readonly?studioReads:studioWrites;
  let changes, operation=name;
  if (name==='apply_preview') {
    const p=pending(store).get(args.previewId);
    check(p && p.revision===revision && p.campaignId===campaign.id,'Preview unavailable or outdated. Review a new proposal.',409);
    campaigns[index]=applyChanges(campaign,p.edits);
    changes=p.result;
    operation=p.name;
  } else if (Object.hasOwn(helpers, name)) {
    // Shared app helpers report invalid user choices with plain Error.
    // Keep storage and unexpected programming errors outside that boundary.
    try {
      changes = helpers[name](target, args);
    } catch (error) {
      if (error.constructor === Error) throw new InputError(error.message);
      throw error;
    }
  } else changes = readonly ? inspect(target, name, args) : edit(target, name, args);
  if (readonly) return { revision, campaignId: campaign.id, ...changes };
  validateLibrary([campaigns[index]===campaign ? target : campaigns[index]]);
  if (preview) return previewResult(store,name,campaign.id,revision,changes,diff(campaign,target));
  const checkpoint=store.checkpoints?.({action:'save',campaignId:campaign.id,revision,label:'Before MCP · '+operation});
  const saved = store.write(state);
  previews.delete(store);
  return { revision: saved.revision, campaignId: campaign.id, ...changes,
    ...(checkpoint && {checkpointId:checkpoint.id,rollback:'Close the table and restore in host Settings → Checkpoints.'}) };
}
