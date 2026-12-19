import { storefront, barn, windpump, waterTower, headframe, telegraph } from './art-western-town.mjs';
import { corral, hitchingRail, saddleHorse, longhorn, goldPan, hat } from './art-western-ranch.mjs';
import { wantedBoard, swingDoors, rifleRack, whiskeyBar, saloonSign, sheriffSign, bankSign } from './art-western-saloon.mjs';

// Keep these reusable public decorations independent of the DM's map plans.
// The roof prefix also enables address links in both views of the map.
const rows = [
  ['roof-west-storefront', 'False-front store with boardwalk', 8, 5.5, storefront, 'town shop roof sign timber street', 'roof'],
  ['roof-west-barn', 'Red livery barn with cupola', 8, 6, barn, 'stable roof farm ranch horse timber', 'roof'],
  ['west-windpump', 'Prairie windpump', 3.5, 4, windpump, 'windmill farm water ranch iron'],
  ['west-water-tower', 'Open stave water tower', 3.5, 4, waterTower, 'railway train station tank wood water farm'],
  ['west-headframe', 'Gold mine hoist and rails', 4, 4, headframe, 'mining shaft quarry ore industry timber winch'],
  ['west-telegraph', 'Telegraph pole with glass insulators', 1.5, 1.75, telegraph, 'railway street road wire pole timber'],
  ['west-corral', 'Open-gate horse corral', 7, 5, corral, 'ranch stable farm pen fence wood'],
  ['west-hitching-rail', 'Hitching rail with saddle and lasso', 3, 1.25, hitchingRail, 'horse ranch stable street rope leather post'],
  ['west-saddle-horse', 'Saddled chestnut horse', 1.4, 2.8, saddleHorse, 'ranch stable mount animal pony leather cowboy'],
  ['west-wanted', 'Wanted poster board', 2, 1.6, wantedBoard, 'bounty sheriff outlaw town notice paper wood'],
  ['west-swing-doors', 'Swinging saloon doors', 2, 1, swingDoors, 'tavern batwing swing door entrance oak'],
  ['west-rifle-rack', 'Lever-action rifle rack', 2, 1.4, rifleRack, 'gun weapons shop sheriff steel walnut'],
  ['west-whiskey-bar', 'Whiskey counter with brass footrail', 4.5, 1.5, whiskeyBar, 'saloon bar tavern liquor bottles drink whisky wood glass'],
  ['west-saloon-sign', 'Gilt saloon sign', 3, 1.2, saloonSign, 'tavern inn bar shop sign wood', 'sign'],
  ['west-sheriff-sign', 'Sheriff’s star shingle', 1.75, 1.5, sheriffSign, 'jail prison sheriff badge sign law gold', 'sign'],
  ['west-bank-sign', 'Bank sign with golden pillars', 2.5, 1.1, bankSign, 'shop money sign wood brass', 'sign'],
  ['west-longhorn', 'Sun-bleached longhorn skull', 1.8, 1, longhorn, 'cattle ranch desert bones bone horn', 'detail'],
  ['west-gold-pan', 'Prospector’s pan and pick', 1.3, 1.2, goldPan, 'mine mining nuggets river tools metal gold', 'detail'],
  ['west-hat', 'Cowboy hat with star concho', 1.1, .9, hat, 'ranch saloon hat brim leather', 'detail'],
];

export const westernArt = rows.map(([id,name,w,h,draw,tags,kind]) => ({
  id, name, w, h, draw, category:'Western frontier',
  tags:['western','frontier',...tags.split(' ')],
  layer:kind === 'detail' || kind === 'sign' ? 'detail' : 'prop',
  // A sign is painted after the storefront in the same pass, while the
  // sign itself remains a movable detail with no roof or doorway rules.
  ...(kind === 'sign' ? {layerId:'roofs'} : {}),
  ...(kind === 'roof' ? {structure:'roof',role:'roof',elevation:10} : {}),
}));
