import {h, $, btn, input, check, field, select, opt, area} from './shared.mjs';
import {mechanisms,triggers,effects,dangers,roomAt,saveMechanism,interact,alertLevel,setAlert} from './mechanisms.mjs';
import {soundscapes} from './ambience-state.mjs';
import {timeText,dateText} from './almanac.mjs';

const options=(map,selected)=>Object.entries(map).map(([v,name])=>opt(v,name,selected)).join('');
const number=(k,title,val,lo,hi)=>input(k,title,val,'type="number" step="1" required min="'+lo+'" max="'+hi+'"');
const pending=rows=>rows.filter(r=>r.status==='pending').length;
export function mechanismButton(c,plan,floor,source) {
  if(!plan||!floor||!c.interiors?.some(p=>p.id===plan.id)) return '';
  const count=pending(mechanisms(c,{bid:plan.id,fid:floor.id}).filter(r=>!source||r.source===source.id));
  return btn('mechanisms','Zap', (source?'Interaction':'Triggers')+(count?' · '+count:''),source?.id||'',count?'gold':'','Private dungeon controls');
}
export function moveRoutes(c,bid,dx,dy) {
  for(const r of mechanisms(c)) if(r.bid===bid)
    for(const p of [...(r.route||[]),...(r.homes||[]),...(r.home?[r.home]:[])]) {p.x+=dx;p.y+=dy;}
}
export function mechanismActions({campaign,ui,dialog,commit,confirmAction,notify,jump,go}) {
  const location=()=>({bid:ui.builder.bid,fid:ui.builder.fid});
  const lookup=(key)=>campaign().mechanisms?.find(r=>r.id===key);
  const objectName=o=> (o.name||campaign().entries.find(e=>e.id===o.entryId)?.name||o.asset||o.kind)+' · '+(+o.x.toFixed(1))+', '+(+o.y.toFixed(1));
  function directory(source='') {
    const c=campaign(), where=location(), {floor,source:chosen}=roomAt(c,{...where,source});
    if(!floor) return notify('Save a floor before adding a trigger.');
    const rules=mechanisms(c,where).filter(r=>!source||r.source===source).sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending'));
    const log=c.mechanismLog?.filter(m=>m.bid===where.bid&&m.fid===where.fid).slice(0,10)||[];
    dialog(chosen?objectName(chosen):floor.name+' · Triggers',
      '<div class="row wrap">'+btn('mechanismAdd','Plus','Add trigger',source,'gold')+btn('alertLevel','Bell','Alert '+alertLevel(c,where)+' / 5')+
      (source?btn('mechanisms','List','All triggers'):'')+'</div>'+
      (rules.length?rules.map(r=>`<section class="panel"><div class="row wrap"><div class="grow"><small class="caps">${h(r.status)} · ${r.automatic?'Automatic':'DM review'}</small>
      <h3>${h(r.name)}</h3><span>${h(triggers[r.when])} → ${h(effects[r.effect])}</span></div>
      ${btn('mechanismRun','Play',r.status==='pending'?'Review':'Run',r.id,r.status==='pending'?'gold':'')}${btn('mechanismEdit','Pencil','',r.id,'subtle','Edit trigger')}${btn('mechanismLocate','MapPin','',r.id,'subtle','Find on map')}</div>
      ${r.reason?'<p>'+h(r.reason)+'</p>':''}</section>`).join(''):
      '<p class="muted">Pick an object, room or patch of floor. Link a trigger to a door, creature, quest, treasure or private cue. The DM can review the result before it happens.</p>')+
      (log.length?'<h3>Recent activity</h3>'+log.map(m=>'<div class="line"><small>'+h(dateText(m.at))+' · '+timeText(m.at)+'</small><p class="prose">'+h(m.text)+'</p></div>').join(''):''));
  }
  function edit(sourceId,old) {
    const where=old||location(), {floor}=roomAt(campaign(),where);
    if (!floor?.objects.length) throw Error('Place a room, object or token first.');
    const source=floor.objects.find(o=>o.id===sourceId)||floor.objects[0];
    const label=source.kind==='door'?'door':source.kind==='room'?'enter':'use';
    const list=key=>floor.objects.map(o=>opt(o.id,objectName(o),key)).join('');
    const cond=(k,markup)=>'<div class="stack" data-show-rule="'+k+'">'+markup+'</div>';
    const when=old?.when||label;
    const c=campaign();
    dialog(old?'Edit trigger':'Add a trigger',
      input('name','Name',old?.name||'','required autofocus maxlength="140" placeholder="The gate to the sunken vault"')+
      select('source','Watched room, creature or object',list(source.id))+
      select('when','Trigger',options(triggers,when))+
      cond('near',number('radius','Distance in squares',old?.radius??3,0,80))+
      cond('lock puzzle',input('answer','Key name or sequence of symbols',old?.answer,'maxlength="500" placeholder="Brass key or Moon, Star, Sun"'))+
      cond('lock',check('consume','Consume the key on use',old?.consume))+
      cond('patrol',area('route','Patrol waypoints, x,y on each line',old?.route?.map(p=>p.x+','+p.y).join('\n')||source.x+','+source.y,'2.5,4.5\n7.5,4.5',4))+
      cond('patrol fuel reset',number('interval','Minutes between steps, per fuel unit or away before respawn',old?.interval||10,1,525600)+
        '<small>Patrols also advance on new combat rounds. Higher alarm levels shorten patrol intervals. Repopulation uses the NPC positions at the time you save this rule.</small>')+
      '<div data-response>'+select('effect','Effect',options(Object.fromEntries(Object.entries(effects).filter(([v])=>!['patrol','reset','fuel'].includes(v))),old?.effect||'note'))+'</div>'+
      cond('open toggle lockDoor show lit dark collapse loot',select('objectTarget','Affected object',opt('','Same as source',old?.target)+list(old?.target))+
        '<small>Reveal makes a token’s public identity available to players. Link searchable furniture to loot in Treasury first.</small>')+
      cond('quest',select('questTarget','Quest',c.entries.filter(e=>e.type==='quest').map(e=>opt(e.id,e.name,old?.target)).join('')))+
      cond('sound',select('sound','Soundscape',options(soundscapes,old?.sound||'cavern')))+
      cond('harm',select('hazard','Hazard',dangers.map(d=>opt(d,d,old?.hazard)).join('')))+
      cond('alert',number('threshold','Trigger at alert level',old?.threshold||1,1,5))+
      cond('harm alarm quiet fuel',number('amount','HP, alarm levels or fuel units',old?.amount||1,1,9999))+
      '<div class="row wrap">'+number('dc','Search DC',old?.dc??12,0,99)+number('disarm','Disarm DC',old?.disarm??14,0,99)+'</div>'+
      area('note','Private narration or clue',old?.note,'Only the DM can see this text.')+
      check('repeat','Rearm after use',old?.repeat)+check('automatic','Apply automatically on a matching map or time change',old?.automatic)+
      '<small>Manual uses resolve immediately. Editing resets the trigger. An automated action that cannot resolve waits for the DM.</small>'+
      (old?btn('mechanismDelete','Trash2','Remove trigger',old.id,'subtle danger'):''),
      v=>commit(c=>saveMechanism(c,{...v,bid:where.bid,fid:where.fid,id:old?.id,
        target:v.effect==='quest'?v.questTarget:v.objectTarget}), 'Trigger armed'), 'Arm trigger');
    const form=$('#form'), update=()=>{
      const when=form.elements.when.value, effect=form.elements.effect.value, fixed=['fuel','reset','patrol'].includes(when);
      form.querySelector('[data-response]').hidden=fixed;
      for(const div of form.querySelectorAll('[data-show-rule]')) {
        const show=div.dataset.showRule.split(' ');
        const active=show.includes(when) || (!fixed&&show.includes(effect==='lock'?'lockDoor':effect));
        div.hidden=!active;div.style.display=active?'':'none';
        for(const input of div.querySelectorAll('input,select,textarea')) input.disabled=!active;
      }
    };
    form.addEventListener('change',update);update();
  }
  function run(key) {
    const r=lookup(key);if(!r) throw Error('Trigger no longer exists.');
    const c=campaign(),{source,target}=roomAt(c,r);
    const commands={};
    if(r.status==='pending') Object.assign(commands,{approve:'Apply effect',skip:'Skip and rearm'});
    if(r.status==='armed') Object.assign(commands,{use:'Use now',detect:'Search or detect',disarm:'Disarm'});
    commands.reset=r.when==='fuel'?'Refuel':'Reset and arm';
    dialog(r.name,
      '<small class="caps">'+h(r.status)+(r.detected?' · Detected':'')+'</small><h3>'+h(triggers[r.when])+' → '+h(effects[r.effect])+'</h3>'+
      '<p class="muted">'+(source?h(objectName(source)):'Source removed')+(target?' → '+h(objectName(target)):'')+'</p>'+
      (r.reason?'<b>'+h(r.reason)+'</b>':'')+'<p class="prose">'+h(r.note)+'</p>'+
      (r.when==='fuel'?'<p>'+r.remaining+' / '+r.amount+' fuel remaining</p>':'')+
      (r.effect==='harm'?'<p>'+h(r.hazard)+' · '+r.amount+' HP</p>':'')+
      select('command','Decision',options(commands))+
      select('actorId','Character',opt('','Party',r.pendingFor)+c.entries.filter(e=>e.type==='character').map(e=>opt(e.id,e.name,r.pendingFor)).join(''))+
      (r.when==='puzzle'?input('answer','One symbol or full combination · '+r.progress+' matched',''):'')+
      input('total','Discord total · Search '+r.dc+' / Disarm '+r.disarm,'','type="number"')+
      '<div class="row wrap">'+btn('mechanisms','List','All triggers')+btn('mechanismEdit','Pencil','Edit',key)+'</div>',
      async v=>{await commit(c=>interact(c,key,v.command,v));directoryFor(r);},'Resolve');
  }
  function directoryFor(r) {
    if(r.bid===ui.builder.bid&&r.fid===ui.builder.fid) directory();
    else notify(campaign().mechanismLog?.[0]?.text||'Updated');
  }
  return {
    mechanisms:directory, mechanismRun:run,mechanismAdd:key=>edit(key),
    mechanismEdit:key=>edit(lookup(key).source,lookup(key)),
    mechanismDelete:key=>confirmAction('Remove trigger?',lookup(key).name,()=>commit(c=>interact(c,key,'remove'),'Trigger removed')),
    mechanismLocate:key=>{const r=lookup(key);jump(r.bid,r.fid,r.source);},
    alertLevel:()=>dialog('Dungeon alert',select('level','Floor alert',['Quiet','Suspicious','Watching','Searching','Hunting','Lockdown']
      .map((x,i)=>opt(String(i),i+' · '+x,String(alertLevel(campaign(),location())))).join(''))+
      '<p>High alert speeds patrols and may trigger prepared reinforcements.</p>',
      v=>commit(c=>setAlert(c,location(),+v.level),'Alarm changed')),
  };
}
