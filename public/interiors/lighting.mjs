import { barriers, withinRoom } from './explore.mjs';
import { isLightSource, nightLights } from './light-sources.mjs';
import { edgeBounds, lampBounds, mountedLamp, nearbyIndex } from './light-geometry.mjs';
import { isBroken, layerHidden } from './construction.mjs';
import { isOutdoor } from './outdoors.mjs';
export { isLightSource, hasUnlitArt, nightLights } from './light-sources.mjs';

const tau = Math.PI * 2;
const radians = o => (o.angle || 0) * Math.PI / 180;
const around = o => lampBounds({x:o.x, y:o.y, r:Math.hypot(o.w, o.h) / 2});
const inFrame = (o, view, r = o.r) => o.x + r >= view.x && o.x - r <= view.right &&
  o.y + r >= view.y && o.y - r <= view.bottom;

// Guest payloads already omit private objects. Apply the same restrictions
// to DM preview lighting, including a lamp just outside a revealed square.
export function visibleEmitter(plan, level, sight) {
  const secret = level?.objects?.filter(o => o.kind === 'room' && (o.hidden || layerHidden(level,o)));
  const rooms = secret?.length && nearbyIndex(secret,around);
  if (!sight && !rooms) return () => true;
  const {width,height} = plan;
  const cells = sight && new Uint8Array(width*height);
  if (sight) for (const [j,a,b] of sight) cells.fill(1,j*width+a,j*width+b);
  return p => {
    if (cells) {
      const x=Math.min(width-1,Math.floor(p.x)), y=Math.min(height-1,Math.floor(p.y));
      if (x<0 || y<0 || p.x>width || p.y>height || !cells[y*width+x]) return false;
    }
    return !rooms || !rooms(p.x,p.y,p.x,p.y).some(room => withinRoom(room,p));
  };
}

// One broad phase for the whole positioned storey. A wall just outside the
// camera can occlude a source that is also outside it. Never query other floors.
function lightingPlan(objects, catalog, level, night, visible) {
  const active = level?.layers ? objects.filter(o => !layerHidden(level, o)) : objects;
  const rooms = [], furniture = [], fittings = [], windows = [];
  for (const o of active) {
    if (o.hidden || isBroken(o) || !visible(o) && o.kind !== 'room') continue;
    if (o.kind === 'room' && !isOutdoor(o)) rooms.push(o);
    else if (o.kind === 'window') windows.push(o);
    else if (isLightSource(o)) fittings.push(o);
    else if (o.kind === 'prop' && !o.blocksSight && o.w >= .6 && o.h >= .6 &&
        catalog.get(o.asset)?.layer === 'prop' && !o.asset.startsWith('roof-')) furniture.push(o);
  }
  return {
    walls: nearbyIndex(barriers(active, 'light'), edgeBounds),
    rooms: nearbyIndex(rooms, around), furniture: nearbyIndex(furniture, around),
    lights: nightLights(fittings, catalog, -Infinity, -Infinity, Infinity, Infinity, night).filter(visible),
    exterior: !rooms.length && !windows.length,
    windows,
  };
}

// Erase the union of projected wall shadows in a single operation. Give
// every wedge the same winding so overlaps never cancel (especially at
// room corners). The far circular arc also handles lights close to a wall.
function shadowPath(edges, {x, y}, radius) {
  const path = new Path2D();
  for (const edge of edges) {
    let [ax, ay, bx, by] = edge;
    const d = (ax - x) * (by - y) - (ay - y) * (bx - x);
    if (Math.abs(d) < 1e-9 || Math.abs(d) >= radius * Math.hypot(bx - ax, by - ay)) continue;
    if (d < 0) [ax, ay, bx, by] = [bx, by, ax, ay];
    path.moveTo(ax, ay);
    path.lineTo(bx, by);
    path.arc(x, y, radius * 1.6, Math.atan2(by - y, bx - x), Math.atan2(ay - y, ax - x), true);
    path.closePath();
  }
  return path;
}

