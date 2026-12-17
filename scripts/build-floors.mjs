// Rebuild the four tileable surfaces with Node alone. No source images or campaign data.
import { crc32, deflateSync } from 'node:zlib';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const pad = 2, size = 623, cell = size + pad * 2, side = cell * 2;
const mod = (x, n) => x - Math.floor(x / n) * n;
const clamp = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x) => x * x * (3 - 2 * x);
const fade = (x) => smooth(clamp(x));
const sq = (x) => x * x;
const ridge = (x, width) => Math.max(0, 1 - Math.abs(x) / width);

function hash(x, y, seed = 0) {
  let k = Math.imul(x, 0x9e3779b9) ^ Math.imul(y, 0x1b873593) ^ Math.imul(seed + 47, 0x85ebca6b);
  k = Math.imul(k ^ (k >>> 16), 0x7feb352d);
  k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y, seed) {
  const u = Math.floor(x), v = Math.floor(y);
  const a = smooth(x - u), b = smooth(y - v);
  return lerp(lerp(hash(u, v, seed), hash(u + 1, v, seed), a),
    lerp(hash(u, v + 1, seed), hash(u + 1, v + 1, seed), a), b) - 0.5;
}

// Each course wraps on itself. Phase, board widths and the grain repeat at the same joint.
function courses(rows, count, jitter, seed) {
  const cuts = Array.from({ length: rows }, (_, j) => {
    const n = count + (jitter ? Math.floor(hash(j, seed) * 2) : 0);
    const start = hash(seed, j) * size * jitter;
    const seams = Array.from({ length: n }, (_, i) =>
      start + (i + jitter * (hash(i, j, seed) - 0.5) * 0.64) * size / n);
    return [...seams, seams[0] + size];
  });
  const h = size / rows;
  return (x, y) => {
    const row = Math.floor(y / h), edges = cuts[row];
    x = mod(x - edges[0], size) + edges[0];
    let c = 0;
    while (x >= edges[c + 1]) c++;
    return [x - edges[c], y - row * h, edges[c + 1] - edges[c], h, seed + row * 73 + c];
  };
}
const oak = courses(16, 2, 1, 23);
const slate = courses(8, 4, 1, 905);
const limestone = courses(6, 6, 0, 1839);

// Four-to-one strips, laid at right angles on a rotated square lattice.
// Opposite corners of the period identify the same piece of wood.
function parquet(x, y) {
  const span = 12, unit = size / (Math.SQRT2 * span);
  const u = (x + y) * span / size, v = (y - x) * span / size;
  let i = Math.floor(u), j = Math.floor(v);
  const band = mod(i - j, 8), vertical = band >= 4;
  if (vertical) j -= 7 - band;
  else i -= band;
  const tag = 2601 + mod(i + j, 2 * span) * 50 + mod(i - j, 2 * span) * 2 + Number(vertical);
  const dx = (u - i) * unit, dy = (v - j) * unit;
  return vertical ? [dy, dx, 4 * unit, unit, tag] : [dx, dy, 4 * unit, unit, tag];
}

