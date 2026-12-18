import {
  h,
  btn,
  icon,
  types,
  entryIcon,
  field,
  input,
  area,
  select,
  check,
  opt,
  markers,
  held,
  statuses,
  empty,
  findEntries,
  localDate,
  marker,
} from './shared.mjs';

import { npcFields, statBlock, portrait, characterImage } from './interiors/people.mjs';
import { characterInputs, sheetSummary } from './characters.mjs';
import { activeActor } from './adventure.mjs';
import { knownToParty, fogFor, reached } from './exploration.mjs';
export const titleBar = (title, body = '') =>
  `<div class="page-title"><h1>${h(title)}</h1><div class="row">${body}</div></div>`;
export const badge = (e) => `<i class="badge ${e.type}">${icon(entryIcon(e), 21)}</i>`;
export const mini = (e, action = 'detail') =>
  `<button type="button" class="mini" data-do="${action}" data-id="${e.id}">${badge(e)}<span><b>${h(e.name)}</b><small>${h(e.type === 'location' ? marker(e)[1] : types[e.type][0])}</small></span>${icon('ChevronRight', 15)}</button>`;
const tagList = (tags) => tags.map((t) => `<span class="tag">${h(t)}</span>`).join('');
export const newBtn = (type) =>
  type==='character'?btn('new','Plus','Quick add',type):btn('new', 'Plus', 'Add ' + (type === 'all' ? 'entry' : type === 'npc' ? 'NPC' : type), type, 'gold');
export function listHeader(c, u) {
  const type = u.page === 'library' ? u.type : u.page;
  const choices =
    u.page === 'library'
      ? `<div class="tabs">${[['all', 'All entries'], ...Object.entries(types).map(([k, t]) => [k, t[1]])].map(([key, title]) => btn('filter', '', title, key, type === key ? 'on' : '')).join('')}</div>`
      : '';
  return `<article class="wide">${titleBar({ library: 'World codex', quest: 'Quest log', session: 'Session journal', character: 'Characters' }[u.page], (u.page === 'character' ? btn('browseRaces', 'BookUser', 'Races') + btn('nav', 'Network', 'Play together', 'players') : '') + newBtn(type))}
 ${u.page==='character' ? `<section class="character-import"><div><b>Create or import a character</b><small>Start fresh or bring a sheet to this table.</small></div>
    ${btn('createHero','UserRoundPlus','Create character','','gold')}${btn('importCharacter','FileUp','Import Lorekeep file')}${btn('beyond','Link','Paste Beyond link')}${btn('pdf','FileUp','Import Beyond PDF')}</section>`:''}
 <div class="toolbar"><div class="filter-input">${icon('Search')}<input id="filter" type="search" value="${h(u.filter)}" placeholder="Filter by name, tag, or text…" aria-label="Filter entries"></div>
 ${statuses[type] ? `<select id="status-filter" aria-label="Status filter">${opt('', 'All statuses', u.status)}${statuses[type].map((s) => opt(s, s, u.status)).join('')}</select>` : ''}</div>${choices}
 <div id="results">${listResults(c, u)}</div></article>`;
}
export function listResults(c, u) {
  const type = u.page === 'library' ? u.type : u.page;
  const all = c.entries.filter((e) => type === 'all' || e.type === type);
  const entries = findEntries(all, u.filter).filter((e) => !u.status || e.status === u.status);
  if (type === 'session') entries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!entries.length)
    return all.length
      ? empty('Search', 'No matching entries', 'Try a different search or filter.')
      : empty(
          types[type]?.[2] || 'BookOpen',
          'Nothing here yet',
          {
            session: 'Plan your next game or record a recap.',
            quest: 'Give your players a goal and track each objective.',
            character: 'Create a character with game stats for the combat tracker.',
          }[type] || 'Create your first entry, then connect it to people, places and events.',
          newBtn(type),
        );
  return `<div class="cards">${entries
    .map(
      (e) => `<button class="card" data-do="detail" data-id="${e.id}">
 <div class="row">${characterImage(e) ? `<img class="portrait" src="${h(characterImage(e))}" alt="">` : e.face != null ? portrait(e) : badge(e)}<div class="grow"><small class="caps">${h(e.status || types[e.type][0])}${e.date ? ' · ' + h(e.date) : ''}</small><h3>${h(e.name)}</h3></div>${icon(knownToParty(c, e) ? 'Eye' : 'Lock', 15)}</div>
 ${e.type === 'character' ? `<small>${h([e.player, e.classLevel, e.species].filter(Boolean).join(' · '))}</small><div class="tags">${tagList(['HP ' + (e.maxHp ?? '—'), 'AC ' + (e.ac ?? '—'), 'Passive ' + (e.passive ?? '—'), ...(e.beyond ? ['D&D Beyond'] : [])])}</div>` : ''}
 ${e.summary || e.notes ? `<p>${h(e.summary || e.notes)}</p>` : ''}
 ${e.objectives?.length ? `<small>${e.objectives.filter((o) => o.done).length} of ${e.objectives.length} objectives complete</small>` : ''}
 ${e.tags.length ? `<div class="tags">${tagList(e.tags.slice(0, 4))}</div>` : ''}
 </button>`,
    )
    .join('')}</div>`;
}
const fileField = (title) =>
  field(title, '<input type="file" name="image" accept="image/png,image/webp,image/jpeg">');
