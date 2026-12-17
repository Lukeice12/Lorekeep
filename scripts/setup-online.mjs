// Local install only. This command never opens a tunnel, modifies the firewall
// or starts a service. See the release link in README.md for the pinned hash.
import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { cloudflaredPath, cloudflaredURL, cloudflaredVersion, verifyCloudflared } from '../lib/cloudflared-binary.mjs';

async function setup() {
  if (process.platform !== 'win32' || process.arch !== 'x64')
    throw Error('The bundled helper supports Windows x64. You can still use HTTPS via reverse proxy.');
  try {
    await verifyCloudflared();
    return;
  } catch (error) {
    if (error.code && error.code !== 'ENOENT') throw error;
  }
  await mkdir(dirname(cloudflaredPath), { recursive: true });
  const download = cloudflaredPath + '.' + randomUUID() + '.download';
  try {
    const response = await fetch(cloudflaredURL, { signal: AbortSignal.timeout(120000) });
    if (!response.ok || !response.body || !response.url.startsWith('https://'))
      throw Error('Cloudflare download failed (HTTP ' + response.status + ').');
    await pipeline(response.body, createWriteStream(download, { flags: 'wx' }));
    await verifyCloudflared(download);
    await rename(download, cloudflaredPath);
  } finally {
    await rm(download, { force: true });
  }
}
try {
  await setup();
  console.log('Verified cloudflared ' + cloudflaredVersion + ' for Lorekeep. No tunnel was opened.');
} catch (error) {
  console.error(error.message, error.cause?.message || '');
  process.exitCode = 1;
}

