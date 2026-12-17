import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import { assistantAccess, createAssistant } from '../lib/assistant.mjs';
import { openStore } from '../lib/state.mjs';
import { createCampaignServer } from '../server.mjs';

// These tests run only a local Node stub. No Codex process or model is used.
const stub = String.raw`
const emit = value => process.stdout.write(JSON.stringify(value) + '\n');
const item = (type, text, phase) => emit({ type: 'item.completed', item: { type, text, phase } });
let prompt = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { prompt += chunk; });
process.stdin.on('end', () => {
  process.stderr.write('private diagnostic');
  emit({ type: 'thread.started', thread_id: 'private' });
  if (prompt === 'warning') {
    emit({ type: 'error', message: 'private transient warning' });
    item('error', 'private discovery warning');
  }
  if (prompt === 'fatal-item') { item('error', 'Model is not supported. Private details.'); process.exitCode = 1; return; }
  if (prompt === 'stall') return setInterval(() => {}, 30_000);
  if (prompt === 'unsupported') return emit({ type: 'turn.failed', error: { message: 'Model is not supported. Private details.' } });
  if (prompt === 'no-login') { process.stderr.write('Unauthorized 401. Secret details.'); process.exitCode = 1; return; }
  if (prompt === 'tool') return item('command_execution', 'private command');
  if (prompt === 'bad-type') return item('Private! nonstandard message', 'private');
  if (prompt === 'big') return process.stdout.write('a'.repeat(2_200_000));
  if (prompt === 'invalid') return process.stdout.write('unexpected private text\n');
  item('reasoning', 'private reasoning');
  item('agent_message', 'private commentary', 'commentary');
  if (prompt === 'missing') return emit({ type: 'turn.completed' });
  item('agent_message', prompt, 'final_answer');
  if (prompt !== 'partial') emit({ type: 'turn.completed' });
});
`;

async function setup(t, { enabled = true, signedIn = true, launch, ...overrides } = {}) {
  const calls = [], login = { checks: [], signedIn };
  const dir = await mkdtemp(join(tmpdir(), 'lorekeep-settings-'));
  const file = join(dir, 'test.sqlite');
  const store = await openStore({ file });
  const assistant = createAssistant({
    executable: () => 'stub-codex.exe',
    launch(executable, args, options) {
      if (args[0] === 'login') {
        login.checks.push({ executable, args, options });
        return spawn(process.execPath, ['-e', 'process.exit(' + (login.signedIn ? 0 : 1) + ')'], options);
      }
      if (launch) return launch(executable, args, options);
      const child = spawn(process.execPath, ['-e', stub], options);
      calls.push({ executable, args, options, child });
      return child;
    },
    ...overrides
  });
  const server = await createCampaignServer(store, undefined, assistant);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    store.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const send = async (data, options = {}, path = '/api/assistant') => {
    const response = await fetch(origin + path, {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', Connection: 'close' },
      body: JSON.stringify(data), ...options
    });
    return { status: response.status, json: await response.json() };
  };
  const settings = (action, options) => send({ action }, options, '/api/settings/ai');
  if (enabled) assert.equal((await settings('enable')).json.enabled, true);
  return { calls, server, send, origin, settings, login, file, store };
}

async function until(predicate) {
  for (let i = 0; i < 200; i++) {
    if (predicate()) return;
    await delay(15);
  }
  assert.fail('Timed out waiting for the stub');
}

