// Manual, opt-in connectivity check. No Lorekeep server, campaign or file access.
// The temporary destination returns only empty responses. Never log the hostname.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { startQuickTunnel } from '../lib/quick-tunnel.mjs';

if (process.argv[2] !== '--online') throw Error('Pass --online to test a real, temporary Cloudflare connection.');
const challenge = '/' + randomUUID();
let reached = false;
const server = createServer((req,res) => {
  reached = req.method === 'GET' && req.url === challenge;
  res.writeHead(reached ? 204 : 404, {'Cache-Control':'no-store'});
  res.end();
});
server.listen(0,'127.0.0.1');
await once(server, 'listening');
let tunnel;
try {
  tunnel = await startQuickTunnel({port:server.address().port});
  console.log('Registered a temporary empty test endpoint.');
  const until = Date.now() + 25000;
  while (Date.now() < until) {
    try {
      const r = await fetch(tunnel.origin + challenge, {signal:AbortSignal.timeout(4000),redirect:'error'});
      await r.body?.cancel();
      if (r.status === 204 && reached) break;
    } catch { /* DNS propagation can take a few seconds. */ }
    await sleep(900);
  }
  if (!reached) throw Error('No response through the test connection.');
  console.log('PASS HTTPS request reached the empty loopback endpoint.');
} finally {
  await tunnel?.close();
  server.close();
  server.closeAllConnections();
  console.log('Temporary test endpoint closed.');
}

