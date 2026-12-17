import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { InputError, openStore } from '../lib/state.mjs';
import { callTool } from '../lib/tools.mjs';
import { createCampaignServer } from '../server.mjs';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lVN4AAAAASUVORK5CYII=';
const pngBytes = Buffer.from(png.split(',')[1], 'base64');
const pngPath = '/api/assets/' + createHash('sha256').update(pngBytes).digest('hex') + '.png';
const empty = () => ({ ...fixture(), entries: [], links: [], maps: [], map: '' });
const fixture = () => ({
  id: 'home', name: 'Test campaign', region: 'Bay', map: '/art/test.png',
  maps: [{ id: 'west', name: 'West', image: png }], notes: 'DM notebook',
  entries: [
    { id: 'gate', type: 'location', mapId: 'west', x: 0, y: 100, name: 'Gate', summary: 'The old gate',
      visible: true, notes: 'DM knows', secret: 'Whisper', tags: ['DM clue'], custom: { flag: true } },
    { id: 'spy', type: 'npc', name: 'Hidden spy', locationId: 'gate', visible: false, summary: 'Do not reveal',
      tags: [], notes: '', secret: '', portrait: png },
    { id: 'task', type: 'quest', name: 'Get inside', status: 'Active', visible: true, summary: 'Open the door',
      notes: '', secret: '', tags: [], objectives: [{ text: 'Find the DM key', done: false }] }
  ],
  links: [{ id: 'link', from: 'spy', to: 'gate', label: 'DM relationship' }],
  combat: { round: 1, turn: 0, combatants: [
    { id: 'c', name: 'DM monster', hp: 5, maxHp: 8, initiative: 10, ac: 14, conditions: ['Prone'] }
  ] },
  calendar: { day: 5 }, tracker: { chapter: 'DM only' }
});

function normalized() {
  const c = fixture();
  c.maps[0].image = c.entries[1].portrait = pngPath;
  return c;
}

async function setup(t, seed = fixture) {
  const dir = mkdtempSync(join(tmpdir(), 'lorekeep-test-'));
  const file = join(dir, 'test.sqlite');
  const store = await openStore({ file, seed });
  const cleanup = [() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }), () => store.close()];
  t.after(async () => { for (const close of cleanup.reverse()) await close(); });
  return { dir, file, store, cleanup, env: { ...process.env, DND_DB_PATH: file } };
}