function timber([x, y, w, h, tag], dark) {
  const grain = hash(0, 7, tag), warmth = hash(3, 5, tag) - 0.5;
  const pigment = (grain - 0.5) * (dark ? 36 : 32) + (dark ? (tag % 2 ? 5 : -5) : 0);
  const end = Math.min(x, w - x), side = Math.min(y, h - y);
  const fleck = noise(x * 1.3, y * 1.3, tag);
  const dx = x - w * (0.18 + hash(0, 2, tag) * 0.64);
  const dy = y - h * (0.2 + hash(0, 3, tag) * 0.6);
  const hasKnot = hash(0, 4, tag) < (dark ? 0.23 : 0.51);
  const radius = Math.sqrt(sq(dx * (0.32 + grain * 0.21)) + sq(dy + dx * warmth * 0.15)) /
    (0.56 + hash(0, 5, tag) * 0.59);
  // Fibres bend continuously around knots and broaden along the heart of each board.
  const warp = noise(x / 53, y / 22, tag) * 4 + noise(x / 19, y / 11, tag) * 1.6;
  let v = y + warp + (hasKnot ? -5.3 * Math.exp(-sq(dx / 27) - sq(dy / 7)) * Math.tanh(dy) : 0);
  v += 2.8 * Math.sin(x / 42 + 7 * grain);
  const arc = Math.sqrt(sq(v - h * (0.42 + warmth)) + sq(dx / 8) + 35);
  const band = Math.sin(arc * 1.72 + noise(x / 33, v / 4, tag) * 2.8);
  let value = pigment + 17 * noise(x / 87, v / 7, tag + 5) + 22 * noise(x / 28, v / 1.45, tag);
  value += 5 * band - 11 * Math.pow((band + 1) / 2, 6) + 17 * noise(x / 8, v * 1.35, tag) + 13 * fleck;
  // Hand-planed streaks and a few fine splits running in from the end grain.
  const scratch = noise(x / 21, v * 1.75, tag + 1);
  value += 16 * ridge(scratch - 0.4, 0.07);
  const split = y - h * (0.29 + hash(x > w / 2 ? 1 : 2, 0, tag) * 0.43) + warp * 0.45;
  value -= 50 * ridge(split, 1.3) * fade(1 - end / 37);
  if (hasKnot && radius < 10) {
    const ring = radius + 0.46 * warp;
    value += fade((10 - radius) / 5) * (11 * Math.sin(ring * 3.2) - 14);
    value -= 42 * fade((3.5 - radius) / 1.7);
    value += 18 * ridge(ring - 4.7, 1.3) * clamp(dy);
  }
  if (!dark) {
    const r = Math.hypot(end - 8.3, side - 8.8);
    const gleam = y < h / 2 ? side - 8.8 : 8.8 - side;
    value += 41 * ridge(r - 2.55, 1.2) * clamp(gleam) - 78 * fade((2.8 - r) / 1.25);
    value += 43 * ridge(r, 1.9) * clamp(0.7 - gleam);
  }
  const d = Math.min(end, side) + fleck * 0.6;
  const lit = side < end ? y < h / 2 : x < w / 2;
  value += (lit ? 38 : -27) * ridge(d - 2.05, 1.6) - 14 * fade(1 - d / 6);
  const joint = fade((d - 0.22) / (dark ? 0.91 : 1.18));
  const base = dark ? [108, 57, 34] : [195, 122, 60];
  return [lerp(42, base[0] + value + warmth * 9, joint),
    lerp(26, base[1] + value * 0.83 - warmth * 4, joint),
    lerp(19, base[2] + value * 0.57 - warmth * 12, joint)];
}

