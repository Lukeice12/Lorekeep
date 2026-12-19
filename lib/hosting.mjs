// An opt-in listener with no path to the host HTTP router, local assistant or library administration.
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { once } from 'node:events';
import { isDeepStrictEqual } from 'node:util';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { createAccess } from './access.mjs';
import { createLobby } from './join-lobby.mjs';
import { guestModule } from './guest-assets.mjs';
import { battleMaps } from './battle-map.mjs';
import {companionCatalog} from './sheet-companions.mjs';
import {sheetLibrary,libraryLimit} from './sheet-library.mjs';
import { saveBuild } from './character-builder.mjs';
import { playSheet, sheetWindow } from './hero-actions.mjs';
import { portraitBodyLimit } from './portraits.mjs';
import { attemptAction, sightRoster } from '../public/interiors/explore.mjs';
import { inspectObject, useObject, approveObject } from './object-actions.mjs';
import { marketAction } from '../public/economy.mjs';
import { changes } from '../public/changes.mjs';
import { recordBattle } from '../public/battle.mjs';
import { guestSharing, receives } from './sharing.mjs';
import { checkMarketApproval, cameraCommand, seatSettings, pruneRoom, rememberSeats, membersOf,
  readyAnswer, reportSeats, roomControl } from './room-controls.mjs';
import { chargeStep } from '../public/interiors/march.mjs';
import { playerRolls, submitRoll } from '../public/rolls.mjs';
import { check, isObject, InputError, checkRevision } from './state.mjs';
import { allowedImages, playerView, digest, updateSheet, publishedScene, settingsFor } from './players.mjs';
import { quickTunnelAvailable, startQuickTunnel } from './quick-tunnel.mjs';

const loop = '127.0.0.1';
const privateIP =
  /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/;
export function interfaces() {
  const all = [{ address: loop, name: 'This computer' }];
  for (const [name, rows] of Object.entries(networkInterfaces())) {
    for (const { family, address, internal } of rows || [])
      if (
        family === 'IPv4' &&
        !internal &&
        privateIP.test(address) &&
        !all.some((r) => r.address === address)
      )
        all.push({ address, name });
  }
  return all;
}
function httpsOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {}
  check(
    url?.protocol === 'https:' &&
      url.origin === value.replace(/\/$/, '') &&
      url.hostname.includes('.') &&
      url.hostname !== loop,
    'Enter only the public HTTPS origin, without a path.',
  );
  return url.origin;
}
const publicFile =
  /^\/(?:(?:[a-z-]+\/)?[a-zA-Z0-9._-]+\.(?:css|mjs)|fonts\/[\w-]+\.woff2|art\/(?:people|floors|keep|monsters|kin|animals|wonders|homestead|lineages|prop-sheet|decor-\d{1,2}|scenes)\.png|mark\.svg)$/;
