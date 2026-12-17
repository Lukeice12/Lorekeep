import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/state.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';
import { makePlan, shape, prop, kit, token, positionStamp, ordered, bounds } from '../public/interiors/model.mjs';
import { attemptAction, barriers, clearRay, rememberExploration, travelMaps } from '../public/interiors/explore.mjs';
import { layersOf, landing, resizeMap, layerLocked, unlinkDestinations, walkableStep, elevationAt } from '../public/interiors/construction.mjs';
import { alignOpening, constructionStroke, makePrefab, stampVariant, floorVariant, scatterBrush, connectMaps, customPiece } from '../public/interiors/workshop.mjs';
import { inViewport } from '../public/interiors/render.mjs';
import { exploreFixture } from './explore-fixture.mjs';
import { createCampaign } from '../public/shared.mjs';
const view = (c,characterId) => projectInterior(c,'peak','hall',{characterId});
const shown = (c,who='Scout') => view(c,who).interiors[0].floors[0];
const at = (tiles,x,y) => tiles?.find(([row,l,r])=>y===row && x>=l && x<r)?.[3];

test('Last-seen architecture survives movement and does not consult the live map behind fog',()=>{
  const {c,floor,door}=exploreFixture();
  const scout=floor.objects.find(o=>o.entryId==='Scout');
  floor.exploration={mode:'individual',radius:4,movement:'free',remember:true};
  assert.equal(rememberExploration(c),true);
  assert.equal(rememberExploration(c),false);
  assert.equal(floor.exploration.memory.length,2);
  const original=at(floor.exploration.memory.find(m=>m.viewer==='Scout').tiles,9,7);
  assert.equal(original & 7,6);
  assert.ok(original & 64);
  assert(!shown(c).memory);
  scout.x=2.5;
  floor.objects[0].style='water';
  floor.objects[1].x=16;
  door.doorState='open';
  floor.objects.push(shape('text',9,7,1,1,0,{name:'SECRET new message'}));
  assert(rememberExploration(c));
  const projected=view(c,'Scout');
  assert.equal(at(shown(c).memory,9,7),original);
  assert.equal(at(shown(c,'Guide').memory,9,7),undefined);
  assert.equal(view(c).interiors[0].floors[0].memory,undefined);
  assert.doesNotMatch(JSON.stringify(projected),/SECRET|doorState|Guide|Guard|long-wall|full-layout/);
  floor.exploration.cover=[[7,9,10]];
  assert(!at(shown(c).memory,9,7));
  delete floor.exploration.cover;
  floor.objects.push(shape('room',9.5,7.5,2,2,0,{hidden:true}));
  assert(!at(shown(c).memory,9,7));
  floor.exploration.mode='party';
  assert(!shown(c).memory);
  assert(rememberExploration(c));
  assert(floor.exploration.memory.find(m=>m.viewer===null));
  checkInteriors(c);
  floor.exploration.memory[0].tiles.push([0,5,6,'SECRET']);
  assert.throws(()=>checkInteriors(c),/exploration/);
});

test('Saved drafts capture per-party memory once and keep it through SQLite reload and backup',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-survey-'));
  const file=join(dir,'test.sqlite');
  let store;
  try {
    const {plan,floor,entries}=exploreFixture();
    const seed={...createCampaign('Test','Region'),entries,interiors:[plan]};
    floor.exploration={mode:'party',radius:3,movement:'dm',remember:true};
    store=await openStore({file,seed:()=>seed});
    const state=store.read(),c=state.campaigns[0];
    assert(c.interiors[0].floors[0].exploration.memory.length);
    c.interiors[0].floors[0].objects.find(o=>o.entryId==='Scout').x=1.5;
    store.write(state);
    store.close();
    store=await openStore({file});
    assert(at(shown(store.read().campaigns[0]).memory,8,7));
    const backup=store.backup();
    assert.match(backup.file,/backups/);
  } finally {store?.close();await rm(dir,{recursive:true,force:true});}
});

