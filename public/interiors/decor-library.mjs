import {h,icon,opt,id,clamp} from '../shared.mjs';
import {commonFirst,categories,lookupDecor,filterFields,filterTitles,cultures,settings,biomes,dungeonThemes,styleSiblings} from './decor-index.mjs';
import { transports,fieldTypes,trades,townDistricts } from './decor-themes.mjs';
import {propMetadata,propPaints} from './props.mjs';
import {paintFields} from './decor-finish.mjs';
import {propURI} from './render.mjs';
import {isLightSource,lightSettings} from './light-sources.mjs';
import {decorCells,miniCells,pages} from './decor-sheets.mjs';
import {cells} from './prop-sheet.mjs';

export const shelfBatch=72;
const size=48;
const key='lorekeep.decor.shelves';
const stored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const assigned=a=>Array.isArray(a)?a.filter(id=>propMetadata.has(id)):[];
const recentKey='lorekeep.decor.recent';
export const recentDecor=()=>assigned(stored(recentKey,[]));
export function rememberDecor(asset) {
  if(!propMetadata.has(asset))return;
  localStorage.setItem(recentKey,JSON.stringify([asset,...recentDecor().filter(k=>k!==asset)].slice(0,40)));
}
const options=(dictionary,current)=>Object.entries(dictionary).map(([v,n])=>opt(v,n,current)).join('');
const action=(a,g,label='',v='',tip='',className='')=>`<button type="button" class="${className}" data-dc="${a}" data-key="${h(v)}"${tip?' aria-label="'+h(tip)+'" title="'+h(tip)+'"':''}>${g?icon(g,16):''}${label?'<span>'+h(label)+'</span>':''}</button>`;
const niceTitle=t=>t.name.split(' · ').at(-1);
const kinds={finish:'Material',fabric:'Upholstery',wear:'Condition'};
const origin=r=>cultures[r?.culture]||biomes[r?.biome]||settings[r?.setting]||dungeonThemes[r?.dungeon]||trades[r?.trade]||townDistricts[r?.district]||fieldTypes[r?.field]||transports[r?.transport]||'';
export function artCell(r,small=false){
  const b=(small&&miniCells[r.id])||decorCells[r.id]||cells[r.id];
  if(!b)return `<img alt="" src="${propURI(r.id)}" loading="lazy" decoding="async">`;
  const [x,y,w,h,n]=b;
  // Classic items have a small separately cached sheet. The new sheet
  // index supplies dimensions for every page, so CSS clips without scaling
  // a hidden full-size image for each card.
  if(n==null)return `<img alt="" src="${propURI(r.id)}" loading="lazy" decoding="async">`;
  const page=pages[n],side=Math.max(w,h);
  return `<i class="dc-swatch" style="width:${100*w/side}%;height:${100*h/side}%;background-image:url('/art/decor-${n}.png');background-size:${100*page.w/w}% ${100*page.h/h}%;background-position:${100*x/(page.w-w)}% ${100*y/(page.h-h)}%"></i>`;
}

export function mountShelfSizer(root,v,signal){
  const grip=document.createElement('span');
  grip.className='dc-resize';grip.tabIndex=0;
  grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');
  grip.title='Drag to resize the library · Double-click to reset';
  grip.setAttribute('aria-label','Library width');
  root.append(grip);
  const set=(w,save=true)=>{
    const width=clamp(w,268,Math.min(670,Math.max(292,innerWidth*.45)));
    if(w)root.style.setProperty('--shelfWidth',width+'px');
    else root.style.removeProperty('--shelfWidth');
    if(save)localStorage.setItem('lorekeep.decor.width',String(w?width:0));
    grip.setAttribute('aria-valuenow',String(Math.round(root.querySelector('.build-sidebar')?.clientWidth||width)));
  };
  set(+localStorage.getItem('lorekeep.decor.width')||0,false);
  grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);e.preventDefault()};
  grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))set(e.clientX-root.getBoundingClientRect().left,false)};
  grip.onpointerup=e=>{if(grip.hasPointerCapture(e.pointerId))set(e.clientX-root.getBoundingClientRect().left)};
  grip.ondblclick=()=>set(0);
  grip.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    set(e.key==='Home'?0:root.querySelector('.build-sidebar').clientWidth+(e.key==='ArrowRight'?48:-48));
  };
  signal.addEventListener('abort',()=>{grip.remove();root.style.removeProperty('--shelfWidth')},{once:true});
}

