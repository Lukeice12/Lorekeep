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
  ['roadside', [
    'Hayrick brown ale', 3, 'Venison stew and a heel of bread', 9,
    'Every horse tied to the orchard rail wakes with its mane braided in yellow straw.',
    'Two children sleep under the hay wagon. The knots mark which drivers will hide a passenger past the tollhouse.',
  ]],
  ['city', [
    'Preserved lemon cordial', 8, 'Saffron roast with almond pilaf', 32,
    'A covered dish goes to the empty seat on the steps every noon.',
    'The cook hides a voting slip under the dish. A pigeon carries the marked copies back to the counting house.',
  ]],
  ['adventurer', [
    'Burrow ginger beer', 4, 'Three-cheese hand pie', 12,
    'A hunter paid for the best bed for a month and left only a pair of muddy boots.',
    'The hunter changes shape as she sleeps. At midnight, a tiny owl taps the upstairs window, wanting her room.',
  ]],
  ['pirate', [
    'Blackstrap grog', 6, 'Hot oysters and pepper vinegar', 15,
    'A deckhand keeps paying in silver coins with holes through the queens’ eyes.',
    'String the coins onto a skewer on the wharf. Their rims spell the number of the berth where the stolen cargo is hidden.',
  ]],
  ['elven', [
    'Silverleaf ice wine', 21, 'Pear wedges and cave cheese', 26,
    'A tree in the vineyard whispered the full name of a guest as a cork came out.',
    'The vines have reached an old archive of living roots. Its keeper is searching the register for a missing heir.',
  ]],
  ['beastfolk', [
    'Bramble shrub', 4, 'Bay-smoked sausage', 11,
    'Every night just before the music stops, a dolphin whistles the last few notes from the harbour.',
    'The missing fiddler taught the tune to her guide. Follow the dolphin at low tide to a wreck with a pocket of air.',
  ]],
  ['dwarven', [
    'Nine-malt stout', 5, 'Charred onion and sausage skillet', 13,
    'The ninth cask fills itself while the brewery sleeps.',
    'An apprentice tapped a sealed guild reserve through a crack in the back wall. A very old customs officer is still on duty there.',
  ]],
  ['orcish', [
    'Spiced horn mead', 5, 'Firepit chicken and wild greens', 10,
    'The champion put their brass tusk on the line for anyone who could beat them at skittles.',
    'The tusk is a signal horn. The champion is quietly recruiting a scout who can judge distance without daylight.',
  ]],
  ['tea', [
    'Rain-picked plum tea', 7, 'Honey and sesame cake', 8,
    'A paper lantern drifts upstream through the garden after the third pour.',
    'A thread beneath the pond pulls it towards a loose stone. Inside is a bundle of letters written in water-soluble ink.',
  ]],
  ['hookah', [
    'Minted pomegranate tea', 9, 'Orange blossom shortbread', 14,
    'A blue ribbon of smoke hangs above the same cushion even when the pipes are cold.',
    'A narrow vent connects the lounge to a perfume workshop below. Someone down there has been trying to send smoke signals.',
  ]],
  ['steam', [
    'Copper fizz', 12, 'Clockwork sugar twists', 16,
    'The band insists it played an extra minute that nobody remembers hearing.',
    'Once per night the central dynamo drives a second clock. During that minute the projector shows a recording over the vault door.',
  ]],
  ['syndicate', [
    'Borrowed brandy', 3, 'Pepper mussels', 7,
    'Half the regulars swear a wanted courier spent last night at their table.',
    'The dealer bets with signed witness slips. The winning hand gets to choose whose name goes on every slip.',
  ]],
  ['vampire', [
    'Black rose cordial', 18, 'Morels in claret pastry', 23,
    'The reflection of one guest walks through the salon long after the guest leaves.',
    'The gilt mirror remembers the last person to handle its frame. Their reflection keeps pointing at a different portrait.',
  ]],
  ['hotel', [
    'Pear and violet champagne', 30, 'Seven-layer opera cake', 36,
    'A guest pays full board for a suite with no number on the key rack.',
    'The night porter hosts a fugitive astronomer in the orchestra gallery. Her telescope points at the windows of the embassy.',
  ]],
  ['seaside', [
    'Coconut lime cooler', 9, 'Grilled shellfish with plantain', 20,
    'The bath attendant has found a pearl in the shallow pool four mornings running.',
    'A young sea drake returns one borrowed pearl at every high tide. The remaining necklace is snagged under a loose terrace plank.',
  ]],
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
