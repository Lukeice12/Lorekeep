import { $, h, icon, input } from './shared.mjs';
import { tableOrigin, tableAddress, parseJoin, guestName } from './table-code.mjs';

// Keep only the address of the last successful connection. The separate
// guest profile owns the HttpOnly seat cookie. Never persist the invite.
const recentKey='lorekeep.last-table';
function recent() {
  try {
    const saved=JSON.parse(localStorage.getItem(recentKey));
    if (saved?.until>Date.now()) return tableOrigin(saved.origin);
    if (saved) localStorage.removeItem(recentKey);
  } catch { /* Joining does not depend on writable local storage. */ }
  return '';
}
export function tableMessage(data, notify) {
  if (data.state==='error') return notify('Couldn’t open that table. Check the code or link and try again.');
  const origin=tableOrigin(data.origin);
  if (!origin) return;
  try {
    if (data.state==='joined') localStorage.setItem(recentKey,JSON.stringify({origin,until:Date.now()+12*3600_000}));
    if (data.state==='ended' && recent()===origin) localStorage.removeItem(recentKey);
  } catch { /* The current session still works. */ }
}
export function joinGame(desktop, dialog, dismiss) {
  const last=recent();
  function open(details) {
    desktop.postMessage('join-game:'+JSON.stringify(details));
    dismiss();
  }
  dialog('Join a game',`<div class="game-intro">
    <div>${icon('DoorOpen',25)}<b>Play at a friend’s table</b></div>
    <p>Enter the code your host shared, or paste your personal invitation link.</p>
    </div>
    ${input('joinInput','Join code or invitation link','','autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="430" required autofocus placeholder="e.g. copper-moon-inn K7M-2XP"')}
    ${input('joinName','Your display name','','autocomplete="off" maxlength="48" placeholder="How the host knows you" required')}
    <small data-join-hint></small>
    <div class="room-warning" data-lan-warning hidden>${icon('Shield',18)}<div>Local connections use unencrypted HTTP. Only join a network you trust.</div></div>
    ${last ? `<div class="join-recent"><button type="button" data-rejoin>${icon('RefreshCw',17)}<span><b>Rejoin last table</b><small>${h(tableAddress(last))}</small></span>${icon('ArrowRight',17)}</button>
       <div class="row wrap"><small>Available while your seat is active.</small>
       <button class="subtle push" type="button" data-forget title="Remove this shortcut. Use Sign out at the table to end access.">Forget shortcut</button></div></div>` : ''}`,
    ({joinInput,joinName})=>{
      const parsed=parseJoin(joinInput);
      if (!parsed) throw Error('Enter the complete join code, including the last six characters, or paste your personal invitation link.');
      if (parsed.origin===location.origin) throw Error('Use the guest address from Play together.');
      if (parsed.pin) {
        if (!guestName(joinName)) throw Error('Enter your display name.');
        parsed.name=joinName.trim();
      }
      open(parsed);
    },'Request to join',{cls:'join-game'});
  const form=$('dialog.join-game form');
  const code=form.elements.joinInput, name=form.elements.joinName;
  function showMode() {
    $('.form-error',form).hidden=true;
    const entry=parseJoin(code.value);
    const personal=!!entry?.token || code.value.includes('#join=');
    name.closest('label').hidden=personal;
    name.disabled=personal;
    name.required=!personal;
    $('[data-lan-warning]',form).hidden=!entry?.origin.startsWith('http:');
    $('[data-join-hint]',form).textContent=personal ?
      'This one-time link opens the seat your host assigned to you.' :
      'Your host will see this name and approve your seat. You can compare a four-digit number before joining.';
    $('[type=submit]',form).textContent=personal ? 'Join game' : 'Request to join';
  }
  code.addEventListener('input',showMode);
  name.addEventListener('input',()=>{ $('.form-error',form).hidden=true; });
  showMode();
  const button=$('[data-rejoin]',form);
  if (button) {
    button.onclick=()=>open({origin:last});
    $('[data-forget]',form).onclick=()=>{
      tableMessage({state:'ended',origin:last});
      $('.join-recent',form).remove();
      code.focus();
    };
  }
}
