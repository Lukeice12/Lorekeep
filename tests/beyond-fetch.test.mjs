import test from 'node:test';
import assert from 'node:assert/strict';
import { createBeyondFetch } from '../lib/beyond-fetch.mjs';
import { InputError } from '../lib/input.mjs';

const data = { id: 123, name: 'Fëanor', classes: [], stats: [] };
const payload = { id: 'request-id', success: true, data };
const headers = { 'content-type': 'application/json; charset=utf-8' };
const run = (response, options) => createBeyondFetch({ fetchImpl: async () => response, ...options })('123');

function failure(status, message = /D&D Beyond/) {
  return error => {
    assert.ok(error instanceof InputError);
    assert.equal(error.status, status);
    assert.match(error.message, message);
    assert.doesNotMatch(error.message, /sensitive|example\.org|request-id|Fëanor/);
    assert.equal(error.cause, undefined);
    return true;
  };
}

test('only the canonical ID goes to the fixed anonymous v5 endpoint and only data comes back', async () => {
  const calls = [];
  const read = createBeyondFetch({ fetchImpl: async (url, init) => {
    calls.push({ url, init });
    return Response.json(payload);
  } });
  for (const bad of [0, 123, null, ['123'], '', '0', '-1', '+1', '0123', '1.2', '1e2', ' 123', '123\n',
    '1'.repeat(20), 'https://www.dndbeyond.com/characters/123', '../123', '123?sensitive', '123#sensitive'])
    await assert.rejects(read(bad), failure(400, /ID/));
  assert.deepEqual(await read('123'), data);
  assert.equal(calls.length, 1);
  const [{ url, init: { signal, ...init } }] = calls;
  assert.equal(url, 'https://character-service.dndbeyond.com/character/v5/character/123');
  assert.ok(signal instanceof AbortSignal);
  assert.deepEqual(init, {
    method: 'GET', headers: { Accept: 'application/json' },
    redirect: 'error', credentials: 'omit', cache: 'no-store',
  });
});

test('refuses redirects, denied access, missing characters, rate limits and outages without forwarding errors', async () => {
  for (const [status, expected, message] of [
    [302, 502, /D&D Beyond/], [401, 403, /Public/], [403, 403, /Public/], [404, 404, /link/],
    [429, 429, /wait/], [500, 502, /later/], [503, 502, /later/],
  ]) {
    const response = new Response('sensitive', {
      status, statusText: 'sensitive', headers: { location: 'https://example.org/sensitive' },
    });
    await assert.rejects(run(response), failure(expected, message));
    assert.equal(response.bodyUsed, true);
  }
  const redirected = Object.defineProperty(Response.json(payload), 'redirected', { value: true });
  await assert.rejects(run(redirected), failure(502));
  const read = createBeyondFetch({ fetchImpl: async () => { throw new InputError('sensitive', 401); } });
  await assert.rejects(read('123'), failure(502));
});

test('requires a successful public envelope with the exact numeric character ID', async () => {
  for (const value of [
    null, [], {}, data, { data }, { ...payload, success: false, message: 'sensitive' },
    ...[undefined, null, '123', 123.5, 0, -123, 124, [123]].map(id => ({ ...payload, data: { ...data, id } })),
  ]) await assert.rejects(run(Response.json(value)), failure(502));
  for (const denied of [{ isPublic: false }, { isPrivate: true }])
    await assert.rejects(run(Response.json({ ...payload, data: { ...data, ...denied } })), failure(403, /Public/));
  const read = createBeyondFetch({ fetchImpl: async () =>
    Response.json({ ...payload, data: { ...data, id: 2 ** 53 } }) });
  await assert.rejects(read('9007199254740992'), failure(502));
});

test('sanitizes invalid JSON, unexpected content types and failed body reads', async () => {
  for (const response of [
    new Response('{"sensitive":bad}', { headers }),
    new Response(JSON.stringify(payload), { headers: { 'content-type': 'text/html' } }),
    new Response(null, { headers }),
    new Response(new Uint8Array([0xff]), { headers }),
    new Response(new ReadableStream({ start(c) { c.error(new Error('sensitive')); } }), { headers }),
  ]) await assert.rejects(run(response), failure(502));
});

test('counts actual bytes across chunks, allows an exact fit and cancels oversized streams', async () => {
  const body = Buffer.from(JSON.stringify(payload));
  const split = body.indexOf('ë') + 1;
  const exact = new ReadableStream({ start(c) {
    c.enqueue(body.subarray(0, split));
    c.enqueue(body.subarray(split));
    c.close();
  } });
  assert.deepEqual(await run(new Response(exact, { headers }), { maxBytes: body.length }), data);
  for (const length of [undefined, '1', '9999']) {
    let canceled = false;
    const stream = new ReadableStream({
      start(c) {
        if (length === '9999') return; // Reject on headers without waiting for a body.
        c.enqueue(body.subarray(0, split));
        c.enqueue(body.subarray(split));
      },
      cancel() { canceled = true; },
    });
    const response = new Response(stream, { headers });
    if (length) response.headers.set('content-length', length);
    await assert.rejects(run(response, { maxBytes: body.length - 1 }), failure(502, /too large/));
    assert.equal(canceled, true);
  }
});

test('one timeout covers stalled headers and a stalled response stream', async () => {
  let upstream;
  const read = createBeyondFetch({ timeoutMs: 15, fetchImpl: (_, { signal }) => {
    upstream = signal;
    return new Promise(() => {});
  } });
  await assert.rejects(read('123'), failure(504, /too long/));
  assert.equal(upstream.aborted, true);
  let canceled = false;
  const stream = new ReadableStream({ cancel() { canceled = true; } });
  await assert.rejects(run(new Response(stream, { headers }), { timeoutMs: 15 }), failure(504, /too long/));
  assert.equal(canceled, true);
});

test('caller cancellation skips or stops the request and hides the caller’s reason', async () => {
  const controller = new AbortController();
  let upstream;
  const read = createBeyondFetch({ fetchImpl: (_, { signal }) => {
    upstream = signal;
    return new Promise(() => {});
  } });
  await assert.rejects(read('123', AbortSignal.abort('sensitive')), failure(409, /canceled/));
  assert.equal(upstream, undefined);
  const request = read('123', controller.signal);
  controller.abort(new Error('sensitive'));
  await assert.rejects(request, failure(409, /canceled/));
  assert.equal(upstream.aborted, true);
});
