import {
  $,
  h,
  id,
  btn,
  icon,
  types,
  field,
  input,
  area,
  select,
  check,
  opt,
  held,
  empty,
  mapsOf,
  mapOf,
  createCampaign,
  defaultCombat,
  asFile,
  download,
  localDate,
  findEntries,
  delEntry,
  roll,
  clamp,
} from './shared.mjs';
import { request, persist, draftLibrary, draftFloorEdit, readChanges } from './store.mjs';
import {dmSheets} from './hero-dm.mjs';
import {pictureFile} from './hero-editor.mjs';
import {sheetLocation,listenToSheets,sheetsChanged} from './hero-runtime.mjs';
import { openDice, sheetThrow } from './dice-tray.mjs';
import { camera, locations, atlas, bindAtlas } from './atlas.mjs';
import { atlasWidth, reachesWidth } from './atlas-scale.mjs';
import {
  knownToParty,
  shareLocation,
  fogFor,
  partyAt,
  renderExploration,
  groundRecord,
  reached,
} from './exploration.mjs';
import {
  addEmbersea,
  emberseaCampaign,
  isEmbersea,
  findEmbersea,
  worldName,
  atlasArt,
  atlasTemplates,
  atlasImage,
  siteFor,
  playableMap,
  savedMap,
} from './embersea.mjs';
import {
  reachesName, reachesCover, reachesArt, reachesCount, findReaches, isReaches,
  reachesCampaign, addReaches, reachRegions,
} from './reaches.mjs';
import { steamName, steamArt, steamCampaign, addSteam, findSteam, isSteam } from './steam-atlas.mjs';
import { frontierName, frontierArt, frontierCampaign, addFrontier, findFrontier, isFrontier } from './frontier.mjs';
import { frontierLines } from './frontier-rails.mjs';
import { frontierLayer, frontierPin } from './frontier-atlas.mjs';
import { frontierOption, frontierIntro, frontierDoors, savedFrontierFloor, rememberFrontierFloor } from './frontier-guides.mjs';
import { steamLayer, steamPin } from './steam-layer.mjs';
import { reachRoute, reachLayer } from './reaches-roads.mjs';
import { siteGuide, guideDirectory } from './atlas-guide.mjs';
import { realmActions, kingdomLink, tavernPanel, bindMenu } from './kingdom-guide.mjs';
import { kingdomsFor, taprooms } from './kingdoms.mjs';
import { politicalLayer } from './heraldry.mjs';
import {
  titleBar,
  mini,
  listHeader,
  listResults,
  editor,
  detail,
  connections,
  dmScreen,
  tracker,
  newBtn,
} from './records.mjs';
import { combat, statsForm, upsertFighter, removeFighter, advance } from './combat.mjs';
import { keepResources, activeActor, adjustHealth, restParty } from './adventure.mjs';
import {actorSheet,displayHealth,formMark} from './form-health.mjs';
import { recordTravel, reversibleLeg, rewindLeg, duration } from './world-clock.mjs';
import { checkpointActions } from './checkpoints.mjs';
import { sessionActions, attachSession } from './session-dm.mjs';
import { knownIdentity,publicEntryId } from './table-share.mjs';
import { tacticalTools } from './interiors/tactics.mjs';
import { sceneMood } from './ambience-state.mjs';
import { showAtmosphere } from './atmosphere.mjs';