async function httpServer(ctx) {
  const root = join(ctx.dir, 'public');
  mkdirSync(root);
  writeFileSync(join(root, 'index.html'), '<h1>Test</h1>');
  writeFileSync(join(root, 'app.mjs'), 'export const ok = true;');
  writeFileSync(join(root, '.hidden.mjs'), 'private');
  writeFileSync(join(ctx.dir, 'private.mjs'), 'private');
  const server = await createCampaignServer(ctx.store, root);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  ctx.cleanup.push(() => new Promise(resolve => server.close(resolve)));
  const { port } = server.address();
  return (path, method = 'GET', body, headers = {}) => new Promise((resolve, reject) => {
    if (body && typeof body !== 'string') {
      body = JSON.stringify(body);
      headers['Content-Type'] = 'application/json';
    }
    const req = request({ hostname: '127.0.0.1', port, path, method, headers, agent: false }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const bytes = Buffer.concat(chunks), text = bytes.toString();
        resolve({
          status: res.statusCode, headers: res.headers, text, bytes,
          json: text && res.headers['content-type']?.includes('application/json') ? JSON.parse(text) : null
        });
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}

test('independent connections preserve extension fields, reject stale writes and survive a restart', async t => {
  const { store, file, cleanup } = await setup(t);
  const other = await openStore({ file, seed: () => assert.fail('Unexpected reseed') });
  const a = store.read(), b = other.read();
  assert.deepEqual(a.campaigns, [normalized()]);
  a.campaigns[0].name = 'Renamed';
  const saved = store.write(a);
  assert.equal(saved.revision, 2);
  assert.throws(() => other.write(b), error => error.status === 409 && error.revision === 2);
  assert.deepEqual(other.read(), saved);
  other.close();
  cleanup.pop()();
  const reopened = await openStore({ file, seed: () => assert.fail('Unexpected reseed') });
  cleanup.push(() => reopened.close());
  assert.deepEqual(reopened.read(), saved);
});

test('invalid images, IDs, references, stats and nested data leave the saved revision untouched', async t => {
  const { store } = await setup(t);
  for (const mutate of [
    c => { c.entries.push(c.entries[0]); },
    c => { c.map = 'https://example.org/remote.jpg'; },
    c => { c.map = '/api/assets/' + 'a'.repeat(64) + '.png'; },
    c => { c.map = '/api/assets/missing.png'; },
    c => { c.maps[0].image = '../private.png'; },
    c => { c.maps[0].id = 'main'; },
    c => { c.entries[0].mapId = 'missing'; },
    c => { c.entries[0].x = 101; },
    c => { c.entries[1].portrait = 'data:image/jpeg;base64,AAAA'; },
    c => { c.entries[1].maxHp = 0; },
    c => { c.entries[1].ac = 3.5; },
    c => { c.entries[1].locationId = 'task'; },
    c => { c.links[0].from = 'missing'; },
    c => { c.combat.turn = 1; },
    c => { c.combat.combatants[0].hp = null; },
    c => { c.entries[2].objectives[0].done = 'yes'; },
    c => { c.extra = JSON.parse('{"__proto__":{}}'); }
  ]) {
    const snapshot = store.read();
    mutate(snapshot.campaigns[0]);
    assert.throws(() => store.write(snapshot), InputError);
  }
  assert.deepEqual(store.read(), { revision: 1, campaigns: [normalized()] });
});

test('HTTP restricts static files, hosts, origins, media types and methods', async t => {
  const send = await httpServer(await setup(t));
  assert.equal((await send('/')).text, '<h1>Test</h1>');
  assert.match((await send('/app.mjs?v=1')).headers['content-type'], /javascript/);
  for (const path of ['/private.mjs', '/../private.mjs', '/%2e%2e%2fprivate.mjs',
    '/%2e%2e%5cprivate.mjs', '/.hidden.mjs', '/test.sqlite', '/app.mjs%3a%3a$DATA']) {
    assert.equal((await send(path)).status, 404, path);
  }
  for (const headers of [{ Host: 'spoofed.example' }, { Origin: 'https://example.org' },
    { Origin: 'null' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
    assert.equal((await send('/api/state', 'GET', null, headers)).status, 403);
  }
  assert.equal((await send('/api/state', 'PUT', '{}')).status, 415);
  assert.equal((await send('/api/state', 'PUT', '{', { 'Content-Type': 'application/json' })).status, 400);
  assert.equal((await send('/api/state', 'DELETE')).status, 405);
  assert.equal((await send('/api/backup', 'GET')).status, 405);
  assert.equal((await send('/api/backup', 'POST', { path: '../private' })).status, 400);
  assert.equal((await send('/api/backup', 'POST', { payload: 'a'.repeat(1_048_576) })).status, 413);
  assert.deepEqual((await send('/api/health')).json, { ok: true, revision: 1 });
});

test('HTTP handles embedded maps, concurrent revisions, cheap sync checks and private backups', async t => {
  const ctx = await setup(t);
  const send = await httpServer(ctx);
  const state = (await send('/api/state')).json;
  assert.deepEqual(state, ctx.store.read());
  const c = state.campaigns[0];
  c.map = png;
  const writes = await Promise.all(['One', 'Two'].map(name =>
    send('/api/state', 'PUT', { ...state, campaigns: [{ ...c, name }] })));
  assert.deepEqual(writes.map(r => r.status).sort(), [200, 409]);
  assert.equal(writes.find(r => r.status === 409).json.revision, 2);
  const saved = writes.find(r => r.status === 200).json;
  assert.deepEqual(saved, ctx.store.read());
  const head = await send('/api/state', 'HEAD');
  assert.equal(head.text, '');
  assert.equal(head.headers['x-revision'], '2');
  assert.equal((await send('/api/health')).json.revision, 2);
  const backup = (await send('/api/backup', 'POST', {})).json;
  assert.deepEqual(JSON.parse(readFileSync(join(ctx.dir, backup.file), 'utf8')), {
    revision: 2, campaigns: [{ ...fixture(), name: saved.campaigns[0].name, map: png }]
  });
  assert.equal((await send('/' + backup.file)).status, 404);
});

test('one hashed image serves multiple references and survives metadata-only saves without a rewrite', async t => {
  const ctx = await setup(t);
  const send = await httpServer(ctx);
  const response = await send(pngPath);
  assert.equal(response.status, 200);
  assert.equal(response.headers['content-type'], 'image/png');
  assert.deepEqual(response.bytes, pngBytes);
  assert.equal((await send(pngPath, 'HEAD')).headers['content-length'], String(pngBytes.length));
  assert.equal((await send(pngPath, 'PUT', {})).status, 405);
  assert.equal((await send(pngPath.replace('.png', '.jpg'))).status, 404);
  assert.equal((await send('/api/assets/../test.sqlite')).status, 404);
  assert.equal((await send(pngPath, 'GET', null, { Origin: 'https://other.invalid' })).status, 403);
  const directory = join(ctx.dir, 'assets');
  const [name] = readdirSync(directory);
  const before = statSync(join(directory, name));
  const state = ctx.store.read();
  state.campaigns[0].map = png;
  const result = await send('/api/state', 'PUT', state);
  assert.equal(result.json.campaigns[0].map, pngPath);
  assert.doesNotMatch(result.text, /data:image/);
  const next = result.json;
  next.campaigns[0].combat.round++;
  ctx.store.write(next);
  assert.deepEqual(readdirSync(directory), [name]);
  assert.equal(statSync(join(directory, name)).mtimeMs, before.mtimeMs);
  assert.doesNotMatch(JSON.stringify(ctx.store.read()), /data:image/);
  assert.doesNotMatch(JSON.stringify(callTool(ctx.store, 'campaign_context', { campaignId: 'home' })), /data:image/);
});

test('export and backup embed uploads for a different DB, with no reliance on source files', async t => {
  const source = await setup(t, empty);
  const send = await httpServer(source);
  const jpeg = 'data:image/jpeg;base64,' + Buffer.from([255, 216, 255, 224, 0, 0]).toString('base64');
  const webp = 'data:image/webp;base64,' + Buffer.from('RIFF1234WEBPdata').toString('base64');
  const c = fixture();
  // Deliberately reverse member order to catch image placeholders being swapped.
  const campaign = { entries: c.entries, ...c, map: jpeg, notes: pngPath };
  campaign.entries[1].portrait = webp;
  const initial = { revision: 1, campaigns: [campaign, { ...empty(), id: 'other' }] };
  const saved = await send('/api/state', 'PUT', initial);
  assert.equal(saved.status, 200);
  assert.match(saved.json.campaigns[0].map, /\.jpg$/);
  assert.match(saved.json.campaigns[0].entries[1].portrait, /\.webp$/);
  const exported = await send('/api/export/home');
  assert.equal(exported.status, 200);
  assert.match(exported.headers['content-disposition'], /attachment.*lorekeep-home\.json/);
  assert.deepEqual(exported.json, { version: 1, campaigns: [campaign] });
  assert.equal((await send('/api/export/missing')).status, 404);
  assert.equal((await send('/api/export/home', 'POST', {})).status, 405);
  const destination = await setup(t, empty);
  const target = await httpServer(destination);
  const imported = await target('/api/state', 'PUT', { revision: 1, campaigns: exported.json.campaigns });
  assert.deepEqual(imported.json.campaigns, [saved.json.campaigns[0]]);
  assert.deepEqual((await target(pngPath)).bytes, pngBytes);

  const backup = source.store.backup();
  const recovered = await setup(t, empty);
  mkdirSync(join(recovered.dir, 'backups'));
  copyFileSync(join(source.dir, backup.file), join(recovered.dir, backup.file));
  execFileSync(process.execPath, [fileURLToPath(new URL('../lib/backups.mjs', import.meta.url)),
    'restore', backup.file.split('/').at(-1)], { env: recovered.env, stdio: 'pipe' });
  assert.deepEqual(recovered.store.read(), saved.json);
  assert.equal(readdirSync(join(recovered.dir, 'assets')).length, 3);
  assert.deepEqual(readFileSync(recovered.store.asset(pngPath).path), pngBytes);
});

test('legacy inline state migrates once and a failed backup publishes no partial archive', async t => {
  const ctx = await setup(t, empty);
  ctx.cleanup.pop()();
  const db = new DatabaseSync(ctx.file);
  db.prepare('UPDATE library SET campaigns = ?').run(JSON.stringify([fixture()]));
  db.exec('PRAGMA user_version = 0');
  db.close();
  const migrated = await openStore({ file: ctx.file });
  ctx.cleanup.push(() => migrated.close());
  assert.deepEqual(migrated.read(), { revision: 2, campaigns: [normalized()] });
  const other = await openStore({ file: ctx.file });
  ctx.cleanup.push(() => other.close());
  assert.equal(other.revision(), 2);
  writeFileSync(migrated.asset(pngPath).path, 'damaged');
  assert.throws(() => migrated.backup(), /damaged/);
  assert.deepEqual(readdirSync(join(ctx.dir, 'backups')), []);
});

test('CLI restores a validated local backup with a fresh revision and a copy of the previous state', async t => {
  const { store, env } = await setup(t);
  const script = fileURLToPath(new URL('../lib/backups.mjs', import.meta.url));
  const run = (...args) => execFileSync(process.execPath, [script, ...args], { env, encoding: 'utf8', stdio: 'pipe' }).trim();
  run('create');
  const name = run('list');
  assert.match(name, /^campaigns-.*\.json$/);
  const state = store.read();
  state.campaigns[0].name = 'Revised';
  store.write(state);
  assert.throws(() => run('restore', '../' + name));
  assert.equal(store.revision(), 2);
  run('restore', name);
  assert.deepEqual(store.read(), { revision: 3, campaigns: [normalized()] });
  const files = run('list').split(/\r?\n/);
  assert.equal(files.length, 2);
  run('restore', files.find(file => file !== name));
  assert.equal(store.read().campaigns[0].name, 'Revised');
  assert.equal(store.revision(), 4);
});

test('DM queries find private notes while player projections hide private fields and matches', async t => {
  const { store } = await setup(t);
  const query = (name, args = {}) => callTool(store, name, { campaignId: 'home', ...args });
  assert.equal(query('search_entries', { query: 'Whisper gate' }).total, 1);
  assert.equal(query('campaign_context').openQuests[0].objectives.length, 1);
  assert.equal(query('campaign_context').tracker.chapter, 'DM only');
  assert.equal(query('get_entry', { entryId: 'spy' }).location, 'Gate');
  assert.equal(query('get_entry', { entryId: 'gate' }).atLocation[0].id, 'spy');
  assert.equal(query('get_entry', { entryId: 'spy' }).entry.portrait, undefined);
  const players = { audience: 'players' };
  assert.equal(query('search_entries', { ...players, type: 'location' }).total, 0);
  assert.throws(() => query('get_entry', { ...players, entryId: 'gate' }), /not found/);
  const discovered = store.read();
  const west = discovered.campaigns.find(c => c.id === 'home').maps.find(m => m.id === 'west');
  west.exploration = { aspect: 1.5, trail: [{ x: 0, y: 100, radius: 24, link: false }], known: ['gate'], image: png };
  store.write(discovered);
  assert.equal(query('search_entries', { ...players, query: 'Whisper' }).total, 0);
  assert.throws(() => query('get_entry', { ...players, entryId: 'spy' }), /not found/);
  const views = [query('search_entries', players), query('get_entry', { ...players, entryId: 'gate' }),
    query('campaign_context', players)];
  assert.doesNotMatch(JSON.stringify(views), /DM|Whisper|Hidden spy|Do not reveal|secret|custom|tags/);
  assert.equal(views[0].total, 2);
  assert.equal(views[1].entry.summary, 'The old gate');
  assert.equal(views[2].locations[0].name, 'Gate');
  assert.equal(views[2].npcs.length, 0);
});

test('tool changes validate all related IDs, preserve extensions and either commit together or fail', async t => {
  const { store } = await setup(t);
  const write = (name, args) => callTool(store, name, { campaignId: 'home', revision: store.revision(), ...args });
  assert.throws(() => write('save_session', { name: 'Plan', relatedEntryIds: ['gate', 'absent'] }), /relationship/);
  assert.throws(() => write('save_session', { name: 'Plan', date: '2026-02-29' }), /date/);
  assert.throws(() => write('update_entry', { entryId: 'gate', changes: { id: 'tamper' } }), /Unknown field/);
  assert.throws(() => write('create_entry', { entry: { name: 'A', type: 'location', x: 5 } }), /coordinates/);
  assert.equal(store.revision(), 1);
  const place = write('create_entry', { entry: { name: 'Harbor', type: 'location', mapId: 'west', x: 12, y: 40 } });
  assert.equal(place.visible, false);
  write('update_entry', { entryId: 'gate', changes: { notes: 'Changed' } });
  write('link_entries', { from: 'gate', to: place.entryId, label: 'Faces' });
  const plan = write('save_session', {
    name: 'Plan', status: 'Planned', date: '2028-02-29', relatedEntryIds: ['gate', place.entryId]
  });
  const c = store.read().campaigns[0];
  assert.deepEqual(c.entries[0].custom, { flag: true });
  assert.equal(c.entries[0].notes, 'Changed');
  assert.equal(c.links.filter(l => l.from === plan.entryId).length, 2);
  assert.equal(plan.revision, 5);
  assert.equal(callTool(store, 'campaign_context', { campaignId: 'home' }).plannedSessions[0].id, plan.entryId);
  const result = callTool(store, 'roll_dice', { expression: '2d6 + 3' });
  assert.equal(result.rolls.length, 2);
  assert.ok(result.total >= 5 && result.total <= 15);
  assert.throws(() => callTool(store, 'roll_dice', { expression: '101d20' }), InputError);
});

test('real MCP stdio process shares SQLite with HTTP and rejects both directions of stale writes', { timeout: 15_000 }, async t => {
  const ctx = await setup(t);
  const send = await httpServer(ctx);
  const child = spawn(process.execPath, [fileURLToPath(new URL('../mcp.mjs', import.meta.url))], {
    cwd: ctx.dir, env: ctx.env, windowsHide: true
  });
  const exit = once(child, 'close');
  ctx.cleanup.push(async () => { if (child.exitCode === null) child.kill(); await exit; });
  const output = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let errors = '';
  child.stderr.on('data', data => { errors += data; });
  const read = async () => {
    const line = await output.next();
    assert.ok(!line.done, errors || 'Unexpected end of output');
    return JSON.parse(line.value);
  };
  let id = 0;
  const rpc = async (method, params = {}) => {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) + '\n');
    const result = await read();
    assert.equal(result.id, id);
    return result;
  };
  const call = async (name, args = {}) => {
    const response = await rpc('tools/call', { name, arguments: args });
    assert.equal(response.error, undefined);
    return { data: JSON.parse(response.result.content[0].text), failed: response.result.isError };
  };
  child.stdin.write('{\n');
  assert.equal((await read()).error.code, -32700);
  assert.equal((await rpc('tools/list')).error.code, -32002);
  const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  assert.equal(init.result.protocolVersion, '2025-06-18');
  child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  assert.ok((await rpc('tools/list')).result.tools.some(item => item.name === 'save_session'));
  assert.equal((await rpc('tools/call', { name: 'unknown' })).error.code, -32602);
  assert.equal((await call('list_campaigns')).data.campaigns[0].id, 'home');
  const stale = (await send('/api/state')).json;
  const args = { campaignId: 'home', revision: stale.revision, entry: { type: 'npc', name: 'Éowen', maxHp: 14, ac: 13 } };
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'tools/call', params: { name: 'create_entry', arguments: args } }) + '\n');
  const create = await call('create_entry', args);
  assert.equal(create.failed, false);
  assert.equal(create.data.revision, 2);
  assert.equal((await send('/api/state', 'PUT', stale)).status, 409);
  const fresh = (await send('/api/state')).json;
  assert.equal(fresh.campaigns[0].entries.at(-1).name, 'Éowen');
  assert.equal(fresh.campaigns[0].entries.at(-1).maxHp, 14);
  assert.equal(fresh.campaigns[0].entries.at(-1).ac, 13);
  fresh.campaigns[0].notes = 'Saved in browser';
  assert.equal((await send('/api/state', 'PUT', fresh)).status, 200);
  const conflict = await call('update_entry', {
    campaignId: 'home', revision: 2, entryId: create.data.entryId, changes: { name: 'Stale' }
  });
  assert.equal(conflict.failed, true);
  assert.equal(conflict.data.revision, 3);
  assert.equal((await call('campaign_context', { campaignId: 'home' })).data.notes, 'Saved in browser');
  child.stdin.end();
  assert.equal((await exit)[0], 0, errors);
});
