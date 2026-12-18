// The map can advertise a verb. Reading matter, mechanisms, prices, targets,
// permissions and event results are private until the server checks a use.
import {soundscapes} from '../ambience-state.mjs';
import {isBroken, layerLocked} from './construction.mjs';

export const interactionKinds = Object.freeze({
  read:'Read a letter, book or posting',rest:'Rest',sit:'Sit or stand',play:'Play music',
  craft:'Craft from a recipe',heal:'Drink from a healing fountain',push:'Push one square',
  quest:'Advance a quest',shop:'Visit a shop',loot:'Browse loot',lights:'Switch a group of lights',
  use:'Operate a switch or lever',lock:'Use a key',puzzle:'Enter a combination',search:'Search',
});
export const triggerKinds=['use','lock','puzzle','search'];
const key=s=>typeof s==='string' && /^[a-z0-9_][a-z0-9_.:-]{0,127}$/i.test(s);
const field=(v,max)=>typeof v==='string' && v.trim().length>0 && v.length<=max;
const object=v=>!!v && typeof v==='object' && !Array.isArray(v) &&
  [null,Object.prototype].includes(Object.getPrototypeOf(v));
const kind=k=>typeof k==='string' && Object.hasOwn(interactionKinds,k);
const references=['craft','quest','shop','loot','lights',...triggerKinds];
export function validInteraction(v) {
  if(!object(v) || !kind(v.kind) || typeof v.approval!=='boolean')return false;
  const keys=['kind','approval'];
  if(v.kind==='read'){
    if(!field(v.title,100)||!field(v.text,8000))return false;
    keys.push('title','text');
  } else if(v.kind==='play'){
    if(typeof v.sound!=='string'||!Object.hasOwn(soundscapes,v.sound))return false;
    keys.push('sound');
  } else if(v.kind==='heal'){
    if(!Number.isInteger(v.amount)||v.amount<1||v.amount>9999)return false;
    keys.push('amount');
  } else if(references.includes(v.kind)) {
    if(!key(v.target))return false;
    keys.push('target');
  }
  if(v.uses!==undefined){
    if(!Number.isInteger(v.uses)||v.uses<0||v.uses>9999||v.kind==='sit')return false;
    keys.push('uses');
  }
  return Object.keys(v).every(k=>keys.includes(k));
}
export function interactionChoices(k) {
  return k==='rest'?['short','long']:k==='sit'?['sit','stand']:[k];
}
export function validObjectRequest(v) {
  return object(v) && v.action==='interact' && kind(v.kind) && interactionChoices(v.kind).includes(v.choice) &&
    ['id','seat','objectId','characterId'].every(k=>key(v[k])) &&
    [v.fromX,v.fromY].every(n=>Number.isFinite(n)&&n>=0&&n<=512) &&
    typeof v.stamp==='string' && /^[a-f0-9]{64}$/.test(v.stamp) &&
    (v.kind==='puzzle'?field(v.answer,500):v.answer===undefined) &&
    Object.keys(v).every(k=>['action','kind','choice','id','seat','characterId','objectId','fromX','fromY','stamp','answer'].includes(k));
}
export function publicInteraction(level,o,member) {
  if(!member?.characterId || member.role==='spectator' || !['free','ask'].includes(level.exploration?.movement) ||
      o.kind!=='prop' || o.hidden || o.locked || isBroken(o) || layerLocked(level,o) ||
      !validInteraction(o.interaction) || o.interaction.uses===0)return;
  return {kind:o.interaction.kind};
}
export function interactionSummary(level,token) {
  const request = token?.request;
  if(!validObjectRequest(request))return 'Review object use';
  const o = level.objects.find(o=>o.id===request.objectId);
  const label = {short:'Short rest',long:'Long rest',sit:'Sit',stand:'Stand'}[request.choice] || interactionKinds[request.kind];
  return label+' · '+(o?.name||o?.asset||'Removed object')+(o?' ('+(+o.x.toFixed(1))+', '+(+o.y.toFixed(1))+')':'');
}
