// A small broad phase shared by canvas lighting and the exact sight tests.
// Large footprints are kept in a side list, never expanded over a whole map.
export function nearbyIndex(items, bounds, size = 8) {
  const bins = new Map(), large = [];
  const rows = items.map(item => ({ item, box: bounds(item) }));
  if (rows.length >= 24) for (const row of rows) {
    const [l, t, r, b] = row.box.map(v => Math.floor(v / size));
    if ((r - l + 1) * (b - t + 1) > 64) { large.push(row); continue; }
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) {
      const key = y * 2048 + x;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(row);
    }
  }
  return (left, top, right, bottom) => {
    const l = Math.floor(left / size), t = Math.floor(top / size);
    const r = Math.floor(right / size), b = Math.floor(bottom / size);
    const output = [];
    const include = ({item, box}) => {
      if (box[0] <= right && box[1] <= bottom && box[2] >= left && box[3] >= top)
        output.push(item);
    };
    if (!bins.size || (r - l + 1) * (b - t + 1) >= bins.size) rows.forEach(include);
    else {
      const seen = new Set();
      for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) {
        const bin = bins.get(y * 2048 + x);
        if (!bin) continue;
        for (const row of bin) if (!seen.has(row)) {
          seen.add(row);
          include(row);
        }
      }
      large.forEach(include);
    }
    return output;
  };
}
export const edgeBounds = ([ax, ay, bx, by]) => [
  Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by),
];
export const lampBounds = ({x, y, r}) => [x - r, y - r, x + r, y + r];

// A fitting centred exactly on masonry must still belong to ONE side. Use
// the face of the room when one exists, otherwise the fitting's local front.
export function mountedLamp(lamp, edges, rooms) {
  let x = lamp.x, y = lamp.y;
  for (const [ax, ay, bx, by] of edges) {
    if (x < Math.min(ax, bx) - 1e-6 || x > Math.max(ax, bx) + 1e-6 ||
        y < Math.min(ay, by) - 1e-6 || y > Math.max(ay, by) + 1e-6) continue;
    const dx = bx - ax, dy = by - ay, size = Math.hypot(dx, dy);
    if (!size || Math.abs((x - ax) * dy - (y - ay) * dx) > 1e-6 * size) continue;
    const nx = -dy / size, ny = dx / size;
    const room = rooms[0];
    const front = lamp.heading + (lamp.cone === 360 ? Math.PI / 2 : 0);
    const dot = room ? (room.x - x) * nx + (room.y - y) * ny :
      nx * Math.cos(front) + ny * Math.sin(front);
    const step = (Math.abs(dot) < 1e-6 ? nx + ny : dot) < 0 ? -.025 : .025;
    x += nx * step;
    y += ny * step;
  }
  return x === lamp.x && y === lamp.y ? lamp : { ...lamp, x, y };
}
