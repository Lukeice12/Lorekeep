import {finishOf} from './sheet-style.mjs';
// The roller owns the numbers. A die has a fixed, numbered mesh, and its
// destination orientation is the starting point for computing its tumble.
const TAU = 2 * Math.PI;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map((v) => v * s);
const unit = (a) => scale(a, 1 / Math.hypot(...a));
const mean = (points) => [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);
const clamp = (x) => Math.min(1, Math.max(0, x));
const project = (axes, p) => [dot(axes[0], p), dot(axes[1], p), dot(axes[2], p)];
const meshes = new Map();

function vertices(sides) {
  const points = [];
  const phi = (1 + Math.sqrt(5)) / 2;
  const signs = [-1, 1];
  if (sides === 4 || sides === 6 || sides === 12)
    for (const x of signs) for (const y of signs) for (const z of signs)
      if (sides !== 4 || x * y * z > 0) points.push([x, y, z]);
  if (sides === 8 || sides === 12 || sides === 20)
    for (const a of signs) for (const b of sides === 8 ? [0] : signs) {
      const y = sides === 12 ? a / phi : a;
      const z = b * phi;
      points.push([0, y, z], [z, 0, y], [y, z, 0]);
    }
  if (sides === 10) {
    // Pentagonal trapezohedron. This offset makes each kite planar.
    const h = 1.22, offset = h * Math.tan(Math.PI / 10) ** 2;
    points.push([0, 0, h], [0, 0, -h]);
    for (let i = 0; i < 10; i++)
      points.push([Math.cos(i * TAU / 10), Math.sin(i * TAU / 10), i % 2 ? offset : -offset]);
  }
  // Use a milled token for a custom die without a regular polyhedron.
  if (!sides)
    for (const sign of signs) for (let i = 0; i < 16; i++)
      points.push([Math.cos(i * TAU / 16), Math.sin(i * TAU / 16), sign * .18]);
  const r = Math.max(...points.map((v) => Math.hypot(...v)));
  return points.map((p) => scale(p, 1 / r));
}

function faceAxes(center, normal, top) {
  const right = unit(cross(sub(top, center), normal));
  return [right, cross(normal, right), normal];
}

// Find supporting planes once per solid. Grouping coplanar vertices preserves
// the pentagons of a d12 and the kites of a d10 as single facets.
function mesh(sides) {
  if (meshes.has(sides)) return meshes.get(sides);
  const points = vertices(sides), faces = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) for (let k = j + 1; k < points.length; k++) {
      let n = unit(cross(sub(points[j], points[i]), sub(points[k], points[i])));
      if (dot(n, points[i]) < 0) n = scale(n, -1);
      const d = dot(n, points[i]);
      if (points.some((v) => dot(v, n) > d + 1e-6)) continue;
      const ids = points.flatMap((v, id) => Math.abs(dot(v, n) - d) < 1e-6 ? [id] : []);
      if (ids[0] !== i || ids[1] !== j || ids[2] !== k) continue;
      const center = mean(ids.map((id) => points[id]));
      let axes = faceAxes(center, n, points[i]);
      const angle = (id) => {
        const [x, y] = project(axes, sub(points[id], center));
        return Math.atan2(y, x);
      };
      ids.sort((a, b) => angle(a) - angle(b));
      const corners = ids.map((id) => points[id]);
      if (sides === 6) axes = faceAxes(center, n, mean(corners.slice(0, 2)));
      const radius = Math.min(...corners.map((p, index) => {
        const edge = unit(sub(corners[(index + 1) % corners.length], p));
        return Math.abs(dot(cross(edge, n), sub(center, p)));
      }));
      faces.push({ ids, center, axes, radius });
    }
  }
  // Opposite faces of the dice sum to sides + 1.
  const sequence = {
    8: [1, 7, 3, 5],
    10: [1, 7, 3, 5, 9],
    12: [1, 8, 3, 6, 9, 2],
    20: [1, 7, 19, 16, 3, 13, 17, 6, 11, 12],
  }[sides];
  let number = 1;
  for (const face of faces) {
    if (face.number || (!sides && face.ids.length === 4)) continue;
    face.number = sequence?.[number - 1] ?? number;
    number++;
    const opposite = faces.find((f) => dot(face.axes[2], f.axes[2]) < -.999);
    if (opposite) opposite.number = (sides || 2) + 1 - face.number;
  }
  const shape = { sides, points, faces };
  meshes.set(sides, shape);
  return shape;
}

