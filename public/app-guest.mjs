import { $, h, icon } from './shared.mjs';
import { tableAddress } from './table-code.mjs';

// The desktop guest window serves this screen from the installed app. Only
// guest API calls go to the table. The native shell handles /__lorekeep/
// locally and never gives this window access to the private workspace bridge.
export const inTableApp=document.body.hasAttribute('data-table-app');
const local=(action,method='POST')=>fetch('/__lorekeep/'+action,{method,redirect:'error',cache:'no-store'});
export const returnToApp=()=>local('close').catch(()=>window.close());
const address=()=>tableAddress(location.origin);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const validSeat=me=>me && ['player','spectator','dm'].includes(me.role) &&
  typeof me.id==='string' && typeof me.campaignId==='string' && typeof me.name==='string';

async function exchange(path,body,signal) {
  const response=await fetch(path,{method:body?'POST':'GET',cache:'no-store',redirect:'error',
    headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,
    signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)});
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('unavailable');
  const data=await response.json();
  return {status:response.status,ok:response.ok,data,version:response.headers.get('X-Lorekeep-Guest')};
}

function screen(title,content) {
  document.body.dataset.guest='welcome';
  const root=$('#shell');
  root.innerHTML=`<article class="welcome lobby-gate">
    <div class="welcome-art"><div class="brand"><img src="/mark.svg" width="32" alt=""><b>Lorekeep</b></div></div>
    <div class="stack"><small class="caps">${h(address())}</small><h1>${h(title)}</h1>${content}
    <button class="subtle" type="button" data-return>${icon('DoorOpen',17)} Return to Lorekeep</button></div>
  </article>`;
  $('[data-return]',root).onclick=returnToApp;
  document.title=title+' · Lorekeep';
  return root;
}
function stopped(title,description,retry) {
  const root=screen(title,`<p role="alert">${h(description)}</p>
    ${retry?`<button type="button" class="gold" data-retry>${icon('RefreshCw',17)} Try again</button>`:''}`);
  if(retry) $('[data-retry]',root).onclick=retry;
}
function identifyFailure(status,personal=false) {
  if (status===429) return stopped('Please wait','The waiting list is busy. Try again in a moment or ask the host for a personal invitation.');
  if (status===410) return stopped('Request ended','Your request expired or the host changed the join code. Ask for the current code.');
  if (personal) return stopped('Invitation unavailable','This link has expired, was already used, or was replaced. Try Rejoin last table or ask for a new invitation.');
  return stopped('Check the join code','This code is incorrect, locked or expired. Ask the host for the current code.');
}

async function ask(entry,signal) {
  const sent=await exchange('/api/admission',{action:'request',pin:entry.pin,name:entry.name},signal);
  if (!sent.ok) return identifyFailure(sent.status);
  const {match,ticket}=sent.data;
  if (!/^\d{4}$/.test(match) || !/^[A-Za-z0-9_-]{43}$/.test(ticket)) throw Error('unavailable');
  const root=screen('Waiting for the host',`<p>You’re joining as <b>${h(entry.name)}</b>. Compare these digits with your host over voice or in a private message.</p>
    <div class="app-match" aria-label="Verification number">${h(match)}</div>
    <span class="role-message" role="status">${icon('Clock',16)} Waiting for approval…</span>
    <small>Your request stays open for five minutes. Leave this window open.</small>`);
  const until=Date.now()+6*60_000; // Five minutes to ask and one to claim.
  let live=true;
  const cancel=()=>{
    if(!live) return;
    live=false;
    return fetch('/api/admission',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(2000),
      body:JSON.stringify({action:'cancel',ticket}),redirect:'error',keepalive:true}).catch(()=>{});
  };
  window.addEventListener('pagehide',cancel,{once:true});
  const back=$('[data-return]',root);
  back.textContent='Cancel request';
  back.onclick=async()=>{back.disabled=true;await cancel();returnToApp();};
  let offline=false;
  try {
    while(live && !signal.aborted) {
      await wait(offline?3000:1500);
      if(!live || signal.aborted) return;
      if(Date.now()>until) return identifyFailure(410);
      let reply;
      try {
        reply=await exchange('/api/admission',{action:'poll',ticket},signal);
      } catch {
        if(!live || signal.aborted) return;
        offline=true;
        $('[role=status]',root).textContent='Connection lost. Trying again…';
        // A dropped approval reply may still have installed the session cookie.
        const check=await exchange('/api/session',null,signal).catch(()=>null);
        if(live && check?.ok && validSeat(check.data)) return check.data;
        continue;
      }
      if (!live || signal.aborted) return;
      if (!reply.ok) {
        if (reply.status===410) {
          const check=await exchange('/api/session',null,signal);
          if(!live || signal.aborted) return;
          if(check.ok && validSeat(check.data)) return check.data;
        }
        return identifyFailure(reply.status);
      }
      if (reply.data.state==='declined') return stopped('Request declined','Your host declined this request. Check with them before trying again.');
      if (reply.data.state==='waiting') {
        if(offline) $('[role=status]',root).textContent='Reconnected. Waiting for approval…';
        offline=false;
        continue;
      }
      if (!reply.data.role) throw Error('unavailable');
      const seat=await readSeat(signal);
      if(live) return seat;
    }
  } finally { live=false;window.removeEventListener('pagehide',cancel); }
}
async function readSeat(signal) {
  const result=await exchange('/api/session',null,signal);
  if (!result.ok || !validSeat(result.data)) throw Error('unavailable');
  return result.data;
}