test('Layer visibility, order, opacity, private artwork and combat reservations share a redacted projection',()=>{
  const {c,floor,plan,roster}=exploreFixture();
  const layers=floor.layers=structuredClone(layersOf());
  const tokens=layers.find(l=>l.id==='token');
  tokens.locked=true;tokens.opacity=45;
  floor.exploration={mode:'open',movement:'free',radius:8};
  const art={id:'badge',name:'SECRET label',kind:'token',w:1,h:1,image:'/api/assets/'+'e'.repeat(64)+'.png'};
  c.builderAssets=[art,{...art,id:'secret-art',image:'/api/assets/'+'b'.repeat(64)+'.webp'}];
  floor.objects.find(o=>o.entryId==='Scout').artId='badge';
  c.combat={combatants:[{entryId:'Guard',concealed:true,maskToken:true}],reserves:[{fighter:{entryId:'Guide'}}]};
  const projected=view(c,'Scout'), level=shown(c);
  assert.equal(level.control,undefined);
  assert.deepEqual(projected.entries.map(e=>e.id),['Scout']);
  assert.deepEqual(projected.builderAssets,[{id:'badge',image:art.image}]);
  assert.doesNotMatch(JSON.stringify(projected),/SECRET|secret-art/);
  const scout=level.objects.find(o=>o.entryId==='Scout');
  assert.equal(scout.alpha,.45);
  assert(layerLocked(floor,scout));
  assert.equal(attemptAction(plan,floor,roster,'Scout',scout.id,{action:'move',fromX:8.5,fromY:7.5,x:7,y:7}),null);
  tokens.hidden=true;
  assert(!view(c,'Scout').builderAssets);
  assert(!ordered(floor.objects,floor).some(o=>o.kind==='token'));
  layers.push(layers.splice(layers.findIndex(l=>l.id==='walls'),1)[0]);
  assert.equal(ordered(floor.objects,floor).at(-1).kind,'wall');
  checkInteriors(c);
  c.builderAssets[0].image='https://invalid.invalid/side-channel.png';
  assert.throws(()=>checkInteriors(c),/artwork/);
});

test('Prefabs detach links, preserve relative geometry and reuse editable copies with fresh IDs',()=>{
  const {c,plan,floor}=exploreFixture();
  const items=kit('library',8,7);
  items[1].destination={bid:'elsewhere',fid:'dst',x:3,y:3};
  items[0].layerId='floors';
  items.push(token('Scout',3,4));
  const prefab=makePrefab(items,'Study wing');
  assert(prefab.objects.every(o=>!o.destination&&!o.layerId&&o.kind!=='token'));
  c.prefabs=[prefab];
  const a=stampVariant(prefab), b=stampVariant(prefab);
  assert(a.objects.every(o=>!b.objects.some(t=>t.id===o.id)));
  const placed=positionStamp(a,plan,{x:10,y:7},90);
  assert.equal(placed[0].angle,90);
  assert.equal(placed.length,items.length-1);
  floor.objects.push(...placed);
  for(const mode of ['abandoned','damaged','ruined']) {
    const copy=floorVariant(floor,mode);
    assert(!copy.objects.some(o=>o.kind==='token'||o.toFloor));
    assert(copy.objects.some(o=>o.asset===(mode==='abandoned'?'web':'rubble')));
    plan.floors.push(copy);
  }
  checkInteriors(c);
});

test('Curves and tower walls block rays, archways pierce walls and destroyed pieces no longer block',()=>{
  const plan={width:64,height:64};
  const tower=constructionStroke('tower',{x:10,y:10},{x:22,y:22},plan,'stone');
  assert(tower[0].outline && tower.length>20);
  assert(!clearRay(barriers(tower),{x:16,y:16},{x:25,y:16}));
  const archAtTower=alignOpening(shape('door',22,16,2.4,.65,0,{arch:true}),tower);
  const outside={x:archAtTower.x*2-16,y:archAtTower.y*2-16};
  assert(clearRay(barriers([...tower,archAtTower],'move'),{x:16,y:16},outside));
  for (const reverse of [true,false]) assert(constructionStroke('arc',{x:8,y:9},{x:19,y:9},plan,'oak',reverse).length>4);
  const wall=shape('wall',10,10,8,.35);
  const arch=shape('door',10,10,2,.5,0,{arch:true});
  const from={x:10,y:7}, to={x:10,y:13};
  const shelf={...prop('bookcase',10,10),blocksMove:true,blocksSight:true};
  for(const purpose of ['sight','light','move']) {
    assert(clearRay(barriers([wall,arch],purpose),from,to));
    assert(!clearRay(barriers([shelf],purpose),from,to));
    assert(clearRay(barriers([{...shelf,durability:{hp:0,max:10}}],purpose),from,to));
  }
  const bigStep=constructionStroke('cliff',{x:3,y:9},{x:17,y:17},plan,'stone')[0];
  assert(!walkableStep([bigStep],from,to));
  assert.equal(elevationAt([bigStep],to),10);
  assert(walkableStep([bigStep,{...bigStep,structure:'stairs'}],from,to));
});

