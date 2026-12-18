// Map uses are commands against the current seat and scene. Browser input
// contains no rolls, prices, actor ids, effect names, rule ids or grant flags.
import {createHash,randomInt,randomUUID} from 'node:crypto';
import {projectInterior} from '../public/interiors/schema.mjs';
import {activeObjects,isBroken,layerLocked,walkableStep} from '../public/interiors/construction.mjs';
import {barriers,clearRay,floorSight,sightRoster} from '../public/interiors/explore.mjs';
import {isLightSource} from '../public/interiors/light-sources.mjs';
import {chargeStep} from '../public/interiors/march.mjs';
import {interactionChoices,interactionKinds,interactionSummary,triggerKinds,validObjectRequest} from '../public/interiors/object-actions.mjs';
import {activeActor} from '../public/adventure.mjs';
import {applySheetAction} from '../public/hero-actions.mjs';
import {soundscapes} from '../public/ambience-state.mjs';
import {beastPool} from '../public/form-health.mjs';
import {modifier} from '../public/sheet-details.mjs';
import {rollMode} from '../public/check-modes.mjs';
import {craft,packId,coins,itemLabel,marketAccess} from '../public/economy.mjs';
import {advanceQuest,interact} from '../public/mechanisms.mjs';
import {recordMoment} from '../public/session-run.mjs';

