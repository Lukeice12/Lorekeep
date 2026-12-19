import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { open, realpath } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, checkRevision, InputError, isObject, openStore } from './lib/state.mjs';
import { applyChanges } from './public/changes.mjs';
import { MAX_REQUEST_BYTES } from './lib/assets.mjs';
import { portraitBodyLimit } from './lib/portraits.mjs';
import { sheetEvents } from './lib/sheet-events.mjs';
import { createHosting } from './lib/hosting.mjs';
import {companionCatalog} from './lib/sheet-companions.mjs';
import {sheetLibrary,libraryLimit} from './lib/sheet-library.mjs';
import { saveBuild } from './lib/character-builder.mjs';
import { playSheet, sheetWindow } from './lib/hero-actions.mjs';
import { assistantAccess, createAssistant } from './lib/assistant.mjs';
import { createDiscordReader } from './lib/discord.mjs';
import { createBeyondService } from './lib/beyond.mjs';

const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const MIME = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon'
}));

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

function localOnly(req) {
  const { host, origin } = req.headers;
  const port = req.socket.localPort;
  const allowed = ['127.0.0.1', 'localhost'].map(name => port === 80 ? name : `${name}:${port}`);
  check(allowed.includes(host) && (origin === undefined || origin === `http://${host}`),
    'Only local, same-origin requests are allowed.', 403);
  const site = req.headers['sec-fetch-site'];
  check(!site || site === 'none' || site === 'same-origin', 'Cross-site request denied.', 403);
}

async function body(req, limit = MAX_REQUEST_BYTES) {
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  check(type === 'application/json', 'Send application/json.', 415);
  const tooLarge = `Request exceeds the ${limit / 1024 / 1024} MiB limit.`;
  check(Number(req.headers['content-length'] || 0) <= limit, tooLarge, 413);
  const chunks = [];
  try {
    let bytes = 0;
    const decoder = new TextDecoder('utf-8', { fatal: true });
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      check(bytes <= limit, tooLarge, 413);
      chunks.push(decoder.decode(chunk, { stream: true }));
    }
    chunks.push(decoder.decode());
    return JSON.parse(chunks.join(''));
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Send valid UTF-8 JSON.');
  }
}

function method(req, res, allowed) {
  if (!allowed.includes(req.method)) {
    res.setHeader('Allow', allowed.join(', '));
    throw new InputError('Method not allowed.', 405);
  }
}

async function serveFile(req, res, root, path) {
  method(req, res, ['GET', 'HEAD']);
  const parts = path === '/' ? ['index.html'] : path.slice(1).split('/');
  // Exclude dot files, parent paths, drive names, NTFS streams and alternate separators.
  check(parts.every(p => p && !p.startsWith('.') && !/[\\:\x00-\x1f]/.test(p)), 'Not found.', 404);
  const mime = MIME.get(extname(parts.at(-1)).toLowerCase());
  check(mime, 'Not found.', 404);
  let file;
  try {
    const target = await realpath(resolve(root, ...parts));
    const local = relative(root, target);
    check(local && !isAbsolute(local) && !local.split(/[\\/]/).some(p => p.startsWith('.')),
      'Not found.', 404);
    file = await open(target, 'r');
    const info = await file.stat();
    check(info.isFile(), 'Not found.', 404);
    if (res.destroyed) return;
    res.writeHead(200, { 'Content-Type': mime, 'Content-Length': info.size });
    if (req.method === 'HEAD' || !info.size) return res.end();
    // Stream from the same handle we measured. Bound reads if the file grows.
    await pipeline(file.createReadStream({ end: info.size - 1, autoClose: false }), res);
  } catch (error) {
    if (res.headersSent || res.destroyed) throw error;
    throw new InputError('Not found.', 404);
  } finally {
    await file?.close();
  }
}

