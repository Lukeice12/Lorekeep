// The Long Divide begins with a political geography and an empty gazetteer.
// Keep settlement pins independent of the surveyed land on either continent.
import { createCampaign, id } from './shared.mjs';
import { groundRecord } from './atlas-scale.mjs';

export const frontierName = 'The Long Divide';
export const frontierArt = '/art/frontier.png';
export const isFrontier = (c, mapId = 'main') => groundRecord(c, mapId)?.atlasPack === 'frontier';
export const findFrontier = c => isFrontier(c) ? 'main' : c.maps?.find(m => m.atlasPack === 'frontier')?.id;

// Stable IDs let the atlas follow a renamed kingdom, even if it has no capital.
const charters = [
  ['wintermark', 'Wintermark', 'stag', 'frost',
    'One crown holds the whole northern snow belt, from the western fjords to the Divide. In spring the snowmelt feeds the plains far to the south.'],
  ['blackpine', 'Blackpine', 'tree', 'fern',
    'Pine forests climb the western slopes. The valleys narrow to shaded passes where the snow can last into summer.'],
  ['palomera', 'Palomera', 'sun', 'ochre',
    'A wide river winds through golden prairie. Long stretches of open range lie between its bends and the eastern sea.'],
  ['red-mesa', 'Red Mesa', 'peak', 'ember',
    'Wind and flash floods have cut the southwest into steep red canyons. From the mesa tops, a rider can see the grasslands for miles.'],
  ['larkwater', 'Larkwater', 'ship', 'tide',
    'The western continent ends in a low green coast. Braided rivers shift their channels each spring, moving the best grazing ground with them.'],
  ['silverfell', 'Silverfell', 'peak', 'ink',
    'A deep belt of fir runs from the northwestern peaks down to the great lake. Snow gathers on the high ridges above the timberline.'],
  ['amberleigh', 'Amberleigh', 'bell', 'ochre',
    'The hills in the northeast carry long golden grass and scattered groves. Low saddles lead through them to the lakeshore.'],
  ['rosemere', 'Rosemere', 'tree', 'wine',
    'The largest kingdom in the east fills the land inside the great lake. Flowering woods shelter green valleys, and every river in the kingdom runs down to the same shore.'],
  ['brassrock', 'Brassrock', 'sun', 'ember',
    'Dry gullies and flat-topped ridges run between the southern lakeshore and the open sea. The sandstone turns copper in the last light.'],
  ['willowbend', 'Willowbend', 'moon', 'violet',
    'The rivers of the southeast split into quiet channels beneath thick woods. Beyond the trees, reed beds shelter the mouths of the rivers.'],
];

export function addFrontier(c, image = frontierArt, main = false) {
  if (findFrontier(c)) throw Error('This campaign already has a Long Divide atlas.');
  const kingdoms = charters.map(([id, name, device, colour, summary]) => ({
    id, name, device, colour, summary,
    capital: '', sites: [], relations: [], ruler: '', court: '', motto: '', trade: '', notes: '',
  }));
  const pack = { atlasPack: 'frontier', kingdoms };
  if (main) {
    Object.assign(c, pack, { map: image });
    return 'main';
  }
  const mapId = id();
  (c.maps ??= []).push({ ...pack, id: mapId, name: frontierName, image });
  return mapId;
}

export function frontierCampaign(image = frontierArt, name = frontierName) {
  const c = createCampaign(name, frontierName);
  addFrontier(c, image, true);
  return c;
}
