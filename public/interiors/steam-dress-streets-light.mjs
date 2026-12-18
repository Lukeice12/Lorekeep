// Specify the throw on the same grid as the surrounding buildings.
// The light inspector and saved plans use feet.
export function shine(piece, color, squares, brightness, extra = {}) {
  piece.light = { color, radius:squares * 5, brightness, ...extra };
  return piece;
}
export function dusk(piece, color, squares, brightness, extra) {
  return shine(piece, color, squares, brightness, { nightOnly:true, ...extra });
}
export function beam(piece, color, squares, cone, brightness = 90) {
  return dusk(piece, color, squares, brightness, { cone, flicker:0 });
}
export const sides = [-1, 1];