// Deep shadow, transparent body, illuminated body, glint.
const gems = [
  ['#260818', '#800f2d', '#db3341', '#ff9773'],
  ['#09142f', '#153886', '#337fcd', '#95e3ff'],
  ['#042224', '#006060', '#15a88c', '#9cffe0'],
  ['#210e39', '#522582', '#9c56cc', '#ffc2fb'],
  ['#381407', '#973c0c', '#e47e22', '#ffda73'],
];
const palette = { 4: 2, 6: 1, 8: 3, 10: 2, 12: 4, 20: 0, 100: 3 };

function prepare(dice,finish) {
  const style=finishOf(finish);
  const surface=style.length>1?style.slice(1):null;
  const items = dice.slice(0, 20);
  const split = items.length + items.filter((d) => d.sides === 100).length <= 20;
  const used = new Map();
  return items.flatMap(({ sides, value }) => {
    const repeat = used.get(sides) || 0;
    used.set(sides, repeat + 1);
    const color = ((palette[sides] ?? 4) + 3 * repeat) % gems.length;
    if (sides === 100 && split)
      return [
        { sides: 10, value: Math.floor(value / 10) % 10 + 1, color, digit: 10 },
        { sides: 10, value: value % 10 + 1, color, digit: 1 },
      ];
    return [{ sides: [4, 6, 8, 10, 12, 20].includes(sides) ? sides : 0, value, color }];
  }).map((die, i) => {
    const shape = mesh(die.sides);
    // A tetrahedron rests on the face opposite the winning vertex. All
    // three adjacent faces carry that vertex's number at the same tip.
    const pose = die.sides === 4
      ? faceAxes([0, 0, 0], shape.points[die.value - 1], shape.points[die.value % 4])
      : shape.faces.find((f) => f.number === (die.sides ? die.value : 1)).axes;
    return { ...die, shape, pose, gem: surface||gems[die.color], i };
  });
}

function layout(dice, width, height) {
  const count = dice.length;
  const margin = Math.min(24, Math.min(width, height) * .082);
  const innerWidth = width - 2 * margin, innerHeight = height - 2 * margin;
  let cols = 1, size = 0;
  for (let c = 1; c <= count; c++) {
    // Keep matching tens and units together when there is room.
    const wraps = dice.some((d, i) => d.digit === 1 && i % c === 0);
    const available = Math.min(innerWidth / c, innerHeight / Math.ceil(count / c)) * (wraps ? .75 : 1);
    if (available > size) { size = available; cols = c; }
  }
  const rows = Math.ceil(count / cols);
  const r = Math.min(size * .412, Math.min(width, height) * (count === 1 ? .295 : .238), 153);
  const dx = Math.min(innerWidth / cols, r * 2.67), dy = Math.min(innerHeight / rows, r * 2.48);
  for (const d of dice) {
    const row = Math.floor(d.i / cols), col = d.i % cols;
    const inRow = Math.min(count - row * cols, cols);
    d.x = width / 2 + (col - (inRow - 1) / 2) * dx + d.jitterX * r;
    d.y = height / 2 + (row - (rows - 1) / 2) * dy + d.jitterY * r;
    d.r = r * ([4, 6].includes(d.sides) && count <= 4 ? 1.115 : 1);
    // Enter in lanes. On each side the innermost die leads the throw so
    // adjacent dice never have to pass through each other to reach their spots.
    const left = col < inRow / 2;
    const lane = left ? Math.ceil(inRow / 2) - 1 : Math.ceil(inRow / 2);
    const leadingX = width / 2 + (lane - (inRow - 1) / 2) * dx;
    d.run = left ? -leadingX - r * 1.23 : width - leadingX + r * 1.23;
    d.delay = d.wait + Math.abs(lane - col) * 32;
    d.rise = d.slant * Math.min(rows === 1 ? height : dy * .58, Math.abs(d.run));
  }
}

