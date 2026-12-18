import { floor, makePlan } from './model.mjs';
import { drawing, polar, regular } from './reaches-drawing.mjs';
import { buildTower } from './steam-depth-tower.mjs';
import { dressSteamDepths } from './steam-dress-depths.mjs';
import { buildEye } from './steam-depth-eye.mjs';

// Each level has its own editable geometry. The two shafts share a centreline
// so that stairs and the corresponding return landings can occupy the same tile.
const side = 60;
const key = (o, name, note) => Object.assign(o, { name, note });
const inlay = o => Object.assign(o, { layer:'indoor' });

function drawLevel(level, ground, brief) {
  const d = drawing(level);
  Object.assign(d.rect(ground, 30, 30, side, side), {
    layer:'ground', locked:true, name:level.name, note:brief,
  });
  const gate = (x, y, angle = 0, width = 3.2, arch = true) =>
    Object.assign(d.door(x, y, angle, width), arch ? {arch:true} : {doorState:'open'});
  const hall = (name, style, l, t, r, b) => d.room(name, style, (l+r)/2, (t+b)/2, r-l, b-t);
  // Radius is the distance to the middle of a flat face. Keeping every
  // opening on a face lets door and vision calculations use the same cuts.
  function drum(name, style, x, y, radius, exits = [], windows = [], sides = 8) {
    const points = regular(x, y, radius / Math.cos(Math.PI/sides), sides, -180/sides);
    const deck = inlay(d.poly(style, points));
    deck.name = name;
    for (const [i, p] of points.entries()) d.wall(p, points[(i+1)%sides]);
    for (const a of exits) gate(...polar(x, y, radius, a), a+90);
    for (const a of windows)
      d.window(...polar(x, y, radius, a), a+90, Math.min(4, radius * Math.tan(Math.PI/sides) * 1.5));
    return deck;
  }
  function span(p, q, width = 4, style = 'boardwalk') {
    const deck = Object.assign(inlay(d.line(style, width, p, q)), { structure:'bridge', walkable:true });
    for (const sign of [-1,1]) {
      const offset = point => polar(...point, sign * width/2, deck.angle+90);
      Object.assign(d.wall(offset(p), offset(q), .25), { blocksSight:false, cover:'half' });
    }
    return deck;
  }
  return { ...d, level, key, gate, hall, drum, span, inlay };
}

export function makeSteamDungeon(slug, locationId, name, {decorate=true}={}) {
  const sky = slug === 'sky-tower';
  if (!sky && slug !== 'drowned-eye') throw Error('Unknown dungeon ' + slug);
  const {plan} = makePlan('blank', name || (sky ? 'The Sky Tower' : 'The Drowned Eye'), side, side, locationId, false);
  function deck(title, ground, brief) {
    const level = floor(title);
    plan.floors.push(level);
    return drawLevel(level, ground, brief);
  }
  function passage(from, to, x, y, asset = 'spiral-stairs', angle = 0) {
    function end(a, b, up) {
      Object.assign(a.put(asset, x, y, angle + (up ? 0 : 180), 1.25), {
        name:(up ? 'Up to ' : 'Down to ') + b.level.name, toFloor:b.level.id,
      });
    }
    end(from, to, sky);
    end(to, from, !sky);
  }
  plan.floors.length = 0;
  if (sky) buildTower(deck, passage);
  else buildEye(deck, passage);
  if (decorate) dressSteamDepths(plan,slug,'steam-'+slug);
  return plan;
}
