import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createCampaignServer } from '../server.mjs';
import { openStore } from '../lib/state.mjs';

test('desktop requests require the native window and guests cannot load its DM bundle', async t => {
  const root = await mkdtemp(join(tmpdir(), 'lorekeep-shell-'));
  const store = await openStore({file: join(root, 'test.sqlite')});
  await mkdir(join(root, 'desktop'));
  await writeFile(join(root, 'index.html'), 'test shell');
  await writeFile(join(root, 'desktop', 'app-hash.mjs'), '/* host only */');
  const key = 'temporary-key';
  const server = await createCampaignServer(store, undefined, undefined, {guestPort: 0, desktop:{root,key}});
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    store.close();
    await rm(root,{recursive:true, force:true, maxRetries:3});
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  const headers = {'X-Lorekeep-Window':key};
  for (const path of ['/', '/api/state', '/desktop/app-hash.mjs', '/art/steam-world.png']) {
    assert.equal((await fetch(url+path)).status,403);
    assert.equal((await fetch(url+path,{headers:{'X-Lorekeep-Window':'outdated'}})).status,403);
  }
  assert.equal((await fetch(url+'/',{headers:{...headers,origin:'https://example.com'}})).status,403);
  assert.equal(await (await fetch(url+'/',{headers})).text(),'test shell');
  const bundle = await fetch(url+'/desktop/app-hash.mjs',{headers});
  assert.match(bundle.headers.get('cache-control'), /immutable/);
  assert.equal(await bundle.text(),'/* host only */');
  const state = await fetch(url+'/api/state',{headers});
  assert.equal(state.headers.get('cache-control'),'no-store');
  const campaignId = (await state.json()).campaigns[0].id;
  const start = await fetch(url+'/api/room',{method:'POST',
    headers:{...headers,origin:url,'Content-Type':'application/json'},
    body:JSON.stringify({action:'start', address:'127.0.0.1', campaignId, scene:null, combat:false, discord:''})});
  assert.equal(start.status,200);
  const {origin} = await start.json();
  assert.equal((await fetch(origin+'/')).status,200);
  const guest = await fetch(origin+'/desktop/app-hash.mjs',{headers});
  assert.ok([403,404].includes(guest.status));
  assert.doesNotMatch(await guest.text(), /host only/);
});