function turn(v, axis, theta) {
  const c = Math.cos(theta), s = Math.sin(theta), k = dot(axis, v) * (1 - c);
  return cross(axis, v).map((w, j) => v[j] * c + w * s + axis[j] * k);
}

// Five ballistic arcs. Successive flights shorten by the restitution factor,
// so the peak height falls as its square. Times are fractions of the throw.
function bounce(t) {
  if (t < .34) return 22 * (.34 - t) * (t + .21);
  let dt = .26;
  for (t -= .34; dt > .025; dt *= .53) {
    if (t <= dt) return 22 * (dt - t) * t;
    t -= dt;
  }
  return 0;
}

function frame(d, t) {
  const remaining = Math.max(0, 1 - t / .86) ** 2;
  const travel = Math.hypot(d.run, d.rise) / d.r;
  const axis = unit([-d.rise, -d.run, 0]);
  // Roll around the axis perpendicular to the trajectory. The extra angular
  // impulse and axial spin dissipate before the final edge-to-edge rock.
  const rock = t > .76 ? Math.sin((t - .76) * 44) * ((1 - t) / .24) ** 2 * .18 : 0;
  const theta = rock - remaining * (travel * 1.17 + d.kick);
  const yaw = d.yaw + d.spin * (1 - t) ** 2;
  const tilt = d.sides === 6 || !d.sides ? .44 : d.sides === 4 ? .455 : .268;
  const c = Math.cos(tilt), s = Math.sin(tilt);
  // Form the camera's basis in mesh coordinates so positions, face normals
  // and engravings all use exactly the same 3D transform.
  const basis = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => {
    const [x, y, z] = turn(turn(v, axis, -theta), [0, 0, 1], -yaw);
    return d.pose[0].map((a, j) => a * x + d.pose[1][j] * y + d.pose[2][j] * z);
  });
  const camera = [
    basis[0],
    basis[1].map((v, i) => v * -c - basis[2][i] * s),
    basis[1].map((v, i) => v * -s + basis[2][i] * c),
  ];
  const lift = bounce(t);
  const support = -Math.min(...d.shape.points.map((p) => dot(p, basis[2])));
  const x = d.x + d.run * remaining;
  const y = d.y + d.rise * remaining + (.72 - support) * s * d.r;
  return { d, x, y, camera, up: basis[2], lift, r: d.r * (1 + lift * .092), offset: s * lift * d.r };
}

