import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateLibrary } from '../lib/state.mjs';
import { steamCampaign, steamArt, steamWidth, steamHeight, plates, addSteam, findSteam } from '../public/steam-atlas.mjs';
import { steamLayer, cityBounds, doors } from '../public/steam-layer.mjs';
import { atlasWidth } from '../public/atlas-scale.mjs';
import { playerAtlas } from '../public/exploration.mjs';
import { landing } from '../public/interiors/construction.mjs';
import { playableMap, siteFor, emberseaCampaign } from '../public/embersea.mjs';

test('The Age of Steam has a continuous map, independently hidden terrain and 20 aligned destinations',()=>{
  const c=steamCampaign();
  assert.equal(c.map,steamArt);
  assert.equal(findSteam(c),'main');
  assert.equal(atlasWidth(c),3600);
  assert.equal(c.entries.length,20);
  assert.equal(c.interiors.length,2);
  assert(c.entries.every(e=>e.type==='location' && !e.visible && e.secret));
  const view=playerAtlas(c,'main');
  assert.equal(view.map,'');
  assert.deepEqual(view.entries,[]);
  for(const name of ['world','terrain']) {
    const bytes=readFileSync(new URL('../public/art/steam-'+name+'.png',import.meta.url));
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[steamWidth,steamHeight]);
  }
  assert.equal(Object.keys(doors).length,17);
  for(const [slug,[x,y]] of Object.entries(plates)){
    const e=c.entries.find(e=>e.atlasKey==='steam-'+slug);
    const polygon=cityBounds[slug].split(' ').map(p=>p.split(',').map(Number));
    let inside=false;
    for(const [i,[u,v]] of polygon.entries()){
      const [a,b]=polygon[(i+1)%polygon.length];
      if ((v>y)!==(b>y) && x < u+(a-u)*(y-v)/(b-v)) inside=!inside;
    }
    assert(inside,slug+' travel point on city streets');
    assert(Math.abs(e.x*steamWidth/100-x)<.01 && Math.abs(e.y*steamHeight/100-y)<.01);
  }
  const art=steamLayer(c.entries,{labels:true});
  assert.doesNotMatch(art,/<image|\.png/);
  assert.equal(art.match(/<polygon/g).length,20);
  assert.equal(steamLayer(c.entries,{category:'Dungeons'}).match(/<polygon/g).length,2);
  assert.doesNotMatch(steamLayer(c.entries,{hidden:true}),/<polygon|steam-door/);
  assert.doesNotMatch(steamLayer(c.entries,{travel:true,labels:true}),/steam-door/);
  assert.doesNotMatch(steamLayer([{...c.entries[0],x:62}],{labels:true}),/data-site|steam-door/);
  validateLibrary([c]);
});

test('All city shortcuts lead to real rooms, the Sky Tower has a return and visited maps survive saving',()=>{
  const c=steamCampaign();
  const [kana,tower]=c.interiors;
  const stair=kana.floors.flatMap(f=>f.objects).find(o=>o.steamLink==='sky-tower');
  const end=landing(c,stair);
  assert.equal(end.plan,tower);
  assert.equal(end.level,tower.floors[0]);
  assert.equal(landing(c,end.anchor).anchor,stair);
  let count=0;
  for(const e of c.entries) {
    const s=siteFor(e), p=playableMap(c,e,e.atlasKey);
    assert.equal(p.locationId,e.id);
    assert.equal(p.atlasTemplate,e.atlasKey);
    if (!c.interiors.includes(p)) c.interiors.push(p);
    for(const [index] of doors[s.slug] || []) {
      const door=p.floors[0].objects.find(o=>o.name===s.landmarks[index] && o.toFloor);
      assert(door && p.floors.some(f=>f.id===door.toFloor),s.slug+' '+s.landmarks[index]);
    }
    if(s.kind==='dungeon')assert.equal(p.floors.length,7);
    assert.equal(playableMap(c,e,e.atlasKey),p);
    count+=s.maps.length;
  }
  assert.equal(count,120);
  validateLibrary([c]);
});

test('Attaching the atlas to an existing campaign preserves its map, scale, entries and plans',()=>{
  const c=emberseaCampaign(), prior=structuredClone(c);
  const key=addSteam(c);
  assert.equal(findSteam(c),key);
  assert.equal(c.map,prior.map);
  assert.equal(atlasWidth(c),720);
  assert.equal(atlasWidth(c,key),3600);
  assert.deepEqual(c.entries.slice(0,prior.entries.length),prior.entries);
  assert.deepEqual(c.interiors.slice(0,prior.interiors.length),prior.interiors);
  assert.throws(()=>addSteam(c),/already/);
  validateLibrary([c]);
});
