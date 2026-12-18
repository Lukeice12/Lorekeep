// Geometry shared by the editor and the guest HTTP boundary. Distances are in
// five-foot squares. Fog is stored as disjoint [row, left, right) runs.
import { pathLines } from './materials.mjs';
import { isGround, isOutdoor, onStroke } from './outdoors.mjs';
import { canExtinguish, isLightSource, lampPoints, reaches } from './light-sources.mjs';
import { edgeBounds, lampBounds, mountedLamp, nearbyIndex } from './light-geometry.mjs';
import { propMetadata as catalog } from './props.mjs';
import { activeObjects, isBroken, isRoofPiece, layerHidden, layerLocked, layerRanks, onPiece, walkableStep, landing } from './construction.mjs';

export const floorRules = (level) =>
  level.exploration || { mode: 'open', radius: 8, movement: 'dm' };
export const doorState = (o) => o.hidden ? 'locked' : isBroken(o) ? 'broken' : o.arch ? 'open' : o.doorState || 'closed';
export const openPassage = (o) => ['open', 'broken'].includes(doorState(o));
export const usesNightSight = (level) => level.exploration?.nightSight === true &&
  ['individual', 'party'].includes(level.exploration.mode);
// Server projection, queued actions and remembered cells must agree about
// which characters can contribute a viewpoint or a carried light.
export function sightRoster(campaign) {
  const masked = new Set([
    ...(campaign.combat?.combatants ?? []).filter(a => a.concealed && a.maskToken).map(a => a.entryId),
    ...(campaign.combat?.reserves ?? []).map(r => r.fighter?.entryId),
  ]);
  return new Map(campaign.entries.filter(e => e.visible && !masked.has(e.id)).map(e => [e.id, e]));
}
const radians = (o) => o.angle * Math.PI / 180;
const limit = (x, max) => Math.min(max, Math.max(0, x));
const eps = 1e-7;
const cross = (x, y, u, v) => x * v - y * u;

function frame(o) {
  const c = Math.cos(radians(o)), s = Math.sin(radians(o));
  return (x, y) => [o.x + x * c - y * s, o.y + x * s + y * c];
}
function corners(o) {
  const world = frame(o), w = o.w / 2, h = o.h / 2;
  return [world(-w, -h), world(w, -h), world(w, h), world(-w, h)];
}
export function withinRoom(room, p) {
  const c = Math.cos(radians(room)), s = Math.sin(radians(room));
  const dx = p.x - room.x, dy = p.y - room.y;
  return Math.abs(dx * c + dy * s) <= room.w / 2 + eps &&
    Math.abs(dy * c - dx * s) <= room.h / 2 + eps;
}
function edgesOf(o) {
  if (o.kind === 'room') {
    const cornersOfRoom = corners(o);
    return cornersOfRoom.map((p, i) => [...p, ...cornersOfRoom[(i + 1) % 4]]);
  }
  const world = frame(o);
  return [[...world(-o.w / 2, 0), ...world(o.w / 2, 0)]];
}

// Doors can sit on top of a room border or an unbroken wall. Cut out only
// parallel, overlapping openings. A door at a corner cannot pierce both walls.
export function barriers(objects, purpose = 'sight') {
  const gaps = objects.filter((o) =>
    (o.kind === 'door' && openPassage(o)) ||
    (o.kind === 'window' && !o.hidden && (isBroken(o) || purpose !== 'move')),
  ).map((o) => ({ ...o, c: Math.cos(radians(o)), s: Math.sin(radians(o)) }));
  const openings = gaps.length > 32 && nearbyIndex(gaps, ({ x, y, w }) =>
    lampBounds({ x, y, r: w * .55 + .4 }));
  const edges = [];
  for (const o of objects) {
    if (isBroken(o) && !o.hidden) continue;
    if (o.kind === 'door' || o.kind === 'window') {
      if (o.kind === 'door' ? !openPassage(o) : purpose === 'move')
        edges.push(...edgesOf(o));
      continue;
    }
    const blocking = purpose === 'move' ? o.blocksMove : o.blocksSight;
    if (o.kind !== 'wall' && o.kind !== 'room') {
      if (blocking && !o.hidden) edges.push(...edgesOf({...o,kind:'room'}));
      continue;
    }
    if (blocking === false && !o.hidden) continue;
    for (const segment of edgesOf(o)) {
      if (!gaps.length || o.hidden) {
        edges.push(segment);
        continue;
      }
      const [x, y, bx, by] = segment;
      const length = Math.hypot(bx - x, by - y), dx = (bx - x) / length, dy = (by - y) / length;
      const cuts = [];
      for (const gap of openings ? openings(...edgeBounds(segment)) : gaps) {
        if (Math.abs(cross(dx, dy, gap.c, gap.s)) > 0.1 ||
          Math.abs(cross(gap.x - x, gap.y - y, dx, dy)) > 0.28) continue;
        const centre = (gap.x - x) * dx + (gap.y - y) * dy;
        if (centre + gap.w / 2 > 0 && centre - gap.w / 2 < length)
          cuts.push([centre - gap.w / 2, centre + gap.w / 2]);
      }
      const add = (a, b) => {
        if (b - a > eps) edges.push([x + a * dx, y + a * dy, x + b * dx, y + b * dy]);
      };
      let a = 0;
      for (const [left, right] of cuts.sort((p, q) => p[0] - q[0])) {
        add(a, left);
        a = Math.max(a, right);
      }
      add(a, length);
    }
  }
  return edges;
}

