import {$,h,id,btn,icon,input,area,select,opt,check,mapsOf,localDate} from './shared.mjs';
import {desk,editDesk,openRun,finishRun,recordMoment,loadScene,moveCard,draftRecap,requests,decideRequest,sessionStats} from './session-run.mjs';
import {timeText,publicWeather,weatherTypes} from './almanac.mjs';
import {advanceTime,setWeather,eventQueue} from './world-clock.mjs';
import {makeNPC,presets} from './interiors/people.mjs';
import {activeActor} from './adventure.mjs';
import {scenes} from './hosting.mjs';

const find=(list,key)=>list?.find(r=>r.id===key);
const compact=(action,ic,tip,k='')=>btn(action,ic,'',k,'subtle',tip);
const hint=text=>'<small class="sr-hint">'+h(text)+'</small>';
const byName=(list,key)=>list.map(e=>opt(e.id,e.name,key)).join('');
const shrink=(s,n)=>s?.length>n?s.slice(0,n)+'…':s;
const menu={table:'At table',plan:'Prep',log:'Timeline'};
const panels={inbox:'Requests',scene:'Current scene',party:'Party',quick:'Quick actions',pins:'Bookmarks',threads:'Loose ends',agenda:'Upcoming'};
const panelPrefs=()=>{try{return JSON.parse(localStorage.getItem('lorekeep.panels'))||{};}catch{return {};}};
function cardTools(c,d,card) {
  const follow=find(d.cards,card.next)||d.cards[d.cards.indexOf(card)+1], other=find(d.cards,card.other);
  return '<h3>'+h(card.name)+'</h3><div class="prose">'+h(card.text)+'</div><div class="row wrap">'+
    (follow?btn('srVisit','ArrowRight',shrink(follow.name,28),follow.id):'')+
    (other?btn('srVisit','Network',shrink(card.choice||other.name,28),other.id):'')+
    compact('srCard','Pencil','Edit scene',card.id)+'</div>';
}
export function attachSession(host) {
  const {campaign,ui,commit,report}=host;
  const shell=$('#shell'), old=$('#session-rail'), scroll=old?.querySelector('.sr-scroll')?.scrollTop||0;
  old?.remove();
  const active=!!ui.runMode && !ui.player && !ui.full && ['builder','atlas'].includes(ui.page);
  shell.classList.toggle('runmode',active);
  shell.classList.toggle('runmini',active&&!!ui.runCollapsed);
  if(!active)return;
  const c=campaign(),d=desk(c), live=d.started, q=requests(c), time=publicWeather(c);
  const el=document.createElement('section');
  el.id='session-rail';
  el.setAttribute('aria-label','Private session controls');
  shell.insertBefore(el,$('main'));
  if(ui.runCollapsed) {
    el.innerHTML=compact('srFold','PanelLeft','Open session controls')+compact('srTab','Bell','Requests','table')+
      '<b>'+q.length+'</b>'+compact('npcDirectory','UsersRound','NPCs in play')+compact('srNote','Pencil','Log moment')+compact('srClose','X','Exit session view');
    return;
  }
  const panel=(name,body,button='')=>{
    const prefs=panelPrefs();
    if(prefs[name]==='hide') return '';
    return '<details data-run-group="'+name+'" '+(prefs[name]==='closed'?'':'open')+'><summary>'+h(panels[name])+
      (name==='inbox'?'<em>'+q.length+'</em>':'')+button+'</summary><div class="sr-items">'+body+'</div></details>';
  };
  const reminders=kind=>d[kind].filter(item=>!item.done||ui.runTab==='plan').map(r=>
    '<div class="sr-line'+(r.done?' done':'')+'">'+compact('srCheck',r.done?'SquareCheck':'Square','Toggle',r.id)+'<span>'+h(r.text)+'</span>'+compact('srDelete','X','Remove',r.id)+'</div>').join('')+
    btn('srTask','Plus',kind==='tasks'?'Add prep task':'Add reminder',kind,'subtle');
  const current=find(d.cards,d.active);
  let body;
  if(ui.runTab==='plan') {
    body='<h3>Preparation</h3>'+reminders('tasks')+
      '<div class="row spread"><h3>Scene order</h3>'+compact('srCard','Plus','Add a scene')+'</div>'+
      (d.cards.length?hint('Drag a card above another to reorder. Opening a scene keeps it private until you share it.'):'')+
      d.cards.map((r,i)=>`<div class="sr-card${r.id===d.active?' sr-here':''}" draggable="true" data-card="${h(r.id)}">
      <small>${i+1} · ${h(r.bid?find(c.interiors,r.bid)?.name||'Missing floor':find(mapsOf(c),r.mapId)?.name||'Missing map')}</small>
      <b>${h(r.name)}</b><p>${h(shrink(r.text,145))}</p><div class="row">${btn('srVisit','Play','Open',r.id)}
      ${compact('srCard','Pencil','Edit scene',r.id)}${compact('srUp','ArrowUp','Move up',r.id)}${compact('srDelete','Trash2','Remove',r.id)}</div></div>`).join('')+
      btn('srCard','Plus','Add scene')+'<h3>Loose ends</h3>'+reminders('threads');
  } else if(ui.runTab==='log') {
    const stats=sessionStats(c);
    body='<div class="sr-stats"><b>'+stats.minutes+' min</b><span>'+stats.scenes+' scenes</span><span>'+stats.rolls+' rolls</span></div>'+
      btn('srNote','Plus','Log moment')+hint('Private by default. Mark entries for the recap, then review the wording before sharing.')+
      d.timeline.map(r=>`<div class="sr-log"><div class="row spread"><small>${timeText(r.at)} · ${h(r.kind)}</small>
        ${compact('srShare',r.shared?'Eye':'Lock',r.shared?'Remove from player draft':'Include in player draft',r.id)}</div>
        <span class="prose">${h(r.text)}</span>${r.shared?'<small>In player draft</small>':''}</div>`).join('')+
      '<h3>Past sessions</h3>'+c.entries.filter(e=>e.type==='session'&&e.status==='Played').reverse().slice(0,20).map(e=>btn('detail','BookOpen',e.name,e.id,'subtle')).join('');
  } else {
    const pc=c.entries.filter(e=>e.type==='character');
    const slots=pc.map(e=>{
      const actor=activeActor(c.combat,e.id)||e.resources, hp=actor?.hp??e.maxHp;
      const ratio=e.maxHp?Math.max(0,Math.min(100,hp*100/e.maxHp)):0;
      return `<button class="sr-person" data-do="detail" data-id="${h(e.id)}"><span>${h(e.name)}</span><small>${hp==null?'—':hp+' / '+(e.maxHp||'—')+' HP'}</small>
      <i style="width:${ratio}%;background:${ratio<30?'var(--rust)':'var(--mint)'}"></i></button>`;
    }).join('');
    const inbox=q.map((item,i)=>'<div class="sr-log"><small class="caps">'+h(item.kind)+'</small><p>'+h(shrink(item.label,180))+'</p>'+
      (item.kind==='trigger'?btn('mechanismRun','Zap','Review',item.id):btn('srReview','Eye','Review',String(i)))+'</div>').join('');
    const pending=c.rolls?.filter(r=>r.status==='Requested').length;
    const combat=c.combat.combatants[c.combat.turn];
    body=panel('inbox',(inbox||hint('No pending decisions.'))+(pending?btn('nav','Dices',pending+' rolls outstanding','rolls'):''))
      +panel('scene',(current?cardTools(c,d,current):d.cards[0]?btn('srVisit','Play','Open '+d.cards[0].name,d.cards[0].id):btn('srTab','Plus','Plan a scene','plan'))+
        '<div class="row wrap">'+btn('publishCurrent','MonitorUp','Share map')+btn('nav','Network','Table','players')+'</div>')
      +panel('party',(slots||hint('Add a character in Party.'))+(combat?'<div class="sr-line">'+btn('nav','Swords',combat.name+' · R'+c.combat.round,'combat')+compact('turn','ArrowRight','Next turn','next')+'</div>':''))
      +panel('quick','<div class="sr-actions">'+btn('srNote','Pencil','Note')+btn('srNpc','UserRound','Improvise')+btn('srTime','Clock','Time')+btn('nav','Dices','Rolls','rolls')+
        btn('nav','Music','Sound','atmosphere')+btn('nav','Swords','Combat','combat')+
        (host.remote?'':(ui.aiEnabled?btn('nav','Sparkles','Assistant','assistant'):'')+btn('checkpoints','RefreshCw','Save point'))+'</div>')
      +panel('pins',d.pins.map(k=>find(c.entries,k)).filter(Boolean).map(e=>'<div class="sr-line">'+btn('detail','Bookmark',e.name,e.id,'subtle')+compact('srUnpin','X','Unpin',e.id)+'</div>').join('')+btn('srPin','Plus','Pin record','','subtle'))
      +panel('threads',reminders('threads'))
      +panel('agenda',eventQueue(c).slice(0,4).map(e=>'<p>'+timeText(e.at)+' · '+h(e.name)+'</p>').join('')+btn('nav','CalendarDays','Living world','world','subtle'));
  }
  el.innerHTML=`<div class="sr-head"><div class="row"><small class="caps">${live?'In session':'DM desk'}</small>
    <div class="push row">${compact('srPrefs','Settings','Choose panels')}${compact('srFold','PanelLeft','Collapse')}${compact('srClose','X','Exit session view')}</div></div>
    <h2>${h(d.name||c.name)}</h2>
    <button class="sr-date" data-do="srTime">${icon(c.night?'Moon':'Sun',16)} ${time.time} · ${h(time.date)} · ${h(time.weather)}</button></div>
    <div class="sr-tabs">${Object.entries(menu).map(([k,v])=>btn('srTab','',v,k, (ui.runTab||'table')===k?'active':'')).join('')}</div>
    <div class="sr-scroll">${body}</div>
    <div class="sr-foot">${live?btn('srFinish','BookOpen','Review & finish'):btn('srStart','Play','Start session','','gold')}${compact('srNote','Pencil','Log moment')}</div>`;
  host.renderNPCs?.();
  const scroller=$('.sr-scroll',el);
  scroller.scrollTop=ui.resetScroll?0:scroll;
  ui.resetScroll=false;
  el.querySelectorAll('details').forEach(section=>section.addEventListener('toggle',()=>{
    if(!section.isConnected)return;
    const prefs=panelPrefs();prefs[section.dataset.runGroup]=section.open?'open':'closed';
    localStorage.setItem('lorekeep.panels',JSON.stringify(prefs));
  }));
  let from;
  el.ondragstart=e=>{from=e.target.closest('[data-card]')?.dataset.card;if(from)e.dataTransfer.setData('text/plain',from);};
  el.ondragover=e=>{if(from&&e.target.closest('[data-card]'))e.preventDefault();};
  el.ondrop=e=>{e.preventDefault();const to=e.target.closest('[data-card]')?.dataset.card;
    if(from&&to&&from!==to)commit(c=>moveCard(c,from,to),'Scene order saved').catch(report);};
}
export function sessionActions(host) {
  const {ui,campaign,commit,dialog,dismiss,go,notify,draw,confirmAction,open,editEntry,checkpoint,remote}=host;
  const d=()=>desk(campaign());
  const goTab=tab=>{ui.runTab=tab;ui.resetScroll=true;ui.runCollapsed=false;attachSession(host);};
  function sceneForm(key) {
    const list=scenes(campaign()).filter(s=>s.value);
    const old=find(d().cards,key);
    const sel=old||{bid:ui.page==='builder'?ui.builder.bid:null,fid:ui.builder.fid,mapId:ui.mapId};
    const current=list.findIndex(({value:v})=>sel.bid?v.bid===sel.bid&&v.fid===sel.fid:v.mapId===sel.mapId);
    const others=d().cards.filter(r=>r.id!==key);
    dialog(key?'Edit scene':'Plan a scene',input('name','Scene name',old?.name,'required maxlength="160" autofocus')+
      select('scene','Map or floor',list.map((s,i)=>opt(String(i),s.name,String(Math.max(0,current)))).join(''))+
      area('text','DM cues',old?.text,'What happens here?')+
      select('next','Continue to',opt('','Next scene in order')+byName(others,old?.next))+
      input('choice','Alternative outcome',old?.choice,'maxlength="200" placeholder="If the party refuses…"')+
      select('other','Alternative scene',opt('','No alternate branch')+byName(others,old?.other)),
      v=>commit(c=>{
        const row={...list[+v.scene].value,id:key||id(),name:v.name,text:v.text,next:v.next,other:v.other,choice:v.choice};
        const cards=editDesk(c).cards;
        if(old)cards[cards.findIndex(a=>a.id===key)]=row;else cards.push(row);
      },'Scene saved'));
  }
  return {
    runSession:()=>{ui.runMode=true;ui.runCollapsed=false;
      go(ui.page==='builder'||ui.page==='atlas'?ui.page:campaign().interiors?.length?'builder':'atlas');},
    srFold:()=>{ui.runCollapsed=!ui.runCollapsed;attachSession(host);},
    srClose:()=>{ui.runMode=false;
      if(location.hash==='#run')history.replaceState(null,'',location.pathname+location.search+(ui.page==='builder'?'#builder':''));
      draw();},
    srTab:goTab,
    srPrefs:()=>{const p=panelPrefs();dialog('Session panels',Object.entries(panels).map(([k,name])=>check(k,name,p[k]!=='hide')).join(''),
      v=>{for(const k in panels)p[k]=v[k]?'open':'hide';localStorage.setItem('lorekeep.panels',JSON.stringify(p));dismiss();goTab('table');});},
    srStart:()=>dialog('Start session',input('name','Session name','Session '+(campaign().entries.filter(e=>e.type==='session'&&e.status==='Played').length+1),'required maxlength="180"')+
      (remote?'':check('snap','Save a campaign checkpoint before starting',true))+'<p class="muted">The private timeline records map travel, quest changes, rolls, purchases, cues and combat. Only entries you select enter the player draft.</p>',
      async v=>{if(v.snap)await checkpoint('Before '+v.name);ui.runTab='table';await commit(c=>openRun(c,v.name),'Session started');},'Start'),
    srFinish:()=>{
      const c=campaign();
      dialog('Review session',area('summary','Player recap',draftRecap(c,true),'Write the version players may read.',6)+
        check('visible','Publish the session title and player recap in the shared codex',false)+
        area('notes','Private DM recap',draftRecap(c,false),'Include consequences or NPC plans.',8)+
        hint('Open reminders and scenes carry over to the next session.'),
        v=>commit(c=>finishRun(c,v.summary,v.notes,!!v.visible),'Saved in Session journal'),'Finish session');
    },
    srNote:()=>dialog('Log a moment',area('text','What happened?','','Clues, decisions or a ruling to remember',5)+
      check('shared','Include in the player recap draft',false)+check('remind','Keep as an unresolved thread',false),
      v=>{if(!v.text)throw Error('Enter a note.');
        return commit(c=>{recordMoment(c,'Note',v.text,!!v.shared);if(v.remind)editDesk(c).threads.push({id:id(),text:v.text,done:false});},'Moment logged');}),
    srShare:key=>commit(c=>{const r=find(c.run.timeline,key);r.shared=!r.shared;}),
    srTime:()=>dialog('Clock & weather',input('minutes','Advance minutes',10,'type="number" min="0" max="525600" required')+
      select('weather','Weather',opt('','Follow forecast')+weatherTypes.map(v=>opt(v,v)).join('')),
      v=>commit(c=>{if(+v.minutes)advanceTime(c,+v.minutes);if(v.weather)setWeather(c,v.weather);},'Clock updated')),
    srPin:()=>dialog('Bookmark a record',select('entry','Record',byName(campaign().entries.filter(e=>!d().pins.includes(e.id)))),
      v=>{if(!v.entry)throw Error('No more records to pin.');return commit(c=>editDesk(c).pins.push(v.entry));}),
    srUnpin:key=>commit(c=>{c.run.pins=c.run.pins.filter(k=>k!==key);}),
    srNpc:()=>{
      const draft=makeNPC(Math.floor(Math.random()*presets.length));
      delete draft.id;draft.name=['Edda','Yaro','Jessa','Nim','Torrin','Bram','Ilys','Quin'][Math.floor(Math.random()*8)]+' '+
        ['Cooper','Vale','Thistle','Reed','Cardan','Grey','Finch','Moss'][Math.floor(Math.random()*8)];
      editEntry(null,draft);
    },
    srTask:kind=>dialog(kind==='tasks'?'Prep task':'Loose end',input('text','Reminder','','required autofocus maxlength="600"'),
      v=>commit(c=>editDesk(c)[kind].push({id:id(),text:v.text,done:false}))),
    srCheck:key=>commit(c=>{const r=find(c.run.tasks,key)||find(c.run.threads,key);r.done=!r.done;}),
    srDelete:key=>confirmAction('Remove from the plan?', 'Only this card or reminder will be removed.',()=>commit(c=>{
      const d=c.run;for(const k of ['tasks','threads','cards']) d[k]=d[k].filter(r=>r.id!==key);
      if(d.active===key)d.active='';
      for(const row of d.cards)for(const k of ['other','next'])if(row[k]===key)row[k]='';
    }),'Remove'),
    srCard:sceneForm,
    srUp:key=>commit(c=>{const rows=c.run.cards;const i=rows.findIndex(r=>r.id===key);if(i>0)moveCard(c,key,rows[i-1].id);}),
    srVisit:key=>{
      let card;
      return commit(c=>{card=loadScene(c,key);},'Scene opened privately',()=>{
        ui.runTab='table';ui.resetScroll=true;
        if(card.bid)open(card.bid,card.fid);else {ui.mapId=card.mapId;ui.cam=host.camera();go('atlas');}
      });
    },
    srReview:index=>{
      const item=requests(campaign())[+index];
      if(!item)throw Error('This request has expired.');
      const interact=item.request?.action==='interact';
      dialog(interact?'Review player action':'Review '+item.kind,'<p class="prose">'+h(item.label)+'</p>'+
        select('choice','Decision',opt('yes',item.kind==='event'?'Apply event':'Approve')+opt('no',item.kind==='event'?'Dismiss event':'Decline')),
        v=>interact&&v.choice==='yes'?host.approveInteraction(item.bid,item.fid,item):
          commit(c=>decideRequest(c,item,v.choice==='yes'),'Decision saved'),'Confirm');
    },
  };
}
