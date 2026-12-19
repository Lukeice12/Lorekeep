import { $, h, btn, marker, icon, opt, held } from './shared.mjs';
import { siteFor, playableMap, savedMap, addressAt, atlasTemplates } from './embersea.mjs';
import { knownToParty, reached, fogFor } from './exploration.mjs';
import { steamRegions } from './steam-atlas.mjs';
import { reachRegions } from './reaches.mjs';
import { connections } from './reaches-roads.mjs';
import { provinces } from './meridian-lore.mjs';
import { preview } from './interiors/gallery.mjs';
import { isAddress } from './interiors/large-towns.mjs';
import { kingdomLink, tavernPanel, bindMenu } from './kingdom-guide.mjs';
import { kingdomsFor } from './kingdoms.mjs';
import { isFrontier } from './frontier.mjs';
import { frontierDetails, frontierDoors, frontierIndex, savedFrontierFloor } from './frontier-guides.mjs';

const glyphs = {
  Cities: 'Castle', Villages:'House', Treehouses:'Trees', Farms:'Fence', Castles:'Castle',
  Camps:'Tent', Bridges:'Signpost', Districts:'Landmark', Convoys:'Flag',
  Landmarks:'MapPin', Waterways:'Waves', Stations:'Cog', Industry:'Hammer',
  Dungeons: 'Skull',
  Towns: 'Castle',
  Coasts: 'Anchor',
  Wilderness: 'Trees',
  Interiors: 'House',
  Encounters: 'Dices',
};
const descriptor = (m) => (m.buildings ? m.buildings + ' buildings' : m.theme || m.type || m.category);
const floors = (n) => n ? n + ' floor' + (n === 1 ? '' : 's') : 'Editable map';

