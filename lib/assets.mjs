import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync, createReadStream, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync,
  renameSync, unlinkSync, writeFileSync
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { check } from './input.mjs';
import { validateMapPNG } from './battle-map.mjs';
import { MAP_BYTES } from '../public/interiors/map-png.mjs';

export const MAX_TEXT_BYTES = 64 * 1024 * 1024;
export const MAX_REQUEST_BYTES = 256 * 1024 * 1024;
const MAX_IMAGE_BYTES = 48 * 1024 * 1024;
const PREFIX = /^data:image\/(png|jpeg|webp);base64,/;
const ASSET = /^\/api\/assets\/([0-9a-f]{64})\.(png|jpg|webp)$/;
const digest = data => createHash('sha256').update(data).digest('hex');
const mime = ext => 'image/' + (ext === 'jpg' ? 'jpeg' : ext);

export function validateImage(value, field) {
  if (value === '') return;
  check(typeof value === 'string', `Invalid ${field}.`);
  const prefix = PREFIX.exec(value);
  if (prefix) {
    const data = value.slice(prefix[0].length);
    check(data.length <= MAX_IMAGE_BYTES * 4 / 3, 'An individual image exceeds 48 MiB.', 413);
    check(data.length > 0 && data.length % 4 === 0 && !/[^A-Za-z0-9+/=]/.test(data)
      && !data.slice(0, -2).includes('=') && !/=[^=]$/.test(data), `Invalid ${field} image data.`);
    const header = Buffer.from(data.slice(0, 24), 'base64');
    const valid = {
      png: header.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
      jpeg: header[0] === 255 && header[1] === 216 && header[2] === 255,
      webp: header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP'
    };
    check(valid[prefix[1]], `Invalid ${field} image format.`);
    return;
  }
  if (/^\/?api\//i.test(value)) {
    check(ASSET.test(value), 'Invalid stored image reference.');
    return;
  }
  check(value.length <= 1024 && /^\/?(?:[\w -]+\/)*[\w .-]+\.(?:png|jpe?g|webp|svg|gif)$/i.test(value),
    `Use a local image or an embedded PNG, JPEG or WebP for ${field}.`);
}

// Only these schema fields are media. A URL typed in notes is ordinary text.
function mapImages(campaigns, convert) {
  for (const campaign of campaigns) {
    campaign.map = convert(campaign.map);
    for (const map of campaign.maps ?? []) map.image = convert(map.image);
    for (const row of campaign.sharing?.handouts ?? []) if (row.image) row.image = convert(row.image);
    for (const item of campaign.builderAssets ?? []) item.image = convert(item.image,item.kind);
    for (const entry of campaign.entries) {
      if (entry.portrait != null) entry.portrait = convert(entry.portrait);
      for (const field of ['sheetPortrait','beyondPortrait']) if (entry[field]) entry[field]=convert(entry[field]);
    }
  }
}

// Publish only complete, flushed files. A failed export never appears in the
// backup list, and a process crash cannot produce a truncated asset URL.
export function writeAtomic(path, chunks) {
  const partial = path + '.' + randomUUID() + '.partial';
  const fd = openSync(partial, 'wx', 0o600);
  try {
    try {
      for (const chunk of chunks) writeFileSync(fd, chunk);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(partial, path);
  } catch (error) {
    try { unlinkSync(partial); } catch { /* The original error is more useful. */ }
    throw error;
  }
}

export function openAssets(file) {
  const directory = join(dirname(resolve(file)), 'assets');
  mkdirSync(directory, { recursive: true });

  function location(url) {
    const match = ASSET.exec(url);
    check(match, 'Image not found.', 404);
    check(lstatSync(directory).isDirectory(), 'The asset directory must be a local folder.');
    return { path: join(directory, match[1] + '.' + match[2]), type: mime(match[2]), hash: match[1] };
  }

  function describe(url, status = 404) {
    const asset = location(url);
    const stat = lstatSync(asset.path, { throwIfNoEntry: false });
    check(stat?.isFile() && stat.size > 0 && stat.size <= MAX_IMAGE_BYTES,
      'Stored image missing or invalid. Restore a backup with embedded images.', status);
    return { ...asset, size: stat.size };
  }

  function bytes(asset) {
    const data = readFileSync(asset.path);
    check(digest(data) === asset.hash, 'Stored image is damaged. Restore a backup with embedded images.', 500);
    return data;
  }

  function save(uri,verify) {
    const [, format] = PREFIX.exec(uri);
    const data = Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
    const hash=digest(data);
    if (verify) verify(hash,()=>data);
    const url = `/api/assets/${hash}.${format === 'jpeg' ? 'jpg' : format}`;
    const target = location(url);
    const stat = lstatSync(target.path, { throwIfNoEntry: false });
    check(!stat || stat.isFile(), 'Invalid image destination.');
    if (!stat || stat.size !== data.length || digest(readFileSync(target.path)) !== target.hash) {
      writeAtomic(target.path, [data]);
    }
    return url;
  }

  let checkedMaps=new Set();
  function normalize(campaigns) {
    const seen = new Set(), maps=new Set();
    function verify(hash,load) {
      if (!checkedMaps.has(hash) && !maps.has(hash)) validateMapPNG(load());
      maps.add(hash);
    }
    mapImages(campaigns, (value,kind) => {
      if (PREFIX.test(value)) return save(value,kind==='battlemap' ? verify : undefined);
      if (kind==='battlemap') {
        const asset=describe(value,400);
        check(asset.type==='image/png' && asset.size<=MAP_BYTES,'Invalid battle map image.');
        verify(asset.hash,()=>bytes(asset));
        seen.add(value);
      }
      if (ASSET.test(value) && !seen.has(value)) {
        describe(value, 400);
        seen.add(value);
      }
      return value;
    });
    checkedMaps=maps;
  }

  // Generated JSON puts each embedded upload on a separate line. A browser
  // sees ordinary JSON, while recovery can process one image at a time.
  function snapshot(document) {
    const marker = randomUUID();
    const images = [];
    mapImages(document.campaigns, value => {
      if (!ASSET.test(value)) return value;
      const index = images.push(describe(value, 400)) - 1;
      return marker + '-' + index;
    });
    const text = JSON.stringify(document);
    const token = new RegExp('"' + marker + '-([0-9]+)"', 'g');
    return (function* () {
      let start = 0;
      for (const match of text.matchAll(token)) {
        yield text.slice(start, match.index) + '\n';
        const image = images[Number(match[1])];
        yield `"data:${image.type};base64,${bytes(image).toString('base64')}"\n`;
        start = match.index + match[0].length;
      }
      yield text.slice(start) + '\n';
    })();
  }

  async function restore(path) {
    const stream = createReadStream(path, { encoding: 'utf8' });
    const input = createInterface({ input: stream, crlfDelay: Infinity });
    const remaining = [];
    let size = 0;
    try {
      for await (let line of input) {
        if (line.startsWith('"data:image/') && line.endsWith('"')) {
          const uri = JSON.parse(line);
          validateImage(uri, 'backup');
          line = JSON.stringify(save(uri));
        }
        size += Buffer.byteLength(line) + 1;
        check(size <= MAX_REQUEST_BYTES, 'Backup metadata exceeds the import limit.', 413);
        remaining.push(line);
      }
      return JSON.parse(remaining.join('\n'));
    } finally {
      stream.destroy();
    }
  }

  return { describe, normalize, snapshot, restore };
}
