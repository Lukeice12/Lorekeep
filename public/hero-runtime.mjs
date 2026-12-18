import {icon} from './shared.mjs';
import {formOf} from './form-health.mjs';
import {slotValue} from './rest-rules.mjs';
import {reviewRest, changeMax} from './hero-rest.mjs';
import {portrait} from './interiors/people.mjs';
import {sheetExpected} from './hero-actions.mjs';
import {mountDrawer} from './hero-drawer.mjs';
import {heroSheet} from './hero-sheet.mjs';
import {manageCustom,editCustom,editPortrait,castSpell,quickChange,openStoreSpell} from './hero-editor.mjs';

const themeKey='lorekeep-sheet-theme';
function darkSheet() {
  try {return localStorage.getItem(themeKey)==='dark';} catch {return false;}
}
function setTheme(dark) {
  document.documentElement.classList.toggle('dark-sheet',dark);
  for (const button of document.querySelectorAll('[data-hero=theme]')) {
    const text=dark?'Light mode':'Dark mode';
    button.title=text;
    button.setAttribute('aria-label',text);
    button.innerHTML=icon(dark?'Sun':'Moon',16);
  }
}
if (typeof window!=='undefined') {
  setTheme(darkSheet());
  window.addEventListener('storage',e=>{if (e.key===themeKey) setTheme(darkSheet());});
}

// Windows exchange invalidation signals only. Each one must be authorized on
// its own connection before it can read any character or combat data.
let channel;
export function listenToSheets(refresh) {
  let scheduled;
  const queue=()=>{clearTimeout(scheduled);scheduled=setTimeout(refresh,40);};
  if (typeof BroadcastChannel!=='undefined') {
    channel=new BroadcastChannel('lorekeep-sheet-change');
    channel.onmessage=event=>{ if (event.data==='changed') queue(); };
  }
  // Share one connection across same-origin windows where Web Locks are available.
  // An HTTPS relay may buffer a stream. In that case finish a held request
  // on the first change, so the proxy can deliver the whole reply at once.
  let stopped=false,release;
  const changed=()=>{queue();sheetsChanged();};
  async function watch() {
    const session=new AbortController();
    release=()=>session.abort();
    while (!stopped) {
      try {
        const response=await fetch('/api/sheet/events',{headers:{'X-Lorekeep-Wait':'1'},cache:'no-store',
          signal:AbortSignal.any([session.signal,AbortSignal.timeout(30000)])});
        if (!response.ok) return;
        const message=await response.text();
        if (stopped || (message!=='changed' && message!=='idle')) return;
        if (message==='changed') changed();
      } catch {
        if (stopped) return;
        await new Promise(resolve=>setTimeout(resolve,3000));
      }
    }
  }
  const stream=()=>{
    if (stopped) return;
    if (location.protocol==='https:' || typeof EventSource==='undefined') return watch();
    const source=new EventSource('/api/sheet/events');
    source.onmessage=changed;
    source.onopen=queue;
    return new Promise(resolve=>{release=()=>{source.close();resolve();};});
  };
  if (channel && navigator.locks) navigator.locks.request('lorekeep-sheet-stream',stream).catch(()=>stream());
  else stream();
  window.addEventListener('pagehide',()=>{
    stopped=true;
    clearTimeout(scheduled);
    release?.();
    channel?.close();
    channel=undefined;
  },{once:true});
}
export function sheetsChanged() { channel?.postMessage('changed'); }
export function sheetLocation(hash,player=false) {
  const part=hash.split('/');
  if (part[0] !== (player?'#my-sheet':'#sheet') || part.length!==(player?2:3)) return null;
  try {
    const ids=part.slice(1).map(decodeURIComponent);
    if (!ids.every(id=>/^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,127}$/.test(id))) return null;
    return {campaignId:player ? undefined : ids[0],characterId:ids.at(-1)};
  } catch {return null;}
}
function popSheet(campaignId,id) {
  const hash=campaignId ? '#sheet/'+encodeURIComponent(campaignId)+'/' : '#my-sheet/';
  const width=Math.min(1220,screen.availWidth || 1220), height=Math.min(890,screen.availHeight || 890);
  const win=window.open('/'+hash+encodeURIComponent(id),'_blank',
    'popup=yes,resizable=yes,scrollbars=yes,width='+width+',height='+height);
  if (!win) throw Error('Allow pop-ups for Lorekeep to open a separate character window.');
  try { win.opener=null; win.focus(); } catch { /* The native window has its own focus. */ }
}

