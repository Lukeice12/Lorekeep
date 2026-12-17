import { R, C, P, L, G, art, repeat, wheel, star, stud, dice } from './prop-ink.mjs';
import { hart, sun } from './prop-court.mjs';

// Each course is a compound path so large settlements can share the same small
// set of shading operations even when a roof has several hundred shingles.
// The front steps point down in local coordinates.
const brick = '#462722',
  trim = '#ffdb91';
function pitch(w, h, color, seed, snow = false) {
  const random = dice(seed);
  const half = h / 2;
  const straw = color === 'straw', clay = color === 'terra' || color === 'red';
  const rows = Math.max(3, Math.round(h / (straw ? 22 : 17))),
    step = half / rows;
  function slope(top) {
    return repeat(rows, (i) => {
      const y = half - (i + 1) * step, bottom = y + step,
        n = Math.max(4, Math.round(w / (straw ? 7 : clay ? 9 : 11))),
        dx = w / n;
      let tiles = '', shade = '', light = '', seams = '', snowcaps = '';
      for (let j = 0; j <= n; j++) {
        const offset = i % 2 ? 0.5 : 0;
        const x = Math.max(0, (j - offset) * dx),
          right = Math.min(w, (j + 1 - offset) * dx);
        if (right <= x + 0.1) continue;
        const q = random(), width = right - x, cut = Math.min(width * 0.28, 2), eave = bottom + q * 1.2;
        const bottomEdge = straw
          ? `L${right - cut} ${eave - 1}l-1 1.5L${x} ${eave}`
          : clay ? `Q${right - width / 2} ${eave + 2.2} ${x} ${eave - 0.5}`
          : `l-${cut} 1.4H${x + cut}l-${cut} -1.4`;
        const tile = `M${x} ${y}H${right}V${eave - 0.5}${bottomEdge}Z`;
        tiles += tile;
        if (q < 0.27) shade += tile;
        if (q > 0.78) light += tile;
        if (snow && (top || q > 0.32 || i === 0))
          snowcaps += `M${x} ${y + 1}h${width}V${eave}q-${width / 2} 2 -${width} -0.5Z`;
        if (straw) seams += `M${x + cut} ${y + 1}l-0.8 ${step - 0.2}m2.5 -1l0.8 -${step * 0.6}`;
        else if (clay || q > 0.6) seams += `M${x + 1.3} ${y + 1.7}v${step * 0.62}`;
      }
      return P(tiles, color, '#271921b0', straw ? 0.45 : 0.76) +
        (shade ? P(shade, '#2e102248', 'none') : '') + (light ? P(light, '#ffefc32b', 'none') : '') +
        (seams ? L(seams, '#ffebad93', 0.82) : '') +
        (snowcaps ? P(snowcaps, 'porcelain', '#5867798c', 0.6) : '');
    });
  }
  return (
    R(-1, 1, w + 3, h + 3, '#21161388', 2, 'none') +
    R(0, 0, w, h, 'walnut', 1, brick, 3) +
    G(w, half, slope(true), 180) +
    G(0, half, slope(false)) +
    R(0, 0, w, half, '#fff6dc19', 0, 'none') +
    R(0, half, w, half, '#29101944', 0, 'none') +
    L(`M0 0H${w}V${h}H0Z`, brick, 2) +
    R(-1, half - 2.9, w + 2, 5.8, snow ? 'porcelain' : straw ? 'walnut' : 'brass', 1, brick, 1.3) +
    repeat(Math.floor(w / 11), (i) => L(`M${i * 11 + 6} ${half - 1.6}v3.5`, '#66361eaa', 1.1)) +
    L(`M2 1V${h - 1} M${w - 2} 1V${h - 1}`, '#ffe7b675', 1.55) +
    (w > 60 ? repeat(2, i => G(i ? w - 3 : 3, half, R(-2.5, -5, 5, 10, 'walnut', 1, brick, 1) + stud(0, 0, 2.2))) : '')
  );
}
function chimney(x, y) {
  return G(
    x,
    y,
    P('M-8 7L5 16L17 12L17 0L8 -8Z', '#180e146d', 'none') +
      R(-9, -9, 18, 18, 'terra', 0.9, brick, 1.5) +
      R(-5, -5, 10, 10, 'coal', 1, brick, 1.2) +
      L('M-7 6V-7H6M7 -4V6H-5', trim, 1.2) +
      L('M-5 -2H5M-5 2H5M-2 -9V-5M4 5V9M5 -1H9M-5 2H-9', brick, 1.2),
  );
}
function dormer(x, y, color) {
  return G(
    x,
    y,
    P('M-11 0L9 -4L17 9L5 14L-7 10Z', '#25111d6b', 'none') +
      P('M-10 2 L0 -10 L10 2V9H-10Z', 'oak', brick, 1.5) +
      R(-7, 1, 14, 7, 'amber', 0, brick, 1) +
      L('M0 1V8M-7 4.5H7', brick, 1) +
      P('M-13 3L0 -12L13 3L0 -3Z', color, brick, 1.4) +
      L('M-12 2L0 -11M0 -9V-4M-10 9H10', trim, 1.2) +
      R(-10, 9, 20, 2.5, 'walnut', 0.6, brick, 1),
  );
}
const porch = (x, y) =>
  G(
    x,
    y,
    R(-17, -10, 34, 13, 'stone', 1, brick, 1.4) +
      L('M-16 -5H16M-16 -1H16', '#6a503b', 1.4) +
      R(-13, -12, 26, 6, 'walnut', 1, brick, 1.4) +
      stud(-14, -8, 2.4) +
      stud(14, -8, 2.4),
  );
