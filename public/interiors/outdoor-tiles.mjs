import { materials } from './materials.mjs';
import { landTile } from './material-land.mjs';

export const outdoorTiles = {
  ...Object.fromEntries([...materials.values()].filter(m => m.outdoor).map(m => [m.id, '#' + m.palette[1]])),
  pine: '#52583b',
  cobble: '#777364',
  autumn: '#915736',
  needles: '#705234',
  meadow: '#73884d',
  mossland: '#586e3d',
  scrub: '#8b7854',
  mud: '#615443',
  pebbles: '#827a67',
  ashland: '#565156',
  tundra: '#969b91',
  beach: '#ceae7c',
  flagstone: '#8b8677',
  oldroad: '#6f7158',
  shale: '#666571',
  boardwalk: '#875e3f',
  brickroad: '#93604b',
  trail: '#836848',
  track: '#897052',
  sandstone: '#b28b60',
};

// Width of a canvas repeat in map squares. Ruts run left to right.
export const outdoorRepeat = { boardwalk: 5, brickroad: 5, pebbles: 5, track: 3, sandstone: 5 };

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const mod = (x, n) => x - Math.floor(x / n) * n;
const saturated = (x) => Math.min(1, Math.max(0, x));

// Two pigments for the wash, then the amount of dry brush grain on top.
// Paving, boards and vegetation get their own layers over this base.
const pigments = {
  pine: ['403624', '707b43', 13], autumn: ['642f21', 'ab6a34', 14],
  needles: ['4d3425', '875c36', 13], meadow: ['416330', '97a94e', 14],
  mossland: ['26412d', '749143', 16], scrub: ['6c5539', 'b39a69', 14],
  mud: ['432d24', '887054', 13], pebbles: ['4a4134', '8a775d', 12],
  ashland: ['342f3d', '756768', 12], tundra: ['6d6758', 'becdca', 9],
  beach: ['bc925c', 'ebcd94', 9], trail: ['694429', 'a58758', 14],
  track: ['735438', 'aa8b64', 14], shale: ['373545', '79737c', 13],
  cobble: ['3c362d', '7b705a', 13], flagstone: ['413c30', '857861', 15],
  oldroad: ['303422', '758346', 15], brickroad: ['604639', '9c8060', 13],
  sandstone: ['815536', 'c5985e', 11], boardwalk: ['2e211d', '604533', 10],
  grass: ['496a30', '91a44a', 15], field: ['927039', 'd4b85e', 15],
  dirt: ['805130', 'ba9462', 16], clay: ['90422b', 'd07d4f', 13],
  gravel: ['524236', '91816b', 14], gloom: ['121421', '39303b', 8],
  water: ['1e6e81', '51adb0', 6], deepwater: ['12364e', '2b7189', 5],
  swamp: ['2b4741', '637a53', 9], ice: ['548ba9', 'b3e4eb', 7],
  snow: ['b8cbdd', 'e3eff4', 6], dune: ['ca9657', 'f0d091', 9],
  lava: ['2f1e28', '822e23', 15],
};

// Each scanline reuses the same column indices and interpolation weights.
// Keep double precision for the weights and advance the same seeded sequence.
function layer(out, n, nx, ny, rand, amount) {
  const values = new Float32Array(nx * ny);
  for (let k = 0; k < values.length; k++) values[k] = (rand() - 0.5) * amount;

  const index = new Uint16Array(n), weight = new Float64Array(n);
  for (let x = 0; x < n; x++) {
    const u = x * nx / n, i = Math.floor(u);
    index[x] = i;
    weight[x] = smooth(u - i);
  }
  const row = new Float32Array(nx + 1);
  for (let y = 0; y < n; y++) {
    const v = y * ny / n, j = Math.floor(v), t = smooth(v - j);
    for (let i = 0; i < nx; i++) row[i] = mix(values[j * nx + i], values[((j + 1) % ny) * nx + i], t);
    row[nx] = row[0];
    for (let x = 0; x < n; x++) {
      const i = index[x];
      out[y * n + x] += mix(row[i], row[i + 1], weight[x]);
    }
  }
}