// A freshly registered Cloudflare address can take a few seconds to resolve.
// Retry only the anonymous session check, never replay a seat request or invite.
async function handshake(signal,root) {
  const until=Date.now()+(location.hostname.endsWith('.trycloudflare.com')?40000:0);
  while (!signal.aborted) {
    try {
      const current=await exchange('/api/session',null,signal);
      if (current.status<500) return current;
    } catch { if(signal.aborted) break; }
    if(Date.now()>=until) break;
    $('[role=status]',root).textContent='Waiting for the online table. A new address can take a few seconds to connect…';
    await wait(1800);
  }
  throw Error('unavailable');
}

export async function connectToTable() {
  const entry=await local('start','GET').then(r=>r.json());
  const stop=new AbortController();
  const close=()=>stop.abort();
  window.addEventListener('pagehide',close,{once:true});
  async function connect() {
    const pending=screen('Connecting…','<p role="status">Checking the table and your seat.</p>');
    $('[data-return]',pending).onclick=()=>{close();returnToApp();};
    const {signal}=stop;
    try {
      const current=await handshake(signal,pending);
      let seat=current.ok && validSeat(current.data) ? current.data : null;
      if (!seat && (current.status!==401 || (current.version!=='1' &&
          current.data?.error!=='Your session has ended. Ask the host for an invitation.'))) throw Error('unavailable');
      if (entry.token) {
        const personal=await exchange('/api/join',{token:entry.token},signal);
        if (!personal.ok && !seat) return identifyFailure(personal.status,true);
        if (personal.ok) seat=await readSeat(signal);
        else if (seat) {
          const root=screen('Already connected',`<p>This invitation is unavailable. You still have an active seat as <b>${h(seat.name)}</b>.</p>
            <button type="button" class="gold" data-resume>Resume your seat</button>`);
          $('[data-resume]',root).onclick=()=>location.reload();
          return;
        }
      } else if (entry.pin && !seat) {
        if (current.version!=='1') return stopped('Host update needed','Ask the host to update Lorekeep or send a personal invitation link.');
        seat=await ask(entry,signal);
      } else if (!seat) {
        await local('ended');
        return stopped('Session ended','Your seat is no longer active. Request a seat with the current code or ask for a new invitation.');
      }
      if (!seat || signal.aborted) return;
      await local(seat.role==='dm'?'joined-dm':'joined');
      return seat;
    } catch {
      if(signal.aborted) return;
      return new Promise(resolve=>stopped('Table unavailable',
        'Check the address and your connection. If the host closed or reopened the table, ask for a new code.',
        ()=>resolve(connect())));
    }
  }
  return connect();
}
