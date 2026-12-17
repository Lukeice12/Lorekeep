// Private DM planners shared by the host and local MCP. Read tools never
// materialise optional systems, publish secrets or trigger a model call.
import { id, mapsOf } from './shared.mjs';
import { attitude, changeStanding, dateText, eventQueue, npcActivity, npcPlan, publicWeather,
  standing, timeText, weatherEffect, worldGroups, worldState } from './world-clock.mjs';
import { partyBudget, suggestEncounters } from './encounter-budget.mjs';
import { generateLoot } from './treasury-dm.mjs';
import { coins, editEconomy, logEntry, makeAccount } from './economy.mjs';
import { extendDungeon, furnishBuilding, inspectMap } from './studio-map.mjs';

const clip = (s,n=280) => String(s ?? '').length > n ? String(s).slice(0,n)+'…' : String(s ?? '');
const words = s => String(s || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
const text = (...parts) => parts.filter(Boolean).join(' · ');
const reference = (c,key) => c.entries.find(e => e.id===key);
const stamp = at => dateText(at)+' · '+timeText(at);
const related = (c,key) => new Set(c.links.filter(l=>l.from===key||l.to===key).map(l=>l.from===key?l.to:l.from));
const sessions = c => c.entries.filter(e=>e.type==='session' && e.status!=='Planned')
  .reverse().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const site = (c,args) => {
  const place=reference(c,args.locationId || c.tracker?.locationId);
  if (args.locationId && place?.type!=='location') throw Error('Choose a current location.');
  return place?.type==='location' ? place : {name:c.region || 'The road',id:''};
};
const matchText = (content,terms) => {
  const lower=content.toLowerCase();
  if (!terms.every(s=>lower.includes(s))) return null;
  const start=Math.max(0,lower.indexOf(terms[0]||'')-80);
  return (start?'…':'') + clip(content.slice(start),460);
};
function history(c, {query='', limit=30, entryId}={}) {
  const terms=words(query), rows=[], selected=entryId && reference(c,entryId);
  if (entryId && !selected) throw Error('Choose an existing entry.');
  const linked=selected && related(c,entryId);
  function add(kind,source,body,date='',owner='',at) {
    if (!body?.trim()) return;
    if (selected && owner!==entryId && !linked.has(owner) &&
      !text(source,body).toLowerCase().includes(selected.name.toLowerCase())) return;
    const excerpt=matchText(text(source,body), terms);
    if (excerpt) rows.push({kind,source,excerpt,date,entryId:owner,at});
  }
  for(const s of sessions(c)) {
    add('Session',s.name,text(s.summary,s.notes,s.secret) || s.name,s.date,s.id);
    for(const r of s.sessionLog || []) add(r.kind,s.name,r.text,stamp(r.at),s.id,r.at);
  }
  for(const r of c.run?.timeline||[]) add(r.kind,c.run.name,r.text,stamp(r.at),'',r.at);
  for(const r of worldState(c).log) add('World','Chronicle',r.text,stamp(r.at),'',r.at);
  for(const p of worldState(c).people) for(const m of p.memories)
    add('Memory',reference(c,p.id)?.name||'Former contact',m.text,stamp(m.at),p.id,m.at);
  for(const row of c.legacy?.events||[]) if(Number.isInteger(row.day))
    add('Legacy',row.name,text(row.body,row.detail),dateText(row.day*1440),'',row.day*1440);
  for(const e of c.entries) if(e.type!=='session')
    add('Record',e.name,text(e.summary,e.notes,e.secret,...(e.objectives || []).map(o=>o.text)) || e.name,'',e.id);
  if (c.notes) add('Notes',c.name,c.notes);
  // Real-world session dates and fantasy calendar minutes are different clocks.
  const rank = r=>r.kind==='Session' ? 0 : r.at!=null ? 1 : 2;
  rows.sort((a,b)=>rank(a)-rank(b)||((b.at??0)-(a.at??0)));
  return {query,total:rows.length,records:rows.slice(0,limit)};
}
function scan(c, {query=''}={}) {
  const issues=[], threads=[], terms=words(query), byId=new Map(c.entries.map(e=>[e.id,e]));
  const names=new Map(), latest=sessions(c).find(s=>s.date)?.date;
  const issue=(code,e,message)=>issues.push({code,entryId:e?.id||'',subject:e?.name || 'Campaign',message});
  const thread=(kind,e,body)=>{
    if (body && matchText(text(e?.name,body),terms))
      threads.push({kind,entryId:e?.id||'',source:e?.name || 'Session desk',body:clip(body,500)});
  };
  const hints=(e,body)=>{
    const rows=String(body||'').split(/[.!?\n]+/).filter(s=>/\b(?:promis(?:e|ed)|pledged?|vowed?|swore|owes?|debt|unresolved|loose end)\b/i.test(s));
    for (const row of rows.slice(0,6)) thread('Possible commitment',e,row.trim());
  };
  const maps=new Set(mapsOf(c).map(m=>m.id));
  for (const e of c.entries) {
    const key=e.type+'/'+words(e.name).join(' ');
    if (names.has(key)) issue('duplicate',e,'Same name and type as '+names.get(key).name+'. Check for duplicate records.');
    else names.set(key,e);
    if (e.locationId && byId.get(e.locationId)?.type!=='location') issue('link',e,'The location has been removed.');
    if (e.mapId && !maps.has(e.mapId)) issue('link',e,'This pin points to a missing map.');
    if (e.type==='quest') {
      const tasks=e.objectives || [], open=tasks.filter(o=>!o.done);
      if (e.status==='Completed' && open.length) issue('contradiction',e,'Completed quest still has unfinished objectives.');
      if (e.status!=='Completed' && tasks.length && !open.length) issue('outdated',e,'Every objective is done. Close or extend this quest.');
      if (e.status!=='Completed') {
        const kind=e.tags?.includes('Promise')?'Promise':e.tags?.includes('Loose end')?'Loose end':'Open quest';
        for(const row of open.length?open:[{text:e.summary||e.name}]) thread(kind,e,row.text);
      }
    }
    if (e.type==='session' && e.status==='Planned' && e.date && latest && e.date<latest)
      issue('outdated',e,'Still planned before the last played session on '+latest+'.');
    if (e.type==='npc') {
      const dead=e.tags?.some(t=>/^dead|deceased$/i.test(t)) || /^(dead|deceased)$/i.test(e.status||'');
      if (dead && (npcPlan(c,e.id).slots.length || c.combat.combatants.some(a=>a.entryId===e.id && a.hp>0)))
        issue('contradiction',e,'Marked dead but still scheduled or active in combat.');
      for(const row of npcPlan(c,e.id).memories) hints(e,row.text);
    }
    if (e.type!=='quest') hints(e,text(e.summary,e.notes));
  }
  for (const l of c.links) if(!byId.has(l.from)||!byId.has(l.to))
    issue('link',byId.get(l.from)||byId.get(l.to),'A relationship has a missing endpoint.');
  for(const a of c.economy?.accounts||[]) {
    const p=c.interiors?.find(b=>b.id===a.planId), f=p?.floors.find(f=>f.id===a.floorId);
    if ((a.npcId && !byId.has(a.npcId)) || (a.locationId && !byId.has(a.locationId)) ||
        (a.characterId&&!byId.has(a.characterId)) || (a.planId&&!p) || (a.floorId&&!f) ||
        (a.propId&&!f?.objects.some(o=>o.id===a.propId))) issue('link',null,a.name+' has a missing owner or map link.');
  }
  for(const ev of eventQueue(c)) {
    const q=byId.get(ev.questId);
    if (ev.at<worldState(c).now) issue('outdated',q,ev.name+' is overdue since '+stamp(ev.at)+'.');
    if (q?.status==='Completed' && ev.questStatus!=='Completed') issue('contradiction',q,ev.name+' would reopen this completed quest.');
    if ((ev.questId&&!q) || (ev.locationId&&!byId.has(ev.locationId))) issue('link',q,ev.name+' references a missing entry.');
  }
  for(const r of [...(c.run?.threads||[]),...(c.run?.tasks||[])]) if(!r.done) thread('Session reminder',null,r.text);
  hints(null,c.notes);
  const hits=issues.filter(r=>matchText(text(r.code,r.subject,r.message),terms));
  return {checked:c.entries.length, total:hits.length, issues:hits.slice(0,100), open:threads.length,threads:threads.slice(0,100)};
}
export const settings = {
  road: ['Roadside cache','Bandit','Scout','Wolf'],
  tide: ['Sunken coffer','Sahuagin','Giant Crab','Sea Hag'],
  crypt: ['Chapel reliquary','Skeleton','Zombie','Shadow'],
  court: ['Royal strongbox','Guard','Spy','Thug'],
  wild: ['Forager’s satchel','Wolf','Boar','Panther'],
};
function environment(place) {
  const hint=text(place.name,place.icon,place.summary,...(place.tags||[])).toLowerCase();
  if (/\b(cave|ruins|crypt|tomb|dungeon|catacombs|temple)\b/.test(hint)) return 'crypt';
  if (/anchor|harbo[u]?r|coast|\bport\b|dock|reef|river|sea\b/.test(hint)) return 'tide';
  if (/town|court|tower|castle|palace|market|city|village/.test(hint)) return 'court';
  if (/trees|forest|woods|marsh|mountain|wild|grove|desert/.test(hint)) return 'wild';
  return 'road';
}
function encounters(c, args={}) {
  const place=site(c,args), clock=publicWeather(c), terrain=environment(place);
  const dark=['Night','Dusk'].includes(clock.phase), party=partyBudget(c,args.reserves);
  const factor=({easy:.6,standard:1,hard:1.35})[args.difficulty || 'standard'];
  if (!factor) throw Error('Choose easy, standard or hard.');
  const budget=Math.max(1,Math.min(1_000_000,Math.floor(party.target*factor)));
  const [,a,b,d]=settings[terrain], picks=[];
  const maxCreatures=Math.max(1,Math.min(8,party.members.length-party.unavailable+1));
  if (!party.members.length || party.unavailable<party.members.length) {
    const used=new Set();
    for(const query of [...(dark?[d,a,b,'Bat']:[a,b,d,'Scout']), '']) {
      const options=suggestEncounters({budget,query,maxCreatures,limit:8});
      for (const row of options) {
        if (picks.length===3 || used.has(row.key)) continue;
        used.add(row.key);
        const hook=dark?'Disturbed during a concealed crossing':'Blocking the approach to a water source';
        picks.push({...row,hook:hook+' at '+place.name+'.',alternative:terrain==='court'?
          'Offer proof of authority or recruit a witness.':'Find the trail they are guarding and offer a way out.'});
        if (query) break;
      }
      if(picks.length===3) break;
    }
  }
  return {place:place.name,terrain,clock,weather:weatherEffect(c).detail,budget,party,picks,
    note:!picks.length?'No suitable fight for the current party. Offer a sheltered route or a negotiation.':
      'Raw XP is a planning estimate. Confirm levels, remaining resources and terrain before play.'};
}
function prepare(c, args={}) {
  const place=site(c,args), focus=reference(c,args.entryId);
  if (args.entryId && !focus) throw Error('Choose a current focus.');
  const links=related(c,focus?.id || place.id), recent=sessions(c)[0];
  const rank=e=>Number(e===focus)*10+Number(links.has(e.id))*4+Number(!!place.id && e.locationId===place.id)*2;
  const ranked=c.entries.slice().sort((a,b)=>rank(b)-rank(a));
  const targets=ranked.filter(e=>e.type==='quest' && e.status!=='Completed').slice(0,4)
    .map(e=>({entryId:e.id, name:e.name,goal:clip(e.objectives?.find(o=>!o.done)?.text || e.summary || e.name)}));
  const contacts=ranked.filter(e=>e.type==='npc' && (rank(e)||npcActivity(c,e).locationId===place.id))
    .slice(0,5).map(e=>({entryId:e.id,name:e.name,activity:clip(npcActivity(c,e).activity || e.summary),attitude:attitude(c,e.id).rank}));
  const deadlines=eventQueue(c).slice(0,5).map(e=>({name:e.name,when:stamp(e.at),detail:clip(e.detail)}));
  const clock=publicWeather(c), minutes=args.minutes || 180, first=Math.floor(minutes*.2), last=Math.floor(minutes*.25);
  const brief=clip(args.goal || targets[0]?.goal || focus?.summary || c.tracker?.focus || 'Find a reason to stay here.');
  const target=contacts[0]?.name||'A local guide';
  return {place:place.name,clock,minutes,brief,focus:focus?.name,
    recap:recent && {name:recent.name,entryId:recent.id,excerpt:clip(recent.summary||recent.notes,600)},
    scenes:[
      {minutes:first,name:'Arrival at '+place.name,text:target+' asks what the party will risk. Put this question in play — '+brief},
      {minutes:minutes-first-last,name:'A costly lead',text:'Let the party follow '+(focus?.name||targets[0]?.name||'the freshest clue')+
        ' now or bargain with '+target+' for help. '+(deadlines[0]?'Keep '+deadlines[0].name+' in view.':'Name the favour that will be owed.')},
      {minutes:last,name:'The consequence',text:'Ask who now holds the advantage. Record the decision, one witness and the next step for '+(targets[0]?.name||brief)+'.'},
    ],targets,contacts,deadlines,threads:scan(c).threads.filter(r=>r.kind!=='Open quest').slice(0,6)};
}
function improvise(c, {npcId,question}) {
  const e=reference(c,npcId);
  if (e?.type!=='npc') throw Error('Choose an existing NPC.');
  const shift=npcActivity(c,e), plan=npcPlan(c,e.id), mood=attitude(c,e.id);
  const memories=plan.memories.slice(0,6).map(m=>({when:stamp(m.at),text:clip(m.text),effect:m.delta}));
  const character=text(e.role,e.personality,...(e.tags||[]),e.summary,e.notes);
  const voice=/proud|haughty|noble|lord|formal/i.test(character)?'formal':
    /nervous|timid|shy|anxious/i.test(character)?'hesitant':/friendly|warm|kind|merry/i.test(character)?'warm':'direct';
  const address={formal:'Choose your words carefully.',hesitant:'Well… just between us?',warm:'Come in, friend.',direct:'Speak plainly.'}[voice];
  const topic=clip(question || shift.activity || e.role || 'what brings you here',150);
  const stance=mood.score<0?'Why should I trust you with that?':mood.score>0?'Let me tell you what I can.':'What would I get in return?';
  const hook=memories[0]?'I remember this much — '+clip(memories[0].text,160)+'. ':'';
  return {name:e.name,entryId:e.id,voice,character:clip(character,650),activity:shift.activity,
    place:reference(c,shift.locationId)?.name,attitude:mood.rank,memories,
    line:address+' '+hook+'You ask about '+topic.replace(/[.?!]+$/,'')+'? '+stance,
    pressure:mood.detail,secret:clip(e.secret),links:[...related(c,e.id)].map(k=>reference(c,k)?.name).filter(Boolean).slice(0,12)};
}
function consequence(c, {groupKey, delta, reason}) {
  const groups=worldGroups(c), group=groups.find(g=>g.key===groupKey);
  if(!group || !Number.isInteger(delta) || !delta || Math.abs(delta)>100)
    throw Error('Choose a faction or kingdom and a nonzero change between −100 and 100.');
  const impacts=[{group,delta,relation:'Direct'}];
  for(const rel of group.relations || []) {
    const multiplier=({Allied:.5,Trading:.25,Rivals:-.25,'At war':-.5})[rel.status];
    const other=groups.find(g=>g.kind===group.kind && g.mapId===group.mapId && g.id===rel.id);
    if (other && multiplier && Math.trunc(delta*multiplier) && !impacts.some(r=>r.group===other))
      impacts.push({group:other,delta:Math.trunc(delta*multiplier),relation:rel.status});
  }
  const people=worldState(c).people.filter(p=>impacts.some(r=>r.group.key===p.allegiance)).map(p=>({
    id:p.id,name:reference(c,p.id)?.name,before:attitude(c,p.id).rank,
  }));
  const effects=impacts.map(({group:g,delta:n,relation})=>{
    const before=standing(c,g.key);
    changeStanding(c,g.key,n,clip(reason||'Political consequence',300));
    const after=standing(c,g.key);
    return {groupKey:g.key,name:g.name,relation,before:before.score,after:after.score,
      rank:after.rank,price:after.price,reaction:after.detail};
  });
  return {reason, effects, contacts:people.map(p=>({...p,after:attitude(c,p.id).rank})).slice(0,50)};
}
function cache(c,args) {
  const place=site(c,args), theme=args.theme || environment(place), tier=({easy:1,standard:2,hard:3})[args.difficulty||'standard'];
  if(!tier || !Object.hasOwn(settings,theme)) throw Error('Choose a treasure theme and difficulty.');
  const name=clip((args.name?.trim() || (settings[theme][0]+' · '+place.name)),290);
  const loot=generateLoot(theme,tier), chest=makeAccount('chest',name,{...loot,locationId:place.id,open:false});
  editEconomy(c,d=>{
    d.economy.accounts.push(chest);
    logEntry(d,'Prepared private loot · '+name);
  });
  return {accountId:chest.id,name,location:place.name,theme,tier,open:false,amount:coins(loot.balance),
    items:loot.items.map(i=>({id:i.id,name:i.name,quantity:i.quantity,value:coins(i.price)}))};
}
function promise(c, {name,body,kind='Promise',entryId}) {
  const source=reference(c,entryId);
  if(entryId&&!source) throw Error('Choose an existing source.');
  if (!name?.trim() || !body?.trim() || !['Promise','Loose end'].includes(kind)) throw Error('Give the thread a name and a clear next step.');
  const q={id:id(),name:name.trim(),type:'quest',visible:false,summary:'',notes:'',secret:'',tags:[kind],
    status:'Active',objectives:[{text:body.trim(),done:false,revealed:false}]};
  c.entries.push(q);
  if (source) c.links.push({id:id(),from:q.id,to:source.id,label:kind});
  return {entryId:q.id,name:q.name,kind,body,source:source?.name,visible:false};
}
export const studioReads={
  inspect_continuity:scan, prepare_session:prepare, suggest_scene_encounter:encounters, improvise_npc:improvise,
  inspect_map_connectivity:inspectMap,campaign_history:history,
  simulate_politics:(c,args)=>consequence({...c,world:structuredClone(c.world)},args),
};
export const studioWrites={
  extend_dungeon:extendDungeon, furnish_building:furnishBuilding, generate_loot:cache, record_promise:promise,
  apply_consequences:consequence,
};