const nextSeed = seed => (Math.imul(seed, 1664525) + 1013904223) >>> 0;

function rgb(hex) {
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

export function underpaint(key, n) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const material = materials.get(key);
  const [lo, hi, grain] = material ? [material.palette[0], material.palette[2], material.outdoor ? 12 : 7] :
    pigments[key];
  const dark = rgb(lo), light = rgb(hi);
  let seed = 0x7b304827;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const rand = () => (seed = nextSeed(seed)) / 4294967296;
  const pick = (items) => items[Math.floor(rand() * items.length)];
  const broad = new Float32Array(n * n), fine = new Float32Array(n * n);
  const water = key === 'water' || key === 'deepwater' || key === 'swamp' ||
    (material?.group === 'Water, reefs & ice' && key !== 'glacialrift');
  const drift = key === 'snow' || key === 'dune' || key === 'beach' || key === 'snowdunes' || key === 'rustmesa';
  const stretch = water ? 3 : drift ? 2 : 1;
  layer(broad, n, 4, 4, rand, 0.96);
  layer(broad, n, 10, 11, rand, 0.52);
  layer(broad, n, 19, 17 * stretch, rand, 0.27);
  layer(fine, n, 37, 34 * stretch, rand, 1.15);
  layer(fine, n, 96, 93 * stretch, rand, 0.73);
  const image = g.createImageData(n, n), pixels = image.data;
  let grainSeed = seed;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      grainSeed = nextSeed(grainSeed);
      let v = broad[i], detail = (fine[i] * 1.65 + grainSeed / 4294967296 - 0.5) * grain;
      if (water) {
        const shallow = key === 'water';
        const crest = Math.abs(v + fine[i] * 0.077);
        const lightNet = Math.max(0, 1 - crest * 22);
        detail += lightNet * (shallow ? 22 : 8) + 4 * Math.sin(v * 16);
      } else if (drift) {
        const t = TAU * y / n * (key === 'dune' ? 13 : 19) + v * 3.75 + fine[i] * 0.18;
        detail += (Math.sin(t) + Math.sin(t * 2) * 0.46) * (key === 'dune' ? 10 : 4);
      } else if (key === 'track' || key === 'ricepaddy') {
        const wobble = 6 * Math.sin(x * TAU / n) + 3 * Math.cos(x * TAU * 3 / n) + v * 7;
        const d = Math.min(Math.abs(y - n * 0.32 - wobble), Math.abs(y - n * 0.68 + wobble));
        detail += -34 * smooth(saturated(1 - d / 32)) + 9 * Math.max(0, 1 - Math.abs(d - 24) / 9);
      } else if (key === 'mud') {
        const pool = smooth(saturated((-v - 0.13) * 13));
        detail = mix(detail, 8 + 4 * fine[i], pool) - 16 * Math.max(0, 1 - Math.abs(v + 0.135) * 24);
      } else if (key === 'lava') {
        const d = Math.abs(v + fine[i] * 0.086);
        const heat = Math.max(0, 1 - d * 6.7);
        const core = Math.max(0, 1 - d * 19);
        pixels[i * 4] = mix(52, 127, 0.52 + v) + 237 * heat + detail;
        pixels[i * 4 + 1] = 33 + 68 * heat + 117 * core + detail * 0.6;
        pixels[i * 4 + 2] = 33 - heat * 18 + core * 59 + detail * 0.47;
        pixels[i * 4 + 3] = 255;
        continue;
      }
      const t = smooth(saturated(0.5 + v + fine[i] * 0.08));
      pixels[i * 4] = mix(dark[0], light[0], t) + detail;
      pixels[i * 4 + 1] = mix(dark[1], light[1], t) + detail;
      pixels[i * 4 + 2] = mix(dark[2], light[2], t) + detail * 0.78;
      pixels[i * 4 + 3] = 255;
    }
  }
  seed = grainSeed;
  g.putImageData(image, 0, 0);
  g.lineCap = g.lineJoin = 'round';
  const tone = (x, y) => broad[mod(Math.floor(y), n) * n + mod(Math.floor(x), n)];
  // Paint across the boundaries of the period. Draw the same chosen mark
  // on both sides, including diagonal corners, with identical random details.
  function at(x, y, extent, angle, draw) {
    x = mod(x, n);
    y = mod(y, n);
    const sx = x < extent ? n : x > n - extent ? -n : 0;
    const sy = y < extent ? n : y > n - extent ? -n : 0;
    const start = seed;
    for (let j = 0; j <= (sy ? 1 : 0); j++) {
      for (let i = 0; i <= (sx ? 1 : 0); i++) {
        seed = start;
        g.save();
        g.translate(x + i * sx, y + j * sy);
        if (angle) g.rotate(angle);
        draw();
        g.restore();
      }
    }
  }
  function dot(x, y, rx, ry, paint, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, TAU);
    g.fillStyle = paint;
    g.fill();
  }
  function line(color, width, ...coords) {
    g.beginPath();
    g.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1]);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function wash(x, y, u, v, ...colors) {
    const grad = g.createLinearGradient(x, y, u, v);
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    return grad;
  }
  function scatter(count, max, inks) {
    for (let i = 0; i < count; i++) {
      const r = 0.35 + rand() ** 2 * max;
      at(rand() * n, rand() * n, r + 1, rand() * TAU, () => dot(0, 0, r, r * 0.59, pick(inks)));
    }
  }
  // Restore flecking and mineral colour across the faces of the individually
  // painted stones. Do this on the completed tile, never in the frame loop.
  function weather() {
    const surface = g.getImageData(0, 0, n, n);
    const rgba = surface.data;
    let state = seed;
    for (let i = 0; i < n * n; i++) {
      state = nextSeed(state);
      const mineral = broad[i] * 21, dry = fine[i] * 21 + (state / 4294967296 - 0.5) * 17;
      rgba[i * 4] += mineral + dry;
      rgba[i * 4 + 1] += mineral * 0.75 + dry;
      rgba[i * 4 + 2] += mineral * 0.46 + dry * 0.9;
    }
    seed = state;
    g.putImageData(surface, 0, 0);
  }
  return { canvas, g, n, rand, pick, tone, at, dot, line, wash, scatter, weather };
}

