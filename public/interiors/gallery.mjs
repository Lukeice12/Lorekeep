import { $, h, icon, input, select, opt, check } from '../shared.mjs';
import { hospitality } from './decor-themes.mjs';
import { encounters } from './encounters.mjs';
import { isAddress } from './large-towns.mjs';
import { templates, makePlan, mapSize, hit, linkedFloors, addressCount } from './model.mjs';
import { render, cameraFit, beginScene, endScene } from './render.mjs';

const tags = {
  elderford: 'woods river bridge forest',
  frostmere: 'snow winter ice',
  'snow-pass': 'snow winter ice',
  'ice-palace': 'snow winter castle',
  'pines-camp': 'forest woods camping',
  'date-spring': 'desert sand',
  'scarlet-rift': 'desert canyon',
  reedfen: 'bog marsh swamp',
  'moon-henge': 'forest magic woods',
  magma: 'volcano lava',
  'spore-hollow': 'cave underground',
  'crystal-mine': 'cave underground',
  'fog-bell': 'sea ocean',
  'barrow-field': 'cemetery graveyard',
  'sunspoke-sanctuary': 'church chapel cathedral',
  inn: 'pub hotel bar',
  'blue-poppy-apothecary': 'potions alchemy',
  'soot-and-spoke-smithy': 'blacksmith forge',
  keep: 'castle throne',
};
const settings = ['All', 'Wilderness', 'Towns', 'Cities', 'Districts', 'Interiors', 'Encounters', 'Coasts', 'Dungeons'];
const encounterByKey = new Map(encounters.map((m) => [m.key, m]));
const habitats = [...new Set(encounters.map((m) => m.setting))];
const specialties = {
  Shops: ['Warehouse', 'Shops', 'shop store merchant shopping boutique market'],
  Smithies: ['Hammer', 'Blacksmiths', 'blacksmith blacksmiths smith smithy smithies forge ironworks'],
  Guildhouses: [
    'Shield',
    'Guildhouses',
    'guild hall guilds guildhouse guildhouses guild houses guildhall headquarters',
  ],
  Houses: ['House', 'Houses', 'house houses home homes residential residence dwelling'],
  Towers: [
    'WandSparkles',
    'Wizard towers',
    'wizard towers tower mage magic arcane wizard’s wizardry sorcerer',
  ],
  Inns: ['Flame', 'Inns', 'inn inns tavern pub lodging hotel alehouse'],
  Bars: ['Beer', 'Bars', 'bar bars tavern taverns pub pubs public house alehouse taproom ale beer drinks'],
  'Royal courts': [
    'Crown',
    'Royal courts',
    'royal court courts palace palaces castle castles keep throne throne room kingdom kingdoms king queen royal seat audience hall',
  ],
  Civic: ['Building2','Civic','public services civic'],
  Estates: ['Crown','Estates','estate mansion palace'],
  Underworld: ['KeyRound','Underworld','gambling underworld guild'],
  Sacred: ['BookOpen','Sacred','sacred temple pilgrimage sanctuary'],
  'Arcane schools':['WandSparkles','Academies','school wizard college arcane academy'],
};
const classicType = {
  inn: 'Inns',
  market: 'Shops',
  'blue-poppy-apothecary': 'Shops',
  'tide-and-quill': 'Shops',
  'spindle-and-hem': 'Shops',
  'soot-and-spoke-smithy': 'Smithies',
};
const classicDungeon = {
  dungeon: 'Crypts',
  'barrow-field': 'Crypts',
  magma: 'Temples',
  'spore-hollow': 'Caverns',
  'crystal-mine': 'Caverns',
  'tide-vault': 'Waterworks',
  'ice-palace': 'Strongholds',
};
const featured = [
  'inn',
  'palace-of-bells',
  'winter-hare',
  'willowcross',
  'nine-wakes',
  'briarbell-cottage',
  'asterglass',
  'fairy-supper',
  'moonblind-arcana',
  'wayfarers-hall',
  'blue-fire',
  'seven-palms',
  'thimblewick-candle-kiosk',
  'coalheart',
  'crownmere',
  'kestrel-quay',
  'stillwinter',
  'citrine-gates',
  'elderford',
  'saltglass-wharf',
  'frostmere',
  'sunspoke-sanctuary',
  'date-spring',
  'cormorant',
  'depths-brineglass',
  'rook-prison',
  'brass-menagerie',
  'temple-of-rain',
  'undertow-court',
  'magma',
  'larkspan-locks',
  'reedfen',
  'mothlight-theatre',
  'moon-henge',
];
const cards = templates.map(
  ([
    key,
    name,
    description,
    count,
    category = 'Interiors',
    type = classicType[key],
    keywords,
    buildings,
    theme,
  ]) => {
    const [w, h] = mapSize(key);
    const longer = Math.max(w, h);
    const size = longer <= 20 ? 'Small' : longer <= 30 ? 'Medium' : 'Large';
    return {
      key,
      name,
      description,
      count,
      category:key.startsWith('realm-quarter-')?'Districts':category,
      type,
      keywords,
      buildings: buildings || addressCount(key),
      theme: theme || classicDungeon[key],
      hasGuide: Boolean(theme),
      size,
      w,
      h,
      encounter: encounterByKey.get(key),
    };
  },
);
const rank = ({ key }) => (featured.includes(key) ? featured.indexOf(key) : 99);
const library = cards.filter((m) => m.key !== 'blank').sort((a, b) => rank(a) - rank(b));
const size = (k, l, v) => input(k, l, v, 'type="number" required min="10" max="512"');
const mapByKey = (key) => cards.find((m) => m.key === key);