export function editor(c, e, existing, changing = false) {
  const choices = Object.entries(types)
    .map(([k, v]) => opt(k, v[0], e.type))
    .join('');
  let extras = '';
  if (e.type === 'location')
    extras = select(
      'icon',
      'Map symbol',
      Object.entries(markers)
        .map(([key, v]) => opt(key, v[1], e.icon || 'pin'))
        .join(''),
    );
  if (statuses[e.type])
    extras = select('status', 'Status', statuses[e.type].map((v) => opt(v, v, e.status)).join(''));
  if (e.type === 'session') extras += input('date', 'Session date', e.date ?? localDate(), 'type="date"');
  if (e.type === 'quest')
    extras += area(
      'objectives',
      'Objectives · one per line',
      (e.objectives || []).map((o) => (o.done ? '[x] ' : '') + o.text).join('\n'),
      'Find the missing letter',
    );
  if (e.type === 'character') extras += characterInputs(e,!!activeActor(c.combat,e.id));
  if (e.type === 'npc') extras += npcFields(e);
  if (e.type === 'npc')
    extras += `<div class="split">${input('maxHp', 'Max HP', e.maxHp ?? '', 'type="number" min="1" max="99999"')}${input('ac', 'Armor class', e.ac ?? '', 'type="number" min="0" max="999"')}</div>`;
  if (['npc','character'].includes(e.type))
    extras += fileField('Portrait · optional') + (e.portrait || e.sheetPortrait ? check('noPortrait', 'Remove portrait', false) : '');
  const locs = c.entries.filter((a) => a.type === 'location' && a.id !== e.id);
  return `${existing ? '' : select('type', 'Entry type', choices)}
 ${input('name', 'Name', e.name, 'required maxlength="300" autofocus placeholder="Give this entry a name"')}
 <div id="specific">${extras}</div>
 ${locs.length ? select('locationId', 'Related location', opt('', 'None', e.locationId) + locs.map((l) => opt(l.id, l.name, e.locationId)).join('')) : ''}
 ${area('summary', 'Description', e.summary, 'What the party can learn about this entry…')}
 <div id="visibility">${e.type === 'location' && !reached(fogFor(c, e.mapId || 'main'), e) ? '<small>DM only. Use Travel to explore this place before sharing its pin.</small>' : check('visible', e.type === 'location' ? 'Share the pin, name and description with players' : 'Show name and description in player view', knownToParty(c, e))}</div>
 <div class="private-box"><div class="caps row">${icon('Lock', 15)} Private to the DM</div>
 ${area('notes', e.type === 'session' ? 'Session notes' : 'Notes', e.notes, 'Background, details, or ideas…', 4)}
 ${area('secret', 'Secrets', e.secret, 'Clues to reveal later…', 2)}
 ${input('tags', 'Tags', e.tags?.join(', '), 'placeholder="Separate tags with commas"')}</div>`;
}
function sessionHistory(e) {
  if(e.type!=='session'||!Array.isArray(e.sessionLog)||!e.sessionStats)return '';
  const {minutes,scenes,rolls,fights}=e.sessionStats;
  const stats=[minutes+' min',scenes+' scenes',rolls+' rolls',fights+' combat events'];
  return '<p>'+h(stats.join(' · '))+'</p><details><summary>Private timeline · '+e.sessionLog.length+'</summary>'+
    e.sessionLog.slice().reverse().map(row=>'<p class="prose"><b>'+h(row?.kind||'Note')+'</b> · '+h(row?.text||'')+'</p>').join('')+'</details>';
}
export function detail(c, e, player = false, dmRecord = false) {
  const connected = c.links.filter((l) => l.from === e.id || l.to === e.id);
  const location = c.entries.find((a) => a.id === e.locationId);
  const at = c.entries.filter((a) => a.locationId === e.id);
  const person = ['character', 'npc'].includes(e.type);
  const buildings = player
    ? []
    : (c.interiors || []).filter((p) =>
        e.type === 'location'
          ? p.locationId === e.id
          : person && p.floors.some((f) => f.objects.some((o) => o.entryId === e.id)),
      );
  const part = (title, body) =>
    body ? `<div class="part"><small class="caps">${h(title)}</small>${body}</div>` : '';
  return `<div class="entry-detail">
 <div class="entry-type">${badge(e)} ${h(e.type === 'location' ? marker(e)[1] : types[e.type][0])}${player ? '' : `<span class="push row">${icon(knownToParty(c, e) ? 'Eye' : 'Lock', 15)} ${knownToParty(c, e) ? 'Shared description' : 'DM only'}</span>`}</div>
 ${player ? '' : `<div class="row wrap">${btn('edit', 'Pencil', 'Edit', e.id, 'gold')}${e.type === 'location' ? btn('place', 'MapPin', held(e) ? 'Move pin' : 'Place pin', e.id) : ''}${held(e) ? btn('locate', 'LocateFixed', 'Show on map', e.id) : ''}${person ? btn('combatFrom', 'Swords', 'Add to combat', e.id) : ''}${btn('remove', 'Trash2', '', e.id, 'danger push', 'Delete entry')}</div>`}
 ${!player && held(e) ? `<div class="row wrap">${btn('travelTo', 'Footprints', 'Travel here', e.id)}${reached(fogFor(c, e.mapId || 'main'), e) ? btn('siteVisibility', knownToParty(c, e) ? 'EyeOff' : 'Eye', knownToParty(c, e) ? 'Hide pin' : 'Reveal pin', e.id) : ''}</div>` : ''}
 ${!player && e.portrait ? `<img class="entry-img" alt="" src="${h(e.portrait)}">` : ''}
 ${!player && e.type === 'character' ? dmRecord ? btn('detail','BookUser','Character sheet',e.id) : sheetSummary(e,activeActor(c.combat,e.id)) : ''}
 ${!player && e.type === 'npc' ? `<div class="row">${!e.portrait ? portrait(e) : ''}<b>${h([e.species, e.role].filter(Boolean).join(' · ') || 'NPC')}</b></div>` + statBlock(e, c.combat) : ''}
 ${!player ? `<div class="tags">${tagList([e.status, e.date, ...e.tags].filter(Boolean))}</div>` : ''}
 <p class="prose">${h(e.summary || (!player ? 'Add a description to this entry.' : ''))}</p>
 ${
   player
     ? ''
     : `
 ${part('Objectives', e.objectives?.map((o, i) => `<button class="objective ${o.done ? 'done' : ''}" data-do="objective" data-id="${e.id}" data-index="${i}">${icon(o.done ? 'CircleCheck' : 'Circle', 17)}${h(o.text)}</button>`).join(''))}
 ${part('Session history', sessionHistory(e))}
 ${part('DM notes', e.notes ? `<p class="prose">${h(e.notes)}</p>` : '')}
 ${e.secret ? `<div class="secret"><span class="row caps">${icon('KeyRound', 15)} Secret</span><p class="prose">${h(e.secret)}</p></div>` : ''}
 ${location ? part('Location', mini(location)) : ''}
 ${e.type === 'location' || buildings.length ? part('Local maps', `<div class="row wrap">${buildings.map((p) => btn('openInterior', 'House', p.name, p.id).replace('data-do=', person ? 'data-person="' + h(e.id) + '" data-do=' : 'data-do=')).join('')}${e.type === 'location' ? btn('newInterior', 'Plus', 'New local map', e.id) : ''}</div>`) : ''}
 ${part('At this location', at.map((a) => mini(a)).join(''))}
 <div class="part"><div class="row spread"><span class="caps">Relationships</span>${btn('link', 'Plus', 'Link', e.id, 'subtle')}</div>
 ${
   connected
     .map((l) => {
       const other = c.entries.find((a) => a.id === (l.from === e.id ? l.to : l.from));
       return `<div class="row linkrow"><div class="grow"><small>${l.from === e.id ? '→' : '←'} ${h(l.label)}</small>${mini(other)}</div>${btn('unlink', 'X', '', l.id, 'subtle', 'Remove link')}</div>`;
     })
     .join('') || '<p class="muted">No relationships yet.</p>'
 }</div>
 ${held(e) ? btn('unpin', 'MapPinOff', 'Remove from map', e.id, 'subtle') : ''}`
 }
 </div>`;
}

