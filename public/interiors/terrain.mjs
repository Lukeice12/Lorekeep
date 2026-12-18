import { underpaint, outdoorTile, grassTufts, rockChips } from './outdoor-tiles.mjs';
import { materials } from './materials.mjs';
import { hallTile } from './material-halls.mjs';

// Free-form floor patches use fractional vertices, so edit, copy and rotation retain the original contour.
export function polygon(points) {
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1]);
  const ax = Math.min(...x),
    ay = Math.min(...y);
  const w = Math.max(...x) - ax,
    h = Math.max(...y) - ay;
  if (points.length < 3 || w < 0.05 || h < 0.05) return null;
  const unit = (d, s) => Math.round((d / s) * 1e5) / 1e5;
  return {
    x: ax + w / 2,
    y: ay + h / 2,
    w,
    h,
    outline: points.map(([x, y]) => [unit(x - ax, w), unit(y - ay, h)]),
  };
}
export function inContour(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i],
      [c, d] = points[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}
// Trace closed wall faces in both directions. An open run of walls never floods the rest of the map.
export function wallFace(objects, point) {
  const vertices = new Map(),
    edges = [];
  const vertex = (x, y) => {
    const k = Math.round(x * 1000) + ':' + Math.round(y * 1000);
    if (!vertices.has(k)) vertices.set(k, { x, y, links: [] });
    return vertices.get(k);
  };
  for (const w of objects) {
    if (w.kind !== 'wall' || w.hidden) continue;
    const r = (w.angle * Math.PI) / 180,
      dx = (Math.cos(r) * w.w) / 2,
      dy = (Math.sin(r) * w.w) / 2;
    const a = vertex(w.x - dx, w.y - dy),
      b = vertex(w.x + dx, w.y + dy);
    if (a !== b) edges.push([a, b]);
  }
  // Split at wall endpoints, including T junctions. No work on decorative objects.
  for (const [a, b] of edges) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy);
    const distance = (p) => ((p.x - a.x) * dx + (p.y - a.y) * dy) / len;
    const nodes = [a, b];
    if (vertices.size <= 2048)
      for (const p of vertices.values()) {
        if (p === a || p === b || distance(p) <= 0 || distance(p) >= len) continue;
        if (Math.abs((p.y - a.y) * dx - (p.x - a.x) * dy) < 0.001 * len) nodes.push(p);
      }
    nodes.sort((l, r) => distance(l) - distance(r));
    for (let i = 1; i < nodes.length; i++) {
      const u = nodes[i - 1],
        v = nodes[i];
      if (!u.links.includes(v)) {
        u.links.push(v);
        v.links.push(u);
      }
    }
  }
  for (const v of vertices.values()) {
    const angle = (p) => Math.atan2(p.y - v.y, p.x - v.x);
    v.links.sort((a, b) => angle(a) - angle(b));
    v.seen = new Set();
  }
  let best,
    smallest = Infinity;
  for (const a of vertices.values())
    for (const b of a.links) {
      let u = a,
        v = b,
        area = 0;
      const path = [];
      while (!u.seen.has(v)) {
        u.seen.add(v);
        path.push([u.x, u.y]);
        area += u.x * v.y - u.y * v.x;
        const n = v.links.length;
        [u, v] = [v, v.links[(v.links.indexOf(u) + n - 1) % n]];
      }
      if (area > 0.05 && area < smallest && path.length <= 1024 && inContour(path, point.x, point.y)) {
        best = path;
        smallest = area;
      }
    }
  return best && polygon(best);
}
export function ellipse(cx, cy, rx, ry) {
  return Array.from({ length: 40 }, (_, i) => {
    const t = (i * Math.PI) / 20;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  });
}
// Smooth the centreline twice, then offset along its normals for a continuous strip of ground.
export function ribbon(width, points) {
  let path = points;
  for (let j = 0; j < 2; j++) {
    const next = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [a, b] = path[i];
      next.push([(x * 3 + a) / 4, (y * 3 + b) / 4], [(x + a * 3) / 4, (y + b * 3) / 4]);
    }
    next.push(path.at(-1));
    path = next;
  }
  function edge(dir) {
    return path.map(([x, y], i) => {
      const [a, b] = path[i - 1] || path[i],
        [c, d] = path[i + 1] || path[i];
      const factor = (dir * width) / 2 / (Math.hypot(c - a, d - b) || 1);
      return [x + (b - d) * factor, y + (c - a) * factor];
    });
  }
  return [...edge(1), ...edge(-1).reverse()];
}