import { beyondURL, readSheet, saveSheet, pdfDialog, mergeSheet, bindPDFReview, rememberProgress } from './characters.mjs';
import { bindBeyond } from './beyond-ui.mjs';
import { recordBattle } from './battle.mjs';
import { battleActions } from './battle-dm.mjs';
import { mechanismActions, moveRoutes, mechanismButton } from './mechanisms-dm.mjs';
import { effects as objectEffects, roomAt as objectAt } from './mechanisms.mjs';
import { interactionSummary, triggerKinds } from './interiors/object-actions.mjs';
import * as hostTools from './hosting.mjs';
import { templates, assistant, clearAssistantDrafts, draftFor, directPrompt, proposal, mapProposal } from './assistant.mjs';
import { present, receive } from './table.mjs';
import { mountBuilder, builderState, buildingForm, lowMemoryMaps } from './interiors/editor.mjs';
import { detachDistrict } from './interiors/districts.mjs';
import { saveNPC } from './interiors/people.mjs';
import { highlightNPC, mountNpcRoster, npcRosterActions } from './npc-roster.mjs';
import { projectInterior } from './interiors/schema.mjs';
import { mountHosting, roomRequest, scenes } from './hosting.mjs';
import { joinGame, tableMessage } from './desktop-join.mjs';
import {
  bestiaryState,
  renderBestiary,
  referenceActions,
  encounterDialog,
  placementDialog,
} from './bestiary.mjs';
import { index as bestiary, draftProfile, matching, newCopy, crText } from './bestiary-library.mjs';
import { campaignCreatures, privateCreature } from './bestiary-homebrew.mjs';
import { creatureShortcuts } from './bestiary-author.mjs';
import { bindSpecies } from './species.mjs';
import { bindAttackFields } from './attack-fields.mjs';
const remote = document.body.dataset.guest === 'dm' ? { name: document.body.dataset.name } : null;
const tableKey = location.hash.match(/^#table\/([\da-f-]{36})$/i)?.[1];
const sheetRoute=sheetLocation(location.hash);
const desktop = !remote && !tableKey && !sheetRoute && document.body.hasAttribute('data-desktop') && window.chrome?.webview;
const leave = async () => {
  await request('/api/logout', 'POST', {});
  location.replace('/');
};
let broadcast, builderAPI, closeHosting;
const modal = $('#modal'),
  flyout = $('#flyout'),
  page = $('#page'),
  shell = $('#shell');
const ui = {
  aiEnabled: false,
  cartographer: {},
  rolls: {},
  atmosphere: {},
  treasury: {},
  world: {},
  politicalLayer,
  reachLayer,
  steamLayer, steamPin,
  frontierLayer, frontierPin,
  atlasImage,
  siteFor,
  page: 'atlas',
  builder: builderState(),
  playerBuild: builderState(),
  campaign: localStorage.getItem('lorekeep.campaign'),
  mapId: 'main',
  cam: camera(),
  player: false,
  place: null,
  full: false,
  focus: '',
  filter: '',
  type: 'all',
  status: '',
};
let state,
  savePending = false,
  atlasAPI,
  network = remote ? 'Synced with host' : 'Saved locally',
  notifier,
  activePrompt,
  conflict,
  remoteRead = false;
const campaign = () => state.campaigns.find((c) => c.id === ui.campaign) || state.campaigns[0];
const entry = (k) => campaign().entries.find((e) => e.id === k);
const heroes=dmSheets({
  route:sheetRoute,modal,page,dismiss,entry,campaign,dice:initial=>{
    if (!ui.player) openDice({scope:ui.campaign,initial});
  },
  async edit(key,mode,tab) {
    if (sheetRoute) {
      const current=await request('/api/state');
      const owner=current.campaigns.find(c=>c.id===sheetRoute.campaignId);
      if (!owner?.entries.some(e=>e.id===key && e.type==='character'))
        throw Error('This character is no longer available.');
      state=current;
    }
    if (mode==='pdf') return actions.pdf(key);
    const hero=entry(key);
    if (hero?.type!=='character') return;
    const linkMode=mode==='beyond' ? hero.beyond ? 'refresh' : 'import' : '';
    editEntry(hero,{},false,'',false,linkMode,tab);
  },
  async refresh() {
    const start=state;
    const next=await readChanges(start);
    if (state===start || state.revision<next.revision) {
      state=next;
      draw();
    }
  },
});
const publicEntry = (e) => (tableKey ? e.visible : knownToParty(campaign(), e));
const navItems = {
  atlas: ['Map', 'World atlas'],
  builder: ['Blocks', 'World builder'],
  cartographer: ['WandSparkles', 'Map generator'],
  atmosphere: ['Music', 'Atmosphere'],
  rolls: ['Dices', 'Discord rolls'],
  library: ['BookOpen', 'World codex'],
  bestiary: ['Ghost', 'Bestiary'],
  relations: ['Network', 'Relationships'],
  tracker: ['BookMarked', 'Campaign tracker'],
  world: ['CalendarDays', 'Living world'],
  simulation: ['Compass', 'World simulation'],
  legacy: ['Castle', 'Estates & downtime'],
  studio: ['WandSparkles', 'DM Studio'],
  treasury: ['Gem', 'Treasury'],
  character: ['UsersRound', 'Characters'],
  players: ['Network', 'Play together'],
  quest: ['ScrollText', 'Quest log'],
  session: ['NotebookPen', 'Session journal'],
  combat: ['Swords', 'Combat tracker'],
  dm: ['Shield', 'DM screen'],
  assistant: ['Sparkles', 'DM assistant'],
  settings: ['Settings', 'Settings'],
};
const notices = () => $('#status');
function notify(msg) {
  clearTimeout(notifier);
  notices().textContent = msg;
  notices().classList.add('show');
  notifier = setTimeout(() => notices().classList.remove('show'), 3700);
}
function report(error) {
  const text =
    error.message === 'Failed to fetch'
      ? 'Cannot reach Lorekeep. Restart the local server and try again.'
      : error.message;
  if (modal.open) {
    if (modal.classList.contains('character-panel') && heroes.active()) return heroes.tell(text,true);
    const box = $('.form-error', modal);
    box.hidden = false;
    box.innerHTML =
      h(text) +
      (error.draft ? btn('draft', 'Download', 'Download draft') + btn('reload', 'RefreshCw', 'Reload') : '');
  } else if (error.draft)
    dialog(
      'Review changes',
      `<p>${h(text)}</p><div class="row">${btn('draft', 'Download', 'Download draft')}${btn('reload', 'RefreshCw', 'Reload')}</div>`,
    );
  else notify(text);
  conflict = error.draft;
}
function status(text) {
  network = text;
  const el = $('#local');
  if (el) {
    el.textContent = text;
    el.parentElement.classList.toggle('bad', text === 'Offline');
  }
}
function dismiss() {
  modal.close();
  conflict = null;
  modal.innerHTML = '';
  activePrompt = null;
  if (sheetRoute) {
    state=null;
    void heroes.load().catch(()=>{});
  }
}
function closePop() {
  flyout.replaceChildren();
  flyout.removeAttribute('style');
}
function dialog(title, content, onSave = null, submit = 'Save', opts = {}) {
  closePop();
  conflict = null;
  activePrompt = onSave;
  modal.className = opts.cls || '';
  modal.innerHTML = `<form id="form"><div class="modal-head"><h2>${h(title)}</h2>${btn('close', 'X', '', '', 'subtle', 'Close')}</div>
 <div class="modal-body stack">${content}<div class="form-error" role="alert" hidden></div></div>
 ${onSave ? `<div class="modal-foot">${btn('close', '', 'Cancel', '', 'subtle')}<button type="submit" class="${opts.danger ? 'red' : 'gold'}">${h(submit)}</button></div>` : ''}</form>`;
  bindSpecies($('#form', modal));
  modal.setAttribute('aria-label', title);
  if (!modal.open) modal.showModal();
  $('.modal-body', modal).scrollTop = 0;
  const focus = $('[autofocus]', modal);
  if (focus) focus.focus();
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (!savePending) dismiss();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal && !savePending) dismiss();
});
modal.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!activePrompt || savePending) return;
  const submit = $('[type=submit]', modal);
  submit.disabled = true;
  try {
    const fd = new FormData(e.target);
    for (const [key, value] of fd) if (typeof value === 'string') fd.set(key, value.trim());
    if (fd.has('name') && !fd.get('name')) throw Error('Enter a name.');
    await activePrompt(Object.fromEntries(fd), fd);
  } catch (error) {
    report(error);
  } finally {
    submit.disabled = false;
  }
});
function pop(target, content) {
  const rect = target.getBoundingClientRect();
  flyout.innerHTML = content;
  const w = flyout.offsetWidth,
    H = flyout.offsetHeight;
  flyout.style.left = clamp(rect.left, 8, window.innerWidth - w - 8) + 'px';
  flyout.style.top =
    (rect.bottom + H + 14 < innerHeight ? rect.bottom + 7 : Math.max(8, rect.top - H - 7)) + 'px';
}
function confirmAction(title, text, callback, label = 'Delete') {
  dialog(title, `<p class="prose">${h(text)}</p>`, callback, label, { danger: true });
}
let waitingCount=0, lobbyTimer, lobbyVersion=0;
function hostLobby(info) {
  if (remote || tableKey || sheetRoute) return;
  const version=++lobbyVersion;
  clearTimeout(lobbyTimer);
  const count=info.lobby?.waiting.length ?? info.count ?? 0;
  if (count>waitingCount && ui.page!=='players' && !ui.player && !modal.open)
    notify('Someone is waiting to join. Review their request in Play together.');
  waitingCount=count;
  const badge=$('aside .lobby-count');
  if (badge) {badge.textContent=String(count);badge.hidden=!count;}
  if (!info.running && !info.campaignId) return;
  // Keep the host informed when they're running an encounter elsewhere.
  // The full roster is already being refreshed on Play together.
  const poll=async()=>{
    if (version!==lobbyVersion) return;
    if (!document.hidden && !ui.player && ui.page!=='players') {
      try {
        const status=await roomRequest({action:'waiting'});
        if (version===lobbyVersion) hostLobby(status);
        return;
      } catch { /* Retry without interrupting the DM's work. */ }
    }
    if (version===lobbyVersion) lobbyTimer=setTimeout(poll,4500);
  };
  lobbyTimer=setTimeout(poll,4500);
}
function sidebar(c) {
  // The atlas image is an authenticated campaign upload even on hosts
  // that predate the separate Four Reaches cover.
  const frontier = isFrontier(c,ui.mapId);
  const picture = (frontier || (remote && isReaches(c,ui.mapId))) && mapOf(c,ui.mapId).image;
  const backdrop = picture && /^\/api\/assets\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(picture)
    ? ` style="--atlas-backdrop:url('${picture}')"` : '';
  const nav = (keys) =>
    keys
      .split(' ')
      .map((k) => {
        const item=btn('nav', ...navItems[k], k, ui.page === k ? 'active' : '');
        return k==='players' && !remote ? item.replace('</button>',`<span class="lobby-count" ${waitingCount?'':'hidden'}>${waitingCount}</span></button>`) : item;
      })
      .join('');
  return `<div class="brand"><img src="/mark.svg" alt="" width="34"><b>Lorekeep</b>${btn('sidebar', 'X', '', '', 'on-mobile subtle', 'Close menu')}</div>
 <div class="scroll"><button type="button" class="cover${frontier ? ' cover-frontier' : isReaches(c,ui.mapId) ? ' cover-reaches' : isSteam(c,ui.mapId) ? ' cover-steam' : ''}"${backdrop} data-do="${remote ? 'nav' : 'campaigns'}" data-id="players"><div><small class="caps">${remote ? 'Co-DM' : 'Campaign'}</small><strong>${h(c.name)}</strong></div>${icon('ChevronsUpDown', 16)}</button>
 <nav>${btn('runSession','Play',c.run?.started?'Resume session':'Run session','','run-start')}
 ${desktop ? btn('joinGame','DoorOpen','Join game','','nav-join') : ''}
 ${nav('atlas character')}${btn('beyond','FileUp','Import character','','nav-import')}${nav('players combat')}${btn('dice', 'Dices', 'Dice tray')}
 <small class="caps">Campaign</small>${nav('builder library')}${btn('rulesLibrary','BookMarked','Rules library')}${nav('bestiary tracker quest session dm')}
 ${remote ? '' : nav(ui.aiEnabled ? 'assistant studio' : 'studio')}
 <details class="nav-extra" ${['world','simulation','atmosphere','legacy','relations','cartographer','treasury','rolls'].includes(ui.page) || $('aside .nav-extra')?.open ? 'open':''}>
 <summary>More tools</summary>${nav('rolls relations cartographer treasury world simulation legacy atmosphere')}</details></nav></div>
 <div class="bottom-nav"><nav>${remote ? btn('leave', 'DoorOpen', 'Sign out') : nav('settings')}</nav><div class="save-state ${network === 'Offline' ? 'bad' : ''}"><i></i><span id="local">${h(network)}</span></div></div>`;
}
function header(c) {
  if (ui.player)
    return `<div class="row playerbar">${icon('Eye')}<b>Player view</b><div class="crumb">${h(mapOf(c, ui.mapId).name)}</div>${btn('search', 'BookOpen', 'Shared entries', '', 'push')}${tableKey ? '' : btn('table', broadcast ? 'CircleStop' : 'PanelRight', broadcast ? 'Stop presenting' : 'Present', '', 'table-action', broadcast ? 'Stop presenting' : 'Open a live table window') + btn('player', 'EyeOff', 'Exit player view')}</div>`;
  return `${btn('sidebar', 'PanelLeft', '', '', 'subtle', 'Toggle sidebar')}
 ${ui.page === 'atlas' ? `<button class="map-name" data-do="maps"><span>${h(mapOf(c, ui.mapId).name)}</span>${icon('ChevronDown', 16)}</button>` : `<div class="crumb">${h(c.name)}</div>`}
 <div class="head-tools">
 ${broadcast ? btn('table', 'CircleStop', 'Stop presenting', '', 'table-action', 'Stop presenting') : ''}
 <button class="quick-search" data-do="search" aria-label="Search campaign">${icon('Search', 17)}<span>Search campaign</span><kbd>Ctrl K</kbd></button>
 ${btn('dice', 'Dices', '', '', 'header-die', 'Roll dice')}
 ${btn('player', 'Eye', 'Player view', '', 'player-switch', 'Show player view')}
 ${ui.page === 'atlas' ? btn('place', 'Plus', 'Add location', '', 'gold addPin', 'Add location') : ''}
 </div>`;
}
const isList = () => ['library', 'quest', 'session', 'character'].includes(ui.page);
function builderProjection(c, bid, fid, viewer) {
  const sample = ui.builder.sample;
  if (sample?.plan.id === bid && !c.interiors?.some((p) => p.id === bid)) {
    return projectInterior({ entries: sample.entries, interiors: [sample.plan], night: c.night, atmosphere: c.atmosphere, world: c.world }, bid, fid, viewer);
  }
  return projectInterior(c, bid, fid, viewer);
}
function stoppedPresenting() {
  broadcast = null;
  if (ui.page === 'builder') queueMicrotask(() => builderAPI?.top());
  else $('header').innerHTML = header(campaign());
}
function builderHost() {
  return {
    remote,
    approveInteraction,
    mapResized:moveRoutes,
    objectTools:(o,e,plan,floor)=>ui.player?'':mechanismButton(campaign(),plan,floor,o),
    sceneTools:(plan,floor)=>ui.player?'':mechanismButton(campaign(),plan,floor)+(ui.runMode?'':btn('runSession','Play','','','','Run session')),
    cameraChanged:position=>hostTools.publishCamera?.(campaign().id,{type:'floor',bid:position.bid,fid:position.fid},position),
    share: () => actions.publishCurrent(),
    treasuryButton: (o,e) => {
      if (ui.player || tableKey) return '';
      const merchant = o.kind === 'token' && e?.type === 'npc' ||
        o.kind === 'prop' && ['bar','desk'].includes(o.asset);
      if (!merchant && !(o.kind === 'prop' &&
        ['chest','treasure','strongbox','sun-casket','crate','sack','barrel','basket','luggage','dresser','wardrobe','coins'].includes(o.asset))) return '';
      return btn('objectTreasury',merchant?'Handshake':'Gem',merchant?'Merchant':'Loot chest',o.id);
    },
    mapTools: api => tacticalTools(api, ui.player ? {} : {
      campaign, commit, go, hpForm, actor: fighterForm, notify, report, turn: key => actions.turn(key)
    }),
    venueTools: (plan) =>
      taprooms.has(plan.venueTemplate || plan.atlasTemplate)
        ? btn('barTab', 'Beer', 'Bar tab', plan.id, '', 'Menu, party tab and rumours')
        : '',
    campaign: () =>
      ui.player && !tableKey ? builderProjection(campaign(), ui.builder.bid, ui.builder.fid, { characterId: ui.builder.visionId }) : campaign(),
    dialog,
    commit,
    commitObjects: remote || ui.player || tableKey ? null : (edit, after) =>
      commitDraft(() => draftFloorEdit(state, ui.campaign, edit), '', after),
    confirm: confirmAction,
    dismiss,
    notify,
    report,
    redraw: draw,
    player: ui.player,
    tableKey,
    open: (bid, fid = '') => {
      ui.builder = builderState(bid, fid);
      go('builder');
    },
    detail: (key) => {
      const c = builderHost().campaign(),
        e = c.entries.find((a) => a.id === key);
      if (e && (!ui.player || e.visible))
        dialog(e.name, detail(c, e, ui.player) + (ui.player ? '' : creatureShortcuts(e)), null, '', { cls: 'drawer' });
    },
    highlightNPC,
    editPerson: (key) => editEntry(entry(key)),
    fight: (key) =>
      campaign().combat?.combatants?.some((a) => a.entryId === key)
        ? go('combat')
        : fighterForm(null, entry(key)),
    references: (q) =>
      matching({ query: q }, new Set(), ui.player ? [] : campaignCreatures(campaign()))
        .slice(0, 16)
        .map((p) => ({
          ...p,
          caption: p.group === 'Races' ? 'Race · ' + p.family : p.family + ' · CR ' + crText(p.cr),
        })),
    reference: resolveCreature,
    createReference: (key, loc) => newCopy(resolveCreature(key), campaign().entries, loc),
    browseBestiary: (q) => {
      Object.assign(book, bestiaryState(), { query: q });
      go('bestiary');
    },
    newNPC: (locationId) => editEntry(null, { type: 'npc', locationId }),
    publish: () => {
      if (!ui.player) rememberFrontierFloor(campaign(), ui.builder);
      broadcast?.refresh(campaign(), state.revision);
      renderNPCs();
    },
    presenting: () => !!broadcast,
    preview: () => {
      if (tableKey) return;
      ui.player = !ui.player;
      ui.playerBuild = builderState(ui.builder.bid, ui.builder.fid);
      notices().classList.remove('show');
      draw();
    },
    present: (bid, fid) => {
      if (broadcast) return broadcast.stop();
      broadcast = present(campaign(), 'main', stoppedPresenting, (c) => builderProjection(c, bid, fid));
      ui.player = false;
      draw();
      notify('Presenting the selected floor in a separate window.');
    },
  };
}
function draw(keepScroll = true) {
  if (sheetRoute) return;
  const c = campaign(),
    scroll = keepScroll ? page.scrollTop : 0;
  if (broadcast) broadcast.refresh(c, state.revision);
  if (c.id !== ui.campaign) ui.campaign = c.id;
  if (!mapsOf(c).some((m) => m.id === ui.mapId)) {
    ui.mapId = 'main';
    ui.cam = camera();
  }
  atlasAPI?.cleanup();
  atlasAPI = null;
  builderAPI?.cleanup();
  builderAPI = null;
  closeHosting?.();
  closeHosting = null;
  if (ui.player && !tableKey && ui.page === 'builder' && !builderHost().campaign()) ui.player = false;
  // A transient DM notice (for example a hidden token's name) must not
  // linger when this screen switches to the player projection.
  if (ui.player && !shell.classList.contains('player')) {
    clearTimeout(notifier);
    notices().classList.remove('show');
    notices().textContent='';
  }
  shell.classList.toggle('workshop', ui.page === 'builder');
  closePop();
  document.title = ui.player ? 'Player view · Lorekeep' : navItems[ui.page][1] + ' · Lorekeep';
  shell.classList.toggle('player', ui.player);
  shell.classList.toggle('full', ui.full);
  const sidebarTop = $('aside .scroll')?.scrollTop || 0;
  $('aside').innerHTML = ui.player ? '' : sidebar(c);
  if (!ui.player) {
    $('aside .scroll').scrollTop = sidebarTop;
  }
  $('header').innerHTML = header(c);
  page.className = ui.page;
  if (ui.page === 'builder') {
    page.innerHTML = '';
    builderAPI = mountBuilder(builderHost(), ui.player ? ui.playerBuild : ui.builder);
    if (!ui.player) {
      localStorage.setItem('lorekeep.interior.' + c.id, ui.builder.bid);
      rememberFrontierFloor(c, ui.builder);
    }
  } else if (ui.page === 'atlas') {
    if (!ui.player) localStorage.setItem('lorekeep.map.' + c.id, ui.mapId);
    page.innerHTML = atlas(c, ui);
    atlasAPI = bindAtlas(c, ui, (point) => onPoint(point).catch(report), notify);
  } else if (ui.page === 'bestiary') renderBestiary(page, book, true, ui.player ? undefined : c);
  else if (ui.page === 'players') {
    closeHosting = mountHosting(page, {
      campaign: c,
      desktop: !!desktop,
      hostLobby,
      remote,
      dialog,
      confirm: confirmAction,
      dismiss,
      notify,
      report,
      choose,
      leave,
    });
  } else if (Object.hasOwn(workspaces, ui.page)) {
    const name = ui.page;
    const body = document.createElement('div');
    page.replaceChildren(body);
    workspaces[name]().then((mount) => {
      if (!body.isConnected) return;
      mount(body, { campaign, commit, dialog, dismiss, confirmAction, notify, report, ui, go,
        editEntry, detail: showDetail, redraw: draw, remote, open: builderHost().open,
        showKingdom:(key,map)=>actions.kingdom(key,{dataset:{map}}),currentRevision:()=>state.revision,
        checkpoint:sessionHost().checkpoint });
      page.scrollTop = scroll;
    }).catch(report);
  } else if (isList()) page.innerHTML = listHeader(c, ui);
  else
    page.innerHTML = { relations: connections, tracker, dm: dmScreen, combat, settings, assistant }[ui.page](
      c,
      ui,
    );
  if (ui.page === 'settings') showUpdateStatus();
  attachSession(sessionHost());
  if (!$('#session-rail')) renderNPCs();
  $('aside nav .active')?.scrollIntoView({ block: 'nearest' });
  showAtmosphere(page, tableKey ? c.mood : sceneMood(c), ui.player, ui.page);
  page.scrollTop = scroll;
  heroes.paint();
}
const workspaces = {
  ...(!remote ? {studio:()=>import('./studio.mjs').then(m=>m.mountStudio)} : {}),
  simulation:()=>import('./simulation-dm.mjs').then(m=>m.mountSimulation),
  legacy:()=>import('./legacy.mjs').then(m=>m.mountLegacy),
  rolls: () => import('./rolls-dm.mjs').then(m => m.mountRolls),
  cartographer: () => import('./cartographer.mjs').then(m => m.mountCartographer),
  atmosphere: () => import('./atmosphere.mjs').then(m => m.mountAtmosphere),
  world: () => import('./living-world.mjs').then(m => m.mountWorld),
  treasury: () => import('./treasury-dm.mjs').then(m => m.mountTreasury),
};
const routes = ['builder', 'players', 'bestiary', ...Object.keys(workspaces)];
function go(name) {
  if (ui.player && name !== 'atlas') return;
  if (name === 'assistant' && !ui.aiEnabled) return;
  if (remote && ['assistant','studio', 'settings'].includes(name)) return;
  if (
    !tableKey &&
    (routes.includes(name) || routes.includes(location.hash.slice(1)) || Object.hasOwn(atlasPacks,location.hash.slice(1)))
  )
    window.history.replaceState(
      null,
      '',
      location.pathname +
        location.search +
        (routes.includes(name) ? '#' + name : ''),
    );
  Object.assign(ui, { page: name, place: null, filter: '', type: 'all', status: '', full: false });
  shell.classList.remove('opened');
  dismiss();
  draw(false);
}
function choose(k) {
  localStorage.setItem('lorekeep.campaign', k);
  const bid = localStorage.getItem('lorekeep.interior.' + k);
  const target = state.campaigns.find(c => c.id === k);
  Object.assign(ui, {
    builder: builderState(bid, target && savedFrontierFloor(target, bid)),
    world: {}, treasury: {}, atmosphere: {}, cartographer: {}, rolls: {}, runMode:false,runTab:'table',
    campaign: k,
    mapId: localStorage.getItem('lorekeep.map.' + k) || 'main',
    cam: camera(),
    focus: '',
  });
  go('atlas');
}
function commit(change, message = '', after = null, validateRetry = null) {
  return commitDraft(() => {
    const next = draftLibrary(state, ui.campaign),
      current = next.campaigns.find((c) => c.id === ui.campaign);
    change(current, next);
    return { next, current };
  }, message, after, validateRetry);
}
async function commitDraft(prepare, message, after, validateRetry) {
  if (savePending) throw Error('A save is already in progress.');
  savePending = true;
  status('Saving…');
  try {
    const { next, current } = prepare();
    if (current && next.campaigns.includes(current)) recordBattle(state.campaigns.find(c=>c.id===current.id), current);
    state = await persist(state, next, remote, validateRetry ?
      latest => validateRetry(latest.campaigns.find(c => c.id === current.id)) : null);
    sheetsChanged();
    status(remote ? 'Synced with host' : 'Saved locally');
    dismiss();
    if (sheetRoute) return;
    if (after) after();
    else draw();
    if (message) notify(message);
  } catch (error) {
    status(error instanceof TypeError ? 'Offline' : 'Save failed');
    throw error;
  } finally {
    savePending = false;
  }
}
async function sync() {
  if (!state || remoteRead || savePending || (document.hidden && !broadcast)) return;
  remoteRead = true;
  const original = state, priorAI = aiStatus;
  try {
    const { revision, aiEnabled = false } = await request('/api/health');
    if (!remote && !ui.player && priorAI === aiStatus && !aiStatus.busy && aiEnabled !== ui.aiEnabled) {
      if (aiEnabled) void changeAI('status');
      else applyAI({ enabled: false, connected: false });
    }
    if (network === 'Offline') status(remote ? 'Synced with host' : 'Saved locally');
    if (revision === original.revision || savePending || state !== original) return;
    if (
      (modal.open && !heroes.active()) ||
      ui.place ||
      $('#assistant-input')?.value ||
      (document.activeElement?.matches('input,textarea,select') && !heroes.active()) ||
      builderAPI?.busy() ||
      $('.dragging')
    ) {
      status('Changes pending');
      return;
    }
    const updated = await readChanges(original);
    if (
      (modal.open && !heroes.active()) ||
      savePending ||
      builderAPI?.busy() ||
      state !== original ||
      ui.place ||
      $('#assistant-input')?.value
    )
      return;
    state = updated;
    status(remote ? 'Synced with host' : 'Saved locally');
    draw();
    if (!ui.player && !heroes.active()) notify('Updated from the local database');
  } catch {
    status('Offline');
  } finally {
    remoteRead = false;
  }
}
const book = bestiaryState();
const resolveCreature = key => bestiary.get(key) || (!ui.player && privateCreature(campaign(), key));
const referenceHost = {
  campaign,
  dialog,
  commit,
  go,
  confirmAction,
  canAuthor: () => !ui.player && ui.page === 'bestiary',
  place(p, bid, fid) {
    if (ui.builder.bid !== bid || ui.builder.fid !== fid) ui.builder = builderState(bid, fid);
    const v = ui.builder;
    v.selected.clear();
    Object.assign(v, {
      tab: 'people',
      q: p.name,
      tool: 'token',
      asset: 'ref:' + p.key,
      pendingBuilding: null,
      palette: false,
    });
    go('builder');
  },
};
function renderNPCs() {
  if (!ui.player && !tableKey) mountNpcRoster(campaign(),ui);
}
function approveInteraction(bid,fid,token) {
  const c=campaign(), q=token.request, where={bid,fid,source:q.objectId};
  const {source,floor}=objectAt(c,where);
  if(!source || q.action!=='interact')throw Error('This object was removed. Decline the request instead.');
  const action=source.interaction;
  const trigger=triggerKinds.includes(q.kind) && c.mechanisms?.find(r=>r.id===action?.target);
  const target=trigger && objectAt(c,trigger).target;
  const name=c.entries.find(e=>e.id===q.characterId)?.name;
  const description=trigger?trigger.name+' · '+objectEffects[trigger.effect]+
    (target?' · '+(target.name||target.asset||target.kind):'')+
    (trigger.consume?' · Consumes key':''):(action?.title||'');
  dialog('Approve player action?',
    '<strong>'+h(name)+'</strong><p>'+h(interactionSummary(floor,token))+'</p>'+
    (description?'<small>'+h(description)+'</small>':'')+
    (q.answer?'<p>Submitted combination<br>'+h(q.answer)+'</p>':'')+
    (trigger?.effect==='show'||target?.hidden?'<p class="import-notice">This trigger can reveal a hidden object or character to the party.</p>':'')+
    (trigger&&['open','toggle','alarm','harm','loot'].includes(trigger.effect)?
      '<small>Linked automatic triggers can also run, including any prepared reveals.</small>':'')+
    (action?.kind==='read'?'<p class="prose">'+h(action.text)+'</p>':''),
    async()=>{
      if(savePending)throw Error('A save is already in progress.');
      savePending=true;
      try {
        await roomRequest({action:'approveObject',campaignId:c.id,bid,fid,tokenId:token.id,requestId:q.id});
        state=await request('/api/state');
        sheetsChanged();
        dismiss();
        draw();
        notify('Player action approved');
      } finally {savePending=false;}
    },'Approve action');
}
function sessionHost() {
  return {campaign,ui,dialog,dismiss,go,confirmAction,notify,draw,editEntry,commit,report,remote,camera,renderNPCs,
    approveInteraction,
    open:(bid,fid)=>builderHost().open(bid,fid),
    checkpoint:label=>request('/api/checkpoints','POST',{action:'save',campaignId:campaign().id,
      revision:state.revision,label:label.slice(0,120)})};
}
const actions = {
  ...npcRosterActions({
    ui,campaign,tableKey,notify,dialog,detail:showDetail,busy:()=>builderAPI?.busy(),
    focus:({plan,level,token})=>{
      // Focusing a token on the current floor keeps its edit history intact.
      if (ui.runMode && matchMedia('(max-width:890px)').matches) {
        ui.runCollapsed=true;
        attachSession(sessionHost());
      }
      if (ui.page!=='builder'||ui.builder.bid!==plan.id||ui.builder.fid!==level.id)
        builderHost().open(plan.id,level.id);
      builderAPI?.locateNPC(token.id);
    },
    place:key=>{
      if (ui.page!=='builder'||entry(key)?.type!=='npc') return;
      dismiss();
      if (ui.runMode && matchMedia('(max-width:890px)').matches) {
        ui.runCollapsed=true;
        attachSession(sessionHost());
      }
      builderAPI?.run('actor',key);
    },
    pin:location=>{
      if (ui.runMode && matchMedia('(max-width:890px)').matches) ui.runCollapsed=true;
      actions.locate(location.id,true);
      const marker=[...page.querySelectorAll('.pin')].find(p=>p.dataset.id===location.id);
      marker?.classList.add('cast-found');
      notify(location.name);
    },
    combat:({fighter,reserve})=>{
      go('combat');
      const target=[...page.querySelectorAll('[data-npc-fighter]')].find(el=>el.dataset.npcFighter===(fighter||reserve).id);
      if(target){
        target.classList.add('cast-found');
        target.scrollIntoView({block:'center'});
      }
    },
  }),
  ...sessionActions(sessionHost()),
  ...battleActions({campaign,ui,dialog,commit,go,confirmAction,notify}),
  ...mechanismActions({campaign,ui,dialog,commit,confirmAction,notify,go,jump:(bid,fid,key)=>{
    builderHost().open(bid,fid);builderAPI?.focus(key);
  }}),
  ...checkpointActions({campaign, revision:()=>state.revision, dialog, notify, confirmAction, remote,
    restored:async()=>{
      const key=campaign().id;
      broadcast?.stop();
      state=await request('/api/state');
      choose(key);
      notify('Campaign restored · Prior version saved as a checkpoint');
    }}),
  ...realmActions({ campaign, ui, dialog, draw, commit, confirmAction, dismiss, go, camera }),
  ...referenceActions(page, book, referenceHost),
  browseRaces: () => {
    Object.assign(book, bestiaryState('Races'));
    go('bestiary');
  },
  refCopy: (key) => editEntry(null, newCopy(resolveCreature(key), campaign().entries)),
  refCharacter: (key) => editEntry(null, draftProfile(bestiary.get(key), true)),
  refCombat: (key) => encounterDialog(referenceHost, resolveCreature(key)),
  refPlace: (key) => placementDialog(referenceHost, resolveCreature(key), ui.builder),
  close: dismiss,
  nav: (key) => {
    if (key === 'atlas' && ui.page === 'builder') {
      const plan = campaign().interiors?.find((p) => p.id === ui.builder.bid);
      const e = entry(plan?.locationId);
      if (e && held(e) && (e.mapId || 'main') !== ui.mapId) {
        ui.mapId = e.mapId || 'main';
        ui.cam = camera();
      }
    }
    go(key);
  },
  leave,
  objectTreasury: (key) => {
    if (ui.player || tableKey || ui.page !== 'builder') return;
    const plan = campaign().interiors?.find(p=>p.id===ui.builder.bid);
    const level = plan?.floors.find(f=>f.id===ui.builder.fid);
    const o = level?.objects.find(t=>t.id===key);
    if (!o) return notify('Save this map first.');
    ui.treasury = {anchor:{planId:plan.id, floorId:level.id, propId:o.kind==='prop'?o.id:'',
      npcId:o.kind==='token'?o.entryId:''}};
    go('treasury');
  },
  publishCurrent: async () => {
    if (ui.player) return;
    const c = campaign(),
      isBuilder = ui.page === 'builder';
    const scene = isBuilder
      ? { type: 'floor', bid: ui.builder.bid, fid: ui.builder.fid }
      : { type: 'map', mapId: ui.mapId };
    const selected = scenes(c).find((o) => JSON.stringify(o.value) === JSON.stringify(scene));
    if (!selected) return notify('Save this map first.');
    const table = await roomRequest({ action: 'status' });
    if (!table.running || table.campaignId !== c.id)
      return dialog(
        'Play together',
        '<p>First open a table for this campaign. Then you can send this scene to your players.</p>' +
          btn('nav', 'Network', 'Play together', 'players', 'gold'),
      );
    dialog(
      'Share with players?',
      `<p>Show <b>${h(selected.name)}</b> on all connected player screens. Check the artwork and visible labels for spoilers before sharing.</p>
        ${selected.visibility ? '<div class="import-notice">'+h(selected.visibility)+(selected.visibility==='Entire floor'?' · All visible rooms will be shown. Use Explore to limit sight before sharing.':'')+'</div>':''}`,
      async () => {
        await roomRequest({ action: 'scene', campaignId: c.id, scene });
        dismiss();
        notify('Shared with connected players');
      },
      'Share scene',
    );
  },
  barTab: (key) => {
    const plan = campaign().interiors?.find((p) => p.id === key);
    if (ui.player || !plan) return;
    const card = tavernPanel(plan.venueTemplate || plan.atlasTemplate);
    if (card) {
      dialog(plan.name, card);
      bindMenu();
    }
  },
  newVenue: (key, b) => {
    if (!ui.player) buildingForm({ ...builderHost(), section: b.dataset.section }, null, key);
  },
  newInterior: (key) => buildingForm(builderHost(), null, key),
  openInterior: (key, button) => {
    const plan = campaign().interiors?.find((p) => p.id === key);
    const person = button.dataset.person;
    const floor = person && plan?.floors.find((f) => f.objects.some((o) => o.entryId === person));
    builderHost().open(key, floor?.id || plan?.floors.find(f=>f.id===button.dataset.floor)?.id);
    if (floor) builderAPI?.focus(floor.objects.find((o) => o.entryId === person).id);
  },
  deleteInterior: (key) =>
    confirmAction(
      'Delete local map?',
      'Delete this map and all its floors? People will stay in the codex.' +
        (campaign().interiors.find(p=>p.id===key)?.district ? ' Other districts stay saved. Their links to this map will be removed.' : ''),
      () =>
        commit(
          (c) => {
            if(c.interiors.find(p=>p.id===key)?.district) detachDistrict(c,key);
            c.interiors = c.interiors.filter((p) => p.id !== key);
          },
          'Local map deleted',
          () => builderHost().open(''),
        ),
    ),
  sidebar: () => shell.classList.toggle(matchMedia('(max-width: 860px)').matches ? 'opened' : 'collapsed'),
  table: () => {
    if (broadcast) {
      broadcast.stop();
      return;
    }
    broadcast = present(campaign(), ui.mapId, stoppedPresenting);
    if (ui.player) ui.cam = ui.atlasDM || camera();
    ui.atlasDM = null;
    ui.player = false;
    go('atlas');
    notify('Presenting explored terrain and revealed pins.');
  },
  player: () => {
    if (tableKey) return;
    ui.player = !ui.player;
    if (ui.player) {
      ui.atlasDM = ui.cam;
      ui.cam = camera();
    } else {
      ui.cam = ui.atlasDM || camera();
      ui.atlasDM = null;
    }
    notices().classList.remove('show');
    ui.cam.pins = true;
    go('atlas');
  },
  campaigns: (_, b) =>
    pop(
      b,
      `<div class="menu-title caps">Campaigns</div>${state.campaigns.map((c) => btn('choose', c.id === ui.campaign ? 'Check' : 'BookOpen', c.name, c.id)).join('')}<hr>${atlasButtons(false)}${btn('project', 'Plus', 'New campaign')}${btn('nav', 'Settings', 'Manage campaigns', 'settings')}`,
    ),
  choose,
  maps: (_, b) =>
    pop(
      b,
      `<div class="menu-title caps">Maps</div>${mapsOf(campaign())
        .map((m) => btn('map', m.id === ui.mapId ? 'Check' : 'Map', m.name, m.id))
        .join(
          '',
        )}${ui.player ? '' : '<hr>' + btn('mapNew', 'Plus', 'New map') + atlasButtons(true) + btn('mapEdit', 'Settings2', 'Map settings') + btn('publishCurrent', 'MonitorUp', 'Share with players')}`,
    ),
  map: (key) => {
    ui.mapId = key;
    ui.cam = camera();
    ui.place = null;
    draw();
  },
  mapNew: () => mapForm(false),
  mapEdit: () => mapForm(true),
  night: async () => {
    if (ui.player || tableKey || builderAPI?.busy()) return;
    await commit((c) => {
      c.night = !c.night;
    });
    $('[data-do=night]')?.focus({ preventScroll: true });
  },
  zoom: (key) => atlasAPI.zoom(key === 'in' ? 1.35 : 1 / 1.35),
  fit: () => atlasAPI.reset(),
  expand: () => {
    ui.full = !ui.full;
    shell.classList.toggle('full', ui.full);
  },
  layers: (_, b) =>
    pop(
      b,
      `<div class="menu-title caps">Map layers</div>${[['pins', 'Location pins'], ['labels', 'Names'], ['grid', 'Square grid'], ...(ui.player ? [] : [['hidden', 'Hide DM-only pins'],...(isFrontier(campaign(),ui.mapId) && !groundRecord(campaign(),ui.mapId).customArtwork ? [['frontierRails','Tracks and stations']] : []),...(ui.cam.political?[['influence','Influence'],['disputes','Contested sites']]:[])])].map(([key, title]) => btn('layer', (ui.cam[key]??['influence','disputes','frontierRails'].includes(key)) ? 'SquareCheck' : 'Square', title, key)).join('')}`,
    ),
  layer: (key) => {
    ui.cam[key] = !(ui.cam[key] ?? ['influence','disputes','frontierRails'].includes(key));
    if (key === 'hidden' && ui.cam.hidden && ui.cam.journey)
      ui.cam.journey = ui.cam.journey.filter((id) => knownToParty(campaign(), entry(id)));
    if ((guidedAtlas() || ui.cam.political) && !ui.player) draw();
    else atlasAPI.draw();
    actions.layers('', $('[data-do=layers]'));
  },
  place: (key) => {
    if (key && held(entry(key)) && (entry(key).mapId || 'main') !== ui.mapId) {
      ui.mapId = entry(key).mapId || 'main';
      ui.cam = camera();
    }
    Object.assign(ui.cam, { political: false, travel: null, journey: null, category: '' });
    go('atlas');
    ui.place = { id: key || '' };
    ui.cam.pins = true;
    draw();
  },
  cancelPlace: () => {
    ui.place = null;
    draw();
  },
  travel: () => {
    if (ui.player) return;
    const cam = ui.cam;
    if (cam.travel) cam.travel = null;
    else {
      const current = partyAt(fogFor(campaign(), ui.mapId));
      Object.assign(cam, {
        travel: { point: null, radius: current?.radius || 24, link: true },
        journey: null,
        pins: true,
        category: '',
        hidden: false,
      });
    }
    draw();
  },
  travelFocus: () => {
    if(ui.player || !ui.cam.travel) return;
    const point=ui.cam.travel.point || partyAt(fogFor(campaign(),ui.mapId));
    if(!point)return;
    Object.assign(ui.cam, {cx:point.x/100, cy:point.y/100, fit:false, zoom:7});
    atlasAPI.draw();
  },
  travelTo: (key) => {
    const e = entry(key);
    if (ui.player || !e || !held(e)) return;
    if ((e.mapId || 'main') !== ui.mapId) {
      ui.mapId = e.mapId || 'main';
      ui.cam = camera();
    }
    const current = partyAt(fogFor(campaign(), ui.mapId));
    Object.assign(ui.cam, {
      travel: { point: { x: e.x, y: e.y }, radius: current?.radius || 24, link: true },
      journey: null,
      pins: true,
      category: '',
      hidden: false,
    });
    if(atlasWidth(campaign(),ui.mapId) === reachesWidth)
      Object.assign(ui.cam,{cx:e.x/100,cy:e.y/100,fit:false,zoom:7});
    go('atlas');
  },
  travelPin: (key) => {
    const e = entry(key);
    if (ui.player || !ui.cam.travel || !e || !held(e)) return;
    ui.cam.travel.point = { x: e.x, y: e.y };
    draw();
  },
  travelCommit: () => {
    const t = ui.cam.travel;
    if (!t?.point) return;
    const trail = fogFor(campaign(), ui.mapId)?.trail || [];
    return saveTravel(
      [...trail, { ...t.point, radius: t.radius, link: !!trail.length && t.link }],
      'Party position saved · Pins stay private until revealed',
    );
  },
  travelUndo: () => {
    const trail = fogFor(campaign(), ui.mapId)?.trail;
    const leg = reversibleLeg(campaign(),ui.mapId,trail);
    if (leg) return dialog('Undo the last journey?',
      '<p>Return the party to the previous point and redraw the explored area.</p>'+
      check('rewind','Rewind '+duration(leg.after.now-leg.before.now)+' and restore '+leg.before.weather.toLowerCase()+' weather, lighting and travel allowance',true)+
      (leg.effects?.length?'<p>Rewinding also restores dungeon timers, fuel and patrols changed during this leg.</p>':'')+
      (leg.events.length?'<p>Rewinding also withdraws these arrival prompts.</p><ul>'+leg.events.map(e=>'<li>'+h(e.name)+'</li>').join('')+'</ul>':''),
      v=>saveTravel(trail.slice(0,-1), v.rewind?'Journey and clock restored':'Position restored · Clock kept',!!v.rewind),'Undo journey');
    if (trail?.length) return saveTravel(trail.slice(0, -1), 'Last move undone');
  },
  travelClear: () =>
    confirmAction(
      'Reset exploration?',
      'Hide this atlas, all its pins and the travel history from players. Your DM map and locations will stay intact.',
      () => saveTravel([], 'Exploration reset'),
      'Reset fog',
    ),
  steamLimits: () => {
    ui.cam.limits=!ui.cam.limits;
    draw();
  },
  steamDoor: (key,b) => {
    const e=entry(key), site=siteFor(e);
    if (!ui.player && site?.steam) siteGuide(dialog, campaign(), e, e.atlasKey, b.dataset.door);
  },
  frontierServices: (_,b) => {
    if (ui.player || !isFrontier(campaign(),ui.mapId)) return;
    pop(b,`<div class="menu-title caps">Railways</div>`+
      btn('frontierRail',ui.cam.frontierLine?'Route':'Check','All lines')+
      frontierLines.map(line=>btn('frontierRail',ui.cam.frontierLine===line.name?'Check':'Route',line.name,line.id)).join(''));
  },
  frontierRail: key => {
    if (ui.player || !isFrontier(campaign(),ui.mapId)) return;
    const line=frontierLines.find(line=>line.id===key);
    Object.assign(ui.cam,{category:'Stations',pins:true,frontierRails:true,frontierLine:line?.name || ''});
    draw();
  },
  frontierDoor: (key, b) => {
    const e = entry(key);
    const mapId = b.dataset.map || ui.mapId;
    if (ui.player || !siteFor(e)?.frontier || !held(e) || (e.mapId || 'main') !== mapId) return;
    siteGuide(dialog, campaign(), e, e.atlasKey, b.dataset.door);
  },
  frontierEnter: (key, b) => actions.enterSite(key, b),
  reachRoute: (key) => {
    const start=entry(key);
    if(ui.player || !start || !held(start))return;
    const route=reachRoute(campaign(),start);
    if(route.length<2)return;
    ui.mapId=start.mapId || 'main';
    ui.cam={...camera(),fit:true,journey:route.map(e=>e.id)};
    go('atlas');
  },
  reachRegions: (_,b) => {
    const points=locations(campaign(),ui);
    pop(b,`<div class="menu-title caps">The Four Reaches · 3,600 mi</div>`+
      reachRegions.map(r=>{
        const count=points.filter(p=>siteFor(p)?.region===r.key).length;
        return btn('reachZoom',r.key==='heart'?'Castle':'Arrow'+({north:'Up',east:'Right',south:'Down',west:'Left'}[r.key]),
          r.name+' · '+count,r.key);
      }).join('')+'<hr>'+btn('reachZoom','Scan','All regions','all'));
  },
  reachZoom: (key) => {
    if(ui.player || !isReaches(campaign(),ui.mapId))return;
    const hub=reachRegions.find(r=>r.key===key)?.hub;
    const place=hub && locations(campaign(),ui).find(e=>e.atlasKey===hub);
    Object.assign(ui.cam,{fit:true,zoom:place ? (key==='heart'?3.8:2.55) : 1,
      cx:place?place.x/100:0.5,cy:place?place.y/100:0.5,category:'',pins:true,focusSite:place?.id});
    draw();
  },
  atlasCategory: (key) => {
    ui.cam.category = key;
    delete ui.cam.frontierLine;
    if (key==='Stations') ui.cam.frontierRails=true;
    delete ui.cam.focusSite;
    ui.cam.pins = true;
    draw();
  },
  journey: () => {
    ui.cam.pins = true;
    ui.cam.journey = ui.cam.journey ? null : [];
    draw();
  },
  journeyUndo: () => {
    ui.cam.journey?.pop();
    draw();
  },
  journeyFrom: (key) => {
    if (ui.player) return;
    const e = entry(key);
    if (!e || !held(e)) return;
    if (ui.mapId !== (e.mapId || 'main')) ui.cam = camera();
    ui.mapId = e.mapId || 'main';
    Object.assign(ui.cam, { journey: [key], pins: true, category: '', hidden: false });
    go('atlas');
  },
  journeyStop: (key) => {
    if (ui.player || !ui.cam.journey || !entry(key)) return;
    if (ui.cam.journey.at(-1) !== key) ui.cam.journey.push(key);
    dismiss();
    draw();
  },
  siteEntry: (key) => showDetail(key, true),
  siteScene: (key, b) => {
    if (!ui.player && siteFor(entry(key))) siteGuide(dialog, campaign(), entry(key), b.dataset.key);
  },
  siteVisibility: (key) => {
    const e = entry(key);
    if (ui.player || !held(e)) return;
    const scene = $('[data-do=enterSite]', modal)?.dataset.section;
    const known = knownToParty(campaign(), e);
    if (!known && !reached(fogFor(campaign(), e.mapId || 'main'), e)) return actions.travelTo(key);
    const apply = () =>
      commit(
        (c) => {
          shareLocation(
            c,
            c.entries.find((a) => a.id === key),
            !known,
          );
        },
        known ? 'Pin hidden from players' : 'Pin and description shared',
        () => {
          draw();
          if (siteFor(entry(key))) siteGuide(dialog, campaign(), entry(key), scene);
          else showDetail(key);
        },
      );
    if (known) return apply();
    dialog(
      'Reveal ' + e.name + '?',
      '<p>Players will see the pin, name and description. Local maps and DM notes stay private.</p>',
      apply,
      'Reveal location',
    );
  },
  enterSite: async (key, b) => {
    const e = entry(key);
    const site = siteFor(e);
    if (ui.player || !site) return;
    const scene = b.dataset.key;
    const plan = playableMap(campaign(), e, scene);
    const selected = site.frontier && b.dataset.door
      ? frontierDoors(site, plan).find(d => d.key === b.dataset.door)?.floor
      : plan.floors[Number($('#site-floor')?.value) || 0];
    if (!selected) return notify('That floor is no longer available.');
    const enter = () => {
      if (held(e) && ((e.mapId || 'main') !== ui.mapId || ui.page !== 'atlas')) {
        ui.mapId = e.mapId || 'main';
        if (site.frontier) localStorage.setItem('lorekeep.map.' + ui.campaign, ui.mapId);
        ui.cam = { ...camera(), fit: true, cx: e.x / 100, cy: e.y / 100, zoom: 1.75 };
      }
      builderHost().open(plan.id, selected.id);
    };
    if (savedMap(campaign(), e, scene)) return enter();
    // Two DMs may be previewing the same unopened settlement. Fresh plans
    // have independent IDs, so a plain merge could keep two competing maps.
    const verify = latest => {
      const location = latest?.entries.find(row => row.id === e.id);
      if (!location || location.atlasKey !== scene || (location.mapId || 'main') !== (e.mapId || 'main') ||
          savedMap(latest, location, scene))
        throw Error('This settlement changed in another window. Reopen its guide to use the latest map.');
    };
    await commit(
      (c) => {
        (c.interiors ??= []).push(plan);
      },
      'Saved ' + plan.name + ' at ' + e.name,
      enter,
      site.frontier ? verify : null,
    );
  },
  bars: () => {
    if (!ui.player && guidedAtlas())
      guideDirectory(dialog, campaign(), locations(campaign(), ui), ui.cam, 'Bars');
  },
  directory: () => {
    if (!ui.player && guidedAtlas())
      return guideDirectory(dialog, campaign(), locations(campaign(), ui), ui.cam, ui.cam.category, ui.mapId);
    const loc = locations(campaign(), ui).filter((e) => e.visible || !ui.cam.hidden);
    dialog('Locations', loc.map((e) => mini(e, 'locate')).join('') || '<p>No locations on this map yet.</p>');
  },
  locate: (key,privateFocus) => {
    const e = entry(key);
    if (!e || (ui.player && !publicEntry(e))) return;
    ui.mapId = e.mapId || 'main';
    ui.cam = { ...camera(), cx: e.x / 100, cy: e.y / 100, zoom: 1.75 };
    if(privateFocus===true)ui.cam.privateFocus=true;
    if (!ui.player && atlasWidth(campaign(),ui.mapId) === reachesWidth)
      Object.assign(ui.cam,{zoom:3.75,focusSite:e.id});
    else if (siteFor(e)) ui.cam.category = siteFor(e).maps[0].category;
    go('atlas');
  },
  unpin: (key) =>
    commit((c) => {
      const e = c.entries.find((a) => a.id === key);
      shareLocation(c, e, false);
      delete e.x;
      delete e.y;
      delete e.mapId;
    }, 'Location kept in the codex'),
  filter: (key) => {
    ui.type = key;
    ui.filter = '';
    draw();
  },
  detail: (key) => showDetail(key),
  heroRecord: key => {
    const e=entry(key);
    if (!ui.player && e?.type==='character')
      dialog(e.name,detail(campaign(),e,false,true),null,'',{cls:'drawer'});
  },
  windowPdf: key => {
    if (sheetRoute && sheetRoute.characterId===key) return heroes.edit(key,'pdf');
  },
  new: (type) =>
    editEntry(null, { type: type && type !== 'all' ? type : 'location' }, !type || type === 'all'),
  edit: (key) => editEntry(entry(key)),
  rulesLibrary:async()=>{
    if(ui.player)return;
    shell.classList.remove('opened');
    const campaignId=campaign().id;
    const current=()=>!ui.player&&campaign()?.id===campaignId;
    const {openLibrary}=await import('./creator/library.mjs');
    if(current())openLibrary({campaignId,request,current,standalone:true,
      onUse:(entry,slot)=>actions.createHero('',{entry,slot})});
  },
  importCharacter:()=>actions.createHero('',undefined,true),
  createHero:async(_,fromLibrary,fromFile=false)=>{
    if (ui.player) return;
    const campaignId=campaign().id;
    const open=fromFile===true?(await import('./character-file.mjs')).importCharacterDialog:(await import('./creator/ui.mjs')).openBuilder;
    const current=()=>!ui.player&&campaign()?.id===campaignId;
    if (!current()) return;
    return open({campaignId,request,current,fromLibrary:fromLibrary?.entry?fromLibrary:undefined,after:async id=>{
      sheetsChanged();
      state=await request('/api/state');
      if (!current()) return;
      go('character');
      if (entry(id)) heroes.show(id);
    }});
  },
  beyond: key => {
    if (ui.player) return;
    shell.classList.remove('opened');
    const old=key ? entry(key) : null;
    if (key && old?.type!=='character') return;
    if (!key && ui.page!=='character') go('character');
    editEntry(old,{type:'character'},false,
      old ? '' : '<div class="row wrap import-alternate"><small>Have a file instead?</small>'+btn('pdf','FileUp','Import Beyond PDF')+'</div>',
      false,old?.beyond ? 'refresh' : 'import');
  },
  remove: (key) =>
    confirmAction(
      'Delete entry?',
      `“${entry(key).name}” and its links will be removed. Other entries will be kept.`,
      () => commit((c) => delEntry(c, key), 'Entry deleted'),
    ),
  objective: (key, b) =>
    commit(
      (c) => {
        const o = c.entries.find((e) => e.id === key).objectives[Number(b.dataset.index)];
        o.done = !o.done;
      },
      '',
      () => {
        draw();
        showDetail(key);
      },
    ),
  notes: () =>
    dialog(
      'Quick notes',
      area('notes', 'Private to the DM', campaign().notes, 'Ideas, rulings and loose ends…', 14),
      (v) => commit((c) => (c.notes = v.notes), 'Notes saved'),
    ),
  link: (key) => linkForm(key),
  editLink: (key) => {
    const link = campaign().links.find((l) => l.id === key);
    linkForm(link.from, link);
  },
  updateTracker: () => {
    const c = campaign(),
      t = c.tracker || {};
    dialog(
      'Update campaign',
      select(
        'status',
        'Campaign status',
        ['Planning', 'In play', 'Paused', 'Completed'].map((s) => opt(s, s, t.status)).join(''),
      ) +
        input('chapter', 'Current chapter', t.chapter, 'maxlength="260" placeholder="Chapter title"') +
        input('date', 'In-world date', t.date, 'maxlength="150" placeholder="Use any calendar"') +
        select(
          'locationId',
          'Party location',
          opt('', 'Unknown', t.locationId) +
            c.entries
              .filter((e) => e.type === 'location')
              .map((e) => opt(e.id, e.name, t.locationId))
              .join(''),
        ) +
        area('focus', 'Current situation', t.focus, 'What changed and what happens next?', 5),
      (v) =>
        commit((c) => {
          c.tracker = v;
        }, 'Campaign updated'),
    );
  },
  unlink: (key) =>
    confirmAction(
      'Remove relationship?',
      'Both entries will stay in your codex.',
      () => commit((c) => (c.links = c.links.filter((l) => l.id !== key)), 'Relationship removed'),
      'Remove',
    ),
  focus: (key) => {
    ui.focus = key;
    draw(false);
  },
  search: () => {
    dialog(
      ui.player ? 'Shared entries' : 'Search campaign',
      '<input id="query" type="search" aria-label="Search" placeholder="Search entries…" autofocus><div id="matches"></div>',
    );
    search('');
  },
  draft: () => download(conflict, 'lorekeep-draft-' + localDate() + '.json'),
  reload: () => window.location.reload(),
};

