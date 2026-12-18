import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStore} from '../lib/state.mjs';
import {openAssets} from '../lib/assets.mjs';
import {decodeMapPNG} from '../lib/battle-map.mjs';
import {createCampaign} from '../public/shared.mjs';
import {eachVisibleRect} from '../public/interiors/map-visibility.mjs';
import {packMapPNG} from '../public/interiors/map-png.mjs';
import {importedPlan} from '../public/interiors/artwork-import.mjs';
import {resizeMap} from '../public/interiors/construction.mjs';
import {shape} from '../public/interiors/model.mjs';
import {tableServer,hall,image} from './table-fixture.mjs';

const w=20,h=16,stride=4*w+1;
const source=Buffer.alloc(h*stride);
for(let y=0;y<h;y++)for(let x=0;x<w;x++)source.set([x+1,y+1,77,255],y*stride+4*x+1);
const png=(cols,rows,raw)=>Buffer.from(packMapPNG(cols,rows,deflateSync(raw)));
const uri=bytes=>'data:image/png;base64,'+bytes.toString('base64');
const original=png(w,h,source);
function addMap(c){
  const art={id:'tested-map',name:'Synthetic map',w,h,kind:'battlemap',image:uri(original)};
  const plan=importedPlan(art),level=plan.floors[0];
  (c.builderAssets??=[]).push(art);
  (c.interiors??=[]).push(plan);
  return {art,plan,level,scene:{type:'floor',bid:plan.id,fid:level.id}};
}
const all=(width,height)=>Array.from({length:height},(_,y)=>[y,0,width]);

test('Whole visible pixels survive grid changes, including pixels spanning multiple partially covered rows',()=>{
  // Independent reference: compare the integer edges of each pixel and cell
  // in a common coordinate space. Touching only at a border has no area.
  for(const [cols,rows,width,height] of [[20,16,25,22],[47,37,23,17],[9,6,40,36],[28,14,14,14],[1,1,16,11]]){
    for(const fullyVisible of [true,false]){
      const runs=[],visible=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>
        fullyVisible||x<width/3+y%3||x>width*.6+y%4&&y!==3));
      for(const [y,row] of visible.entries()){
        let start=-1;
        for(let x=0;x<=width;x++){
          if(row[x]){if(start<0)start=x;}
          else if(start>=0){runs.push([y,start,x]);start=-1;}
        }
      }
      const visits=new Uint8Array(cols*rows);
      eachVisibleRect({width,height,runs},cols,rows,(l,t,a,b)=>{
        assert(l>=0&&t>=0&&a>0&&b>0&&l+a<=cols&&t+b<=rows);
        for(let y=t;y<t+b;y++)for(let x=l;x<l+a;x++)visits[y*cols+x]++;
      });
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const allowed=visible.every((row,j)=>j*rows>=(y+1)*height||(j+1)*rows<=y*height||
          row.every((open,i)=>open||i*cols>=(x+1)*width||(i+1)*cols<=x*width));
        assert.equal(visits[y*cols+x],+allowed,`${cols}×${rows} on ${width}×${height} at ${x},${y}`);
      }
    }
  }
});

test('Resizing a manually revealed map retains every pixel except those touched by new fog',async t=>{
  const room=await tableServer();t.after(room.close);
  const saved=room.store.read(),c=saved.campaigns[0],{scene,plan,level}=addMap(c);
  resizeMap(c,plan.id,25,22,true,true);
  level.exploration.reveal=all(25,22);
  room.store.write(saved);
  const {origin}=await room.start({scene,combat:false,discord:''});
  const {cookie,id}=await room.joinSeat(await room.invite('First','a'));
  const url=async()=>(await room.guest('/api/table',null,cookie)).data.scene.builderAssets[0].image;
  const request=path=>fetch(origin+path,{headers:{origin,cookie}});
  const pixels=async path=>{
    const response=await request(path);assert.equal(response.status,200);
    return (await decodeMapPNG(Buffer.from(await response.arrayBuffer()))).rows;
  };
  const revealed=await url();
  assert.deepEqual(await pixels(revealed),source);
  const other=await room.joinSeat(await room.invite('Other','b'));
  const second=(await room.guest('/api/table',null,other.cookie)).data.scene.builderAssets[0].image;
  assert.notEqual(second,revealed);
  assert.equal((await request(second)).status,404);
  const preview=path=>fetch(room.base+path);
  assert.equal((await preview(revealed)).status,404);
  for(const seat of [other.id,id])assert.equal((await room.manage('preview',{id:seat})).status,200);
  const host=await preview(revealed);
  assert.equal(host.status,200);
  assert.deepEqual((await decodeMapPNG(Buffer.from(await host.arrayBuffer()))).rows,source);
  await room.manage('remove',{id:other.id});
  assert.equal((await preview(second)).status,404);
  assert.equal((await preview(revealed)).status,200);
  const next=room.store.read();
  next.campaigns[0].interiors.at(-1).floors[0].exploration.cover=[[5,6,7]];
  room.store.write(next);
  assert.equal((await request(revealed)).status,404);
  assert.equal((await preview(revealed)).status,404);
  const expected=Buffer.from(source);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(x*25<7*w&&(x+1)*25>6*w&&y*22<6*h&&(y+1)*22>5*h)
      expected.fill(0,y*stride+1+4*x,y*stride+5+4*x);
  }
  assert.deepEqual(await pixels(await url()),expected);
});

