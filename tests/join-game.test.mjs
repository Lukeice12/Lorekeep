import test from 'node:test';
import assert from 'node:assert/strict';
import { tableServer, display } from './table-fixture.mjs';
import { createLobby } from '../lib/join-lobby.mjs';
import { createAccess } from '../lib/access.mjs';
import { joinCode, parseJoin, tableOrigin } from '../public/table-code.mjs';

const pin='Z3YT8J',token='Ab_r-1'+'X'.repeat(37);
const cloud='https://fire-new-sea.trycloudflare.com';
test('Join accepts group codes, hyphenated or spoken addresses and personal links without a directory service',()=>{
  assert.equal(joinCode(cloud,pin),'fire-new-sea Z3Y-T8J');
  for(const origin of [cloud,'http://127.0.0.1:4174','http://192.168.10.13:4174','http://172.18.25.56:40000',
    'http://100.99.71.1:4174','http://10.12.34.56:8080','https://table.example.org:8443']) {
    assert.equal(tableOrigin(origin),origin);
    assert.deepEqual(parseJoin(' '+joinCode(origin,pin).toLowerCase()+' '),{origin,pin});
    assert.deepEqual(parseJoin('<'+origin+'/#join='+token+'>'),{origin,token});
  }
  assert.deepEqual(parseJoin('Fire new Sea   z3y t8j'),{origin:cloud,pin});
  assert.deepEqual(parseJoin('FIRE-NEW-SEA Z3YT8J'),{origin:cloud,pin});
  for(const value of ['','not a code',false,null,'fire-new-sea 123456','http://10.0.0.2:90/path '+pin,
    'bad.test '+pin,cloud+'/#preview='+token,cloud+'/#join='+token+'X',cloud+'/?q=a#join='+token,
    cloud+'/#join='+token+'\nextra',cloud+'/join.html#join='+token,'127.0.0.1:70000 '+pin,
    ...['http://example.org','https://guest@table.example','https://user:pass@table.example','https://.example.org',
      'https://localhost','https://127.0.0.1','http://8.8.8.8:4174','http://127.1:4174','http://0x7f000001:4174',
      'http://100.63.1.1:4174','http://169.254.169.254:8080','file:///c:/users','javascript:alert(1)',
      'http://10.1.0.1:08080','https://table.example:99999','https://guest.example\\@other.example',
      'https://name.example/#join=x','https://x.example/api/state','https://x.example?x='].map(host=>host+'/#join='+token)])
    assert.equal(parseJoin(value),null,String(value));
});

test('Pending requests expire, stay bounded, and support cancel, reject, retry and code rotation',()=>{
  let t=100;
  const lobby=createLobby(()=>t);
  const original=lobby.status().pin, ask=(name='Guest',code=original)=>lobby.request({name,pin:code});
  for(const name of ['  ','x'.repeat(49),'fake\nDM','\u202eHost',null])assert.throws(()=>ask(name));
  const first=ask(),second=ask();
  assert.notEqual(first.match,second.match);
  assert.throws(()=>lobby.poll(first.match));
  assert.deepEqual(lobby.poll(first.ticket),{state:'waiting'});
  const [a,b]=lobby.status().waiting;
  assert.deepEqual(Object.keys(a).sort(),['id','match','name']);
  lobby.decide(a.id,null);
  assert.deepEqual(lobby.poll(first.ticket),{state:'declined'});
  assert.throws(()=>lobby.poll(first.ticket));
  assert.deepEqual(lobby.poll(second.ticket,true),{state:'canceled'});
  assert.throws(()=>lobby.decide(b.id,()=>token));
  const slow=ask(), [pending]=lobby.status().waiting;
  t+=31000;
  assert.equal(lobby.status().waiting.length,0);
  assert.throws(()=>lobby.decide(pending.id,()=>token));
  lobby.poll(slow.ticket);
  assert.equal(lobby.status().waiting.length,1);
  assert.throws(()=>lobby.decide(pending.id,()=>{throw Error('conflicting assignment');}));
  assert.equal(lobby.poll(slow.ticket).state,'waiting');
  t+=5*60000;
  assert.throws(()=>lobby.poll(slow.ticket));
  const old=ask();
  lobby.change(true);
  assert.notEqual(lobby.status().pin,original);
  assert.throws(()=>ask());
  assert.throws(()=>lobby.poll(old.ticket));
  lobby.change(false);
  assert.throws(()=>ask('A',''));
  assert.equal(lobby.status().pin,'');
  lobby.change(true);
  for(let i=0;i<48;i++)ask('Guest',lobby.status().pin);
  assert.throws(()=>ask('overflow',lobby.status().pin),/full/);
  t+=16*60000;
  assert.deepEqual(lobby.status(),{pin:'',seconds:0,waiting:[]});
});

