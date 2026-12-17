// Sprite IDs are saved in campaigns. Preserve the original portrait indices 0–15.
// Only a number is shared with the table, never a source stat block.
const sheets = ['kin', 'animals', 'monsters', 'wonders', 'homestead', 'lineages'];
export const playerFace = (n) => Number.isInteger(n) && ((n >= 0 && n < 52) || (n >= 196 && n < 232));
export const allFaces = 16 + sheets.length * 36;
export const characterImage=e=>e.sheetPortrait || e.portrait || e.beyondPortrait;
export const faceIndex = (e) =>
  Number.isInteger(e?.face) && e.face >= 0 && e.face < allFaces ? e.face : null;
export function sprite(e) {
  const n = faceIndex(e);
  if (n == null) return null;
  const count = n < 16 ? 4 : 6;
  const item = n < 16 ? n : (n - 16) % 36;
  const file = n < 16 ? 'people' : sheets[Math.floor((n - 16) / 36)];
  return { src: '/art/' + file + '.png', count, x: item % count, y: Math.floor(item / count) };
}
