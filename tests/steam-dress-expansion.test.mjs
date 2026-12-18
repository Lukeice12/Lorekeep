import test from 'node:test';
import assert from 'node:assert/strict';
import { steamLore } from '../public/steam-lore.mjs';
import { districtTypes, makeDistrict } from '../public/interiors/district-plans.mjs';
import { arrivalAt, directions, attachDistricts, neighbour } from '../public/interiors/districts.mjs';
import { makeExpansion } from '../public/interiors/steam-dress-expansion.mjs';
import { townStyle } from '../public/interiors/steam-dress-palettes.mjs';
import { isAddress } from '../public/interiors/large-towns.mjs';
import { bounds, catalog, hit, makePlan, ordered } from '../public/interiors/model.mjs';
import { lampPoints, reaches } from '../public/interiors/light-sources.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';

const origin={name:'Renamed district',locationId:'site'};
const campaign=slug=>({entries:[{id:'site',name:'Renamed location',type:'location',atlasKey:'steam-'+slug}]});
const drawing=p=>p.floors[0].objects.map(({id,toFloor,note,...o})=>o);
const landings={north:[64,4],east:[124,48],south:[64,92],west:[4,48]};
const seeds=['blue','weather','autumn','dusk'];

test('Only a matching Steam city at the origin location changes new districts', () => {
  const options={seed:'unchanged'};
  const generic=makeDistrict('market',options);
  const art=p=>p.floors.map(f=>f.objects.map(({id,toFloor,...o})=>o));
  for (const e of [
    {id:'somewhere',type:'location',atlasKey:'steam-kana'},
    {id:'site',type:'character',atlasKey:'steam-kana'},
    {id:'site',type:'location',name:'Kana'},
    {id:'site',type:'location',atlasKey:'kana'},
    {id:'site',type:'location',atlasKey:'steam-sky-tower'},
    {id:'site',type:'location',atlasKey:'steam-unknown'},
  ]) assert.deepEqual(art(makeExpansion({entries:[e]},origin,'market',options)),art(generic));
  const c=campaign('holy-city');
  const centre=makePlan('blank','My city',128,96,'site',false).plan;
  c.interiors=[centre];
  const temple=makeExpansion(c,centre,'temple',options);
  assert(temple.floors[0].objects.some(o=>o.asset==='realm-holy-basilica'&&o.light));
  attachDistricts(c,centre.id,[{dir:'west',plan:temple,kind:'temple'}]);
  const docks=makeExpansion(c,temple,'docks',options);
  assert(docks.floors[0].objects.some(o=>o.asset==='realm-holy-canal'));
  attachDistricts(c,temple.id,[{dir:'north',plan:docks,kind:'docks'}]);
  checkInteriors(c);
  assert.equal(neighbour(c,docks,'south'),temple);
  assert.equal(neighbour(c,temple,'east'),centre);
});

test('All 204 Steam city and district pairs reproduce their previews and keep lit, connected interiors', () => {
  const towns=Object.keys(steamLore).filter(townStyle);
  assert.equal(towns.length,17);
  assert.equal(districtTypes.length,12);
  for (const [i,slug] of towns.entries()) for (const {key,buildings} of districtTypes) {
    const c=campaign(slug), seed=seeds[i%seeds.length], label=slug+' / '+key;
    const small=makeExpansion(c,origin,key,{seed,overviewOnly:true});
    const p=makeExpansion(c,origin,key,{seed,name:'My new ward'});
    assert.equal(small.floors.length,1);
    assert.deepEqual(drawing(p),drawing(small),label);
    checkInteriors({...c,interiors:[p]});
    const street=p.floors[0].objects;
    assert.equal(street.filter(isAddress).length,buildings,label);
    assert(street.some(o=>o.asset?.startsWith('realm-'+townStyle(slug).region+'-')),label);
    assert(street.some(o=>o.light?.nightOnly),label);
    assert(street.some(o=>o.note && o.light && !isAddress(o)),label);
    for (const dir of directions) {
      const [x,y]=landings[dir];
      assert.deepEqual(arrivalAt(p,dir),{x,y},label);
    }
    const floors=new Map(p.floors.map(f=>[f.id,f]));
    for (const f of p.floors) {
      assert(f.objects.some(o=>o.light && lampPoints(o,catalog,true).length),label+' / '+f.name);
      const stack=ordered(f.objects,f);
      for (const o of f.objects) {
        assert(o.kind!=='token');
        if (o.asset) assert(catalog.has(o.asset),o.asset);
        const [l,t,r,b]=bounds(o);
        assert(l>=-.001 && t>=-.001 && r<=p.width+.001 && b<=p.height+.001,label);
        if (!o.toFloor) continue;
        assert.equal(hit(stack,o),o,label+' / '+f.name);
        assert(floors.get(o.toFloor).objects.some(q=>q.toFloor===f.id),label);
      }
    }
  }
});

test('Mirrored stages light the mask and docked ships clear the piers, houses and other boats', () => {
  const c=campaign('granda'), turns=new Set();
  for (const seed of ['','a','b','c','d','e','f','g','h',...seeds]) {
    const options={seed,overviewOnly:true};
    const stage=makeExpansion(c,origin,'entertainment',options).floors[0].objects;
    const mask=stage.find(o=>o.note);
    turns.add([mask.angle,!!mask.flip].join('/'));
    const spots=stage.filter(o=>o.light?.cone===40);
    assert.equal(spots.length,4);
    for (const o of spots) assert(reaches(lampPoints(o,catalog,true)[0],mask));
    const docks=makeExpansion(c,origin,'docks',options).floors[0].objects;
    const ships=docks.filter(o=>['transit-galley','transit-barge'].includes(o.asset));
    assert.equal(ships.length,2);
    for (const o of ships) {
      const [x,y,r,b]=bounds(o);
      for (const p of docks) {
        if (p===o || p.kind==='floor' && !['teakdeck','pebbles'].includes(p.style)) continue;
        const [left,top,right,bottom]=bounds(p);
        assert(x>=right || y>=bottom || r<=left || b<=top,p.asset || p.style);
      }
    }
  }
  assert.equal(turns.size,4);
});
