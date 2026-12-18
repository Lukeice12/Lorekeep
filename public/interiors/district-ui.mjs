// Loaded on the first DM district command. The gallery and catalogue never
// run on a player screen, and opening a preview doesn't create campaign rows.
import { $, h, btn, icon, id, input, check, opt, clamp } from '../shared.mjs';
import { preview } from './gallery.mjs';
import { isAddress } from './large-towns.mjs';
import { hit, makePlan, shape } from './model.mjs';
import { propURI } from './render.mjs';
import { floorRules } from './explore.mjs';
import { chooseTravellers } from './workshop-ui.mjs';
import { districtTypes } from './district-plans.mjs';
import { makeExpansion } from './steam-dress-expansion.mjs';
import { bearings, directions, corners, coord, districtsOf, neighbour, attachDistricts, detachDistrict, travelDistrict } from './districts.mjs';

const kind=k=>districtTypes.find(t=>t.key===k);
const title=p=>kind(coord(p).kind)?.name || (coord(p).kind==='centre'?'Town centre':'Custom district');
const houses=p=>p.floors[0].objects.filter(isAddress);
const districtButton=(act,glyph,label='',value='',cls='',tip='')=>
  btn(act,glyph,label,value,cls,tip).replace('data-do=','data-quarter=');
const illustration=t=>`<img draggable="false" alt="" src="${propURI(t.asset)}">`;
const tag=(glyph,text)=>`<span class="dq-tag">${icon(glyph,14)}${h(text)}</span>`;
const compass=`<svg class="dq-compass" viewBox="-35 -45 70 80" aria-hidden="true">
  <g fill="none" stroke="currentColor"><circle r="24"/><circle r="20" stroke-dasharray="1 3"/></g>
  <path fill="currentColor" d="M0-29 5-5 29 0 5 5 0 29-5 5-29 0-5-5Z"/>
  <path fill="#302b20" d="M0-24 0 0 4-4Z M24 0 0 0 4 4Z M0 24 0 0-4 4Z M-24 0 0 0-4-4Z"/>
  <text fill="currentColor" text-anchor="middle" y="-32" font-size="12" font-family="Georgia">N</text></svg>`;
const presetTypes=[
  // North, east, south, west, then NW, NE, SW and SE.
  ['Trade hub','market','commercial','artisans','residential','gardens','noble','docks','entertainment'],
  ['Royal city','noble','gardens','temple','military','residential','arcane','artisans','market'],
  ['Port town','residential','entertainment','docks','market','temple','commercial','artisans','slums'],
  ['City of secrets','arcane','noble','slums','entertainment','temple','gardens','market','military'],
];

// All buttons belong to their current dialog, including when a second
// dialog replaces its contents. No persistent document handlers.
function listen(host,actions) {
  const form=$('#form');
  form.addEventListener('click',e=>{
    const button=e.target.closest('button[data-quarter]');
    if(!button||button.disabled||!form.contains(button))return;
    const run=actions[button.dataset.quarter];
    if(run)Promise.resolve().then(()=>run(button.dataset.id,button)).catch(host.report);
  });
  return form;
}
function uniqueName(taken,base) {
  let name=base,n=2;
  while(taken.has(name.toLowerCase()))name=base+' '+n++;
  taken.add(name.toLowerCase());
  return name;
}
const names=c=>new Set(c.interiors.map(p=>p.name.toLowerCase()));
const travelParty=(c,street)=>street.objects.some(o=>o.kind==='token'&&c.entries.some(e=>e.id===o.entryId&&e.type==='character'))
  ? chooseTravellers(street,c.entries) : null;
const privacy=level=>({open:'Entire floor',individual:'Personal sight',manual:'Manual fog',party:'Party sight'})[floorRules(level).mode];

export function openDistricts(host,plan,level,dir) {
  const c=host.campaign();
  const back=()=>overview(host,plan,level);
  if(!dir)return back();
  const target=neighbour(c,plan,dir);
  if(!target)return design(host,plan,level,dir,back);
  const street=plan.floors[0], party=level===street?travelParty(c,street):null;
  if(!party)return host.open(target.id);
  host.dialog('Travel '+dir+' to '+target.name+'?',
    `<div class="dq-trip">${icon(bearings[dir].icon,21)}<div><b>${h(plan.name)} → ${h(target.name)}</b>
    <small>Arrive on the ${bearings[dir].back} side · ${privacy(target.floors[0])}</small></div></div>
    <section class="dq-party">${party.html}</section>
    <small>The selected characters leave these streets. This replaces any earlier placements on the destination street. The shared scene stays where it is.</small>`+
    (host.share?check('shareFloor','Review sharing the destination after moving',false):'')+
    districtButton('scout','Eye','Open map without moving anyone'),
    async values=>{
      await host.commit(draft=>travelDistrict(draft,plan.id,dir,target.id,party.selected(values)),
        'Arrived in '+target.name,()=>host.open(target.id));
      if(values.shareFloor)await host.share();
    },'Move party',{cls:'district-dialog'});
  listen(host,{scout:()=>host.open(target.id)});
}