function shadow(ctx, { d, x, y, lift }) {
  const r = d.r;
  ctx.save();
  ctx.translate(x + r * (.13 + lift * .28), y + r * (.26 + lift * .33));
  ctx.scale(r * (1.3 + .28 * lift), r * (1.12 + .25 * lift));
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#02070ae6');
  shade.addColorStop(.52, '#02070aa0');
  shade.addColorStop(.78, '#02070a35');
  shade.addColorStop(1, '#02070a00');
  ctx.fillStyle = shade;
  ctx.globalAlpha = 1 / (1 + 1.5 * lift);
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

// A small, reusable translucent pattern of mineral veins and suspended flecks.
// Map it in the local plane of a face so it moves with the solid as it turns.
// Engravings are drawn only when the corresponding finish is actually used.
// Each stamp has a pitch in texture pixels, a line and optional enamel inlay.
const engravings={
  rivet:[32,28,'M0 0H32V28H0ZM8 7A3 3 0 1 1 7.99 7M24 7A3 3 0 1 1 23.99 7M5 22H27','M2 2H30V5H2Z'],
  silk:[46,18,'M0 8Q11 -2 23 8T46 8M0 13Q11 3 23 13T46 13','M0 8Q11 -2 23 8T46 8V13Q34 23 23 13T0 13Z'],
  prism:[32,36,'M0 18 16 0 32 18 16 36ZM16 0V36M0 18H32','M16 0V18H0ZM16 36V18H32Z'],
  snow:[30,30,'M15 4V26M6 9 24 21M6 21 24 9M12 7 15 10 18 7M12 23 15 20 18 23','M15 9 20 12 20 18 15 21 10 18 10 12Z'],
  scale:[34,17,'M0 0Q17 33 34 0M5 1Q17 23 29 1','M0 0Q17 33 34 0L29 1Q17 23 5 1Z'],
  bolt:[36,42,'M25 0 9 17 21 16 6 36 27 12 16 14Z','M25 0 9 17 21 16 6 36 27 12 16 14Z'],
  honey:[30,26,'M0 0H15L22.5 13 15 26H0L-7.5 13ZM22.5 13H30','M1 3H13L18 12H-4Z'],
  wisp:[28,32,'M5 21Q3 11 22 3Q13 11 20 17Q23 31 11 29Q3 27 9 18','M11 27Q16 27 16 20L14 17Q8 23 11 27Z'],
  strata:[62,29,'M0 12Q12 -1 28 7T62 12M0 21Q12 8 28 16T62 21M0 25Q12 12 28 20T62 25','M0 12Q12 -1 28 7T62 12V21Q45 24 28 16T0 21Z'],
  quill:[30,44,'M0 42 29 1M9 29 8 18M13 24 14 12M17 18 19 7M12 26 24 22M8 32 19 29M16 20 27 14','M3 38Q0 21 29 1L12 26Z']
};
function engrave(ctx,[dx,dy,path,inlay]) {
  const line=new Path2D(path),body=new Path2D(inlay);
  ctx.lineWidth=1.5;
  ctx.lineJoin='round';
  ctx.strokeStyle='#ffefc980';
  ctx.fillStyle='#fffae039';
  for(let row=0;row*dy<192;row++) {
    for(let x=(row%2?-dx/2:0);x<192+dx;x+=dx) {
      ctx.setTransform(1,0,0,1,x,row*dy);
      ctx.fill(body);
      ctx.stroke(line);
    }
  }
  ctx.resetTransform();
}
let mineral,pattern;
function inclusions(texture='mineral') {
  if (mineral&&pattern===texture) return mineral;
  pattern=texture;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const ctx = tile.getContext('2d');
  const stamp=engravings[texture];
  if(stamp) {
    engrave(ctx,stamp);
    mineral=tile;
    return tile;
  }
  const image = ctx.createImageData(192, 192);
  let seed = 937;
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
    const i = (192 * y + x) * 4;
    const a = x * .088 + y * .11 + 1.41 * Math.sin(.083 * y - .046 * x);
    const b = y * .12 - x * .047 + Math.cos(.57 * a) + .36 * Math.sin(x * .21);
    const v = Math.sin(a + 1.55 * Math.cos(b) + .31 * Math.sin(2.4 * b + a)) + .61 * Math.sin(b);
    let vein = Math.max(0, .185 - Math.abs(v - .66)) * 245;
    if(texture==='star')vein*=.32;
    if(texture==='wave')vein=Math.max(0,.27-Math.abs(Math.sin(.3*y+.9*Math.cos(x*.089))))*225;
    if(texture==='metal')vein=(.5+.5*Math.sin(.124*x+.073*y))**5*45+noise()*12;
    if(texture==='frost')vein=Math.max(0,.09-Math.abs(Math.sin(.14*x+.072*y)*Math.sin(.19*y-.048*x)))*630;
    if(texture==='rift')vein=Math.max(0,.23-Math.abs(v+.1*Math.sin(y*.67)))*740;
    const white = v > 0;
    image.data[i] = white ? 255 : 4;
    image.data[i + 1] = white ? 238 : 6;
    image.data[i + 2] = white ? 207 : 27;
    image.data[i + 3] = 13 * Math.abs(v) + vein + noise() * 12;
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 245; i++) {
    ctx.fillStyle = i % 4 === 0 ? '#ffe095c0' : '#fff1ddb0';
    const width = noise() * 1.1 + .35;
    ctx.fillRect(noise() * 192, noise() * 192, width, width);
  }
  if(texture==='star'){
    ctx.fillStyle='#ffefd5dd';
    for(let i=0;i<38;i++){
      const x=noise()*192,y=noise()*192,r=noise()*4+.9;
      ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.quadraticCurveTo(x,y,x,y+r);
      ctx.quadraticCurveTo(x,y,x-r,y);ctx.quadraticCurveTo(x,y,x,y-r);ctx.fill();
    }
  }
  mineral = tile;
  return tile;
}

