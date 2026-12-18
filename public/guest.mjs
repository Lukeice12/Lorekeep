import { $, h, btn, icon, input, field, opt, select, types, findEntries, empty } from './shared.mjs';
import { request } from './store.mjs';
import { openDice, sheetThrow, closeDice } from './dice-tray.mjs';
import { mountHero, sheetLocation, listenToSheets, sheetsChanged } from './hero-runtime.mjs';
import { clipboard } from './hosting.mjs';
import { connectToTable, inTableApp, returnToApp } from './app-guest.mjs';
import { beyondLink, beyondURL, scoreFields, readSheet, abilities, quickFields,
  quickSummary, playbookFrom, bindPDFReview } from './characters.mjs';
import { applyChanges } from './changes.mjs';
import { legacyCards } from './legacy-cards.mjs';
import { partyPage, partyDialog, paintMarks, mapDialog, readyCard, objectives } from './guest-party.mjs';
import { speciesInput, raceField, bindSpecies } from './species.mjs';
import { attackFields, attacksFrom, bindAttackFields } from './attack-fields.mjs';
import { detailFields, detailsFrom } from './sheet-details.mjs';
import { beyondFields, beyondStatus, bindBeyond, linkFrom, vitalsFields, vitalsFrom } from './beyond-ui.mjs';
import { portrait, faceChoices } from './interiors/people.mjs';
import { atlas, bindAtlas, camera } from './atlas.mjs';
import { builderState, mountBuilder } from './interiors/editor.mjs';
import { interactionKinds } from './interiors/object-actions.mjs';
import { tacticalTools } from './interiors/tactics.mjs';
import { showAtmosphere } from './atmosphere.mjs';
import { badge, mini } from './records.mjs';
import { nameLimit, playerNpcTags } from './npc-tags.mjs';
import { rollKinds, skills, parseAvrae, commandFor } from './rolls.mjs';

const root = $('#shell'),
  modal = $('#modal');
const params = new URLSearchParams(location.hash.slice(1));
const preview = params.has('preview') && params.has('campaign');
const sheetRoute=sheetLocation(location.hash,true);
let myHero;
const spectating = () => me?.role === 'spectator';
let follow = 'dm', seenCamera, tokenFocus, queuedRefresh = false;
const write = (...args) => {
  if (preview || spectating()) throw Error('This view is read-only.');
  return request(...args);
};
let me,
  npcTags,
  data,
  tab = 'sheet',
  pageAPI,
  previousScene,
  view,
  etag,
  checking = false,
  sequence = 0;
let filter = '',
  timer,
  toast,
  sessionCheck,
  terminal = false;
const brand = `<div class="brand"><img src="/mark.svg" width="32" alt=""><b>Lorekeep</b></div>`;
const href = (url, label, ic = 'ArrowUpRight') =>
  `<a class="sheet-link" href="${h(url)}" target="_blank" rel="noopener noreferrer">${icon(ic, 16)}${h(label)}</a>`;
const signed = (n) => (n == null ? '—' : (n >= 0 ? '+' : '') + n);
const discord = () => (data.discord ? href(data.discord, 'Open dice channel', 'MessageCircle') : '');
const tell = (message) => {
  clearTimeout(toast);
  const el = $('#status');
  el.textContent = message;
  el.classList.add('show');
  toast = setTimeout(() => el.classList.remove('show'), 3200);
};
function showMessage(message) {
  const formError = $('.form-error', modal);
  if (modal.open && formError) {
    formError.textContent = message;
    formError.hidden = false;
  } else tell(message);
}
function close() {
  modal.close();
  modal.innerHTML = '';
  delete modal.dataset.entry;
}
function openPartyForm(title, content, submit, send) {
  panel(title,content,submit);
  const form=$('form',modal), button=$('[type=submit]',form);
  form.onsubmit=async e=>{
    e.preventDefault();
    if (button.disabled) return;
    button.disabled=true;
    try {
      await send(Object.fromEntries(new FormData(form)));
      if (form.isConnected) close();
    } catch (error) { showMessage(error.message); }
    finally { button.disabled=false; }
  };
}
async function sendParty(command) {
  await write('/api/party','POST',command);
  if (checking) queuedRefresh=true;
  else await refresh();
}
function panel(title, content, submit = '') {
  modal.innerHTML = `<form><div class="modal-head"><h2>${h(title)}</h2>${btn('close', 'X', '', '', 'subtle', 'Close')}</div>
  <div class="modal-body stack">${content}<div class="form-error" role="alert" hidden></div></div>
  ${submit ? `<div class="modal-foot">${btn('close', '', 'Cancel', '', 'subtle')}<button class="gold" type="submit">${h(submit)}</button></div>` : ''}</form>`;
  if (!modal.open) modal.showModal();
  $('.modal-body', modal).scrollTop = 0;
}

