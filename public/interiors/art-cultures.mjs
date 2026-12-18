import { schools } from './art-cultures-craft.mjs';
import { furniture } from './art-cultures-furniture.mjs';
import { details } from './art-cultures-details.mjs';

// Keep the keys stable for saved maps and room recipes. The label of the
// collection and the individual object name are both searchable.
const roles = {
  bed: ['Beds & baths', 1.7, 2.8, 'bed', 'bedroom sleep blanket pillow'],
  chair: ['Seating', 1.1, 1.15, 'armchair', 'chair seat dining'],
  stool: ['Seating', .95, .95, 'stool', 'seat tavern bar'],
  bench: ['Seating', 2.6, 1, 'bench', 'seat hall tavern'],
  table: ['Tables', 3, 1.7, 'dining table', 'meal feast dining hall'],
  bar: ['Tables', 4.8, 1.55, 'bar', 'tavern inn public house counter ale drinks taproom'],
  desk: ['Tables', 2.6, 1.45, 'writing desk', 'study office writing books ledger'],
  chest: ['Storage', 1.55, 1, 'coffer', 'chest storage trunk lock treasure'],
  shelf: ['Study', 2.5, 1.1, 'shelves', 'shelf cabinet storage bookcase display'],
  lantern: ['Lighting', .85, .85, 'lantern', 'light lamp', 'detail', 'lantern'],
  rug: ['Textiles', 4, 2.6, 'carpet', 'rug mat floor textile', 'rug'],
  vessel: ['Food & drink', .85, .72, 'cup', 'drink bar tavern beverage', 'detail'],
  hearth: ['Hearth & kitchen', 2.15, 1.4, 'hearth', 'fire stove fireplace cooking heat', 'prop', 'hearth'],
  shrine: ['Temple', 1.9, 1.3, 'shrine', 'altar prayer offering temple'],
  screen: ['Beds & baths', 2.85, 1.2, 'folding screen', 'divider privacy bedroom'],
  centerpiece: ['Arcana', 1.65, 1.65, '', 'decoration centerpiece'],
};
// Each row names the maker, workshop, counter, drinking vessel and showpiece.
const names = {
  human: ['Human', 'Crown oak', 'Oak tavern bar', 'Foaming ale tankard', 'Cooper’s tapped cask'],
  elven: ['Elven', 'Dewleaf', 'Curled living-tree bar', 'Nectar blossom cup', 'Spring of the first flower'],
  'dark-elf': ['Dark elf', 'Nightweb', 'Spider silk bar', 'Amethyst chalice', 'Spiderweb scrying orb'],
  'wood-elf': ['Wood elf', 'Acorn grove', 'Wild oak bar', 'Acorn mead cup', 'Wildflower stump garden'],
  'high-elf': ['High elf', 'Moonstone', 'Crescent marble bar', 'Moon porcelain tea service', 'Lunar star dial'],
  dwarven: ['Dwarven', 'Anvil gate', 'Stone brewery bar', 'Hammer guild tankard', 'Smith’s anvil and hammer'],
  beastfolk: ['Beastfolk', 'Antler lodge', 'Carved log bar', 'Antler lodge mead horn', 'Antler calling drum'],
  orcish: ['Orcish', 'Iron tusk', 'Spiked warband bar', 'Tusk wine horn', 'War trophy skull'],
  goblin: ['Goblin', 'Scrapworks', 'Salvaged bar', 'Sour brew tankard', 'Bubbling brew vat'],
  halfling: ['Halfling', 'Clover cottage', 'Cider house bar', 'Garden tea tray', 'Berry pie on a breadboard'],
  gnomish: ['Gnomish', 'Cogwheel', 'Tinker’s bar', 'Cut glass cup', 'Brass survey telescope'],
  dragonborn: ['Dragonborn', 'Ember scale', 'Scale armour bar', 'Gold dragon horn', 'Nest of dragon eggs'],
  tiefling: ['Tiefling', 'Twisted horn', 'Hellfire wine bar', 'Ruby wine cup', 'Horned oracle’s eye'],
  celestial: ['Celestial', 'Dawnwing', 'Cloud marble bar', 'Winged pearl chalice', 'Golden solar reliquary'],
  undead: ['Undead', 'Ossuary', 'Broken tomb bar', 'Spectral chalice', 'Bone circle reliquary'],
  vampiric: ['Vampiric', 'Black rose', 'Gothic wine bar', 'Bloodwine goblet', 'Crimson looking glass'],
  pirate: ['Pirate', 'Shipwright’s', 'Longboat rum bar', 'Spiced rum tankard', 'Captain’s helm'],
  nomadic: ['Nomadic', 'Caravan', 'Saddle leather bar', 'Traveller’s tea tray', 'Packed saddle and bedroll'],
  japanese: ['Japanese', 'Plum blossom', 'Lacquered sake bar', 'Iron kettle tea service', 'Flowering bonsai'],
  desert: ['Desert', 'Oasis', 'Mosaic tea bar', 'Mint tea service', 'Lotus courtyard fountain'],
  steampunk: ['Steampunk', 'Boiler room', 'Pressure tap bar', 'Pressure gauge tankard', 'Brass regulator engine'],
  tribal: ['Tribal', 'River reed', 'Woven reed bar', 'Fired clay horn', 'Hide drums and mallet'],
};
const special = {
  elven: { bed: 'Leaf cradle bed', chair: 'Vine swing chair', stool: 'Hanging leaf seat', lantern: 'Flowering firefly cage' },
  'wood-elf': { table: 'Tree ring table', lantern: 'Berry vine firefly cage', bed: 'Forest pelt bed' },
  beastfolk: { stool: 'Fur stool', chair: 'Antler hide chair', table: 'Tree stump table', bench: 'Twin pelt bench', lantern: 'Antler firefly cage', rug: 'Lodge pelt rug' },
  undead: { bed: 'Stone sarcophagus bed', shelf: 'Skull and tome shelves' },
  vampiric: { bed: 'Velvet coffin bed' },
  pirate: { bed: 'Rope hammock', desk: 'Navigator’s chart desk' },
  nomadic: { bed: 'Suspended camp cot', desk: 'Caravan route desk' },
  japanese: { stool: 'Lacquer room floor cushion', screen: 'Blossom paper screen', lantern: 'Red paper lantern', shelf: 'Scroll rack' },
  desert: { desk: 'Oasis chart desk' },
  gnomish: { desk: 'Gearmaker’s desk', shelf: 'Tinker’s parts shelves' },
  steampunk: { shelf: 'Foundry parts shelves', desk: 'Machinist’s desk' },
};
const drawings = { ...furniture, ...details };
function size(id, role, w, h) {
  if (role === 'table' && ['halfling', 'celestial', 'high-elf', 'tribal', 'gnomish', 'beastfolk', 'wood-elf'].includes(id)) return [2.4, 2];
  if (role === 'rug' && ['high-elf', 'celestial', 'halfling', 'desert', 'dark-elf', 'gnomish', 'tribal'].includes(id)) return [3.2, 3.2];
  if (role === 'hearth' && ['wood-elf', 'tribal', 'nomadic', 'beastfolk', 'orcish', 'goblin'].includes(id)) return [1.55, 1.55];
  return [w, h];
}
export const culturalArt = schools.flatMap(p => {
  const [label, maker, bar, vessel, centerpiece] = names[p.id];
  const titles = { bar, vessel, centerpiece, ...special[p.id] };
  return Object.entries(roles).map(([role, [category, width, height, noun, keywords, layer = 'prop', light]]) => {
    const [w, h] = size(p.id, role, width, height);
    const name = label + ' · ' + (titles[role] ?? maker + ' ' + noun);
    return {
      id: 'culture-' + p.id + '-' + role, culture: p.id, role, name, category, w, h, layer,
      tags: [...new Set([p.id, role, p.face, p.trim, p.cloth, ...keywords.split(' '), ...name.toLowerCase().split(/[^a-z]+/).filter(Boolean)])],
      ...(light ? { light } : {}), draw: () => drawings[role](p),
    };
  });
});
