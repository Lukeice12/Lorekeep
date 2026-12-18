import { id, clamp } from '../shared.mjs';
import { polygon, inContour, ellipse, ribbon } from './terrain.mjs';
import { interiorMaterials } from './materials.mjs';
import { outdoorLabels, isGround, onStroke, surfaceLayer } from './outdoors.mjs';
import { labyrinths } from './labyrinths.mjs';
import { depths } from './dungeon-depths.mjs';
import { wildlands } from './wildlands.mjs';
import { townsWithInteriors, connectRoof, isRoof } from './large-towns.mjs';
import { settlements } from './settlements.mjs';
import { encounters } from './encounters.mjs';
import { houses } from './houses.mjs';
import { wizardTowers } from './wizard-towers.mjs';
import { guildhouses } from './guildhouses.mjs';
import { shops } from './shops.mjs';
import { inns } from './inns.mjs';
import { taproomMaps } from './taproom-maps.mjs';
import { taverns } from './taverns.mjs';
import { courts } from './courts.mjs';
import { smithies } from './smithies.mjs';
import { propMetadata } from './props.mjs';
import { makeNPC } from './people.mjs';
import { activeObjects, layerRanks } from './construction.mjs';
import { realmMaps } from './realm-maps.mjs';
import { atlasMaps, atlasTowns } from './atlas-expansion.mjs';
export const catalog = propMetadata;
export const textures = {
  oak: 'Honey oak',
  stone: 'Slate',
  marble: 'Limestone',
  walnut: 'Dark parquet',
  brick: 'Red brick',
  tile: 'Checkered',
  moss: 'Mossy stone',
  sand: 'Sandstone',
  night: 'Blue slate',
  gloom: 'Cavern stone',
  ash: 'Ash planks',
  ...interiorMaterials,
  ...outdoorLabels,
};
export const tools = {
  select: ['MousePointer2', 'Select', 'V'],
  pan: ['Hand', 'Pan', 'H'],
  room: ['Square', 'Room', 'B'],
  floor: ['Grid2X2', 'Floor', 'F'],
  path: ['Route', 'Path', 'P'],
  wall: ['BrickWall', 'Wall', 'W'],
  door: ['DoorOpen', 'Door', 'O'],
  window: ['AppWindow', 'Window', 'I'],
  text: ['Type', 'Label', 'T'],
  erase: ['Eraser', 'Erase', 'E'],
};
const collection = [
  ...wildlands,
  ...settlements,
  ...smithies,
  ...inns,
  ...taverns,
  ...taproomMaps,
  ...courts,
  ...shops,
  ...guildhouses,
  ...houses,
  ...wizardTowers,
  ...encounters,
  ...labyrinths,
  ...depths,
  ...atlasMaps,
  ...realmMaps,
];
const mapsByKey = new Map(collection.map((m) => [m.key, m]));
for (const town of [...townsWithInteriors,...atlasTowns]) {
  const addresses = town.sites.map(([key]) => mapsByKey.get(key));
  const floors = 1 + addresses.reduce((n, m) => n + (m.floors || 1), 0);
  const tags = [town.tags, ...addresses.map((m) => m.name)].join(' ');
  const layout = { ...town, floors, tags };
  mapsByKey.set(town.key, layout);
  collection.push(layout);
}
export const addressCount = key => mapsByKey.get(key)?.sites?.length || mapsByKey.get(key)?.addresses || 0;
export const mapSize = (key) => {
  const m = mapsByKey.get(key);
  return m ? [m.w, m.h] : key === 'blank' ? [10, 10] : [28, 18];
};
export const templates = [
  ['inn', 'The Copper Lantern', 'Tavern, guest rooms and cellar', 3],
  ['manor', 'Hearthstone Manor', 'Dining room, study and private suite', 2],
  ['arcane', 'The Violet Archive', 'Enchanted library and potion lab', 1],
  ['keep', 'The High Keep', 'Great hall, cloisters and treasury', 1],
  ['dungeon', 'Sunken Catacombs', 'Vaults, corridors and hidden cells', 1, 'Dungeons'],
  ['market', 'Harbour Exchange', 'A covered market with courtyard stalls', 1],
  ...collection.map(({ key, name, description, category, floors = 1, type, tags, sites, theme }) => [
    key,
    name,
    description,
    floors,
    category,
    type,
    tags,
    sites?.length,
    theme,
  ]),
  ['blank', 'Blank canvas', 'Draw everything yourself', 1, 'Blank'],
];
export const floor = (name) => ({ id: id(), name, objects: [] });
export const shape = (kind, x, y, w, h, angle = 0, more = {}) => ({
  id: id(),
  kind,
  x,
  y,
  w,
  h,
  angle,
  ...more,
});
export function prop(asset, x, y, angle = 0, scale = 1) {
  const info = catalog.get(asset);
  if (!info) throw Error('Unknown prop ' + asset);
  const opts={asset};
  for(const key of ['structure','blocksSight','blocksMove','cover','elevation','walkable','arch','doorState'])
    if(info[key]!=null)opts[key]=info[key];
  if(opts.structure==='bridge') {
    opts.walkable??=true;opts.elevation??=5;
  }
  return shape(info.buildKind||'prop', x, y, info.w * scale, info.h * scale, angle, opts);
}
export const token = (entryId, x, y) => shape('token', x, y, 1.42, 1.42, 0, { entryId });
export const itemName = (o, lookup = () => null) =>
  o.name ||
  lookup(o.entryId)?.name ||
  catalog.get(o.asset)?.name ||
  (o.route && textures[o.style] + (o.layer === 'path' ? ' path' : ' patch')) ||
  tools[o.kind]?.[1] ||
  'Object';
