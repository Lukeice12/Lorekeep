import { $, h, id, btn, icon, area, input, select, opt, check, clamp, nightToggle } from '../shared.mjs';
import { layerLocked, layerHidden, layerOfObject, landing, resizeMap, unlinkDestinations } from './construction.mjs';
import { groupMembers,extendSelection,detachGroups,restylePiece,shiftWithin,hideCategories,snapDecoration } from './decor-layout.mjs';
import { layoutActions,layoutInspector } from './decor-layout-ui.mjs';
import { constructionTools, constructionStroke, customPiece, scatterBrush, stampVariant, alignOpening } from './workshop.mjs';
import { workshopCommands, workshopInspector, workshopShelf, chooseTravellers } from './workshop-ui.mjs';
import {
  canLink,
  groupCenter,
  roomGroup,
  removeFloor,
  linkedFloors,
  catalog,
  confine,
  ordered,
  drawShape,
  floor,
  hit,
  shape,
  prop,
  token,
  kit,
  kits,
  makePlan,
  fitsStamp,
  positionStamp,
  buildingStamp,
  attachInterior,
  tools,
  textures,
  itemName,
  radians,
} from './model.mjs';
import {
  outdoorGroups,
  outdoorLabels,
  isGround,
  coversMap,
  groundSize,
  strokeShape,
  resizeStroke,
} from './outdoors.mjs';
import { pathEdges } from './materials.mjs';
import { inverseEdit, replayEdit } from './history.mjs';
import { isLightSource } from './lighting.mjs';
import { dressObject } from './decor-finish.mjs';
import { commonFirst as curated,categories as cats,lookupDecor } from './decor-index.mjs';
import { openDecor,rememberDecor,recentDecor,mountShelfSizer,shelfBatch } from './decor-library.mjs';
import { mountDecorMotion,motionEffects } from './decor-motion.mjs';
import { lightInspector,readLightInspector } from './light-inspector.mjs';
import { attemptAction, carryParty, doorState, floorRules, floorSight, paintMarks, sightRoster } from './explore.mjs';
import {
  explorationButton, explorationDialog, explorationInspector, guestHint, paintTool, visibleRoster,
} from './explore-ui.mjs';
import { isAddress, isRoof } from './large-towns.mjs';
import { bearings, directions, districtsOf, isTown, neighbour } from './districts.mjs';
import { promptName } from './encounters.mjs';
import { mapGallery, chooseInterior } from './gallery.mjs';
import { shelter } from '../atmosphere.mjs';
import { chargeStep, replaySteps } from './march.mjs';
import { polygon, ellipse, wallFace } from './terrain.mjs';
import { presets, makeNPC, portrait, statBlock } from './people.mjs';
import {
  render,
  pointerCandidates,
  propURI,
  cameraFit,
  swatches,
  materialPreview,
  overview,
  beginScene,
  endScene,
} from './render.mjs';

const button = (act, ic, label = '', val = '', cls = '', tip = '') =>
  btn(act, ic, label, val, cls, tip).replace('data-do=', 'data-w=');
// A copied group stays in this tab, scoped to its campaign.
let clipboard = null;
const favorites = () => new Set(JSON.parse(localStorage.getItem('lorekeep.favorites') || '[]'));
const furniture = [...catalog.values()];
const toolTitles = {
  ...Object.fromEntries(Object.entries(constructionTools).map(([k,v])=>[k,v[1]])),
  scatter:'Scatter brush', artwork:'Custom artwork',
  reveal: 'Reveal', cover: 'Cover', restore: 'Clear marks',
  brush: 'terrain brush',
  token: 'person',
  prop: 'furniture',
  kit: 'room kit',
  fill: 'Fill',
  oval: 'Oval',
  freehand: 'Freehand',
  ...Object.fromEntries(Object.entries(tools).map(([k, v]) => [k, v[1].toLowerCase()])),
};
const groundTools = {
  fill: ['PaintRoller', 'Fill'],
  oval: ['Circle', 'Oval'],
  freehand: ['Paintbrush', 'Freehand'],
};
const brushShapes = { round: 'Round brush', floor: 'Rectangle', oval: 'Oval', freehand: 'Freehand area' };
const strokeTool = (key) => key === 'path' || key === 'brush';
const indoorLabels = Object.fromEntries(
  Object.entries(textures).filter(([k]) => k === 'water' || !Object.hasOwn(outdoorLabels, k)),
);
const paints = ['room', 'floor', ...Object.keys(groundTools)];
const isSurface = (o) => o.kind === 'room' || o.kind === 'floor';
const canDress=o=>o&&isSurface(o)&&!o.artId&&!o.route&&!isGround(o)&&o.layer!=='terrain'&&o.layer!=='path'&&(o.layer==='indoor'||!Object.hasOwn(outdoorLabels,o.style));
const isTyping = (e) => e.target.matches('input,textarea,select,[contenteditable]');
const snap = (x, step) => (step ? Math.round(x / step) * step : x);
const locationOpts = (c, key) =>
  opt('', 'Unlinked', key) +
  c.entries
    .filter((e) => e.type === 'location')
    .map((e) => opt(e.id, e.name, key))
    .join('');
export function buildingForm(host, old, locationId = '', template = 'inn') {
  const loc = locationOpts(host.campaign(), old ? old.locationId : locationId);
  if (!old) return mapGallery(host, loc, template, template === 'blank');
  const size = (k, l, v) => input(k, l, v, 'type="number" required min="10" max="512"');
  host.dialog(
    'Map settings',
    input('name', 'Map name', old.name, 'autofocus required maxlength="300"') +
      select('locationId', 'World location', loc) +
      `<div class="split">${size('width', 'Width in squares', old.width)}${size('height', 'Height in squares', old.height)}</div>
     <small>Each square represents 5 ft. You can expand to 512 × 512 squares on each floor.</small>` +
      '<div class="split">'+select('horizontal','Resize from',opt('east','East edge','east')+opt('west','West edge','east'))+
      select('vertical','Resize from',opt('south','South edge','south')+opt('north','North edge','south'))+'</div>'+
      '<small>Resizing from the west or north moves all floors, fog, areas and incoming map links together.</small>'+
      btn('deleteInterior', 'Trash2', 'Delete map', old.id, 'danger'),
    async (v) => {
      const width = +v.width,
        height = +v.height;
      await host.commit(
        (c) => {
          if (width !== old.width || height !== old.height) {
            const {dx,dy}=resizeMap(c, old.id, width, height, v.horizontal==='west', v.vertical==='north');
            host.mapResized?.(c,old.id,dx,dy);
          }
          Object.assign(c.interiors.find(p=>p.id===old.id),{name:v.name,locationId:v.locationId});
        },
        'Map updated',
        () => host.open(old.id),
      );
    },
    'Save changes',
  );
}
export const lowMemoryMaps = () => localStorage.getItem('lorekeep.lowMemoryMaps') === '1';

