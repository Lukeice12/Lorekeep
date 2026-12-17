// Private backend for the Windows process. The parent owns both pipes. Nothing
// sensitive is put on the command line or sent to the renderer's JavaScript.
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';

const key = randomBytes(32).toString('hex');
const store = await openStore();
const root = fileURLToPath(new URL('../shell/', import.meta.url));
const server = await createCampaignServer(store, undefined, undefined, { desktop:{ root, key } });
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  process.stdin.pause();
  server.close(() => {
    store.close();
    process.exit(0);
  });
  setTimeout(() => server.closeAllConnections(), 2500).unref();
}
process.stdin.once('end', shutdown);
process.stdin.once('error', shutdown);
process.stdin.resume();
process.on('SIGTERM', shutdown);
async function listen(port) {
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
}
// Keep a stable storage origin when possible, never navigate to someone else's server.
try { await listen(4175); }
catch (err) {
  if (err.code !== 'EADDRINUSE') throw err;
  await listen(0);
}
process.stdout.write('READY ' + server.address().port + ' ' + key + '\n');

