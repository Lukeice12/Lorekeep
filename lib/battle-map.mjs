import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';
import { promisify } from 'node:util';
import { crc32, inflate, inflateSync, deflate } from 'node:zlib';
import { check } from './input.mjs';
import { MAP_EDGE, MAP_BYTES, packMapPNG } from '../public/interiors/map-png.mjs';
import { eachVisibleRect, mapSource } from '../public/interiors/map-visibility.mjs';

const decompress=promisify(inflate), compress=promisify(deflate);
const digest=data=>createHash('sha256').update(data).digest('hex');
const available=ok=>check(ok,'Image unavailable.',404);

// Accept only the fixed, non-interlaced RGBA format produced by the editor.
// No metadata, additional frames, trailing data, palettes or adaptive filters.
function mapFrame(bytes) {
  available(bytes.length>57 && bytes.length<=MAP_BYTES &&
    bytes.toString('hex',0,8)==='89504e470d0a1a0a');
  function chunk(start,length,name) {
    available(bytes.readUInt32BE(start)===length &&
      bytes.toString('latin1',start+4,start+8)===name &&
      crc32(bytes.subarray(start+4,start+8+length))===bytes.readUInt32BE(start+8+length));
  }
  chunk(8,13,'IHDR');
  const w=bytes.readUInt32BE(16), h=bytes.readUInt32BE(20);
  available(w && h && w<=MAP_EDGE && h<=MAP_EDGE && bytes.toString('hex',24,29)==='0806000000');
  chunk(33,bytes.length-57,'IDAT');
  chunk(bytes.length-12,0,'IEND');
  const data=bytes.subarray(41,bytes.length-16), stride=1+4*w, size=stride*h;
  function decoded({buffer:rows,engine}) {
    available(engine.bytesWritten===data.length && rows.length===size);
    for(let y=0;y<h;y++) available(rows[y*stride]===0);
    return {w,h,stride,rows};
  }
  return {data,options:{maxOutputLength:size,info:true},decoded};
}

export async function decodeMapPNG(bytes) {
  const {data,options,decoded}=mapFrame(bytes);
  return decoded(await decompress(data,options));
}

// SQLite writes are synchronous. Validate each new immutable image before
// the campaign is committed, including direct JSON and portable imports.
export function validateMapPNG(bytes) {
  try {
    const {data,options,decoded}=mapFrame(bytes);
    decoded(inflateSync(data,options));
  } catch {
    check(false,'Invalid battle map PNG. Re-import the original image in the map builder.',400);
  }
}

async function loadAsset(store,image) {
  const asset=store.asset(image);
  available(asset.size<=MAP_BYTES && asset.type==='image/png');
  const file=await open(asset.path,'r');
  try {
    const bytes=Buffer.alloc(asset.size);
    const read=await file.read(bytes);
    available(read.bytesRead===asset.size && digest(bytes)===asset.hash);
    return await decodeMapPNG(bytes);
  } finally {await file.close();}
}

async function crop({w,h,stride,rows},mask) {
  // Never reuse the source buffer as an output. Alpha-only masking would leave
  // the RGB values of hidden pixels accessible after decompression.
  const out=Buffer.alloc(rows.length);
  eachVisibleRect(mask,w,h,(left,top,width,height)=>{
    for(let y=top;y<top+height;y++) {
      const offset=y*stride+1+4*left;
      rows.copy(out,offset,offset,offset+4*width);
    }
  });
  return packMapPNG(w,h,await compress(out,{level:1}),crc32);
}

// At most one decoder/encoder pair, one decoded master and 24 MiB of
// completed views per listener. Identical sight between players shares work.
export function battleMaps(store) {
  let latest, queued=Promise.resolve(), size=0;
  const pending=new Map(), ready=new Map();
  function masked(mask,key) {
    if(ready.has(key)) return ready.get(key);
    if(pending.has(key)) return pending.get(key);
    check(pending.size<16,'Please try this image again.',503);
    const work=queued.then(async()=>{
      if(latest?.image!==mask.image) {
        latest=null;
        latest={image:mask.image,decoded:await loadAsset(store,mask.image)};
      }
      const png=await crop(latest.decoded,mask);
      ready.set(key,png);
      size+=png.byteLength;
      while(ready.size>12 || size>24*1024*1024) {
        const oldest=ready.keys().next().value;
        size-=ready.get(oldest).byteLength;
        ready.delete(oldest);
      }
      return png;
    }).catch(()=>available(false)).finally(()=>pending.delete(key));
    pending.set(key,work);
    queued=work.catch(()=>{});
    return work;
  }
  return async (path,project)=>{
    available(/^\/api\/table\/battle-map\/[a-f0-9]{16}\.png$/.test(path));
    function current() {
      const row=project()?.builderAssets?.find(a=>a.image===path);
      const mask=mapSource(row);
      available(mask && /^\/api\/assets\/[a-f0-9]{64}\.png$/.test(mask.image));
      // Cache identity covers the full independently derived mask. A URL
      // collision must never let a seat reuse someone else's pixels.
      return {mask,key:digest(JSON.stringify(mask))};
    }
    const {mask,key}=current();
    const result=await masked(mask,key);
    // The DM may have changed sharing or revoked a seat during compression.
    available(current().key===key);
    return result;
  };
}
