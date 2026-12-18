import { srd } from './bestiary-data.mjs';
import { revised } from './bestiary-revised.mjs';
import { adventures } from './bestiary-adventures.mjs';
import { domestic } from './bestiary-animals.mjs';
import { variants } from './bestiary-variants.mjs';
import { races } from './species.mjs';
import { id } from './shared.mjs';
import { customSource, featureRolls } from './bestiary-homebrew.mjs';

// Each family of related creatures can share a portrait. Individual copies
// can always change it or upload their own in the codex.
const faces = new Map();
for (const [n, names] of Object.entries({
  16: 'commoner',
  43: 'noble',
  186: 'cockatrice',
  21: 'berserker',
  22: 'succubus-incubus',
  23: 'half-red-dragon-veteran',
  25: 'dryad',
  26: 'sprite',
  27: 'satyr',
  28: 'rakshasa',
  31: 'lizardfolk',
  38: 'stone-giant',
  39: 'drow drider',
  40: 'iron-golem shield-guardian',
  41: 'doppelganger',
  44: 'merfolk',
  46: 'knight gladiator veteran guard',
  47: 'bandit bandit-captain assassin spy thug tribal-warrior',
  48: 'acolyte',
  49: 'mage archmage',
  50: 'scout druid',
  51: 'cult-fanatic cultist',
  52: 'wolf dire-wolf winter-wolf worg werewolf-wolf',
  53: 'black-bear brown-bear werebear-bear werebear-hybrid',
  54: 'jackal',
  55: 'boar wereboar-boar wereboar-hybrid',
  56: 'deer elk',
  57: 'horse pony draft-horse riding-horse pegasus',
  58: 'eagle hawk blood-hawk roc axe-beak',
  59: 'owl',
  60: 'raven',
  61: 'bat vampire-bat',
  62: 'vulture vrock',
  64: 'lion chimera manticore',
  65: 'tiger weretiger-tiger weretiger-hybrid',
  66: 'panther',
  67: 'cat',
  68: 'mastiff blink-dog',
  69: 'hyena',
  70: 'baboon',
  71: 'ape',
  72: 'badger',
  73: 'rat rat-diseased wererat-rat wererat-hybrid',
  74: 'goat',
  75: 'weasel',
  76: 'constrictor-snake poisonous-snake flying-snake couatl',
  77: 'crocodile',
  78: 'lizard basilisk',
  79: 'frog toad',
  80: 'spider wolf-spider phase-spider ettercap',
  81: 'scorpion',
  82: 'octopus',
  83: 'shark reef-shark hunter-shark',
  84: 'crab chuul',
  85: 'quipper',
  86: 'elephant',
  87: 'rhinoceros',
  88: 'pseudodragon',
  94: 'skeleton minotaur-skeleton warhorse-skeleton bone-devil',
  95: 'zombie ogre-zombie ghast ghoul wight',
  96: 'wraith ghost specter will-o-wisp shadow vampire-mist',
  97: 'vampire-vampire vampire-spawn',
  98: 'mummy mummy-lord',
  99: 'lich',
  100: 'goblin',
  101: 'orc',
  102: 'bugbear',
  103: 'kobold',
  104: 'troll oni',
  105: 'ogre hill-giant ettin grimlock',
  106: 'balor pit-fiend barbed-devil bearded-devil chain-devil horned-devil',
  107: 'ice-devil glabrezu hezrou nalfeshnee',
  108: 'imp quasit dretch homunculus',
  109: 'green-hag night-hag sea-hag',
  110: 'nightmare',
  111: 'hell-hound death-dog',
  112: 'minotaur gorgon',
  113: 'griffon hippogriff',
  114: 'androsphinx gynosphinx lamia',
  115: 'owlbear',
  116: 'medusa marilith',
  117: 'mimic rug-of-smothering',
  118: 'aboleth cloaker darkmantle',
  119: 'black-pudding gray-ooze ochre-jelly',
  120: 'stone-golem clay-golem flesh-golem xorn',
  121: 'treant awakened-tree awakened-shrub',
  122: 'gelatinous-cube',
  123: 'purple-worm remorhaz grick',
  124: 'fire-elemental azer magma-mephit magmin salamander',
  125: 'water-elemental ice-mephit steam-mephit',
  126: 'air-elemental dust-mephit invisible-stalker',
  127: 'earth-elemental',
  128: 'efreeti',
  129: 'djinni',
  130: 'gargoyle',
  131: 'animated-armor flying-sword',
  132: 'shambling-mound',
  133: 'shrieker violet-fungus',
  134: 'unicorn',
  135: 'deva planetar solar erinyes harpy',
  136: 'frost-giant',
  137: 'fire-giant',
  139: 'cloud-giant',
  140: 'storm-giant',
  141: 'werewolf-hybrid',
  144: 'dragon-turtle',
  145: 'wyvern behir hydra',
  146: 'tyrannosaurus-rex tarrasque',
  147: 'triceratops bulette',
  148: 'fire-beetle beetle insect rust-monster',
  149: 'wasp stirge',
  150: 'centipede',
  151: 'ankheg',
  152: 'sahuagin merrow',
  153: 'kraken',
  154: 'priest',
  155: 'guardian-naga spirit-naga',
  157: 'gnoll',
  158: 'otyugh gibbering-mouther roper lemure',
  159: 'warhorse',
  165: 'mule',
  176: 'killer-whale',
  177: 'sea-horse',
  178: 'camel',
  179: 'polar-bear',
  180: 'mammoth',
  182: 'plesiosaurus',
  183: 'saber-toothed-tiger',
  198: 'hobgoblin',
  200: 'deep-gnome-svirfneblin',
  201: 'duergar',
  206: 'centaur',
}))
  for (const key of names.split(' ')) faces.set(key, +n);
