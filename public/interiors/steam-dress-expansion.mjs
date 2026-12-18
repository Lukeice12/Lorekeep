import { makeDistrict } from './district-plans.mjs';
import { townStyle } from './steam-dress-palettes.mjs';
import { dressSteamRoom } from './steam-dress-rooms.mjs';
import { dressExpansionStreet } from './steam-dress-expansion-streets.mjs';

// Extra catalogue addresses, and trades that differ from the use of the
// same building in a named city. For instance, the Palace of Bells here
// hosts the royal court, while Kana reuses the plan for a railway hall.
const scene = (type,feature,goods,work) => ({type,feature,goods,work});
const shop = trade => ({trade,...scene('shop','trade-'+trade+'-display','trade-'+trade+'-wares','trade-'+trade+'-work')});
const ground = {
  'red-saffron-exchange':scene('shop','home-spice-shelf','transit-spices','city-market-scale'),
  'salt-and-cleaver':shop('butcher'),
  marmalade:scene('tea','home-pastry-case','home-breakfast','home-rolling-pin'),
  'gull-window':scene('house','home-corner-settee','home-oysters','city-entertainment-paintings'),
  'pennywash-court':scene('house','home-laundry-basket','home-mending','home-washboard'),
  'three-furrows':scene('house','home-churn','home-cheese-fruit','field-grain-sacks'),
  'oarlock-houseboat':scene('house','home-potbelly','city-harbour-ropes','city-harbour-anchor'),
  'kiln-and-kestrel':scene('shop','city-nobles-vase','field-broken-pot','city-industrial-workbench'),
  'silent-chime':scene('factory','transit-crucible','city-industrial-toolbox','transit-mould'),
  'malt-and-marrow':scene('ale','home-beer-cellar','home-bar-mugs','home-bar-pumps'),
  'regents-garden':scene('court','city-nobles-planter','home-punch','city-nobles-birdbath'),
  'sunspoke-sanctuary':scene('shrine','city-religion-prayer','city-religion-incense','city-religion-lectern'),
  'thornbar-manor':scene('court','city-financial-council','field-orders','city-military-shield'),
  'shale-sleep':scene('hotel','home-potbelly','home-stew','home-key-rack'),
  'drum-thistle':scene('stage','home-orchestra','trade-music-wares','city-entertainment-drums'),
  'saffron-moon':scene('tea','home-salon-booth','home-cold-tea','home-backgammon'),
  'palace-of-bells':scene('court','city-nobles-portrait','home-invitation','city-financial-council'),
  'cinder-ring':scene('stage','city-military-training','field-medical','city-entertainment-tickets'),
  'keystone-yard':scene('factory','city-industrial-bricks','field-hammer','city-industrial-workbench'),
  'leadline-lodge':scene('dock','trade-cartography-display','trade-cartography-wares','transit-helm'),
  'lantern-and-leash':shop('leatherworker'),
  'herring-den':shop('fishmonger'),
  blacktide:scene('magic','glow-beacon','trade-cartography-wares','city-academia-telescope'),
  wrenwick:scene('magic','trade-potions-display','trade-potions-wares','trade-alchemy-work'),
  'veiled-choir':scene('shrine','city-religion-confessional','city-religion-roses','city-religion-reliquary'),
};
const otherStoreys = {
  'The upstairs rooms':scene('loft','home-drawers','home-breakfast','home-laundry-basket'),
  'The north light':scene('suite','city-entertainment-paintings','city-entertainment-palette','city-nobles-portrait'),
  'Inspection gallery':scene('factory','city-industrial-workbench','field-orders','city-industrial-toolbox'),
  'Winter conservatory':scene('court','home-potted-palm','wild-elven-star-lilies','city-nobles-planter'),
  'Tower walk':scene('watch','city-military-table','field-war-map','city-military-weapon-rack'),
  'Spring baths':scene('spa','home-towel-stand','home-soap-tray','home-curtain'),
};

// Only fresh catalogue choices pass through here. Saved and blank districts
// retain their own objects. Both the single and bulk previews use this path.
export function makeExpansion(campaign,origin,key,options) {
  const plan=makeDistrict(key,options);
  const city=origin.locationId && campaign.entries.find(e=>e.id===origin.locationId && e.type==='location');
  const slug=city?.atlasKey?.startsWith('steam-') && city.atlasKey.slice(6);
  const s=slug && townStyle(slug);
  if (!s?.region) return plan;
  dressExpansionStreet(plan.floors[0],key,s);
  for (const f of plan.floors.slice(1)) {
    const section=f.name.split(' · ')[1];
    const brief=section ? otherStoreys[section] : ground[f.addressKey];
    dressSteamRoom(plan,f,slug,brief,{landmarks:false});
  }
  return plan;
}