export function builderState(bid = '', fid = '') {
  return {
    bid,
    fid,
    tab: 'props',
    cat: '',
    q: '',
    tool: 'select',
    asset: '',
    style: 'oak',
    terrainMode: 'ground',
    pathStyle: 'cobble',
    brushStyle: 'grass',
    pathWidth: 2, pathEdge:'none',
    brushWidth: 5,
    brushShape: 'round',
    blend: 0,
    variant: 'furnished',
    scatter: {group:'grove',radius:4,density:10,scale:1},
    straight: false,
    angle: 0,
    scale: 1,
    grid: true,
    snap: true, snapStep:.5,turnStep:15,surfaceSnap:true,wallSnap:true,
    names: false,
    lighting: true,
    previewFog: false,
    showFog: false,
    selected: new Set(),
    undo: [],
    redo: [],
    cam: null,
    hover: null,
    ghost: [],
    mini: false,
    palette: false,
  };
}
export function mountBuilder(host, v) {
  const controller = new AbortController(),
    signal = controller.signal;
  const root = host.root || $('#page'),
    header = host.header || $('header'),
    modal = $('dialog');
  const on = (t, k, f, opts = {}) => t.addEventListener(k, f, { ...opts, signal });
  beginScene();
  const me = host.campaign();
  v.night = me.night === true;
  v.showEmitters = !host.player;
  const campaignId = me.id;
  const player = host.player;
  const art = new Map((me.builderAssets || []).map(a => [a.id,a]));
  let plan = me.interiors?.find((p) => p.id === v.bid) || me.interiors?.[0],
    demo = !plan;
  if (!plan) {
    v.sample ??= makePlan(
      'inn',
      'The Copper Lantern',
      80,
      60,
      me.entries.find((e) => e.id === 'alder')?.id || '',
    );
    plan = v.sample.plan;
  }
  v.bid = plan.id;
  const getFloor = () => plan.floors.find((f) => f.id === v.fid) || plan.floors[0];
  let level = getFloor();
  // Player fog lives on the server projection (level.sight). The DM's
  // shading is a local preview only. Never carry it into a different floor.
  function resetFog(floor) {
    if (player || v.fogFloor === floor.id) return;
    v.fogFloor = floor.id;
    v.previewFog = false;
    v.showFog = false;
    v.sight = undefined;
  }
  resetFog(level);
  const town = () => !player && !demo && isTown(plan);
  const onStreet = () => level===plan.floors[0];
  const districtCount = () => districtsOf(host.campaign(),plan).length;
  const districtButton = () => button('districts','Signpost','Districts'+(plan.district?' · '+districtCount():''),
    '','district-open','Town districts · Browse and expand (G)');
  v.fid = level.id;
  const initialObjects = JSON.stringify(level.objects);
  if (v.last && v.last !== initialObjects) {
    v.undo = [];
    v.redo = [];
  }
  v.last = initialObjects;
  const roster = () =>
    new Map(
      [...host.campaign().entries, ...(demo ? v.sample.entries : [])]
        .filter((e) => ['npc', 'character'].includes(e.type))
        .map((e) => [e.id, e]),
    );
  const sortedList=()=>hideCategories(level,ordered(level.objects,level),player?null:v.hiddenCats);
  let people = roster(),
    sorted = sortedList(),
    busy = false,
    raf = 0,
    gesture = null,
    held = false,
    pointer = null;
  const chosen = () => v.selected.size ? sorted.filter((o) => v.selected.has(o.id)) : [];
  const fixed = o => !!o.locked || layerLocked(level,o);
  const reference = () =>
    !player && v.tool === 'token' && v.asset.startsWith('ref:') && !people.has(v.asset)
      ? host.reference(v.asset.slice(4))
      : null;
  const pick = (key) => people.get(key);
  const label = (o) => itemName(o, pick);
  const levelName = () =>
    `<div class="builder-floor">${icon('Layers3', 16)}<select aria-label="Current floor" id="floor-id">${plan.floors.map((f) => opt(f.id, f.name, level.id)).join('')}</select>${button('floors', 'Settings2', '', '', '', 'Manage floors')}${button('addFloor', 'Plus', '', '', '', 'Add floor')}</div>`;
  function top() {
    if (player) {
      header.innerHTML = `<div class="row playerbar">${icon('Eye')}<b>${h(plan.name)}</b> <span>${h(level.name)}</span>${host.tableKey ? '' : button('present', 'PanelRight', host.presenting() ? 'Stop presenting' : 'Present', '', 'push') + button('preview', 'EyeOff', 'Exit player view')}</div>`;
      return;
    }
    header.innerHTML = `<button data-do="nav" data-id="atlas" class="bt-back" title="Return to world atlas">${icon('ArrowLeft')} <img src="/mark.svg" width="27" alt=""> <span>Atlas</span></button>
    <div class="build-title"><small class="caps">${plan.district?'Town district':'World builder'}</small><button data-w="library" title="Switch maps"><span>${h(plan.name)}</span> ${icon('ChevronDown', 16)}</button></div>
    ${town()?districtButton():''}
    ${button('settings', 'Settings2', '', '', 'subtle', 'Map settings')}${button('stamp', 'MapPlus', 'New map', '', 'new-build', 'New map · Browse premade maps')}
    <div class="bt-actions push">${demo ? button('save', 'Save', 'Save example', '', 'bt-save', 'Save example to this campaign') : '<small id="local">' + (host.remote ? 'Synced with host' : 'Saved locally') + '</small>'}
    ${button('undo', 'Undo2', '', '', '', 'Undo (Ctrl Z)')}${button('redo', 'Redo2', '', '', '', 'Redo (Ctrl Y)')}
    ${btn('dice', 'Dices', '', '', 'header-die', 'Roll dice')}${host.presenting() ? button('present', 'CircleStop', 'Stop presenting', '', 'gold', 'Stop presenting') : button('preview', 'Eye', 'Player view', '', '', 'Player view')}</div>`;
    $('header [data-w=undo]').disabled = !v.undo.length;
    $('header [data-w=redo]').disabled = !v.redo.length;
  }
  top();
  root.innerHTML = `${player ? '' : '<div class="build-sidebar"></div>'}<div class="stage${v.night ? ' night' : ''}">
 <canvas tabindex="0" aria-label="Local map. Scroll to zoom, hold Space and drag to pan."></canvas>
 ${player ? '' : `<div class="district-edges"></div><div class="build-toolbar"></div><div class="town-nav"></div><canvas class="minimap" width="340" height="220" title="Click to move around this floor" hidden></canvas><div class="build-inspect"></div><div class="build-guidance"></div>`}
 <div class="build-bottom">${player ? '' : levelName()}<div class="bt-controls">
 ${player ? '' : button('snap', 'Crosshair', '', '', v.snap ? 'lit' : '', 'Snap to half squares') + button('grid', 'Grid3X3', '', '', v.grid ? 'lit' : '', 'Grid') + button('names', 'Tag', '', '', v.names ? 'lit' : '', 'NPC names') + (v.night ? '' : button('light', 'Sun', '', '', v.lighting ? 'lit' : '', 'Daytime glow on this screen')) + nightToggle(me) + button('mini', 'Map', '', '', v.mini ? 'lit' : '', 'Floor overview (M)')}
 ${player?button('pauseMotion','Play','','',localStorage.getItem('lorekeep.decor.motion')==='off'?'':'lit','Toggle map animations on this display'):''}
 ${button('minus', 'Minus', '', '', '', 'Zoom out')}<button data-w="fit" title="Fit rooms" aria-label="Fit rooms" class="bt-zoom">100%</button>${button('plus', 'Plus', '', '', '', 'Zoom in')}${button('extent', 'Scan', '', '', '', 'Fit entire floor')}</div></div>
 <div class="stage-scale"></div><div class="stage-hint"></div>${player ? '' : '<div class="sample-hint"></div>'}</div>`;
  const stage = $('.stage'),
    canvas = $('canvas', stage),
    // Chromium can keep this canvas in CPU memory. Keep accelerated panning
    // by default since the software path trades draw speed for lower memory.
    lowMemory = lowMemoryMaps(),
    ctx = canvas.getContext('2d', { alpha: false, ...(lowMemory ? { willReadFrequently: true } : {}) }),
    backdrop = !player && !lowMemory ? {} : null;
  if (player && host.move) stage.insertAdjacentHTML('beforeend', guestHint(level));
  const motionFrame=mountDecorMotion(canvas,signal);
  v.motion=localStorage.getItem('lorekeep.decor.motion')!=='off';
  const dim = { w: 0, h: 0, ratio: 1 };
  const sceneState = () => ({ ...dim, plan, level, people, sorted, art });
  const mapTools = host.mapTools?.({
    stage, canvas, signal, view: v,
    scene: sceneState,
    world: (event) => world(screen(event)), paint, setTool, saveObjects, chosen, refresh,
  });
  const miniature = $('.minimap', stage);
  const zoomLabel = $('.bt-zoom', stage), scaleLabel = $('.stage-scale', stage);
  let miniatureView, locator;
  if (miniature) {
    const jump = (e) => {
      if (!miniatureView) return;
      const b = miniature.getBoundingClientRect(),
        { unit, dx, dy } = miniatureView;
      v.autoFit = false;
      delete v.cam.privateFocus;
      v.cam.cx = clamp((((e.clientX - b.left) * miniature.width) / b.width - dx) / unit, 0, plan.width);
      v.cam.cy = clamp((((e.clientY - b.top) * miniature.height) / b.height - dy) / unit, 0, plan.height);
      paint();
    };
    on(miniature, 'pointerdown', (e) => {
      miniature.setPointerCapture(e.pointerId);
      jump(e);
    });
    on(miniature, 'pointermove', (e) => {
      if (miniature.hasPointerCapture(e.pointerId)) jump(e);
    });
  }
  function paint() {
    if (signal.aborted || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!dim.w || !dim.h) return;
      const actors = reference()
        ? new Map(people).set(v.asset, reference())
        : v.tool === 'token' && v.asset.startsWith('new:') && !people.has(v.asset)
          ? new Map(people).set(v.asset, presets[+v.asset.slice(4)])
          : v.pendingBuilding
            ? new Map([...people, ...v.pendingBuilding.entries.map((e) => [e.id, e])])
            : people;
      const scene = { ...sceneState(), people: actors, backdrop, lowMemory };
      render(ctx, scene, v, paint);
      motionFrame(scene,v,{editing:!!gesture,weather:stage.querySelector('.weather-layer')?.dataset.weather});
      if (locator) {
        const {target,ring}=locator;
        const {cx,cy,px}=v.cam;
        const size=Math.max(42,Math.max(target.w,target.h)*px+16);
        Object.assign(ring.style,{
          left:(dim.w/2+(target.x-cx)*px)+'px',top:(dim.h/2+(target.y-cy)*px)+'px',
          width:size+'px',height:size+'px',
        });
        if (ring.hidden) ring.hidden=false;
      }
      shelter(stage, scene, v);
      if (mapTools?.draw) {
        ctx.save();
        mapTools.draw(ctx, scene, v);
        ctx.restore();
      }
      if (host.drawOverlay) {
        ctx.save();
        host.drawOverlay(ctx,scene,v);
        ctx.restore();
      }
      host.cameraChanged?.({bid:plan.id,fid:level.id,...v.cam});
      if (miniature) {
        miniature.hidden = !v.mini;
        if (v.mini) miniatureView = overview(miniature, scene, v);
      }
      const zoom = Math.round((v.cam.px / 40) * 100) + '%';
      const scale = plan.width + ' × ' + plan.height + '  ·  5 ft / square';
      if (zoomLabel.textContent !== zoom) zoomLabel.textContent = zoom;
      if (scaleLabel.textContent !== scale) scaleLabel.textContent = scale;
    });
  }
  function fit(all = false) {
    v.autoFit = true;
    v.all = all;
    const room=plan.district && town() && onStreet() && dim.h>560?{w:dim.w-56,h:dim.h-80}:dim;
    v.cam = cameraFit(plan, level, room, all, player);
    paint();
  }
  function resize() {
    const w = stage.clientWidth,
      H = stage.clientHeight,
      r = Math.min(devicePixelRatio || 1, 2);
    if (w < 1 || !H || (dim.w === w && dim.h === H && dim.ratio === r)) return;
    Object.assign(dim, { w, h: H, ratio: r });
    canvas.width = Math.ceil(w * r);
    canvas.height = Math.ceil(H * r);
    if (!v.cam || v.autoFit) fit(v.all);
    else paint();
  }
  const observer = new ResizeObserver(resize);
  on(canvas, 'weatherchange', paint);
  observer.observe(stage);
  resize();
  function setTool(tool, key = '', reset = true) {
    v.tool = tool;
    v.asset = key;
    v.pendingArt = null;
    v.paintDecor=null;
    if (tool !== 'kit' || key !== 'building') v.pendingBuilding = null;
    v.ghost = [];
    v.hover = null;
    if (reset) {
      v.angle = 0;
      v.scale = 1;
    }
    if (tool !== 'select') v.selected.clear();
    if (!matchMedia('(max-width:925px) and (min-height:690px)').matches) v.palette = false;
    refresh();
  }
  let fogLevel, fogEye, fogNight;
  function districtEdges() {
    const bar=$('.district-edges',stage);
    const show=town()&&onStreet();
    stage.classList.toggle('has-districts',show);
    bar.hidden=!show||v.selected.size>0||!['select','pan'].includes(v.tool);
    if(bar.hidden)return;
    const c=host.campaign();
    bar.innerHTML=directions.map(dir=>{
      const {name,icon:glyph}=bearings[dir], other=neighbour(c,plan,dir);
      const hint=(other?'Go '+dir+' to '+other.name:'Add a district to the '+dir)+' · Shift + '+({north:'↑',south:'↓',east:'→',west:'←'})[dir];
      return '<button type="button" class="district-edge de-'+dir+(other?' linked':' vacant')+'" data-w="districtEdge" data-id="'+dir+
        '" title="'+h(hint)+'" aria-label="'+h(hint)+'">'+icon(glyph,17)+
        '<span>'+h(other?.name||name)+'</span>'+(other?'':icon('Plus',13))+'</button>';
    }).join('');
  }
  async function districts(dir='') {
    if(player||demo||gesture)return;
    const tool=await import('./district-ui.mjs');
    if(!signal.aborted)tool.openDistricts(host,plan,level,dir);
  }
  function refresh() {
    paint();
    mapTools?.refresh?.();
    if (player) return;
    v.showFog = floorRules(level).mode !== 'open' && (v.previewFog || paintTool(v.tool));
    if (!v.showFog) {
      fogLevel = undefined;
      v.sight = undefined;
    } else if (fogLevel !== level || fogEye !== v.visionId || fogNight!==v.night) {
      fogLevel = level;
      fogEye = v.visionId;
      fogNight = v.night;
      v.sight = floorSight(plan,level,demo?visibleRoster(people):sightRoster(host.campaign()),v.visionId,v.night).runs;
    }
    root.classList.toggle('palette-open', v.palette);
    canvas.dataset.tool = v.tool;
    const street = plan.floors[0];
    const count = street.objects.filter(isAddress).length;
    const nav = $('.town-nav', stage);
    nav.innerHTML = count
      ? (level !== street ? button('backTown', 'ArrowLeft', 'Town streets', street.id, 'back-to-town') : '') +
        button(
          'townGuide',
          'Building2',
          level === street ? 'Buildings · ' + count : '',
          '',
          '',
          'Browse buildings',
        )
      : '';
    if (!count || plan.generation) {
      const notes = level.objects.filter((o) => o.note && o.name !== promptName);
      if (notes.length) nav.insertAdjacentHTML('beforeend',button('dmGuide', 'BookKey', 'DM notes · ' + notes.length));
    } else if (plan.district && level.objects.some(o=>o.note && !isAddress(o))) {
      nav.insertAdjacentHTML('beforeend',button('dmGuide','BookKey','','','','District landmarks and DM notes'));
    }
    const venue = host.venueTools?.(plan);
    if (venue) nav.insertAdjacentHTML('beforeend', venue);
    nav.insertAdjacentHTML('beforeend', explorationButton(level, button));
    if (v.showFog) nav.insertAdjacentHTML('beforeend',
      button('endFogPreview', 'X', 'Fog preview', '', 'lit', 'End DM fog preview. Player vision is unchanged.'));
    if (!demo) nav.insertAdjacentHTML('beforeend',host.sceneTools?.(plan,level)||'');
    const box = $('.build-toolbar');
    const prompt = sorted.find((o) => o.kind === 'floor' && o.name === promptName && o.note);
    box.innerHTML =
      button('palette', 'Blocks', '', '', 'mobile-palette', 'Toggle library') +
      Object.entries(tools)
        .map(([key, [glyph, title, shortcut]]) =>
          button('tool', glyph, '', key, v.tool === key ? 'lit' : '', title + ' (' + shortcut + ')'),
        )
        .join('') +
      button('directory', 'List', '', '', '', 'Objects on this floor') +
      (prompt ? button('prompt', 'BookKey', '', prompt.id, 'lit', 'View encounter prompt (DM only)') : '');
    for (const node of root.querySelectorAll('[data-w=prop],[data-w=actor],[data-w=kit]'))
      node.classList.toggle('picked', node.dataset.id === v.asset);
    for (const node of root.querySelectorAll('.construct [data-w=tool]'))
      node.classList.toggle('lit', node.dataset.id === v.tool);
    const placing = ['prop', 'kit', 'token', 'door', 'window','artwork','spiral','arch'].includes(v.tool);
    const what =
      v.tool==='autofurnish'?'Auto furnish':
      v.tool==='artwork' ? art.get(v.asset)?.name :
      v.tool==='scatter' || constructionTools[v.tool] || paintTool(v.tool) ? toolTitles[v.tool] :
      v.tool === 'prop'
        ? catalog.get(v.asset)?.name
        : v.tool === 'token'
          ? v.asset.startsWith('new:')
            ? presets[+v.asset.slice(4)].role
            : reference()?.name || pick(v.asset)?.name
          : v.tool === 'kit'
            ? v.asset === 'paste'
              ? 'Copied layout'
              : v.asset === 'building'
                ? v.pendingBuilding.name
                : kits.find((k) => k[0] === v.asset)?.[1]
            : strokeTool(v.tool)
              ? textures[v[v.tool + 'Style']] +
                ' · ' +
                (v.tool === 'brush' && v.brushShape !== 'round'
                  ? brushShapes[v.brushShape]
                  : v[v.tool + 'Width'] + ' sq')
              : paints.includes(v.tool)
                ? (groundTools[v.tool] || tools[v.tool])[1] + ' · ' + textures[v.style]
                : tools[v.tool]?.[1];
    $('.build-guidance').innerHTML =
      placing || !['select', 'pan'].includes(v.tool)
        ? `<div class="placing-hint"><b>${h(what)}</b><span>${placing ? 'Click to place' : v.tool === 'text' ? 'Click to label' : v.tool === 'erase' ? 'Click to remove' : ['fill','autofurnish'].includes(v.tool) ? 'Click a room or floor' : v.tool === 'freehand' ? 'Trace an area' : v.tool === 'brush' ? (v.brushShape === 'freehand' ? 'Trace an area' : 'Drag to paint') : v.tool === 'path' ? (v.straight ? 'Drag a straight path' : 'Drag a path') : 'Drag to draw'}</span>${placing && (v.tool !== 'kit' || v.asset === 'building') && v.tool !== 'token' ? button('turn', 'RotateCw', '', '', '', 'Rotate (R)') : ''}${['prop','door','window','artwork','arch'].includes(v.tool)?button('placement','SlidersHorizontal','','','','Placement & visibility'):''}${button('done', 'X', '', '', '', 'Done (Esc)')}</div>`
        : '';
    showSelection();
  }
  // Selection never changes the map tools, floor list, or navigation menus.
  function showSelection() {
    districtEdges();
    const sample = $('.sample-hint', stage);
    const hint = demo && !v.selected.size && v.tool === 'select' ? 'Example · Edits save a copy with NPCs' : '';
    if (sample.textContent !== hint) sample.textContent = hint;
    inspect();
  }
  function findRoom(q){
    const target=hit(sorted.filter(canDress),q,0);
    const face=wallFace(level.objects,q);
    if(face&&(!target||target.w*target.h>face.w*face.h+.02))
      return shape('floor',face.x,face.y,face.w,face.h,0,{style: v.style||'oak',outline:face.outline,layer:'indoor'});
    return target;
  }
  function askRoom(){
    setTool('autofurnish');
    host.notify('Click inside a room, indoor floor or enclosed walls.');
  }
  async function studio(mode,target){
    if(player)return;
    const selected=chosen();
    const available=sorted.filter(canDress);
    const room=target||selected.find(canDress)||(available.length===1?available[0]:null);
    if(mode==='room'&&!room)return askRoom();
    if(v.tool==='autofurnish')setTool('select');
    const before=level;
    const {openDecorStudio}=await import('./decor-studio.mjs');
    if(signal.aborted||before!==level)return;
    const c=host.campaign(),refs=new Set();
    for(const entry of c.mechanisms||[]){refs.add(entry.source);refs.add(entry.target)}
    for(const o of level.objects)if(o.seated)refs.add(o.seated);
    for(const o of level.objects)if(o.interaction?.kind==='lights')
      for(const member of level.objects)if(member.groupId===o.interaction.target)refs.add(member.id);
    for(const row of c.economy?.accounts||[])if(row.objectId)refs.add(row.objectId);
    const virtual=room&&!level.objects.includes(room);
    const scene=sceneState();
    if(virtual)scene.level={...level,objects:level.objects.concat(room)};
    openDecorStudio({host,scene,v,signal,room,mode,protectedIds:[...refs],pickRoom:askRoom,
      place:stamp=>{
        v.pendingBuilding=stamp;setTool('kit','building');
        if(!fitsStamp(plan,stamp.w,stamp.h))v.angle=90;
        if(pointer)preview(pointer);
      },
      apply:async (result,key)=>{
        if(before!==level||signal.aborted||busy)throw Error('The map changed. Reopen this room before furnishing it.');
        const layout=result.objects.map(o=>o.id===room.id&&!fixed(o)?{...o,roomTemplate:key}:o);
        await saveObjects(layout,[room.id]);
        host.notify('Placed '+result.placed.length+' pieces. Undo restores the previous layout.');
      }
    });
  }

  function browseDecor(edit=false){
    const subset=edit?chosen().filter(o=>!o.artId&&catalog.has(o.asset)):[];
    openDecor({signal,v,existing:subset,arrange:edit?null:()=>studio('arrange').catch(host.report),
      onClose:()=>{if(v.tab==='props')results()},
      onPlace:(r,treatment,angle)=>{
        setTool('prop',r.id);v.paintDecor=treatment;v.angle=angle;
        if(pointer)preview(pointer);
      },
      onApply:(r,treatment,angle,paintOnly=false)=>{
        const changes=new Map();
        for(const o of subset){
          if(fixed(o))continue;
          const base=restylePiece(o,treatment,paintOnly?null:r.id,angle);
          if(!base){
            host.notify('Choose matching architecture and keep doorways linked, or just apply the finish.');
            return false;
          }
          if(base.w>plan.width||base.h>plan.height){host.notify('This piece is too large for the map.');return false}
          changes.set(o.id,base);
        }
        if(!changes.size){host.notify('Unlock the selection to edit it.');return false}
        if(!paintOnly)rememberDecor(r.id);
        transform(o=>changes.get(o.id)||o)?.catch(host.report);
      },
    });
  }
  function palette() {
    if (player) return;
    const el = $('.build-sidebar');
    const rosterPanel=$('.npc-roster',el);
    el.innerHTML = `<div class="shelf-head"><strong>Library</strong>${button('palette', 'X', '', '', 'mobile-palette', 'Close library')}</div>
    <div class="shelf-tabs">${[
      ['props', 'Sofa', 'Furnish'],
      ['build', 'BrickWall', 'Build'],
      ['terrain', 'Trees', 'Terrain'],
      ['people', 'UsersRound', 'People'],
    ]
      .map(([key, i, n]) => button('side', i, n, key, key === v.tab ? 'lit' : ''))
      .join('')}</div>
    ${!['build', 'terrain'].includes(v.tab) ? `<label class="shelf-search">${icon('Search', 16)}<input type="search" aria-label="Search library" placeholder="${v.tab === 'props' ? 'Search ' + furniture.length + ' objects…' : 'Find people or creatures…'}" value="${h(v.q)}"></label>` : ''}
    ${v.tab === 'props' ? `<div class="shelf-filter"><select aria-label="Furniture category" id="category">${opt('', 'All categories', v.cat) + opt('fav', 'Favorites', v.cat) + opt('recent','Recently used',v.cat) + cats.map((n) => opt(n, n, v.cat)).join('')}</select>${button('favorites', 'Star', '', '', v.cat === 'fav' ? 'lit' : '', 'Favorites')}</div>` : ''}
    ${v.tab==='props'?'<div class="dc-bar">'+button('decor','LibraryBig','Browse decorations')+button('recent','History','','',v.cat==='recent'?'lit':'','Recently used')+button('placement','SlidersHorizontal','','',v.hiddenCats?.length?'lit':'','Placement & visibility')+'</div>':''}
    ${v.tab==='props'?'<div class="ds-bar">'+button('arrange','LayoutGrid','Arrangements')+button('furnish','WandSparkles','Auto furnish')+'</div>':''}
    <div class="shelf-scroll"></div>
    <div class="shelf-end">${button('stamp', 'LayoutGrid', 'Map library') + button('library', 'FolderOpen', '', '', '', 'Saved maps')}${button('layers','Layers3','','','','Manage layers')}${button('help', 'CircleHelp', '', '', '', 'Controls & shortcuts')}</div>`;
    if(rosterPanel) $('.shelf-end',el).before(rosterPanel);
    results();
  }
  function edgeMenu(id,edge,locked=false) {
    return `<label class="inspect-material">Path edges <select id="${id}" aria-label="Path edges" ${locked?'disabled':''}>${Object.entries(pathEdges).map(([k,n])=>opt(k,n,edge||'none')).join('')}</select></label>`;
  }
  function terrainShelf() {
    const mode = v.terrainMode;
    const groups =
      mode === 'path'
        ? [outdoorGroups[1], outdoorGroups[2], outdoorGroups[0], outdoorGroups[3], ...outdoorGroups.slice(4)]
        : outdoorGroups;
    const tabs = [
      ['ground', 'Layers', 'Ground'],
      ['brush', 'Paintbrush', 'Brush'],
      ['path', 'Route', 'Path'],
    ];
    const modes = `<div class="terrain-modes">${tabs.map(([k, glyph, title]) => button('terrainMode', glyph, title, k, k === mode ? 'lit' : '')).join('')}</div>`;
    const shapeChoice =
      mode === 'brush'
        ? `<select id="brush-shape" aria-label="Brush shape">${Object.entries(brushShapes)
            .map(([k, n]) => opt(k, n, v.brushShape))
            .join('')}</select>`
        : '';
    const settings =
      mode === 'ground'
        ? `<p>Outdoor ground sits beneath paths, rooms and indoor floors.</p>
       <div class="terrain-current">${icon('Layers', 15)}<strong id="ground-status"></strong>${button('clearGround', 'Trash2', '', '', '', 'Clear ground to grid')}</div><div class="ground-conversion"></div>`
        : `<p>${mode === 'path' ? 'Drag to draw a path under buildings. Hold Shift for a straight line.' : v.brushShape === 'round' ? 'Click or drag to paint beneath paths and buildings.' : 'Drag to draw an area beneath paths and buildings.'}</p>
       ${shapeChoice}
       ${mode==='path'?edgeMenu('paint-edge',v.pathEdge):''}
       ${
         mode === 'brush' && v.brushShape !== 'round'
           ? ''
           : `<label class="terrain-width">${mode === 'path' ? 'Path' : 'Brush'} width <output id="paint-size">${v[mode + 'Width']} sq</output>
       <input aria-label="${mode === 'path' ? 'Path' : 'Brush'} width" id="paint-width" type="range" min=".5" max="${mode === 'path' ? 12 : 32}" step=".5" value="${v[mode + 'Width']}"></label>`
       }
       ${mode === 'path' ? `<div class="terrain-lines">${button('line', 'Route', 'Freehand', 'curve', v.straight ? '' : 'lit') + button('line', 'MoveRight', 'Straight', 'straight', v.straight ? 'lit' : '')}</div>` : ''}`;
    return (
      `<div class="terrain-options">${modes}${settings}${mode!=='ground'?'<label class="terrain-width">Edge blending <output id="blend-size">'+Math.round(v.blend*100)+'%</output><input id="blend-width" type="range" min="0" max="100" step="5" aria-label="Edge blending" value="'+Math.round(v.blend*100)+'"></label>':''}</div>` +
      groups
        .map(
          ([group, items]) =>
            `<div class="shelf-label">${group}</div><div class="materials terrain-materials">${Object.entries(
              items,
            )
              .map(
                ([k, name]) =>
                  `<button data-w="land" data-id="${k}"><canvas data-material="${k}" width="154" height="58" style="background-color:${swatches[k]}"></canvas>${name}</button>`,
              )
              .join('')}</div>`,
        )
        .join('')
    );
  }
  let shelfObserver;
  function results() {
    shelfObserver?.disconnect();
    const el = $('.shelf-scroll'),
      q = v.q.toLowerCase().trim().split(/\s+/),
      match = (s) => q.every((t) => s.toLowerCase().includes(t));
    const stars = favorites();
    if (v.tab === 'props') {
      const matches=lookupDecor(v.cat==='recent'?recentDecor().map(k=>catalog.get(k)):curated,
        v.q,{},['recent','fav'].includes(v.cat)?'':v.cat,v.cat==='fav'?stars:null);
      const n=Math.max(1,Math.ceil(matches.length/shelfBatch)),pg=v.shelfPage=clamp(v.shelfPage||0,0,n-1);
      const list=matches.slice(pg*shelfBatch,(pg+1)*shelfBatch);
      const pager=n<=1?'':`<div class="dc-page">${button('shelfPage','ChevronLeft','','-1','','Previous decorations')}<span>${matches.length} · Page ${pg+1}/${n}</span>${button('shelfPage','ChevronRight','','1','','Next decorations')}</div>`;
      el.innerHTML =
        pager+`<div class="asset-cards" data-results="${matches.length}">${list.map((p) => `<div class="asset-cell"><button data-w="prop" data-id="${p.id}" class="asset-card ${v.asset === p.id ? 'picked' : ''}" draggable="true" title="${h(p.name)} · ${p.w} × ${p.h}"><img alt="" draggable="false" data-prop="${p.id}"><span>${h(p.name)}</span></button><button data-w="star" data-id="${p.id}" title="Toggle favorite" class="star ${stars.has(p.id) ? 'starred' : ''}">${icon('Star', 13)}</button></div>`).join('')}</div>` +
        (list.length
          ? pager
          : `<p>${v.cat === 'fav' ? 'Star an object to keep it here.' : v.cat==='recent'?'Placed objects appear here.':'No matching objects.'}</p>`);
      for(const b of el.querySelectorAll('[data-w=shelfPage]'))b.disabled=b.dataset.id==='1'?pg===n-1:!pg;
    } else if (v.tab === 'terrain') {
      el.innerHTML = terrainShelf();
    } else if (v.tab === 'build') {
      el.innerHTML = `${button('interiors', 'HousePlus', 'Browse furnished interiors', '', 'create-person')}${button('towns', 'Building2', 'Towns with interiors', '', 'create-person')}${button('dungeons', 'Skull', 'Browse dungeons', '', 'create-person')}${button('encounters', 'Dices', 'Random encounters', '', 'create-person')}${clipboard?.id === campaignId ? button('paste', 'Copy', 'Paste layout (' + clipboard.items.length + ' objects)', '', 'create-person') : ''}<div class="shelf-label">Construction</div><div class="construct">${['room', 'floor', 'fill', 'wall', 'door', 'window', 'oval', 'freehand', 'text'].map((k) => button('tool', ...(groundTools[k] || tools[k]).slice(0, 2), k, k === v.tool ? 'lit' : '')).join('')}</div>
     <div class="shelf-label" id="material-label">Floor material</div><div class="materials">${Object.entries(
       indoorLabels,
     )
       .map(
         ([k, n]) =>
           `<button data-w="surface" data-id="${k}" class="${k === v.style ? 'lit' : ''}"><canvas data-material="${k}" width="154" height="58" style="background-color:${swatches[k]}"></canvas>${n}</button>`,
       )
       .join('')}</div>
     ${!demo ? button('districts','Signpost','Town districts','','create-person') : ''}
     ${button('side', 'Trees', 'Outdoor ground & paths', 'terrain', 'create-person')}
     ${button('ground', 'Layers', 'Fill map background', '', 'create-person', 'Cover this floor beneath all rooms and objects')}
     <div class="shelf-label">Furnished rooms</div><div class="asset-cards">${kits.map(([k, n, img]) => `<button class="asset-card ${v.asset === k ? 'picked' : ''}" data-w="kit" data-id="${k}"><img alt="" src="${propURI(img)}"><span>${n}</span></button>`).join('')}</div>`;
    } else {
      const entryRow = (e, k, subtitle) =>
        `<button class="roster ${v.asset === k ? 'picked' : ''}" data-w="actor" data-id="${h(k)}">${portrait(e)}<span><b>${h(e.name)}</b><small>${h(subtitle)}</small></span></button>`;
      const existing = [...people.values()].filter((e) =>
        match([e.name, e.role, e.classLevel, e.species, e.type].join(' ')),
      );
      el.innerHTML =
        button('bestiary', 'Ghost', 'Browse bestiary', '', 'create-person') +
        button('newNPC', 'UserRoundPlus', 'Create NPC', '', 'create-person') +
        `<div class="shelf-label">Campaign · ${existing.length}</div>` +
        existing.map((e) => entryRow(e, e.id, e.role || e.classLevel || e.type.toUpperCase())).join('') +
        (v.q.trim()
          ? `<div class="shelf-label">Bestiary · new tokens</div>` +
            host
              .references(v.q)
              .map((p) => entryRow(p, 'ref:' + p.key, p.caption))
              .join('')
          : '') +
        `<div class="shelf-label">NPC presets</div><small>Place a preset to add a new person to the codex.</small>` +
        presets
          .map((p, i) =>
            match(p.name + ' ' + p.role)
              ? entryRow(p, 'new:' + i, p.role + ' · HP ' + p.maxHp + ' · AC ' + p.ac)
              : '',
          )
          .join('');
    }
    el.insertAdjacentHTML('afterbegin',workshopShelf(host.campaign(),v,button,level));
    // Loading=lazy does not defer inline SVG data URLs. Only build the
    // furniture illustrations beside the visible part of the shelf.
    if (v.tab === 'props') {
      shelfObserver = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            if (!target.isConnected) continue;
            if (isIntersecting) target.src = propURI(target.dataset.prop);
            else target.removeAttribute('src');
          }
        },
        { root: el, rootMargin: '150px 0px' },
      );
      for (const img of el.querySelectorAll('img[data-prop]')) shelfObserver.observe(img);
    }
    const previews = [];
    const materials = el.querySelectorAll('canvas[data-material]');
    // Keep the palette interactive while uncached procedural swatches are drawn.
    function drawBatch() {
      const start = performance.now();
      while (previews.length) {
        const c = previews.shift();
        if (signal.aborted || !c.isConnected) return;
        materialPreview(c, c.dataset.material);
        if (performance.now() - start > 10 && previews.length) {
          requestAnimationFrame(drawBatch);
          return;
        }
      }
    }
    if (materials.length) {
      // A tiny swatch may need an entire procedural tile. Build it on approach.
      shelfObserver = new IntersectionObserver(
        (entries, observer) => {
          const idle = previews.length === 0;
          for (const { target, isIntersecting } of entries) {
            if (!isIntersecting || !target.isConnected) continue;
            observer.unobserve(target);
            previews.push(target);
          }
          if (idle && previews.length) requestAnimationFrame(drawBatch);
        },
        { root: el, rootMargin: '150px 0px' },
      );
      for (const canvas of materials) shelfObserver.observe(canvas);
    }
    el.scrollTop = v.scroll || 0;
    materialState();
  }
  function materialState() {
    if (player) return;
    if (v.tab === 'terrain') {
      const mode = v.terrainMode,
        ground = level.objects.find(isGround),
        cover = mode === 'ground' ? outdoorCover() : null,
        visible = cover || ground;
      const match = mode === 'ground' ? !visible?.artId && visible?.style : v[mode + 'Style'];
      const status = $('#ground-status', root),
        clear = $('[data-w=clearGround]', root);
      if (status) status.textContent = visible ? art.get(visible.artId)?.name || textures[visible.style] || 'Custom' : 'Empty grid';
      if (clear) clear.disabled = !!cover || !ground;
      const option = $('.ground-conversion', root);
      if (option) {
        option.innerHTML = cover
          ? `<small>Swatches update the large outdoor ${cover.kind}. Convert it to fill the whole level without a border.</small>${button('convertGround', 'Layers', 'Convert to ground', cover.id)}`
          : '';
      }
      for (const node of root.querySelectorAll('[data-w=land]')) {
        const active = node.dataset.id === match;
        node.classList.toggle('lit', active);
        node.setAttribute('aria-pressed', String(active));
      }
      return;
    }
    if (v.tab !== 'build') return;
    const set = chosen().filter(isSurface);
    const match = set.length ? set[0].style : v.style;
    const label = $('#material-label', root);
    if (label) label.textContent = set.length ? 'Apply to selection' : 'Floor material';
    for (const node of root.querySelectorAll('[data-w=surface]')) {
      const active = node.dataset.id === match && set.every((o) => o.style === match);
      node.classList.toggle('lit', active);
      node.setAttribute('aria-pressed', String(active));
    }
  }
  function inspect() {
    materialState();
    const pane = $('.build-inspect');
    const sel = chosen(),
      o = sel[0],
      single = sel.length === 1;
    if(locator && (locator.hidden ? sel.length || v.tool!=='select' : !single || o!==locator.target)) clearLocator();
    if (!player) host.highlightNPC?.(locator?.target.entryId || (single && o.kind==='token' ? o.entryId : ''));
    if (!o || !['select', 'pan'].includes(v.tool)) {
      if (pane.firstChild) pane.replaceChildren();
      return;
    }
    const e = single ? pick(o.entryId) : null;
    pane.classList.toggle('left', dim.w > 650 && (o.x - v.cam.cx) * v.cam.px >= (isSurface(o) ? -1 : dim.w / 2 - 340));
    const locked = sel.every((s) => s.locked),
      hidden = sel.every((s) => s.hidden);
    const lights = sel.filter(isLightSource);
    const switchLights = lights.length
      ? button(
          'switchLights',
          'Lightbulb',
          (lights.some((s) => !s.unlit) ? 'Turn off ' : 'Turn on ') +
            (lights.length === 1 ? 'light' : lights.length + ' lights'),
          '',
          'inspect-wide',
        )
      : '';
    const target = single && plan.floors.find((f) => f.id === o.toFloor);
    const itemButtons = `<div class="bt-row">${e ? button('editPerson', 'Pencil', '', '', '', 'Edit record') : button('turn', 'RotateCw', '', '', '', 'Rotate 90° (R)')}${e ? button('visibility', e.visible ? 'EyeOff' : 'Eye', '', '', e.visible ? 'lit' : '', e.visible ? 'Make record private' : 'Share name and description') : button('copy', 'Copy', '', '', '', 'Duplicate (Ctrl D)')}${button('lock', locked ? 'Lock' : 'LockOpen', '', '', locked ? 'lit' : '', locked ? 'Unlock' : 'Lock position')}${e && !e.visible ? '' : button('hide', hidden ? 'EyeOff' : 'Eye', '', '', hidden ? 'lit' : '', hidden ? 'Reveal on player map' : 'Hide on player map')}${button('remove', 'Trash2', '', '', 'danger', 'Remove selection (Delete)')}</div>`;
    pane.innerHTML = `<div class="inspector"><div class="selection-title">${e ? portrait(e) : ''}<div><small>${h(e ? e.role || e.classLevel || e.type : single ? (o.route ? (o.layer === 'path' ? 'Path' : 'Terrain brush') : toolTitles[o.kind]) : 'Selection')}</small><h3>${single ? h(label(o)) : sel.length + ' objects'}</h3></div>${button('clear', 'X', '', '', '', 'Deselect')}</div>
    ${e ? statBlock(e, host.campaign().combat) + `<div class="inspect-links">${button('record', 'BookOpen', 'Open record', e.id)}${button('fight', 'Swords', host.campaign().combat?.combatants?.some((a) => a.entryId === e.id) ? 'View combat' : 'Combat', e.id)}</div>${!e.visible ? '<small>DM only. Share the record to show this token to players.</small>' : ''}` : ''}
    ${single && !e ? `<div class="dimensions"><span>${+o.w.toFixed(2)} × ${+o.h.toFixed(2)} squares</span>${button('properties', 'Settings2', 'Edit')}</div>${o.note ? '<p>' + h(o.note) + '</p>' : ''}` : ''}
    ${
      single && isSurface(o)
        ? `<label class="inspect-material">Floor <select aria-label="Floor material" id="fill-choice">${Object.entries(
            o.route ? outdoorLabels : textures,
          )
            .map(([k, n]) => opt(k, n, o.style))
            .join('')}</select></label>` +
          (o.route
            ? `<label class="inspect-material">Width (squares) <input aria-label="Stroke width" id="stroke-width" type="number" step=".5" min=".5" max="32" value="${o.pathWidth}" ${o.locked ? 'disabled' : ''}></label>` + (o.layer==='path'?edgeMenu('stroke-edge',o.pathEdge,o.locked):'')
            : button('group', 'Blocks', 'Select room & contents', '', 'inspect-wide'))
        : ''
    }
    ${single&&canDress(o)?button('furnish','WandSparkles','Auto furnish this room','','inspect-wide'):''}
    ${sel.every(q=>!q.artId&&catalog.has(q.asset)) ? button('decorEdit','WandSparkles',single?'Style & variants':'Replace or restyle','','inspect-wide'):''}
    ${switchLights}
    ${single ? explorationInspector(o, e, target, button) : ''}
    ${single && !player && !demo ? host.treasuryButton?.(o,e) || '' : ''}
    ${single && !player && !demo ? host.objectTools?.(o,e,plan,level) || '' : ''}
    ${single && isRoof(o) && !o.toFloor && level === plan.floors[0] ? button('attachInterior', 'HousePlus', 'Add a furnished interior', '', 'inspect-wide enter-address') : ''}
    ${target ? button('follow', isAddress(o) ? 'DoorOpen' : 'Layers3', (isAddress(o) ? 'Enter ' : 'Go to ') + target.name, target.id, isAddress(o) ? 'inspect-wide enter-address' : 'inspect-wide') : ''}
    ${single && ['prop', 'token'].includes(o.kind) ? `<div class="size-control">Size ${button('scale', 'Minus', '', 'down', '', 'Smaller')}${button('scale', 'Plus', '', 'up', '', 'Larger')}${o.kind === 'prop' ? button('mirror', 'FlipHorizontal2', '', '', '', 'Flip') + button('top', 'BringToFront', '', '', '', 'Front of layer') : ''}</div>` : ''}
    ${itemButtons}${layoutInspector(v,sel,button)}${sel.length > 1 ? button('clip', 'Copy', 'Copy layout', '', 'inspect-wide', 'Copy for use on another floor (Ctrl C)') : ''}
    ${workshopInspector(host.campaign(),level,sel,button)}</div>`;
  }

  function update(next, sel = []) {
    clearLocator();
    const before=level;
    plan = next;
    level = getFloor();
    v.fid = level.id;
    sorted = sortedList();
    people = roster();
    v.last = JSON.stringify(level.objects);
    v.selected = new Set(sel);
    v.ghost = [];
    v.moving = null;
    v.hover = null;
    top();
    refresh();
    const overlays=f=>f.objects.filter(o=>o.artId && o.kind==='prop').length;
    if (v.tab === 'people' || (art.size && overlays(before)!==overlays(level))) results();
  }
  async function write(next, more = [], sel = [], after = () => {}, accountMovement = null) {
    if (busy || player) return;
    busy = true;
    try {
      if (demo && host.campaign().interiors?.some((p) => p.id === next.id))
        throw Error('The map was already saved. Reopen it before editing.');
      const saved = () => {
        demo = false;
        v.sample = null;
        after();
        update(
          host.campaign().interiors.find((p) => p.id === next.id),
          sel,
        );
        host.publish();
      };
      if (!demo && accountMovement && !more.length && host.commitObjects && host.campaign().interiors?.includes(plan)) {
        await host.commitObjects({ level, next, accountMovement }, saved);
        return;
      }
      await host.commit(
        (c) => {
          const plans = (c.interiors ??= []);
          const index = plans.findIndex((p) => p.id === next.id);
          if (index < 0) {
            if (!demo) throw Error('The map was removed. Reopen the builder.');
            plans.push(next);
            c.entries.push(...v.sample.entries);
          } else {
            const prior = plans[index].floors.find((f) => f.id === level.id);
            const following = next.floors.find((f) => f.id === level.id);
            if (prior && following && accountMovement) accountMovement(c.combat, prior.objects, following.objects);
            plans[index] = next;
          }
          c.entries.push(...more);
          unlinkDestinations(c);
        },
        demo ? 'Map and sample characters saved' : '',
        saved,
      );
    } finally {
      busy = false;
    }
  }
  async function saveObjects(objects, sel = [], entries = [], history = 'edit') {
    if(history==='edit' && level.objects.some(o=>o.seated)){
      const former=new Map(level.objects.map(o=>[o.id,o]));
      const next=new Map(objects.map(o=>[o.id,o]));
      objects=objects.map(o=>{
        if(!o.seated)return o;
        const old=former.get(o.id),seat=next.get(o.seated),before=former.get(o.seated);
        if(seat&&before&&before.x===seat.x&&before.y===seat.y&&old?.x===o.x&&old.y===o.y)return o;
        const {seated,...standing}=o;return standing;
      });
    }
    if (level.layers && !['undo','redo','resolve'].includes(history)) {
      const old = new Map(level.objects.map(o => [o.id,o]));
      const next = new Map(objects.map(o => [o.id,o]));
      if (level.objects.some(o => layerLocked(level,o) && next.get(o.id)!==o) ||
          objects.some(o => old.get(o.id)!==o && (layerLocked(level,o) || layerHidden(level,o))))
        throw Error('Show and unlock the layer under Layers before editing it.');
    }
    const prev = inverseEdit(level.objects, objects);
    const next = { ...plan, floors: plan.floors.map((f) => (f.id !== level.id ? f : { ...f, objects })) };
    await write(next, entries, sel, () => {
      if (history === 'edit') {
        v.undo.push(prev);
        v.redo = [];
      }
      if (history === 'undo') {
        v.undo.pop();
        v.redo.push(prev);
      }
      if (history === 'redo') {
        v.redo.pop();
        v.undo.push(prev);
      }
      if (v.undo.length > 120) v.undo.shift();
    }, (combat, before, following) => {
      prev.movement = history === 'undo' || history === 'redo'
        ? replaySteps(combat, v[history].at(-1)?.movement)
        : chargeStep(combat, before, following, { entries:host.campaign().entries,dm:true,level });
    });
  }
  function transform(fn, force = false) {
    const set = chosen();
    if (!set.length) return;
    if (set.every(o => layerLocked(level,o) || (!force && o.locked))) {
      host.notify('Unlock the selection to edit it.');
      return;
    }
    return saveObjects(
      level.objects.map((o) =>
        v.selected.has(o.id) && !layerLocked(level,o) && (force || !o.locked) ? confine(fn({ ...o }), plan) : o,
      ),
      set.map((o) => o.id),
    );
  }
  function remove(set) {
    const ids = new Set(set.filter((o) => !fixed(o)).map((o) => o.id));
    if (!ids.size) return host.notify('Unlock this object first.');
    return saveObjects(level.objects.filter((o) => !ids.has(o.id)));
  }
  function rotate(step=90) {
    if (v.tool !== 'select' && v.tool !== 'pan') {
      const stamp = v.pendingBuilding;
      if (stamp && !fitsStamp(plan, stamp.w, stamp.h, v.angle + 90))
        return host.notify('The rotated building is too large for this map.');
      if(v.tool==='kit')step=90;
      v.angle = (v.angle + step + 360) % 360;
      if (pointer) preview(pointer);
      return;
    }
    const center = groupCenter(chosen().filter((o) => !fixed(o)));
    const rad=step*Math.PI/180,s=Math.sin(rad),c=Math.cos(rad);
    return transform((o) => ({
      ...o,
      x: center.x+(o.x-center.x)*c-(o.y-center.y)*s,
      y: center.y+(o.y-center.y)*c+(o.x-center.x)*s,
      angle: (o.angle + step + 360) % 360,
    }));
  }
  function copyGroup() {
    const items = chosen().filter((o) => o.kind !== 'token');
    if (!items.length) return host.notify('Select a room or furnished area to copy.');
    const { x, y } = groupCenter(items);
    clipboard = {
      id: campaignId,
      items: items.map(({ toFloor, destination, layerId, ...o }) => ({ ...o, x: o.x - x, y: o.y - y, locked: false })),
    };
    if (v.tab === 'build') results();
    host.notify('Copied ' + items.length + ' objects. Use Ctrl V or Build to paste.');
  }
  function pasteGroup() {
    if (clipboard?.id !== campaignId) return host.notify('Copy a selection first.');
    setTool('kit', 'paste');
  }
  function duplicate() {
    const rooms=new Map();
    const copies = chosen()
      .filter((o) => o.kind !== 'token')
      .map((o) => {
        const copy = confine({ ...o, id: id(), x: o.x + 1, y: o.y + 1, locked: false }, plan);
        if(['room','floor'].includes(o.kind))rooms.set(o.id,copy.id);
        delete copy.destination;
        if (isAddress(o)) {
          delete copy.toFloor;
          delete copy.name;
          delete copy.note;
        }
        return copy;
      });
    if (!copies.length) return host.notify('Place another NPC from People.');
    detachGroups(copies,rooms);
    return saveObjects(
      [...level.objects, ...copies],
      copies.map((o) => o.id),
    );
  }
  async function ensure() {
    if (demo) {
      await write(plan, [], [...v.selected]);
      localStorage.setItem('lorekeep.interior.' + campaignId, plan.id);
    }
  }
  function changeFloor(key) {
    const street = plan.floors[0];
    const town = street.objects.some(isAddress);
    if (town && level === street && key !== street.id) v.streetView = { ...v.cam };
    v.fid = key;
    v.cam = town && key === street.id && level !== street ? v.streetView : null;
    v.autoFit = !v.cam;
    v.all = false;
    v.hover = null;
    if (town || paintTool(v.tool)) {
      v.tool = 'select';
      v.pendingBuilding = null;
      v.palette = false;
    }
    v.undo = [];
    v.redo = [];
    v.last = null;
    v.selected.clear();
    v.ghost = [];
    v.moving = null;
    // Keep the DM's canvas, palette and decoded thumbnails mounted on ordinary
    // floor changes. Remount for structural edits, other projections, or active
    // tools whose private gesture state belongs to the previous floor.
    const chooser = $('#floor-id', stage);
    const target = getFloor();
    if (player || demo || busy || gesture || pointers.size || v.tacticPanel ||
        !['select','pan'].includes(v.tool) || key !== target.id || level === target ||
        !chooser || chooser.options.length !== plan.floors.length || !host.campaign().interiors?.includes(plan)) {
      host.redraw();
      return;
    }
    resetFog(target);
    v.marquee = pointer = null;
    canvas.title = '';
    canvas.style.cursor = 'grab';
    chooser.value = key;
    update(plan);
    if (!v.cam) fit();
    host.publish();
  }
  function floorForm(adding) {
    const title = adding ? 'Add floor' : 'Manage floor';
    host.dialog(
      title,
      input(
        'name',
        'Floor name',
        adding ? 'Level ' + (plan.floors.length + 1) : level.name,
        'required autofocus maxlength="300"',
      ) +
        check('dark','No daylight · underground or enclosed floor',!!level.dark) +
        check('motion','Animate decorations and lights on this floor for everyone',level.motion!==false) +
        (adding
          ? check('duplicate', 'Copy the current layout without people', false)
          : plan.district && onStreet()
            ? '<small>This floor connects the district to its neighbours. Detach the map in Districts before deleting its streets.</small>'
          : plan.floors.length > 1
            ? button('deleteFloor', 'Trash2', 'Delete this floor', '', 'danger')
            : ''),
      async (values) => {
        const fresh = floor(values.name);
        if(values.dark)fresh.dark=true;
        if(!values.motion)fresh.motion=false;
        if (adding && values.duplicate)
          fresh.objects = level.objects
            .filter((o) => o.kind !== 'token')
            .map(({ toFloor, destination, ...o }) => ({ ...o, id: id() }));
        if (adding && values.duplicate && level.layers) fresh.layers=structuredClone(level.layers);
        const next = {
          ...plan,
          floors: adding
            ? [...plan.floors, fresh]
            : plan.floors.map((f) => (f === level ? { ...f, name: values.name, dark:values.dark?true:undefined, motion:values.motion?undefined:false } : f)),
        };
        await write(next);
        changeFloor(adding ? fresh.id : level.id);
      },
      adding ? 'Add floor' : 'Save changes',
    );
  }
  function properties(o) {
    const num = (key, title, val, max) =>
      input(key, title, +val.toFixed(3), `type="number" step="any" min=".05" max="${max}" required`);
    const surf = isSurface(o);
    host.dialog(
      'Edit ' + toolTitles[o.kind],
      input(
        o.kind === 'text' ? 'name' : 'objectName',
        o.kind === 'text' ? 'Label' : 'Object name',
        o.name || '',
        (o.kind === 'text' ? 'required ' : '') + 'maxlength="300" autofocus',
      ) +
        (canLink(o) && plan.floors.length > 1
          ? select(
              'toFloor',
              'Leads to',
              opt('', 'No link', o.toFloor) +
                plan.floors
                  .filter((f) => f.id !== level.id)
                  .map((f) => opt(f.id, f.name, o.toFloor))
                  .join(''),
            )
          : '') +
        (surf
          ? select(
              'style',
              'Floor material',
              Object.entries(o.route ? outdoorLabels : textures)
                .map(([k, n]) => opt(k, n, o.style))
                .join(''),
            )
          : '') +
        `<div class="split">${num('w', 'Width', o.w, plan.width)}${num('h', 'Height', o.h, plan.height)}</div>` +
        input(
          'angle',
          'Rotation in degrees',
          +o.angle.toFixed(2),
          'type="number" min="-360" max="360" step="any" required',
        ) +
        (o.kind==='prop'? select('motion','Ambient animation',opt('','Automatic',o.motion)+opt('off','Off',o.motion)+
          Object.entries(motionEffects).map(([k,n])=>opt(k,n,o.motion)).join('')):'')+
        lightInspector(o,catalog) +
        area('note', 'Private note', o.note, 'Contents, interactions or clues…', 3) +
        check('hidden', 'Hide on player map', o.hidden),
      (values) =>
        transform(
          (x) => ({
            ...(surf ? repaint(x, values.style || o.style) : x),
            w: +values.w,
            h: +values.h,
            angle: +values.angle,
            ...(o.kind==='prop'?{light:readLightInspector(values,o,catalog),motion:values.motion||undefined}:{}),
            toFloor: values.toFloor || undefined,
            destination: values.toFloor ? undefined : x.destination,
            name: values.name ?? values.objectName,
            note: values.note,
            hidden: !!values.hidden,
          }),
          true,
        ),
    );
  }
  function plus(scale, p = { x: dim.w / 2, y: dim.h / 2 }) {
    v.autoFit = false;
    const c = v.cam,
      prev = c.px;
    c.px = clamp(c.px * scale, 0.45, 165);
    c.cx += (p.x - dim.w / 2) * (1 / prev - 1 / c.px);
    c.cy += (p.y - dim.h / 2) * (1 / prev - 1 / c.px);
    paint();
  }
  function setFocus(key) {
    const a = sorted.find((o) => o.id === key);
    if (!a) return;
    host.dismiss();
    setTool('select');
    v.selected = new Set([key]);
    v.autoFit = false;
    v.cam = { cx: a.x, cy: a.y, px: clamp(Math.min(dim.w, dim.h) / (Math.max(a.w, a.h) + 6), 3, 64) };
    refresh();
  }
  function clearLocator() {
    if(!locator)return;
    locator.ring.remove();
    stage.classList.remove('tracking-npc');
    locator=null;
  }
  // Locating is a private camera operation. Even a token on a disabled
  // layer gets a position marker, without revealing or editing the layer.
  function locateNPC(key) {
    if (player||busy||gesture) return;
    const target=level.objects.find(o=>o.kind==='token'&&o.id===key);
    if(!target)return host.notify('That token has moved. Reopen the NPC list.');
    host.dismiss();
    clearLocator();
    mapTools?.dismiss?.();
    setTool('select');
    resize();
    const hidden=layerHidden(level,target);
    v.selected=new Set(hidden?[]:[key]);
    v.autoFit=false;
    const narrow=dim.w<600;
    const dx=hidden||narrow?0:Math.max(0,414-dim.w/2);
    const dy=hidden||!narrow?0:Math.max(0,dim.h*.25-30);
    const px=clamp(Math.min(dim.w,dim.h)/(Math.max(target.w,target.h)+6),3,56);
    v.cam={cx:target.x+dx/px,cy:target.y+dy/px,px,privateFocus:true};
    const ring=document.createElement('div');
    ring.className='npc-beacon';
    // Its position is known only after the new camera's first frame.
    ring.hidden=true;
    ring.setAttribute('aria-hidden','true');
    if(hidden) {
      ring.classList.add('layer-off');
      const message=pick(target.entryId).name+' · Hidden layer · '+layerOfObject(level,target).name;
      ring.innerHTML='<span>'+h(message)+'</span>';
      host.notify(message);
    }
    stage.append(ring);
    stage.classList.add('tracking-npc');
    locator={ring,target,hidden};
    refresh();
    canvas.focus({preventScroll:true});
  }
  function library() {
    const c = host.campaign();
    host.dialog(
      'Saved maps',
      btn('nav', 'WandSparkles', 'Generate a town or dungeon', 'cartographer') +
      (demo?'':button('districts','Signpost','Town districts'))+
      `<div class="row wrap">${button('blank', 'Plus', 'Blank canvas') + button('stamp', 'LayoutGrid', 'Map library', '', 'gold') + (demo ? '' : btn('publishCurrent', 'MonitorUp', 'Share this floor'))}</div>` +
        (c.interiors || [])
          .map(
            (b) =>
              `<button class="building-row" data-w="open" data-id="${h(b.id)}">${icon('Building2')}<span><b>${h(b.name)}</b><small>${h(c.entries.find((e) => e.id === b.locationId)?.name || 'Unlinked')} · ${b.floors.length} floors · ${b.width} × ${b.height}</small></span>${icon('ChevronRight')}</button>`,
          )
          .join('') +
        (demo
          ? '<p>The tavern is a preview. Editing or saving it adds an independent copy and its people to your campaign.</p>'
          : ''),
    );
  }
  function templateDialog(section = 'All') {
    const fitsLayout = (w, h) => fitsStamp(plan, w, h) || fitsStamp(plan, w, h, 90);
    function placeFloor(key, index, staff) {
      const stamp = stampVariant(buildingStamp(key, index, plan.locationId, staff),v.variant);
      if (!fitsLayout(stamp.w, stamp.h)) return;
      host.dismiss();
      v.pendingBuilding = stamp;
      setTool('kit', 'building');
      if (!fitsStamp(plan, stamp.w, stamp.h)) v.angle = 90;
      const w = v.angle ? stamp.h : stamp.w,
        h = v.angle ? stamp.w : stamp.h;
      v.cam.px = Math.min(v.cam.px, dim.w / (w * 1.35), dim.h / (h * 1.5));
      v.autoFit = false;
      preview({ x: v.cam.cx, y: v.cam.cy });
    }
    buildingForm(
      { ...host, placeFloor, fitsLayout, section },
      null,
      '',
      section === 'Interiors' ? 'moonblind-arcana' : 'inn',
    );
  }
  function dmGuide() {
    const notes = level.objects.filter((o) => o.note && o.name !== promptName);
    const passages = linkedFloors(plan, level);
    host.dialog(
      'DM notes · ' + level.name,
      `<input id="dm-find" type="search" autofocus placeholder="Search rooms and notes…" aria-label="Search this floor’s notes">
      <small>Private to DMs. Select a note to find it on the map, then choose Edit to change it.</small>
      ${passages.length ? `<div class="floor-links"><small>Passages</small>${passages.map((f) => button('visit', 'Layers3', f.name, f.id)).join('')}</div>` : ''}
      <div class="dm-guide-list"></div>`,
    );
    const input = $('#dm-find');
    input.oninput = () => {
      const terms = input.value.toLowerCase().trim().split(/\s+/);
      $('.dm-guide-list').innerHTML =
        notes
          .filter((o) => {
            const text = (label(o) + ' ' + o.note).toLowerCase();
            return terms.every((t) => text.includes(t));
          })
          .map(
            (o) => `<button type="button" data-w="locateNote" data-id="${h(o.id)}">
        <b>${icon('LocateFixed', 15)}${h(label(o))}</b><span>${h(o.note)}</span></button>`,
          )
          .join('') || '<small>No notes match that search.</small>';
    };
    input.oninput();
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('.dm-guide-list button')?.click();
      }
    };
  }
  function townGuide() {
    const floors = new Map(plan.floors.map((f) => [f.id, f]));
    const addresses = plan.floors[0].objects
      .filter((o) => isAddress(o) && floors.has(o.toFloor))
      .sort((a, b) => label(a).localeCompare(label(b)));
    host.dialog(
      'Buildings in ' + plan.name,
      `<input id="town-find" type="search" autofocus placeholder="Search buildings, trades or rooms…" aria-label="Search buildings">
      <small>Choose a building to enter it. On the street map, double-click a roof to go inside.</small>
      <div class="town-list"></div>`,
    );
    const input = $('#town-find');
    input.oninput = () => {
      const terms = input.value.toLowerCase().trim().split(/\s+/);
      const rows = addresses.filter((o) => {
        const text = [label(o), o.note, floors.get(o.toFloor).name].join(' ').toLowerCase();
        return terms.every((t) => text.includes(t));
      });
      $('.town-list').innerHTML =
        rows
          .map(
            (o) =>
              `<button type="button" class="building-row" data-w="visit" data-id="${h(o.toFloor)}">
        <img src="${propURI(o.asset)}" alt=""><span><b>${h(label(o))}</b><small>${h(o.note || floors.get(o.toFloor).name)}</small></span>${icon('ChevronRight', 16)}</button>`,
          )
          .join('') || '<small>No buildings match that search.</small>';
    };
    input.oninput();
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('.town-list button')?.click();
      }
    };
  }
  function directory() {
    const rows = sorted.filter((o) => !isGround(o)).reverse();
    host.dialog(
      'Objects on this floor',
      '<input id="obj-find" autofocus type="search" placeholder="Find an object or person…"><div class="obj-list"></div>',
    );
    const search = $('#obj-find');
    search.oninput = () => {
      $('.obj-list').innerHTML =
        rows
          .filter((o) => label(o).toLowerCase().includes(search.value.toLowerCase()))
          .map((o) =>
            button(
              'find',
              o.kind === 'token' ? 'UserRound' : o.locked ? 'Lock' : 'Focus',
              label(o),
              o.id,
              'subtle',
            ),
          )
          .join('') || '<small>No objects found.</small>';
    };
    search.oninput();
  }
  function repaint(o, style) {
    if (o.kind === 'room' && style !== o.style)
      return { ...o, style, layer: style === 'water' ? 'indoor' : undefined };
    if (o.kind !== 'floor' || o.route || o.layer === 'terrain') return { ...o, style };
    const outside = Object.hasOwn(outdoorLabels, style) && !Object.hasOwn(indoorLabels, style);
    return { ...o, style, layer: outside ? 'terrain' : 'indoor' };
  }
  function outdoorCover() {
    return level.objects.find(
      (o) => coversMap(o, plan) && !o.locked && !o.hidden && !o.note && !o.name && !o.toFloor,
    );
  }
  function setGround(style, cover = null) {
    const current = level.objects.find(isGround);
    if (!cover && ((!style && !current) || (!current?.artId && current?.style === style))) return;
    const items = level.objects.filter((o) => !isGround(o) && o !== cover);
    if (style)
      items.unshift({
        id: current?.id || cover?.id || id(),
        kind: 'floor',
        layer: 'ground',
        style,
        locked: true,
        name: 'Map background',
        angle: 0,
        ...groundSize(plan),
      });
    return saveObjects(items);
  }
  function chooseTerrain(mode) {
    const keep = v.palette;
    v.tab = 'terrain';
    v.terrainMode = mode;
    v.scroll = 0;
    v.selected.clear();
    setTool(mode === 'ground' ? 'select' : mode);
    v.palette = keep;
    palette();
    refresh();
  }
  async function saveRules(rules, after) {
    const objects = rules.movement === 'ask' ? level.objects : level.objects.map((o) => {
      if (!o.request) return o;
      const { request, ...clean } = o;
      return clean;
    });
    const floors = plan.floors.map((f) => f === level ? { ...f, exploration: rules, objects } : f);
    await write({ ...plan, floors }, [], [], after);
  }
  async function configureSight(values, tool) {
    const current = floorRules(level);
    const rules = { ...current, mode: values.sightMode, radius: +values.sightRadius,
      movement: values.movement };
    if (values.nightSight) rules.nightSight = true;
    else delete rules.nightSight;
    if (values.remember) rules.remember=true;
    else delete rules.remember;
    if (values.forget) delete rules.memory;
    if (values.resetFog) {
      delete rules.reveal;
      delete rules.cover;
    }
    const preview = () => {
      v.visionId = values.visionId;
      v.previewFog = rules.mode !== 'open' && !!values.showFog;
    };
    // These are shallow copies. Keep remembered tiles and reveal marks
    // by reference and leave the table revision alone for a local preview.
    const changed = rules.mode !== current.mode || rules.radius !== current.radius ||
      rules.movement !== current.movement || !!rules.remember !== !!current.remember ||
      !!rules.nightSight !== !!current.nightSight || rules.memory !== current.memory ||
      rules.reveal !== current.reveal || rules.cover !== current.cover;
    if (changed) await saveRules(rules, preview);
    else {
      preview();
      host.dismiss();
    }
    setTool(tool || 'select');
  }
  function resolveMove(id, allow) {
    const token = level.objects.find((o) => o.id === id && o.request);
    if (!token) throw Error('This request has expired.');
    if(allow && token.request.action==='interact')return host.approveInteraction(plan.id,level.id,token);
    const { request, ...clean } = token;
    const objects = allow ?
      attemptAction(plan,level,sightRoster(host.campaign()),token.entryId,token.id,request,true,v.night) :
      level.objects.map((o) => o === token ? clean : o);
    if (!objects) throw Error('The route or token has changed. Decline this request and try again.');
    return saveObjects(objects, [], [], 'resolve');
  }
  function takeParty(key) {
    const passage = chosen()[0], target = plan.floors.find((f) => f.id === key);
    const party = chooseTravellers(level,[...people.values()]);
    const fog = floorRules(target).mode !== 'open';
    host.dialog(
      'Take party to ' + target.name + '?',
      `<p>Choose who travels to ${h(target.name)}. Only their previous positions there will be replaced.</p>${party.html}
        <small>${fog ? 'The destination has fog enabled.' : 'The destination has no fog.'}
        The shared floor stays unchanged until you share a new one.</small>` +
        (host.share ? check('shareFloor', 'Review sharing the destination after moving', false) : ''),
      async (values) => {
        await write(carryParty(plan, level, passage, people, party.selected(values)));
        changeFloor(key);
        if (values.shareFloor) await host.share();
        else host.notify('Party moved to ' + target.name);
      }, 'Move party',
    );
  }
  const controls = {
    ...layoutActions({host,root,v,chosen,scene:sceneState,saveObjects,fixed,refresh,transform,
      resetList(){
        sorted=sortedList();v.selected=new Set(chosen().map(o=>o.id));
        palette();if(pointer)preview(pointer);
      }}),
    ...workshopCommands({host,v,button,scene:sceneState,chosen,ensure,write,setTool,preview,transform,refresh,saveObjects}),
    pauseMotion:()=>{
      v.motion=!v.motion;localStorage.setItem('lorekeep.decor.motion',v.motion?'on':'off');
      $('[data-w=pauseMotion]',root)?.classList.toggle('lit',v.motion);
      paint();
    },
    districts, districtEdge:districts,
    explore: () => explorationDialog(host, level, people, v, button, configureSight),
    endFogPreview: () => {
      v.previewFog = false;
      if (paintTool(v.tool)) setTool('select');
      else refresh();
    },
    paintFog: (tool) => {
      const form = $('form', modal);
      if (form.reportValidity() && paintTool(tool)) return configureSight(Object.fromEntries(new FormData(form)), tool);
    },
    vision: () => {
      const o = chosen()[0];
      const range = (name, title, placeholder = 'None') => input(name, title, o[name] || '',
        'type="number" min="1" max="36" placeholder="' + placeholder + '"');
      host.dialog('Character sight',
        range('visionRadius', 'Sight in squares', floorRules(level).radius) +
        '<small>One square is 5 ft. Leave blank for the current floor’s default.</small>' +
        range('darkvision', 'Darkvision in squares') + range('lightRadius', 'Carried light in squares') +
        '<small>Turn on Require light under Explore to use these ranges. Darkvision helps only this character. ' +
        'A carried light moves with them and can light the way for others. Leave either blank to turn it off.</small>',
        (values) => transform((x) => {
          const next = { ...x };
          for (const field of ['visionRadius', 'darkvision', 'lightRadius']) {
            if (values[field]) next[field] = +values[field];
            else delete next[field];
          }
          return next;
        }, true));
    },
    approveMove: (key) => resolveMove(key, true),
    denyMove: (key) => resolveMove(key, false),
    doorState: (state) => transform((o) => ({ ...o, doorState: state }), true),
    travel: takeParty,
    save: ensure,
    library,
    open: (key) => host.open(key),
    stamp: () => templateDialog(),
    interiors: () => templateDialog('Interiors'),
    towns: () => templateDialog('Towns'),
    dungeons: () => templateDialog('Dungeons'),
    encounters: () => templateDialog('Encounters'),
    blank: () => buildingForm(host, null, '', 'blank'),
    settings: () => (demo ? buildingForm(host, null, plan.locationId) : buildingForm(host, plan)),
    side: (key) => {
      if (key === 'terrain') return chooseTerrain('ground');
      if (strokeTool(v.tool)) {
        const keep = v.palette;
        setTool('select');
        v.palette = keep;
        refresh();
      }
      v.tab = key;
      v.q = '';
      v.scroll = 0;
      palette();
    },
    palette: () => {
      v.palette = !v.palette;
      refresh();
    },
    tool: (key) => {
      if (key === 'path') {
        v.palette = matchMedia('(max-width:925px) and (max-height:689px)').matches;
        return chooseTerrain('path');
      }
      setTool(key);
      if (
        (paints.includes(key) || key === 'wall') &&
        (dim.w > 640 || matchMedia('(max-width:925px) and (min-height:690px)').matches)
      ) {
        v.tab = 'build';
        palette();
      }
    },
    arrange:()=>studio('arrange'),
    furnish:()=>studio('room'),
    decor:()=>browseDecor(),
    decorEdit:()=>browseDecor(true),
    shelfPage:step=>{v.shelfPage=(v.shelfPage||0)+Number(step);v.scroll=0;results()},
    recent:()=>{v.cat=v.cat==='recent'?'':'recent';v.scroll=v.shelfPage=0;palette()},
    prop: (key) => setTool('prop', key),
    actor: (key) => setTool('token', key),
    kit: (key) => setTool('kit', key),
    surface: (key) => {
      if (indoorLabels[key]) v.style = key;
      const surfaces = chosen().filter(isSurface);
      if (surfaces.length) {
        if (surfaces.every((o) => o.locked)) {
          materialState();
          return host.notify('Unlock the surface to change its material.');
        }
        if (!surfaces.some((o) => !o.locked && o.style !== key)) {
          materialState();
          return;
        }
        return saveObjects(
          level.objects.map((o) => (isSurface(o) && v.selected.has(o.id) && !o.locked ? repaint(o, key) : o)),
          [...v.selected],
        );
      }
      if (!paints.includes(v.tool)) setTool('room');
      v.palette = false;
      refresh();
    },
    ground: () => setGround(chosen().find(isSurface)?.style || v.style),
    clearGround: () => setGround(null),
    convertGround: (key) => {
      const cover = outdoorCover();
      if (cover && cover.id === key) return setGround(cover.style, cover);
    },
    terrainMode: (key) => chooseTerrain(key),
    line: (key) => {
      v.straight = key === 'straight';
      chooseTerrain('path');
    },
    land: (key) => {
      const mode = v.terrainMode;
      if (mode === 'ground') {
        const cover = outdoorCover();
        if (!cover) return setGround(key);
        if (cover.style !== key)
          return saveObjects(level.objects.map((o) => (o === cover ? { ...o, style: key } : o)));
        return;
      }
      v[mode + 'Style'] = key;
      setTool(mode);
    },
    strokeEdge: value=>{
      const o=chosen()[0];
      if(o?.layer!=='path'||o.locked||!Object.hasOwn(pathEdges,value))return;
      return saveObjects(level.objects.map(x=>x===o?{...o,pathEdge:value}:x),[o.id]);
    },
    strokeWidth: (value) => {
      const o = chosen()[0];
      if (!o?.route || o.locked || !(value >= 0.5 && value <= 32)) return inspect();
      if (o.pathWidth !== value)
        return saveObjects(
          level.objects.map((x) => (x === o ? resizeStroke(x, value) : x)),
          [o.id],
        );
    },
    star: (key) => {
      const s = favorites();
      if (s.has(key)) s.delete(key);
      else s.add(key);
      localStorage.setItem('lorekeep.favorites', JSON.stringify([...s]));
      results();
    },
    favorites: () => {
      v.cat = v.cat === 'fav' ? '' : 'fav';v.shelfPage=0;
      v.scroll = 0;
      palette();
    },
    addFloor: () => floorForm(true),
    floors: () => floorForm(false),
    deleteFloor: () =>
      host.confirm(
        'Delete floor?',
        'This removes all objects on this floor. The people remain in the codex.',
        async () => {
          const next = removeFloor(plan, level.id);
          await write(next);
          changeFloor(next.floors[0].id);
        },
      ),
    record: (key) => {
      const sample = demo && v.sample.entries.find((e) => e.id === key);
      if (!sample) return host.detail(key);
      host.dialog(
        sample.name,
        `<div class="row">${portrait(sample)}<b>${h(sample.role)}</b></div>${statBlock(sample)}<p>${h(sample.summary)}</p><small>This is a sample NPC. Save the example to add the building and its people to your codex.</small>`,
        async () => {
          await ensure();
          host.detail(key);
        },
        'Save example',
      );
    },
    editPerson: async () => {
      const key = chosen()[0].entryId;
      if (demo && v.sample.entries.some((e) => e.id === key)) await ensure();
      host.editPerson(key);
    },
    visibility: () => {
      const e = pick(chosen()[0].entryId);
      host.dialog(
        e.visible ? 'Make record private?' : 'Share with players?',
        `<p>${h(e.name)}${e.visible ? ' will disappear from player displays on all floors.' : ' will appear on any floor with a visible token. Players can see the name, built-in portrait and description. Stats and private notes stay with the DM.'}</p>
       ${!e.visible ? '<p class="prose">' + h(e.summary || 'No description.') + '</p>' : ''}${demo ? '<small>This will also save the example building and its people.</small>' : ''}`,
        async () => {
          await ensure();
          await host.commit(
            (c) => {
              c.entries.find((o) => o.id === e.id).visible = !e.visible;
            },
            e.visible ? 'Record made private' : 'Record shared',
          );
        },
        e.visible ? 'Make private' : 'Share record',
      );
    },
    fight: async (key) => {
      if (demo && v.sample.entries.some((e) => e.id === key)) await ensure();
      host.fight(key);
    },
    bestiary: () => host.browseBestiary(v.q),
    newNPC: () => host.newNPC(plan.locationId),
    townGuide,
    dmGuide,
    locateNote: setFocus,
    attachInterior: () => {
      const roof = chosen()[0];
      chooseInterior(host, plan, roof, async (key, name, staff) => {
        const next = attachInterior(plan, roof.id, key, name, staff);
        await write(next.plan, next.entries, [roof.id], () => {
          v.undo = [];
          v.redo = [];
        });
        host.redraw();
      });
    },
    visit: (key) => {
      host.dismiss();
      changeFloor(key);
    },
    backTown: changeFloor,
    follow: changeFloor,
    clip: copyGroup,
    paste: pasteGroup,
    group: () => {
      v.selected = new Set(roomGroup(sorted, chosen()[0]).map((o) => o.id));
      refresh();
    },
    turn: ()=>rotate(),turnStep:sign=>rotate((v.turnStep||15)*Number(sign)),
    remove: () => remove(chosen()),
    copy: duplicate,
    properties: () => properties(chosen()[0]),
    mirror: () => transform((o) => ({ ...o, flip: !o.flip })),
    top: () =>
      saveObjects([...level.objects.filter((o) => !v.selected.has(o.id)), ...chosen()], [...v.selected]),
    scale: (val) =>
      transform((o) => {
        const d = val === 'up' ? 1.25 : 0.8;
        return { ...o, w: clamp(o.w * d, 0.25, 40), h: clamp(o.h * d, 0.25, 40) };
      }),
    lock: () => {
      const lock = !chosen().every((o) => o.locked);
      return transform((o) => ({ ...o, locked: lock }), true);
    },
    hide: () => {
      const hide = !chosen().every((o) => o.hidden);
      return transform((o) => ({ ...o, hidden: hide }), true);
    },
    switchLights: () => {
      const lights = new Set(chosen().filter(isLightSource));
      if (!lights.size) return;
      const unlit = [...lights].some((o) => !o.unlit);
      return saveObjects(
        level.objects.map((o) => (lights.has(o) ? { ...o, unlit } : o)),
        [...v.selected],
      );
    },
    undo: () => v.undo.length && saveObjects(replayEdit(level.objects, v.undo.at(-1)), [], [], 'undo'),
    redo: () => v.redo.length && saveObjects(replayEdit(level.objects, v.redo.at(-1)), [], [], 'redo'),
    done: () => setTool('select'),
    clear: () => {
      v.selected.clear();
      refresh();
    },
    preview: host.preview,
    present: () => host.present(plan.id, level.id),
    fit: () => fit(),
    extent: () => fit(true),
    plus: () => plus(1.3),
    minus: () => plus(1 / 1.3),
    directory,
    prompt: setFocus,
    find: setFocus,
    help: () =>
      host.dialog(
        'Builder controls',
        `<p>Drag on empty space to pan. Scroll or pinch to zoom. Press Space while dragging to pan from any tool. Press M for an overview, then click or drag on it to jump across the floor.</p>
   <p>On town streets, use the four arrows to travel or add a district. Press G for the town map and building search. Grow town can fill up to eight empty spaces around this district. Shift + an arrow moves between streets. You choose which characters travel and when to share the new scene.</p>
   <p>NPCs in play lists the current floor first. Select a name to find the token. Select the count beside a name for every placement, or use the search icon to look across maps, encounters and assigned locations.</p>
   <p>Use the moon to switch every campaign map between day and night for everyone at the table. Place lights from Furnish → Lighting, then select one or more to turn them on or off. Hidden lights stay dark on player screens. The sun toggles daytime glow on this screen only.</p>
   <p>Under Explore, choose party or personal sight and turn on Require light to limit unlit vision to adjacent squares. Visible lamps extend sight up to the normal range. Select a character to give them darkvision or a carried light, each with its own range. Cover marks and hidden rooms always take precedence.</p>
   <p>Select a door to open, lock or break it. A broken door lets sight, light and people through until the DM repairs it. Hidden doors block passage.</p>
   <p>Click a prop, then click anywhere to place copies. Drag a library item directly onto the map to place one. Press Esc to return to selection.</p>
   <p>Furnish → Arrangements previews ready-made scenes. Choose Auto furnish and click an indoor floor or enclosed room to lay it out. Pin pieces to keep them when you reroll. The path icon shows the space reserved around doors.</p>
   <p>Shift-click objects to build a group, or hold Shift and drag a box. Drag the corner of one selected object to change its size. Use Tab to select the next object under the cursor. Ctrl G binds a group, Ctrl Shift G separates it, Alt picks one member. Use [ and ] for smaller turns. Placement &amp; visibility controls snapping and local category filters.</p>
   <p>Browse Map library for premade maps. Filter by size, shop, blacksmith, house, wizard tower, guildhouse or inn. For large towns, select Buildings to search, or double-click any roof to enter. Town streets returns to your last street view. Choose Furnish → Town buildings on the first floor to place a roof and attach a full interior. In Dungeons, filter by theme and depth. Follow passages in the preview and open DM notes on the map to find clues and visit connected levels. In Encounters, choose a setting and roll for a matching scene. Open the book with a key on the map toolbar to read the private prompt. Place on current map adds the previewed floor in one click. R turns it, Esc cancels and Ctrl Z undoes the placement. Create map preserves all levels and their links. The folder opens saved maps.</p>
   <p>Choose a material and drag a room or floor. Use Fill to click inside an existing surface or an enclosed wall loop. Oval and Freehand draw shaped terrain. Fill map background adds a locked layer under the current floor.</p>
   <p>Terrain covers this level under buildings. Pick Ground to fill it, Brush to paint patches or Path (P) to draw roads. Drag for curves or hold Shift for a straight path. Press Esc and select a stroke to change its width or material.</p>
   <p>Import battle map creates a new grid with your image underneath. To reuse an image on this floor, open My artwork and choose Set ground. Use Layers to change the order or opacity of your overlays.</p>
   <p>Import reveal art places a hidden sticker. Choose Reveal or hide art to show it or hide it again. Players see a revealed sticker once its whole area is in sight.</p>
   <p>Draw rooms and walls by dragging. Click to set a door or window. Select objects to edit size, add private notes, hide, lock or duplicate them.</p>
   <p>Click a room, then Select room &amp; contents to move, copy or hide the group. Ctrl C copies a layout without people. Paste it with Ctrl V or Build, even on another floor in this campaign. Edit doors or stairs to link them to another floor.</p>
   <p>R rotates, Ctrl D duplicates, Delete removes a selection, and Ctrl Z / Ctrl Y undo or redo edits. Removing a token leaves the person in the codex.</p>
   <p>Open Explore to set fog, sight distance and movement permissions on this floor. Your DM view starts clear. Choose Preview player fog or use the reveal and cover brushes to see the fog. Close Fog preview to return to a clear view without changing what players can see. Select a door to open, close or lock it. Linked stairs can take the party to a new floor.</p>
   <p>Player view excludes hidden objects and people whose records are private. Hiding a room also hides objects centred inside it, even with fog off.</p>`,
      ),
  };
  for (const [k, flag] of [
    ['snap', 'snap'],
    ['grid', 'grid'],
    ['names', 'names'],
    ['light', 'lighting'],
    ['mini', 'mini'],
  ]) {
    controls[k] = () => {
      v[flag] = !v[flag];
      $('[data-w="' + k + '"]', root).classList.toggle('lit', v[flag]);
      paint();
    };
  }
  async function run(key, ...args) {
    if (busy) return;
    try {
      await controls[key]?.(...args);
    } catch (error) {
      host.report(error);
      paint();
    }
  }
  on(document, 'click', (e) => {
    const target = e.target.closest('[data-w]');
    if (!target || target.disabled) return;
    if (player && !['present', 'preview', 'plus', 'minus', 'fit', 'extent'].includes(target.dataset.w))
      return;
    run(target.dataset.w, target.dataset.id);
  });
  on(root, 'input', (e) => {
    if (e.target.id === 'blend-width') {
      v.blend=+e.target.value/100;
      $('#blend-size',root).textContent=e.target.value+'%';
      v.ghost=[];paint();
    }
    if (e.target.id === 'paint-width') {
      const mode = v.terrainMode;
      v[mode + 'Width'] = +e.target.value;
      $('#paint-size', root).textContent = e.target.value + ' sq';
      if (v.tool !== mode) {
        v.tool = mode;
        v.selected.clear();
        v.hover = null;
      }
      v.ghost = [];
      refresh();
    }
    if (e.target.matches('.shelf-search input')) {
      v.q = e.target.value;v.shelfPage=0;
      v.scroll = 0;
      results();
    }
  });
  on(root, 'change', (e) => {
    if(e.target.id==='stamp-variant') v.variant=e.target.value;
    if (e.target.id === 'category') {
      v.cat = e.target.value;v.shelfPage=0;
      v.scroll = 0;
      palette();
    }
    if (e.target.id === 'brush-shape') {
      v.brushShape = e.target.value;
      chooseTerrain('brush');
    }
    if(e.target.id==='align-group')run('align',e.target.value);
    if(e.target.id==='paint-edge')v.pathEdge=e.target.value;
    if(e.target.id==='stroke-edge')run('strokeEdge',e.target.value);
    if (e.target.id === 'stroke-width') run('strokeWidth', Number(e.target.value));
    if (e.target.id === 'fill-choice') run('surface', e.target.value);
    if (e.target.id === 'floor-id') changeFloor(e.target.value);
  });
  on(
    root,
    'scroll',
    (e) => {
      if (e.target.matches('.shelf-scroll')) v.scroll = e.target.scrollTop;
    },
    { capture: true },
  );

  function screen(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function world(p) {
    return { x: v.cam.cx + (p.x - dim.w / 2) / v.cam.px, y: v.cam.cy + (p.y - dim.h / 2) / v.cam.px };
  }
  function inside(p) {
    return p.x >= 0 && p.x <= plan.width && p.y >= 0 && p.y <= plan.height;
  }
  function aligned(p, step = v.snapStep||.5) {
    if(v.precise&&!player)step=0;
    return {
      x: clamp(snap(p.x, v.snap ? step : 0), 0, plan.width),
      y: clamp(snap(p.y, v.snap ? step : 0), 0, plan.height),
    };
  }
  function at(p, skip = false) {
    const tol=Math.min(0.2,3/v.cam.px);
    const nearby = pointerCandidates(sorted,p);
    const top=hit(nearby,p,tol,skip);
    if(!catalog.get(top?.asset)?.invisible)return top;
    // The effect can cover a whole room. Only its centre handle catches the
    // mouse, leaving chairs, doors and tokens under the particles usable.
    return hit(nearby.filter(o=>!catalog.get(o.asset)?.invisible||!player&&
      (v.selected.has(o.id)||Math.hypot(p.x-o.x,p.y-o.y)<.64+tol)),p,tol,skip);
  }
  function preview(p, entryId = v.asset) {
    v.ghost = [];
    const a = aligned(p);
    if (!inside(p)) {
      paint();
      return [];
    }
    if (strokeTool(v.tool)) {
      if (v.tool === 'path' || v.brushShape === 'round') v.ghost = [paintStroke({ q: p, mode: v.tool }, p)];
      paint();
      return v.ghost;
    }
    if (v.tool === 'scatter') {
      v.scatterPoint=p;
      paint();
      return [];
    }
    if (v.tool === 'artwork' && art.has(v.asset)) v.ghost=[customPiece(art.get(v.asset),a,v.angle)];
    else if (v.tool === 'arch') v.ghost=[shape('door',a.x,a.y,2.4,.65,v.angle,{name:'Archway',arch:true,doorState:'open'})];
    else if (v.tool === 'spiral') v.ghost=[{...prop('spiral-stairs',a.x,a.y,v.angle),structure:'stairs'}];
    else if (v.tool === 'prop') v.ghost = [dressObject(prop(v.asset, a.x, a.y, v.angle, v.scale),v.paintDecor)];
    else if (v.tool === 'token') {
      const piece = token(entryId, a.x, a.y);
      if(v.pendingArt) piece.artId=v.pendingArt;
      const size = reference()?.size || pick(entryId)?.size;
      const span = { Tiny: 0.9, Small: 1.15, Medium: 1.42, Large: 2, Huge: 3, Gargantuan: 4 }[size];
      if (Number.isFinite(span)) piece.w = piece.h = span;
      v.ghost = [piece];
    } else if (v.pendingBuilding) {
      v.ghost = positionStamp(v.pendingBuilding, plan, a, v.angle);
      paint();
      return v.ghost;
    } else if (v.tool === 'kit' && v.asset === 'paste')
      v.ghost = clipboard.items.map((o) => ({ ...o, id: id(), x: o.x + a.x, y: o.y + a.y }));
    else if (v.tool === 'kit') {
      const objects=kit(v.asset, clamp(a.x, 4.2, plan.width - 4.2), clamp(a.y, 3.8, plan.height - 3.8));
      v.ghost=v.variant==='furnished'?objects:stampVariant({objects},v.variant).objects;
    }
    else if (['door', 'window'].includes(v.tool)) v.ghost = [shape(v.tool, a.x, a.y, 1.65, 0.5, v.angle)];
    if (['prop','door','window','arch'].includes(v.tool)&&v.ghost.length){
      if(v.snap&&!v.precise&&v.wallSnap!==false&&['door','window'].includes(v.ghost[0].kind))
        v.ghost[0]=alignOpening(v.ghost[0],sorted);
      v.ghost[0]=snapDecoration(v.ghost[0],sorted,v,p);
    }
    v.ghost.forEach((o) => confine(o, plan));
    paint();
    return v.ghost;
  }
  function paintStroke(g, point, shift = false) {
    const sample = (p) => [clamp(p.x, 0, plan.width), clamp(p.y, 0, plan.height)];
    const points = (g.points ??= [sample(g.q)]);
    const last = sample(point);
    const [x, y] = points.at(-1);
    const distance = Math.hypot(last[0] - x, last[1] - y);
    if (distance > Math.max(0.06, 3 / v.cam.px)) {
      if (points.length >= 512) g.points = points.filter((_, i) => !(i % 2));
      g.points.push(last);
    }
    const path = g.mode === 'path';
    const line = shift || (path && v.straight);
    const samples = line ? [points[0], last] : g.points;
    return {
      id: (g.id ??= id()),
      ...(v.blend?{blend:v.blend}:{}),
      ...(path&&v.pathEdge!=='none'?{pathEdge:v.pathEdge}:{}),
      ...strokeShape(samples, v[g.mode + 'Width'], v[g.mode + 'Style'], path ? 'path' : 'terrain'),
    };
  }
  async function dropAt(p, once = false) {
    if (!inside(p)) return host.notify('Choose a point inside the floor.');
    let add = [],
      entryId = '';
    if (v.tool === 'token') {
      entryId = v.asset;
      if (reference()) {
        const e = host.createReference(v.asset.slice(4), plan.locationId);
        add = [e];
        entryId = e.id;
      } else if (!people.has(entryId) && v.asset.startsWith('new:')) {
        const e = makeNPC(+v.asset.slice(4), plan.locationId);
        add = [e];
        entryId = e.id;
      } else if (!people.has(entryId)) return host.notify('Select a person from the library.');
    }
    if (v.pendingBuilding) add = v.pendingBuilding.entries;
    const list = preview(p, entryId);
    if (!list.length) return;
    if(v.tool==='prop')rememberDecor(v.asset);
    if(v.tool==='kit'&&v.asset==='paste')detachGroups(list);
    const obj = list[0],
      items = entryId ? level.objects.filter((o) => o.entryId !== entryId) : level.objects;
    const done = once || isRoof(obj) || !['prop','window','door','artwork','arch'].includes(v.tool);
    v.ghost = [];
    await saveObjects([...items, ...list], done ? list.map((o) => o.id) : [], add);
    if (done) setTool('select');
  }
  async function fillAt(p) {
    const target = hit(sorted.filter(isSurface), p, 0);
    const face = wallFace(level.objects, p);
    if (face && (!target || target.w * target.h > face.w * face.h + 0.001)) {
      const obj = shape('floor', face.x, face.y, face.w, face.h, 0, {
        style: v.style,
        layer: 'indoor',
        outline: face.outline,
      });
      await saveObjects([...level.objects, obj]);
      return;
    }
    if (!target) return host.notify('Click inside a room, floor or closed wall loop.');
    if (fixed(target)) return host.notify('Unlock this floor to repaint it, or use Fill map background.');
    if (target.style !== v.style)
      await saveObjects(level.objects.map((o) => (o === target ? repaint(o, v.style) : o)));
  }
  function placeText(p) {
    const q = aligned(p);
    host.dialog(
      'Add a label',
      input('name', 'Label', '', 'autofocus required maxlength="200"') + check('hidden', 'DM only', false),
      async (values) => {
        const obj = confine(
          shape('text', q.x, q.y, clamp(values.name.length * 0.41 + 1, 2, 18), 1, 0, {
            name: values.name,
            hidden: !!values.hidden,
          }),
          plan,
        );
        await saveObjects([...level.objects, obj], [obj.id]);
        setTool('select');
      },
      'Add label',
    );
  }
  function corner(o, p) {
    const a = radians(o),
      dx = p.x - o.x,
      dy = p.y - o.y,
      m = 3 / v.cam.px;
    return (
      Math.hypot(
        dx * Math.cos(a) + dy * Math.sin(a) - o.w / 2 - m,
        dy * Math.cos(a) - dx * Math.sin(a) - o.h / 2 - m,
      ) *
        v.cam.px <
      10
    );
  }
  function resetGesture() {
    gesture = null;
    v.moving = null;
    v.marquee = null;
    v.ghost = [];
    stage.classList.remove('dragging');
    paint();
  }
  const pointers = new Map();
  const control = player && host.move && level.control;
  const own = control && level.objects.find((o) => o.id === control.tokenId);
  async function sendAction(request) {
    if (!own || control.pending || busy) return;
    busy = true;
    try {
      await host.move({ bid: plan.id, fid: level.id, tokenId: own.id,
        request: { ...request, fromX: own.x, fromY: own.y } });
    } finally {
      busy = false;
    }
  }
  const separation = () => {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  on(
    canvas,
    'wheel',
    (e) => {
      e.preventDefault();
      const p = screen(e);
      plus(Math.exp(clamp(-e.deltaY * 0.0017, -0.55, 0.55)), p);
      pointer = world(p);
      if (!player) preview(pointer);
    },
    { passive: false },
  );
  on(canvas, 'contextmenu', (e) => {
    e.preventDefault();
    if (!player) {
      resetGesture();
      setTool('select');
    }
  });
  on(canvas, 'dblclick', (e) => {
    if (player || busy || held || v.tool !== 'select' || e.shiftKey) return;
    const target = at(world(screen(e)));
    if (target?.destination) {
      const destination=landing(host.campaign(),target);
      if(destination) host.open(destination.plan.id,destination.level.id);
    } else if (isAddress(target)) changeFloor(target.toFloor);
  });
  on(canvas, 'pointerdown', (e) => {
    if (busy || e.button > 1) return;
    if(!player)v.precise=e.altKey;
    clearLocator();
    const p = screen(e), q = world(p);
    if (mapTools?.intercept?.(e, q)) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) {
      resetGesture();
      return;
    }
    const top=at(q);
    const grabbed = player && top?.kind!=='token' && top?.kind!=='door' ?
      hit(sorted.filter(o=>!catalog.get(o.asset)?.invisible&&(o.interaction||o.canExtinguish)),q) ||
      (catalog.get(top?.asset)?.invisible?hit(sorted.filter(o=>!catalog.get(o.asset)?.invisible),q):top) : top,
      pick = chosen();
    if (
      !player &&
      !held &&
      e.button === 0 &&
      grabbed?.kind === 'token' &&
      ['prop', 'door', 'window'].includes(v.tool)
    )
      setTool('select');
    let mode = 'pan';
    const self = own && !control.pending && e.button === 0 && grabbed === own;
    if (self) mode = 'move';
    if (!held && e.button === 0 && !player) {
      mode = v.tool;
      if (mode === 'select') {
        if (pick.length === 1 && !fixed(pick[0]) && !pick[0].route && corner(pick[0], q)) mode = 'resize';
        else if (e.shiftKey && (!grabbed || isSurface(grabbed))) mode = 'group';
        else if (!grabbed) mode = 'pan';
        else {
          const members=groupMembers(grabbed,sorted,e.altKey);
          if (e.shiftKey) {
            const remove=v.selected.has(grabbed.id);
            for(const member of members)if(remove)v.selected.delete(member.id);else v.selected.add(member.id);
          } else if (e.altKey||!v.selected.has(grabbed.id))
            v.selected = new Set(members.map(o=>o.id));
          mode = fixed(grabbed) || (isSurface(grabbed) && !pick.includes(grabbed)) ? 'pan' : 'move';
          showSelection();
          paint();
        }
      }
    }
    const outdoors = mode === 'brush' && v.brushShape !== 'round';
    if (outdoors) mode = v.brushShape;
    gesture = { mode, outdoors, p, q, grabbed, prev: p, dragged: false, shift: e.shiftKey,
      old: self ? [own] : chosen() };
    if (mode==='scatter') {
      gesture.last=q;
      v.scatterPoint=q;
      v.ghost=inside(q)?scatterBrush(q,v.scatter,plan,sorted):[];
      paint();
    }
  });
  on(canvas, 'pointermove', (e) => {
    const p = screen(e),
      q = world(p);
    pointer = q;
    if(!player)v.precise=e.altKey;
    if (pointers.has(e.pointerId)) {
      const d = separation();
      pointers.set(e.pointerId, p);
      if (pointers.size === 2 && d) {
        const [a, b] = pointers.values();
        plus(separation() / d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        return;
      }
    }
    if (!gesture) {
      if (!player && !busy && !['select', 'pan'].includes(v.tool)) preview(q);
      const o = v.tool === 'fill' ? hit(pointerCandidates(sorted,q).filter(isSurface), q, 0) :
        player || v.tool === 'select' ? at(q) : null;
      const next = player || v.tool === 'select' || v.tool === 'fill' ? o?.id : null;
      if (next !== v.hover) {
        v.hover = next;
        canvas.title = isAddress(o) ? 'Double-click to enter ' + label(o) :
          o?.kind === 'door' ? label(o) + ' · ' + doorState(o) : o ? label(o) : '';
        paint();
      }
      const one = !player && v.tool === 'select' && v.selected.size === 1 ? chosen() : [];
      const cursor = held
        ? 'grab'
        : player
          ? o?.kind === 'token' || (own && o?.kind === 'door')
            ? 'pointer'
            : 'grab'
          : v.tool === 'select'
            ? one.length === 1 && !one[0].route && corner(one[0], q)
              ? 'nwse-resize'
              : o && !isSurface(o)
                ? 'move'
                : 'grab'
            : v.tool === 'pan'
              ? 'grab'
              : 'crosshair';
      if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
      return;
    }
    const g = gesture;
    if (!g.dragged && Math.hypot(p.x - g.p.x, p.y - g.p.y) < 4) return;
    if (!g.dragged) {
      g.dragged = true;
      stage.classList.add('dragging');
    }
    if (['pan', 'prop', 'kit', 'token', 'door', 'window', 'text','artwork','arch','spiral'].includes(g.mode)) {
      v.autoFit = false;
      delete v.cam.privateFocus;
      v.cam.cx = clamp(v.cam.cx - (p.x - g.prev.x) / v.cam.px, 0, plan.width);
      v.cam.cy = clamp(v.cam.cy - (p.y - g.prev.y) / v.cam.px, 0, plan.height);
    } else if (g.mode==='scatter') {
      v.scatterPoint=q;
      if(inside(q) && v.ghost.length<400 && Math.hypot(q.x-g.last.x,q.y-g.last.y)>=v.scatter.radius*.48) {
        g.last=q;
        v.ghost.push(...scatterBrush(q,v.scatter,plan,sorted.concat(v.ghost)).slice(0,400-v.ghost.length));
      }
    } else if (constructionTools[g.mode]) {
      v.ghost=constructionStroke(g.mode,aligned(g.q),aligned(q),plan,v.style,e.shiftKey);
      $('.stage-hint').textContent=v.ghost.length?(g.mode==='arc'?'Shift to reverse curve':v.ghost.length+' pieces'):'Drag inside this map';
    } else if (g.mode === 'group' || paintTool(g.mode)) {
      v.marquee = {
        x: Math.min(g.q.x, q.x),
        y: Math.min(g.q.y, q.y),
        w: Math.abs(q.x - g.q.x),
        h: Math.abs(q.y - g.q.y),
      };
    } else if (g.mode === 'move') {
      v.moving = new Map();
      const unit=player?.5:v.snap&&!e.altKey?v.snapStep||.5:0;
      let mx=snap(q.x-g.q.x,unit),my=snap(q.y-g.q.y,unit);
      if(!player&&g.old.length>1){
        const groups=new Set(g.old.filter(fixed).map(o=>o.groupId).filter(Boolean));
        if(groups.size&&g.old.some(o=>groups.has(o.groupId)&&!fixed(o)))return;
        const d=shiftWithin(g.old.filter(o=>!fixed(o)),plan,mx,my);
        mx=d.x; my=d.y;
      }
      for (const o of g.old)
        if (!fixed(o)) v.moving.set(o.id, player ?
          { ...o, x: clamp(snap(o.x + mx, 0.5), 0.5, plan.width - 0.5),
            y: clamp(snap(o.y + my, 0.5), 0.5, plan.height - 0.5) } :
          confine({ ...o, x: o.x + mx, y: o.y + my }, plan));
    } else if (g.mode === 'resize') {
      const [a] = g.old,
        ang = radians(a),
        dx = q.x - a.x,
        dy = q.y - a.y;
      let w = clamp(
        snap(Math.abs(2 * (dx * Math.cos(ang) + dy * Math.sin(ang))), v.snap ? 0.5 : 0),
        0.25,
        plan.width,
      );
      let h = clamp(
        snap(Math.abs(2 * (dy * Math.cos(ang) - dx * Math.sin(ang))), v.snap ? 0.5 : 0),
        0.25,
        plan.height,
      );
      if (a.kind === 'token' || (a.kind === 'prop' && !e.altKey))
        h = clamp((w * a.h) / a.w, 0.25, plan.height);
      v.moving = new Map([[a.id, confine({ ...a, w, h }, plan)]]);
    } else if (strokeTool(g.mode)) {
      if (inside(g.q)) v.ghost = [paintStroke(g, q, e.shiftKey)];
    } else if (g.mode === 'freehand') {
      const point = aligned(q, 0.125),
        start = aligned(g.q, 0.125);
      const points = (g.points ??= [[start.x, start.y]]);
      const [x, y] = points.at(-1);
      if (Math.hypot(x - point.x, y - point.y) > 0.12) {
        if (points.length >= 1024) g.points = points.filter((_, i) => i % 2 === 0);
        g.points.push([point.x, point.y]);
      }
      const patch = polygon(g.points);
      v.ghost = patch
        ? [
            shape('floor', patch.x, patch.y, patch.w, patch.h, 0, {
              style: g.outdoors ? v.brushStyle : v.style,
              layer: g.outdoors ? 'terrain' : 'indoor',
              ...(g.outdoors && v.blend?{blend:v.blend}:{}),
              outline: patch.outline,
            }),
          ]
        : [];
    } else if (['room', 'floor', 'oval', 'wall'].includes(g.mode)) {
      const a = aligned(g.q),
        b = aligned(q);
      if (e.shiftKey && g.mode === 'wall') {
        if (Math.abs(a.x - b.x) > Math.abs(a.y - b.y)) b.y = a.y;
        else b.x = a.x;
      }
      const surface = confine(
        drawShape(g.mode === 'oval' ? 'floor' : g.mode, a, b, g.outdoors ? v.brushStyle : v.style),
        plan,
      );
      if (surface.kind === 'floor') surface.layer = g.outdoors ? 'terrain' : 'indoor';
      if (g.outdoors && v.blend) surface.blend=v.blend;
      if (g.mode === 'oval') surface.outline = ellipse(0.5, 0.5, 0.5, 0.5);
      v.ghost = [surface];
      $('.stage-hint').textContent = `${+v.ghost[0].w.toFixed(1)} × ${+v.ghost[0].h.toFixed(1)} squares`;
    }
    g.prev = p;
    paint();
  });
  async function end(e) {
    if (!pointers.delete(e.pointerId) || pointers.size || !gesture) return;
    const g = gesture,
      moving = v.moving,
      box = v.marquee,
      ghost = v.ghost;
    resetGesture();
    $('.stage-hint').textContent = '';
    if (e.type === 'pointercancel') return;
    if (player) {
      if (own && !control.pending && g.dragged && g.mode === 'move' && moving?.has(own.id)) {
        const { x, y } = moving.get(own.id);
        if (x !== own.x || y !== own.y) await sendAction({ action: 'move', x, y });
        return;
      }
      if (own && !control.pending && !g.dragged && g.grabbed?.kind === 'door' && !g.grabbed.arch) {
        const state = doorState(g.grabbed);
        if (state === 'locked') throw Error('This door is locked. Ask the DM for help.');
        if (state === 'broken') throw Error('This door is broken. The passage is clear.');
        return sendAction({ action: 'door', doorId: g.grabbed.id, state: state === 'open' ? 'closed' : 'open' });
      }
      if(own && !control.pending && !g.dragged && g.grabbed?.interaction && host.interact)
        return host.interact(g.grabbed,sendAction);
      if (own && !control.pending && !g.dragged && g.grabbed?.canExtinguish)
        return sendAction({ action:'extinguish',lightId:g.grabbed.id });
      if (!g.dragged && g.grabbed?.kind === 'token') host.detail(g.grabbed.entryId);
      return;
    }
    if (paintTool(g.mode)) {
      if (!inside(g.q)) return host.notify('Start inside the floor.');
      return saveRules(paintMarks(plan, floorRules(level), box || { ...g.q, w: 0, h: 0 }, g.mode));
    }
    if(g.mode==='scatter') {
      if(!ghost.length)return host.notify(v.scatter.rooms!==false?
        'No clear space. For indoor scattering, turn off Skip buildings in the brush settings.':
        'No clear space. Try a wider brush, smaller objects or less spacing.');
      return saveObjects(level.objects.concat(ghost));
    }
    if(constructionTools[g.mode] && !['spiral','arch'].includes(g.mode)) {
      if(!g.dragged || !ghost.length)return host.notify('Drag across open space inside the map.');
      return saveObjects(level.objects.concat(ghost));
    }
    if (g.mode === 'pan') {
      if (!g.dragged && !held && v.tool === 'select' && !g.grabbed) {
        v.selected.clear();
        showSelection();
      }
      return;
    }
    if (g.mode === 'group' && box) {
      const filtered = sorted.filter(
        (o) => !isGround(o) && o.x >= box.x && o.y >= box.y && o.x <= box.x + box.w && o.y <= box.y + box.h,
      );
      v.selected = extendSelection(filtered,sorted);
      refresh();
      return;
    }
    if (g.mode === 'move' || g.mode === 'resize') {
      if (g.dragged && moving?.size) {
        // Keep showing the drop while the DM's save is in flight. The preview
        // never changes the committed floor, player projection, or undo stack.
        v.moving = moving;
        try {
          await saveObjects(level.objects.map(o => moving.get(o.id) || o), [...v.selected]);
        } finally {
          if (v.moving === moving) {
            v.moving = null;
            paint();
          }
        }
        return;
      }
      if (!g.shift && g.grabbed) {
        // A click can collapse a multi-selection or release Alt. A normal
        // click already showed the right inspector on pointerdown.
        const members = groupMembers(g.grabbed,sorted,e.altKey);
        if (members.length !== v.selected.size || members.some(o => !v.selected.has(o.id))) {
          v.selected = new Set(members.map(o => o.id));
          showSelection();
        }
      }
      return;
    }
    if (g.mode === 'erase') {
      if (g.grabbed) await remove([g.grabbed]);
      return;
    }
    if (strokeTool(g.mode)) {
      if (!inside(g.q)) return host.notify('Start inside the map.');
      const stroke = paintStroke(g, world(screen(e)), e.shiftKey);
      return saveObjects([...level.objects, stroke]);
    }
    if(g.mode==='autofurnish'){
      const room=findRoom(g.q);
      if(!room)return host.notify('That spot is open. Draw a room, or enclose the floor with walls first.');
      return studio('room',room);
    }
    if (g.mode === 'fill' || (!g.outdoors && !g.dragged && ['room', 'floor'].includes(g.mode)))
      return fillAt(g.q);
    if (['room', 'floor', 'wall', 'oval', 'freehand'].includes(g.mode)) {
      if (!g.dragged || !ghost.length) return host.notify('Drag across the grid to draw.');
      await saveObjects([...level.objects, ...ghost]);
      return;
    }
    if (g.dragged || !inside(g.q)) return;
    if (g.mode === 'text') return placeText(g.q);
    return dropAt(g.q);
  }
  on(canvas, 'pointerup', (e) => end(e).catch(host.report));
  on(canvas, 'pointercancel', (e) => end(e).catch(host.report));
  on(canvas, 'pointerleave', () => {
    if (!gesture) {
      v.scatterPoint=null;
      v.hover = null;
      v.ghost = [];
      paint();
    }
  });
  if (!player) {
    on(root, 'dragstart', (e) => {
      const el = e.target.closest('[data-w=prop]');
      if (!el) return;
      e.dataTransfer.setData('text/x-lorekeep', el.dataset.id);
      e.dataTransfer.effectAllowed = 'copy';
      setTool('prop', el.dataset.id);
    });
    on(canvas, 'dragover', (e) => {
      e.preventDefault();
      preview(world(screen(e)));
    });
    on(canvas, 'drop', (e) => {
      e.preventDefault();
      const k = e.dataTransfer.getData('text/x-lorekeep');
      if (!catalog.has(k) || busy) return;
      setTool('prop', k);
      dropAt(world(screen(e)), true).catch(host.report);
    });
    on(document, 'keydown', (e) => {
      if (modal.open || document.querySelector('dialog[open]') || isTyping(e) || busy) return;
      const key = e.key.toLowerCase(),
        ctrl = e.ctrlKey || e.metaKey;
      if(ctrl&&key==='g'){e.preventDefault();run(e.shiftKey?'release':'bind');return}
      if (ctrl && ['c', 'v'].includes(key) && !window.getSelection()?.toString()) {
        if ((key === 'c' && !chosen().length) || (key === 'v' && clipboard?.id !== campaignId)) return;
        e.preventDefault();
        run(key === 'c' ? 'clip' : 'paste');
        return;
      }
      if (ctrl && ['z', 'y', 'd'].includes(key)) {
        e.preventDefault();
        run(key === 'd' ? 'copy' : key === 'y' || e.shiftKey ? 'redo' : 'undo');
        return;
      }
      if (ctrl || e.altKey) return;
      if(town()&&!gesture&&!e.repeat) {
        if(key==='g') { e.preventDefault();run('districts');return; }
        const compass = {arrowup:'north',arrowright:'east',arrowdown:'south',arrowleft:'west'}[key];
        if(e.shiftKey && compass && onStreet() && !chosen().length && ['select','pan'].includes(v.tool)) {
          e.preventDefault();run('districtEdge',compass);return;
        }
      }
      if (key === ' ') {
        e.preventDefault();
        held = true;
        return;
      }
      if (key === 'escape') {
        resetGesture();
        v.selected.clear();
        v.palette = false;
        setTool('select');
        return;
      }
      if (key === 'tab' && pointer && document.activeElement === canvas) {
        e.preventDefault();
        const hits = sorted.filter((o) => hit([o], pointer));
        if (!hits.length) return;
        const i = hits.findIndex((o) => v.selected.has(o.id));
        v.selected = new Set([hits[(i + 1) % hits.length].id]);
        refresh();
        return;
      }
      if (key === '['||key === ']'){e.preventDefault();run('turnStep',key==='['?-1:1);return;}
      if (key === 'r') run('turn');
      if (key === 'm') run('mini');
      if (['delete', 'backspace'].includes(key) && chosen().length) {
        e.preventDefault();
        run('remove');
      }
      const def = Object.entries(tools).find(([_, a]) => a[2].toLowerCase() === key);
      if (def) run('tool', def[0]);
      const arrow = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[key];
      if (arrow && chosen().length) {
        e.preventDefault();
        const d = e.shiftKey ? 1 : 0.25;
        transform((o) => ({ ...o, x: o.x + d * arrow[0], y: o.y + d * arrow[1] }))?.catch(host.report);
      }
    });
    on(document, 'keyup', (e) => {
      if (e.key === ' ') held = false;
      if(e.key==='Alt')v.precise=false;
    });
    on(window, 'blur', () => {
      held = false;
      pointers.clear();
      resetGesture();
    });
    palette();
    mountShelfSizer(root,v,signal);
    refresh();
  }
  if (player) canvas.style.cursor = 'grab';
  return {
    top,
    scene:sceneState, chosen, refresh, run, saveObjects,
    camera:()=>v.cam && {...v.cam},
    jump:(x,y,px=v.cam?.px||40)=>{
      if(![x,y,px].every(Number.isFinite)) return;
      v.autoFit=false;
      v.cam={cx:clamp(x,0,plan.width),cy:clamp(y,0,plan.height),px:clamp(px,.45,165)};
      paint();
    },
    showLibrary: (section) => {
      if (!player) templateDialog(section);
    },
    focus: setFocus,
    locateNPC,
    busy: () => busy || !!gesture,
    cleanup: () => {
      controller.abort();
      observer.disconnect();
      shelfObserver?.disconnect();
      cancelAnimationFrame(raf);
      canvas.width = 0;
      if (backdrop?.canvas) backdrop.canvas.width = 0;
      if (backdrop?.vector) backdrop.vector.canvas.width = 0;
      if (miniature) miniature.width = 0;
      endScene();
      v.ghost = [];
      v.moving = null;
      v.marquee = null;
    },
  };
}