// Atlas site previews and the gallery can also open outside the builder.
// Share one lease across all canvases in the same dialog, including redraws.
const previewForms = new WeakSet();
function trackPreviews(canvas) {
  const form = canvas.closest('form'),
    dialog = form?.closest('dialog');
  if (!dialog || previewForms.has(form)) return;
  previewForms.add(form);
  beginScene();
  const observer = new MutationObserver(() => {
    if (form.isConnected && dialog.open) return;
    observer.disconnect();
    previewForms.delete(form);
    endScene();
  });
  observer.observe(dialog, { childList: true, attributes: true, attributeFilter: ['open'] });
}
export function preview(canvas, { plan, entries }, index = 0, grid = false, night = false) {
  trackPreviews(canvas);
  const level = plan.floors[index],
    people = new Map(entries.map((e) => [e.id, e]));
  const scene = { plan, level, people, thumbnail:canvas.hasAttribute('data-painted'), w: canvas.width / 2, h: canvas.height / 2, ratio: 2 };
  const cam = cameraFit(plan, level, { w: scene.w + 25, h: scene.h + 29 }, false, true);
  if (!level.objects.length) cam.px = 20;
  const marker = Symbol();
  canvas.preview = marker;
  let frame = 0;
  function paint() {
    if (frame || !canvas.isConnected || canvas.preview !== marker) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (canvas.isConnected && canvas.preview === marker)
        render(
          canvas.getContext('2d', { alpha: false, willReadFrequently: true }),
          scene,
          { cam, grid, night },
          paint,
        );
    });
  }
  paint();
  return cam;
}

