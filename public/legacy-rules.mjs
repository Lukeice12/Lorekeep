import { id } from './shared.mjs';
import { account, addItem, coins, craft, editEconomy, logEntry, makeItem, moveCoins, packId } from './economy.mjs';
import { advanceTime, day, saveFestival, upcomingFestivals, worldState, validateWorld } from './world-clock.mjs';
import { legacyState, validateLegacy, hero, person, today, understands, validDay } from './legacy-state.mjs';

const check=(v,msg)=>{if(!v) throw Error(msg);};
const whole=(v,max=99999999,min=0)=>{
  const n=Number(v || 0);
  check(Number.isSafeInteger(n) && n>=min && n<=max,'Enter a whole number between '+min+' and '+max+'.');
  return n;
};
const string=(v,max=180,required=false)=>{
  const str=String(v??'').trim();
  check(str.length<=max && (!required || str),'Enter '+(required?'1–':'at most ')+max+' characters.');
  return str;
};
const name=v=>string(v,180,true);
const notes=v=>string(v,4000);
const amount=v=>whole(v);
const byId=(rows,k)=>rows?.find(r=>r.id===k);
const record=(c,collection,key)=>{
  const r=byId(c.legacy[collection],key);
  check(r,'This record is no longer available.');
  return r;
};
const linked=(c,k,type)=>{
  if (!k) return '';
  check(byId(c.entries,k)?.type===type,'Choose a current '+type+'.');
  return k;
};
const partyOrHero=(c,k)=>linked(c,k,'character');
const pc=(c,k)=>{
  const e=hero(c,k);check(e,'Choose a current party member.');return e;
};
const wallet=(c,k)=>k?packId(pc(c,k).id):'party';
const due=(c,v)=>{
  const d=today(c)+whole(v,36500);
  check(validDay(d),'This date is outside the campaign calendar.');
  return d;
};
function create(c,kind,values) {
  const r={...values,id:id()};
  c.legacy[kind].unshift(r);
  return r;
}
function timeline(c,label,body='',record='',date=today(c)) {
  return create(c,'events',{name:label.slice(0,180),body:string(body,8000),record,day:date});
}
function payment(c,owner,n,label) {
  if (!n) return;
  const key=wallet(c,owner);
  editEconomy(c,d=>{
    const a=account(d,key);
    if (n>0) moveCoins(null,a,n);else moveCoins(a,null,-n);
    logEntry(d,a.name+' · '+label+' · '+(n>0?'+':'−')+coins(Math.abs(n)));
  });
}
function deliver(c,owner,product,n,source) {
  if (!n) return;
  const key=wallet(c,owner);
  editEconomy(c,d=>{
    const dest=account(d,key);
    addItem(dest,makeItem(product,0,n,'Material'));
    logEntry(d,dest.name+' · '+source+' · '+n+' × '+product);
  });
}
export function proceeds(c,r) {
  // At most a full stack per settlement. Extra days remain available.
  const rate=r.quantity*r.level;
  const days=r.level?Math.min(Math.max(0,today(c)-r.last),rate?Math.floor(9999/rate):36500,36500):0;
  return {days,income:r.income*r.level*days,quantity:rate*days};
}
export function wages(c,r) {
  const days=Math.max(0,today(c)-r.last);
  return {days,amount:days*r.wage};
}
export function tournamentQueue(r) {
  const queue=r.entrants.slice();
  for(const winner of r.wins) {queue.splice(0,2);queue.push(winner);}
  return queue;
}
export function legacyStats(c) {
  const l=legacyState(c), d=today(c);
  const quests=c.entries.filter(e=>e.type==='quest'), sessions=c.entries.filter(e=>e.type==='session' && e.status==='Played');
  const decisions=(c.rolls||[]).filter(r=>r.status==='Accepted');
  const checks=decisions.filter(r=>r.dc!==null);
  return {sessions:sessions.length,quests:quests.length,completed:quests.filter(r=>r.status==='Completed').length,
    heroes:c.entries.filter(e=>e.type==='character').length,rolls:decisions.length,
    passed:checks.filter(r=>r.result.total>=r.dc).length,checks:checks.length,
    miles:l.fleet.reduce((n,r)=>n+r.distance,0),titles:l.titles.length,
    projects:l.projects.filter(r=>r.finished!==null).length,properties:l.estates.filter(r=>r.level).length,
    ready:l.projects.filter(r=>r.finished===null && r.day<=d).length+l.estates.filter(r=>r.ready!==null && r.ready<=d).length,
    due:l.staff.reduce((n,r)=>n+wages(c,r).amount,0)};
}
export function legacySummary(c) {
  const s=legacyStats(c), l=legacyState(c), latest=[...l.events].filter(r=>r.day<=today(c)).sort((a,b)=>b.day-a.day).slice(0,8);
  const names=type=>c.entries.filter(e=>e.type===type && (type==='session'?e.status==='Played':e.status!=='Completed'))
    .sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6).map(e=>e.name).join(', ');
  return [c.name+' · '+s.heroes+' adventurers',s.sessions+' sessions played · '+s.completed+' of '+s.quests+' quests completed',
    s.rolls+' accepted rolls · '+s.passed+' of '+s.checks+' private DCs met',
    s.properties+' holdings · '+s.miles+' fleet miles · '+s.projects+' downtime projects completed · '+s.titles+' honours',
    names('session') && 'Recent sessions\n'+names('session'),names('quest') && 'Open quests\n'+names('quest'),
    latest.length && 'Recent milestones\n'+latest.map(r=>'• '+r.name).join('\n')].filter(Boolean).join('\n\n');
}