export function clearRay(edges, from, to, stopAtWall = false) {
  const dx = to.x - from.x, dy = to.y - from.y;
  for (const [ax, ay, bx, by] of edges) {
    const u = bx - ax, v = by - ay, a = ax - from.x, b = ay - from.y;
    const d = cross(dx, dy, u, v);
    if (Math.abs(d) < eps) {
      if (stopAtWall && Math.abs(cross(to.x - ax, to.y - ay, u, v)) < eps &&
        (to.x - ax) * (to.x - bx) + (to.y - ay) * (to.y - by) <= eps) return false;
      continue;
    }
    const t = cross(a, b, u, v) / d;
    if (t <= eps || t > (stopAtWall ? 1 + eps : 1 - eps)) continue;
    const s = cross(a, b, dx, dy) / d;
    if (s >= -eps && s <= 1 + eps) return false;
  }
  return true;
}
function nearby(edges, x, y, radius) {
  return edges.filter(([ax, ay, bx, by]) => Math.max(ax, bx) >= x - radius &&
    Math.min(ax, bx) <= x + radius && Math.max(ay, by) >= y - radius && Math.min(ay, by) <= y + radius);
}

function spans(plan, cells, value) {
  const runs = [];
  for (let y = 0; y < plan.height; y++) {
    const row = y * plan.width;
    let start = -1;
    for (let x = 0; x <= plan.width; x++) {
      if (x < plan.width && cells[row + x] === value) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        runs.push([y, start, x]);
        start = -1;
      }
    }
  }
  return runs;
}
function mark(plan, cells, runs, value) {
  for (const [y, a, b] of runs || []) {
    if (y >= plan.height) continue;
    const row = y * plan.width;
    cells.fill(value, row + limit(a, plan.width), row + limit(b, plan.width));
  }
}
export function paintMarks(plan, rules, box, what) {
  const cells = new Uint8Array(plan.width * plan.height);
  mark(plan, cells, rules.reveal, 1);
  mark(plan, cells, rules.cover, 2);
  const left = limit(Math.floor(box.x), plan.width - 1);
  const right = limit(Math.max(left + 1, Math.ceil(box.x + box.w)), plan.width);
  const top = limit(Math.floor(box.y), plan.height - 1);
  const bottom = limit(Math.max(top + 1, Math.ceil(box.y + box.h)), plan.height);
  for (let y = top; y < bottom; y++)
    cells.fill(what === 'reveal' ? 1 : what === 'cover' ? 2 : 0, y * plan.width + left, y * plan.width + right);
  return { ...rules, reveal: spans(plan, cells, 1), cover: spans(plan, cells, 2) };
}
const distanceSquared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

function activeLamps(level, roster, allowed, night, edges) {
  const lamps = [];
  const wallsAt = nearbyIndex(edges, edgeBounds);
  const rooms = level.objects.filter(o => o.kind === 'room' && !isOutdoor(o) && !o.hidden && !isBroken(o) && !layerHidden(level, o))
    .sort((a,b) => a.w * a.h - b.w * b.h);
  for (const o of level.objects) {
    const carried = o.kind === 'token' && o.lightRadius && roster.get(o.entryId)?.type === 'character';
    if ((!carried && !isLightSource(o)) || o.light?.sight === false || !allowed(o)) continue;
    for (const point of lampPoints(o, catalog, night)) {
      if (!allowed(point)) continue;
      const {x, y} = point, walls = wallsAt(x - .01, y - .01, x + .01, y + .01);
      const mounted = walls.length ? mountedLamp(point, walls, rooms.filter(room => withinRoom(room, point))) : point;
      if (mounted === point || allowed(mounted)) lamps.push(mounted);
    }
  }
  return lamps;
}

