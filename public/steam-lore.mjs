// DM catalogue. Share the summary with players and keep the lead in secret.
// Extras are existing map template keys. Landmarks use the names on the local plans.
export const steamLore = {
  kana: {
    name: 'Kana',
    summary:
      'The world’s largest and most advanced city gave us the railway, the aeroplane and a thousand smaller inventions. Steam lifts race up the flanks of its skyscrapers. At the northern edge, beneath the Sky Tower, one tiny corner stays frozen and nobody knows why.',
    secret:
      'A ticket trapped in the ice of the Rime Pocket is dated tomorrow and punched with a seven-pointed star. Its destination is Platform Zero. The platform numbers at Grand Terminus start at One.',
    landmarks: ['Grand Terminus', 'Aeroplane Works', 'The Rime Pocket'],
    extras: ['winter-sill', 'brass-menagerie', 'soot-and-spoke-smithy', 'seven-seals', 'swans-court'],
  },
  graindonedain: {
    name: 'Graindonedain',
    summary:
      'Elves keep house in trees so immense that hanging bridges run from bough to bough in long, swaying streets. High on the mountain above them stands a colossal crystal castle. At sunrise its windows throw patches of colour onto the breakfast tables below.',
    secret:
      'A patch of red light has begun tracing a door on the trunk beside Bellrope Bridge. Fit a shaving of castle crystal into the latch before the light moves on to open a stair inside the tree.',
    landmarks: ['Dawn Crystal Castle', 'The High Boughs', 'Bellrope Bridge'],
    extras: ['twin-canopy', 'glass-boughs', 'facets-of-amber', 'depths-silkroot', 'last-ascent'],
  },
  granda: {
    name: 'Granda',
    summary:
      'In this little tropical resort, a day’s hire of a striped parasol includes a soak in the steam baths. Granda’s ruler has turned the volcano itself into a castle. The palace and the baths share the same hot springs.',
    secret:
      'Red wax bearing the royal seal keeps clogging the bath drains. Empty the hottest pool at low tide and a passage opens into the old palace post room, still stacked with undelivered petitions.',
    landmarks: ['Crater Castle', 'Parasol Beach', 'The Steam Baths'],
    extras: ['hearthspring-baths', 'ash-caldera', 'regents-garden', 'gull-window', 'neroli-and-rain'],
  },
  ahenia: {
    name: 'Ahenia',
    summary:
      'Ahenia fits snugly inside a single ring of old stone walls. Half-timbered shops lean over the market green, and the little castle is close enough to hear the geese squabbling in the moat.',
    secret:
      'The geese slip through Apple Gate every evening after the bars come down. Follow them through the hedge to a low passage under the wall. Fresh survey stakes mark a railway cutting straight through it.',
    landmarks: ['The Little Keep', 'Apple Gate', 'Goose Green'],
    extras: ['keep', 'widows-well', 'red-cairn-gate', 'buttercrust-oven', 'inn'],
  },
  akhmedella: {
    name: 'Akhmedella',
    summary:
      'The climb through Akhmedella starts among patched awnings and crowded rooms in the poor lower city. Higher up, brass lifts glide past electric shop windows and gardens watered by steam pumps. A vast palace of gold crowns the last terrace.',
    secret:
      'The Brass Lift carries the Rag Market’s water uphill in its counterweight tank. A second stop, struck off the dial but still marked on the shaft, leads to the cistern that used to feed the lower city.',
    landmarks: ['Rag Market', 'The Brass Lift', 'Palace of Gold'],
    extras: ['opal-palace', 'gilded-wren', 'pennywash-court', 'blue-hammam', 'ledgerhall-bank'],
  },
  'holy-city': {
    name: 'The Holy City',
    summary:
      'A boat can follow the long border of the Holy City for hours. Smaller canals branch off between the white clay houses, busy with ferries and floating stalls. A luminous sun crystal turns above the cathedral, sweeping the water with bars of gold.',
    secret:
      'A strip of the Long Canal stays dark as the crystal turns. From a boat in that shadow the reflection of the cathedral shows a second set of doors. They open to a knock against the hull.',
    landmarks: ['The Long Canal', 'White Clay Quay', 'Cathedral of the Sun'],
    extras: ['twelve-lights', 'larkspan-locks', 'oarlock-houseboat', 'third-lock', 'sunspoke-sanctuary'],
  },
  'city-of-rain': {
    name: 'The City of Rain',
    summary:
      'Rain rattles day and night on the roofs of a city built almost entirely of wood. Hansom cabs splash past gaslit arcades and tall timber terraces. On the hour a hundred public clocks chime in ragged succession, starting with the Grand Clock.',
    secret:
      'A dry cab stands in Cabmen’s Yard with nine minutes on the meter. Wind the meter back while the clocks chime and the cab retraces its last fare through an avenue washed away years ago.',
    landmarks: ['Grand Clock', 'Umbrella Row', 'Cabmen’s Yard'],
    extras: ['brass-orbit', 'last-hour', 'mothlight-theatre', 'needle-alley', 'last-encore'],
  },
  'city-of-blood': {
    name: 'The City of Blood',
    summary:
      'Darksteel towers rise on narrow piers above an immense pool of blood. In the crime capital of the world you can buy a stolen watch, a different name or a share in next week’s jewel heist, all on the same footbridge.',
    secret:
      'The Thieves’ Exchange auctions off a deed to the bottom of the pool. The fine print grants access by freight lift at the base of each spire. The latest inspection book records a whole street down there.',
    landmarks: ['The Blood Pool', 'Darksteel Spires', 'Thieves’ Exchange'],
    extras: ['keyless-lodge', 'velvet-knot', 'brass-game', 'gutter-race', 'gilded-lock'],
  },
  leinum: {
    name: 'Leinum',
    summary:
      'In Leinum the snow piles so high against the timber cottages that the downstairs windows glow through it. Strings of coloured lights loop from chimney to chimney, then run out over the snow all the way to Xinagaom.',
    secret:
      'One string dips below the snow at Snowbell Square. Follow the glow to the old parcel office, buried with a full load of winter mail. The first bag bears a truce seal from Xinagaom.',
    landmarks: ['Lantern Walk', 'The Log Hall', 'Snowbell Square'],
    extras: ['frostlintel', 'red-beam-hall', 'winter-hare', 'thimblewick-candle-kiosk', 'quickpost'],
  },
  xinagaom: {
    name: 'Xinagaom',
    summary:
      'The snow and the chain of lights from Leinum continue unbroken into war-torn Xinagaom. Paper lanterns hang under broad tiled eaves. Beyond the plum trees, screens patched with old maps close the open fronts of burnt houses.',
    secret:
      'Put the map scraps from the Burnt Quarter together against a lit screen. Pinholes trace a sheltered route from the Plum Shrine to a shuttered infirmary where the winter medicine is still waiting for collection.',
    landmarks: ['Paper Lantern Gate', 'The Burnt Quarter', 'Plum Shrine'],
    extras: ['orchard-bell-infirmary', 'willow-cloister', 'madder-house', 'snowshoe', 'paper-sky'],
  },
  satus: {
    name: 'Satus',
    summary:
      'Snow blows over the walls of Satus, a poor town on a mountain summit. At the gate there is always a bowl of soup and a place by the fire for a stranger. A colossal monument in the shape of a broken sword stands embedded in the peak.',
    secret:
      'An old custom gives the first bowl of soup to the Broken Sword. This morning the broth drained into a crack and a warm draught came back up, carrying the sound of a crowded supper hall.',
    landmarks: ['The Broken Sword', 'Soup Gate', 'The Common Hearth'],
    extras: ['blackcap', 'greywreath-monuments', 'half-loaf', 'mile-zero', 'shale-sleep'],
  },
  lilium: {
    name: 'Lilium',
    summary:
      'At dusk fairies fly the length of each street in Lilium, touching a spark to the crystals set into the white stone houses. Light climbs from window to window until the whole city shines around a single dark tower at its centre.',
    secret:
      'A stall at Fairy Market sells a night’s darkness in a jar. Open it on Crystal Walk and the glow fades just enough to see the moving outline of the tower door. Catch it before the fairies relight the street.',
    landmarks: ['Crystal Walk', 'The Dark Tower', 'Fairy Market'],
    extras: ['fairy-supper', 'veiltower', 'moonblind-arcana', 'blue-fire', 'rainbell-flower-house'],
  },
  vernie: {
    name: 'Vernie',
    summary:
      'Vernie’s schools of magic advertise their evening classes on the sides of passing trams. The coastal line runs from the wealthy western crescents to the crowded slums of the east. Watchtowers overlook both halves of the city and the sea beyond.',
    secret:
      'The watchtowers have been recording a second tram on the east line after midnight. An expired student pass buys a seat. The last stop is a classroom full of wet charts from the Drowned Eye.',
    landmarks: ['West College', 'East Rookery', 'The Watchtowers'],
    extras: ['joined-moons', 'cloud-academy', 'ninth-orbit', 'last-penny', 'birdsong-house', 'missing-floor'],
  },
  purlpurn: {
    name: 'Purlpurn',
    summary:
      'At street level Purlpurn is an ordinary castle town with a market square and a good many cider carts. Look up through the warm autumn haze and there is a second town of treehouses, with suspended bridges swaying among the copper leaves.',
    secret:
      'The old charter grants free passage under the shadow of the High Walk. At noon a new bridge casts a narrow path through the toll orchard. A string of cider carts is waiting to test the law.',
    landmarks: ['Chestnut Keep', 'Amber Treehouses', 'The High Walk'],
    extras: ['pippin-press', 'orchard-rest', 'cinder-apiary', 'under-apple-hill', 'lanternwake-fair'],
  },
  nym: {
    name: 'Nym',
    summary:
      'A ticket to Nym gets you as far as the island landing. The rest of Nym is a scattering of little towns tucked into the snowy mountains, each with a different pattern of bells to call its sledges home.',
    secret:
      'A brass cylinder in the guides’ lodge plays the bell calls for four towns. Only three appear on the sledge timetable. Sound the fourth call at the Saddle to hear an answer from beneath the glacier.',
    landmarks: ['Kettle Bay', 'The Saddle', 'Snowcap'],
    extras: ['whitepass-guides', 'snow-pass', 'icefold', 'bell-below', 'depths-stillwinter'],
  },
  zenopolitan: {
    name: 'Zenopolitan',
    summary:
      'Docks reach out from the tropical beaches of Zenopolitan, an island where beastfolk live in the shade of great banyans. They can ask sea creatures how the channels have shifted overnight. Usually they alone can sail a ship safely into port.',
    secret:
      'The turtles refuse to describe one channel until a promise is kept. A brass plaque under the Talking Docks pledges the whole beach to them for one moon each year. Tonight the first eggs are due to hatch under a cargo shed.',
    landmarks: ['Turtle Beach', 'The Talking Docks', 'Banyan Grove'],
    extras: ['leadline-lodge', 'aurora-reef', 'tallow-rope-and-sail', 'gulls-share', 'white-wing'],
  },
  dashnormantica: {
    name: 'Dashnormantica',
    summary:
      'Only Kana outpaces Dashnormantica in industry. Here the ironworks and open-air forges spread across one vast yard, with trains threading between the furnaces on rails that run straight to the docks. A ring of smaller settlements empties into the yard at the shift whistle.',
    secret:
      'Every payday an extra wagon of wages leaves the Switchyard for a settlement struck from the rolls. The rails end at Iron Quay. Look under the wharf at low tide for the steam ferry that takes the wagon whole.',
    landmarks: ['The Open Forges', 'Switchyard', 'Iron Quay'],
    extras: ['coalheart', 'salt-rivet', 'coppervein-quarry', 'malt-and-marrow', 'high-tide', 'depths-twelve-chimes'],
  },
  'sky-tower': {
    name: 'The Sky Tower',
    summary:
      'At the northern edge of Kana a dungeon rises straight up into the clouds. Its lowest hall is a railway platform. Far above the berth where the mail plane ties up, a vast weather clock turns against the sky.',
    secret:
      'The Seventh Hand writes departure dates in mist and frost. Stop it at the date on the ticket and a window in the Rime Pocket thaws for one minute. The winter garden on the fifth floor has a perfect view.',
    landmarks: ['Platform Zero', 'The Kite Berth', 'The Seventh Hand'],
    extras: ['sky-skein', 'starwell-observatory', 'asterglass', 'last-constellation'],
  },
  'drowned-eye': {
    name: 'The Drowned Eye',
    summary:
      'Northwest of Vernie a round hole opens straight down through the sea. Fish swim past on the other side of a sheer wall of water. A spiral descent leads past a glass lecture hall to an observatory in the depths of the dungeon.',
    secret:
      'Lower a blank sounding chart from the rim on a brass line. It comes back pricked with stars. Held against the ceiling of the Inverted Sky, the holes reveal a fresh set of soundings below the observatory floor.',
    landmarks: ['The Sounding Ring', 'The Glass Lecture', 'The Inverted Sky'],
    extras: ['blue-archive', 'brine-vows', 'blacktide', 'tide-and-quill', 'depths-brineglass'],
  },
  'great-scar': {
    name: 'The Great Scar',
    summary:
      'A single cut of a giant sword split the land from Graindonedain south past Ahenia. From the lip of the colossal rift you can match each band of stone to its twin on the opposite wall. Far below, the two edges vanish into haze.',
    secret:
      'The survey camp has two photographs taken a week apart from the same tripod. Line up the bridge towers and the far cliff has moved by the width of a boot. A fresh set of prints crosses the gap in midair.',
    landmarks: ['The First Cut', 'The Hanging Span', 'Survey Camp'],
    extras: ['scarlet-rift', 'painted-canyon', 'switchback', 'echo-pit', 'meridian-society'],
  },
};