const floorLayers = { room: 0, floor: 0, wall: 3, window: 4, door: 4, text: 6, token: 7 };
const propLayers = { rug: 1, prop: 2, detail: 5 };
export function layerOf(o) {
  if (o.kind === 'floor' || o.kind === 'room') return surfaceLayer(o);
  if(o.onSurface)return 5;
  return o.kind === 'prop' ? propLayers[catalog.get(o.asset)?.layer] || 2 : (floorLayers[o.kind] ?? 2);
}
export function ordered(objects, level) {
  if (level && (level.layers || objects.some(o => o.renderRank != null || o.layerId))) {
    const rank = layerRanks(level);
    return activeObjects({...level, objects}).slice().sort((a,b) => rank(a)-rank(b));
  }
  return objects.slice().sort((a, b) => layerOf(a) - layerOf(b));
}
export const radians = (o) => (o.angle * Math.PI) / 180;
export function bounds(o) {
  if (!o.angle) return [o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2];
  const c = Math.abs(Math.cos(radians(o))),
    s = Math.abs(Math.sin(radians(o)));
  const x = (o.w * c + o.h * s) / 2,
    y = (o.h * c + o.w * s) / 2;
  return [o.x - x, o.y - y, o.x + x, o.y + y];
}
export function confine(o, plan) {
  const [x, y] = bounds(o),
    w = o.x - x,
    h = o.y - y;
  o.x = clamp(o.x, Math.min(w, plan.width / 2), Math.max(plan.width - w, plan.width / 2));
  o.y = clamp(o.y, Math.min(h, plan.height / 2), Math.max(plan.height - h, plan.height / 2));
  return o;
}
export function hit(objects, p, margin = 0.1, skipLocked = false) {
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (isGround(o) || (skipLocked && o.locked)) continue;
    const a = radians(o),
      dx = p.x - o.x,
      dy = p.y - o.y;
    const x = dx * Math.cos(a) + dy * Math.sin(a),
      y = -dx * Math.sin(a) + dy * Math.cos(a);
    if (
      o.kind === 'token'
        ? Math.hypot(x, y) <= o.w / 2 + margin
        : Math.abs(x) <= o.w / 2 + margin &&
          Math.abs(y) <= o.h / 2 + margin &&
          (!o.route || onStroke(o, x, y, margin)) &&
          (!o.outline || inContour(o.outline, x / o.w + 0.5, y / o.h + 0.5))
    )
      return o;
  }
  return null;
}
export const canLink = (o) =>
  isRoof(o) || o.structure==='stairs' || catalog.get(o.asset)?.mechanism==='passage' || o.kind === 'door' || ['stairs', 'spiral-stairs', 'ladder', 'trapdoor','portal','portico'].includes(o.asset);