export function chooseInterior(host, plan, roof, save) {
  const options = library.filter(
    (m) => m.category === 'Interiors' && m.w <= plan.width && m.h <= plan.height,
  );
  if (!options.length) return host.notify('Expand this map in Map settings to fit a building.');
  const initial = options.find((m) => m.type === 'Houses') || options[0];
  const groups = new Map();
  for (const m of options) {
    const type = specialties[m.type]?.[1] || 'Other interiors';
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push(m);
  }
  host.dialog(
    'Add a furnished interior',
    select(
      'interior',
      'Layout',
      Array.from(
        groups,
        ([type, group]) =>
          `<optgroup label="${h(type)}">${group
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((m) => opt(m.key, m.name, initial.key))
            .join('')}</optgroup>`,
      ).join(''),
    ) +
      `<div class="map-preview"><canvas width="840" height="476" aria-label="Building preview"></canvas></div><small id="house-size"></small>` +
      input('name', 'Building name', roof.name || initial.name, 'required maxlength="200"') +
      check('staff', 'Include editable example NPCs', true) +
      '<small>All floors and stairs will be added to this map. The entrance leads back to the street.</small>',
    (v) => save(v.interior, v.name, !!v.staff),
    'Attach interior',
    { cls: 'attach-interior' },
  );
  const dialog = $('dialog.attach-interior'),
    picker = $('[name=interior]', dialog),
    name = $('[name=name]', dialog),
    staff = $('[name=staff]', dialog);
  let last = initial.name;
  function show() {
    const m = mapByKey(picker.value);
    if (!name.value || name.value === last) name.value = m.name;
    last = m.name;
    preview($('canvas', dialog), makePlan(m.key, '', m.w, m.h, '', staff.checked), 0, false, host.campaign().night);
    $('#house-size', dialog).textContent =
      m.w +
      ' × ' +
      m.h +
      ' squares · ' +
      m.count +
      (m.count === 1 ? ' floor' : ' floors') +
      ' · ' +
      m.description;
  }
  picker.onchange = staff.onchange = show;
  show();
}