// Low furniture casts a short, translucent contact shadow. It cannot grant
// or remove sight. Explicit sight blockers always cut the entire beam.
function furnitureShade(g, lamp, objects) {
  if (!lamp.shadow || !objects.length) return;
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = lamp.shadow * .005;
  g.fillStyle = '#000';
  g.beginPath();
  for (const o of objects) {
    const dx = o.x - lamp.x, dy = o.y - lamp.y, d = Math.hypot(dx, dy);
    if (d <= .1 || d >= lamp.r || o.w > 7 || o.h > 7) continue;
    const c = Math.cos(radians(o)), s = Math.sin(radians(o));
    const a = Math.abs((dx * c + dy * s) / d), b = Math.abs((dy * c - dx * s) / d);
    const w = .36 * Math.hypot(o.w * b, o.h * a);
    const t = .38 * Math.hypot(o.w * a, o.h * b);
    g.save();
    g.translate(o.x, o.y);
    g.rotate(Math.atan2(dy, dx));
    g.moveTo(t * 1.8 + .26, 0);
    g.ellipse(t, 0, t * .8 + .26, w, 0, 0, tau);
    g.restore();
  }
  g.fill();
  g.globalAlpha = 1;
}

function roomPath(g, room) {
  g.save();
  g.translate(room.x, room.y);
  g.rotate(radians(room));
  g.beginPath();
  g.rect(-room.w / 2, -room.h / 2, room.w, room.h);
  g.restore();
}

function gradient(g, lamp, radius, stops) {
  const {x, y} = lamp;
  const grad = g.createRadialGradient(x, y, 0, x, y, radius);
  for (const [pos, color] of stops) grad.addColorStop(pos, color);
  g.fillStyle = grad;
  g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}
function tint(color, white) {
  return '#' + [1,3,5].map(i => {
    const v = parseInt(color.slice(i, i + 2), 16);
    return Math.round(v + (255 - v) * white).toString(16).padStart(2, '0');
  }).join('');
}
function illuminate(g, lamp, room, reach) {
  const {color, r, core} = lamp;
  const bright = core / r;
  const soft = tint(color, .28);
  gradient(g, lamp, r, [
    [0, tint(color, .58)], [bright * .55, tint(color, .43) + 'fb'],
    [bright, soft + 'e8'], [bright + (1 - bright) * .32, soft + 'b0'],
    [bright + (1 - bright) * .65, color + '54'], [1, color + '00'],
  ]);
  if (room && lamp.bounce) {
    g.save();
    roomPath(g, room);
    g.clip();
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = lamp.bounce * .007;
    gradient(g, lamp, reach, [
      [0, soft + 'cc'], [.65, soft + 'af'], [.84, soft + '76'], [1, soft + '00'],
    ]);
    g.restore();
  }
}
const bloomRadius = r => Math.min(r, .65 + Math.sqrt(r) * .94);
function bloom(g, lamp) {
  const {color, r} = lamp;
  gradient(g, lamp, bloomRadius(r), [
    [0, tint(color, .73) + 'fa'], [.1, tint(color, .15) + 'a0'],
    [.24, color + '50'], [.5, color + '23'], [1, color + '00'],
  ]);
}

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Frequent source/destination switches are quicker on a CPU canvas,
  // especially when hundreds of small lights share the same scratch tile.
  return canvas.getContext('2d', { willReadFrequently: true });
}

function collect(plan, view, day) {
  const lamps = [];
  for (const source of plan.lights) {
    // Reflected light has a soft tail inside a small room. It never grants
    // extra sight and never travels outside that room or past a partition.
    const extra = source.bounce > 50 && !source.source.light?.radius ? source.bounce * .005 : 0;
    const reach = source.r * (1 + extra);
    if (!inFrame(source, view, reach)) continue;
    const {x, y} = source;
    const room = !plan.exterior && plan.rooms(x, y, x, y).filter(room => withinRoom(room, source))
      .sort((a,b) => a.w * a.h - b.w * b.h)[0];
    if (!room && !inFrame(source, view)) continue;
    lamps.push({source, room, reach: room ? reach : source.r});
  }
  if (day) for (const win of plan.windows) {
    // Daylight enters through glass. Place the point on the opening's axis
    // and let the same barrier cuts and interior walls govern its footprint.
    const source = {
      x: win.x, y: win.y, r: 5 + Math.min(win.w, 4), core: 2, color: '#fff3d3', cone: 360,
      brightness: 86, shadow: 48, flicker: 0, daylight: true, source: win,
    };
    if (inFrame(source, view)) lamps.push({source, reach:source.r});
  }
  return lamps;
}

