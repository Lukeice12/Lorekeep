import test from 'node:test';
import assert from 'node:assert/strict';
import { steamLore } from '../public/steam-lore.mjs';
import { makeSteamCity } from '../public/interiors/steam-cities.mjs';
import { bounds, canLink, catalog, hit, ordered, templates, textures, token } from '../public/interiors/model.mjs';
import { isAddress, isRoof } from '../public/interiors/large-towns.mjs';
import { onPiece, walkableStep } from '../public/interiors/construction.mjs';
import { arrivalAt, directions } from '../public/interiors/districts.mjs';
import { carryParty } from '../public/interiors/explore.mjs';
import { isLightSource } from '../public/interiors/light-sources.mjs';
import { checkInteriors, projectInterior } from '../public/interiors/schema.mjs';

const slugs=Object.keys(steamLore).filter(slug=>!['sky-tower','drowned-eye','great-scar'].includes(slug));
const place={id:'place',type:'location'};
const plans=Object.fromEntries(slugs.map(slug=>[slug,makeSteamCity(slug,place.id,steamLore[slug].name)]));
const street=slug=>plans[slug].floors[0].objects;
const heroes=Array.from({length:6},(_,i)=>({id:'hero-'+i,type:'character',visible:true}));
const people=new Map(heroes.map(e=>[e.id,e]));
const wet=new Set(['water','deepwater','swamp','lava']);

test('All 17 Steam towns have editable, bounded, reproducible streets and all 51 local landmarks',()=>{
  assert.equal(slugs.length,17);
  const ids=new Set(), layouts=new Set();
  const keys=new Set([...templates.map(t=>t[0]),'kana-tower','dawn-crystal-castle']);
  const landscape=plan=>plan.floors[0].objects.map(({id,toFloor,...o})=>o);
  for(const [slug,plan] of Object.entries(plans)) {
    const campaign={entries:[place],interiors:[plan]};
    checkInteriors(campaign);
    assert.equal(plan.name,steamLore[slug].name);
    assert.equal(plan.locationId,place.id);
    assert.equal(plan.district.townId,plan.id);
    assert(plan.townStreet);
    assert(Buffer.byteLength(JSON.stringify(plan))<1_000_000,slug);
    for (const dir of directions) assert(arrivalAt(plan,dir),slug+' '+dir);
    for(const landmark of steamLore[slug].landmarks)
      assert(street(slug).some(o=>o.name===landmark),slug+' '+landmark);
    const roofLayout=street(slug).filter(isRoof).map(o=>[o.x,o.y,o.w,o.h,o.angle]);
    assert(roofLayout.length>=5,slug);
    layouts.add(JSON.stringify(roofLayout));
    const copy=makeSteamCity(slug,place.id,'Second printing');
    assert.equal(copy.name,'Second printing');
    assert.deepEqual(landscape(copy),landscape(plan),slug);
    for(const p of [plan,copy]) for(const o of [p,...p.floors,...p.floors.flatMap(f=>f.objects)]) {
      assert(!ids.has(o.id),slug+' '+o.id);
      ids.add(o.id);
    }
    for(const [i,f] of plan.floors.entries()) {
      if(i) assert(keys.has(f.addressKey),slug+' '+f.addressKey);
      for (const o of f.objects) {
        assert.notEqual(o.kind,'token');
        if(o.style) assert(Object.hasOwn(textures,o.style),o.style);
        if(o.asset) assert(catalog.has(o.asset),o.asset);
        const [l,t,r,b]=bounds(o);
        assert(l>=-.001 && t>=-.001 && r<=plan.width+.001 && b<=plan.height+.001,
          [slug,f.name,o.asset||o.kind,l,t,r,b].join(' / '));
      }
    }
  }
  assert.equal(layouts.size,17);
  assert.throws(()=>makeSteamCity('constructor'),/Unknown city/);
});

test('All addresses and stairways are selectable, reciprocal and private to their own floor',()=>{
  for(const [slug,plan] of Object.entries(plans)) {
    const campaign={entries:[place],interiors:[plan]};
    const reached=new Set([plan.floors[0]]);
    for(const f of reached) {
      const sorted=ordered(f.objects,f);
      for(const passage of sorted.filter(o=>o.toFloor || o.steamLink)) {
        assert(canLink(passage));
        assert.equal(hit(sorted,passage),passage,slug+' '+f.name+' '+passage.name);
        if(!passage.toFloor) continue;
        const dest=plan.floors.find(other=>other.id===passage.toFloor);
        assert(dest.objects.some(o=>o.toFloor===f.id),slug+' '+f.name);
        reached.add(dest);
      }
      const shared=projectInterior(campaign,plan.id,f.id).interiors[0];
      assert.deepEqual(shared.floors.map(f=>f.id),[f.id]);
      assert(shared.floors[0].objects.every(o=>!o.note&&!o.steamLink&&!o.destination&&!o.toFloor));
    }
    assert.equal(reached.size,plan.floors.length,slug);
    const roofs=street(slug).filter(isRoof);
    for(const [i,o] of roofs.entries()) {
      assert(isAddress(o));
      const [x,y,r,b]=bounds(o);
      for (const next of roofs.slice(i+1)) {
        const [l,t,u,v]=bounds(next);
        assert(x>=u||y>=v||r<=l||b<=t,slug+' '+o.name+' overlaps '+next.name);
      }
      assert(!street(slug).some(q=>q!==o&&q.kind==='prop'&&q.layerId!=='terrain'&&hit([o],q,-.001)),
        slug+' '+o.name);
    }
  }
});

