// A shared, dependency-free read boundary for browser imports and SQLite writes.
import {faceIndex} from '../faces.mjs';
import { sceneMood } from '../ambience-state.mjs';
import { knownIdentity } from '../table-share.mjs';
import { floorRules, floorSight, rememberedTiles, sightRoster, usesNightSight, visibleArchitecture } from './explore.mjs';
import { isBroken, isRoofPiece, layerLocked, layerOfObject, layerRanks, layersOf, underRoof } from './construction.mjs';
import { artworkSight, projectMapArt } from './map-visibility.mjs';
import { validInteraction,validObjectRequest,publicInteraction } from './object-actions.mjs';
import { motionEffects } from './decor-motion-art.mjs';
import { propMetadata } from './props.mjs';
import { pathEdges } from './materials.mjs';
import { validFinish } from './decor-finish.mjs';
import { validLight, publicLight, canExtinguish } from './light-sources.mjs';
const key = (v) => typeof v === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(v);
const sized = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
const text = (s, n) => typeof s === 'string' && s.length <= n;
const validTitle = (s) => text(s, 300) && s.trim();
const validRadius = (v) => Number.isInteger(v) && sized(v, 1, 36);
function validRuns(runs) {
  if (runs === undefined) return true;
  if (!Array.isArray(runs) || runs.length > 512 * 256) return false;
  let prev = -1;
  for (const run of runs) {
    if (!Array.isArray(run) || run.length !== 3 || !run.every(Number.isInteger)) return false;
    const [y, a, b] = run;
    if (!sized(y, 0, 511) || !sized(a, 0, 511) || !sized(b, a + 1, 512) || y * 513 + a <= prev)
      return false;
    prev = y * 513 + b;
  }
  return true;
}
function validRequest(req) {
  return req && sized(req.fromX, 0, 512) && sized(req.fromY, 0, 512) &&
    (req.action === 'move' ? sized(req.x, 0, 512) && sized(req.y, 0, 512) :
      req.action === 'interact'? validObjectRequest(req) :
      req.action === 'extinguish' ? key(req.lightId) :
      req.action === 'door' && key(req.doorId) && ['open', 'closed'].includes(req.state));
}
function validMemory(pages) {
  if (pages === undefined) return true;
  if (!Array.isArray(pages) || new Set(pages.map(page => page?.viewer)).size !== pages.length) return false;
  return pages.every(page => {
    if (!page || !(page.viewer === null || key(page.viewer)) ||
        !Array.isArray(page.tiles) || page.tiles.length > 512*512) return false;
    let end = -1;
    for (const tile of page.tiles) {
      if (!Array.isArray(tile) || tile.length !== 4 || !tile.every(Number.isInteger)) return false;
      const [y,a,b,value] = tile;
      if (!sized(y,0,511) || !sized(a,0,511) || !sized(b,a+1,512) ||
          !sized(value,1,126) || !sized(value & 7,1,6) || y*512+a < end) return false;
      end = y*512+b;
    }
    return true;
  });
}
export function checkInteriors(c) {
  function require(ok, what) {
    if (!ok) throw Error('Invalid interior ' + what + '.');
  }
  function rows(list, title) {
    require(Array.isArray(list), title);
    const ids = new Set();
    for (const e of list) {
      require(e && key(e.id) && !ids.has(e.id), title + ' ID');
      ids.add(e.id);
    }
  }
  const people = new Map(c.entries.map((e) => [e.id, e.type]));
  const artIds = new Set(), mapIds = new Set();
  if (c.builderAssets !== undefined) {
    rows(c.builderAssets,'artwork');
    for (const art of c.builderAssets) {
      require(validTitle(art.name) && ['furniture','decor','terrain','token','battlemap','reveal'].includes(art.kind) &&
        sized(art.w,.05,512) && sized(art.h,.05,512) && text(art.image,17_000_000) &&
        (/^\/api\/assets\/[0-9a-f]{64}\.(?:png|webp)$/.test(art.image) ||
        /^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(art.image)), 'artwork');
      artIds.add(art.id);
      if (art.kind==='battlemap') {
        require([art.w,art.h].every(n=>Number.isInteger(n) && n>=10) &&
          (/^\/api\/assets\/[0-9a-f]{64}\.png$/.test(art.image) || art.image.startsWith('data:image/png;base64,')),
          'battle map artwork');
        mapIds.add(art.id);
      }
    }
  }
  if (c.prefabs !== undefined) {
    rows(c.prefabs,'prefab');
    for (const stamp of c.prefabs) {
      require(validTitle(stamp.name) && sized(stamp.w,.05,512) && sized(stamp.h,.05,512) &&
        Array.isArray(stamp.objects) && stamp.objects.length && stamp.objects.every(o => o && o.kind !== 'token' &&
          !o.toFloor && !o.destination && !o.layerId && sized(o.x,0,stamp.w) && sized(o.y,0,stamp.h)), 'prefab');
      checkInteriors({ entries:[], builderAssets:c.builderAssets, interiors:[{id:'stamp',name:'Stamp',
        width:512, height:512, floors:[{id:'layout',name:'Layout',objects:stamp.objects}]}] });
    }
  }
  if (c.interiors == null) return;
  rows(c.interiors, 'building');
  const squares = new Set();
  for (const plan of c.interiors) {
    require(validTitle(plan.name), 'name');
    if (plan.townStreet !== undefined) require(typeof plan.townStreet === 'boolean','town streets');
    if (plan.district !== undefined) {
      const d=plan.district;
      require(d && key(d.townId) && key(d.kind) &&
        [d.x,d.y].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000),'district coordinates');
      const slot=d.townId+'/'+d.x+'/'+d.y;
      require(!squares.has(slot),'district overlap');
      squares.add(slot);
    }
    require(!plan.locationId || people.get(plan.locationId) === 'location', 'location');
    for (const size of [plan.width, plan.height])
      require(Number.isInteger(size) && sized(size, 10, 512), 'size');
    rows(plan.floors, 'floor');
    require(plan.floors.length, 'floor count');
    for (const f of plan.floors) {
      require(validTitle(f.name), 'floor name');
      if (f.layers !== undefined) {
        rows(f.layers,'layer');
        require(f.layers.length <= 64 && layersOf().every(l => f.layers.some(row => row.id === l.id)) &&
          f.layers.every(l => validTitle(l.name) && typeof l.locked === 'boolean' &&
            typeof l.hidden === 'boolean' && sized(l.opacity,1,100)), 'layers');
      }
      if (f.exploration !== undefined) {
        const rules = f.exploration;
        require(rules && ['open', 'manual', 'party', 'individual'].includes(rules.mode) &&
          ['dm', 'ask', 'free'].includes(rules.movement) && validRadius(rules.radius) &&
          (rules.nightSight === undefined || typeof rules.nightSight === 'boolean') &&
          (rules.remember === undefined || typeof rules.remember === 'boolean') && validMemory(rules.memory) &&
          validRuns(rules.reveal) && validRuns(rules.cover), 'exploration settings');
      }
      if(f.motion!==undefined)require(typeof f.motion==='boolean','floor animation');
      if(f.dark!==undefined)require(typeof f.dark==='boolean','floor daylight');
      rows(f.objects, 'object');
      for (const o of f.objects) {
        require(['token', 'room', 'prop', 'wall', 'floor', 'door', 'window', 'text'].includes(
          o.kind,
        ), 'object type');
        require(sized(o.x, 0, plan.width) &&
          sized(o.y, 0, plan.height) &&
          sized(o.w, 0.05, 800) &&
          sized(o.h, 0.05, 800) &&
          sized(o.angle, -36000, 36000), 'geometry');
        if (o.toFloor != null)
          require(o.toFloor !== f.id && plan.floors.some((level) => level.id === o.toFloor), 'floor link');
        if (o.kind === 'token')
          require(['npc', 'character'].includes(people.get(o.entryId)), 'character reference');
        if (o.doorState !== undefined)
          require(o.kind === 'door' && ['closed', 'open', 'locked', 'broken'].includes(o.doorState), 'door state');
        if (o.visionRadius !== undefined) require(o.kind === 'token' && validRadius(o.visionRadius), 'sight range');
        for (const k of ['darkvision', 'lightRadius']) if (o[k] !== undefined)
          require(o.kind === 'token' && people.get(o.entryId) === 'character' && validRadius(o[k]), 'night sight range');
        if (o.request !== undefined) require(o.kind === 'token' && validRequest(o.request), 'movement request');
        if (o.interaction!==undefined)require(o.kind==='prop' && validInteraction(o.interaction),'object interaction');
        if (o.seated!==undefined)require(o.kind==='token' && key(o.seated),'seated token');
        if (o.roomTemplate!==undefined)require(['room','floor'].includes(o.kind)&&key(o.roomTemplate),'room template');
        if (o.furnishedBy!==undefined)require(key(o.furnishedBy),'furnished room');
        if (o.groupId!==undefined)require(o.kind!=='token'&&key(o.groupId),'object group');
        if (o.onSurface!==undefined)require(o.kind==='prop'&&typeof o.onSurface==='boolean','furniture surface');
        if (o.kind === 'prop') require(key(o.asset), 'prop');
        if (['wall','door','window'].includes(o.kind) && o.asset!==undefined)
          require(key(o.asset) && propMetadata.get(o.asset)?.buildKind===o.kind,'architecture artwork');
        if(o.motion!==undefined)require(o.kind==='prop' && typeof o.motion==='string' && (o.motion==='off'||Object.hasOwn(motionEffects,o.motion)),'decoration animation');
        if (o.light!==undefined) require(o.kind==='prop' && validLight(o.light),'light settings');
        if(o.wear!==undefined||o.finish!==undefined||o.fabric!==undefined)require(validFinish(o),'decoration finish');
        if (o.artId !== undefined) require(artIds.has(o.artId) &&
          ['prop','token','floor'].includes(o.kind), 'artwork reference');
        if (mapIds.has(o.artId)) require(o.kind==='floor' && o.layer==='ground' &&
          !o.angle && !o.flip && !o.outline && !o.route && o.x===plan.width/2 && o.y===plan.height/2 &&
          o.w===plan.width && o.h===plan.height, 'battle map background');
        if (o.layerId !== undefined) require(layersOf(f).some(l => l.id === o.layerId),'layer reference');
        if (o.destination !== undefined) {
          const d = o.destination;
          require(d && key(d.bid) && key(d.fid) && !(d.bid === plan.id && d.fid === f.id) &&
            !o.toFloor && (d.anchorId !== undefined ? key(d.anchorId) : sized(d.x,0,512) && sized(d.y,0,512)), 'destination');
        }
        if (o.arch !== undefined) require(o.kind === 'door' && typeof o.arch === 'boolean','arch');
        if (o.elevation !== undefined) require(sized(o.elevation,-500,500),'elevation');
        if (o.structure !== undefined)
          require(['bridge','balcony','cliff','roof','stairs','platform'].includes(o.structure),'structure');
        if (o.cover !== undefined) require(['none','half','three-quarters','total'].includes(o.cover),'cover');
        if (o.blend !== undefined) require(o.kind === 'floor' && sized(o.blend,0,1),'terrain blending');
        if (o.durability !== undefined) require(o.durability && Number.isInteger(o.durability.hp) &&
          Number.isInteger(o.durability.max) && sized(o.durability.max,1,99999) &&
          sized(o.durability.hp,0,o.durability.max), 'durability');
        for (const field of ['blocksMove','blocksSight','walkable','autoHide'])
          if (o[field] !== undefined) require(typeof o[field] === 'boolean',field);
        if (o.unlit !== undefined)
          require(o.kind === 'prop' && typeof o.unlit === 'boolean', 'light switch');
        if (o.layer != null)
          require((o.kind === 'floor' && ['ground', 'terrain', 'path', 'indoor'].includes(o.layer)) ||
            (o.kind === 'room' && o.layer === 'indoor'), 'surface layer');
        if (o.pathEdge!==undefined)require(o.layer==='path'&&typeof o.pathEdge==='string'&&Object.hasOwn(pathEdges,o.pathEdge),'path edges');
        if (o.route != null || o.pathWidth != null || o.layer === 'path')
          require(o.kind === 'floor' &&
            ['terrain', 'path'].includes(o.layer) &&
            !o.outline &&
            sized(o.pathWidth, 0.5, 32) &&
            Array.isArray(o.route) &&
            sized(o.route.length, 1, 1024) &&
            o.route.every(
              (p) => Array.isArray(p) && p.length === 2 && p.every((v) => sized(v, 0, 1)),
            ), 'painted stroke');
        if (o.outline != null)
          require(o.kind === 'floor' &&
            Array.isArray(o.outline) &&
            sized(o.outline.length, 3, 1024) &&
            o.outline.every(
              (p) => Array.isArray(p) && p.length === 2 && p.every((v) => sized(v, 0, 1)),
            ), 'floor contour');
        if (o.style != null)
          require(typeof o.style === 'string' &&
            /^[a-z]{1,32}$/.test(o.style) &&
            !Object.hasOwn(Object.prototype, o.style), 'material');
        for (const k of ['name', 'note'])
          if (o[k] != null) require(text(o[k], k === 'name' ? 300 : 50000), k);
        for (const k of ['locked', 'hidden', 'flip']) if (o[k] != null) require(typeof o[k] === 'boolean', k);
      }
    }
  }
}
export function unlinkObjectRefs(c, key) {
  for (const plan of c.interiors || []) {
    if (plan.locationId === key) plan.locationId = '';
    for (const f of plan.floors) {
      f.objects = f.objects.filter((o) => o.entryId !== key);
      if (f.exploration?.memory) f.exploration.memory = f.exploration.memory.filter(page => page.viewer !== key);
    }
  }
}
// Never broadcast a raw record, private GM annotation or another storey.
export function projectInterior(c, bid, fid, member) {
  const plan = c.interiors?.find((p) => p.id === bid),
    level = plan?.floors.find((f) => f.id === fid);
  if (!level) return null;
  const roster = sightRoster(c);
  const sight = floorSight(plan, level, roster, member?.characterId, c.night===true);
  const clip = sight.runs && visibleArchitecture(sight, level.objects);
  const rules = floorRules(level);
  const inside = level.objects.filter(o => o.kind === 'token' && roster.get(o.entryId)?.type === 'character' &&
    !sight.hidden(o) && sight.sees(o) && (rules.mode !== 'individual' || o.entryId === member?.characterId));
  const publicFinish = o=>{
    const d={};
    if(o.kind==='prop'||o.asset&&propMetadata.get(o.asset)?.buildKind===o.kind){
      d.asset=o.asset;
      if(validFinish(o))for(const k of ['finish','wear','fabric'])if(o[k])d[k]=o[k];
    }
    if(o.blocksSight===false && ['room','wall'].includes(o.kind))d.blocksSight=false;
    if(o.blocksSight===true && o.kind==='prop')d.blocksSight=true;
    return d;
  };
  const visibleArt = new Set(), rank = layerRanks(level);
  const artwork=new Map((c.builderAssets||[]).map(a=>[a.id,a]));
  const maps=new Set([...artwork.values()].filter(a=>a.kind==='battlemap').map(a=>a.image));
  let allowed;
  const layerStyle = (o) => level.layers || o.layerId ? {
    renderRank:rank(o), alpha:(layerOfObject(level,o)?.opacity ?? 100)/100
  } : {};
  const entries = [],
    shown = new Set(),
    objects = [];
  for (const o of level.objects) {
    if (sight.hidden(o)) continue;
    if (isRoofPiece(o) && inside.some(token => underRoof(o,token))) continue;
    const art=o.artId && artwork.get(o.artId);
    if (art) {
      if (art.kind!=='battlemap' && maps.has(art.image)) continue;
      if (o.kind!=='token') allowed??=artworkSight(plan,level,sight);
      if (art.kind==='battlemap') {
        if (o.kind!=='floor' || o.layer!=='ground' || o.angle || o.flip || o.outline || o.route ||
          o.x!==plan.width/2 || o.y!==plan.height/2 || o.w!==plan.width || o.h!==plan.height ||
          allowed.runs?.length===0) continue;
        objects.push({id:o.id,kind:'floor',layer:'ground',artId:art.id,angle:0,
          x:o.x,y:o.y,w:o.w,h:o.h,...layerStyle(o)});
        visibleArt.add(art.id);
        continue;
      }
      if (o.kind!=='token' && !allowed.contains(o)) continue;
    }
    if (clip && ['room','floor','wall'].includes(o.kind)) {
      const first = objects.length;
      if (!clip(o,objects)) {
        for (let i=first;i<objects.length;i++) Object.assign(objects[i],layerStyle(o),
          objects[i].kind==='wall'?publicFinish(o):{}, isBroken(o) ? {destroyed:true} : {});
        continue;
      }
    } else if (clip && !sight.exposed(o)) continue;
    if (o.kind === 'token') {
      const e = knownIdentity(roster.get(o.entryId), member?.characterId);
      if (!e) continue;
      if (!shown.has(e.id)) {
        entries.push({
          id: e.id,
          type: e.type,
          name: e.name,
          summary: e.summary,
          face: faceIndex(e)??undefined,
          visible: true,
        });
        shown.add(e.id);
      }
    }
    const copy = layerStyle(o);
    for (const k of ['id', 'kind', 'x', 'y', 'w', 'h', 'angle', 'flip', 'style','structure','arch','blend','elevation'])
      if (o[k] != null) copy[k] = o[k];
    if (isBroken(o)) copy.destroyed = true;
    if (o.artId && (o.kind !== 'token' || knownIdentity(roster.get(o.entryId),member?.characterId) === roster.get(o.entryId))) {
      copy.artId = o.artId;
      visibleArt.add(o.artId);
    }
    if (o.kind === 'room' && o.layer === 'indoor') copy.layer = 'indoor';
    if (o.kind === 'floor') {
      if (o.layer) copy.layer = o.layer;
      else if (o.name === 'Map background' && o.locked && !o.angle && !o.outline) copy.layer = 'ground';
      if (o.route) {
        copy.route = o.route.map(([x, y]) => [x, y]);
        copy.pathWidth = o.pathWidth;
        if(o.pathEdge)copy.pathEdge=o.pathEdge;
      }
    }
    if (o.kind === 'floor' && o.outline) copy.outline = o.outline.map(([x, y]) => [x, y]);
    if (o.kind === 'token') {
      copy.entryId = o.entryId;
      if(o.seated)copy.sitting=true;
      if (usesNightSight(level) && o.lightRadius) copy.carryingLight = true;
    }
    if (o.kind === 'door' && o.doorState) copy.doorState = o.doorState;
    if(o.kind!=='token')Object.assign(copy,publicFinish(o));
    if (o.kind === 'prop') {
      if(o.interaction){
        const use=publicInteraction(level,o,member);if(use)copy.interaction=use;
      }
      if(o.onSurface)copy.onSurface=true;
      if(o.motion)copy.motion=o.motion;
      if(o.light) {
        copy.light=publicLight(o);
        if(rules.movement!=='dm' && member?.characterId && !layerLocked(level,o) && canExtinguish(o,c.night===true))
          copy.canExtinguish=true;
      }
      if (o.unlit === true) copy.unlit = true;
    }
    if (o.kind === 'text' && typeof o.name === 'string') copy.name = o.name;
    objects.push(copy);
  }
  const floor = { id: level.id, name: level.name, objects };
  if(level.dark)floor.dark=true;
  if(level.motion===false)floor.motion=false;
  if (sight.runs) floor.sight = sight.runs;
  const memory = rememberedTiles(plan,level,sight,roster.get(member?.characterId)?.type === 'character' ? member.characterId : undefined);
  if (memory.length) floor.memory = memory;
  if (level.template && sight.sees(level.template)) {
    const { type, x, y, endX, endY, size } = level.template;
    floor.template = { type, x, y, endX, endY, size };
  }
  if (level.areas?.length) floor.areas = level.areas.filter(a => a.shared && sight.sees(a))
    .map(({ type, x, y, endX, endY, size }) => ({ type, x, y, endX, endY, size }));
  if (rules.movement !== 'dm' && roster.get(member?.characterId)?.type === 'character') {
    const own = level.objects.find((o) => o.kind === 'token' && o.entryId === member.characterId);
    if (own && !own.locked && !layerLocked(level,own) && !sight.hidden(own) && sight.sees(own))
      floor.control = { tokenId: own.id, movement: rules.movement, pending: !!own.request };
  }
  if(!floor.control)for(const piece of objects)if(piece.interaction)delete piece.interaction;
  const clean = {
    id: plan.id,
    name: plan.name,
    width: plan.width,
    height: plan.height,
    floors: [floor],
  };
  return {
    id: 'table',
    name: plan.name,
    map: '',
    night: c.night === true,
    mood: sceneMood(c),
    region: level.name,
    entries,
    links: [],
    interiors: [clean],
    ...(visibleArt.size ? {builderAssets:(c.builderAssets || []).filter(a => visibleArt.has(a.id))
      .map(a=>a.kind==='battlemap' ? projectMapArt(a,plan,level,allowed.runs,member?.id) : {id:a.id,image:a.image})} : {}),
    display: 'interior',
  };
}
