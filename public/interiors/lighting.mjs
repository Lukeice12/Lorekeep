import { barriers } from './explore.mjs';

import { nightLights } from './light-sources.mjs';
export { isLightSource, hasUnlitArt, nightLights } from './light-sources.mjs';

// Project each nearby wall segment away from the light. Intersecting the
// inverse wedges separately keeps overlapping shadows dark, including corners.
function shade(g, edges, { x, y, r }) {
  for (const [ax, ay, bx, by] of edges) {
    if (Math.max(ax, bx) < x - r || Math.min(ax, bx) > x + r ||
        Math.max(ay, by) < y - r || Math.min(ay, by) > y + r) continue;
    const dx = bx - ax, dy = by - ay;
    const distance = Math.abs((x - ax) * dy - (y - ay) * dx) / Math.hypot(dx, dy);
    // A light mounted directly on a wall can shine to either side.
    if (distance < 0.001 || distance >= r) continue;
    const k = (2 * r) / distance;
    g.beginPath();
    g.rect(x - r, y - r, 2 * r, 2 * r);
    g.moveTo(ax, ay);
    g.lineTo(bx, by);
    g.lineTo(x + k * (bx - x), y + k * (by - y));
    g.lineTo(x + k * (ax - x), y + k * (ay - y));
    g.closePath();
    g.clip('evenodd');
  }
}

function pool(g, { x, y, r }, color, glow) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  if (glow) {
    grad.addColorStop(0, '#fff3ccc0');
    grad.addColorStop(0.045, color + '91');
    grad.addColorStop(0.12, color + '3d');
    grad.addColorStop(0.34, color + '18');
    grad.addColorStop(0.65, color + '07');
  } else {
    grad.addColorStop(0, color);
    grad.addColorStop(0.17, color + 'ec');
    grad.addColorStop(0.37, color + '99');
    grad.addColorStop(0.62, color + '42');
    grad.addColorStop(0.83, color + '10');
  }
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// One reusable, low-resolution light map. Multiply preserves floor grain and
// grid lines. Add the smaller bloom at native resolution so flames stay sharp.
let field;
export function releaseLighting() {
  if (field) field.width = 0;
  field = null;
}
export function paintNight(g, objects, catalog, { w, h, plan }, { cx, cy, px }) {
  const width = w / px, height = h / px;
  const x = cx - width / 2, y = cy - height / 2;
  const lights = nightLights(objects, catalog, x, y, x + width, y + height);
  const edges = lights.length ? barriers(objects, 'light') : [];
  const density = Math.min(0.5, 1024 / w, 768 / h);
  const fw = Math.ceil(w * density), fh = Math.ceil(h * density);
  field ??= document.createElement('canvas');
  if (field.width !== fw) field.width = fw;
  if (field.height !== fh) field.height = fh;
  const m = field.getContext('2d', { alpha: false, willReadFrequently: true });
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.fillStyle = '#405783';
  m.fillRect(0, 0, fw, fh);
  m.save();
  m.scale(fw / width, fh / height);
  m.translate(-x, -y);
  // Screen rolls off overlapping pools without bleaching the floor to white.
  m.globalCompositeOperation = 'screen';
  for (const lamp of lights) {
    m.save();
    shade(m, edges, lamp);
    pool(m, lamp, lamp.palette[0], false);
    m.restore();
  }
  m.restore();
  g.save();
  g.beginPath();
  g.rect(0, 0, plan.width, plan.height);
  g.clip();
  g.globalCompositeOperation = 'multiply';
  g.drawImage(field, x, y, width, height);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = '#040917';
  g.fillRect(x, y, width, height);
  for (const lamp of lights) {
    g.save();
    shade(g, edges, lamp);
    pool(g, lamp, lamp.palette[1], true);
    g.restore();
  }
  g.restore();
}
