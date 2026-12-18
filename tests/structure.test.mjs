import test from 'node:test';
import assert from 'node:assert/strict';
import { structureArt } from '../public/interiors/art-structure.mjs';
import { materials, interiorMaterials, pathEdges } from '../public/interiors/materials.mjs';
import { outdoorLabels, strokeShape } from '../public/interiors/outdoors.mjs';
import { canLink, catalog, prop, shape, textures } from '../public/interiors/model.mjs';
import { barriers, clearRay } from '../public/interiors/explore.mjs';
import { elevationAt, underRoof, walkableStep } from '../public/interiors/construction.mjs';
import { projectInterior, checkInteriors } from '../public/interiors/schema.mjs';

function build(objects) {
  const level = {id:'test',name:'Roof & hall',objects};
  const plan = {id:'house',name:'Builder',width:80,height:80,floors:[level]};
  const campaign = {entries:[],interiors:[plan]};
  const projected = () => projectInterior(campaign,plan.id,level.id).interiors[0].floors[0];
  return {campaign, level, projected};
}

test('every construction recipe places real, saveable geometry with its public artwork', () => {
  const objects = structureArt.map((row,i) => {
    const o = prop(row.id, 5 + (i % 14) * 5, 5 + Math.floor(i/14)*5, 30);
    assert.ok(catalog.has(o.asset), o.asset);
    assert.equal(o.kind, row.buildKind || 'prop', row.id);
    for (const k of ['structure','blocksSight','blocksMove','cover','elevation','walkable']) assert.equal(o[k],row[k],row.id);
    if (o.kind==='door'||o.structure==='stairs'||o.structure==='roof') assert.ok(canLink(o), row.id);
    if (o.structure==='roof') assert.ok(underRoof(o, {x:o.x,y:o.y}));
    else if (o.structure) {
      assert.equal(o.walkable, true, row.id);
      assert.equal(elevationAt([o], {x:o.x,y:o.y}), o.elevation, row.id);
    }
    return {...o, note:'Private construction detail'};
  });
  assert.equal(objects.length,166);
  const {campaign,projected} = build(objects);
  checkInteriors(JSON.parse(JSON.stringify(campaign)));
  assert.deepEqual(projected().objects.map(o=>o.asset),objects.map(o=>o.asset));
  assert.doesNotMatch(JSON.stringify(projected()), /Private construction detail/);
});

test('rails, windows, columns, wall courses and gates obey movement, sight and light rules', () => {
  const a={x:7,y:8}, b={x:7,y:12};
  for (const meta of structureArt.filter(o=>o.buildKind || o.role==='column')) {
    const o = prop(meta.id,7,10);
    const blocks = (purpose, objects=[o]) => !clearRay(barriers(objects,purpose),a,b);
    assert.equal(blocks('move'),true,meta.id);
    const solid = o.kind!=='window' && o.blocksSight!==false;
    assert.equal(blocks('sight'),solid,meta.id);
    assert.equal(blocks('light'),solid,meta.id);
    if (o.kind==='door') {
      const wall=prop('build-keep-wall',7,10);
      for (const purpose of ['sight','light','move']) {
        assert.ok(blocks(purpose,[wall,o]));
        assert.equal(blocks(purpose,[wall,{...o,doorState:'open'}]),false);
      }
    }
  }
  const balcony = prop('build-box-balcony',7,12);
  assert.equal(walkableStep([balcony],a,b),false);
  assert.equal(walkableStep([balcony,prop('build-fan-stair',7,8)],a,b),true);
});

test('new materials keep the indoor and outdoor palettes separate and save all path borders', () => {
  assert.equal(materials.size,112);
  for (const row of materials.values()) {
    assert.match(row.id,/^[a-z]{1,32}$/);
    assert.equal(textures[row.id],row.label);
    assert.equal(Object.hasOwn(outdoorLabels,row.id),row.outdoor);
    assert.equal(Object.hasOwn(interiorMaterials,row.id),!row.outdoor);
    assert.equal(row.palette.length,4);
    for(const pigment of row.palette) assert.match(pigment,/^[a-f0-9]{6}$/);
  }
  const objects = Object.keys(pathEdges).map((pathEdge,i)=>({
    id:'path'+i, pathEdge, ...strokeShape([[4,4],[12,10],[23,20]],2,'milestone','path'),
  }));
  const {campaign,projected,level} = build(objects);
  checkInteriors(campaign);
  assert.deepEqual(projected().objects.map(o=>o.pathEdge),Object.keys(pathEdges));
  level.exploration = {mode:'manual',radius:8,movement:'dm',reveal:[[5,4,10]]};
  const revealed=projected();
  assert.doesNotMatch(JSON.stringify(revealed), /pathEdge|route|pathWidth/);
  const stripes=revealed.objects.filter(o=>o.roadTrim);
  assert(stripes.some(o=>o.roadTrim.edge==='rail'));
  for(const item of stripes)for(const track of item.roadTrim.lines)for(const [x,y,a,b]of track){
    for(const [u,v]of [[x,y],[a,b]]){
      assert(Math.abs(u)<=item.w/2+1e-6&&Math.abs(v)<=item.h/2+1e-6);
      assert(item.x+u>=4-1e-6&&item.x+u<=10+1e-6&&item.y+v>=5-1e-6&&item.y+v<=6+1e-6);
    }
  }
  objects[0].pathEdge='unknown';
  assert.throws(()=>checkInteriors(campaign),/path edges/);
  objects[0] = shape('wall',4,4,4,.5,0,{asset:'build-prison-window'});
  assert.throws(()=>checkInteriors(campaign),/architecture artwork/);
});
