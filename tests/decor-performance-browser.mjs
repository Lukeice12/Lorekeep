// Run with Node + Playwright Chrome. Timings are descriptive, not pass/fail
// criteria. The redraw and resource budgets catch repeated cache eviction.
import assert from 'node:assert/strict';
import { workshopSession } from './workshop-session.mjs';
import { catalog, prop, shape } from '../public/interiors/model.mjs';
import { propPaints } from '../public/interiors/props.mjs';
import { decorCells } from '../public/interiors/decor-sheets.mjs';
import { finishes, conditions, textiles } from '../public/interiors/decor-finish.mjs';

const designs = [...catalog.values()].filter(o => decorCells[o.id] &&
  !o.buildKind && !o.structure && !o.light && !o.invisible && !o.fxAnchor);
const paintable = designs.filter(o => propPaints(o.id).finish);
const pick = (options,i) => Object.keys(options)[i % Object.keys(options).length];
const paints = {};
const table = prop('culture-elven-table',80,54);
const lights = ['lantern','fireplace','campfire','brazier','chandelier'];
const effects = ['fx-clock','fx-embers','fx-ripple'];
assert.ok(paintable.length >= 480);

function populate(level,plan,campaign) {
  campaign.night = true;
  const objects = [shape('floor',80,54,160,108,0,{style:'stone',layer:'indoor'})];
  let next = 0;
  for (let i=0;i<4320;i++) {
    const x = 1+(i%80)*2, y = 1+Math.floor(i/80)*2;
    const custom = i%9===0, j = i/9;
    const design = custom ? paintable[j] : designs[next++ % designs.length];
    const o = prop(design.id,x,y,(i%4)*90,Math.min(1,1.65/Math.max(design.w,design.h)));
    if (custom) {
      paints[o.id] = {finish:pick(finishes,j),wear:pick(conditions,j),
        ...(propPaints(design.id).fabric ? {fabric:pick(textiles,j+2)} : {})};
      if (j%6===0) Object.assign(o,paints[o.id]);
    }
    objects.push(o);
  }
  for (let i=0;i<150;i++) objects.push(prop(lights[i%lights.length],10+i%15*10,8+Math.floor(i/15)*10));
  for (let i=0;i<30;i++) objects.push(prop(effects[i%effects.length],10+i%10*15,14+Math.floor(i/10)*40));
  for (let i=0;i<20;i++) objects.push(shape('wall',16+i%5*32,16+Math.floor(i/5)*24,18,.3));
  objects.push(prop('glow-drip',7,7),prop('roof-build-corner-keep',151,101),
    prop('fx-clock',76,54),prop('fx-clock',84,54),table);
  level.objects = objects;
}

