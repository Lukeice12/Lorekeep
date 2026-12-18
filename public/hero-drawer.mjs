import {revealRules} from './creator/rules.mjs';
import {h,icon} from './shared.mjs';
import {walletView,bindWallet} from './coin-view.mjs';
import {infoView,checkCommand} from './hero-info.mjs';
import {collection} from './sheet-links.mjs';
import {story,storyLimit,profileValue} from './sheet-profile.mjs';
import {units} from './coin-model.mjs';

const remembered=k=>{try {return localStorage.getItem('sheet.drawer.'+k)==='1';} catch {return false;}};
const save=(k,on)=>{try {localStorage.setItem('sheet.drawer.'+k,on?'1':'0');} catch { /* Per-window preference. */ }};
const nav=(key,label,glyph)=>`<button type="button" data-panel-action="${key}" title="${label}" aria-label="${label}">${icon(glyph,16)}</button>`;
const listeners=new WeakMap();

// The side panel belongs to this instance of the sheet. It can remain open
// while the host refreshes the map, the combat turn or the sheet itself.
export function mountDrawer(root,stage,get,send,act) {
  listeners.get(root)?.abort();
  const controller=new AbortController();
  listeners.set(root,controller);
  const el=document.createElement('div');
  el.setAttribute('role','complementary');
  el.className='hero-drawer';
  el.hidden=true;
  el.setAttribute('aria-label','Sheet details');
  el.innerHTML=`<div class="hd-bar">${nav('prev','Previous detail','ChevronLeft')+nav('next','Next detail','ChevronRight')}
    <span></span>${nav('side','Move panel to left','PanelLeft')+nav('pin','Pin panel','MapPin')+nav('close','Close panel','X')}</div>
    <div class="hd-scroll"><h2 tabindex="-1"></h2><div class="hd-body"></div></div>
    <div class="hd-notice" role="status" hidden></div>`;
  root.append(el);
  const $=s=>el.querySelector(s),bar=k=>$('[data-panel-action="'+k+'"]');
  const body=$('.hd-body'),scroll=$('.hd-scroll'),heading=$('h2'),notice=$('.hd-notice');
  // Keep unsaved text inside this sheet instance only. A quick rules lookup
  // or a trip to Inventory should never lose a paragraph or publish it.
  const drafts=new Map();
  const noteKey=s=>JSON.stringify([s.id,s.value]);
  const noteText=profileValue;
  let pinned=remembered('pin'),left=remembered('left'),state,anchor,previous=[],next=[],timer,token='',review;
  const directions=()=>{
    el.classList.toggle('hd-left',left);
    el.classList.toggle('hd-pinned',pinned);
    stage.classList.toggle('hs-dock-left',!el.hidden&&pinned&&left);
    stage.classList.toggle('hs-dock-right',!el.hidden&&pinned&&!left);
    bar('side').innerHTML=icon(left?'PanelRight':'PanelLeft',16);
    for (const [k,name] of [['pin',pinned?'Unpin panel':'Pin panel'],['side',left?'Move panel to right':'Move panel to left']]) {
      bar(k).title=name;bar(k).setAttribute('aria-label',name);
    }
    bar('pin').setAttribute('aria-pressed',String(pinned));
    bar('prev').disabled=!previous.length;bar('next').disabled=!next.length;
  };
  function report(msg,bad=true) {
    clearTimeout(timer);
    notice.textContent=msg;notice.hidden=!msg;
    notice.classList.toggle('hd-bad',bad);
    if (msg&&!bad) timer=setTimeout(()=>{notice.hidden=true;},3000);
  }
  function close(focus=true) {
    if (el.hidden) return;
    state=null;review=null;token='';el.hidden=true;body.replaceChildren();
    report('');previous=[];next=[];directions();
    if (focus&&anchor?.isConnected) anchor.focus({preventScroll:true});
  }
  function validRow(s,sheet) {
    if(s?.kind==='companion'){
      const list=sheet.details?.companions;
      if(s.ref)s.row=list?.findIndex(c=>c.ref===s.ref);
      const c=list?.[s.row];
      if(!c||!s.ref&&c.name!==s.name)return false;
      s.ref=c.ref;
      return true;
    }
    if (!s?.list||s.row==null) return true;
    const rows=collection(sheet,s.list);
    if (s.ref) {
      const row=rows?.findIndex(r=>r.meta?.ref===s.ref);
      if (row==null||row<0) return false;
      s.row=row;
    }
    return !!rows?.[s.row]&&(s.ref||s.name===rows[s.row].name);
  }
  function render(fresh=false,force=false) {
    if (!state||!el.isConnected) return;
    const m=get();
    if (state.id!==m?.sheet?.id||!validRow(state,m.sheet)) return close(false);
    const wallet=state.kind==='wallet';
    const page=wallet?{title:'Manage Coin',body:walletView(m.sheet,state)}:state.creatures?state.creatures.detail(m,state.row):infoView(m,state);
    if (!page) return close(false);
    // Keep an in-progress note intact through live updates from another seat.
    if (!fresh&&$('textarea[data-note]')) {review?.();return;}
    review=null;
    if (!fresh&&!force&&token===page.title+page.body) return;
    token=page.title+page.body;
    const top=scroll.scrollTop,folds={},amounts={};
    if (!fresh) {
      for (const n of body.querySelectorAll('details[data-fold]')) folds[n.dataset.fold]=n.open;
      for (const n of body.querySelectorAll('input')) if (units.includes(n.name)||n.name==='days'||n.name==='makeChange')
        amounts[n.name]=n.type==='checkbox'?n.checked:n.value;
    }
    heading.textContent=page.title;
    body.innerHTML=page.body;
    el.hidden=false;el.dataset.kind=state.kind;
    for (const n of body.querySelectorAll('details[data-fold]')) if (n.dataset.fold in folds) n.open=folds[n.dataset.fold];
    directions();
    revealRules(body);
    if (wallet) {
      for (const n of body.querySelectorAll('input')) if (n.name in amounts) {
        if (n.type==='checkbox') n.checked=amounts[n.name];
        else n.value=amounts[n.name];
      }
      bindWallet(body,state,()=>render(false,true),async command=>{
        const before=state;
        try {await send(command,get(),true);}
        finally {if (state===before) render(false,true);}
      },report);
      $('input[name="days"]')?.dispatchEvent(new Event('input'));
    } else if (state.kind==='checkMode') {
      const active=state,form=body.querySelector('.hd-check-form');
      form.onsubmit=async event=>{
        event.preventDefault();
        form.setAttribute('aria-busy','true');
        try {
          await send(checkCommand(form,m,active.value),m,true);
          if (state!==active) return;
          if (!pinned) close();
          else {render(true);report('Roll settings saved.',false);}
        } catch(e) {if (state===active) report(e.message);}
        finally {form.removeAttribute('aria-busy');}
      };
    } else if (state.kind==='info'&&Object.hasOwn(story,state.value)) {
      const edit=body.querySelector('[data-hero="edit"]');
      if (edit) {delete edit.dataset.hero;edit.dataset.noteEdit='';edit.textContent=drafts.has(noteKey(state))?'Resume edit':'Edit';}
    }
    scroll.scrollTop=fresh?0:top;
    if (fresh) {report('');heading.focus({preventScroll:true});}
  }
  function open(button,creatures) {
    const data=button.dataset,sheet=get().sheet;
    if (state) previous=[...previous.slice(-23),state];
    next=[];
    state={kind:data.hero,list:data.list,row:data.row!=null?Number(data.row):null,value:data.value||'',id:sheet.id};
    if (state.kind==='wallet') state.from=state.value;
    if(creatures){
      const c=sheet.details?.companions?.[state.row];
      state.creatures=creatures;state.ref=c?.ref;state.name=c?.name;
    }
    if (state.list) {
      const row=collection(sheet,state.list)?.[state.row];
      state.ref=row?.meta?.ref;state.name=row?.name;
    }
    if (stage.contains(button)) anchor=button;
    render(true);
  }
  function editNote() {
    const active=state,id=noteKey(active),key=active.value;
    const draft=drafts.get(id)||{base:noteText(get().sheet,key)};
    const box=document.createElement('div');
    box.className='hd-edit';
    box.innerHTML=`<label>${h(story[key])}<textarea data-note rows="12" maxlength="${storyLimit(key)}"></textarea></label>
      <small>Visible to this player and the DMs. Unsaved text stays here until you close the sheet.</small>
      <div class="hd-conflict" hidden><b>The saved note changed while you were writing.</b>
        <details><summary>Compare with saved note${icon('ChevronDown',14)}</summary><p></p></details>
        <button type="button" data-note-rebase>Keep editing from my draft</button></div>
      <div class="hd-actions"><button type="button" data-note-cancel>Cancel</button><button type="button" data-note-save class="hd-primary">Save</button></div>`;
    body.replaceChildren(box);
    const area=box.querySelector('textarea'),warning=box.querySelector('.hd-conflict'),submit=box.querySelector('[data-note-save]');
    area.value=draft.value??draft.base??'';
    const remember=()=>{
      draft.value=area.value;
      if (draft.value===(draft.base??'')) drafts.delete(id);
      else drafts.set(id,draft);
    };
    area.oninput=remember;
    review=()=>{
      const current=noteText(get().sheet,key);
      warning.hidden=current===draft.base;
      if (!warning.hidden) warning.querySelector('p').textContent=current||'(empty)';
      submit.disabled=!warning.hidden||!!draft.busy;
      area.readOnly=!!draft.busy;
    };
    box.querySelector('[data-note-rebase]').onclick=()=>{
      draft.base=noteText(get().sheet,key);
      remember();review();report('');area.focus();
    };
    review();
    area.focus();
    box.querySelector('[data-note-cancel]').onclick=()=>{drafts.delete(id);render(true);};
    submit.onclick=async()=>{
      draft.busy=true;submit.disabled=true;area.readOnly=true;
      try {
        // Compare with the note as it was when editing began, even after
        // another seat updated it while the user was on a different tab.
        const source={sheet:{id:active.id,details:{[key]:draft.base}}};
        await send({action:'journal',name:key,value:area.value},source,true);
        if (drafts.get(id)===draft) drafts.delete(id);
        if (state&&noteKey(state)===id&&state.kind==='info') {render(true);report('Saved to the sheet.',false);}
      } catch(e) {if (area.isConnected) report(e.message);}
      finally {draft.busy=false;if (state&&noteKey(state)===id) review?.();}
    };
  }
  el.onclick=async event=>{
    const button=event.target.closest('button');
    if (!button||button.disabled) return;
    if (button.dataset.noteEdit!=null) return editNote();
    const op=button.dataset.panelAction;
    if (op==='close') return close();
    if (op==='pin') {save('pin',pinned=!pinned);return directions();}
    if (op==='side') {save('left',left=!left);return directions();}
    if (op==='prev'||op==='next') {
      const back=op==='prev';
      (back?next:previous).push(state);
      state=(back?previous:next).pop();return render(true);
    }
    if (button.dataset.hero) {
      event.preventDefault();
      try {
        await act(button);
        if (!pinned&&['custom','builder','edit'].includes(button.dataset.hero)) close(false);
      } catch(e) {report(e.message);}
    }
  };
  const outside=event=>{
    if (el.hidden||!state||!stage.contains(event.target)) return;
    const interactive=event.target.closest('[data-hero],[data-do],.hs-item,.hs-attack,.hs-weapon');
    if (!pinned&&!interactive&&!$('textarea[data-note]')) close(false);
    if (!pinned&&interactive?.dataset.hero==='tab') close(false);
  };
  body.addEventListener('toggle',event=>{if(event.target.open)revealRules(event.target);},{capture:true,signal:controller.signal});
  root.addEventListener('pointerdown',outside,{signal:controller.signal});
  root.addEventListener('keydown',e=>{
    if (el.hidden||e.key!=='Escape'||!el.isConnected||document.querySelector('.hc-dialog[open]')) return;
    e.stopPropagation();e.preventDefault();close();
  },{capture:true,signal:controller.signal});
  return {open,close,refresh:()=>render(),get visible(){return !el.hidden;}};
}
