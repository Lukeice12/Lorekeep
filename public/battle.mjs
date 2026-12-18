// Encounter rules and scoped, durable undo. Nothing in battleLog, reserves
// or presets is projected to a player. Roll decisions are separate from effects.
import { id } from './shared.mjs';
import { validateResources } from './adventure.mjs';
import {activeActor,formOf} from './form-health.mjs';
import { isLightSource } from './interiors/light-sources.mjs';
import { validTemplate } from './interiors/areas.mjs';
import { walkAllowance } from './interiors/march.mjs';

const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const copy = value => structuredClone(value);
const requireThat = (ok, text) => { if (!ok) throw Error(text); };
const key = s => typeof s === 'string' && /^[a-z0-9_][a-z0-9_.:-]{0,127}$/i.test(s);
const int = (n, min=0, max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n>=min && n<=max;
const text = (s,max=300) => typeof s === 'string' && s.length<=max;
const optional = (s,check) => s===undefined || check(s);
const array = (rows, max, check) => Array.isArray(rows) && rows.length<=max && rows.every(check);
const keyed = (rows,max,check) => array(rows,max,r=>r && key(r.id) && check(r)) && new Set(rows.map(r=>r.id)).size===rows.length;
const flags = (obj, names) => names.every(k=>optional(obj[k],v=>typeof v==='boolean'));
const byId = (rows, k) => rows?.find(r=>r.id===k);
const floorFor = (c, ref) => byId(byId(c.interiors, ref.bid)?.floors,ref.fid);
const messages = new WeakMap();
export const noteBattle = (c,label) => messages.set(c,label);
export const encounterName = combat => combat.title || (combat.encounterId ? 'Encounter '+combat.encounterId.slice(0,6) : 'Encounter');
export function ensureEncounter(combat) {
  return combat.encounterId ||= id();
}
export function addCondition(combat, actor, name, rounds) {
  name = name.trim();
  requireThat(text(name,120) && name && int(rounds,0,999),'Enter a condition and a duration of 0–999 rounds.');
  const existing = actor.conditions.find(s=>s.toLowerCase()===name.toLowerCase());
  if (!existing) actor.conditions.push(name);
  if (actor.timed) actor.timed=actor.timed.filter(t=>t.name!==(existing || name));
  if (rounds) (actor.timed ??= []).push({name:existing || name, until:combat.round+rounds});
}
export function expireConditions(combat) {
  for (const actor of combat.combatants) {
    if (!actor.timed?.length) continue;
    const expired = new Set(actor.timed.filter(t=>t.until<=combat.round).map(t=>t.name));
    actor.conditions=actor.conditions.filter(name=>!expired.has(name));
    actor.timed=actor.timed.filter(t=>t.until>combat.round && actor.conditions.includes(t.name));
  }
}
export function startTurn(combat) {
  const actor=combat.combatants[combat.turn];
  if (!actor) return;
  for (const k of ['spentAction','spentBonus','spentReaction']) delete actor[k];
  if (actor.boss) actor.boss.legendary=actor.boss.maxLegendary;
  delete combat.dmOverride;
  expireConditions(combat);
}
export function resolveFocus(actor, passed) {
  requireThat(actor?.focus && actor.focusChecks?.length,'This concentration check has already been resolved.');
  if (passed) actor.focusChecks.shift();
  else actor.focus='';
  if (!actor.focus || !actor.focusChecks.length) delete actor.focusChecks;
}
export function reserveReady(combat,r) {
  if (r.trigger==='round') return combat.round>=r.round;
  if (r.trigger==='hp') return byId(combat.combatants,r.target)?.hp<=r.hp;
  return false;
}
export function queueReserve(combat,fighter,rule) {
  requireThat(fighter && !combat.reserves?.some(r=>r.fighter.id===fighter.id || (fighter.entryId && r.fighter.entryId===fighter.entryId)),
    'This combatant is already waiting.');
  const row={id:id(),fighter:copy(fighter),trigger:rule.trigger,cue:rule.cue?.trim() || ''};
  if (row.trigger==='round') row.round=Number(rule.round);
  if (row.trigger==='hp') {
    row.target=rule.target;
    row.hp=Number(rule.hp);
    requireThat(row.target!==fighter.id && byId(combat.combatants,row.target),'Choose a different combatant as the trigger.');
  }
  requireThat(validReserve(row),'Choose a valid round, HP threshold or manual cue.');
  (combat.reserves ??= []).push(row);
  return row;
}
export function releaseReserve(combat, reserveId, upsert) {
  const row=byId(combat.reserves,reserveId);
  requireThat(row,'This reinforcement is no longer waiting.');
  const current=combat.combatants[combat.turn]?.id;
  combat.reserves=combat.reserves.filter(r=>r!==row);
  upsert(combat,{...row.fighter,concealed:false,maskToken:false});
  if (current) combat.turn=combat.combatants.findIndex(a=>a.id===current);
  return row.fighter;
}
export function spendBoss(combat, actor, key) {
  const b=actor.boss;
  requireThat(b,'Configure boss actions first.');
  if (key==='lair') {
    requireThat(b.lair && b.lairRound!==combat.round,'The lair action is unavailable.');
    b.lairRound=combat.round;
  } else {
    requireThat(['legendary','resistances'].includes(key) && b[key]>0,'No uses remain.');
    b[key]--;
  }
}

// Presets retain references to this campaign's cast and one optional floor.
// Existing floor geometry, player assignments and codex text are never replaced.
function captureFloor(floor, bid, combat) {
  const roster=new Set([...combat.combatants,...(combat.reserves||[]).map(r=>r.fighter)].map(a=>a.entryId));
  return {bid, fid:floor.id, name:floor.name, nightSight:!!floor.exploration?.nightSight,
    areas:copy(floor.areas||[]), template:copy(floor.template||null),
    objects:floor.objects.flatMap(o=>o.kind==='token' && roster.has(o.entryId) ?
      [{id:o.id,entryId:o.entryId,x:o.x,y:o.y,lightRadius:o.lightRadius??null,darkvision:o.darkvision??null}] :
      isLightSource(o) ? [{id:o.id,unlit:!!o.unlit}] : [])};
}
export function savePreset(c,name,bid='',fid='') {
  name=name.trim();
  requireThat(name && text(name,100),'Enter a preset name of up to 100 characters.');
  requireThat(c.combat.combatants.length || c.combat.reserves?.length,'Add combatants before saving a preset.');
  requireThat((c.battlePresets?.length||0)<40,'Remove a preset before saving another.');
  const floor=bid && floorFor(c,{bid,fid});
  requireThat(!bid || floor,'Choose a current floor.');
  const combat=copy(c.combat);
  delete combat.dmOverride;
  delete combat.encounterId;
  for (const actor of combat.combatants)
    for (const pending of actor.focusChecks||[]) delete pending.requestId;
  const preset={id:id(),name,combat,night:!!c.night,scene:floor?captureFloor(floor,bid,combat):null};
  (c.battlePresets ??= []).unshift(preset);
  return preset;
}
export function loadPreset(c,presetId) {
  const p=byId(c.battlePresets,presetId);
  requireThat(p,'Choose a saved encounter.');
  const roster=[...p.combat.combatants,...(p.combat.reserves||[]).map(r=>r.fighter)];
  requireThat(roster.every(a=>!a.entryId || c.entries.some(e=>e.id===a.entryId && ['npc','character'].includes(e.type))),
    'This preset refers to a removed character. Save a new preset with the current cast.');
  const s=p.scene, floor=s && floorFor(c,s);
  if (s) {
    requireThat(floor,'This preset’s floor no longer exists.');
    const plan=byId(c.interiors,s.bid);
    const objects=new Map(floor.objects.map(o=>[o.id,o]));
    for (const saved of s.objects) {
      const o=objects.get(saved.id);
      requireThat(o && (saved.entryId ? o.kind==='token' && o.entryId===saved.entryId &&
        saved.x<=plan.width && saved.y<=plan.height && !o.request : isLightSource(o)),
        'A saved token or light is missing, outside this map or awaiting approval.');
    }
    for (const saved of s.objects) {
      const o=objects.get(saved.id);
      for (const field of saved.entryId ? ['x','y','lightRadius','darkvision'] : ['unlit'])
        if (saved[field]===null) delete o[field]; else o[field]=saved[field];
    }
    if (floor.exploration) floor.exploration.nightSight=s.nightSight;
    floor.areas=copy(s.areas);
    if (s.template) floor.template=copy(s.template); else delete floor.template;
  }
  c.combat={...copy(p.combat),title:p.name,encounterId:id()};
  if (floor) for(const area of floor.areas) if (area.until) area.encounterId=c.combat.encounterId;
  c.night=p.night;
  noteBattle(c,'Loaded '+p.name);
}

// Persist only changed battle fields. Restoring an old turn must never
// overwrite unrelated map edits, character details or newer Discord results.
const allowed = {
  form:['hp','active'], campaign:['combat','night'], floor:['areas','template'], rules:['nightSight'],
  object:['x','y','unlit','lightRadius','darkvision','request'], entry:['resources','visible'], roll:['applied','effect'],
  mechanism:['status','last','progress','detected','pendingFor','reason','remaining'],
  device:['doorState','hidden','unlit','durability'], quest:['objectives','status'], account:['open'],
  environment:['alerts','atmosphere'],
};
function target(c,patch) {
  if (patch.kind==='campaign' || patch.kind==='environment') return c;
  if (patch.kind==='entry' || patch.kind==='quest') return byId(c.entries,patch.id);
  if (patch.kind==='form'){
    const pc=byId(c.entries,patch.id);
    // A later rename is harmless. Never undo HP onto another transformation.
    if(pc?.type!=='character'||pc.details?.companions?.some(x=>x.active&&x.ref!==patch.ref))return;
    return pc.details?.companions?.find(x=>x.ref===patch.ref&&x.kind==='Wild Shape'&&
      x.profileKey===patch.profile&&x.formMode===patch.mode&&x.maxHp===patch.cap);
  }
  if (patch.kind==='roll') return byId(c.rolls,patch.id);
  if (patch.kind==='mechanism') return byId(c.mechanisms,patch.id);
  if (patch.kind==='account') return byId(c.economy?.accounts,patch.id);
  const f=floorFor(c,patch);
  if (patch.kind==='object' || patch.kind==='device') return byId(f?.objects,patch.id);
  if (patch.kind==='rules') return f?.exploration;
  return f;
}
function addPatch(out,kind,ref,before,after) {
  if (!before || !after) return;
  for (const field of allowed[kind]) {
    const prev=before[field]??null, next=after[field]??null;
    if (!same(prev,next)) out.push({kind,...ref,field,prev:copy(prev),next:copy(next)});
  }
}
function compareRows(out,kind,ref,before,after) {
  const old = new Map((before||[]).map(r=>[r.id,r]));
  for (const r of after||[]) addPatch(out,kind,{...ref,id:r.id},old.get(r.id),r);
}
// Damage entirely absorbed by the earlier Wild Shape pool does not
// change any combatant fields. Record that hit without copying a sheet.
function formDiffs(before,c){
  const patches=[];
  if(!before.combat?.combatants?.length||!c.combat?.combatants?.length)return patches;
  for(const entry of before.entries){
    if(entry.type!=='character')continue;
    const old=formOf(entry);
    if(!old?.ref||!old.profileKey||!old.maxHp||!old.formMode||!activeActor(before.combat,entry.id))continue;
    const actor=activeActor(c.combat,entry.id);
    if(!actor)continue;
    const key={id:entry.id,ref:old.ref,profile:old.profileKey,cap:old.maxHp,mode:old.formMode};
    const next=target(c,{kind:'form',...key});
    if(!next||(!next.active&&+next.hp!==0&&actor.hp!==0))continue;
    if(old.hp!==next.hp||old.active!==next.active)addPatch(patches,'form',key,old,next);
  }
  return patches;
}
function sceneDiffs(before,c,patches,changed,triggered) {
  const plans=new Map((before.interiors||[]).map(p=>[p.id,p]));
  for (const plan of c.interiors||[]) {
    const prev=plans.get(plan.id);
    if (!prev) continue;
    const floors=new Map(prev.floors.map(f=>[f.id,f]));
    for (const f of plan.floors) {
      const old=floors.get(f.id);
      if (!old) continue;
      const ref={bid:plan.id,fid:f.id};
      addPatch(patches,'floor',ref,old,f);
      if (changed) {
        addPatch(patches,'rules',ref,old.exploration,f.exploration);
        compareRows(patches,'object',ref,old.objects.filter(o=>o.kind==='token'||isLightSource(o)),
          f.objects.filter(o=>o.kind==='token'||isLightSource(o)));
        if (triggered) {
          // A lamp switch is already recorded above. A trigger can also
          // target unlit props, concealed tokens, destructible structures
          // or doors that are unrelated to the moving token.
          const devices=[];
          compareRows(devices,'device',ref,old.objects,f.objects);
          for(const row of devices) if (row.field!=='unlit' || !patches.some(p=>p.kind==='object' &&
            p.bid===ref.bid && p.fid===ref.fid && p.id===row.id && p.field==='unlit')) patches.push(row);
        }
      }
    }
  }
}
function summary(before,c,patches) {
  const a=before.combat,b=c.combat;
  const delta=[];
  const old=new Map(a.combatants.map(r=>[r.id,r]));
  for (const actor of b.combatants) {
    const prev=old.get(actor.id);
    if (!prev) {delta.push('Added '+actor.name);continue;}
    if (prev.hp!==actor.hp || prev.temporary!==actor.temporary)
      delta.push(actor.name+' · HP '+prev.hp+' → '+actor.hp+(prev.temporary!==actor.temporary?' · temp '+(prev.temporary||0)+' → '+(actor.temporary||0):''));
    if (prev.focus!==actor.focus) delta.push(actor.name+(actor.focus?' concentrates on '+actor.focus:' ended concentration'));
    if (!same(prev.conditions,actor.conditions)) delta.push(actor.name+' · '+(actor.conditions.join(', ')||'Conditions cleared'));
    if (prev.feetMoved!==actor.feetMoved) delta.push(actor.name+' · '+(actor.feetMoved||0)+' ft spent');
    if (!!prev.concealed!==!!actor.concealed) delta.push((actor.concealed?'Concealed ':'Revealed ')+actor.name);
  }
  for(const oldActor of a.combatants) if (!byId(b.combatants,oldActor.id)) delta.push('Removed '+oldActor.name);
  if (a.turn!==b.turn || a.round!==b.round) delta.unshift('Turn · '+(b.combatants[b.turn]?.name||'End'));
  for(const p of patches)if(p.kind==='form'){
    const name=byId(c.entries,p.id)?.name||'Druid';
    delta.push(name+' · '+(p.field==='active'?'Wild Shape ended':'Wild Shape HP '+p.prev+' → '+p.next));
  }
  if (patches.some(p=>p.kind==='floor')) delta.push('Spell areas changed');
  return delta.join(' · ') || 'Encounter updated';
}
export function recordBattle(before,c,{event:existing,triggered=false}={}) {
  const message=messages.get(c);
  messages.delete(c);
  if (!before || before.id!==c.id || !c.combat || message===false) return;
  const battle=c.combat, prior=before.combat;
  if (!same(battle,prior) && (battle.combatants.length || battle.reserves?.length)) ensureEncounter(battle);
  if ((prior.encounterId && battle.encounterId!==prior.encounterId) || battle.round!==prior.round || battle.turn!==prior.turn)
    delete battle.dmOverride;
  for(const actor of battle.combatants) {
    const old=byId(prior.combatants,actor.id);
    if (battle.strictMovement && actor.walkSpeed===undefined && (!prior.strictMovement || !old))
      actor.walkSpeed=walkAllowance(actor,byId(c.entries,actor.entryId),battle.round).speed;
    if (!actor.focus || (old && old.focus!==actor.focus)) delete actor.focusChecks;
    if (actor.timed) actor.timed=actor.timed.filter(t=>actor.conditions.includes(t.name));
  }
  const patches=formDiffs(before,c);
  const changed=patches.length>0||!same(battle,prior);
  // A timed area belongs to that encounter. Permanent marks survive a clear.
  if (changed) for(const p of c.interiors||[]) for (const f of p.floors) if (f.areas?.length)
    f.areas=f.areas.filter(a=>!a.until || (a.until>battle.round && (!a.encounterId || a.encounterId===battle.encounterId)));
  sceneDiffs(before,c,patches,changed,triggered);
  if (changed || message) compareRows(patches,'roll',{},before.rolls,c.rolls);
  if (!changed && !patches.length) return;
  addPatch(patches,'campaign',{},before,c);
  if (changed) {
    compareRows(patches,'entry',{},before.entries,c.entries);
    if (triggered) {
      compareRows(patches,'mechanism',{},before.mechanisms,c.mechanisms);
      compareRows(patches,'quest',{},before.entries.filter(e=>e.type==='quest'),c.entries.filter(e=>e.type==='quest'));
      compareRows(patches,'account',{},before.economy?.accounts,c.economy?.accounts);
      addPatch(patches,'environment',{},before,c);
    }
  }
  const label=(message || summary(before,c,patches)).slice(0,800);
  const context=battle.encounterId ? battle : prior;
  const event={id:existing?.id || id(),at:existing?.at ?? Date.now(),round:context.round,encounter:encounterName(context),label,patches};
  if (existing) c.battleLog[0]=event;
  else (c.battleLog ??= []).unshift(event);
  c.battleLog.length=Math.min(250,c.battleLog.length);
  // Keep the text history even when an unusually large battle or map pushes
  // its undo records past the two-million-character budget.
  let size=0,count=0;
  for(const row of c.battleLog) if (row.patches) {
    size+=JSON.stringify(row.patches).length;
    if (++count>16 || size>2_000_000) delete row.patches;
  }
}
// Browser and player moves already have a provisional event when they
// reach the store. A dungeon trigger may change that same actor again.
// Seal the original event once, after all consequences and before the
// session timeline is built. Keep both log streams intact on rollback.
export function finalizeBattle(before,c,processMechanisms) {
  const undone=undoEvent(before);
  if (undone && byId(c.battleLog,undone.id)?.undone && undone.patches.every(p=>{
    const obj=target(c,p);
    return obj && (p.field==='combat' ? same({...obj.combat,dmOverride:false},{...p.prev,dmOverride:false}) :
      same(obj[p.field]??null,p.prev));
  })) return;
  const top=c.battleLog?.[0];
  const event=top && !byId(before.battleLog,top.id) && !top.undone ? top : undefined;
  const custom=event && event.label!==summary(before,c,event.patches||[]).slice(0,800);
  processMechanisms(before,c);
  const triggered=c.mechanismLog?.[0]?.id!==before.mechanismLog?.[0]?.id;
  if ((event && !triggered) || (same(before.combat,c.combat)&&!formDiffs(before,c).length)) return;
  if (custom) noteBattle(c,event.label);
  recordBattle(before,c,{event,triggered});
}
export function undoEvent(c) {
  return c.battleLog?.find(e=>!e.undone && e.patches?.length);
}
export function undoBattle(c,expectedId) {
  const row=undoEvent(c);
  requireThat(row && row.id===expectedId,'The latest battle change has moved. Review the history again.');
  const updates=row.patches.map(p=>[target(c,p),p]);
  // An override is a one-use permission. Do not silently restore it, and
  // allow a second undo to cross the turn where it was originally granted.
  requireThat(updates.every(([obj,p])=>obj && (p.field==='combat' ?
    same({...obj.combat,dmOverride:false},{...p.next,dmOverride:false}):same(obj[p.field]??null,p.next))),
    'The encounter or map has changed elsewhere. Review it before correcting the turn manually.');
  for(const [obj,p] of updates) {
    if (p.prev===null) delete obj[p.field]; else obj[p.field]=copy(p.prev);
  }
  delete c.combat.dmOverride;
  delete row.patches;
  row.undone=true;
  messages.set(c,false);
}

function validBoss(b) {
  return b && int(b.maxLegendary,0,99) && int(b.legendary,0,b.maxLegendary) &&
    int(b.maxResistances,0,99) && int(b.resistances,0,b.maxResistances) &&
    text(b.lair,300) && int(b.lairRound) && keyed(b.phases,20,
      p=>int(p.hp,0,9999999) && text(p.label,180) && p.label.trim() && typeof p.active==='boolean');
}
function validActor(a) {
  if (!a || !key(a.id) || !text(a.name) || !a.name.trim() || !Number.isFinite(a.initiative) ||
    !int(a.hp) || !int(a.maxHp,1) || !Number.isSafeInteger(a.ac) || !Array.isArray(a.conditions)) return false;
  validateResources(a);
  return flags(a,['spentAction','spentBonus','spentReaction','maskToken']) &&
    optional(a.timed,v=>array(v,100,t=>t && text(t.name,120) && int(t.until,1))) &&
    optional(a.focusChecks,v=>array(v,100,r=>r && int(r.damage,1) && int(r.dc,10) && optional(r.requestId,key))) &&
    optional(a.boss,validBoss);
}
function validReserve(r) {
  return key(r.id) && validActor(r.fighter) && text(r.cue,180) && (r.trigger==='manual' ||
    (r.trigger==='round' && int(r.round,1,999999)) || (r.trigger==='hp' && int(r.hp,0,9999999) && key(r.target)));
}
function validCombat(b) {
  return b && int(b.round,1) && Array.isArray(b.combatants) && int(b.turn,0,Math.max(0,b.combatants.length-1)) &&
    keyed(b.combatants,Number.MAX_SAFE_INTEGER,validActor) &&
    flags(b,['strictTurn','strictMovement','dmOverride']) && optional(b.encounterId,key) &&
    optional(b.title,t=>text(t,100)) && optional(b.reserves,rows=>keyed(rows,100,validReserve));
}
function validAreas(rows) {
  return keyed(rows,32,a=>validTemplate(a) && text(a.name,100) && typeof a.shared==='boolean' &&
    (!a.owner || key(a.owner)) && (!a.encounterId || key(a.encounterId)) &&
    (a.until===null || int(a.until,1)));
}
function validScene(s) {
  return s===null || (s && key(s.bid) && key(s.fid) && text(s.name) && typeof s.nightSight==='boolean' &&
    validAreas(s.areas) && (s.template===null || validTemplate(s.template)) &&
    keyed(s.objects,5000,o=>o.entryId ? key(o.entryId) && [o.x,o.y].every(n=>Number.isFinite(n) && n>=0 && n<=512) &&
      [o.lightRadius,o.darkvision].every(n=>n===null || int(n,1,36)) : typeof o.unlit==='boolean'));
}
function validPatch(p) {
  if (!p || !Object.hasOwn(allowed,p.kind) || !allowed[p.kind].includes(p.field) ||
    !Object.hasOwn(p,'prev') || !Object.hasOwn(p,'next')) return false;
  if(p.kind==='form')return key(p.id)&&key(p.ref)&&key(p.profile)&&['beast','temporary'].includes(p.mode)&&
    typeof p.cap==='string'&&/^[1-9]\d{0,5}$/.test(p.cap)&&
    (p.field==='active'?p.prev==='form'&&p.next===null:
      [p.prev,p.next].every(n=>typeof n==='string'&&/^\d{1,6}$/.test(n)&&+n<=+p.cap));
  if (['floor','rules','object','device'].includes(p.kind) && !(key(p.bid) && key(p.fid))) return false;
  if (['object','roll','entry','mechanism','device','quest','account'].includes(p.kind) && !key(p.id)) return false;
  return [p.prev,p.next].every(v=>p.field==='combat'?validCombat(v):v===null ||
    (p.field==='areas'?validAreas(v):p.field==='template'?validTemplate(v):true));
}
export function validateBattle(c) {
  requireThat(validCombat(c.combat),'Invalid combat turn, effects or reinforcement settings.');
  for (const p of c.interiors||[]) for(const f of p.floors)
    requireThat(optional(f.areas,validAreas),'Invalid persistent area.');
  requireThat(optional(c.battlePresets,rows=>keyed(rows,40,p=>text(p.name,100) && p.name.trim() &&
    typeof p.night==='boolean' && validCombat(p.combat) && validScene(p.scene))),'Invalid encounter preset.');
  requireThat(optional(c.battleLog,rows=>keyed(rows,250,r=>int(r.at) && int(r.round,1) && text(r.encounter,120) &&
    text(r.label,800) && flags(r,['undone']) && optional(r.patches,p=>array(p,20000,validPatch)))),'Invalid combat history.');
}
