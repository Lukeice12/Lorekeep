import {h, icon, input} from './shared.mjs';
import {portrait} from './interiors/people.mjs';
import {sheetExpected} from './hero-actions.mjs';
import {heroSheet} from './hero-sheet.mjs';

// Windows exchange invalidation signals only. Each one must be authorized on
// its own connection before it can read any character or combat data.
let channel;
export function listenToSheets(refresh) {
  if (typeof BroadcastChannel==='undefined') return;
  channel=new BroadcastChannel('lorekeep-sheet-change');
  channel.onmessage=event=>{ if (event.data==='changed') refresh(); };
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

function reviewRest(name,long,apply) {
  const dialog=document.createElement('dialog');
  dialog.className='rest-review';
  dialog.setAttribute('aria-label',long?'Long rest':'Short rest');
  dialog.innerHTML='<form><div class="modal-head"><h2>'+(long?'Long rest':'Short rest')+'</h2>'+
    '<button type="button" aria-label="Close" class="ico subtle">'+icon('X')+'</button></div>'+
    '<div class="modal-body stack"><b>'+h(name)+'</b>'+
    (long ? '<p>Restore HP and spell slots, clear temporary HP and death saves, and reduce exhaustion by one.</p>' :
    input('heal','HP recovered from Hit Dice',0,'type="number" autofocus required min="0" max="9999999"')+
    '<p>Enter the total healing you rolled. Short rests leave your spell slots unchanged.</p>')+
    '<small>This ends concentration for this character only. Adjust Hit Dice and class features separately.</small></div>'+
    '<div class="modal-foot"><button type="button">Cancel</button><button type="submit" class="gold">Finish rest</button></div></form>';
  document.body.append(dialog);
  for (const button of dialog.querySelectorAll('button[type=button]')) button.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  dialog.onsubmit=event=>{
    event.preventDefault();
    const action=long?{action:'longRest'}:{action:'shortRest',amount:Number(dialog.querySelector('input').value)};
    dialog.close();
    apply(action);
  };
  dialog.showModal();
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
  let tab=adapter.initialTab || 'actions', model, signature='', busy=false, noticeTimer, deferred=false, amount='', filter='all';
  const stage=document.createElement('div'), status=document.createElement('div');
  stage.className='hero-stage';
  status.className='hero-status';
  status.setAttribute('role','status');
  root.replaceChildren(stage,status);
  const current=()=>stage.isConnected && root.contains(stage);
  function tell(message,bad=false) {
    clearTimeout(noticeTimer);
    status.classList.toggle('bad',bad);
    status.textContent=message;
    noticeTimer=setTimeout(()=>{status.textContent='';},bad?6500:2400);
  }
  function paint(force=false,tabSwitch=false) {
    if (!current()) return;
    const next=adapter.read();
    if (!next?.sheet) {adapter.missing();return;}
    const {sheet,actor,extra='',combatAction=''}=next;
    const fingerprint=JSON.stringify([sheet,actor,extra,combatAction,tab]);
    if (!force && fingerprint===signature) return;
    const editing=document.activeElement;
    if (!force && stage.contains(editing) && editing.matches('input[data-hp-input]') && editing.value!==editing.defaultValue) {
      deferred=true;return;
    }
    const focusKey=stage.contains(editing) ? editing.dataset.hpInput : '';
    const top=stage.scrollTop, content=stage.querySelector('.hs-content'), inner=content?.scrollTop || 0;
    const tabsLeft=stage.querySelector('.hs-tabs')?.scrollLeft || 0;
    const checked=stage.querySelector('.hs-filters input:checked');
    if (checked) filter=checked.value;
    amount=findInput(stage,'amount')?.value ?? amount;
    model=next;
    signature=fingerprint;
    deferred=false;
    const pool=actor || sheet.resources || sheet.vitals || {};
    const maxHp=actor?.maxHp ?? sheet.maxHp;
    stage.innerHTML=heroSheet(sheet,{
      ...pool,hp:pool.hp ?? maxHp,maxHp,temporary:pool.temporary??0,ac:actor?.ac??sheet.ac,
      live:!!actor,preview,locked:!!next.locked,player,popped,portrait:portrait(sheet),
      tab,extra,combatAction,
    });
    if (popped) document.title=sheet.name+' · Lorekeep';
    const adjust=findInput(stage,'amount');
    if (adjust) adjust.value=amount;
    for(const option of stage.querySelectorAll('.hs-filters input')) if(option.value===filter) option.checked=true;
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
  async function send(action,source=model) {
    if (!current() || preview) return;
    if (busy) return tell('Saving your last change…');
    const {sheet,actor}=source;
    if (sheet.id!==model?.sheet.id) return;
    busy=true;
    stage.setAttribute('aria-busy','true');
    const pending=setTimeout(()=>tell('Saving…'),300);
    try {
      await adapter.request('/api/sheet/play','POST',{
        ...(player?{}:{campaignId}),characterId:sheet.id,...action,expected:sheetExpected(sheet,action,actor),
      });
      sheetsChanged();
      if (['damage','heal'].includes(action.action) && findInput(stage,'amount')) findInput(stage,'amount').value='';
      await adapter.refresh();
      if (!current()) return;
      paint(true);
      if (action.action.endsWith('Rest')) tell('Rest completed');
      else status.textContent='';
    } catch (error) {
      if (!current()) return;
      try { await adapter.refresh(); } catch { /* Keep the last confirmed state. */ }
      if (!current()) return;
      paint(true);
      tell(error.message==='Failed to fetch'?'Connection lost. Check the sheet before trying again.':error.message,true);
    } finally {clearTimeout(pending);busy=false;stage.removeAttribute('aria-busy');}
  }
  function doAction(button) {
    const {hero:action,value,index}=button.dataset;
    if (action==='tab') {tab=value;paint(true,true);return;}
    if (preview || !current()) return;
    const {sheet}=model;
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
      return reviewRest(sheet.name,action==='longRest',choice=>send(choice,before));
    }
    if (action==='slot' || action==='feature') {
      const row=Number(button.dataset.row),level=Number(button.dataset.level);
      const item=action==='slot'?sheet.details?.slots?.[level]:sheet.details?.features?.[row];
      if (!item) throw Error('This counter has changed. Reopen the sheet.');
      const spent=(action==='slot'?item.used:item.uses) ?? 0;
      const n=spent+(Number(index)<spent?-1:1);
      return send({action,...(action==='slot'?{level}:{row,name:item.name}),value:n});
    }
  }
  stage.onclick=async event=>{
    const button=event.target.closest('button[data-hero]');
    if (!button || button.disabled) return;
    event.preventDefault();
    try { await doAction(button); } catch(error) {tell(error.message,true);}
  };
  stage.onkeydown=event=>{
    const active=event.target;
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
    if (preview || !Object.hasOwn(hpKey,key) || el.value===el.defaultValue) return;
    try {
      const value=number(el,key==='temporary'?0:undefined);
      if (busy) {el.value=el.defaultValue;tell('Saving your last change…');return;}
      void send({action:hpKey[key],value});
    } catch { el.value=el.defaultValue;tell('Enter a whole number between 0 and '+el.max+'.',true); }
  };
  paint();
  return {paint, current, tell, get tab(){return tab;}};
}
