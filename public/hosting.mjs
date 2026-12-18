import { $, h, btn, icon, input, select, opt, check, mapsOf } from './shared.mjs';
import { request } from './store.mjs';
import { sharingDialog, sharingPanel, separateControls, readySummary } from './host-sharing.mjs';
import { lobbyCard, waitingList, reviewSeat } from './host-lobby.mjs';

export const roomRequest = (payload) => request('/api/room', 'POST', payload);
let cameraOn = '', cameraTimer, cameraStamp, latestCamera;
export function publishCamera(campaignId, scene, position) {
  // A roster lookup can point straight at a secret. Resume following on a
  // deliberate pan or reset, even if the DM zooms in to read a name first.
  if (cameraOn !== campaignId || position.privateFocus) return;
  const {cx,cy,px,zoom,fit}=position;
  const update={campaignId,scene,position:{cx,cy,px,zoom,fit}};
  const stamp=JSON.stringify(update);
  if (stamp===cameraStamp) return;
  cameraStamp=stamp;
  latestCamera=update;
  if (cameraTimer) return;
  cameraTimer=setTimeout(async()=>{
    cameraTimer=null;
    if (cameraOn!==latestCamera.campaignId) return;
    try { await roomRequest({action:'camera',...latestCamera}); }
    catch(error) { if (error.status===409) cameraOn=''; }
  },240);
}
export function scenes(c) {
  const list = [{ name: 'No map shared', value: null }];
  for (const m of mapsOf(c)) list.push({ name: 'Atlas · ' + m.name, value: { type: 'map', mapId: m.id } });
  for (const b of c.interiors || [])
    for (const f of b.floors)
      list.push({
        name: b.name + ' · ' + f.name,
        visibility: ({individual:'Personal sight',party:'Party sight',manual:'Manual reveals'})[f.exploration?.mode] || 'Entire floor',
        value: { type: 'floor', bid: b.id, fid: f.id },
      });
  return list;
}
const currentScene = (options, settings) =>
  String(
    Math.max(
      0,
      options.findIndex((o) => JSON.stringify(o.value) === JSON.stringify(settings?.scene)),
    ),
  );
const sceneInputs = (c, settings, remote) => {
  const options = scenes(c);
  return (
    select(
      'scene',
      'Shared map or floor',
      options.map((o, i) => opt(String(i), o.name + (o.visibility?' · '+o.visibility:''), currentScene(options, settings))).join(''),
    ) +
    check('combat', 'Show shared turns and each player’s own combat HP', settings?.combat) +
    `<small>Only names and descriptions marked shared are in the player codex. Check map art, floor names and labels for spoilers.</small>` +
    (remote
      ? ''
      : input(
          'discord',
          'Discord dice channel · optional',
          settings?.discord,
          'type="url" maxlength="160" placeholder="https://discord.com/channels/…/…"',
        ) +
        '<small>Copy the channel link from Discord. Players can open it and copy Avrae commands. Lorekeep never posts messages.</small>')
  );
};
export async function clipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.readOnly = true;
    temp.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0';
    (document.querySelector('dialog[open]') || document.body).append(temp);
    temp.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      temp.remove();
    }
  }
}
const roleText = (role) => ({dm:'Dungeon Master',player:'Player',spectator:'Spectator'})[role];
const statusText = (m) =>
  m.status === 'active'
    ? Date.now() - m.lastSeen < 18000
      ? 'Online'
      : 'Away'
    : { invited: 'Invited', remembered:'Seat saved', expired: 'Expired', 'signed-out': 'Signed out' }[m.status];
const hostImage = (name, title, copy) =>
  `<div class="table-hero"><div><div class="caps">${h(name)}</div><h2>${h(title)}</h2><p>${h(copy)}</p></div></div>`;