export function siteGuide(dialog, c, e, selectedKey, door) {
  const site = siteFor(e);
  if (!site) return;
  const shared = knownToParty(c, e);
  const discovered = reached(fogFor(c, e.mapId || 'main'), e);
  const m =
    site.maps.find((m) => m.key === selectedKey) ||
    site.addresses.find((t) => t.key === selectedKey && addressAt(c, e, t.key)) ||
    site.maps[0];
  const building = addressAt(c, e, m.key);
  const targetKey = building ? e.atlasKey : m.key;
  const saved = savedMap(c, e, targetKey);
  const plan = playableMap(c, e, targetKey);
  const choices = plan.floors.filter((f) => !building || f.addressKey === m.key);
  const title = building?.name || saved?.name || (site.frontier ? e.name : m.name);
  const local = (c.interiors || []).filter(
    (p) => p.locationId === e.id && !site.maps.some((m) => savedMap(c, e, m.key) === p),
  );
  const others = site.maps
    .map((t) => {
      const existing = savedMap(c, e, t.key);
      const address = addressAt(c, e, t.key);
      return `<button type="button" class="site-row" data-do="siteScene" data-id="${e.id}" data-key="${h(t.key)}" aria-pressed="${m === t}">
      ${icon(glyphs[t.category])}<span><b>${h(address?.name || existing?.name || (site.frontier ? e.name : t.name))}</b><small>${h(descriptor(t))} · ${floors(t===m ? choices.length : existing?.floors.length || t.count)}${address ? ' · In town' : existing ? ' · Saved' : ''}</small></span>${icon(m === t ? 'Check' : 'ChevronRight', 15)}</button>`;
    })
    .join('');
  dialog(
    e.name,
    `<div class="site-head row spread"><span class="caps">${icon('Compass', 15)} ${h(site.frontier ? [site.kind, site.trade].join(' · ') : site.province)}</span>
      ${discovered ? btn('siteVisibility', shared ? 'Eye' : 'Lock', shared ? 'Shared pin' : 'Reveal pin', e.id, '', shared ? 'Hide pin from players' : 'Reveal pin and description to players') : `<small class="row">${icon('Lock', 13)} DM only</small>`}</div>
    ${kingdomLink(c, e)}
    <p class="site-lead">${h(e.summary)}</p>
    <div class="site-preview">
      <canvas width="840" height="476" aria-label="${h(title)} preview"></canvas>
      <div class="row spread"><b>${h(title)}</b><select aria-label="Preview floor" id="site-floor"></select></div>
    </div>
    <div class="row site-play">${btn('enterSite', 'ArrowRight', building ? 'Enter building' : saved ? 'Open map' : 'Enter map', e.id, 'gold').replace('data-do=', `data-key="${h(targetKey)}" data-section="${h(m.key)}" data-do=`)}${held(e) ? btn('locate', 'LocateFixed', 'Locate', e.id) : ''}${btn('siteEntry', 'BookOpen', 'Codex', e.id)}</div>
    <small>${building ? (saved ? 'Opens this building inside your saved town.' : 'First entry saves the entire town without NPCs.') : saved ? 'Opens your saved map on the selected floor.' : 'First entry saves an editable copy of all floors without NPCs.'}</small>
    ${site.steam ? steamDetails(c,e,site) : ''}
    ${site.frontier ? frontierDetails(c, e, site, plan) : ''}
    ${site.region ? connections(c,e) : ''}
    ${tavernPanel(m.key)} 
    <div class="site-collection"><div class="row spread"><small class="caps">Local maps · ${site.maps.length + local.length}</small>${btn('newInterior', 'Plus', 'Add map', e.id, 'subtle')}</div>
      ${others}${local.map((p) => btn('openInterior', 'Map', p.name, p.id, 'site-row')).join('')}</div>
    <div class="row wrap">${btn('edit', 'Pencil', 'Edit location', e.id)}${held(e) ? btn('travelTo', 'Footprints', 'Travel here', e.id) + btn('journeyFrom', 'Route', 'Route from here', e.id) : ''}</div>`,
    null,
    '',
    { cls: 'drawer site-guide' },
  );
  bindMenu();
  const field = $('#site-floor');
  field.innerHTML = choices.map((f) => opt(String(plan.floors.indexOf(f)), f.name, '')).join('');
  if (site.frontier) {
    const fid = door ? frontierDoors(site, plan).find(d => d.key === door)?.floor.id
      : saved && savedFrontierFloor(c, saved.id);
    const level = plan.floors.findIndex(f => f.id === fid);
    if (level >= 0) field.value = String(level);
  }
  if (site.steam && door && site.landmarks.includes(door)) {
    const entrance=plan.floors[0].objects.find(o=>o.name===door && o.toFloor);
    const level=entrance && plan.floors.findIndex(f=>f.id===entrance.toFloor);
    if (level>0) field.value=String(level);
  }
  field.hidden = choices.length === 1;
  field.onchange = () =>
    preview($('.site-preview canvas'), { plan, entries: c.entries }, +field.value, true, c.night);
  field.onchange();
}

function steamDetails(c,e,site) {
  const links=site.related.map(k=>c.entries.find(o=>o.atlasKey===k && e.mapId===o.mapId)).filter(Boolean);
  return `<section class="steam-details"><small class="caps">Landmarks</small>
    <p>${site.landmarks.map(h).join(' · ')}</p>
    ${links.map(o=>btn('detail','ArrowUpRight',o.name,o.id)).join('')}
    ${e.secret ? `<details><summary>${icon('Lock',13)} DM lead</summary><p>${h(e.secret)}</p></details>` : ''}
    </section>`;
}

