import { drawPathEdges } from './materials.mjs';
import { terrainTile, terrainColors } from './terrain.mjs';
import { outdoorTiles, outdoorTile, outdoorRepeat } from './outdoor-tiles.mjs';
import { routePoint, isGround, isOutdoor, coversMap } from './outdoors.mjs';
import { propSVG } from './props.mjs';
import { cells } from './prop-sheet.mjs';
import { paintPages,clearPaintPages } from './decor-raster.mjs';
import { decorCells,miniCells } from './decor-sheets.mjs';
import { catalog, bounds, radians, ordered, populatedBounds } from './model.mjs';
import { isAddress } from './large-towns.mjs';
import { hasUnlitArt, paintNight, releaseLighting } from './lighting.mjs';
import { usesNightSight } from './explore.mjs';
import { isBroken, layerRanks, layerOfObject, layersOf } from './construction.mjs';
import { sprite, characterImage } from '../faces.mjs';
import { clamp } from '../shared.mjs';
import { mapSource } from './map-visibility.mjs';
import { previewMap } from './map-preview.mjs';

const uriCache = new Map(),
  assets = new Map(),
  tiles = new Map();
let imageRevision = 0;
// Reuse textures on quick trips to the atlas. Immediately re-creating large
// canvases can allocate new graphics memory before Chrome frees the old ones.
// Release after the last editor or preview has been idle for 30 seconds.
let releaseTimer,
  activeScenes = 0;
