import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { battleMaps, decodeMapPNG } from '../lib/battle-map.mjs';
import { artworkSight, mapSource } from '../public/interiors/map-visibility.mjs';
import { mapPresenter } from '../public/interiors/map-preview.mjs';
import { packMapPNG } from '../public/interiors/map-png.mjs';
import { importedPlan, imageDimensions } from '../public/interiors/artwork-import.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { customPiece } from '../public/interiors/workshop.mjs';
import { layersOf, resizeMap } from '../public/interiors/construction.mjs';
import { ordered, shape } from '../public/interiors/model.mjs';
import { tableServer } from './table-fixture.mjs';

function encoded() {
  const rows=Buffer.alloc(16*81);
  for(let y=0;y<16;y++) for(let x=0;x<20;x++) {
    const pos=y*81+1+4*x;
    rows[pos+(x<10?0:2)]=255;
    rows[pos+3]=255;
  }
  return Buffer.from(packMapPNG(20,16,deflateSync(rows)));
}
const sample=()=>({id:'back',kind:'battlemap',name:'Jetty',w:20,h:16,
  image:'data:image/png;base64,'+encoded().toString('base64')});
function fixture() {
  const art=sample(),plan=importedPlan(art),level=plan.floors[0];
  const c={entries:[],builderAssets:[art],interiors:[plan]};
  return {c,art,level,plan,show:()=>projectInterior(c,plan.id,level.id)};
}

test('Validated map underlays rooms and editable overlays, survives resizing and respects layer visibility',()=>{
  const {c,art,plan,level,show}=fixture();
  checkInteriors(c);
  assert.equal(show().builderAssets,undefined);
  const decal={...art,id:'mark',name:'Secret rune',kind:'reveal',w:2,h:2,
    image:'/api/assets/'+'e'.repeat(64)+'.webp'};
  c.builderAssets.push(decal);
  const sticker=customPiece(decal,{x:6,y:5});
  assert.equal(sticker.hidden,true);
  assert.equal(sticker.layerId,'detail');
  level.objects.unshift(shape('room',8,7,3,4),sticker);
  assert.deepEqual(ordered(level.objects,level).map(o=>o.kind),['floor','room','prop']);
  level.exploration.mode='open';
  level.layers=structuredClone(layersOf());
  assert.equal(show().builderAssets.length,1);
  sticker.hidden=false;
  assert.equal(show().builderAssets.at(-1).image,decal.image);
  level.layers.find(l=>l.id==='detail').hidden=true;
  assert.equal(show().builderAssets.length,1);
  level.layers.find(l=>l.id==='ground').hidden=true;
  assert.equal(show().builderAssets,undefined);
  resizeMap(c,plan.id,25,22,true,true);
  checkInteriors(c);
  const bg=level.objects.at(-1);
  assert.equal(bg.w,25);
  bg.angle=90;
  assert.throws(()=>checkInteriors(c),/battle map/);
  bg.angle=0;
  art.image=decal.image;
  assert.throws(()=>checkInteriors(c),/battle map/);
});

test('A secret room masks intersecting artwork with fog off, and partial stickers are withheld',()=>{
  const {c,plan,art,level,show}=fixture();
  const mark={...art,kind:'decor',id:'mark',w:3,h:3,image:'/api/assets/'+'f'.repeat(64)+'.webp'};
  c.builderAssets.push(mark);
  level.exploration.mode='open';
  const room=shape('room',7.4,6.25,2.4,2,45,{hidden:true});
  level.objects.push(room,customPiece(mark,{x:4.5,y:6}));
  const view=show(), [projected]=view.builderAssets;
  assert.deepEqual(Object.keys(projected),['id','image']);
  assert.equal(view.builderAssets.length,1);
  assert(!JSON.stringify(view).includes(art.image));
  assert.equal(mapSource(structuredClone(projected)),undefined);
  const {runs}=mapSource(projected);
  assert(!runs.some(([y,l,r])=>y===6 && l<=7 && r>7));
  assert(runs.some(([y,l,r])=>y===1 && l<=7 && r>7));
  room.hidden=false;
  assert.equal(show().builderAssets.length,2);
  const mask=artworkSight(plan,level,{runs:[[5,2,6]]});
  assert(mask.contains({x:4,y:5.5,w:2,h:1}));
  assert(!mask.contains({x:4,y:5.5,w:2,h:1,angle:45}));
});

test('Only normalized PNG frames of bounded dimensions, row count and compressed length are accepted',async()=>{
  const png=encoded();
  assert.deepEqual(imageDimensions(png,'image/png'),[20,16]);
  assert.equal(imageDimensions(png,'image/jpeg'),undefined);
  assert.equal(imageDimensions(Buffer.from('<svg onload="anything">bad</svg>'),'image/png'),undefined);
  assert.equal((await decodeMapPNG(png)).rows.length,1296);
  const malformed=Buffer.from(png);
  malformed[60]^=1;
  const bad=(w,h,bytes)=>Buffer.from(packMapPNG(w,h,bytes));
  for(const image of [malformed,png.subarray(0,35),Buffer.concat([png,Buffer.from('private bytes')]),
    bad(1,1,deflateSync(Buffer.alloc(20_000))),bad(1,1,deflateSync(Buffer.alloc(4))),
    bad(1,1,deflateSync(Buffer.from([4,0,0,0,0]))),bad(1,1,Buffer.concat([deflateSync(Buffer.alloc(5)),Buffer.alloc(8)])),
    bad(2049,8,deflateSync(Buffer.alloc(4)))])
    await assert.rejects(decodeMapPNG(image));
});