test('Cached map GET and HEAD recheck split views, assignment, role, session and room lifetime',async t=>{
  const room=await tableServer();t.after(room.close);
  const state=room.store.read(),{level,scene}=addMap(state.campaigns[0]);
  level.exploration.mode='individual';
  for(const [entryId,x] of [['a',3.5],['b',10.5],['c',17.5]])
    level.objects.push(shape('token',x,6.5,1,1,0,{entryId,visionRadius:2}));
  room.store.write(state);
  const options={scene,combat:false,discord:''};
  let {origin}=await room.start(options);
  const first=await room.joinSeat(await room.invite('First','a'));
  const other=await room.joinSeat(await room.invite('Other','b'));
  const url=async member=>(await room.guest('/api/table',null,member.cookie)).data.scene?.builderAssets?.[0]?.image;
  const check=async(member,path,expected)=>{
    for(const method of ['GET','HEAD']){
      const response=await fetch(origin+path,{method,headers:{origin,cookie:member.cookie}});
      assert.equal(response.status,expected,method+' '+path);
      if(expected===200)assert.match(response.headers.get('cache-control'),/no-store/);
      const bytes=Buffer.from(await response.arrayBuffer());
      if(method==='HEAD')assert.equal(bytes.length,0);
      else if(expected===200)await decodeMapPNG(bytes);
      else assert.notEqual(response.headers.get('content-type'),'image/png');
    }
  };
  const left=await url(first),middle=await url(other);
  assert(left&&middle&&left!==middle);
  await check(first,left,200);await check(other,left,404);
  const id=first.id;
  assert.equal((await room.manage('split',{id,scene:hall})).status,200);
  await check(first,left,404);await check(other,middle,200);
  await room.manage('split',{id,follow:true});
  await check(first,left,200);
  await room.manage('update',{id,role:'player',characterId:'c'});
  const right=await url(first);
  assert(right&&right!==left);
  await check(first,left,404);await check(first,right,200);
  await room.manage('update',{id,role:'spectator',characterId:''});
  await check(first,right,404);
  await room.manage('update',{id,role:'player',characterId:'c'});
  const replacement=await room.joinSeat({token:(await room.manage('reissue',{id})).data.token});
  await check(first,right,401);await check(replacement,right,200);
  await room.manage('stop');({origin}=await room.start(options));
  await check(replacement,right,401);
  const restored=await room.joinSeat({token:(await room.manage('reissue',{id})).data.token});
  await check(restored,right,200);
  await room.manage('remove',{id});await check(restored,right,401);
});

test('Campaign writes and portable restores reject invalid map frames without changing an unrelated save',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-map-boundary-')),file=join(dir,'fixture.sqlite');
  let store=await openStore({file,seed:()=>createCampaign('Map fixture','World')});
  t.after(async()=>{store.close();await rm(dir,{recursive:true,force:true});});
  const first=store.read(),c=first.campaigns[0];
  // This is a regular non-RGBA PNG from the table fixture. It must stay
  // legal as a decoration, including when encountered before the map.
  c.builderAssets=[{id:'ordinary',name:'Decoration',kind:'decor',w:1,h:1,image}];
  addMap(c);
  first.campaigns.push(createCampaign('Private campaign','World'));
  store.write(first);
  const backupPath=join(dir,store.backup().file),backup=await readFile(backupPath,'utf8');
  assert(backup.includes(uri(original)));
  store.close();store=await openStore({file});
  const edit=store.read();edit.campaigns[1].name='Unrelated edit';store.write(edit);
  const before=store.read(),ordinary=before.campaigns[0].builderAssets[0].image;
  const damaged=Buffer.from(original);damaged[45]^=1;
  const filter=Buffer.from(source);filter[stride]=4;
  const invalid=e=>e.status===400&&/battle map/i.test(e.message);
  for(const candidate of [ordinary,image,uri(damaged),uri(png(4096,16,Buffer.alloc(10))),
    uri(png(1,1,Buffer.alloc(2048))),uri(png(w,h,filter)),uri(png(w,h,source.subarray(0,-1))),
    uri(Buffer.concat([original,Buffer.from('extra frame')]))]){
    const incoming=store.read();
    incoming.campaigns[0].builderAssets[1].image=candidate;
    assert.throws(()=>store.write(incoming),invalid);
    assert.deepEqual(store.read(),before);
  }
  const broken=join(dir,'damaged-backup.json');
  await writeFile(broken,backup.replace(uri(original),uri(damaged)));
  const restore=async path=>{
    const {campaigns}=await openAssets(file).restore(path);
    return store.write({campaigns,revision:store.revision()});
  };
  await assert.rejects(restore(broken),invalid);
  assert.deepEqual(store.read(),before);
  const restored=await restore(backupPath);
  assert.deepEqual(restored.campaigns[0].builderAssets,before.campaigns[0].builderAssets);
  assert.equal(restored.campaigns[1].name,'Private campaign');
});
