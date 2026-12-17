import { createHash } from 'node:crypto';
import { validateImage } from './assets.mjs';
import { check } from './input.mjs';

export const portraitLimit=2*1024*1024;
export const portraitBodyLimit=Math.ceil(portraitLimit*4/3)+4096;
const imageTypes = new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp']]);
// Beyond may return original PNG bytes for an avatar whose URL and HTTP
// type both say JPEG. Only the three supported raster signatures are usable.
function rasterType(bytes) {
  if (bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a') return 'image/png';
  if (bytes.subarray(0,3).toString('hex')==='ffd8ff') return 'image/jpeg';
  if (bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP') return 'image/webp';
}

// Guest uploads contain pixels, never a path that could refer to a DM asset.
export function checkUpload(value) {
  check(typeof value==='string' && value.startsWith('data:image/'),'Choose a PNG, JPEG or WebP portrait.');
  check(value.length<=portraitBodyLimit,'Choose a portrait under 2 MB.',413);
  validateImage(value,'portrait');
  const bytes=Buffer.from(value.slice(value.indexOf(',')+1),'base64');
  check(bytes.length<=portraitLimit,'Choose a portrait under 2 MB.',413);
  const ext=imageTypes.get(value.slice(5,value.indexOf(';')));
  return '/api/assets/'+createHash('sha256').update(bytes).digest('hex')+'.'+ext;
}
export function checkStoredPortrait(value) {
  if (typeof value==='string' && value.startsWith('data:image/')) checkUpload(value);
  else check(typeof value==='string' && /^\/api\/assets\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(value),'Invalid character portrait.');
}

function avatarUrl(data) {
  const avatar=data?.decorations?.avatarUrl||data?.avatarUrl;
  if (typeof avatar!=='string' || avatar.length>2048) return;
  let url;
  try {url=new URL(avatar);} catch {return;}
  if (url.protocol!=='https:' || url.username || url.password || url.port || url.hash ||
      !['www.dndbeyond.com','media.dndbeyond.com','dndbeyond.com'].includes(url.hostname) ||
      !/^\/avatars\/(?:thumbnails\/)?[\d]+\/[\d]+\/(?:\d+\/\d+\/)?[\w.-]+\.(?:png|jpe?g|webp)$/i.test(url.pathname)) return;
  // Do not forward arbitrary query strings (including signatures or sharing IDs).
  const allowed=new URLSearchParams();
  for (const [key,value] of url.searchParams)
    if (['width','height','fit','quality','auto'].includes(key) &&
        /^[a-z0-9,-]{1,32}$/i.test(value) && !allowed.has(key)) allowed.set(key,value);
  url.search=allowed.toString();
  return url.href;
}

export function portraitReader({fetchImpl=globalThis.fetch,now=Date.now,timeoutMs=5000}={}) {
  // A small bounded cache prevents every periodic text sync downloading the
  // same image. Never send the remote URL, cookies or headers to the table.
  const cache=new Map();
  return async function read(data,signal) {
    const url=avatarUrl(data);
    if (!url || signal?.aborted) return;
    const cached=cache.get(url);
    if (cached?.until>now()) return cached.value;
    const abort=AbortSignal.timeout(timeoutMs);
    let reader;
    try {
      const response=await fetchImpl(url,{credentials:'omit',redirect:'error',
        signal:signal?AbortSignal.any([signal,abort]):abort,
        headers:{Accept:'image/jpeg, image/png, image/webp'}});
      reader=response.body?.getReader();
      const type=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (response.status!==200 || response.redirected || !imageTypes.has(type) || !reader ||
          Number(response.headers.get('content-length'))>portraitLimit) return;
      const chunks=[];
      let size=0;
      for (;;) {
        const {done,value}=await reader.read();
        if (done) break;
        size+=value.byteLength;
        if (size>portraitLimit) return;
        chunks.push(value);
      }
      const bytes=Buffer.concat(chunks);
      const actual=rasterType(bytes);
      if (!actual) return;
      const value='data:'+actual+';base64,'+bytes.toString('base64');
      checkUpload(value);
      if (cache.size>=6) cache.delete(cache.keys().next().value);
      cache.set(url,{value,until:now()+10*60_000});
      return value;
    } catch {return;} // Unavailable art must never block playable sheet data.
    finally {reader?.cancel().catch(()=>{});}
  };
}