test('A late local crop cannot replace a newer scene or publish after Present has stopped',async()=>{
  const {level,show}=fixture(), tasks=[],sent=[];
  const presenter=mapPresenter((view,i)=>sent.push([i,view]),()=>new Promise(resolve=>tasks.push(resolve)));
  level.exploration.reveal=[[1,1,4]];
  const old=presenter.publish(show(),1);
  level.exploration.reveal=[[1,1,2]];
  const next=presenter.publish(show(),2);
  tasks[1](new Blob(['limited']));
  await next;
  tasks[0](new Blob(['obsolete']));
  await old;
  assert.deepEqual(sent.map(([i])=>i),[2]);
  assert.match(sent[0][1].builderAssets[0].image,/^blob:/);
  level.exploration.reveal=[[3,1,2]];
  const stale=presenter.publish(show(),3);
  presenter.stop();
  tasks[2](new Blob(['too late']));
  await stale;
  assert.equal(sent.length,1);
});

test('A real guest receives only authorized pixels, including after fog, secret rooms, per-seat sight and stale requests',async t=>{
  const table=await tableServer();
  t.after(()=>table.close());
  const {store}=table;
  const state=store.read(), c=state.campaigns[0], art=sample(), plan=importedPlan(art);
  c.builderAssets=[art];
  c.interiors.push(plan);
  plan.floors[0].exploration.reveal=[[5,0,10]];
  store.write(state);
  const scene={type:'floor',bid:plan.id,fid:plan.floors[0].id};
  const {origin}=await table.start({scene,combat:false,discord:''});
  const one=await table.joinSeat(await table.invite('First','a'));
  const two=await table.joinSeat(await table.invite('Second','b'));
  const memberPath=async seat=>{
    const {raw}=await table.guest('/api/table',null,seat.cookie);
    return raw.match(/\/api\/table\/battle-map\/[a-f0-9]{16}\.png/)?.[0];
  };
  const fetchImage=(path,seat=one)=>fetch(origin+path,{headers:{cookie:seat.cookie,origin}});
  const data=()=>store.read().campaigns[0];
  const master=data().builderAssets[0].image;
  assert.match(master,/^\/api\/assets\/.+\.png$/);
  const path=await memberPath(one);
  assert(path);
  assert.equal((await fetch(table.base+path)).status,404);
  const preview=await table.manage('preview',{id:one.id});
  assert.equal(preview.data.view.scene.builderAssets[0].image,path);
  const hostImage=await fetch(table.base+path);
  assert.equal(hostImage.status,200);
  assert.equal((await fetchImage(master)).status,404);
  const result=await fetchImage(path);
  assert.equal(result.status,200);
  assert.match(result.headers.get('cache-control'),/no-store/);
  const {rows}=await decodeMapPNG(Buffer.from(await result.arrayBuffer()));
  assert.deepEqual((await decodeMapPNG(Buffer.from(await hostImage.arrayBuffer()))).rows,rows);
  const kept=Buffer.alloc(1296);
  for(let i=0;i<10;i++) kept.set([255,0,0,255],5*81+1+i*4);
  assert.deepEqual(rows,kept);
  function change(mutate) {
    const draft=store.read();
    mutate(draft.campaigns[0].interiors.at(-1).floors[0]);
    store.write(draft);
  }
  const read=battleMaps(store);
  let times=0;
  await assert.rejects(read(path,()=>++times===1?projectInterior(data(),scene.bid,scene.fid,one):null),/unavailable/);
  assert.equal(times,2);
  change(level=>{level.exploration.reveal=[];});
  assert.equal(await memberPath(one),undefined);
  assert.equal((await fetchImage(path)).status,404);
  assert.equal((await fetch(table.base+path)).status,404);
  change(level=>{
    level.exploration.mode='open';
    level.objects.push(shape('room',15,8,10,16,0,{hidden:true}));
  });
  const concealed=await memberPath(one);
  const cut=await decodeMapPNG(Buffer.from(await (await fetchImage(concealed)).arrayBuffer()));
  assert.equal(cut.rows[1],255);
  assert.equal(cut.rows[1+4*15+2],0);
  assert.equal(cut.rows[1+4*15+3],0);
  change(level=>{
    level.objects.pop();
    level.exploration.mode='individual';
    for(const [entryId,x] of [['a',3.5],['b',16.5]]) level.objects.push(shape('token',x,6.5,1,1,0,{entryId,visionRadius:3}));
  });
  const left=await memberPath(one),right=await memberPath(two);
  assert(left && right && left!==right);
  await table.manage('preview',{id:two.id});
  assert.equal((await fetch(table.base+left)).status,404);
  assert.equal((await fetch(table.base+right)).status,200);
  assert.equal((await fetchImage(left,two)).status,404);
  assert.equal((await fetchImage(right)).status,404);
  assert.equal((await fetchImage(concealed)).status,404);
  assert.equal((await fetchImage(master,two)).status,404);
  assert.equal((await fetchImage(right,two)).status,200);
  assert.equal((await fetch(origin+right)).status,401);
});
