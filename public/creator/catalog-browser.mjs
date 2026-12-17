import {h,icon} from '../shared.mjs';

// Large catalogs are only materialized while their panel is open. Keep the
// user's filters when changing a choice or recalculating the preview.
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,'').replace(/[-–—]/g,' ');
export function catalogBrowser(ctx,id,placeholder,options) {
  const ui=ctx.ui;
  ui.catalogViews??=new Map();
  ui.catalogViews.set(id,{placeholder,options});
  return `<div data-catalog="${h(id)}"></div>`;
}
const select=(key,label,values,current)=>`<select aria-label="${h(label)}" data-catalog-filter="${key}">
  <option value="">${h(label)}</option>${values.map(v=>`<option value="${h(v)}"${v===current?' selected':''}>${h(v)}</option>`).join('')}</select>`;
const unique=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b));

export function mountCatalog(ui,panel) {
  const target=panel.querySelector(':scope > .cb-inside > [data-catalog]');
  if (!target) return;
  if (!panel.open) {target.replaceChildren();return;}
  if (target.childElementCount) return;
  const id=target.dataset.catalog,view=ui.catalogViews?.get(id);
  if (!view) return;
  const feats=id==='feats',options=view.options();
  ui.catalogSearch??=new Map();
  const state=ui.catalogSearch.get(id)||{search:'',source:'',kind:'',eligible:false};
  ui.catalogSearch.set(id,state);
  const sources=unique(options.map(o=>o.source)),kinds=unique(options.map(o=>o.kind));
  if (!sources.includes(state.source)) state.source='';
  if (!kinds.includes(state.kind)) state.kind='';
  target.innerHTML=`<div class="cb-filters cb-catalog-bar">
    <label>${icon('Search',16)}<input type="search" data-catalog-search data-catalog-filter="search" placeholder="${h(view.placeholder)}" aria-label="${h(view.placeholder)}" value="${h(state.search)}" autocomplete="off"></label>
    ${kinds.length>1?select('kind','All types',kinds,state.kind):''}
    ${select('source','All sources',sources,state.source)}
    </div><div class="cb-catalog-meta">
    <small role="status" data-catalog-count></small>
    ${feats?`<label><input type="checkbox" data-catalog-filter="eligible"${state.eligible?' checked':''}> Available to me</label>`:''}
    <button type="button" class="cb-link" data-catalog-clear>Clear filters</button>
    </div><div class="cb-origin-list"></div>`;
  const list=target.querySelector('.cb-origin-list'),counter=target.querySelector('[data-catalog-count]');
  const fields=[...target.querySelectorAll('[data-catalog-filter]')];
  const cards=options.map(o=>{
    const subtitle=[o.kind,o.source,o.request].filter(Boolean).join(' · ');
    const markup=`<button type="button" class="cb-catalog-option" data-cb="${feats?'bonusFeat':'origin-option'}"
      data-value="${h(o.value)}"${o.disabled?' disabled':''}${feats?'':' aria-pressed="'+!!o.selected+'"'}>
      <b>${h(o.name)}</b>${subtitle?'<small>'+h(subtitle)+'</small>':''}<small>${h(o.text)}</small></button>`;
    return {o,markup,words:fold([o.name,subtitle,o.text].join(' '))};
  });
  const update=()=>{
    for (const field of fields) state[field.dataset.catalogFilter]=field.type==='checkbox'?field.checked:field.value;
    const words=fold(state.search.trim()).split(/\s+/);
    const matches=cards.filter(({o,words:body})=>(!state.eligible||!o.disabled)&&(!state.kind||o.kind===state.kind)&&
      (!state.source||o.source===state.source)&&words.every(part=>body.includes(part)));
    counter.textContent=matches.length+' of '+cards.length+' '+id;
    list.innerHTML=matches.map(x=>x.markup).join('')||'<p class="cb-note">No matches. Try another name or clear the filters.</p>';
    list.scrollTop=0;
  };
  for (const field of fields) field.addEventListener(field.type==='search'?'input':'change',update);
  target.querySelector('[data-catalog-clear]').onclick=()=>{
    for (const field of fields) if (field.type==='checkbox') field.checked=false;else field.value='';
    update();fields[0].focus();
  };
  update();
}
