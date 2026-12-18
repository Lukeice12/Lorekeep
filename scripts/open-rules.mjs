// Both catalog compilers are restricted to the two Creative Commons SRDs.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const docs=['srd-2024','srd-2014'];
async function source(type) {
  if(process.argv[2]) return JSON.parse(readFileSync(resolve(process.argv[2],'open-'+type+'.json')));
  let url='https://api.open5e.com/v2/'+type+'/?format=json&limit=250'+(type==='documents'?'':'&document__key__in='+docs.join(','));
  const all=[];
  for(let page=0;url;page++){
    assert(page<24&&url.startsWith('https://api.open5e.com/v2/'+type+'/'));
    const res=await fetch(url,{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(60000)});
    assert(res.ok,type+' HTTP '+res.status);
    const data=await res.json();
    all.push(...data.results);
    url=data.next;
  }
  return all;
}
const licenses=await source('documents');
for(const doc of docs) assert(licenses.find(d=>d.key===doc)?.licenses.some(l=>l.key==='cc-by-40'),doc);
export const openRules=async type=>(await source(type)).filter(d=>docs.includes(d.document.key));
