import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaign} from '../public/shared.mjs';
import {openRun,finishRun,recordMoment,editDesk,loadScene,moveCard,draftRecap,requests,decideRequest,logSession} from '../public/session-run.mjs';
import {validateLibrary} from '../lib/state.mjs';
import {exploreFixture} from './explore-fixture.mjs';
import {playerView} from '../lib/players.mjs';
import {advanceTime} from '../public/world-clock.mjs';
import {carryParty} from '../public/interiors/explore.mjs';
import {detail} from '../public/records.mjs';
test('one traveller can leave without moving the rest of the party',()=>{
  const {plan,floor,roster}=exploreFixture(), passage=floor.objects.find(o=>o.id==='down');
  const next=carryParty(plan,floor,passage,roster,new Set(['Scout']));
  assert(next.floors[0].objects.some(o=>o.entryId==='Guide'));
  assert(!next.floors[0].objects.some(o=>o.entryId==='Scout'));
  assert(next.floors[1].objects.some(o=>o.entryId==='Scout'));
  assert(!next.floors[1].objects.some(o=>o.entryId==='Guide'));
  assert.throws(()=>carryParty(plan,floor,passage,roster,new Set()));
});
function setup() {
  const x=exploreFixture(), c=Object.assign(createCampaign('World','Bay'),x.c);
  return {...x,c};
}
test('scene order, play history and separate player and private recaps',()=>{
 const {c}=setup();
 const d=editDesk(c);
 d.cards=[{id:'one',name:'One',text:'PRIVATE plot',mapId:'main',choice:''},
   {id:'two',name:'Two',text:'Details',bid:'peak',fid:'hall',choice:'Escape'}];
 moveCard(c,'two','one');
 assert.equal(d.cards[0].id,'two');
 openRun(c,'Day one');
 loadScene(c,'two');
 const before=structuredClone(c);
 advanceTime(c,5);logSession(before,c);
 recordMoment(c,'Note','A discovery',true);
 recordMoment(c,'Note','PRIVATE clue');
 const summary=draftRecap(c,true);
 assert.equal(summary,'A discovery');
 const rec=finishRun(c,summary,draftRecap(c,false),true);
 assert.equal(rec.sessionStats.scenes,1);
 assert.match(rec.notes,/PRIVATE clue/);
 assert.equal(rec.sessionLog.length,5);validateLibrary([c]);
 const view=JSON.stringify(playerView(c,{id:'s',name:'One',characterId:'Scout'},{scene:null,combat:false,discord:''}));
 assert(view.includes('A discovery'));assert(!view.includes('PRIVATE'));
});
test('pre-session notes survive starting, remain in private history and retire before next game',()=>{
 const {c}=setup();
 recordMoment(c,'Note','Hidden promise');
 openRun(c,'Market day');
 assert.match(draftRecap(c,false),/Hidden promise/);
 const session=finishRun(c,'A day in town','',true);
 assert.match(detail(c,session),/Hidden promise/);
 assert.doesNotMatch(detail(c,session,true),/Hidden promise|Private timeline/);
 openRun(c,'Second day');
 assert.doesNotMatch(draftRecap(c,false),/Hidden promise/);
});
test('session inbox rechecks exact move and charges the active combatant',()=>{
 const {c,floor}=setup();floor.exploration={movement:'ask',mode:'party',radius:8};
 c.combat.combatants.push({id:'s',name:'Scout',entryId:'Scout',maxHp:10,hp:10,initiative:12,ac:10,conditions:[]});
 const t=floor.objects.find(o=>o.entryId==='Scout');
 t.request={action:'move',fromX:t.x,fromY:t.y,x:7.5,y:t.y};
 const item=structuredClone(requests(c)[0]);
 t.request.x=6.5;
 assert.throws(()=>decideRequest(c,item,true));
 decideRequest(c,requests(c)[0],true);
 assert.equal(requests(c).length,0);
 assert.equal(c.combat.combatants[0].feetMoved,10);
 validateLibrary([c]);
});