export function groupCenter(items) {
  const bounds = items.reduce(
    (b, o) => [Math.min(b[0], o.x), Math.min(b[1], o.y), Math.max(b[2], o.x), Math.max(b[3], o.y)],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  return { x: (bounds[0] + bounds[2]) / 2, y: (bounds[1] + bounds[3]) / 2 };
}
export function roomGroup(items, room) {
  return items.filter((o) => o === room || (room.bundleId && room.bundleId === o.bundleId) ||
    (o.kind !== 'room' && layerOf(o) >= 0 && hit([room], o, 0.015)));
}
export function linkedFloors(plan, level) {
  const links = new Set(level.objects.map((o) => o.toFloor).filter(Boolean));
  return plan.floors.filter((f) => f.id !== level.id && links.has(f.id));
}
export function removeFloor(plan, fid) {
  return {
    ...plan,
    floors: plan.floors
      .filter((f) => f.id !== fid)
      .map((f) => ({
        ...f,
        objects: f.objects.map((o) => {
          if (o.toFloor !== fid) return o;
          const { toFloor, ...copy } = o;
          return copy;
        }),
      })),
  };
}
export const populatedBounds = (plan, level) => {
  const content = level.objects.filter((o) => !isGround(o));
  if (!content.length) return [0, 0, plan.width, plan.height];
  return content.reduce(
    (a, o) => {
      const [x1, y1, x2, y2] = bounds(o);
      return [Math.min(a[0], x1), Math.min(a[1], y1), Math.max(a[2], x2), Math.max(a[3], y2)];
    },
    [Infinity, Infinity, -Infinity, -Infinity],
  );
};
export function drawShape(kind, a, b, style) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  if (kind === 'wall')
    return shape(
      kind,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      Math.max(0.5, Math.hypot(dx, dy)),
      0.4,
      (Math.atan2(dy, dx) * 180) / Math.PI,
      { style },
    );
  return shape(
    kind,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    Math.max(1, Math.abs(dx)),
    Math.max(1, Math.abs(dy)),
    0,
    { style },
  );
}
export const kits = [
  ['suite', 'Guest room', 'bed'],
  ['dining', 'Banquet', 'long-table'],
  ['library', 'Study', 'writing-desk'],
  ['cook', 'Kitchen', 'stove'],
  ['vault', 'Store room', 'chest'],
  ['ritual', 'Ritual chamber', 'magic-circle'],
];
// Kits use the same editable objects and geometry as individually placed art.
export function kit(key, x, y) {
  const list = [
    shape('room', x, y, 8, 7, 0, {
      style: key === 'ritual' ? 'marble' : key === 'cook' || key === 'vault' ? 'stone' : 'oak',
    }),
  ];
  const add = (a, dx, dy, r = 0, s = 1) => list.push(prop(a, x + dx, y + dy, r, s));
  list.push(shape('door', x, y + 3.5, 1.7, 0.5));
  if (key === 'suite') {
    add('double-bed', -0.2, -1.7);
    add('nightstand', -2, -2.5);
    add('nightstand', 1.8, -2.5);
    add('wardrobe', 3, 0, 90);
    add('rug', 0, 1.1);
    add('chest', -3, 1, 90);
    add('plant', 3, 2.4);
  } else if (key === 'dining') {
    add('long-table', 0, 0);
    add('feast', 0, 0);
    add('rug', 0, 0, 0, 1.6);
    for (const d of [-1, 1]) {
      add('chair', d * 2.9, 0, d * 90);
      for (const xx of [-1.6, 0, 1.6]) add('chair', xx, d * 1.5, d === 1 ? 180 : 0);
    }
    add('candelabra', 2.9, -2.5);
  } else if (key === 'library') {
    for (const dx of [-2.4, 0.15, 2.7]) add('bookcase', dx, -2.8);
    add('round-rug', 0, 0, 0, 1.45);
    add('desk', 0, 0);
    add('book', -0.6, 0);
    add('candle', 0.8, 0.2);
    add('chair', 0, 1.4, 180);
    add('globe', -2.8, 1.8);
    add('armchair', 2.8, 1.7, 140);
  } else if (key === 'cook') {
    add('stove', -2.4, -2.3);
    add('pantry', 0.3, -2.8);
    add('sink', 2.6, -2.6);
    add('table', 0, 0.1);
    add('bread', -0.7, 0.1);
    add('fish', 0.5, 0.1);
    add('cauldron', 3, 0.5);
    add('sack', -3, 2.6);
  } else if (key === 'vault') {
    for (let i = -3; i <= 3; i++) add(i % 2 ? 'crate' : 'barrel', i, -2.8);
    add('treasure', 1, 1);
    add('chest', -1, 1);
    add('cask-rack', -3, 0, 90);
    add('wine-rack', 3, 0, 90);
    add('lantern', 2, 2);
  } else {
    add('magic-circle', 0, 0, 0, 1.2);
    add('altar', 0, -2.5);
    for (const s of [-1, 1]) {
      add('statue', s * 2.8, -2.4);
      add('brazier', s * 2.8, 2.4);
      add('crystals', s * 3, 0);
    }
  }
  return list;
}
// Materialize just the displayed storey for an existing scene. Each invocation
// allocates fresh tokens and NPC records, and never links to the source map.
export function buildingStamp(key, index, locationId, staff) {
  const [w, h] = mapSize(key);
  const { plan, entries } = makePlan(key, '', w, h, locationId, staff);
  const objects = plan.floors[index].objects.map(({ toFloor, ...o }) => o);
  const present = new Set(objects.filter((o) => o.kind === 'token').map((o) => o.entryId));
  return { name: plan.name, w, h, objects, entries: entries.filter((e) => present.has(e.id)) };
}
export function fitsStamp(plan, w, h, angle = 0) {
  return angle % 180 ? h <= plan.width && w <= plan.height : w <= plan.width && h <= plan.height;
}
export function positionStamp(stamp, plan, p, angle) {
  const { w, h } = stamp;
  if (!fitsStamp(plan, w, h, angle)) return [];
  const c = Math.round(Math.cos((angle * Math.PI) / 180)),
    s = Math.round(Math.sin((angle * Math.PI) / 180));
  const hx = (s ? h : w) / 2,
    hy = (s ? w : h) / 2;
  const cx = clamp(p.x, hx, plan.width - hx),
    cy = clamp(p.y, hy, plan.height - hy);
  return stamp.objects.map((o) => {
    const dx = o.x - w / 2,
      dy = o.y - h / 2;
    return {
      ...o,
      x: cx + dx * c - dy * s,
      y: cy + dx * s + dy * c,
      angle: o.kind === 'token' ? 0 : (o.angle + angle) % 360,
    };
  });
}
// The town and all of its interiors share the plan's coordinate system.
// Build a fresh instance, keeping the original NPC IDs and stair pairs together.
function address(plan, roof, key, staff, name = '') {
  const template = templates.find((m) => m[0] === key && (!m[4] || m[4] === 'Interiors'));
  if (!template) throw Error('Choose a furnished interior.');
  const [w, h] = mapSize(key);
  if (w > plan.width || h > plan.height) throw Error('Expand the town to fit this building.');
  const interior = makePlan(key, name, plan.width, plan.height, plan.locationId, staff);
  connectRoof(
    roof,
    plan.floors[0],
    interior.plan,
    key,
    (template[5] ? template[5] + ' · ' : '') + template[2],
  );
  return interior;
}
export function attachInterior(plan, roofId, key, name, staff) {
  const [street, ...other] = plan.floors;
  const original = street.objects.find((o) => o.id === roofId);
  if (!isRoof(original) || original.toFloor)
    throw Error('Choose a roof without an interior on the first floor.');
  const roof = { ...original };
  const { plan: building, entries } = address(plan, roof, key, staff, name);
  const next = { ...street, objects: street.objects.map((o) => (o === original ? roof : o)) };
  return { plan: { ...plan, floors: [next, ...other, ...building.floors] }, entries };
}
export function makePlan(key = 'blank', name = '', width = 80, height = 60, locationId = '', staff = true, overviewOnly = false) {
  const layout = mapsByKey.get(key);
  const [minW, minH] = mapSize(key);
  width = Math.max(width, minW);
  height = Math.max(height, minH);
  const plan = {
    id: id(),
    name: name || templates.find((t) => t[0] === key)?.[1] || 'Interior',
    width,
    height,
    locationId,
    floors: [],
  };
  const entries = [],
    ox = Math.floor((width - minW) / 2),
    oy = Math.floor((height - minH) / 2);
  let f;
  const level = (n) => {
    f = floor(n);
    plan.floors.push(f);
    return f;
  };
  const add = (o) => {
    f.objects.push(o);
    return o;
  };
  const put = (a, x, y, r, s) => add(prop(a, x + ox, y + oy, r, s));
  const room = (x, y, w, h, style = 'oak', kind = 'room') =>
    add(shape(kind, x + ox + w / 2, y + oy + h / 2, w, h, 0, { style }));
  const door = (x, y, r = 0, kind = 'door', w = 1.6) => add(shape(kind, x + ox, y + oy, w, 0.48, r));
  if (layout) {
    if (layout.category === 'Towns' || layout.category === 'Cities') plan.townStreet=true;
    const stairs = [];
    const poly = (style, points, angle = 0) => {
      const p = polygon(points);
      if (!p) throw Error('Empty terrain in ' + key);
      return add(shape('floor', p.x + ox, p.y + oy, p.w, p.h, angle, { style, outline: p.outline }));
    };
    const overview = layout.build({
      overviewOnly,
      put,
      room,
      level,
      poly,
      oval: (style, x, y, rx, ry, r) => poly(style, ellipse(x, y, rx, ry), r),
      trail: (style, w, points) => poly(style, ribbon(w, points)),
      surface: (x, y, w, h, style, angle = 0) => Object.assign(room(x, y, w, h, style, 'floor'), { angle }),
      wall: (x1, y1, x2, y2) =>
        add(drawShape('wall', { x: x1 + ox, y: y1 + oy }, { x: x2 + ox, y: y2 + oy }, 'stone')),
      door: (x, y, r, w) => door(x, y, r, 'door', w),
      window: (x, y, r, w = 1.5) => door(x, y, r, 'window', w),
      stair: (asset, x, y, r = 0, to = 1) => {
        const object = put(asset, x, y, r);
        stairs.push([object, to]);
        return object;
      },
      npc: (i, name, x, y, visible = false, role, summary) => {
        if (!staff) return null;
        const e = makeNPC(i, locationId);
        e.name = name || e.name;
        if (role) {
          e.tags = [role];
          e.role = role;
        }
        if (summary) e.summary = summary;
        e.visible = visible;
        entries.push(e);
        return add(token(e.id, x + ox, y + oy));
      },
    });
    // Authored terrain stacks (quays, riverbeds and roads) keep their local drawing order.
    for (const storey of plan.floors)
      for (const o of storey.objects) {
        if (o.kind === 'room' && Object.hasOwn(outdoorLabels, o.style)) o.layer = 'indoor';
        if (o.kind !== 'floor') continue;
        if (['Towns', 'Cities', 'Wilderness', 'Encounters'].includes(layout.category) && !o.layer) o.layer = 'terrain';
        else if (!o.layer && layout.category === 'Interiors' && o.style === 'water') o.layer = 'indoor';
      }
    for (const [object, to] of stairs) object.toFloor = plan.floors[to].id;
    // Finish terrain ordering before appending independently layered, linked interiors.
    if (layout.sites && !overviewOnly) {
      for (const [index, [key]] of layout.sites.entries()) {
        const building = address(plan, overview.roofs[index], key, staff);
        plan.floors.push(...building.plan.floors);
        entries.push(...building.entries);
      }
    }
    return { plan, entries };
  }
  const actor = (i, x, y) => {
    if (staff) {
      const e = makeNPC(i, locationId);
      entries.push(e);
      f.objects.push(token(e.id, x + ox, y + oy));
    }
  };
  const suite = (key, x, y) => f.objects.push(...kit(key, x + ox, y + oy));
  function feast(x, y) {
    put('round-rug', x, y, 0, 1.38);
    put('round-table', x, y);
    put('candle', x, y);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      put('chair', x + Math.sin(a) * 1.64, y - Math.cos(a) * 1.64, i * 90);
      put('plate', x + Math.sin(a) * 0.75, y - Math.cos(a) * 0.75, i * 90, 0.8);
    }
  }
  if (key === 'blank') {
    level('Ground floor');
    return { plan, entries };
  }
  if (key === 'inn') {
    level('Taproom');
    room(1, 1, 17, 15);
    room(18, 1, 9, 8, 'stone');
    room(18, 9, 9, 7, 'walnut');
    door(18, 5, 90);
    door(18, 13, 90);
    door(24, 9);
    door(9.5, 16, 0, 'door', 2.3);
    door(27, 4, 90);
    for (const x of [4, 14, 22]) {
      door(x, 1, 0, 'window', 2.5);
      door(x, 16, 0, 'window', 2.5);
    }
    door(1, 5, 90, 'window', 2);
    door(1, 12, 90, 'window', 2);
    door(27, 13, 90, 'window', 2);
    put('stairs', 2.5, 3);
    put('piano', 2.2, 8.5, 270);
    put('plant', 2, 6);
    put('plant', 2, 15);
    put('cask-rack', 6.3, 1.9);
    put('wine-rack', 9.4, 1.85);
    put('barrel', 11.8, 1.8);
    put('barrel', 13, 1.8);
    put('bar', 9.1, 4.7, 0, 1.55);
    put('bottles', 6.5, 4.6);
    put('tankard', 10.3, 4.7);
    put('candles', 12, 4.3);
    for (const x of [6.4, 7.8, 9.2, 10.6, 12]) put('stool', x, 6.1);
    put('fireplace', 15.55, 2, 0, 1.23);
    put('hide', 15.5, 4.3, 90);
    put('armchair', 15.5, 5.7, 160);
    feast(5.5, 9.7);
    feast(14.1, 10.1);
    put('runner', 9.55, 11.4, 0, 1.5);
    put('mat', 9.55, 15.2);
    put('bench', 4.5, 15.2);
    put('bench', 14.2, 15.2);
    put('candelabra', 16.9, 15);
    put('kitchen-counter', 20.5, 1.9);
    put('oven', 24, 2.35);
    put('stove', 26, 2.3);
    put('pantry', 19, 7.1, 270);
    put('sink', 26.1, 6.5, 90);
    put('table', 22.4, 5.4);
    put('bread', 21.7, 5.4);
    put('fruit', 23, 5.4);
    put('trapdoor', 22, 7.8);
    put('sack', 20.4, 8);
    put('cask-rack', 24, 8);
    put('pot', 21.3, 2);
    put('rug', 22.7, 12.7, 0, 1.48);
    put('bookcase', 20, 9.7);
    put('sofa', 20.4, 14.4, 180);
    put('tea-table', 22.8, 12.4);
    put('armchair', 25, 12.4, 90);
    put('lantern', 26.1, 10.1);
    put('palm', 26, 15);
    actor(0, 8.6, 3.2);
    actor(1, 12, 12.1);
    actor(6, 22.4, 3.85);
    actor(11, 3.6, 7.5);
    actor(13, 23.5, 14.2);
    level('Guest rooms');
    room(2, 7, 24, 4, 'walnut');
    for (const x of [6, 14, 22]) {
      suite('suite', x, 3.5);
      suite(x === 22 ? 'library' : 'suite', x, 14.5);
      f.objects.findLast((o) => o.kind === 'door').y = oy + 11;
    }
    put('stairs', 3.5, 9, 90);
    put('plant', 25, 9);
    actor(14, 14, 9);
    level('Cellar');
    suite('vault', 10, 8.5);
    suite('vault', 18, 8.5);
    door(14, 9, 90);
    put('ladder', 7, 8);
    put('web', 20.6, 10.5);
  } else if (key === 'manor') {
    level('Ground floor');
    room(2, 2, 24, 14, 'walnut');
    suite('library', 6, 5.5);
    suite('dining', 14, 5.5);
    suite('cook', 22, 5.5);
    put('stairs', 24, 13);
    put('fountain', 14, 12);
    put('sofa', 6, 12);
    put('tea-table', 6, 13.8);
    put('round-rug', 6, 13);
    put('piano', 3.4, 14, 270);
    put('palm', 19, 14);
    door(14, 16);
    actor(3, 6, 6);
    actor(2, 18, 12);
    actor(10, 21, 6);
    level('Private suite');
    suite('suite', 10, 7);
    suite('library', 18, 7);
    door(14, 7, 90);
    put('stairs', 20, 8);
  } else if (key === 'arcane') {
    level('Reading hall');
    room(2, 2, 24, 14, 'night');
    suite('ritual', 22, 5.5);
    door(18, 6, 90);
    for (let x = 4; x < 17; x += 3) {
      put('bookcase', x, 2.8);
      put('bookcase', x, 6);
      put('bookcase', x, 9);
    }
    for (let x = 5; x < 17; x += 5) {
      put('desk', x, 12);
      put('chair', x, 13.5, 180);
      put('candle', x + 1, 12);
      put('book', x - 0.5, 12);
    }
    put('alchemy', 22, 12);
    put('cauldron', 24, 14);
    put('potions', 19, 14);
    put('spiral-stairs', 4, 14);
    door(13, 16);
    actor(8, 19.5, 10);
    actor(4, 21.5, 13.6);
    actor(7, 8, 7.5);
  } else if (key === 'keep') {
    level('Court');
    room(1, 1, 26, 16, 'marble');
    put('runner', 14, 9, 0, 2.5);
    put('throne', 14, 2.5, 0, 1.6);
    for (const x of [9, 19]) for (const y of [3, 7, 11, 15]) put('column', x, y);
    for (const x of [5, 23]) {
      put('statue', x, 2.5);
      put('brazier', x, 4.5);
      put('long-table', x, 10, 90, 1.4);
      for (const side of [-1, 1]) for (const y of [7, 10, 13]) put('bench', x + side * 2, y, 90);
    }
    put('treasure', 3, 15);
    put('strongbox', 5, 15);
    door(14, 17, 0, 'door', 3);
    actor(15, 14, 4.2);
    actor(2, 10, 10);
    actor(9, 18, 10);
  } else if (key === 'market') {
    level('Market hall');
    room(1, 1, 26, 16, 'sand');
    room(9, 5, 10, 8, 'tile', 'floor');
    put('fountain', 14, 9, 0, 1.5);
    for (const [i, a] of ['market-stall', 'fish-stall', 'produce', 'cloth', 'spices'].entries()) {
      put(a, 4 + i * 5, 3);
      put('market-stall', 4 + i * 5, 15, 180);
    }
    for (const x of [4, 24]) {
      put('cart', x, 9, 90);
      put('tree', x, 6);
      put('barrel', x, 12);
      put('crate', x + 1.3, 12);
    }
    door(1, 9, 90, 'door', 3);
    door(27, 9, 90, 'door', 3);
    actor(5, 9, 5.5);
    actor(13, 19, 12);
    actor(6, 5, 12);
    actor(11, 16, 6);
  } else {
    level('Burial vault');
    room(2, 7, 24, 4, 'stone');
    for (const x of [6, 22]) {
      room(x - 4, 0, 8, 7, 'moss');
      room(x - 4, 11, 8, 7, 'night');
      door(x, 7);
      door(x, 11);
      put('sarcophagus', x, 3);
      put('brazier', x + 2.7, 2);
      put('bones', x - 2.7, 4);
      put('web', x - 3, 1);
      put('coffin', x, 14.5);
      put('rubble', x + 2.7, 16);
    }
    put('magic-circle', 14, 9);
    put('grate', 9, 9);
    put('prison-bars', 19, 9, 90);
    put('trapdoor', 3, 9);
    put('mushrooms', 24, 12.2);
    actor(12, 14, 9);
  }
  if (plan.floors.length > 1) {
    for (const [i, f] of plan.floors.entries()) {
      for (const o of f.objects) {
        if (!canLink(o) || o.kind === 'door') continue;
        o.toFloor = plan.floors[i ? 0 : o.asset === 'trapdoor' ? 2 : 1]?.id;
      }
    }
  }
  return { plan, entries };
}
