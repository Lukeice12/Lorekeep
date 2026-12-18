import {h,icon,opt,clamp} from '../shared.mjs';
import {bounds,catalog,ordered,shape,hit} from './model.mjs';
import {render} from './render.mjs';
import {cultures,living} from './decor-index.mjs';
import {arrangementGroups,arrangements,arrangementIndex,makeArrangement,resolveAsset} from './decor-arrangements.mjs';
import {roomPlans,roomIndex,roomTypes} from './decor-room-plans.mjs';
import {furnish,furnishingLevels,furnishingLights,replaceOptions} from './decor-auto.mjs';
import {textiles,finishes,conditions} from './decor-finish.mjs';
import {artCell} from './decor-library.mjs';

const button=(k,g,n='',className='',hint='')=>`<button type="button" class="${className}" data-ds="${k}" title="${h(hint||n)}" aria-label="${h(hint||n)}">${g?icon(g,16):''}${n?'<span>'+h(n)+'</span>':''}</button>`;
const list=(dict,current)=>Object.entries(dict).map(([v,n])=>opt(v,n,String(current??''))).join('');
const select=(key,label,choices,current)=>`<label>${label}<select name="${key}">${list(choices,current)}</select></label>`;
const example=(row,auto)=>{
  const raw=auto?row.back[0]:row.parts[0][0];
  const parts=raw.startsWith('#')?arrangementIndex.get(raw.slice(1))?.parts:!auto?row.parts:[[raw]];
  const options={culture:row.culture,wealth:row.wealth};
  const items=parts?.map(([k])=>catalog.get(resolveAsset(k,options))).filter(Boolean)||[];
  return items.find(r=>r.trade&&['work','display'].includes(r.role)||r.setting&&['castle','keep','tower','lift','hall','palace'].includes(r.role))||
    items.find(r=>r.layer==='prop')||items[0];
};
const inCamera=(o,box)=>{const a=bounds(o);return a[2]>=box[0]&&a[3]>=box[1]&&a[0]<=box[2]&&a[1]<=box[3]};
export function openDecorStudio({host,scene,v,signal,room,mode,apply,place,pickRoom,protectedIds=[]}){
  if(signal.aborted)return;
  const panel=document.createElement('dialog');
  panel.className='decor-window decor-studio';
  panel.setAttribute('aria-label','Furnishing studio');
  const $=s=>panel.querySelector(s);
  const titleOf=k=>mode==='room'?roomIndex.get(k)?.name:arrangementIndex.get(k)?.name;
  const preferred=room?.roomTemplate||'bedroom';
  const pinned=new Map();
  const state=v.furnishState??={
    room:{type:preferred,seed:1,category:'',search:'',density:'normal'},
    arrange:{type:'meal-feast',category:'',search:'',scale:1,group:true},
  };
  if(room?.roomTemplate&&roomIndex.has(room.roomTemplate)){
    state.room.type=room.roomTemplate;state.room.category=state.room.search='';
  }
  let auto=mode==='room',pick=state[mode],view,preview,working,frame,canvas,raf,observer,night=v.night,grid=true,zoom=1,hot=null,crossings=false,grab=null;
  let pan={x:0,y:0};
  const visibleRows=()=>auto?roomPlans:arrangements;
  const categories=()=>auto?roomTypes:arrangementGroups;
  const options=()=>auto?roomIndex.get(pick.type):arrangementIndex.get(pick.type);
  const nameOf=k=>auto?roomTypes[k.type]:arrangementGroups[k.group];
  const close=()=>{observer?.disconnect();cancelAnimationFrame(raf);raf=0;if(canvas)canvas.width=0;panel.remove();signal.removeEventListener('abort',cancel)};
  const cancel=()=>{if(panel.open)panel.close();close()};
  signal.addEventListener('abort',cancel,{once:true});
  panel.addEventListener('close',close,{once:true});
  panel.onkeydown=e=>e.stopPropagation();
  document.body.append(panel);
  const resetPan=()=>{zoom=1;pan={x:0,y:0}};
  function shell(){
    auto=mode==='room';pick=state[mode];pinned.clear();resetPan();observer?.disconnect();
    panel.innerHTML=`<header class="dc-head">
      <div class="dc-mark">${icon('Armchair',23)}</div><div><h2>Furnishing studio</h2><small>Map workshop</small></div>
      <div class="ds-tabs">${button('arrange','LayoutGrid','Arrangements',auto?'':'on')+button('room','WandSparkles','Auto furnish',auto?'on':'')}</div>
      ${button('close','X','','','Close furnishing studio')}</header>
      <div class="ds-body">
        <aside class="ds-menu">
          <label class="ds-query">${icon('Search',15)}<input name="search" aria-label="Search layouts" type="search" value="${h(pick.search)}" placeholder="${auto?'Find a room type…':'Find an arrangement…'}"></label>
          <select name="category" aria-label="Filter layout category">${opt('','All categories',pick.category)+list(categories(),pick.category)}</select>
          <div class="ds-number"></div><div class="ds-list"></div>
        </aside>
        <section class="ds-scene"><div class="ds-caption"><div><small></small><h3></h3></div>
          <div class="ds-play">${button('night',night?'Moon':'Sun','','','Preview day or night')+button('grid','Grid3X3','','on','Preview grid')+
          (auto?button('aisle','Route','','','Show reserved paths'):'')+button('fit','Scan','','','Fit preview')}</div></div>
          <div class="ds-viewport"><canvas aria-label="Layout preview"></canvas></div>
          <footer class="ds-legend"></footer>
        </section>
        <section class="ds-options"><div class="ds-options-body"></div><div class="ds-submit"></div></section>
      </div>`;
    canvas=$('.ds-viewport canvas');
    observer=new ResizeObserver(repaint);observer.observe(canvas.parentElement);
    const filter=$('[name=search]');
    filter.oninput=e=>{pick.search=e.target.value;refreshList(true)};
    refreshList(false);
  }
  function refreshList(reset){
    const search=pick.search.toLowerCase().trim().split(/\s+/);
    const matches=visibleRows().filter(r=>(!pick.category||pick.category===(auto?r.type:r.group))&&search.every(t=>
      [r.name,r.id.replaceAll('-',' '),nameOf(r),r.tags,r.trade,r.culture,r.flavor].join(' ').toLowerCase().includes(t)));
    if(matches.length&&!matches.some(r=>r.id===pick.type)){
      pick.type=matches[0].id;pinned.clear();
    }
    const rail=$('.ds-list');
    $('.ds-number').textContent=matches.length+(auto?' room plans':' arrangements');
    rail.innerHTML=matches.map(r=>{
      const art=example(r,auto);
      return `<button type="button" data-layout="${r.id}" aria-pressed="${pick.type===r.id}" class="${pick.type===r.id?'on':''}">
      <span class="ds-thumb">${art?artCell(art,true):''}</span><span>${h(r.name)}<small>${h(nameOf(r))}</small></span></button>`;
    }).join('')||'<p>No matching layouts.</p>'+button('clear','X','Clear filters');
    if(!reset)rail.querySelector('.on')?.scrollIntoView({block:'nearest'});else rail.scrollTop=0;
    filterPanel();
  }
  function filterPanel(){
    const defaults=options();
    const label=defaults?.culture?cultures[defaults.culture]:'Local';
    const ctrl=$('.ds-options-body');
    const original=defaults?.wealth?living[defaults.wealth]:'Comfortable';
    const autoFields=auto?select('density','Density',furnishingLevels,pick.density)+
      `<label>Occupants<input name="occupants" type="number" min="1" max="24" value="${pick.occupants||defaults?.capacity||2}" required></label>`:
      select('scale','Scale',{'0.5':'50%','0.75':'75%','1':'100%','1.25':'125%','1.5':'150%','2':'200%'},pick.scale)+
      select('group','When placed',{yes:'One group',no:'Loose pieces'},pick.group?'yes':'no');
    const appearance=select('culture','Culture',{'':'Default · '+label,...(defaults?.culture?{local:'Local furnishings'}:{}),...cultures},pick.culture)+
      select('wealth','Wealth',{'':'Default · '+original,...living},pick.wealth);
    ctrl.innerHTML=`<div class="dc-brow"><strong>Layout</strong>${auto?button('reroll','Dices','Reroll'):button('shuffle','Dices','Surprise me')}</div>
      <div class="ds-fields">${autoFields}</div>
      ${auto?select('replace','Existing objects',replaceOptions,pick.replace||'keep'):''}
      ${appearance}
      <div class="dc-brow"><strong>Appearance</strong>${button('reset',null,'Reset')}</div>
      ${select('light','Lighting',auto?furnishingLights:{auto:'As designed',night:'Only at night',out:'All lights off'},pick.light||'auto')}
      ${select('wear','Condition',{'':'Original',...conditions},pick.wear)}
      <div class="ds-fields">${select('finish','Material',{'':'Original',...finishes},pick.finish)+select('fabric','Textiles',{'':'Original',...textiles},pick.fabric)}</div>
      <small class="ds-hint">Styles affect matching furniture. Each piece stays editable.</small>
      <div class="ds-details"></div>`;
    resetPan();
    rebuild();
  }
  function refreshOptions(){
    const pane=$('.ds-details');
    const n=auto?working.placed.length:working.objects.length;
    const space=auto?room:working;
    const warning=auto?(working.skipped.length?'Some pieces did not fit. ':'')+
      (working.occupancy!==null&&working.occupancy<working.capacity?'Only '+working.occupancy+' sleeping places fit. ':'')+
      (working.movable.length?'This will replace '+working.movable.length+' unlocked pieces.':''):'';
    const canUse=auto?n>0:(working.w<=scene.plan.width&&working.h<=scene.plan.height||working.h<=scene.plan.width&&working.w<=scene.plan.height);
    $('.ds-caption small').textContent=nameOf(options());
    $('.ds-caption h3').textContent=titleOf(pick.type);
    $('.ds-legend').innerHTML=`<span>${n} ${auto?'new ':''}pieces · ${+space.w.toFixed(1)} × ${+space.h.toFixed(1)} squares</span>
      <span>${auto?'Click a piece to pin it · ':''}Scroll to zoom</span>`;
    const info=auto?working.groups.map((g,i)=>`<button type="button" data-pin="${i}" aria-pressed="${pinned.has(g.key)}" class="${pinned.has(g.key)?'on':''}">
      ${icon(pinned.has(g.key)?'Lock':'LockOpen',14)}<span>${h(g.name)}</span><small>${g.items.length}</small></button>`).join(''):
      working.objects.map(o=>`<div class="ds-item">${h(catalog.get(o.asset).name)}</div>`).join('');
    pane.innerHTML='<div class="dc-brow"><strong>'+(auto?'Pin for rerolls':'Included pieces')+'</strong>'+
      (pinned.size?button('free',null,'Unpin all'):'')+'</div>'+info;
    $('.ds-submit').innerHTML=(warning?'<p>'+h(warning)+'</p>':'')+(canUse?'':'<p>'+(auto?'No space for new pieces. Check the doors and locked layers.':'Choose a smaller scale to fit this map.')+'</p>')+
      (auto?button('pickRoom','Crosshair','Choose another room'):'')+
      button('apply',auto?'WandSparkles':'Plus',auto?'Furnish room':'Place arrangement','gold');
    $('[data-ds=apply]').disabled=!canUse;
  }
  function rebuild(){
    hot=null;
    const style={...pick,scale:+pick.scale||1,template:pick.type,protectedIds,
      pinned:[...pinned.values()].flatMap(r=>r.items),pinGroups:[...pinned.values()],pinnedRoles:[...pinned.values()].map(g=>g.role)};
    working=auto?furnish(scene.level,room,style):makeArrangement(pick.type,style);
    let list,area,plan,level;
    if(auto){
      const ext=bounds(room),clip=[ext[0]-1,ext[1]-1,ext[2]+1,ext[3]+1];
      area={x:room.x,y:room.y,w:ext[2]-ext[0],h:ext[3]-ext[1]};
      plan=scene.plan;list=working.objects.filter(o=>inCamera(o,clip));
      level={...scene.level,objects:list};
      delete level.sight;
    }else{
      const {w,h}=working;
      area={x:w/2+2,y:h/2+2,w:w+1,h:h+1};
      const out=['civic','biome','realm','camp','travel'].includes(options().group);
      const style=out?options().group==='biome'?'grass':'cobble':options().group==='dungeon'?'stone':'oak';
      list=[shape('floor',area.x,area.y,w+4,h+4,0,{style,layer:out?'terrain':'indoor'}),
        ...working.objects.map(o=>({...o,x:o.x+2,y:o.y+2}))];
      level={objects:list};plan={width:w+4,height:h+4,floors:[level]};
    }
    preview={plan,level,sorted:ordered(list,level),art:scene.art,people:scene.people};
    frame=area;
    refreshOptions();repaint();
  }
  function repaint(){
    if(raf||!panel.open||signal.aborted)return;
    raf=requestAnimationFrame(()=>{
      raf=0;if(!panel.open||!preview)return;
      const w=canvas.parentElement.clientWidth,ht=canvas.parentElement.clientHeight;
      if(w<1||ht<1)return;
      const ratio=Math.min(1.75,devicePixelRatio||1);
      const px=clamp(Math.min((w-32)/(frame.w+.8),(ht-32)/(frame.h+.8)),.3,124)*zoom;
      const cam={cx:frame.x+pan.x,cy:frame.y+pan.y,px};
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(ht*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(ht*ratio);
      }
      const g=canvas.getContext('2d',{alpha:false});
      view={cam,grid,motion:false,night,showEmitters:true,selected:new Set(hot?.items.map(o=>o.id)||[])};
      Object.assign(preview,{w,h:ht,ratio});
      render(g,preview,view,repaint);
      if(auto&&crossings){
        g.save();
        g.setTransform(ratio,0,0,ratio,0,0);g.translate(w/2+(room.x-cam.cx)*px,ht/2+(room.y-cam.cy)*px);
        g.rotate(room.angle*Math.PI/180);g.scale(px,px);
        g.fillStyle='#63dec341';g.strokeStyle='#79f4d0';g.lineWidth=1.5/px;
        for(const [x,y,a,b]of working.aisles){g.fillRect(x,y,a-x,b-y);g.strokeRect(x,y,a-x,b-y)}
        g.restore();
      }
    });
  }
  function pin(index){
    const g=working.groups[index];
    if(!g)return;
    if(pinned.has(g.key))pinned.delete(g.key);else pinned.set(g.key,g);
    refreshOptions();repaint();
  }
  function choose(key) {
    if(!key)return;
    pinned.clear();
    pick.type=key;
    for(const node of panel.querySelectorAll('[data-layout]')){
      node.classList.toggle('on',node.dataset.layout===key);
      node.setAttribute('aria-pressed',String(node.dataset.layout===key));
    }
    filterPanel();
  }
  panel.onchange=e=>{
    const {name,value}=e.target;
    if(!name||name==='search')return;
    if(name==='category'){pick.category=value;refreshList(true);return}
    if(name==='occupants'){
      e.target.value=clamp(Math.floor(+value||1),1,24);
      pick.occupants=+e.target.value;
    }else pick[name]=name==='group'?value==='yes':value;
    if(name==='replace')pinned.clear();
    rebuild();
  };
  panel.onmouseover=e=>{
    if(!auto)return;
    const row=e.target.closest('[data-pin]');
    const next=row?working.groups[+row.dataset.pin]:null;
    if(next!==hot){hot=next;repaint()}
  };
  panel.onwheel=e=>{
    if(e.target!==canvas||!view)return;
    e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.65,4.5);repaint();
  };
  panel.onpointerdown=e=>{
    if(e.target!==canvas||!view)return;
    grab={x:e.clientX,y:e.clientY,a:pan.x,b:pan.y};
    canvas.setPointerCapture(e.pointerId);
  };
  panel.onpointermove=e=>{
    if(!grab||e.target!==canvas)return;
    if(!grab.drag&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<4)return;
    grab.drag=true;
    pan.x=clamp(grab.a+(grab.x-e.clientX)/view.cam.px,-frame.w/2,frame.w/2);
    pan.y=clamp(grab.b+(grab.y-e.clientY)/view.cam.px,-frame.h/2,frame.h/2);
    repaint();
  };
  panel.onpointerup=e=>{
    if(grab&&!grab.drag&&auto&&e.target===canvas){
      const b=canvas.getBoundingClientRect(),cam=view.cam;
      const o=hit(working.placed,{x:cam.cx+(e.clientX-b.left-b.width/2)/cam.px,y:cam.cy+(e.clientY-b.top-b.height/2)/cam.px});
      if(o){
        const index=working.groups.findIndex(g=>g.items.includes(o));pin(index);
        $('[data-pin="'+index+'"]')?.scrollIntoView({block:'nearest'});
      }
    }
    grab=null;
  };
  panel.onpointercancel=()=>{grab=null};
  panel.onclick=async e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    if(b.dataset.layout)return choose(b.dataset.layout);
    if(b.dataset.pin!=null)return pin(+b.dataset.pin);
    const k=b.dataset.ds;
    if(['room','arrange'].includes(k)){
      if(k==='room'&&!room){panel.close();pickRoom();return}
      if(mode!==k){mode=k;shell()}return;
    }
    if(k==='pickRoom'){panel.close();pickRoom();return}
    if(k==='close')return panel.close();
    if(k==='free'){pinned.clear();refreshOptions();repaint();return}
    if(k==='clear'){pick.search=pick.category='';shell();return}
    if(k==='night'){night=!night;b.innerHTML=icon(night?'Moon':'Sun',16);b.classList.toggle('on',night);return repaint()}
    if(k==='grid'){grid=!grid;b.classList.toggle('on',grid);return repaint()}
    if(k==='aisle'){crossings=!crossings;b.classList.toggle('on',crossings);return repaint()}
    if(k==='fit'){resetPan();return repaint()}
    if(k==='reset'){
      for(const field of ['wear','fabric','finish','light','culture','wealth','occupants'])delete pick[field];
      pinned.clear();filterPanel();return;
    }
    if(k==='reroll'){pick.seed=(pick.seed||1)+1;rebuild();return}
    if(k==='shuffle'){
      const rows=panel.querySelectorAll('[data-layout]');
      if(rows.length){
        const b=rows[Math.floor(Math.random()*rows.length)];
        choose(b.dataset.layout);b.scrollIntoView({block:'nearest'});
      }else {pick.search=pick.category='';shell()}
      return;
    }
    if(k==='apply'){
      b.disabled=true;
      try{
        if(auto)await apply(working,pick.type);
        else place(working);
        panel.close();
      }catch(err){
        if(!signal.aborted){host.report(err);b.disabled=false}
      }
    }
  };
  panel.showModal();
  shell();
  $('[name=search]').focus();
}