export function beginScene() {
  activeScenes++;
  clearTimeout(releaseTimer);
}
export function endScene() {
  if (--activeScenes > 0) return;
  releaseTimer = setTimeout(() => {
    for (const { img, listeners } of assets.values()) {
      listeners.clear();
      img.onload = img.onerror = null;
      img.removeAttribute('src');
    }
    assets.clear();
    clearPaintPages();
    retainedArtwork.clear();
    uriCache.clear();
    for (const tile of tiles.values()) tile.width = 0;
    tiles.clear();
    if (fieldTile) fieldTile.width = 0;
    releaseLighting();
    fieldSource = fieldTile = gridTile = null;
  }, 30_000);
}
export function propURI(key, unlit = false, paint = null) {
  const id = (unlit ? 'unlit:' : '') + key + ':' + (paint?.finish||'')+':'+(paint?.wear||'')+':'+(paint?.fabric||'');
  if (!uriCache.has(id)) {
    uriCache.set(id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(propSVG(key, unlit, paint)));
    if (uriCache.size > 192) uriCache.delete(uriCache.keys().next().value);
  } else {
    const hit=uriCache.get(id);
    uriCache.delete(id);
    uriCache.set(id,hit);
  }
  return uriCache.get(id);
}
function getImage(url, redraw) {
  if (!url) return null;
  if (!assets.has(url)) {
    const img = new Image();
    const listeners = new Set();
    // The first synchronous draw of a large sprite sheet can still use a
    // downsampled decode. Refresh listeners when its full pixels are ready,
    // including views opened while the sheet was already loading.
    const sheet = url === '/art/prop-sheet.png' || url.startsWith('/art/decor-');
    const entry = { img, listeners, decoding: sheet && !!img.decode };
    const ready = () => {
      entry.decoding = false;
      imageRevision++;
      for (const f of listeners) f();
      listeners.clear();
    };
    img.onerror = ready;
    img.onload = () => entry.decoding ? img.decode().then(ready, ready) : ready();
    assets.set(url, entry);
    img.src = url;
    if (assets.size > 350) assets.delete(assets.keys().next().value);
  }
  const { img, listeners, decoding } = assets.get(url);
  // Chrome can report dimensions after the PNG header, long before drawImage can draw the pixels.
  if ((!img.complete || decoding) && redraw) listeners.add(redraw);
  return img.complete && img.naturalWidth ? img : null;
}
// At overview scale a town can have hundreds of tiny props. Avoid keeping
// a full SVG document and texture per design. Keep the original close-up
// path and use it as a fallback if the texture fails to load.
function overviewCell(o,unlit,density,thumbnail){
  const box=!unlit && !(o.wear || o.finish || o.fabric) && (cells[o.asset] || decorCells[o.asset]);
  // A gallery card is backed by a 2× canvas. Reusing the overview page
  // avoids decoding every collection when scrolling past tiny venue cards.
  if(box&&thumbnail&&miniCells[o.asset])return miniCells[o.asset];
  if(!box||o.w*density>box[2]*.75||o.h*density>box[3]*.75)return null;
  const mini=miniCells[o.asset];
  if(mini&&o.w*density<=mini[2]*(density<9?1.14:.86)&&o.h*density<=mini[3]*(density<9?1.14:.86))return mini;
  return box;
}
// A direct shadow on a complex vector can stall WebView2 for hundreds of
// milliseconds on first zoom. Paint it at the exact device transform first,
// then let the same canvas shadow operate on those pixels. One 1 MiB scratch
// surface per large editor, never a bitmap per item or a scaled close-up.
function shadowedVector(g, img, o, scratch) {
  const a = g.getTransform();
  const dx = (Math.abs(a.a) * o.w + Math.abs(a.c) * o.h) / 2;
  const dy = (Math.abs(a.b) * o.w + Math.abs(a.d) * o.h) / 2;
  const left = Math.floor(a.e - dx) - 2, top = Math.floor(a.f - dy) - 2;
  const w = Math.ceil(a.e + dx) + 2 - left, h = Math.ceil(a.f + dy) + 2 - top;
  if (w > 512 || h > 512) return false;
  if (!scratch.vector) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    scratch.vector = canvas.getContext('2d');
  }
  const tile = scratch.vector;
  if (!tile || tile.isContextLost?.()) return false;
  tile.resetTransform();
  tile.clearRect(0, 0, w, h);
  tile.setTransform(a.a, a.b, a.c, a.d, a.e - left, a.f - top);
  tile.drawImage(img, -o.w / 2, -o.h / 2, o.w, o.h);
  g.save();
  g.resetTransform();
  g.drawImage(tile.canvas, 0, 0, w, h, left, top, w, h);
  g.restore();
  return true;
}
function drawProp(g, o, x, y, density, redraw, night, painted, thumbnail, scratch) {
  const part=painted?.get(o);
  if(part&&!part.error) {
    if(part.canvas)g.drawImage(part.canvas,part.sx,part.sy,part.w,part.h,x,y,o.w,o.h);
    return;
  }
  // The shared overview sheet contains the lit artwork only.
  const unlit = hasUnlitArt(o,night);
  const box = overviewCell(o,unlit,density,thumbnail);
  if (box) {
    const sheetURL = box.length===5?'/art/decor-'+box[4]+'.png':'/art/prop-sheet.png';
    const sheet = getImage(sheetURL, redraw);
    if (sheet) {
      g.drawImage(sheet, box[0], box[1], box[2], box[3], x, y, o.w, o.h);
      return;
    }
    if (!assets.get(sheetURL)?.img.complete) return;
  }
  const img = getImage(propURI(o.asset, unlit, o), redraw);
  if (!img || (scratch && g.shadowBlur && shadowedVector(g,img,o,scratch))) return;
  g.drawImage(img, x, y, o.w, o.h);
}
export function cameraFit(plan, level, size, all = false, player = false) {
  let [x, y, r, b] = all ? [0, 0, plan.width, plan.height] : populatedBounds(plan, level);
  if (!all && level.sight?.length) {
    x = plan.width;
    r = 0;
    y = level.sight[0][0];
    b = level.sight.at(-1)[0] + 1;
    for (const [, left, right] of level.sight) {
      x = Math.min(x, left);
      r = Math.max(r, right);
    }
  }
  const gap = player ? 18 : 65,
    blank = !level.objects.length && !level.sight;
  return {
    cx: (x + r) / 2,
    cy: (y + b) / 2,
    px:
      blank && !all
        ? 34
        : clamp(Math.min((size.w - 34) / (r - x + 1.35), (size.h - gap * 2) / (b - y + 1.35)), 0.45, 82),
  };
}
export const swatches = {
  oak: '#a7693a',
  stone: '#747067',
  marble: '#ceb481',
  walnut: '#79472a',
  sand: '#bd925d',
  ...terrainColors,
  ...outdoorTiles,
  ash: '#968977',
  tile: '#a19173',
  moss: '#546344',
  night: '#454f59',
  brick: '#964f3a',
};
const recipe = {
  oak: [0, 'saturate(.64) brightness(.84)'],
  stone: [1, 'saturate(.6)'],
  marble: [2, 'brightness(.94)'],
  walnut: [3, 'saturate(.76) brightness(1.13)'],
  sand: [1, 'sepia(.92) saturate(1.45) brightness(1.2)', '#dc974328'],
  ash: [0, 'saturate(.13) brightness(1.1)'],
  tile: [2, 'brightness(1)'],
  moss: [1, 'hue-rotate(38deg) saturate(1.5) brightness(.9)', '#56662938'],
  night: [1, 'saturate(.3) brightness(.7)', '#34436478'],
  brick: [1, 'sepia(.66) saturate(1.85)', '#9135226c'],
};
// Flecks of lichen hug the actual dark joints between the slate blocks.
// Wrap the neighbour sample too, so no clean strip marks the tile boundary.
function ageSlate(g, size) {
  const image = g.getImageData(0, 0, size, size), rgba = image.data;
  const shadow = new Uint8Array(size * size);
  for (let i = 0; i < shadow.length; i++) shadow[i] = rgba[i * 4 + 1] < 81;
  let seed = 62942;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 9100; i++) {
    const x = Math.floor(rand() * size), y = Math.floor(rand() * size);
    if (!shadow[y * size + x] || rand() < 0.41) continue;
    const r = 1.4 + rand() * 5, pigment = rand() * 42;
    for (let j = 0; j < 42; j++) {
      const a = (x + Math.round((rand() + rand() - 1) * r * 2) + size) % size;
      const b = (y + Math.round((rand() + rand() - 1) * r * 1.4) + size) % size;
      const k = 4 * (a + b * size), fleck = pigment + rand() * 39 - 20;
      rgba[k] = rgba[k] * 0.38 + 38 + fleck * 0.71;
      rgba[k + 1] = rgba[k + 1] * 0.38 + 51 + fleck * 0.69;
      rgba[k + 2] = rgba[k + 2] * 0.38 + 19 + fleck * 0.31;
    }
  }
  g.putImageData(image, 0, 0);
}
// Break up visible repetitions across a whole field. Overlap soft-edged samples
// of the same tile at varied offsets and rotations, wrapping across all four edges.
const naturalGround = new Set([
  'pine',
  'grass',
  'field',
  'scrub',
  'meadow',
  'needles',
  'mossland',
  'autumn',
  'tundra',
  'mud',
  'ashland',
  'swamp',
  'dune',
  'beach',
  'snow',
]);
let fieldSource, fieldTile;
function variedGround(source) {
  if (fieldSource === source) return fieldTile;
  const unit = Math.min(384, source.width),
    size = 4 * unit;
  const large = document.createElement('canvas'),
    stamp = document.createElement('canvas');
  large.width = large.height = size;
  stamp.width = stamp.height = unit;
  const g = large.getContext('2d', { alpha: false, willReadFrequently: true }),
    s = stamp.getContext('2d', { willReadFrequently: true });
  for (let y = 0; y < size; y += unit)
    for (let x = 0; x < size; x += unit) g.drawImage(source, x, y, unit, unit);
  const mask = s.createRadialGradient(unit / 2, unit / 2, unit * 0.31, unit / 2, unit / 2, unit * 0.5);
  mask.addColorStop(0, 'black');
  mask.addColorStop(1, 'transparent');
  let seed = 8127;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sample = s.createPattern(source, 'repeat');
  for (let i = 0; i < 64; i++) {
    s.globalCompositeOperation = 'copy';
    sample.setTransform(
      new DOMMatrix()
        .translate(random() * unit, random() * unit)
        .rotate(90 * Math.floor(random() * 4))
        .scale(unit / source.width),
    );
    s.fillStyle = sample;
    s.fillRect(0, 0, unit, unit);
    s.globalCompositeOperation = 'destination-in';
    s.fillStyle = mask;
    s.fillRect(0, 0, unit, unit);
    const x = Math.round((((i % 8) + random()) * unit) / 2),
      y = Math.round(((Math.floor(i / 8) + random()) * unit) / 2);
    for (let u = x; u > -unit; u -= size) for (let v = y; v > -unit; v -= size) g.drawImage(stamp, u, v);
  }
  stamp.width = 0;
  if (fieldTile) fieldTile.width = 0;
  fieldSource = source;
  fieldTile = large;
  return large;
}
// A tile is immutable until it is evicted. Share its repeat transform across
// walls, paths and floors in this context. World-aligned ground has its own origin.
const tilePatterns = new WeakMap();
function texture(ctx, key, redraw, ground = null) {
  if (!Object.hasOwn(swatches, key)) key = 'oak';
  if (!tiles.has(key) && Object.hasOwn(outdoorTiles, key)) tiles.set(key, outdoorTile(key));
  if (!tiles.has(key) && Object.hasOwn(terrainColors, key)) tiles.set(key, terrainTile(key));
  if (!tiles.has(key)) {
    const sheet = getImage('/art/floors.png', redraw);
    if (!sheet) return swatches[key];
    const t = document.createElement('canvas'),
      s = 512;
    t.width = t.height = s;
    const g = t.getContext('2d', { alpha: false, willReadFrequently: true }),
      [q, filter, wash] = recipe[key] || recipe.oak;
    fill(g, 0, 0, s, s, swatches[key]);
    g.filter = filter;
    const w = sheet.naturalWidth / 2,
      H = sheet.naturalHeight / 2;
    const span = key === 'brick' ? s / 2 : s;
    for (let x = 0; x < s; x += span)
      for (let y = 0; y < s; y += span)
        g.drawImage(sheet, (q % 2) * w + 2, Math.floor(q / 2) * H + 2, w - 4, H - 4, x, y, span, span);
    g.filter = 'none';
    if (wash) {
      g.fillStyle = wash;
      g.fillRect(0, 0, s, s);
    }
    if (key === 'moss') ageSlate(g, s);
    if (key === 'tile') {
      g.fillStyle = '#132434bd';
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++)
          if ((i + j) % 2 === 0) g.fillRect((i * s) / 6, (j * s) / 6, s / 6 + 0.5, s / 6 + 0.5);
    }
    tiles.set(key, t);
  }
  const fresh=tiles.get(key);
  tiles.delete(key);tiles.set(key,fresh);
  if(tiles.size>48){
    const oldest=tiles.keys().next().value;
    tiles.get(oldest).width=0;tiles.delete(oldest);
  }
  const vary = ground && naturalGround.has(key);
  const source = vary ? variedGround(tiles.get(key)) : tiles.get(key);
  if (!ground) {
    const cached = tilePatterns.get(source)?.get(ctx);
    if (cached) return cached;
  }
  const patt = ctx.createPattern(source, 'repeat');
  if (!patt) return swatches[key];
  const scale = ((outdoorRepeat[key] || (key === 'oak' ? 8 : 6)) * (vary ? 4 : 1)) / source.width;
  const transform = new DOMMatrix();
  if (ground) transform.translateSelf(-ground.x, -ground.y);
  patt.setTransform(transform.scale(scale));
  if (!ground) {
    if (!tilePatterns.has(source)) tilePatterns.set(source, new WeakMap());
    tilePatterns.get(source).set(ctx, patt);
  }
  return patt;
}
export function materialPreview(canvas, key) {
  const g = canvas.getContext('2d', { willReadFrequently: true });
  function show() {
    if (!canvas.isConnected) return;
    g.setTransform(30, 0, 0, 30, 0, 0);
    fill(g, 0, 0, 6, 2, texture(g, key, show));
  }
  show();
}
function fill(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function rect(g, x, y, w, h, color, width) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.strokeRect(x, y, w, h);
}
function circle(g, r, color, stroke, w) {
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  if (color) {
    g.fillStyle = color;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = w;
    g.stroke();
  }
}
function local(g, o) {
  g.save();
  g.translate(o.x, o.y);
  if (o.angle) g.rotate(radians(o));
}
function contour(g, o) {
  g.beginPath();
  if (o.outline) {
    for (const [u, v] of o.outline) g.lineTo((u - 0.5) * o.w, (v - 0.5) * o.h);
    g.closePath();
  } else g.rect(-o.w / 2, -o.h / 2, o.w, o.h);
}
function traceRoute(g, o) {
  g.beginPath();
  g.lineJoin = g.lineCap = 'round';
  const [x, y] = routePoint(o, o.route[0]);
  g.moveTo(x, y);
  // A zero-length subpath can be dropped entirely by canvas rasterizers.
  if (o.route.length === 1 || (o.w <= o.pathWidth && o.h <= o.pathWidth)) g.lineTo(x + 0.001, y);
  else for (let i = 1; i < o.route.length; i++) g.lineTo(...routePoint(o, o.route[i]));
}
function stripe(g, width, material) {
  g.lineWidth = width;
  g.strokeStyle = material;
  g.stroke();
}
let gridTile;
function strokeGrid(g, w, px) {
  const gap = px < 5 ? 10 : px < 10 ? 5 : 1;
  const size = Math.max(2, Math.round(px * gap));
  if (!gridTile || gridTile.width !== size) {
    gridTile = document.createElement('canvas');
    gridTile.width = gridTile.height = size;
    const tile = gridTile.getContext('2d');
    tile.fillStyle = '#24160f40';
    tile.fillRect(0, 0, size, 1);
    tile.fillRect(0, 1, 1, size);
  }
  const pattern = g.createPattern(gridTile, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(gap / size));
  stripe(g, w, pattern);
}
// Stroke using map coordinates so adjacent pieces of the same road share a texture.
function drawStroke(g, o, plan, px, redraw, grid, highlight) {
  if (o.angle) g.rotate(-radians(o));
  g.translate(-o.x, -o.y);
  g.beginPath();
  g.rect(0, 0, plan.width, plan.height);
  g.clip();
  g.save();
  g.translate(o.x, o.y);
  if (o.angle) g.rotate(radians(o));
  traceRoute(g, o);
  g.restore();
  g.lineJoin = g.lineCap = 'round';
  const w = o.pathWidth;
  if (highlight) stripe(g, w + 5 / px, highlight);
  if (o.layer === 'path') {
    stripe(g, w + 0.18, '#21160f45');
    stripe(g, w + 0.08, '#38231889');
  }
  const ruts = o.style === 'track' && o.layer === 'path';
  const surface = texture(g, ruts ? 'dirt' : o.style, redraw);
  if (o.blend) {
    g.save();
    const opacity=g.globalAlpha;
    for (let i=4; i>=0; i--) {
      g.globalAlpha=opacity*(i===0?1:.26);
      stripe(g,w*(1-o.blend*.45+i*o.blend*.18),surface);
    }
    g.restore();
  } else stripe(g, w, surface);
  if (ruts) {
    stripe(g, w * 0.53, '#43230e6e');
    stripe(g, w * 0.32, texture(g, 'dirt', redraw));
  }
  if (o.layer === 'path') drawPathEdges(g,o,px);
  if (grid) strokeGrid(g, w, px);
}
// Paint architecture once at close-up resolution. The small canvases use
// the same lifetime as floor samples. No per-block gradients while panning.
function detail(paint, width, height) {
  if (!tiles.has(paint)) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.lineJoin = g.lineCap = 'round';
    paint(g, width, height);
    tiles.set(paint, canvas);
  }
  return tiles.get(paint);
}
function enamel(g, x, y, u, v, ...colors) {
  const gradient = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  return gradient;
}
function facet(g, color, ...points) {
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
function stud(g, x, y, r) {
  g.save();
  g.translate(x, y);
  circle(g, r + 1.4, '#362419');
  circle(g, r, enamel(g, -r, -r, r, r, '#fff3bc', '#efb65c', '#975624', '#673515'));
  g.translate(-0.2 * r, -0.37 * r);
  circle(g, r * 0.26, '#fff2b0');
  g.restore();
}
const joints = [0, 136, 254, 380, 526, 630, 754, 895, 1019, 1128, 1267, 1393, 1536];
function ashlar(g, width, height) {
  const palette = ['#867660', '#736859', '#98836b', '#847869', '#776754', '#948069', '#8e8070'];
  let seed = 62928;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  fill(g, 0, 0, width, height, '#2b211b');
  for (let i = 1; i < joints.length; i++) {
    const x = joints[i - 1], w = joints[i] - x;
    g.save();
    g.translate(x, 0);
    const chip = 5 + rand() * 12;
    const edge = enamel(g, 0, 2, 13, 61, '#e1c592', '#a28f72', '#6a5646', '#49392e');
    facet(g, edge, 2, 8, 8, 1, w - chip, 1, w - 2, 7, w - 2, 54, w - 9, 62, 9, 62, 2, 54);
    facet(g, '#ceb489a1', 2, 8, 11, 6, 9, 50, 2, 54);
    facet(g, '#37281fcc', w - 11, 7, w - 2, 8, w - 2, 54, w - 11, 49);
    facet(g, palette[i % palette.length], 8, 11, 14, 7, w - chip - 3, 7, w - 9, 12,
      w - 10, 47, w - 15, 52, 18, 53, 8, 47);
    g.clip();
    fill(g, 0, 0, w, height, enamel(g, 0, 0, w * 0.63, 54, '#fce7bc42', '#ecd8aa0f', '#3b302b3e'));
    for (let j = 0; j < 220; j++) {
      const u = rand() * w, v = rand() * height, r = 0.7 + rand() ** 3 * 4.7;
      g.beginPath();
      g.ellipse(u, v, r, r * (0.32 + rand() * 0.47), -rand(), 0, Math.PI * 2);
      g.fillStyle = rand() < 0.5 ? '#f5e1b83d' : '#41342b38';
      g.fill();
    }
    const cut = w * (0.24 + rand() * 0.44);
    if (i % 3) {
      facet(g, '#483c33b0', cut, 6, cut + 7, 7, cut - 5, 17, cut + 4, 24, cut - 19, 38,
        cut + 1, 23, cut - 8, 17);
      facet(g, '#efdaad99', cut + 7, 6, cut + 10, 7, cut - 3, 17, cut + 6, 24, cut - 6, 16);
    }
    g.restore();
  }
}
function wall(g, L, T = 0.4) {
  const x = -L / 2, y = -T / 2;
  fill(g, x - 0.05, y - 0.04, L + 0.1, T + 0.18, '#241a17');
  fill(g, x - 0.03, -y, L + 0.06, 0.073, '#49382b');
  const course = detail(ashlar, 1536, 64);
  const blocks = Math.max(1, Math.round(L / 0.84)), w = L / blocks;
  for (let i = 0; i < blocks; i += 12) {
    const span = Math.min(12, blocks - i);
    g.drawImage(course, 0, 0, joints[span], 64, x + i * w, y, span * w, T);
  }
}
function pier(g) {
  facet(g, '#291c17', 0, 16, 16, 0, 112, 0, 128, 16, 128, 112, 112, 128, 16, 128, 0, 112);
  facet(g, enamel(g, 0, 10, 43, 102, '#e6c997', '#af9067', '#655039', '#49352b'),
    8, 19, 20, 7, 108, 7, 120, 19, 120, 102, 108, 114, 20, 114, 8, 102);
  fill(g, 20, 18, 88, 82, '#463226');
  fill(g, 23, 21, 82, 76, enamel(g, 19, 18, 94, 103, '#ad9371', '#867157', '#65503d'));
  facet(g, '#51402f', 64, 22, 101, 60, 64, 98, 27, 60);
  facet(g, '#d3ac6f', 64, 27, 96, 59, 64, 91, 32, 59);
  facet(g, '#6d4a2d', 64, 36, 87, 59, 64, 82, 41, 59);
  stud(g, 64, 59, 13);
  for (const x of [32, 96]) for (const y of [30, 88]) stud(g, x, y, 3.75);
}
function roomBorder(g, o) {
  const x = -o.w / 2, y = -o.h / 2;
  for (let s = 0; s < 4; s++) {
    g.save();
    g.rotate((Math.PI / 2) * s);
    const length = s % 2 ? o.h : o.w, d = s % 2 ? o.w : o.h;
    g.translate(0, -d / 2);
    wall(g, length + 0.18);
    g.restore();
  }
  const cap = detail(pier, 128, 128);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) g.drawImage(cap, x * i - 0.28, y * j - 0.28, 0.56, 0.56);
}
function jamb(g, w, h) {
  fill(g, 0, 0, w, h, '#261913');
  fill(g, 5, 5, w - 10, h - 10, enamel(g, 5, 0, w - 5, 0, '#a86934', '#e7ac63', '#95602e', '#593218'));
  fill(g, 12, 24, 4, h - 48, '#61371d99');
  fill(g, 17, 24, 2, h - 48, '#f9ba6a');
  for (const y of [7, h - 28, h / 2 - 11]) {
    fill(g, 3, y, w - 6, 22, '#36271f');
    fill(g, 5, y + 3, w - 10, 14, enamel(g, 5, y, w - 5, y + 8, '#b5742e', '#ecbf75', '#92602c'));
    stud(g, w / 2, y + 10, 4);
  }
}
function oakLeaf(g, w, h) {
  fill(g, 0, 0, w, h, '#422318');
  const width = w / 7;
  for (let i = 0; i < 7; i++) {
    const x = i * width;
    const stain = ['#a25222', '#b86b2b', '#ad5b20', '#bd6b29'][i % 4];
    fill(g, x + 1, 0, width - 2.5, h, enamel(g, 0, 0, 0, h, '#602f18', '#dc883b', stain, '#813d1c'));
    fill(g, x + 2, 14, 2.5, h - 25, '#ffc7729c');
    for (let k = 0; k < 5; k++) {
      const u = x + 8 + k * 9;
      facet(g, k % 2 ? '#f1a85389' : '#7937136b', u, 15, u + 2 + i % 4, 40 + i * 5, u - 1, h - 11, u - 2, 42);
    }
  }
  for (const y of [7, h - 24]) {
    fill(g, 0, y, w, 18, '#552914');
    fill(g, 0, y, w, 12, enamel(g, 0, y, 0, y + 12, '#ffc772', '#bd6d29', '#864716'));
    facet(g, '#2c2523', 0, y - 2, 67, y - 2, 91, y + 7, 67, y + 15, 0, y + 15);
    fill(g, 0, y, 64, 2, '#c6a575');
    for (const x of [17, 55]) stud(g, x, y + 6, 3.8);
  }
  facet(g, '#432d22', 303, 25, 333, 54, 303, 84, 273, 54);
  facet(g, '#76502a', 303, 31, 325, 54, 303, 76, 281, 54);
  g.save();
  g.translate(303, 60);
  circle(g, 13, null, '#362116', 10);
  circle(g, 13, null, '#f1bd61', 5.5);
  g.restore();
  stud(g, 303, 46, 7.5);
}
function lancet(g, w, h) {
  fill(g, 0, 0, w, h, '#251e1a');
  fill(g, 5, 3, w - 10, h - 6, enamel(g, 0, 0, 0, h, '#21465f', '#a0f4fa', '#4694ae', '#23465c'));
  facet(g, '#e6fffb95', 6, 19, 38, 4, 62, 4, 6, 61);
  facet(g, '#c3f5ff9b', 34, 96, 101, 26, 101, 55, 56, 96);
  facet(g, '#132f3d9d', 5, 51, 56, 0, 107, 51, 56, 103);
  facet(g, '#80dbe7', 11, 51, 56, 7, 101, 51, 56, 95);
  facet(g, '#d6fcff9c', 13, 50, 55, 10, 73, 28, 32, 69);
  fill(g, 3, 0, 2, h, '#e5c785');
  stud(g, 56, 51, 5);
}
function opening(g, o) {
  const w = Math.max(0.58, o.w), x = -w / 2;
  if (o.w < w) g.scale(o.w / w, 1);
  fill(g, x, -0.27, w, 0.58, '#261a15');
  fill(g, x, -0.246, w, 0.047, '#a57c4d');
  fill(g, x, 0.193, w, 0.052, '#855832');
  if (o.kind === 'door') {
    const panel = detail(oakLeaf, 384, 108);
    if (o.arch) {
      fill(g,x+.06,-.34,w-.12,.68,'#b49d79');
      fill(g,x+.06,-.19,w-.12,.38,'#d7c39f');
      for (const edge of [x,-x]) {
        fill(g,edge-.21,-.37,.42,.74,'#3c3228');
        fill(g,edge-.16,-.33,.32,.61,'#a39682');
        circleAt(g,edge,0,.18,'#d3c5a5');
      }
      return;
    } else if (o.doorState === 'broken' && !o.hidden) {
      fill(g, x + 0.06, -0.27, w - 0.12, 0.58, '#ad906b');
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side * w, side);
        facet(g, '#56301e', -0.47, -0.18, -0.21, -0.19, -0.31, -0.03, -0.14, 0.04,
          -0.35, 0.11, -0.29, 0.22, -0.47, 0.2);
        facet(g, '#d08b52', -0.43, -0.14, -0.25, -0.15, -0.33, -0.04, -0.43, -0.04);
        facet(g, '#a35b33', -0.44, 0, -0.18, 0.04, -0.39, 0.09, -0.32, 0.16, -0.44, 0.16);
        facet(g, '#744125', -0.17, 0.28, 0.15, 0.38, 0.09, 0.45, -0.09, 0.37);
        facet(g, '#eab271', -0.17, 0.28, 0.15, 0.38, 0.04, 0.38);
        g.restore();
      }
    } else if (o.doorState === 'open' && !o.hidden) {
      fill(g, x + 0.07, -0.28, w - 0.14, 0.64, '#947655');
      fill(g, x + 0.07, -0.18, w - 0.14, 0.37, '#bd9e72');
      for (const side of w < 2.3 ? [1] : [1, -1]) {
        g.save();
        g.scale(side, 1);
        g.translate(x + 0.07, 0);
        g.rotate(-Math.PI * 0.42);
        g.drawImage(panel, 0, -0.13, (w - 0.1) / (w < 2.3 ? 1 : 2), 0.26);
        g.restore();
      }
    } else if (w < 2.3) g.drawImage(panel, x + 0.04, -0.19, w - 0.08, 0.38);
    else {
      g.drawImage(panel, x + 0.04, -0.19, -x - 0.048, 0.38);
      g.save();
      g.scale(-1, 1);
      g.drawImage(panel, x + 0.04, -0.19, -x - 0.048, 0.38);
      g.restore();
    }
    if (o.doorState === 'locked') {
      g.save();
      g.rotate(-radians(o));
      circle(g, 0.31, '#4d211d', '#deaf6c', 0.055);
      g.strokeStyle = '#ffdf95';
      g.lineWidth = 0.055;
      g.beginPath();
      g.arc(0, -0.06, 0.1, Math.PI, Math.PI * 2);
      g.stroke();
      fill(g, -0.14, -0.06, 0.28, 0.21, '#ffdf95');
      g.restore();
    }
  } else {
    const glass = detail(lancet, 112, 102);
    const count = Math.max(1, Math.round(w / 0.43)), span = (w - 0.115) / count;
    for (let i = 0; i < count; i++) g.drawImage(glass, x + 0.0575 + i * span, -0.19, span, 0.38);
  }
  const post = detail(jamb, 48, 160);
  for (const side of [x, -x]) g.drawImage(post, side - 0.1, -0.34, 0.2, 0.68);
}
function circleAt(g,x,y,r,color) {
  g.beginPath();
  g.arc(x,y,r,0,Math.PI*2);
  g.fillStyle=color;
  g.fill();
}
function drawFace(g, e, size, redraw) {
  const tile = sprite(e), picture=characterImage(e),
    img = getImage(picture || tile?.src || '', redraw);
  const r = size / 2;
  circle(g, r + 0.04, '#1b211e', '#1c1914', 0.09);
  if (img) {
    g.save();
    circle(g, r - 0.025);
    g.clip();
    if (picture) {
      const d = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - d) / 2, (img.height - d) / 2, d, d, -r, -r, size, size);
    } else {
      const w = img.width / tile.count,
        h = img.height / tile.count;
      g.drawImage(img, tile.x * w, tile.y * h, w, h, -r, -r, size, size);
    }
    g.restore();
  } else {
    g.fillStyle = '#f9daad';
    g.font = '600 ' + size * 0.5 + 'px Georgia';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(e.name[0] || '?', 0, 0.02);
  }
  circle(g, r, null, e.type === 'character' ? '#9aeac7' : '#fac76c', 0.075);
}
function label(g, o, text, size = 0.44) {
  g.font = '600 ' + size + 'px Book,Georgia';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = Math.min(o.w || 15, g.measureText(text).width + 0.48),
    h = size * 1.45;
  g.fillStyle = '#181b19e8';
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 0.095);
  g.fill();
  g.strokeStyle = '#c9a067';
  g.lineWidth = 0.025;
  g.stroke();
  g.fillStyle = '#ffeac7';
  g.fillText(text, 0, 0, Math.max(w - 0.2, 0.1));
}