export function guideDirectory(dialog, c, points, cam, initialKind = cam.category, mapId = points[0]?.mapId || 'main') {
  const kingdoms = kingdomsFor(c, mapId);
  const owners = new Map(kingdoms.flatMap(k => k.sites.map(id => [id, k])));
  const frontier = isFrontier(c, mapId);
  const reaches = points.some(e=>siteFor(e)?.region);
  const steam = points.some(e=>siteFor(e)?.steam);
  const regions = frontier ? kingdoms : steam ? steamRegions.map(name=>({name})) : reaches ? reachRegions : provinces;
  const kinds = frontier ? ['Cities','Towns','Stations','Landmarks'] : steam ? ['Cities','Districts','Dungeons','Landmarks','Wilderness','Interiors','Encounters','Bars','Inns','Royal courts'] : ['Cities','Towns', ...(reaches ? ['Villages','Farms','Treehouses','Districts','Bridges','Castles',
    'Camps','Convoys','Stations','Waterways','Industry','Landmarks'] : ['Coasts','Districts']),
    'Dungeons','Wilderness','Interiors','Encounters','Bars','Inns','Royal courts'];
  const available = points.filter((e) => !cam.hidden || e.visible);
  const index = new Map();
  for (const e of available) {
    const site = siteFor(e);
    if (site?.frontier)
      index.set(e.id, frontierIndex(c, e, site, savedMap(c, e, e.atlasKey), owners.get(e.id)));
  }
  const regionKey = p => frontier ? p.id : p.name;
  dialog(
    cam.journey ? 'Add a stop' : 'Explore the atlas',
    `<input id="site-find" type="search" autofocus placeholder="${frontier ? 'Search settlements, buildings, rail lines…' : 'Search sites, local maps, encounters…'}" aria-label="Search the atlas">
    <div class="row site-filters"><select id="site-province" aria-label="${frontier ? 'Kingdom' : 'Province'}">
      <option value="">${frontier ? 'All kingdoms' : 'All provinces'}</option>${regions.map((p) => opt(regionKey(p), p.name, '')).join('')}</select>
    <select id="site-kind" aria-label="Site type"><option value="">All sites</option>${kinds.map((name) => opt(name, name, initialKind)).join('')}</select></div>
    <div class="site-index"></div>`,
    null,
    '',
    { cls: 'drawer atlas-index' },
  );
  const search = $('#site-find'),
    province = $('#site-province'),
    kind = $('#site-kind');
  if (frontier && initialKind==='Stations' && cam.frontierLine) search.value=cam.frontierLine;
  function filter() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const matches = [];
    for (const e of available) {
      const site = siteFor(e);
      const quarter=kind.value==='Districts'&&!reaches;
      const venue = ['Bars', 'Inns', 'Royal courts'].includes(kind.value);
      if (
        (province.value && province.value !== (frontier ? owners.get(e.id)?.id : site?.province)) ||
        (kind.value && !site?.frontier && !venue && !quarter && (site?.region
          ? site.maps[0].category!==kind.value
          : !site?.maps.some(m=>m.category===kind.value)))
      )
        continue;
      const base = [e.name, e.summary, ...e.tags, site?.province, ...(site?.aliases||[]), ...(site?.frontier ? [] : site?.landmarks||[]), owners.get(e.id)?.name].join(' ').toLowerCase();
      // Building names take priority over town keywords. Every address in the
      // street plan is searchable, including buildings outside the shortlist.
      const options = site
        ? [...new Set([...site.maps, ...site.addresses.filter((m) => addressAt(c, e, m.key))])].filter(
            (m) => !kind.value || (quarter?m.key.startsWith('realm-quarter-'):venue ? m.type===kind.value : m.category===kind.value),
          )
        : [];
      const preferredName = (m) => addressAt(c, e, m.key)?.name || savedMap(c, e, m.key)?.name || m.name;
      const matchesTerms = (text) => terms.every((t) => text.includes(t) || base.includes(t));
      // Districts share a world pin, but each address can open a different
      // local floor. Keep the route planner at a single stop per atlas pin.
      if (!cam.journey && !kind.value && terms[0] && !matchesTerms('')) {
        for (const plan of c.interiors || []) {
          if (!plan.district || plan.locationId !== e.id) continue;
          const area = (plan.name + ' ' + plan.district.kind).toLowerCase();
          const row = (name, floor, sub) => matches.push({
            rank: name.toLowerCase().startsWith(terms.join(' ')) ? 0 : 1,
            name,
            html: `<button type="button" class="site-row" data-do="openInterior" data-id="${h(plan.id)}" data-floor="${h(floor)}">
              ${icon(sub ? 'House' : 'Signpost')}<span><b>${h(name)}</b><small>${h(sub || 'District')} · ${h(e.name)} · DM only</small></span>${icon('ChevronRight', 16)}</button>`,
          });
          if (matchesTerms(area)) row(plan.name, plan.floors[0].id);
          else for (const o of plan.floors[0].objects) {
            if (isAddress(o) && o.name && matchesTerms(o.name.toLowerCase() + ' ' + area))
              row(o.name, o.toFloor, plan.name);
          }
        }
      }
      // Individually saved venues can share a town with a built-in bar or court.
      // Keep the unfiltered directory at one row per location.
      if (venue || (!kind.value && search.value.trim())) {
        for (const plan of c.interiors || []) {
          if (!plan.venueTemplate || plan.locationId !== e.id) continue;
          const ref = atlasTemplates.get(plan.venueTemplate);
          if (
            !ref ||
            (venue && ref.type !== kind.value) ||
            !matchesTerms([plan.name, ref.name, ref.type, ref.tags].join(' ').toLowerCase())
          )
            continue;
          const action = cam.journey ? 'journeyStop' : 'openInterior';
          const name = plan.name;
          matches.push({
            rank: name.toLowerCase().startsWith(search.value.trim().toLowerCase()) ? 0 : 1,
            name,
            html: `<button type="button" class="site-row" data-do="${action}" data-id="${h(cam.journey ? e.id : plan.id)}">
              ${icon(ref.type==='Inns'?'Flame':ref.type === 'Bars' ? 'Beer' : 'Crown')}<span><b>${h(name)}</b><small>${h(e.name)} · Saved · DM only</small></span>${icon('ChevronRight', 16)}</button>`,
          });
        }
      }
      if (site?.frontier) {
        const query = terms.join(' ');
        for (const row of index.get(e.id)(kind.value, query, cam.journey)) {
          const action = cam.journey ? 'journeyStop' : row.door ? 'frontierDoor' : 'siteScene';
          const sub = [row.sub, owners.get(e.id)?.name, !e.visible && 'DM only'].filter(Boolean).join(' · ');
          matches.push({
            rank: row.rank, name: row.name,
            html: `<button type="button" class="site-row" data-do="${action}" data-id="${h(e.id)}" data-key="${h(e.atlasKey)}"${row.door ? ` data-door="${h(row.door)}"` : ''}>
              ${icon(row.badge)}<span><b>${h(row.name)}</b><small>${h(sub)}</small></span>${icon('ChevronRight', 15)}</button>`,
          });
        }
        continue;
      }
      const named=m=>matchesTerms([preferredName(m),m.name].join(' ').toLowerCase());
      const tagged=m=>matchesTerms([m.name,m.type,m.theme,m.category,m.buildings ? '' : m.tags].join(' ').toLowerCase());
      const result=options.find(named)||options.find(tagged);
      if(!result&&(kind.value||!matchesTerms('')))continue;
      // A town may have several bars. Each venue needs its own row, while
      // travel still offers just one stop per pin.
      const rows=venue&&!cam.journey?options.filter(m=>named(m)||tagged(m)):[result];
      for(const match of rows){
        const extra=match&&match.key!==e.atlasKey;
        const name=extra?preferredName(match):e.name;
        const sub=[extra?e.name:site?.maps[0].category,site?.province,!e.visible?'DM only':''].filter(Boolean).join(' · ');
        const action=cam.journey?'journeyStop':site?'siteScene':'detail';
        const rank=name.toLowerCase().startsWith(search.value.trim().toLowerCase())?0:1;
        const badge=extra?({Bars:'Beer',Inns:'Flame','Royal courts':'Crown'}[match.type]||glyphs[match.category]):marker(e)[0];
        matches.push({
          rank,name,
          html:`<button type="button" class="site-row" data-do="${action}" data-id="${h(e.id)}" data-key="${h(match?.key)}">
            ${icon(badge)}<span><b>${h(name)}</b><small>${h(sub)}</small></span>${icon('ChevronRight',15)}</button>`,
        });
      }
    }
    const p = regions.find((p) => regionKey(p) === province.value);
    $('.site-index').innerHTML =
      (p?.summary ? `<p class="site-lead">${h(p.summary)}</p>` : '') +
      `<small class="caps">${matches.length} ${matches.length === 1 ? 'result' : 'results'}</small>` +
      (matches
        .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
        .map((m) => m.html)
        .join('') || `<p>Try a different name or ${frontier ? 'kingdom' : 'province'}.</p>`);
    $('.site-index').scrollTop = 0;
  }
  search.oninput = province.onchange = kind.onchange = filter;
  search.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('.site-index button')?.click();
    }
  };
  filter();
}