const quickTunnel = { available: quickTunnelAvailable, start: startQuickTunnel };
export function createHosting(store, root, http, port = 4174, tunnel = quickTunnel) {
  const { body, method, serveFile, json, headers } = http;
  let active = null,
    opening = null,
    onlineIssue = '',
    shuttingDown = false;
  function shutdown() {
    shuttingDown = true;
    opening?.cancel.abort();
    stop();
  }
  function closeListener(room) {
    if (!room.server?.listening) return;
    room.server.close();
    room.server.closeAllConnections();
  }
  function stop(room = active) {
    if (!room || room.closing) return room?.closing;
    if (active === room) active = null;
    room.lobby.close();
    room.access.clear();
    room.views.clear();
    if (!room.tunnel) return closeListener(room);
    // Revoke access immediately but reserve this ephemeral socket until the
    // forwarding process has exited. No later table inherits its connection.
    room.server.closeAllConnections();
    room.closing = room.tunnel.close().then(() => closeListener(room));
    return room.closing;
  }
  const idle = () => ({
    running: false, interfaces: interfaces(), port,
    onlineAvailable: tunnel.available(),
    opening: opening?.online ? opening.campaignId : null,
    onlineIssue,
  });
  function snapshot(room) {
    // Share only the immutable read snapshot between requests. Writers work on a clone.
    if (room.cache?.state.revision === store.revision()) return room.cache;
    const state = store.read();
    room.access.prune(state.campaigns);
    const campaign = state.campaigns.find((c) => c.id === room.campaignId);
    if (!campaign) {
      stop();
      throw new InputError('The hosted campaign is no longer available.', 410);
    }
    if (room.settings.scene && !publishedScene(campaign, room.settings.scene)) {
      // A removed floor cannot silently switch initiative to an unrestricted view.
      if (room.settings.scene.type === 'floor') room.settings.combat = false;
      room.settings.scene = null;
    }
    pruneRoom(room,campaign);
    const fingerprint = digest(campaign);
    const rev = (room.cache?.rev || 0) + (room.cache?.fingerprint === fingerprint ? 0 : 1);
    room.cache = { state, campaign, fingerprint, rev };
    return room.cache;
  }
  // Prune immediately when a campaign, character or current scene is removed.
  function changed() {
    if (active) {
      try {
        snapshot(active);
      } catch {
        stop();
      }
    }
  }
  function checkMarket(data, base) {
    if (!Array.isArray(data?.campaigns)) return;
    // The local sparse write already read this revision from SQLite.
    // A hosted table always uses its live snapshot and seat permissions.
    const previous = active ? snapshot(active).state : base ?? store.read();
    if (previous.revision!==data.revision) return;
    for (const old of previous.campaigns) if (old.economy?.requests?.some(r=>r.status==='Pending' && r.scene))
      checkMarketApproval(active?.campaignId===old.id ? active : null,old,data.campaigns.find(c=>c?.id===old.id));
  }
  function report(room, c, payload) {
    // Retire unclaimed approvals before reading the matching seat statuses.
    const lobby=room.lobby.status();
    const roster = room.access.transaction(() => {
      const info=room.access.manage(c,payload);
      if (['invite','update','remove'].includes(payload.action)) rememberSeats(room,c,store);
      if (['update','remove','reissue'].includes(payload.action)) {
        room.views.delete(payload.id);
        room.objectForms.delete(payload.id);
        room.objectReplies.delete(payload.id);
        room.ready?.answers.delete(payload.id);
        if (payload.action!=='reissue') room.split.delete(payload.id);
      }
      return reportSeats(room,c,info);
    });
    return {
      running: true,
      port: room.server.address().port,
      campaignId: c.id,
      campaignName: c.name,
      online: room.online,
      origin: room.origin,
      lobby,
      settings: room.settings,
      ...roster,
    };
  }
  function reviewObject(room, command) {
    const {state,campaign}=snapshot(room);
    const floor=campaign.interiors?.find(p=>p.id===command.bid)?.floors.find(f=>f.id===command.fid);
    const token=floor?.objects.find(o=>o.id===command.tokenId);
    const request=token?.request;
    const player=membersOf(room,campaign).find(m=>m.id===request?.seat);
    check(command.campaignId===campaign.id&&player?.status==='active'&&player.role==='player'&&
      player.characterId===token.entryId&&request.action==='interact'&&request.id===command.requestId,
      'This request or seat has changed. Decline the request if the player is no longer available.',409);
    const scene=seatSettings(room,player).scene;
    const next=structuredClone(state);
    const draft=next.campaigns.find(c=>c.id===campaign.id);
    let reply;
    try { reply=approveObject(draft,player,scene,command); }
    catch { throw new InputError('The object, route, rules or required resources have changed. Decline this request and try again.',409); }
    recordBattle(campaign,draft);
    store.write(next);
    room.objectReplies.set(player.id,{id:request.id,actor:player.characterId,token:token.id,
      object:request.objectId,scene,reply,until:Date.now()+60000});
    return {ok:true};
  }
  async function host(payload, signal) {
    check(!shuttingDown, 'The host is shutting down.', 503);
    check(isObject(payload), 'Send a table action.');
    if (payload.action === 'waiting') {
      return active ? {campaignId:active.campaignId,count:active.lobby.status().waiting.length} : {count:0};
    }
    if (payload.action === 'status') {
      if (!active) return idle();
      const { campaign } = snapshot(active);
      return report(active, campaign, { action: 'list' });
    }
    if (payload.action === 'cancelOnline') {
      check(opening?.online && opening.campaignId === payload.campaignId, 'No online table is starting.', 409);
      opening.cancel.abort();
      await opening.finished.promise;
      return idle();
    }
    if (payload.action === 'start') {
      check(!active && !opening, 'A table is already open.', 409);
      const campaign = store.read().campaigns.find((c) => c.id === payload.campaignId);
      check(campaign, 'Select a campaign.');
      const online = payload.address === 'online';
      if (online) check(tunnel.available(), 'Run npm run setup:online in the Lorekeep folder first.', 503);
      const proxy = online || payload.address === 'https';
      const origin = proxy && !online ? httpsOrigin(payload.origin) : '';
      const address = proxy ? loop : payload.address;
      check(
        interfaces().some((n) => n.address === address),
        'Choose a private network address or HTTPS proxy.',
      );
      const access=createAccess();
      const room = {
        access,
        lobby: createLobby(undefined,access.expireInvite),
        views: new Map(),
        objectForms: new Map(), objectReplies: new Map(),
        split: new Map(),
        ready: null, camera: null,
        campaignId: campaign.id,
        settings: settingsFor(campaign, payload),
        proxy, online, cancel: new AbortController(), finished: Promise.withResolvers(),
      };
      room.access.restore(campaign);
      onlineIssue = '';
      opening = room;
      try {
        const server = (room.server = createServer((req, res) => guest(room, req, res)));
        server.requestTimeout = 45000;
        server.headersTimeout = 12000;
        server.maxConnections = 96;
        // Automatic hosting can forward only the new loopback guest socket.
        // No port, destination, credentials or command line come from the UI.
        server.listen(online ? 0 : port, address);
        await once(server, 'listening');
        if (shuttingDown) {
          server.close();
          server.closeAllConnections();
          throw new InputError('The host is shutting down.', 503);
        }
        room.local = address + ':' + server.address().port;
        if (online) {
          const cancelled = signal ? AbortSignal.any([room.cancel.signal, signal]) : room.cancel.signal;
          if (cancelled.aborted) throw new InputError('Online hosting canceled.', 409);
          try {
            room.tunnel = await tunnel.start({
              port: server.address().port, signal: cancelled,
              onExit() {
                if (active === room) {
                  onlineIssue = 'The online connection ended. Open a new table and send fresh invitations.';
                  stop(room);
                } else if (opening === room) room.cancel.abort();
              },
            });
          } catch (error) {
            if (cancelled.aborted) throw new InputError('Online hosting canceled.', 409);
            throw new InputError(error.message || 'Could not connect to Cloudflare. Try again.', 503);
          }
          check(!cancelled.aborted && !shuttingDown, 'Online hosting canceled.', 409);
          check(/^https:\/\/[a-z0-9][a-z0-9-]{0,62}\.trycloudflare\.com$/.test(room.tunnel.origin),
            'Invalid online table address.', 503);
        }
        room.origin = room.tunnel?.origin || origin || 'http://' + room.local;
        room.host = new URL(room.origin).host;
        room.cookie = proxy ? '__Host-lorekeep' : 'lorekeep_guest_' + server.address().port;
        active = room;
        const fresh = snapshot(room);
        return report(room, fresh.campaign, { action: 'list' });
      } catch (error) {
        await stop(room);
        if (error instanceof InputError) throw error;
        throw new InputError(
          'Unable to open the guest port. Check the network address or choose another guest port.',
          409,
        );
      } finally {
        opening = null;
        room.finished.resolve();
      }
    }
    check(active && active.campaignId === payload.campaignId, 'This campaign is not hosting a table.', 409);
    if (payload.action === 'stop') {
      await stop();
      return idle();
    }
    const { campaign } = snapshot(active);
    if (payload.action==='approveObject')return reviewObject(active,payload);
    if (payload.action==='joinCode') {
      check(typeof payload.open==='boolean','Choose whether friends may request a seat.');
      active.lobby.change(payload.open);
      return report(active,campaign,{action:'list'});
    }
    if (payload.action==='admit' || payload.action==='decline') {
      const room=active;
      room.lobby.decide(payload.id,payload.action==='decline' ? null : name=>{
        let grant;
        if (payload.seat) {
          const member=room.access.manage(campaign,{action:'list'}).members.find(m=>m.id===payload.seat);
          check(member && member.role!=='dm' && ['remembered','expired','signed-out'].includes(member.status),
            'Choose an inactive player or spectator seat.',409);
          grant={action:'reissue',id:member.id};
        } else {
          check(payload.role!=='dm' || payload.trusted===true,'Confirm that you trust this friend with DM access.');
          grant={action:'invite',name,role:payload.role,characterId:payload.characterId||'',remember:payload.remember===true};
        }
        return report(room,campaign,grant).token;
      });
      return report(room,snapshot(room).campaign,{action:'list'});
    }
    if (payload.action === 'publish' || payload.action === 'scene') {
      active.settings = settingsFor(
        campaign,
        payload.action === 'scene' ? { ...active.settings, scene: payload.scene } : payload,
      );
      return report(active, campaign, { action: 'list' });
    }
    const result = roomControl(active,campaign,payload,store);
    if (result === true) return report(active,snapshot(active).campaign,{action:'list'});
    if (payload.action==='preview' && result?.view) {
      // The local seat-preview window uses the same JSON as the guest. Keep
      // only the last requested map path per seat, never private image data.
      const previews=active.mapPreviews??=new Map();
      const image=result.view.scene?.builderAssets?.find(a=>a.image.startsWith('/api/table/battle-map/'))?.image;
      previews.delete(result.id);
      if (image) previews.set(result.id,image);
      if (previews.size>128) previews.delete(previews.keys().next().value);
    }
    if (result) return result;
    return report(active, campaign, payload);
  }
  async function seatMap(path) {
    const room=active;
    const id=[...(room?.mapPreviews||[])].find(([,image])=>image===path)?.[0];
    check(id,'Image unavailable.',404);
    return (room.battleMaps??=battleMaps(store))(path,()=>{
      if (active!==room || room.mapPreviews.get(id)!==path) return;
      const {campaign}=snapshot(room);
      const seat=room.access.manage(campaign,{action:'list'}).members.find(m=>m.id===id && m.role!=='dm');
      const scene=seat && seatSettings(room,seat).scene;
      if (scene?.type==='floor') return publishedScene(campaign,scene,seat);
    });
  }
  async function guest(room, req, res) {
    headers(res);
    try {
      check(active === room, 'This table is closed.', 401);
      const { host, origin } = req.headers;
      check(host === room.host || (room.proxy && host === room.local), 'Unrecognized table address.', 403);
      const read = req.method === 'GET' || req.method === 'HEAD';
      const site = req.headers['sec-fetch-site'];
      if (!read) check(origin === room.origin, 'Only this table can submit changes.', 403);
      check(!origin || origin === room.origin, 'Only this table can access its data.', 403);
      const path = req.url.split('?')[0];
      if (path === '/api/session') res.setHeader('X-Lorekeep-Guest','1');
      if (path === '/' || path === '/index.html' || path === '/join.html')
        return await serveFile(req, res, root, '/join.html');
      // Before login and on player sessions, load rendering dependencies
      // without the campaign generator, adventure keys or NPC stat blocks.
      const resource = path.toLowerCase();
      const playerResource=guestModule(resource);
      if (publicFile.test(path) && playerResource===resource)
        return await serveFile(req, res, root, path);
      check(!site || site === 'none' || site === 'same-origin', 'Use the invite address to join.', 403);
      const session = req.headers.cookie
        ?.split(/;\s*/)
        .find((v) => v.startsWith(room.cookie + '='))
        ?.slice(room.cookie.length + 1);
      const setCookie = (value, ttl) =>
        res.setHeader(
          'Set-Cookie',
          room.cookie +
            '=' +
            value +
            '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
            ttl +
            (room.proxy ? '; Secure' : ''),
        );
      const authenticate = () => {
        check(active === room, 'This table is closed.', 401);
        room.access.authenticate(session);
        const { state, campaign, rev } = snapshot(room);
        const member = room.access.authenticate(session);
        check(member.campaignId === campaign.id, 'Access denied.', 403);
        return { state, campaign, member, rev };
      };
      const requireDM = () => {
        const ctx = authenticate();
        check(ctx.member.role === 'dm', 'DM access required.', 403);
        return ctx;
      };
      if (playerResource!==resource) {
        let trusted = false;
        if (session) {
          try {
            trusted = authenticate().member.role === 'dm';
          } catch {
            /* Rejoin screens still need the rendering modules. */
          }
        }
        if (trusted) return await serveFile(req, res, root, resource);
        check(playerResource, 'Only DMs can load private reference data.', 403);
        return await serveFile(
          req,
          res,
          root,
          playerResource,
        );
      }
      function join(invitation) {
        check(active === room, 'This table is closed.', 401);
        const result = room.access.redeem(invitation);
        snapshot(room);
        room.access.authenticate(result.token);
        room.access.logout(session);
        setCookie(result.token, 43200);
        return json(res, 200, { role: result.member.role });
      }
      if (path === '/api/join') {
        method(req, res, ['POST']);
        const invite = await body(req, 1024);
        return join(invite?.token);
      }
      if (path === '/api/admission') {
        method(req,res,['POST']);
        const input=await body(req,1024);
        check(active===room,'This table is closed.',401);
        check(isObject(input),'Send a join request.');
        if (input.action==='request') return json(res,200,room.lobby.request(input));
        check(input.action==='poll' || input.action==='cancel','Unknown join request.');
        const reply=room.lobby.poll(input.ticket,input.action==='cancel');
        if (reply.state==='approved') return join(reply.invitation);
        return json(res,200,{state:reply.state});
      }
      if (path === '/api/logout') {
        method(req, res, ['POST']);
        room.access.logout(session);
        setCookie('', 0);
        return json(res, 200, { ok: true });
      }
      const { member, campaign, rev } = authenticate();
      const dm = member.role === 'dm';
      if (path==='/api/sheet/events') {
        method(req,res,['GET']);
        check(dm||member.role==='player','Access denied.',403);
        return http.events.connect(res,()=>{
          const current=room.access.authenticate(session);
          check(active===room && current.id===member.id && current.role===member.role,'Access changed.',403);
          return {member:current,settings:seatSettings(room,current)};
        },req.headers['x-lorekeep-wait']==='1');
      }
      if (path === '/api/session') {
        method(req, res, ['GET']);
        return json(res, 200, { id: member.id, name: member.name, role: member.role,
          campaignId: digest([member.id,campaign.id]) });
      }
      if (path === '/api/table' || path === '/api/sheet/mine') {
        method(req, res, ['GET']);
        check(!dm, 'Your role changed. Reload the table.', 403);
        const onlySheet=path==='/api/sheet/mine';
        if (onlySheet) check(member.role==='player','Player access required.',403);
        // Never compare across seats, assignments or roles. Keep only the
        // already-redacted projection, with a bounded per-room cache.
        const settings = seatSettings(room,member);
        const scope = JSON.stringify([member.id,member.role,member.name,member.characterId]);
        const reply=room.objectReplies.get(member.id);
        const notice=reply && !onlySheet && member.role==='player' && reply.actor===member.characterId &&
          reply.until>Date.now() && settings.scene?.type==='floor' &&
          settings.scene.bid===reply.scene.bid && settings.scene.fid===reply.scene.fid;
        const key = JSON.stringify([scope,settings,rev,notice && reply.id]);
        const cached = room.views.get(member.id), last = cached?.scope === scope ? cached : null;
        if (!onlySheet && last?.key === key && req.headers['if-none-match'] === last.etag) {
          res.writeHead(304, { ETag: last.etag });
          return res.end();
        }
        const view = last?.key===key ? last.view : playerView(campaign, member, settings);
        // A DM-approved reading belongs to just the active requesting seat.
        // Never attach it to the shared floor, memory, or detached sheet.
        if (notice && last?.key!==key) {
          const current=view.scene?.interiors?.[0]?.floors[0];
          if(current?.control?.tokenId===reply.token && current.objects.some(o=>o.id===reply.object))
            view.objectReply={id:reply.id,...reply.reply};
          room.objectReplies.delete(member.id);
        }
        if (onlySheet) {
          // Project from the existing player view. Don't send the map or
          // another seat's character to a detached player window.
          const {campaign:campaignName,sheet,version,resources,combat,turn,legacy}=view;
          const subset={campaign:campaignName,sheet,version,resources,combat,turn,legacy};
          const tag='"'+digest(subset)+'"';
          res.setHeader('ETag',tag);
          if (req.headers['if-none-match']===tag) {res.writeHead(304);return res.end();}
          return json(res,200,subset);
        }
        // Change detection uses the projected response, never another campaign's revision.
        const etag = '"' + digest(view) + '"';
        room.views.delete(member.id);
        const size=Buffer.byteLength(JSON.stringify(view));
        room.views.set(member.id,{scope,key,etag,view,size});
        let total=0;
        for(const v of room.views.values()) total+=v.size;
        while (room.views.size>32 || total>32*1024*1024) {
          const first=room.views.keys().next().value;
          total-=room.views.get(first).size;
          room.views.delete(first);
        }
        res.setHeader('ETag', etag);
        if (req.headers['if-none-match'] === etag) {
          res.writeHead(304);
          return res.end();
        }
        if (last && last.etag===req.headers['if-none-match'] && req.headers['x-lorekeep-delta']==='1') {
          const delta = {base:last.etag,edits:changes(last.view,view)};
          if (Buffer.byteLength(JSON.stringify(delta))<size) return json(res,200,delta);
        }
        return json(res, 200, view);
      }
      if (path === '/api/party') {
        method(req,res,['POST']);
        const command=await body(req,16384);
        const now=authenticate();
        check(now.member.role==='player' && isObject(command),'Player access required.',403);
        if (command.action==='ready') readyAnswer(room,now.member,command);
        else {
          const next=structuredClone(now.state);
          const draft=next.campaigns.find(c=>c.id===now.campaign.id);
          guestSharing(draft,now.member,seatSettings(room,now.member).scene,command);
          store.write(next);
        }
        return json(res,200,{ok:true});
      }
      if (path === '/api/rolls') {
        method(req, res, ['POST']);
        const payload = await body(req, 1024);
        const now = authenticate();
        check(now.member.role === 'player', 'Player access required.', 403);
        const next = structuredClone(now.state);
        const working = next.campaigns.find((c) => c.id === now.campaign.id);
        try { submitRoll(working, now.member, payload); }
        catch (e) { throw new InputError(e.message, 403); }
        store.write(next);
        return json(res, 200, playerRolls(working, now.member));
      }
      if (path === '/api/market') {
        method(req, res, ['POST']);
        const payload = await body(req, 4096);
        const now = authenticate();
        check(now.member.role === 'player', 'Player access required.', 403);
        const next = structuredClone(now.state);
        const c = next.campaigns.find((c) => c.id === now.campaign.id);
        let market;
        try { market = marketAction(c, now.member, payload, seatSettings(room,now.member).scene); }
        catch (e) { throw new InputError(e.message); }
        store.write(next);
        return json(res, 200, market);
      }
      if (path === '/api/move') {
        method(req, res, ['POST']);
        check(!dm, 'Player access required.', 403);
        const payload = await body(req, 4096);
        const now = authenticate();
        const scene = seatSettings(room,now.member).scene;
        check(now.member.role === 'player' && scene?.type === 'floor' && isObject(payload) &&
          scene.bid === payload.bid && scene.fid === payload.fid && isObject(payload.request),
          'This floor is unavailable.', 403);
        if (['inspect','interact'].includes(payload.request.action)) {
          check(now.member.id===member.id && now.member.characterId===member.characterId &&
            Object.keys(payload).every(k=>['bid','fid','tokenId','request'].includes(k)),'Access changed.',403);
          const inspect=payload.request.action==='inspect';
          const next=inspect?null:structuredClone(now.state);
          const draft=inspect?now.campaign:next.campaigns.find(c=>c.id===now.campaign.id);
          let result;
          try { result=(inspect?inspectObject:useObject)(room.objectForms,draft,now.member,scene,payload); }
          catch { throw new InputError('Cannot use this object. Check your position and supplies, or ask the DM.',403); }
          if(!inspect) {
            recordBattle(now.campaign,draft);
            store.write(next);
          }
          return json(res,200,result);
        }
        const plan = now.campaign.interiors?.find((p) => p.id === scene.bid);
        const level = plan?.floors.find((f) => f.id === scene.fid);
        const roster = sightRoster(now.campaign);
        const objects = level && attemptAction(plan, level, roster, now.member.characterId,
          payload.tokenId, payload.request, false, now.campaign.night===true);
        check(objects, 'Choose a clear, visible route or ask your DM to help.', 403);
        const next = structuredClone(now.state);
        const working = next.campaigns.find((c) => c.id === now.campaign.id);
        const destination = working.interiors.find((p) => p.id === scene.bid).floors.find((f) => f.id === scene.fid);
        try { chargeStep(working.combat,destination.objects,objects,
          { entries:working.entries,playerId:now.member.characterId,level:destination }); }
        catch(error) { throw new InputError(error.message,403); }
        destination.objects = structuredClone(objects);
        recordBattle(now.campaign,working);
        store.write(next);
        return json(res, 200, { pending: level.exploration.movement === 'ask' });
      }
      if (path === '/api/beyond') {
        method(req,res,['POST']);
        const payload=await body(req,256);
        const before=authenticate().member;
        check(before.role==='player' || before.role==='dm','Player access required.',403);
        const actor=before.id, role=before.role, assignment=before.characterId;
        const result=await http.beyond.preview(payload,actor);
        const after=authenticate().member;
        check(after.id===actor && after.role===role && after.characterId===assignment,
          'Access changed. Reopen the sheet.',403);
        return json(res,200,result);
      }
      if(path==='/api/sheet/companions'){
        method(req,res,['POST']);
        check(dm||member.role==='player','Access denied.',403);
        const command=await body(req,2048);
        const now=authenticate();
        check(now.member.id===member.id&&now.member.role===member.role&&now.member.characterId===member.characterId,
          'Access changed. Reopen the sheet.',403);
        return json(res,200,companionCatalog(now.state,command,now.member));
      }
      if(path==='/api/sheet/library'){
        method(req,res,['POST']);
        check(dm||member.role==='player','Access denied.',403);
        const command=await body(req,libraryLimit);
        const now=authenticate();
        return json(res,200,sheetLibrary(store,command,now.member));
      }
      if (path === '/api/sheet/build' || path === '/api/sheet/play' || path === '/api/sheet/window' || path === '/api/sheet/portrait') {
        method(req, res, ['POST']);
        check(dm || (path !== '/api/sheet/window' && member.role === 'player'), 'Access denied.', 403);
        const command = await body(req, path==='/api/sheet/build'?portraitBodyLimit+1024*1024:path==='/api/sheet/portrait'?portraitBodyLimit:path==='/api/sheet/play'?224*1024:24576);
        if (path==='/api/sheet/portrait') check(command?.action==='portrait','Choose a portrait.');
        const now = authenticate();
        check(now.member.id === member.id && now.member.role === member.role &&
          now.member.characterId === member.characterId, 'Access changed. Reopen the sheet.', 403);
        if (path === '/api/sheet/build') {
          const {id,campaign}=saveBuild(store,now.state,command,now.member,seatSettings(room,now.member));
          if (now.member.role==='player'&&!now.member.characterId) room.access.assign(campaign,now.member.id,id);
          return json(res,200,{id});
        }
        if (path === '/api/sheet/window') return json(res, 200, sheetWindow(now.state, command, now));
        return json(res, 200, playSheet(store, now.state, command, now.member, seatSettings(room, now.member)));
      }
      if (path === '/api/sheet') {
        method(req, res, ['PUT']);
        check(!dm, 'Player access required.', 403);
        const payload = await body(req, 4 * 1024 * 1024);
        // Re-resolve the role and assignment after reading a potentially slow request body.
        const now = authenticate();
        check(now.member.role === 'player', 'Player access required.', 403);
        const next = structuredClone(now.state);
        const working = next.campaigns.find((c) => c.id === now.campaign.id);
        const id = updateSheet(working, now.member, payload);
        const seat=working.sharing?.seats?.find(m=>m.id===now.member.id);
        if (seat) seat.characterId=id;
        store.write(next);
        if (!now.member.characterId) room.access.assign(working, now.member.id, id);
        return json(res, 200, playerView(working, { ...now.member, characterId: id }, seatSettings(room,now.member)));
      }
      if (path.startsWith('/api/table/battle-map/')) {
        method(req,res,['GET','HEAD']);
        const pixels=await (room.battleMaps??=battleMaps(store))(path,()=>{
          const current=authenticate();
          const selected=seatSettings(room,current.member).scene;
          if (selected?.type==='floor' && current.member.role!=='dm')
            return publishedScene(current.campaign,selected,current.member);
        });
        res.writeHead(200,{'Content-Type':'image/png','Content-Length':pixels.byteLength,'Cache-Control':'private, no-store'});
        return res.end(req.method==='HEAD' ? undefined : pixels);
      }
      if (path.startsWith('/api/assets/') || path.startsWith('/art/')) {
        method(req, res, ['GET', 'HEAD']);
        // A player gets their own sheet pictures, never DM-only portraits
        // or another character's originals.
        let shared=false;
        if (!dm && path.startsWith('/api/assets/')) {
          const hero=campaign.entries.find(e=>e.type==='character' && e.id===member.characterId);
          shared=(member.role==='player' && !!hero && [hero.sheetPortrait,hero.beyondPortrait].includes(path)) ||
            campaign.sharing?.handouts?.some(r=>r.image===path && receives(r,member,hero));
          const selected=seatSettings(room,member).scene;
          if (!shared && selected?.type==='floor' && campaign.builderAssets?.some(row=>row.image===path))
            shared=publishedScene(campaign,selected,member)?.builderAssets?.some(row=>row.image===path);
        }
        check(
          shared || dm &&
            (path === '/art/coast.png' ||
              path === '/art/embersea.png' ||
              /^\/art\/frontier(?:-(?:[1-9]|10))?\.png$/.test(path) ||
              path === '/art/reaches.png' ||
              /^\/art\/steam-(?:world|terrain)\.png$/.test(path) ||
              path === '/art/reaches-cover.png' ||
              path === '/art/reaches-terrain.png' ||
              path === '/art/coast-terrain.png' ||
              path === '/art/embersea-terrain.png' ||
              allowedImages(campaign).has(path)),
          'Image unavailable.',
          404,
        );
        if (path.startsWith('/art/')) return await serveFile(req, res, root, path);
        const asset = store.asset(path);
        res.writeHead(200, { 'Content-Type': asset.type, 'Content-Length': asset.size });
        if (req.method === 'HEAD') return res.end();
        await pipeline(createReadStream(asset.path), res);
        return;
      }
      check(dm, 'This action is not available to players.', 403);
      if (path === '/api/health') {
        method(req, res, ['GET', 'HEAD']);
        return json(res, 200, { ok: true, revision: rev });
      }
      if (path === '/api/room') {
        method(req, res, ['POST']);
        const cmd = await body(req, 4096);
        const current = requireDM();
        if(cmd?.action==='approveObject')return json(res,200,reviewObject(room,cmd));
        if (['camera','bring'].includes(cmd?.action))
          return json(res,200,cameraCommand(room,current.campaign,cmd));
        check(['status', 'publish', 'scene'].includes(cmd?.action), 'Only the host can manage members.', 403);
        if (cmd.action === 'publish' || cmd.action === 'scene')
          room.settings = settingsFor(
            current.campaign,
            cmd.action === 'scene'
              ? { ...room.settings, scene: cmd.scene }
              : { ...cmd, discord: room.settings.discord },
          );
        return json(res, 200, { running: true, campaignId: current.campaign.id, settings: room.settings });
      }
      if (path === '/api/state') {
        method(req, res, ['GET', 'PUT']);
        if (read) return json(res, 200, { revision: rev, campaigns: [campaign] });
        const payload = await body(req, 70 * 1024 * 1024);
        const now = requireDM();
        checkRevision(payload?.revision, now.rev);
        check(
          Array.isArray(payload?.campaigns) &&
            payload.campaigns.length === 1 &&
            payload.campaigns[0]?.id === now.campaign.id,
          'Only the hosted campaign can be edited.',
          403,
        );
        const next = payload.campaigns[0];
        check(Array.isArray(next.entries) && Array.isArray(next.maps ?? []), 'Invalid campaign collections.');
        // A remembered seat owns its private library across table restarts.
        // Full-campaign edits must not rename, reassign or replace that seat.
        check(isDeepStrictEqual(next.sharing?.seats ?? [], now.campaign.sharing?.seats ?? []),
          'Only the host can manage remembered seats.', 403);
        const owned = allowedImages(now.campaign);
        for (const url of allowedImages(next))
          check(owned.has(url), 'Image unavailable for this campaign.', 403);
        const updated = structuredClone(now.state);
        updated.campaigns[now.state.campaigns.indexOf(now.campaign)] = next;
        checkMarketApproval(room,now.campaign,next);
        store.write(updated);
        const latest = snapshot(room);
        return json(res, 200, { revision: latest.rev, campaigns: [latest.campaign] });
      }
      throw new InputError('Unavailable on the guest server.', 404);
    } catch (error) {
      req.resume();
      if (res.destroyed || res.headersSent) {
        res.destroy();
        return;
      }
      if (error instanceof InputError) return json(res, error.status, { error: error.message });
      json(res, 500, { error: 'Unable to complete this table request.' });
    }
  }
  return { host, stop: shutdown, changed, checkMarket, seatMap };
}
