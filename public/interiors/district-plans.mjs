import { makePlan, templates } from './model.mjs';
import { connectRoof } from './large-towns.mjs';
import { drawDistrict, width, height } from './district-art.mjs';
import { market, commercial, residential, docks } from './district-art-trade.mjs';
import { artisans, gardens, temple, noble } from './district-art-gardens.mjs';
import { arcane, military, slums, entertainment } from './district-art-night.mjs';

const layouts = [
  market, commercial, residential, docks, artisans, gardens, temple, noble,
  arcane, military, slums, entertainment,
];
const interiors = new Map(templates.filter(t => t[4] === 'Interiors').map(t => [t[0], t]));
export const districtTypes = layouts.map(({ key, name, title, description, asset, sites }) =>
  ({ key, name, title, description, asset, buildings: sites.length }));

export function makeDistrict(key, { name, locationId = '', seed = '', overviewOnly = false } = {}) {
  const layout = layouts.find(d => d.key === key);
  if (!layout) throw Error('Choose a district type.');
  const { plan } = makePlan('blank', name?.trim() || layout.title, width, height, locationId, false);
  const street = plan.floors[0];
  street.name = 'District streets';
  for (const { key, roof } of drawDistrict(street, layout, seed)) {
    const [, title, description, , , type] = interiors.get(key);
    roof.name = title;
    if (overviewOnly) continue;
    // Each address gets an isolated copy of the complete building, including
    // upstairs and cellar links. No resident records are created.
    const interior = makePlan(key, title, width, height, locationId, false).plan;
    connectRoof(roof, street, interior, key, (type ? type + ' · ' : '') + description);
    plan.floors.push(...interior.floors);
  }
  return plan;
}