function stamp(targets, plan, view, item) {
  const {limit, tile, resolution} = targets;
  const {source, room, reach} = item;
  const edges = plan.walls(source.x - reach, source.y - reach, source.x + reach, source.y + reach);
  const lamp = mountedLamp(source, edges, room ? [room] : []);
  const {x, y, r, brightness, flicker} = lamp;
  const left = Math.max(view.x, x - reach), top = Math.max(view.y, y - reach);
  const w = Math.min(view.right, x + reach) - left, h = Math.min(view.bottom, y + reach) - top;
  if (w <= 0 || h <= 0) return;
  const scale = Math.min(resolution, limit / Math.max(w, h));
  const width = Math.min(limit, Math.ceil(w * scale));
  const height = Math.min(limit, Math.ceil(h * scale));
  const cast = edges.length ? shadowPath(edges, lamp, reach) : null;
  const nearby = !lamp.shadow || (targets.day && !room) ? [] :
    plan.furniture(x - Math.min(7,r), y - Math.min(7,r), x + Math.min(7,r), y + Math.min(7,r));
  // Keep the entire path inside the same raster bounds, even for a lamp
  // clipped by the camera. Contact ellipses extend <6 squares past their
  // centre (furnitureShade caps both dimensions at 7). Wall wedges and
  // room clips can reach much further, so retain the original tile there.
  const span = 2 * reach + (nearby.length ? 6 : 0);
  const scratch = tile(cast || room ? limit : span * Math.max(width / w, height / h));
  const power = brightness / 100;
  const pulse = targets.animate && lamp.source.motion !== 'off' && flicker > 0 && r * view.px >= 30;
  const amount = pulse ? flicker / 100 : 0;
  const paint = (g, alpha, halo = false) => {
    g.globalAlpha = Math.min(1, alpha);
    // A wide lamp's halo occupies only the centre of its tile. Skip
    // transparent rows and the right margin, leaving the full drawImage
    // transform and scanline start intact for identical interpolation.
    const clip = halo && width >= 128 && height >= 128;
    if (clip) {
      const radius = bloomRadius(r) + 4 * Math.max(w / width, h / height);
      const m = g.getTransform();
      const right = Math.ceil((x + radius) * m.a + m.e) + 3;
      const top = Math.floor((y - radius) * m.d + m.f) - 2;
      g.save();
      g.resetTransform();
      g.beginPath();
      g.rect(0, top, right, Math.ceil(2 * radius * m.d) + 5);
      g.clip();
      g.setTransform(m);
    }
    g.drawImage(scratch.canvas, 0, 0, width, height, left, top, w, h);
    if (clip) g.restore();
  };
  const mask = (halo) => {
    scratch.resetTransform();
    scratch.clearRect(0, 0, width + 1, height + 1);
    scratch.save();
    scratch.scale(width / w, height / h);
    scratch.translate(-left, -top);
    if (lamp.cone < 360) {
      scratch.beginPath();
      scratch.moveTo(x, y);
      scratch.arc(x, y, reach, lamp.heading - lamp.arc, lamp.heading + lamp.arc);
      scratch.closePath();
      scratch.clip();
    }
    if (halo) bloom(scratch, lamp);
    else {
      illuminate(scratch, lamp, room, reach);
      furnitureShade(scratch, lamp, nearby);
    }
    if (cast) {
      scratch.globalCompositeOperation = 'destination-out';
      scratch.fillStyle = '#000';
      scratch.fill(cast);
    }
    scratch.restore();
  };
  mask(false);
  if (targets.field) paint(targets.field, 1 - Math.exp(-2.3 * power));
  if (!lamp.daylight) {
    paint(targets.glow, power * (targets.day ? .048 : .087));
    const phase = pulse && targets.phase(Math.abs(Math.round(x * 13 + y * 17)) % 2);
    if (phase) paint(phase, amount * power * .17);
    mask(true);
    paint(targets.glow, power * (targets.day ? .41 : .7) * (1 - amount * .45), true);
    if (phase) paint(phase, amount * power * .93, true);
  }
}

