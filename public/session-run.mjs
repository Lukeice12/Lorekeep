import {id, localDate} from './shared.mjs';
import {initialClock, dateText, timeText} from './almanac.mjs';
import {attemptAction,sightRoster} from './interiors/explore.mjs';
import {interactionSummary} from './interiors/object-actions.mjs';
import {chargeStep} from './interiors/march.mjs';
import {decide} from './economy.mjs';
import {reviewRoll} from './rolls.mjs';
import {eventQueue, resolveEvent, worldState} from './world-clock.mjs';

export const desk=c=>c.run || {cards:[],tasks:[],threads:[],pins:[],timeline:[],active:'',name:'',started:0};
export const editDesk=c=>c.run??=desk(c);
const by=(list,key)=>list?.find(r=>r.id===key);
const check=(condition,msg)=>{if(!condition)throw Error(msg);};
const key=s=>typeof s==='string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(s);
const str=(v,n)=>typeof v==='string'&&v.length<=n;
export function validateRun(c) {
  const d=c.run;
  if (d===undefined) return;
  check(d&&str(d.name,180)&&Number.isSafeInteger(d.started)&&d.started>=0&&(!d.active||key(d.active))&&
    Array.isArray(d.pins)&&d.pins.length<=250&&d.pins.every(key),'Invalid session plan.');
  for(const name of ['cards','tasks','threads','timeline']) {
    const list=d[name];
    check(Array.isArray(list)&&list.length<=(name==='timeline'?600:250)&&new Set(list.map(r=>r?.id)).size===list.length,'Invalid session list.');
    for(const row of list) {
      check(key(row?.id)&&str(row.text,3000),'Invalid session note.');
      if(name==='timeline') check(Number.isSafeInteger(row.at)&&str(row.kind,60)&&typeof row.shared==='boolean','Invalid session event.');
      if(name==='cards') check(str(row.name,160)&&['next','other','bid','fid','mapId'].every(k=>!row[k]||key(row[k]))&&
        str(row.choice,200),'Invalid scene.');
      if(name==='tasks'||name==='threads') check(typeof row.done==='boolean','Invalid reminder.');
    }
  }
}
export function recordMoment(c,kind,text,shared=false) {
  const d=editDesk(c);
  d.timeline.unshift({id:id(),kind,text:text.slice(0,3000),shared,at:(c.world||initialClock(c)).now});
  if(d.timeline.length>600) d.timeline.length=600;
}
export function openRun(c,name,started=Date.now()) {
  const d=editDesk(c);
  check(!d.started&&name.trim(),'Name the session, or finish the current one first.');
  // Finishing a session already retires its events. Keep prep notes and the
  // scene the DM opened while getting ready for this one.
  Object.assign(d,{name,started});
  recordMoment(c,'Session',name);
}
export function sessionStats(c) {
  const d=desk(c);
  return {minutes:d.started?Math.max(0,Math.floor((Date.now()-d.started)/60000)):0,
    scenes:d.timeline.filter(m=>m.kind==='Scene').length,rolls:d.timeline.filter(m=>m.kind==='Roll').length,
    fights:d.timeline.filter(m=>m.kind==='Combat').length,events:d.timeline.length};
}
export function draftRecap(c,visible) {
  const rows=desk(c).timeline.filter(r=>!visible||r.shared).reverse();
  return rows.map(m=>visible?m.text:dateText(m.at)+' · '+timeText(m.at)+' | '+m.kind+' · '+m.text).join('\n');
}
export function finishRun(c,summary,notes,visible) {
  const d=editDesk(c);check(d.started,'No active session.');
  const stats=sessionStats(c);
  const review={id:id(),name:d.name,type:'session',date:localDate(),status:'Played',summary,notes,secret:'',
    tags:['Session'],visible:!!visible,sessionStats:stats,sessionLog:d.timeline};
  c.entries.push(review);
  Object.assign(d,{started:0,active:'',timeline:[],name:''});
  d.tasks=d.tasks.filter(t=>!t.done);
  return review;
}
export function moveCard(c,from,to) {
  const list=editDesk(c).cards;
  const a=by(list,from),b=by(list,to);
  if(!a||!b||a===b)return;
  list.splice(list.indexOf(a),1);list.splice(list.indexOf(b),0,a);
}
export function loadScene(c,key) {
  const d=editDesk(c),card=by(d.cards,key);
  check(card,'The scene no longer exists.');
  if(card.bid)check(by(by(c.interiors,card.bid)?.floors,card.fid),'Edit the scene and choose another floor.');
  else check(card.mapId==='main'||by(c.maps,card.mapId),'Choose a current world map.');
  d.active=card.id;
  recordMoment(c,'Scene',card.name);
  return card;
}
export function requests(c) {
  const list=[];
  const add=(kind,row,label,extra={})=>list.push({kind,id:row.id,label,...extra});
  for(const t of c.mechanisms||[]) if(t.status==='pending') add('trigger',t,t.name+' · '+t.reason);
  for(const plan of c.interiors||[]) for(const f of plan.floors) for(const t of f.objects) if(t.kind==='token'&&t.request) {
    const q=t.request;
    add('move',t,(by(c.entries,t.entryId)?.name||'Player')+' · '+f.name+' · '+(q.action==='interact'?interactionSummary(f,t):q.action==='move'?'Move to '+q.x+', '+q.y:q.action==='extinguish'?'Extinguish light':q.state+' door'),
      {bid:plan.id,fid:f.id,request:q});
  }
  for(const row of c.rolls||[]) if(row.status==='Submitted') add('roll',row,row.name+' · '+row.command+' = '+row.result.total+(row.dc?' vs DC '+row.dc:''));
  for(const r of c.economy?.requests||[]) if(r.status==='Pending') add('market',r,(by(c.entries,r.characterId)?.name||'Party')+' · '+r.label);
  for(const e of eventQueue(c)) if(e.at<=worldState(c).now) add('event',e,e.name+' · '+e.detail);
  return list;
}
export function decideRequest(c,item,ok) {
  check(item,'The request is no longer waiting.');
  if(item.kind==='market') return decide(c,item.id,ok);
  if(item.kind==='event') return resolveEvent(c,item.id,ok);
  if(item.kind==='roll') return reviewRoll(c,item.id,ok?'Accepted':'Declined');
  check(item.kind==='move','Use the trigger controls to resolve this effect.');
  const p=by(c.interiors,item.bid),f=by(p?.floors,item.fid),token=by(f?.objects,item.id);
  check(token?.request&&JSON.stringify(item.request)===JSON.stringify(token.request),'The move changed. Review it again.');
  if(!ok) {delete token.request;return;}
  check(item.request.action!=='interact','Approve this action on the live table.');
  const roster=sightRoster(c);
  const next=attemptAction(p,f,roster,token.entryId,token.id,token.request,true,c.night===true);
  check(next,'The route is no longer available.');
  chargeStep(c.combat,f.objects,next,{entries:c.entries,level:f,dm:true});
  f.objects=next;
}
// Changes from a remote player, MCP and the host all pass through this boundary.
// Nothing enters a public recap until the DM explicitly marks or writes it.
export function logSession(prior,c) {
  const data=c.run;
  if(!data?.started || data.started!==prior?.run?.started) return;
  const add=(kind,text)=>recordMoment(c,kind,text);
  if(prior.world?.now!==c.world?.now&&c.world) add('Time',c.world.log[0]?.text||'Clock changed');
  if(!!c.night!==!!prior.night) add('Lighting',c.night?'Night fell':'Daylight returned');
  if(c.atmosphere?.cue?.id!==prior.atmosphere?.cue?.id) add('Atmosphere',c.atmosphere?.cue?.title||'Scene ended');
  for(const r of c.rolls||[]) if(r.status==='Accepted'&&by(prior.rolls,r.id)?.status!=='Accepted') add('Roll',r.name+' · '+r.command+' = '+r.result.total);
  const top=(label,old,list,prop)=>{
    if(!list?.length||old?.[0]?.id===list[0].id) return;
    for(const row of list.slice(0,12).filter(r=>!by(old,r.id)).reverse()) add(label,row[prop]);
  };
  top('Trade',prior.economy?.ledger,c.economy?.ledger,'label');
  top('Combat',prior.battleLog,c.battleLog,'label');
  for(const r of c.battleLog||[]) if(r.undone && by(prior.battleLog,r.id)?.patches) add('Rollback','Undid '+r.label);
  top('Dungeon',prior.mechanismLog,c.mechanismLog,'text');
  for(const e of c.entries) if(e.type==='quest' && e.status!==by(prior.entries,e.id)?.status)
    add('Quest',e.name+' · '+(e.status||'New'));
  for(const map of [c,...c.maps||[]]) {
    const prev=map===c?prior:by(prior.maps,map.id);
    if((map.exploration?.trail.length||0)>(prev?.exploration?.trail.length||0)) add('Travel','Explored '+(map===c?c.region:map.name));
  }
}