function overview(host,plan,level) {
  const c=host.campaign(), maps=districtsOf(c,plan);
  const {x,y}=coord(plan), used=maps.map(coord);
  const root=maps.find(m=>coord(m).x===0&&coord(m).y===0);
  const active=maps.findIndex(m=>m.id===plan.id);
  const open=directions.filter(d=>!neighbour(c,plan,d));
  const space=open.length||Object.keys(corners).some(d=>!neighbour(c,plan,d));
  const index=maps.map((p,i)=>({p,i,roofs:houses(p)}));
  const count=index.reduce((s,r)=>s+r.roofs.length,0);
  const back=()=>overview(host,plan,level);
  host.dialog('Town districts',
    `<div class="dq-atlas">
      <section class="dq-chart">
        <div class="dq-heading"><div><h3>${h(root?.name||plan.name)}</h3>
        <small>${maps.length} ${maps.length===1?'district':'districts'} · ${count} buildings</small></div>
        ${space?districtButton('grow','MapPlus','Grow town','','gold'):tag('Check','All neighbours linked')}</div>
        <div class="dq-map"><div class="dq-scroll" tabindex="0" aria-label="District map. Drag to pan."><div class="dq-paper"></div></div>
          ${compass}<div class="dq-zoom">${districtButton('zoom','Minus','','out','','Zoom out')}${districtButton('centre','LocateFixed','','','','Centre on current district')}${districtButton('zoom','Plus','','in','','Zoom in')}</div>
        </div>
        <div class="dq-key">${tag('MapPin','Current district')}${tag('Plus','Expand here')}${tag('Lock','DM only')}</div>
      </section>
      <section class="dq-rail">
        <div><small class="caps">Town directory</small><label class="dq-search">${icon('Search',16)}<input type="search" placeholder="District or building…" aria-label="Find a district or building"></label></div>
        <div class="dq-list"></div>
        <div class="dq-options">${districtButton('settings','Settings2','Map settings')}
          ${plan.district?districtButton('detach','Link','Detach','','','Make the current map independent'):''}</div>
      </section>
    </div><div class="dq-help">${icon('Signpost',16)} ${space?'Select a district to open its streets privately.':'Open an outer district to expand further.'} Use Shift + arrow keys on the street map to travel.</div>`,
    null,'',{cls:'district-dialog dq-overview'});
  const form=listen(host,{
    open:i=>host.open(maps[+i].id),
    visit:(fid,b)=>host.open(b.dataset.map,fid),
    expand:d=>design(host,plan,level,d,back),
    grow:()=>grow(host,plan,open,back),
    centre:()=>center(),
    zoom:value=>{zoom=clamp(zoom+(value==='in'?.2:-.2),.55,1.8);resize();},
    settings:()=>{host.dismiss();document.querySelector('header [data-w="settings"]').click();},
    detach:()=>host.confirm('Detach '+plan.name+'?',
      'The map, its floors, player tokens and atlas location will stay saved. Its district connections will be removed. You can reconnect this map from any empty direction.',
      ()=>host.commit(draft=>detachDistrict(draft,plan.id),'Map detached',()=>host.open(plan.id,level.id)),'Detach map'),
  });
  const panel=$('.dq-scroll',form), paper=$('.dq-paper',form), field=$('.dq-search input',form);
  const minX=Math.min(x-1,...used.map(p=>p.x)), maxX=Math.max(x+1,...used.map(p=>p.x));
  const minY=Math.min(y-1,...used.map(p=>p.y)), maxY=Math.max(y+1,...used.map(p=>p.y));
  const position=(col,row)=>'--col:'+(col-minX)+';--row:'+(row-minY);
  const occupied=new Set(used.map(d=>d.x+'/'+d.y));
  const paths=used.map(p=>['east','south'].map(dir=>{
    const {dx,dy}=bearings[dir];
    return occupied.has((p.x+dx)+'/'+(p.y+dy))?`<i class="dq-road ${dir}" style="${position(p.x,p.y)}"></i>`:'';
  }).join('')).join('');
  paper.innerHTML=paths+index.map(({p,i,roofs})=>{
    const {x,y}=coord(p);
    return `<button type="button" class="dq-tile" style="${position(x,y)}" data-quarter="open" data-id="${i}" aria-current="${i===active}" title="${h(p.name)} · ${roofs.length} buildings">
      <canvas width="360" height="270" aria-hidden="true"></canvas>
      <span>${i===active?icon('MapPin',15):''} <b>${h(p.name)}</b></span></button>`;
  }).join('')+open.map(dir=>{
    const {dx,dy,name}=bearings[dir];
    return `<button type="button" class="dq-tile dq-vacant" style="${position(x+dx,y+dy)}" data-quarter="expand" data-id="${dir}" aria-label="Expand ${dir}">
      ${icon('Plus',20)}<b>${name}</b></button>`;
  }).join('');
  let zoom=1,w=0,height=0;
  function center(){
    panel.scrollLeft=(x-minX+.5)*w+16-panel.clientWidth/2;
    panel.scrollTop=(y-minY+.5)*height+16-panel.clientHeight/2;
  }
  function resize(){
    w=Math.round(Math.max(100,Math.min(218,(panel.clientWidth-32)/3,(panel.clientHeight-32)/2.25))*zoom);
    height=Math.round(w*.75);
    paper.style.cssText='--cw:'+w+'px;--ch:'+height+'px;width:'+((maxX-minX+1)*w+32)+'px;height:'+((maxY-minY+1)*height+32)+'px';
    center();
  }
  resize();
  const sizes=new ResizeObserver(resize);sizes.observe(panel);
  const visible=new IntersectionObserver(rows=>{
    for(const {target:canvas,isIntersecting} of rows) {
      if(!canvas.isConnected)continue;
      if(!isIntersecting){canvas.preview=null;canvas.width=0;continue;}
      canvas.width=360;
      preview(canvas,{plan:maps[+canvas.parentNode.dataset.id],entries:c.entries});
    }
  },{root:panel,rootMargin:'60px'});
  for(const canvas of paper.querySelectorAll('canvas'))visible.observe(canvas);
  const cleanup=new MutationObserver(()=>{
    if(form.isConnected)return;
    cleanup.disconnect();visible.disconnect();sizes.disconnect();
  });
  cleanup.observe(form.parentNode,{childList:true});
  // Mouse drag also works over tiles. Keep touchscreen panning native.
  let start,dragged=false;
  panel.onpointerdown=e=>{
    dragged=false;
    if(e.pointerType==='mouse'&&e.button===0)
      start={x:e.clientX,y:e.clientY,left:panel.scrollLeft,top:panel.scrollTop};
  };
  panel.onpointermove=e=>{
    if(!start||!e.buttons)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!dragged&&Math.hypot(dx,dy)<5)return;
    if(!dragged)panel.setPointerCapture(e.pointerId);
    dragged=true;panel.scrollLeft=start.left-dx;panel.scrollTop=start.top-dy;
  };
  panel.onpointerup=panel.onpointercancel=()=>{start=null;};
  panel.onclick=e=>{if(dragged&&e.detail)e.stopPropagation();};
  function directory() {
    const terms=field.value.trim().toLowerCase().split(/\s+/);
    const match=s=>terms.every(t=>s.toLowerCase().includes(t));
    const list=[];
    for(const {p,i,roofs} of index) {
      const area=p.name+' '+title(p);
      if(match(area))list.push(`<button type="button" data-quarter="open" data-id="${i}" aria-current="${i===active}">
        ${icon(i===active?'MapPin':'Map',17)}<span><b>${h(p.name)}</b><small>${h(title(p))} · ${roofs.length} buildings</small></span>${icon('ChevronRight',15)}</button>`);
      if(!terms[0])continue;
      for(const o of roofs)if(match([o.name,o.note,area].join(' ')))
        list.push(`<button type="button" data-quarter="visit" data-map="${h(p.id)}" data-id="${h(o.toFloor)}">
        ${icon('House',17)}<span><b>${h(o.name||'Building')}</b><small>${h(p.name)}</small></span>${icon('ChevronRight',15)}</button>`);
    }
    const box=$('.dq-list',form);
    box.innerHTML=list.join('')||'<small>No districts or buildings match.</small>';box.scrollTop=0;
  }
  directory();
  field.oninput=directory;
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('.dq-list button',form)?.click();}};
}

