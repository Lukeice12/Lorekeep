import { $, h, icon, id, opt, input, check, select } from './shared.mjs';
import { generatePlan, copyBlueprint, mapThemes } from './interiors/generate.mjs';
import { preview } from './interiors/gallery.mjs';
import { beginScene, endScene } from './interiors/render.mjs';
import { hit, linkedFloors } from './interiors/model.mjs';
import { isAddress } from './interiors/large-towns.mjs';
import { checkInteriors } from './interiors/schema.mjs';

const randomSeed = () => id().slice(0, 8);
const pick = (name, title, values, chosen) =>
  select(name, title, Object.entries(values).map(([k, label]) => opt(k, label, chosen)).join(''));
const action = (cmd, glyph, label, key = '', cls = '') =>
  `<button type="button" class="${cls}" data-generator="${cmd}" data-key="${h(key)}">${icon(glyph, 16)}${h(label)}</button>`;
const counter = (n, label) => `<span><b>${n}</b> ${h(label)}</span>`;
const numberOf = (n, title) => counter(n, title + (n === 1 ? '' : 's'));

export function mountCartographer(page, host) {
  const c = host.campaign(), state = host.ui.cartographer;
  const maps = c.interiors || [], sites = c.entries.filter((e) => e.type === 'location');
  if (!state.kind) Object.assign(state, {
    kind: 'town', size: 'medium', seed: randomSeed(), levels: '3', theme: 'river', density: 'balanced',
    staff: false, locationId: c.tracker?.locationId || '', name: '', grid: false, fog: true, night: c.night === true,
  });
  if (state.kind === 'blueprint' && !maps.length) state.kind = 'town';
  if (!maps.some((m) => m.id === state.source)) state.source = maps[0]?.id || '';
  if (!sites.some((e) => e.id === state.locationId)) state.locationId = '';
  let result, floorIndex = 0, timer, saving = false, generatedName = '';
  page.innerHTML = `<article class="wide gen-page">
    <div class="page-title"><h1>Map generator</h1>
      ${action('save', 'Save', 'Save & open in builder', '', 'gold')}</div>
    <div class="gen-layout">
      <section class="panel gen-options">
        <div class="gen-modes" aria-label="Map type">
          ${action('kind', 'House', 'Town', 'town')}${action('kind', 'Landmark', 'Dungeon', 'dungeon')}
          ${maps.length ? action('kind', 'Copy', 'Blueprint', 'blueprint') : ''}
        </div>
        <form class="gen-fields"></form>
      </section>
      <section class="gen-draft">
        <div class="gen-preview">
          <div class="row gen-levels">
            <select aria-label="Preview floor" data-gen-level></select>
            ${action('grid', 'Grid2X2', 'Grid')}${action('night', 'Moon', 'Night')}
          </div>
          <div class="gen-surface"><canvas width="1424" height="920" aria-label="Map preview"></canvas></div>
          <div class="gen-facts"></div>
        </div>
        <div class="gen-links"></div>
        <div class="gen-note"></div>
      </section>
    </div>
  </article>`;
  const root = $('.gen-page', page), form = $('.gen-fields', root);
  const canvas = $('canvas', root), chooseLevel = $('[data-gen-level]', root);
  const saveButton = $('[data-generator=save]', root);
  beginScene();
  const cleanup = new MutationObserver(() => {
    if (page.isConnected) return;
    cleanup.disconnect();
    clearTimeout(timer);
    endScene();
  });
  cleanup.observe(page.parentElement, { childList: true });

  const source = () => maps.find((m) => m.id === state.source);
  const common = () => input('name', 'Map name', state.name, 'maxlength="300"') +
    select('locationId', 'Link to location', opt('', 'No location', state.locationId) +
      sites.map((e) => opt(e.id, e.name, state.locationId)).join('')) +
    check('fog', 'Start with every floor covered in fog', state.fog) +
    '<small>With fog on, share the map and reveal areas in the builder when the party arrives.</small>';
  function controls() {
    const kind = state.kind;
    for (const b of root.querySelectorAll('[data-generator=kind]'))
      b.setAttribute('aria-pressed', b.dataset.key === kind);
    const blueprint = kind === 'blueprint';
    const fields = blueprint ?
      select('source', 'Saved map to copy', maps.map((m) => opt(m.id, m.name, state.source)).join('')) +
      '<small>Copies every floor, furnishing, passage and DM note. Leaves tokens and live exploration behind. Doors start closed.</small>' +
      (source()?.generation?.version === 1 ? action('settings', 'SlidersHorizontal', 'Reuse generator settings') : '') :
      `<div class="row gen-seed">${input('seed', 'Seed', state.seed, 'required maxlength="100" autocomplete="off"')}
        <button type="button" data-generator="random" title="New random seed" aria-label="New random seed">${icon('Dices')}</button></div>
      ${pick('theme', 'Setting', mapThemes[kind], state.theme)}
      <div class="split">
        ${pick('size', 'Map size', { small: 'Small', medium: 'Medium', large: 'Large' }, state.size)}
        ${pick('density', kind === 'town' ? 'Buildings' : 'Passages', { sparse: 'Sparse', balanced: 'Balanced', dense: 'Dense' }, state.density)}
      </div>
      ${kind === 'dungeon' ? pick('levels', 'Dungeon levels', { 1: '1 level', 2: '2 levels', 3: '3 levels', 4: '4 levels', 5: '5 levels' }, state.levels) : ''}
      ${check('staff', 'Include private NPCs in the codex', state.staff)}`;
    form.innerHTML = fields + common() +
      (blueprint?'':'<label class="field"><span>Private DM brief</span><textarea rows="4" name="brief" maxlength="5000" placeholder="Hooks, factions, puzzles or clues…">'+h(state.brief)+'</textarea></label>')+
      '<small class="gen-help">Preview freely. Saving adds a new editable map to this campaign.</small>' +
      '<div role="alert" class="form-error"></div>';
    refresh();
  }
  function refresh() {
    clearTimeout(timer);
    timer = null;
    const error = $('[role=alert]', form);
    try {
      const blank = state.kind === 'blueprint';
      result = blank ? copyBlueprint(source(), source().name.slice(0, 293) + ' · Copy', state.locationId)
        : generatePlan({ ...state, name: '', levels: Number(state.levels) });
      const { plan } = result;
      generatedName = plan.name;
      plan.name = state.name.trim() || generatedName;
      if (state.fog) {
        for (const floor of plan.floors)
          floor.exploration = { mode: 'manual', radius: 8, movement: 'dm', reveal: [], cover: [] };
      }
      form.elements.namedItem('name').placeholder = generatedName;
      chooseLevel.innerHTML = plan.floors.map((f, i) => opt(String(i), f.name, '0')).join('');
      error.textContent = '';
      saveButton.disabled = false;
      floorIndex = 0;
      paint();
    } catch (e) {
      result = null;
      error.textContent = e.message;
      saveButton.disabled = true;
    }
  }
  function paint() {
    if (!result) return;
    const { plan, entries } = result, level = plan.floors[floorIndex];
    const addresses = level.objects.filter(isAddress);
    const passages = level.objects.filter((o) => o.toFloor);
    const exits = linkedFloors(plan, level);
    const rooms = level.objects.filter((o) => o.kind === 'room');
    const info = level.objects[0]?.note;
    const count = plan.floors.reduce((n, f) => n + f.objects.filter((o) => o.kind === 'room').length, 0);
    const buildings = plan.floors[0].objects.filter(isAddress).length;
    chooseLevel.value = String(floorIndex);
    for (const key of ['night', 'grid'])
      $('[data-generator=' + key + ']', root).setAttribute('aria-pressed', state[key]);
    $('.gen-facts', root).innerHTML = `<h2>${h(plan.name)}</h2><div class="row wrap">
      ${counter(plan.width + ' × ' + plan.height, 'squares')}
      ${numberOf(plan.floors.length, 'floor')}${buildings ? numberOf(buildings, 'building') : numberOf(count, 'room')}
      ${entries.length ? numberOf(entries.length, 'private NPC') : ''}</div>`;
    $('.gen-links', root).innerHTML = exits.length || floorIndex ?
      `<small class="caps">${addresses.length ? 'Select a roof or destination' : 'Connected floors'}</small>
       <div class="row wrap">
         ${floorIndex && !exits.includes(plan.floors[0]) ? action('floor', 'ArrowLeft', 'First floor', '0') : ''}
         ${exits.map((f) => action('floor', addresses.length ? 'House' : 'Layers', f.name, plan.floors.indexOf(f))).join('')}
       </div>` : '';
    $('.gen-note', root).innerHTML =
      (info ? `<small class="caps">${icon('Lock', 13)} DM notes</small><p>${h(info)}</p>` : '') +
      (state.kind === 'dungeon' ? `<details><summary>Chamber notes · ${rooms.length}</summary>
        ${rooms.map((r) => `<p><b>${h(r.name)}</b> · ${h(r.note)}</p>`).join('')}</details>` : '');
    const cam = preview(canvas, result, floorIndex, state.grid, state.night);
    canvas.classList.toggle('gen-clickable', !!passages.length);
    canvas.onclick = (event) => {
      const rect = canvas.getBoundingClientRect();
      const prop = hit(passages, {
        x: cam.cx + (((event.clientX - rect.left) / rect.width - 0.5) * canvas.width) / (2 * cam.px),
        y: cam.cy + (((event.clientY - rect.top) / rect.height - 0.5) * canvas.height) / (2 * cam.px),
      });
      if (!prop) return;
      floorIndex = plan.floors.findIndex((f) => f.id === prop.toFloor);
      paint();
    };
  }
  chooseLevel.onchange = () => {
    floorIndex = +chooseLevel.value;
    paint();
  };
  form.oninput = (e) => {
    if (saving || !e.target.name) return;
    const key = e.target.name;
    state[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (key === 'brief') return;
    if (key === 'source') {
      state.name = '';
      controls();
    } else if (key === 'name' && result) {
      result.plan.name = state.name.trim() || generatedName;
      $('.gen-facts h2', root).textContent = result.plan.name;
    } else if (key === 'seed') {
      clearTimeout(timer);
      timer = setTimeout(refresh, 200);
    } else refresh();
  };
  async function save() {
    if (saving || !form.reportValidity()) return;
    // Flush a seed change even when the save click beats the debounce.
    if (timer) { clearTimeout(timer); timer = null; refresh(); }
    if (!result) return;
    saving = true;
    saveButton.disabled = true;
    const { plan, entries } = result;
    try {
      if (state.fromAI && !host.remote) {
        await host.checkpoint('Before AI map · ' + plan.name);
        if (!page.isConnected || host.campaign().id !== c.id) throw Error('Review this map in its original campaign.');
      }
      await host.commit((d) => {
        if (plan.locationId && !d.entries.some((e) => e.id === plan.locationId && e.type === 'location'))
          throw Error('This location changed. Choose a current location.');
        const saved=structuredClone(plan);
        if(state.kind!=='blueprint' && state.brief?.trim()) {
          const anchor=saved.floors[0].objects[0];
          anchor.note=[state.brief.trim(),anchor.note].filter(Boolean).join('\n\n');
        }
        d.entries.push(...entries);
        (d.interiors ??= []).push(saved);
        checkInteriors(d);
      }, 'Map saved', () => {
        delete state.fromAI;
        host.open(plan.id);
      });
    } finally {
      saving = false;
      saveButton.disabled = false;
    }
  }
  form.onsubmit = (e) => { e.preventDefault(); save().catch(host.report); };
  root.onclick = (event) => {
    const b = event.target.closest('[data-generator]');
    if (!b || saving) return;
    const { generator: cmd, key } = b.dataset;
    if (cmd === 'kind' && state.kind !== key) {
      delete state.fromAI;
      state.kind = key;
      state.name = '';
      state.brief = '';
      if (mapThemes[key]) state.theme = Object.keys(mapThemes[key])[0];
      controls();
    } else if (cmd === 'random') {
      state.seed = randomSeed();
      form.elements.seed.value = state.seed;
      refresh();
    } else if (cmd === 'settings') {
      const prior = source().generation;
      if (!Object.hasOwn(mapThemes, prior.kind) || !Object.hasOwn(mapThemes[prior.kind], prior.theme))
        return host.notify('The saved generator settings are unavailable.');
      delete state.fromAI;
      state.brief = '';
      Object.assign(state, { kind: prior.kind, seed: String(prior.seed), theme: prior.theme,
        size: prior.size, levels: String(prior.levels), density: prior.density, staff: prior.staff === true, name: '' });
      controls();
    } else if (cmd === 'floor') {
      floorIndex = +key;
      paint();
    } else if (cmd === 'grid' || cmd === 'night') {
      state[cmd] = !state[cmd];
      paint();
    } else if (cmd === 'save') save().catch(host.report);
  };
  controls();
}