test('Locking keeps approved seats claimable. Cancellations and timeouts retire only unclaimed credentials',()=>{
  let time=0;
  const now=()=>time, access=createAccess({now}), lobby=createLobby(now,access.expireInvite);
  const campaign={id:'table',entries:[]};
  const members=()=>access.manage(campaign,{action:'list'}).members;
  const approve=name=>{
    const {ticket}=lobby.request({name,pin:lobby.status().pin});
    let token;
    lobby.decide(lobby.status().waiting[0].id,()=>token=access.manage(campaign,{action:'invite',name,role:'player'}).token);
    return {ticket,token,id:members().at(-1).id};
  };
  const first=approve('On time'), second=approve('Canceled'), third=approve('Timed out'), fourth=approve('Reissued');
  const replacement=access.manage(campaign,{action:'reissue',id:fourth.id}).token;
  const waiting=lobby.request({name:'Still waiting',pin:lobby.status().pin});
  lobby.change(false);
  assert.throws(()=>lobby.poll(waiting.ticket));
  assert.equal(lobby.status().pin,'');
  const live=access.redeem(lobby.poll(first.ticket).invitation);
  access.expireInvite(first.token);
  assert.deepEqual(lobby.poll(second.ticket,true),{state:'canceled'});
  assert.throws(()=>access.redeem(second.token));
  time+=60001;
  assert.throws(()=>lobby.poll(third.ticket));
  assert.throws(()=>access.redeem(third.token));
  assert.deepEqual(members().map(m=>m.status),['active','expired','expired','invited']);
  assert.equal(access.redeem(replacement).member.id,fourth.id);
  assert.equal(access.authenticate(live.token).id,first.id);
});

async function host(t) {
  const base=await tableServer();
  t.after(()=>base.close());
  const info=await base.start();
  const admission=(input,headers)=>base.guest('/api/admission',input,null,'POST',headers);
  const ask=(name,extras={})=>admission({action:'request',name,pin:info.lobby.pin,...extras});
  const poll=ticket=>admission({action:'poll',ticket});
  const waiting=async()=> (await base.manage('status')).data.lobby.waiting;
  return {...base,info,ask,poll,waiting,admission};
}
test('Only host approval opens a seat. Session and table data retain the existing player restrictions',async t=>{
  const {info,guest,manage,ask,poll,waiting,admission,store}=await host(t);
  const before=JSON.stringify(store.read());
  assert.equal((await ask('bad',{pin:'wrong'})).status,401);
  assert.equal((await admission({action:'request',pin:info.lobby.pin,name:'bad'},{origin:'https://wrong.test'})).status,403);
  const request=await ask('Moss',{role:'dm',characterId:'a',trusted:true});
  assert.equal(request.status,200);
  assert.equal(request.cookie,undefined);
  assert.deepEqual(Object.keys(request.data).sort(),['match','ticket']);
  const {ticket,match}=request.data;
  const [row]=await waiting();
  assert.equal(match,row.match);
  assert.deepEqual((await manage('waiting')).data,{campaignId:info.campaignId,count:1});
  assert(!JSON.stringify(await waiting()).includes(ticket));
  assert.deepEqual((await poll(ticket)).data,{state:'waiting'});
  assert.equal((await guest('/api/session')).status,401);
  assert.equal((await guest('/api/table')).status,401);
  assert.equal((await guest('/api/join',{token:ticket})).status,401);
  assert.equal((await admission({action:'admit',id:row.id})).status,400);
  assert.equal(before,JSON.stringify(store.read()));
  const approve={id:row.id,role:'player',characterId:'b',remember:true};
  const attempts=await Promise.all([manage('admit',approve),manage('admit',approve)]);
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409]);
  assert(!attempts.find(r=>r.status===200).data.token);
  const replies=await Promise.all([poll(ticket),poll(ticket)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,410]);
  const {data,cookie}=replies.find(r=>r.status===200);
  assert.deepEqual(data,{role:'player'});
  assert(cookie);
  const table=await guest('/api/table',null,cookie);
  assert.equal(table.data.sheet.id,'b');
  assert.doesNotMatch(table.raw,/PRIVATE LORE|Secret Ruler|GM ONLY|SECRET AMULET/);
  assert(!table.raw.includes(info.lobby.pin));
  assert.equal((await guest('/api/state',null,cookie)).status,403);
  assert.equal((await guest('/api/room',{action:'waiting'},cookie)).status,403);
  assert(!JSON.stringify(store.read()).includes(ticket));
  const member=(await manage('status')).data.members[0];
  const rotated=await manage('joinCode',{open:true});
  assert.notEqual(rotated.data.lobby.pin,info.lobby.pin);
  await manage('joinCode',{open:false});
  assert.equal((await guest('/api/session',null,cookie)).status,200);
  await manage('remove',{id:member.id});
  assert.equal((await guest('/api/session',null,cookie)).status,401);
});

