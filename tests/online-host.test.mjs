import test from 'node:test';
import assert from 'node:assert/strict';
import { tableServer, display } from './table-fixture.mjs';

const origin='https://green-owl-waits.trycloudflare.com';
const open={...display,address:'online'};
const loop=port=>'http://127.0.0.1:'+port;
const unavailable=async port=>assert.rejects(fetch(loop(port),{signal:AbortSignal.timeout(2000)}));

async function setup(t, start, available = true) {
  const calls=[];
  const table=await tableServer(undefined,{available:()=>available,start:async args=>{
    calls.push(args);
    return start(args);
  }});
  t.after(()=>table.close());
  return {...table,calls};
}

test('Online invites use only the isolated guest port, HTTPS origin and secure host-only sessions',async t=>{
  let closes=0;
  const {manage,calls,base,send}=await setup(t,async ()=>({origin,close:async()=>{closes++;}}));
  assert.equal((await manage('status')).data.onlineAvailable,true);
  const started=await manage('start',{...open,origin:base,port:4173,url:base});
  assert.equal(started.status,200);
  assert.equal(started.data.origin,origin);
  assert.equal(started.data.online,true);
  const {port}=calls[0], guest=loop(port);
  assert.notEqual(guest,base);
  assert.equal(port,started.data.port);
  assert.equal((await send(guest,'/api/state',null,null,'GET',{origin})).status,401);
  const invite=await manage('invite',{name:'Rin',role:'player',characterId:'b'});
  const join=async from=>fetch(guest+'/api/join',{method:'POST',headers:{origin:from,'content-type':'application/json'},
    body:JSON.stringify({token:invite.data.token})});
  assert.equal((await join(base)).status,403);
  const joined=await join(origin);
  assert.equal(joined.status,200);
  const header=joined.headers.get('set-cookie');
  assert.match(header,/^__Host-lorekeep=.+; Path=\/; HttpOnly; SameSite=Strict; Max-Age=43200; Secure$/);
  assert.equal((await join(origin)).status,401);
  const read=path=>send(guest,path,null,header.split(';')[0],'GET',{origin});
  const player=await read('/api/table');
  assert.equal(player.data.sheet.id,'b');
  assert.doesNotMatch(player.raw,/GM ONLY|PRIVATE ALIAS|PRIVATE LORE|Secret Ruler/);
  assert.equal((await read('/api/state')).status,403);
  assert.equal((await read('/api/backup')).status,403);
  assert.equal((await send(guest,'/api/room',{action:'start'},header.split(';')[0],'POST',{origin})).status,403);
  assert.equal((await manage('stop')).data.running,false);
  assert.equal(closes,1);
  await unavailable(port);
  await manage('start',open);
  assert.equal((await send(loop(calls[1].port),'/api/table',null,header.split(';')[0],'GET',{origin})).status,401);
  calls[0].onExit();
  assert.equal((await manage('status')).data.running,true);
  calls[1].onExit();
  const status=(await manage('status')).data;
  assert.equal(status.running,false);
  assert.match(status.onlineIssue,/connection ended/);
  await unavailable(calls[1].port);
});

test('Pending connections are inaccessible, cancelable and exclusive. Local play stays available',async t=>{
  const preparing=Promise.withResolvers();
  const {manage,send,calls}=await setup(t,({port,signal})=>new Promise((resolve,reject)=>{
    preparing.resolve(port);
    signal.addEventListener('abort',()=>reject(Error('Canceled')),{once:true});
  }));
  const pending=manage('start',open);
  const port=await preparing.promise;
  assert.equal((await send(loop(port),'/api/table')).status,401);
  assert((await manage('status')).data.opening);
  assert.equal((await manage('start',open)).status,409);
  assert.equal((await manage('cancelOnline',{campaignId:'other'})).status,409);
  assert.equal((await manage('cancelOnline')).data.opening,null);
  assert.equal((await pending).status,409);
  await unavailable(port);
  assert.equal((await manage('start',{...display,address:'127.0.0.1'})).status,200);
  assert.equal(calls.length,1);
});

test('Startup failure or unexpected tunnel origins leave no listener and permit retry',async t=>{
  let fail=true,closes=0;
  const {manage,calls}=await setup(t,async()=>{
    if (fail) throw Error('Could not connect.');
    return {origin:'https://test.trycloudflare.com.invalid',close:async()=>{closes++;}};
  });
  assert.equal((await manage('start',open)).status,503);
  await unavailable(calls[0].port);
  fail=false;
  assert.equal((await manage('start',open)).status,503);
  await unavailable(calls[1].port);
  assert.equal(closes,1);
  assert.equal((await manage('status')).data.running,false);
});
test('Missing helper never downloads anything when a room opens',async t=>{
  const {manage,calls}=await setup(t,async()=>assert.fail(),false);
  assert.equal((await manage('status')).data.onlineAvailable,false);
  assert.equal((await manage('start',open)).status,503);
  assert.equal(calls.length,0);
  assert.equal((await manage('start',{...display,address:'https',origin:'https://group.example.test'})).status,200);
});