// Draw token names in screen pixels, outside the portrait's shadow, rotation
// and opacity. The hovered name goes last so handles and other tokens can't cover it.
function tokenNames(g, tokens, { people, w, h, ratio }, { cam, names, hover, npcTags }) {
  const { cx, cy, px } = cam;
  g.save();
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 1;
  function draw(o, hovered) {
    const entry = people.get(o.entryId);
    const tag = entry?.type === 'npc' && npcTags?.get(entry.id);
    if (!hovered && !names && !tag) return;
    const name = tag || entry?.name;
    if (!name) return;
    const x = w / 2 + (o.x - cx) * px, y = h / 2 + (o.y - cy) * px;
    const r = o.w * px / 2;
    if (x + r < 0 || x - r > w || y + r < 0 || y - r > h) return;
    const size = hovered ? 14 : clamp(Math.round(px * 0.55), 10, 14);
    g.font = '600 ' + size + 'px DM, "Segoe UI", sans-serif';
    const width = Math.min(w - 8, hovered ? 420 : Math.max(72, 8 * px), Math.ceil(g.measureText(name).width) + 16);
    const height = size + 10;
    if (width <= 16) return;
    const left = Math.round(clamp(x - width / 2, 4, w - width - 4));
    const below = y + r + 10;
    const top = Math.round(clamp(below + height <= h - 4 ? below : y - r - height - 10, 4, h - height - 4));
    g.beginPath();
    g.roundRect(left + 0.5, top + 0.5, width - 1, height - 1, 5);
    g.fillStyle = '#161c1a';
    g.fill();
    g.strokeStyle = tag ? '#8bd5b8' : '#c9a067';
    g.stroke();
    g.fillStyle = tag ? '#c1f3df' : '#fff2d6';
    g.fillText(name, left + width / 2, top + height / 2, width - 16);
  }
  if (names || npcTags?.size) for (const o of tokens) if (o.id !== hover) draw(o, false);
  const focus = hover && tokens.find(o => o.id === hover);
  if (focus) draw(focus, true);
  g.restore();
}
export function overview(canvas, scene, view) {
  const { w, h, plan, sorted } = scene,
    { cam } = view;
  const g = canvas.getContext('2d');
  const unit = Math.min(canvas.width / plan.width, canvas.height / plan.height);
  const dx = (canvas.width - plan.width * unit) / 2,
    dy = (canvas.height - plan.height * unit) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  fill(g, 0, 0, canvas.width, canvas.height, '#121715');
  g.translate(dx, dy);
  g.scale(unit, unit);
  fill(g, 0, 0, plan.width, plan.height, '#2d3831');
  for (const o of sorted) {
    if (o.kind === 'token') {
      fill(g, o.x - 3 / unit, o.y - 3 / unit, 6 / unit, 6 / unit, '#ffd58e');
      continue;
    }
    if (!['room', 'floor', 'wall'].includes(o.kind)) continue;
    local(g, o);
    if (o.route) {
      traceRoute(g, o);
      stripe(g, o.pathWidth, o.hidden ? '#714943' : swatches[o.style]);
      g.restore();
      continue;
    }
    contour(g, o);
    g.fillStyle = o.hidden ? '#714943' : swatches[o.style] || '#997050';
    g.fill();
    if (o.kind !== 'floor') {
      g.strokeStyle = '#d0b28b';
      g.lineWidth = 1.8 / unit;
      g.stroke();
    }
    g.restore();
  }
  const x = cam.cx - w / (2 * cam.px),
    y = cam.cy - h / (2 * cam.px);
  fill(g, x, y, w / cam.px, h / cam.px, '#b4e1d42b');
  rect(g, x, y, w / cam.px, h / cam.px, '#c7ffed', 3 / unit);
  return { unit, dx, dy };
}
function drawGrid(g, x1, y1, x2, y2, px, over) {
  const gap = px < 5 ? 10 : px < 10 ? 5 : 1;
  g.strokeStyle = over ? '#24160f40' : '#c3d0be1b';
  g.lineWidth = 0.92 / px;
  g.beginPath();
  for (let i = Math.ceil(x1 / gap) * gap; i <= x2; i += gap) {
    g.moveTo(i, y1);
    g.lineTo(i, y2);
  }
  for (let i = Math.ceil(y1 / gap) * gap; i <= y2; i += gap) {
    g.moveTo(x1, i);
    g.lineTo(x2, i);
  }
  g.stroke();
}