test('Six travellers can enter every building and return to a dry landing clear of all roofs',()=>{
  for (const [slug,plan] of Object.entries(plans)) {
    const outside={...plan.floors[0],objects:[...street(slug),...heroes.map((e,i)=>token(e.id,12+i*2,15))]};
    const town={...plan,floors:[outside,...plan.floors.slice(1)]};
    const roofs=outside.objects.filter(isRoof);
    for (const roof of roofs) {
      const moved=carryParty(town,outside,roof,people);
      const inside=moved.floors.find(f=>f.id===roof.toFloor);
      assert.equal(inside.objects.filter(o=>o.kind==='token').length,6);
      const exit=inside.objects.find(o=>o.toFloor===outside.id);
      const home=carryParty(moved,inside,{...exit,doorState:'open'},people);
      const party=home.floors[0].objects.filter(o=>o.kind==='token');
      assert.equal(party.length,6);
      for(const hero of party) {
        assert(!roofs.some(q=>onPiece(q,hero)),slug+' '+roof.name);
        const surface=outside.objects.findLast(q=>q.kind==='floor'&&onPiece(q,hero));
        assert(surface&&!wet.has(surface.style),slug+' '+roof.name);
      }
    }
  }
});

test('The tower stair, airfield, docks, winter lights and war damage are live builder pieces',()=>{
  const kana=plans.kana;
  assert(kana.height>kana.width && kana.height>=340);
  assert(street('kana').filter(isAddress).length>=60);
  assert(street('kana').filter(o=>o.asset==='brass-plane').length>=3);
  const tower=street('kana').find(o=>o.name==='Northern tower gatehouse');
  const pocket=street('kana').find(o=>o.name==='The Rime Pocket'&&isAddress(o));
  assert(pocket.x<tower.x && tower.x<kana.width/2 && Math.max(tower.y,pocket.y)<kana.height*.1);
  const foundry=street('kana').find(o=>o.name==='The Central Boiler House');
  const station=street('kana').find(o=>o.name==='Grand Terminus');
  assert(foundry.y>kana.height*.4 && station.y>kana.height*.65);
  assert(street('kana').filter(o=>o.y<foundry.y && ['roof-clock','roof-darksteel'].includes(o.asset)).length>=8);
  assert(street('kana').filter(o=>o.asset==='brass-plane').every(o=>o.y>station.y));
  const floor=kana.floors.find(f=>f.id===tower.toFloor);
  assert(floor.objects.some(o=>o.asset==='spiral-stairs'&&o.steamLink==='sky-tower'));
  for(const slug of ['kana','dashnormantica']) assert(street(slug).filter(o=>o.asset==='locomotive').length>=4);
  for(const slug of ['holy-city','zenopolitan','dashnormantica'])
    assert(street(slug).filter(o=>o.asset==='rowboat').length>=8);
  assert(street('leinum').filter(isLightSource).length>45);
  assert(street('xinagaom').some(o=>o.kind==='wall'&&o.durability?.hp===0));
  assert(street('satus').some(o=>o.asset==='broken-monument'&&o.h>=30));
  assert(street('lilium').some(o=>o.asset==='roof-darksteel'&&o.x===plans.lilium.width/2));
});

test('Hanging walks join raised platforms without a movement break at either end',()=>{
  const high=plans.graindonedain;
  assert(high.width>high.height*2);
  const houses=street('graindonedain').filter(isAddress);
  assert(houses.length>=20&&houses.some(o=>o.x<high.width*.1)&&houses.some(o=>o.x>high.width*.9));
  assert(street('graindonedain').filter(o=>o.structure==='bridge').length>=30);
  for(const slug of ['graindonedain','purlpurn']) {
    const objects=street(slug), bridges=objects.filter(o=>o.structure==='bridge');
    assert(bridges.length>=7,slug);
    for (const o of bridges) {
      assert(o.walkable&&o.elevation>=25);
      const t=o.angle*Math.PI/180;
      const point=d=>({x:o.x+d*Math.cos(t),y:o.y+d*Math.sin(t)});
      for(const s of [-1,1]) {
        const p=point(s*(o.w/2+1));
        assert(objects.some(q=>q.structure==='platform'&&onPiece(q,p)),slug+' '+o.name);
        assert(walkableStep(objects,p,point(s*(o.w/2-1))),slug+' '+o.name);
      }
    }
  }
});

test('Granda has mainland approaches on three sides and a southern beach below the crater',()=>{
  const plan=plans.granda, objects=street('granda');
  const tile=(x,y)=>objects.findLast(o=>o.kind==='floor'&&onPiece(o,{x,y})).style;
  for(const [x,y] of [[14,1],[1,62],[plan.width-1,57]]) assert.equal(tile(x,y),'trail');
  assert.equal(tile(54,91),'beach');
  assert.equal(tile(54,plan.height-1),'deepwater');
  assert(objects.some(o=>o.style==='lava'));
  assert(objects.some(o=>o.structure==='bridge' && o.name==='Caldera bridge'));
});
