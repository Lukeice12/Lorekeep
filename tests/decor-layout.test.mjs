import assert from 'node:assert/strict';
import test from 'node:test';
import {prop,shape,ordered,bounds} from '../public/interiors/model.mjs';
import {scatterSets,scatterBrush,makePrefab,stampVariant} from '../public/interiors/workshop.mjs';
import {strokeShape} from '../public/interiors/outdoors.mjs';
import {restylePiece,groupMembers,extendSelection,regroup,detachGroups,alignRows,shiftWithin,snapDecoration,captureStyle,applyStyle}
 from '../public/interiors/decor-layout.mjs';

test('pasting groups and stamping prefab controls never operates the original chest or light',()=>{
  const room=shape('room',10,10,15,12);
  const lamp={...prop('glow-hearth',8,8),groupId:'group-1',furnishedBy:room.id};
  const lever={...prop('chair',7,8),interaction:{kind:'lights',target:'group-1',approval:false}};
  const remote={...prop('chest',7,11),interaction:{kind:'loot',target:'x',approval:true}};
  const letter={...prop('table',12,12),interaction:{kind:'read',title:'Head',text:'Hi',approval:true}};
  const flat=detachGroups([lever,lamp,remote,letter].map(o=>({...o})));
  assert.equal(flat[0].interaction.target,flat[1].groupId);
  assert.notEqual(flat[1].groupId,'group-1');
  assert.equal(lever.interaction.target,'group-1');
  assert.ok(!flat[1].furnishedBy&&!flat[2].interaction);
  assert.deepEqual(flat[3].interaction,letter.interaction);
  assert.ok(!detachGroups([{...lever}])[0].interaction);
  const sample=makePrefab([room,lamp,lever],'Reading nook');
  const first=stampVariant(sample),second=stampVariant(sample);
  for(const stamp of [sample,first,second]){
    assert.equal(stamp.objects[0].id,stamp.objects[1].furnishedBy);
    assert.equal(stamp.objects[1].groupId,stamp.objects[2].interaction.target);
  }
  assert.notEqual(first.objects[1].groupId,second.objects[1].groupId);
});
test('restyling keeps shapes and links while replacement updates a bridge, door and chair correctly',()=>{
  const chair={...prop('chair',1,2,17),note:'one',groupId:'dinner',hidden:true};
  const treated=restylePiece(chair,{wear:'frozen',finish:'brass'});
  for(const k of ['angle','asset','w','h','id','hidden','groupId','note'])assert.equal(chair[k],treated[k]);
  assert.equal(treated.wear,'frozen');
  const bridge=restylePiece(chair,{},'depth-retractable-bridge');
  assert.equal(bridge.walkable,true);assert.equal(bridge.structure,'bridge');
  const plain=restylePiece(bridge,{},'chair');
  assert.ok(!plain.walkable&&!plain.structure&&plain.elevation===undefined);
  assert.equal(restylePiece(chair,{},'build-clay-wall'),null);
  const door={...prop('depth-secret-door',1,1),doorState:'locked',w:3.1};
  const gate=restylePiece(door,{wear:'worn'},'depth-great-gate');
  assert.equal(gate.doorState,'locked');assert.equal(gate.w,door.w);
  const stair={...prop('stairs',4,4),toFloor:'x'};
  assert.equal(restylePiece(stair,{},'chair'),null);
});
test('groups stay independent on duplicate and patterned stamps and stop together at map edges',()=>{
  const a=prop('table',10,10),b=prop('chair',12,10),c=prop('chair',7,10);
  const items=regroup([a,b,c],[a,b],false);
  assert.equal(items[2],c);
  assert.ok(items[0].groupId);
  assert.equal(groupMembers(items[1],items).length,2);
  assert.equal(groupMembers(items[1],items,true).length,1);
  assert.deepEqual([...extendSelection([items[0]],items)],[a.id,b.id]);
  assert.throws(()=>regroup(items,[items[0]],true,o=>o.id===b.id),/Unlock/);
  const copies=detachGroups(structuredClone(items));
  assert.notEqual(copies[1].groupId,items[1].groupId);
  assert.equal(copies[0].groupId,copies[1].groupId);
  const stamp=stampVariant(makePrefab(items,'Test'));
  assert.notEqual(stamp.objects[0].groupId,items[0].groupId);
  assert.equal(stamp.objects[0].groupId,stamp.objects[1].groupId);
  const free=regroup(items,[items[0]],true);
  assert.ok(free.every(o=>!o.groupId));
  const d=shiftWithin(copies,{width:20,height:20},150,-75);
  for(const copy of copies){
    const [x,y,r,b]=bounds({...copy,x:copy.x+d.x,y:copy.y+d.y});
    assert.ok(x>=-1e-6&&y>=-1e-6&&r<=20.000001&&b<=20.000001);
  }
  const aligned=[...alignRows(items,'columns').values()].map(bounds);
  assert.ok(Math.abs((aligned[1][0]-aligned[0][2])-(aligned[2][0]-aligned[1][2]))<.001);
});
test('placement snaps to real surfaces and openings while precision mode bypasses corrections',()=>{
  const o=prop('home-small-plate',13,10);
  const bar=prop('home-bar-short',13,10,90);
  const top=snapDecoration(o,[bar],{snap:true});
  assert.equal(top.onSurface,true);
  assert.equal(top.angle,90);
  assert.equal(ordered([top,bar])[1],top);
  const door=prop('build-barn-door',15.21,11.8);
  const room=shape('room',10,10,10,10);
  const entry=snapDecoration(door,[room],{snap:true});
  assert.equal(entry.x,15);
  assert.equal(Math.abs(entry.angle),90);
  assert.equal(snapDecoration(door,[room],{snap:true,precise:true}),door);
  const style=captureStyle({...o,wear:'frozen',angle:23,note:'secret',hidden:true,light:{radius:55}});
  const other=applyStyle(bar,style);
  assert.deepEqual([other.angle,other.wear,other.note,other.hidden,other.light],[23,'frozen',undefined,undefined,undefined]);
});
test('smart mixes respect roads, rotated rooms, walls and open doorways',()=>{
  const plan={width:60,height:60};
  const road=strokeShape([[30,0],[30,60]],5,'cobble','path');
  const room=shape('room',38,35,8,7,30);
  const wall=shape('wall',20,30,30,.5,90);
  const door=shape('door',30,20,2,.5);
  let seed=19;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const group of Object.keys(scatterSets)){
    const list=scatterBrush({x:30,y:30},{group,radius:20,density:30,scale:.5},plan,[room,road,wall,door],rand);
    assert.ok(list.length,group);
    for(const o of list) {
      assert.ok(Math.abs(o.x-30)>=2.5);
      assert.ok(Math.abs(o.x-20)>.24||Math.abs(o.y-30)>15);
      const x=o.x-38,y=o.y-35;
      assert.ok(Math.abs(x*.866+y*.5)>3.99||Math.abs(y*.866-x*.5)>3.49);
    }
  }
  assert.ok(Object.keys(scatterSets).length>=40);
});
