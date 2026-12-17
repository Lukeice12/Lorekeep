// DM-side reference data. Only an explicit edit materializes a map's kingdom list.
import { groundRecord } from './exploration.mjs';
import { provinces } from './meridian-lore.mjs';
import { held } from './shared.mjs';

export const diplomacy = ['Neutral', 'Allied', 'Trading', 'Rivals', 'At war'];
const crowns = [
  [
    'frostmarch',
    'Frostmarch',
    'stag',
    'frost',
    'Queen Signe Whitebough',
    'The winter council',
    'Copper, salt fish and blue glass',
    'We keep the passes open.',
    'Every household owes three nights on the beacon watch. A village may overrule the crown by lighting its tower in daylight.',
    'Two valleys have lit their beacons. The queen wants an impartial witness at Rimehall before the first ore sled arrives.',
  ],
  [
    'briarwood',
    'Briarwood',
    'tree',
    'fern',
    'King Rowan Vale',
    'The orchard moot',
    'Perry, willow silk and healing herbs',
    'One root, a thousand branches.',
    'The thirteen orchard guilds choose a sovereign for seven harvests. A trial held outside the shade of a living tree has no force in law.',
    'The royal pear tree fruited in winter. Three guilds want the harvest counted immediately to end Rowan’s reign.',
  ],
  [
    'crownlands',
    'The Crownlands',
    'bell',
    'wine',
    'Queen Leonora Vey',
    'The court of nine bells',
    'Grain, cast bells and canal passage',
    'Let every voice be heard.',
    'Petitions are read on the steps of the palace as the hour strikes. Each bell belongs to a different district, and its keeper holds one vote.',
    'The ninth bell has fallen silent. Its bronze tongue is being used as security on a loan from the Saltwind fleet.',
  ],
  [
    'saltwind',
    'Saltwind',
    'ship',
    'tide',
    'Queen Maris Keel',
    'The tide throne',
    'Pearls, sea salt and pilotage',
    'No ship sails alone.',
    'Harbour captains ratify the crown at low tide. A brass ring offered to a pilot buys passage for one stranger, no questions asked.',
    'A pilot has returned a ring stamped with the seal of a ship lost fifty years ago. The harbour court wants its passenger found.',
  ],
  [
    'sunreach',
    'Sunreach',
    'sun',
    'ember',
    'King Azar Nahl',
    'The court of noon',
    'Saffron, brasswork and star charts',
    'Shade belongs to all.',
    'Every inn owes travellers a cup of water and a place in the shade. Well keepers hold a seat at court until their spring runs dry.',
    'The royal cistern rises a finger each midnight, yet no water enters through its channels. The king has ordered the gauges covered.',
  ],
];
const coast = [
  [
    'alderhold',
    'Alderhold',
    'bell',
    'wine',
    'Queen Ina Thorne',
    'The river crown',
    'Grain, wool and vellum',
    'Two roads, one welcome.',
    'Aldermen meet where the two roads cross. Each winter they move the hearing to the frozen river.',
    'An old charter grants the bridge tolls to the bearer of a cracked copper seal.',
  ],
  [
    'windmere',
    'Windmere',
    'tree',
    'fern',
    'King Halden Moss',
    'The cove assembly',
    'Cider, timber and slate',
    'The orchard endures.',
    'The houses of the western shore choose their ruler under the oldest apple tree in Windmere.',
    'The fire atop Greywatch is burning green. The keeper insists he has been away for a week.',
  ],
  [
    'saltwick',
    'Saltwick',
    'ship',
    'tide',
    'Regent Lysa Fen',
    'The estuary throne',
    'Eels, pine resin and sea charts',
    'Follow the returning tide.',
    'Saltwick grants citizenship to anyone who can guide a boat through the shifting estuary by moonlight.',
    'A fresh channel through the mudflats leads to steps that appear on no chart.',
  ],
];
const treaties = [
  ['frostmarch', 'crownlands', 'Trading'],
  ['briarwood', 'crownlands', 'Allied'],
  ['saltwind', 'crownlands', 'Rivals'],
  ['frostmarch', 'sunreach', 'Rivals'],
  ['saltwind', 'sunreach', 'Trading'],
  ['briarwood', 'saltwind', 'Trading'],
  ['alderhold', 'windmere', 'Allied'],
  ['saltwick', 'alderhold', 'Trading'],
];
export function mapSites(c, mapId) {
  return c.entries.filter((e) => e.type === 'location' && (e.mapId || 'main') === mapId);
}
function defaultKingdoms(c, mapId, sites) {
  const world = groundRecord(c, mapId)?.atlasPack === 'embersea';
  const starter = mapId === 'main' && c.map === '/art/coast.png' && sites.some((s) => s.id === 'alder');
  if (!world && !starter) return [];
  return (world ? crowns : coast).map(
    ([id, name, device, colour, ruler, court, trade, motto, summary, notes], i) => {
      const province = provinces[i];
      const keys = world
        ? province.sites.map((s) => s.key)
        : [
            ['alder', 'mirror', 'spire'],
            ['windmere', 'whitepeak', 'watch'],
            ['haven', 'pines'],
          ][i];
      const members = sites.filter((e) => keys.includes(world ? e.atlasKey : e.id));
      const capital = members.find((e) => (world ? e.atlasKey === province.hub : e.id === keys[0]))?.id || '';
      const relations = treaties
        .filter(([a, b]) => a === id || b === id)
        .map(([a, b, status]) => ({ id: a === id ? b : a, status }));
      return {
        id,
        name,
        device,
        colour,
        ruler,
        court,
        trade,
        motto,
        summary,
        notes,
        capital,
        sites: members.map((e) => e.id),
        relations,
      };
    },
  );
}
export function kingdomsFor(c, mapId = 'main') {
  const sites = mapSites(c, mapId);
  const local = new Set(sites.map((e) => e.id));
  const saved = groundRecord(c, mapId)?.kingdoms;
  if (!saved) return defaultKingdoms(c, mapId, sites);
  // Moving or deleting a location must never bring back an old pin.
  return saved.map((k) => ({
    ...k,
    capital: local.has(k.capital) ? k.capital : '',
    sites: k.sites.filter((id) => local.has(id)),
  }));
}
export const seatFor = (realm, members) =>
  members.find((e) => e.id === realm.capital && held(e)) || members.find(held);
