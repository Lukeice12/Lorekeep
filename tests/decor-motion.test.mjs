import test from 'node:test';
import assert from 'node:assert/strict';
import {effectFor, motionEffects, isMotionAnchor, validMotion} from '../public/interiors/decor-motion.mjs';
import {motionArt} from '../public/interiors/decor-motion-art.mjs';
import {painters} from '../public/interiors/decor-motion-paint.mjs';
import {visibleEmitter} from '../public/interiors/lighting.mjs';
import {catalog, prop, shape} from '../public/interiors/model.mjs';
import {layersOf} from '../public/interiors/construction.mjs';
import {checkInteriors, projectInterior} from '../public/interiors/schema.mjs';

function build(objects) {
  const level = {id:'scene',name:'Atrium',objects};
  const plan = {id:'garden',name:'Garden',width:60,height:60,floors:[level]};
  const campaign = {entries:[],interiors:[plan]};
  const projected = () => projectInterior(campaign,plan.id,level.id).interiors[0].floors[0];
  return {campaign,plan,level,projected};
}

test('every effect can be placed as a dedicated anchor or an override', () => {
  const ids = Object.keys(motionEffects);
  assert.equal(ids.length,34);
  assert.deepEqual(new Set(Object.keys(painters)),new Set(ids));
  assert.equal(new Set(motionArt.map(row => row.draw().body)).size,ids.length);
  const objects=[];
  for (const [i,key] of ids.entries()) {
    assert.equal(typeof painters[key],'function');
    assert.ok(validMotion(key));
    const x=6+i%6*8, y=6+Math.floor(i/6)*8;
    const o = prop('fx-'+key,x,y);
    assert.ok(isMotionAnchor(o));
    assert.ok(catalog.get(o.asset).invisible);
    assert.equal(effectFor(o),key);
    assert.equal(effectFor({...o,motion:'off'}),undefined);
    objects.push(o,{...prop('chair',x,y),motion:key});
  }
  for(const meta of catalog.values()) if (meta.effect) assert.ok(validMotion(meta.effect),meta.id);
  const {campaign,projected}=build(objects);
  checkInteriors(JSON.parse(JSON.stringify(campaign)));
  assert.deepEqual(projected().objects.map(o=>effectFor(o)),ids.flatMap(id=>[id,id]));
});

test('motion respects extinction, night-only, destroyed, hidden, and explicit overrides', () => {
  const lamp=prop('fireplace',10,10);
  assert.equal(effectFor(lamp),'flame');
  assert.equal(effectFor({...lamp,motion:'mist'}),'mist');
  const restricted={...lamp,light:{nightOnly:true}};
  assert.equal(effectFor(restricted,false),undefined);
  assert.equal(effectFor(restricted,true),'flame');
  for(const tweak of [{unlit:true},{motion:'off'},{hidden:true},{destroyed:true},
      {durability:{hp:0,max:10}},{light:{brightness:0}}])
    assert.equal(effectFor({...lamp,...tweak},true),undefined);
  assert.equal(effectFor({...prop('chair',10,10),motion:'clock'}),'clock');
  assert.equal(effectFor({...shape('token',10,10,1,1),motion:'clock'}),undefined);
});

test('projection strips secret emitters, concealed layers, private rooms, and fogged anchors', () => {
  const visible={...prop('fx-leaves',4,4),motion:'petals',note:'Private note'};
  const off={...prop('fireplace',5,4),motion:'off'};
  const hidden={...prop('fx-smoke',4,5),hidden:true};
  const hiddenLayer={...prop('fx-cogs',4,6),layerId:'ground'};
  const room={...shape('room',8,6,4,4,45,{style:'stone'}),hidden:true};
  const inside=prop('fx-clock',8,6);
  const distant=prop('fx-lightning',20,4);
  const {campaign,plan,level,projected} = build([visible,off,hidden,hiddenLayer,room,inside,distant]);
  level.motion=false;
  level.exploration={mode:'manual',radius:8,movement:'dm',reveal:[[4,0,10],[5,0,10],[6,0,10]]};
  level.layers=layersOf().map(l=>({...l,hidden:l.id==='ground'}));
  checkInteriors(campaign);
  const floor=projected();
  assert.equal(floor.motion,false);
  assert.deepEqual(floor.objects.map(o=>o.motion),['petals','off']);
  assert.doesNotMatch(JSON.stringify(floor),/Private note|smoke|clock|cogs|lightning/);
  const seen=visibleEmitter(plan,level,level.exploration.reveal);
  assert.ok(seen(visible));
  assert.ok(!seen(inside));
  assert.ok(!seen(distant));
  assert.ok(!visibleEmitter(plan,level)(inside));
});

test('animation data only accepts known scalar settings', () => {
  const object=prop('fx-clock',8,10);
  const {campaign,level}=build([object]);
  assert.ok(validMotion('off'));
  for(const invalid of ['','toString','__proto__','bogus',true,1,['spin'],null,{private:'secret'}]) {
    assert.equal(validMotion(invalid),false);
    object.motion=invalid;
    assert.throws(()=>checkInteriors(campaign),/decoration animation/);
  }
  delete object.motion;
  level.motion='off';
  assert.throws(()=>checkInteriors(campaign),/floor animation/);
});
