import { $, h, icon, select, opt, check } from './shared.mjs';
import { joinCode } from './table-code.mjs';

export function lobbyCard(info) {
  const {pin,seconds}=info.lobby;
  const code=joinCode(info.origin,pin);
  const local=info.origin.startsWith('http://127.');
  return `<section class="lobby-card" aria-label="Group invitations">
    <div class="lobby-code">
      <div class="row wrap"><span class="caps">${icon('KeyRound',15)} Join code</span>
      ${code?`<small data-code-life>${lifetime(seconds)}</small>`:'<small>Closed to new requests</small>'}</div>
      ${code?`<div class="lobby-copy"><code tabindex="0" aria-label="Join code" data-group-code>${h(code)}</code>
      <button type="button" class="gold" data-room="copyCode">${icon('Copy',16)} Copy code</button></div>
      <small>${local?'This code only works on this computer. Use Host Online for friends elsewhere.':
        'Share this code with your group. In the Lorekeep app, friends choose Join game and enter their name.'}</small>`:
        '<p>Open a new code for your group or send a personal invite.</p>'}
    </div>
    <div class="lobby-options">
      <div class="row wrap">
        <button type="button" data-room="renewCode">${icon('RefreshCw',15)} New code</button>
        ${code?`<button type="button" data-room="lockCode">${icon('Lock',15)} Lock</button>`:''}
      </div>
      <small>You approve each seat. Joined friends stay connected when the code expires.</small>
    </div>
  </section>
  <div class="lobby-queue" aria-live="polite"></div>`;
}
const lifetime=seconds=>seconds>60?'Expires in '+Math.ceil(seconds/60)+' min':'Expires in '+Math.max(1,seconds)+'s';
export function waitingList(root,info) {
  const queue=$('.lobby-queue',root);
  if (!queue || !info.lobby) return;
  const time=$('[data-code-life]',root);
  if (time) time.textContent=lifetime(info.lobby.seconds);
  const {waiting}=info.lobby;
  const mark=waiting.map(r=>r.id).join(',');
  if (queue.dataset.ids===mark) return;
  queue.dataset.ids=mark;
  queue.innerHTML=waiting.length?`<div class="row wrap"><h2>Waiting to join <span>${waiting.length}</span></h2>
   <small>Compare the four digits with each friend before granting access.</small></div>
   ${waiting.map(r=>`<div class="lobby-request" data-request="${h(r.id)}">
     <strong>${h(r.name)}</strong><code>${h(r.match)}</code>
     <button type="button" class="gold" data-room="review" data-id="${h(r.id)}">${icon('UserRoundCog',16)} Review</button>
     <button type="button" data-room="decline" data-id="${h(r.id)}">Decline</button>
   </div>`).join('')}`:'';
}
const roleName=role=>({player:'Player',spectator:'Spectator',dm:'Dungeon Master'})[role];
export function reviewSeat(person,info,campaign,dialog,submit) {
  if (!person) throw Error('This request has ended.');
  const available=campaign.entries.filter(e=>e.type==='character' && !info.members.some(m=>m.characterId===e.id));
  const inactive=info.members.filter(m=>m.role!=='dm' && ['remembered','expired','signed-out'].includes(m.status));
  const label=m=>[m.name,roleName(m.role),campaign.entries.find(e=>e.id===m.characterId)?.name].filter(Boolean).join(' · ');
  dialog('Review join request',`<div class="review-person">
    ${icon('UserRound',23)}<b>${h(person.name)}</b><code>${h(person.match)}</code></div>
    <small>Check that your friend sees these same four digits. A display name alone doesn’t identify them.</small>
    ${inactive.length?select('seat','Seat',opt('','Create a new seat')+inactive.map(m=>opt(m.id,label(m))).join('')):''}
    <div class="stack" data-seat-options>
    ${select('role','Table role',opt('player','Player')+opt('spectator','Spectator')+opt('dm','Dungeon Master'))}
    ${select('characterId','Assigned character',opt('','Let them create or import their own')+available.map(e=>opt(e.id,e.name)).join(''))}
    ${check('remember','Remember this seat for next session',true)}
    <div class="room-warning" data-trust hidden>${icon('Shield',18)}<div>
      <p>Dungeon Masters can see secrets and change or delete campaign content.</p>
      ${check('trusted','I verified this friend and trust them with DM access',false)}
    </div></div></div>
    <small data-seat-note></small>`,v=>submit('admit',{
      id:person.id,seat:v.seat||'',role:v.role,characterId:!v.seat && v.role==='player'?v.characterId:'',
      remember:!!v.remember,trusted:!!v.trusted,
    }),'Approve & join');
  const form=$('dialog[open] form'), {role,seat,characterId,remember,trusted}=form.elements;
  function show() {
    const using=inactive.find(m=>m.id===seat?.value);
    const dm=!using && role.value==='dm';
    $('[data-seat-options]',form).hidden=!!using;
    $('[data-trust]',form).hidden=!dm;
    trusted.required=dm;
    if (!dm) trusted.checked=false;
    remember.closest('label').hidden=dm;
    characterId.closest('label').hidden=role.value!=='player';
    $('[data-seat-note]',form).textContent=using?'Rejoins as '+label(using)+'. Their existing assignment and private rules library stay with this seat. Choose a new seat for a different person.':
      dm?'Only the host can manage access.':role.value==='spectator'?'Spectators can watch the shared scene and public turns.':
      'Players can control their own sheet and see only what you share with them.';
  }
  role.onchange=show;
  if(seat) seat.onchange=show;
  show();
}
