import {formOf} from '../form-health.mjs';
import { barriers, clearRay } from './explore.mjs';
import { surfaceLayer, onStroke } from './outdoors.mjs';
import { inContour } from './terrain.mjs';
import { walkableStep, activeObjects } from './construction.mjs';

const rough = new Set(['swamp','mud','snow','dune','scrub','water','deepwater','ice','lava']);
const offsets = [[0,-1],[1,0],[0,1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]];
export function walkAllowance(actor, person, round) {
  const speed = actor.walkSpeed ?? Number(String(formOf(person)?.speed||person?.speed||'').match(/\b(\d{1,3})(?:\s*(?:ft\.?|feet))?\b/i)?.[1] ?? 30);
  const spent = actor.walkRound === round ? actor.feetMoved || 0 : 0;
  return {speed,spent,left:Math.max(0,speed-spent),rough:actor.ignoreTerrain!==true};
}
// A player's own action ledger is the only one sent to that seat. In
// particular, do not include the current enemy, the queue or DM exceptions.
export function publicTurn(combat, character) {
  if (!character?.id) return null;
  const active = combat.combatants[combat.turn];
  const actor = active?.entryId === character.id ? active : combat.combatants.find(a => a.entryId === character.id);
  if (!actor || actor.concealed) return null;
  const { left, speed, spent } = walkAllowance(actor, character, combat.round);
  return { strictTurn: !!combat.strictTurn, strictMovement: !!combat.strictMovement,
    active: active === actor, left, speed, spent,
    action: !actor.spentAction, bonus: !actor.spentBonus, reaction: !actor.spentReaction };
}
// A path or finished floor overrides rough ground below it. Work on the local
// area only. Never allocate a full second representation of a large town.
function materials(objects, token, radius) {
  const surfaces = objects.filter(o => (o.kind==='room'||o.kind==='floor') &&
    Math.hypot(o.x-token.x,o.y-token.y) <= radius*1.5+Math.hypot(o.w,o.h)/2)
    .sort((a,b)=>surfaceLayer(a)-surfaceLayer(b)).reverse()
    .map(o=>({o,c:Math.cos(o.angle*Math.PI/180),s:Math.sin(o.angle*Math.PI/180)}));
  return p => {
    for(const {o,c,s} of surfaces) {
      const dx=p.x-o.x,dy=p.y-o.y, x=c*dx+s*dy, y=c*dy-s*dx;
      if (Math.abs(x)>o.w/2 || Math.abs(y)>o.h/2 ||
          (o.route && !onStroke(o,x,y,0)) ||
          (o.outline && !inContour(o.outline,x/o.w+.5,y/o.h+.5))) continue;
      return rough.has(o.style);
    }
    return false;
  };
}