function design(host,plan,level,dir,back) {
  const c=host.campaign(), edge=bearings[dir], saved=c.interiors.filter(p=>p.id!==plan.id&&!p.district);
  const preferred={north:'market',east:'commercial',south:'docks',west:'residential'}[dir];
  const party=level===plan.floors[0]?travelParty(c,level):null;
  let source='new', chosen=kind(preferred)||districtTypes[0], draft, last, night=!!c.night;
  host.dialog('Expand '+dir+' of '+plan.name,
    `<div class="dq-design">
      <section class="dq-types">
        <div class="dq-tabs">${districtButton('source','Building2','District','new')}${districtButton('source','Link','Saved map','saved')}${districtButton('source','Pencil','Blank','blank')}</div>
        <div class="dq-catalog">${districtTypes.map(t=>`<button type="button" data-quarter="type" data-id="${t.key}">
          ${illustration(t)}<span><b>${h(t.name)}</b><small>${t.buildings} buildings</small></span></button>`).join('')}</div>
        <div class="dq-custom"></div>
        <div class="dq-footnote">${icon('Lock',15)}<small>${h(plan.name)} stays in place. Your players stay on their shared scene.</small></div>
      </section>
      <section class="dq-proof">
        <div class="dq-heading"><div><small class="caps">${edge.name} district</small><h3></h3></div>
          <div class="row">${districtButton('shuffle','Dices','New layout')}${districtButton('night','Moon','','','','Preview day or night')}</div>
        </div>
        <div class="dq-visual"><canvas width="920" height="690" aria-label="District preview"></canvas></div>
        <div class="dq-floors">${districtButton('street','ArrowLeft','Street')}<select aria-label="Preview district floor"></select></div>
        <div class="dq-specs"></div><p class="dq-description"></p>
        ${input('name','District name','','maxlength="180" required')}
        ${party?`<details class="dq-carry"><summary>Bring characters with you</summary>
          ${check('bring','Move selected characters when opening',false)}<div class="dq-party">${party.html}</div>
          <small>This replaces their previous positions on the destination street.</small></details>`:''}
      </section>
    </div>`,
    async values=>{
      if(!draft)throw Error('Choose a map first.');
      const item=source==='saved'?{dir,existingId:draft.id}:{dir,plan:{...draft,name:values.name},kind:source==='blank'?'custom':chosen.key};
      await host.commit(current=>{
        attachDistricts(current,plan.id,[item]);
        if(party&&values.bring)travelDistrict(current,plan.id,dir,draft.id,party.selected(values));
      },'Connected '+(values.name||draft.name)+' · '+edge.name,()=>host.open(draft.id));
    },'Add district',{cls:'district-dialog dq-builder'});
  const form=listen(host,{
    back,
    source:value=>{source=value;populate();},
    type:key=>{chosen=kind(key);build();},
    night:()=>{night=!night;draw();},
    shuffle:()=>build(),
    street:()=>{floor.value='0';draw();},
    existing:key=>{draft=saved.find(m=>m.id===key);show();},
  });
  $('.modal-foot',form).insertAdjacentHTML('afterbegin',districtButton('back','Compass','Town map','','subtle'));
  const $q=s=>$(s,form), custom=$q('.dq-custom'), floor=$q('.dq-floors select'), canvas=$q('canvas');
  const name=$q('[name=name]'), submit=$q('[type=submit]');
  function populate(){
    for(const node of form.querySelectorAll('[data-quarter=source]'))node.setAttribute('aria-pressed',node.dataset.id===source);
    $q('.dq-catalog').hidden=source!=='new';
    custom.hidden=source==='new';
    $q('[data-quarter=shuffle]').hidden=source!=='new';
    custom.innerHTML='';
    if(source==='saved'){
      custom.innerHTML=`<small>Link an independent map using its first floor. Its name, atlas location, sight rules and buildings stay as saved.</small>
        <div class="dq-list">${saved.map(m=>`<button type="button" data-quarter="existing" data-id="${h(m.id)}">
          ${icon('Map',17)}<span><b>${h(m.name)}</b><small>${m.floors.length} floors · ${m.width} × ${m.height}</small></span></button>`).join('')||
          '<p>No independent maps available. Create a district or use a blank canvas.</p>'}</div>`;
    } else if(source==='blank') {
      custom.innerHTML=`<h3>Build your own streets</h3><p>Start with a clear 128 × 96 map. Add roads, place roofs and attach your own furnished interiors.</p>
        <label class="field"><span>Ground material</span><select name="ground">${Object.entries({
          grass:'Grass',cobble:'Cobblestone',flagstone:'Flagstone',boardwalk:'Boardwalk',pine:'Forest floor',sandstone:'Sandstone',snow:'Snow',shale:'Slate'
        }).map(([k,name])=>opt(k,name)).join('')}</select></label>`;
      $('select',custom).onchange=build;
    }
    build();
  }
  function build(){
    if(source==='new')draft=makeExpansion(c,plan,chosen.key,{seed:id()});
    else if(source==='saved')draft=saved[0];
    else {
      draft=makePlan('blank',edge.name+' Ward',128,96,'',false).plan;
      draft.floors[0].name='District streets';
      draft.floors[0].objects.push(shape('floor',64,48,128,96,0,{layer:'ground',style:$('select',custom).value,locked:true,name:'Map background'}));
    }
    show();
  }
  function show(){
    const existing=source==='saved';
    submit.disabled=!draft;
    submit.textContent=existing?'Connect map':'Add district';
    $q('.dq-proof').hidden=!draft;
    name.disabled=existing;
    name.closest('label').hidden=existing;
    if(!draft)return;
    for(const node of form.querySelectorAll('[data-quarter=type]'))node.setAttribute('aria-pressed',node.dataset.id===chosen.key);
    for(const node of custom.querySelectorAll('[data-quarter=existing]'))node.setAttribute('aria-current',node.dataset.id===draft.id);
    if(!existing&&(!name.value||name.value===last))name.value=last=uniqueName(names(c),draft.name);
    $q('.dq-heading h3').textContent=existing?draft.name:source==='blank'?'Blank streets':chosen.name;
    const buildings=houses(draft).length;
    $q('.dq-description').textContent=source==='new'?chosen.description:existing?'This map keeps its current visibility settings.':'You can change the size later in Map settings.';
    const rule=floorRules(plan.floors[0]).mode==='open'?'Party sight':privacy(plan.floors[0]);
    $q('.dq-specs').innerHTML=tag('Grid3X3',draft.width+' × '+draft.height)+tag('House',buildings+' buildings')+
      tag('Layers3',draft.floors.length+' floors')+tag('Eye',existing?privacy(draft.floors[0]):rule);
    floor.innerHTML=draft.floors.map((f,i)=>opt(String(i),f.name,'0')).join('');
    floor.parentElement.hidden=draft.floors.length<2;
    draw();
  }
  function draw(){
    const index=+floor.value, street=draft.floors[0], addresses=houses(draft);
    const cam=preview(canvas,{plan:draft,entries:source==='saved'?c.entries:[]},index,false,night);
    const light=$q('[data-quarter=night]');
    light.setAttribute('aria-pressed',night);
    light.innerHTML=icon(night?'Sun':'Moon');
    $q('[data-quarter=street]').disabled=index===0;
    $q('[data-quarter=street]').textContent=index===0&&addresses.length?'Click a roof':'Back to street';
    canvas.classList.toggle('streets',!index&&addresses.length>0);
    canvas.onclick=e=>{
      if(index||!addresses.length)return;
      const rect=canvas.getBoundingClientRect();
      const roof=hit(addresses,{
        x:cam.cx+((e.clientX-rect.left)/rect.width-.5)*canvas.width/(2*cam.px),
        y:cam.cy+((e.clientY-rect.top)/rect.height-.5)*canvas.height/(2*cam.px),
      });
      const n=roof&&draft.floors.findIndex(f=>f.id===roof.toFloor);
      if(n>0){floor.value=String(n);draw();}
    };
  }
  floor.onchange=draw;
  populate();
}