function welcome(invite, message = '') {
  document.body.dataset.guest = 'welcome';
  if (inTableApp) {
    root.innerHTML=`<article class="welcome lobby-gate"><div class="welcome-art">${brand}</div><div class="stack">
    <small class="caps">Guest table</small><h1>Can’t open the table</h1>
    <p role="alert">${h(message || 'Ask your host for the current join code or a new invitation.')}</p>
    <button type="button" id="again">${icon('RefreshCw')} Try again</button>
    <button type="button" class="subtle" data-return>${icon('DoorOpen')} Return to Lorekeep</button></div></article>`;
    $('#again').onclick=()=>location.reload();
    $('[data-return]',root).onclick=returnToApp;
    return;
  }
  root.innerHTML = `<article class="welcome"><div class="welcome-art">${brand}</div><div class="stack">
  <small class="caps">Private table</small><h1>${invite ? 'You’re invited' : 'Join a table'}</h1>
  <p>${h(message || (invite ? 'Join your group with the role your host assigned. You can bring a D&D Beyond character once you’re in.' : 'Ask your host for a personal invitation. Open the link in your browser on this device.'))}</p>
  ${invite ? '<button type="button" class="gold" id="accept">' + icon('DoorOpen') + 'Join table</button><small>This link works once. Joining replaces any active seat in this browser.</small>' : '<button type="button" id="again">' + icon('RefreshCw') + 'Check connection</button>'}
  <small class="join-error" role="alert"></small></div></article>`;
  if (!invite) {
    $('#again').onclick = () => location.reload();
    return;
  }
  $('#accept').onclick = async (e) => {
    e.target.closest('button').disabled = true;
    try {
      await request('/api/join', 'POST', { token: invite });
      location.replace('/');
    } catch (error) {
      $('.join-error').textContent = error.message;
      $('#accept').disabled = false;
    }
  };
}
function expire() {
  if (terminal) return;
  closeDice(true);
  terminal = true;
  showAtmosphere(null);
  clearInterval(timer);
  sequence++;
  pageAPI?.cleanup?.();
  document.body.replaceChildren();
  location.reload();
}
async function checkSession() {
  if (sessionCheck || terminal) return;
  sessionCheck = true;
  try {
    if (preview) return await refresh();
    const res = await fetch('/api/session', { signal: AbortSignal.timeout(6000) });
    if ([401, 403, 410].includes(res.status)) return expire();
    if (!res.ok) throw Error('Table unavailable.');
    const next = await res.json();
    if (me.id !== next.id || me.role !== next.role || me.campaignId !== next.campaignId) return expire();
    if (me.role !== 'dm') await refresh();
    if (!terminal && document.body.classList.contains('disconnected')) {
      document.body.classList.remove('disconnected');
      $('#offline-notice')?.remove();
      tell('Reconnected to the table');
    }
  } catch (e) {
    if (e.status === 401 || e.status === 403) return expire();
    if (terminal) return;
    document.body.classList.add('disconnected');
    if (!$('#offline-notice')) {
      const notice = document.createElement('div');
      notice.id = 'offline-notice';
      notice.textContent = 'Connection lost. Trying to reconnect…';
      if (inTableApp) {
        notice.innerHTML='<div class="stack"><b>Connection lost. Trying to reconnect…</b><small>If the host reopened the table, ask for a new code.</small><button type="button">Return to Lorekeep</button></div>';
        $('button',notice).onclick=returnToApp;
      }
      document.body.append(notice);
    }
  } finally {
    sessionCheck = false;
  }
}
function connection(online) {
  const badge = $('.visitor-status');
  if (badge) {
    badge.textContent = online ? 'Live' : 'Reconnecting';
    badge.classList.toggle('away', !online);
  }
}
async function refresh() {
  if (checking || terminal) return;
  const n = ++sequence;
  checking = true;
  try {
    const r = await fetch(preview?'/api/room':sheetRoute?'/api/sheet/mine':'/api/table', {
      signal: AbortSignal.timeout(10000),
      ...(preview ? {method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'preview',id:params.get('preview'),campaignId:params.get('campaign')})}
        : {headers:etag ? { 'If-None-Match': etag,'X-Lorekeep-Delta':'1' } : {}}),
    });
    if (terminal || n !== sequence) return;
    if (preview && !r.ok) {
      terminal=true;clearInterval(timer);pageAPI?.cleanup?.();showAtmosphere(null);
      if (modal.open) close();
      return welcome('','This preview has ended. Reopen it from Play together.');
    }
    if ([401, 403].includes(r.status)) return expire();
    connection(true);
    if (r.status === 304) return;
    if (!r.ok) throw Error('Connection interrupted.');
    const payload = await r.json();
    if (terminal || n !== sequence) return;
    let incoming=payload;
    if (preview) {
      if (me && me.role!==payload.role) return expire();
      me={id:payload.id,name:payload.name,role:payload.role};
      document.body.dataset.guest=me.role;
      document.body.classList.remove('disconnected');
      $('#offline-notice')?.remove();
      incoming=payload.view;
    } else if (payload.edits) {
      try {
        if (payload.base!==etag || !data) throw Error();
        incoming=applyChanges(data,payload.edits);
      } catch {
        etag=null;
        queuedRefresh=true;
        return;
      }
    }
    etag = r.headers.get('etag');
    const previous=data, first = !previous;
    // Applying a sparse delta preserves unchanged references. Keep open
    // details, scroll positions and loaded handout images during camera pans.
    const changed = (...fields) => fields.some(key=>previous?.[key]!==incoming[key] &&
      JSON.stringify(previous?.[key])!==JSON.stringify(incoming[key]));
    if (first) tab = !sheetRoute && (incoming.sheet || spectating()) ? 'table' : 'sheet';
    if (data && data.sheet?.id !== incoming.sheet?.id) {
      closeDice(true);
      myHero=null;
      document.querySelector('.rest-review')?.close();
      for(const dialog of document.querySelectorAll('.hc-dialog, .character-builder'))dialog.close();
      if (tab==='sheet') $('.guest-body')?.replaceChildren();
      if (modal.open) close();
    }
    if (!first && incoming.ready && incoming.ready.id!==data.ready?.id) tell(incoming.ready.prompt+' · Open Party to respond');
    if (!first && incoming.handouts?.[0]?.id && incoming.handouts[0].id!==data.handouts?.[0]?.id)
      tell('New handout · '+incoming.handouts[0].title);
    const bring = !first && incoming.camera?.bring && incoming.camera.id!==data.camera?.id;
    data = incoming;
    if (sheetRoute) {
      if (first) {
        document.body.classList.add('hero-window');
        root.innerHTML='<div class="guest-body"></div>';
      }
      showSheet();
      return;
    }
    if (modal.open && modal.dataset.entry && changed('entries')) {
      const current = e => e.id === modal.dataset.entry;
      if (JSON.stringify(previous.entries.find(current)) !== JSON.stringify(data.entries.find(current)))
        detail(modal.dataset.entry);
    }
    if (first) layout();
    else if (bring && tab!=='table' && !modal.open) showTab('table');
    else if (tab === 'table') {
      if (payload.edits?.every(([path])=>path[0]==='camera')) syncCamera();
      else showTable(true);
    }
    else if (tab === 'sheet' && changed('campaign','sheet','legacy','combat','turn','resources','discord')) showSheet();
    else if (tab === 'codex' && changed('entries')) showResults();
    else if (tab === 'discord' && changed('discord','rolls','sheet')) renderDiscordLinks();
    else if (tab === 'party' && changed('campaign','market','handouts','messages','trades','ready')) showParty();
    else if (tab === 'market' && changed('market')) showMarket();
    flagRequests();
    if(data.objectReply && data.objectReply.id!==previous?.objectReply?.id)
      showObjectReply(data.objectReply);
  } finally {
    checking = false;
    if (queuedRefresh && !terminal) {
      queuedRefresh=false;
      refresh().catch(error=>showMessage(error.message));
    }
  }
}
const tabs = [
  ['table', 'Map', 'Table'],
  ['sheet', 'BookUser', 'Character'],
  ['codex', 'BookOpen', 'Codex'],
  ['party', 'UsersRound', 'Party'],
  ['market', 'Gem', 'Market'],
  ['discord', 'MessageCircle', 'Discord'],
];
function layout() {
  document.title = data.campaign + ' · Lorekeep';
  root.innerHTML = `<div class="guest-head">${brand}<div class="seat"><b>${h(me.name)}</b><small>${preview?'Read-only preview · ':''}${spectating()?'Spectator':'Player'}</small></div><small class="visitor-status">Live</small>${preview?'':btn('logout', 'DoorOpen', '', '', 'subtle', 'Sign out')}</div>
  <div class="guest-nav">${tabs.filter(([k])=>!spectating() || ['table','codex'].includes(k)).map(([k, ic, title]) => btn('tab', ic, title, k)).join('')}${spectating() || preview ? '' : btn('dice','Dices','Dice')}</div>
  <div class="guest-body"></div>`;
  showTab(tab);
}
function showTab(next) {
  if (sheetRoute) return showSheet();
  tab = next;
  if (tab !== 'table') showAtmosphere(null);
  pageAPI?.cleanup?.();
  pageAPI = null;
  for (const el of root.querySelectorAll('[data-do=tab]')) el.classList.toggle('on', el.dataset.id === tab);
  const content = $('.guest-body');
  content.innerHTML = '';
  content.scrollTop = 0;
  if (tab === 'sheet') showSheet();
  if (tab === 'table') showTable(false);
  if (tab === 'codex') {
    content.innerHTML = `<article class="wide narrow visitor-codex"><small class="caps">${h(data.campaign)}</small><h1>Shared codex</h1>
    ${npcTags && me.campaignId ? `<details class="private-names">
      <summary>My private NPC names</summary>
      <small>Joining at a new address next time? Download your names before leaving. Restore them from the same remembered seat. Existing names stay as they are.</small>
      <div class="row wrap"><button type="button" id="names-download">Download names</button>
      <button type="button" id="names-restore">Restore names</button><input id="names-file" type="file" accept=".json,application/json" hidden></div>
      <small>Keep the file private. Anyone with the file can read the names. It stays on your device.</small>
    </details>` : ''}
    <div class="filter-input">${icon('Search')}<input type="search" id="filter" value="${h(filter)}" placeholder="Find a person, place or story…" aria-label="Search shared entries"></div><div id="shared-list"></div></article>`;
    if ($('#names-file')) bindNameFiles();
    $('#filter').oninput = (e) => {
      filter = e.target.value;
      showResults();
    };
    showResults();
  }
  if (tab === 'discord') showDiscord();
  if (tab === 'market') showMarket();
  if (tab === 'party') showParty();
}
function bindNameFiles() {
  const picker=$('#names-file');
  $('#names-download').onclick=()=>{
    if(!npcTags.names.size)return tell('No private names to download yet.');
    const url=URL.createObjectURL(new Blob([npcTags.backup()],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='lorekeep-private-names.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  $('#names-restore').onclick=()=>picker.click();
  picker.onchange=async()=>{
    const file=picker.files[0];
    picker.value='';
    if(!file)return;
    if(file.size>4*1024*1024)return tell('Choose a private names file under 4 MB.');
    try {
      const text=await file.text();
      if(terminal||!picker.isConnected)return;
      const added=npcTags.restore(text);
      refreshNames();
      tell(added?'Private names restored · '+added:'No new names to restore.');
    } catch (error) { tell(error.message); }
  };
}
function showParty() {
  $('.guest-body').innerHTML=partyPage(data);
}
let offerToOpen='';
async function showMarket() {
  try {
    const { mountMarket } = await import('./treasury.mjs');
    if (terminal || tab !== 'market') return;
    const offer=offerToOpen;
    offerToOpen='';
    const market=offer && data.market?{...data.market,shops:data.market.shops.slice().sort((a,b)=>
      Number(b.id===offer)-Number(a.id===offer))}:data.market;
    mountMarket($('.guest-body'), market, async (payload) => {
      const current = await write('/api/market', 'POST', payload);
      if (!terminal && data.sheet?.id === current.characterId) {
        sequence++;
        etag = null;
        data.market = current;
      }
      return current;
    });
  } catch (e) { tell(e.message); }
}
function showObjectReply(reply) {
  if(terminal||spectating()||preview)return;
  const hero=data.sheet?.id,scene=JSON.stringify(data.sceneRef);
  const display=()=>{
    if(terminal||hero!==data.sheet?.id||scene!==JSON.stringify(data.sceneRef))return;
    if(reply.read)return panel(reply.read.title,'<article class="prose" style="white-space:pre-wrap;overflow-wrap:anywhere">'+
      h(reply.read.text)+'</article>');
    if(reply.market) {
      if(!data.market?.shops.some(row=>row.id===reply.market))return tell('This offer is no longer available.');
      offerToOpen=reply.market;
      return showTab('market');
    }
    tell(reply.message);
  };
  if(modal.open)modal.addEventListener('close',display,{once:true});
  else display();
}
async function prepareObject(o,send) {
  if(preview||spectating())return tell('This view is read-only.');
  const scene=data.sceneRef,level=data.scene.interiors[0].floors[0];
  const token=level.objects.find(t=>t.id===level.control?.tokenId);
  if(!token||level.control.pending)return;
  const info=await write('/api/move','POST',{bid:scene.bid,fid:scene.fid,tokenId:token.id,
    request:{action:'inspect',objectId:o.id,fromX:token.x,fromY:token.y}});
  if(terminal||tab!=='table'||data.scene?.interiors?.[0]?.floors[0]!==level||modal.open)return;
  const labels={short:'Short rest',long:'Long rest',sit:'Sit down',stand:'Stand up',extinguish:'Extinguish light'};
  const choices=o.canExtinguish?[...info.choices,'extinguish']:info.choices;
  const form=(info.detail?'<p>'+h(info.detail)+'</p>':'')+
    (choices.length>1?select('choice','Action',choices.map(k=>opt(k,labels[k]||interactionKinds[k])).join('')):'')+
    (info.kind==='puzzle'?input('answer','One symbol or a comma-separated sequence','','autofocus maxlength="500"'):'')+
    (info.approval?'<small>Your DM reviews this action before it takes effect.</small>':'');
  openPartyForm(info.title,form,choices.length>1?'Continue':info.approval?'Ask DM':labels[choices[0]]||'Use object',async values=>{
    const choice=values.choice||choices[0];
    if(choice==='extinguish')return send({action:'extinguish',lightId:o.id});
    const command={action:'interact',objectId:o.id,ticket:info.ticket,choice};
    if(info.kind==='puzzle'){
      command.answer=values.answer.trim();
      if(!command.answer)throw Error('Enter at least one symbol.');
    }
    await send(command);
  });
}
function showResults() {
  // Search private names alongside public descriptions without changing the table data.
  const entries = !npcTags?.names.size ? data.entries : data.entries.map(e => {
    const tag = e.type === 'npc' && npcTags.names.get(e.id);
    return tag ? { ...e, tag, summary: (e.summary || '') + ' ' + tag } : e;
  });
  const list = findEntries(entries, filter, true);
  $('#shared-list').innerHTML =
    list.map(e => e.tag
      ? `<button type="button" class="mini" data-do="detail" data-id="${h(e.id)}">${badge(e)}
          <span><b>${h(e.name)}</b><small class="private-tag">${icon('Tag', 13)} ${h(e.tag)}</small></span>${icon('ChevronRight', 15)}</button>`
      : mini(e)).join('') ||
    empty(
      'BookOpen',
      filter ? 'No matches' : 'Nothing shared yet',
      filter ? 'Try a different name.' : 'Your DM can share descriptions here.',
    );
}
function refreshNames() {
  if (tab === 'codex') showResults();
  if (tab === 'table') pageAPI?.refresh?.();
}
function detail(id) {
  const e = data.entries.find((a) => a.id === id);
  if (!e) {
    close();
    return;
  }
  const editable = e.type === 'npc' && npcTags;
  const name = editable && npcTags.names.get(id);
  const draft = modal.dataset.entry === id ? $('#npc-tag', modal)?.value : undefined;
  modal.dataset.entry = id;
  panel(
    e.name,
    `<div class="row caps">${icon(types[e.type][2])}${h(types[e.type][0])}</div>
     ${editable ? `<section class="npc-tag-editor">
       <label class="field" for="npc-tag"><span>${icon('Tag', 15)} My private name tag</span>
         <input id="npc-tag" value="${h(draft ?? name)}" maxlength="${nameLimit}" placeholder="Name or nickname"
           autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="npc-tag-note">
       </label>
       <small id="npc-tag-note">Only you see this name. It stays in this ${inTableApp?'app':'browser'} for this seat and address.${location.hostname.endsWith('.trycloudflare.com')?' Download your names from Codex before the table closes.':''}</small>
       <div class="row wrap">
         <button type="submit" class="gold">${icon('Check', 16)} Save name</button>
         ${name ? '<button type="button" class="subtle" id="remove-npc-tag">Remove name</button>' : ''}
       </div>
     </section>` : ''}
     <p class="prose">${h(e.summary || 'No description yet.')}</p>${objectives(e)}`,
  );
  if (!editable) return;
  function saveName(value) {
    if (terminal || !modal.open || modal.dataset.entry !== id) return;
    try {
      npcTags.save(id, value);
    } catch (error) {
      return showMessage(error.message);
    }
    close();
    refreshNames();
    tell(value === null ? 'Private name removed' : 'Private name saved');
  }
  $('form', modal).onsubmit = event => {
    event.preventDefault();
    saveName($('#npc-tag', modal).value);
  };
  $('#remove-npc-tag', modal)?.addEventListener('click', () => saveName(null));
}
function live() {
  const fight = data.combat;
  if (!fight) return '';
  const turn = fight.order.find((a) => a.active);
  return `<section class="live-order"><div class="row wrap"><small class="caps">Round ${fight.round}</small><b>${turn?.mine ? 'Your turn' : turn ? h(turn.name) + '’s turn' : 'Waiting for the DM'}</b></div>
  <div class="turns">${fight.order.map((p) => `<span class="${p.active ? 'now' : ''}">${h(p.name)}${p.mine ? ' · You' : ''}</span>`).join('')}</div>
  ${data.turn ? `<small>${data.turn.left} / ${data.turn.speed} ft left · ${[data.turn.action && 'Action',data.turn.bonus && 'Bonus',data.turn.reaction && 'Reaction'].filter(Boolean).join(' · ') || 'Actions spent'}
    ${data.turn.strictTurn && !data.turn.active?' · Wait for your turn':''}${data.turn.strictMovement?' · Movement enforced':''}</small>`:''}</section>`;
}
const stats = () => {
  const s = data.sheet;
  if (!s) return '';
  const hp = data.combat?.own;
  return `<div class="player-stats">${[
    [hp ? 'Live HP' : data.resources ? 'Current HP' : 'Max HP', hp ? hp.hp + ' / ' + hp.maxHp : data.resources ? [data.resources.hp,s.maxHp].filter(n=>n!=null).join(' / ') : s.maxHp],
    ['AC', hp?.ac ?? s.ac],
    ['Initiative', signed(s.initiativeBonus)],
    ['Perception', s.passive],
    ['Speed', s.speed],
    ['Proficiency', signed(s.proficiency)],
    ...(data.resources?.temporary ? [['Temp HP',data.resources.temporary]] : []),
    ...(data.resources?.exhaustion ? [['Exhaustion',data.resources.exhaustion]] : []),
    ...(data.resources?.hp === 0 ? [['Death saves',(data.resources.success || 0)+' ✓ · '+(data.resources.failure || 0)+' ×']] : []),
  ]
    .map(([key, v]) => `<div><small>${key}</small><strong>${h(v ?? '—')}</strong></div>`)
    .join('')}</div>`;
};
function hero() {
  const s = data.sheet;
  return s
    ? `<div class="hero-name">${portrait(s)}<div><small class="caps">${h(s.species || 'Adventurer')}</small><h2>${h(s.name)}</h2><p>${h(s.classLevel || 'Player character')}</p></div></div>`
    : '';
}
function ownToken() {
  const floor=data.scene?.interiors?.[0]?.floors[0];
  if (!floor || !data.sheet || spectating()) return;
  return floor.objects.find(o=>o.kind==='token' && o.entryId===data.sheet.id &&
    (!floor.control || floor.control.tokenId===o.id));
}
function syncCamera(force=false) {
  const {scene,camera:cam}=data;
  const token=ownToken(), point=token && JSON.stringify([token.id,token.x,token.y]);
  // A one-time regroup temporarily wins over personal follow, until this
  // character moves again. Never centre on a stale or hidden token.
  const bring=cam?.bring && seenCamera!==cam.id;
  if (!token) tokenFocus=null;
  if (cam && (bring || (follow==='dm' && (force || seenCamera!==cam.id)))) {
    seenCamera=cam.id;
    if (bring) tokenFocus=point;
    if (scene?.display==='interior') pageAPI?.jump?.(cam.cx,cam.cy,cam.px);
    else if (scene && view) {
      Object.assign(view.cam,{cx:cam.cx,cy:cam.cy,zoom:cam.zoom,fit:cam.fit});
      pageAPI?.draw?.();
    }
  } else if (follow==='token' && token && (force || point!==tokenFocus)) {
    tokenFocus=point;
    pageAPI?.jump?.(token.x,token.y);
  }
  paintMarks($('#table-map'),data,pageAPI?.camera?.());
}
function showTable(update) {
  const scene = data.scene,
    content = $('.guest-body');
  const key = JSON.stringify(data.sceneRef);
  const changed = previousScene !== key;
  previousScene = key;
  if (!update || !$('#table-map')) {
    content.innerHTML = `<div class="player-table"><section class="player-stage"><div class="scene-title"></div><div id="table-map"></div></section><div class="table-rail"></div></div>`;
  }
  const side = $('.table-rail');
  side.innerHTML = `<small class="caps">${h(data.campaign)}</small>${readyCard(data)}${live()}
    ${scene ? `<div class="row wrap">${btn('followCamera','Focus',follow==='dm'?'Following DM':'Follow DM','',follow==='dm'?'on':'')}${ownToken()?btn('followToken','LocateFixed',follow==='token'?'Following token':'Follow my token','',follow==='token'?'on':''):''}${spectating()?'':btn('mapNote','MapPinPlus','Pin a note')}</div>`:''}
    ${data.marks.length?`<div class="map-note-list">${data.marks.map(m=>btn('markDetail','MapPin',m.body,m.id,'subtle')).join('')}</div>`:''}
    ${spectating()?'<small>Watching the shared scene and public turns.</small>':
     (data.sheet ? hero() + stats() + `<div class="row wrap">${btn('tab', 'BookUser', 'View sheet', 'sheet')}${beyondLink(data.sheet)}</div>` : btn('edit', 'Plus', 'Add character', '', 'gold'))+
     `<div class="discord-shortcut">${btn('tab','UsersRound','Party · '+data.handouts.length+' handouts','party')}
     ${btn('tab', 'MessageCircle', openRolls() ? 'Roll requests · ' + openRolls() : 'Discord rolls', 'discord', openRolls() ? 'gold' : '')}${discord()}</div>`}`;
  const title = $('.scene-title'),
    box = $('#table-map');
  const sceneString = JSON.stringify(scene);
  if (update && !changed && box.dataset.ready && view?.snapshot === sceneString) return syncCamera();
  if (changed || !view) view = { cam: camera(), player: true, mapId: 'main', builder: builderState() };
  view.snapshot = sceneString;
  pageAPI?.cleanup?.();
  pageAPI = null;
  box.dataset.ready = '1';
  box.replaceChildren();
  box.className = '';
  if (!scene) {
    showAtmosphere(null);
    title.innerHTML = icon('Compass') + ' ' + h(data.campaign);
    box.innerHTML = `<div class="scene-wait"><div>${icon('Map', 34)}<h2>Waiting for a map</h2><p>Your DM can share a region or a building floor here.</p>${btn('tab', 'BookOpen', 'Browse shared entries', 'codex')}</div></div>`;
    return;
  }
  if (scene.display === 'interior') {
    box.className = 'shared-floor';
    view.builder.npcTags = npcTags?.names;
    pageAPI = mountBuilder(
      {
        root: box,
        header: title,
        campaign: () => scene,
        player: true,
        tableKey: true,
        cameraChanged: cam=>paintMarks(box,data,cam),
        mapTools: api => tacticalTools(api),
        interact:prepareObject,
        move: async (payload) => {
          const characterId=data.sheet?.id;
          const result = await write('/api/move', 'POST', payload);
          if (result.pending) tell('Sent to the DM for approval');
          if (checking) queuedRefresh=true;
          await refresh();
          if(payload.request.action==='interact'&&!result.pending&&data.sheet?.id===characterId&&
            data.sceneRef?.bid===payload.bid&&data.sceneRef?.fid===payload.fid)showObjectReply(result);
        },
        detail,
        report: (e) => tell(e.message),
      },
      view.builder,
    );
  } else {
    title.innerHTML = icon('Map') + ' ' + h(scene.name);
    box.innerHTML = atlas(scene, view);
    pageAPI = bindAtlas(scene, view, () => {}, tell);
  }
  showAtmosphere(box, scene.mood, true, scene.display === 'interior' ? 'builder' : 'atlas');
  syncCamera(changed || !update);
}
function showSheet() {
  const s=data.sheet, surface=$('.guest-body');
  if (sheetRoute && s?.id!==sheetRoute.characterId) {
    document.title='Character unavailable · Lorekeep';
    document.querySelector('.rest-review')?.close();
    for(const dialog of document.querySelectorAll('.hc-dialog, .character-builder'))dialog.close();
    surface.innerHTML=empty('BookUser','Character unavailable','Your assignment has changed. Close this window and return to the table.');
    return;
  }
  if (s) {
    if (myHero?.current()) {myHero.paint();return;}
    myHero=mountHero(surface,{
      player:true,popped:!!sheetRoute,preview,request:write,missing:showSheet,
      read:()=>{
        const sheet=data.sheet;
        const actor=data.combat?.own ? {...data.resources,...data.combat.own} : null;
        const extra='<div class="hero-extras"><div class="row">'+beyondLink(sheet)+
          (preview?'':btn('edit','FileUp','Refresh from PDF','pdf'))+'</div>'+
          (sheet.beyondSync?.issue && !preview?beyondStatus(sheet):'')+
          quickSummary(sheet)+legacyCards(data.legacy)+live()+'</div>';
        return {sheet,actor,extra};
      },
      dice:initial=>{
        if (!preview&&!spectating()&&!terminal&&data)
          openDice({scope:me.id,initial,share:body=>sendParty({action:'note',body})});
      },
      edit:mode=>sheetEditor(false,mode==='beyond'?data.sheet?.beyond?'refresh':'import':''),
      refresh: async()=>{
        if (checking) {
          ++sequence;
          while (checking && !terminal) await new Promise(resolve=>setTimeout(resolve,20));
        }
        await refresh();
      },
    });
    return;
  }
  surface.innerHTML=`<article class="wide narrow guest-sheet">
 <div class="player-overline"><small class="caps">${h(data.campaign)}</small><h1>My character</h1></div>
 <section class="sheet-welcome"><div class="sheet-art"></div><div class="stack"><h2>Bring your adventurer</h2><p>Build a character or bring a Lorekeep or D&amp;D Beyond sheet.</p>
 <div class="row wrap">${preview?'':btn('createHero','UserRoundPlus','Create character','','gold')+btn('importCharacter','FileUp','Import Lorekeep file')+btn('beyond','Link','Import character')+btn('rulesLibrary','BookOpen','Rules library')+btn('edit', 'FileUp', 'Import Beyond PDF', 'pdf')+btn('edit', 'BookUser', 'Quick add')}</div>
 <small>Your PDF stays on this device. The reviewed stats are saved to your party with your DM.</small></div></section>
 <div class="party-next"><h3>Already in the party?</h3><p>Your host can assign your existing character under Play together. You’ll see the sheet here automatically.</p></div>
 </article>`;
}
function sheetEditor(showFile,linkMode='') {
  delete modal.dataset.entry;
  const version = data.version;
  const s = data.sheet || {};
  const number = (k, l, min, max) => input(k, l, s[k] ?? '', `type="number" min="${min}" max="${max}"`);
  panel(
    data.sheet ? 'Edit my sheet' : linkMode ? 'Import character' : 'Add my character',
    `${beyondFields(s)}<details class="import-box" ${showFile?'open':''}><summary>Import a PDF instead</summary>
  ${field('Import a fillable PDF · optional', '<input name="file" type="file" accept=".pdf,application/pdf">')}
  <small id="parsed" role="status">Only the fields below are sent. Review them before saving.</small></details>
  ${input('name', 'Character name', s.name, 'required maxlength="250"')}
  <div class="split">${input('classLevel', 'Class and level', s.classLevel, 'maxlength="250" placeholder="Warlock 4"')}${speciesInput(s)}</div>
  <div class="split">${number('maxHp', 'Maximum HP', 1, 99999)}${number('ac', 'Armor class', 0, 999)}</div>
  ${vitalsFields(s,!!data.combat?.own)}
  <div class="split">${number('initiativeBonus', 'Initiative modifier', -999, 999)}${number('passive', 'Passive Perception', 0, 999)}</div>
  <div class="split">${input('speed', 'Speed', s.speed, 'maxlength="250" placeholder="30 ft."')}${number('proficiency', 'Proficiency bonus', -99, 99)}</div>
  ${scoreFields(s)}
  ${detailFields(s)}
  ${raceField(s)}${faceChoices(s, false, true)}
  ${attackFields(s)}
  ${quickFields(s)}
  <small>Your DM can share your character’s name, description and token with the party. Only you and DMs get your sheet details.</small>`,
    'Save sheet',
  );
  const form = $('form', modal),
    upload = form.elements.file,
    submit = $('[type=submit]', form);
  bindSpecies(form);
  bindAttackFields(form);
  bindBeyond(form,write,linkMode);
  let pdf = false;
  if (showFile) upload.focus();
  upload.onchange = async () => {
    if (!upload.files[0]) return;
    submit.disabled = true;
    upload.disabled = true;
    const note = $('#parsed', form);
    note.textContent = 'Reading the sheet locally…';
    try {
      const fields = await readSheet(upload.files[0]);
      delete fields.player;
      const current = fields.attacks ? { ...s, attacks: attacksFrom(Object.fromEntries(new FormData(form))) } : s;
      for (const [k, v] of Object.entries(fields)) {
        if (k === 'scores')
          v.forEach((value, i) => {
            if (value != null) form.elements['stat' + i].value = value;
          });
        else if (k !== 'player' && form.elements.namedItem(k)) form.elements.namedItem(k).value = v;
      }
      form.elements.species.dispatchEvent(new Event('input'));
      form.elements.proficiency.dispatchEvent(new Event('input',{bubbles:true}));
      bindPDFReview(form,current,fields);
      pdf = true;
      note.textContent =
        'Stats imported. ' +
        (fields.attacks ? 'Review attacks and stats below before saving.' :
          'No readable attacks found. Add attacks by hand if needed.') +
        (s.name && fields.name && s.name !== fields.name
          ? ' The name differs from your current character.'
          : '');
    } catch (error) {
      note.textContent = error.message;
    } finally {
      submit.disabled = false;
      upload.disabled = false;
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    const f = new FormData(form);
    const sheet = {};
    sheet.playbook = playbookFrom(Object.fromEntries(f));
    for (const k of ['name', 'beyond', 'species', 'classLevel', 'speed']) sheet[k] = f.get(k).trim();
    if (sheet.beyond && !beyondURL(sheet.beyond))
      return showMessage('Enter a D&D Beyond character link or ID.');
    for (const k of ['maxHp', 'ac', 'passive', 'initiativeBonus', 'proficiency', 'face'])
      sheet[k] = f.get(k) ? Number(f.get(k)) : null;
    sheet.scores = abilities.map((_, i) => (f.get('stat' + i) ? Number(f.get('stat' + i)) : null));
    submit.disabled = true;
    try {
      const values=Object.fromEntries(f);
      sheet.attacks = attacksFrom(values);
      sheet.details = detailsFrom(values);
      sheet.beyondSync = linkFrom(values);
      if (sheet.beyondSync && values.linkPortrait) sheet.beyondPortrait=values.linkPortrait;
      if (f.has('vital.hp')) {
        const stats=vitalsFrom(values);
        if (JSON.stringify(stats)!==JSON.stringify(s.vitals || {})) sheet.vitals=stats;
      }
      const next = await write('/api/sheet', 'PUT', { version, sheet, pdf });
      if (terminal) return;
      ++sequence;
      etag = null;
      data = next;
      sheetsChanged();
      close();
      showTab('sheet');
      tell('Sheet saved to the party');
    } catch (error) {
      showMessage(error.message);
      submit.disabled = false;
    }
  };
}

const commands = Object.entries(rollKinds);
const openRolls = () => data.rolls.filter((r) => r.status === 'Requested').length;
function flagRequests() {
  const party = $('.guest-nav [data-id=party]');
  party?.classList.toggle('has-requests', !!(data.ready && data.ready.answer===null) ||
    data.trades.some(t=>t.status==='Pending' && !t.mine));
  const nav = $('.guest-nav [data-id=discord]');
  if (!nav) return;
  const count = openRolls();
  nav.classList.toggle('has-requests', count > 0);
  nav.setAttribute('aria-label', count ? 'Discord · ' + count + ' pending rolls' : 'Discord');
}
function answerRoll(key) {
  const row = data.rolls.find((r) => r.id === key && r.status === 'Requested');
  if (!row) return tell('This request has closed.');
  const characterId = data.sheet?.id;
  delete modal.dataset.entry;
  panel(rollKinds[row.kind], `<p>${h(row.prompt)}</p>${copyRow(row.command)}
    ${field('Paste Avrae reply · optional', '<textarea rows="3" name="reply" maxlength="12000"></textarea>')}
    ${input('total', 'Final total', '', 'type="number" step="1" min="-9999999" max="9999999" required')}
    <small id="roll-hint">Only the number goes to the DM for review. Pasted text stays on this device.</small>`,
    'Submit result');
  const form = $('form', modal);
  const submit = $('[type=submit]', form);
  if (!preview && !spectating() && row.command.startsWith('!roll ')) {
    const here = document.createElement('button');
    here.type = 'button';
    here.textContent = 'Roll here · ' + row.command.slice(6);
    here.onclick = () => openDice({scope:me.id, initial:{
      formula:row.command.slice(6), title:rollKinds[row.kind], person:data.sheet?.name
    }, useTotal:total=>{ if(form.isConnected) form.elements.total.value=total; }});
    form.elements.total.closest('label').before(here);
  }
  form.elements.reply.oninput = () => {
    const total = parseAvrae(form.elements.reply.value);
    form.elements.total.value = total ?? '';
    $('#roll-hint', form).textContent = total == null
      ? 'No single total found. Enter the final number yourself.'
      : 'Check the number before submitting. Only the total goes to the DM.';
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const rolls = await write('/api/rolls', 'POST', { id: key, total: +form.elements.total.value });
      if (terminal || data.sheet?.id !== characterId) return;
      sequence++;
      etag = null;
      data.rolls = rolls;
      if (form.isConnected) close();
      flagRequests();
      if (tab === 'discord') renderDiscordLinks();
      if (tab === 'table') showTable(true);
      tell('Result submitted for DM review');
    } catch (error) {
      showMessage(error.message);
      submit.disabled = false;
    }
  };
}
function showDiscord() {
  $('.guest-body').innerHTML = `<article class="wide narrow guest-rolls">
 <div class="player-overline"><small class="caps">${h(data.campaign)}</small><h1>Discord rolls</h1></div>
 <div id="dice-links"></div>
 <div id="my-rolls"></div>
 <section class="panel stack"><h2>Prepare a roll</h2><p>Copy a command for Avrae, then paste it in Discord. A plain dice expression also works with your own bot’s prefix.</p>
 ${select('rollKind', 'Roll', commands.map(([id, n]) => opt(id, n, 'initiative')).join(''))}
 <div id="roll-parameter"></div>
 <div id="roll-copy"></div></section>
 <section class="panel stack"><h3>Already using Avrae?</h3><p>Link Discord in your D&amp;D Beyond account. Your DM can use <code>!campaign</code> in Discord to connect a campaign’s rolls. Checks and saves use your active Avrae character.</p>
 ${href('https://avrae.readthedocs.io/en/latest/ddb.html', 'Avrae setup guide')}
 <small>Lorekeep never posts to Discord. You can submit a total here. A host who configures a reader can also check recent dice bot replies in a dedicated channel.</small></section></article>`;
  renderDiscordLinks();
  $('[name=rollKind]').onchange = rollParam;
  rollParam();
}
const copyRow = (cmd) =>
  `<div class="copy-command"><code>${h(cmd)}</code>${btn('copy', 'Copy', 'Copy', cmd)}</div>`;
function renderDiscordLinks() {
  const el = $('#dice-links');
  if (!el) return;
  const s = data.sheet;
  $('#my-rolls').innerHTML = data.rolls.length ? `<section class="panel stack">
    <h2>My roll requests</h2>
    ${data.rolls.map((r) => `<div class="roll-request">
      <div class="row wrap spread"><b>${h(rollKinds[r.kind])}</b><small>${h(r.status)}${r.total == null ? '' : ' · ' + r.total}</small></div>
      ${r.prompt ? '<p>' + h(r.prompt) + '</p>' : ''}
      ${r.status === 'Requested' ? copyRow(r.command) + btn('answerRoll', 'Dices', 'Enter result', r.id, 'gold') : '<code>' + h(r.command) + '</code>'}
    </div>`).join('')}</section>` : '';
  el.innerHTML = `<div class="panel stack"><div class="row wrap spread"><h3>${h(s?.name || 'Your group')}</h3>${discord()}</div>
 ${s?.beyond ? `<small>Import this sheet into Avrae</small>${copyRow('!import ' + s.beyond)}` : `<small>Link your Beyond sheet in Character for an Avrae import command.</small>`}
 </div>`;
  if ($('[name=rollKind]').value === 'initiative') updateCommand();
}
function rollParam() {
  const kind = $('[name=rollKind]').value;
  const choices = kind === 'save' ? abilities : skills;
  const box = $('#roll-parameter');
  box.innerHTML =
    kind === 'roll'
      ? input('param', 'Dice expression', '1d20', 'maxlength="60"') +
        checkBox('plain', 'Copy without the !roll prefix')
      : kind === 'initiative'
        ? '<small>Uses the initiative modifier from your saved sheet.</small>'
        : select(
            'param',
            kind === 'save' ? 'Ability' : 'Skill',
            choices.map((x) => opt(x.toLowerCase(), x[0].toUpperCase() + x.slice(1), 'perception')).join(''),
          );
  box.oninput = updateCommand;
  updateCommand();
}
function checkBox(name, title) {
  return `<label class="check"><input name="${name}" type="checkbox">${h(title)}</label>`;
}
function updateCommand() {
  const kind = $('[name=rollKind]').value,
    param = $('[name=param]')?.value?.trim(),
    bonus = data.sheet?.initiativeBonus;
  const result =
    kind === 'initiative'
      ? '!roll 1d20' + (bonus ? signed(bonus) : '')
      : kind === 'roll'
        ? param && /^[\ddD+\- ()*/.]+$/.test(param)
          ? ($('[name=plain]').checked ? '' : '!roll ') + param
          : null
        : commandFor(kind, param);
  $('#roll-copy').innerHTML = result
    ? copyRow(result)
    : '<small>Use a dice expression such as 2d6+3.</small>';
}
async function actions(key, value, button, event) {
  if (key === 'dice' || key === 'sheetRoll') {
    if (preview || spectating() || terminal || !data) return;
    return openDice({scope:me.id,initial:key === 'sheetRoll' ? sheetThrow(button,event) : {},
      share:body=>sendParty({action:'note',body})});
  }
  if (key === 'logout') {
    await request('/api/logout', 'POST', {});
    return expire();
  }
  if (key === 'close') return close();
  if (key==='followCamera'||key==='followToken') {
    const selection=key==='followToken'?'token':'dm';
    follow=follow===selection?'free':selection;
    if (follow!=='free') syncCamera(true);
    showTable(true);
    tell(follow==='token'?'Following your token as it moves':follow==='dm'?'Following the DM’s camera when shared':'Free camera');
    return;
  }
  if (key==='ready' || key.startsWith('party'))
    return partyDialog(key,value,data,openPartyForm,sendParty);
  if (['mapNote','markDetail','removeMark'].includes(key))
    return mapDialog(key,value,data,pageAPI?.camera?.() || view.cam,openPartyForm,panel,sendParty,close);
  if (key === 'answerRoll') return answerRoll(value);
  if (key === 'tab') return showTab(value);
  if (['createHero','importCharacter','rulesLibrary'].includes(key)&&!preview&&!spectating()&&!data.sheet) {
    const current=()=>!terminal&&!data?.sheet&&!spectating();
    const create=async fromLibrary=>{
      const open=key==='importCharacter'?(await import('./character-file.mjs')).importCharacterDialog:(await import('./creator/ui.mjs')).openBuilder;
      if(!current())return;
      return open({player:true,request:write,current,fromLibrary,after:async()=>{
        sheetsChanged();
        tab='sheet';
        etag='';
        if (checking) {
          ++sequence;
          while (checking&&!terminal) await new Promise(resolve=>setTimeout(resolve,20));
        }
        await refresh();
      }});
    };
    if(key==='createHero'||key==='importCharacter')return create();
    const {openLibrary}=await import('./creator/library.mjs');
    if(current())return openLibrary({player:true,request:write,current,standalone:true,
      onUse:(entry,slot)=>create({entry,slot})});
    return;
  }
  if (key === 'beyond' && !preview && !spectating()) return sheetEditor(false,data.sheet?.beyond?'refresh':'import');
  if (key === 'edit') return sheetEditor(value === 'pdf');
  if (key === 'detail') return detail(value);
  if (key === 'zoom') return pageAPI?.zoom(value === 'in' ? 1.35 : 1 / 1.35);
  if (key === 'fit') return pageAPI?.reset();
  if (key === 'expand') return $('.player-table').classList.toggle('maximized');
  if (key === 'layers') {
    delete modal.dataset.entry;
    return panel(
      'Map layers',
      ['pins', 'labels', 'grid']
        .map((k) => btn('toggle', view.cam[k] ? 'SquareCheck' : 'Square', k[0].toUpperCase() + k.slice(1), k))
        .join(''),
    );
  }
  if (key === 'toggle') {
    view.cam[value] = !view.cam[value];
    pageAPI.draw();
    return actions('layers');
  }
  if (key === 'directory') {
    delete modal.dataset.entry;
    return panel(
      'Shared locations',
      data.scene.entries
        .filter((e) => e.type === 'location' && Number.isFinite(e.x))
        .map((e) => mini(e, 'locate'))
        .join('') || '<p>No shared pins.</p>',
    );
  }
  if (key === 'locate') {
    const point = data.scene.entries.find((e) => e.id === value);
    close();
    if (point) {
      Object.assign(view.cam, { cx: point.x / 100, cy: point.y / 100, zoom: 1.75 });
      pageAPI.draw();
    }
  }
  if (key === 'copy') {
    if (await clipboard(value)) tell('Copied for Discord');
    else {
      delete modal.dataset.entry;
      panel('Copy for Discord', input('command', 'Select and copy', value, 'readonly'));
      $('[name=command]').select();
    }
  }
}
async function boot() {
  const fragment = location.hash.match(/^#join=([A-Za-z0-9_-]+)$/);
  if (fragment) {
    history.replaceState(null, '', '/');
    return welcome(fragment[1]);
  }
  try {
    if (inTableApp) {
      const shell=root.innerHTML;
      me=await connectToTable();
      if (!me) return;
      root.innerHTML=shell;
    } else if (!preview) me = await request('/api/session');
  } catch (error) {
    return welcome('', error.status === 401 ? '' : 'Unable to reach the table. Check your connection.');
  }
  document.body.dataset.guest = me?.role || 'player';
  document.body.dataset.name = me?.name || '';
  timer = setInterval(checkSession, 2400);
  window.addEventListener('focus', checkSession);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkSession();
  });
  if (me?.role === 'dm') return import('./app.mjs');
  if (sheetRoute && me?.role!=='player') return welcome('', 'This character is unavailable.');
  if (!preview && !spectating()) listenToSheets(()=>{
    if (checking) queuedRefresh=true;
    else void refresh().catch(()=>connection(false));
  });
  npcTags = playerNpcTags(me, preview);
  if (npcTags) window.addEventListener('storage', event => {
    if (terminal || (event.key !== null && event.key !== npcTags.key)) return;
    npcTags.load();
    refreshNames();
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-do]');
    if (button) actions(button.dataset.do, button.dataset.id, button, e).catch((error) => showMessage(error.message));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.open) $('.maximized')?.classList.remove('maximized');
  });
  await refresh();
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) expire();
});
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#join=')) location.reload();
});
boot().catch(() => welcome('', 'Unable to open the table. Check the connection and try again.'));