function sightFrom(o, radius, edges, lamps) {
  const night = !!lamps;
  const dark = night ? Math.max(1.5, o.darkvision || 0, o.lightRadius || 0) : radius;
  const r = night ? Math.max(radius, o.darkvision || 0, o.lightRadius || 0) : radius;
  const walls = nearby(edges, o.x, o.y, r);
  const within = (p) => distanceSquared(p, o) <= r * r && clearRay(walls, o, p);
  if (dark >= r) return { r, visible: within };
  // An observer, an emitter and the illuminated point must all see one
  // another. A lamp cannot reveal its location through a wall or around a
  // corner. Check the parent prop too, as some candles sit off-centre.
  const seen = lamps.filter((lamp) => within(lamp) && within(lamp.source)).sort((a,b) => b.r - a.r);
  const nearbyLamps = seen.length >= 24 && nearbyIndex(seen, lampBounds, 4);
  const visible = (p) => within(p) && (distanceSquared(p, o) <= dark * dark ||
    (nearbyLamps ? nearbyLamps(p.x, p.y, p.x, p.y) : seen)
      .some((lamp) => reaches(lamp, p) && clearRay(walls, lamp, p)));
  return { r, visible };
}

export function floorSight(plan, level, roster, characterId, night = false) {
  const rules = floorRules(level);
  const secret = level.objects.filter((o) => o.kind === 'room' && (o.hidden || layerHidden(level,o)));
  const privatePoint = (p) => secret.some((room) => withinRoom(room, p));
  // An outdoor backdrop can have its origin in a private room by chance.
  // Smaller terrain patches and drawn routes follow the room's privacy.
  const backdrop = (o) => isGround(o) && !o.route && !o.outline && !o.angle &&
    o.x - o.w / 2 <= 0 && o.y - o.h / 2 <= 0 &&
    o.x + o.w / 2 >= plan.width && o.y + o.h / 2 >= plan.height;
  const hidden = (o) => o.hidden || layerHidden(level,o) || (privatePoint(o) && !backdrop(o));
  if (rules.mode === 'open') return { hidden, sees: (p) => !privatePoint(p) };
  const { width, height } = plan;
  const cells = new Uint8Array(width * height);
  const ix = (x, y) => limit(Math.floor(y), height - 1) * width + limit(Math.floor(x), width - 1);
  const eyes = [];
  mark(plan, cells, rules.reveal, 2);
  mark(plan, cells, rules.cover, 3);
  if (rules.mode === 'party' || rules.mode === 'individual') {
    const edges = barriers(activeObjects(level));
    const lamps = usesNightSight(level) && activeLamps(level, roster, (p) =>
      !p.hidden && !isBroken(p) && !layerHidden(level,p) && !privatePoint(p) && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height &&
      cells[ix(p.x, p.y)] !== 3, night, edges);
    for (const o of level.objects) {
      if (o.kind !== 'token' || hidden(o) || roster.get(o.entryId)?.type !== 'character' ||
          (rules.mode === 'individual' && o.entryId !== characterId) || cells[ix(o.x, o.y)] === 3) continue;
      const { r, visible } = sightFrom(o, o.visionRadius || rules.radius, edges, lamps);
      eyes.push(visible);
      for (let y = Math.max(0, Math.floor(o.y - r)); y < Math.min(o.y + r, height); y++)
        for (let x = Math.max(0, Math.floor(o.x - r)); x < Math.min(o.x + r, width); x++)
          if (!cells[y * width + x] && visible({ x: x + 0.5, y: y + 0.5 })) cells[y * width + x] = 1;
      if (!cells[ix(o.x, o.y)]) cells[ix(o.x, o.y)] = 1;
    }
  }
  // A positive ray to a square never grants a view of an actor behind a wall
  // in the same square. Test the actual centre as well as the raster mask.
  const mask = cells.slice();
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 2) mask[i] = 1;
    if (mask[i] === 3 || (mask[i] && secret.length &&
        privatePoint({ x: (i % width) + 0.5, y: Math.floor(i / width) + 0.5 }))) mask[i] = 0;
  }
  const sees = (p) => {
    const i = ix(p.x, p.y);
    return !!mask[i] && !privatePoint(p) && (cells[i] === 2 || eyes.some((eye) => eye(p)));
  };
  const exposed = (o) => {
    if (sees(o)) return true;
    if (!['door', 'window'].includes(o.kind) || privatePoint(o) || cells[ix(o.x, o.y)] === 3) return false;
    // A portal is usually exactly on the boundary of the last visible square.
    const dx = Math.sin(radians(o)) * 0.24, dy = Math.cos(radians(o)) * 0.24;
    return [-1, 1].some((sign) => sees({ x: o.x + dx * sign, y: o.y - dy * sign }));
  };
  return { hidden, sees, exposed, runs: spans(plan, mask, 1) };
}

