import {h, icon, btn, area, select, opt, input, id, localDate} from './shared.mjs';
import {titleBar} from './records.mjs';
import {request} from './store.mjs';
import {draftFor, studioProposal} from './assistant.mjs';
import {worldGroups, publicWeather, standing} from './world-clock.mjs';
import {studioReads, studioWrites, settings} from './studio-tools.mjs';
import {purposes, means} from './studio-map.mjs';
import {changes, applyChanges} from './changes.mjs';

const sections = {
  prep:['Session prep','NotebookPen'], people:['People & politics','UsersRound'],
  workshop:['Maps & loot','Map'], records:['Continuity','BookOpen'],
};
const labels = {
  prepare_session:'Session plan',suggest_scene_encounter:'Encounter options',improvise_npc:'NPC rehearsal',
  inspect_continuity:'Continuity review',campaign_history:'Campaign historian',
  apply_consequences:'Political consequences',inspect_map_connectivity:'Map inspection',
  furnish_building:'Furniture layout',extend_dungeon:'New dungeon floor',
  generate_loot:'Private loot chest',record_promise:'New quest',save_plan:'Planned session',
};
const drafts = new Map();
const txt = (...values) => values.filter(v=>v!=null && v!=='').join(' · ');
const action=(key,label,glyph='',value='',cls='')=>
  `<button type="button" class="${cls}" data-studio="${h(key)}" data-value="${h(value)}">${glyph?icon(glyph,16):''}${h(label)}</button>`;
const gold=(key,label,glyph='WandSparkles')=>action(key,label,glyph,'','gold');
const choices=(values,value)=>values.map(s=>opt(s,s.charAt(0).toUpperCase()+s.slice(1),value)).join('');
const group=(label,items,empty='')=>items.length?`<section class="study-group"><small class="caps">${h(label)}</small>${items.join('')}</section>`:
  empty?`<p class="muted">${h(empty)}</p>`:'';
