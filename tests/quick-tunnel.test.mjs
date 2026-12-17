import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { cloudflaredPath } from '../lib/cloudflared-binary.mjs';
import { createQuickTunnelStarter, quickTunnelAvailable } from '../lib/quick-tunnel.mjs';

const origin = 'https://red-clever-die.trycloudflare.com';
const row = (url) => '|  ' + url + '   |';
const registered = 'Registered tunnel connection';
const record = (message, level = 'info') => JSON.stringify({ level, message }) + '\n';

function fixture(t, verify = async () => {}) {
  const child = new EventEmitter();
  child.pid = 123;
  child.stderr = new PassThrough();
  child.kill = t.mock.fn(() => true);
  const spawned = Promise.withResolvers();
  const spawn = t.mock.fn(() => { spawned.resolve(); return child; });
  const onExit = t.mock.fn();
  const launch = createQuickTunnelStarter(verify, spawn);
  const start = (options) => launch({ port: 41007, onExit, ...options });
  t.after(() => { child.emit('exit', 0); child.stderr.destroy(); });
  return { child, spawn, spawned: spawned.promise, start, onExit };
}

test('availability reflects the project binary on Windows', () => {
  assert.equal(quickTunnelAvailable(), process.platform === 'win32' && existsSync(cloudflaredPath));
});

test('waits for registration before returning the boxed URL and passes a fixed loopback command', async (t) => {
  const { child, spawn, spawned, start, onExit } = fixture(t);
  const started = start({ url: 'https://ignored.invalid', args: ['--version'] });
  let ready = false;
  started.then(() => { ready = true; });
  await spawned;
  const [exe, args, options] = spawn.mock.calls[0].arguments;
  assert.equal(exe, cloudflaredPath);
  assert.deepEqual(args, [
    'tunnel', '--config=', '--no-autoupdate', '--output', 'json',
    '--metrics', '127.0.0.1:0', '--url', 'http://127.0.0.1:41007',
  ]);
  assert.deepEqual(options, {
    cwd: dirname(cloudflaredPath), env: {}, stdio: ['ignore', 'ignore', 'pipe'],
    detached: false, windowsHide: true, shell: false,
  });
  const address = record(row(origin));
  child.stderr.write(address.slice(0, 9));
  child.stderr.write(address.slice(9));
  await setImmediate();
  assert.equal(ready, false);
  child.stderr.write(record(registered));
  const tunnel = await started;
  assert.equal(tunnel.origin, origin);
  const closed = tunnel.close();
  assert.equal(tunnel.close(), closed);
  assert.deepEqual(child.kill.mock.calls.map((call) => call.arguments), [['SIGTERM']]);
  child.emit('exit', 0);
  await closed;
  assert.equal(onExit.mock.callCount(), 0);
});

test('ignores malformed records, other URLs, credentials, paths and spoofed registration text', async (t) => {
  const { child, spawned, start, onExit } = fixture(t);
  const started = start();
  await spawned;
  let ready = false;
  started.then(() => { ready = true; });
  child.stderr.write('bad json\n' + record(registered, 'error') + record('error: ' + registered));
  for (const bad of [
    'http://x.trycloudflare.com', 'https://evil.invalid', 'https://trycloudflare.com',
    'https://x.trycloudflare.com.example', 'https://a.b.trycloudflare.com',
    'https://guest@x.trycloudflare.com', 'https://x.trycloudflare.com@evil.invalid',
    origin + ':443', origin + '/join', origin + '?secret=1', origin + '#fragment',
    'https://-bad.trycloudflare.com', 'https://' + 'a'.repeat(64) + '.trycloudflare.com',
  ]) child.stderr.write(record(row(bad)));
  child.stderr.write(record(registered) + record('Error contacting ' + origin) + record(row(origin), 'warn'));
  await setImmediate();
  assert.equal(ready, false);
  child.stderr.write(record(row(origin)));
  assert.equal((await started).origin, origin);
  child.emit('exit', 3);
  child.emit('close', 3);
  assert.deepEqual(onExit.mock.calls.map((call) => call.arguments), [[]]);
});

