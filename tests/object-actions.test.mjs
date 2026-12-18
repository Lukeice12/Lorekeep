import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,member,scene,book,inspect,submit,table} from './object-actions-fixture.mjs';
import {inspectObject,useObject,approveObject} from '../lib/object-actions.mjs';
import {validateLibrary} from '../lib/state.mjs';
import {requests,decideRequest,openRun} from '../public/session-run.mjs';
import {saveMechanism} from '../public/mechanisms.mjs';
import {editEconomy,account,makeItem,makeAccount,packId} from '../public/economy.mjs';
import {playerView} from '../lib/players.mjs';
import {projectInterior} from '../public/interiors/schema.mjs';
import {attemptAction,sightRoster} from '../public/interiors/explore.mjs';
import {layersOf} from '../public/interiors/construction.mjs';
import {shape,prop} from '../public/interiors/model.mjs';

function build(interaction) {
  const x=fixture(interaction);
  const {c}=x, forms=new Map();
  const view=(m=member)=>playerView(c,m,{scene,combat:false,discord:''});
  const offer=()=>inspectObject(forms,c,member,scene,inspect);
  const run=q=>useObject(forms,c,member,scene,q);
  const use=more=>run(submit(offer(),more));
  const resolve=(q=x.token.request,m=member,s=scene)=>approveObject(c,m,s,{...inspect,requestId:q.id});
  return {...x,view,forms,offer,run,use,resolve};
}
test('only an advertised verb is projected. An approved read delivers only the DM-selected text',()=>{
  const {c,view,token,o,offer,run,resolve}=build();
  openRun(c,'Reading');
  assert.deepEqual(view().scene.interiors[0].floors[0].objects.find(p=>p.id===o.id).interaction,{kind:'read'});
  for(const seat of [{...member,role:'spectator'},{role:'player',id:'other'}])
    assert.doesNotMatch(JSON.stringify(view(seat)),/interaction|Private note|alder/);
  const info=offer();
  assert.doesNotMatch(JSON.stringify(info),/alder|Private note|moon gate/);
  const command=submit(info);
  assert.deepEqual(run(command),{pending:true});
  assert.throws(()=>run(command));
  validateLibrary([JSON.parse(JSON.stringify(c))]);
  const pending=requests(c)[0];
  assert.match(pending.label,/Read a letter/);
  assert.throws(()=>decideRequest(c,pending,true));
  assert.doesNotMatch(JSON.stringify(view()),/Private|alder|moon gate|stamp|answer|requestId/);
  const prior=token.request;
  assert.deepEqual(resolve().read,{title:book.title,text:book.text});
  assert.equal(token.request,undefined);
  assert.throws(()=>resolve(prior));
  assert.equal(c.run.timeline[0].kind,'Interaction');
  assert.equal(c.run.timeline[0].shared,false);
  assert.doesNotMatch(JSON.stringify(c.run.timeline),/alder/);
  run(submit(offer()));
  decideRequest(c,requests(c)[0],false);
  assert.equal(token.request,undefined);
});
test('requests and approvals fail closed for altered rules, geometry, sight, links, actor, role and scope',()=>{
  const {c,level,hero,o,token,offer,forms,use,resolve}=build();
  for(const q of [{...inspect,tokenId:'bard-token'},{...inspect,request:{...inspect.request,objectId:'missing'}},
    {...inspect,request:{...inspect.request,fromX:5}},{...inspect,request:{...inspect.request,amount:100}}])
    assert.throws(()=>inspectObject(forms,c,member,scene,q));
  for(const k of ['locked','hidden'])for(const row of [o,token]){row[k]=true;assert.throws(offer);delete row[k];}
  level.exploration.movement='dm';assert.throws(offer);
  assert.doesNotMatch(JSON.stringify(projectInterior(c,'house','hall',member)),/interaction/);
  level.exploration.movement='ask';use();
  const pending=token.request;
  assert.throws(()=>resolve(pending,{...member,id:'other'}));
  assert.throws(()=>resolve(pending,{...member,role:'spectator'}));
  assert.throws(()=>resolve(pending,{...member,characterId:'Bard'}));
  assert.throws(()=>resolve(pending,member,{...scene,fid:'attic'}));
  for(const [row,key,value] of [[level.exploration,'movement','free'],[level.exploration,'movement','dm'],[hero,'visible',false],
    [o,'x',9],[o,'locked',true],[o,'hidden',true],[o.interaction,'text','Swapped'],[token,'x',5],[token,'locked',true]]) {
    const old=row[key];row[key]=value;assert.throws(()=>resolve(),key);
    if(old===undefined)delete row[key];else row[key]=old;
  }
  for(const barrier of [shape('wall',6.75,7,3,.3,90),shape('window',6.75,7,3,.3,90),
    shape('door',6.75,7,3,.3,90),shape('room',7.5,7,1,1,0,{hidden:true})]){
    level.objects.push(barrier);assert.throws(()=>resolve());level.objects.pop();
  }
  level.layers=layersOf().map(l=>({...l,locked:l.id==='prop'}));
  assert.throws(()=>resolve());delete level.layers;
  level.exploration.mode='individual';level.exploration.cover=[[7,7,8]];
  assert.throws(()=>resolve());delete level.exploration.cover;
  c.combat.strictTurn=true;c.combat.combatants=[{entryId:'Bard'}];c.combat.turn=0;
  assert.throws(()=>resolve());c.combat.combatants=[];
  assert.ok(resolve().read);
});
test('attempts cannot alter a fee, effect, seat, duplicate a use or supply a roll',()=>{
  for(const field of [{choice:'heal'},{amount:100},{target:'hero:Ranger'},{total:9999},{answer:'X'},{characterId:'Bard'}]) {
    const {offer,run}=build({kind:'sit',approval:false});
    assert.throws(()=>run(submit(offer(),field)));
  }
  const {c,token,level,plan,hero,o,use,run,offer,view}=build({kind:'sit',approval:false});
  use();assert.equal(token.seated,o.id);
  const projected=view().scene.interiors[0].floors[0].objects.find(p=>p.id===token.id);
  assert.equal(projected.sitting,true);assert.ok(!projected.seated);
  use();assert.ok(!token.seated);
  use();
  const moved=attemptAction(plan,level,sightRoster(c),hero.id,token.id,{action:'move',x:5,y:7,fromX:6,fromY:7});
  assert.equal(moved.find(p=>p.id===token.id).seated,undefined);
  use();
  o.interaction={kind:'heal',amount:3,uses:1,approval:false};
  const command=submit(offer());run(command);
  assert.equal(hero.resources.hp,12);assert.equal(o.interaction.uses,0);
  assert.throws(()=>run(command));assert.throws(offer);
  o.interaction={kind:'rest',approval:false};
  hero.resources.focus='Holding';
  use({choice:'short'});assert.equal(hero.resources.focus,'');assert.equal(hero.resources.hp,12);
  use({choice:'long'});assert.equal(hero.resources.hp,20);
  o.interaction={kind:'play',sound:'bells',approval:false};
  use();assert.equal(c.atmosphere.sound,'bells');
  o.interaction={kind:'quest',target:'q',approval:false};
  const quest={id:'q',type:'quest',name:'Private quest',visible:false,tags:[],summary:'',notes:'',secret:'',
    status:'Active',objectives:[{text:'Private goal',done:false}]};
  c.entries.push(quest);assert.doesNotMatch(JSON.stringify(offer()),/Private/);
  use();assert.equal(quest.status,'Completed');assert.throws(offer);
  validateLibrary([c]);
});
test('push checks swept footprint and group switch excludes concealed, locked or broken lights',()=>{
  const {level,o,use}=build({kind:'push',approval:false});
  o.h=o.w=1;
  for(const block of [shape('wall',8.3,7.3,1,.1,90),prop('chair',8.5,7),shape('door',8.2,7,1,.1,90)]){
    level.objects.push(block);assert.throws(()=>use());level.objects.pop();
  }
  level.exploration.mode='individual';level.exploration.cover=[[7,8,9]];
  assert.throws(()=>use());delete level.exploration.cover;
  use();assert.equal(o.x,8.5);
  o.x=7.5;o.interaction={kind:'lights',target:'lamps',approval:false};
  const lights=Array.from({length:5},(_,i)=>({...prop('lantern',2+i,4),groupId:'lamps'}));
  lights[2].locked=true;lights[3].hidden=true;lights[4].durability={hp:0,max:10};
  level.objects.push(...lights);
  use();assert.deepEqual(lights.map(p=>!!p.unlit),[true,true,false,false,false]);use();
  assert.deepEqual(lights.map(p=>!!p.unlit),[false,false,false,false,false]);
});
test('mechanisms reuse server progression, key consumption, investigation checks and review for sensitive effects',()=>{
  const {c,o,level,offer,use,resolve,view}=build();
  const door=shape('door',10,7,2,.4,0,{doorState:'locked'});
  level.objects.push(door);
  const link=(when,extra={})=>{
    const trigger=saveMechanism(c,{...scene,source:o.id,target:door.id,name:'Private puzzle',when,
      effect:'open',automatic:true,answer:'Moon, Star',note:'Private answer',...extra});
    o.interaction={kind:when,approval:false,target:trigger.id};
    assert.doesNotMatch(JSON.stringify(view()),/Private|Moon|Star/);
    return trigger;
  };
  const puzzle=link('puzzle');
  use({answer:'Star'});assert.equal(puzzle.progress,0);
  use({answer:'Moon'});assert.equal(puzzle.progress,1);assert.equal(door.doorState,'locked');
  use({answer:'Star'});assert.equal(door.doorState,'open');assert.throws(offer);
  link('lock',{effect:'lock',answer:'Private key',consume:true});
  editEconomy(c,d=>account(d,packId('Ranger')).items.push(makeItem('Private key')));
  assert.ok(use().pending);resolve();assert.equal(door.doorState,'locked');
  assert.equal(account(c,packId('Ranger')).items.length,0);
  link('search',{dc:1});
  assert.match(use().message,/Investigation/);assert.equal(door.doorState,'open');
  door.hidden=true;
  link('use',{effect:'show'});assert.ok(use().pending);assert.ok(door.hidden);
  resolve();assert.equal(door.hidden,false);
  validateLibrary([c]);
});
test('a guest switch feeding automatic downstream reveals still needs a specific DM approval',()=>{
  const {c,o,level,use,resolve}=build();
  const door=shape('door',10,7,2,.4,0,{doorState:'locked'});
  const secret={...prop('chest',11,7),hidden:true};
  level.objects.push(door,secret);
  const lever=saveMechanism(c,{...scene,source:o.id,target:door.id,name:'Latch',when:'use',effect:'open',automatic:true});
  const after=saveMechanism(c,{...scene,source:door.id,target:secret.id,name:'Cache',when:'door',effect:'show',automatic:true});
  o.interaction={kind:'use',target:lever.id,approval:false};
  assert.ok(use().pending);
  assert.equal(door.doorState,'locked');
  assert.ok(secret.hidden);
  after.target=o.id;
  assert.throws(()=>resolve(),'a retargeted chain needs fresh approval');
});
test('crafting spends only the own pack. Shops and loot still require a matching open, reachable Treasury account',()=>{
  const {c,o,hero,use,offer,run}=build();
  const recipe=makeItem('Secret ink',20,1,'Gear',0,{material:'Gum',required:2,fee:10,alias:'Vial',secret:'Private ink'});
  const pack=packId(hero.id);
  editEconomy(c,d=>{
    d.economy.catalog.push(recipe);
    account(d,pack).items.push(makeItem('Gum',1,4,'Material'));
    account(d,pack).balance=50;
  });
  o.interaction={kind:'craft',approval:false,target:recipe.id};
  const info=offer();assert.match(info.detail,/2 × Gum/);assert.doesNotMatch(info.detail,/Private|Secret/);
  recipe.fee=20;assert.throws(()=>run(submit(info)));
  recipe.fee=10;use();assert.equal(account(c,pack).balance,40);
  assert.equal(account(c,pack).items.find(p=>p.name==='Gum').quantity,2);
  assert.ok(account(c,pack).items.find(p=>p.alias==='Vial'));
  for(const kind of ['shop','loot']){
    const shop=makeAccount(kind==='shop'?'merchant':'chest','Sale',{planId:'house',floorId:'hall',propId:o.id});
    c.economy.accounts.push(shop);
    o.interaction={kind,approval:false,target:shop.id};
    assert.throws(offer);shop.open=true;assert.equal(use().market,shop.id);
    shop.propId='other';assert.throws(offer);
  }
  validateLibrary([c]);
});
test('live table rechecks assignments and split scenes, keeps results seat-private, and blocks repeats',async t=>{
  const {c}=fixture();
  const {close,store,origin,start,manage,guest,call}=await table(c);
  t.after(close);
  const issue=async (role,characterId)=>{
    const grant=await manage('invite',{role,characterId,name:characterId||'Observer'});
    assert.equal(grant.status,200,JSON.stringify(grant.data));
    const joined=await guest('/api/join',{token:grant.data.token});
    assert.equal(joined.status,200);
    return {id:grant.data.members.find(m=>m.name===(characterId||'Observer')).id,cookie:joined.cookie};
  };
  const ranger=await issue('player','Ranger'), bard=await issue('player','Bard'), watch=await issue('spectator','');
  const player=(body,user=ranger)=>guest('/api/move',body,user.cookie);
  const view=(user=ranger)=>guest('/api/table',undefined,user.cookie);
  const current=()=>store.read().campaigns[0].interiors[0].floors[0];
  const pending=()=>current().objects.find(o=>o.id===inspect.tokenId).request;
  const decision=q=>manage('approveObject',{...inspect,requestId:q.id});
  for(const other of [bard,watch])assert.equal((await player(inspect,other)).status,403);
  const ask=async()=>{
    const challenge=await player(inspect);
    assert.equal(challenge.status,200,JSON.stringify(challenge.data));
    const payload=submit(challenge.data);
    const response=await player(payload);
    assert.deepEqual(response.data,{pending:true});
    assert.equal((await player(payload)).status,403);
    return pending();
  };
  const q=await ask();
  assert.doesNotMatch(JSON.stringify((await view()).data),/alder|Private note|Private sheet|stamp|moon gate/);
  assert.equal((await guest('/api/room',{action:'approveObject',requestId:q.id},ranger.cookie)).status,403);
  assert.equal((await manage('update',{id:ranger.id,role:'spectator',characterId:''})).status,200);
  assert.equal((await decision(q)).status,409);
  assert.equal((await player(inspect)).status,403);
  assert.doesNotMatch(JSON.stringify((await view()).data),/objectReply|interaction|alder/);
  assert.equal((await manage('update',{id:ranger.id,role:'player',characterId:'Ranger'})).status,200);
  assert.equal((await manage('split',{id:ranger.id,scene:{...scene,fid:'attic'}})).status,200);
  assert.equal((await decision(q)).status,409);
  await manage('reunite');
  const write=fn=>{
    const draft=store.read();fn(draft.campaigns[0].interiors[0].floors[0]);
    store.write(draft);
  };
  write(f=>f.objects.find(o=>o.id==='target').locked=true);
  assert.equal((await decision(q)).status,409);
  write(f=>delete f.objects.find(o=>o.id==='target').locked);
  const accepted=await decision(q);
  assert.equal(accepted.status,200,JSON.stringify(accepted.data));
  assert.equal((await decision(q)).status,409);
  for(const other of [watch,bard]) assert.doesNotMatch(JSON.stringify((await view(other)).data),/alder|objectReply|moon gate/);
  const choice=(await view()).data;
  assert.equal(choice.objectReply.read.text,book.text);
  assert.doesNotMatch(JSON.stringify(choice.scene),/alder|moon gate/);
  assert.ok(!(await view()).data.objectReply);
  const stale=await ask();
  assert.equal((await guest('/api/logout',{},ranger.cookie)).status,200);
  assert.equal((await decision(stale)).status,409);
  assert.equal((await player(inspect)).status,401);
  assert.equal((await manage('stop')).status,200);
  const resumed=await start();
  assert.equal(resumed.status,200);
  assert.equal((await decision(stale)).status,409);
  const reissue=await manage('reissue',{id:ranger.id});
  assert.equal(reissue.status,200);
  const joined=await call(resumed.data.origin,'/api/join',{token:reissue.data.token});
  assert.equal(joined.status,200);
  assert.equal((await decision(stale)).status,200);
  assert.ok(!pending());
});
