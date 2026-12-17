// Double-click launcher and a console-only mode for verification.
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { createCampaignServer } from './server.mjs';
import { openStore } from './lib/state.mjs';

const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid port.');
const url = `http://127.0.0.1:${port}/`;
const interactive = !process.argv.includes('--no-open');
async function running() {
  try {
    const o = { signal: AbortSignal.timeout(1600), redirect: 'error' };
    const res = await fetch(url + 'api/health', o);
    const meta = await res.json();
    if (!meta.ok || !Number.isSafeInteger(meta.revision)) return false;
    return (await (await fetch(url, o)).text()).includes('<title>Lorekeep');
  } catch {
    return false;
  }
}
function openBrowser() {
  if (process.platform === 'win32' && interactive) {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true }, (err) => {
      if (err) console.log('Open the link above in your browser.');
    });
  }
}
async function start() {
  if (await running()) {
    console.log('Lorekeep is already running at ' + url);
    openBrowser();
    return;
  }
  const store = await openStore();
  try {
    const server = await createCampaignServer(store);
    server.listen(port, '127.0.0.1');
    await once(server, 'listening');
    server.once('close', () => store.close());
    for (const name of ['SIGINT', 'SIGTERM']) process.once(name, () => server.close());
    console.log(
      '\n  LOREKEEP\n\n  ' +
        url +
        '\n\n  Leave this window open while you play.\n  Press Ctrl+C to stop the server. Your saved work stays on disk.\n',
    );
    openBrowser();
  } catch (error) {
    store.close();
    throw error;
  }
}
start().catch((e) => {
  console.error(
    e.code === 'EADDRINUSE'
      ? 'That port belongs to another app. Set PORT to a free port and try again.'
      : e.message,
  );
  process.exitCode = 1;
});