function turret(x, y, r, c, n = 10) {
  return G(
    x,
    y,
    C(2, 3, r, '#1b111489', 'none') +
      C(0, 0, r, 'stone', brick, 2.5) +
      wheel(
        n,
        (i) =>
          P(
            `M0 0 L${-Math.tan(Math.PI / n) * (r - 4)} ${4 - r} H${Math.tan(Math.PI / n) * (r - 4)}Z`,
            c,
            brick,
            0.8,
          ) +
          P(
            `M0 0 L${-Math.tan(Math.PI / n) * (r - 4)} ${4 - r} H${Math.tan(Math.PI / n) * (r - 4)}Z`,
            i < n * 0.55 ? '#28121f40' : '#fff3c023',
            'none',
          ),
        0,
        0,
      ) +
      repeat(4, (i) => C(0, 0, ((r - 2) * (i + 1)) / 5, 'none', '#381d2390', 0.85)) +
      wheel(n, () => P(`M-1 ${-r * 0.25}L0 ${5 - r}L1 ${-r * 0.25}Z`, '#ffd181af', 'none') +
        P(`M-1.6 ${4 - r}l1.6 -3 1.6 3Z`, 'gold', brick, 0.5), 0, 0) +
      C(0, 0, r * 0.26, 'brass', brick, 1.3) +
      star(0, 0, r * 0.22),
  );
}
function gable(color, variant, seed) {
  const snow = variant === 'snow';
  let body = porch(90, 135);
  if (variant === 'ell') {
    body +=
      R(67, 83, 44, 48, 'oak', 2, brick, 2) +
      repeat(6, (i) => L(`M69 ${92 + i * 6}h39`, brick, 0.8)) +
      G(9, 12, pitch(160, 77, color, seed)) +
      G(86, 10, pitch(119, 76, color, seed + 7), 90) +
      G(107, 83, pitch(24, 22, color, seed + 1), 90) +
      stud(107, 124, 3) +
      dormer(132, 75, color) +
      chimney(66, 38) +
      dormer(47, 103, color) +
      (color === 'moss' ? G(117, 86, C(0, 0, 11, 'teal') + hart(0, 3, 0.29)) :
        G(96, 93, L('M-5 5L-5 35M2 5V36M9 5V34', '#6a3d25', 2) + R(-8, 7, 20, 22, 'straw', 3)));
  } else if (variant === 'hall') {
    body +=
      G(9, 24, pitch(162, 91, color, seed)) +
      G(124, 10, pitch(120, 68, color, seed + 4), 90) +
      chimney(33, 50) +
      dormer(36, 102, color) +
      dormer(145, 102, color) +
      turret(90, 64, 26, color, 8) +
      G(90, 112, P('M-13 -6H13V9L0 15L-13 9Z', color, brick, 1.3) +
        (color === 'red' ? hart(0, 6, 0.31) : sun(0, 4, 0.3)));
  } else {
    body +=
      G(11, 12, pitch(158, 112, color, seed, snow)) +
      G(113, 81, pitch(49, 46, color, seed + 1, snow), 90) +
      dormer(42, 104, color) +
      dormer(138, 104, color) +
      chimney(seed % 2 ? 40 : 135, 42);
    if (snow)
      body += P('M12 117Q31 114 40 122Q66 115 83 126L54 127L48 132L31 128L18 130Z M116 125Q138 114 149 121L169 117L166 128L139 130Z', 'porcelain', '#5a7081', 1.1);
    if (variant === 'home')
      body += color === 'blue' ? G(74, 24, pitch(34, 27, 'blue', 22)) + dormer(91, 40, 'blue')
        : R(68, 23, 45, 28, 'walnut', 3) + repeat(4, i => R(71 + i * 10, 26, 9, 22, 'glass', 0, brick, 1));
    if (variant === 'forge')
      body +=
        chimney(60, 42) +
        chimney(80, 42) +
        R(116, 20, 36, 26, 'iron', 2, brick, 2) +
        repeat(4, (i) => R(120, 23 + i * 5, 28, 3, 'coal', 0.6, brick, 0.6));
  }
  return art(180, 144, body);
}
function court(c, dome) {
  const merlons = repeat(8, (i) => R(13 + i * 19.7, 12, 16, 6, 'bone', 1, brick, 1));
  return art(
    180,
    144,
    porch(90, 135) +
      R(10, 9, 160, 119, 'stone', 2, brick, 2.5) +
      R(16, 16, 148, 106, 'bone', 1, brick, 1.4) +
      R(21, 21, 138, 96, '#ce9e65', 1, '#ffecb3', 1.4) +
      merlons +
      G(180, 137, merlons, 180) +
      repeat(
        6,
        (i) =>
          R(11, 11 + i * 20, 7, 15, 'bone', 1, brick, 1) + R(162, 11 + i * 20, 7, 15, 'bone', 1, brick, 1),
      ) +
      G(29, 25, pitch(121, 33, c, 54)) +
      G(63, 28, pitch(81, 35, c, 48), 90) +
      G(150, 28, pitch(80, 34, c, 42), 90) +
      (dome
        ? turret(90, 71, 44, c, 16)
        : R(69, 62, 42, 41, 'moss', 3, brick, 2) + C(90, 83, 16, 'marble', brick, 1.7) +
          C(90, 83, 12, 'water', brick, 1.3) + wheel(6, () => L('M0 -3Q-6 -5 0 -11', '#dbffec', 1.4), 90, 83) + stud(90, 83, 4)) +
      G(109, 94, pitch(34, 38, c, 28), 90),
  );
}
export const roofs = {
  'roof-clay': () => gable('terra', 'home', 11),
  'roof-slate': () => gable('blue', 'home', 28),
  'roof-thatch': () => gable('straw', 'ell', 18),
  'roof-pine': () => gable('moss', 'ell', 75),
  'roof-tavern': () => gable('red', 'hall', 42),
  'roof-guild': () => gable('teal', 'hall', 12),
  'roof-frost': () => gable('slate', 'snow', 32),
  'roof-forge': () => gable('slate', 'forge', 31),
  'roof-court': () => court('terra', false),
  'roof-dome': () => court('teal', true),
  'roof-spire': () =>
    art(
      144,
      144,
      porch(72, 136) + turret(72, 70, 62, 'violet', 12) +
        wheel(6, () => G(0, -47, C(0, 0, 7, 'brass') + star(0, 0, 6, 'pearl')), 72, 70, 15) +
        turret(72, 70, 36, 'blue', 12) + star(72, 70, 12),
    ),
  'roof-keep': () =>
    art(
      180,
      144,
      porch(90, 135) +
        R(21, 22, 138, 97, 'stone', 2, brick, 3) +
        G(26, 24, pitch(128, 91, 'blue', 99)) +
        G(119, 28, pitch(100, 58, 'blue', 91), 90) +
        [29, 151].flatMap((x) => [30, 110].map((y) => turret(x, y, 21, 'slate', 8))).join('') +
        turret(90, 68, 28, 'blue', 8) +
        repeat(2, i => G(i ? 121 : 59, 108,
          P('M-9 -5H9V12L0 18L-9 12Z', 'velvet', '#f9d487', 1.3) + sun(0, 5, 0.25))),
    ),
};
