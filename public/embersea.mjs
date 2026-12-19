import { id, createCampaign, mapOf } from './shared.mjs';
import { templates, makePlan, mapSize } from './interiors/model.mjs';
import { townsWithInteriors } from './interiors/large-towns.mjs';
import { provinces } from './meridian-lore.mjs';
import { steamGuides, buildSteamMap } from './steam-atlas.mjs';
import { frontierGuides } from './frontier-guides.mjs';
import { makeFrontierSettlement } from './interiors/frontier-settlements.mjs';
import { reachGuides, linkedKeep, buildReachMap } from './reaches.mjs';

export const worldName = 'The Embersea';
export const atlasArt = '/art/embersea.png';
export const worldWidth = 720;
// Earlier copies of the pack embed an immutable painting for portable exports.
// Upgrade its display only, leaving uploads and stored bytes exactly as saved.
const previousEdition = '/api/assets/57ffeecf1f03b2695ed44b67c58c19c5c7000f9017ac146b552e6c9939153271.png';
export function atlasImage(c, mapId) {
  const map = mapOf(c, mapId);
  const record = mapId === 'main' ? c : map;
  return record.atlasPack === 'embersea' && !record.customArtwork && map.image === previousEdition
    ? atlasArt
    : map.image;
}
export const isEmbersea = (c, mapId) => (mapId === 'main' ? c : mapOf(c, mapId))?.atlasPack === 'embersea';
export const findEmbersea = (c) =>
  isEmbersea(c, 'main') ? 'main' : c.maps?.find((m) => m.atlasPack === 'embersea')?.id;

// Coordinates on the original 1536 by 1024 illustration, keyed by location
// so prose, sort order and edits to an individual campaign stay independent.
const anchors = {
  stillwinter: [808, 193],
  'coppervein-quarry': [1107, 136, 'mountain'],
  frostmere: [918, 156, 'mountain'],
  'snow-pass': [534, 123, 'mountain'],
  'crystal-mine': [365, 101],
  'ice-palace': [691, 77],
  'glass-requiem': [1001, 72],
  'red-larder': [595, 202],
  'wolf-standard': [440, 213],
  'depths-stillwinter': [798, 104],
  'depths-copper-rain': [1211, 100],
  'rook-prison': [1317, 151],
  willowcross: [370, 350],
  'foxglove-crossroads': [543, 321],
  elderford: [298, 504, 'town'],
  'pines-camp': [144, 320, 'trees'],
  'moon-henge': [240, 459, 'ruins'],
  reedfen: [464, 533, 'trees'],
  'shattered-sun': [118, 213, 'ruins'],
  'spore-hollow': [234, 268],
  'hollow-antler': [346, 186],
  'jade-coil': [115, 462],
  'night-orchard': [493, 424],
  'depths-silkroot': [82, 368],
  crownmere: [850, 421, 'castle'],
  'lanternwake-fair': [699, 258],
  'larkspan-locks': [581, 577],
  'bellfounders-row': [1030, 452],
  'golden-acre': [617, 424, 'pin'],
  'hedge-labyrinth': [909, 556, 'trees'],
  'barrow-field': [695, 605],
  'nine-wakes': [1006, 330],
  'sump-kings': [670, 719],
  waterclock: [747, 482],
  'missing-floor': [839, 292],
  'depths-twelve-chimes': [1085, 251],
  'kestrel-quay': [310, 630, 'anchor'],
  'saltglass-wharf': [444, 689, 'anchor'],
  'fog-bell': [135, 681, 'tower'],
  'pearl-isles': [309, 867, 'anchor'],
  cormorant: [1301, 940, 'anchor'],
  'red-tide': [736, 906, 'anchor'],
  'tide-vault': [495, 834],
  'undertow-court': [983, 890],
  'copper-tide': [590, 797],
  'depths-brineglass': [188, 772],
  dungeon: [217, 583],
  'ledger-of-ash': [503, 605],
  'citrine-gates': [1245, 665, 'castle'],
  'red-cairn-gate': [958, 689],
  'kestrels-rest': [1185, 395],
  'date-spring': [1210, 769, 'trees'],
  'scarlet-rift': [1393, 442, 'mountain'],
  magma: [1382, 244],
  'temple-of-rain': [1075, 828],
  'thousand-throats': [1435, 611],
  'bright-anvil': [1256, 294],
  'gilded-lock': [1114, 602],
  'brass-menagerie': [1381, 781],
  'last-constellation': [999, 547],
};
export const atlasTemplates = new Map(
  templates
    .filter((m) => m[0] !== 'blank')
    .map(([key, name, description, count, category = 'Interiors', type, tags, buildings, theme]) => [
      key,
      { key, name, description, count, category, type, tags, buildings, theme },
    ]),
);
const addresses = new Map(
  townsWithInteriors.map((t) => [t.key, t.sites.map(([key]) => atlasTemplates.get(key))]),
);
// Extra districts and expeditions join an existing atlas site by its stable key.
// Both previously saved and fresh worlds see the same guides. Opening a guide
// never adds tokens or rewrites an existing building.
const nearby = new Map(Object.entries({
  stillwinter:['snow-stair','red-slate','realm-quarter-nym'],
  'coppervein-quarry':['sable-cut','goldroot-deeps','dwarven'],
  frostmere:['icefold','realm-quarter-leinum'],
  'snow-pass':['last-ascent','realm-quarter-satus'],
  'rook-prison':['salt-lock'],
  'wolf-standard':['the-iron-march','realm-quarter-xinagaom','orcish'],
  'depths-copper-rain':['city-below'],
  willowcross:['willow-cloister','hearth-hospital','realm-quarter-purlpurn','adventurer'],
  'foxglove-crossroads':['pioneer-bank','roadside'],
  elderford:['birdsong-house','realm-quarter-ahenia'],
  'moon-henge':['glass-boughs','realm-quarter-graindonedain','elven'],
  reedfen:['whisper-fen','beastfolk'],
  'jade-coil':['twin-canopy'],
  'spore-hollow':['heart-of-moss'],
  crownmere:['river-crown','ink-court','twelve-lights','realm-quarter-holy','city'],
  'lanternwake-fair':['saffron-stage'],
  'larkspan-locks':['tanglewater','brass-game','realm-quarter-rain','tea'],
  'bellfounders-row':['eight-vaults','realm-quarter-kana','steam'],
  'golden-acre':['amberfield'],
  'hedge-labyrinth':['regents-garden'],
  'nine-wakes':['veiled-choir','vampire'],
  'sump-kings':['keyless-lodge','realm-quarter-blood'],
  'missing-floor':['paper-sky'],
  'kestrel-quay':['admirals-basin','white-wing'],
  'saltglass-wharf':['herring-den','ternhook','syndicate'],
  'pearl-isles':['aurora-reef','realm-quarter-zenopolitan','seaside'],
  cormorant:['high-tide'],
  'red-tide':['cutlass-inlet','pirate'],
  'tide-vault':['blue-archive'],
  'ledger-of-ash':['thornbar-manor'],
  'citrine-gates':['opal-palace','blue-hammam','realm-quarter-akhmedella','hotel'],
  'kestrels-rest':['cloud-academy','sky-skein','realm-quarter-vernie'],
  'date-spring':['moon-salt','hookah'],
  'scarlet-rift':['painted-canyon'],
  magma:['ash-caldera','realm-quarter-granda'],
  'bright-anvil':['cinder-ring','realm-quarter-dashnormantica'],
  'temple-of-rain':['quiet-avenues','realm-quarter-lilium'],
  'last-constellation':['buried-calendar'],
}));
export const gazetteer = new Map(
  provinces.flatMap((province) =>
    province.sites.map((s) => [
      s.key,
      {
        ...s,
        province: province.name,
        regionSummary: province.summary,
        hub: s.key === province.hub,
        addresses: addresses.get(s.key) || [],
        maps: [s.key, ...s.interiors, ...s.encounters, ...(nearby.get(s.key)||[])].map((k) => atlasTemplates.get(k)),
      },
    ]),
  ),
);
const reaches = reachGuides(atlasTemplates, addresses);
const steam = steamGuides(atlasTemplates);
export const siteFor = e => e?.type === 'location' && (gazetteer.get(e.atlasKey) || reaches.get(e.atlasKey) || steam.get(e.atlasKey) || frontierGuides.get(e.atlasKey));
export const savedMap = (c, e, key) =>
  c.interiors?.find((p) => p.locationId === e.id && p.atlasTemplate === key) ||
  (key===e.atlasKey ? linkedKeep(c,e) : undefined);