export const relation = (kingdom, id) => kingdom.relations.find((r) => r.id === id)?.status || 'Neutral';
export function saveKingdom(c, mapId, edited, remove = false) {
  const target = groundRecord(c, mapId);
  if (!target) throw Error('This map no longer exists.');
  const kingdoms = kingdomsFor(c, mapId).filter((k) => k.id !== edited.id);
  const claims = new Set(remove ? [] : edited.sites);
  if (!remove && edited.capital) claims.add(edited.capital);
  if (kingdoms.some((k) => k.capital && claims.has(k.capital)))
    throw Error('Choose a different capital for the other kingdom before transferring its seat.');
  for (const k of kingdoms) {
    k.sites = k.sites.filter((id) => !claims.has(id));
    k.relations = k.relations.filter((r) => r.id !== edited.id);
    const status = relation(edited, k.id);
    if (!remove && status !== 'Neutral') k.relations.push({ id: edited.id, status });
  }
  if (!remove) kingdoms.push({ ...edited, sites: [...claims] });
  target.kingdoms = kingdoms;
}

// Prices are in copper pieces. The proprietor's lead and the truth stay in the DM guide.
export const taprooms = new Map([
  [
    'winter-hare',
    [
      'Juniper bitter',
      4,
      'Smoked trout on rye',
      12,
      'The hearth has melted a patch of snow outside, right over a buried hatch.',
      'An old ice store links the innkeeper’s cellar to the royal sled shed. Someone is leaving warm bread below.',
    ],
  ],
  [
    'malt-and-marrow',
    [
      'Black malt small beer',
      3,
      'Marrow pie with pickles',
      9,
      'The quarry bell rings once more than it should at the end of every shift.',
      'Retired miners are tapping out directions to a seam they hid from the copper assessors.',
    ],
  ],
  [
    'pippin-press',
    [
      'Wild pear perry',
      3,
      'Leek tart and apple butter',
      8,
      'An orchard guild will pay gold for a single bruised pear from the royal tree.',
      'The guild needs the seeds to prove that a foreign graft forced the tree to fruit out of season.',
    ],
  ],
  [
    'third-lock',
    [
      'Barge pale ale',
      4,
      'Canal eel with parsley',
      11,
      'A crew paid for supper with a coin bearing tomorrow’s date.',
      'The lock keeper has the new dies. An apprentice is minting change to settle a family debt.',
    ],
  ],
  [
    'ruby-vault',
    [
      'Redcurrant cordial',
      6,
      'Goat cheese and plums',
      13,
      'A vintner offers free board to anyone who can name the voice singing inside an empty cask.',
      'A copper speaking tube runs to a workers’ refuge in the next vineyard.',
    ],
  ],
  [
    'last-encore',
    [
      'Curtain call stout',
      5,
      'Pepper duck pasty',
      15,
      'An understudy took three bows last night. The company swears the stage was empty.',
      'A stagehand has discovered that the palace mirrors reflect the theatre as it was twenty years ago.',
    ],
  ],
  [
    'gulls-share',
    [
      'Salt lemon grog',
      4,
      'Clam stew and biscuit',
      10,
      'A pilot is buying back brass rings for five times their weight in silver.',
      'She needs one more to pay for a fugitive’s crossing before the tide court sits.',
    ],
  ],
  [
    'saffron-moon',
    [
      'Iced tamarind sherbet',
      3,
      'Saffron rice with dates',
      8,
      'A potter says every jar fired last night came out full of spring water.',
      'The clay comes from beneath the royal cistern. It draws water from the same buried channel.',
    ],
  ],
]);
