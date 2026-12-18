// Render the actual canvas artwork in Chromium and exercise its lifecycle
// independently of the editor. No server, personal data or saved map.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const {chromium} = createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1200,height:960}});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('http://workshop.test/**', async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/') return route.fulfill({contentType:'text/html',body:
      '<!doctype html><style>body{margin:0}#stage{width:600px;height:360px;position:relative}#stage canvas{position:absolute;inset:0;width:100%;height:100%}</style><body><dialog></dialog>'});
    if(!/^\/(interiors\/)?[a-z0-9-]+\.mjs$/i.test(path))return route.abort();
    return route.fulfill({path:fileURLToPath(new URL('../public'+path,import.meta.url)),contentType:'text/javascript'});
  });
  await page.goto('http://workshop.test/');
  const count=await page.evaluate(async ()=>{
    const {motionArt}=await import('/interiors/decor-motion-art.mjs');
    const {painters}=await import('/interiors/decor-motion-paint.mjs');
    const sheet=document.body.appendChild(document.createElement('canvas'));
    sheet.width=1200;sheet.height=960;
    const g=sheet.getContext('2d');
    g.fillStyle='#192327';g.fillRect(0,0,1200,960);g.font='14px Georgia';
    const hashes=new Set();
    for(const [i,row] of motionArt.entries()){
      const slot=document.createElement('canvas');
      const scale=Math.min(192/row.w,128/row.h);
      const w=slot.width=Math.round(row.w*scale),h=slot.height=Math.round(row.h*scale);
      const ctx=slot.getContext('2d',{willReadFrequently:true});
      const times=new Set();
      let pixels=0;
      for(const t of [.22,.86,2.4,row.effect==='locomotive'?5.1:.51]){
        ctx.resetTransform();ctx.clearRect(0,0,w,h);
        ctx.translate(w/2,h/2);ctx.scale(w/100,h/100);
        ctx.lineCap=ctx.lineJoin='round';
        painters[row.effect](ctx,t,{wind:false,anchor:true,dark:false,weather:'Clear',seed:0});
        const data=ctx.getImageData(0,0,w,h).data;
        let hash=0;pixels=0;
        for(let j=0;j<data.length;j++) {
          hash=Math.imul(hash^data[j],16777619)>>>0;
          if(j%4===3 && data[j]>5)pixels++;
        }
        times.add(hash);
      }
      if(times.size<3 || pixels<24)throw Error('Missing motion '+row.effect+' '+pixels+' '+times.size);
      const final=Array.from(times).at(-1);
      if(hashes.has(final))throw Error('Repeated image '+row.effect);
      hashes.add(final);
      const x=i%6*200,y=Math.floor(i/6)*160;
      g.fillStyle='#403c3d';g.fillRect(x+4,y+4,192,128);
      g.drawImage(slot,x+100-w/2,y+68-h/2);g.fillStyle='#ffde9e';
      g.fillText(row.name,x+7,y+150,186);
    }
    return hashes.size;
  });
  assert.equal(count,34);
  if(process.argv.includes('--proofs')){
    await mkdir('.test-output',{recursive:true});
    await page.screenshot({path:'.test-output/decor-effects.png'});
  }
  console.log('PASS',count,'individually rendered moving effects');
  await page.evaluate(async ()=>{
    const {mountDecorMotion}=await import('/interiors/decor-motion.mjs');
    const {paintNight,releaseLighting}=await import('/interiors/lighting.mjs');
    const {propMetadata}=await import('/interiors/props.mjs');
    const stage=document.createElement('div'); stage.id='stage';
    const base=stage.appendChild(document.createElement('canvas'));
    base.width=600;base.height=360;
    document.body.replaceChildren(document.querySelector('dialog'),stage);
    const controller=new AbortController();
    const update=mountDecorMotion(base,controller.signal);
    const plan={width:20,height:12}, w=600,h=360;
    const anchor={kind:'prop',asset:'fx-clock',id:'clock',x:9.5,y:6,w:4,h:4,angle:0};
    const token={kind:'token',id:'actor',x:9,y:6,w:1,h:1,angle:0};
    const fire={...anchor,asset:'fireplace',x:11,id:'light',light:{radius:55,flicker:100}};
    const fog=Array.from({length:12},(_,i)=>[i,0,10]);
    const hiddenRoom={kind:'room',style:'stone',x:10,y:6,w:7,h:5,angle:0,id:'room',hidden:true};
    const pixelCount=(x,y,w,h)=>{
      const data=layer().getContext('2d').getImageData(x,y,w,h).data;
      let pixels=0;
      for(let i=3;i<data.length;i+=4)if(data[i])pixels++;
      return pixels;
    };
    const layer=()=>stage.querySelector('.decor-motion');
    let frames=0,redraws=0,ovals=0;
    const renderFrame=CanvasRenderingContext2D.prototype.clearRect;
    const ellipse=CanvasRenderingContext2D.prototype.ellipse;
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
      if(this.canvas===layer())frames++;
      return renderFrame.call(this,...args);
    };
    CanvasRenderingContext2D.prototype.ellipse=function(...args){
      if(this.canvas===layer())ovals++;
      return ellipse.call(this,...args);
    };
    const play=(objects=[anchor],opts={})=>{
      const level={objects,...opts.level};
      const scene={sorted:objects,level,plan,w,h,ratio:1};
      const view={cam:{cx:10,cy:6,px:30},...opts.view};
      if(opts.light){
        const g=base.getContext('2d');
        g.resetTransform();g.scale(30,30);
        paintNight(g,objects,propMetadata,scene,view.cam,{
          animate:true,night:true,sight:view.sight,redraw:()=>redraws++});
      }
      update(scene,view,{editing:opts.editing,weather:opts.weather});
      return !!layer() && !layer().hidden;
    };
    window.lab={anchor,token,fire,fog,hiddenRoom,play,pixelCount,layer,
      frames:()=>frames,redraws:()=>redraws,ovals:()=>ovals,
      abort:()=>{controller.abort();releaseLighting();}};
    play();
  });
  const waitFrames = () => page.waitForFunction(()=>window.lab.frames()>2);
  await waitFrames();
  assert.ok(await page.evaluate(()=>lab.pixelCount(0,0,600,360)>8000));
  const results=await page.evaluate(()=>{
    const {anchor,token,fire,fog,hiddenRoom,play,pixelCount,layer}=lab;
    const shows=(o,opts)=>play([o],opts);
    const test={};
    play([anchor,token],{level:{sight:fog},view:{showFog:false}});
    test.fog=pixelCount(300,0,300,360);
    test.token=pixelCount(266,176,8,8);
    test.visible=pixelCount(0,0,300,360)>1000;
    test.pointer=getComputedStyle(layer()).pointerEvents;
    test.noAnimation=[
      shows(anchor,{editing:true}),shows(anchor,{level:{motion:false}}),shows(anchor,{view:{motion:false}}),
      shows(anchor,{level:{sight:[]}}),shows(anchor,{view:{sight:[]}}),shows({...anchor,x:11},{level:{sight:fog}}),
      shows({...anchor,motion:'off'}),shows({...anchor,hidden:true}),
      shows({...anchor,destroyed:true}),shows({...anchor,x:80}),
      shows({...anchor,layerId:'secret'},{level:{layers:[{id:'secret',hidden:true}]}}),
      shows({...anchor,asset:'fx-sunbeam'},{view:{night:true}}),
      shows({...anchor,asset:'fx-sunbeam'},{level:{dark:true}}),
      shows({...anchor,asset:'fx-sunbeam'},{weather:'Rain'}),
      shows({...fire,motion:'off'},{light:true}),
      shows(fire,{light:true,view:{sight:fog}}),
      play([anchor,fire,hiddenRoom],{light:true}),
    ];
    test.sun=shows({...anchor,asset:'fx-sunbeam'},{weather:'Clear'});
    test.pulse=shows({...fire,asset:'candle'},{light:true});
    test.lit=pixelCount(0,0,600,360)>2000;
    return test;
  });
  assert.equal(results.fog,0);
  assert.equal(results.token,0);
  assert.equal(results.pointer,'none');
  assert.ok(results.visible && results.sun && results.pulse && results.lit,JSON.stringify(results));
  assert.ok(results.noAnimation.every(v=>!v),JSON.stringify(results.noAnimation));
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>lab.redraws()),0,'overlay must not request full map redraw');
  console.log('PASS fog, tokens, private rooms, night, weather, overrides, and light pulses');
  const inactive = async ()=>{
    await page.waitForFunction(()=>lab.layer().hidden);
    const prior=await page.evaluate(()=>lab.frames());
    await page.waitForTimeout(180);
    assert.equal(await page.evaluate(()=>lab.frames()),prior);
  };
  const active = async()=>page.waitForFunction(()=>!lab.layer().hidden);
  await page.emulateMedia({reducedMotion:'reduce'}); await inactive();
  await page.emulateMedia({reducedMotion:'no-preference'}); await active();
  await page.evaluate(()=>document.querySelector('dialog').showModal()); await inactive();
  await page.evaluate(()=>document.querySelector('dialog').close()); await active();
  await page.evaluate(()=>document.querySelector('#stage').hidden=true); await inactive();
  await page.evaluate(()=>document.querySelector('#stage').hidden=false); await active();
  const density=await page.evaluate(()=>{
    const sorted=Array.from({length:4096},(_,i)=>({...lab.anchor,id:'e'+i,
      w:1,h:1,x:1+i%60*.3,y:1+Math.floor(i/60)%40*.25}));
    const prev=lab.ovals(),start=performance.now();
    lab.play(sorted);
    return {elapsed:performance.now()-start,painted:(lab.ovals()-prev)/3};
  });
  assert.equal(density.painted,72);
  await page.evaluate(()=>lab.abort());
  assert.equal(await page.locator('.decor-motion').count(),0);
  console.log('PASS visibility, reduced motion, dialog pause, cleanup and bounded dense effects',density);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
