import { $, h, btn, icon, held, mapOf, marker, clamp, nightToggle } from './shared.mjs';
import { publishCamera } from './hosting.mjs';
import { atlasDistance, atlasWidth, defaultAtlasWidth, reachesWidth } from './atlas-scale.mjs';

import {
  fogFor,
  groundRecord,
  knownToParty,
  partyAt,
  playerAtlas,
  radii,
  shadeAtlas,
} from './exploration.mjs';

export const camera = () => ({
  zoom: 1,
  cx: 0.5,
  cy: 0.5,
  fit: false,
  labels: true,
  pins: true,
  grid: false,
  hidden: false,
  category: '',
  journey: null,
  political: false,
  travel: null,
});
const rose = `<svg viewBox="0 0 110 120" class="rose" aria-hidden="true">
 <g transform="translate(55 66)" stroke="currentColor" fill="none">
 <circle r="32" stroke-width="1.5"/><circle r="29"/><circle r="25" stroke-dasharray="1 3"/>
 ${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45}) scale(${i % 2 ? 0.63 : 1})"><path d="M0 -46 7 -8 0 0 -7 -8Z" fill="#ecd49c"/><path d="M0 -46 7 -8 0 0Z" fill="currentColor"/></g>`).join('')}
 <circle r="5" fill="#ecd49c" stroke-width="2"/><circle r="2" fill="currentColor"/></g>
 <text x="55" y="16" text-anchor="middle" fill="currentColor" font-family="Cinzel,Georgia" font-weight="800" font-size="17">N</text></svg>`;
export function locations(c, ui) {
  return c.entries
    .filter((e) => held(e) && (e.mapId || 'main') === ui.mapId)
    .map((e) => ({
      ...e,
      visible: ui.player && c.fogged && c.id === 'table' ? e.visible : knownToParty(c, e),
    }))
    .filter((e) => !ui.player || e.visible);
}
const categories = [
  ['', 'All sites', 'Map'],
  ['Towns', 'Towns', 'House'],
  ['Dungeons', 'Dungeons', 'Skull'],
  ['Wilderness', 'Wilds', 'Trees'],
  ['Coasts', 'Coasts', 'Anchor'],
];
const steamCategories = [['','All sites','Map'],['Cities','Cities','Castle'],['Dungeons','Dungeons','Skull']];
const reachCategories = [
  ['', 'All sites', 'Map'], ['Cities','Cities','Castle'], ['Towns','Towns','House'],
  ['Farms','Farms','Fence'], ['Treehouses','Treehouses','Trees'],
  ['Encounters','Encounters','Dices'], ['Dungeons','Dungeons','Skull'],
];
const worldView = (c, ui, points) =>
  ['embersea','reaches','steam','frontier'].includes(groundRecord(c, ui.mapId)?.atlasPack) || (ui.player && points.length > 16);
const visiblePoint = (e, ui) =>
  ui.player ||
  ((e.visible || !ui.cam.hidden) &&
    (!ui.cam.category || (ui.cam.category === 'Stations' && ui.siteFor?.(e)?.frontier
      ? !!ui.siteFor(e).station && (!ui.cam.frontierLine || ui.siteFor(e).railways.includes(ui.cam.frontierLine))
      : ui.siteFor?.(e)?.maps[0].category === ui.cam.category)));
function itinerary(points, cam, width, aspect) {
  const waypoints = cam.journey.map((key) => points.find((e) => e.id === key)).filter(Boolean);
  const miles = Math.round(
    waypoints.reduce(
      (sum, e, i) =>
        sum + (i ? atlasDistance(waypoints[i - 1],e,width,aspect) : 0),
      0,
    ),
  );
  const summary =
    waypoints.length < 2
      ? waypoints.length
        ? 'Pick your next stop'
        : 'Pick a starting point'
      : `${miles} mi · ${Math.ceil(miles / 24)} day${miles > 24 ? 's' : ''} on foot`;
  return `<div class="journey controls"><div><strong>${h(summary)}</strong>
  <small>${waypoints.length ? h(waypoints.map((e) => e.name).join(' → ')) : 'Select sites on the atlas'}</small>
  <small>Straight lines · 24 mi/day · DM only</small></div>
  ${waypoints.length ? btn('journeyUndo', 'Undo2', '', '', '', 'Remove last stop') : ''}${btn('journey', 'X', '', '', '', 'Clear route and exit')}</div>`;
}
function travelControls(travel, fog, reaches) {
  const active = partyAt(fog);
  return `<div class="explore-party controls">
    <div class="travel-heading">${icon('Footprints', 16)}<b>${active ? 'Move party' : 'Set starting point'}</b>
      ${reaches && (travel.point || active) ? btn('travelFocus','LocateFixed','','','','Zoom to the party or selected point') : ''}
      ${btn('travel', 'X', '', '', '', 'Exit travel mode')}</div>
    <small>${travel.point ? 'Confirm to reveal the highlighted ground.' : 'Click the map or a pin to preview the view.'} Exit travel to reveal pins individually.</small>
    <div class="travel-settings">
      <label>Vision <select id="sight-radius" aria-label="Vision radius">${radii.map((r) => `<option value="${r}" ${travel.radius === r ? 'selected' : ''}>${r} mi</option>`).join('')}</select></label>
      ${active ? `<label class="check"><input type="checkbox" id="travel-link" ${travel.link ? 'checked' : ''}>Reveal path</label>` : ''}
    </div>
    <div class="travel-buttons"><button type="button" class="gold" data-do="travelCommit" ${travel.point ? '' : 'disabled'}>${icon('Navigation', 16)}${active ? 'Move here' : 'Start here'}</button>
    ${active ? btn('travelUndo', 'Undo2', 'Undo', '', '', 'Undo last move') + btn('travelClear', 'RotateCcw', '', '', '', 'Reset exploration') : ''}</div></div>`;
}
const frontierCategories = [['','All','MapPin'],['Cities','Cities','Castle'],['Towns','Towns','House'],['Stations','Stations','Route']];
function frontierViews(cam) {
  const view = cam.political ? 'political' : cam.frontierTerrain ? 'terrain' : 'atlas';
  const options = [['atlas','Atlas','Map'],['political','Territories','Crown'],['terrain','Terrain','Mountain']];
  return `<div class="world-filters controls frontier-switch" role="group" aria-label="Atlas view">${options.map(
    ([key,label,glyph]) => `<button type="button" data-do="frontierView" data-id="${key}" aria-pressed="${view===key}">${icon(glyph,16)}<span>${label}</span></button>`
  ).join('')}${view==='atlas' ? `<i></i>${frontierCategories.map(([key,label,glyph]) =>
    `<button type="button" data-do="atlasCategory" data-id="${key}" title="${label}" aria-label="${label}" aria-pressed="${key === cam.category}">${icon(glyph,16)}<span>${label}</span></button>`).join('')}` : ''}</div>`;
}
export function atlas(c, ui) {
  if (ui.player && !(c.id === 'table' && c.fogged === true))
    return atlas(playerAtlas(c, ui.mapId), { ...ui, mapId: 'main' });
  const { cam, place } = ui,
    map = mapOf(c, ui.mapId),
    points = locations(c, ui);
  const artwork = !ui.player && ui.atlasImage ? ui.atlasImage(c, ui.mapId) : map.image;
  const placing = place != null && !ui.player;
  const world = worldView(c, ui, points);
  const record=groundRecord(c,ui.mapId);
  const reaches=!ui.player && record?.atlasPack==='reaches';
  const steam=!ui.player && record?.atlasPack==='steam';
  const frontier = !ui.player && record?.atlasPack === 'frontier';
  const plate=steam && !record.customArtwork;
  const travel = !ui.player && cam.travel;
  const fog = fogFor(c, ui.mapId);
  const party = ui.player ? c.party : partyAt(fog);
  const expanded=atlasWidth(c,ui.mapId)===reachesWidth;
  const political = !ui.player && !placing && !travel && !cam.journey && cam.political;
  const surveying = frontier && !record.customArtwork && !placing && !travel && !cam.journey;
  const terrain = surveying && cam.frontierTerrain;
  const settled = frontier && !record.customArtwork && !political && !terrain;
  const exploring = world && !ui.player && !placing && !travel && !political;
  const measuring = exploring && cam.journey;
  const stops = measuring ? cam.journey.map((key) => points.find((e) => e.id === key)).filter(Boolean) : [];
  const eligible = points.filter((e) => visiblePoint(e, ui)).length;
  return `<div class="atlas ${reaches ? 'reaches' : steam ? 'steam' : frontier ? 'frontier' : ''} ${settled && record.frontierEdition ? 'settled' : ''} ${terrain ? 'terrain-only' : ''} ${c.night ? 'night' : ''} ${political ? 'political' : ''} ${world ? 'world-sheet' : ''} ${placing ? 'placing' : ''} ${travel ? 'travelling' : ''} ${ui.player ? 'veiled' : ''}" tabindex="0" aria-label="Interactive atlas. Drag to pan, scroll to zoom, or use the arrow keys.">
 <div class="sheet ${map.image ? '' : 'blank'}">${map.image ? `<img draggable="false" alt="" src="${h(artwork)}">` : ''}${c.night ? '<div class="moonlight"></div>' : ''}${plate ? ui.steamLayer?.(points,cam) || '' : ''}<div class="gridlayer" hidden></div>
 ${reaches && exploring ? ui.reachLayer?.(points,cam,record.customArtwork) || '' : ''}
 ${political || (surveying && !cam.frontierTerrain) ? ui.politicalLayer?.(c, ui.mapId, cam) || '' : ''}
 ${settled ? ui.frontierLayer?.(points,cam) || '' : ''}
 ${travel ? '<canvas class="fog-overlay"></canvas>' : ''}
 ${expanded && party && ui.player ? `<div class="sight-ring" style="left:${party.x}%;top:${party.y}%;width:${party.radius*200/reachesWidth}%">
   <span>N</span><span>E</span><span>S</span><span>W</span></div>` : ''}
 ${party ? `<div class="party-marker" aria-label="Party position" style="left:${party.x}%;top:${party.y}%">${icon('Footprints', 18)}</div>` : ''}
 ${travel?.point ? `<div class="party-marker pending" style="left:${travel.point.x}%;top:${travel.point.y}%">${icon('Navigation', 17)}</div>` : ''}
 ${stops.length > 1 ? `<svg class="travel-path" viewBox="0 0 1536 1024" preserveAspectRatio="none" aria-hidden="true">${['outline', 'path'].map((cls) => `<polyline class="${cls}" vector-effect="non-scaling-stroke" fill="none" points="${stops.map((e) => [e.x * 15.36, e.y * 10.24].join(',')).join(' ')}"/>`).join('')}</svg>` : ''}</div>
 <div class="pins">${points
   .map((e) => {
     const [mark, , color] = marker(e);
     const kind = reaches && ui.siteFor?.(e)?.kind;
     const glyph = ({bridge:'Signpost',farm:'Fence',encounter:'Dices',convoy:'Flag',camp:'Tent',station:'Cog',
       forge:'Hammer',workshop:'Hammer',treehouse:'Trees',inn:'Beer',castle:'Crown',court:'Crown',canal:'Waves'})[kind] || mark;
     const hub =
       world &&
       (ui.siteFor?.(e)?.hub || (ui.player && !e.atlasKey && ['castle', 'town', 'anchor'].includes(e.icon)));
     const step = stops.indexOf(e);
     const stamp = settled && ui.frontierPin?.(e);
     if (stamp) return `<button type="button" class="pin frontier-pin ${stamp.hub?'hub':''} ${stamp.capital?'seat':''} ${step>=0?'waypoint':''} ${e.visible?'shared':'private'}"
       data-do="${travel ? 'travelPin' : measuring ? 'journeyStop' : 'detail'}" data-id="${h(e.id)}" data-drop="${stamp.drop}"
       aria-label="${h(e.name)}" title="${h(e.name)} · ${e.visible?'Shared':'DM only'}">${step>=0?`<i>${step+1}</i>`:''}<span>${h(e.name)}</span></button>`;
     const painted = plate && ui.steamPin?.(e);
     if (painted)
       return `<button type="button" class="pin hub painted ${painted.kind} ${step>=0?'waypoint':''} ${e.visible?'shared':'private'}" data-do="${travel ? 'travelPin' : measuring ? 'journeyStop' : 'detail'}" data-id="${e.id}" data-drop="${painted.drop}" title="${h(e.name)} · ${e.visible?'Shared':'DM only'}" aria-label="${h(e.name)}"><i>${step>=0?step+1:''}</i><span>${h(e.name)}</span></button>`;
     const lit = c.night && ['castle', 'town', 'anchor', 'tower'].includes(e.icon);
     return `<button type="button" class="pin ${kind==='bridge'?'span-pin':''} ${hub ? 'hub' : ''} ${lit ? 'settlement' : ''} ${step >= 0 ? 'waypoint' : ''} ${e.visible ? '' : 'private'}" data-do="${travel ? 'travelPin' : measuring ? 'journeyStop' : 'detail'}" data-id="${e.id}" style="--color:${color}" title="${h(e.name)}${e.visible ? '' : ' · DM only'}" aria-label="${h(e.name)}">
     <i>${step >= 0 ? step + 1 : icon(glyph, e.icon === 'castle' ? 22 : 19)}${e.visible || step >= 0 ? '' : '<b>' + icon('Lock', 10) + '</b>'}</i><span>${h(e.name)}</span></button>`;
   })
   .join('')}</div>
 </div>
 <div class="map-controls ${world ? 'world-controls' : ''}">
 ${world || frontier || ui.player || travel || political ? '' : rose}
 ${expanded && !placing && !measuring && !political ? '<div class="mileage"><span></span><i></i></div>' : ''}
 ${surveying ? frontierViews(cam) : political ? `<div class="royal-tools controls">${btn('kingdomIndex', 'Crown', 'Kingdoms')}${btn('kingdomNew', 'Plus', '', '', '', 'New kingdom')}</div>` : ''}
 ${ui.player && !party ? `<div class="uncharted">${icon('Compass', 32)}<strong>Uncharted territory</strong><small>Waiting for the DM to place the party</small></div>` : ''}
 ${travel ? travelControls(travel, fog, expanded) : ''}
 ${exploring && !surveying ? `<div class="world-filters controls" aria-label="Filter atlas sites">${reaches ? btn('reachRegions','Compass','Regions','','reach-regions','Zoom to a region') : ''}${(steam?steamCategories:frontier?frontierCategories:reaches?reachCategories:categories).map(([key, label, glyph]) => `<button type="button" data-do="atlasCategory" data-id="${key}" title="${label}" aria-label="${label}" aria-pressed="${key === cam.category}">${icon(glyph, 16)}<span>${label}</span></button>`).join('')}${plate ? `<button type="button" data-do="steamLimits" title="Show city boundaries. Zoom in for buildings." aria-label="Boundaries" aria-pressed="${!!cam.limits}">${icon('MapPinned',16)}<span>Boundaries</span></button>` : ''}</div>` : ''}
 ${measuring ? itinerary(points, cam, atlasWidth(c,ui.mapId), fog?.aspect || (plate || frontier ? 1672/941 : 1.5)) : ''}
 <div class="map-top controls">${!ui.player && !placing && !measuring && !travel ? btn('travel', 'Footprints', 'Travel', '', 'travel-toggle', 'Move the party and reveal terrain') : ''}${ui.player ? '' : nightToggle(c)}${btn('layers', 'Layers', '', '', '', 'Map layers')}${btn('expand', ui.full ? 'Minimize' : 'Maximize', '', '', '', ui.full ? 'Exit full screen' : 'Full screen')}</div>
 <div class="map-bottom controls" ${travel ? 'hidden' : ''}>${surveying ?
   btn('directory','Search','Explore · '+eligible,'','','Search cities, towns, buildings and rail lines') +
   (settled ? btn('journey','Route','Plot route') : '') +
   btn('kingdomIndex','Crown','Kingdoms · ' + (record.kingdoms?.length || 0),'','kingdom-toggle') +
   (settled && cam.category==='Stations' ? btn('frontierServices','ChevronUp',cam.frontierLine || 'All lines','','railway-pick','Choose railway') :
     btn('frontierEdit','Pencil','Edit borders')) :
   political ? btn('realmLayer', 'ArrowLeft', 'Sites') + (world ? btn('bars', 'Beer', 'Bars') : '') : exploring ? btn('directory', 'Search', 'Explore · ' + eligible, '', '', 'Search sites and maps') + (measuring ? '' : btn('journey', 'Route', 'Plot route', '', '', 'Plot route')) : btn('directory', 'MapPin', points.length + ' location' + (points.length === 1 ? '' : 's')) + btn('directory', 'ChevronUp', '', '', '', 'List locations')}${!surveying && !ui.player && !political && !travel && !placing && !measuring ? btn('realmLayer', 'Crown', 'Kingdoms', '', 'kingdom-toggle', 'Kingdoms') : ''}</div>
 <div class="map-tools"><div class="controls vertical">${btn('zoom', 'Plus', '', 'in', '', 'Zoom in')}${btn('zoom', 'Minus', '', 'out', '', 'Zoom out')}</div>
 <div class="controls">${btn('fit', 'Scan', '', '', '', 'Fit entire map')}</div></div>
 ${placing ? `<div class="placebar">${icon('MapPin')}${place.id ? 'Choose the new position' : 'Click the map to add a location'}${btn('cancelPlace', 'X', '', '', '', 'Cancel placement')}</div>` : ''}
 ${!map.image && !points.length && !placing && !travel && !ui.player ? `<div class="map-empty"><h2>Start your atlas</h2><p>Use this grid or import a map of your own.</p><div class="row">${btn('mapEdit', 'ImageUp', 'Import map')}${btn('place', 'MapPinPlus', 'Add location', '', 'gold')}</div></div>` : ''}
 </div>`;
}
export function bindAtlas(c, ui, onPoint, notify) {
  if (ui.player && !(c.id === 'table' && c.fogged === true))
    return bindAtlas(playerAtlas(c, ui.mapId), { ...ui, mapId: 'main' }, onPoint, notify);
  const el = $('div.atlas'),
    sheet = $('.sheet', el),
    img = $('img', sheet),
    cam = ui.cam,
    grid = $('.gridlayer', sheet);
  let width,
    height,
    left,
    top,
    cleanup,
    ratio = 1.5;
  const points = locations(c, ui),
    pinLayer = $('.pins', el),
    pins = [...pinLayer.children];
  const world = worldView(c, ui, points);
  const reaches=el.classList.contains('reaches');
  const steam=el.classList.contains('steam');
  const frontier=el.classList.contains('frontier');
  const settled=el.classList.contains('settled');
  const siteNodes = settled ? new Map([...sheet.querySelectorAll('[data-site]')].map(node=>[node.dataset.site,node])) : null;
  if (siteNodes?.size) for (const pin of pins) {
    const site = siteNodes.get(pin.dataset.id);
    if (!site) continue;
    site.onpointerenter = () => pin.classList.add('pointed');
    site.onpointerleave = () => pin.classList.remove('pointed');
  }
  const miles=atlasWidth(c,ui.mapId), scale=miles/defaultAtlasWidth;
  // At world scale show the five hubs and four crossings. Major settlements
  // come into view before the small sites, with explicit filters taking priority.
  const tiers = reaches && points.map(e=>{
    const site=ui.siteFor?.(e);
    if(!site || site.hub || site.kind==='bridge' || e.id===cam.focusSite || cam.journey?.includes(e.id))return 0;
    if(['city','castle','town','convoy'].includes(site.kind))return 1;
    return 2;
  });
  if ((world || frontier) && !cam.fit && cam.zoom === 1 && cam.cx === 0.5 && cam.cy === 0.5)
    cam.fit = frontier || reaches || steam || el.clientWidth >= el.clientHeight;
  // Leave the northern passes clear of the floating filters in the full overview.
  const inset = (h) => frontier ? Math.min(h*.16,100) : steam ? Math.min(h*.15,59) : (world && !ui.player ? Math.max(0, 79 - 0.078 * h) : 0);
  if (ui.player && c.party) {
    const stamp = [c.party.x, c.party.y, c.party.radius].join('/');
    if (cam.follow !== stamp)
      Object.assign(cam, {
        cx: c.party.x / 100,
        cy: c.party.y / 100,
        // The large map has fewer source pixels per mile. Leave room around
        // the sight ring so a day's trail stays legible after each move.
        zoom: scale>1 ? clamp(235 / c.party.radius, 2, 17) : clamp(115 / c.party.radius, 1.3, 7),
        fit: false,
        follow: stamp,
      });
  } else if (ui.player) cam.follow = '';
  const travel = !ui.player && cam.travel;
  const controls=el.nextElementSibling;
  const ruler=controls && $('.mileage',controls);
  const ring=$('.sight-ring',sheet);
  const overlay = $('.fog-overlay', el);
  if (travel && overlay) {
    const repaint = () => {
      const fog = fogFor(c, ui.mapId);
      const point = travel.point && { ...travel.point, radius: travel.radius, link: travel.link };
      shadeAtlas(
        overlay,
        fog?.trail || [],
        point,
        img?.naturalWidth / img?.naturalHeight || fog?.aspect || 1.5,
        miles,
      );
    };
    repaint();
    img?.addEventListener('load', repaint, { once: true });
    $('#sight-radius').onchange = (e) => {
      travel.radius = +e.target.value;
      repaint();
    };
    const link = $('#travel-link');
    if (link)
      link.onchange = () => {
        travel.link = link.checked;
        repaint();
      };
  }
  const labelOrder = world
    ? [...pins].sort((a, b) => Number(b.classList.contains('hub')) - Number(a.classList.contains('hub')))
    : [];
  function dimensions() {
    const w = el.clientWidth,
      H = el.clientHeight;
    const base = cam.fit ? Math.min(w / ratio, H - inset(H)) : Math.max(w / ratio, H);
    return [base * cam.zoom * ratio, base * cam.zoom];
  }
  function draw() {
    const w = el.clientWidth,
      H = el.clientHeight;
    if (!w || !H) return;
    [width, height] = dimensions();
    if (ruler) {
      const step=[.5,1,2,5,10,20,50,100,200,500,1000,2000].find(n=>n*width/miles>=55) || 2000;
      const label=step+' mi';
      if(ruler.firstElementChild.textContent!==label)ruler.firstElementChild.textContent=label;
      ruler.lastElementChild.style.width=(step*width/miles)+'px';
    }
    if (ring) ring.toggleAttribute('hidden', width * c.party.radius / miles < 36);
    left = w / 2 - cam.cx * width;
    top = H / 2 - cam.cy * height;
    const bound = (pos, extent, frame) =>
      extent <= frame ? (frame - extent) / 2 : clamp(pos, frame - extent - 35, 35);
    left = bound(left, width, w);
    top = bound(top, height, H);
    if (world && !frontier && cam.fit && height <= H) top = Math.max(top, Math.min(H - height, inset(H)));
    cam.cx = (w / 2 - left) / width;
    cam.cy = (H / 2 - top) / height;
    if (!ui.player) publishCamera(c.id,{type:'map',mapId:ui.mapId},cam);
    Object.assign(sheet.style, {
      width: width + 'px',
      height: height + 'px',
      transform: `translate(${left}px,${top}px)`,
    });
    grid.toggleAttribute('hidden', !cam.grid && !sheet.classList.contains('blank'));
    grid.style.backgroundSize = width / (32*scale) + 'px ' + width / (32*scale) + 'px';
    el.classList.toggle('no-labels', !cam.labels);
    if (steam || settled) {
      // Only painted pin names scale with the plate. Keep this inherited
      // value off the terrain, weather SVG and street controls during zoom.
      pinLayer.style.setProperty('--plate-unit',width/1672+'px');
      el.classList.toggle('close-up',width>4800);
      el.classList.toggle('streets',width>=2900 && !ui.place);
      if (settled) el.classList.toggle('station-view',cam.category==='Stations');
    }
    const level = !reaches || cam.category || cam.hidden ? 2 :
      cam.zoom<=1.05 ? 0 : width>=1800 || cam.zoom>=2.5 ? 2 : 1;
    el.classList.toggle('show-walks',reaches && level===2);
    const compact = world && width < 740;
    const majorOnly = compact && !reaches && !settled && !cam.category && !ui.player && !cam.journey && cam.zoom <= 1;
    for (const [i, e] of points.entries()) {
      const pin = pins[i],
        x = left + (e.x * width) / 100,
        y = top + (e.y * height) / 100 +
          (pin.dataset.drop ? (steam ? clamp(Number(pin.dataset.drop)*height/941,-92,115) :
            Number(pin.dataset.drop)*height/941 + 7) : 0);
      const hidden =
        !cam.pins ||
        (reaches && tiers[i]>level) ||
        (world && !visiblePoint(e, ui)) ||
        (!e.visible && cam.hidden) ||
        x < -3 ||
        x > w + 3 ||
        y < 0 ||
        y > H;
      // Reassigning hidden=true invalidates style even for pins already
      // offscreen. Decide visibility once, including the compact overview.
      pin.toggleAttribute('hidden', hidden ||
        (majorOnly && !pin.classList.contains('hub') && !pin.classList.contains('waypoint')));
      if (hidden) continue;
      pin.style.left = clamp(x, 22, w - 22) + 'px';
      pin.style.top = clamp(y, world ? 17 : 0, H - (world ? 17 : 32)) + 'px';
      pin.classList.toggle('below', y < 64);
      if (world) pin.classList.toggle('near-base', y > H - 65);
      pin.classList.toggle('edgeL', x < 76);
      pin.classList.toggle('edgeR', x > w - 76);
    }
    if (world) {
      const showMore = (reaches ? level>0 && width>1100 : width>1520) || !!cam.category;
      el.classList.toggle('overview', compact);
      const occupied = [],
        anchors = [];
      for (const pin of labelOrder) {
        if (pin.hidden) continue;
        if (settled && pin.classList.contains('frontier-pin')) {
          const caption = pin.classList.contains('waypoint') || cam.category || cam.hidden ||
            width>=1950 || pin.classList.contains('hub') && (width>=840 || pin.classList.contains('seat'));
          pin.classList.toggle('quiet', !cam.labels || !caption);
          continue;
        }
        if (steam && pin.classList.contains('painted') && width>=900) {
          pin.classList.toggle('quiet', !cam.labels);
          continue;
        }
        const x = parseFloat(pin.style.left),
          y = parseFloat(pin.style.top);
        const large = pin.classList.contains('hub') || pin.classList.contains('waypoint');
        anchors.push({ pin, x, y, large });
      }
      for (const { pin, x, y, large } of anchors) {
        const half = Math.min(105, pin.getAttribute('aria-label').length * 4.3 + 14);
        const mid = pin.classList.contains('edgeL')
          ? x - 15 + half
          : pin.classList.contains('edgeR')
            ? x + 15 - half
            : x;
        const cy = y + (pin.classList.contains('near-base') ? -1 : 1) * (large ? 32 : 25);
        const collides =
          occupied.some(([a, b, r]) => Math.abs(a - mid) < r + half && Math.abs(b - cy) < 26) ||
          anchors.some((p) => p.pin !== pin && Math.abs(p.x - mid) < half + 13 && Math.abs(p.y - cy) < 23);
        const overTools = (cy > H - 64 && mid - half < 264) || (cy > H - 165 && mid + half > w - 72);
        const shown =
          cam.labels &&
          (large || showMore) &&
          !collides &&
          !overTools &&
          cy < H - 8 &&
          (ui.player || cy > 65);
        pin.classList.toggle('quiet', !shown);
        if (shown) occupied.push([mid, cy, half]);
      }
    }
  }
  function zoom(mult, x = el.clientWidth / 2, y = el.clientHeight / 2) {
    const fx = (x - left) / width,
      fy = (y - top) / height;
    cam.zoom = clamp(cam.zoom * mult, 0.45, Math.min(32,8 * scale));
    const [nw, nh] = dimensions();
    cam.cx = fx + (el.clientWidth / 2 - x) / nw;
    cam.cy = fy + (el.clientHeight / 2 - y) / nh;
    draw();
  }
  const reset = () => {
    delete cam.privateFocus;
    delete cam.focusSite;
    Object.assign(cam, { cx: 0.5, cy: 0.5, zoom: 1, fit: true });
    draw();
  };
  if (img) {
    const load = () => {
      if (img.naturalHeight) {
        ratio = img.naturalWidth / img.naturalHeight;
        draw();
      }
    };
    img.onload = load;
    img.onerror = () => notify('The map image is unavailable. You can replace it in Map settings.');
    if (img.complete) load();
  }
  const observer = new ResizeObserver(draw);
  observer.observe(el);
  draw();
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const box = el.getBoundingClientRect();
      zoom(Math.exp(clamp(-e.deltaY * 0.0017, -0.5, 0.5)), e.clientX - box.left, e.clientY - box.top);
    },
    { passive: false },
  );
  const touches = new Map();
  let start = null,
    moved = false;
  const distance = () => {
    const [a, b] = touches.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  function pos(e) {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  el.onpointerdown = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    el.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    const p = pos(e);
    touches.set(e.pointerId, p);
    start = p;
    if (frontier && !ui.place && !travel) start.realm = e.target.closest('[data-realm]')?.dataset.realm;
    if ((steam || settled) && !ui.place) start.site = e.target.closest('[data-site]')?.dataset.site;
    moved = touches.size > 1;
  };
  el.onpointermove = (e) => {
    const prev = touches.get(e.pointerId);
    if (!prev) return;
    const p = pos(e),
      d = distance();
    touches.set(e.pointerId, p);
    if (d > 0 && touches.size === 2) {
      const [a, b] = touches.values();
      zoom(distance() / d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (!moved && Math.hypot(p.x - start.x, p.y - start.y) < 4) return;
    moved = true;
    delete cam.privateFocus;
    cam.cx -= (p.x - prev.x) / width;
    cam.cy -= (p.y - prev.y) / height;
    draw();
  };
  el.onpointerup = el.onpointercancel = (e) => {
    if (!touches.delete(e.pointerId) || touches.size) return;
    el.classList.remove('dragging');
    if (e.type === 'pointercancel' || moved) return;
    if (start.realm) {
      sheet.querySelector(`.frontier-name[data-id="${CSS.escape(start.realm)}"]`)?.click();
      return;
    }
    if (start.site) {
      // Trigger the same travel, route or detail action as the label. This
      // also works when panning across an outlying quarter at street zoom.
      pins.find(button=>button.dataset.id===start.site)?.click();
      return;
    }
    if (!ui.place && !travel) return;
    const p = pos(e),
      x = ((p.x - left) * 100) / width,
      y = ((p.y - top) * 100) / height;
    if (x < 0 || x > 100 || y < 0 || y > 100) return notify('Choose a point inside the map.');
    onPoint({ x: +x.toFixed(3), y: +y.toFixed(3), mapId: ui.mapId });
  };
  el.onkeydown = (e) => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (delta) {
      e.preventDefault();
      delete cam.privateFocus;
      cam.cx += (delta[0] * 80) / width;
      cam.cy += (delta[1] * 80) / height;
      draw();
    } else if (['+', '=', '-'].includes(e.key)) zoom(e.key === '-' ? 0.8 : 1.25);
  };
  cleanup = () => observer.disconnect();
  return { draw, zoom, reset, cleanup };
}