const find=(rows,id)=>rows?.find(r=>r.id===id);
const fields=(v,allowed)=>v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).every(k=>allowed.includes(k));
function require(ok) {
  // Exception text from a DM-authored mechanism can contain a password,
  // NPC or item name. The HTTP boundary replaces all such errors.
  if(!ok)throw Error('Interaction unavailable.');
}
function shape(o) {
  const angle=o.angle*Math.PI/180, c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  const dx=(c*o.w+s*o.h)/2,dy=(s*o.w+c*o.h)/2;
  return [o.x-dx,o.y-dy,o.x+dx,o.y+dy];
}
function crossesBox([ax,ay,bx,by],[x1,y1,x2,y2]) {
  // Liang–Barsky intersection, including a wall ending inside the box.
  let t1=0,t2=1;
  for(const [a,d,min,max] of [[ax,bx-ax,x1,x2],[ay,by-ay,y1,y2]]) {
    if(Math.abs(d)<1e-8) {if(a<min||a>max)return false;continue;}
    const u=(min-a)/d,v=(max-a)/d;
    t1=Math.max(t1,Math.min(u,v));t2=Math.min(t2,Math.max(u,v));
    if(t2<t1)return false;
  }
  return true;
}
function push(ctx) {
  const {token,o,level,plan,sight,active}=ctx;
  require(!o.groupId&&!o.structure&&!o.onSurface&&!o.destination&&!o.toFloor&&o.w<=3&&o.h<=3);
  const x=o.x-token.x,y=o.y-token.y;
  require(Math.hypot(x,y)>.1);
  const horizontal=Math.abs(x)>=Math.abs(y);
  const dx=horizontal?Math.sign(x):0,dy=horizontal?0:Math.sign(y);
  const end={...o,x:o.x+dx,y:o.y+dy};
  const [a,b,c,d]=shape(o);
  const swept=[a+Math.min(0,dx),b+Math.min(0,dy),c+Math.max(0,dx),d+Math.max(0,dy)];
  const [l,t,r,v]=swept;
  require(l>=0&&t>=0&&r<=plan.width&&v<=plan.height&&sight.sees(end)&&walkableStep(active,o,end));
  const inside=[l+.001,t+.001,r-.001,v-.001];
  require(!barriers(active,'move').some(edge=>crossesBox(edge,inside)));
  for(let i=Math.floor(l);i<Math.ceil(r);i++)for(let j=Math.floor(t);j<Math.ceil(v);j++) {
    require(sight.sees({x:i+.5,y:j+.5}));
  }
  for(const piece of level.objects) {
    if(piece===o||piece===token||!['prop','token'].includes(piece.kind)||isBroken(piece))continue;
    const [left,top,right,bottom]=shape(piece);
    require(left>=r-.001||top>=v-.001||right<=l+.001||bottom<=t+.001);
  }
  o.x=end.x;o.y=end.y;
}
function source(c,member,scene,payload,review=false) {
  require(member?.role==='player'&&member.characterId&&scene?.type==='floor'&&
    scene.bid===payload.bid&&scene.fid===payload.fid);
  const plan=find(c.interiors,scene.bid),level=find(plan?.floors,scene.fid);
  const token=find(level?.objects,payload.tokenId),o=find(level?.objects,payload.request.objectId);
  const actor=find(c.entries,member.characterId);
  require(token?.kind==='token'&&actor?.type==='character'&&actor.id===token.entryId&&o?.kind==='prop'&&
    token.x===payload.request.fromX&&token.y===payload.request.fromY&&!isBroken(token)&&
    (review ? token.request===payload.request : !token.request));
  const projection=projectInterior(c,plan.id,level.id,member);
  const shown=projection.interiors[0].floors[0];
  const icon=find(shown.objects,o.id);
  require(shown.control?.tokenId===token.id&&icon?.interaction&&icon.interaction.kind===o.interaction.kind&&
    Math.hypot(o.x-token.x,o.y-token.y)<=2);
  // A solid cupboard can be reached from its own face. Keep all other
  // barriers, including windows and secret doors, in both ray tests.
  const active=activeObjects(level).filter(row=>row!==o&&row!==token);
  require(clearRay(barriers(active,'move'),token,o,true)&&clearRay(barriers(active),token,o,true)&&
    walkableStep(active,token,o));
  const sight=floorSight(plan,level,sightRoster(c),actor.id,c.night===true);
  require(sight.sees(o)&&sight.sees(token));
  chargeStep(c.combat,level.objects,level.objects,{entries:c.entries,playerId:actor.id,level});
  return {c,plan,level,actor,member,scene,token,o,active,projection,sight,use:o.interaction};
}
function options(ctx) {
  const {c,plan,level,actor,member,scene,o,token,projection,sight,use}=ctx;
  const {target,kind}=use;
  const rules=level.exploration;
  let approval=use.approval || rules.movement==='ask';
  let dependency,detail='';
  let choices=interactionChoices(kind);
  if(kind==='sit') {
    choices=token.seated===o.id?['stand']:['sit'];
    require(choices[0]==='stand'||!level.objects.some(p=>p.kind==='token'&&p.seated===o.id));
  }
  if(kind==='read') detail='Only your seat receives the text.';
  if(kind==='play') detail='Change the shared soundscape to '+soundscapes[use.sound]+'.';
  if(kind==='rest') detail='Recover your character’s normal rest benefits. No Hit Dice are spent. The DM controls the campaign clock.';
  if(kind==='heal') detail='Recover up to '+use.amount+' HP.';
  if(kind==='craft') {
    dependency=find(c.economy?.catalog,target);
    require(dependency?.material);
    const item=dependency;
    detail='Make '+item.quantity+' × '+itemLabel(item)+' using '+item.required+' × '+item.material+
      (item.fee?' and '+coins(item.fee):'')+' from your own pack.';
  }
  if(kind==='quest') {
    dependency=find(c.entries,target);
    require(dependency?.type==='quest'&&dependency.status!=='Completed');
    // No unpublished quest names or objectives belong in a prompt.
    detail='Advance one step of the linked quest.';
  }
  if(kind==='shop'||kind==='loot') {
    const offer=find(c.economy?.accounts,target);
    require(offer?.kind===(kind==='shop'?'merchant':'chest')&&offer.planId===plan.id&&offer.floorId===level.id&&
      offer.propId===o.id&&marketAccess(c,member,scene,projection)(offer));
    dependency=offer.id;
    detail='Open '+offer.name+' in Market. Your DM reviews transfers and purchases.';
  }
  if(kind==='lights') {
    ctx.lamps=level.objects.filter(p=>p.groupId===target&&isLightSource(p)&&!isBroken(p)&&!p.locked&&
      !layerLocked(level,p)&&!sight.hidden(p));
    require(ctx.lamps.length);
    dependency=ctx.lamps.map(p=>[p.id,!!p.unlit]);
    detail='Switch the linked lamps together.';
  }
  if(triggerKinds.includes(kind)) {
    const r=find(c.mechanisms,target);
    require(r&&r.bid===plan.id&&r.fid===level.id&&r.source===o.id&&r.status==='armed'&&r.when===kind);
    const dest=r.target?find(level.objects,r.target):o;
    // A linked door can raise an alarm and then reveal an NPC in the
    // store's trigger pass. Obtain DM approval before entering that chain,
    // and expire the request if any of the linked rules are edited.
    const cascade=c.mechanisms.filter(other=>other.bid===r.bid&&other.fid===r.fid&&
      ['door','chest','defeated','alert'].includes(other.when)&&other.status==='armed'&&other.automatic);
    const linked=cascade.some(other=>
      (['open','toggle'].includes(r.effect)&&other.when==='door'&&other.source===dest?.id)||
      (r.effect==='alarm'&&other.when==='alert')||
      (r.effect==='loot'&&other.when==='chest')||
      (r.effect==='harm'&&other.when==='defeated'));
    // Automatic trigger settings never give players authority to reveal
    // concealed targets. A DM must inspect and confirm sensitive effects.
    approval ||= linked || !r.automatic || r.consume || ['show','collapse','harm','clear','loot','quest'].includes(r.effect) ||
      !!(dest && (sight.hidden(dest)||layerLocked(level,dest)||dest.locked));
    dependency=[r,dest,linked?cascade:[]];
    if(kind==='lock')detail=r.consume?'A matching key in your pack or party treasury will be consumed.':'Try a key from your pack or party treasury.';
    if(kind==='search')detail='The host rolls Investigation using your character’s sheet.';
  }
  const stamp=createHash('sha256').update(JSON.stringify([
    c.id,member.id,actor.id,scene.bid,scene.fid,token.id,token.x,token.y,token.seated,
    rules.movement,o,dependency,choices,approval,
  ])).digest('hex');
  return {stamp,approval,kind,detail,choices};
}
function checkRoll(actor) {
  const skill=actor.details?.skills?.investigation;
  const bonus=modifier(actor.scores?.[skill?.stat??3],actor.proficiency,skill)??0;
  const {mode}=rollMode(actor.details,'investigation');
  const die=randomInt(1,21);
  return bonus+(mode==='advantage'?Math.max(die,randomInt(1,21)):
    mode==='disadvantage'?Math.min(die,randomInt(1,21)):die);
}
function apply(ctx,request) {
  const {c,token,actor,o,use}=ctx;
  const {kind,target}=use;
  const {choice}=request;
  const reply={message:'Interaction complete.'};
  let used=true;
  switch(kind) {
    case 'read':reply.read={title:use.title,text:use.text};break;
    case 'sit': {
      if(choice==='stand')delete token.seated;
      else token.seated=o.id;
      reply.message=choice==='stand'?'You stand up.':'You sit down.';
      break;
    }
    case 'rest':{
      const current=activeActor(c.combat,actor.id)||actor.resources;
      const max=current?.maxHp??actor.maxHp;
      require(Number.isInteger(max)&&max>0&&(current?.hp??max)>0&&current?.failure!==3);
      applySheetAction(c,actor,{action:choice==='long'?'longRest':'shortRest',amount:0});
      reply.message=choice==='long'?'Long rest completed.':'Short rest completed.';
      break;
    }
    case 'play':
      c.atmosphere={effects:true,...c.atmosphere,sound:use.sound};
      reply.message='Soundscape · '+soundscapes[use.sound];break;
    case 'heal': {
      const current=beastPool(actor)||activeActor(c.combat,actor.id)||actor.resources;
      const hp=current?.hp??actor.maxHp,max=current?.maxHp??actor.maxHp;
      require(Number.isInteger(max)&&max>hp&&current?.failure!==3);
      applySheetAction(c,actor,{action:'heal',amount:use.amount});
      reply.message='Recovered '+Math.min(max-hp,use.amount)+' HP.';break;
    }
    case 'craft':
      craft(c,packId(actor.id),target,1);
      reply.message='Crafted one batch. Check your pack in Market.';break;
    case 'push':push(ctx);reply.message='Pushed one square.';break;
    case 'quest':advanceQuest(c,target);reply.message='Advanced the quest.';break;
    case 'shop': case 'loot':reply.market=target;break;
    case 'lights': {
      const off=ctx.lamps.some(p=>!p.unlit);
      for(const row of ctx.lamps)row.unlit=off;
      reply.message='Switched the lamps '+(off?'off.':'on.');break;
    }
    default: {
      require(triggerKinds.includes(kind));
      const total=kind==='search'? checkRoll(actor):undefined;
      used=interact(c,target,'use',{actorId:actor.id,answer:request.answer,total});
      reply.message=(kind==='search'?'Investigation '+total+' · ':'')+(used?'Activated.':'Nothing happens.');
    }
  }
  if(used&&use.uses!==undefined)use.uses--;
  if(c.run?.started)recordMoment(c,'Interaction',actor.name+' · '+interactionSummary(ctx.level,{request})+
    (used?'':' · No effect'));
  delete token.request;
  return reply;
}

