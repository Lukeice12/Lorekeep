// A small engraving toolkit. Drawings use their own local units with light from the upper left.
// The SVG carries only the pigment definitions it uses, so each image can be decoded on its own.
const pigments = {
  luxice: '*ffffff 9aeaff 54b6ff 3e669c',
  luxjade: '*ffffdc c1ff7f 55dba3 168679',
  luxviolet: '*fffcff e8bcff ab7af1 5d3b9f',
  luxrose: '*fff9bf fdb9b6 e86871 8d354b',
  birch: 'fff2c9 e7cd9e dabb8e c89d74 a46943',
  mahogany: 'ac6847 8c3627 832920 59171b 331c20',
  bamboo: 'd5d677 a8b540 dcd270 828333 625124',
  ice: 'ffffff d1f2f6 86c8dd 6294c0 3c6789',
  oak: 'e0a560 bd7540 c98442 824328',
  pine: 'f7dba4 dfa15e d59a51 a25831',
  walnut: 'ad6740 803e24 673222 402322',
  bark: '75513b 4e3026 301d1c',
  leather: 'db965d a65432 773421 481c21',
  straw: 'f8db93 eabd61 c48034 90502d',
  gold: 'bc772e f7ce71 fff2b0 d8963f 9c5621 f7d477 b4722e',
  brass: 'e6ad58 f9d67a b27539 844828 b17440',
  iron: '95a5a4 536474 839497 434858 282732',
  steel: 'fff3ca 99b1b5 e2ecda 73818d 3e4659',
  coal: '4e5057 282933 17151d',
  stone: 'e6d9b8 b9ae93 a09a8d 726b63',
  slate: 'a2b3b0 677885 384355',
  marble: 'fff7da dcdccc f1e5c4 aca9a0',
  bone: 'fff6db e5c693 ae875c',
  paper: 'f7d796 ffeecc ebc887 b6743a',
  porcelain: 'fffee8 eaeeda c6d7ce 83989e',
  linen: 'fff4d4 eed9ad d3b58a a68562',
  red: 'e37d49 b63924 92252c 591c2a',
  velvet: 'c85c49 992638 751d32 431b2b',
  violet: 'bc8bba 74517f 49365d 302844',
  blue: '789da7 376681 214259 162b46',
  teal: '64b09e 207679 115458 193a45',
  silk: '7ec7ac 3f9486 1d6769 153f53',
  moss: 'bac877 738f4b 465c35 293d32',
  jade: 'a4c26c 53884e 276348 183f37',
  leaf: 'efdf79 a4ba58 587f3a 355033',
  terra: 'eea570 ca6743 813724',
  berry: 'f38c58 cd4632 822534',
  amber: 'fff1a2 f4ab37 b44c21',
  water: '*82d8c6 499992 21626f 143e51',
  glass: '*f7ffef a6d4c9 417893 193550',
  pool: '*697ca0 334860 151d30',
  crystal: '*fff9fe 90edec 498bb5 5e3b91 322350',
  fire: '*fffdd2 ffb342 f0541c 8f2122',
  light: '*fff9c6 ffd962 f49f35',
  plum: '*dcb2ce 925783 503357',
  emerald: '*b5fdb0 47b889 155150',
  pearl: '*fffbee f6eac9 baa179',
  wine: '*d14850 7d1533 3b1725',
};
const ink = '#301e23';
const metals = new Set(['gold', 'brass', 'iron', 'steel']);
const timbers = new Set(['oak', 'walnut', 'pine', 'bark', 'birch', 'mahogany', 'bamboo']);
const masonry = new Set(['stone', 'marble', 'slate']);
const fabrics = new Set(['velvet', 'silk', 'teal', 'blue', 'linen', 'moss', 'violet', 'leather', 'red']);
const paints = {};
for (const [id, colors] of Object.entries(pigments)) {
  const globe = colors[0] === '*';
  const stops = colors.replace('*', '').split(' ');
  const kind = globe ? 'radialGradient' : 'linearGradient';
  const direction = globe ? 'cx=".34" cy=".29" r=".76"' :
    metals.has(id) ? 'x1=".04" y1=".15" x2=".94" y2=".84"' : 'x1=".31" y1="0" x2=".57" y2="1"';
  paints[id] =
    `<${kind} id="${id}" ${direction}>${stops.map((color, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="#${color}"/>`).join('')}</${kind}>`;
}
const color = (value) => (Object.hasOwn(paints, value) ? `url(#${value})` : value);
// SVG's defaults are an unpainted stroke and a one-unit line. Omit those
// attributes on the many fine hatch marks and highlights in each drawing.
const style = (fill, stroke, weight) => `fill="${color(fill)}"` +
  (stroke === 'none' ? '' : ` stroke="${color(stroke)}"` + (weight === 1 ? '' : ` stroke-width="${weight}"`));
// Inset details are built in the face's own coordinates. Tiny moving parts and
// unfilled outlines skip the cuts so the low-zoom atlas keeps its silhouettes.
export function R(x, y, w, h, fill, r = 0, stroke = ink, weight = 2) {
  const face = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${style(fill, stroke, weight)}/>`;
  const short = Math.min(w, h);
  if (stroke === 'none' || short < 6 || Math.max(w, h) < 17 || r > short * 0.39) return face;
  const left = x + 1.8, right = x + w - 1.8, top = y + 1.8, bottom = y + h - 1.8;
  const end = Math.max(1.7, r * 0.68);
  if (masonry.has(fill)) {
    const d = Math.min(short * 0.14, 4.5);
    return face +
      P(`M${left} ${bottom - end}V${top + end}l${end} -${end}H${right - end}l-${d} ${d}H${left + d}V${bottom - end - d}Z`, '#fff9d769', 'none') +
      L(`M${left + end} ${bottom}H${right - end}l${end} -${end}V${top + end} M${x + w * 0.66} ${bottom}l${d} -${d * 1.6}l-${d * 0.3} -${d}`, '#42394980', 1.2);
  }
  if (metals.has(fill) || timbers.has(fill)) {
    const vertical = h > w;
    const length = Math.max(w, h) - 2 * end - 4;
    const cut = vertical ? `M${left} ${top + end}v${length}M${left + 1.7} ${top + end}v${length * 0.38}`
      : `M${left + end} ${top}h${length}M${left + end} ${top + 1.7}h${length * 0.38}`;
    return face + L(cut, metals.has(fill) ? '#fff9cfb0' : '#ffda9066', 0.95);
  }
  if (fabrics.has(fill) && short > 18) {
    const d = Math.min(7, short * 0.17);
    return face + P(`M${left + end} ${bottom}Q${right - d} ${bottom - d} ${right - end} ${top + end}V${bottom - end}Z`, '#190d281e', 'none');
  }
  return face;
}
function roundCuts(x, y, a, b, fill) {
  if (Math.min(a, b) < 9) return '';
  if (fill === 'water' || fill === 'pool') {
    return G(x, y,
      L('M-34 -8Q-28 -29 -8 -33M-35 -1L-34 2M0 33Q17 33 25 21M19 18Q27 11 27 3', '#d2f3d996', 1.6) +
      L('M-25 1Q-19 4 -14 2T-3 2M-8 22Q-3 19 3 21T13 21M10 -12Q14 -14 21 -12', '#affbeb80', 1.25), 0, a / 40, b / 40);
  }
  if (metals.has(fill) || ['crystal', 'emerald', 'glass', 'wine', 'amber', 'plum', 'pearl'].includes(fill)) {
    return G(x, y,
      P('M-32 -10Q-25 -32 0 -33Q-18 -26 -23 -12Z M-34 -6L-25 -8L-26 -2L-34 1Z', '#fffadd74', 'none') +
      L('M34 1Q31 26 10 32M-7 32Q-1 35 4 33', '#260e3366', 2.2), 0, a / 40, b / 40);
  }
  return '';
}
export const E = (x, y, a, b, fill, stroke = ink, weight = 2) =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${style(fill, stroke, weight)}/>` + roundCuts(x, y, a, b, fill);
export const C = (x, y, r, fill, stroke = ink, weight = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" ${style(fill, stroke, weight)}/>` + roundCuts(x, y, r, r, fill);
export const P = (d, fill, stroke = ink, weight = 2) => `<path d="${d}" ${style(fill, stroke, weight)}/>`;
export const L = (d, stroke = ink, weight = 1.5) => P(d, 'none', stroke, weight);
export function G(x, y, content, angle = 0, s = 1, sy = s) {
  const operations = [];
  if (x || y) operations.push(`translate(${x},${y})`);
  if (angle) operations.push(`rotate(${angle})`);
  if (s !== 1 || sy !== 1) operations.push(s === sy ? `scale(${s})` : `scale(${s},${sy})`);
  return operations.length ? `<g transform="${operations.join(' ')}">${content}</g>` : content;
}
export const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
export const wheel = (count, fn, x = 50, y = 50, offset = 0) =>
  repeat(count, (i) => G(x, y, fn(i), (i * 360) / count + offset));
export const art = (w, h, body) => ({ w, h, body });
export function illustration(item, drawing, unlit = false) {
  if (!drawing) return '';
  const { w, h, body: original } = typeof drawing === 'string' ? art(100, 100, drawing) : drawing;
  // Remove just the shared flame drawing before rounding coordinates. Keep the
  // wick stands, stacked logs, grates and table settings in their usual colours.
  const body = unlit
    ? original.replaceAll(flameShape, '').replace(/url\(#lux\w+\)/g,'url(#slate)').replaceAll('url(#fire)', 'url(#coal)').replaceAll('url(#light)', 'url(#pool)')
    : original;
  const defs = [...new Set(Array.from(body.matchAll(/url\(#(\w+)\)/g), (match) => match[1]))]
    .map((id) => paints[id])
    .join('');
  const W = Math.round(item.w * 200),
    H = Math.round(item.h * 200);
  const elements = body.replace(/-?\d+\.\d{3,}(?:e-\d+)?/g, (n) => String(+Number(n).toFixed(2)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs><g transform="scale(${W / w} ${H / h})">${elements}</g></svg>`;
}

// Fixed seeds keep grain, flecks and scattered leaves in place through a save or redraw.
export function dice(seed = 42) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
export function poly(x, y, r, n, fill, angle = 0, stroke = ink, sw = 2, inner = r) {
  const d = repeat(n, (i) => {
    const a = 2 * Math.PI * (i / n + angle / 360),
      size = i % 2 ? inner : r;
    return (i ? 'L' : 'M') + (x + size * Math.sin(a)) + ' ' + (y - size * Math.cos(a));
  });
  return P(d + 'Z', fill, stroke, sw);
}
export const star = (x, y, r, fill = 'gold', n = 4) =>
  poly(x, y, r, n * 2, fill, 0, '#603321', 1, r * 0.43) +
  (r < 7 ? '' : P(repeat(n, i => {
    const t = Math.PI * 2 * i / n, d = t - Math.PI / n;
    return `M${x} ${y}l${0.93 * r * Math.sin(t)} ${-0.93 * r * Math.cos(t)}L${x + 0.4 * r * Math.sin(d)} ${y - 0.4 * r * Math.cos(d)}Z`;
  }), '#fff9cb70', 'none'));
export const stud = (x, y, r = 2.3) =>
  C(x, y, r, 'gold', '#4b2e20', 1) + C(x - 0.2 * r, y - 0.38 * r, r * 0.32, '#fff3b2', 'none');
export const nails = (x, y, w, h, r = 2.3) =>
  stud(x, y, r) + stud(x + w, y, r) + stud(x, y + h, r) + stud(x + w, y + h, r);
export function rim(x, y, r = 45, fill = 'oak') {
  const dark = fill === 'iron' || fill === 'slate' ? '#1b2633' : '#3f2020';
  return C(x, y, r, fill, ink, 2.7) +
    C(x, y, r - 2, 'none', '#fff1be9c', 1.3) +
    C(x, y, r - 5.2, 'none', dark, 1.4) +
    L(repeat(r < 30 ? 18 : 32, i => {
      const t = Math.PI * 2 * i / (r < 30 ? 18 : 32);
      return `M${x + (r - 5) * Math.sin(t)} ${y + (r - 5) * Math.cos(t)}l${2.6 * Math.sin(t + 0.36)} ${2.6 * Math.cos(t + 0.36)}`;
    }), dark + 'a8', 0.8);
}
export function planks(x, y, w, h, n = 4, wood = 'oak', edge = true) {
  const rand = dice(Math.floor(13 * w + 71 * h)),
    step = h / n;
  let grain = '';
  for (let i = 0; i < n; i++) {
    const ty = i * step;
    const knot = w * (0.21 + rand() * 0.58), yk = ty + step * (0.46 + 0.1 * rand());
    const radius = Math.min(step * 0.6, w * 0.09);
    grain += P(`M0 ${ty}h${w}v${step}H0Z`, wood, '#512b21', 1);
    grain += L(`M1 ${ty + 1}h${w - 2}`, '#ffecb887', 1);
    // Both sides of the growth ring follow the same knot, with a split at one end.
    grain += L(repeat(w > 34 ? 4 : 2, j => {
      const up = j % 2 ? -1 : 1, extent = (j < 2 ? 0.09 : 0.23) * step * up;
      const y0 = yk + extent;
      return `M${w * rand() * 0.14} ${y0}Q${knot * 0.65} ${y0 + up * rand() * 1.8} ${knot - 1.8 * radius} ${y0}q${radius * 1.8} ${step * up * 0.24} ${3.6 * radius} 0T${w * (0.91 + 0.08 * rand())} ${y0}`;
    }), '#54251c83', 0.76);
    if (w > 32) grain +=
      E(knot, yk, radius * 0.83, step * 0.125, '#5721125c', '#51271c8c', 0.8) +
      L(`M${knot - radius * 0.4} ${yk}h${radius}M${w - 2} ${ty + step * 0.73}l-${w * 0.12} 0.2l-${w * 0.06} -1`, '#49271c99', 0.9);
  }
  return G(x, y, grain + (edge ? R(0, 0, w, h, 'none', 1, ink, 2.4) : ''));
}
export function board(x, y, w, h, n = 4) {
  return (
    R(x, y + 2, w, h - 2, 'bark', 6, ink, 3) +
    R(x, y, w, h - 5, 'walnut', 4, ink, 2.4) +
    planks(x + 7, y + 6, w - 14, h - 17, n) +
    L(`M${x + 5} ${y + h - 9}V${y + 4}H${x + w - 5}M${x + 8} ${y + h - 4}h${w - 16}`, '#ffce80a8', 1.3) +
    repeat(4, i => G(i % 2 ? x + w - 1 : x + 1, i < 2 ? y + 1 : y + h - 6,
      P('M1 1H18L10 5L5 11L1 16Z', 'brass', '#49291e', 1) + stud(5, 5, 1.8), 0, i % 2 ? -1 : 1, i < 2 ? 1 : -1))
  );
}
export function roundWood(x = 50, y = 50, r = 46, n = 5) {
  let grain = '';
  for (let i = 1; i < n; i++) {
    const a = 39 * ((2 * i) / n - 1),
      dx = Math.sqrt(39 * 39 - a * a);
    grain += L(`M${-dx} ${a}h${2 * dx}`, '#593324', 1.3) + L(`M${1 - dx} ${a + 1.3}h${2 * dx - 2}`, '#fed89b9c', 1.1);
  }
  return G(
    x,
    y,
    rim(0, 0, 45, 'walnut') +
      C(0, 0, 39, 'oak', '#592e1e', 1.5) +
      L(repeat(21, i => {
        const yy = -34 + i * 3.4, dx = Math.sqrt(37 * 37 - yy * yy);
        const xx = i % 4 ? -dx : -dx * 0.42;
        return `M${xx} ${yy}q${dx * 0.53} ${(i % 3) * 1.4 - 1.3} ${dx * 0.79} 0t${dx * (i % 4 ? 1.06 : 0.55)} 0`;
      }), '#59282088', 0.81) + grain +
      E(13, 16, 8, 2.4, 'none', '#67361c99', 0.9) + E(13, 16, 4, 1.2, '#45221b90', 'none') +
      E(-14, -16, 5, 1.5, 'none', '#6f3a2680', 1) +
      wheel(8, () => stud(0, -42, 1.5), 0, 0, 22.5),
    0,
    r / 45,
  );
}
export const cushion = (x, y, w, h, fill = 'teal', tuft = true) =>
  G(
    x,
    y,
    R(0, 2, w, h - 2, '#43252c', w * 0.14) +
      R(0, 0, w, h - 4, fill, w * 0.13) +
      R(3, 3, w - 6, h - 10, 'none', Math.min(w, h) * 0.1, '#ffdeb2a3', 1.5) +
      P(`M5 8Q${w * 0.12} 4 ${w - 6} 8Q${w * 0.47} 10 ${w * 0.34} 13Q7 16 6 ${h - 12}Z`, '#fff3b325', 'none') +
      (w > 38 && h > 34 ? G(w / 2, h / 2 - 2,
        L('M-28 0L0 -27L28 0L0 27ZM-39 -18L-21 0L-39 18M39 -18L21 0L39 18M-19 -34L0 -16L19 -34M-19 34L0 16L19 34', '#320e2c61', 1.6) +
        L('M-27 2L0 -25L27 2M-27 2L0 29L27 2', '#ffedb55e', 1) +
        (tuft ? nails(-24, -23, 48, 46, 2.4) : ''), 0, w / 100, h / 100) : '') +
      L(
        `M5 6l${w * 0.16} ${h * 0.19}M${w - 5} 6l${-w * 0.14} ${h * 0.21}M6 ${h - 10}l${w * 0.15} ${-h * 0.21}M${w - 6} ${h - 10}l${-w * 0.16} ${-h * 0.15}`,
        '#321c2857',
        1.8,
      ) +
      (tuft ? stud(w / 2, h / 2 - 2, Math.min(w, h) * 0.07) : ''),
  );
export const cloth = (x, y, w, h, fill = 'red') =>
  G(
    x,
    y,
    R(0, 0, w, h, fill, 2, '#412032', 1.5) +
      R(3, 3, w - 6, h - 6, 'none', 0, '#edc07c', 1.1) +
      repeat(2, (i) => L(`M4 ${i ? h - 7 : 7}H${w - 4}`, '#edc07c', 1.2)) +
      L(repeat(Math.max(1, Math.floor((w - 7) / 7)), i => `M${5 + i * 7} 5l2 1 2 -1M${5 + i * 7} ${h - 5}l2 -1 2 1`), '#ffdf93b0', 0.9),
  );
export const pillow = (x, y, w, h, angle = 0) =>
  G(
    x,
    y,
    P(
      'M-23 -10 Q-25 -14 -18 -12 Q0 -15 18 -12 Q25 -15 23 -9 Q21 0 23 9 Q25 15 18 12 Q0 15 -18 12 Q-24 15 -23 10 Q-20 1 -23 -10Z',
      'linen',
      '#805a41',
      1.5,
    ) +
      L('M-19 -9 Q-2 -12 18 -9 M-20 8l5 -3M19 8l-4 -5M-20 -8l5 4', '#fff4cc', 1.6) +
      L('M-16 9Q0 11 18 9M-21 -6L-17 -4M21 -7L17 -5M-19 6L-14 3M17 7L13 3', '#976c4c', 0.9) +
      P('M-21 5Q-4 9 18 4L21 10Q-1 14 -19 10Z', '#87452436', 'none') +
      L('M-13 -10L-12 8M-10 -10L-9 9', '#99684299', 0.85),
    angle,
    w / 48,
    h / 27,
  );
const flameShape =
  P('M-7 6Q-10 2 -8 -6L-5 -2Q-4 -9 0 -11L0 -17Q8 -12 7 -2L11 -7Q15 3 7 9Q-2 13 -7 6Z', 'fire', '#632528', 1.35) +
  P('M-5 5Q-7 0 -3 -3L-2 1Q3 -6 2 -12Q8 -8 5 2L9 -1Q9 9 1 9Z', '#ffbc38', 'none') +
  P('M-3 6Q-2 1 2 -4L2 2L6 0Q5 9 2 8Z', '#fffce1', 'none') +
  L('M-5 -5L-4 -9M9 -8L10 -10', '#f8972f', 1.35);
export const flame = (x, y, s = 1) => G(x, y, flameShape, 0, s);
export const taper = (x, y, s = 1) =>
  G(
    x,
    y,
    C(0, 2, 14, 'brass') +
      C(0, 1, 10, 'gold', '#754127', 1.3) +
      C(0, 0, 7, 'bone', '#844829', 1.2) +
      P('M-6 1Q-7 10 -4 10Q-2 9 -3 6L1 8Q5 11 5 3Z', 'linen', '#77522d', 0.8) +
      flame(0, -5, 0.56),
    0,
    s,
  );
export function bottle(x, y, s = 1, fill = 'emerald', angle = 0) {
  return G(
    x,
    y,
    E(0, 2, 12, 13, fill) +
      P('M-10 5Q-4 10 10 5L8 10Q0 15 -8 10Z', 'paper', '#5b3e31', 0.7) +
      L('M-8 1q-2 -5 5 -8M-3 10L4 9', '#fffada', 1.3) +
      C(0, -2, 6, fill, '#28232b', 1.4) +
      C(0, -3, 3.8, 'straw', '#341e22', 1) +
      L('M-2 -4l2 -1', '#f5e1b5', 1),
    angle,
    s,
  );
}
export const dish = (x, y, r = 36, fill = 'porcelain') =>
  G(
    x,
    y,
    C(0, 0, 40, fill) +
      C(0, 0, 35, 'none', '#466978', 2) +
      C(0, 0, 29, 'none', '#ba9152', 1.4) +
      P(repeat(16, i => {
        const t = Math.PI * i / 8;
        const vertex = (r, a) => `${r * Math.sin(a)} ${r * Math.cos(a)}`;
        return `M${vertex(30, t)}L${vertex(32, t - 0.14)}L${vertex(34, t)}L${vertex(32, t + 0.14)}Z`;
      }), '#235362', 'none') +
      L('M-24 7Q-27 -14 -11 -22', '#fffceb', 2.2),
    0,
    r / 40,
  );
export const leaves = (x, y, s = 1, fill = 'jade', count = 7, angle = 0) =>
  G(
    x,
    y,
    wheel(
      count,
      (i) =>
        G(
          0,
          0,
          P('M0 1Q-10 -6 -7 -12L-9 -13L-5 -20L-6 -21L1 -29L5 -20L4 -19L8 -14L6 -13Q9 -5 0 1Z', i % 3 ? fill : 'leaf', '#243c28', 1.3) +
            P('M0 0Q-2 -15 1 -28L5 -17L4 -16L7 -12Q6 -4 0 0Z', '#12362955', 'none') +
            L('M0 -1Q-2 -11 1 -25M-1 -8L-5 -13M0 -14L3 -18', '#eff3ad99', 1.05),
          (i * 13) % 9 - 4, i % 3 ? 0.98 : 1.09, i % 2 ? 0.81 : 0.98,
        ),
      0,
      0,
    ),
    angle,
    s,
  );
export const blossom = (x, y, s = 1, fill = 'berry') =>
  G(x, y, wheel(5, () => P('M0 -1Q-8 -7 -3 -10L0 -9Q5 -11 4 -6Q3 -3 0 -1Z', fill, '#592d2c', 0.8) +
    L('M-2 -8L0 -4', '#fff0d2a1', 1), 0, 0) + C(0, 0, 3.1, 'gold', '#5b381d', 1), 0, s);
export function book(x, y, s = 1, angle = 0) {
  return G(
    x,
    y,
    R(-38, -23, 76, 51, 'leather', 4) +
      P('M0 -20Q-11 -26 -35 -23V21Q-13 18 0 24Q13 18 35 21V-23Q11 -26 0 -20Z', 'paper', '#73442e', 1.6) +
      L('M0 -20V24M-3 -18V20M4 -18V19M-34 23Q-18 20 -4 25M34 23Q18 20 4 25', '#a77142', 1.3) +
      P('M8 11h5v19l-2 -4 -3 3Z', 'red', '#6c2926', 0.8) +
      repeat(6, (i) =>
        L(
          `M-28 ${-15 + i * 5}q10 -1 ${i % 3 === 0 ? 15 : 21} 2M8 ${-14 + i * 5}q9 -2 ${i % 2 ? 20 : 17} -1`,
          '#80532fd6',
          1.3,
        ),
      ) +
      R(-30, -18, 11, 12, 'velvet', 1, '#795030', 0.8) + star(-24, -12, 4.1) +
      L('M9 -16Q17 -19 23 -18M8 15H26', '#952e24', 1.4),
    angle,
    s,
  );
}
export const roll = (x, y, s = 1, angle = 0) =>
  G(
    x,
    y,
    R(-24, -7, 48, 14, 'paper', 2, '#7f482d', 1.5) +
      E(-24, 0, 3, 7, 'linen', '#84482b', 1.2) +
      L('M-20 -2H22', '#fff3c9', 1.2) +
      R(-3, -8, 6, 16, 'red', 1, '#743021', 1) +
      C(0, 1, 5, 'red', '#57251d', 1) + star(0, 1, 3),
    angle,
    s,
  );
export const quill = (x, y, s = 1, angle = 0) =>
  G(
    x,
    y,
    poly(-12, 10, 14, 8, 'iron', 22.5) +
      C(-12, 10, 9, 'coal') +
      P('M-9 4Q-4 -22 8 -29L9 -21L12 -32L27 -37Q26 -13 14 -11L9 -10L13 -8Q9 -1 -9 4Z', 'linen', '#784531', 1.5) +
      L('M-12 10Q2 -9 19 -28M-4 -1l1 -9M3 -8l7 -1M7 -13l1 -7', '#79452f', 1.4) +
      L('M-6 -1L-5 -8M-1 -6L0 -16M2 -9L3 -20M9 -15L18 -17M12 -19L21 -22M16 -24L23 -28', '#8e643a', 0.88) +
      L('M-20 8L-16 4M-16 13L-13 15', '#bdd0e3', 1.4),
    angle,
    s,
  );