// Sickle-shaped strokes share a prevailing wind inside each tuft. Small
// leaves, fern fronds and dry seed heads read differently when zoomed out.
export function grassTufts(ink, count, h, palette, sparse = false) {
  const { g, n, rand, pick, tone, at, dot, line } = ink;
  for (let i = 0; i < count; i++) {
    const x = rand() * n, y = rand() * n, slope = tone(x, y);
    if (sparse && slope < rand() * 0.5 - 0.23) continue;
    const height = h * (0.32 + rand() * 0.71);
    at(x, y, height * 2, slope * 2 + rand() * 1.25 - 0.6, () => {
      dot(0, 0, height * 0.5, height * 0.17, '#201e1940');
      const count = 3 + Math.floor(rand() * 4);
      for (let j = 0; j < count; j++) {
        const tip = (j / count - 0.4) * height * 1.63;
        const rise = height * (0.56 + rand() * 0.53) - Math.abs(tip) * 0.25;
        g.beginPath();
        g.moveTo(tip * 0.13 - 0.9, 0);
        g.quadraticCurveTo(tip * 0.67 - 1, -rise, tip, -rise);
        g.quadraticCurveTo(tip * 0.68, -rise * 0.78, tip * 0.16 + 0.9, 0);
        g.fillStyle = pick(palette);
        g.fill();
      }
      if (height > 10 && rand() < 0.33) {
        line('#59432789', 0.7, 0, 0, 1, -height * 0.9, 4, -height * 1.3);
        dot(3, -height * 1.2, 1.1, 3.2, pick(palette), 0.46);
      }
    });
  }
}

