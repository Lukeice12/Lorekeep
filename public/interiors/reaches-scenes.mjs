import { makePlan, mapSize } from './model.mjs';
import { wintercrown, bellspire } from './reaches-cities.mjs';
import { glassKeep } from './reaches-keep.mjs';
import { treehouses, caravan } from './reaches-dwellings.mjs';
import { bridge } from './reaches-spans.mjs';
import { timberTown, farm } from './reaches-fields.mjs';

// Only instantiate the site the DM has entered. The caller owns the atlas
// reference and sharing state, just as it does for a normal catalogue plan.
export function makeReachScene(site, locationId, name = site.name) {
  const options = {site, locationId, name};
  if (site.kind === 'bridge') return bridge(options);
  if (site.key === 'reach-glass-keep') return glassKeep(locationId, name);
  if (site.region === 'heart' && site.hub) return wintercrown(options);
  if (site.region === 'west' && (site.hub || site.kind === 'treehouse')) return treehouses(options);
  if (site.region === 'north' && (site.hub || site.kind === 'convoy')) return caravan(options);
  if (site.region === 'south' && site.hub) return bellspire(options);
  if (site.region === 'east' && (site.hub || ['town','village'].includes(site.kind))) return timberTown(options);
  if (site.kind === 'farm') return farm(options);
  return makePlan(site.template, name, ...mapSize(site.template), locationId, false).plan;
}
