import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore, validateLibrary } from '../lib/state.mjs';
import { createCampaign } from '../public/shared.mjs';
import { addFrontier, frontierCampaign, settleFrontier } from '../public/frontier.mjs';
import { frontierSites } from '../public/frontier-sites.mjs';
import { frontierLines } from '../public/frontier-rails.mjs';
import { frontierLayer, frontierPin, frontierTracks } from '../public/frontier-atlas.mjs';

test('Each town has its own painting. The 25 depots and seven lines serve 16 of 20 cities', async () => {
  const c = frontierCampaign();
  const paintings = new Set(), doors = new Set(), calls = new Set(frontierLines.flatMap(l=>l.stops));
  const cities = [], offRail = [];
  for (const e of c.entries) {
    const site = frontierPin(e);
    assert(site && site.name===e.name);
    paintings.add(site.sheet+'/'+site.cell);
    for (const door of [site.station,...site.landmarks].filter(Boolean)) doors.add(door);
    assert.equal(calls.has(site.slug),!!site.station,site.name);
    if (site.hub) (site.station ? cities : offRail).push(site.slug);
  }
  assert.equal(paintings.size,54);
  assert.equal(doors.size,187);
  assert.equal(cities.length,16);
  assert.deepEqual(offRail,['sawyers-bend','sundown','goldenrod','gators-rest']);
  assert.equal(calls.size,25);
  for (const k of c.kingdoms) {
    const sites = c.entries.filter(e=>k.sites.includes(e.id)).map(frontierPin);
    assert(sites.every(site=>site.realm===k.id));
    assert.equal(sites.filter(site=>site.hub).length,2);
    assert(sites.some(site=>site.station));
    assert(frontierPin(c.entries.find(e=>e.id===k.capital)).capital);
  }
  for (let i=1;i<=10;i++) {
    const file=await readFile(new URL(`../public/art/frontier-${i}.png`,import.meta.url));
    assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20),file[25]],[1254,1254,6]);
  }
});

test('Rail endpoints track edits. Hidden and removed stations leave no buildings or orphan tracks', () => {
  const c = frontierCampaign(), entries = new Map(c.entries.map(e=>[frontierPin(e).slug,e]));
  const legs=frontierTracks(entries);
  assert.equal(legs.length,24);
  for(const service of frontierLines) {
    const route = legs.filter(l=>l.line===service.id);
    assert.deepEqual([route[0].from,...route.map(l=>l.to)],service.stops);
    assert(!route.some(l=>/NaN|undefined/.test(l.d)));
  }
  const station = entries.get('northstar');
  station.name='Edited <station>';
  station.x+=.1;
  const affected = p=>p.from==='northstar'||p.to==='northstar';
  frontierTracks(entries).forEach((leg,i)=>assert.equal(leg.d!==legs[i].d,affected(leg)));
  const hidden = {pins:true,hidden:true};
  const empty = frontierLayer(c.entries,hidden);
  assert.doesNotMatch(empty,/data-line|data-site|frontier-stop|frontier-engine/);
  assert.equal(frontierLayer(c.entries,{pins:false}),'');
  station.visible=true;
  const one=frontierLayer(c.entries,hidden);
  assert.match(one,/Edited &lt;station&gt;/);
  assert.doesNotMatch(one,/Frostvein|data-line|frontier-engine/);
  entries.delete('northstar');
  assert.deepEqual(frontierTracks(entries),legs.filter(l=>!affected(l)));
});

function originalChart(attached=false) {
  const c=attached?createCampaign('Host campaign','Main map'):frontierCampaign();
  if (attached) addFrontier(c);
  const record=attached ? c.maps.at(-1) : c;
  delete record.frontierEdition;
  for (const k of record.kingdoms) { k.sites=[]; k.capital=''; }
  c.entries=[];
  return c;
}

test('Existing charts upgrade only at host start, with recoverable snapshots and no changes elsewhere', async () => {
  const dir=await mkdtemp(join(tmpdir(),'long-divide-upgrade-')),file=join(dir,'campaigns.sqlite');
  let store;
  try {
    const base=originalChart(), attached=originalChart(true), custom=originalChart(), untouched=createCampaign('Neighbour','Land');
    const original=frontierCampaign().entries[0];
    const handPlaced={...original,atlasKey:undefined,id:'home',name:'Old frontier cabin',notes:'Keep my notes',visible:true};
    delete handPlaced.atlasKey;
    base.entries.push(handPlaced);
    base.kingdoms[0].name='North Wind';
    base.kingdoms[0].capital='home';
    base.kingdoms[0].sites.push('home');
    base.frontierSurvey={rosemere:[1216,490]};
    const id=attached.maps[0].id;
    attached.maps[0].kingdoms=attached.maps[0].kingdoms.filter(k=>k.id!=='red-mesa');
    custom.customArtwork=true;
    store=await openStore({file,seed:()=>base});
    store.write({revision:store.revision(),campaigns:[untouched,base,attached,custom]});
    const before=store.read();
    store.close();
    store=await openStore({file});
    assert.deepEqual(store.read(),before);
    store.close();
    store=await openStore({file,refreshFrontier:true});
    const after=store.read(),[other,a,b,replaced]=after.campaigns;
    assert.equal(after.revision,before.revision+1);
    assert.deepEqual(other,before.campaigns[0]);
    assert.deepEqual(replaced,before.campaigns[3]);
    assert.deepEqual(a.entries[0],handPlaced);
    assert.deepEqual(a.frontierSurvey,base.frontierSurvey);
    assert.equal(a.entries.length,55);
    assert.equal(a.kingdoms[0].capital,'home');
    assert.equal(a.kingdoms[0].name,'North Wind');
    assert.equal(b.entries.length,frontierSites.filter(s=>s.realm!=='red-mesa').length);
    assert(b.entries.every(e=>e.mapId===id));
    assert.equal(a.frontierEdition,1);
    assert.equal(b.maps[0].frontierEdition,1);
    assert.equal(settleFrontier(a),false);
    assert.equal(settleFrontier(b,id),false);
    validateLibrary(after.campaigns);
    const list=campaignId=>store.checkpoints({action:'list',campaignId}).checkpoints;
    for(const c of [a,b]) assert.equal(list(c.id)[0].label,'Before Long Divide settlements');
    for(const c of [other,replaced]) assert.deepEqual(list(c.id),[]);
    store.checkpoints({action:'restore',campaignId:a.id,id:list(a.id)[0].id,revision:after.revision});
    const restored=store.read();
    assert.deepEqual(restored.campaigns[1],before.campaigns[1]);
    store.close();
    store=await openStore({file,refreshFrontier:true});
    assert.deepEqual(store.read(),restored);
  } finally {
    store?.close();
    await rm(dir,{recursive:true,force:true,maxRetries:4});
  }
});