const actions={
  advance(c,v) {
    advanceTime(c,whole(v.days,36500,1)*day,'Downtime');
  },
  estate(c,v) {
    const owner=partyOrHero(c,v.owner), days=whole(v.days,36500), price=amount(v.cost);
    const r=create(c,'estates',{kind:v.kind,name:name(v.name),owner,location:linked(c,v.location,'location'),
      income:amount(v.income),product:string(v.product,120),quantity:whole(v.quantity,9999),
      level:days?0:1,ready:days?due(c,days):null,last:today(c),notes:notes(v.notes),shared:!!v.shared});
    check(!r.quantity || r.product,'Name the material you produce.');
    payment(c,owner,-price,'Acquired '+r.name);
    timeline(c,(days?'Started construction · ':'Acquired · ')+r.name);
    return r;
  },
  improve(c,v) {
    const r=record(c,'estates',v.id);
    check(r.ready===null && r.level<20,'Finish existing work first or choose a holding below level 20.');
    check(r.quantity*(r.level+1)<=9999,'This holding already produces a full stack each day.');
    payment(c,r.owner,-amount(v.cost),'Upgrade · '+r.name);
    r.ready=due(c,whole(v.days,36500,1));
  },
  manageEstate(c,v) {
    const r=record(c,'estates',v.id), owner=partyOrHero(c,v.owner), quantity=whole(v.quantity,9999);
    check(!hero(c,r.owner) && !!r.owner || (!r.quantity && !r.income) || !proceeds(c,r).days,
      'Collect accrued production before changing this holding.');
    check(quantity*Math.max(1,r.level+(r.ready!==null?1:0))<=9999,'Daily production must fit in one stack.');
    if (r.owner!==owner) r.shared=false;
    Object.assign(r,{owner,name:name(v.name),location:linked(c,v.location,'location'),income:amount(v.income),
      product:string(v.product,120,quantity>0),quantity,notes:notes(v.notes),last:Math.max(r.last,today(c))});
  },
  complete(c,v) {
    const r=record(c,'estates',v.id);
    check(r.ready!==null && r.ready<=today(c),'Construction is still in progress.');
    check(!r.level || (!r.quantity && !r.income) || !proceeds(c,r).days,'Collect accrued production at the old rate first.');
    r.level++;r.ready=null;r.last=Math.max(r.last,today(c));
    timeline(c,r.name+' reached level '+r.level);
  },
  collect(c,v) {
    const r=record(c,'estates',v.id), p=proceeds(c,r);
    check(p.days && (p.income || p.quantity),'No production is due.');
    payment(c,r.owner,p.income,'Income · '+r.name);
    deliver(c,r.owner,r.product,p.quantity,r.name);
    r.last+=p.days;
  },
  employee(c,v) {
    const npc=linked(c,v.npc,'npc');
    check(!npc || !c.legacy.staff.some(r=>r.npc===npc),'That person is already on the roster.');
    if (v.station) record(c,'estates',v.station);
    return create(c,'staff',{name:name(v.name || byId(c.entries,npc)?.name),npc,kind:v.kind,station:v.station||'',
      owner:partyOrHero(c,v.owner),last:today(c),wage:amount(v.wage),notes:notes(v.notes)});
  },
  payroll(c,v) {
    const r=record(c,'staff',v.id), p=wages(c,r);
    check(p.days,'No wages are due.');
    payment(c,r.owner,-p.amount,'Wages · '+r.name);
    r.last=today(c);
  },
  assign(c,v) {
    const r=record(c,'staff',v.id), owner=partyOrHero(c,v.owner);
    const orphan=r.owner && !hero(c,r.owner);
    check(orphan || !wages(c,r).amount,'Settle the current wages before changing this assignment.');
    if (v.station) record(c,'estates',v.station);
    Object.assign(r,{owner,kind:v.kind,station:v.station||'',notes:notes(v.notes),
      wage:orphan?r.wage:amount(v.wage),last:orphan?r.last:Math.max(r.last,today(c))});
  },
  vehicle(c,v) {
    const owner=partyOrHero(c,v.owner);
    const r=create(c,'fleet',{name:name(v.name),kind:v.kind,owner,location:linked(c,v.location,'location'),speed:whole(v.speed,999,1),
      capacity:whole(v.capacity,99999),load:0,integrity:100,distance:0,notes:notes(v.notes)});
    payment(c,owner,-amount(v.cost),'Acquired '+r.name);
    return r;
  },
  outfit(c,v) {
    const r=record(c,'fleet',v.id);
    r.integrity=whole(v.integrity,100);r.load=whole(v.load,r.capacity);
    r.notes=notes(v.notes);
    payment(c,r.owner,-amount(v.cost),'Upkeep · '+r.name);
  },
  journey(c,v) {
    const r=record(c,'fleet',v.id), distance=whole(v.distance,99999,1);
    check(r.integrity>0,'Repair or tend to this transport before travelling.');
    r.location=linked(c,v.location,'location');
    r.distance+=distance;
    payment(c,r.owner,-amount(v.cost),'Travel · '+r.name);
    const minutes=Math.ceil(distance*day/r.speed);
    advanceTime(c,minutes,r.name+' · '+distance+' miles');
    timeline(c,r.name+' travelled '+distance+' miles',notes(v.notes),r.location);
  },
  project(c,v) {
    const owner=pc(c,v.owner).id;
    check(!c.legacy.projects.some(r=>r.owner===owner && r.finished===null),'Resolve this adventurer’s current project first.');
    const craftJob=v.kind==='Craft';
    const output=string(v.output,120,['Gather','Study language'].includes(v.kind));
    if (craftJob) {
      const shop=record(c,'estates',v.station);
      check(shop.kind==='Workshop' && shop.level>0,'Choose a completed workshop.');
      check(byId(c.economy?.catalog,v.recipe)?.material,'Choose a treasury recipe with a material.');
    }
    const r=create(c,'projects',{kind:v.kind,name:name(v.name),owner,station:craftJob?v.station:'',recipe:craftJob?v.recipe:'',
      started:today(c),day:due(c,whole(v.days,36500,1)),output,quantity:whole(v.quantity??1,9999,1),
      reward:v.kind==='Work'?amount(v.reward):0,finished:null,notes:notes(v.notes)});
    payment(c,owner,-amount(v.cost),'Downtime · '+r.name);
    return r;
  },
  finish(c,v) {
    const r=record(c,'projects',v.id), e=pc(c,r.owner);
    check(r.finished===null && today(c)>=r.day,'Wait for an unfinished project to become ready.');
    if (r.kind==='Craft') {
      const station=record(c,'estates',r.station);
      check(station.level && station.kind==='Workshop','This workshop is unavailable.');
      editEconomy(c,d=>craft(d,packId(e.id),r.recipe,r.quantity));
    }
    if (r.kind==='Gather') deliver(c,e.id,r.output,r.quantity,r.name);
    if (r.kind==='Work') payment(c,e.id,r.reward,r.name);
    if (r.kind==='Study language' && !understands(e,r.output))
      e.knownLanguages=string([e.knownLanguages,r.output].filter(Boolean).join(', '),800,true);
    r.finished=today(c);
    timeline(c,e.name+' finished '+r.name,r.notes,e.id);
  },
  festival(c,v) {
    const when=due(c,v.days)*day+(worldState(c).now%day);
    return saveFestival(c,{name:string(v.name,160,true),detail:notes(v.notes),start:when,repeat:v.repeat,locationId:linked(c,v.location,'location')});
  },
  tournament(c,v) {
    const entrants=[...new Set(v.entrants || [])];
    check(entrants.length>=2 && entrants.length<=32 && entrants.every(k=>person(c,k)),'Choose 2–32 current contestants.');
    const festival=v.festival && byId(upcomingFestivals(c),v.festival);
    if (v.festival) check(festival?.at!=null,'Choose an upcoming festival.');
    const prize=amount(v.prize);
    payment(c,'',-prize,'Tournament purse · '+name(v.name));
    return create(c,'tournaments',{name:name(v.name),day:festival?Math.floor(festival.at/day):due(c,v.days),festival:v.festival||'',
      entrants,wins:[],prize,title:string(v.title,120)});
  },
  win(c,v) {
    const r=record(c,'tournaments',v.id), queue=tournamentQueue(r);
    check(today(c)>=r.day && queue.length>1 && queue.slice(0,2).includes(v.winner) && r.wins.length===Number(v.match),
      'Choose a contender in the current match when the tournament opens.');
    const winner=person(c,v.winner);check(winner,'This contender is no longer in the campaign.');
    r.wins.push(v.winner);
    if (queue.length===2) {
      // NPC winnings leave the party economy. PCs receive the reserved purse.
      if (winner.type==='character') {
        payment(c,winner.id,r.prize,'Won '+r.name);
        if (r.title) create(c,'titles',{name:r.title,kind:'Title',owner:winner.id,day:today(c),shared:false,notes:r.name});
      }
      timeline(c,winner.name+' won '+r.name,r.title,winner.id);
    }
  },
  mail(c,v) {
    const owner=pc(c,v.owner).id;
    payment(c,'',-amount(v.cost),'Courier · '+name(v.name));
    return create(c,'mail',{name:name(v.name),from:name(v.from),owner,day:due(c,v.days),body:string(v.body,8000,true)});
  },
  inscription(c,v) {
    return create(c,'inscriptions',{name:name(v.name),language:string(v.language,120,true),body:string(v.body,8000,true),shared:!!v.shared});
  },
  kin(c,v) {
    check(person(c,v.parent) && person(c,v.child) && v.parent!==v.child,'Choose two different people.');
    const link=id(), house=name(v.name);
    c.links.push({id:link,from:v.parent,to:v.child,label:'Parent · '+house});
    return create(c,'kin',{name:house,parent:v.parent,child:v.child,notes:notes(v.notes),link});
  },
  event(c,v) {
    check(validDay(v.day) && (!v.record || byId(c.entries,v.record)),'Choose a valid date and linked record.');
    return timeline(c,name(v.name),v.body,v.record||'',v.day);
  },
  honour(c,v) {
    const owner=pc(c,v.owner);
    const r=create(c,'titles',{name:name(v.name),owner:owner.id,kind:v.kind,day:today(c),notes:notes(v.notes),shared:!!v.shared});
    timeline(c,owner.name+' earned '+r.name,r.notes,owner.id);
    return r;
  },
  rule(c,v) {
    const data={name:name(v.name),body:string(v.body,8000,true),shared:!!v.shared};
    if (v.id) return Object.assign(record(c,'rules',v.id),data);
    return create(c,'rules',data);
  },
  share(c,v) {
    check(['estates','rules','inscriptions','titles'].includes(v.list),'Choose a shareable record.');
    const r=record(c,v.list,v.id);
    r.shared=!r.shared;
  },
  remove(c,v) {
    const r=record(c,v.list,v.id);
    if (v.list==='kin') c.links=c.links.filter(l=>l.id!==r.link || l.from!==r.parent || l.to!==r.child);
    if (v.list==='staff') check(!wages(c,r).amount,'Settle outstanding wages before releasing this person.');
    if (v.list==='estates') check(!c.legacy.projects.some(p=>p.station===r.id && p.finished===null) &&
      !c.legacy.staff.some(s=>s.station===r.id),'Resolve any workshop projects and assigned staff first.');
    if (v.list==='tournaments' && tournamentQueue(r).length>1) payment(c,'',r.prize,'Returned purse · '+r.name);
    c.legacy[v.list]=c.legacy[v.list].filter(x=>x.id!==v.id);
  },
};
// One draft protects a day’s payout, workshop ingredients and calendar
// changes together. A failed operation never leaves a partially paid project.
export function enact(c,action,v={}) {
  check(Object.hasOwn(actions,action),'Choose a campaign action.');
  const d={...c,legacy:structuredClone(legacyState(c)),world:structuredClone(c.world),links:[...c.links],entries:c.entries.map(e=>({...e}))};
  const result=actions[action](d,v);
  validateLegacy(d);validateWorld(d);
  for(const k of ['legacy','world','links','entries','economy','night']) if (d[k]!==undefined) c[k]=d[k];
  return result;
}