export const terrainColors = {
  ...Object.fromEntries([...materials.values()].filter(m => !m.outdoor).map(m => [m.id, '#' + m.palette[1]])),
  gloom: '#24222a',
  grass: '#6e8644',
  pine: '#3a6543',
  field: '#b79b50',
  water: '#348c97',
  deepwater: '#20566c',
  dirt: '#a5784c',
  cobble: '#797675',
  gravel: '#70665b',
  snow: '#cedeeb',
  ice: '#79b5ca',
  dune: '#dfba78',
  lava: '#a33b1d',
  swamp: '#4a6755',
  clay: '#b8613f',
};
const TAU = Math.PI * 2;

function ripples(ink, key) {
  const { g, n, rand, at, tone, dot, line, pick } = ink;
  const deep = key === 'deepwater', marsh = key === 'swamp';
  for (let i = 0; i < (marsh ? 106 : 168); i++) {
    const x = rand() * n, y = rand() * n;
    const spread = 4 + rand() ** 2 * (deep ? 18 : 13);
    const bend = 1.2 + rand() * 2.8;
    const color = marsh ? '#cce0ab47' : deep ? '#98d6e36b' : '#dbfffa86';
    at(x, y, spread + 10, tone(x, y) * 0.34, () => {
      g.beginPath();
      g.moveTo(-spread, 0);
      g.quadraticCurveTo(-spread * 0.21, bend * 1.29, spread * 0.45, 0.4);
      g.lineTo(spread, -0.3);
      g.quadraticCurveTo(0, bend * 2.8, -spread, 0);
      g.fillStyle = deep ? '#09223d69' : '#0a39454b';
      g.fill();
      g.beginPath();
      g.moveTo(-spread * 0.86, -0.4);
      g.quadraticCurveTo(-spread * 0.18, bend, spread * 0.46, 0.2);
      g.strokeStyle = color;
      g.lineWidth = 0.73 + rand() * 0.71;
      g.stroke();
      if (rand() < 0.35) {
        line(color, 1, -spread * 0.3, -3, spread * 0.39, -3.2);
        dot(spread * 0.63, -3.3, 1.34, 0.62, color);
      }
    });
  }
  if (!marsh) {
    // A few eddies break up the straight lines of the current.
    for (let i = 0; i < 16; i++) at(rand() * n, rand() * n, 25, rand() * 0.25, () => {
      for (let j = 0; j < 3; j++) {
        const r = 5 + j * 7;
        g.beginPath();
        g.ellipse(0, 0, r, r * 0.41, 0, 0.35 + j, 4.3 + j);
        g.strokeStyle = deep ? '#91d8ea48' : '#c7fffa6e';
        g.lineWidth = 0.88;
        g.stroke();
      }
    });
    return;
  }
  // Rafts of duckweed, scattered lily pads and reflected reed tips.
  for (let i = 0; i < 155; i++) {
    const x = rand() * n, y = rand() * n;
    if (tone(x, y) < 0.055) continue;
    at(x, y, 23, rand() * TAU, () => {
      for (let j = 0; j < 9; j++) {
        const r = rand() * 2.2 + 0.41;
        dot((rand() - 0.5) * 26, (rand() - 0.5) * 21, r, r * 0.82, pick(['#9ca8489e', '#97b856ad', '#4d6637bf']));
      }
      if (i % 3) return;
      const r = 4 + rand() * 5;
      dot(1, 1.2, r, r, '#102c2778');
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r, 0.24, TAU - 0.24);
      g.closePath();
      g.fillStyle = pick(['#769141', '#88a54b', '#607e40']);
      g.fill();
      for (let j = 1; j < 7; j++) {
        const angle = j * TAU / 7;
        line('#ceda774c', 0.74, 0, 0, Math.cos(angle) * r * 0.89, Math.sin(angle) * r * 0.89);
      }
    });
  }
  grassTufts(ink, 127, 13, ['#b2aa5ec5', '#637533df', '#486331ad', '#9d9a51f0'], true);
}

function fissures(ink, key) {
  const { n, at, rand, line, tone } = ink;
  const frozen = key === 'ice', magma = key === 'lava', clay = key === 'clay';
  const shadow = frozen ? '#2a608b83' : clay ? '#57291c8a' : magma ? '#571c15cb' : '#0e0a13c6';
  const light = frozen ? '#f0ffffc4' : clay ? '#ffb37d6b' : magma ? '#ed592a80' : '#95878346';
  for (let i = 0; i < (frozen ? 30 : clay ? 52 : 98); i++) {
    const x = rand() * n, y = rand() * n;
    if (magma && Math.abs(tone(x, y)) < 0.11) continue;
    const length = frozen ? 78 : clay ? 29 : 45;
    at(x, y, length + 6, rand() * TAU, () => {
      let u = 0, v = 0;
      const path = [u, v];
      const count = 4 + Math.floor(rand() * 4);
      for (let j = 0; j < count; j++) {
        u += (0.36 + rand() * 0.61) * length / count;
        v += (rand() - 0.5) * length / count;
        path.push(u, v);
      }
      const branch = [path[4], path[5], path[4] + 1.46, path[5] + length * 0.11,
        path[4] + length * 0.13, path[5] + length * 0.21 + rand() * 2];
      line(shadow, frozen ? 1.9 : 1 + rand() * 1.5, ...path);
      line(shadow, 1.23, ...branch);
      line(light, frozen ? 1.32 : 0.87, ...path.map((c, i) => c + (i % 2 ? 1.2 : 0.33)));
      line(light, 0.86, ...branch.map((c, i) => c + (i % 2 ? 0.7 : -1)));
    });
  }
}

