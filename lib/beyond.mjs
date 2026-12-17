import { check, InputError } from './input.mjs';
import { createBeyondFetch } from './beyond-fetch.mjs';
import { portraitReader,checkUpload } from './portraits.mjs';
import { mapBeyondCharacter } from './beyond-map.mjs';
import { activeActor } from '../public/adventure.mjs';
import { beyondId, mergeBeyond, numeric, readVitals, writeVitals, vitalsValid } from '../public/beyond-sync.mjs';
import { rememberProgress } from '../public/characters.mjs';
import { detailError } from '../public/sheet-details.mjs';
import { attackError } from '../public/sheet-attacks.mjs';

const message = 'Beyond returned an unreadable character. Check the link or use a PDF.';
function mapped(raw) {
  // A positive allowlist keeps campaign notes, portrait URLs, account data and DM
  // handout permissions out of both the import preview and the saved record.
  const source = mapBeyondCharacter(raw), result = {};
  for (const key of ['name','classLevel','species','speed']) {
    const value = source[key];
    if (typeof value === 'string' && value.trim() && value.length<=250 && !/[\x00-\x1f\x7f]/.test(value))
      result[key]=value.trim();
  }
  check(result.name, message, 502);
  for (const [key,[lo,hi]] of Object.entries(numeric))
    if (Number.isSafeInteger(source[key]) && source[key]>=lo && source[key]<=hi) result[key]=source[key];
  if (Array.isArray(source.scores) && source.scores.length===6 &&
    source.scores.every(n=>n===null || (Number.isInteger(n) && n>=1 && n<=99))) result.scores=source.scores;
  if (source.attacks && !attackError(source.attacks)) result.attacks=source.attacks;
  if (source.details) {
    check(!detailError(source.details),message,502);
    result.details=source.details;
  }
  if (source.playbook) result.playbook=Object.fromEntries(['spells','features','supplies']
    .map(k=>[k,typeof source.playbook[k]==='string' ? source.playbook[k].slice(0,4000):'']));
  if (vitalsValid(source.vitals)) result.vitals=source.vitals;
  return result;
}
const minute = 60_000;
const issueFor = e => [401,403,404].includes(e.status) ? 'private'
  : e.status===429 ? 'limited' : e.status===502 ? 'invalid' : 'offline';
export function createBeyondService(store, changed, {fetchCharacter=createBeyondFetch(), now=Date.now,
  readPortrait=portraitReader({now})}={}) {
  const running=new Map(), buckets=new Map(), stop=new AbortController();
  let scanning=false, nextScan=0, revision, idle=false, cooldown=0, timer;
  function allow(who, limit) {
    const t=now();
    for (const [key,record] of buckets) if (t>=record.until) buckets.delete(key);
    const record=buckets.get(who) || {until:t+minute,count:0};
    check(record.count < limit,'Too many sheet requests. Try again in a minute.',429);
    record.count++;
    buckets.set(who,record);
  }
  function lookup(id) {
    check(!stop.signal.aborted,'Lorekeep is shutting down.',503);
    if (running.has(id)) return running.get(id);
    check(cooldown<=now() && running.size<5,'Beyond is busy. Please try again later.',429);
    allow('all',48);
    const pending = (async()=>{
      try {
        const character=await fetchCharacter(id,stop.signal);
        const sheet=mapped(character);
        const avatar=await readPortrait(character,stop.signal);
        if (avatar) sheet.beyondPortrait=avatar;
        return sheet;
      }
      catch (error) {
        if (error.status===429) cooldown=now()+2*minute;
        if (error instanceof InputError) throw error;
        throw new InputError('Could not read the public character. Try again later.',503);
      }
    })().finally(()=>running.delete(id));
    running.set(id,pending);
    return pending;
  }
  async function preview(payload, actor) {
    check(payload && Object.keys(payload).length===1 && typeof payload.id==='string' &&
      /^[1-9]\d{0,18}$/.test(payload.id),'Paste a D&D Beyond character link or ID.');
    allow('seat:'+actor,actor==='host'?20:8);
    return {id:payload.id,sheet:await lookup(payload.id)};
  }
  function enabled(entry) {
    return entry.type==='character' && entry.beyondSync && !entry.beyondSync.paused &&
      entry.beyondSync.id===beyondId(entry.beyond);
  }
  async function update(id) {
    let source, error;
    try { source=await lookup(id); }
    catch (e) { error=issueFor(e); }
    if (stop.signal.aborted) return;
    // Never hold or write a stale library across a network request. A player can
    // edit, unlink or remove a character while the public service is responding.
    const state=store.read();
    let dirty=false;
    for (const campaign of state.campaigns) for (const entry of campaign.entries) {
      if (!enabled(entry) || entry.beyondSync.id!==id) continue;
      let issue=error;
      if (!issue) {
        try {
          const inCombat=!!activeActor(campaign.combat,entry.id);
          const {next}=mergeBeyond({...entry,vitals:readVitals(entry)},source,entry.beyond,{inCombat,now:now()});
          if (source.beyondPortrait && checkUpload(source.beyondPortrait)!==entry.beyondPortrait)
            next.beyondPortrait=source.beyondPortrait;
          if ((next.details && detailError(next.details)) || (next.attacks && attackError(next.attacks)))
            throw Error('Overflow');
          if (!inCombat && source.vitals) {
            if (entry.resources) next.resources={...entry.resources};
            writeVitals(next,next.vitals);
          }
          delete next.vitals;
          if (JSON.stringify(next)===JSON.stringify(entry)) continue;
          rememberProgress(next,entry);
          Object.assign(entry,next);
          dirty=true;
        } catch { issue='invalid'; }
      }
      if (issue && entry.beyondSync.issue!==issue) {
        entry.beyondSync.issue=issue;
        dirty=true;
      }
    }
    if (dirty) { store.write(state); changed(); }
  }
  async function scan() {
    if (scanning || stop.signal.aborted) return;
    scanning=true;
    try {
      if (idle && revision===store.revision()) return;
      revision=store.revision();
      const ids=new Set();
      for (const c of store.read().campaigns)
        for (const e of c.entries) if (enabled(e)) ids.add(e.beyondSync.id);
      idle=ids.size===0;
      // Bound the request budget and rotate through unusually large libraries.
      const queue=Array.from(ids), count=Math.min(queue.length,30);
      for (let n=0;n<count;++n) {
        if (stop.signal.aborted || cooldown>now()) break;
        const id=queue[nextScan++ % queue.length];
        await update(id);
      }
    } finally { scanning=false; }
  }
  function schedule(delay) {
    timer=setTimeout(async()=>{
      try { await scan(); } catch { /* Retry a concurrent write or offline library on the next pass. */ }
      if (!stop.signal.aborted) schedule(2*minute);
    },delay);
    timer.unref();
  }
  return {preview,scan,start:()=>schedule(12_000),close(){clearTimeout(timer);stop.abort();}};
}