// Each surveyed cell contains only a material family and four wall bits.
// No live object references, locations of openings, labels, light sources or
// occupants can be inferred from a later change behind fog.
const memoryMaterial = o =>
  ['oak','walnut','ash','boardwalk'].includes(o.style) ? 2 :
  ['water','deepwater','ice','swamp'].includes(o.style) ? 3 :
  ['grass','pine','mossland','scrub','meadow','field','autumn','needles'].includes(o.style) ? 4 :
  ['sand','sandstone','dirt','track','dune','beach','trail'].includes(o.style) ? 5 : 6;

function survey(plan,level,sight,marks) {
  const {width:w, height:h} = plan;
  const rank = layerRanks(level);
  const architecture = level.objects.filter(o => ['wall','room','floor'].includes(o.kind) &&
    !sight.hidden(o) && !isBroken(o)).sort((a,b) => rank(a)-rank(b));
  for (const o of architecture) {
    if (o.kind !== 'wall') {
      const value = memoryMaterial(o), a = radians(o), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
      const rx = (o.w*c+o.h*s)/2, ry = (o.h*c+o.w*s)/2;
      for (const [y,l,r] of sight.runs) {
        if (y+.5 < o.y-ry || y+.5 > o.y+ry) continue;
        const end = Math.min(r,Math.ceil(o.x+rx));
        for (let x = Math.max(l,Math.floor(o.x-rx)); x < end; x++)
          if (onPiece(o,{x:x+.5,y:y+.5})) marks[y*w+x] = (marks[y*w+x] & ~7) | value;
      }
    }
    if (o.kind === 'floor') continue;
    for (const [x,y,b,d] of edgesOf(o)) {
      const n = Math.ceil(2*Math.hypot(b-x,d-y)), horizontal = Math.abs(b-x) >= Math.abs(d-y);
      for (let i=0; i<n; i++) {
        const t = (i+.5)/n, u = x+(b-x)*t, v = y+(d-y)*t;
        const col = horizontal ? Math.floor(u) : Math.round(u);
        const row = horizontal ? Math.round(v) : Math.floor(v);
        if (col >= 0 && col < w && row >= 0 && row < h)
          marks[row*w+col] |= horizontal ? 8 : 16;
        if (horizontal && col >= 0 && col < w && row > 0 && row <= h) marks[(row-1)*w+col] |= 32;
        if (!horizontal && row >= 0 && row < h && col > 0 && col <= w) marks[row*w+col-1] |= 64;
      }
    }
  }
}
function memoryCells(plan,tiles) {
  const cells = new Uint8Array(plan.width*plan.height);
  for (const [y,l,r,value] of tiles || []) if (y < plan.height)
    cells.fill(value,y*plan.width+Math.min(l,plan.width),y*plan.width+Math.min(r,plan.width));
  return cells;
}
function memoryRuns(plan,cells) {
  const runs = [];
  for (let y=0; y<plan.height; y++) {
    let l=0;
    while (l < plan.width) {
      const value = cells[y*plan.width+l];
      let r = l+1;
      while (r < plan.width && cells[y*plan.width+r] === value) r++;
      if (value) runs.push([y,l,r,value]);
      l=r;
    }
  }
  return runs;
}
// Called only on a validated draft at the persistence boundary. A guest GET
// is read-only. This also captures changes made through tools and approved moves.
export function rememberExploration(campaign) {
  let changed = false;
  const roster = sightRoster(campaign);
  for (const plan of campaign.interiors || []) for (const level of plan.floors) {
    const rules = level.exploration;
    if (!rules?.remember || !['party','individual'].includes(rules.mode)) continue;
    // Without a party viewpoint or an explicit reveal, floorSight has no
    // visible cells to survey. Keep existing memory untouched on empty floors.
    if (rules.mode === 'party' && !rules.reveal?.length &&
        !level.objects.some(o => o.kind === 'token' && roster.get(o.entryId)?.type === 'character')) continue;
    const viewers = rules.mode === 'party' ? [null] : new Set(level.objects
      .filter(o => o.kind === 'token' && roster.get(o.entryId)?.type === 'character').map(o => o.entryId));
    for (const viewer of viewers) {
      const sight = floorSight(plan,level,roster,viewer,campaign.night === true);
      if (!sight.runs.length) continue;
      const existing = rules.memory?.find(m => m.viewer === viewer);
      const marks = new Uint8Array(plan.width * plan.height);
      mark(plan,marks,sight.runs,1);
      survey(plan,level,sight,marks);
      const cells = memoryCells(plan,existing?.tiles);
      let edit = false;
      for (const [y,l,r] of sight.runs) for (let x=l; x<r; x++) {
        const i = y*plan.width+x;
        if (marks[i] !== cells[i]) { cells[i] = marks[i]; edit = true; }
      }
      if (!edit) continue;
      const tiles = memoryRuns(plan,cells);
      if (existing) existing.tiles = tiles;
      else (rules.memory ??= []).push({viewer,tiles});
      changed = true;
    }
  }
  return changed;
}
export function rememberedTiles(plan,level,sight,characterId) {
  const rules = level.exploration;
  if (!rules?.remember || !['party','individual'].includes(rules.mode)) return [];
  const viewer = rules.mode === 'party' ? null : characterId;
  if (rules.mode === 'individual' && !viewer) return [];
  const page = rules.memory?.find(m => m.viewer === viewer);
  if (!page?.tiles.length) return [];
  const cells = memoryCells(plan,page.tiles);
  mark(plan,cells,sight.runs,0);
  mark(plan,cells,rules.cover,0);
  const secret = level.objects.filter(o => o.kind === 'room' && (o.hidden || layerHidden(level,o)));
  if (secret.length) for (let i=0; i<cells.length; i++) if (cells[i] &&
    secret.some(r => withinRoom(r,{x:i%plan.width+.5,y:Math.floor(i/plan.width)+.5}))) cells[i] = 0;
  return memoryRuns(plan,cells);
}