// Search terms only. Keep the spelling used on the atlas in the display name.
export const steamAliases = {
  kana: ['steampunk', 'airplanes', 'railroads', 'frozen corner'],
  graindonedain: ['elven city', 'crystal palace', 'treetop bridges'],
  granda: ['holiday resort', 'vacation spot', 'volcano castle'],
  ahenia: ['alhenia', 'walled town'],
  akhmedella: ['lower city', 'upper city', 'golden palace'],
  'holy-city': ['canal city', 'sun cathedral'],
  'city-of-rain': ['rain city', 'Victorian London', 'clock towers'],
  'city-of-blood': ['blood city', 'dark steel', 'crime capital'],
  leinum: ['snow lights', 'log cottages'],
  xinagaom: ['xinagoam', 'paper lanterns', 'war torn'],
  satus: ['sword monument', 'snowy mountaintop'],
  lilium: ['fairies', 'white city', 'black tower'],
  vernie: ['magic schools', 'eastern slums', 'western district'],
  purlpurn: ['autumn town', 'tree houses', 'hanging bridges'],
  nym: ['mountain villages', 'snow island'],
  zenopolitan: ['beast folk', 'sea creatures', 'tropical harbour'],
  dashnormantica: ['industrial city', 'iron works', 'rail yard'],
  'sky-tower': ['sky dungeon', 'northern spire'],
  'drowned-eye': ['sea dungeon', 'hole in the ocean'],
  'great-scar': ['great rift', 'sword cut', 'chasm'],
};