test('Rejoin remembered seats, refuse takeover and revoke a still unclaimed invitation',async t=>{
  const {manage,invite,joinSeat,ask,poll,waiting,guest,start}=await host(t);
  const active=await joinSeat(await invite('Hazel','a'));
  const r=await ask('Hazel');
  const [first]=await waiting();
  assert.equal((await manage('admit',{id:first.id,seat:active.id})).status,409);
  assert.equal((await manage('admit',{id:first.id,role:'player',characterId:'a'})).status,409);
  assert.equal((await guest('/api/session',null,active.cookie)).status,200);
  await manage('decline',{id:first.id});
  assert.deepEqual((await poll(r.data.ticket)).data,{state:'declined'});
  await manage('stop');
  const reopened=await start(display);
  const returning=await ask('New display name',{pin:reopened.lobby.pin});
  const [next]=await waiting();
  const accepted=await manage('admit',{id:next.id,seat:active.id,role:'dm',trusted:true});
  assert.equal(accepted.data.members.length,1);
  const joined=await poll(returning.data.ticket);
  assert.deepEqual(joined.data,{role:'player'});
  assert.equal((await guest('/api/table',null,joined.cookie)).data.sheet.id,'a');
  const revoke=await ask('Kestrel',{pin:reopened.lobby.pin});
  const [late]=await waiting();
  const admitted=await manage('admit',{id:late.id,role:'player',characterId:'c'});
  await manage('remove',{id:admitted.data.members.at(-1).id});
  assert.equal((await poll(revoke.data.ticket)).status,401);
});

test('Trusted DM admission requires confirmation and leaves all membership controls with the host',async t=>{
  const {guest,manage,ask,poll,waiting,info}=await host(t);
  const one=await ask('Gale');
  const two=await ask('Breeze');
  const [dm,viewer]=await waiting();
  assert.equal((await manage('admit',{id:dm.id,role:'dm'})).status,400);
  assert.equal((await manage('admit',{id:dm.id,role:'dm',trusted:true})).status,200);
  const {cookie}=await poll(one.data.ticket);
  assert.equal((await guest('/api/state',null,cookie)).status,200);
  const remote=await guest('/api/room',{action:'status'},cookie);
  assert(!remote.data.lobby && !remote.raw.includes(info.lobby.pin));
  for (const action of ['admit','decline','joinCode','waiting'])
    assert.equal((await guest('/api/room',{action,id:viewer.id},cookie)).status,403);
  await manage('admit',{id:viewer.id,role:'spectator'});
  const spectator=await poll(two.data.ticket);
  assert.deepEqual(spectator.data,{role:'spectator'});
  assert.equal((await guest('/api/state',null,spectator.cookie)).status,403);
  assert.equal((await guest('/api/sheet/mine',null,spectator.cookie)).status,403);
});