function headers(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:", "font-src 'self' data:", "object-src 'none'",
    "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'"
  ].join('; '));
}
export async function createCampaignServer(store, directory = PUBLIC, assistant = createAssistant(), options = {}) {
  const root = await realpath(directory);
  // The host bundle contains DM code. Keep it physically outside the public
  // root passed to createHosting, including on machines with online guests.
  const shell = options.desktop && await realpath(options.desktop.root);
  const ai = assistantAccess(store, assistant);
  const readDiscord = createDiscordReader(options.discord);
  const guestPort=options.guestPort??Number(process.env.LOREKEEP_GUEST_PORT||4174);
  check(Number.isInteger(guestPort)&&guestPort>=0&&guestPort<=65535,'Invalid guest port.');
  const beyond=createBeyondService(store,()=>room.changed(),options.beyond);
  const events=sheetEvents(store);
  const room=createHosting(store,root,{body,method,serveFile,json,headers,beyond,events},guestPort,options.quickTunnel);
  const server = createServer(async (req, res) => {
    headers(res);
    try {
      localOnly(req);
      if (shell) check(options.desktop.key && req.headers['x-lorekeep-window'] === options.desktop.key,
        'Use the Lorekeep desktop window.', 403);
      let path;
      try {
        path = decodeURIComponent(req.url.split('?')[0]);
      } catch {
        throw new InputError('Invalid request path.');
      }
      check(path.startsWith('/') && !path.startsWith('//'), 'Invalid request path.');
      if (path.startsWith('/api/table/battle-map/')) {
        method(req,res,['GET','HEAD']);
        const pixels=await room.seatMap(path);
        res.writeHead(200,{'Content-Type':'image/png','Content-Length':pixels.byteLength,'Cache-Control':'private, no-store'});
        return res.end(req.method==='HEAD' ? undefined : pixels);
      }
      if(path==='/api/room'){
        method(req,res,['POST']);
        check(req.headers.origin === 'http://'+req.headers.host,'Use the host application to manage guests.',403);
        check(guestPort!==req.socket.localPort,'Set LOREKEEP_GUEST_PORT to a different port from the private host.');
        const cancel = new AbortController();
        res.once('close', () => { if (!res.writableEnded) cancel.abort(); });
        const payload = await body(req,6 * 1024 * 1024);
        const result = await room.host(payload, cancel.signal);
        if (!res.destroyed) return json(res,200,result);
        return;
      }
      if (path==='/api/sheet/events') {
        method(req,res,['GET']);
        return events.connect(res,null,req.headers['x-lorekeep-wait']==='1');
      }
      if(path==='/api/sheet/companions'){
        method(req,res,['POST']);
        check(req.headers.origin==='http://'+req.headers.host,'Use the host window to access this sheet.',403);
        const command=await body(req,2048);
        return json(res,200,companionCatalog(store.read(),command));
      }
      if(path==='/api/sheet/library'){
        method(req,res,['POST']);
        check(req.headers.origin==='http://'+req.headers.host,'Use the host window to access the library.',403);
        return json(res,200,sheetLibrary(store,await body(req,libraryLimit)));
      }
      if (path === '/api/sheet/build' || path === '/api/sheet/play' || path === '/api/sheet/window' || path === '/api/sheet/portrait') {
        method(req, res, ['POST']);
        check(req.headers.origin === 'http://' + req.headers.host, 'Use the host window to access this sheet.', 403);
        const command = await body(req, path==='/api/sheet/build'?portraitBodyLimit+1024*1024:path==='/api/sheet/portrait'?portraitBodyLimit:path==='/api/sheet/play'?224*1024:24576);
        if (path==='/api/sheet/portrait') check(command?.action==='portrait','Choose a portrait.');
        const state = store.read();
        if (path === '/api/sheet/build') {
          const {id}=saveBuild(store,state,command);
          room.changed();
          return json(res,200,{id});
        }
        if (path === '/api/sheet/window') return json(res, 200, sheetWindow(state, command));
        const result = playSheet(store, state, command);
        room.changed();
        return json(res, 200, result);
      }
      if (path === '/api/beyond') {
        method(req,res,['POST']);
        check(req.headers.origin==='http://'+req.headers.host,'Use the host window to import a sheet.',403);
        return json(res,200,await beyond.preview(await body(req,256),'host'));
      }
      if (path === '/api/discord/rolls') {
        method(req, res, ['POST']);
        check(req.headers.origin === 'http://' + req.headers.host, 'Use the local host to read Discord.', 403);
        const data = await body(req, 256);
        check(isObject(data) && data.action === 'read' && Object.keys(data).length === 1,
          'Use the configured dice channel.');
        return json(res, 200, await readDiscord());
      }
      if (path === '/api/assistant' || path === '/api/settings/ai') {
        method(req, res, ['POST']);
        check(req.headers.origin === `http://${req.headers.host}`, 'A same-origin browser request is required.', 403);
        const cancel = new AbortController();
        res.once('close', () => { if (!res.writableEnded) cancel.abort(); });
        const settings = path === '/api/settings/ai';
        const request = await body(req, settings ? 256 : 512 * 1024);
        const result = settings
          ? await ai.settings(request, cancel.signal)
          : { answer: await ai.ask(request, cancel.signal) };
        if (!res.destroyed) json(res, 200, result);
        return;
      }
      if (path === '/api/health') {
        method(req, res, ['GET', 'HEAD']);
        return json(res, 200, { ok: true, revision: store.revision(), aiEnabled: ai.enabled() || undefined });
      }
      if (path === '/api/state') {
        method(req, res, ['GET', 'HEAD', 'PUT']);
        if (req.method === 'HEAD') {
          res.setHeader('X-Revision', store.revision());
          return res.end();
        }
        let state;
        if (req.method === 'PUT') {
          let data = await body(req);
          const sparse = isObject(data) && Array.isArray(data.edits);
          const previous = sparse ? store.read() : null;
          if (sparse) {
            checkRevision(data.revision, previous.revision);
            try {
              data = {revision:data.revision, campaigns:applyChanges(previous.campaigns,data.edits)};
            } catch (error) { throw new InputError(error.message); }
          }
          room.checkMarket?.(data, previous);
          state = store.write(data);
          room.changed();
          // Respond with the authoritative normalized diff including any uploaded art.
          if (sparse) state=store.since(data.revision);
        } else {
          const base = Number(new URL(req.url,'http://localhost').searchParams.get('since'));
          state = base ? store.since(base) : store.read();
        }
        res.setHeader('X-Revision', state.revision);
        return json(res, 200, state);
      }
      if (path === '/api/checkpoints') {
        method(req,res,['POST']);
        const command = await body(req,4096);
        check(isObject(command),'Choose a checkpoint operation.');
        if (command.action==='restore') {
          const hosting=await room.host({action:'status'});
          check(!hosting.running || hosting.campaignId!==command.campaignId,
            'Close this campaign’s live table before restoring a checkpoint to avoid revealing old scenes.',409);
        }
        const result = store.checkpoints(command);
        if (command.action==='restore') room.changed();
        return json(res,200,result);
      }
      if (path === '/api/backup') {
        method(req, res, ['POST']);
        const request = await body(req, 1024 * 1024);
        check(isObject(request) && !Object.keys(request).length, 'Send an empty JSON object.');
        return json(res, 200, store.backup());
      }
      if (path.startsWith('/api/assets/')) {
        method(req, res, ['GET', 'HEAD']);
        const asset = store.asset(path);
        res.writeHead(200, {
          'Content-Type': asset.type, 'Content-Length': asset.size,
          'Cache-Control': 'private, max-age=31536000, immutable'
        });
        if (req.method === 'HEAD') return res.end();
        await pipeline(createReadStream(asset.path), res);
        return;
      }
      if (path.startsWith('/api/export/')) {
        method(req, res, ['GET', 'HEAD']);
        const id = path.slice('/api/export/'.length);
        const chunks = store.exportCampaign(id);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="lorekeep-${id.replace(/[^\w.-]/g, '-')}.json"`);
        if (req.method === 'HEAD') return res.end();
        await pipeline(chunks, res);
        return;
      }
      if (shell && (path === '/' || path === '/index.html' || path.startsWith('/desktop/'))) {
        if (path.startsWith('/desktop/')) res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
        return await serveFile(req, res, shell, path);
      }
      await serveFile(req, res, root, path);
    } catch (error) {
      req.resume();
      if (res.destroyed || res.headersSent) {
        res.destroy();
        return;
      }
      if (error instanceof InputError) {
        return json(res, error.status, { error: error.message, revision: error.revision,
          disconnected: error.disconnected || undefined });
      }
      console.error('Local request failed.', error);
      json(res, 500, { error: 'Local server error. Check the server window for details.' });
    }
  });
  // Node's close event fires after open requests drain. Cancel the CLI first
  // so shutting down does not wait for a long model response.
  const close = server.close.bind(server);
  server.once('listening',beyond.start);
  server.close = callback => {
    events.close();
    beyond.close();
    room.stop();
    ai.close();
    return close(callback);
  };
  return server;
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 4173);
  check(Number.isInteger(port) && port >= 0 && port <= 65535, 'Invalid PORT.');
  const store = await openStore({refreshSteam:true,refreshFrontier:true});
  const server = await createCampaignServer(store);
  server.once('error', error => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use.` : error);
    store.close();
    process.exitCode = 1;
  });
  server.once('close', () => store.close());
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
  server.listen(port, '127.0.0.1', () => {
    console.log(`Campaign manager running at http://127.0.0.1:${server.address().port}/`);
  });
}