const colors = {
  red: 88,
  blue: 89,
  green: 90,
  white: 91,
  black: 92,
  gold: 93,
  brass: 93,
  silver: 142,
  bronze: 143,
  copper: 143,
};
function creatureArt(key) {
  const color = key.match(/(?:^|-)([a-z]+)-dragon(?:-wyrmling)?$/)?.[1];
  if (color && Object.hasOwn(colors, color)) return colors[color];
  if (/^were\w+-human$/.test(key)) return 47;
  return faces.get(key.replace(/^giant-/, '').replace(/^swarm-of-(.*)s$/, '$1'));
}
export const crText = (cr) => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[cr] ?? String(cr);
const revisedFaces={
  'allosaurus':146,'ankylosaurus':147,'animated-flying-sword':131,'animated-rug-of-smothering':117,'archelon':87,
  'azer-sentinel':124,'bugbear-stalker':102,'bugbear-warrior':102,'centaur-trooper':206,'cultist-fanatic':51,
  'giant-seahorse':177,'giant-venomous-snake':76,'gnoll-warrior':157,'goblin-boss':100,'goblin-minion':100,
  'goblin-warrior':100,'guard-captain':46,'half-dragon':23,'hippopotamus':87,'hobgoblin-captain':198,'hobgoblin-warrior':198,
  'incubus':22,'kobold-warrior':103,'merfolk-skirmisher':44,'minotaur-of-baphomet':112,'piranha':85,'pirate':47,
  'pirate-captain':47,'priest-acolyte':48,'pteranodon':145,'sahuagin-warrior':152,'seahorse':177,'shrieker-fungus':121,
  'sphinx-of-lore':114,'sphinx-of-valor':114,'sphinx-of-wonder':114,'succubus':22,'swarm-of-crawling-claws':94,
  'swarm-of-piranhas':85,'swarm-of-venomous-snakes':76,'tough':47,'tough-boss':47,'troll-limb':104,'vampire':97,
  'vampire-familiar':97,'venomous-snake':76,'warrior-infantry':46,'warrior-veteran':46,'werebear':53,'wereboar':55,
  'wererat':73,'weretiger':65,'werewolf':52,
};
export const editionOf=e=>e.edition||(e.homebrew||e.group==='Races'?'House rules':'2014');
export const sourceOf = p => p.source || (editionOf(p) === 'House rules' ? 'House rules' :
  editionOf(p) === '2024' ? 'SRD 5.2.1' : 'SRD 5.1');
export const sourceLabel = p => [sourceOf(p), p.page && 'p. ' + p.page].filter(Boolean).join(' · ');
export const initiativeFor=p=>p.initiativeBonus??Math.floor((p.scores[1]-10)/2);
const revisedArt=({key})=>revisedFaces[key.slice(6)]??creatureArt(key.slice(6));
export const profiles = [...srd.map((e) => ({ ...e, face: creatureArt(e.key) })), ...domestic, ...variants, ...races,
  ...revised.map(e=>({...e,face:revisedArt(e)})), ...adventures];
export const index = new Map(profiles.map((e) => [e.key, e]));
const highlights =
  'adult-red-dragon wolf race-elf owlbear mimic race-tiefling tiger lich race-dwarf giant-owl goblin unicorn race-dragonborn red-fox skeleton hydra race-orc cow archmage gelatinous-cube race-tabaxi vampire-vampire griffon warhorse'.split(
    ' ',
  );
const clean = (s) =>
  s
    .toLowerCase()
    .replace(/[-/]/g, ' ')
    .replace(/[^\p{L}\p{M}0-9 ]/gu, '');