// Project only the visible pieces of architecture. Clipping on the server is
// important for long corridors, irregular rooms and roads leading into fog.
function rectangles(runs) {
  const result = [], last = new Map();
  for (const [y, a, b] of runs) {
    const key = a * 513 + b;
    const prev = last.get(key);
    if (prev && prev[3] === y) prev[3]++;
    else {
      const rect = [a, y, b, y + 1];
      last.set(key, rect);
      result.push(rect);
    }
  }
  return result;
}
function clipPolygon(points, rect) {
  for (let side = 0; side < 4; side++) {
    const axis = side % 2, limit = rect[side], sign = side > 1 ? -1 : 1;
    const next = [];
    let a = points.at(-1);
    for (const b of points) {
      const da = sign * (a[axis] - limit), db = sign * (b[axis] - limit);
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        next.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
      if (db >= 0) next.push(b);
      a = b;
    }
    if (next.length < 3) return null;
    points = next;
  }
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys);
  const w = Math.max(...xs) - left, h = Math.max(...ys) - top;
  if (w < eps || h < eps) return null;
  const poly = { x: left + w / 2, y: top + h / 2, w, h };
  if (!points.every(([x, y]) => (x === left || x === left + w) && (y === top || y === top + h)) ||
      points.length !== 4)
    poly.outline = points.map(([x, y]) => [(x - left) / w, (y - top) / h]);
  return poly;
}
function clipLine([ax, ay, bx, by], rect) {
  const dx = bx - ax, dy = by - ay;
  let lo = 0, hi = 1;
  for (const [v, delta, min, max] of [[ax, dx, rect[0], rect[2]], [ay, dy, rect[1], rect[3]]]) {
    if (Math.abs(delta) < eps) {
      if (v < min - eps || v > max + eps) return null;
    } else {
      const a = (min - v) / delta, b = (max - v) / delta;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
    }
  }
  if (hi - lo < eps) return null;
  return [ax+dx*lo,ay+dy*lo,ax+dx*hi,ay+dy*hi];
}
function clipWall(edge,box) {
  const segment=clipLine(edge,box);
  if(!segment)return null;
  const [a,b,x,y]=segment;
  return {kind:'wall',x:(a+x)/2,y:(b+y)/2,w:Math.hypot(x-a,y-b),angle:Math.atan2(y-b,x-a)*180/Math.PI};
}
// Keep the decorative rails, kerbs and borders visible where a road crosses
// fog. Use independent clipped lines so no hidden centreline reaches a seat.
function visibleTrim(o,patches) {
  if(!o.pathEdge||o.pathEdge==='none'||o.route.length<2||!patches.length)return;
  // Bound the extra work on exceptionally fragmented visibility masks.
  if(patches.length*o.route.length>250000)return;
  const world=frame(o);
  const tracks=pathLines(o).map(line=>line.map(p=>world(...p)));
  return (rect,x,y)=>{
    const lines=tracks.map(line=>{
      const parts=[];
      for(let i=1;i<line.length;i++){
        const segment=clipLine([...line[i-1],...line[i]],rect);
        if(segment)parts.push(segment.map((v,k)=>v-(k%2?y:x)));
      }
      return parts;
    });
    if(lines.some(a=>a.length))return {roadTrim:{edge:o.pathEdge,width:o.pathWidth,lines}};
  };
}
export function visibleArchitecture(sight, sourceObjects = []) {
  const boxes = rectangles(sight.runs);
  const ids = new Set(sourceObjects.map((o) => o.id));
  let counter = 0;
  return (o, objects) => {
    const outline = corners(o), xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
    const x1 = Math.min(...xs), y1 = Math.min(...ys), x2 = Math.max(...xs), y2 = Math.max(...ys);
    const areas = boxes.filter(([x, y, r, b]) => r >= x1 && b >= y1 && x <= x2 && y <= y2);
    if (areas.some(([x, y, r, b]) => x <= x1 && y <= y1 && r >= x2 && b >= y2)) return true;
    if (!areas.length) return false;
    const add = (part) => {
      let id;
      do { id = 'sight.' + ++counter; } while (ids.has(id));
      objects.push({ id, ...part });
    };
    const layer = isGround(o) ? 'ground' : o.layer;
    const surface = { kind: 'floor', style: o.style, angle: 0, layer };
    if (o.route) {
      // Rasterise only the exposed portion of a brush stroke. Never send the
      // source route, whose control points may lie well beyond the lit area.
      const rows = [], c = Math.cos(radians(o)), s = Math.sin(radians(o));
      for (const [y, a, b] of sight.runs) {
        if (y + 1 < y1 || y > y2) continue;
        const end = Math.min(b, Math.ceil(x2));
        let start = -1;
        for (let x = Math.max(a, Math.floor(x1)); x <= end; x++) {
          const dx = x + 0.5 - o.x, dy = y + 0.5 - o.y;
          if (x < end && onStroke(o, dx * c + dy * s, dy * c - dx * s, 0.05)) {
            if (start < 0) start = x;
          } else if (start >= 0) {
            rows.push([y, start, x]);
            start = -1;
          }
        }
      }
      const patches=rectangles(rows),decorate=visibleTrim(o,patches);
      for(const area of patches){
        const [l,t,r,b]=area,x=(l+r)/2,y=(t+b)/2;
        add({...surface,x,y,w:r-l,h:b-t,...decorate?.(area,x,y)});
      }
      return false;
    }
    const world = frame(o);
    const points = o.outline ? o.outline.map(([x, y]) => world((x - 0.5) * o.w, (y - 0.5) * o.h)) : outline;
    const edges = o.kind === 'wall' || o.kind === 'room' ? edgesOf(o) : [];
    for (const area of areas) {
      if (o.kind !== 'wall') {
        const patch = clipPolygon(points, area);
        if (patch) add({ ...surface, ...patch });
      }
      for (const edge of edges) {
        const wall = clipWall(edge, area);
        if (wall) add({ ...wall, h: o.kind === 'wall' ? o.h : 0.4 });
      }
    }
    return false;
  };
}

