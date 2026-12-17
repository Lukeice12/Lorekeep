import {gearIndex} from './creator/gear.mjs';

// Check modifiers affect the dice, never the number printed on the sheet.
// Conditional sources are offered when rolling rather than applied silently.
export const modes=['advantage','disadvantage','normal'];
export const modeName={normal:'Normal',advantage:'Advantage',disadvantage:'Disadvantage'};
// Sheets linked before source tracking was added may be opened offline.
// Infer only effects supported by the saved features and worn gear. Avoid
// changing the actual document or marks used by optimistic updates.
export function checkDetails(sheet) {
  const d=sheet.details||{};
  if (d.rollSources||sheet.build) return d;
  const features=new Set((d.features||[]).map(f=>f.name));
  const rollSources=[];
  if (features.has('Powerful Build')&&features.has('Giant Ancestry')) {
    for (const name of ['acrobatics','athletics']) rollSources.push({name,mode:'advantage',source:'Powerful Build',condition:'To end the Grappled condition.'});
  }
  if (features.has('Feral Instinct')) rollSources.push({name:'initiative',mode:'advantage',source:'Feral Instinct'});
  for (const row of d.inventory||[]) {
    if (row.equipped&&row.quantity!==0&&gearIndex.get(row.meta?.base||row.name)?.stealth)
      rollSources.push({name:'stealth',mode:'disadvantage',source:row.name});
  }
  return rollSources.length?{...d,rollSources}:d;
}
export function activeSources(details,name) {
  return (details?.rollSources||[]).filter(s=>s.name===name && (!s.item ||
    details.inventory?.some(item=>item.meta?.ref===s.item && item.equipped!==false && (!s.attune||item.attuned))));
}
export function netMode(sources) {
  const pos=sources.some(s=>s.mode==='advantage');
  const neg=sources.some(s=>s.mode==='disadvantage');
  return pos===neg?'normal':pos?'advantage':'disadvantage';
}
export function rollMode(details,name) {
  const selected=details?.rollChoices?.[name];
  const sources=activeSources(details,name);
  const automatic=netMode(sources.filter(s=>!s.condition));
  const suggested=netMode(sources);
  const conditional=sources.some(s=>s.condition);
  const mode=selected||automatic;
  const badge=selected||(conditional?suggested:mode);
  const reason=sources.map(s=>modeName[s.mode]+' · '+s.source+(s.condition?' · '+s.condition:'')).join('\n');
  return {mode,automatic,conditional:!selected&&conditional,badge,sources,selected,
    explanation:[selected&&'Override · '+modeName[selected],reason].filter(Boolean).join('\n')};
}
export function validModes(d,keys) {
  if ('rollSources' in d && (!Array.isArray(d.rollSources) || d.rollSources.length>120 ||
      d.rollSources.some(s=>!s||Object.getPrototypeOf(s)!==Object.prototype||
        !Object.keys(s).every(k=>['name','mode','source','condition','item','attune'].includes(k))||
        !keys.includes(s.name)||!modes.slice(0,2).includes(s.mode)||
        typeof s.source!=='string'||!s.source.trim()||s.source.length>120||
        ('condition' in s && (typeof s.condition!=='string'||s.condition.length>250))||
        /[\x00-\x1f\x7f]/.test(s.source+(s.condition||''))||
        ('item' in s && (typeof s.item!=='string'||!/^[a-z][a-z0-9-]{1,48}$/.test(s.item)))||
        ('attune' in s && typeof s.attune!=='boolean')))) return false;
  return !('rollChoices' in d) || (d.rollChoices && Object.getPrototypeOf(d.rollChoices)===Object.prototype &&
    Object.entries(d.rollChoices).every(([k,v])=>keys.includes(k)&&modes.includes(v)));
}