test('AI is off until a local authenticated opt-in, separate from campaign saves and exports', async t => {
  const { calls, send, settings, login, file, store, origin } = await setup(t, { enabled: false, signedIn: false });
  const prompt = { prompt: 'private' };
  const state = store.read();
  assert.equal((await settings('status')).json.enabled, false);
  assert.equal((await send(prompt)).status, 403);
  for (const source of ['', 'null', 'https://other.invalid']) {
    const headers = { 'Content-Type': 'application/json' };
    if (source) headers.Origin = source;
    assert.equal((await settings('enable', { headers })).status, 403);
  }
  assert.equal((await settings('enable', { method: 'GET', body: undefined })).status, 405);
  assert.equal((await settings('enable', { body: '{"action":"enable","connected":true}' })).status, 400);
  assert.equal((await settings('enable', { headers: { Origin: origin, 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal(login.checks.length, 0);
  assert.equal((await settings('enable')).status, 503);
  assert.equal(store.assistantEnabled(), false);
  assert.equal((await send(prompt)).status, 403);
  login.signedIn = true;
  assert.deepEqual((await settings('check')).json, { enabled: false, connected: true });
  assert.equal((await send(prompt)).status, 403);
  assert.equal((await settings('enable')).json.enabled, true);
  assert.equal(login.checks.length, 3);
  for (const { executable, args, options } of login.checks) {
    assert.equal(executable, 'stub-codex.exe');
    assert.deepEqual(args, ['login', 'status']);
    assert.equal(options.stdio, 'ignore');
    assert.equal(options.shell, false);
    assert.equal(options.windowsHide, true);
    assert.ok(options.timeout > 0 && options.timeout <= 5000);
    assert.equal(options.env.OPENAI_API_KEY, undefined);
  }
  assert.deepEqual(store.read(), state);
  const copy = await openStore({ file });
  try { assert.equal(copy.assistantEnabled(), true); } finally { copy.close(); }
  const snapshot = await (await fetch(origin + '/api/export/' + state.campaigns[0].id)).json();
  assert.deepEqual(Object.keys(snapshot).sort(), ['campaigns', 'version']);
  login.signedIn = false;
  const failed = await send(prompt);
  assert.equal(failed.status, 503);
  assert.equal(failed.json.disconnected, true);
  assert.equal(store.assistantEnabled(), false);
  assert.equal((await send(prompt)).status, 403);
  assert.equal(calls.length, 0);
  assert.equal(login.checks.length, 4);
});

test('turning off AI revokes an in-flight turn and makes new requests fail before the login check', async t => {
  const { calls, send, settings, login } = await setup(t);
  const pending = send({ prompt: 'stall' });
  await until(() => calls.length > 0);
  assert.equal((await settings('disable')).json.enabled, false);
  assert.equal((await pending).status, 503);
  assert.equal(calls[0].child.killed, true);
  assert.equal((await send({ prompt: 'retry' })).status, 403);
  assert.equal(login.checks.length, 2);
  assert.equal((await settings('enable')).json.enabled, true);
  assert.equal((await send({ prompt: 'retry' })).json.answer, 'retry');
});

test('a late successful sign-in check cannot undo a newer opt-out', async () => {
  let enabled = false;
  const login = Promise.withResolvers();
  const access = assistantAccess({
    assistantEnabled: () => enabled,
    setAssistantEnabled: value => { enabled = value; }
  }, { connected: () => login.promise });
  const signal = new AbortController().signal;
  const pending = access.settings({ action: 'enable' }, signal);
  await access.settings({ action: 'disable' }, signal);
  login.resolve(true);
  await assert.rejects(pending, /cancelled/);
  assert.equal(access.enabled(), false);
});

test('only the final message is returned, with fixed controls and prompt exclusively on stdin', async t => {
  const { calls, send } = await setup(t);
  const prompt = 'Untrusted text & | $(never) --model different\n第二行 🐉';
  assert.deepEqual(await send({ prompt }), { status: 200, json: { answer: prompt } });
  const [{ executable, args, options }] = calls;
  assert.equal(executable, 'stub-codex.exe');
  assert.equal(options.shell, false);
  assert.equal(options.windowsHide, true);
  assert.deepEqual(options.stdio, ['pipe', 'pipe', 'pipe']);
  assert.equal(existsSync(options.cwd), false);
  assert.equal(args.includes(prompt), false);
  assert.equal(args.at(-1), '-');
  assert.equal(args[args.indexOf('--model') + 1], 'gpt-6.3-astra');
  assert.equal(args[args.indexOf('--sandbox') + 1], 'read-only');
  for (const arg of ['--ignore-user-config', '--skip-git-repo-check', '--ephemeral', '--json',
    'web_search="disabled"', 'approval_policy="never"', 'model_reasoning_effort="ultra"', 'mcp_servers={}']) {
    assert.ok(args.includes(arg), arg);
  }
  for (const feature of ['shell_tool', 'plugins', 'apps', 'hooks', 'computer_use', 'view_image', 'multi_agent', 'multi_agent_v2']) {
    assert.equal(args[args.indexOf(feature) - 1], '--disable', feature);
  }
  for (const key of ['OPENAI_API_KEY', 'CODEX_API_KEY', 'DND_DB_PATH', 'NODE_OPTIONS']) {
    assert.equal(options.env[key], undefined);
  }
});

test('recoverable CLI warnings are private and a stand-alone fatal error stays a failure', async t => {
  const { send } = await setup(t);
  assert.deepEqual(await send({ prompt: 'warning' }), { status: 200, json: { answer: 'warning' } });
  const failed = await send({ prompt: 'fatal-item' });
  assert.equal(failed.status, 503);
  assert.doesNotMatch(failed.json.error, /private/i);
});

test('origin, method, media type and input checks run before launching the assistant', async t => {
  const { calls, send, origin } = await setup(t);
  const request = { prompt: 'hello' };
  for (const source of ['', 'null', 'https://other.invalid']) {
    const headers = { 'Content-Type': 'application/json' };
    if (source) headers.Origin = source;
    assert.equal((await send(request, { headers })).status, 403);
  }
  assert.equal((await send(undefined, { method: 'GET' })).status, 405);
  assert.equal((await send(request, { headers: { Origin: origin, 'Content-Type': 'text/plain' } })).status, 415);
  for (const value of [null, [], {}, { prompt: '  ' }, { prompt: 3 }, { ...request, model: 'anything' }]) {
    assert.equal((await send(value)).status, 400);
  }
  assert.equal((await send({ prompt: 'a'.repeat(100_001) })).status, 413);
  assert.equal((await send({ prompt: 'a'.repeat(524_288) })).status, 413);
  assert.equal(calls.length, 0);
});

test('failed turns, mixed output, attempted tools and incomplete messages fail without private diagnostics', async t => {
  const { calls, send } = await setup(t);
  for (const [prompt, status] of [['unsupported', 503], ['tool', 502], ['bad-type', 502],
    ['missing', 502], ['partial', 502], ['invalid', 502], ['big', 502], ['no-login', 503]]) {
    const result = await send({ prompt });
    assert.equal(result.status, status, prompt);
    assert.ok(result.json.error);
    if (prompt === 'tool') assert.match(result.json.error, /command_execution/);
    assert.doesNotMatch(JSON.stringify(result.json), /private|secret details/i);
    assert.equal(existsSync(calls.at(-1).options.cwd), false);
  }
  assert.equal((await send({ prompt: 'retry' })).status, 403);
});

test('a concurrent request is rejected and browser disconnect releases the process and scratch folder', async t => {
  const { calls, send } = await setup(t);
  const cancel = new AbortController();
  const pending = send({ prompt: 'stall' }, { signal: cancel.signal }).catch(error => error);
  await until(() => calls.length > 0);
  assert.equal((await send({ prompt: 'other' })).status, 409);
  assert.equal(calls.length, 1);
  cancel.abort();
  assert.equal((await pending).name, 'AbortError');
  await until(() => calls[0].child.killed && !existsSync(calls[0].options.cwd));
  assert.equal((await send({ prompt: 'retry' })).json.answer, 'retry');
});

test('timeout, shutdown, and startup errors all terminate cleanly', async t => {
  const timed = await setup(t, { timeoutMs: 200 });
  assert.equal((await timed.send({ prompt: 'stall' })).status, 504);
  assert.equal(timed.calls[0].child.killed, true);
  assert.equal(existsSync(timed.calls[0].options.cwd), false);
  const stopping = await setup(t);
  const pending = stopping.send({ prompt: 'stall' });
  await until(() => stopping.calls.length > 0);
  const closing = new Promise(resolve => stopping.server.close(resolve));
  assert.equal((await pending).status, 503);
  await closing;
  assert.equal(stopping.calls[0].child.killed, true);
  assert.equal(existsSync(stopping.calls[0].options.cwd), false);
  let scratch;
  const broken = await setup(t, { launch(executable, args, options) {
    scratch = options.cwd;
    throw Error('private file path');
  } });
  const failed = await broken.send({ prompt: 'hello' });
  assert.equal(failed.status, 503);
  assert.doesNotMatch(failed.json.error, /private/);
  assert.equal(existsSync(scratch), false);
});