function masonry([x, y, w, h, tag], pale) {
  const grain = noise(x * 1.5, y * 1.5, tag);
  const tooth = noise(x / 3, y / 3, tag), mottling = noise(x / 8, y / 7, tag);
  const broad = noise(x / 37, y / 33, tag);
  const p = hash(0, 1, tag) - 0.5, q = hash(1, 0, tag) - 0.5;
  const dx = Math.min(x, w - x), dy = Math.min(y, h - y);
  const edge = Math.min(dx, dy), corner = dx + dy;
  const lit = dx < dy ? x < w / 2 : y < h / 2;
  let value = p * 29 + grain * 17 + tooth * 12 + mottling * 19 + broad * 25;
  let stone, seam;
  if (pale) {
    const u = x + (q < 0 ? 1 : -1) * (y * (0.6 + Math.abs(q)) + broad * 36) + mottling * 6;
    const v = y + broad * 30 + tooth * 1.8;
    const vein = noise(u / 25, v / 72, tag + 13) + noise(u / 9, v / 19, tag + 5) * 0.32;
    value = value * 0.66 - 12 * ridge(vein, 0.14) - 14 * ridge(vein, 0.033) + 16 * ridge(vein + 0.06, 0.043);
    value += (lit ? 29 : -28) * ridge(edge - 2, 1.8);
    // The four cut corners meet to form a small burnished lozenge.
    if (corner < 9.5) {
      const gold = (dx < dy ? 12 : -13) + 16 * grain + (lit ? 8 : -8);
      if (corner < 6.4) return [166 + gold, 123 + gold, 66 + gold];
      value += 24 * ridge(corner - 9, 1) - 65 * ridge(corner - 7, 1.35);
    }
    stone = [218 + q * 5, 194 + q * 8, 155 + q * 13];
    seam = fade((edge - 0.22 + grain * 0.35) / 1.07);
  } else {
    const face = Math.min(edge, (corner - 4.4 - q * 4) * 0.71);
    const cut = face + tooth * 1.35 + mottling * 2.6 + Math.min(0, 2.9 + broad * 14);
    const chisel = noise(x / 3 + y / 9, y / 10, tag + 1);
    const vein = noise(x / 45, y / 16, tag + 5) + mottling * 0.26 + 0.1 * tooth;
    value += chisel * 11 + 12 * ridge(vein - 0.06, 0.033) - 7 * ridge(vein, 0.12);
    if (hash(2, 2, tag) > 0.45) {
      const split = x - w * (0.45 + q * 0.6) + y * (p + 0.26) + mottling * 10 + tooth * 3;
      const length = h * (0.7 + p * 0.6);
      value += (-43 * ridge(split, 1.3) + 25 * ridge(split + 1.6, 1.4)) * fade(2 - 2 * y / length);
    }
    value += (lit ? 45 : -35) * ridge(cut - 3.5, 2.7) - 14 * fade(1 - cut / 7);
    stone = [115 + q * 15, 117 + q * 5, 111 - q * 10];
    seam = fade((cut - 0.45) / 1.5);
  }
  const mortar = pale ? [104, 83, 57] : [47, 41, 36];
  return stone.map((c, i) => lerp(mortar[i] + grain * 20, c + value, seam));
}

// Two pixels of wrapped bleed belong to each quadrant. The renderer samples
// exactly its central 623 × 623 pixels, including after applying a tint.
function atlas() {
  const pixels = Buffer.alloc((side * 3 + 1) * side);
  const shaders = [
    (x, y) => timber(oak(x, y), false),
    (x, y) => masonry(slate(x, y), false),
    (x, y) => masonry(limestone(x, y), true),
    (x, y) => timber(parquet(x, y), true),
  ];
  for (const [q, shade] of shaders.entries()) {
    for (let j = 0; j < cell; j++) {
      const row = j + (q >> 1) * cell;
      const y = mod(j - pad, size);
      let offset = row * (side * 3 + 1) + 1 + (q % 2) * cell * 3;
      for (let i = 0; i < cell; i++) {
        const x = mod(i - pad, size);
        const a = shade(x + 0.25, y + 0.25), b = shade(x + 0.75, y + 0.75);
        for (let c = 0; c < 3; c++) pixels[offset++] = Math.round(Math.min(255, Math.max(0, (a[c] + b[c]) / 2)));
      }
    }
  }
  return pixels;
}

function chunk(name, data) {
  const bytes = Buffer.alloc(12 + data.length);
  bytes.writeUInt32BE(data.length, 0);
  bytes.write(name, 4);
  data.copy(bytes, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}

const header = Buffer.alloc(13);
header.writeUInt32BE(side, 0);
header.writeUInt32BE(side, 4);
header[8] = 8;
header[9] = 2;
const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
  chunk('IDAT', deflateSync(atlas(), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
const target = new URL('../public/art/floors.png', import.meta.url);
if (process.argv.includes('--check')) {
  if (!(await readFile(target)).equals(png)) throw Error('Run node scripts/build-floors.mjs to refresh the floor materials.');
} else await writeFile(target, png);
console.log('Floor atlas', side, '×', side, createHash('sha256').update(png).digest('hex'));