export function walkRange(plan,level,token,feet,terrain=true) {
  const maxSteps=Math.min(36,Math.floor(Math.max(0,feet)/5));
  const objects=activeObjects(level), structures=objects.filter(o=>o.structure);
  const isRough=terrain ? materials(objects,token,maxSteps) : ()=>false;
  const walls=barriers(objects,'move').filter(([x,y,a,b])=>
    Math.min(x,a)<=token.x+maxSteps+1 && Math.max(x,a)>=token.x-maxSteps-1 &&
    Math.min(y,b)<=token.y+maxSteps+1 && Math.max(y,b)>=token.y-maxSteps-1);
  // One bucket per distance in squares. Each step costs one or two.
  const key=(x,y)=>(y+36)*73+x+36;
  const cells=new Map(), buckets=Array.from({length:maxSteps+1},()=>[]);
  const start={x:token.x,y:token.y,dx:0,dy:0,cost:0};
  cells.set(key(0,0),start);
  buckets[0].push(start);
  for(let i=0;i<maxSteps;i++) for(const prev of buckets[i]){
    if(prev.cost!==i*5) continue;
    for(const [u,v] of offsets) {
      const dx=prev.dx+u,dy=prev.dy+v, id=key(dx,dy);
      if(cells.has(id)) continue;
      const p={x:start.x+dx,y:start.y+dy,dx,dy};
      if(p.x<token.w/2 || p.y<token.h/2 ||
        p.x>plan.width-token.w/2 || p.y>plan.height-token.h/2 || !clearRay(walls,prev,p,true) ||
        (structures.length && !walkableStep(structures,prev,p))) continue;
      const hard=isRough(p), total=i+(hard?2:1);
      if(total>maxSteps) continue;
      // Entering a given square has a fixed cost. The first valid predecessor
      // reached in distance order is therefore already a shortest route.
      Object.assign(p,{prev,hard,cost:total*5});
      cells.set(id,p);buckets[total].push(p);
    }
  }
  return {cells, at(x,y) {
    const dx=Math.round(x-start.x),dy=Math.round(y-start.y);
    return Math.max(Math.abs(dx),Math.abs(dy))<=maxSteps ? cells.get(key(dx,dy)) : undefined;
  }};
}
export function spendSteps(combat, cost) {
  const current=combat.combatants[combat.turn];
  if (!current) return;
  current.feetMoved=(current.walkRound===combat.round?current.feetMoved||0:0)+cost;
  current.walkRound=combat.round;
}
function stepCost(before, start, end, actor) {
  const dx=end.x-start.x,dy=end.y-start.y;
  const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));
  if(!n) return 0;
  const hard=actor.ignoreTerrain ? ()=>false : materials(before,start,n);
  let cost=0;
  for(let i=1;i<=n;i++) cost+=hard({x:start.x+dx*i/n,y:start.y+dy*i/n})?10:5;
  return cost;
}
// Both free movement and queued requests enter here. Check a queued route
// now, but charge only when it is actually approved against the latest turn.
export function chargeStep(combat, before, after, { entries = [], playerId, dm = false, level } = {}) {
  const current=combat?.combatants[combat.turn];
  if (!current) return;
  const override=dm && !playerId && combat.dmOverride === true;
  const ends = new Map(after.filter(o => o.kind === 'token').map(o => [o.id,o]));
  const totals=new Map();
  let moved = false;
  for (const start of before) {
    if (start.kind!=='token' || (playerId && playerId!==start.entryId)) continue;
    const updated=ends.get(start.id);
    if (!updated) continue;
    const queued = playerId && !start.request && updated.request;
    const end = queued?.action==='move' ? queued : updated;
    const changed = end.x!==start.x || end.y!==start.y;
    if (!changed && !playerId) continue;
    const actor = current.entryId===start.entryId ? current :
      combat.combatants.find(a=>a.entryId===start.entryId);
    if (!actor && !playerId) continue; // free arrangement of scenery and bystanders
    if (!override && combat.strictTurn && actor!==current)
      throw Error('Wait for your turn or ask the DM to override this move.');
    if (!changed) continue;
    moved = true;
    if (!actor || override || (!combat.strictMovement && actor!==current)) continue;
    const cost=(totals.get(actor)||0)+stepCost(level ? activeObjects(level) : before,start,end,actor);
    const { left } = walkAllowance(actor, entries.find(e=>e.id===actor.entryId), combat.round);
    if (combat.strictMovement && cost>left)
      throw Error('That move exceeds the remaining movement budget ('+left+' ft).');
    if (!queued) totals.set(actor,cost);
  }
  if (override && moved) delete combat.dmOverride;
  const changes=[];
  for(const [actor,cost] of totals) {
    actor.feetMoved=(actor.walkRound===combat.round?actor.feetMoved||0:0)+cost;
    actor.walkRound=combat.round;
    changes.push({actorId:actor.id,round:combat.round,delta:-cost});
  }
  return changes.length>1 ? changes : changes[0];
}

// Edit history is local. Never charge the current turn for undoing a
// different character's move, and never rewind an edited combat round.
export function replaySteps(combat,step) {
  if (Array.isArray(step)) return step.map(row=>replaySteps(combat,row)).filter(Boolean);
  if (!step || combat.round!==step.round) return;
  const actor=combat.combatants.find(a=>a.id===step.actorId);
  if (!actor || actor.walkRound!==step.round) return;
  const old=actor.feetMoved||0;
  actor.feetMoved=Math.max(0,old+step.delta);
  return {...step,delta:old-actor.feetMoved};
}
