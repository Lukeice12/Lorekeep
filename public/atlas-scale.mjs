// Coordinates are percentages. The primary map keeps its pack on the
// campaign, while additional maps keep it on their own record.
export const defaultAtlasWidth = 720;
export const reachesWidth = 3600;
export const groundRecord = (c, key = 'main') => (key === 'main' ? c : c.maps?.find((m) => m.id === key));

export function atlasWidth(c, key = 'main') {
  const record = groundRecord(c, key);
  // Player projections carry a numeric scale, never the source map record.
  if (record?.id === 'table' && record.fogged === true && record.mapWidth === reachesWidth)
    return reachesWidth;
  return ['reaches','steam','frontier'].includes(record?.atlasPack) ? reachesWidth : defaultAtlasWidth;
}

export function atlasDistance(a, b, width = defaultAtlasWidth, aspect = 1.5) {
  const milesPerPercent = width / 100;
  return Math.hypot((a.x - b.x) * milesPerPercent, ((a.y - b.y) * milesPerPercent) / aspect);
}