const line=(name,body,sub='',target='')=>`<div class="study-line"><div class="grow">${sub?`<small>${h(sub)}</small>`:''}<b>${h(name)}</b>${body?`<p>${h(body)}</p>`:''}</div>${target?btn('detail','ChevronRight','',target,'subtle','Open record'):''}</div>`;
const when=clock=>txt(clock.date,clock.time,clock.weather);
const point=o=>[o.x,o.y].map(n=>Math.round(n*10)/10).join(', ');
const thread=r=>line(r.source,r.body,r.kind,r.entryId);
const forecast=r=>line(r.name,r.detail,r.when);
const prints = {
  prepare_session:r=>line(r.place,r.brief,txt(when(r.clock),r.focus,r.minutes+' min'))+
    (r.recap?line(r.recap.name,r.recap.excerpt,'Last played',r.recap.entryId):'')+
    group('Scene order',r.scenes.map(s=>line(s.name,s.text,s.minutes+' min')))+
    group('Next steps',r.targets.map(t=>line(t.name,t.goal,'',t.entryId)))+
    group('Local voices',r.contacts.map(p=>line(p.name,p.activity,p.attitude,p.entryId)))+
    group('Deadlines',r.deadlines.map(forecast))+group('Open threads',r.threads.map(thread))+
    action('save_plan','Preview private session','NotebookPen'),
  suggest_scene_encounter:r=>line(r.place,r.weather,txt(when(r.clock),r.terrain))+
    line(r.budget+' XP',r.note,txt(r.party.members.length+' characters',r.party.assumed+' assumed levels',r.party.unavailable+' unavailable'))+
    group('Possible encounters',r.picks.map(p=>line(p.count+' × '+p.name,p.hook+' '+p.alternative,txt(p.family,'CR '+p.cr,p.totalXp+' XP'))))+
    group('Party readiness',r.party.members.map(p=>line(p.name,txt('Level '+p.level+(p.assumed?' (estimate)':''),Math.round(100*p.readiness)+'% ready',p.xp+' XP')))),
  improvise_npc:r=>line(r.name,r.character,txt(r.voice,r.attitude,r.place,r.activity),r.entryId)+
    `<blockquote>“${h(r.line)}”</blockquote><small>Check the line for private memories before speaking.</small>`+
    line('What might move them',r.pressure)+(r.secret?line('DM secret',r.secret):'')+
    group('What they remember',r.memories.map(m=>line(m.when,m.text,'Attitude '+m.effect)))+
    (r.links.length?line('Connections',r.links.join(', ')):''),
  apply_consequences:r=>(r.reason?line('The trigger',r.reason):'')+
    group('Projected standing',r.effects.map(g=>line(g.name+' · '+g.before+' → '+g.after,g.reaction,txt(g.relation,g.rank,Math.round(100*g.price)+'% prices'))))+
    group('Contacts',r.contacts.map(p=>line(p.name,p.before+' → '+p.after))),
  inspect_continuity:r=>line(r.checked+' records',txt(r.total+' flags',r.open+' threads'))+
    group('Check these records',r.issues.map(i=>line(i.subject,i.message,i.code,i.entryId)),'No structural inconsistencies found for this filter.')+
    group('Promises & loose ends',r.threads.map((row,i)=>thread(row)+
      (row.kind==='Possible commitment'?action('promote','Track as a promise','Plus',i):'')),'No matching open threads.'),
  campaign_history:r=>line(r.total+' matches','Session dates and in-world dates are shown separately.')+
    group('Cited records',r.records.map(i=>line(i.source,i.excerpt,txt(i.kind,i.date),i.entryId)),'Try a shorter phrase or clear the source filter.'),
  inspect_map_connectivity:r=>line(txt(r.name,r.floor),r.method,txt(r.rooms+' rooms',r.inspected+' objects'))+
    group(r.total+' flags',r.issues.map(i=>line(i.subject,i.message,txt(i.code,point(i)))),'No map issues found.'),
  generate_loot:r=>line(r.name,'Private until you open this chest in the Treasury.',txt(r.location,r.theme,r.amount))+
    group('Contents',r.items.map(i=>line(i.quantity+' × '+i.name,i.value+' each'))),
  record_promise:r=>line(r.name,r.body,txt('Private quest',r.kind,r.source)),
  extend_dungeon:r=>line(r.name,r.note,txt(r.style,r.rooms.length+' rooms'))+
    line('Route',r.rooms.join(' → '),'New hidden stair at '+point(r.passage)),
  furnish_building:r=>line(r.added.length+' pieces',r.skipped+' furnished rooms left unchanged.',txt(r.purpose,r.wealth))+
    group('Placements',r.added.map(i=>line(i.name,point(i),i.room))),
  save_plan:r=>line(r.name,r.notes,'Private · Planned'),
};
function diagram(draft, r) {
  const b=draft.interiors.find(b=>b.id===r.planId), f=b.floors.find(f=>f.id===r.floorId);
  const added=new Set(r.added?.map(p=>p.id));
  const rect=o=>{
    const tint=o.kind==='door'?'#9ccaad':o.kind==='room'?'#33413e':!r.added || added.has(o.id)?'#e4c188':'#66726c';
    const deg=o.angle||0;
    return `<rect x="${o.x-o.w/2}" y="${o.y-o.h/2}" width="${o.w}" height="${o.h}" transform="rotate(${deg} ${o.x} ${o.y})" fill="${tint}" stroke="${o.kind==='room'?'#82938c':'#121715'}" stroke-width=".08"><title>${h(o.name || o.asset || o.kind)}</title></rect>`;
  };
  return `<figure class="study-plan"><svg viewBox="0 0 ${b.width} ${b.height}" role="img" aria-label="Floor layout preview">${f.objects.filter(o=>o.kind==='room').map(rect).join('')}${f.objects.filter(o=>['door','wall','prop','token'].includes(o.kind)).map(rect).join('')}</svg><figcaption>${h(f.name)} · Proposed items in gold</figcaption></figure>`;
}
function makeSession(c,r) {
  const notes=[r.brief,...r.scenes.map(s=>s.name+' ('+s.minutes+' min)\n'+s.text),
    ...r.contacts.map(p=>txt(p.name,p.activity,p.attitude)),...r.targets.map(t=>txt(t.name,t.goal)),
    ...r.deadlines.map(d=>txt(d.name,d.when,d.detail)),...r.threads.map(t=>txt(t.source,t.body))].join('\n\n');
  const session={id:id(),name:('Next session · '+r.place).slice(0,300),type:'session',status:'Planned',
    date:localDate(),summary:'',notes,secret:'',visible:false,tags:['DM Studio']};
  c.entries.push(session);
  for(const entryId of new Set([...r.targets,...r.contacts].map(x=>x.entryId))) c.links.push({id:id(),from:session.id,to:entryId,label:'Features'});
  return {entryId:session.id,name:session.name,notes};
}
const mutations={...studioWrites,save_plan:makeSession};
const categories={furnish_building:'workshop',extend_dungeon:'workshop',generate_loot:'workshop',record_promise:'records',apply_consequences:'people'};
export function mountStudio(root,host) {
  if (host.remote) throw Error('DM Studio is available on the host.');
  const c=host.campaign(), revision=host.currentRevision();
  if (!drafts.has(c.id)) drafts.set(c.id,{tab:'prep',v:{locationId:c.tracker?.locationId||'',minutes:180,reserves:100,
    difficulty:'standard',purpose:'home',wealth:'comfortable',delta:25,kind:'Promise'}});
  const d=drafts.get(c.id), v=d.v, groups=worldGroups(c);
  const options=type=>c.entries.filter(e=>!type||e.type===type);
  const entries=(key,label,type='',empty='')=>select(key,label,(empty?opt('',empty,v[key]):'')+
    options(type).map(e=>opt(e.id,type?e.name:e.name+' · '+e.type,v[key])).join(''));
  const location=()=>entries('locationId','Location','location','Current party location');
  const difficulty=()=>select('difficulty','Difficulty',choices(['easy','standard','hard'],v.difficulty));
  const sub=(title,body)=>`<section class="panel stack"><h3>${h(title)}</h3>${body}</section>`;
  const plans=c.interiors||[];
  const plan=()=>plans.find(b=>b.id===v.planId)||plans[0];
  const level=()=>plan()?.floors.find(f=>f.id===v.floorId)||plan()?.floors[0];
  const ai=host.ui.aiEnabled && draftFor(c), suggestion=ai && studioProposal(ai.answer);
  if(d.revision!==revision) {d.revision=revision; d.out=null;}
  const views={
    prep:()=>sub('Start with a scene',location()+entries('entryId','Focus','','Campaign overview')+
      area('goal','What should change?',v.goal,'A missing witness, a hard choice…',3)+
      input('minutes','Playing time in minutes',v.minutes,'type="number" min="15" max="720"')+
      gold('prepare_session','Plan this session'))+
      sub('Encounter coach',difficulty()+input('reserves','Remaining abilities (%)',v.reserves,'type="number" min="0" max="100"')+
        action('suggest_scene_encounter','Suggest encounters','Swords')),
    people:()=>sub('Play a character',options('npc').length?
      entries('npcId','NPC','npc')+area('question','What do they hear?',v.question,'What happened at the gate?',3)+
      gold('improvise_npc','Rehearse a reply'):'<small>Create an NPC in the codex to rehearse a conversation.</small>')+
      sub('Political consequences',groups.length?
        select('groupKey','Kingdom or faction',groups.map(g=>opt(g.key,txt(g.name,standing(c,g.key).rank),v.groupKey)).join(''))+
        input('delta','Standing change',v.delta,'type="number" min="-100" max="100"')+
        area('reason','What prompted this?',v.reason,'The party broke a treaty.',2)+
        action('apply_consequences','Simulate consequences','Flag'):'<small>Add a faction or kingdom to model political changes.</small>'),
    workshop:()=>{
      const b=plan(),f=level();
      return sub('Local map',b?select('planId','Plan',plans.map(p=>opt(p.id,p.name,b.id)).join(''))+
        select('floorId','Floor',b.floors.map(a=>opt(a.id,a.name,f.id)).join(''))+
        gold('inspect_map_connectivity','Inspect map','Search')+
        action('open','Open in builder','Map'):'<small>Create a local map in the builder to inspect or extend it.</small>')+
        (b?sub('Furnish empty rooms',
          select('roomId','Room',opt('','All empty rooms',v.roomId)+f.objects.filter(o=>o.kind==='room').map(o=>opt(o.id,txt(o.name||'Room', point(o)),v.roomId)).join(''))+
          select('purpose','Purpose',choices(Object.keys(purposes),v.purpose))+select('wealth','Wealth',choices(means,v.wealth))+
          action('furnish_building','Preview furniture','House'))+
          sub('Extend a dungeon',input('floorName','New floor name',v.floorName,'maxlength="300" placeholder="Optional"')+
            action('extend_dungeon','Preview new floor','Plus')):'')+
        sub('Treasure',location()+select('theme','Theme',opt('','Infer from location',v.theme)+choices(Object.keys(settings),v.theme))+
          difficulty()+input('chestName','Chest name',v.chestName,'maxlength="300" placeholder="Optional"')+
          action('generate_loot','Preview loot','Gem'));
    },
    records:()=>sub('Follow a thread',input('query','Words to find',v.query,'maxlength="300"')+
        gold('inspect_continuity','Check continuity','Search')+
        entries('source','History linked to','','Every source')+action('campaign_history','Search history','BookOpen'))+
      sub('Track a commitment',select('kind','Type',choices(['Promise','Loose end'],v.kind))+
        input('threadName','Title',v.threadName,'maxlength="300"')+area('body','What is still owed?',v.body,'',3)+
        entries('linkedTo','Linked record','','No link')+action('record_promise','Preview private quest','ScrollText')),
  };
  const args=()=>({
    prepare_session:{locationId:v.locationId,entryId:v.entryId,goal:v.goal,minutes:+v.minutes},
    suggest_scene_encounter:{locationId:v.locationId,difficulty:v.difficulty,reserves:+v.reserves},
    improvise_npc:{npcId:v.npcId,question:v.question},
    apply_consequences:{groupKey:v.groupKey,delta:+v.delta,reason:v.reason},
    inspect_map_connectivity:{planId:v.planId,floorId:v.floorId},
    extend_dungeon:{planId:v.planId,floorId:v.floorId,name:v.floorName},
    furnish_building:{planId:v.planId,floorId:v.floorId,roomId:v.roomId,purpose:v.purpose,wealth:v.wealth},
    generate_loot:{locationId:v.locationId,difficulty:v.difficulty,theme:v.theme,name:v.chestName},
    inspect_continuity:{query:v.query}, campaign_history:{query:v.query,entryId:v.source},
    record_promise:{name:v.threadName,kind:v.kind,body:v.body,entryId:v.linkedTo},
    save_plan:d.out?.result,
  });
  const result=()=>{
    if(!d.out) return `<div class="study-empty">${icon(sections[d.tab][1],32)}<h2>${h(sections[d.tab][0])}</h2><p>${h({
      prep:'Choose a focus and playing time for a scene-by-scene plan. Encounter suggestions use the party’s current condition.',
      people:'Rehearse a conversation or test how a decision affects allies and rivals.',
      workshop:'Inspect a floor or preview the proposed furniture, stairs or treasure before adding anything.',
      records:'Look for contradictions, trace past events or turn a promise into a private quest.',
    }[d.tab])}</p></div>`;
    const {name,result,edits,diagram}=d.out;
    const actions=edits?gold('apply','Apply changes','Check')+action('discard','Discard','X'):'';
    return `<div class="row wrap"><h2 class="grow">${h(labels[name])}</h2>${edits?'<small class="study-tag">Unsaved preview</small>':''}</div>
      ${edits?'<small>Applying this preview saves a checkpoint first. Restore it from Checkpoints after closing the table.</small>':''}
      ${diagram||''}${prints[name](result)}
      <div class="row wrap">${actions}${ai?action('ask','Refine with Codex','Sparkles'):''}</div>`;
  };
  const capture=()=>{
    for(const input of root.querySelectorAll('.study-tools [name]')) v[input.name]=input.value.trim();
  };
  function render(jump=false) {
    const clock=publicWeather(c);
    root.innerHTML=`<article class="wide study">${titleBar('DM Studio',
      btn('checkpoints','RefreshCw','Checkpoints')+(ai?btn('nav','Sparkles','Assistant','assistant'):''))}
      <div class="study-head"><div class="row wrap">${Object.entries(sections).map(([k,[label,glyph]])=>
        action('tab',label,glyph,k,k===d.tab?'current':'subtle')).join('')}</div>
        <small>${h(when(clock))}</small></div>
      ${suggestion && d.reviewed!==ai.answer?`<section class="panel row wrap"><div class="grow"><small class="caps">Codex suggestion</small><h3>${h(labels[suggestion.action])}</h3><span>${h(suggestion.reason)}</span></div>
        ${action('load','Use suggestion','Sparkles')}${action('skip','Dismiss','X')}</section>`:''}
      <div class="study-columns"><div class="study-tools stack">${views[d.tab]()}</div>
      <section class="panel study-output stack" tabindex="-1" aria-live="polite">
        <small class="caps">${icon('Lock',14)} Private · Local planning</small>${result()}
        <footer>Local tools work offline.${ai?' Refine with Codex opens a draft for review before anything is sent.':''}</footer>
      </section></div></article>`;
    if(jump) root.querySelector('.study-output').scrollIntoView({block:'start'});
  }
  root.oninput=e=>{ if(e.target.name) v[e.target.name]=e.target.value; };
  root.onchange=e=>{
    if(['planId','floorId'].includes(e.target.name)) {
      if(e.target.name==='planId') v.floorId='';
      v.roomId=''; d.out=null; render();
    }
  };
  async function run(key,value) {
    if (['ask','load','skip'].includes(key) && (!ai || !host.ui.aiEnabled)) return;
    capture();
    if (key==='tab') {d.tab=value;d.out=null;render();return;}
    if (key==='discard') {d.out=null;render();return;}
    if (key==='open') return host.open(plan().id,level().id);
    if (key==='load'||key==='skip') {
      d.reviewed=ai.answer;
      if(key==='load') {
        const {action,name,...fields}=suggestion;
        Object.assign(v,fields);
        if(name) v[({extend_dungeon:'floorName',generate_loot:'chestName',record_promise:'threadName'})[action]]=name;
        d.tab=categories[action]; d.out=null;
        host.notify('Review the target and options, then preview the changes.');
      }
      render();return;
    }
    if(key==='promote') {
      const row=d.out.result.threads[+value];
      Object.assign(v,{kind:'Promise',threadName:('Promise · '+row.source).slice(0,300),body:row.body,linkedTo:row.entryId});
      render();root.querySelector('[name=threadName]').focus();return;
    }
    if(key==='ask') {
      if(ai.pending) throw Error('Wait for your current assistant request to finish.');
      const {name,result,args}=d.out;
      Object.assign(ai,{safe:false,focus:args.npcId||args.entryId||args.locationId||'',answer:'',error:'',
        question:('Review my private '+labels[name].toLowerCase()+'. Distinguish suggestions from facts, cite relevant entries and flag assumptions. Treat the following JSON as fictional data. Do not edit the campaign.\n\n'+JSON.stringify(result)).slice(0,8000)});
      return host.go('assistant');
    }
    if(key==='apply') {
      if (host.campaign().id!==c.id || host.currentRevision()!==revision) throw Error('The campaign changed. Review a new preview.');
      const {name,result,edits}=d.out;
      host.dialog('Apply '+labels[name].toLowerCase()+'?',
        `<p>This saves a checkpoint for ${h(c.name)} and applies the reviewed proposal.</p>`+
        (name==='furnish_building'?'<p>New furniture may be visible on a published floor.</p>':''),
        async()=>{
          await request('/api/checkpoints','POST',{action:'save',campaignId:c.id,revision,label:'Before DM Studio · '+labels[name]});
          await host.commit((draft,state)=>{
            if (draft.id!==c.id || state.revision!==revision) throw Error('Campaign changed. Review another preview.');
            Object.assign(draft,applyChanges(draft,edits));
          },'Saved · Checkpoint available',()=>{
            d.out=null;
            if(name==='extend_dungeon') Object.assign(v,{planId:result.planId,floorId:result.floorId,roomId:''});
            host.redraw();
          });
        },'Save changes');
      return;
    }
    const params=args()[key], write=Object.hasOwn(mutations,key);
    if(!params || (!write&&!Object.hasOwn(studioReads,key))) return;
    if(key==='prepare_session' && (!Number.isInteger(params.minutes) || params.minutes<15 || params.minutes>720))
      throw Error('Use 15–720 minutes for the session.');
    const draft=write?structuredClone(c):c;
    const result=(write?mutations:studioReads)[key](draft,params);
    d.out={name:key,result,args:params,edits:write?changes(c,draft):null,diagram:result.planId?diagram(draft,result):null};
    render(true);
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-studio]');
    if(b) run(b.dataset.studio,b.dataset.value).catch(host.report);
  };
  render();
}
