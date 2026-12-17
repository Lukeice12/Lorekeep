import {$,h,id,btn,icon,input,area,check,select,opt,mapsOf} from './shared.mjs';
import {groups,simulation,editSimulation,configure,conditions,prosperity,politics,preview,applySimulation,shopState,trial,sentence} from './simulation.mjs';
import {timeText,dateText,dateParts,day,advanceTime,worldState,worldGroups,npcActivity,addMemory} from './world-clock.mjs';
import {kingdomsFor,diplomacy} from './kingdoms.mjs';

const find=(list,key)=>list?.find(r=>r.id===key);
const act=(name,label,ic='Plus',key='',style='')=>btn(name,ic,label,key,style,label).replace('data-do=','data-sim=');
const num=(key,label,value,min=0,max=9999)=>input(key,label,value,'required type="number" min="'+min+'" max="'+max+'"');
const box=(title,body,action='')=>`<section class="panel"><div class="row spread wrap"><h3>${h(title)}</h3>${action}</div>${body}</section>`;
const text=s=>'<p class="muted">'+h(s)+'</p>';
const line=(name,detail='',actions='')=>'<div class="line row wrap"><div class="grow"><b>'+h(name)+'</b><small>'+h(detail)+'</small></div>'+actions+'</div>';
const names=(rows,key)=>rows.map(e=>opt(e.id,e.name,key)).join('');
const options=(list,key)=>list.map(t=>opt(t,t,key)).join('');
const minutes=value=>{const [hour,min]=value.split(':').map(Number);return hour*60+min;};
const tabs={next:'Review',people:'People',trade:'Shops',politics:'Kingdoms',justice:'Justice',land:'Seasons'};
const empty=(msg,page,label)=>text(msg)+btn('nav','ArrowRight',label,page);
export function mountSimulation(page,host) {
  const {campaign,dialog,commit,ui,go,report,confirmAction,notify}=host;
  const c=campaign(),d=simulation(c),clock=worldState(c),now=clock.now;
  const s=ui.simulation?.campaign===c.id?ui.simulation:(ui.simulation={campaign:c.id,tab:'next',minutes:0,map:ui.mapId});
  const npcs=c.entries.filter(e=>e.type==='npc'),sites=c.entries.filter(e=>e.type==='location');
  const plans=c.interiors||[],floors=plans.flatMap(p=>p.floors.map(f=>({bid:p.id,fid:f.id,name:p.name+' · '+f.name})));
  const shops=c.economy?.accounts.filter(a=>a.kind==='merchant')||[];
  const realms=worldGroups(c).map(g=>({...g,id:g.key}));
  const factions=c.entries.filter(e=>e.type==='faction');
  const kingdoms=kingdomsFor(c,s.map);
  const title=(rows,k)=>find(rows,k)?.name||'Removed';
  const remove=(list,r)=>act('remove','Remove','Trash2',list+'|'+r.id,'subtle danger');
  const section=(name)=>{s.tab=name;paint();};
  const form=(title,body,fn,label='Save')=>dialog(title,body,fn,label,{cls:'sim-dialog'});
  const write=(list,obj)=>commit(draft=>configure(draft,list,obj),'Saved');
  function review(){
    const rows=preview(c,s.minutes);
    return '<div class="sim-grid">'+box('Next changes',
      '<form class="row wrap sim-advance"><label>Preview <select name="minutes">'+[[0,'Current time'],[10,'+ 10 minutes'],[60,'+ 1 hour'],[480,'+ 8 hours'],[1440,'+ 1 day'],[7*day,'+ 1 week'],[30*day,'+ 1 month'],[90*day,'+ 1 season']].map(([n,t])=>opt(String(n),t,String(s.minutes))).join('')+'</select></label><small>'+dateText(now+s.minutes)+' · '+timeText(now+s.minutes)+'</small></form>'+
      (rows.length?'<div class="row wrap">'+act('selectAll','All','SquareCheck','yes','subtle')+act('selectAll','None','Square','','subtle')+'</div>'+
        '<div class="sim-preview">'+rows.map((r,i)=>`<label class="line"><input type="checkbox" data-tick="${h(r.id)}" checked><span><small>${h(groups[r.kind])}</small>${h(r.text)}</span></label>`).join('')+'</div>':
        text('No pending changes. Set up a shift, shop, rumour or court decision, then preview a later time.'))+
      (rows.length||s.minutes?act('apply',s.minutes?'Review & advance':'Review changes','Check','','gold'):'')+
      text('Choosing a future time advances the campaign clock when confirmed. Time-based dungeon rules still run. Unchecked simulation changes remain available for review.'))+
      '<div class="stack">'+box('Automation',text(d.auto.length?d.auto.map(k=>groups[k]).join(' · '):'Everything waits for your review.')+
        text('Automatic rules run on clock changes. Reversible atlas journeys wait for review. A preview uses its checked changes only.'),act('auto','Configure','Settings2'))+
      box('World journal',d.journal.slice(0,40).map(r=>line(r.text,dateText(r.at)+' · '+timeText(r.at))).join('')||text('Applied changes will appear here.'))+'</div></div>';
  }
  function people(){
    return '<div class="sim-grid"><div class="stack">'+box('Daily destinations',
      text('Set each NPC’s schedule in Living world. Link a stop to a floor here. During a shift, the token moves to the specified square. Active combatants stay put.')+
      d.routes.map(r=>line(title(npcs,r.npc)+' → '+title(sites,r.site),title(plans,r.bid)+' · '+r.x+', '+r.y,remove('routes',r))).join('')+
      btn('nav','CalendarDays','NPC schedules','world'),act('route','Add stop'))+
      box('Encounters & memories',text('Remember a personal encounter, a favour or an insult. The change affects that person’s opinion of the party.')+
        (clock.people||[]).flatMap(p=>p.memories.slice(0,2).map(m=>line(title(npcs,p.id),m.text+' · '+(m.delta>=0?'+':'')+m.delta))).slice(0,25).join(''),act('memory','Remember'))+'</div>'+
      box('Rumour network',text('Each interval carries the story to the nearest uninformed settlement. Reports stay private until you choose to share them.')+
        d.rumours.map(r=>line(r.text,r.heard.map(k=>title(sites,k)).join(' → ')+' · '+r.hours+' h per stop',remove('rumours',r))).join(''),act('rumour','New rumour'))+'</div>';
  }
  function trade(){
    return box('Merchant schedules',text('Prices follow regional wealth, supply, wars and party reputation. A blockade suspends deliveries. Only configure public trading hours for shops you intend to make available to players.')+
      (shops.length?shops.map(a=>{
        const r=find(d.shops,a.id),next=r&&shopState(c,r);
        return line(a.name+' · '+(a.open?'Open':'Closed')+' · '+a.markup+'%',r?
          timeText(r.start)+'–'+timeText(r.end)+' · '+r.wealth+' · '+r.supply+(next.war?' · At war':'')+' · Target '+next.markup+'% · Restock every '+r.every+' d':
          'Managed manually in Treasury',act('shop',r?'Edit':'Set hours','Clock',a.id)+(r?remove('shops',r):''));
      }).join(''):empty('Create a merchant in Treasury to assign trading hours.','treasury','Open treasury')),btn('nav','Gem','Treasury','treasury'));
  }
  function courts(){
    return box('Territory',select('atlas','Atlas',names(mapsOf(c),s.map))+
      text('Borders follow kingdom holdings. Influence circles and contested sites are visible only on the DM’s political map.')+
      '<div class="row wrap">'+act('overlay','View political map','Map')+act('zone','Add influence')+'</div>'+
      d.influence.map(r=>line(title(realms,r.group)+' · '+title(sites,r.site),d.fallen.some(x=>x.group===r.group)?'Defeated · no influence':r.strength+'%'+(r.contested?' · Contested':''),remove('influence',r))).join(''))+
      '<div class="sim-grid">'+box('Court decisions',text('Schedule an alliance, declaration of war, succession, territorial transfer or defeat. A surrender releases all holdings and treaties. Set an order for now to review it immediately.')+
        d.orders.filter(r=>!r.applied).map(r=>line([r.kind,r.detail,r.realm&&title(kingdomsFor(c,r.mapId),r.realm),r.faction&&title(factions,r.faction),r.site&&title(sites,r.site),r.bid&&title(plans,r.bid)].filter(Boolean).join(' · '),
          dateText(r.at)+' · '+timeText(r.at),remove('orders',r))).join(''),act('order','New order'))+
      box('Rulers',kingdoms.map(k=>line(k.name,k.ruler+' · '+k.sites.length+' holdings'+(d.fallen.some(r=>r.group==='kingdom/'+s.map+'/'+k.id)?' · Defeated':''),act('realm','View','Crown',k.id))).join('')||text('Use the kingdoms tool on the atlas to establish a realm.'))+'</div>';
  }
  function justice(){
    return '<div class="sim-grid">'+box('Local laws',d.laws.map(r=>line(r.name,title(realms,r.group)+' · '+r.fine+' gp · '+r.hours+' h in custody',act('accuse','Record offence','ScrollText',r.id)+(d.cases.some(x=>x.law===r.id)?'':remove('laws',r)))).join('')||
      text('Set a penalty for a local crime. Filing a witnessed offence issues a warrant and changes standing.'),act('law','Add law'))+
      box('Cases',d.cases.map(r=>line(r.subject+' · '+r.status,title(d.laws,r.law)+' · Witnessed by '+r.witness+(r.status==='Jailed'?' · Release '+dateText(r.until)+' '+timeText(r.until):''),
        ['Wanted','Jailed'].includes(r.status)?act('sentence','Resolve','Scale',r.id):'')).join('')||text('There are no recorded cases.'))+'</div>';
  }
  function land() {
    return box('Seasonal maps',text('Spring meadow flowers, autumn leaves, winter snow and frozen water follow the calendar. Only outdoor ground and terrain change. Roads, indoor floors and rooms stay intact.')+
      d.landscape.map(r=>line(title(plans,r.bid),r.freeze?'Water freezes in winter':'Water stays open',remove('landscape',r))).join(''),act('season','Choose map'))+
      box('Persistent damage',text('Schedule a building’s ruin to break structures and extinguish lights. Rebuilding restores its previous condition, including locks and existing damage.')+
        plans.filter(p=>p.ruined).map(p=>line(p.name,'Ruined')).join(''),act('order','Schedule','CalendarDays','Ruin'))+
      box('Festivals',text('Seasonal festivals, weather and holidays use the campaign calendar.'),btn('nav','CalendarDays','Open calendar','world'));
  }
  function paint() {
    const views={next:review,trade,people,politics:courts,justice,land};
    page.innerHTML=`<article class="wide sim"><div class="row wrap spread"><h1>World simulation</h1>
      <div class="row wrap">${btn('nav','CalendarDays','Living world','world')}${act('tab','Review · '+preview(c).length,'List','next','gold')}</div></div>
      <p class="sim-caption">${icon('Clock',16)} ${timeText(now)} · ${h(dateText(now))} · ${dateParts(now).season} · ${h(clock.weather)} <span>DM only</span></p>
      <div class="sim-tabs">${Object.entries(tabs).map(([k,name])=>act('tab',name,'',k,s.tab===k?'active':'')).join('')}</div>
      ${views[s.tab]()}</article>`;
  }
  function order(kind) {
    const here=sites.filter(e=>(e.mapId||'main')===s.map);
    const group=(list,body)=>'<div class="stack" data-show="'+list+'">'+body+'</div>';
    form('Court or building order',select('kind','Decision',options(politics,kind))+
      group('Treaty Accession Dispute Transfer Surrender',select('realm','Acting or receiving kingdom',names(kingdoms)))+
      group('Treaty',select('other','Other kingdom',names(kingdoms,kingdoms[1]?.id))+select('treaty','New relationship',options(diplomacy)))+
      group('Dispute Transfer',select('site','Location',names(here)))+
      group('Defeat Restore',select('faction','Faction',names(factions))+text('Defeat suspends all influence on the map. Restoration brings the faction’s influence back.'))+
      group('Ruin Rebuild',select('bid','Building',names(plans)))+
      input('detail','Successor name or reason','','maxlength="300"')+num('hours','Hours from now',0,0,500000),
      v=>{
        if(v.kind.endsWith(' faction')) {
          if(!v.faction)throw Error('Create a faction in the codex first.');
        } else if(!['Ruin','Rebuild'].includes(v.kind)&&!v.realm)throw Error('Choose a kingdom on this atlas.');
        if(v.kind==='Treaty'&&(!v.other||v.realm===v.other))throw Error('Choose two different kingdoms.');
        if(v.kind==='Accession'&&!v.detail)throw Error('Name the new ruler.');
        if(['Ruin','Rebuild'].includes(v.kind)&&!v.bid)throw Error('Choose a saved building.');
        if(['Dispute','Transfer'].includes(v.kind)&&!v.site)throw Error('Choose a location.');
        s.tab='next';
        return write('orders',{...v,mapId:s.map,at:now+60*Number(v.hours),applied:false});
      },'Schedule');
    const f=$('#form'),change=()=>{
      for(const div of f.querySelectorAll('[data-show]')){
        const on=div.dataset.show.split(' ').includes(f.elements.kind.value.split(' ')[0]);
        div.style.display=on?'':'none';
        for(const input of div.querySelectorAll('select'))input.disabled=!on;
      }
    };
    f.elements.kind.onchange=change;change();
  }
  const actions={
    tab:section,order,
    remove:key=>{
      const [list,k]=key.split('|');
      confirmAction('Remove rule?','Changes already applied to the world will remain.',()=>commit(c=>{
        const d=editSimulation(c);d[list]=d[list].filter(row=>row.id!==k);
      },'Rule removed'),'Remove');
    },
    auto:()=>form('Automatic changes',text('Leave a category unchecked to decide each change yourself. Timed court orders and ruined buildings can have lasting effects.')+
      Object.entries(groups).map(([k,title])=>check(k,title,d.auto.includes(k))).join(''),
      v=>commit(c=>{editSimulation(c).auto=Object.keys(groups).filter(k=>v[k]);},'Automation updated')),
    selectAll:k=>page.querySelectorAll('[data-tick]').forEach(x=>x.checked=!!k),
    apply:()=>{
      const keys=[...page.querySelectorAll('[data-tick]:checked')].map(e=>e.dataset.tick);
      if(!keys.length&&!s.minutes)throw Error('Select at least one world change.');
      form('Apply these changes?',text((s.minutes?'Advance to '+dateText(now+s.minutes)+' · '+timeText(now+s.minutes)+'. ':'')+'Apply '+keys.length+' simulation changes.')+
        preview(c,s.minutes).filter(r=>keys.includes(r.id)).map(r=>line(groups[r.kind],r.text)).join(''),
        ()=>commit(draft=>{
          if(s.minutes)advanceTime(draft,s.minutes);
          const count=applySimulation(draft,keys);
          if(count!==keys.length)throw Error('The review changed. Preview the changes again.');
          editSimulation(draft).reviewed=id();
          s.minutes=0;
        },'World updated'),'Apply changes');
    },
    route:()=>{
      if(!sites.length||!npcs.length||!floors.length)throw Error('Create an NPC, a location and a saved local map first.');
      form('Daily destination',select('npc','NPC',names(npcs))+select('site','When their schedule points to',names(sites))+
        select('floor','Place token on',floors.map((f,i)=>opt(String(i),f.name)).join(''))+
        '<div class="row wrap">'+['x','y'].map(k=>input(k,k.toUpperCase()+' coordinate',2.5,'type="number" min="0.5" max="511.5" step="0.5" required')).join('')+'</div>'+
        text('The token keeps its visibility. Use an open square inside the intended room.'),
        v=>{
          const {bid,fid}=floors[+v.floor],plan=find(plans,bid);
          if(+v.x>plan.width||+v.y>plan.height)throw Error('Choose coordinates within this map.');
          const old=d.routes.find(r=>r.npc===v.npc&&r.site===v.site);
          return write('routes',{id:old?.id,npc:v.npc,site:v.site,bid,fid,x:+v.x,y:+v.y});
        });
    },
    memory:()=>form('NPC memory',select('npc','Who remembers?',names(npcs))+area('text','Event')+num('delta','Change in opinion',0,-100,100),
      v=>commit(c=>addMemory(c,v.npc,v.text,+v.delta),'Memory saved')),
    rumour:()=>form('Spread a rumour',area('text','What people are saying')+select('site','Where it starts',names(sites))+num('hours','Hours per stop',12,1,10000),
      v=>{if(!v.text||!v.site)throw Error('Describe the rumour and choose a location.');return write('rumours',{text:v.text,heard:[v.site],hours:+v.hours,last:now});}),
    shop:k=>{
      const a=find(shops,k),r=find(d.shops,k);
      form(a.name, '<div class="row wrap">'+input('start','Open',timeText(r?.start??480),'type="time" required')+input('end','Close',timeText(r?.end??1080),'type="time" required')+'</div>'+
        text('Identical times mean 24 hours. An open unlinked shop is available to every assigned player.')+
        num('every','Days between deliveries',r?.every??1,1,365)+num('base','Base price (%)',r?.base??a.markup,0,500)+
        select('group','Local authority',opt('','None')+names(realms,r?.group))+select('supply','Supply',options(conditions,r?.supply||'Stable'))+
        select('wealth','Local wealth',options(prosperity,r?.wealth||'Modest')),
        v=>write('shops',{...v,id:k,start:minutes(v.start),end:minutes(v.end),every:+v.every,base:+v.base,last:r?.last??now}));
    },
    overlay:()=>{ui.mapId=s.map;ui.cam.political=true;ui.cam.journey=null;ui.cam.travel=null;go('atlas');},
    realm:key=>{actions.overlay();host.showKingdom(key,s.map);},
    zone:()=>form('Political influence',select('site','Location',names(sites.filter(e=>(e.mapId||'main')===s.map)))+
      select('group','Faction or kingdom',names(realms))+num('strength','Influence (%)',50,1,100)+check('contested','Disputed territory',false),
      v=>{
        if(!v.site||!v.group)throw Error('Choose a location and a faction or kingdom.');
        const old=d.influence.find(r=>r.site===v.site&&r.group===v.group);
        return write('influence',{...v,id:old?.id,strength:+v.strength,contested:!!v.contested});
      }),
    law:()=>form('New local law',input('name','Offence','','required maxlength="250"')+select('group','Authority',names(realms))+
      num('fine','Fine in gold',10,1,9999999)+num('hours','Custody in hours',24,1,87600)+num('penalty','Standing penalty',5,0,100),
      v=>{if(!v.group)throw Error('Create a faction or kingdom first.');return write('laws',{...v,fine:+v.fine,hours:+v.hours,penalty:+v.penalty});}),
    accuse:k=>form('Report an offence',input('subject','Accused','Party','required maxlength="280"')+
      input('witness','Witnesses','','required maxlength="600"')+text('This creates a warrant and applies the standing penalty.'),
      v=>commit(c=>trial(c,k,v.subject,v.witness),'Warrant issued'),'Issue warrant'),
    sentence:k=>form('Resolve case',select('status','Outcome',opt('Jailed','Serve sentence')+opt('Paid','Pay fine from party treasury')+opt('Pardoned','Pardon')),
      v=>commit(c=>sentence(c,k,v.status),'Case updated'),'Confirm'),
    season:()=>form('Seasonal terrain',select('bid','Local map',names(plans))+check('freeze','Freeze open water in winter',true),
      v=>{if(!v.bid)throw Error('Choose a saved map.');return write('landscape',{id:v.bid,bid:v.bid,freeze:!!v.freeze});}),
  };
  page.addEventListener('click',e=>{
    const button=e.target.closest('[data-sim]');
    if(button)Promise.resolve().then(()=>actions[button.dataset.sim](button.dataset.id)).catch(report);
  });
  page.addEventListener('change',e=>{
    if(e.target.name==='minutes')s.minutes=Number(e.target.value);
    else if(e.target.name==='atlas')s.map=e.target.value;
    else return;
    try{paint();}catch(err){s.minutes=0;report(err);paint();}
  });
  paint();
}