function grow(host,plan,open,back) {
  const c=host.campaign(), seed=id();
  const slots=[...directions,...Object.keys(corners)];
  const grid=['northwest','north','northeast','west','centre','east','southwest','south','southeast'];
  const fixed=new Map(slots.map(d=>[d,neighbour(c,plan,d)]));
  fixed.set('centre',plan);
  const allowCorners=Object.keys(corners).some(d=>!fixed.get(d));
  let full=!open.length, presetIndex='0';
  const choices=new Map();
  const connected=d=>!!(fixed.get(d)||choices.get(d));
  const available=d=>!corners[d]||corners[d].some(connected);
  const selected=()=>slots.filter(d=>!fixed.get(d)&&choices.get(d)&&(!corners[d]||full)&&available(d));

  host.dialog('Grow '+plan.name,
    `<div class="dq-plans">${presetTypes.map(([label],i)=>districtButton('pattern','',label,String(i))).join('')}</div>
    <div class="dq-size">${open.length&&allowCorners?
      districtButton('extent','Plus','Four streets','streets')+districtButton('extent','Grid3X3','Full city · 3 × 3','city'):
      tag('Grid3X3',full?'Full city · 3 × 3':'Four streets')}
      <div class="dq-total" aria-live="polite"></div></div>
    <div class="dq-quartet"></div>
    <small>Each new district starts with fog and furnished interiors. Existing streets, buildings and characters stay in place.</small>`,
    async ()=>{
      const taken=names(c);
      const additions=selected().map(dir=>{
        const type=kind(choices.get(dir));
        return {dir,kind:type.key,plan:makeExpansion(c,plan,type.key,{name:uniqueName(taken,type.title),seed:seed+dir})};
      });
      await host.commit(draft=>attachDistricts(draft,plan.id,additions),'Town expanded',()=>host.open(plan.id));
    },'Add districts',{cls:'district-dialog dq-grow'});
  const form=listen(host,{back,pattern:applyPreset,extent:value=>{full=value==='city';render();}});
  $('.modal-foot',form).insertAdjacentHTML('afterbegin',districtButton('back','Compass','Town map','','subtle'));
  const box=$('.dq-quartet',form);

  function update(){
    for(const b of form.querySelectorAll('[data-quarter=pattern]'))b.setAttribute('aria-pressed',b.dataset.id===presetIndex);
    for(const row of box.children) {
      const dir=row.dataset.side, field=$('select',row), enabled=available(dir);
      const chosen=field&&kind(choices.get(dir));
      const key=field?(enabled?field.value:''):dir;
      if(field)field.disabled=!enabled;
      $('small',row).textContent=!field?(dir==='centre'?'Current district':'Already connected'):
        !enabled?'Choose '+corners[dir].join(' or '):chosen?chosen.buildings+' buildings':'No change';
      if(row.dataset.preview===key)continue;
      row.dataset.preview=key;
      const canvas=$('canvas',row);
      const sample=field?(key?makeExpansion(c,plan,key,{seed:seed+dir,overviewOnly:true}):null):fixed.get(dir);
      if(sample)preview(canvas,{plan:sample,entries:field?[]:c.entries});
      else {canvas.preview=null;canvas.width=canvas.width;}
      row.classList.toggle('free',!sample);
    }
    const selection=selected(), n=selection.length;
    $('.dq-total',form).innerHTML=tag('MapPlus',n+' new district'+(n===1?'':'s'))+
      tag('House',selection.reduce((s,d)=>s+kind(choices.get(d)).buildings,0)+' new buildings');
    $('[type=submit]',form).disabled=!n;
  }
  function render(){
    for(const b of form.querySelectorAll('[data-quarter=extent]'))b.setAttribute('aria-pressed',b.dataset.id===(full?'city':'streets'));
    box.classList.toggle('full',full);
    box.innerHTML=(full?grid:directions).map(dir=>{
      const name=dir[0].toUpperCase()+dir.slice(1), map=fixed.get(dir);
      const arrow=bearings[dir]?.icon||(dir==='centre'?'MapPin':'ArrowUp');
      return `<section class="dq-growth" data-side="${dir}"><h3>${icon(arrow,18)} ${name}</h3>
        <canvas width="${full?288:480}" height="${full?216:360}" aria-hidden="true"></canvas>
        ${map?`<b title="${h(map.name)}">${h(map.name)}</b>`:
        `<select aria-label="${name} district">${opt('','Leave open')+districtTypes.map(t=>opt(t.key,t.name,choices.get(dir))).join('')}</select>`}
        <small></small></section>`;
    }).join('');
    for(const field of box.querySelectorAll('select'))field.onchange=()=>{
      presetIndex=null;
      choices.set(field.closest('[data-side]').dataset.side,field.value);
      update();
    };
    update();
  }
  function applyPreset(k){
    presetIndex=k;
    slots.forEach((dir,i)=>choices.set(dir,presetTypes[k][i+1]));
    render();
  }
  applyPreset('0');
}

