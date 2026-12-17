import { ancestries } from './ancestries.mjs';
import { h, input } from './shared.mjs';

// Art is stable by name, so sorting the catalogue never changes saved tokens.
const portraits = new Map();
for (const [start, names] of [
  [
    16,
    'Human|High Elf|Dwarf|Halfling|Gnome|Half-Orc|Tiefling|Dragonborn|Aasimar|Dryad|Fairy|Satyr|Tabaxi|Kenku|Turtlefolk|Lizardfolk||Owlin|Sea Elf|Air Genasi|Fire Genasi|Earth Genasi|Goliath|Drow|Warforged|Changeling|Goblin||Merfolk|Harengon',
  ],
  [
    196,
    'Half-Elf|Orc|Hobgoblin|Bugbear|Deep Gnome|Duergar|Kobold|Flintling|Geodekin|Minotaur|Centaur|Leonin|Aarakocra|Houndfolk|Quillback|Firbolg|Eladrin|Mossling|Myconid|Briarheart|Yuan-ti|Prismtail|Grung|Snailfolk|Astral Elf|Githyanki|Githzerai|Shadar-kai|Triton|Selkie|Pearlkin|Kelpborn|Lanternfin|Reborn|Dhampir|Hexblood',
  ],
])
  names.split('|').forEach((name, i) => {
    if (name) portraits.set(name, start + i);
  });
for (const [name, n] of Object.entries({
  Elf: 17,
  'Wood Elf': 50,
  Reedrunner: 218,
  Moltscale: 31,
  Dunefin: 44,
  'Water Genasi': 34,
  Locathah: 44,
  Bellbound: 40,
  Kilnkin: 203,
  Inkling: 41,
  Waxkin: 41,
  Threadling: 41,
}))
  portraits.set(name, n);
export const races = ancestries.map((a) => ({
  ...a,
  group: 'Races',
  key: 'race-' + a.name.toLowerCase().replaceAll(' ', '-'),
  face: portraits.get(a.name),
  homebrew: true,
}));
export const raceByName = (name) =>
  races.find(
    (r) =>
      r.name.toLowerCase() ===
      String(name ?? '')
        .trim()
        .toLowerCase(),
  );
export function raceReference(species) {
  const race = raceByName(species);
  return race
    ? `<details class="sheet-race"><summary>${h(race.name)} · Optional house trait</summary><p>${h(race.trait)}</p><small>Check with your DM before using this trait.</small></details>`
    : '';
}
export const speciesInput = (e) =>
  input(
    'species',
    'Species / race',
    e.species,
    'maxlength="250" list="ancestry-list" placeholder="Choose or type a species" autocomplete="off"',
  ) +
  `<datalist id="ancestry-list">${races.map((a) => `<option value="${h(a.name)}">${h(a.family)}</option>`).join('')}</datalist>`;
export function raceHint(name) {
  const a = raceByName(name);
  return a
    ? `<div><b>${h(a.name)}</b> · ${a.size} · ${a.speed}<p>${h(a.trait)}</p><small>Optional house trait</small></div><button type="button" data-race-use>Use speed & portrait</button>`
    : '';
}
export const raceField = (e) => `<div class="race-hint">${raceHint(e.species)}</div>`;
export function bindSpecies(form) {
  const species = form?.elements?.namedItem('species');
  const info = form?.querySelector('.race-hint');
  if (!species || !info) return;
  species.oninput = () => {
    info.innerHTML = raceHint(species.value);
  };
  info.onclick = (event) => {
    if (!event.target.closest('[data-race-use]')) return;
    const a = raceByName(species.value);
    if (!a) return;
    form.elements.namedItem('speed').value = a.speed;
    const choice = form.querySelector('input[name="face"][value="' + a.face + '"]');
    if (choice) choice.checked = true;
    event.target.textContent = 'Applied';
  };
}
