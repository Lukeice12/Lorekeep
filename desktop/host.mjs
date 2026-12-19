// Private backend for the Windows process. The parent owns both pipes. Nothing
// sensitive is put on the command line or sent to the renderer's JavaScript.
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';

const key = randomBytes(32).toString('hex');
const store = await openStore({refreshSteam:true,refreshFrontier:true});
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
// WebView storage (including the selected campaign) is scoped to the origin.
// Prefer a stable fallback if another profile already owns the default port.
for (const port of [4175, 4176, 4177, 4178, 0]) {
  try { await listen(port); break; }
  catch (err) {
    if (!port || err.code !== 'EADDRINUSE') throw err;
  }
}
process.stdout.write('READY ' + server.address().port + ' ' + key + '\n');
