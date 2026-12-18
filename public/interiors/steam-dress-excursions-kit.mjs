// Coordinates are in the original template's five-foot squares. The optional
// scale and rotation apply only to new pieces, never an existing footprint.
export function scene(lamp, accent, surfaces, fittings, ...pieces) {
  return { lamp: 'glow-' + lamp, accent, surfaces, fittings, pieces };
}
export const pair = (asset, x1, x2, y, scale = 1) => [[asset, x1, y, scale], [asset, x2, y, scale]];
export const ring = (asset, x, y, radius, count, scale = 1, start = 0) =>
  Array.from({length:count}, (_,i) => {
    const a = (start + i*360/count) * Math.PI/180;
    return [asset, x + Math.sin(a)*radius, y - Math.cos(a)*radius, scale];
  });
// A fixed beam for a stage, lighthouse or watchtower. Direction is relative
// to the art and reach is in feet, just like the lighting inspector.
export const beam = (asset, x, y, direction, radius, cone, color, scale = 1) =>
  [asset, x, y, scale, 0, {direction, radius, cone, color, flicker:0}];