// Index large, stable storeys in 24-square sections. A replaced object list
// releases its index and large background images stay in a single bucket.
const sections = new WeakMap();
const retainedArtwork = new Set();
function releaseDistantArt(art,visibles) {
  const visible = new Set();
  for (const o of visibles) if (o.artId && art?.has(o.artId)) {
    const record=art.get(o.artId);
    visible.add(mapSource(record)?.image || record.image);
  }
  for (const src of retainedArtwork) {
    if (visible.has(src)) continue;
    const cached = assets.get(src);
    if (cached) {
      cached.listeners.clear();
      cached.img.onload = cached.img.onerror = null;
      cached.img.removeAttribute('src');
      assets.delete(src);
    }
    retainedArtwork.delete(src);
  }
  for (const src of visible) retainedArtwork.add(src);
}
export function inViewport(list,x1,y1,x2,y2,stable=true) {
  const intersects = o => {
    const [a,b,c,d] = bounds(o);
    return c>=x1 && d>=y1 && a<=x2 && b<=y2;
  };
  if (!stable || list.length < 400 || (x2-x1)*(y2-y1) > 160*160) return list.filter(intersects);
  return sectionCandidates(list,x1,y1,x2,y2).filter(intersects);
}
// Return a conservative subset in paint order. The ordinary hit test still
// decides rotated bounds, contours, strokes, locking and circular token hits.
export function pointerCandidates(list,p) {
  if (list.length < 200) return list;
  const pad = .3; // editor hit tolerance <= .2 in each local axis, even at 45°
  return sectionCandidates(list,p.x-pad,p.y-pad,p.x+pad,p.y+pad);
}
function sectionCandidates(list,x1,y1,x2,y2) {
  const cell = v => Math.floor(v/24);
  if (!sections.has(list)) {
    const grid=new Map(), large=[];
    list.forEach((o,i) => {
      const extent = bounds(o);
      // A token's circular hit target can extend outside a rectangular icon.
      if (o.kind === 'token' && o.h < o.w) {
        extent[0] = Math.min(extent[0],o.x-o.w/2);
        extent[1] = Math.min(extent[1],o.y-o.w/2);
        extent[2] = Math.max(extent[2],o.x+o.w/2);
        extent[3] = Math.max(extent[3],o.y+o.w/2);
      }
      const [a,b,c,d]=extent.map(cell);
      if ((c-a+1)*(d-b+1)>12) {large.push(i);return;}
      for (let y=b; y<=d; y++) for (let x=a; x<=c; x++) {
        const key=y*128+x;
        if (!grid.has(key)) grid.set(key,[]);
        grid.get(key).push(i);
      }
    });
    sections.set(list,{grid,large});
  }
  const {grid,large}=sections.get(list), found=new Set(large);
  for(let y=cell(y1);y<=cell(y2);y++) for(let x=cell(x1);x<=cell(x2);x++)
    for (const i of grid.get(y*128+x)||[]) found.add(i);
  return [...found].sort((a,b)=>a-b).map(i=>list[i]);
}
function drawMemory(g,tiles,x1,y1,x2,y2,px) {
  const shades=['','#242e2e','#42382e','#203842','#2d4035','#483e30','#383b3b'];
  g.save();
  g.strokeStyle='#897e68';
  g.lineWidth=Math.max(.08,1.1/px);
  g.beginPath();
  for(const [y,l,r,bits] of tiles) {
    if(y<y1-1 || y>y2 || r<x1 || l>x2) continue;
    fill(g,l,y,r-l,1,shades[bits & 7]);
    if(bits & 8) {g.moveTo(l,y);g.lineTo(r,y);}
    if(bits & 32) {g.moveTo(l,y+1);g.lineTo(r,y+1);}
    if(bits & 80) for(let x=l;x<r;x++) {
      if(bits & 16) {g.moveTo(x,y);g.lineTo(x,y+1);}
      if(bits & 64) {g.moveTo(x+1,y);g.lineTo(x+1,y+1);}
    }
  }
  g.stroke();
  g.restore();
}
function constructionDetails(g,o,px) {
  const w=o.w,h=o.h,x=-w/2,y=-h/2;
  if (o.structure === 'bridge' || o.structure === 'balcony') {
    const span=o.structure === 'bridge' && h>w;
    g.save();
    if (span) g.rotate(Math.PI/2);
    const l=span?h:w,b=span?w:h;
    for(const side of [-1,1]) {
      const edge=side*(b/2-.08);
      fill(g,-l/2,edge-.09,l,.18,'#382318');
      fill(g,-l/2,edge-.07,l,.055,'#b68655');
      for(let i=0;i<Math.min(96,Math.ceil(l));i++) circleAt(g,i-l/2+.24,edge,.115,'#d7ad74');
    }
    g.restore();
  } else if (o.structure === 'cliff' || o.structure === 'roof') {
    const roof=o.structure==='roof';
    rect(g,x,y,w,h,roof?'#6c3724':'#38312a',.19);
    if (roof) {
      fill(g,x,-.1,w,.2,'#633420');
      fill(g,x,-.1,w,.055,'#dfac74');
    } else for(let i=0;i<Math.min(160,Math.ceil(w/.6));i++) {
      const a=x+i*.6;
      facet(g,'#231d18af',a,-y,a+.32,-y+.18+(i%3)*.10,a+.57,-y);
    }
  }
  if (o.elevation && px>13 && w*px>30) {
    g.save();
    g.translate(x+.15,y+.15);
    g.scale(1/px,1/px);
    const label=(o.elevation>0?'+':'')+o.elevation+' ft';
    g.font='600 11px system-ui';
    fill(g,0,0,g.measureText(label).width+8,16,'#131b1cdb');
    g.fillStyle='#ffe2a5';
    g.fillText(label,4,12);
    g.restore();
  }
}
function drawRuins(g,o,redraw) {
  const n=clamp(Math.round(o.w/1.1),1,32);
  const img = getImage(propURI('rubble'),redraw);
  if (!img) return;
  g.globalAlpha *= .8;
  for(let i=0;i<n;i++) {
    const x=(i+.5)*o.w/n-o.w/2,y=Math.sin(i*7.7)*o.h*.23;
    const width=Math.min(o.w/n*1.35,2.4);
    g.drawImage(img,x-width/2,y-width*.32,width,width*.64);
  }
}
const isCanopy = o => catalog.get(o.asset)?.canopy || o.asset === 'oak-tree' || o.asset === 'tree' || o.asset === 'fir';
const underCanopy = (o,t) => !t.hidden && ((t.x-o.x)/o.w)**2 + ((t.y-o.y)/o.h)**2 < .24;
// Only crossing a tree's edge changes the tree, even when several tokens move.
// Match the renderer's token culling at the edges of the visible screen.
function canopyState(backdrop, moving, cam, w, h) {
  if (!backdrop.canopies.length || !backdrop.tokens.length) return [];
  const tokens = moving ? backdrop.tokens.map(t => moving.get(t.id) || t) : backdrop.tokens;
  const x = w/(2*cam.px)+2, y = h/(2*cam.px)+2;
  const visible = inViewport(tokens, cam.cx-x, cam.cy-y, cam.cx+x, cam.cy+y);
  return backdrop.canopies.filter(o => visible.some(t => underCanopy(o,t))).map(o => o.id);
}
// One full-resolution overscan buffer per large editor. Keep the terrain up
// through rooftops, before lighting, labels, tokens, fog and tool overlays.
// The editor replaces sorted on edits and releases the canvas on unmount.
function scenery(scene, view, redraw, all) {
  const { backdrop, sorted, level, w, h, ratio } = scene;
  const { cam, grid, night, selected, hover, ghost, moving } = view;
  if (!backdrop || !cam || !sorted || sorted.length < 200 || level.layers ||
      ghost?.length || (moving && [...moving.values()].some(o => o.kind !== 'token'))) return;
  // Keep the normal renderer for continuous zoom and very large displays.
  const last = backdrop.last;
  backdrop.last = { px: cam.px, cx: cam.cx, cy: cam.cy };
  const pad = 144;
  const width = Math.ceil(w * ratio) + 2 * pad, height = Math.ceil(h * ratio) + 2 * pad;
  if (last?.px !== cam.px || width * height > 5_000_000) return;
  if (backdrop.sorted !== sorted) {
    // Sparse saves preserve unchanged object identities. A confirmed token
    // move can reuse the same scenery as its preview, even across a new list.
    const previous = backdrop.sorted;
    if (!backdrop.supported || previous?.length !== sorted.length ||
        sorted.some((o,i) => o !== previous[i] && (o.kind !== 'token' || previous[i].kind !== 'token')))
      backdrop.key = null;
    backdrop.sorted = sorted;
    // Bridges and other decorations assigned to the path or terrain layer
    // are still below lighting. Never bake labels or actors into scenery.
    const rank = layerRanks(level);
    backdrop.supported = sorted.every(o => !o.artId && o.renderRank == null &&
      (o.kind === 'token' ? rank(o) === 11 : o.kind === 'text' ? rank(o) === 10 : rank(o) < 10));
    backdrop.canopies = sorted.filter(isCanopy);
    backdrop.tokens = sorted.filter(o => o.kind === 'token');
    backdrop.emitters=new Set(sorted.filter(o=>catalog.get(o.asset)?.invisible).map(o=>o.id));
    backdrop.terrain = new Set(sorted.filter(o => isOutdoor(o) || o.route).map(o => o.id));
  }
  if (!backdrop.supported) return;
  // Outdoor selection strokes are interleaved with the ground, unlike the
  // other handles. A change to one of them must refresh the scenery as well.
  const active = selected && [...selected].filter(id => backdrop.terrain.has(id));
  const faded = canopyState(backdrop, moving, cam, w, h);
  // Overscan must not push a view over the crowded-scene shadow threshold.
  const x = w/(2*cam.px)+2, y = h/(2*cam.px)+2;
  const shadows = cam.px*ratio >= 10 || all.length < 380 ||
    inViewport(all,cam.cx-x,cam.cy-y,cam.cx+x,cam.cy+y,all===sorted).length < 380;
  const terrainHover = backdrop.terrain.has(hover) && hover;
  const key = JSON.stringify([w, h, ratio, cam.px, grid, night, imageRevision, level.id, scene.plan.width, scene.plan.height,
    terrainHover, active, active?.length && selected.size === 1,
    faded, shadows,
    view.showEmitters,backdrop.emitters && selected && [...selected].filter(id=>backdrop.emitters.has(id))]);
  // Rapidly crossing road edges used to replace the entire overscan buffer on
  // both entry and exit. Paint the first transient highlight directly.
  if (backdrop.key && backdrop.key !== key && (terrainHover || active?.length) && backdrop.pending !== key) {
    backdrop.pending = key;
    return;
  }
  backdrop.pending = null;
  if (backdrop.key === key) {
    const dx = (backdrop.cx - cam.cx) * cam.px * ratio;
    const dy = (backdrop.cy - cam.cy) * cam.px * ratio;
    // Never resample a fractional offset. Preserve crisp lines and the exact
    // world-to-screen alignment of the independently drawn overlays.
    const integral = Math.abs(dx - Math.round(dx)) < 1e-5 && Math.abs(dy - Math.round(dy)) < 1e-5;
    if (integral && Math.abs(dx) <= pad && Math.abs(dy) <= pad)
      return { canvas: backdrop.canvas, x: Math.round(dx) - pad, y: Math.round(dy) - pad };
    // At fractional display scales refresh once the camera settles.
    if (!integral && (last.cx !== cam.cx || last.cy !== cam.cy)) return;
  }
  if (!backdrop.canvas) {
    backdrop.canvas = document.createElement('canvas');
    backdrop.canvas.addEventListener('contextlost', () => { backdrop.key = null; });
    backdrop.canvas.addEventListener('contextrestored', () => redraw?.());
  }
  const { canvas } = backdrop;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context || context.isContextLost?.()) return;
  paintMap(context, { ...scene, w: w + 2 * pad / ratio, h: h + 2 * pad / ratio }, view, redraw, all,
    { faded: new Set(faded), shadows });
  Object.assign(backdrop, { key, cx: cam.cx, cy: cam.cy });
  return { canvas, x: -pad, y: -pad };
}
export function render(g, scene, view, redraw) {
  if (!view.cam) return;
  const { level } = scene, { moving, ghost } = view;
  const base = scene.sorted || ordered(level.objects,level);
  const positioned = moving ? base.map(o => moving.get(o.id) || o) : base;
  const all = ghost?.length ? ordered(positioned.concat(ghost),level) : positioned;
  paintMap(g, scene, view, redraw, all, null, scenery(scene, view, redraw, all));
}
function paintMap(g, scene, view, redraw, all, sceneryOnly, background) {
  const { plan, level, people, w, h, ratio } = scene,
    { cam, grid, selected, ghost = [], moving, hover, names, lighting = true } = view;
  const { cx, cy, px } = cam;
  if (background) {
    g.resetTransform();
    g.drawImage(background.canvas, background.x, background.y);
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!background) fill(g, 0, 0, w, h, '#101412');
  g.translate(w / 2 - cx * px, h / 2 - cy * px);
  g.scale(px, px);
  const x1 = cx - w / (2 * px),
    x2 = cx + w / (2 * px),
    y1 = cy - h / (2 * px),
    y2 = cy + h / (2 * px);
  if (!background) {
    fill(g, 0, 0, plan.width, plan.height, '#202824');
    rect(g, 0, 0, plan.width, plan.height, '#967d4c', 1.8 / px);
  }
  if (!background && grid)
    drawGrid(
      g,
      Math.max(0, x1),
      Math.max(0, y1),
      Math.min(x2, plan.width),
      Math.min(y2, plan.height),
      px,
      false,
    );
  const stacks = [[], [], [], [], [], [], [], []];
  // On a cache hit only labels, tokens and selection outlines need passes.
  // Keep the entire scene available to light and line-of-sight calculations.
  const overlays = background ? all.filter(o => o.kind === 'token' || o.kind === 'text' ||
    o.hidden || o.id === hover || selected?.has(o.id)) : all;
  const visibles = inViewport(overlays,x1-2,y1-2,x2+2,y2+2,overlays===scene.sorted);
  const shadows = sceneryOnly?.shadows ?? (visibles.length < 380 || px*ratio >= 10);
  const scratch = !scene.lowMemory && !scene.thumbnail && scene.sorted?.length >= 200 && scene.backdrop;
  if (scene.art) releaseDistantArt(scene.art,visibles);
  for (const o of visibles) {
    if (['floor', 'room'].includes(o.kind)) {
      stacks[0].push(o);
      if (o.kind === 'room' && !isOutdoor(o)) stacks[3].push(o);
    } else if (o.kind === 'wall') stacks[3].push(o);
    else if (o.kind === 'window' || o.kind === 'door') stacks[4].push(o);
    else if (o.kind === 'token') stacks[7].push(o);
    else if (o.kind === 'text') stacks[6].push(o);
    else stacks[{ rug: 1, detail: 5, prop: 2 }[catalog.get(o.asset)?.layer] || 2].push(o);
  }
  const hasGround = stacks[0].some(isGround);
  const night = view.night === true;
  const painted=background?null:paintPages(visibles,level.id||level,o=>{
    if(!catalog.has(o.asset)||o.artId)return null;
    const unlit=!!hasUnlitArt(o,night);
    return overviewCell(o,unlit,px*ratio,scene.thumbnail)?null:unlit;
  },()=>{imageRevision++;redraw?.()});
  const rank = layerRanks(level), layers = layersOf(level);
  const passes = Array.from({length:64},()=>[]);
  const wallRank=layers.findIndex(l=>l.id==='walls');
  for (const [index,stack] of stacks.entries()) for(const o of stack) {
    const drawRank = index===3 && o.kind==='room' && !o.layerId && o.renderRank==null ? wallRank : rank(o);
    passes[drawRank].push({index,o});
  }
  const shadeAt=Math.min(...[...stacks[6],...stacks[7]].map(rank),Math.max(10,layers.length-2));
  for (let pass = 0; pass < passes.length; pass++) {
    if (sceneryOnly && pass === shadeAt) return;
    if (background && pass < shadeAt) continue;
    if (pass===shadeAt && (night||lighting||level.dark))
      paintNight(g,all,catalog,scene,cam,{night,redraw,sight:view.showFog===false ? undefined : view.sight,animate:!!scene.sorted && level.motion!==false && view.motion!==false && !moving && !ghost.length});
    for (const {index,o} of passes[pass]) {
      local(g, o);
      const x = -o.w / 2,
        y = -o.h / 2;
      if (ghost.includes(o)) g.globalAlpha = 0.72;
      else if (o.hidden) g.globalAlpha = 0.66;
      g.globalAlpha *= o.alpha ?? (level.layers ? (layerOfObject(level,o)?.opacity || 100)/100 : 1);
      const art = o.artId && scene.art?.get(o.artId);
      if (isBroken(o) && (index || o.kind!=='room')) drawRuins(g,o,redraw);
      else if (o.route) {
        const highlight = selected?.has(o.id)
          ? '#ffdf91'
          : o.hidden
            ? '#efad95'
            : o.id === hover || ghost.includes(o)
              ? '#f8ebbbbd'
              : null;
        drawStroke(g, o, plan, px, redraw, grid, highlight);
      } else if (!index) {
        if (o.kind === 'room') {
          g.shadowColor = '#000b';
          g.shadowBlur = px * ratio * 0.5;
          g.shadowOffsetY = px * ratio * 0.15;
        }
        // A solid base is always visible, even on a cold load, missing sprite or lost pattern.
        const material = art ? null : texture(
          g,
          o.style,
          redraw,
          isGround(o) || (!hasGround && coversMap(o, plan)) ? o : null,
        );
        contour(g, o);
        if (art) {
          const img=previewMap(art,getImage(mapSource(art)?.image || art.image,redraw));
          if (img) {g.save();g.clip();g.drawImage(img,x,y,o.w,o.h);g.restore();}
        } else {
          if (o.blend) {
            g.save();
            g.globalAlpha*=.22;
            g.lineJoin='round';
            for (const line of [.5,1,1.5,2])
              stripe(g,line*o.blend,material || swatches[o.style]);
            g.restore();
          }
          g.fillStyle = swatches[o.style] || swatches.oak;
          g.fill();
        }
        if(o.roadTrim&&level.sight) {
          g.save();g.clip();drawPathEdges(g,o,px);g.restore();
        }
        g.shadowColor = 'transparent';
        if (material && typeof material !== 'string') {
          g.fillStyle = material;
          g.fill();
        }
        if (o.outline) {
          g.strokeStyle = ['water', 'deepwater', 'ice', 'lava'].includes(o.style) ? '#c2fff059' : '#34241142';
          g.lineWidth = 0.085;
          g.stroke();
        }
        if (grid) {
          g.save();
          g.clip();
          if (o.angle) g.rotate(-radians(o));
          g.translate(-o.x, -o.y);
          const [l, t, r, b] = bounds(o);
          drawGrid(g, Math.max(x1, l), Math.max(y1, t), Math.min(x2, r), Math.min(y2, b), px, true);
          g.restore();
        }
        if (o.kind === 'room')
          for (let edge = 0; edge < 4; edge++) {
            g.save();
            g.rotate((Math.PI / 2) * edge);
            const l = edge % 2 ? o.h : o.w,
              b = edge % 2 ? o.w : o.h;
            const grad = g.createLinearGradient(0, -b / 2, 0, -b / 2 + 1);
            grad.addColorStop(0, '#190d08c9');
            grad.addColorStop(1, '#17090100');
            fill(g, -l / 2, -b / 2, l, Math.min(1, b), grad);
            g.restore();
          }
        if (o.kind === 'room' && isOutdoor(o)) roomBorder(g, o);
        if (o.structure || o.elevation) constructionDetails(g,o,px);
      } else if (index === 3) {
        if (o.kind !== 'wall') roomBorder(g,o);
        else if(catalog.get(o.asset)?.buildKind==='wall'){
          if(o.flip)g.scale(-1,1);
          drawProp(g,o,x,y,px*ratio,redraw,night,painted,scene.thumbnail);
        } else wall(g, o.w, o.h);
      } else if (index === 4) {
        const custom=catalog.get(o.asset)?.buildKind===o.kind;
        if(!custom || o.doorState==='broken')opening(g,o);
        else if(o.arch){
          fill(g,x,-.18,o.w,.36,'#bba181');
          drawProp(g,o,x,y,px*ratio,redraw,night,painted,scene.thumbnail);
        }
        else {
          const open=o.doorState==='open'&&!o.hidden;
          fill(g,x,y,o.w,o.h,open?'#af906c':'#35211e');
          if(o.flip)g.scale(-1,1);
          if(open){
            fill(g,x,y*.5,o.w,o.h*.5,'#c7af86');
            g.translate(x,0);
            g.rotate(-Math.PI*.48);
            drawProp(g,o,0,y,px*ratio,redraw,night,painted,scene.thumbnail);
          }else drawProp(g,o,x,y,px*ratio,redraw,night,painted,scene.thumbnail);
        }
      }
      else if (index === 7) {
        const e = people.get(o.entryId);
        if (e) {
          g.shadowColor = '#000c';
          g.shadowBlur = 5 * ratio;
          g.shadowOffsetY = 2 * ratio;
          drawFace(g, art ? {...e,portrait:art.image} : e, o.w, redraw);
          if (level.control?.tokenId === o.id) {
            g.shadowColor = 'transparent';
            circle(g, o.w / 2 + 0.12, '', level.control.pending ? '#efbf75' : '#88e7cc', 2.5 / px);
          }
          if(o.sitting||o.seated){
            g.save();
            g.translate(-o.w*.38,o.w*.33);
            const size=clamp(10/px,.17,.3);
            g.scale(size,size);
            g.shadowColor='transparent';
            circle(g,1,'#15322c','#a5d9bb',.11);
            fill(g,-.47,-.61,.2,.77,'#e1f4d9');fill(g,-.42,-.07,.94,.24,'#e1f4d9');
            fill(g,-.43,.16,.18,.4,'#e1f4d9');fill(g,.29,.16,.18,.4,'#e1f4d9');
            g.restore();
          }
          if (o.carryingLight || (o.lightRadius && usesNightSight(level) && !o.hidden)) {
            g.save();
            g.translate(0.39 * o.w, -0.35 * o.w);
            const size = clamp(10 / px, 0.16, 0.28);
            g.scale(size, size);
            g.shadowColor = '#ffae32';
            g.shadowBlur = 7 * ratio;
            circle(g, 1, '#462e1c', '#ffc674', 0.13);
            fill(g, -0.41, -0.38, 0.82, 0.83, '#ffe0a2');
            fill(g, -0.52, 0.48, 1.04, 0.14, '#ffb547');
            facet(g, '#ffc05c', -0.58, -0.46, 0, -0.86, 0.58, -0.46);
            g.restore();
          }
        }
      } else if (index === 6) label(g, o, o.name, o.h * 0.62);
      else if (catalog.has(o.asset) || art) {
        const meta=catalog.get(o.asset);
        if(meta?.invisible) {
          if(!view.showEmitters){g.restore();continue;}
          const focus=selected?.has(o.id)||ghost.includes(o);
          g.globalAlpha*=focus ? .9 : .68;
          if(!focus){const shrink=Math.min(1,1.1/Math.max(o.w,o.h));g.scale(shrink,shrink)}
        }
        if (isCanopy(o) && (sceneryOnly ? sceneryOnly.faded.has(o.id) : stacks[7].some(t => underCanopy(o,t))))
          g.globalAlpha *= .28;
        // A subpixel contact shadow on a crowded district costs a temporary
        // blurred surface per tiny object. Keep it on landmarks and close ups.
        if(shadows||Math.max(o.w,o.h)*px*ratio>46){
          g.shadowColor = '#120802a6';
          g.shadowBlur = clamp(px * 0.085, 1, 7) * ratio;
          g.shadowOffsetY = Math.min(8, px * 0.09) * ratio;
        }
        if (o.flip) g.scale(-1, 1);
        if (art) {
          const img=getImage(art.image,redraw);
          if (img) g.drawImage(img,x,y,o.w,o.h);
        } else drawProp(g,o,x,y,px*ratio,redraw,night,painted,scene.thumbnail,scratch);
      }
      if (o.durability?.hp > 0 && o.durability.hp < o.durability.max) {
        g.strokeStyle='#25120cc9';g.lineWidth=.065;
        g.beginPath();
        g.moveTo(x*.48,y);g.lineTo(x*.19,y*.26);g.lineTo(x*.27,-y*.12);g.lineTo(-x*.07,-y);
        g.stroke();
      }
      g.restore();
      if (!night && !o.route && isOutdoor(o)) highlightObject(o);
    }
  }
  for (const o of visibles) {
    if (!isOutdoor(o) || (night && !o.route)) highlightObject(o);
  }
  function highlightObject(o) {
    const active = selected?.has(o.id);
    if (
      active ||
      o.id === hover ||
      (ghost.includes(o) && (!view.pendingBuilding || o.kind === 'room' || o.kind === 'floor')) ||
      o.hidden
    ) {
      local(g, o);
      const m = 3 / px;
      if (!active) g.setLineDash([5 / px, 4 / px]);
      const col = active ? '#ffdf91' : o.hidden ? '#efad95' : '#f8ebbbbd';
      if (o.outline) {
        contour(g, o);
        g.strokeStyle = col;
        g.lineWidth = (active ? 2 : 1.3) / px;
        g.stroke();
      }
      if (!o.outline || active)
        rect(g, -o.w / 2 - m, -o.h / 2 - m, o.w + m * 2, o.h + m * 2, col, (active ? 2 : 1.3) / px);
      if (active && !o.locked && selected.size === 1) {
        const sz = 9 / px;
        fill(g, o.w / 2 + m - sz / 2, o.h / 2 + m - sz / 2, sz, sz, '#ffe7a7');
        rect(g, o.w / 2 + m - sz / 2, o.h / 2 + m - sz / 2, sz, sz, '#432f21', 1 / px);
      }
      g.restore();
    }
  }
  // Keep the address legible even when the entire city is fitted on screen.
  if (hover) {
    const roof = visibles.find((o) => o.id === hover && isAddress(o));
    if (roof) {
      const size = 14 / px;
      const half = Math.min(122, w * 0.45) / px;
      const height =
        (Math.abs(Math.sin(radians(roof))) * roof.w + Math.abs(Math.cos(radians(roof))) * roof.h) / 2;
      g.save();
      const top = roof.y - height - 1.1 * size;
      g.translate(clamp(roof.x, x1 + half, x2 - half), top < y1 + size ? roof.y + height + 1.1 * size : top);
      label(g, { w: 2 * half }, roof.name || 'Enter building', size);
      g.restore();
    }
  }
  const sight = level.sight || (view.showFog !== false && view.sight);
  if (sight) {
    g.save();
    g.beginPath();
    g.rect(0, 0, plan.width, plan.height);
    for (const [y, a, b] of sight)
      if (y + 1 >= y1 && y <= y2 && b >= x1 && a <= x2) g.rect(a, y, b - a, 1);
    g.fillStyle = level.sight ? '#101616' : '#0a111997';
    g.fill('evenodd');
    g.restore();
    if (level.memory?.length) drawMemory(g,level.memory,x1,y1,x2,y2,px);
  }
  if (view.marquee) {
    const { x, y, w, h } = view.marquee;
    fill(g, x, y, w, h, '#e1ba6828');
    rect(g, x, y, w, h, '#e1ba68', 1 / px);
  }
  if(view.tool==='scatter' && view.scatterPoint) {
    g.save();
    g.translate(view.scatterPoint.x,view.scatterPoint.y);
    circle(g,view.scatter.radius,'#e1ba6819','#f2ca84',1.5/px);
    g.restore();
  }
  if (names || hover || view.npcTags?.size) tokenNames(g, stacks[7], scene, view);
}
