// Shared by the browser editor, movement planner and server projection.
// Keep this independent of the DM-only map catalogue.
import { props } from './props.mjs';
import { inContour } from './terrain.mjs';
import { isGround, onStroke, groundSize, surfaceLayer } from './outdoors.mjs';

const artLayers = new Map(props.map(p => [p.id, p.layerId ?? p.layer]));
const defaults = [
  ['ground','Ground'], ['terrain','Terrain'], ['path','Paths'], ['floors','Rooms & floors'],
  ['rug','Rugs'], ['prop','Furniture'], ['walls','Walls'], ['openings','Doors & windows'],
  ['detail','Decor'], ['roofs','Roofs'], ['text','Labels'], ['token','Tokens'],
].map(([id,name]) => ({id,name,locked:false,hidden:false,opacity:100}));
export const layersOf = level => level?.layers || defaults;
export const isBroken = o => o?.durability?.hp === 0 || o?.destroyed === true;
export const isRoofPiece = o => o?.structure === 'roof' || (o?.kind === 'prop' && o.asset?.startsWith('roof-'));
export function layerKey(o) {
  if (o.layerId) return o.layerId;
  if (isRoofPiece(o)) return 'roofs';
  if(o.onSurface)return 'detail';
  if (o.kind === 'floor' || o.kind === 'room') return ['ground','terrain','path','floors'][surfaceLayer(o)+3];
  if (o.kind === 'wall') return 'walls';
  if (o.kind === 'door' || o.kind === 'window') return 'openings';
  if (o.kind === 'prop') return artLayers.get(o.asset) || 'prop';
  return o.kind;
}
export const layerOfObject = (level,o) => layersOf(level).find(l => l.id === layerKey(o));
export const layerLocked = (level,o) => !!layerOfObject(level,o)?.locked;
export const layerHidden = (level,o) => !!level?.layers && !!layerOfObject(level,o)?.hidden;
export const activeObjects = level => level.layers?.some(l => l.hidden) ?
  level.objects.filter(o => !layerHidden(level,o)) : level.objects;
export function layerRanks(level) {
  const ranks = new Map(layersOf(level).map((layer,i) => [layer.id,i]));
  return o => Number.isInteger(o.renderRank) && o.renderRank>=0 && o.renderRank<64 ?
    o.renderRank : ranks.get(layerKey(o)) ?? 5;
}

export function onPiece(o,p) {
  const a = (o.angle || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const x = (p.x-o.x)*c+(p.y-o.y)*s, y = (p.y-o.y)*c-(p.x-o.x)*s;
  return Math.abs(x) <= o.w/2 && Math.abs(y) <= o.h/2 &&
    (!o.outline || inContour(o.outline,x/o.w+.5,y/o.h+.5)) && (!o.route || onStroke(o,x,y,0));
}
function walkSurface(objects,point) {
  let best;
  for (const o of objects) {
    if (o.hidden || isBroken(o) || !o.structure || !onPiece(o,point)) continue;
    if (o.structure === 'stairs') return o;
    if (o.structure === 'roof' && (!o.walkable || (point.elevation ?? 0) < (o.elevation ?? 10))) continue;
    if (!best || (o.elevation || 0) >= (best.elevation || 0)) best = o;
  }
  return best;
}
export const elevationAt = (objects,p) => p.elevation ?? walkSurface(objects,p)?.elevation ?? 0;
export function walkableStep(objects,from,to) {
  const end = to.elevation == null && from.elevation != null ? {...to, elevation:from.elevation} : to;
  const a = walkSurface(objects,from), b = walkSurface(objects,end);
  if (a?.structure === 'stairs' || b?.structure === 'stairs') return true;
  if (a?.structure === 'bridge' || b?.structure === 'bridge') return true;
  return Math.abs((a?.elevation ?? 0) - (b?.elevation ?? 0)) <= 5;
}
export function underRoof(o,token) {
  return isRoofPiece(o) && o.autoHide !== false && !isBroken(o) && onPiece(o,token) &&
    (!o.walkable || (token.elevation ?? 0) < (o.elevation ?? 10));
}

export function unlinkDestinations(c) {
  let changed = false;
  for (const plan of c.interiors ?? []) for (const floor of plan.floors) for (const o of floor.objects) {
    if (!o.destination) continue;
    const {bid,fid,anchorId} = o.destination;
    const target = c.interiors.find(p => p.id === bid)?.floors.find(f => f.id === fid);
    if (!target || (anchorId && !target.objects.some(t => t.id === anchorId))) {
      delete o.destination;
      changed = true;
    }
  }
  return changed;
}
export function landing(c,o) {
  const d = o?.destination;
  if (!d) return null;
  const plan = c.interiors?.find(p => p.id === d.bid);
  const level = plan?.floors.find(f => f.id === d.fid);
  const anchor = d.anchorId ? level?.objects.find(t => t.id === d.anchorId) : d;
  return plan && level && anchor ? {plan,level,anchor} : null;
}

function movedRuns(runs,dx,dy,width,height) {
  return runs?.map(([y,a,b,...rest]) => [y+dy, Math.max(0,a+dx), Math.min(width,b+dx), ...rest])
    .filter(([y,a,b]) => y >= 0 && y < height && b > a);
}
// Coordinates in the destination map also occur in entrances on OTHER maps.
// Mutates a draft campaign so the complete coordinate change is one commit.
export function resizeMap(c,bid,width,height,west=false,north=false) {
  const plan = c.interiors?.find(p => p.id === bid);
  if (!plan || ![width,height].every(x => Number.isInteger(x) && x >= 10 && x <= 512))
    throw Error('Use whole dimensions from 10 to 512 squares.');
  const dx = west ? width-plan.width : 0, dy = north ? height-plan.height : 0;
  const bounded = (x,y) => x >= 0 && x <= width && y >= 0 && y <= height;
  const shift = (p) => {
    if (!bounded(p.x + dx,p.y + dy)) throw Error('Move objects outside the new boundary first.');
    p.x += dx;
    p.y += dy;
  };
  for (const f of plan.floors) {
    for (const o of f.objects) {
      if (isGround(o)) Object.assign(o, groundSize({width,height}));
      else shift(o);
      if (o.request) {
        const r = o.request;
        r.fromX += dx;
        r.fromY += dy;
        if (r.action === 'move') {
          if (bounded(r.x+dx,r.y+dy)) shift(r);
          else delete o.request;
        }
      }
    }
    for (const area of [f.template,...(f.areas || [])].filter(Boolean)) {
      shift(area);
      if (!bounded(area.endX+dx,area.endY+dy)) throw Error('Move shared areas inside the new boundary first.');
      area.endX += dx;
      area.endY += dy;
    }
    const rules = f.exploration;
    if (rules) {
      for (const key of ['reveal','cover']) if (rules[key])
        rules[key] = movedRuns(rules[key],dx,dy,width,height);
      for (const page of rules.memory || []) page.tiles = movedRuns(page.tiles,dx,dy,width,height);
    }
  }
  for (const map of c.interiors) for (const f of map.floors) for (const o of f.objects)
    if (o.destination?.bid === bid && !o.destination.anchorId) shift(o.destination);
  Object.assign(plan,{width,height});
  return {dx,dy};
}