export function mountHosting(root, host) {
  const { campaign: c, remote, dialog, confirm, dismiss, notify, report } = host;
  let info,
    disposed = false,
    loading = false,
    opening = false,
    sequence = 0,
    clock;
  root.innerHTML = '<div class="loading">Checking table…</div>';
  const call = async (action, extras = {}) => roomRequest({ action, campaignId: c.id, ...extras });
  function instructions() {
    const port = info.port || 4174;
    dialog(
      'Connecting your party',
      `<h3>Playing from different houses</h3>
   <p>Choose a scene or leave it hidden. Click <b>Host Online</b>, then <b>Copy code</b>. Send the code to your group privately. In Lorekeep, friends click <b>Join game</b>, enter the code and their name, then click <b>Request to join</b>.</p>
   <p>Open <b>Review</b> and compare the four digits with your friend. Choose their previous seat or assign a new role and character. Click <b>Approve &amp; join</b>. Lock the code after everyone arrives.</p>
   <p>For a direct invitation, click <b>Invite</b> and send one personal link per person. They can paste it into <b>Join game</b> or open it in a browser.</p>
   <p>Cloudflare gives the guest page a temporary HTTPS address. Keep Lorekeep running and click <b>Close table</b> when you finish.</p>
   <p>Players can close the guest window and use <b>Join game → Rejoin last table</b> while their session is active. Signing out ends the session.</p>
   <p>Reopening creates a new address. Share the new code and select a returning player’s saved seat during review, or send a <b>New invitation</b>. Assign a new seat to a different person. A saved seat keeps its private rules library. Players can export their rules under <b>Library → Saved</b> and download private tags in <b>Codex → My private NPC names</b> before you close, then restore them at the new table.</p>
   <h3>Friends on the same network</h3>
   <p>Choose your private network or VPN address and click <b>Open table</b>. Use the group code or personal invitations the same way. Local HTTP is unencrypted.</p>
   <h3>Using a fixed address</h3>
   <p>If everyone already uses the same private VPN, choose that adapter. You can also choose <b>HTTPS via reverse proxy</b> and use a dedicated HTTPS address you control.</p>
   <p>With Tailscale installed and your friends allowed on your network, run this in PowerShell and keep it open during the game.</p>
   <code class="server-command">tailscale serve http://127.0.0.1:${h(port)}</code>
   <p>Enter the HTTPS address it prints, open your table, then share individual links. Close the table after play and stop the command with Ctrl C.</p>
   <a class="sheet-link" href="https://tailscale.com/docs/reference/tailscale-cli/serve" target="_blank" rel="noopener noreferrer">${icon('ArrowUpRight', 16)}Tailscale Serve guide</a>
   <div class="room-warning">${icon('Shield', 18)}<div>Keep this host workspace private. Never route a tunnel to port ${h(location.port || '80')}. Guests who have access to your computer can open the host app.</div></div>`,
    );
  }
  const linkDialog = (data, name) => {
    const link = data.origin + '/#join=' + data.token;
    dialog(
      'Invite ' + name,
      `<div class="invite-seal">${icon('KeyRound', 30)}</div>
   <p>Send this one-time link privately to <b>${h(name)}</b>. They can paste it into <b>Join game</b> in Lorekeep or open it in a browser. Whoever uses it first gets the assigned role.</p>
   ${input('inviteLink', 'Invitation link', link, 'readonly id="invite-link"')}
   ${btn('roomCopy', 'Copy', 'Copy invitation', '', 'gold')}
   <small>Expires in 15 minutes. A replacement link signs this member out and cancels the previous link.</small>
   ${data.origin.startsWith('http://127.') ? '<div class="room-warning">This preview link only works on this computer. Use a private browser window to test it.</div>' : ''}`,
    );
    const button = $('[data-do=roomCopy]');
    button.onclick = async (e) => {
      e.stopPropagation();
      if (await clipboard(link)) button.innerHTML = icon('Check') + 'Copied';
      else {
        $('#invite-link').select();
        button.textContent = 'Select and copy the link';
      }
    };
    $('#invite-link').onclick = (e) => e.target.select();
  };
  const sessionOptions = () => {
    const all = info.interfaces || [];
    const address =
      all.find((i) => i.address.startsWith('100.'))?.address ||
      all.find((i) => i.address !== '127.0.0.1')?.address ||
      '127.0.0.1';
    return (
      select(
        'address',
        'Local network or existing proxy',
        all
          .map((i) =>
            opt(
              i.address,
              i.address === '127.0.0.1' ? 'Preview on this computer' : i.name + ' · ' + i.address,
              address,
            ),
          )
          .join('') + opt('https', 'HTTPS via reverse proxy', address),
      ) + '<div id="connect-note"></div>'
    );
  };
  function onlinePanel() {
    if (remote || info.onlineAvailable === undefined) return '';
    return `<div class="online-host">
      <h2>${icon('Compass',22)} Play from anywhere</h2>
      <p>Share one code with your group. Review who’s joining and choose each person’s role.</p>
      <small>Cloudflare gives your table a temporary address. Friends can also use personal links in the app or a browser.</small>
      ${info.onlineAvailable
        ? '<button type="button" class="gold" data-room="online">'+icon('Link',17)+' Host Online</button>'
        : '<small>On the host PC, run this once in the Lorekeep folder, then refresh.</small><code class="server-command">npm run setup:online</code>'}
      <div class="online-pending" hidden><span role="status">Connecting to Cloudflare…</span>
        <button type="button" data-room="cancelOnline">Cancel</button></div>
      <small class="online-issue" role="alert">${h(info.onlineIssue || '')}</small>
    </div>`;
  }
  function pending(value) {
    const pane = $('.online-pending',root);
    if (!pane) return;
    pane.hidden = !value;
    const online = $('[data-room=online]',root);
    if (online) online.hidden = value;
    $('[data-room=cancelOnline]',root).hidden = !!info.opening && info.opening !== c.id;
    for (const control of root.querySelectorAll('.hosting-columns :is(select,input,button[data-room=submit])'))
      control.disabled = value;
  }
  function describeAddress() {
    const value = $('[name=address]', root)?.value;
    if (!value) return;
    $('#connect-note', root).innerHTML =
      value === 'https'
        ? input(
            'origin',
            'Public HTTPS address',
            '',
            'required type="url" placeholder="https://your-table.example.com"',
          ) +
          `<small>Route this address to <code>http://127.0.0.1:${info.port}</code> using a trusted tunnel or proxy. Keep the host port private.</small>`
        : value === '127.0.0.1'
          ? '<small>Only this computer can join. Test a player link in a private window.</small>'
          : `<div class="room-warning">${icon('Shield', 18)}<div>Local links use unencrypted HTTP. For friends joining from home, choose <b>Host Online</b> above.</div></div>`;
  }
  const findMember = (id) => info.members?.find((m) => m.id === id);
  function memberForm(member) {
    const role = member?.role || 'player';
    const available = c.entries.filter(
      (o) =>
        o.type === 'character' && !info.members.some((m) => m.id !== member?.id && m.characterId === o.id),
    );
    dialog(
      member ? 'Manage ' + member.name : 'Invite a friend',
      (member
        ? ''
        : input(
            'name',
            'Friend’s display name',
            '',
            'maxlength="100" required autofocus placeholder="Rowan"',
          )) +
        select('role', 'Table role', opt('player', 'Player', role) + opt('spectator','Spectator',role) + opt('dm', 'Dungeon Master', role)) +
        '<div class="role-explainer"></div>' +
        select(
          'characterId',
          'Assigned character',
          opt('', 'Let them create their own', member?.characterId) +
            available.map((e) => opt(e.id, e.name, member?.characterId)).join(''),
        ) +
        check('remember','Remember this seat for next session',member?.remember ?? true) +
        (member && role!=='dm' ? separateControls(member,scenes(c)) : '') +
        (member
          ? `<div class="row wrap member-extra">${btn('roomReissue', 'RefreshCw', 'New invitation', member.id)}${btn('roomRemove', 'Trash2', 'Remove access', member.id, 'danger')}</div>`
          : '<small>Each invitation works once. Only you can change roles or remove access.</small>'),
      async (v) => {
        const access = {role:v.role,characterId:v.role==='player'?v.characterId:'',remember:!!v.remember};
        const data = await call(
          member ? 'update' : 'invite',
          member
            ? { id: member.id,...access }
            : { name: v.name,...access },
        );
        info = data;
        dismiss();
        render();
        if (data.token) linkDialog(data, v.name);
        else notify('Access updated');
      },
      member ? 'Save access' : 'Create invitation',
    );
    const selector = $('dialog [name=role]'),
      assignment = $('dialog [name=characterId]');
    function explain() {
      const isDM = selector.value === 'dm';
      $('.role-explainer').innerHTML = isDM
        ? `<div class="room-warning">${icon('Shield', 20)}<div><b>Trusted DM access</b><br>This person can read secrets, edit or delete campaign content and change the player display. Removing access cannot take back information they have seen.</div></div>`
        : selector.value==='spectator' ? '<small>Spectators can watch the shared scene and public turns. They have no character, handouts or editing access.</small>'
        : '<small>Players see shared entries, the published scene and their own sheet. An assigned player can edit that character’s sheet, including a private one.</small>';
      assignment.closest('label').hidden = selector.value!=='player';
      $('dialog [name=remember]').closest('label').hidden = isDM;
      if ($('#seat-scene')) $('#seat-scene').hidden = isDM;
    }
    explain();
    selector.onchange = explain;
    const preview=$('dialog [data-do=roomPreview]'), split=$('dialog [data-do=roomSplit]');
    if (preview) preview.onclick=e=>{
      e.stopPropagation();
      const link='/join.html#preview='+encodeURIComponent(member.id)+'&campaign='+encodeURIComponent(c.id);
      window.open(link,'_blank','noopener,noreferrer');
    };
    if (split) split.onclick=e=>{
      e.stopPropagation();
      const index=$('dialog [name=seatScene]').value;
      run('split',{id:member.id,follow:index==='follow',scene:scenes(c)[+index]?.value}).catch(report);
    };
    for (const action of ['roomReissue', 'roomRemove']) {
      const b = $('dialog [data-do="' + action + '"]');
      if (!b) continue;
      b.onclick = (e) => {
        e.stopPropagation();
        const remove = action === 'roomRemove';
        confirm(
          remove ? 'Remove access?' : 'Replace invitation?',
          remove
            ? 'This member loses access immediately. Their character stays in the party. If they want to keep private saved rules, let them export their library first.'
            : 'The old link and session will stop working. This invitation keeps the same private rules library and character assignment. Give it only to the same person.',
          async () => {
            const data = await call(remove ? 'remove' : 'reissue', { id: member.id });
            info = data;
            dismiss();
            render();
            if (data.token) linkDialog(data, member.name);
          },
          remove ? 'Remove' : 'Replace',
        );
      };
    }
  }
  const memberDetails=new WeakMap();
  function roster() {
    const list=$('#member-list', root);
    if (remote || !list) return;
    waitingList(root,info);
    const members = info.members || [];
    readySummary(root,info);
    $('#member-total', root).textContent =
      members.filter((m) => statusText(m) === 'Online').length + ' online · ' + members.length + (members.length===1?' seat':' seats');
    if (!members.length) {
      if (!$('.room-empty',list))
        list.innerHTML='<p class="room-empty">Share the join code or send a personal invite. Friends can bring a Beyond sheet or use an assigned character.</p>';
      return;
    }
    // Keep focus and pointer targets stable while join requests and member
    // presence refresh in the background. Server order is seat creation order.
    $('.room-empty',list)?.remove();
    const rows=new Map(Array.from(list.children,row=>[row.dataset.id,row]));
    for (const m of members) {
      let row=rows.get(m.id);
      if (row) rows.delete(m.id);
      else {
        row=document.createElement('button');
        row.type='button';
        row.className='member-row';
        row.dataset.room='member';
        row.dataset.id=m.id;
        list.append(row);
      }
      const char=c.entries.find(e=>e.id===m.characterId);
      const status=statusText(m);
      const stamp=JSON.stringify([m.name,m.role,char?.name,m.split!==undefined,status]);
      if (memberDetails.get(row)===stamp) continue;
      memberDetails.set(row,stamp);
      row.innerHTML=`<i>${icon(m.role === 'dm' ? 'Crown' : 'UserRound', 20)}</i>
       <span><b>${h(m.name)}</b><small>${roleText(m.role)}${m.role === 'player' ? ' · ' + h(char?.name || 'No sheet yet') : ''}${m.split!==undefined ? ' · Separate scene' : ''}</small></span>
       <small class="member-state ${status==='Online'?'online':''}">${status}</small>${icon('ChevronRight', 16)}`;
    }
    for (const stale of rows.values()) stale.remove();
  }
  function render() {
    if (disposed) return;
    if (!remote) host.hostLobby?.(info);
    const other = info.running && info.campaignId !== c.id;
    const text = remote
      ? 'You are a co-DM. You can run this campaign and choose what appears on player screens.'
      : info.running
        ? 'Only invited guests can join. Choose what they see and manage each person’s role.'
        : 'Invite friends to play from their own devices. Keep character sheets here and dice rolls in Discord.';
    const title = info.online ? 'Your table is online' : info.running ? 'Table is open' : 'Bring your party together';
    const sceneName = info.running ? scenes(c)[currentScene(scenes(c), info.settings)]?.name : '';
    root.innerHTML = `<article class="wide hosting">
    <div class="page-title"><h1>Play together</h1><div class="row wrap">${host.desktop && !remote ? btn('joinGame','DoorOpen','Join game','','gold') : ''}${!remote && !info.running ? '<button data-room="guide">' + icon('CircleHelp', 17) + 'Connection guide</button>' : ''}${info.running && !other && !remote ? '<button data-room="stop" type="button" class="danger">' + icon('CircleStop') + 'Close table</button>' : ''}</div></div>
    ${
      other
        ? hostImage(
            info.campaignName,
            'Another table is open',
            'Switch to the hosted campaign to manage access, or close its table before opening this one.',
          ) +
          '<button data-room="switch">Open ' +
          h(info.campaignName) +
          '</button>'
        : (info.running && !remote && info.lobby ? lobbyCard(info) : hostImage(c.name, title, text)) +
          `<div class="hosting-columns">
      <section class="panel stack">
       ${
         info.running
           ? remote
             ? `<h2>${icon('Crown')} Co-DM</h2><p>${h(remote.name)} · ${h(c.name)}</p><p>Only the host can assign roles or manage invitations.</p><button data-room="leave">${icon('DoorOpen')} Sign out</button>`
             : `<div class="row wrap"><h2>Members</h2><button class="gold push" data-room="invite">${icon('UserRoundPlus')} Invite</button></div><small id="member-total"></small><div id="member-list"></div>
       ${info.online ? '<div class="online-live"><strong>'+icon('ShieldCheck',18)+' Your table is online</strong><small>Use Invite for a personal link that skips the waiting list. Closing the table ends the Cloudflare connection and all invitations.</small></div>' :
       '<div class="server-address"><small>Guest address</small><code>'+h(info.origin)+'</code><small>'+(info.origin.startsWith('http://127.') ? 'Preview on this computer only.' : 'Share your group code or send personal invitations.')+' Sessions last up to 12 hours and end when the table closes.</small></div>'}`
           : `${onlinePanel()}${sessionOptions()}
       <button type="button" data-room="submit">${icon('Network',17)} Open table</button>
       <div class="access-info"><b>${icon('UserRound', 17)} Player</b><p>Brings a character, checks live stats and sees only shared content.</p>
       <b>${icon('Crown', 17)} Dungeon Master</b><p>Can read secrets, edit this campaign and run encounters. You control access.</p></div>
       <small>One table at a time. Closing it clears all invitations and sessions. Remembered seats need a fresh invitation.</small>`
       }
      </section>
      <section class="panel stack"><h2>${icon('MonitorUp')} Player display</h2>
      ${info.running ? '<div class="room-live"><i></i><span>' + h(sceneName) + '</span></div>' : ''}
      ${sceneInputs(c, info.settings, remote)}
      ${info.running ? `${check('camera','Let players follow my camera',cameraOn===c.id)}
        <small>Only camera positions on published maps are sent. Pan the map, then return here to bring everyone to your latest view.</small>
        <button data-room="bring">${icon('Focus')} Bring everyone to my view</button>` : ''}
      ${info.running ? '<button class="gold" data-room="submit">'+icon('MonitorUp')+' Update display</button>' : ''}
      </section></div>${info.running && !remote ? sharingPanel(info) : ''}`
    }
   </article>`;
    describeAddress();
    pending(!!info.opening);
    roster();
  }
  async function refresh() {
    if (disposed || loading || opening || (info && (document.hidden || $('dialog[open]')))) return;
    const ticket=++sequence;
    loading = true;
    try {
      const data = await call('status');
      if (disposed || ticket!==sequence) return;
      const update = info && info.running === data.running && info.campaignId === data.campaignId &&
        info.opening === data.opening && info.onlineAvailable === data.onlineAvailable &&
        info.onlineIssue === data.onlineIssue && info.origin === data.origin && info.lobby?.pin===data.lobby?.pin;
      const settingsChanged = JSON.stringify([info?.settings,info?.ready]) !== JSON.stringify([data.settings,data.ready]);
      info = data;
      if (!update || settingsChanged) render();
      else if (data.running) {
        host.hostLobby?.(data);
        if (data.campaignId === c.id) roster();
      }
    } catch (error) {
      if (disposed || ticket!==sequence) return;
      root.innerHTML = `<div class="empty"><p>${h(error.message)}</p><button data-room="reload">Try again</button></div>`;
      info = null;
    } finally {
      loading = false;
    }
  }
  async function run(action,fields={}) {
    sequence++;
    info=await call(action,fields);
    dismiss();
    render();
    notify(({split:'Scene updated',handout:'Handout sent',reunite:'Party reunited',ready:'Ready check started',
      decline:'Request declined',admit:'Seat approved',joinCode:fields.open?'New join code ready':'Join code locked'})[action]||'Table updated');
  }
  async function click(e) {
    const b = e.target.closest('[data-room]');
    if (!b || b.disabled) return;
    const k = b.dataset.room;
    if (k === 'reload') return refresh();
    if (k === 'guide') return instructions();
    if (k==='copyCode') {
      const code=$('[data-group-code]',root);
      if (!code) return;
      if (await clipboard(code.textContent)) notify('Join code copied. Send it to your group.');
      else {
        const range=document.createRange();
        range.selectNodeContents(code);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Press Ctrl+C to copy the join code.');
      }
      return;
    }
    if (k==='lockCode' || k==='renewCode') {
      const open=k==='renewCode';
      const change=()=>run('joinCode',{open});
      if (!info.lobby.pin && !info.lobby.waiting.length) return change();
      return confirm(open?'Create a new join code?':'Lock the join code?',
        'The current code and waiting requests will stop working. Friends you approved keep their seats.',change,open?'New code':'Lock');
    }
    if (k==='review') return reviewSeat(info.lobby.waiting.find(r=>r.id===b.dataset.id),info,c,dialog,run);
    if (k==='decline') return run('decline',{id:b.dataset.id});
    if (k === 'cancelOnline') {
      b.disabled=true;
      try { await call('cancelOnline'); }
      finally { b.disabled=false; if (!opening) await refresh(); }
      return;
    }
    if (k === 'invite') return memberForm();
    if (k === 'member') return memberForm(findMember(b.dataset.id));
    if (['endReady','reunite'].includes(k)) return run(k);
    if (['handout','materials','identity','revealGoals','ready'].includes(k))
      return sharingDialog(k,info,c,host,run);
    if (k==='bring') {
      if (!latestCamera || latestCamera.campaignId!==c.id || cameraOn!==c.id)
        return notify('Enable camera sharing and open the map you want everyone to see.');
      const target=scenes(c).find(o=>JSON.stringify(o.value)===JSON.stringify(latestCamera.scene));
      if (!target) return notify('Reopen the map before sharing it.');
      const current=latestCamera;
      return confirm('Bring everyone here?', 'Publish '+target.name+' and move every viewer to this camera position. Separate scenes will be cleared.',
        async()=>{await call('bring',current);dismiss();info=await call('status');render();notify('Party reunited');},'Bring everyone');
    }
    if (k === 'switch') return host.choose(info.campaignId);
    if (k === 'leave') return host.leave();
    if (k === 'stop')
      return confirm(
        'Close this table?',
        'Guests will disconnect and all invitations will expire. Characters and campaign edits stay saved.',
        async () => {
          info = await call('stop');
          cameraOn='';latestCamera=null;cameraStamp=null;
          dismiss();
          render();
        },
        'Close table',
      );
    if (opening || (k !== 'submit' && k !== 'online')) return;
    const online = k === 'online';
    const val = (k) => $('[name=' + k + ']', root)?.value?.trim() || '';
    const options = {
      scene: scenes(c)[+val('scene')].value,
      combat: $('[name=combat]', root).checked,
      discord: val('discord').replace(/\/$/, ''),
    };
    if (!info.running) Object.assign(options, online ? {address:'online'} : { address: val('address'), origin: val('origin') });
    sequence++;
    opening=true;
    if (online) {
      $('.online-issue',root).textContent='';
      pending(true);
    }
    b.disabled = true;
    try {
      info = await call(info.running ? 'publish' : 'start', options);
      if (disposed && !remote && info.running) host.hostLobby?.(info);
      render();
      notify(online ? 'Table online. Copy the join code for your friends.' : 'Table is live');
    } catch (error) {
      if (!online || disposed) throw error;
      if ($('.online-issue',root)) $('.online-issue',root).textContent=error.message;
    } finally {
      opening=false;
      if (online && !disposed) pending(false);
      b.disabled = false;
    }
  }
  const handle = (e) => click(e).catch(report);
  root.addEventListener('click', handle);
  root.addEventListener('change', onchange);
  function onchange(e) {
    if (e.target.name === 'address') describeAddress();
    if (e.target.name === 'camera') {
      cameraOn=e.target.checked?c.id:'';
      cameraStamp=latestCamera=null;
      notify(cameraOn?'Camera sharing enabled. Open a published map.':'Camera sharing stopped');
    }
  }
  refresh();
  clock = setInterval(refresh, remote ? 4500 : 2400);
  return () => {
    disposed = true;
    clearInterval(clock);
    root.removeEventListener('click', handle);
    root.removeEventListener('change', onchange);
  };
}
