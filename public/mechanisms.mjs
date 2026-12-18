// Private DM automation. Each mechanism is a finite choice of effects, never an
// executable script. Only ordinary resulting door/light/token states are shared.
import {id,clamp} from './shared.mjs';
import {withinRoom,barriers,clearRay} from './interiors/explore.mjs';
import {soundscapes} from './ambience-state.mjs';
import {adjustHealth,activeActor,keepResources} from './adventure.mjs';
import {accounts,packId,removeItem,logEntry} from './economy.mjs';
import {initialClock} from './almanac.mjs';

export const triggers = {
  enter:'Enter room', leave:'Last character leaves area', exit:'Party leaves entire map', near:'Approach', plate:'Step on plate',
  door:'Door opens', chest:'Container opens', defeated:'Creature defeated', alert:'Alarm rises',
  use:'Pull lever / interact', search:'Search furniture', lock:'Use key', puzzle:'Enter combination',
  patrol:'Patrol route', fuel:'Lamp or carried light', reset:'Repopulate after absence'
};
export const effects = {
  note:'Show a private cue', open:'Open passage', lock:'Lock passage', toggle:'Toggle switch',
  show:'Reveal object or creature', loot:'Open linked loot', sound:'Change soundscape',
  lit:'Light lamp', dark:'Extinguish lamp', clear:'Lift magical darkness', harm:'Apply hazard damage',
  alarm:'Raise alert', quiet:'Lower alert', quest:'Advance quest', collapse:'Break structure',
  patrol:'Move patrol', fuel:'Consume fuel', reset:'Restore patrol and traps'
};
export const dangers = ['Trap','Flooding','Toxic cloud','Lava','Unstable ground','Falling stones'];
const matches = (a,b) => a.bid===b.bid && a.fid===b.fid;
const find=(list,key)=>list?.find(r=>r.id===key);
const now=c=>c.world?.now??initialClock(c).now;
export function roomAt(c,r) {
  const plan=find(c.interiors,r.bid), floor=find(plan?.floors,r.fid);
  return {plan,floor,source:find(floor?.objects,r.source),target:find(floor?.objects,r.target)};
}
export const mechanisms=(c,where)=> (c.mechanisms||[]).filter(r=>!where||matches(r,where));
export const alertLevel=(c,where)=> c.alerts?.find(a=>matches(a,where))?.level||0;
export function setAlert(c,where,value) {
  const list=c.alerts??=[], a=list.find(a=>matches(a,where)) || {bid:where.bid,fid:where.fid};
  a.level=clamp(value,0,5);
  if (!list.includes(a)) list.push(a);
}
const require=(ok,msg)=>{if(!ok) throw Error(msg);};
const key=s=>typeof s==='string' && /^[a-z0-9_][a-z0-9_.:-]{0,127}$/i.test(s);
const int=(v,min=0,max=99999)=>Number.isInteger(v)&&v>=min&&v<=max;
export function validateMechanisms(c) {
  const ids=new Set();
  const point=p=>p&&[p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=512);
  for (const [k,n] of [['mechanisms',1000],['alerts',1000],['mechanismLog',120]]) {
    if (c[k]!==undefined) require(Array.isArray(c[k])&&c[k].length<=n,'Invalid dungeon records.');
  }
  for(const a of c.alerts||[]) require(key(a?.bid)&&key(a.fid)&&int(a.level,0,5),'Invalid alarm level.');
  for(const r of mechanisms(c)) {
    require(key(r?.id)&&!ids.has(r.id)&&key(r.bid)&&key(r.fid)&&key(r.source)&&
      (!r.target||key(r.target))&&Object.hasOwn(triggers,r.when)&&Object.hasOwn(effects,r.effect)&&
      ['armed','pending','spent','disabled'].includes(r.status)&&typeof r.automatic==='boolean'&&
      typeof r.repeat==='boolean'&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=140&&
      typeof r.note==='string'&&r.note.length<=3000&&typeof r.answer==='string'&&r.answer.length<=500&&
      int(r.dc,0,99)&&int(r.disarm,0,99)&&int(r.amount,1,9999)&&int(r.radius,0,80)&&int(r.interval,1,525600)&&
      int(r.last,0,Number.MAX_SAFE_INTEGER)&&int(r.progress)&&
      (r.route===undefined || (Array.isArray(r.route)&&r.route.length<=100&&r.route.every(point)))&&
      (r.home===undefined||point(r.home))&&
      (r.homes===undefined||(Array.isArray(r.homes)&&r.homes.every(p=>point(p)&&key(p.id)&&typeof p.hidden==='boolean')))&&
      (r.threshold===undefined||int(r.threshold,1,5))&&
      (r.remaining===undefined||int(r.remaining,0,r.amount))&&
      (r.when!=='fuel'||(int(r.remaining,0,r.amount)&&int(r.strength,1,80)))&&
      (r.when!=='patrol'||r.route?.length>=2)&&
      (r.hazard===undefined||dangers.includes(r.hazard))&&
      (r.sound===undefined||typeof r.sound==='string'&&Object.hasOwn(soundscapes,r.sound))&&
      (r.consume===undefined||typeof r.consume==='boolean')&&
      (r.detected===undefined||typeof r.detected==='boolean')&&
      (!['patrol','reset','fuel'].includes(r.effect)||r.when===r.effect)&&
      (!r.pendingFor||key(r.pendingFor))&&(!r.reason||typeof r.reason==='string'&&r.reason.length<=500),
      'Invalid dungeon mechanism.');
    ids.add(r.id);
  }
  for (const row of c.mechanismLog||[]) require(row&&key(row.id)&&typeof row.text==='string'&&row.text.length<=3700&&Number.isSafeInteger(row.at),'Invalid dungeon log.');
}
function log(c,r,message) {
  const list=c.mechanismLog??=[];
  list.unshift({id:id(),bid:r.bid,fid:r.fid,at:now(c),text:(r.name+' · '+message).slice(0,3700)});
  if(list.length>120) list.length=120;
}
export function saveMechanism(c,values) {
  const row=values.id && find(c.mechanisms,values.id);
  const r={id:row?.id||id(), name:values.name, bid:values.bid, fid:values.fid, source:values.source,
    target:values.target||'', when:values.when, effect:values.effect, note:values.note||'',answer:values.answer||'',
    status:'armed', dc:+values.dc||0, disarm:+values.disarm||0, amount:+values.amount||1, radius:+values.radius||0,
    interval:+values.interval||10, automatic:!!values.automatic, repeat:!!values.repeat, progress:0,last:now(c),
    hazard:dangers.includes(values.hazard)?values.hazard:dangers[0], sound:values.sound||'quiet', consume:!!values.consume};
  const {source,target,plan,floor}=roomAt(c,r);
  require(source,'Select an object on this floor.');
  if(r.when==='alert')r.threshold=+values.threshold||Math.min(5,r.amount);
  if(r.when==='door')require(source.kind==='door','Watch a door for this trigger.');
  if(r.when==='defeated')require(source.kind==='token','Watch a creature token for this trigger.');
  if (['puzzle','lock'].includes(r.when)) require(r.answer.replaceAll(',','').trim(),'Name the key or enter a comma-separated solution.');
  if (r.when==='patrol') {
    require(source.kind==='token' && find(c.entries,source.entryId)?.type==='npc','Choose an NPC token for the patrol.');
    r.route=typeof values.route==='string'?values.route.split(/;|\n/).filter(t=>t.trim()).map(t=>{
      const xy=t.trim().split(/[, ]+/).map(Number);
      require(xy.length===2 && xy[0]>=.5 && xy[0]<=plan.width-.5 && xy[1]>=.5 && xy[1]<=plan.height-.5,'Use x,y waypoints inside this map.');
      return {x:xy[0],y:xy[1]};
    }):values.route;
    require(r.route?.length>=2,'Add two or more waypoints for a patrol.');
    r.home={x:source.x,y:source.y}; r.effect='patrol'; r.repeat=true;
  }
  if (r.when==='fuel') {
    require(source.kind==='prop'||source.kind==='token'&&source.lightRadius,'Choose a lamp or a character carrying a light.');
    r.effect='fuel';r.repeat=true;r.remaining=r.amount;r.strength=source.lightRadius||4;
  }
  if(r.when==='reset') {
    r.effect='reset';r.repeat=true;
    r.homes=floor.objects.filter(o=>o.kind==='token'&&find(c.entries,o.entryId)?.type==='npc')
      .map(o=>({id:o.id,x:o.x,y:o.y,hidden:!!o.hidden}));
  }
  require(!['patrol','reset','fuel'].includes(r.effect)||r.when===r.effect,'Use the same trigger for this effect.');
  if(['open','lock'].includes(r.effect)) require((target||source).kind==='door','Select a door as the target.');
  if(['lit','dark'].includes(r.effect)) require((target||source).kind==='prop','Select a lamp as the target.');
  if(r.effect==='quest') require(find(c.entries,r.target)?.type==='quest','Choose a quest to advance.');
  if(r.effect==='sound') require(Object.hasOwn(soundscapes,r.sound),'Choose an existing soundscape.');
  if(r.effect==='loot') require(chest(c,r),'Link this furniture to a loot container using Treasury first.');
  if(row) c.mechanisms[c.mechanisms.indexOf(row)] = r;
  else (c.mechanisms??=[]).push(r);
  validateMechanisms(c);
  return r;
}
function chest(c,r) {
  return c.economy?.accounts.find(a=>a.kind==='chest'&&a.planId===r.bid&&a.floorId===r.fid&&a.propId===(r.effect==='loot'&&r.target||r.source));
}
export function advanceQuest(c,target) {
  const q=find(c.entries,target);
  require(q?.type==='quest','Choose a current quest.');
  const task=q.objectives?.find(o=>!o.done);
  if(task) task.done=true;
  if(!q.objectives?.some(o=>!o.done)) q.status='Completed';
}
function reset(c,r,floor) {
  setAlert(c,r,0);
  for(const other of mechanisms(c,r)) if(other.id!==r.id && other.when!=='fuel') {
    Object.assign(other,{status:'armed',progress:0,last:now(c),detected:false});
    delete other.pendingFor;delete other.reason;
  }
  for(const home of r.homes||[]) {
    const o=find(floor.objects,home.id);
    if(!o || o.kind!=='token' || find(c.entries,o.entryId)?.type!=='npc') continue;
    const a=activeActor(c.combat,o.entryId);
    if(a&&a.hp===0) {a.hp=a.maxHp;a.conditions=[];}
    o.x=home.x;o.y=home.y;o.hidden=home.hidden;
  }
}
function apply(c,r,actorId) {
  const {source,target,floor}=roomAt(c,r);
  require(source,'The source was removed. Reassign or delete this mechanism.');
  const t=r.target?target:source, actor=find(c.entries,actorId);
  let result=effects[r.effect];
  if(['open','lock','toggle','show','lit','dark','collapse'].includes(r.effect)) require(t,'The target was removed.');
  switch(r.effect) {
    case 'open':case 'lock':
      require(t.kind==='door'&&t.doorState!=='broken','Choose an intact door.');
      t.hidden=false; t.doorState=r.effect==='lock'?'locked':'open';break;
    case 'toggle':
      if(t.kind==='door') t.doorState=t.doorState==='open'?'closed':'open';
      else if(t.kind==='prop') t.unlit=!t.unlit;
      else t.hidden=!t.hidden;
      break;
    case 'lit':case 'dark': t.unlit=r.effect==='dark';break;
    case 'show':
      t.hidden=false;
      if(t.kind==='token') {
        const person=find(c.entries,t.entryId);
        if(person) person.visible=true;
        const f=activeActor(c.combat,t.entryId);
        if(f) f.concealed=false;
      }
      break;
    case 'clear': if(floor.exploration) floor.exploration.nightSight=false;break;
    case 'collapse':
      if(t.kind==='door') t.doorState='broken';
      else t.durability={hp:0,max:t.durability?.max||10};
      break;
    case 'sound': c.atmosphere={effects:true,...c.atmosphere,sound:r.sound};break;
    case 'alarm':case 'quiet': setAlert(c,r,alertLevel(c,r)+(r.effect==='alarm'?r.amount:-r.amount));break;
    case 'loot': {
      const account=chest(c,r);require(account,'The linked container is missing.');
      account.open=true;break;
    }
    case 'quest': advanceQuest(c,r.target);break;
    case 'harm': {
      require(actor?.type==='character','Choose the affected character.');
      const fighter=activeActor(c.combat,actorId);
      if(fighter){adjustHealth(fighter,-r.amount,actor);keepResources(c,fighter);}
      else {
        require(actor.maxHp || Number.isFinite(actor.resources?.hp),'Set the character’s HP first.');
        const pool={hp:actor.maxHp,...actor.resources,maxHp:actor.maxHp||actor.resources?.hp};
        adjustHealth(pool,-r.amount,actor);delete pool.maxHp;actor.resources=pool;
      }
      result=r.hazard+' · '+actor.name+' lost '+r.amount+' HP';break;
    }
    case 'patrol': {
      const route=r.route, point=route[r.progress%route.length];
      require(!source.locked&&clearRay(barriers(floor.objects,'move'),source,point,true),'Patrol blocked. Check the route and nearby doors.');
      require(!floor.objects.some(o=>o.kind==='token'&&o!==source&&Math.hypot(o.x-point.x,o.y-point.y)<.8),'The next patrol square is occupied.');
      Object.assign(source,point);r.progress=(r.progress+1)%route.length;
      result='Patrol reached '+point.x+', '+point.y;break;
    }
    case 'fuel': {
      const ticks=Math.max(1,Math.floor((now(c)-r.last)/r.interval));
      r.remaining=Math.max(0,r.remaining-ticks);
      if(!r.remaining) {
        if(source.kind==='token') delete source.lightRadius;
        else source.unlit=true;
      }
      result=r.remaining+' fuel remaining';break;
    }
    case 'reset': reset(c,r,floor);break;
  }
  if(r.when!=='patrol') r.progress=0;
  if(r.when==='fuel') r.last+=Math.floor(Math.max(0,now(c)-r.last)/r.interval)*r.interval;
  else r.last=now(c);
  r.status=(r.repeat&&r.remaining!==0)?'armed':'spent';
  delete r.pendingFor;delete r.reason;
  log(c,r,result+(r.note?' · '+r.note:''));
}
function queue(c,r,actorId,reason) {
  if(r.automatic) {
    try { apply(c,r,actorId); return; } catch(error) { reason=error.message; }
  }
  r.status='pending';r.reason=reason;
  if(actorId) r.pendingFor=actorId;
  log(c,r,'Waiting for DM · '+reason);
}
export function interact(c,key,command,options={}) {
  const r=find(c.mechanisms,key);require(r,'Select a current mechanism.');
  const {source}=roomAt(c,r), actorId=options.actorId||r.pendingFor;
  const total=Number(options.total);
  if(command==='remove') {c.mechanisms.splice(c.mechanisms.indexOf(r),1);return;}
  if(command==='reset'||command==='skip') {
    if(r.when==='fuel' && command==='reset'&&source) {
      r.remaining=r.amount;
      if(source.kind==='token') source.lightRadius=r.strength;else source.unlit=false;
    }
    r.status='armed';r.last=now(c);r.progress=0;r.detected=false;delete r.pendingFor;delete r.reason;
    log(c,r,command==='reset'?'Rearmed':'Skipped');return;
  }
  require(['pending','armed'].includes(r.status),'Rearm this mechanism first.');
  if(command==='detect'||command==='disarm') {
    require(options.total!==''&&Number.isFinite(total),'Enter the Discord roll total.');
    if(command==='detect') {
      r.detected=total>=r.dc;log(c,r,r.detected?'Found · '+r.note:'Search unsuccessful');return;
    }
    if(total>=r.disarm) {r.status='disabled';delete r.pendingFor;log(c,r,'Disarmed');}
    else if(['alarm','harm','collapse'].includes(r.effect)) queue(c,r,actorId,'Failed disarm attempt');
    else log(c,r,'Disarm unsuccessful');
    return;
  }
  if(command==='approve') {require(r.status==='pending','No pending action.');apply(c,r,actorId);return;}
  require(command==='use'&&r.status==='armed','Choose a valid interaction.');
  if(r.when==='lock') {
    const wallet=accounts(c).filter(a=>a.id==='party'||a.id===packId(actorId));
    const key=w => w.items.find(i=>i.quantity>0 && i.name.toLowerCase()===r.answer.trim().toLowerCase());
    const held=wallet.find(key);
    require(held,'The selected character or party must carry '+r.answer+'.');
    if(r.consume) {
      const a=find(c.economy.accounts,held.id);
      removeItem(a,key(a),1);logEntry(c,'Used '+r.answer+' · '+r.name);
    }
  }
  if(r.when==='puzzle') {
    const values=s=>s.split(',').map(p=>p.trim().toLowerCase()).filter(Boolean);
    const sequence=values(r.answer), input=values(options.answer||'');
    require(input.length,'Enter a symbol or combination.');
    for(const symbol of input) {
      if(sequence[r.progress]!==symbol) {r.progress=0;log(c,r,'Incorrect sequence · reset');return false;}
      r.progress++;
    }
    if(r.progress!==sequence.length) {log(c,r,r.progress+' of '+sequence.length+' symbols matched');return false;}
  }
  if(r.when==='search'&&r.dc>0) {
    require(Number.isFinite(total)&&options.total!=='','Enter the search total.');
    if(total<r.dc) {log(c,r,'Nothing found');return false;}
    r.detected=true;
  }
  apply(c,r,actorId);
  return true;
}
function occupants(c,floor) {
  const players=new Set(c.entries.filter(e=>e.type==='character').map(e=>e.id));
  return floor?.objects.filter(o=>o.kind==='token'&&players.has(o.entryId)&&!o.hidden)||[];
}
function inZone(source,p,r) {
  if(!p||!source) return false;
  return r.when==='near'? Math.hypot(p.x-source.x,p.y-source.y)<=r.radius : withinRoom(source,p);
}
function crosses(source,a,b) {
  // A single drag over a narrow pressure plate counts even if both endpoints lie outside.
  const cos=Math.cos(source.angle*Math.PI/180),sin=Math.sin(source.angle*Math.PI/180);
  let lo=0,hi=1;
  for(const [x,y,w] of [[cos,sin,source.w],[-sin,cos,source.h]]) {
    const p=(a.x-source.x)*x+(a.y-source.y)*y, d=(b.x-a.x)*x+(b.y-a.y)*y;
    if(Math.abs(d)<1e-8) {if(Math.abs(p)>w/2) return false;continue;}
    const t=(-w/2-p)/d,u=(w/2-p)/d;
    lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
  }
  return lo<=hi;
}
export function processMechanisms(before,c) {
  if(!before?.mechanisms?.length||!c.mechanisms?.length) return;
  if(now(c)<now(before)&&before.journeyUndo?.at(-1)?.before?.now===now(c)&&
    before.journeyUndo.length>(c.journeyUndo?.length||0)) return;
  const candidates=[];
  for(const r of c.mechanisms) {
    const previous=find(before.mechanisms,r.id);
    if(!previous||r.status!=='armed'||JSON.stringify(previous)!==JSON.stringify(r)) continue;
    const {source,floor,plan}=roomAt(c,r),old=roomAt(before,r);
    if(!source||!old.source) continue;
    let cause,actor;
    if(r.when==='exit') {
      if(old.plan.floors.some(f=>occupants(before,f).length)&&!plan.floors.some(f=>occupants(c,f).length))
        cause='The party left '+plan.name;
    } else if(['enter','leave','near','plate','reset'].includes(r.when)) {
      const prior=occupants(before,old.floor), current=occupants(c,floor);
      const inside=o=>inZone(source,o,r);
      if(r.when==='reset') {
        if(current.length) {r.last=now(c);continue;}
        if(prior.length) {r.last=now(c);continue;}
        if(now(c)-r.last>=r.interval) cause='Floor has been empty for '+r.interval+' minutes';
      } else if(r.when==='leave') {
        if(prior.some(inside)&&!current.some(inside)) cause='The area is empty';
      } else {
        const visitor=current.find(p=>{
          const a=find(prior,p.id);
          if(a && a.x===p.x && a.y===p.y) return false;
          return !inside(a)&&(inside(p)||r.when==='plate'&&a&&crosses(source,a,p));
        });
        if(visitor) {actor=visitor.entryId;cause=find(c.entries,actor).name+' · '+triggers[r.when];}
      }
    } else if(['fuel','patrol'].includes(r.when)) {
      if(r.when==='fuel'&&(source.unlit||source.kind==='token'&&!source.lightRadius)) {r.last=now(c);continue;}
      const interval=r.when==='patrol'?Math.ceil(r.interval/(1+alertLevel(c,r))):r.interval;
      if(now(c)-r.last>=interval || (r.when==='patrol'&&c.combat.round>before.combat.round)) cause='Time advanced';
    }
    if(cause) candidates.push([r,actor,cause]);
  }
  for(const [r,actor,cause] of candidates) if(r.status==='armed') queue(c,r,actor,cause);
  // An automatic plate can open a door that raises the alarm. Resolve those
  // edges independent of creation order, at most once per rule per write.
  const edges=c.mechanisms.filter(r=>['door','chest','defeated','alert'].includes(r.when)&&r.status==='armed'
    &&JSON.stringify(find(before.mechanisms,r.id))===JSON.stringify(r));
  const fired=new Set();
  let again=true;
  while(again) {
    again=false;
    for(const r of edges) {
      if(fired.has(r)||r.status!=='armed')continue;
      const {source}=roomAt(c,r), old=roomAt(before,r).source;
      if(!source||!old)continue;
      const threshold=r.threshold??r.amount;
      let cause;
      if(r.when==='door'&&source.doorState==='open'&&old.doorState!=='open')cause='Door opened';
      if(r.when==='chest'&&chest(c,r)?.open&&!chest(before,r)?.open)cause='Container opened';
      if(r.when==='defeated'&&activeActor(before.combat,source.entryId)?.hp>0&&activeActor(c.combat,source.entryId)?.hp===0)cause='Creature down';
      if(r.when==='alert'&&alertLevel(before,r)<threshold&&alertLevel(c,r)>=threshold)cause='Alarm level '+alertLevel(c,r);
      if(!cause)continue;
      fired.add(r);queue(c,r,null,cause);
      again ||= r.automatic;
    }
  }
}