export function rockChips(ink, count, size, colors, angular = false) {
  const { g, n, rand, pick, at, dot, line, wash } = ink;
  for (let i = 0; i < count; i++) {
    const a = 1.2 + size * rand() ** 1.52, b = a * (0.48 + 0.4 * rand());
    at(rand() * n, rand() * n, a * 1.6 + 2, rand() * 1.26 - 0.63, () => {
      const color = pick(colors);
      const tint = wash(-a * 0.4, -b, a * 0.4, b, '#fff0ca87', '#fff2cd09', '#1a1c2a76');
      dot(a * 0.25, b * 0.39, a, b * 0.89, '#180f1959');
      // Vary the fractured outline independently of the shadow.
      const k = rand() * 0.33;
      g.beginPath();
      g.moveTo(-a, b * k);
      if (angular) {
        g.lineTo(-a * (0.82 - k), -b * 0.71);
        g.lineTo(a * k, -b);
        g.lineTo(a, -b * k);
        g.lineTo(a * (0.87 - k), b * 0.73);
        g.lineTo(-a * (0.31 + k), b);
      } else {
        g.bezierCurveTo(-a, -b * 1.22, a * 0.65, -b * 1.39, a, -b * k);
        g.bezierCurveTo(a * 1.17, b * 0.77, -a * 0.67, b * 1.48, -a, b * k);
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
      if (a > 3) {
        g.fillStyle = tint;
        g.fill();
        line('#fff0d576', 0.8, -a * 0.76, -b * 0.28, -a * 0.51, -b * 0.64, a * 0.1, -b * 0.71);
        if (angular) line('#2d293851', 1, -a * 0.48, b * 0.36, a * 0.49, -b * 0.11, a * 0.79, -b * k);
      }
    });
  }
}

function woodland(ink, key) {
  const { g, n, rand, pick, at, dot, line, tone } = ink;
  const fir = key === 'pine', needles = key === 'needles', autumn = key === 'autumn';
  // Broken twigs and paired needles collect in shallow pockets.
  for (let i = 0; i < (needles ? 1750 : fir ? 570 : 68); i++) {
    const x = rand() * n, y = rand() * n;
    if (tone(x, y) < -0.3 && rand() < 0.56) continue;
    const twig = i < 47, r = (twig ? 9 : 6) + rand() * (twig ? 19 : 10);
    at(x, y, r + 4, rand() * TAU, () => {
      const color = pick(['#d3a75eae', '#c382449d', '#382223a1', '#f4cc7987', '#8e5938d4']);
      const bend = r * 0.12;
      line('#2518126e', twig ? 2.8 : 1.5, -r * 0.63, 1, 0, bend + 1, r * 0.58, 0.6);
      line(color, twig ? 1.65 : 0.83, -r * 0.63, 0, 0, bend, r * 0.58, -0.4);
      line(color, 0.95, twig ? 0 : -r * 0.63, twig ? bend : 0, r * 0.29, -bend * 0.83, r * 0.47, -bend * 2);
    });
  }
  if (needles) {
    for (let i = 0; i < 15; i++) at(rand() * n, rand() * n, 20, rand() * TAU, () => {
      dot(1, 1, 5, 10, '#21130d83');
      for (let j = 0; j < 5; j++) {
        const r = 1.2 + Math.sin(j * 0.85) * 1.3;
        for (const x of [-r, 0, r]) {
          const y = j * 3 - 6 - (x ? 1 : 0);
          dot(x, y, r, 2.4, '#43291f');
          dot(x - 0.3, y - 0.72, r * 0.82, 1.43, pick(['#a8784c', '#ba8950', '#845130']));
        }
      }
    });
    return;
  }
  const colors = autumn ? ['#d79837', '#bc5631', '#e3b24d', '#b13f28', '#cf7130', '#a34929', '#e19c51']
    : ['#b28243', '#956536', '#c39a55', '#816239', '#bb6b37'];
  const count = autumn ? 1150 : fir ? 420 : 123;
  for (let i = 0; i < count; i++) {
    const x = rand() * n, y = rand() * n;
    if (tone(x, y) < -0.14 && rand() < 0.63) continue;
    const r = 0.38 + rand() * (autumn ? 0.88 : 0.62);
    at(x, y, 15, rand() * TAU, () => {
      g.scale(r, r);
      dot(1, 1.6, 5.3, 6.4, '#2616126d');
      g.beginPath();
      g.moveTo(0, -8.7);
      for (const side of [1, -1]) {
        g.moveTo(0, -8.7);
        g.lineTo(2.6 * side, -3.1);
        g.lineTo(5.5 * side, -4.4);
        g.lineTo(4.2 * side, -0.68);
        g.lineTo(6.7 * side, 0.04);
        g.quadraticCurveTo(3 * side, 3.65, 0, 5.1);
        g.closePath();
      }
      g.fillStyle = pick(colors);
      g.fill();
      line('#5c301cb5', 0.85, 0, 7.72, -0.6, 2.3, 0, -6.5);
      line('#ffe69c99', 0.86, -4.68, -3, -1, 0.08, 3.3, -2.63);
      line('#722e208e', 0.71, -3.5, 1, 0, 2.5, 3.5, 0.8);
    });
  }
}

function botanical(ink, key) {
  const { g, n, rand, pick, at, dot, line, tone } = ink;
  const bloom = key === 'meadow', fern = key === 'pine' || key === 'mossland';
  const count = bloom ? 115 : fern ? 134 : 71;
  for (let i = 0; i < count; i++) {
    const x = rand() * n, y = rand() * n;
    if (tone(x, y) < -0.17) continue;
    const color = bloom ? pick(['#efdb86', '#fff1cb', '#c4aced', '#df987a', '#f7be50'])
      : pick(['#94ab54', '#bdc66c', '#728948', '#a3a952']);
    at(x, y, 29, rand() * TAU, () => {
      if (fern && i % 4 === 0) {
        // Paired tapering pinnae on a curved stem.
        line('#2d3722ad', 1.6, 0, 7, 0, -4, 3, -15);
        for (let j = 0; j < 7; j++) {
          const r = 3.9 - j * 0.43;
          for (const s of [-1, 1]) {
            const u = r * s * 0.8 + j * 0.42, v = 4 - j * 2.7;
            dot(u, v + 1, r, 1.63, '#23352286', -s * 0.65);
            dot(u, v, r, 1.3, color, -s * 0.65);
          }
        }
        return;
      }
      for (let j = 0; j < (bloom ? 4 : 7); j++) {
        const u = (rand() - 0.5) * 21, v = (rand() - 0.5) * 20;
        const r = 1.15 + rand() * 1.91;
        dot(u + 0.4, v + 1.4, r * 1.45, r * 1.2, '#1a291a88');
        for (let k = 0; k < (bloom ? 5 : 3); k++) {
          const angle = k * TAU / (bloom ? 5 : 3);
          dot(u + Math.cos(angle) * r * 0.7, v + Math.sin(angle) * r * 0.7, r * 0.63, r * 0.51, color, angle);
        }
        if (bloom) dot(u, v, r * 0.48, r * 0.48, '#ab712c');
      }
    });
  }
}

const roads = {
  cobble: [12, 14, 0.41, ['887d69', '88887d', '948b78', '968770', '777770']],
  oldroad: [12, 12, 0.39, ['73755a', '817d65', '959175', '817960', '6f7261']],
  flagstone: [6, 6, 0.09, ['9e9787', '938e82', '928773', '878579', 'a29a8c']],
  sandstone: [7, 7, 0.13, ['b98e5f', 'c5a070', 'cb965f', 'b08864', 'c79964']],
  brickroad: [7, 16, 0.13, ['9f6047', 'a86d55', '965947', 'b0765a', '995940']],
};

// Intersect the perpendicular bisectors of nearby centres to fit broken
// flagstones, including neighbours on the other side of a repeated tile.
function partition(cell, x, y) {
  const d = (x * x + y * y) / 2;
  const out = [];
  for (let i = 0; i < cell.length; i++) {
    const a = cell[i], b = cell[(i + 1) % cell.length];
    const left = a[0] * x + a[1] * y - d, right = b[0] * x + b[1] * y - d;
    if (left <= 0) out.push(a);
    if ((left > 0) !== (right > 0)) {
      const t = left / (left - right);
      out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]);
    }
  }
  return out;
}