const rank = new Map(highlights.map((k, i) => [k, i]));
// Keep the full-text search index out of the initial map load. Build it
// only for the profiles a search reaches.
const terms=new Map();
function matches(e,words) {
  if(!words[0])return true;
  let entry=e.definition ? null : terms.get(e.key);
  if(!entry){
    entry=clean(
      [
        e.name,
        editionOf(e),
        sourceOf(e),
        e.aliases?.join(' '),
        e.family,
        e.size,
        e.speed,
        e.trait,
        e.skills,
        e.summary,
        e.group,
        e.alignment,
        e.features?.flatMap(([label,rows])=>[label,...rows.flatMap(([name,value])=>[name,value])]).join(' '),
        e.info?.flat().join(' '),
        e.cr == null ? '' : 'CR ' + crText(e.cr),
      ].join(' '),
    );
    if(!e.definition)terms.set(e.key,entry);
  }
  return words.every(t=>entry.includes(t));
}
export function matching(
  { group = 'All', family, size, challenge, move, variant, edition, source, query = '', sort, starred },
  stars = new Set(),
  authored = [],
) {
  const q = clean(query).trim(),
    words = q.split(/ +/);
  const level = challenge ? challenge.split(':').map(Number) : null;
  const found = (authored.length ? profiles.concat(authored) : profiles).filter(
    (e) =>
      (!starred || stars.has(e.key)) &&
      (group === 'All' || group === e.group || group === customSource && e.definition) &&
      (!family || family === e.family) &&
      (!size || size === e.size || size==='Small'&&e.info?.some(([field,v])=>field==='Type'&&v.startsWith('Medium or Small'))) &&
      (!edition || edition===editionOf(e)) &&
      (!source || source === sourceOf(e)) &&
      (!move || e.movement?.includes(move)) &&
      (!variant || e.variant===variant) &&
      (!level || (e.cr >= level[0] && e.cr <= level[1])) &&
      matches(e,words),
  );
  const order = (e) =>
    sort === 'asc'
      ? (e.cr ?? 99)
      : sort === 'desc'
        ? -(e.cr ?? -1)
        : sort === 'name'
          ? 0
          : q
            ? clean(e.name) === q
              ? 0
              : clean(e.name).startsWith(q)
                ? 1
                : clean(e.name).includes(q)
                  ? 2
                  : 3
            : (rank.get(e.key) ?? 100);
  return found.sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
}
export function draftProfile(p, character = false) {
  const kin = p.group === 'Races';
  const base = {
    id: id(),
    type: 'npc',
    name: p.name,
    face: p.face,
    visible: false,
    notes: '',
    secret: '',
    locationId: null,
    tags: [p.family],
    summary: p.summary || '',
    speed: p.speed,
    bestiaryKey: p.key,
  };
  if (kin) {
    base.species = p.name;
    if (character) {
      delete base.bestiaryKey;
      return { ...base, type: 'character', name: '', summary: '', tags: [] };
    }
    return {
      ...base,
      role: 'Traveller',
      maxHp: 8,
      ac: 10,
      passive: 10,
      initiativeBonus: 0,
      scores: [10, 10, 10, 10, 10, 10],
      skills: '',
      actions: 'Optional house trait · ' + p.trait,
    };
  }
  const challenge = 'CR ' + crText(p.cr);
  const subtitle = [p.size, p.family.toLowerCase()].join(' ');
  const extra = p.info.map(([label, txt]) => label + ' · ' + txt);
  const abilities = p.features.map(
    ([label, items]) => label.toUpperCase() + '\n' + items.map(([name, desc, action]) => {
      const dice = action ? featureRolls(action) : [];
      return name + ' · ' + (dice.length ? 'Roll ' + dice.join(', ') + (desc ? '\n' : '') : '') + desc;
    }).join('\n\n'),
  );
  return {
    ...base,
    role: subtitle + ' · ' + challenge,
    tags: [p.family, challenge, p.size, ...(p.variant?[p.variant]:[])],
    size: p.size,
    ac: p.ac,
    maxHp: p.maxHp,
    passive: p.passive,
    initiativeBonus: initiativeFor(p),
    scores: [...p.scores],
    skills: p.skills,
    actions: [[p.edition && sourceLabel(p), p.alignment, p.xp + ' XP', p.hpRoll].filter(Boolean).join(' · '), ...extra, ...abilities].join(
      '\n\n',
    ),
  };
}
export function newCopy(p, entries, locationId = null) {
  const e = draftProfile(p);
  const names = new Set(entries.map((x) => x.name));
  let n = 1;
  while (names.has(e.name)) e.name = p.name + ' ' + ++n;
  e.locationId = locationId || null;
  return e;
}
