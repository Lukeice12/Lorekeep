import { $, h, id, btn, icon, area, input, select, opt, held, check } from './shared.mjs';
import { siteFor, savedMap } from './embersea.mjs';
import { mapSites, kingdomsFor, saveKingdom, relation, diplomacy, taprooms } from './kingdoms.mjs';
import { liveries, devices, crest, livery } from './heraldry.mjs';
import { groundRecord } from './atlas-scale.mjs';
import { charted, regions } from './frontier-boundaries.mjs';

const drawer = { cls: 'drawer realm-guide' };
const badge = (k) => `<i class="realm-badge" style="--house:${livery(k)[1]}">${crest(k)}</i>`;
const heading = (label, iconName) => `<div class="realm-heading caps">${icon(iconName, 16)}${h(label)}</div>`;
const siteRow = (
  e,
  m,
  title,
  sub,
  kind,
) => `<button class="site-row" type="button" data-do="${m ? 'siteScene' : 'detail'}" data-id="${h(e.id)}" data-key="${h(m?.key)}">
${icon(kind)}<span><b>${h(title)}</b><small>${h(sub)}</small></span>${icon('ChevronRight', 16)}</button>`;

export function kingdomLink(c, e) {
  const k = kingdomsFor(c, e.mapId || 'main').find((k) => k.sites.includes(e.id));
  return k
    ? `<button type="button" class="realm-link" data-do="kingdom" data-id="${h(k.id)}" data-map="${h(e.mapId || 'main')}">${badge(k)}<span>${h(k.name)}</span>${icon('ChevronRight', 14)}</button>`
    : '';
}
export function tavernPanel(key) {
  const row = taprooms.get(key);
  if (!row) return '';
  const [drink, dPrice, food, fPrice, rumour, secret] = row;
  return `<section class="tavern-card">
 <div class="row spread">${heading('At the bar', 'Beer')}<small>${icon('Lock', 13)} DM only</small></div>
 ${[
   [drink, dPrice],
   [food, fPrice],
 ]
   .map(
     ([name, price]) =>
       `<label class="bar-item"><span>${h(name)}</span><small>${price} cp</small><input type="number" aria-label="${h(name)} quantity" min="0" max="999" value="0" data-cost="${price}"></label>`,
   )
   .join('')}
 <div class="row spread"><small>Party tab</small><output class="tab-total" aria-live="polite">0 cp</output></div>
 <p class="bar-rumour"><b>Overheard</b> ${h(rumour)}</p>
 <details><summary>What’s really happening</summary><p>${h(secret)}</p></details>
 </section>`;
}
export function bindMenu() {
  const menu = $('.tavern-card');
  if (!menu) return;
  menu.oninput = () => {
    const copper = Array.from(menu.querySelectorAll('input')).reduce(
      (n, el) => n + Math.min(999, Math.max(0, Math.floor(+el.value || 0))) * Number(el.dataset.cost),
      0,
    );
    $('.tab-total', menu).textContent =
      [Math.floor(copper / 100) + ' gp', (Math.floor(copper / 10) % 10) + ' sp', (copper % 10) + ' cp']
        .filter((v) => !v.startsWith('0 '))
        .join(' ') || '0 cp';
  };
}
export function realmActions({ campaign, ui, dialog, draw, commit, confirmAction, dismiss, go, camera }) {
  const all = () => kingdomsFor(campaign(), ui.mapId);
  const sites = () => mapSites(campaign(), ui.mapId);
  const survey = () => charted(groundRecord(campaign(), ui.mapId));
  const continent = k => {
    if (!survey() || !Object.hasOwn(regions,k.id)) return '';
    return regions[k.id][0]==='west' ? 'Western continent' : 'Eastern continent';
  };
  function frontierIndex(list,points) {
    return ['Western continent','Eastern continent','Other kingdoms'].map(title => {
      const group = list.filter(k => (continent(k)||'Other kingdoms')===title);
      if (!group.length) return '';
      return `<section class="realm-list">${heading(title,'Compass')}${group.map(k => {
        const capital = points.find(e => e.id===k.capital);
        const description = capital?.name || (k.sites.length ? k.sites.length+' locations' : '');
        return `<button type="button" class="site-row" data-do="kingdom" data-id="${h(k.id)}">${badge(k)}
          <span><b>${h(k.name)}</b>${description ? `<small>${h(description)}</small>` : ''}</span>${icon('ChevronRight',16)}</button>`;
      }).join('')}</section>`;
    }).join('') + btn('frontierEdit','Pencil','Edit borders and labels');
  }
  function index() {
    const list = all(),
      points = sites();
    dialog(
      'Kingdoms',
      `<div class="row spread"><small>${icon('Lock', 14)} DM only</small>${btn('kingdomNew', 'Plus', 'New kingdom', '', 'gold')}</div>
    ${
      survey() && list.length ? frontierIndex(list,points) : list.length
        ? `<div class="realm-list">${list
            .map((k) => {
              const capital = points.find((e) => e.id === k.capital);
              return `<button class="site-row" type="button" data-do="kingdom" data-id="${h(k.id)}">${badge(k)}<span><b>${h(k.name)}</b><small>${h(capital?.name || 'No capital')} · ${k.sites.length} ${k.sites.length === 1 ? 'site' : 'sites'}</small></span>${icon('ChevronRight', 16)}</button>`;
            })
            .join('')}</div>
    <small>${points.filter(held).length > 300 ? 'Large maps show royal seats only.' : 'Borders show the influence of the nearest mapped site. Assign locations to a kingdom to move its borders.'}</small>`
        : '<p>Create a kingdom, choose its crest and assign locations on this map. The capital will carry its banner.</p>'
    }
    ${ui.cam.political || !list.length ? '' : btn('realmLayer', 'Map', survey() ? 'Show territories' : 'Show borders')}`,
      null,
      '',
      drawer,
    );
  }
  function show(key) {
    const kingdoms = all(),
      k = kingdoms.find((k) => k.id === key);
    if (!k) return index();
    const members = sites()
      .filter((e) => k.sites.includes(e.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    const capital = members.find((e) => e.id === k.capital);
    const venues = members
      .flatMap((e) =>
        (siteFor(e)?.maps || [])
          .filter((m) => m && (taprooms.has(m.key) || m.type==='Royal courts'))
          .map((m) => ({ e, m })),
      )
      .sort((a, b) => b.m.type.localeCompare(a.m.type));
    const savedVenues = (campaign().interiors || []).filter(
      (p) => p.venueTemplate && members.some((e) => e.id === p.locationId),
    );
    const ties = kingdoms.filter((r) => r.id !== k.id);
    const land = continent(k);
    dialog(
      k.name,
      `
      <div class="row spread">${btn('kingdomIndex', 'ChevronLeft', 'Kingdoms', '', 'subtle')}${btn('kingdomEdit', 'Pencil', 'Edit', key)}</div>
      <section class="realm-banner" style="--house:${livery(k)[1]}">
       ${crest(k)}
       <div><small>${h(k.court || (land && !k.ruler ? 'Kingdom' : 'Royal court'))}</small><strong>${h(k.ruler || land || 'Vacant throne')}</strong>${k.motto ? `<em>“${h(k.motto)}”</em>` : ''}</div>
      </section>
      ${k.summary ? `<p class="prose">${h(k.summary)}</p>` : ''}
      ${k.trade ? `<div class="realm-trade">${icon('Scale', 16)} <span>${h(k.trade)}</span></div>` : ''}
      ${land && !capital && !venues.length && !savedVenues.length ? '' : `<section class="realm-list">
       ${heading('Capital and venues', 'Crown')}
       ${capital ? siteRow(capital, null, capital.name, 'Capital', 'Castle') : '<small>No capital assigned</small>'}
       ${venues.map(({ e, m }) => siteRow(e, m, savedMap(campaign(), e, m.key)?.name || m.name, e.name + ' · ' + (m.type === 'Inns' ? 'Inn' : m.type === 'Bars' ? 'Bar' : 'Royal court'), taprooms.has(m.key) ? 'Beer' : 'Crown')).join('')}
       ${savedVenues.map((p) => btn('openInterior', taprooms.has(p.venueTemplate) ? 'Beer' : 'Crown', p.name, p.id, 'site-row')).join('')}
       ${
         capital
           ? `<div class="row wrap venue-add">${held(capital) ? btn('locate', 'LocateFixed', '', capital.id, 'subtle', 'Locate capital') : ''}
       ${btn('newVenue', 'Beer', 'Add bar', capital.id).replace('data-do=', 'data-section="Bars" data-do=')}
       ${btn('newVenue', 'Crown', 'Add court', capital.id).replace('data-do=', 'data-section="Royal courts" data-do=')}</div>`
           : ''
       }
      </section>`}
      ${k.notes ? `<section class="realm-secret">${heading('DM notes', 'Lock')}<p class="prose">${h(k.notes)}</p></section>` : ''}
      ${
        ties.length
          ? `<section class="realm-list">${heading('Diplomacy', 'Handshake')}
      ${ties.map((other) => `<button type="button" class="realm-relation" data-do="kingdom" data-id="${h(other.id)}">${badge(other)}<span>${h(other.name)}</span><small>${h(relation(k, other.id))}</small>${icon('ChevronRight', 14)}</button>`).join('')}</section>`
          : ''
      }
      ${members.length ? `<section class="realm-list">${heading('Locations · ' + members.length, 'MapPin')}${members.map((e) => siteRow(e, null, e.name, siteFor(e)?.maps[0]?.category || 'Location', 'MapPin')).join('')}</section>` : ''}
      ${btn('kingdomDelete', 'Trash2', 'Remove kingdom', key, 'danger subtle')}`,
      null,
      '',
      drawer,
    );
  }
  function edit(key) {
    const list = all();
    const current = list.find((k) => k.id === key);
    const k = current || {
      id: id(),
      name: '',
      ruler: '',
      colour: 'violet',
      device: 'tower',
      capital: '',
      sites: [],
      relations: [],
    };
    const others = list.filter((r) => r.id !== k.id);
    const claims = new Map(others.flatMap((o) => o.sites.map((s) => [s, o])));
    const points = sites().sort((a, b) => a.name.localeCompare(b.name));
    const assignable = points.filter((e) => claims.get(e.id)?.capital !== e.id);
    const deviceOptions = Object.entries(devices)
      .map(([v, n]) => opt(v, n, k.device))
      .join('');
    const colourOptions = Object.entries(liveries)
      .map(([v, [n]]) => opt(v, n, k.colour))
      .join('');
    dialog(
      current ? 'Edit kingdom' : 'New kingdom',
      `
      <div class="realm-fields"><div class="crest-sample">${crest(k)}</div>
      ${input('name', 'Kingdom name', k.name, 'autofocus required maxlength="120"')}
      ${select('device', 'Emblem', deviceOptions)}${select('colour', 'Colours', colourOptions)}</div>
      ${select('capital', 'Capital', opt('', 'No capital', k.capital) + assignable.map((e) => opt(e.id, e.name + (claims.has(e.id) ? ' · ' + claims.get(e.id).name : ''), k.capital)).join(''))}
      ${input('ruler', 'Ruler', k.ruler, 'maxlength="180"')}${input('court', 'Court or government', k.court, 'maxlength="180"')}${input('motto', 'Motto', k.motto, 'maxlength="250"')}
      ${input('trade', 'Trade and resources', k.trade, 'maxlength="500"')}
      ${area('summary', continent(k) ? 'Land and customs' : 'Customs and laws', k.summary)}${area('notes', 'Private DM notes', k.notes)}
      <details class="realm-edit-group" open><summary>Territory</summary>
      <small>Claiming a site transfers it from its previous kingdom. Other capitals stay with their rulers.</small>
      ${assignable.length ? `<input type="search" class="claim-search" aria-label="Filter locations" placeholder="Find a location…"><div class="claim-options">${assignable.map((e, i) => check('claim' + i, e.name + (claims.has(e.id) ? ' · ' + claims.get(e.id).name : ''), k.sites.includes(e.id))).join('')}</div>` : '<p>Place locations on the atlas to claim them.</p>'}</details>
      ${others.length ? `<details class="realm-edit-group" open><summary>Diplomacy</summary><small>Changes apply to both kingdoms.</small>${others.map((other, i) => select('tie' + i, other.name, diplomacy.map((v) => opt(v, v, relation(k, other.id))).join(''))).join('')}</details>` : ''}`,
      async (v) => {
        const sites = assignable.filter((_, i) => v['claim' + i]).map((e) => e.id);
        const relations = others
          .map((o, i) => ({ id: o.id, status: v['tie' + i] }))
          .filter((r) => r.status !== 'Neutral');
        const { name, ruler, colour, device, court, trade, summary, motto, notes, capital } = v;
        const edited = {
          id: k.id,
          name,
          ruler,
          colour,
          device,
          court,
          trade,
          summary,
          motto,
          notes,
          capital,
          sites,
          relations,
        };
        await commit(
          (c) => saveKingdom(c, ui.mapId, edited),
          'Kingdom saved',
          () => {
            draw();
            show(k.id);
          },
        );
      },
      current ? 'Save kingdom' : 'Create kingdom',
      { cls: 'realm-editor' },
    );
    const form = $('.realm-editor form');
    const repaint = () => {
      $('.crest-sample', form).innerHTML = crest({
        device: form.elements.device.value,
        colour: form.elements.colour.value,
      });
    };
    form.elements.colour.onchange = form.elements.device.onchange = repaint;
    const search = $('.claim-search', form);
    if (search)
      search.oninput = () => {
        for (const el of form.querySelectorAll('.claim-options label'))
          el.hidden = !el.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
      };
    function seat() {
      assignable.forEach((e, i) => {
        const box = form.elements['claim' + i];
        box.disabled = e.id === form.elements.capital.value;
        if (box.disabled) box.checked = true;
      });
    }
    form.elements.capital.onchange = seat;
    seat();
  }
  return {
    frontierView: key => {
      if (ui.player || !survey()) return;
      ui.cam.political = key==='political';
      ui.cam.frontierTerrain = key==='terrain';
      draw();
    },
    frontierEdit: async () => {
      if (ui.player || !survey()) return;
      const { editFrontier } = await import('./frontier-editor.mjs');
      if (!ui.player && survey()) editFrontier({ campaign, mapId:ui.mapId, dialog, commit });
    },
    realmLayer: () => {
      if (ui.player) return;
      dismiss();
      ui.cam.political = !ui.cam.political;
      if (survey()) ui.cam.frontierTerrain = false;
      if (ui.cam.political)
        Object.assign(ui.cam, { travel: null, journey: null, zoom: 1, fit: true, cx: 0.5, cy: 0.5 });
      if (ui.page === 'atlas') draw();
      else go('atlas');
      if (ui.cam.political && !all().length) index();
    },
    kingdomIndex: () => {
      if (!ui.player) index();
    },
    kingdom: (key, b) => {
      if (ui.player) return;
      if (b.dataset.map && b.dataset.map !== ui.mapId) {
        ui.mapId = b.dataset.map;
        ui.cam = camera();
        go('atlas');
      }
      show(key);
    },
    kingdomNew: () => {
      if (!ui.player) edit('');
    },
    kingdomEdit: (key) => {
      if (!ui.player) edit(key);
    },
    kingdomDelete: (key) => {
      const realm = all().find((k) => k.id === key);
      if (!realm || ui.player) return;
      confirmAction(
        'Remove ' + realm.name + '?',
        'Its locations and saved maps will stay in the campaign. Political ties and kingdom notes will be removed.',
        () =>
          commit(
            (c) => saveKingdom(c, ui.mapId, realm, true),
            'Kingdom removed',
            () => {
              draw();
              index();
            },
          ),
        'Remove',
      );
    },
  };
}