// A guest controls only a visible, unlocked character token on the published
// floor. Re-run the same checks when the DM approves a queued interaction.
export function attemptAction(plan, level, roster, characterId, tokenId, request, approving = false, night = false) {
  const rules = floorRules(level);
  const token = level.objects.find((o) => o.kind === 'token' && o.entryId === characterId);
  if (!token || token.id !== tokenId || token.locked || layerLocked(level,token) || roster.get(characterId)?.type !== 'character' ||
      rules.movement === 'dm' || (approving ? rules.movement !== 'ask' || token.request !== request : token.request) ||
      !request || token.x !== request.fromX || token.y !== request.fromY) return null;
  const sight = floorSight(plan, level, roster, characterId, night);
  if (sight.hidden(token) || !sight.sees(token)) return null;
  const active = activeObjects(level);
  const edges = nearby(barriers(active, 'move'), token.x, token.y, 6);
  const { action, fromX, fromY } = request;
  const updated = { ...token };
  delete updated.request;
  let door, lamp, change;
  if (action === 'move') {
    const { x, y } = request;
    if (![x, y].every((v) => Number.isFinite(v) && Number.isInteger(v * 2)) ||
        x < 0.5 || x > plan.width - 0.5 || y < 0.5 || y > plan.height - 0.5) return null;
    const distance = Math.hypot(x - token.x, y - token.y);
    if (distance < eps || distance > 6 || !clearRay(edges, token, request, true)) return null;
    // Never use a free move to jump over a manually covered area.
    // Sample the interior of every crossed grid cell, including a very short
    // diagonal crossing which a fixed sampling interval could miss.
    const cuts = [0, 1];
    for (const [a, b] of [[fromX, x], [fromY, y]]) {
      for (let edge = Math.floor(Math.min(a, b)) + 1; edge < Math.max(a, b); edge++)
        cuts.push((edge - a) / (b - a));
    }
    cuts.sort((a, b) => a - b);
    let prev = token;
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] - cuts[i - 1] < eps) continue;
      const t = (cuts[i] + cuts[i - 1]) / 2;
      const step = { x: fromX + (x - fromX) * t, y: fromY + (y - fromY) * t, elevation: token.elevation };
      if (!sight.sees(step) || !walkableStep(active,prev,step)) return null;
      prev = step;
    }
    if (!sight.sees(request) || !walkableStep(active,prev,{x, y, elevation: token.elevation})) return null;
    change = { action, fromX, fromY, x, y };
    Object.assign(updated, { x, y });
    delete updated.seated;
  } else if (action === 'door') {
    const { doorId, state } = request;
    door = level.objects.find((o) => o.id === doorId && o.kind === 'door');
    if (!door || door.arch || layerLocked(level,door) || sight.hidden(door) || !(sight.exposed || sight.sees)(door) ||
        !['closed', 'open'].includes(doorState(door)) || state !== (doorState(door) === 'open' ? 'closed' : 'open') ||
        Math.hypot(door.x - token.x, door.y - token.y) > 2 || !clearRay(edges, token, door)) return null;
    change = { action, fromX, fromY, doorId, state };
  } else if (action === 'extinguish') {
    const { lightId } = request;
    lamp = level.objects.find(o => o.id === lightId);
    if (!canExtinguish(lamp, night) || layerLocked(level, lamp) || sight.hidden(lamp) || !sight.sees(lamp) ||
        distanceSquared(lamp, token) > 4 || !clearRay(edges, token, lamp) ||
        !clearRay(barriers(active), token, lamp)) return null;
    change = { action, fromX, fromY, lightId };
  } else return null;
  if (rules.movement === 'ask' && !approving)
    return level.objects.map((o) => o === token ? { ...o, request: change } : o);
  return level.objects.map((o) => o === token ? updated : o === door ? { ...door, doorState: change.state } :
    o === lamp ? { ...lamp, unlit: true } : o);
}