function buildMap(plan, view, {day, dark, animate, shade, base = true}) {
  const lamps = collect(plan, view, day);
  // Bound scratch resolution on dense or very zoomed-in maps. No change
  // to visibility decisions, source count or the underlying artwork.
  const scale = Math.min(.65, 1100 / view.w, 800 / view.h, Math.sqrt(140 / Math.max(1, lamps.length)));
  const w = Math.ceil(view.w * scale), h = Math.ceil(view.h * scale);
  const target = () => {
    const g = surface(w, h);
    g.scale(w / view.width, h / view.height);
    g.translate(-view.x, -view.y);
    return g;
  };
  const field = shade ? target() : null, phases = [];
  const glow = lamps.some(({source}) => !source.daylight) ? target() : null;
  if (base && field) {
    field.fillStyle = day ? '#ffffff' : dark ? '#202845' : '#405885';
    field.fillRect(view.x, view.y, view.width, view.height);
    if (day) {
      field.fillStyle = '#c9d0dc';
      const rooms = plan.rooms(view.x, view.y, view.right, view.bottom);
      for (const room of rooms) {
        roomPath(field, room);
        field.fill();
      }
      // Only rooms darken the white daylight field. Limit screen blends to
      // their padded bounds when this needs only a small clip. Glow and
      // carried light are separate layers and still reach beyond the walls.
      if (rooms.length && rooms.length <= 32) {
        const pad = 3 * Math.max(view.width / w, view.height / h);
        field.beginPath();
        for (const room of rooms) {
          const c = Math.abs(Math.cos(radians(room))), s = Math.abs(Math.sin(radians(room)));
          const dx = (room.w * c + room.h * s) / 2 + pad;
          const dy = (room.w * s + room.h * c) / 2 + pad;
          field.rect(room.x - dx, room.y - dy, 2 * dx, 2 * dy);
        }
        field.clip();
      }
    }
  }
  if (field) field.globalCompositeOperation = 'screen';
  if (glow) glow.globalCompositeOperation = 'screen';
  if (lamps.length) {
    const size = Math.max(72, Math.min(430, Math.ceil(Math.sqrt(7200000 / lamps.length))));
    // Keep each drawImage source close to its stamp, with two extra pixels
    // for sampling. On dense streets, finer sizes avoid quadrupling the area
    // for a whole row of lamps on one zoom step. Even if every size is used,
    // the total temporary area is <= 256² * 25/9 or 430² * 4/3 (<1 MiB RGBA).
    const step = size <= 256 ? 1.25 : 2;
    const tiles = new Map();
    const tile = need => {
      let side = size;
      while (side >= step * Math.max(16, need + 2)) side = Math.floor(side / step);
      if (!tiles.has(side)) tiles.set(side, surface(side, side));
      return tiles.get(side);
    };
    const targets = {field, glow, day, animate, phase: n => phases[n] ??= target(),
      tile, limit:size, resolution:view.px * scale};
    for (const lamp of lamps) stamp(targets, plan, view, lamp);
    for (const scratch of tiles.values()) scratch.canvas.width = 0;
  }
  return {field, glow, phases, count: lamps.length};
}

// Canvas resources belong to the active editor. Small library previews
// use transient buffers and cannot displace or retain a full-size editor.
let cache;
const pulseLayers = new WeakMap();
// The editor can composite animated highlights on its transparent effects
// canvas instead of invalidating the terrain, tokens and floor every tick.
// Consume one callback per map paint. If the next map skips lighting it
// cannot inherit a highlight from a previous floor.
export function attachLightPulses(canvas, signal) {
  const frame = {};
  pulseLayers.set(canvas, frame);
  signal.addEventListener('abort', () => pulseLayers.delete(canvas), {once:true});
  return () => {
    const draw = frame.draw;
    frame.draw = undefined;
    return draw;
  };
}
function release(map) {
  if (!map) return;
  for (const layer of [map.field, map.glow, ...map.phases]) if (layer) layer.canvas.width = 0;
}
export function releaseLighting() {
  clearTimeout(cache?.timer);
  release(cache?.map);
  release(cache?.carried);
  cache = null;
}
function drawMap(g, map, carried, view, animate, pulse) {
  const {x, y, width, height} = view;
  if (map.field) {
    g.globalCompositeOperation = 'multiply';
    g.drawImage((carried || map).field.canvas, x, y, width, height);
  }
  g.globalCompositeOperation = 'screen';
  if (map.glow) g.drawImage(map.glow.canvas, x, y, width, height);
  if (carried?.glow) g.drawImage(carried.glow.canvas, x, y, width, height);
  if (!map.phases.length) return;
  const phases = (g, t) => {
    g.save();
    g.globalCompositeOperation = 'screen';
    map.phases.forEach((phase, i) => {
      if (!phase.canvas.width) return;
      g.globalAlpha = animate ? .5 + .31 * Math.sin(t * (6 + i * 2)) + .18 * Math.sin(17 * t + 5 * i) : .5;
      g.drawImage(phase.canvas, x, y, width, height);
    });
    g.restore();
  };
  if (animate && pulse) pulse.draw = phases;
  else phases(g, performance.now() * .001);
}