test('A visible character below a roof reveals the interior, a rooftop character keeps the roof',()=>{
  const {c,plan,floor}=exploreFixture();
  const [roof]=constructionStroke('roof',{x:6,y:5},{x:10,y:9},plan,'oak');
  floor.objects.push(roof);
  const visible=()=>shown(c).objects.some(o=>o.id===roof.id);
  assert(!visible());
  const scout=floor.objects.find(o=>o.entryId==='Scout');
  scout.elevation=10;
  assert(visible());
  floor.exploration={mode:'party',radius:8,movement:'free'};
  const request={action:'move',fromX:scout.x,fromY:scout.y,x:6.5,y:7.5};
  const roster=new Map(c.entries.map(e=>[e.id,e]));
  assert(attemptAction(plan,floor,roster,'Scout',scout.id,request));
  assert(!attemptAction(plan,floor,roster,'Scout',scout.id,{...request,x:5.5,elevation:0}));
  delete floor.exploration;
  scout.elevation=0;
  scout.hidden=true;
  assert(visible());
});

test('Cross-map landings, two-way returns, coordinate expansion, fog and references move atomically',()=>{
  const {c,plan,floor}=exploreFixture();
  const other=makePlan('blank','Courtyard',40,32).plan;
  c.interiors.push(other);
  const destination={bid:other.id,fid:other.floors[0].id,x:17,y:11};
  const source={bid:plan.id,fid:floor.id,anchorId:'down'};
  connectMaps(c,source,destination,true);
  const passage=floor.objects.find(o=>o.id==='down');
  assert(!passage.toFloor);
  const {anchor}=landing(c,passage);
  assert.deepEqual(anchor.destination,source);
  const extra={...prop('stairs',4,4),destination:{...destination}};
  floor.objects.push(extra);
  const room=other.floors[0];
  room.exploration={mode:'party',radius:5,movement:'ask',remember:true,reveal:[[5,3,7]],cover:[[6,2,3]],memory:[{viewer:null,tiles:[[5,3,7,6]]}]};
  room.template={type:'line',x:8,y:8,endX:10,endY:10,size:2};
  resizeMap(c,other.id,45,38,true,true);
  assert.equal(anchor.x,22);
  assert.equal(anchor.y,17);
  assert.equal(extra.destination.x,22);
  assert.deepEqual(room.exploration.reveal,[[11,8,12]]);
  assert.deepEqual(room.exploration.memory[0].tiles,[[11,8,12,6]]);
  assert.equal(room.template.endY,16);
  travelMaps(c,plan.id,floor.id,'down');
  assert.deepEqual(room.objects.filter(o=>o.entryId).map(o=>o.entryId),['Scout','Guide']);
  assert(floor.objects.find(o=>o.entryId==='Guard'));
  travelMaps(c,other.id,room.id,anchor.id);
  assert(!room.objects.some(o=>o.entryId));
  assert.equal(floor.objects.filter(o=>o.entryId).length,3);
  checkInteriors(c);
  c.interiors.pop();
  assert(unlinkDestinations(c));
  assert(!passage.destination&&!extra.destination);
});

test('Scatter stays on-map and viewport sections preserve exact draw order for large scenes',()=>{
  let state=932;
  const random=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
  const plan={width:512,height:512};
  const list=[];
  for(let i=0;i<80;i++) {
    const point={x:random()*512,y:random()*512};
    list.push(...scatterBrush(point,{radius:12,density:25,scale:.7,group:'grove'},plan,list,random));
  }
  list.push(shape('floor',256,256,512,512));
  assert(list.length>1000);
  for(let i=0;i<20;i++) {
    const x=random()*510,y=random()*510;
    const want=list.filter(o=>{const [l,t,r,b]=bounds(o);return l<=x+50&&t<=y+38&&r>=x&&b>=y;});
    assert.deepEqual(inViewport(list,x,y,x+50,y+38),want);
  }
  const art=customPiece({id:'moss',name:'Moss',kind:'terrain',w:1,h:1},{x:3,y:1});
  assert.equal(art.layer,'terrain');
});