// A fresh, short-lived, single-use challenge ties the form to the actual
// server state. Neither a duplicated HTTP request nor a stale tab can spend
// materials twice, re-run a switch or retarget an approval.
export function inspectObject(tickets,c,member,scene,payload) {
  const q=payload?.request;
  require(fields(q,['action','fromX','fromY','objectId'])&&q.action==='inspect');
  const ctx=source(c,member,scene,payload);
  const {stamp,...info}=options(ctx);
  const ticket=randomUUID();
  tickets.set(member.id,{stamp,ticket,until:Date.now()+120000});
  return {...info,ticket,title:interactionKinds[info.kind]};
}
export function useObject(tickets,c,member,scene,payload) {
  const q=payload?.request;
  require(fields(q,['action','fromX','fromY','objectId','choice','ticket','answer'])&&q.action==='interact');
  const grant=tickets.get(member.id);
  require(grant&&grant.ticket===q.ticket&&grant.until>=Date.now());
  tickets.delete(member.id);
  const ctx=source(c,member,scene,payload);
  const {approval,stamp,kind,choices}=options(ctx);
  require(grant.stamp===stamp&&choices.includes(q.choice));
  const request={id:q.ticket,action:'interact',objectId:q.objectId,kind,choice:q.choice,stamp,seat:member.id,
    characterId:member.characterId,fromX:q.fromX,fromY:q.fromY,
    ...(q.answer!==undefined?{answer:q.answer}:{})};
  require(validObjectRequest(request));
  if(approval) {
    ctx.token.request=request;
    if(c.run?.started)recordMoment(c,'Request',ctx.actor.name+' · '+interactionSummary(ctx.level,ctx.token));
    return {pending:true};
  }
  return apply(ctx,request);
}
export function approveObject(c,member,scene,command) {
  const token=find(find(find(c.interiors,command.bid)?.floors,command.fid)?.objects,command.tokenId);
  const request=token?.request;
  require(validObjectRequest(request)&&request.id===command.requestId&&request.seat===member?.id&&
    request.characterId===member.characterId);
  const ctx=source(c,member,scene,{...command,request},true);
  const {approval,stamp,choices}=options(ctx);
  require(approval&&stamp===request.stamp&&choices.includes(request.choice)&&ctx.use.kind===request.kind);
  return apply(ctx,request);
}
