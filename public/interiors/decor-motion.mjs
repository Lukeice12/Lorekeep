import { motionEffects } from './decor-motion-art.mjs';
import { painters } from './decor-motion-paint.mjs';
import { propMetadata } from './props.mjs';
import { isLightSource } from './light-sources.mjs';
import { attachLightPulses, visibleEmitter } from './lighting.mjs';
import { isBroken, layerHidden, layerOfObject } from './construction.mjs';
import { nearbyIndex } from './light-geometry.mjs';

export { motionEffects };
export const validMotion = value => typeof value === 'string' &&
  (value === 'off' || Object.hasOwn(motionEffects, value));
export const isMotionAnchor = o => o?.kind === 'prop' && propMetadata.get(o.asset)?.fxAnchor === true;
const automatic = new Map([
  ['campfire','embers'], ['bonfire','embers'], ['brazier','embers'], ['forge','embers'],
  ['hearth','flame'], ['fireplace','flame'], ['portal','portal'], ['fountain','ripple'],
  ['firefly-jar','fireflies'], ['magic-crystal','crystal'], ['magic-circle','runes'],
]);

export function effectFor(o, night = false) {
  if (o.kind !== 'prop' || o.hidden || isBroken(o) || o.motion === 'off') return;
  if (isLightSource(o) && (o.unlit || o.light?.brightness === 0 || (o.light?.nightOnly && !night))) return;
  const meta = propMetadata.get(o.asset);
  const effect = o.motion || meta?.effect || automatic.get(meta?.light || o.asset);
  if (validMotion(effect) && effect !== 'off') return effect;
}

function phaseOffset(o) {
  let bits = 2166136261;
  for (const c of o.id || o.asset) bits = Math.imul(bits ^ c.charCodeAt(0),16777619);
  return (bits >>> 0) / 4294967296;
}

function effectsOnFloor(sorted, plan, level, night, sight) {
  const effects = [], tokens = [];
  const visible = visibleEmitter(plan,level,sight);
  for (const o of sorted) {
    if (o.hidden || layerHidden(level,o)) continue;
    if (o.kind === 'token' && visible(o)) tokens.push(o);
    const effect = effectFor(o,night);
    if (!effect || !visible(o)) continue;
    const anchor = isMotionAnchor(o);
    const opacity = o.alpha ?? (level.layers ? (layerOfObject(level,o)?.opacity || 100)/100 : 1);
    effects.push({o,effect,anchor,opacity,priority: anchor ? 2 : o.motion ? 1 : 0,seed:phaseOffset(o)});
  }
  const limits = ({x,y,w,h}) => {
    const radius = Math.hypot(w,h)/2;
    return [x-radius,y-radius,x+radius,y+radius];
  };
  return {effects:nearbyIndex(effects, ({o}) => limits(o)), tokens:nearbyIndex(tokens,limits)};
}

// Build only when the camera or storey changes. The layer is clipped to the
// authoritative sight runs, even when a guest has local DM preview flags set.
function viewport(scene, view, index, weather) {
  const {w,h,level,plan} = scene, {cx,cy,px} = view.cam;
  const x = cx-w/(2*px), y = cy-h/(2*px);
  const box = [Math.max(0,x),Math.max(0,y),Math.min(x+w/px,plan.width),Math.min(y+h/px,plan.height)];
  const dark = view.night || level.dark;
  const sight = level.sight || (view.showFog !== false && view.sight);
  let clip;
  if (sight) {
    clip = new Path2D();
    let any = false;
    for (const [row,start,end] of sight) {
      if (row+1 < box[1] || row > box[3] || start > box[2] || end < box[0]) continue;
      clip.rect(start,row,end-start,1); any = true;
    }
    if (!any) return null;
  }
  if (box[0]>=box[2] || box[1]>=box[3]) return null;
  const list = index.effects(...box).filter(({o,effect,priority}) =>
    Math.min(o.w,o.h)*px >= (priority ? 4 : 12) &&
    (effect !== 'sunbeam' || (!dark && ['Clear','Heat','Wind',''].includes(weather))));
  const distance = ({o}) => (o.x-cx)**2+(o.y-cy)**2;
  list.sort((a,b) => b.priority-a.priority || distance(a)-distance(b));
  let budget = 3*w*h;
  const active = [];
  for (const item of list) {
    if (active.length===72 || budget<=0) break;
    const {o} = item;
    budget -= Math.min(w,px*o.w)*Math.min(h,px*o.h);
    active.push(item);
  }
  return {active,clip,tokens:index.tokens(...box),x,y,px,w,h,plan,weather,dark:!!dark};
}