function paving(ink, key) {
  const { g, n, rand, pick, at, dot, line, wash } = ink;
  const [cols, rows, rounding, palette] = roads[key];
  const w = n / cols, h = n / rows;
  const old = key === 'oldroad', bricks = key === 'brickroad';
  const rough = old || key === 'flagstone';
  const seeds = Array.from({ length: cols * rows }, (_, i) => {
    const j = Math.floor(i / cols);
    const stagger = (j % 2) * 0.5;
    const spread = rough ? 0.75 : key === 'sandstone' ? 0.46 : 0.39;
    return [(i % cols + stagger + (rand() - 0.5) * spread) * w, (j + 0.5 + (rand() - 0.5) * spread) * h];
  });
  for (let k = 0; k < seeds.length; k++) {
    let [x, y] = seeds[k];
    let cell;
    if (bricks) {
      y = (Math.floor(k / cols) + 0.5) * h;
      x = (k % cols + (Math.floor(k / cols) % 2) * 0.5) * w;
      cell = [[-0.5 * w, -0.5 * h], [0.5 * w, -0.5 * h], [0.5 * w, 0.5 * h], [-0.5 * w, 0.5 * h]];
    } else {
      cell = [[-w, -h], [w, -h], [w, h], [-w, h]];
      for (const [u, v] of seeds) {
        const dx = mod(u - x + n / 2, n) - n / 2;
        const dy = mod(v - y + n / 2, n) - n / 2;
        if ((dx || dy) && Math.abs(dx) < 2.4 * w && Math.abs(dy) < 2.4 * h) cell = partition(cell, dx, dy);
      }
    }
    const faded = old && rand() < 0.21;
    const gap = (faded ? 0.74 : old ? 0.9 : bricks ? 0.926 : 0.963) + rand() * 0.016;
    const path = new Path2D();
    for (let i = 0; i < cell.length; i++) {
      const [a, b] = cell[i], [u, v] = cell[(i + 1) % cell.length];
      const [p, q] = cell[(i + cell.length - 1) % cell.length];
      const r = rounding * (0.76 + 0.42 * rand());
      const ax = mix(a, p, r) * gap, ay = mix(b, q, r) * gap;
      if (i) path.lineTo(ax, ay);
      else path.moveTo(ax, ay);
      path.quadraticCurveTo(a * gap, b * gap, mix(a, u, r) * gap, mix(b, v, r) * gap);
    }
    path.closePath();
    const stone = rgb(pick(palette)), tint = rand() * 17 - 9;
    const tone = (d, alpha = 1) => 'rgba(' + stone.map((v) => Math.round(v + tint + d)).join(',') + ',' + alpha + ')';
    at(x, y, Math.max(w, h) * 1.48, 0, () => {
      g.lineWidth = 2.63;
      g.strokeStyle = '#281d16bd';
      g.stroke(path);
      g.fillStyle = wash(-w * 0.28, -h * 0.43, w * 0.4, h * 0.38, tone(53), tone(8), tone(-57));
      g.fill(path);
      g.translate(-0.2, -0.73);
      g.scale(1 - 4.7 / w, 1 - 4.9 / h);
      g.fillStyle = wash(0, -h / 2, 0, h / 2, tone(14), tone(4), tone(-10));
      g.fill(path);
      g.clip(path);
      for (let i = 0; i < w * h / 59; i++) {
        const u = (rand() - 0.5) * w * 1.42, v = (rand() - 0.5) * h * 1.32;
        const r = 0.45 + rand() ** 3 * 3.8;
        const color = pick(['#fff1c938', '#543b2a34', '#eac8872d', '#2d24212b']);
        dot(u, v, r * (bricks ? 1.8 : 1), r * 0.5, color, (rand() - 0.5) * 0.63);
      }
      if (key === 'sandstone') {
        const slope = rand() * 0.7 - 0.35;
        for (let i = 0; i < 6; i++) {
          const v = (rand() - 0.5) * h, b = slope * w;
          line(i % 2 ? '#f5cb973b' : '#80411f28', 0.65 + rand() * 2.1, -w, v - b, -5, v + 1.2, w, v + b);
        }
      }
      if (!bricks && rand() < (old ? 0.68 : 0.34)) {
        const [u, v] = pick(cell);
        const split = [u, v, 0.67 * u, v * 0.55 + 3, 0.45 * u + 2.4, v * 0.46, 0.18 * u - 1, 0.22 * v, -u * 0.19, -v * 0.14];
        line('#33292092', 1.2, ...split);
        g.translate(0.65, 1.25);
        line('#fff0c078', 0.88, ...split);
      }
    });
  }
}

