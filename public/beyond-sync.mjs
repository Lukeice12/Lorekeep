import {reconcileBags} from './coin-model.mjs';
import {refreshBonuses} from './sheet-links.mjs';
// Public links only. Strip profile names, share codes and query strings before saving or sending.
export function beyondURL(value) {
  const raw = String(value || '').trim();
  const match = /^(?:(?:https?:\/\/)?(?:(?:www\.)?dndbeyond\.com\/(?:profile\/[\w.-]+\/)?|ddb\.ac\/)characters\/([1-9]\d{0,18})(?:\/[a-z0-9_-]+)?|([1-9]\d{0,18}))\/?(?:[?#].*)?$/i.exec(raw);
  return match ? 'https://www.dndbeyond.com/characters/' + (match[1] || match[2]) : '';
}
export const beyondId = value => beyondURL(value).split('/').at(-1);
export const vitals = {hp:9999999,temporary:9999999,success:3,failure:3,exhaustion:6};
export const numeric = {maxHp:[1,99999],ac:[0,999],passive:[0,999],proficiency:[-99,99],initiativeBonus:[-999,999]};
const text = ['name','classLevel','species','speed'];
const allowed = [...text, ...Object.keys(numeric), 'scores','attacks','details','playbook','vitals'];
export function vitalsValid(value) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => Object.hasOwn(vitals,key) && Number.isSafeInteger(value[key]) &&
      value[key] >= 0 && value[key] <= vitals[key]);
}
export function readVitals(record) {
  const result = {};
  for (const key of Object.keys(vitals)) {
    const n = record?.resources?.[key];
    if (Number.isSafeInteger(n) && n >= 0 && n <= vitals[key]) result[key] = n;
  }
  return result;
}
export function writeVitals(record, values) {
  if (!vitalsValid(values)) throw Error('Check hit points, exhaustion and death saves.');
  if (!record.resources && !Object.keys(values).length) return;
  const pool = record.resources ??= {};
  for (const key of Object.keys(vitals)) {
    if (values[key] != null) pool[key] = values[key];
    else delete pool[key];
  }
  if (!Object.keys(pool).length) delete record.resources;
}
export const issues = {
  private: 'Beyond could not share this sheet. Check the link and Character Privacy setting.',
  limited: 'D&D Beyond is busy. Lorekeep will retry later.',
  offline: 'Could not reach Beyond. Your saved sheet is still available.',
  invalid: 'Unable to apply this sheet. Check the values with Sync now.',
};
export function syncValid(s, url) {
  return s && typeof s === 'object' && s.id === beyondId(url) && !!s.id &&
    Object.keys(s).every(k => ['id','base','paused','at','issue'].includes(k)) &&
    typeof s.paused === 'boolean' && Number.isSafeInteger(s.at) && s.at>0 && s.at<=8640000000000000 &&
    (s.issue === undefined || Object.hasOwn(issues,s.issue)) &&
    s.base && typeof s.base === 'object' && !Array.isArray(s.base) &&
    Object.keys(s.base).length <= 1000 && Object.hasOwn(s.base,'name') &&
    Object.entries(s.base).every(([k,v])=>/^[a-zA-Z][a-zA-Z0-9 .:-]{0,80}$/.test(k) &&
      !['constructor','prototype'].includes(k) && typeof v === 'string' && /^[a-z0-9]{2,18}$/.test(v));
}
// Local change detection only. Keep compact fingerprints, never a second copy of the
// raw sheet. The order of object properties can differ after a form round trip.
export function mark(value) {
  const str = JSON.stringify(value,(_,v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v) ?? 'undefined';
  let a = 0x811c9dc5, b = 5381;
  for (let i=0;i<str.length;i++) {
    a = Math.imul(a ^ str.charCodeAt(i), 16777619);
    b = Math.imul(b,33) ^ str.charCodeAt(i);
  }
  return (a>>>0).toString(36) + (b>>>0).toString(36).padStart(7,'0');
}
function keyed(rows, prefix) {
  const result = new Map(), counts = new Map();
  for (const row of rows || []) {
    const name = row.meta?.ref ? 'id:'+row.meta.ref : mark(row.name.trim().toLowerCase());
    const index = counts.get(name) || 0;
    counts.set(name,index+1);
    result.set(prefix+':'+name+':'+index,row);
  }
  return result;
}
const isEmpty = v => v == null || v === '';
// A remote change replaces only the values that still match the last remote copy.
// An individual custom attack, spell or item need not freeze the rest of the list.
export function mergeBeyond(source, incoming, url, {replace=false, inCombat=false, now=Date.now()}={}) {
  const id = beyondId(url);
  if (!id || !incoming?.name) throw Error('Choose a public D&D Beyond character.');
  const previous = source.beyondSync;
  const prior = previous?.id===id ? {...previous.base} : {};
  const base = {...prior};
  const next = {...source, beyond:beyondURL(url)};
  const kept = [];
  const bases = new Map((incoming.details?.inventory||[]).map(row=>[row.meta?.ref,row.meta?.base]));
  function take(path,current,value) {
    const saved = prior[path];
    base[path] = mark(value);
    if (replace || (saved ? mark(current)===saved : isEmpty(current)) || mark(current)===base[path]) return value;
    kept.push(path);
    return current;
  }
  function rows(path,local,remote) {
    const current=keyed(local,path), fresh=keyed(remote,path), result=[];
    // Older versions keyed by the visible name. Match each occurrence once,
    // including renamed copies of a weapon, then switch to its stable identity.
    const order=new Map(), seen=new Map(), originalKeys=[...current.keys()], aliases=new Map();
    for (const [k,row] of fresh) {
      const ref=row.meta?.ref;
      if (!ref) continue;
      order.set(ref,order.size);
      const original=path==='attacks'?bases.get(ref):row.meta.base;
      for (const name of new Set([original,row.name].filter(Boolean))) {
        const key=path+':'+mark(name.trim().toLowerCase());
        const i=seen.get(key)||0;
        seen.set(key,i+1);
        const old=key+':'+i;
        if (prior[k] || current.has(k) || (!prior[old] && !current.has(old))) continue;
        if (prior[old]) {
          prior[k]=prior[old];
          delete prior[old];
          delete base[old];
        }
        if (current.has(old)) {
          aliases.set(old,k);
          current.set(k,current.get(old));
          current.delete(old);
        }
      }
    }
    // Drop old fingerprints when neither side has the row any more.
    for (const k of Object.keys(prior))
      if (k.startsWith(path+':') && !current.has(k) && !fresh.has(k)) delete base[k];
    for (const key of originalKeys) {
      const k=aliases.get(key)||key;
      const row=current.get(k);
      if (fresh.has(k)) {
        const incomingRow=fresh.get(k);
        const merged=take(k,row,incomingRow);
        // A locally renamed or re-rolled entry may predate richer imports.
        // Fill previously unknown descriptive fields without restoring a
        // deleted die, attack modifier or customization.
        const enrich={};
        if (merged===row&&incomingRow.meta) for (const field of ['ref','category','source','book','rarity','material','casting',
          'area','properties','tags','armor','strength','magic','consumable','weight','costCp','canAttune','attunement',
          'canEquip','capacity','isContainer','ability','legacy','description'])
          if (incomingRow.meta[field]!=null&&row.meta?.[field]==null) enrich[field]=incomingRow.meta[field];
        if (merged===row&&!row.meta?.chargeMax&&incomingRow.meta?.chargeMax) {
          enrich.chargeMax=incomingRow.meta.chargeMax;
          enrich.chargesUsed=incomingRow.meta.chargesUsed||0;
        }
        result.push(!merged.meta&&incomingRow.meta?{...merged,meta:incomingRow.meta}:
          Object.keys(enrich).length?{...merged,meta:{...enrich,...merged.meta}}:merged);
        fresh.delete(k);
      } else if (!prior[k] || (!replace && mark(row)!==prior[k])) result.push(row);
      else delete base[k];
    }
    for (const [k,row] of fresh) {
      const value=take(k,undefined,row);
      if (value) result.push(value);
    }
    if (path==='attacks' && order.size)
      result.sort((a,b)=>(order.get(a.meta?.ref)??Infinity)-(order.get(b.meta?.ref)??Infinity));
    return result;
  }
  function fields(path, local, remote) {
    const obj = {...local};
    for (const [key,value] of Object.entries(remote)) {
      if (value == null || value === '') continue;
      const p=path+'.'+key;
      if (key==='rollSources') {
        // The builder can add equipment and class effects that have no
        // counterpart on the linked sheet. Never discard those on refresh.
        const managed=source.build||source.details?.features?.some(f=>f.meta?.managed);
        if (replace||!managed) obj[key]=value;
        else {
          const keep=(local?.rollSources||[]).slice();
          for (const effect of value) if (effect.item&&!keep.some(s=>s.item===effect.item&&s.name===effect.name&&s.mode===effect.mode))
            keep.push(effect);
          obj[key]=keep;
        }
      }
      else if (Array.isArray(value)&&key!=='conditions') obj[key] = rows(p,obj[key],value);
      else if (['skills','saves','slots','coins'].includes(key)) obj[key] = fields(p,obj[key],value);
      else {
        const merged = take(p,obj[key],value);
        if (merged !== undefined) obj[key]=merged;
      }
    }
    return obj;
  }
  for (const key of allowed) {
    const value = incoming[key];
    if (isEmpty(value)) continue;
    if (key==='scores') {
      next.scores = value.map((v,i)=> (v==null ? source.scores?.[i] : take('scores.'+i,source.scores?.[i],v)) ?? null);
    } else if (key==='attacks') next.attacks = rows(key,source.attacks,value);
    else if (key==='details') next.details = fields(key,source.details,value);
    else if (key==='playbook') next.playbook = fields(key,{spells:'',supplies:'',features:'',...source.playbook},value);
    else if (key==='vitals') {
      if (!inCombat) next.vitals = fields(key,source.vitals,value);
    } else {
      const merged = take(key,source[key],value);
      if (merged !== undefined) next[key]=merged;
    }
  }
  if (next.details?.rollSources && !incoming.details?.rollSources && incoming.details?.inventory&&
      (replace||!source.build&&!source.details?.features?.some(f=>f.meta?.managed)))
    delete next.details.rollSources;
  if (replace) delete next.build;
  if (next.details&&next.details!==source.details) reconcileBags(next.details);
  refreshBonuses(next);
  next.beyondSync = {id,base,paused:false,at:previous?.at || now};
  if (previous?.id!==id || previous?.issue || JSON.stringify(prior)!==JSON.stringify(base))
    next.beyondSync.at=now;
  return {next,kept};
}
export function syncDraft(old, url, enabled) {
  if (!old || old.id!==beyondId(url)) return null;
  return {...old,paused: !enabled};
}
