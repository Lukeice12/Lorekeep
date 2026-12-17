import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Pin the official release and its published checksum together. Never execute a
// binary found on PATH or in the campaign's data or public directories.
export const cloudflaredPath = fileURLToPath(new URL('../tools/cloudflared.exe', import.meta.url));
export const cloudflaredVersion = '2026.12.0';
export const cloudflaredURL = 'https://github.com/cloudflare/cloudflared/releases/download/' +
  cloudflaredVersion + '/cloudflared-windows-amd64.exe';
const sha256 = 'd0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba';

export async function verifyCloudflared(path = cloudflaredPath) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  if (hash.digest('hex') !== sha256)
    throw Error('The Cloudflare helper failed its integrity check. Run npm run setup:online in the Lorekeep folder.');
}