await workshopSession('Busy inn',populate,async ({p,q,origin,edit,change,store})=>{
  await q('.stage canvas.decor-motion').waitFor();
  await edit('directory');
  await edit('find',table.id);
  await edit('decorEdit');
  await q('.decor-window select[name=paint-wear]').selectOption('frozen');
  const saved = rows => rows.find(o=>o.id===table.id).wear;
  await change(()=>q('[data-dc=apply]').first().click(),rows=>saved(rows)==='frozen');
  await change(()=>edit('undo'),rows=>saved(rows)===undefined);

  // Reopen the saved plan in a fresh renderer. Control the callback queue so
  // a broken cache cannot strand the editor in an infinite repaint loop.
  const url = origin+'/decor-probe';
  await p.route(url, route=>route.fulfill({contentType:'text/html',body:
    '<!doctype html><style>canvas{position:absolute;inset:0}</style><canvas width="1100" height="700"></canvas>'}));
  await p.goto(url);
  const plan = store.read().campaigns[0].interiors[0];
  const result = await p.evaluate(async ({plan,paints,target})=>{
    const {render,beginScene,endScene} = await import('/interiors/render.mjs');
    const {ordered} = await import('/interiors/model.mjs');
    const {mountDecorMotion} = await import('/interiors/decor-motion.mjs');
    const base = document.querySelector('canvas'), g = base.getContext('2d',{alpha:false});
    const abort = new AbortController(), update = mountDecorMotion(base,abort.signal);
    const level = plan.floors[0];
    const scene = {plan,level,sorted:ordered(level.objects,level),w:base.width,h:base.height,
      ratio:1,people:new Map(),backdrop:{}};
    const view = {cam:{cx:80,cy:54,px:6},grid:false,selected:new Set(),night:true,motion:true};
    const pages = new Map(), errors = [];
    let pending=0, svg=0, requests=0, callbacks=0, dirty=false;
    let deferNext=false, releaseOld, reversed=false;
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
    Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(url){
      requests++;
      pending++;
      const vector = url.startsWith('data:image/svg');
      if (vector) svg++;
      this.addEventListener('load',()=>{
        pending--;
        if (/\/art\/[^/]*(decor|prop-sheet)[^/]*\.png/.test(url)) pages.set(url,this.naturalWidth*this.naturalHeight);
      },{once:true});
      this.addEventListener('error',()=>{pending--;errors.push(url.slice(0,100));},{once:true});
      if (vector && deferNext) {
        deferNext = false;
        releaseOld = ()=>src.set.call(this,url);
        return;
      }
      if (vector && releaseOld) this.addEventListener('load',()=>{
        if (!releaseOld) return;
        reversed = true;
        releaseOld();
        releaseOld = null;
      },{once:true});
      src.set.call(this,url);
    }});
    const redraw = ()=>{dirty=true;callbacks++;};
    const raf = ()=>new Promise(requestAnimationFrame);
    const round = n => Math.round(n*10)/10;
    // Cumulative decoded dimensions, not a resident GPU memory estimate.
    const atlas = ()=>({pages:pages.size,
      atlasRgbaMiB:round([...pages.values()].reduce((a,b)=>a+b,0)*4/1024**2)});
    const draw = ()=>{
      const start = performance.now();
      dirty = false;
      render(g,scene,view,redraw);
      update(scene,view);
      return round(performance.now()-start);
    };
    async function settle() {
      const start = performance.now(), before = {svg,requests,callbacks};
      let paints=1, quiet=0;
      const firstMs = draw();
      for (let i=0;i<300 && quiet<5 && paints<80 && svg-before.svg<1500;i++) {
        await raf();
        if (dirty) {draw();paints++;}
        quiet = pending || dirty ? 0 : quiet+1;
      }
      return {firstMs,settleMs:round(performance.now()-start),paints,svg:svg-before.svg,
        requests:requests-before.requests,callbacks:callbacks-before.callbacks,settled:quiet===5&&!pending&&!dirty};
    }
    async function sample() {
      const load = await settle();
      if (!load.settled) return load;
      // Separate time spent submitting draws from actual browser cadence.
      // Reading the stage on every frame can force Chrome to software raster.
      const before = {requests,callbacks}, warm=[],pan=[], gaps=[];
      let prior=await raf();
      for(let i=0;i<6;i++) {
        warm.push(draw());
        const now = await raf();
        gaps.push(now-prior);
        prior = now;
      }
      const reloads = requests-before.requests;
      for(let i=1;i<=8;i++) {
        view.cam.cx = 80+i*6/view.cam.px;
        pan.push(draw());
        const now = await raf();
        gaps.push(now-prior);
        prior = now;
      }
      view.cam.cx = 80;
      draw();
      await raf();
      const mean = values=>round(values.reduce((a,b)=>a+b)/values.length);
      return {...load,...atlas(),warmMs:mean(warm),panMs:mean(pan),warmFrameMs:mean(gaps.slice(0,warm.length)),
        panFrameMs:mean(gaps.slice(warm.length)),reloads,afterPanRequests:requests-before.requests,
        afterPanCallbacks:callbacks-before.callbacks};
    }
    const setFloor = floor=>{
      scene.level = floor;
      scene.sorted = ordered(floor.objects,floor);
    };
    const sampler = document.createElement('canvas');
    sampler.width=base.width;
    sampler.height=base.height;
    const sampleCtx = sampler.getContext('2d',{willReadFrequently:true});
    const pixels = (ctx,x,y,w,h) => {
      sampleCtx.clearRect(0,0,w,h);
      sampleCtx.drawImage(ctx.canvas,x,y,w,h,0,0,w,h);
      return sampleCtx.getImageData(0,0,w,h).data;
    };
    const tablePixels = () => pixels(g,496,321,108,58);
    const same = (a,b) => a.every((v,i)=>v===b[i]);
    const probe = {objects:level.objects.length,custom:Object.keys(paints).length};
    beginScene();
    try {
      probe.overview = await sample();
      view.cam.px = 40;
      probe.zoom = await sample();
      await settle();
      const original = tablePixels();
      setFloor({...level,objects:level.objects.map(o=>o.id===target ? {...o,wear:'frozen',finish:'crystal'} : o)});
      await settle();
      probe.editChanged = !same(original,tablePixels());
      setFloor(level);
      await settle();
      probe.undoRestored = same(original,tablePixels());

      // Exercise the real player mask with lights and effects on both sides.
      const layer = document.querySelector('.decor-motion');
      const ctx = layer.getContext('2d');
      const visible = x=>pixels(ctx,x,315,70,70).some((v,i)=>i%4===3 && v>0);
      const left = ()=>pixels(ctx,355,315,70,70);
      const t0 = left(), prior=callbacks;
      await new Promise(resolve=>setTimeout(resolve,150));
      await raf();
      probe.animated = !layer.hidden && !same(t0,left()) && visible(675);
      probe.idleRedraws = callbacks-prior;
      view.showFog = false;
      setFloor({...level,sight:Array.from({length:108},(_,y)=>[y,0,80])});
      await settle();
      probe.masked = visible(355) && !pixels(ctx,551,0,549,700).some((v,i)=>i%4===3 && v>0)
        && same(pixels(g,710,350,1,1),[16,22,22,255]);
      setFloor(level);
      await settle();
      probe.revealed = visible(675) && !same(pixels(g,710,350,1,1),[16,22,22,255]);

      // A new sorted list, 480 distinct customised designs and the uncached
      // scenery path used by a player. Revisit all variants in the same order.
      view.cam.px = 6;
      const stress = {...level,objects:level.objects.map(o=>paints[o.id] ? {...o,...paints[o.id]} : o),
        sight:Array.from({length:108},(_,y)=>[y,0,160])};
      setFloor(stress);
      scene.backdrop = null;
      probe.stress = await sample();
      scene.backdrop = {};
      probe.withBackdrop = await sample();

      // Reassign a raster cell while the previous SVG is still in flight.
      // The result should match painting that same change without a race.
      const replace = wear=>setFloor({...stress,objects:stress.objects.map(o=>
        o.id===target ? {...o,wear,finish:'crystal'} : o)});
      const before = tablePixels();
      deferNext = true;
      replace('frozen');
      draw();
      replace('overgrown');
      await settle();
      probe.reversed = reversed;
      const latest = tablePixels();
      setFloor(stress);
      await settle();
      probe.rasterUndo = !same(before,latest) && same(before,tablePixels());
      replace('overgrown');
      await settle();
      probe.rasterLatest = same(latest,tablePixels());
      return {...probe,requests,svg,errors,pending};
    } finally {
      abort.abort();
      endScene();
      Object.defineProperty(HTMLImageElement.prototype,'src',src);
    }
  },{plan,paints,target:table.id});
  console.log(result);
  assert.deepEqual(result.errors,[]);
  assert.equal(result.custom,480);
  assert.ok(result.stress.paints<=12,'batch completed textures before repainting the entire district');
  assert.equal(result.pending,0);
  assert.ok(result.overview.pages>0,'the overview must load decoration textures');
  assert.ok(result.zoom.pages>1,'the two views should exercise the paged atlas');
  for(const name of ['overview','zoom','stress','withBackdrop']) {
    const run = result[name];
    assert.ok(run.settled,name+' did not settle within the redraw/resource budget');
    assert.equal(run.reloads,0,name+' fetched new images on a warm redraw');
    if(name!=='zoom') {
      assert.equal(run.afterPanRequests,0,name+' reloaded textures already in view');
      assert.equal(run.afterPanCallbacks,0,name+' queued more redraws while panning');
    }
  }
  assert.equal(result.idleRedraws,0,'animation should leave the base canvas idle');
  for(const check of ['editChanged','undoRestored','animated','masked','revealed','reversed','rasterUndo','rasterLatest']) {
    assert.ok(result[check],check);
  }
},{w:160,h:108});
console.log('PASS dense overview, zoom, panning, custom finishes, undo, animation and player sight.');