export function openDecor({signal,v,existing=[],onPlace,onApply,onClose,arrange}) {
  const panel=document.createElement('dialog');
  panel.className='decor-window';
  panel.setAttribute('aria-label','Decoration library');
  const state=v.decorSearch??={};
  let saved=stored(key,[]);
  saved=Array.isArray(saved)?saved.filter(s=>s&&typeof s.id==='string'&&typeof s.name==='string').map(s=>({...s,ids:assigned(s.ids)})):[];
  let stars=new Set(assigned(stored('lorekeep.favorites',[])));
  const shelf=()=>saved.find(s=>s.id===filter.group);
  const previous=existing.find(o=>propMetadata.has(o.asset));
  const filter={...state};
  if(previous){for(const k in filter)delete filter[k];filter.category=propMetadata.get(previous.asset).category}
  else if(v.q||v.cat) {filter.search=v.q;filter.category=categories.includes(v.cat)?v.cat:'';filter.group=v.cat==='fav'?'favorites':v.cat==='recent'?'recent':''}
  let choice=previous?.asset||v.asset||filter.choice,paint={};
  for(const k in paintFields)if(previous?.[k])paint[k]=previous[k];
  let results=[],offset=0,preview=0,rotate=0,zoom=1,large=false;
  const selected=()=>propMetadata.get(choice);
  const $=s=>panel.querySelector(s);
  const saveSets=()=>localStorage.setItem(key,JSON.stringify(saved));
  const header=`<header class="dc-head"><div class="dc-mark">${icon('LibraryBig',26)}</div><div><h2>Decoration library</h2><small>Map workshop</small></div>
    <label class="dc-find">${icon('Search')}<input type="search" aria-label="Search decorations" placeholder="Search objects, cultures, places…" value="${h(filter.search||'')}"></label>
    ${arrange?action('arrange','LayoutTemplate','Arrangements'):''}
    ${action('close','X','','','Close decoration library')}</header>`;
  panel.innerHTML=header+`<div class="dc-body">
    <nav class="dc-rail" aria-label="Library filters"><div class="dc-shortcuts"></div>
      <div class="dc-brow"><strong>Filters</strong>${action('clear',null,'Reset')}</div>
      <label>Category<select name="category">${opt('','All categories',filter.category)+categories.map(k=>opt(k,k,filter.category)).join('')}</select></label>
      ${Object.entries(filterFields).map(([k,choices])=>`<label>${filterTitles[k]}<select name="${k}">${opt('','Any',filter[k])+options(choices,filter[k])}</select></label>`).join('')}
    </nav>
    <div class="dc-middle"><div class="dc-tools"><span class="dc-total" aria-live="polite"></span>
      <select aria-label="Decoration order" name="sort">${options({normal:'Curated',alpha:'Name A–Z',small:'Smallest first',large:'Largest first'},filter.sort)}</select>
      ${action('zoom','Expand','','','Larger thumbnails')+action('pick','Dices','Surprise me')}</div>
      <div class="dc-cards"></div><div class="dc-pager"></div></div>
    <section class="dc-detail" aria-label="Decoration preview"></section>
    </div><div class="dc-edit" hidden></div>`;
  document.body.append(panel);
  const abort=()=>{if(panel.open)panel.close();panel.remove()};
  signal.addEventListener('abort',abort,{once:true});
  panel.addEventListener('close',()=>{
    signal.removeEventListener('abort',abort);panel.remove();
    if(!signal.aborted)onClose?.();
  },{once:true});
  const updateNav=()=>{
    if(filter.group&&!['favorites','recent'].includes(filter.group)&&!shelf())filter.group='';
    const nav=(id,g,title,count)=>action('group',g,title+(count!=null?'  ·  '+count:''),id,'',(filter.group||'')===id?'on':'');
    $('.dc-shortcuts').innerHTML=nav('','LayoutGrid','All decorations')+nav('favorites','Star','Favourites',stars.size)+
      nav('recent','History','Recently used',recentDecor().length)+
      `<div class="dc-brow"><strong>Collections</strong>${action('new','FolderPlus','','','New collection')}</div>`+
      saved.map(s=>nav(s.id,'FolderOpen',s.name,s.ids.length)).join('')+
      (shelf()?`<div class="dc-actions">${action('rename',null,'Rename')+action('delete',null,'Delete')}</div>`:'');
  };
  const navPage=(delta,label)=>action('page',delta<0?'ChevronLeft':'ChevronRight','',delta,label);
  const showResults=()=>{
    const rows=results.slice(offset,offset+size);
    $('.dc-total').textContent=results.length.toLocaleString('en-US')+(results.length===1?' object':' objects');
    $('.dc-cards').classList.toggle('dc-large',large);
    $('.dc-cards').innerHTML=rows.map(t=>`<article class="${choice===t.id?'chosen':''}" data-item="${t.id}">
      <button type="button" data-dc="view" aria-pressed="${choice===t.id}" data-key="${t.id}" title="${h(t.name)}">
      <span class="dc-object">${artCell(t)}</span><strong>${h(niceTitle(t))}</strong><small>${h(origin(t)||t.category)}</small></button>
      ${action('star','Star','',t.id,stars.has(t.id)?'Remove favourite':'Add favourite',stars.has(t.id)?'starred':'')}
      ${isLightSource({kind:'prop',asset:t.id})?'<span class="dc-lit" title="Emits light">'+icon('Lightbulb',13)+'</span>':''}</article>`).join('')||
      `<div class="dc-empty">${icon('Search',36)}<strong>${filter.group&&!filter.search?'This selection is empty':'No decorations found'}</strong>
      <p>${filter.group?'Browse all decorations, select an item and save it here.':'Try a different search or remove a filter.'}</p>${action('clear',null,'Show all decorations')}</div>`;
    $('.dc-cards').scrollTop=0;
    $('.dc-pager').innerHTML=results.length>size?navPage(-1,'Previous page')+
      `<span>Page ${Math.floor(offset/size)+1} of ${Math.ceil(results.length/size)}</span>`+navPage(1,'Next page'):'';
    for(const b of panel.querySelectorAll('[data-dc="page"]'))b.disabled=+b.dataset.key<0?!offset:offset+size>=results.length;
    $('[data-dc="pick"]').disabled=!results.length;
  };
  function view(){
    const t=selected(),details=$('.dc-detail');
    if(!t){details.innerHTML='';return}
    const canPaint=propPaints(t.id), siblings=styleSiblings(t);
    const active=isLightSource({kind:'prop',asset:t.id}),lamp=active?lightSettings({kind:'prop',asset:t.id,w:t.w,h:t.h}):null;
    const desc=[origin(t),t.category].filter(Boolean).join(' · ');
    const source=propURI(t.id,false,paint);
    const params=Object.entries(paintFields).filter(([k])=>k==='wear'||canPaint[k]);
    const edit=existing.length>0;
    const multi=existing.length>1;
    const compatible=edit&&existing.every(o=>o.kind===(t.buildKind||'prop'));
    details.innerHTML=`<div class="dc-summary">
      <small>${h(desc)}</small><h3>${h(niceTitle(t))}</h3>
      <div class="dc-board surface-${preview}"><img alt="${h(t.name)}" src="${source}" style="transform:rotate(${rotate}deg) scale(${zoom})">
      <div>${action('background','Layers','','','Change preview surface')+action('rotate','RotateCw','','','Rotate 90°')+action('closer','Expand','','','Inspect detail')}</div>
      </div>
      <div class="dc-measure"><span>${+t.w.toFixed(2)} × ${+t.h.toFixed(2)} squares</span>
      ${lamp?'<span>'+icon('Lightbulb',15)+' '+lamp.radius+' ft</span>':'<span>'+h(t.layer==='detail'?'Detail':t.layer==='rug'?'Ground':t.buildKind||'Furniture')+'</span>'}</div>
      ${siblings.length>1?'<label>Style<select name="sibling">'+siblings.map(s=>opt(s.id,cultures[s.culture],t.id)).join('')+'</select></label>':''}
      ${params.map(([k,a])=>`<label>${kinds[k]}<select name="paint-${k}">${opt('','Original',paint[k])+options(a,paint[k])}</select></label>`).join('')}
      <label>Collection<select name="collection">${opt('','Add to collection…','')+saved.map(s=>opt(s.id,(s.ids.includes(t.id)?'Remove from ':'Add to ')+s.name,'')).join('')+opt('new','+ New collection…','')}</select></label>
      <div class="dc-tags">${t.tags.slice(0,7).map(w=>action('tag',null,w,w)).join('')}</div>
    </div><div class="dc-foot">${multi||edit&&!compatible?action('restyle','Paintbrush','Apply finish · keep shapes','','Preserve all positions, shapes and rotations','gold'):''}
      ${compatible?action('apply','ArrowRightLeft',multi?'Replace '+existing.length+' pieces':'Apply to selection','','',multi?'':'gold'):''}
      ${action('place','Plus',edit?'Place a copy':'Place on map','','',edit?'':'gold')}</div>`;
  }
  function search(stay=false){
    const special=filter.group==='recent'?recentDecor():filter.group==='favorites'?[...stars]:shelf()?.ids;
    const ordered=special?special.map(k=>propMetadata.get(k)).filter(Boolean):commonFirst;
    results=lookupDecor(ordered,filter.search,filter,filter.category);
    if(filter.sort==='alpha')results.sort((a,b)=>a.name.localeCompare(b.name));
    if(['large','small'].includes(filter.sort))results.sort((a,b)=>(a.w*a.h-b.w*b.h)*(filter.sort==='large'?-1:1));
    const i=results.findIndex(r=>r.id===choice);
    if(i<0){choice=results[0]?.id;paint={};rotate=0}
    offset=stay&&i>=0?Math.floor(i/size)*size:0;
    if(i>=size&&!stay){choice=results[0].id;paint={};rotate=0}
    showResults();view();
  }
  const pick=(key,keep=false)=>{
    if(!keep) {paint={};rotate=0}
    choice=key;
    for(const node of panel.querySelectorAll('article[data-item]')){
      const active=node.dataset.item===choice;
      node.classList.toggle('chosen',active);node.firstElementChild.setAttribute('aria-pressed',active);
    }
    view();
  };
  function reset(){
    for(const k of Object.keys(filter))delete filter[k];
    $('.dc-find input').value='';
    for(const el of panel.querySelectorAll('.dc-rail select,.dc-tools select'))el.selectedIndex=0;
    updateNav();search();
  }
  function editSet(mode,withChoice=false){
    const form=$('.dc-edit'),remove=mode==='delete',s=shelf();
    if(mode!=='new'&&!s)return;
    const title=mode==='new'?'New collection':remove?'Delete collection':'Rename collection';
    const note=remove?'Remove “'+s.name+'” from this PC? This keeps every placed decoration.':'';
    form.hidden=false;
    form.innerHTML=`<form><h3>${h(title)}</h3>${remove?'<p>'+h(note)+'</p>':
      '<input type="text" name="title" placeholder="e.g. The midnight bazaar" aria-label="Collection name" maxlength="60" required value="'+h(mode==='rename'?s.name:'')+'">'}
      <div class="dc-actions">${action('cancel',null,'Cancel')}<button type="submit" class="${remove?'danger':'gold'}">${remove?'Delete':'Save'}</button></div></form>`;
    form.querySelector('input')?.select();
    form.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const input=form.querySelector('input'),name=input?.value.trim();
      if(input&&!name){input.focus();return}
      if(remove){saved=saved.filter(row=>row!==s);filter.group=''}
      else if(mode==='rename')s.name=name;
      else saved.push({name,id:id(),ids:withChoice&&choice?[choice]:[]});
      saveSets();form.hidden=true;form.replaceChildren();updateNav();search(true);
    };
  }
  panel.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'&&!$('.dc-edit').hidden){e.preventDefault();$('.dc-edit').hidden=true;view()}
  });
  $('.dc-find input').oninput=e=>{filter.search=e.target.value;search()};
  panel.onchange=e=>{
    const {name,value}=e.target;
    if(name==='collection'){
      if(!value)return;
      if(value==='new')return editSet('new',true);
      const s=saved.find(r=>r.id===value);
      s.ids=s.ids.includes(choice)?s.ids.filter(k=>k!==choice):s.ids.concat(choice);
      saveSets();updateNav();
      if(s===shelf())search(true);else view();
      return;
    }
    if(name==='sibling'){
      const r=propMetadata.get(value);
      if(!r)return;
      const at=results.findIndex(t=>t.id===value);
      if(at>=0){offset=Math.floor(at/size)*size;showResults()}
      pick(value,true);return;
    }
    if(name.startsWith('paint-')){
      const k=name.slice(6);
      if(value)paint[k]=value;else delete paint[k];
      const img=$('.dc-board img');img.src=propURI(choice,false,paint);
      return;
    }
    if(e.target.matches('.dc-rail select,.dc-tools select')){filter[name]=value;search()}
  };
  panel.onclick=e=>{
    const b=e.target.closest('[data-dc]');
    if(!b||b.disabled)return;
    const {dc,key:k}=b.dataset;
    if(dc==='cancel'){ $('.dc-edit').hidden=true;view();return }
    if(dc==='clear')return reset();
    if(dc==='view')return pick(k);
    if(dc==='group'){filter.group=k;updateNav();search();return}
    if(dc==='tag'){$('.dc-find input').value=filter.search=k;search();return}
    if(['new','rename','delete'].includes(dc))return editSet(dc);
    if(dc==='star'){
      if(stars.has(k))stars.delete(k);else stars.add(k);
      localStorage.setItem('lorekeep.favorites',JSON.stringify([...stars]));
      updateNav();if(filter.group==='favorites')search(true);
      else {
        b.classList.toggle('starred',stars.has(k));
        b.title=stars.has(k)?'Remove favourite':'Add favourite';b.setAttribute('aria-label',b.title);
      }
      return;
    }
    if(dc==='page'){offset+=Number(k)*size;pick(results[offset].id);showResults();return}
    if(dc==='pick'){
      const next=Math.floor(Math.random()*results.length);
      offset=Math.floor(next/size)*size;showResults();pick(results[next].id);
      $('.dc-cards .chosen')?.scrollIntoView({block:'nearest'});
      return;
    }
    if(dc==='zoom'){large=!large;$('.dc-cards').classList.toggle('dc-large',large);b.classList.toggle('on',large);return}
    if(dc==='rotate'){rotate=(rotate+90)%360;view();return}
    if(dc==='closer'){zoom=zoom===1?1.55:1;view();return}
    if(dc==='background'){preview=(preview+1)%4;view();return}
    if(['close','place','apply','restyle','arrange'].includes(dc)){
      const row=selected();
      if(!existing.length)v.decorSearch={...filter,choice};
      if(['apply','place','restyle'].includes(dc)){
        if(!row)return;
        const support=propPaints(row.id);
        for(const k of ['finish','fabric'])if(!support[k])delete paint[k];
        if((dc==='place'?onPlace:onApply)(row,{...paint},rotate,dc==='restyle')===false)return;
      }
      panel.close();
      if(dc==='arrange')arrange();
    }
  };
  panel.ondblclick=e=>{if(e.target.closest('[data-dc=view]'))$('.dc-foot [data-dc=place]')?.click()};
  panel.showModal();
  updateNav();search(true);$('.dc-find input').focus();
}
