import { roadside, city, adventurer, pirate } from './taproom-maps-roads.mjs';
import { elven, beastfolk, dwarven, orcish } from './taproom-maps-halls.mjs';
import { tea, hookah } from './taproom-maps-gardens.mjs';
import { steam, syndicate, vampire } from './taproom-maps-districts.mjs';
import { hotel, seaside } from './taproom-maps-hotels.mjs';

// Keep the same keys and order as the hospitality menu in decor-themes.
export const taproomMaps = [
  roadside, city, adventurer, pirate, elven, beastfolk, dwarven, orcish,
  tea, hookah, steam, syndicate, vampire, hotel, seaside,
];