function boardwalk(ink) {
  const { g, n, rand, pick, at, line, dot, wash } = ink;
  const colors = ['#9e734a', '#8e6342', '#98643d', '#ad784a', '#966f50', '#7b583d'];
  const h = n / 13;
  for (let i = 0; i < 13; i++) {
    const cut = (i % 3) * n / 3 + rand() * 99;
    const join = cut + n * (0.32 + rand() * 0.32);
    for (const [a, b] of [[cut, join], [join, cut + n]]) {
      const w = b - a, paint = pick(colors);
      at((a + b) / 2, h * (i + 0.5), w / 2 + 3, 0, () => {
        g.translate(-w / 2, -h / 2);
        g.beginPath();
        g.roundRect(1.3, 1.5, w - 2.6, h - 3, 2.5);
        g.fillStyle = paint;
        g.fill();
        g.clip();
        g.fillStyle = wash(0, 0, 0, h, '#ffdf9a76', '#f4daac15', '#6d665629', '#371e1950', '#221214ad');
        g.fillRect(0, 0, w, h);
        const cx = w * (0.22 + 0.55 * rand()), cy = h * (0.27 + 0.46 * rand());
        for (let j = 0; j < 66; j++) {
          const x = rand() * w, y = rand() * h, len = 17 + rand() * 73;
          const bend = 5 * Math.exp(-(((x + len / 2 - cx) / 36) ** 2) - ((y - cy) / 7) ** 2) * Math.sign(y - cy);
          g.beginPath();
          g.moveTo(x, y);
          g.bezierCurveTo(x + len * 0.25, y + bend - 2, x + len * 0.63, y + bend + 2, x + len, y - 0.5);
          g.strokeStyle = pick(['#f8d59b54', '#271d164a', '#42211a59', '#efd7a341']);
          g.lineWidth = 0.48 + rand();
          g.stroke();
        }
        if (rand() < 0.56) {
          dot(cx, cy, 12, 3.8, '#ebbd8757');
          dot(cx + 1, cy - 0.35, 10.1, 3.3, '#4d3021bf');
          dot(cx + 1, cy + 0.2, 8, 2.3, paint);
          dot(cx, cy + 0.3, 5, 1.45, '#3a291ee8');
        }
        for (const side of [-1, 1]) {
          const x = side === 1 ? 0 : w, y = h * (rand() * 0.4 + 0.28);
          line('#342016a6', 0.93, x, y, x + side * 11, y + 1.3, x + side * 19, y - 0.3, x + side * 41, y + 1);
          for (const dy of [0.28, 0.72]) {
            const u = x + side * 9, v = h * dy;
            dot(u, v + 1, 2.1, 2.24, '#d0985d');
            dot(u, v, 2.04, 1.94, '#30231d');
            dot(u - 0.25, v - 0.44, 1.18, 0.95, '#71695c');
            dot(u - 0.59, v - 0.86, 0.66, 0.49, '#e3ceb0');
          }
        }
        line('#ffe2a55c', 1.15, 2, 2.6, w - 2, 2.6);
      });
    }
  }
}

