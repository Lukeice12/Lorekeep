import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { cloudflaredPath, verifyCloudflared } from './cloudflared-binary.mjs';

const startupMillis = 45_000;
const graceMillis = 1_500;
const maxLine = 16_384;
const originRow = /^\| +(https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.trycloudflare\.com) +\|$/;
const canceled = 'Online hosting was canceled.';
const connectionError = 'Cloudflare could not connect. Check the internet connection and try Host online again.';
const launchError = 'Unable to start the Cloudflare helper. Run npm run setup:online in the Lorekeep folder.';

export function quickTunnelAvailable() {
  return process.platform === 'win32' && existsSync(cloudflaredPath);
}

// Keep dependencies separate from room options. Only the server-selected port enters the command line.
export function createQuickTunnelStarter(verify, spawnChild) {
  return async function startQuickTunnel({ port, signal, onExit } = {}) {
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      throw new Error('Online hosting requires a valid guest port.');
    if (signal?.aborted) throw new Error(canceled);
    try { await verify(); }
    catch { throw new Error('Unable to verify the Cloudflare helper. Run npm run setup:online in the Lorekeep folder.'); }
    if (signal?.aborted) throw new Error(canceled);
    let child;
    try {
      child = spawnChild(cloudflaredPath, [
        'tunnel', '--config=', '--no-autoupdate', '--output', 'json',
        '--metrics', '127.0.0.1:0', '--url', 'http://127.0.0.1:' + port,
      ], {
        cwd: dirname(cloudflaredPath),
        env: {}, // Windows supplies required OS variables. Exclude inherited Cloudflare flags and host secrets.
        stdio: ['ignore', 'ignore', 'pipe'],
        detached: false, windowsHide: true, shell: false,
      });
    } catch {
      throw new Error(launchError);
    }

    const startup = Promise.withResolvers();
    const stopped = Promise.withResolvers();
    let origin, registered = false, ready = false, exited = false;
    let stopReason, expectedStop = false, forceTimer;
    let partial = '';
    const startupTimer = setTimeout(() => stop(connectionError), startupMillis);

    function forceKill() {
      child.kill('SIGKILL');
    }
    function stop(reason) {
      if (exited || stopReason) return;
      stopReason = reason;
      clearTimeout(startupTimer);
      forceTimer = setTimeout(forceKill, graceMillis);
      child.kill('SIGTERM');
    }
    function close() {
      expectedStop = true;
      stop(canceled);
      return stopped.promise;
    }
    function finish() {
      if (exited) return;
      exited = true;
      clearTimeout(startupTimer);
      clearTimeout(forceTimer);
      process.removeListener('exit', forceKill);
      signal?.removeEventListener('abort', close);
      stopped.resolve();
      if (!ready) startup.reject(new Error(stopReason || connectionError));
      else if (!expectedStop) onExit?.();
    }
    function onData(chunk) {
      if (ready || exited || stopReason) return;
      partial += chunk;
      let end;
      while ((end = partial.indexOf('\n')) !== -1) {
        if (end > maxLine) return stop(connectionError);
        const line = partial.slice(0, end);
        partial = partial.slice(end + 1);
        let record;
        try { record = JSON.parse(line); } catch { continue; }
        if (record?.level !== 'info' || typeof record.message !== 'string') continue;
        if (record.message === 'Registered tunnel connection') registered = true;
        else {
          const match = originRow.exec(record.message);
          if (match) origin = match[1];
        }
        if (registered && origin) {
          ready = true;
          partial = '';
          clearTimeout(startupTimer);
          startup.resolve({ origin, close });
          return;
        }
      }
      if (partial.length > maxLine) stop(connectionError);
    }

    // Both failed spawns and successful runs emit close. Exit lets us revoke a live room immediately.
    child.once('exit', finish);
    child.once('close', finish);
    child.on('error', () => {
      if (child.pid === undefined) {
        stopReason ??= launchError;
        finish();
      } else stop(connectionError);
    });
    child.stderr.on('error', () => stop(connectionError));
    child.stderr.setEncoding('utf8').on('data', onData);
    process.once('exit', forceKill);
    signal?.addEventListener('abort', close, { once: true });
    return startup.promise;
  };
}

export const startQuickTunnel = createQuickTunnelStarter(verifyCloudflared, spawn);
