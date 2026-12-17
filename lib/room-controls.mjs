import { randomUUID } from 'node:crypto';
import { check } from './input.mjs';
import { publishedScene, settingsFor, playerView } from './players.mjs';
import { sameScene } from '../public/table-share.mjs';
import { marketAccess, linkedOffer } from '../public/economy.mjs';
import { hostSharing } from './sharing.mjs';

export const membersOf = (room,c) => room.access.manage(c,{action:'list'}).members;

export function seatSettings(room,member) {
  const split = room.split.get(member.id);
  const scene = split !== undefined ? split : room.settings.scene;
  const live = room.ready;
  return { ...room.settings, scene,
    combat: room.settings.combat && !(split === null),
    camera: scene && sameScene(room.camera?.scene,scene) ? room.camera.position : null,
    ready: live && member.role==='player' ?
      {id:live.id,prompt:live.prompt,answer:live.answers.get(member.id) ?? null} : null };
}
export function readyAnswer(room,member,command) {
  check(room.ready && room.ready.id===command.id && typeof command.answer==='boolean' && member.role==='player',
    'This ready check has ended.',409);
  room.ready.answers.set(member.id,command.answer);
}
export function reportSeats(room,c,info) {
  const ids=new Set(room.access.remembered(c).map(r=>r.id));
  const members=info.members.map(m=>({...m,remember:ids.has(m.id),split:room.split.get(m.id),
    answer:room.ready?.answers.get(m.id) ?? null}));
  return {...info,members,ready:room.ready && {id:room.ready.id,prompt:room.ready.prompt}};
}

export function pruneRoom(room,c) {
  for (const [id,scene] of room.split)
    if (scene && !publishedScene(c,scene)) room.split.set(id,null);
  if (room.camera && !publishedScene(c,room.camera.scene)) room.camera = null;
}
export function rememberSeats(room,c,store) {
  if (!store.write) return;
  const seats=room.access.remembered(c);
  if (JSON.stringify(seats) === JSON.stringify(c.sharing?.seats || [])) return;
  const next=structuredClone(room.cache.state), campaign=next.campaigns.find(row=>row.id===c.id);
  (campaign.sharing ??= {}).seats=seats;
  store.write(next);
}
export function cameraCommand(room,c,payload) {
  const {scene}=settingsFor(c,{...room.settings,scene:payload.scene});
  check(scene,'Choose a map or floor.');
  const point=payload.position, floor=scene.type==='floor';
  const plan=floor && c.interiors.find(b=>b.id===scene.bid);
  const bounded=(n,max)=>Number.isFinite(n) && n>=0 && n<=max;
  check(point && bounded(point.cx,plan?.width || 1) && bounded(point.cy,plan?.height || 1) &&
    (floor ? bounded(point.px,500) && point.px>0 : bounded(point.zoom,32) && point.zoom>0),
    'Choose a position on this map.');
  const bring=payload.action==='bring';
  if (bring) {
    room.split.clear();
    room.settings.scene=scene;
  } else if (!sameScene(room.settings.scene,scene) && ![...room.split.values()].some(s=>sameScene(s,scene)))
    return {shared:false};
  room.camera={scene,position:{id:randomUUID(),bring,cx:point.cx,cy:point.cy,
    ...(floor ? {px:point.px} : {zoom:point.zoom,fit:!!point.fit})}};
  return {shared:true};
}

export function roomControl(room,c,payload,store) {
  const {action,id}=payload;
  const members=membersOf(room,c);
  if (action==='preview' || action==='split') {
    const member=members.find(m=>m.id===id && m.role!=='dm');
    check(member,'Select a current player or spectator.',404);
    if (action==='preview')
      return {id:member.id,name:member.name,role:member.role,view:playerView(c,member,seatSettings(room,member))};
    if (payload.follow===true) room.split.delete(member.id);
    else room.split.set(member.id,settingsFor(c,{...room.settings,scene:payload.scene}).scene);
  } else if (action==='ready') {
    check(typeof payload.prompt==='string' && payload.prompt.trim() && payload.prompt.length<=150,'Ask a short question.');
    room.ready={id:randomUUID(),prompt:payload.prompt.trim(),answers:new Map()};
  } else if (action==='endReady') room.ready=null;
  else if (action==='reunite') { room.split.clear(); room.camera=null; }
  else if (action==='camera' || action==='bring') return cameraCommand(room,c,payload);
  else if (['handout','withdrawHandout','moderate','identity','revealGoals'].includes(action)) {
    const next=structuredClone(room.cache.state);
    hostSharing(next.campaigns.find(r=>r.id===c.id),payload,members);
    store.write(next);
  }
  else return false;
  return true;
}

// Recheck the live assignment and the exact scene at commit, even if a DM
// has been looking at a request since before a change of scene.
export function checkMarketApproval(room,old,next) {
  if (!old?.economy?.requests?.length || !next?.economy?.requests?.length) return;
  const pending=new Map(old.economy.requests.filter(r=>r.status==='Pending').map(r=>[r.id,r]));
  for (const row of next.economy.requests) {
    const r=pending.get(row.id);
    if (!r || row.status!=='Approved') continue;
    const offer=old.economy.accounts.find(a=>a.id===r.accountId);
    if (!linkedOffer(offer) && !r.scene) continue;
    const member=room && membersOf(room,old).find(m=>m.role==='player' && m.characterId===r.characterId);
    const current=member && seatSettings(room,member).scene;
    const after=next.economy.accounts.find(a=>a.id===r.accountId);
    check(member && r.scene && sameScene(current,r.scene) && marketAccess(old,member,current)(offer) &&
      linkedOffer(after) && marketAccess(next,member,current)(after),
      'This character can no longer reach that offer. Decline the request or publish the scene again.',409);
  }
}