export function paintNight(g, objects, catalog, scene, cam, {night = true, animate = false, redraw, sight} = {}) {
  const {w, h, plan, level, sorted} = scene;
  sight = level?.sight || sight;
  const {cx, cy, px} = cam, width = w / px, height = h / px;
  const view = {w, h, width, height, px, x:cx - width/2, y:cy - height/2, right:cx + width/2, bottom:cy + height/2};
  const day = !night && !level?.dark;
  animate = !!(animate && redraw && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const stationary = sorted && (objects === sorted ||
    (objects.length === sorted.length && objects.every((o, i) => o === sorted[i] ||
      (o.kind === 'token' && !o.blocksSight && !sorted[i].blocksSight))));
  const prepare = rows => {
    const visible = visibleEmitter(plan,level,sight);
    return {visible,plan:lightingPlan(rows,catalog,level,night,visible)};
  };
  let state;
  if (stationary) {
    if (cache?.sorted !== sorted || cache.level !== level || cache.night !== night || cache.sight !== sight) {
      releaseLighting();
      cache = { sorted, level, night, sight, ...prepare(sorted) };
    }
    state = cache;
  } else state = prepare(objects);
  // Outdoors in daylight every light screens over a solid white field.
  // Multiplying by that field is an identity only on an opaque canvas.
  // Keep glow and flicker independent, including for carried lanterns.
  const shade = !day || !state.plan.exterior || g.getContextAttributes?.().alpha !== false;
  const key = [w, h, px, night, level?.dark, shade].join('/');
  const last = state.frame;
  if (state.key !== key || (animate && !state.motion) || !last || view.x < last.x || view.y < last.y ||
      view.right > last.right || view.bottom > last.bottom) {
    release(state.map);
    // Keep an extra strip around dense scenes. In a short pan only the
    // destination of the screen blend changes, not any source or shadow.
    const pad = stationary && state.plan.lights.length > 32 ? 96 : 0;
    state.frame = {w:w + 2*pad, h:h + 2*pad, px, width:width + 2*pad/px, height:height + 2*pad/px,
      x:view.x - pad/px, y:view.y - pad/px, right:view.right + pad/px, bottom:view.bottom + pad/px};
    state.map = buildMap(state.plan, state.frame, {day, dark:level?.dark, animate, shade});
    state.motion = animate;
    state.carryKey = null;
    state.key = key;
  }
  // Moving a token should never rebuild hundreds of fixed pools or wall
  // cuts. Keep the much smaller set of carried lights in its own map.
  const carried = objects.filter(o => o.kind === 'token' && (o.lightRadius || o.carryingLight) &&
    !o.hidden && !isBroken(o) && !layerHidden(level, o) && state.visible(o));
  const carryKey = carried.map(o => [o.x, o.y, o.lightRadius]).join('/');
  if (carryKey !== state.carryKey) {
    release(state.carried);
    state.carried = null;
    if (carried.length) {
      const {x, y, right, bottom} = state.frame;
      const lights = nightLights(carried, catalog, x, y, right, bottom, night);
      if (lights.length) {
        state.carried = buildMap({...state.plan, lights, windows:[]}, state.frame, {day, shade, base:false});
        // Screen the dynamic and static light fields before multiplying the
        // floor. A moving lantern must not paint over the map's fine lines.
        const field = state.carried.field;
        if (field) {
          field.globalAlpha = 1;
          field.drawImage(state.map.field.canvas, x, y, state.frame.width, state.frame.height);
        }
      }
    }
    state.carryKey = carryKey;
  }
  g.save();
  g.beginPath();
  g.rect(0, 0, plan.width, plan.height);
  g.clip();
  const pulse = stationary && pulseLayers.get(g.canvas);
  drawMap(g, state.map, state.carried, state.frame, animate, pulse);
  g.restore();
  if (!stationary) {
    release(state.map);
    release(state.carried);
  } else if (animate && !pulse && state.map.phases.length && !state.timer && !document.hidden) {
    state.timer = setTimeout(() => {
      state.timer = null;
      if (!document.hidden && g.canvas.isConnected) redraw();
    }, sorted.length > 2000 ? 333 : 125);
  }
}