// Discover a shortest-path tree so that alliances can form cycles without
// endlessly repeating people. The complete link list preserves every edge.
export function relationshipTree(c, root, depth = 3) {
  const edges = new Map(c.entries.map((e) => [e.id, []]));
  for (const link of c.links) {
    edges.get(link.from).push({ key: link.to, label: '→ ' + link.label });
    edges.get(link.to).push({ key: link.from, label: '← ' + link.label });
  }
  const tree = { key: root, children: [] };
  const seen = new Set([root]);
  let level = [tree];
  for (let d = 0; d < depth && level.length; d++) {
    const next = [];
    for (const node of level)
      for (const edge of edges.get(node.key) || []) {
        if (seen.has(edge.key)) continue;
        seen.add(edge.key);
        const child = { ...edge, children: [] };
        node.children.push(child);
        next.push(child);
      }
    level = next;
  }
  return tree;
}
export function connections(c, ui) {
  const people = [...c.entries].sort((a, b) => a.name.localeCompare(b.name));
  const linked = new Set(c.links.flatMap((l) => [l.from, l.to]));
  const byId = new Map(people.map((e) => [e.id, e]));
  const focus =
    byId.get(ui.focus) ||
    people.find((e) => e.type === 'npc' && linked.has(e.id)) ||
    people.find((e) => linked.has(e.id)) ||
    people[0];
  const depth = ui.depth || 3;
  const tree = relationshipTree(c, focus?.id, depth);
  function drawNode(node) {
    const e = byId.get(node.key);
    const child = node.children.length > 0;
    return `<div class="limb"><div class="tree-person ${child ? 'parent' : ''}">${node.label ? `<small>${h(node.label)}</small>` : ''}
   <button type="button" class="node" data-do="focus" data-id="${e.id}" title="Center on ${h(e.name)}">${badge(e)}<span><b>${h(e.name)}</b><small>${h(types[e.type][0])}</small></span></button>
   </div>${child ? `<div>${node.children.map((n) => `<div class="twig">${drawNode(n)}</div>`).join('')}</div>` : ''}</div>`;
  }
  return `<article class="wide">${titleBar('Relationships', btn('link', 'Link', 'Add relationship', focus?.id, 'gold'))}
 ${people.length ? `<div class="row filter-row">${select('focus', 'Focus on', people.map((p) => opt(p.id, p.name + ' · ' + types[p.type][0], focus.id)).join(''))}${select('depth', 'Degrees of connection', [1, 2, 3, 4, 5].map((n) => opt(n, n, depth)).join(''))}${btn('detail', 'BookOpen', 'Open entry', focus.id)}</div>` : ''}
 ${tree.children.length ? `<section class="tree" tabindex="0" aria-label="Relationship tree">${drawNode(tree)}</section><small>Select anyone to center their tree. Arrows show who the relationship points to. Each person appears once.</small>` : empty('Network', 'Connect your world', 'Link two entries to record an alliance, a rivalry, a debt or a clue.', people.length < 2 ? newBtn('all') : btn('link', 'Link', 'Add relationship', focus.id))}
 ${c.links.length ? `<h2>All relationships</h2><section class="panel">${c.links.map((l) => `<div class="row line"><button class="subtle" data-do="focus" data-id="${l.from}">${h(byId.get(l.from).name)}</button><small>${h(l.label)} →</small><button class="subtle" data-do="focus" data-id="${l.to}">${h(byId.get(l.to).name)}</button>${btn('editLink', 'Pencil', '', l.id, 'push subtle', 'Edit relationship')}${btn('unlink', 'X', '', l.id, 'subtle', 'Remove relationship')}</div>`).join('')}</section>` : ''}
 </article>`;
}
export function tracker(c) {
  const t = c.tracker || {},
    places = c.entries.filter((e) => e.type === 'location');
  const here = places.find((e) => e.id === t.locationId);
  const sessions = c.entries
    .filter((e) => e.type === 'session')
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const open = c.entries.filter((e) => e.type === 'quest' && e.status !== 'Completed');
  const done = c.entries.filter((e) => e.type === 'quest' && e.status === 'Completed');
  const planned = sessions.filter((e) => e.status === 'Planned');
  const played = sessions.filter((e) => e.status === 'Played').reverse();
  const group = (
    title,
    rows,
    type,
  ) => `<section class="panel"><div class="row spread"><h3>${title}</h3>${btn('new', 'Plus', '', type, 'subtle', 'Add ' + type)}</div>
 ${rows.length ? rows.map((e) => `<div class="row">${mini(e)}<small>${h(e.date || e.status || '')}</small></div>`).join('') : '<p class="muted">No entries yet.</p>'}</section>`;
  return `<article class="wide">${titleBar('Campaign tracker', btn('updateTracker', 'Pencil', 'Update campaign', '', 'gold'))}
 <div class="banner"><span class="caps">${h(t.status || 'Planning')}${t.date ? ' · ' + h(t.date) : ''}</span><h2>${h(t.chapter || c.name)}</h2>
 ${t.focus ? `<p class="prose">${h(t.focus)}</p>` : ''}
 ${here ? btn(held(here) ? 'locate' : 'detail', 'MapPin', here.name, here.id, 'spot') : ''}</div>
 <div class="row wrap">${btn('nav', 'UsersRound', c.entries.filter((e) => e.type === 'character').length + ' party members', 'character')}${btn('nav', 'ScrollText', done.length + ' quests completed', 'quest')}${btn('nav', 'NotebookPen', played.length + ' sessions played', 'session')}</div>
 <div class="dm-grid"><div class="stack">${group('Open quests', open, 'quest')}${group('Completed quests', done, 'quest')}</div><div class="stack">${group('Upcoming sessions', planned, 'session')}${group('Session history', played, 'session')}</div></div></article>`;
}