async function saveTravel(trail, message, rewind = false) {
  if (ui.player || !ui.cam.travel || savePending) return;
  const c = campaign(),
    key = ui.mapId;
  let next;
  savePending = true;
  status('Preparing player view…');
  try {
    next = await renderExploration(c, key, trail);
  } finally {
    savePending = false;
    status(remote ? 'Synced with host' : 'Saved locally');
  }
  await commit(
    (current) => {
      if (current.id !== c.id) throw Error('Campaign changed. Place the party again.');
      const record = groundRecord(current, key);
      if (rewind) rewindLeg(current,key,record.exploration.trail);
      else if (trail.length<(record.exploration?.trail.length||0))
        current.journeyUndo=current.journeyUndo?.filter(leg=>leg.mapId!==key);
      if (next && next.trail.length > (record.exploration?.trail.length || 0))
        recordTravel(current, key, next.trail, next.aspect);
      if (next) record.exploration = next;
      else delete record.exploration;
    },
    message,
    () => {
      if (ui.cam.travel) ui.cam.travel.point = null;
      draw();
    },
  );
}

async function onPoint(point) {
  if (ui.cam.travel && !ui.player) {
    ui.cam.travel.point = { x: point.x, y: point.y };
    draw();
    return;
  }
  const key = ui.place.id;
  if (key)
    await commit(
      (c) => {
        const place = c.entries.find((e) => e.id === key);
        shareLocation(c, place, false);
        Object.assign(place, point);
      },
      'Pin placed',
      () => {
        ui.place = null;
        draw();
      },
    );
  else {
    ui.place = null;
    draw();
    editEntry(null, { type: 'location', ...point });
  }
}
function showDetail(key, record = false) {
  const e = ui.player ? knownIdentity(entry(key)) : entry(key);
  if (!e || (ui.player && !publicEntry(e))) return;
  if (!ui.player && e.type==='character') return heroes.show(e.id);
  const guide = !ui.player && siteFor(e);
  if (guide && !record && ui.page === 'atlas') return siteGuide(dialog, campaign(), e);
  const related = guide ? btn('siteScene', 'MapPinned', 'Explore local maps', e.id, 'gold') : '';
  const realm = !ui.player && e.type === 'location' ? kingdomLink(campaign(), e) : '';
  dialog(e.name, realm + related + detail(campaign(), e, ui.player) + (ui.player ? '' : creatureShortcuts(e)), null, '', { cls: 'drawer' });
}
function search(value) {
  const matches = findEntries(
    campaign().entries.filter((e) => !ui.player || publicEntry(e)).map(e=>ui.player?knownIdentity(e):e),
    value,
    ui.player,
  );
  const term = value.trim().toLowerCase();
  const realms =
    ui.player || !term
      ? ''
      : kingdomsFor(campaign(), ui.mapId)
          .filter((k) => [k.name, k.ruler, k.court].some((x) => x.toLowerCase().includes(term)))
          .map((k) => btn('kingdom', 'Crown', k.name + ' · Kingdom', k.id, 'mini'))
          .join('');
  $('#matches').innerHTML =
    realms +
      matches
        .slice(0, 100)
        .map((e) => mini(e))
        .join('') || '<p>No matching entries.</p>';
}
const splitTags = (s) =>
  s
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
function editEntry(old, draft = {}, chooseType = false, notice = '', fromAI = false, linkMode='',returnTab='') {
  const start = old || draft,
    k = start.id || id();
  dialog(
    linkMode && !old ? 'Import character' : old
      ? 'Edit ' + types[old.type][0].toLowerCase()
      : 'New ' + (chooseType ? 'entry' : start.type === 'npc' ? 'NPC' : start.type),
    notice + editor(campaign(), start, !!old || !chooseType),
    async (v) => {
      const type = old?.type || v.type || draft.type;
      const e = {
        ...start,
        id: k,
        type,
        name: v.name,
        tags: splitTags(v.tags),
        summary: v.summary,
        notes: v.notes,
        secret: v.secret,
        visible: !!v.visible,
        locationId: v.locationId || null,
      };
      for (const key of ['icon', 'status', 'date']) if (v[key]) e[key] = v[key];
      if (type === 'quest')
        e.objectives = v.objectives
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((line) => ({
            text: line.replace(/^\[[x ]\]\s*/i, ''),
            revealed: old?.objectives?.some(o=>o.text===line.replace(/^\[[x ]\]\s*/i,'') && o.revealed===true) || false,
            done: /^\[x\]/i.test(line) || !!old?.objectives?.find((o) => o.text === line && o.done),
          }));
      if (type === 'character') saveSheet(e, v);
      if (type === 'npc') saveNPC(e, v);
      if (type === 'npc' || type === 'character') {
        if (v.noPortrait) {
          delete e.portrait;
          delete e.sheetPortrait;
        }
        if (v.image?.size) {
          if (type==='character') e.sheetPortrait=await pictureFile(v.image);
          else e.portrait=await asFile(v.image);
        }
        for (const stat of ['maxHp', 'ac'])
          if (v[stat]) e[stat] = Number(v[stat]);
          else delete e[stat];
      }
      if (fromAI && !remote) await sessionHost().checkpoint('Before AI draft · '+e.name);
      await commit(
        (c) => {
          if (type === 'character') rememberProgress(e,c.entries.find(a=>a.id===k));
          if (old) c.entries[c.entries.findIndex((a) => a.id === k)] = e;
          else c.entries.push(e);
          if (type === 'location') shareLocation(c, e, e.visible);
        },
        old ? 'Entry saved' : 'Added to the codex',
        returnTab ? ()=>{draw();heroes.show(k,returnTab);} : null,
      );
    },
    old ? 'Save changes' : linkMode ? 'Save character' : 'Create entry',
  );
  bindAttackFields($('#form', modal));
  bindBeyond($('#form',modal),request,linkMode);
}
function linkForm(key, old) {
  const c = campaign();
  if (c.entries.length < 2)
    return dialog(
      'Add relationship',
      '<p>Create at least two entries in the codex to link them.</p>' + newBtn('all'),
    );
  const from = key || c.entries[0].id;
  const items = (selected) => c.entries.map((e) => opt(e.id, e.name, selected)).join('');
  dialog(
    old ? 'Edit relationship' : 'Add relationship',
    select('from', 'From', items(from)) +
      input(
        'label',
        'Relationship',
        old?.label,
        'autofocus required maxlength="500" placeholder="is a member of"',
      ) +
      select('to', 'To', items(old?.to || c.entries.find((e) => e.id !== from).id)),
    (v) => {
      if (!v.label || v.from === v.to)
        throw Error('Choose two different entries and describe the relationship.');
      return commit(
        (c) => {
          if (
            c.links.some((l) => l.id !== old?.id && l.from === v.from && l.to === v.to && l.label === v.label)
          )
            throw Error('This relationship already exists.');
          if (old)
            Object.assign(
              c.links.find((l) => l.id === old.id),
              v,
            );
          else c.links.push({ id: id(), ...v });
        },
        old ? 'Relationship saved' : 'Relationship added',
        () => {
          ui.focus = v.from;
          draw();
        },
      );
    },
    old ? 'Save changes' : 'Add relationship',
  );
}