// Match the return link nearest the departure point, including multi-stair
// dungeons. Prefer open spaces on the same side of walls as the landing.
export function carryParty(plan, level, passage, people, travellers) {
  const target = plan.floors.find((f) => f.id === passage.toFloor && f !== level);
  if (!target || passage.hidden || layerHidden(level,passage) || (passage.kind === 'door' && !openPassage(passage)))
    throw Error('Reveal the passage and open its door before travelling.');
  const party = level.objects.filter((o) => o.kind === 'token' && people.get(o.entryId)?.type === 'character' && (!travellers || travellers.has(o.entryId)));
  if (!party.length) throw Error('Choose a party member on this floor first.');
  const distance = (o) => Math.hypot(o.x - passage.x, o.y - passage.y);
  const anchor = target.objects.filter((o) => o.toFloor === level.id && !o.hidden)
    .sort((a, b) => distance(a) - distance(b))[0] || passage;
  const porch=(plan.district||plan.townStreet) && target===plan.floors[0] && isRoofPiece(anchor);
  const entrance=porch?{...anchor,x:anchor.x-Math.sin(radians(anchor))*(anchor.h/2+1.6),
    y:anchor.y+Math.cos(radians(anchor))*(anchor.h/2+1.6)}:anchor;
  const roofs=porch&&target.objects.filter(isRoofPiece);
  const placed = placeParty(plan,target,entrance,party,porch?p=>!roofs.some(o=>onPiece(o,p)):undefined);
  const floors = plan.floors.map((f) => f === level ? { ...f, objects: f.objects.filter((o) => !party.includes(o)) } :
    f === target ? { ...f, objects: placed } : f);
  return { ...plan, floors };
}
function placeParty(plan,target,anchor,party,canStand) {
  if (anchor.hidden || layerHidden(target,anchor))
    throw Error('Reveal the arrival point first.');
  const ids = new Set(party.map((o) => o.entryId));
  const kept = target.objects.filter((o) => o.kind !== 'token' || !ids.has(o.entryId));
  const occupied = kept.filter((o) => o.kind === 'token');
  const secret = kept.filter((o) => (o.hidden || layerHidden(target,o)) && o.kind === 'room');
  const active = activeObjects({...target,objects:kept});
  const edges = nearby(barriers(active, 'move'), anchor.x, anchor.y, 10);
  const placed = [];
  for (const token of party) {
    if (placed.some((o) => o.entryId === token.entryId)) continue;
    if (kept.some((o) => o.id === token.id)) throw Error('An object with the same ID is already on that floor.');
    let dest;
    for (let ring = 1; !dest && ring <= 6; ring++) {
      const count = ring * 6;
      for (let i = 0; i < count; i++) {
        const angle = 2 * Math.PI * i / count;
        const p = { x: Math.round(2 * (anchor.x + Math.cos(angle) * ring * 1.5)) / 2,
          y: Math.round(2 * (anchor.y + Math.sin(angle) * ring * 1.5)) / 2 };
        if (p.x < token.w / 2 || p.x > plan.width - token.w / 2 ||
            p.y < token.h / 2 || p.y > plan.height - token.h / 2 ||
            secret.some((room) => withinRoom(room, p)) || (canStand && !canStand(p)) ||
            occupied.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < (o.w + token.w) / 2) ||
            !clearRay(edges, anchor, p, true) || !walkableStep(active,anchor,p)) continue;
        dest = p;
        break;
      }
    }
    if (!dest) throw Error('No clear landing for the whole party. Move tokens or adjust the passage.');
    const next = { ...token, ...dest };
    delete next.request;
    delete next.seated;
    delete next.layerId;
    delete next.elevation;
    placed.push(next);
    occupied.push(next);
  }
  return kept.concat(placed);
}
// One draft commit moves the party across maps. The DM decides separately
// whether the shared scene should follow the party.
export function travelMaps(c,bid,fid,passageId,travellers) {
  const level = c.interiors?.find(p => p.id === bid)?.floors.find(f => f.id === fid);
  const passage = level?.objects.find(o => o.id === passageId);
  const target = landing(c,passage);
  if (!target || target.level === level || passage.hidden || layerHidden(level,passage) ||
      (passage.kind === 'door' && !openPassage(passage))) throw Error('Reveal and open a linked passage first.');
  return moveBetweenMaps(c,level,target,travellers);
}
export function moveBetweenMaps(c,level,target,travellers,canStand) {
  const partyIds = new Set(c.entries.filter(e => e.type === 'character').map(e => e.id));
  const party = level.objects.filter(o => o.kind === 'token' && partyIds.has(o.entryId) && (!travellers || travellers.has(o.entryId)));
  if (!party.length) throw Error('Choose a party member on this floor first.');
  target.level.objects = placeParty(target.plan,target.level,target.anchor,party,canStand);
  level.objects = level.objects.filter(o => !party.includes(o));
  return target;
}