export function mapGallery(host, locationOptions, initial = 'inn', detail = false) {
  let specialty = Object.hasOwn(specialties, host.section) ? host.section : '';
  let kind = specialty ? 'Interiors' : host.section || 'All';
  if (specialty || ['Encounters', 'Towns', 'Cities', 'Districts', 'Dungeons'].includes(kind))
    initial = library.find((m) => (specialty ? m.type === specialty : m.category === kind)).key;
  const label = mapByKey(initial);
  const title = 'Map library';
  host.dialog(
    title,
    `<div class="map-picker">
  <section class="map-shelf">
    <div class="map-find"><label class="shelf-search">${icon('Search', 16)}<input type="search" aria-label="Search maps" placeholder="Search ${library.length} maps…" id="map-find"></label>
    <select id="map-size" aria-label="Filter by layout size" title="Size by longest side, in squares">
      <option value="">All sizes</option><option value="Small">Small · ≤20</option><option value="Medium">Medium · 21–30</option><option value="Large">Large · 31+</option>
    </select>
    <button type="button" class="blank-choice" data-layout="blank">${icon('Plus', 16)}<span>Blank canvas</span></button></div>
    <div class="map-filters">${settings.map((name, i) => `<button type="button" data-kind="${name}" aria-pressed="${!i}">${name}</button>`).join('')}<small id="result-count" aria-live="polite"></small></div>
    <div class="map-types">${Object.entries(specialties)
      .map(
        ([k, [glyph, label]]) =>
          `<button type="button" data-specialty="${k}" aria-pressed="false">${icon(glyph, 15)}${label}</button>`,
      )
      .join('')}</div>
    <div class="town-filter" hidden>
      <button type="button" id="all-towns">All towns</button>
      <button type="button" id="town-interiors">${icon('Building2', 15)}With linked interiors</button>
    </div>
    <div class="dungeon-tools" hidden>
      <select id="dungeon-theme" aria-label="Dungeon theme"><option value="">All themes</option>${[
        ...new Set(library.map((m) => m.theme).filter(Boolean)),
      ]
        .sort()
        .map((t) => opt(t, t, ''))
        .join('')}</select>
      <select id="dungeon-depth" aria-label="Minimum dungeon floors"><option value="">All depths</option>${[2, 3, 4, 5, 8].map((n) => opt(String(n), n + '+ floors', '')).join('')}</select>
    </div>
    <div class="encounter-tools" hidden>
      <select id="encounter-setting" aria-label="Encounter setting"><option value="">All settings</option>${habitats.map((s) => opt(s, s, '')).join('')}</select>
      <button type="button" class="gold" id="roll-encounter">${icon('Dices', 17)}Roll encounter</button>
    </div>
    <div class="map-results" aria-label="Premade maps"></div>
  </section>
  <section class="map-choice stack">
    <button type="button" class="map-back">${icon('ChevronLeft', 15)}All maps</button>
    <div class="map-switch">${select('template', 'Starting layout', cards.map((m) => opt(m.key, m.name, initial)).join(''))}</div>
    <div class="map-preview"><canvas width="840" height="476" aria-label="Layout preview"></canvas>
    <div class="map-floors"><span>${icon('Layers3', 14)} Preview</span><select id="preview-floor" aria-label="Preview floor"></select></div></div>
    <div class="town-preview" hidden>
      <span></span><button type="button" id="town-preview-back">${icon('ArrowLeft', 14)}Town streets</button>
    </div>
    <div class="map-notes"><div class="map-about"></div><small></small></div>
    <div class="dungeon-preview" hidden></div>
    <div class="encounter-hook" hidden><div><strong>${icon('BookKey', 15)} DM prompt</strong>
    <button type="button" id="reroll-encounter">${icon('Dices', 15)}Roll again</button></div><p></p></div>
    ${check('staff', 'Include editable example NPCs', true)}
    ${host.placeFloor ? `<div class="place-interior"><button id="place-layout" type="button">${icon('HousePlus', 17)}Place on current map</button><small></small></div>` : ''}
    ${input('name', 'Map name', label.name, 'required maxlength="300"')}
    ${select('locationId', 'World location', locationOptions)}
    <div class="split">${size('width', 'Width in squares', 80)}${size('height', 'Height in squares', 60)}</div>
    <div class="map-min"><small>5 ft per square</small><button type="button" id="fit-layout"></button></div>
  </section></div>`,
    async (v) => {
      const [w, h] = mapSize(v.template);
      if (+v.width < w || +v.height < h)
        throw Error('Choose at least ' + w + ' × ' + h + ' squares for this map.');
      const { plan, entries } = makePlan(v.template, v.name, +v.width, +v.height, v.locationId, !!v.staff);
      if (Object.hasOwn(hospitality,v.template)||['Bars', 'Royal courts'].includes(mapByKey(v.template)?.type)) plan.venueTemplate = v.template;
      await host.commit(
        (c) => {
          (c.interiors ??= []).push(plan);
          c.entries.push(...entries);
        },
        'Map created',
        () => host.open(plan.id),
      );
    },
    'Create map',
    { cls: 'map-library' },
  );
  const dialog = $('dialog.map-library'),
    get = (s) => $(s, dialog),
    field = (k) => get('[name=' + k + ']');
  const results = get('.map-results'),
    search = get('#map-find'),
    footprint = get('#map-size'),
    choice = get('.map-choice');
  const chooser = field('template'),
    staff = field('staff'),
    floor = get('#preview-floor');
  const theme = get('#dungeon-theme'),
    depth = get('#dungeon-depth');
  const habitat = get('#encounter-setting'),
    roll = get('#roll-encounter'),
    reroll = get('#reroll-encounter');
  let linkedOnly = kind === 'Towns';
  let pool = [],
    remaining = [];
  let last = label.name,
    layout,
    scheduled = false;
  // Drop the bitmap and invalidate any pending image-load callback. CSS keeps
  // the empty slot the same size, so the scroll position cannot jump.
  function releaseCard(canvas) {
    canvas.preview = null;
    delete canvas.dataset.painted;
    canvas.width = 0;
    canvas.height = 0;
  }
  function releaseCards() {
    for (const canvas of results.querySelectorAll('canvas[data-painted]')) releaseCard(canvas);
  }
  function paintVisible() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (!results.isConnected || !results.clientHeight) return releaseCards();
      const rect = results.getBoundingClientRect();
      const visible = [];
      for (const canvas of results.querySelectorAll('canvas[data-key]')) {
        const box = canvas.getBoundingClientRect();
        if (canvas.dataset.painted) {
          if (box.top > rect.bottom + 330 || box.bottom < rect.top - 330) releaseCard(canvas);
        } else if (box.top <= rect.bottom + 110 && box.bottom >= rect.top - 110) visible.push(canvas);
      }
      for (const canvas of visible) {
        canvas.width = 448;
        canvas.height = 288;
        canvas.dataset.painted = 'yes';
        preview(canvas, makePlan(canvas.dataset.key, '', 80, 60, '', false, true));
      }
    });
  }
  function mark() {
    for (const node of dialog.querySelectorAll('[data-layout]'))
      node.setAttribute('aria-pressed', String(node.dataset.layout === chooser.value));
  }
  function setEmpty(empty) {
    choice.inert = empty;
    get('button[type=submit]').disabled = empty;
  }
  function filter() {
    const terms = search.value
      .toLowerCase()
      .replace(/['’]s\b/g, 's')
      .replaceAll('harbor', 'harbour')
      .replaceAll('theater', 'theatre')
      .trim()
      .split(/\s+/);
    const rolling = kind === 'Encounters',
      delving = kind === 'Dungeons';
    get('.dungeon-tools').hidden = !delving;
    get('.town-filter').hidden = kind !== 'Towns';
    get('#all-towns').setAttribute('aria-pressed', String(!linkedOnly));
    get('#town-interiors').setAttribute('aria-pressed', String(linkedOnly));
    get('.map-types').hidden = !['All', 'Interiors'].includes(kind);
    get('.encounter-tools').hidden = !rolling;
    const matches = library.filter((m) => {
      const text = [
        m.name,
        m.type,
        specialties[m.type]?.[2],
        m.keywords,
        m.theme,
        m.size,
        m.count > 1 ? 'multi storey multistorey upstairs floors' : 'one floor single',
        m.category,
        m.key,
        m.description,
        tags[m.key],
        m.category === 'Wilderness'
          ? 'outdoor outside nature'
          : m.category === 'Towns'
            ? 'outdoor city village street outside'
            : m.category === 'Coasts'
              ? 'outdoor outside ocean sea'
              : '',
      ]
        .join(' ')
        .toLowerCase();
      return (
        (kind === 'All' || m.category === kind) &&
        (kind !== 'Towns' || !linkedOnly || m.buildings) &&
        (!specialty || m.type === specialty) &&
        (!delving || ((!theme.value || theme.value === m.theme) && m.count >= +depth.value)) &&
        (!rolling || !habitat.value || m.encounter?.setting === habitat.value) &&
        (!footprint.value || m.size === footprint.value) &&
        terms.every((t) => text.replace(/['’]s\b/g, 's').includes(t))
      );
    });
    pool = rolling ? matches : [];
    remaining = [];
    roll.disabled = !pool.length;
    roll.title =
      pool.length > 1
        ? `Pick a map here, or roll 1d${pool.length} in Discord and choose the matching card.`
        : '';
    setEmpty((rolling || delving || kind === 'Towns' || kind === 'Cities' || kind==='Districts') && !matches.length);
    reroll.hidden = pool.length < 2;
    get('#result-count').textContent = matches.length + (matches.length === 1 ? ' map' : ' maps');
    for (const node of dialog.querySelectorAll('[data-kind]'))
      node.setAttribute('aria-pressed', String(node.dataset.kind === kind));
    for (const node of dialog.querySelectorAll('[data-specialty]'))
      node.setAttribute('aria-pressed', String(node.dataset.specialty === specialty));
    releaseCards();
    results.innerHTML =
      matches
        .map(
          (
            m,
            index,
          ) => `<button type="button" data-layout="${m.key}" class="map-card" title="${h(m.description)}">
      <canvas data-key="${m.key}" width="0" height="0"></canvas><div><b>${h(m.name)}</b><small><span>${m.encounter?.setting || m.type || m.theme || m.category}</span> <span>${m.w} × ${m.h}</span></small></div>
      ${m.count > 1 ? `<span class="floor-count">${icon('Layers3', 12)} ${m.buildings ? m.buildings + ' buildings' : m.count + ' floors'}</span>` : ''}
      ${pool.length > 1 ? `<span class="floor-count encounter-number">d${pool.length} · ${index + 1}</span>` : ''}
      <i>${icon('Check', 14)}</i></button>`,
        )
        .join('') || '<p class="map-miss">No maps found. Try another setting or search.</p>';
    results.scrollTop = 0;
    if (layout && matches.length && !matches.some((m) => m.key === chooser.value))
      choose(matches[0].key, false);
    mark();
    paintVisible();
  }
  function draw() {
    const canvas = get('.map-preview canvas');
    const cam = preview(canvas, layout, +floor.value, true, host.campaign().night);
    canvas.onclick = null;
    canvas.classList.remove('street-preview');
    const f = layout.plan.floors;
    const floorCast = f[+floor.value].objects.filter((o) => o.kind === 'token').length;
    const m = mapByKey(chooser.value);
    get('.town-preview').hidden = !m.buildings;
    if (m.buildings) {
      const outside = +floor.value === 0;
      get('.town-preview span').textContent = outside
        ? 'Choose a roof to look inside.'
        : f[+floor.value].name;
      get('#town-preview-back').hidden = outside;
      get('#town-preview-back').onclick = () => {
        floor.value = '0';
        draw();
      };
      if (outside) {
        const addresses = f[0].objects.filter(isAddress);
        canvas.classList.add('street-preview');
        canvas.onclick = (e) => {
          const rect = canvas.getBoundingClientRect();
          const building = hit(addresses, {
            x: cam.cx + (((e.clientX - rect.left) / rect.width - 0.5) * canvas.width) / (2 * cam.px),
            y: cam.cy + (((e.clientY - rect.top) / rect.height - 0.5) * canvas.height) / (2 * cam.px),
          });
          const index = building && f.findIndex((l) => l.id === building.toFloor);
          if (index > 0) {
            floor.value = String(index);
            draw();
          }
        };
      }
    }
    const guide = get('.dungeon-preview');
    guide.hidden = !m.hasGuide;
    guide.replaceChildren();
    if (m.hasGuide) {
      const current = f[+floor.value];
      const exits = linkedFloors(layout.plan, current);
      guide.innerHTML = `<strong>${icon('BookKey', 15)} DM notes · ${h(current.name)}</strong>
        <p>${h(current.objects[0].note)}</p>
        <div class="floor-links"><small>Passages</small>${exits
          .map(
            (destination) =>
              `<button type="button" data-preview-level="${f.indexOf(destination)}">${icon('Layers3', 13)}${h(destination.name)}</button>`,
          )
          .join('')}</div>`;
      for (const passage of guide.querySelectorAll('[data-preview-level]')) {
        passage.onclick = () => {
          floor.value = passage.dataset.previewLevel;
          draw();
        };
      }
    }
    get('.encounter-hook').hidden = !m.encounter;
    get('.encounter-hook p').textContent = m.encounter?.hook || '';
    const insert = get('.place-interior');
    if (insert) {
      insert.hidden = m.category !== 'Interiors';
      const fits = host.fitsLayout(m.w, m.h);
      get('#place-layout').disabled = !fits;
      get('.place-interior small').textContent = !fits
        ? 'Expand this map to fit a ' + m.w + ' × ' + m.h + ' layout.'
        : m.count > 1
          ? 'Places this floor only. Create a map to keep all floors linked.'
          : 'Click the map to position the building. Esc cancels.';
    }
    get('.map-notes small').textContent =
      chooser.value === 'blank'
        ? 'Draw rooms, floors and terrain from scratch.'
        : m.buildings
          ? m.buildings +
            ' buildings · ' +
            (f.length - 1) +
            ' interior floors · ' +
            layout.entries.length +
            ' NPCs'
          : f.length +
            ' floor' +
            (f.length === 1 ? '' : 's') +
            ' · ' +
            floorCast +
            (floorCast === 1 ? ' NPC' : ' NPCs') +
            ' · ' +
            f[+floor.value].objects.length +
            ' pieces on this floor';
  }
  let customSize = false;
  field('width').oninput = field('height').oninput = () => {
    customSize = true;
  };
  function choose(key, open = true) {
    setEmpty(false);
    chooser.value = key;
    const m = mapByKey(key),
      blank = key === 'blank';
    if (!field('name').value || field('name').value === last) field('name').value = blank ? '' : m.name;
    last = blank ? '' : m.name;
    staff.disabled = blank;
    const [w, h] = mapSize(key);
    const fit = get('#fit-layout');
    fit.textContent = 'Fit layout · ' + w + ' × ' + h;
    fit.hidden = blank;
    // Default to the playing area for encounters and delves. Keep explicitly chosen dimensions.
    if (!customSize) {
      field('width').value = m.encounter || m.hasGuide ? w : 80;
      field('height').value = m.encounter || m.hasGuide ? h : 60;
    }
    fit.onclick = () => {
      customSize = true;
      field('width').value = w;
      field('height').value = h;
    };
    for (const [k, min] of [
      ['width', w],
      ['height', h],
    ]) {
      const size = field(k);
      size.min = min;
      if (+size.value < min) size.value = min;
    }
    get('.map-about').textContent = blank ? '' : m.description;
    layout = makePlan(key, '', 80, 60, '', staff.checked);
    floor.innerHTML = layout.plan.floors.map((l, i) => opt(String(i), l.name, '0')).join('');
    floor.parentElement.hidden = layout.plan.floors.length === 1;
    mark();
    draw();
    choice.scrollTop = 0;
    dialog.classList.toggle('map-detail', open);
    if (open && matchMedia('(max-width:780px)').matches) get('.map-back').focus({ preventScroll: true });
  }
  function rollEncounter() {
    if (!pool.length) return;
    if (!remaining.length) remaining = pool.slice();
    // Skip the current preview when another unrolled map is available.
    const options = remaining.length > 1 ? remaining.filter((m) => m.key !== chooser.value) : remaining;
    const pick = options[Math.floor(Math.random() * options.length)];
    remaining.splice(remaining.indexOf(pick), 1);
    choose(pick.key);
    const card = get('.map-card[aria-pressed=true]');
    if (results.clientHeight) {
      const row = card.getBoundingClientRect(),
        shelf = results.getBoundingClientRect();
      if (row.top < shelf.top || row.bottom > shelf.bottom) results.scrollTop += row.top - shelf.top;
    }
  }
  roll.onclick = reroll.onclick = rollEncounter;
  theme.onchange = depth.onchange = habitat.onchange = filter;
  results.onscroll = paintVisible;
  const observer = new ResizeObserver(paintVisible);
  observer.observe(results);
  const done = new MutationObserver(() => {
    if (!results.isConnected || !dialog.open) {
      releaseCards();
      observer.disconnect();
      done.disconnect();
    }
  });
  done.observe(dialog, { childList: true, attributes: true, attributeFilter: ['open'] });
  get('.map-shelf').onclick = (e) => {
    const card = e.target.closest('[data-layout]'),
      tab = e.target.closest('[data-kind]'),
      category = e.target.closest('[data-specialty]');
    if (card) choose(card.dataset.layout);
    if (tab || category) {
      kind = category ? 'Interiors' : tab.dataset.kind;
      specialty = category && category.dataset.specialty !== specialty ? category.dataset.specialty : '';
      filter();
    }
  };
  get('.map-back').onclick = () => {
    dialog.classList.remove('map-detail');
    paintVisible();
  };
  if (matchMedia('(max-width:435px)').matches) search.placeholder = 'Search maps…';
  get('#all-towns').onclick = () => {
    linkedOnly = false;
    filter();
  };
  get('#town-interiors').onclick = () => {
    linkedOnly = true;
    filter();
  };
  footprint.onchange = filter;
  if (host.placeFloor)
    get('#place-layout').onclick = () => host.placeFloor(chooser.value, +floor.value, staff.checked);
  search.oninput = filter;
  search.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      results.querySelector('button')?.click();
    }
  };
  chooser.onchange = () => choose(chooser.value);
  floor.onchange = draw;
  staff.onchange = () => {
    layout = makePlan(chooser.value, '', 80, 60, '', staff.checked);
    draw();
  };
  filter();
  choose(initial, detail);
}
