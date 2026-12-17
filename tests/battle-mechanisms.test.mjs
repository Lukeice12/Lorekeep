// Cross the real store boundary. The DM and player clients prepare provisional
// battle events, then the host applies dungeon effects and logs the session.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { applyChanges, changes } from '../public/changes.mjs';
import { adjustHealth } from '../public/adventure.mjs';
import { recordBattle, undoBattle, undoEvent } from '../public/battle.mjs';
import { chargeStep } from '../public/interiors/march.mjs';
import { saveMechanism } from '../public/mechanisms.mjs';
import { openRun, requests, decideRequest, draftRecap } from '../public/session-run.mjs';
import { exploreFixture } from './explore-fixture.mjs';

const floor=c=>c.interiors[0].floors[0];
const object=(c,id)=>floor(c).objects.find(o=>o.id===id);
const scout=c=>object(c,'Scout-token');
const actor=c=>c.combat.combatants[0];
const guard=c=>c.combat.combatants[1];
const moments=(c,kind)=>c.run.timeline.filter(r=>r.kind===kind);
const undo=c=>undoBattle(c,undoEvent(c).id);
async function setup(t,configure) {
  const dir=await mkdtemp(join(tmpdir(),'lorekeep-battle-trigger-'));
  const store=await openStore({file:join(dir,'test.sqlite'),seed:()=>{
    const c=Object.assign(createCampaign('Control room','Bay'),exploreFixture().c);
    c.entries[0].maxHp=24;
    c.combat.combatants=['Scout','Guard'].map((entryId,i)=>({
      id:entryId+'-turn',entryId,name:entryId,ac:13,hp:24,maxHp:24,conditions:[],initiative:17-i,
      focus:i?'':'Lantern',temporary:i?0:2,walkSpeed:30}));
    Object.assign(c.combat,{encounterId:'first',strictTurn:true,strictMovement:true});
    floor(c).exploration={mode:'open',movement:'ask',radius:8};
    openRun(c,'Below the gate');
    configure(c,values=>saveMechanism(c,{bid:'peak',fid:'hall',source:'down',name:'Private mechanism',automatic:true,...values}));
    return c;
  }});
  t.after(async()=>{store.close();await rm(dir,{recursive:true,force:true,maxRetries:3});});
  const read=()=>store.read().campaigns[0];
  const edit=(fn,provisional=true)=>{
    const state=store.read(),before=state.campaigns[0],draft=structuredClone(before);
    fn(draft);
    if (provisional) recordBattle(before,draft);
    const provisionalId=provisional && draft.battleLog?.[0]?.id;
    const edits=JSON.parse(JSON.stringify(changes(state.campaigns,[draft])));
    store.write({revision:state.revision,campaigns:applyChanges(state.campaigns,edits)});
    const saved=read();
    if(provisionalId) assert.equal(saved.battleLog[0].id,provisionalId);
    return saved;
  };
  return {edit,read,store};
}
test('An approved desk move, automatic plate damage and combat undo resolve once across SQLite and sparse edits',async t=>{
  const {edit,read,store}=await setup(t,(c,add)=>{
    scout(c).request={action:'move',fromX:8.5,fromY:7.5,x:5.5,y:9.5};
    add({when:'plate',effect:'harm',amount:6});
    add({when:'leave',effect:'alarm',amount:2});
  });
  const approve=c=>decideRequest(c,requests(c).find(item=>item.kind==='move'),true);
  let c=edit(approve);
  assert.equal(actor(c).hp,20);assert.equal(actor(c).feetMoved,15);
  assert.equal(actor(c).temporary,0);assert.equal(actor(c).focusChecks.length,1);
  assert.equal(c.entries[0].resources.hp,20);assert.equal(scout(c).x,5.5);
  assert.equal(c.mechanisms[0].status,'spent');
  assert.equal(c.battleLog.length,1);assert.equal(c.mechanismLog.length,1);
  assert.equal(moments(c,'Combat').length,1);assert.equal(moments(c,'Dungeon').length,1);
  assert.match(c.battleLog[0].label,/24 → 20/);
  const event=c.battleLog[0].id,damageLog=c.mechanismLog[0].id, before=store.revision();
  assert.throws(()=>edit(approve));assert.equal(store.revision(),before);
  c=edit(undo);
  assert.equal(c.battleLog[0].id,event);assert(c.battleLog[0].undone);
  assert.equal(c.mechanismLog[0].id,damageLog);
  assert.equal(actor(c).hp,24);assert.equal(actor(c).temporary,2);assert.equal(actor(c).focusChecks,undefined);
  assert.equal(actor(c).feetMoved,undefined);assert.equal(c.entries[0].resources,undefined);
  assert.equal(scout(c).x,8.5);assert.equal(requests(c).filter(r=>r.kind==='move').length,1);
  assert.equal(c.mechanisms[0].status,'armed');assert.equal(c.alerts,undefined);
  assert.equal(moments(c,'Rollback').length,1);assert.equal(moments(c,'Combat').length,1);
  assert.equal(moments(c,'Dungeon').length,1);
  assert.equal(draftRecap(c,true),'');
  c=edit(approve);
  assert.equal(actor(c).hp,20);assert.equal(c.battleLog.length,2);
  assert.equal(moments(c,'Combat').length,2);assert.equal(moments(c,'Dungeon').length,2);
  edit(d=>{d.notes='Nothing has moved';});
  assert.equal(read().mechanismLog.length,2);
});
test('Boss defeat and trigger-opened doors roll back together without losing unrelated notes or replaying effects',async t=>{
  const {edit,read}=await setup(t,(c,add)=>{
    Object.assign(object(c,'door'),{doorState:'locked',hidden:true});
    add({source:'Guard-token',when:'defeated',effect:'open',target:'door'});
  });
  const defeat=c=>adjustHealth(guard(c),-24);
  let c=edit(defeat);
  assert.equal(guard(c).hp,0);assert.equal(object(c,'door').doorState,'open');
  assert.equal(c.battleLog.length,1);assert.equal(c.mechanisms[0].status,'spent');
  edit(d=>{object(d,'door').note='A note added after the battle';});
  c=edit(undo);
  assert.equal(guard(c).hp,24);
  assert.equal(object(c,'door').doorState,'locked');assert.equal(object(c,'door').hidden,true);
  assert.equal(object(c,'door').note,'A note added after the battle');
  assert.equal(c.mechanisms[0].status,'armed');
  assert.equal(c.mechanismLog.length,1);assert.equal(moments(c,'Rollback').length,1);
  c=edit(defeat,false); // e.g. a direct DM tool write has no browser event
  assert.equal(c.battleLog.length,2);assert.equal(c.mechanismLog.length,2);
  assert.equal(object(c,'door').doorState,'open');
  edit(d=>{object(d,'door').doorState='closed';});
  assert.throws(()=>edit(undo),/elsewhere/);
  assert.equal(object(read(),'door').doorState,'closed');assert.equal(guard(read()).hp,0);
});
test('An armed repeat plate crossed between endpoints does not fire on the reverse rollback segment',async t=>{
  const {edit}=await setup(t,(c,add)=>add({when:'plate',effect:'harm',amount:6,repeat:true}));
  const move=c=>{
    const f=floor(c), before=f.objects;
    const after=before.map(o=>o.id==='Scout-token'?{...o,x:2.5,y:11.5}:o);
    chargeStep(c.combat,before,after,{playerId:'Scout',entries:c.entries,level:f});
    f.objects=after;
  };
  let c=edit(move);assert.equal(actor(c).hp,20);assert.equal(c.mechanisms[0].status,'armed');
  c=edit(undo);assert.equal(actor(c).hp,24);assert.equal(c.mechanismLog.length,1);
  assert.equal(c.battleLog.length,1);assert.equal(moments(c,'Dungeon').length,1);
  c=edit(move);assert.equal(actor(c).hp,20);assert.equal(c.mechanismLog.length,2);
});