// A town's own rooms are the source of truth even after they are renamed.
export function addressAt(c, e, key) {
  const town = savedMap(c, e, e.atlasKey);
  if (town) return town.floors.find((f) => f.addressKey === key);
  return siteFor(e)?.addresses.find((t) => t.key === key);
}
export function playableMap(c, e, key) {
  const place = siteFor(e);
  if (!place || !place.maps.some((m) => m.key === key))
    throw Error('This map does not belong to this location.');
  const saved = savedMap(c, e, key);
  if (saved) return saved;
  if (place.frontier) return makeFrontierSettlement(place, e.id, e.name);
  if (place.steam) return buildSteamMap(place.slug,e,key);
  if (place.region && key===e.atlasKey) return buildReachMap(place,e);
  const { plan } = makePlan(key, key === e.atlasKey ? e.name : '', ...mapSize(key), e.id, false);
  plan.atlasTemplate = key;
  return plan;
}

export function addEmbersea(c, image, main = false) {
  if (findEmbersea(c)) throw Error('This campaign already has an Embersea atlas.');
  const mapId = main ? 'main' : id();
  if (main) {
    c.map = image;
    c.atlasPack = 'embersea';
  } else (c.maps ??= []).push({ id: mapId, name: worldName, image, atlasPack: 'embersea' });
  for (const s of gazetteer.values()) {
    const [x, y, mark] = anchors[s.key];
    const m = s.maps[0],
      dungeon = m.category === 'Dungeons';
    c.entries.push({
      id: id(),
      type: 'location',
      name: m.name,
      atlasKey: s.key,
      mapId,
      icon: mark || (dungeon ? 'cave' : 'town'),
      x: +((100 * x) / 1536).toFixed(3),
      y: +((100 * y) / 1024).toFixed(3),
      summary: s.summary,
      visible: false,
      tags: [s.province, m.theme || m.category],
      notes: '',
      secret: '',
    });
  }
  // Give the builder a real starting scene. Other sites are materialized on
  // first entry so every campaign save needn't serialize the whole library.
  const capital = c.entries.find((e) => e.mapId === mapId && e.atlasKey === 'crownmere');
  (c.interiors ??= []).push(playableMap(c, capital, capital.atlasKey));
  return mapId;
}
export function emberseaCampaign(image = atlasArt, name = worldName) {
  const c = createCampaign(name, worldName);
  addEmbersea(c, image, true);
  return c;
}
export function milesBetween(a, b) {
  return Math.hypot(((a.x - b.x) * worldWidth) / 100, ((a.y - b.y) * worldWidth * 2) / 300);
}
