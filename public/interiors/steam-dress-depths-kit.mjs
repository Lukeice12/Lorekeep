import { prop } from './model.mjs';
import { polar } from './reaches-drawing.mjs';

export const brass = '#ffc56d', frost = '#83deff', pearl = '#b3fff1', sea = '#46dfce',
  violet = '#bc9bff', flame = '#ff8942', rose = '#ff9483';
export const sides = [-1, 1];
export const around = (r, a) => polar(30, 30, r, a);

// Ranges are in feet. The editor and the exploration engine use the same light.
export function light(o, color, radius, brightness = 100, settings) {
  o.light = { color, radius, brightness, ...settings };
  return o;
}

// Retain the indices, IDs and gameplay data of the template. Work only on
// the original fittings, never the pieces added for the new composition.
export function dressing(floor) {
  const original = floor.objects.slice();
  const find = asset => original.filter(o => o.asset === asset);
  const put = (asset, x, y, scale = 1, angle = 0) => {
    const o = prop(asset, x, y, angle, scale);
    floor.objects.push(o);
    return o;
  };
  const art = (materials, fittings = {}) => {
    for (const o of original) {
      if (o.kind === 'floor' || o.kind === 'room') {
        const material = materials[o.style];
        if (material) o.style = typeof material === 'function' ? material(o) : material;
      } else if (o.kind === 'prop' && fittings[o.asset] &&
          !o.structure && !o.name && !o.note && !o.interaction && !o.toFloor && !o.steamLink && !o.destination) {
        const choice = fittings[o.asset];
        // The new coaches are drawn nose-east. The original wagons are
        // nose-north. Exchange the local axes to preserve the occupied area.
        if (o.asset==='cart' || o.asset==='covered-wagon') {
          [o.w,o.h]=[o.h,o.w];
          o.angle-=90;
        }
        o.asset = typeof choice === 'function' ? choice(o) : choice;
      }
    }
  };
  return { find, put, art };
}
