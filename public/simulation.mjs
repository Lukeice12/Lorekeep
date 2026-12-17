// The preview and the actual tick share the same rules. No simulation is
// enabled on old campaigns. Rules are evaluated against campaign time only.
import {id,clamp} from './shared.mjs';
import {worldState,worldGroups,worldMinute,npcActivity,advanceTime,addMemory,standing,issueWarrant,settleWarrant,changeStanding,day,dateParts} from './world-clock.mjs';
import {saveKingdom,kingdomsFor,diplomacy} from './kingdoms.mjs';
import {editEconomy,account,moveCoins,logEntry} from './economy.mjs';
import {isGround} from './interiors/outdoors.mjs';
import {withinRoom} from './interiors/explore.mjs';

export const groups={shifts:'NPC shifts',shops:'Shop hours, prices & stock',rumours:'Rumours',seasons:'Seasonal terrain',politics:'Courts & territories',custody:'Custody',memories:'Merchant memories'};
export const conditions=['Prosperous','Stable','Shortage','Blockade'];
export const prosperity=['Poor','Modest','Wealthy'];
export const politics=['Treaty','Accession','Dispute','Transfer','Surrender','Defeat faction','Restore faction','Ruin','Rebuild'];
export const simulation=c=>c.simulation||{auto:[],routes:[],shops:[],rumours:[],orders:[],laws:[],cases:[],journal:[],influence:[],landscape:[],fallen:[]};
export const editSimulation=c=>c.simulation??=simulation(c);
const find=(list,key)=>list?.find(r=>r.id===key);
const now=c=>worldState(c).now;
const match=(a,b)=>a.bid===b.bid&&a.fid===b.fid;
const currentFloor=(c,r)=>find(find(c.interiors,r.bid)?.floors,r.fid);
const check=(v,m)=>{if(!v)throw Error(m);};
const key=s=>typeof s==='string'&&/^[a-z0-9_][a-z0-9_.:-]{0,127}$/i.test(s);
const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=> Number.isSafeInteger(n)&&n>=min&&n<=max;
const text=(s,n=300)=>typeof s==='string'&&s.length<=n;
const ref=s=>typeof s==='string'&&/^(faction\/[\w.:-]+|kingdom\/[\w.:-]+\/[\w.:-]+)$/.test(s);
export function validateSimulation(c) {
  const d=c.simulation;
  if (d===undefined) return;
  check(d&&Array.isArray(d.auto)&&d.auto.every(k=>typeof k==='string'&&Object.hasOwn(groups,k)),'Invalid simulation settings.');
  const rows=(k,test)=>{
    const seen=new Set();
    check(Array.isArray(d[k])&&d[k].length<=1200&&d[k].every(r=>{
      if(!key(r?.id)||seen.has(r.id))return false;
      seen.add(r.id);return test(r);
    }),'Invalid simulation data · '+k);
  };
  rows('routes',r=>key(r.npc)&&key(r.bid)&&key(r.fid)&&key(r.site)&&[r.x,r.y].every(n=>Number.isFinite(n)&&n>=0&&n<=512));
  rows('shops',r=>int(r.start,0,1439)&&int(r.end,0,1439)&&int(r.every,1,365)&&int(r.last)&&int(r.base,0,500)&&
    (!r.group||ref(r.group))&&conditions.includes(r.supply)&&prosperity.includes(r.wealth));
  rows('rumours',r=>text(r.text,1000)&&int(r.last)&&int(r.hours,1,10000)&&Array.isArray(r.heard)&&r.heard.every(key));
  rows('orders',r=>politics.includes(r.kind)&&int(r.at)&&key(r.mapId)&&text(r.detail,1000)&&typeof r.applied==='boolean'&&
    ['site','realm','other','bid','faction'].every(k=>!r[k]||key(r[k]))&&(!r.treaty||diplomacy.includes(r.treaty)));
  rows('influence',r=>key(r.site)&&ref(r.group)&&int(r.strength,1,100)&&typeof r.contested==='boolean');
  rows('laws',r=>ref(r.group)&&text(r.name)&&int(r.fine,1,9999999)&&int(r.hours,1,87600)&&int(r.penalty,0,100));
  rows('cases',r=>key(r.law)&&key(r.warrant)&&text(r.subject)&&text(r.witness,600)&&int(r.until)&&['Wanted','Jailed','Paid','Released','Pardoned'].includes(r.status));
  rows('landscape',r=>key(r.bid)&&typeof r.freeze==='boolean');
  rows('fallen',r=>ref(r.group));
  rows('journal',r=>text(r.text,2000)&&int(r.at));
}
function remember(c,text) {
  const rows=editSimulation(c).journal;
  rows.unshift({id:id(),at:now(c),text:text.slice(0,2000)});
  if(rows.length>200)rows.length=200;
}
export function configure(c,list,record) {
  const data=editSimulation(c);
  const old=find(data[list],record.id);
  if(old) Object.assign(old,record);
  else data[list].push({...record,id:record.id||id()});
  validateSimulation(c);
}
export function shopState(c,r) {
  const shop=find(c.economy?.accounts,r.id), minute=worldMinute(c);
  if(!shop||shop.kind!=='merchant')return;
  const open=r.start===r.end || (r.start<r.end?minute>=r.start&&minute<r.end:minute>=r.start||minute<r.end);
  const worldGroup=worldGroups(c).find(g=>g.key===r.group);
  const war=worldGroup?.relations?.some(t=>t.status==='At war');
  const factor=[.9,1,1.3,1.8][conditions.indexOf(r.supply)]*[.85,1,1.15][prosperity.indexOf(r.wealth)]*
    (war?1.25:1)*(r.group?standing(c,r.group).price:1);
  const markup=clamp(Math.round(r.base*factor),0,500);
  const cycles=Math.floor((now(c)-r.last)/(r.every*day));
  const stock=cycles>0&&r.supply!=='Blockade';
  return {open,markup,stock,war,shop,next:r.last+cycles*r.every*day};
}
function moveNpc(c,npc,r) {
  const f=currentFloor(c,r),plan=find(c.interiors,r.bid);
  check(f&&r.x<=plan.width&&r.y<=plan.height,'Destination is unavailable.');
  let token;
  for(const p of c.interiors)for(const level of p.floors) {
    const found=level.objects.find(o=>o.kind==='token'&&o.entryId===npc.id);
    if(found) {check(!token,'Resolve duplicate NPC tokens first.');token=found;}
  }
  check(!token?.locked&&!f.objects.some(o=>o.kind==='token'&&o!==token&&Math.hypot(o.x-r.x,o.y-r.y)<.8||
    o.blocksMove&&!o.destroyed&&withinRoom(o,r)),'This arrival point is blocked.');
  check(!f.objects.some(o=>o!==token&&o.id===token?.id),'Conflicting token ID.');
  if(token) {
    for(const p of c.interiors)for(const level of p.floors)if(level.objects.includes(token))level.objects.splice(level.objects.indexOf(token),1);
    delete token.layerId;
  } else token={id:id(),w:1.42,h:1.42,angle:0,kind:'token',entryId:npc.id};
  Object.assign(token,{x:r.x,y:r.y});
  f.objects.push(token);
  npc.locationId=r.site;
}
export function trial(c,lawId,subject,witness) {
  const d=editSimulation(c), law=find(d.laws,lawId);
  check(law&&subject.trim()&&witness.trim(),'Choose a local law, an accused party and a witness.');
  issueWarrant(c,law.group,subject,law.name,law.fine,law.penalty);
  d.cases.unshift({id:id(),law:lawId,warrant:c.world.crimes[0].id,subject,witness,status:'Wanted',until:0});
  remember(c,subject+' · '+law.name+' · Witnessed by '+witness);
}
export function sentence(c,caseId,status) {
  const d=editSimulation(c), row=find(d.cases,caseId), law=find(d.laws,row?.law);
  check(row&&law&&['Wanted','Jailed'].includes(row.status)&&['Jailed','Paid','Pardoned','Released'].includes(status),'Case is closed or unavailable.');
  const warrant=find(c.world?.crimes,row.warrant);
  check(warrant?.status==='Open','This warrant is already settled.');
  if(status==='Paid')editEconomy(c,draft=>{
    moveCoins(account(draft,'party'),null,warrant.amount*100);logEntry(draft,'Fine paid · '+row.subject+' · '+warrant.amount+' gp');
  });
  if(status==='Jailed')row.until=now(c)+law.hours*60;
  else settleWarrant(c,row.warrant,status==='Paid'?'Paid':'Pardoned');
  row.status=status;
  remember(c,row.subject+' · '+status);
}
const greens=['grass','meadow','pine','field','scrub','needles','mossland','autumn','tundra'];
const rivers=['water','deepwater','swamp'];
function material(base,season,freeze) {
  if(freeze&&season==='Winter'&&rivers.includes(base)) return 'ice';
  if(!greens.includes(base))return base;
  if(season==='Autumn')return 'autumn';
  if(season==='Winter')return 'snow';
  if(season==='Spring'&&base==='grass')return 'meadow';
  return base;
}
function decree(c,r) {
  const kingdoms=kingdomsFor(c,r.mapId), original=find(kingdoms,r.realm);
  if(r.kind==='Defeat faction'||r.kind==='Restore faction') {
    check(find(c.entries,r.faction)?.type==='faction','Choose a current faction.');
    const data=editSimulation(c),group='faction/'+r.faction;
    if(r.kind==='Restore faction')data.fallen=data.fallen.filter(x=>x.group!==group);
    else if(!data.fallen.some(x=>x.group===group))data.fallen.push({id:id(),group});
    return;
  }
  if(r.kind==='Ruin'||r.kind==='Rebuild') {
    const plan=find(c.interiors,r.bid);
    check(plan,'Building no longer exists.');
    for(const f of plan.floors) for(const o of f.objects) {
      if(!['wall','door','window','prop'].includes(o.kind)) continue;
      if(r.kind==='Ruin'&&!o.ruinState) {
        o.ruinState={durability:o.durability,unlit:o.unlit,doorState:o.doorState};
        o.durability={max:o.durability?.max||10,hp:0};
        if(o.kind==='door')o.doorState='broken';
        if(o.kind==='prop')o.unlit=true;
      } else if(r.kind==='Rebuild'&&o.ruinState) {
        for(const k of ['doorState','durability','unlit'])if(o.ruinState[k]===undefined)delete o[k];else o[k]=o.ruinState[k];
        delete o.ruinState;
      }
    }
    plan.ruined=r.kind==='Ruin';return;
  }
  check(original,'Kingdom removed. Edit this order first.');
  const k=structuredClone(original);
  if(r.kind==='Accession') {check(r.detail.trim(),'Name the successor.');k.ruler=r.detail;}
  else if(r.kind==='Treaty') {
    check(r.other!==k.id && find(kingdoms,r.other)&&diplomacy.includes(r.treaty),'Choose two different kingdoms.');
    k.relations=k.relations.filter(t=>t.id!==r.other);
    if(r.treaty!=='Neutral')k.relations.push({id:r.other,status:r.treaty});
  } else if(r.kind==='Dispute'||r.kind==='Transfer') {
    const site=find(c.entries,r.site);
    check(site?.type==='location'&&(site.mapId||'main')===r.mapId,'Choose a location on this atlas.');
    const data=editSimulation(c);
    if(r.kind==='Dispute') {
      const group='kingdom/'+r.mapId+'/'+r.realm;
      const zone=data.influence.find(x=>x.site===r.site&&x.group===group);
      if(zone)zone.contested=true;
      else data.influence.push({id:id(),site:r.site,group,strength:60,contested:true});
      return;
    }
    if(!k.sites.includes(r.site)) k.sites.push(r.site);
    saveKingdom(c,r.mapId,k);
    for(const band of data.influence.filter(b=>b.site===r.site))band.contested=false;
    return;
  } else if(r.kind==='Surrender') {
    const data=editSimulation(c),group='kingdom/'+r.mapId+'/'+r.realm;
    for(const band of data.influence.filter(b=>b.group===group))band.strength=1;
    if(!data.fallen.some(v=>v.group===group))data.fallen.push({id:id(),group});
    k.sites=[];k.capital='';k.relations=[];
  }
  saveKingdom(c,r.mapId,k);
}
export function proposals(c) {
  const d=simulation(c),rows=[];
  const propose=(kind,record,text,apply)=>rows.push({kind,id:kind+':'+record.id,text,apply});
  for(const r of d.orders)if(!r.applied&&r.at<=now(c)) {
    const realm=find(kingdomsFor(c,r.mapId),r.realm), other=find(kingdomsFor(c,r.mapId),r.other);
    propose('politics',r,[r.kind,realm?.name,other?.name,r.treaty,find(c.entries,r.faction)?.name,find(c.entries,r.site)?.name,find(c.interiors,r.bid)?.name,r.detail].filter(Boolean).join(' · '),
      ()=>{decree(c,r);r.applied=true;});
  }
  for(const r of d.routes) {
    const npc=find(c.entries,r.npc),f=currentFloor(c,r),place=find(c.entries,r.site);
    if(!f||npc?.type!=='npc'||place?.type!=='location'||npcActivity(c,npc).locationId!==r.site)continue;
    if(c.combat.combatants.some(a=>a.entryId===npc.id))continue;
    if(f.objects.some(o=>o.entryId===npc.id&&o.x===r.x&&o.y===r.y)&&npc.locationId===r.site)continue;
    propose('shifts',r,npc.name+' → '+place.name+' · '+f.name+' ('+r.x+', '+r.y+')',()=>moveNpc(c,npc,r));
  }
  for(const r of d.shops) {
    const next=shopState(c,r);if(!next)continue;
    const {open,markup,stock,shop}=next;
    if(open!==shop.open||markup!==shop.markup||stock) propose('shops',r,shop.name+' · '+(open?'Open':'Closed')+' · '+markup+'% of list'+(stock?' · Refill':''),
      ()=>{
        // Keep the DM's exact quoted price even if another selected proposal
        // changes a treaty. A new quote can be reviewed on the next pass.
        shop.open=open;shop.markup=markup;
        if(stock){for(const i of shop.items)i.quantity=Math.max(i.quantity,i.restock||0);r.last=next.next;}
      });
  }
  for(const r of d.rumours) {
    const elapsed=Math.floor((now(c)-r.last)/(r.hours*60));
    if(elapsed<1)continue;
    const origin=find(c.entries,r.heard.at(-1)),local=c.entries.filter(e=>e.type==='location'&&!r.heard.includes(e.id)&&(e.mapId||'main')===(origin?.mapId||'main'));
    const arrivals=[];
    let prev=origin;
    for(let i=0;i<Math.min(elapsed,1200)&&local.length;i++) {
      const gap=e=>Math.hypot((e.x??50)-(prev?.x??50),(e.y??50)-(prev?.y??50));
      local.sort((a,b)=>gap(a)-gap(b)||a.name.localeCompare(b.name));prev=local.shift();arrivals.push(prev);
    }
    if(arrivals.length)propose('rumours',r,r.text.slice(0,130)+' → '+arrivals.slice(0,5).map(e=>e.name).join(', ')+(arrivals.length>5?' + '+(arrivals.length-5):''),
      ()=>{r.heard.push(...arrivals.map(e=>e.id));r.last+=arrivals.length*r.hours*60;});
  }
  for(const r of d.cases) if(['Jailed','Wanted'].includes(r.status)) {
    const warrant=find(c.world?.crimes,r.warrant);
    if(warrant&&warrant.status!=='Open') propose('custody',r,r.subject+' · Warrant '+warrant.status.toLowerCase(),()=>{r.status=warrant.status;});
    else if(r.status==='Jailed'&&now(c)>=r.until)propose('custody',r,r.subject+' · Sentence served',()=>sentence(c,r.id,'Released'));
  }
  const season=dateParts(now(c)).season;
  for(const r of d.landscape) {
    const plan=find(c.interiors,r.bid);if(!plan)continue;
    const surfaces=plan.floors.flatMap(f=>f.objects.filter(o=>o.kind==='floor'&&(isGround(o)||o.layer==='terrain')));
    const changes=surfaces.map(o=>{
      const base=o.seasonStyle&&o.style===o.seasonResult?o.seasonStyle:o.style;
      return {o,base,next:material(base,season,r.freeze)};
    }).filter(e=>e.next!==e.o.style);
    if(changes.length)propose('seasons',r,plan.name+' · '+season+' · '+changes.length+' outdoor surfaces',()=>{
      for(const {o,next,base}of changes) {
        o.seasonStyle=base;o.style=next;o.seasonResult=next;
        if(next===base){delete o.seasonStyle;delete o.seasonResult;}
      }
    });
  }
  for(const r of c.economy?.requests||[]) {
    if(r.status!=='Approved'||r.remembered||!['buy','sell'].includes(r.type))continue;
    const shop=find(c.economy.accounts,r.accountId);
    const npc=find(c.entries,shop?.npcId);
    if(npc?.type!=='npc')continue;
    const text=(find(c.entries,r.characterId)?.name||'Party')+' · '+r.label;
    propose('memories',r,npc.name+' remembers '+text,()=>{addMemory(c,npc.id,text,0);r.remembered=true;});
  }
  return rows;
}
export function applySimulation(c,selection,auto=false) {
  const rows=proposals(c);
  let count=0;
  for(const row of rows) {
    if(!(auto?selection.includes(row.kind):selection.includes(row.id)))continue;
    try {
      row.apply();remember(c,row.text);count++;
    } catch (error) {
      if(!auto)throw error;
      remember(c,'Needs review · '+row.text+' · '+error.message);
    }
  }
  return count;
}
export function runScheduled(before,c) {
  const auto=c.simulation?.auto;
  if(!auto?.length||!before?.simulation || c.simulation.reviewed!==before.simulation.reviewed) return;
  const at=now(c);
  const sale=c.economy?.requests?.some(r=>r.status==='Approved'&&find(before.economy?.requests,r.id)?.status!=='Approved');
  if(now(before)===at&&!sale)return;
  // A rewind never takes a second tick. A travel leg can still be rewound
  // with no side effects until the DM explicitly reviews its suggested changes.
  if(at<now(before)||c.journeyUndo?.at(-1)?.signature!==before.journeyUndo?.at(-1)?.signature)return;
  applySimulation(c,auto,true);
}
export function preview(c,minutes=0) {
  const draft=minutes?{...c,world:structuredClone(worldState(c))}:c;
  if(minutes)advanceTime(draft,minutes);
  return proposals(draft).map(({kind,id,text})=>({kind,id,text}));
}