const chips = {
  pine: [87, 5.2, ['#85765f', '#796d57', '#948768']],
  scrub: [226, 4.8, ['#ad946f', '#8f7657', '#bca580']],
  pebbles: [2170, 9.2, ['#a99a84', '#89897f', '#6c766c', '#9c8773', '#938e7d', '#c4b393', '#88817a']],
  shale: [1160, 11.8, ['#71687a', '#635f6b', '#847b84', '#84828e', '#696d79'], true],
  ashland: [340, 5.1, ['#665e67', '#59535a', '#3e3a42', '#8d7e7d'], true],
  tundra: [180, 5.9, ['#928573', '#87827a', '#767162', '#857e73']],
  trail: [220, 4.3, ['#968064', '#937956', '#b6a384']],
  track: [420, 4.7, ['#98866d', '#ad916b', '#77644c']],
  beach: [113, 3, ['#d3b38b', '#d2bc9e', '#f0d7b4']],
};

function shoreline(ink, key) {
  const { g, n, rand, at, tone, line, dot } = ink;
  const mud = key === 'mud';
  for (let i = 0; i < (mud ? 295 : 31); i++) {
    const x = rand() * n, y = rand() * n;
    if (mud && tone(x, y) > -0.17) continue;
    at(x, y, 19, mud ? 0 : rand() * TAU, () => {
      if (mud) {
        const r = rand() * 13 + 3;
        line('#a3b8a855', 1.35, -r, 0, 0, -1.6, r * 0.56, -0.6);
        line('#cfdfbf63', 0.92, -r * 0.5, -4, r * 0.4, -4.6);
      } else {
        const r = 2.8 + rand() * 3.2;
        dot(0, 1.2, r, r * 0.86, '#97684484');
        g.beginPath();
        g.moveTo(0, r);
        g.arc(0, r * 0.28, r, Math.PI * 1.12, Math.PI * 1.88);
        g.closePath();
        g.fillStyle = '#f9dfb6';
        g.fill();
        for (let j = -2; j <= 2; j++) line('#99654a8a', 0.55, j * r * 0.39, -r * 0.48 + Math.abs(j) * 0.4, 0, r);
      }
    });
  }
}

