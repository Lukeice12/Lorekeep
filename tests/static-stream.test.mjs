import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createCampaignServer } from '../server.mjs';

test('static downloads stream, close on cancellation and skip the body on HEAD', { timeout: 10000 }, async t => {
  const root = await mkdtemp(join(tmpdir(), 'lorekeep-static-'));
  const server = await createCampaignServer({}, root);
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await rm(root, { recursive: true, force: true, maxRetries: 3 });
  });
  const bytes = Buffer.alloc(8 * 1024 * 1024 + 17, 'sample map');
  await writeFile(join(root, 'map.png'), bytes);
  await writeFile(join(root, 'empty.css'), '');
  await mkdir(join(root, 'folder.png'));
  const streams = [];
  server.on('request', (req, res) => res.on('pipe', source => {
    streams.push({ source, closed: new Promise(resolve => source.once('close', resolve)) });
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const url = base + '/map.png';

  const head = await fetch(url, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-length'), String(bytes.length));
  assert.equal(head.headers.get('content-type'), 'image/png');
  assert.equal(head.headers.get('cache-control'), 'no-store');
  assert.equal(await head.text(), '');
  assert.equal(streams.length, 0);

  const [partial] = await once(get(url, { agent: false }), 'response');
  await once(partial, 'data');
  partial.destroy();
  assert.equal(streams.length, 1);
  await streams[0].closed;
  assert.equal(streams[0].source.fd, null);
  assert.ok(streams[0].source.bytesRead < bytes.length);

  const full = await fetch(url);
  assert.equal(full.status, 200);
  assert.deepEqual(Buffer.from(await full.arrayBuffer()), bytes);
  assert.equal(streams.length, 2);
  await streams[1].closed;
  assert.equal(streams[1].source.fd, null);
  assert.equal(streams[1].source.bytesRead, bytes.length);
  assert.equal(await (await fetch(base + '/empty.css')).text(), '');
  assert.equal((await fetch(base + '/folder.png')).status, 404);
  assert.equal((await fetch(url, { method: 'POST' })).status, 405);
});
