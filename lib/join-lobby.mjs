import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { codeAlphabet, guestName } from '../public/table-code.mjs';
import { check } from './input.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const nowMs = () => Math.floor(performance.timeOrigin + performance.now());
const newPin = () => Array.from(randomBytes(6), b => codeAlphabet[b & 31]).join('');
const codeLife = 15 * 60_000, requestLife = 5 * 60_000, claimLife = 60_000;

// A room-local waiting list. Tickets are random, held only during a request,
// and independent of the short comparison numbers visible to the host.
export function createLobby(now = nowMs, expireInvite = ()=>{}) {
  const requests = new Map();
  let pin = newPin(), expires = now() + codeLife;
  let reset = 0, attempts = 0;
  function clean(time) {
    if (time >= expires) pin = '';
    for (const [id, row] of requests) if (time >= row.until) {
      if (row.invitation) expireInvite(row.invitation);
      requests.delete(id);
    }
  }
  function status() {
    const time = now();
    clean(time);
    const waiting = [];
    for (const {id,name,match,state,lastSeen} of requests.values()) {
      if (state === 'waiting' && time-lastSeen < 30_000) waiting.push({id,name,match});
    }
    return {pin, seconds:pin ? Math.ceil((expires-time)/1000) : 0, waiting};
  }
  function change(open) {
    const previous=pin;
    pin='';
    if (open) do { pin=newPin(); } while (pin===previous);
    expires = open ? now()+codeLife : 0;
    // Locking the door just after pressing Approve must not race the next
    // poll. Keep confirmed seats available until their short claim deadline.
    for (const [id,row] of requests) if (row.state!=='approved') requests.delete(id);
    attempts=0;
  }
  function request(input) {
    const time=now();
    clean(time);
    if (time>=reset) { reset=time+30_000; attempts=0; }
    check(++attempts<=60,'Too many requests. Wait 30 seconds and try again.',429);
    check(pin && input.pin===pin,'This join code is invalid or has expired. Ask the host for a new code.',401);
    check(guestName(input.name),'Enter a display name of 1–48 characters.');
    check(requests.size<48,'The waiting list is full. Ask the host for a personal invitation.',429);
    let match;
    do { match=String(randomInt(1000,10000)); }
    while ([...requests.values()].some(r=>r.match===match));
    const ticket=randomBytes(32).toString('base64url'), id=randomUUID();
    requests.set(id,{id,key:hash(ticket),match,name:input.name.trim(),state:'waiting',until:time+requestLife,lastSeen:time});
    return {ticket,match};
  }
  function decide(id, grant) {
    const time=now();
    clean(time);
    const row=requests.get(id);
    check(row?.state==='waiting' && time-row.lastSeen<30_000,'That friend is no longer waiting.',409);
    if (grant) {
      // Mint the same one-use credential as a personal invitation. Never
      // return it in the lobby status or let a client choose a role.
      row.invitation=grant(row.name);
      row.state='approved';
    } else row.state='declined';
    row.until=time+claimLife;
  }
  function poll(ticket, cancel=false) {
    const time=now();
    clean(time);
    check(typeof ticket==='string' && /^[A-Za-z0-9_-]{43}$/.test(ticket),'Invalid join request.',400);
    const key=hash(ticket);
    const row=[...requests.values()].find(r=>r.key===key);
    check(row,'This request has ended. Ask the host for the current join code.',410);
    if (cancel || row.state!=='waiting') requests.delete(row.id);
    row.lastSeen=time;
    if (cancel) {
      if (row.invitation) expireInvite(row.invitation);
      return {state:'canceled'};
    }
    return row.state==='approved' ? {state:'approved',invitation:row.invitation} : {state:row.state};
  }
  function close() { change(false); requests.clear(); }
  return {status,change,request,decide,poll,close};
}