function grain(ctx, camera, face, center, strength, texture) {
  const x = project(camera, face.axes[0]), y = project(camera, face.axes[1]);
  ctx.save();
  ctx.clip();
  ctx.transform(x[0], x[1], y[0], y[1], ...center.slice(0, 2));
  ctx.globalAlpha = strength;
  const w = face.radius * 4.8;
  const shift = (face.number % 5) * .03;
  ctx.drawImage(inclusions(texture), -(shift + .43) * w, -(shift + .45) * w, w, w);
  ctx.restore();
}

function letter(ctx, camera, axes, center, radius, label, brightness, ink) {
  const right = project(camera, axes[0]), up = project(camera, axes[1]);
  const size = radius * Math.min(1.69, 2.67 / label.length) / 100;
  ctx.save();
  ctx.transform(size * right[0], size * right[1], -size * up[0], -size * up[1], center[0], center[1]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#140917a6';
  ctx.strokeText(label, 0, 34);
  ctx.fillStyle = '#6e411d';
  ctx.fillText(label, 0, 37);
  ctx.fillStyle = ink||(brightness > .9 ? '#fff7df' : '#f5d69f');
  ctx.globalAlpha = .38 + .62 * brightness;
  ctx.fillText(label, 0, 34);
  if (label === '6' || label === '9') ctx.fillRect(-16, 42, 32, 4);
  ctx.restore();
}

function drawDie(ctx, { d, camera, up, r, x, y, offset }) {
  const vertices = d.shape.points.map((v) => project(camera, v));
  const gem = d.gem;
  ctx.save();
  ctx.translate(x, y - offset);
  ctx.scale(r, r);
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.font = 'bold 100px Cinzel, Georgia, serif';
  for (const face of d.shape.faces) {
    const normal = project(camera, face.axes[2]);
    if (normal[2] < .001) continue;
    const top = clamp(dot(face.axes[2], up));
    const corners = face.ids.map((i) => vertices[i]);
    const center = project(camera, face.center);
    const radius = face.radius;
    const fill = d.sides === 4 ? .94 : .53;
    const light = clamp(Math.max(normal[2] * fill, dot(normal, [-.47, -.64, .62])));
    const inset = (k) => corners.map((p) => [p[0] + (center[0] - p[0]) * k, p[1] + (center[1] - p[1]) * k]);
    const edge = inset(d.sides === 6 ? .095 : !d.sides ? .06 : .105);
    polygon(ctx, corners);
    // A thin underpainting removes transparent seams between antialiased facets.
    ctx.fillStyle = ctx.strokeStyle = gem[0];
    ctx.lineWidth = .018 + .6 / r;
    ctx.stroke();
    ctx.fill();
    if (normal[2] < .026) continue;
    const [cx, cy] = center;
    const paint = ctx.createLinearGradient(cx - radius, cy - radius, cx + .68 * radius, cy + 1.2 * radius);
    paint.addColorStop(0, light > .83 ? gem[3] : gem[2]);
    paint.addColorStop(.32, gem[light > .64 ? 2 : 1]);
    paint.addColorStop(.85, gem[1]);
    paint.addColorStop(1, gem[2]);
    ctx.fillStyle = paint;
    ctx.fill();
    ctx.fillStyle = 'rgba(7, 3, 17, ' + (.7 * (1 - Math.max(top ** 3, .88 * light))) + ')';
    ctx.fill();
    if (face.number && normal[2] > .2 && r * radius > 11)
      grain(ctx, camera, face, center, .3 + .55 * light, gem[5]);
    // Burnish each narrow bevel separately. Adjacent faces share the outer
    // edge but catch the light at quite different angles.
    for (let j = 0; j < corners.length; j++) {
      const next = (j + 1) % corners.length, a = corners[j], b = corners[next];
      const glint = clamp(.43 + .48 * light + (.52 * (a[1] - b[1]) + .72 * (b[0] - a[0])) / (4 * radius));
      polygon(ctx, [a, b, edge[next], edge[j]]);
      ctx.fillStyle = glint > .7 ? gem[4]||'#ffebbc' : gem[0];
      ctx.globalAlpha = glint > .7 ? .05 + .44 * (glint - .7) / .3 : .7 - glint * .78;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    polygon(ctx, edge);
    ctx.lineWidth = .007 + .35 / r;
    ctx.strokeStyle = '#0e041598';
    ctx.stroke();
    polygon(ctx, corners);
    ctx.lineWidth = .008 + .45 / r;
    ctx.strokeStyle = gem[4]?gem[4]+(light>.69?'cf':'80'):light > .69 ? '#ffe4a8cc' : '#dba06385';
    ctx.stroke();
    if (!face.number || normal[2] < .12) continue;
    if (d.sides === 4) {
      for (const id of face.ids) {
        const v = d.shape.points[id];
        const pos = center.map((c, i) => c + (vertices[id][i] - c) * .46);
        const axes = faceAxes(face.center, face.axes[2], v);
        letter(ctx, camera, axes, pos, radius * .47, String(id + 1), clamp(dot(up, v)),gem[4]);
      }
    } else {
      const value = d.sides ? face.number : d.value;
      const label = d.digit ? String((value - 1) * d.digit).padStart(d.digit === 10 ? 2 : 1, '0') : String(value);
      letter(ctx, camera, face.axes, center, radius * (d.sides === 6 ? .84 : .94), label, top ** 3,gem[4]);
    }
  }
  ctx.restore();
}

// One still of the actual numbered die, with the same engraving and facet
// lighting as the tray. Thumbnails need neither a throw nor a resize observer.
const finishSwatches=new Map();
export function finishSwatch(finish) {
  const key=finishOf(finish);
  if(!finishSwatches.has(key)) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const [d]=prepare([{sides:20,value:20}],finish);
    Object.assign(d,{x:48,y:48,r:46,run:1,rise:1,yaw:-.14,spin:0,kick:0});
    drawDie(canvas.getContext('2d'),frame(d,1));
    finishSwatches.set(key,canvas.toDataURL());
  }
  return finishSwatches.get(key);
}

/**
 * Draw up to twenty resolved dice in a CSS-sized transparent canvas.
 * The returned disposer cancels the throw, including any pending notification.
 */
export function throwDice(canvas, dice, { reducedMotion = false, onSettle = () => {}, finish=0 } = {}) {
  const ctx = canvas.getContext('2d');
  const batch = prepare(dice,finish);
  let width, height, observer, raf, disposed = false, settled = false;
  const instant = reducedMotion || !batch.length;
  const start = performance.now();
  let seed = instant ? 329 : Math.floor(start * 1000);
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (const d of batch) {
    const turnSign = d.i % 2 ? 1 : -1;
    d.yaw = turnSign * ((d.sides === 6 ? .26 : .045) + random() * .22);
    d.wait = d.i ? random() * 62 : 0;
    d.duration = 1220 + random() * 155;
    d.spin = turnSign * (random() * 5 + 2.5);
    d.kick = random() * 4 + 5;
    d.slant = (random() - .5) * .75;
    d.jitterX = batch.length > 1 ? (random() - .5) * .2 : 0;
    d.jitterY = batch.length > 1 ? turnSign * (.06 + random() * .10) : 0;
  }

  function dispose() {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    observer?.disconnect();
  }
  function draw(now) {
    if (disposed) return;
    if (!canvas.isConnected) return dispose();
    ctx.clearRect(0, 0, width, height);
    let done = true;
    const frames = [];
    for (const d of batch) {
      const t = instant || settled ? 1 : clamp((now - start - d.delay) / d.duration);
      if (t < 1) done = false;
      if (t > 0 && d.r) frames.push(frame(d, t));
    }
    frames.sort((a, b) => a.y - b.y);
    frames.forEach((f) => shadow(ctx, f));
    frames.forEach((f) => drawDie(ctx, f));
    if (done && !settled) {
      settled = true;
      queueMicrotask(() => { if (!disposed && canvas.isConnected) onSettle(); });
    }
  }
  function resize() {
    if (disposed || !canvas.isConnected) return dispose();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    layout(batch, width, height);
    draw(performance.now());
  }
  function animate(now) {
    draw(now);
    if (!settled && !disposed) raf = requestAnimationFrame(animate);
  }
  observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  if (!settled && !disposed) raf = requestAnimationFrame(animate);
  return dispose;
}