function draw(g, frame, time) {
  const {active,clip,tokens,pulses,x,y,px,w,h,plan,weather,dark} = frame;
  g.resetTransform();
  g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.save();
  g.scale(g.canvas.width*px/w,g.canvas.height*px/h);
  g.translate(-x,-y);
  g.beginPath(); g.rect(0,0,plan.width,plan.height); g.clip();
  if (clip) g.clip(clip);
  pulses?.(g,time);
  g.lineJoin = g.lineCap = 'round';
  for (const {o,effect,seed,anchor,opacity,priority} of active) {
    g.save();
    g.translate(o.x,o.y);
    g.rotate((o.angle||0)*Math.PI/180);
    g.scale((o.flip?-1:1)*o.w/100,o.h/100);
    g.beginPath(); g.rect(-50,-50,100,100); g.clip();
    g.globalAlpha = opacity*(priority ? 1:.75);
    painters[effect]?.(g,time + seed*31, {seed,anchor,weather,dark,wind:weather==='Wind'||weather==='Storm'});
    g.restore();
  }
  // Fog and gameplay pieces always win, including the character's party
  // ring, carried-light indicator and any marks over the portrait.
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  g.beginPath();
  for (const token of tokens) {
    const r = Math.max(token.w,token.h)*.7+2/px;
    g.moveTo(token.x+r,token.y);
    g.arc(token.x,token.y,r,0,Math.PI*2);
  }
  g.fill();
  g.restore();
}

// Animated overlays never call render() or mutate the saved map. They share
// one bounded canvas per attached editor and stop completely off screen.
export function mountDecorMotion(canvas, signal) {
  const getPulses = attachLightPulses(canvas,signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let layer, ctx, tick, raf, index, source, floor, night, frame, last, editing, onscreen=true;
  const dialog = document.querySelector('dialog');
  const covered=()=>dialog?.open||document.querySelector('dialog[open]');
  const stop = () => {
    clearTimeout(tick);
    cancelAnimationFrame(raf);
    tick=raf=0;
  };
  const enabled = () => frame && !editing && !signal.aborted && !document.hidden &&
    canvas.isConnected && onscreen && !reduced.matches && !covered();
  const render = () => {
    raf=0;
    if (!enabled()) return;
    draw(ctx,frame,performance.now()/1000);
    // Expensive scenes are deliberately slower. No continuous animation
    // callbacks are left alive on a floor without any visible effects.
    tick=setTimeout(()=>{
      tick=0;
      if (enabled()) raf=requestAnimationFrame(render);
    }, frame.active.length>36 ? 48 : 27);
  };
  const refresh = () => {
    stop();
    const show = !!enabled();
    if (layer) layer.hidden=!show;
    if (show) render();
  };
  const observer = new IntersectionObserver(entries=>{
    onscreen=entries.at(-1).isIntersecting;
    refresh();
  });
  observer.observe(canvas);
  const dialogs = new MutationObserver(refresh);
  if (dialog) dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  // The decoration browser and layout studio create their dialogs on demand.
  document.addEventListener('toggle',event=>{if(event.target.tagName==='DIALOG')refresh()},{capture:true,signal});
  document.addEventListener('close',refresh,{capture:true,signal});
  reduced.addEventListener('change',refresh,{signal});
  document.addEventListener('visibilitychange',refresh,{signal});
  signal.addEventListener('abort',()=>{
    stop(); observer.disconnect(); dialogs.disconnect();
    if (layer) {layer.width=0; layer.remove();}
    index=source=frame=last=floor=ctx=layer=null;
  },{once:true});
  return (scene, view, options={}) => {
    const pulses = getPulses();
    if (signal.aborted) return;
    const {level,w,h,ratio=1} = scene;
    const sorted = scene.sorted || level.objects;
    editing=!!(options.editing || view.moving || view.marquee || view.ghost?.length);
    if (level.motion===false || view.motion===false || !view.cam || !w || !h) {
      last=frame=null;
      refresh();
      return;
    }
    const sight=level.sight || (view.showFog !== false && view.sight);
    if (sorted!==source || level!==floor || night!==view.night || last?.sight!==sight) {
      source=sorted; floor=level; night=view.night;
      index=effectsOnFloor(sorted,scene.plan,level,night,sight);
      last=null;
    }
    const weather = options.weather ?? canvas.parentNode?.querySelector('.weather-layer')?.dataset.weather ?? 'Clear';
    const {cx,cy,px} = view.cam;
    const key=[w,h,ratio,cx,cy,px,level.dark,weather,view.showFog,editing].join('/');
    if (last?.key === key && last.sight === sight && !!pulses===!!frame?.pulses) {
      if (frame) frame.pulses=pulses;
      return;
    }
    last={key,sight};
    frame=viewport(scene,view,index,weather);
    if (frame && (frame.active.length || pulses)) {
      frame.pulses=pulses;
      if (!layer) {
        layer=document.createElement('canvas');
        layer.className='decor-motion';
        layer.setAttribute('aria-hidden','true');
        layer.style.pointerEvents='none';
        canvas.after(layer);
        // The glows and flicker masks are CPU canvases. Holding the small
        // overlay on the same side avoids a new GPU texture upload per light
        // phase while the DM is editing a room.
        ctx=layer.getContext('2d',{willReadFrequently:true});
      }
      const density=Math.min(ratio,scene.lowMemory?1:1.5,Math.sqrt((scene.lowMemory?740000:2350000)/(w*h)));
      const width=Math.ceil(w*density),height=Math.ceil(h*density);
      if (layer.width!==width) layer.width=width;
      if (layer.height!==height) layer.height=height;
    } else frame=null;
    refresh();
  };
}