export function dmScreen(c) {
  const section = (title, items, type) =>
    `<section class="panel"><div class="row spread"><h3>${h(title)}</h3>${btn('new', 'Plus', '', type, 'subtle', 'Add ' + type)}</div>${items.map((e) => mini(e)).join('') || '<p class="muted">No entries here yet.</p>'}</section>`;
  return `<article class="wide">${titleBar('DM screen', btn('runSession','Play','Run session','','gold') + btn('dice', 'Dices', 'Roll dice') + newBtn('session'))}
 <div class="dm-grid"><div class="stack">
 <section class="panel"><div class="row spread"><h3>Quick notes</h3>${btn('notes', 'SquarePen', 'Edit notes')}</div>
 <p class="prose">${h(c.notes || 'Keep rulings, player requests and loose ends here.')}</p></section>
 ${section(
   'Active quests',
   c.entries.filter((e) => e.type === 'quest' && e.status !== 'Completed'),
   'quest',
 )}
 ${section(
   'Next sessions',
   c.entries
     .filter((e) => e.type === 'session' && e.status !== 'Played')
     .sort((a, b) => (a.date || '').localeCompare(b.date || '')),
   'session',
 )}</div>
 <div class="stack">${section(
   'Party',
   c.entries.filter((e) => e.type === 'character'),
   'character',
 )}
 <section class="panel"><h3>Secrets</h3>${
   c.entries
     .filter((e) => e.secret)
     .map(
       (e) =>
         `<details><summary>${h(e.name)}</summary><p class="prose">${h(e.secret)}</p>${btn('detail', 'BookOpen', 'Open entry', e.id, 'subtle')}</details>`,
     )
     .join('') || '<p class="muted">Private clues from your entries will appear here.</p>'
 }</section>
 <section class="panel"><h3>Combat</h3><p>${c.combat.combatants.length ? 'Round ' + c.combat.round + ' · ' + h(c.combat.combatants[c.combat.turn].name) + ' to act' : 'No encounter in progress.'}</p>${btn('nav', 'Swords', 'Combat tracker', 'combat')}</section></div></div></article>`;
}