function frost(ink, ice) {
  const { n, at, g, rand, line, dot, scatter } = ink;
  scatter(774, 1.73, ['#fbffffa2', '#a0b7d060', '#ffffff8a']);
  for (let i = 0; i < (ice ? 72 : 98); i++) {
    const r = 6 + rand() * 18;
    at(rand() * n, rand() * n, r + 4, ice ? -0.53 : rand() * 0.68, () => {
      g.beginPath();
      g.moveTo(-r, 0);
      g.quadraticCurveTo(0, -r * 0.38, r, 0);
      g.quadraticCurveTo(-r * 0.46, -r * 0.22, -r, 0);
      g.fillStyle = ice ? '#eaffff51' : '#7695b838';
      g.fill();
      if (ice || i % 4) return;
      line('#ffffffc7', 0.85, 0, -4.5, 0, 3.9);
      line('#ffffffb5', 0.89, -3.1, 0, 3.3, 0);
      dot(0, 0, 1.4, 1.4, '#ffffffec');
    });
  }
}

function soilDetails(ink, key) {
  const { n, rand, at, line, dot, scatter, tone, pick } = ink;
  const gravel = key === 'gravel', dune = key === 'dune', clay = key === 'clay';
  scatter(1060, 2.47, ['#311d195f', '#fff1bb59', '#784f345d', '#fff2c754']);
  if (gravel) {
    rockChips(ink, 2400, 4.21, ['#99876e', '#766557', '#88725a', '#b1a08a', '#776f69', '#897a72'], true);
  } else if (dune) {
    for (let i = 0; i < 120; i++) {
      const r = 4 + rand() * 19;
      at(rand() * n, rand() * n, r + 3, 0, () => {
        line('#af673a4b', 0.97, -r, 1, -r * 0.2, -1.4, r, 0);
        line('#ffedb76b', 1.15, -r, 2, -r * 0.2, -0.2, r, 1.2);
      });
    }
  } else {
    rockChips(ink, clay ? 75 : 126, 4.2, clay ? ['#a35633', '#d28451', '#bd744a'] : ['#9a7359', '#836348', '#c09465']);
    // Small elongated scuffs and clods in well trodden patches.
    for (let i = 0; i < 316; i++) {
      const x = rand() * n, y = rand() * n;
      if (tone(x, y) > 0.13) continue;
      at(x, y, 9, rand() * 1.27, () => {
        dot(0, 0, 1.38 + rand() * 5, 1.13, pick(['#5f342449', '#6c352c4e', '#f8cc8455']));
        dot(2.6, 2, 1.81, 0.6, '#ffdc9b67');
      });
    }
  }
}

export function terrainTile(key) {
  // Retain the original 384px contract for direct callers of the two shared styles.
  if (key === 'pine' || key === 'cobble' || materials.get(key)?.outdoor) return outdoorTile(key, 384);
  const ink = underpaint(key, 384);
  if (materials.has(key)) return hallTile(key, ink);
  const { scatter, canvas } = ink;
  if (key === 'grass' || key === 'field') {
    const green = key === 'grass';
    const colors = green ? ['#3b5224ab', '#657e2da6', '#aec455cd', '#bed274b2', '#879e45a8']
      : ['#7a4e26b1', '#ecd27eec', '#f0bf56c7', '#ddae56ba', '#9b763abc'];
    scatter(960, 1.6, green ? ['#203d2663', '#d0d7625b'] : ['#77512373', '#ffe4a38c']);
    grassTufts(ink, green ? 1475 : 1030, green ? 9.3 : 14.5, colors);
  }
  if (['deepwater', 'water', 'swamp'].includes(key)) ripples(ink, key);
  if (['dirt', 'dune', 'gravel', 'clay'].includes(key)) soilDetails(ink, key);
  if (key === 'gloom') {
    ink.g.globalAlpha = 0.48;
    rockChips(ink, 280, 5.6, ['#2b2838', '#292531', '#3c3438'], true);
    ink.g.globalAlpha = 1;
  }
  if (key === 'ice' || key === 'snow') frost(ink, key === 'ice');
  if (['ice', 'clay', 'lava', 'gloom'].includes(key)) fissures(ink, key);
  if (key === 'lava') scatter(410, 1.91, ['#ffcc656c', '#ec612775', '#2a1b2191']);
  return canvas;
}