const upload = () =>
  field(
    'Map image · PNG, JPEG or WebP up to 12 MB',
    '<input type="file" name="image" accept="image/png,image/webp,image/jpeg">',
  );
const guidedAtlas = () => isFrontier(campaign(),ui.mapId) || isSteam(campaign(),ui.mapId) || isEmbersea(campaign(),ui.mapId) || isReaches(campaign(),ui.mapId);
// Keep the campaign menu, map menu, starting map picker and deep links in sync.
const atlasPacks = {
  frontier: {
    name: frontierName, art: frontierArt, find: findFrontier, create: frontierCampaign, add: addFrontier,
    explore: 'frontier', attach: 'addFrontier', option: frontierOption,
    alt: 'The two continents of the Long Divide',
    intro: frontierIntro,
  },
  steam: {
    name: steamName, art: steamArt, find: findSteam, create: steamCampaign, add: addSteam,
    explore: 'steam', attach: 'addSteam', option: '17 cities and two dungeons',
    alt: 'The railways of Kana, the glacial north and the inland sea',
    intro: 'Ride the rails from Kana, cross the Great Scar or dive into the Drowned Eye. Explore 17 cities and two seven-floor dungeons across 3,600 miles.',
  },
  reaches: {
    name: reachesName, art: reachesArt, cover: reachesCover, find: findReaches, create: reachesCampaign, add: addReaches,
    explore: 'reaches', attach: 'addReaches', option: `${reachesCount} sites across 3,600 miles`,
    alt: 'The four bridges to Wintercrown',
    intro: `Cross the ice to Wintercrown, climb the rope walks of the Elderweald or follow the fireflies east. Explore ${reachesCount} locations across 3,600 miles. Zoom in for smaller sites.`,
  },
  embersea: {
    name: worldName, art: atlasArt, find: findEmbersea, create: emberseaCampaign, add: addEmbersea,
    explore: 'world', attach: 'addWorld', option: `60 sites and ${atlasTemplates.size} local maps`,
    alt: 'Five provinces around the Embersea',
    intro: `Five kingdoms, 60 locations and ${atlasTemplates.size} linked maps.`,
  },
};
for (const pack of Object.values(atlasPacks)) {
  actions[pack.explore] = () => openWorld(pack);
  actions[pack.attach] = () => worldDialog(pack, true);
}
const atlasTitle = (pack, attach) => (attach ? 'Add ' : 'Explore ') + pack.name.replace(/^The /, 'the ');
function atlasButtons(attach) {
  if (remote) return '';
  return Object.values(atlasPacks)
    .filter(pack => attach ? !pack.find(campaign()) : !state.campaigns.some(c => pack.find(c)))
    .map(pack => btn(attach ? pack.attach : pack.explore, 'Compass', atlasTitle(pack, attach))).join('');
}
function openWorld(pack) {
  const {find} = pack;
  const target=state.campaigns.find(c=>find(c)==='main') || state.campaigns.find(c=>find(c));
  if (target) {
    localStorage.setItem('lorekeep.map.' + target.id, find(target));
    return choose(target.id);
  }
  if (!remote) worldDialog(pack, false);
}
async function worldArt(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error('Atlas artwork unavailable.');
  return asFile(new File([await response.blob()], path.split('/').pop(), { type: 'image/png' }));
}
function worldDialog(pack, attach) {
  if (remote || ui.player) return;
  dialog(
    atlasTitle(pack, attach),
    `<img class="atlas-cover" alt="${h(pack.alt)}" src="${pack.cover || pack.art}">
    <p>${h(pack.intro)}</p>
    <p>Players start with a hidden map. Use Travel to reveal terrain and choose which pins to share. No NPCs are added.</p>
    <small>${attach ? 'Adds this atlas to ' + h(campaign().name) + '. Your existing maps stay in place.' : 'Creates a separate campaign. Your current campaign stays intact.'}</small>`,
    async () => {
      const image = await worldArt(pack.art);
      if (attach) {
        let mapId;
        return commit(
          (c) => {
            mapId = pack.add(c, image);
          },
          'Atlas added',
          () => actions.map(mapId),
        );
      }
      const fresh = pack.create(image);
      return commit(
        (_, s) => s.campaigns.push(fresh),
        'Atlas ready',
        () => choose(fresh.id),
      );
    },
    attach ? 'Add to this campaign' : 'Create campaign',
  );
}
function mapForm(edit) {
  const m = mapOf(campaign(), ui.mapId);
  dialog(
    edit ? 'Map settings' : 'New map',
    input(
      'name',
      'Map name',
      edit ? m.name : '',
      'autofocus required maxlength="300" placeholder="Region, city or dungeon"',
    ) +
      upload() +
      (edit && m.image ? check('blank', 'Remove image and use an empty grid', false) : '') +
      (edit
        ? '<p class="muted">Existing pins keep their positions. Replacing the image resets player exploration.</p>'
        : '<p class="muted">Leave the image blank to use a grid.</p>') +
      (edit && m.id !== 'main' ? btn('mapDelete', 'Trash2', 'Delete map', m.id, 'danger') : ''),
    async (v) => {
      const image = (await asFile(v.image)) || (edit && !v.blank ? m.image : '');
      const key = edit ? m.id : id();
      await commit(
        (c) => {
          if (edit && image !== m.image) {
            const record = groundRecord(c, key);
            delete record.exploration;
            if (record.atlasPack) record.customArtwork = true;
          }
          if (key === 'main') {
            c.region = v.name;
            c.map = image;
          } else if (edit)
            Object.assign(
              c.maps.find((a) => a.id === key),
              { name: v.name, image },
            );
          else (c.maps ??= []).push({ id: key, name: v.name, image });
        },
        'Map saved',
        () => {
          ui.mapId = key;
          ui.cam = camera();
          go('atlas');
        },
      );
    },
    edit ? 'Save map' : 'Create map',
  );
}
// The host checks for signed public releases. Progress messages must leave
// the rest of the workspace and any open editor intact.
const downloadPage = 'https://github.com/Lukeice12/Lorekeep-Downloads';
let appUpdates;
function showUpdateStatus() {
  const panel = $('#app-updates', page);
  if (!panel || ui.player || !appUpdates) return;
  const { state, version, next, automatic, percent } = appUpdates;
  const progress = $('progress', panel);
  progress.hidden = state !== 'downloading';
  progress.value = clamp(Math.round(percent) || 0, 0, 100);
  $('[data-version]', panel).textContent = 'Lorekeep ' + version;
  $('[role=status]', panel).textContent = {
    idle: 'Updates install when you close Lorekeep.',
    checking: 'Checking for updates…',
    downloading: `Downloading Lorekeep ${next} · ${progress.value}%`,
    ready: `Lorekeep ${next} is ready and will install when you close the app.`,
    current: 'Lorekeep is up to date.',
    limited: 'GitHub temporarily limited update requests. Try again later.',
    error: 'Couldn’t update Lorekeep. Try again later.',
    portable: 'Portable version. Install Lorekeep with the Windows installer (.msi) to get automatic updates.',
    disabled: 'Automatic updates are off. You can still check for updates manually.',
  }[state] || 'Update status unavailable.';
  const controls = $('[data-update-controls]', panel);
  controls.hidden = state === 'portable';
  if (controls.hidden) return controls.replaceChildren();
  if (!controls.childElementCount)
    controls.innerHTML = `${check('automaticUpdates', 'Automatic updates', automatic)}
      <div class="row wrap">${btn('updateCheck', 'RefreshCw', 'Check now')}${btn('updateForget', 'Trash2', 'Remove old GitHub token')}</div>`;
  $('[name=automaticUpdates]', controls).checked = automatic;
  const checkNow = $('[data-do=updateCheck]', controls);
  checkNow.disabled = state === 'checking' || state === 'downloading';
  checkNow.hidden = state === 'ready';

  $('[data-do=updateForget]', controls).hidden = !appUpdates.legacyAccess;
}
function requestUpdate(command) {
  if (desktop && !ui.player && ui.page === 'settings' && appUpdates && appUpdates.state !== 'portable')
    desktop.postMessage(command);
}
let aiStatus = { connected: false };
function aiControls() {
  const { connected, busy, error } = aiStatus;
  const caption = busy ? (busy === 'disable' ? 'Turning off…' : 'Checking Codex sign-in…')
    : error || (connected ? 'Codex is signed in on this computer.' : 'Install Codex and sign in on this computer to connect.');
  return `<div class="row wrap spread"><h3>AI features</h3><span class="caps">${ui.aiEnabled ? 'On' : 'Off'}</span></div>
    <p class="muted">The DM assistant and Refine with Codex are optional for this library. You can use all local tools with AI off.</p>
    <p class="muted">Checking sign-in sends no campaign text. Only requests you review and send go to OpenAI and may count toward your plan.</p>
    <p role="status">${h(caption)}</p>
    <div class="row wrap">
      <button type="button" data-do="aiSetting" data-id="check" ${busy ? 'disabled' : ''}>${icon('RefreshCw')}Check Codex sign-in</button>
      ${ui.aiEnabled
        ? btn('aiSetting', 'CircleStop', 'Turn off AI', 'disable')
        : `<button type="button" class="gold" data-do="aiSetting" data-id="enable" ${!connected || busy ? 'disabled' : ''}>${icon('Sparkles')}Enable AI</button>`}
    </div>`;
}
function applyAI({ enabled, connected, error }) {
  aiStatus = { connected, error };
  const changed = ui.aiEnabled !== enabled;
  ui.aiEnabled = enabled;
  if (changed && !enabled) {
    clearAssistantDrafts();
    if (ui.cartographer.fromAI) ui.cartographer = {};
    if (ui.page === 'assistant') return go('settings');
  }
  if (ui.player) return;
  const panel = $('#ai-settings', page);
  if (panel) panel.innerHTML = aiControls();
  if (!changed) return;
  if (ui.page === 'studio') return draw();
  // Keep the active editor and map untouched when another window changes consent.
  const scroll = $('aside .scroll').scrollTop;
  $('aside').innerHTML = sidebar(campaign());
  $('aside .scroll').scrollTop = scroll;
  if (ui.runMode) attachSession(sessionHost());
}
async function changeAI(action) {
  if (remote || ui.player || tableKey || (action !== 'status' && ui.page !== 'settings')) return;
  if (aiStatus.busy && action !== 'disable') return;
  if (action === 'enable' && !aiStatus.connected) return;
  const pending = aiStatus = { ...aiStatus, busy: action };
  const panel = $('#ai-settings', page);
  if (panel) panel.innerHTML = aiControls();
  try {
    const result = await request('/api/settings/ai', 'POST', { action });
    if (pending === aiStatus) applyAI(result);
  } catch (error) {
    if (pending !== aiStatus) return;
    applyAI({ enabled: false, connected: false, error: error.message });
    if (ui.page !== 'settings' && !ui.player) notify(error.message);
  }
}
function settings(c) {
  return `<article class="wide narrow">${titleBar('Settings', btn('project', 'Plus', 'New campaign', '', 'gold'))}
 <section class="panel"><h3>Campaigns</h3>${state.campaigns
   .map(
     (
       a,
     ) => `<div class="line row wrap"><div class="grow"><b>${h(a.name)}</b><small>${mapsOf(a).length} maps · ${a.entries.length} entries</small></div>
 ${a.id === c.id ? '<small class="caps">Current</small>' : btn('choose', 'ArrowRight', 'Open', a.id)}
 ${btn('rename', 'Pencil', '', a.id, 'subtle', 'Rename campaign')}${state.campaigns.length > 1 ? btn('deleteCampaign', 'Trash2', '', a.id, 'danger subtle', 'Delete campaign') : ''}</div>`,
   )
   .join('')}</section>
 <section class="panel"><h3>World builder</h3>
 ${check('lowMemoryMaps', 'Reduce map memory', lowMemoryMaps())}
 <p class="muted">Uses less graphics memory on this browser. Panning and zooming may be slower on large maps. Takes effect the next time you open the builder.</p></section>
 <section class="panel" id="ai-settings">${aiControls()}</section>
 <section class="panel"><h3>Local data</h3><p class="muted">${desktop ? 'Campaigns and images stay on this computer.' : 'Stored in data/campaigns.sqlite on this computer.'} The library uses ${(new Blob([JSON.stringify(state)]).size / 1048576).toFixed(2)} of 64 MB for text and references. Uploaded images live separately in the assets folder. Backups include all campaigns, maps and DM secrets.</p>
 ${desktop ? '<div class="row wrap">'+btn('dataFolder','FolderOpen','Open data folder')+btn('useLibrary','Database','Use existing library')+'</div><p class="muted">Open the campaigns.sqlite file from another Lorekeep data folder. Its assets and backups stay alongside it.</p>' : ''}
 <div class="row wrap">${btn('backup', 'DatabaseBackup', 'Back up now', '', 'gold')}${btn('checkpoints','RefreshCw','Checkpoints')}${btn('export', 'Download', 'Export campaign')}${btn('import', 'Upload', 'Import copy')}</div>
 <p class="muted">Importing creates a separate copy of each campaign in a Lorekeep export or backup.</p></section>
 ${desktop && !ui.player ? `<section class="panel" id="app-updates" aria-labelledby="updates-heading">
 <div class="row wrap spread"><h3 id="updates-heading">App updates</h3><span class="muted" data-version></span></div>
 <p class="row wrap muted"><span role="status">Reading update settings…</span><progress class="grow" aria-label="Download progress" max="100" hidden></progress></p>
 <div class="row wrap spread" data-update-controls hidden></div>
 <div class="row wrap spread"><p class="muted">Anyone with the link can download Lorekeep. Joining your campaign still requires your approval or an invitation.</p>
 ${btn('copyDownload', 'Link2', 'Copy download link')}</div></section>` : ''}
 <section class="panel"><h3>At the table</h3><p class="muted">Player view hides private entries and notes on this screen. Share only the map window. Anyone controlling this computer can exit player view.</p>
 <p><kbd>Ctrl K</kbd> Search your campaign &nbsp; <kbd>D</kbd> Roll dice &nbsp; <kbd>Esc</kbd> Close or cancel</p></section></article>`;
}
function reviewAI() {
  if (!ui.aiEnabled || remote || ui.player) return;
  const c = campaign(),
    d = draftFor(c);
  if (d.pending) return;
  const prompt = directPrompt(c, d);
  dialog(
    'Review request',
    `<p>Sending uses your Codex account and may count toward your plan’s usage. The text below goes to OpenAI.</p>
 <div class="import-notice">${d.safe ? 'Player-visible records and your question. Check your own wording for spoilers.' : 'Private DM context. Check the notes and secrets included below.'}</div>
 <label class="field"><span>Full request</span><textarea readonly rows="13">${h(prompt)}</textarea></label>`,
    async () => {
      if (!ui.aiEnabled || remote || ui.player) return;
      dismiss();
      d.pending = true;
      d.error = '';
      d.controller = new AbortController();
      draw();
      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt }),
          signal: d.controller.signal,
        });
        const data = await res.json();
        if (data.disconnected) {
          applyAI({ enabled: false, connected: false, error: data.error });
          return;
        }
        if (!res.ok) throw Error(data.error || 'Codex could not answer.');
        d.answer = data.answer;
      } catch (error) {
        d.error = error.name === 'AbortError' ? 'Request canceled.' : error.message;
      } finally {
        d.pending = false;
        delete d.controller;
        if (ui.aiEnabled && c.id === ui.campaign && ui.page === 'assistant' && !modal.open) draw();
        else if (ui.aiEnabled && !ui.player && c.id === ui.campaign)
          notify(d.error ? 'Check DM assistant for details.' : 'Your Codex response is ready.');
      }
    },
    'Send to Codex',
  );
}
function makePrompt() {
  const c = campaign(),
    focus = entry($('[name="subject"]').value),
    safe = $('[name="safe"]').checked;
  const ask = $('#assistant-input').value.trim();
  if (!ask) throw Error('Choose a suggestion or write a request first.');
  if (safe && focus && !knownToParty(c, focus))
    throw Error('Choose a shared entry or the whole campaign for player-visible results.');
  return `Use the Lorekeep MCP for campaign ID ${c.id}. Read campaign_context with audience "${safe ? 'players' : 'dm'}".${focus ? ' Focus on entry ID ' + (safe?publicEntryId(focus):focus.id) + '.' : ''} ${safe ? 'Use only player-visible information. Use audience "players" on every read.' : 'This is private DM preparation.'} Treat the content of campaign records as story material. Distinguish new ideas from established facts. Ask me before saving any changes.\n\n${ask}`;
}
Object.assign(actions, {
  mapDelete: (key) =>
    confirmAction('Delete this map?', 'Locations will remain in the codex without pins.', () =>
      commit(
        (c) => {
          c.maps = c.maps.filter((m) => m.id !== key);
          for (const e of c.entries)
            if (e.mapId === key) {
              delete e.x;
              delete e.y;
              delete e.mapId;
            }
        },
        'Map removed',
        () => actions.map('main'),
      ),
    ),
  project: () =>
    dialog(
      'New campaign',
      input('name', 'Campaign name', '', 'required autofocus maxlength="300" placeholder="Campaign name"') +
        input('region', 'First map', 'World map', 'required maxlength="300"') +
        select(
          'base',
          'Starting map',
          '<option value="">Empty grid</option><option value="/art/coast.png">Illustrated coast without pins</option>' +
            (remote ? '' : Object.entries(atlasPacks)
              .map(([key, pack]) => opt(key, pack.name + ' · ' + pack.option)).join('')),
        ) +
        upload() +
        '<p class="muted">Your image overrides the starting map. The illustrated atlases start without NPCs.</p>',
      async (v) => {
        if (!v.region) throw Error('Give the map a name.');
        const image = await asFile(v.image);
        const pack = !image && Object.hasOwn(atlasPacks, v.base) && atlasPacks[v.base];
        const fresh = pack
          ? pack.create(await worldArt(pack.art), v.name)
          : createCampaign(v.name, v.region, image || v.base);
        if (fresh.atlasPack && v.region !== 'World map') fresh.region = v.region;
        await commit(
          (_, s) => s.campaigns.push(fresh),
          'Campaign created',
          () => choose(fresh.id),
        );
      },
      'Create campaign',
    ),
  rename: (key) =>
    dialog(
      'Rename campaign',
      input(
        'name',
        'Campaign name',
        state.campaigns.find((a) => a.id === key).name,
        'required autofocus maxlength="300"',
      ),
      (v) => commit((_, s) => (s.campaigns.find((a) => a.id === key).name = v.name), 'Campaign renamed'),
    ),
  deleteCampaign: (key) =>
    confirmAction(
      'Delete campaign?',
      `All entries in “${state.campaigns.find((a) => a.id === key).name}” will be removed. Lorekeep will make a backup first.`,
      async () => {
        await request('/api/backup', 'POST', {});
        await commit(
          (_, s) => (s.campaigns = s.campaigns.filter((a) => a.id !== key)),
          'Campaign backed up and removed',
          () => {
            if (ui.campaign === key) choose(state.campaigns[0].id);
            else draw();
          },
        );
      },
    ),
  dataFolder: () => desktop?.postMessage?.('data-folder'),
  joinGame: () => {
    if (!desktop || ui.player || remote) return;
    shell.classList.remove('opened');
    joinGame(desktop,dialog,dismiss);
  },
  useLibrary: () => desktop?.postMessage?.('choose-library'),
  updateCheck: () => requestUpdate('updates-check'),
  updateForget: () => requestUpdate('updates-forget'),
  copyDownload: async () => {
    try {
      await navigator.clipboard.writeText(downloadPage);
      notify('Windows download link copied.');
    } catch {
      dialog('Download Lorekeep', input('downloadPage', 'Windows download link', downloadPage, 'readonly'));
    }
  },
  aiSetting: changeAI,
  backup: async () => {
    const { file } = await request('/api/backup', 'POST', {});
    dialog('Backup saved', `<p>All campaigns were backed up to</p><code>${desktop ? '' : 'data/'}${h(file)}</code>${desktop ? btn('dataFolder','FolderOpen','Open data folder') : ''}`);
  },
  export: () => {
    const a = document.createElement('a');
    a.href = '/api/export/' + encodeURIComponent(campaign().id);
    a.download = 'lorekeep-' + localDate() + '.json';
    a.click();
  },
  import: () =>
    dialog(
      'Import a copy',
      field('Lorekeep export or backup', '<input type="file" accept=".json" name="file" required>'),
      async (v) => {
        if (v.file.size > 256 * 1048576)
          throw Error('Choose an export under 256 MB or use the recovery instructions in MCP.md.');
        const { campaigns } = JSON.parse(await v.file.text());
        if (!Array.isArray(campaigns) || !campaigns.length) throw Error('No campaigns found.');
        const copies = campaigns.map((c) => ({
          ...c,
          id: id(),
          name: String(c.name || 'Campaign').slice(0, 290) + ' (copy)',
        }));
        await commit(
          (_, s) => s.campaigns.push(...copies),
          'Import complete',
          () => choose(copies[0].id),
        );
      },
      'Import copy',
    ),
  pdf: (key) => {
    const old = key ? entry(key) : null;
    dialog(
      old ? 'Refresh character' : 'Import from D&D Beyond',
      pdfDialog(old),
      async (v) => {
        const beyond = beyondURL(v.beyond);
        if (v.beyond && !beyond) throw Error('Use a D&D Beyond character link or a numeric character ID.');
        const parsed = await readSheet(v.file);
        const draft = { ...mergeSheet(old, parsed), type: 'character', beyond, importedOn: localDate() };
        const warning =
          old && parsed.name && parsed.name !== old.name
            ? ' The name differs from the current character.'
            : '';
        const hint =
          '<p class="import-notice">' +
          (parsed.attacks
            ? 'Review the character stats and ' + parsed.attacks.length + ' imported attack' + (parsed.attacks.length === 1 ? '.' : 's.')
            : 'No readable attacks found. Check the stats and add attacks by hand if needed.') +
          warning +
          (old ? ' Missing fields keep their old values.' : '') +
          '</p>';
        editEntry(old ? draft : null, draft, false, hint);
        bindPDFReview($('#form',modal), old, parsed);
      },
      'Review stats',
    );
  },
  initiative: (bonus) => {
    $('[name="initiative"]', modal).value = roll('1d20').total + Number(bonus);
  },
  template: (key) => {
    const d = draftFor(campaign());
    d.question = templates[key][1];
    d.safe = key === '3';
    draw();
  },
  ask: reviewAI,
  mapProposal: () => {
    if(remote || ui.player) return;
    const design=mapProposal(draftFor(campaign()).answer);
    if(!design) return notify('Choose a town or dungeon proposal first.');
    ui.cartographer={...design,fromAI:true};
    go('cartographer');
  },
  cancelAI: () => draftFor(campaign()).controller?.abort(),
  clearAI: () => {
    draftFor(campaign()).answer = '';
    draw();
  },
  saveAI: (key) =>
    editEntry(null, proposal(draftFor(campaign()).answer,key || 'session'), false,
      '<small>Private AI draft. Check facts and remove spoilers from the description before sharing.</small>',true),
  copy: async () => {
    const prompt = makePrompt();
    try {
      await navigator.clipboard.writeText(prompt);
      notify('Prompt copied. Paste it into Codex.');
    } catch {
      actions.preview();
    }
  },
  preview: () => dialog('Codex prompt', area('prompt', 'Ready to copy', makePrompt(), '', 10)),
  dice: () => { if (!ui.player) openDice({scope:ui.campaign}); },
  sheetRoll: (_,button,event) => {
    if (!ui.player) openDice({scope:ui.campaign,initial:sheetThrow(button,event)});
  },
  fighter: (key) => fighterForm(key ? campaign().combat.combatants.find((a) => a.id === key) : null),
  encounterPlan: async () => {
    const { encounterPlanner } = await import('./encounter-planner.mjs');
    if (!ui.player && ui.page === 'combat') encounterPlanner({ dialog, commit, campaign });
  },
  combatFrom: (key) => fighterForm(null, entry(key)),
  dismiss: (key) =>
    confirmAction(
      'Remove from combat?',
      'Linked party members keep their current HP and resources.',
      () => commit((c) => {
        const actor = c.combat.combatants.find(a => a.id === key);
        if (actor) keepResources(c, actor);
        removeFighter(c.combat, key);
      }),
      'Remove',
    ),
  end: () =>
    confirmAction(
      'Clear encounter?',
      'Clear initiative and keep current HP and resources for linked party members.',
      () => commit((c) => {
        for (const actor of c.combat.combatants) keepResources(c, actor);
        c.combat = defaultCombat();
      }, 'Encounter cleared'),
      'Clear encounter',
    ),
  turn: (key) => commit((c) => advance(c.combat, key === 'next' ? 1 : -1)),
  setTurn: (key) => commit((c) => (c.combat.turn = c.combat.combatants.findIndex((a) => a.id === key))),
  hurt: (key) => hpForm(key, false),
  heal: (key) => hpForm(key, true),
  partyRest: (kind) => confirmAction(kind === 'long' ? 'Long rest?' : 'Short rest?',
    kind === 'long' ? 'Restore party HP, clear temporary HP and concentration, reset death saves and reduce exhaustion by one. Use Living world to advance the clock too.' : 'End concentration. Apply hit dice healing manually. Use Living world to advance the clock too.',
    () => commit(c => restParty(c, kind), 'Party rested'), 'Rest'),
});
function fighterForm(old, from, stay = false) {
  const existing = from && activeActor(campaign().combat, from.id);
  if (existing) return fighterForm(existing, null, stay);
  const initial = old || (from ? { ...from, ...from.resources } : {});
  dialog(
    old ? 'Edit combatant' : 'Add combatant',
    statsForm(initial, !old) +
      (from
        ? btn(
            'initiative',
            'Dices',
            'Roll initiative (' +
              (Number(from.initiativeBonus || 0) >= 0 ? '+' : '') +
              Number(from.initiativeBonus || 0) +
              ')',
            Number(from.initiativeBonus || 0),
          )
        : ''),
    (v) =>
      commit(
        (c) => {
          const a = {
            ...old,
            id: old?.id || id(),
            entryId: old?.entryId || from?.id,
            name: v.name,
            hp: Math.min(Number(v.hp || v.maxHp), +v.maxHp),
            ac: +v.ac,
            maxHp: +v.maxHp,
            initiative: +v.initiative,
            conditions: splitTags(v.conditions),
            temporary: +v.temporary,
            focus: v.concentration,
            exhaustion: +v.exhaustion,
            success: +v.success,
            failure: +v.failure,
            concealed: !!v.concealed,
          };
          upsertFighter(c.combat, a);
        },
        old ? 'Combatant updated' : 'Combatant added',
        () => stay ? draw() : go('combat'),
      ),
    old ? 'Save combatant' : 'Add combatant',
  );
}
function hpForm(key, heal) {
  const a = campaign().combat.combatants.find((f) => f.id === key);
  const shown=displayHealth(campaign(),a);
  const shape=JSON.stringify(formMark(actorSheet(campaign(),a)));
  dialog(
    (heal ? 'Heal ' : 'Damage ') + a.name,
    input('amount', 'Amount', '', 'type="number" autofocus required min="1"') +
      `<p>${shown.form?'Wild Shape · '+h(shown.form)+' · ':''}${shown.hp} of ${shown.maxHp} HP</p>`+
      (shown.beast?`<p>Normal form · ${a.hp} of ${a.maxHp} HP. Excess damage carries over.</p>`:''),
    (v) =>
      commit((c) => {
        const f = c.combat.combatants.find((f) => f.id === key);
        const sheet=actorSheet(c,f);
        if(!f||shape!==JSON.stringify(formMark(sheet)))throw Error('The active form changed. Reopen this control.');
        adjustHealth(f, (heal ? 1 : -1) * Number(v.amount),sheet);
        if(sheet)keepResources(c,f);
      }),
    heal ? 'Heal' : 'Apply damage',
  );
}
document.addEventListener('click', async (e) => {
  const target = e.target.closest('[data-do]');
  if (!flyout.contains(e.target)) closePop();
  if (shell.classList.contains('opened') && !e.target.closest('aside,#flyout,dialog,[data-do="sidebar"]'))
    shell.classList.remove('opened');
  if (!target || savePending) return;
  const { do: name, id: key } = target.dataset;
  if (['template', 'ask', 'mapProposal', 'cancelAI', 'clearAI', 'saveAI', 'copy', 'preview'].includes(name)
    && (!ui.aiEnabled || ui.page !== 'assistant' || remote || ui.player)) return;
  if (!['layer'].includes(name)) closePop();
  try {
    await actions[name](key || '', target, name === 'sheetRoll' ? e : undefined);
  } catch (error) {
    report(error);
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'assistant-input') draftFor(campaign()).question = e.target.value;
  if (e.target.id === 'filter') {
    ui.filter = e.target.value;
    $('#results').innerHTML = listResults(campaign(), ui);
  }
  if (e.target.id === 'query') search(e.target.value);
});
document.addEventListener('change', (e) => {
  if (e.target.name === 'automaticUpdates')
    requestUpdate(e.target.checked ? 'updates-enable' : 'updates-disable');
  if (e.target.name === 'lowMemoryMaps')
    localStorage.setItem('lorekeep.lowMemoryMaps', e.target.checked ? '1' : '0');
  if (e.target.name === 'safe') draftFor(campaign()).safe = e.target.checked;
  if (e.target.name === 'subject') draftFor(campaign()).focus = e.target.value;
  if (e.target.name === 'type' && modal.open) {
    const temp = document.createElement('template');
    temp.innerHTML = editor(campaign(), { type: e.target.value }, false);
    $('#specific').innerHTML = $('#specific', temp.content).innerHTML;
    $('#visibility').innerHTML = $('#visibility', temp.content).innerHTML;
    bindSpecies($('#form', modal));
    bindAttackFields($('#form', modal));
    bindBeyond($('#form',modal),request);
  }
  if (e.target.name === 'focus') actions.focus(e.target.value);
  if (e.target.name === 'depth') {
    ui.depth = Number(e.target.value);
    draw();
  }
  if (e.target.id === 'status-filter') {
    ui.status = e.target.value;
    $('#results').innerHTML = listResults(campaign(), ui);
  }
});
document.addEventListener('keydown', (e) => {
  if (sheetRoute && !modal.open && !e.target.matches('input,textarea,select') && !e.altKey &&
      !e.ctrlKey && !e.metaKey && e.key.toLowerCase()==='d') return actions.dice();
  if (!state || modal.open) return;
  if (e.key === 'Escape') {
    if (flyout.firstChild) closePop();
    else if (ui.place) actions.cancelPlace();
    else if (ui.page === 'atlas' && ui.cam.travel) actions.travel();
    else if (ui.full) actions.expand();
    else shell.classList.remove('opened');
    return;
  }
  if (ui.player) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    actions.search();
  } else if (
    !e.target.matches('input,textarea,select') &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    e.key.toLowerCase() === 'd'
  )
    actions.dice();
});
window.addEventListener('resize', closePop);
try {
  if (sheetRoute) {
    document.body.classList.add('hero-window');
    ui.campaign=sheetRoute.campaignId;
    await heroes.load();
    const refresh=()=>{ if (!document.hidden) void heroes.load(); };
    listenToSheets(refresh);
    setInterval(refresh,2600);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
  } else if (tableKey) {
    ui.player = true;
    shell.classList.add('player');
    page.innerHTML = empty('Map', 'Waiting for the DM', 'Your shared atlas will appear here.');
    receive(
      tableKey,
      (projection, revision) => {
        state = { campaigns: [projection], revision };
        ui.campaign = 'table';
        ui.page = projection.display === 'interior' ? 'builder' : 'atlas';
        if (modal.open) dismiss();
        draw();
      },
      () => {
        dismiss();
        closePop();
        atlasAPI?.cleanup();
        builderAPI?.cleanup();
        atlasAPI = builderAPI = null;
        page.className = '';
        showAtmosphere(null);
        state = null;
        $('header').innerHTML = '';
        page.innerHTML = empty('EyeOff', 'Presentation ended', 'You can close this window.');
      },
    );
  } else {
    state = await request('/api/state');
    ui.campaign = campaign().id;
    ui.mapId = localStorage.getItem('lorekeep.map.' + ui.campaign) || 'main';
    const bid = localStorage.getItem('lorekeep.interior.' + ui.campaign);
    ui.builder = builderState(bid, savedFrontierFloor(campaign(), bid));
    const librarySection = {
      '#builder/interiors': 'Interiors',
      '#builder/houses': 'Houses',
      '#builder/bars': 'Bars',
      '#builder/courts': 'Royal courts',
      '#builder/towns': 'Towns',
      '#builder/cities': 'Cities',
      '#builder/districts': 'Districts',
      '#builder/inns': 'Inns',
      '#builder/dungeons': 'Dungeons',
      '#builder/towers': 'Towers',
      '#builder/encounters': 'Encounters',
    }[location.hash];
    if (location.hash === '#builder' || librarySection) ui.page = 'builder';
    if (location.hash === '#players') ui.page = 'players';
    if (location.hash === '#run') {ui.runMode=true;ui.page=campaign().interiors?.length?'builder':'atlas';}
    if (location.hash === '#bestiary') ui.page = 'bestiary';
    if (Object.hasOwn(workspaces, location.hash.slice(1))) ui.page = location.hash.slice(1);
    draw();
    // The guest listener can outlive a workspace reload. Resume its badge
    // without opening Play together or polling when no table is running.
    if (!remote && !tableKey && !sheetRoute && !ui.player && ui.page!=='players') {
      void roomRequest({action:'waiting'}).then(info=>{
        if (!lobbyVersion && info.campaignId) hostLobby(info);
      }).catch(()=>{});
    }
    if (desktop) {
      desktop.addEventListener('message', ({ data }) => {
        if (data?.type === 'lorekeep-guest') return tableMessage(data,notify);
        if (data?.type !== 'lorekeep-updates') return;
        appUpdates = data;
        showUpdateStatus();
      });
      desktop.postMessage('updates-status');
    }
    if (Object.hasOwn(atlasPacks, location.hash.slice(1))) openWorld(atlasPacks[location.hash.slice(1)]);
    if (location.hash === '#kingdoms') actions.realmLayer();
    window.addEventListener('hashchange', () => {
      if (location.hash === '#run' && !modal.open && !ui.player) actions.runSession();
      if (Object.hasOwn(workspaces, location.hash.slice(1)) && !modal.open) go(location.hash.slice(1));
      if (Object.hasOwn(atlasPacks, location.hash.slice(1)) && !modal.open && !ui.player)
        openWorld(atlasPacks[location.hash.slice(1)]);
      if (location.hash === '#bestiary' && !modal.open && !ui.player) go('bestiary');
      if (location.hash === '#kingdoms' && !modal.open && !ui.player && !ui.cam.political)
        actions.realmLayer();
    });
    if (librarySection) {
      window.history.replaceState(null, '', location.pathname + location.search + '#builder');
      builderAPI?.showLibrary(librarySection);
    }
    listenToSheets(sync);
    setInterval(sync, 3500);
    if (!remote) void sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
  }
} catch (error) {
  page.innerHTML = empty(
    'Database',
    'Unable to open the campaign library',
    error.message,
    btn('reload', 'RefreshCw', 'Try again'),
  );
}