test('rejects invalid ports and failed verification before spawn', async (t) => {
  const verify = t.mock.fn(async () => { throw Error('private file path'); });
  const { start, spawn } = fixture(t, verify);
  for (const port of [0, -1, 65536, 1.5, '4174', NaN, undefined])
    await assert.rejects(start({ port }), /valid guest port/);
  assert.equal(verify.mock.callCount(), 0);
  await assert.rejects(start(), { message: 'Unable to verify the Cloudflare helper. Run npm run setup:online in the Lorekeep folder.' });
  assert.equal(spawn.mock.callCount(), 0);
});

test('cancellation before and during verification never launches the helper', async (t) => {
  const gate = Promise.withResolvers();
  const verify = t.mock.fn(() => gate.promise);
  const { start, spawn } = fixture(t, verify);
  await assert.rejects(start({ signal: AbortSignal.abort('private reason') }), /was canceled/);
  assert.equal(verify.mock.callCount(), 0);
  const controller = new AbortController();
  const outcome = assert.rejects(start({ signal: controller.signal }), /was canceled/);
  controller.abort();
  gate.resolve();
  await outcome;
  assert.equal(spawn.mock.callCount(), 0);
});

test('reports sanitized launch and early-exit errors', async (t) => {
  const launch = createQuickTunnelStarter(async () => {}, () => { throw Error('private path'); });
  await assert.rejects(launch({ port: 1 }), { message: 'Unable to start the Cloudflare helper. Run npm run setup:online in the Lorekeep folder.' });
  const first = fixture(t);
  const outcome = assert.rejects(first.start(), /setup:online/);
  await first.spawned;
  first.child.pid = undefined;
  first.child.emit('error', Error('private spawn details'));
  first.child.emit('close', -2);
  await outcome;
  assert.equal(first.onExit.mock.callCount(), 0);
  const second = fixture(t);
  const ended = assert.rejects(second.start(), { message: 'Cloudflare could not connect. Check the internet connection and try Host online again.' });
  await second.spawned;
  second.child.stderr.write(record('token=private', 'error') + record(row(origin)));
  second.child.emit('exit', 1);
  await ended;
  assert.equal(second.onExit.mock.callCount(), 0);
});

test('startup abort waits for child termination and escalates after the grace period', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { child, spawned, start, onExit } = fixture(t);
  const controller = new AbortController();
  let rejected = false;
  const outcome = assert.rejects(start({ signal: controller.signal }), /was canceled/).then(() => { rejected = true; });
  await spawned;
  controller.abort('private reason');
  t.mock.timers.tick(2_000);
  assert.deepEqual(child.kill.mock.calls.map((call) => call.arguments), [['SIGTERM'], ['SIGKILL']]);
  child.stderr.write(record(row(origin)) + record(registered));
  await setImmediate();
  assert.equal(rejected, false);
  child.emit('exit', 1);
  await outcome;
  assert.equal(onExit.mock.callCount(), 0);
});

test('expires an unregistered startup and limits partial log lines', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const oversize of [false, true]) {
    const { child, spawned, start, onExit } = fixture(t);
    const outcome = assert.rejects(start(), /could not connect/);
    await spawned;
    child.stderr.write(record(row(origin)));
    if (oversize) child.stderr.write('x'.repeat(20_000));
    else t.mock.timers.tick(45_000);
    assert.deepEqual(child.kill.mock.calls.map((call) => call.arguments), [['SIGTERM']]);
    child.emit('exit', 1);
    await outcome;
    assert.equal(onExit.mock.callCount(), 0);
  }
});

test('a stream failure or abort after registration stops the helper and distinguishes an intentional close', async (t) => {
  for (const abort of [true, false]) {
    const { child, spawned, start, onExit } = fixture(t);
    const controller = new AbortController();
    const started = start({ signal: controller.signal });
    await spawned;
    child.stderr.write(record(row(origin)) + record(registered));
    const tunnel = await started;
    if (abort) controller.abort();
    else child.stderr.emit('error', Error('private stream details'));
    assert.deepEqual(child.kill.mock.calls.map((call) => call.arguments), [['SIGTERM']]);
    child.emit('exit', 1);
    await tunnel.close();
    assert.equal(onExit.mock.callCount(), abort ? 0 : 1);
  }
});