export function outdoorTile(key, size = 480) {
  const ink = underpaint(key, size);
  if (materials.get(key)?.outdoor) return landTile(key, ink);
  const { canvas, scatter } = ink;
  const ash = key === 'ashland', snow = key === 'tundra';
  scatter(1270, 2.1, ash ? ['#d6b7b252', '#21172563', '#c691796d'] :
    snow ? ['#f2ffff86', '#d8e6e98e', '#69584060'] : ['#fff0b14f', '#23141359', '#e5c27b63', '#56382560']);
  if (Object.hasOwn(roads, key)) paving(ink, key);
  if (Object.hasOwn(chips, key)) rockChips(ink, ...chips[key]);
  if (key === 'boardwalk') boardwalk(ink);
  if (key === 'boardwalk' || Object.hasOwn(roads, key)) ink.weather();
  if (key === 'mud' || key === 'beach') shoreline(ink, key);
  if (['pine', 'autumn', 'needles', 'trail'].includes(key)) woodland(ink, key);
  if (['pine', 'meadow', 'mossland', 'oldroad'].includes(key)) {
    const old = key === 'oldroad';
    if (!old) grassTufts(ink, key === 'meadow' ? 1040 : 470, 10.7,
      ['#b2c669c7', '#6d8d4197', '#b0b856bb', '#47542dc4', '#91ab507d'], true);
    botanical(ink, key);
  }
  if (key === 'scrub' || key === 'trail' || snow)
    grassTufts(ink, key === 'trail' ? 145 : 447, snow ? 12 : 16, snow ?
      ['#b2a584d1', '#856c55b6', '#e2debcaa'] : ['#ab9a5dcf', '#e4cb7abd', '#806437ab', '#dbc687b9'], true);
  return canvas;
}
