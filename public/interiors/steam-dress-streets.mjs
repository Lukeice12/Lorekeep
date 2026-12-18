import { catalog, prop } from './model.mjs';
import { coastStreets } from './steam-dress-streets-coasts.mjs';
import { industryStreets } from './steam-dress-streets-industry.mjs';
import { gardenStreets } from './steam-dress-streets-gardens.mjs';
import { winterStreets } from './steam-dress-streets-winter.mjs';

const streets = { ...coastStreets, ...industryStreets, ...gardenStreets, ...winterStreets };
const regionalKey = { 'holy-city':'holy', 'city-of-rain':'rain', 'city-of-blood':'blood' };

// Dress a fresh street while its original landmarks, lots and fixtures are
// still in place. Selectors never see pieces appended by the scene itself.
export function dressSteamStreet(plan, slug) {
  const objects = plan.floors[0].objects;
  const original = objects.slice();
  const local = key => key.startsWith('@') ? 'realm-' + (regionalKey[slug] || slug) + '-' + key.slice(1) : key;
  const all = asset => original.filter(o => o.asset === asset);
  const named = name => original.find(o => o.name === name && o.kind === 'prop');
  const surfaces = original.filter(o => o.kind === 'floor');

  // Sizes in these scenes are widths in street squares. Retain the art's
  // aspect ratio. Roof changes keep the *exact* original doorway footprint.
  function put(key, x, y, width, angle = 0) {
    const asset = local(key);
    const piece = prop(asset, x, y, angle, width / catalog.get(asset).w);
    objects.push(piece);
    return piece;
  }
  function change(piece, key, width, angle = piece.angle) {
    piece.asset = local(key);
    const meta = catalog.get(piece.asset);
    if (width) {
      piece.w = width;
      piece.h = width * meta.h / meta.w;
    }
    piece.angle = angle;
    if (meta.structure === 'roof') {
      piece.structure = 'roof';
      piece.elevation = meta.elevation;
    }
    return piece;
  }
  function roofs(changes) {
    for (const [name,key] of Object.entries(changes)) change(named(name), key);
  }
  function pave(styles) {
    for (const o of surfaces) if (styles[o.style]) o.style = styles[o.style];
  }
  function redress(changes) {
    for (const o of original) {
      const key = changes[o.asset];
      if (!key) continue;
      const meta = catalog.get(local(key));
      change(o, key, Math.min(o.w, o.h * meta.w / meta.h));
    }
  }
  function items(...rows) {
    for (const row of rows) put(...row);
  }
  // The floor already carries movement and elevation. Lay the board and
  // rope engraving along the existing span without a second walk surface.
  // Use several sections on long crossings to avoid stretching the planks.
  function decking(span, key) {
    const asset = local(key), meta = catalog.get(asset);
    const n = Math.max(1, Math.round(span.w / span.h * meta.h / meta.w));
    const t = span.angle * Math.PI / 180;
    for (let i=0; i<n; i++) {
      const offset = ((i+.5)/n-.5)*span.w;
      const x = span.x + offset*Math.cos(t), y = span.y + offset*Math.sin(t);
      const {structure, elevation, walkable, ...piece} = prop(asset, x, y, span.angle);
      objects.push({...piece, w:span.w/n, h:span.h, layerId:'path'});
    }
  }
  // The original porch lantern sits on the left. The right pier is clear
  // for a shop sign or a guild pennant. Rotate with north-facing lots.
  function signs(entries, width = 2.8) {
    for (const [name,trade] of Object.entries(entries)) {
      const o = named(name);
      const t = o.angle * Math.PI / 180, u = o.w * .29, v = o.h / 2 + width * .59;
      put(trade.startsWith('@') ? trade : 'trade-' + trade + '-sign',
        o.x + Math.cos(t)*u - Math.sin(t)*v, o.y + Math.sin(t)*u + Math.cos(t)*v, width, o.angle);
    }
  }
  streets[slug]({all,named,surfaces,put,items,change,redress,roofs,pave,signs,decking});
  return plan;
}