const hpKey={hp:'setHp',temporary:'setTemp'};
const findInput=(root,name)=>root.querySelector('[data-hp-input="'+name+'"]');
const number = (el,empty) => {
  const n=el.value===''?empty:Number(el.value);
  if (!el.validity.valid || !Number.isSafeInteger(n)) throw Error('Enter a whole number in the allowed range.');
  return n;
};
export function mountHero(root, adapter) {
  const {player=false,popped=false,preview=false,campaignId}=adapter;
  let tab=adapter.initialTab || 'actions', model, signature='', busy=false, noticeTimer, deferred=false, amount='', filter='all', originFilter='all';
  const stage=document.createElement('div'), status=document.createElement('div');
  stage.className='hero-stage';
  status.className='hero-status';
  status.setAttribute('role','status');
  root.replaceChildren(stage,status);
  let creatureBook,projectMutation,mutationLoading;
  const drawer=preview?null:mountDrawer(root,stage,()=>model,send,doAction);
  const current=()=>stage.isConnected && root.contains(stage);
  function tell(message,bad=false) {
    clearTimeout(noticeTimer);
    status.classList.toggle('bad',bad);
    status.textContent=message;
    noticeTimer=setTimeout(()=>{status.textContent='';},bad?6500:2400);
  }
  function loadCreatures(id){
    if(creatureBook?.id===id&&!creatureBook.failed)return creatureBook.loading;
    const loading=Promise.all([import('./companion-view.mjs'),adapter.request('/api/sheet/companions','POST',{
      ...(player?{}:{campaignId}),characterId:id})]).then(([module,profiles])=>module.companionView(profiles,player));
    const note=creatureBook={id,loading};
    loading.then(view=>{
      if(note!==creatureBook)return;
      note.view=view;
      if(current()&&model?.sheet.id===id&&formOf(model.sheet))paint(true);
    },()=>{note.failed=true;}).catch(()=>{note.failed=true;});
    return loading;
  }
  function paint(force=false,tabSwitch=false) {
    if (!current()) return;
    const next=adapter.read();
    if (!next?.sheet) {adapter.missing();return;}
    const {sheet,actor,extra='',combatAction=''}=next;
    const fingerprint=JSON.stringify([sheet,actor,extra,combatAction,tab]);
    if (!force && fingerprint===signature) return;
    const editing=document.activeElement;
    if (!force && stage.contains(editing) && editing.matches('input[data-hp-input]:not([data-hp-input=amount])') && editing.value!==editing.defaultValue) {
      deferred=true;return;
    }
    const focusKey=stage.contains(editing) ? editing.dataset.hpInput : '';
    const closed=new Set([...stage.querySelectorAll('details[data-storage]:not([open])')].map(n=>n.dataset.storage));
    const top=stage.scrollTop, content=stage.querySelector('.hs-content'), inner=content?.scrollTop || 0;
    const tabsLeft=stage.querySelector('.hs-tabs')?.scrollLeft || 0;
    amount=findInput(stage,'amount')?.value ?? amount;
    if(sheet.details?.mutagens?.active?.length&&!projectMutation&&!mutationLoading){
      mutationLoading=import('./creator/mutant-view.mjs').then(({mutantView})=>{
        projectMutation=mutantView;
        if(current())paint(true);
      }).catch(()=>{mutationLoading=null;tell('Could not load active mutagens. Reopen the sheet to retry.',true);});
    }
    let shown=projectMutation?projectMutation(sheet):sheet;
    if(!preview&&formOf(sheet)){
      if(creatureBook?.id!==sheet.id)
        loadCreatures(sheet.id).catch(()=>{if(current())tell('Open the active form to reload its stats.',true);});
      if(creatureBook?.view)shown=creatureBook.view.show(shown);
    }
    // Keep commands and optimistic marks on the canonical record. Only
    // display values use temporary ability and equipment adjustments.
    model=shown===sheet?next:{...next,shown};
    signature=fingerprint;
    deferred=false;
    const pool=actor || sheet.resources || sheet.vitals || {};
    const maxHp=actor?.maxHp ?? sheet.maxHp;
    stage.innerHTML=heroSheet(shown,{
      ...pool,hp:pool.hp ?? maxHp,maxHp,temporary:pool.temporary??0,ac:actor?.ac!=null&&actor.ac!==sheet.ac?actor.ac:shown.ac,
      live:!!actor,preview,locked:!!next.locked,player,popped,portrait:portrait(sheet),
      tab,extra,combatAction,filter,originFilter,dark:document.documentElement.classList.contains('dark-sheet'),
    });
    for (const n of stage.querySelectorAll('details[data-storage]')) if (closed.has(n.dataset.storage)) n.open=false;
    drawer?.refresh();
    if (popped) document.title=sheet.name+' · Lorekeep';
    const adjust=findInput(stage,'amount');
    if (adjust) adjust.value=amount;
    const tabs=stage.querySelector('.hs-tabs');
    if (tabs) tabs.scrollLeft=tabsLeft;
    const active=stage.querySelector('.hs-content');
    if (active && !tabSwitch) active.scrollTop=inner;
    if (focusKey) findInput(stage,focusKey)?.focus({preventScroll:true});
    stage.scrollTop=top;
    if (tabSwitch) {
      const button=stage.querySelector('[role=tab][aria-selected=true]');
      button?.focus({preventScroll:true});
      button?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  async function send(action,source=model,reportInline=false) {
    const dialog=document.querySelector('.hc-dialog[open]');
    if (!current() || preview) throw Error('This character is no longer available.');
    if (busy) {
      if (reportInline||dialog) throw Error('Wait for your last change to finish saving.');
      return tell('Saving your last change…');
    }
    const {sheet,actor}=source;
    if (sheet.id!==model?.sheet.id) throw Error('This character is no longer available.');
    busy=true;
    stage.setAttribute('aria-busy','true');
    const pending=setTimeout(()=>tell('Saving…'),300);
    try {
      const outcome=await adapter.request(action.action==='portrait'?'/api/sheet/portrait':'/api/sheet/play','POST',{
        ...(player?{}:{campaignId}),characterId:sheet.id,...action,expected:sheetExpected(sheet,action,actor),
      });
      sheetsChanged();
      if (['damage','heal'].includes(action.action) && findInput(stage,'amount')) findInput(stage,'amount').value='';
      await adapter.refresh();
      if (!current()) return;
      paint(true);
      if(['gearUse','gearStore','blood','arcana','mutagen'].includes(action.action)&&outcome?.message){
        tell(outcome.message);
        if(outcome.roll)adapter.dice({person:sheet.name,title:outcome.message,formula:outcome.roll.formula,resolvedRoll:outcome.roll});
      }else if (action.action.endsWith('Rest')) tell('Rest completed');
      else if (action.action==='portrait') tell('Portrait updated');
      else if (action.action==='cosmetics') tell('Sheet and dice updated');
      else if (action.action==='custom') tell(action.value?'Saved to the sheet':'Removed from the sheet');
      else if (dialog && action.action==='slot') tell('Level '+action.level+' slot used');
      else status.textContent='';
    } catch (error) {
      if (!current()) return;
      try { await adapter.refresh(); } catch { /* Keep the last confirmed state. */ }
      if (!current()) return;
      paint(true);
      if (dialog?.open||reportInline) throw error;
      tell(error.message==='Failed to fetch'?'Connection lost. Check the sheet before trying again.':error.message,true);
    } finally {clearTimeout(pending);busy=false;stage.removeAttribute('aria-busy');}
  }
  function doAction(button) {
    const {hero:action,value,index}=button.dataset;
    if (action==='tab'||action==='origin') {
      tab=action==='origin'?'background':value;
      if (tab==='background') originFilter='all';
      paint(true,true);
      return;
    }
    if (preview || !current()) return;
    const {sheet}=model;
    if (action==='theme') {
      const dark=!document.documentElement.classList.contains('dark-sheet');
      setTheme(dark);
      try {localStorage.setItem(themeKey,dark?'dark':'light');} catch { /* Per-window preference. */ }
      return;
    }
    if(action==='companion'||action==='companionAdd'||action==='companionEdit'){
      const id=sheet.id,row=Number(button.dataset.row??-1),before=sheet.details?.companions?.[row];
      return loadCreatures(id).then(view=>{
        if(!current()||model?.sheet.id!==id)return;
        const now=model.sheet.details?.companions?.[row];
        if(row!==-1&&(!now||(before?.ref?before.ref!==now.ref:before?.name!==now.name)))throw Error('The creature list changed. Reopen this card.');
        if(action==='companion')return drawer.open(button,view);
        view.edit(model,send,row,button.dataset.value);
      });
    }
    if(action==='companionPlay'){
      const row=Number(button.dataset.row);
      const n=button.closest('.hd-body')?.querySelector('[data-creature-amount]');
      const amount=['damage','heal'].includes(value)?Number(n?.value):undefined;
      return send({action:'companion',op:value,row,value:amount},model,true);
    }
    if (['inspect','info','wallet','checkMode'].includes(action)) return drawer.open(button);
    if (action==='changeMax') return changeMax(model,send);
    if (action==='exportCharacter') {
      const available=()=>current()&&model?.sheet?.id===sheet.id;
      return import('./character-file.mjs').then(({exportCharacterDialog})=>{
        if(available())return exportCharacterDialog({sheet:model.sheet,current:available});
      });
    }
    if (action==='builder'||action==='library') {
      const available=()=>current()&&model?.sheet?.id===sheet.id;
      const manage=async fromLibrary=>{
        const {openBuilder}=await import('./creator/ui.mjs');
        if(!available())return;
        return openBuilder({sheet:model.sheet,actor:model.actor,campaignId,player,request:adapter.request,current:available,
          spells:value==='spells',section:value,fromLibrary,after:async()=>{
            sheetsChanged();
            await adapter.refresh();
            if (available()) {paint(true);tell('Character updated');}
          }});
      };
      if(action==='builder')return manage();
      return import('./creator/library.mjs').then(({openLibrary})=>{
        if(!available())return;
        return openLibrary({sheet:model.sheet,campaignId,player,request:adapter.request,current:available,
          onUse:async(entry,slot)=>{
            if(!available())throw Error('This character is no longer available.');
            if(entry.gear)await send({action:'armory',catalog:entry.gear,quantity:1,buy:false},model,true);
            else if(entry.value){
              const {freshCopy}=await import('./creator/library-records.mjs');
              if(!available())throw Error('This character is no longer available.');
              await send({action:'custom',row:-1,...freshCopy(entry.value,model.sheet)},model,true);
            }else{
              await manage({entry,slot});
              return true;
            }
            return false;
          }});
      });
    }
    if(action==='armory')return import('./creator/loadout.mjs').then(({browseEquipment})=>{
      if(!current()||preview||model?.sheet.id!==sheet.id)return;
      return browseEquipment(()=>model,send);
    });
    if(action==='mutagen')return import('./mutagen-dialog.mjs').then(({mutagenDialog})=>{
      if(current()&&model?.sheet.id===sheet.id)mutagenDialog(model,send);
    });
    if(action==='style')return import('./style-chooser.mjs').then(({chooseStyle})=>{
      if(current()&&model?.sheet.id===sheet.id)chooseStyle(model,send);
    });
    if (action==='portrait') return editPortrait(model,send,()=>doAction({dataset:{hero:'style'}}));
    if (action==='manage') return manageCustom(model,send);
    if (action==='custom') return editCustom(model,send,button.dataset.list,Number(button.dataset.row),value);
    if(action==='gearStore')return openStoreSpell(model,send,Number(button.dataset.row));
    if(action==='gearUse'||action==='blood')return send({action,row:Number(button.dataset.row),op:value},model,true);
    if (action==='toggle') return quickChange(model,send,button.dataset.list,Number(button.dataset.row),value);
    if (action==='cast') return castSpell(model,send,Number(button.dataset.row),initial=>{
      if (current()&&model?.sheet?.id===sheet.id) adapter.dice(initial);
    },message=>{if(current()&&model?.sheet?.id===sheet.id)tell(message);});
    if (action==='close') return adapter.close();
    if (action==='pop') return popSheet(campaignId,sheet.id);
    if (action==='edit' || action==='beyond') return adapter.edit(action);
    if (action==='dice') return adapter.dice();
    if (action==='heal' || action==='damage') {
      return send({action,amount:number(findInput(stage,'amount'),1)});
    }
    if (action==='inspiration') return send({action,value:!sheet.details?.inspiration});
    if (action==='shortRest' || action==='longRest') {
      const before=model;
      return reviewRest(before,action==='longRest',choice=>send(choice,before));
    }
    if (action==='slot' || action==='pact' || action==='feature') {
      const row=Number(button.dataset.row),level=Number(button.dataset.level);
      const item=action!=='feature'?slotValue(sheet,level,action==='pact'):sheet.details?.features?.[row];
      if (!item) throw Error('This counter has changed. Reopen the sheet.');
      const spent=(action!=='feature'?item.used:item.uses) ?? 0;
      const cost=action==='feature'&&button.dataset.cost==='2'?2:1;
      const n=spent+(Number(index)<spent?-1:cost);
      return send({action,...(action!=='feature'?{level}:{row,name:item.name}),value:n});
    }
  }
  stage.onclick=async event=>{
    let button=event.target.closest('button[data-hero],[role=button][data-hero]');
    if (!button&&!event.target.closest('button,input,select,a,textarea,summary,[data-do]')&&!window.getSelection()?.toString()) {
      button=event.target.closest('.hs-attack,.hs-item,[data-open-detail]')?.querySelector('[data-hero="inspect"],[data-hero="info"],[data-hero="companion"]');
    }
    if (!button || button.disabled) return;
    event.preventDefault();
    try { await doAction(button); } catch(error) {tell(error.message,true);}
  };
  stage.onkeydown=event=>{
    const active=event.target;
    if (active.matches('[role=button][data-hero]')&&['Enter',' '].includes(event.key)) {
      event.preventDefault();active.click();return;
    }
    if (active.matches('[role=tab]') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault();
      const buttons=[...stage.querySelectorAll('[role=tab]')], index=buttons.indexOf(active);
      buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:
        (index+buttons.length+(event.key==='ArrowRight'?1:-1))%buttons.length].click();
      return;
    }
    if (!active.dataset.hpInput) return;
    if (event.key==='Enter') {
      event.preventDefault();
      if (active.dataset.hpInput==='amount') stage.querySelector('[data-hero=damage]')?.click();
      else active.blur();
    } else if (event.key==='Escape') {
      event.preventDefault();event.stopPropagation();
      active.value=active.defaultValue;active.blur();
    }
  };
  stage.addEventListener('focusin',event=>{
    if (event.target.dataset.hpInput) event.target.select();
  });
  stage.addEventListener('focusout',()=>{
    if (deferred && !busy) setTimeout(()=>{if(!busy) paint();},0);
  });
  stage.onchange=event=>{
    const el=event.target, key=el.dataset.hpInput;
    if (el.matches('.hs-filters input')) {
      if (el.closest('.hs-bio')) originFilter=el.value;
      else filter=el.value;
      paint(true);
      stage.querySelector('.hs-filters input:checked')?.focus({preventScroll:true});
      return;
    }
    if (preview || !Object.hasOwn(hpKey,key) || el.value===el.defaultValue) return;
    try {
      const value=number(el,key==='temporary'?0:undefined);
      if (busy) {el.value=el.defaultValue;tell('Saving your last change…');return;}
      void send({action:hpKey[key],value}).catch(error=>tell(error.message,true));
    } catch { el.value=el.defaultValue;tell('Enter a whole number between 0 and '+el.max+'.',true); }
  };
  paint();
  return {paint, current, tell, get tab(){return tab;}};
}
