import test from 'node:test';
import assert from 'node:assert/strict';
import { siteFor, playableMap } from '../public/embersea.mjs';
import { steamLore } from '../public/steam-lore.mjs';
import { buildSteamMap, steamDecorVersion } from '../public/steam-atlas.mjs';
import { bounds, catalog, hit, ordered } from '../public/interiors/model.mjs';
import { barriers } from '../public/interiors/explore.mjs';
import { onPiece } from '../public/interiors/construction.mjs';
import { isLightSource, lampPoints } from '../public/interiors/light-sources.mjs';
import { checkInteriors } from '../public/interiors/schema.mjs';
import { decorPacks } from '../public/interiors/decor-packs.mjs';
import { guard, roomsOf, solid } from '../public/interiors/steam-dress-kit.mjs';
import { addressBrief, addressKeys } from '../public/interiors/steam-dress-addresses.mjs';
import { guestModule } from '../lib/guest-assets.mjs';

const art=new Set(decorPacks.flat().map(a=>a.id));
const place=slug=>({id:'location',type:'location',name:steamLore[slug].name,atlasKey:'steam-'+slug});
const fresh=slug=>buildSteamMap(slug,place(slug));
const lit=o=>o.light?.radius&&isLightSource(o)&&lampPoints(o).length>0;
const overlap=([x,y,r,d],[a,b,c,e],pad)=>x<c+pad&&r>a-pad&&y<e+pad&&d>b-pad;

test('all Steam locations serve their dressed map, including the optional template branches',()=>{
  let floors=0,maps=0,lights=0,extra=0;
  for(const slug of Object.keys(steamLore)){
    const e=place(slug);
    for(const {key} of siteFor(e).maps){
      const p=playableMap({},e,key);
      const old=buildSteamMap(slug,e,key,{decorate:false});
      const c={entries:[e],interiors:[p]};
      assert.equal(playableMap(c,e,key),p);
      assert.equal(p.atlasTemplate,key);
      assert.equal(p.steamDecor,steamDecorVersion);
      assert.equal(p.floors.length,old.floors.length);
      checkInteriors(c);
      maps++;
      for(const [i,f] of p.floors.entries()){
        const label=slug+' / '+key+' / '+f.name;
        const stock=old.floors[i];
        assert.equal(f.name,stock.name,label);
        assert.equal(f.addressKey,stock.addressKey,label);
        assert.deepEqual(f.exploration,stock.exploration,label);
        assert(f.objects.length>=stock.objects.length,label);
        const additions=f.objects.slice(stock.objects.length);
        assert(additions.every(o=>o.kind==='prop'&&!o.toFloor&&!o.destination&&!o.blocksMove&&!o.blocksSight),label);
        assert(!f.objects.some(o=>o.kind==='token'),label);
        assert(f.objects.some(o=>art.has(o.asset)),label);
        assert(f.objects.some(lit),label);
        assert(additions.length||stock.objects.some((o,j)=>o.asset!==f.objects[j].asset),label);
        lights+=f.objects.filter(lit).length;
        extra+=additions.length;
        floors++;
      }
    }
  }
  assert.equal(maps,152);
  assert.equal(floors,646);
  assert(lights>6200);
  assert(extra>5200);
});

test('shared building templates inherit their own climate, neighbourhood and shrine',()=>{
  for(const [slug,name,style] of [
    ['vernie','The Cellar','blackpavers'],['leinum','The Log Hall','snowdunes'],
    ['xinagaom','Plum Shrine','snowdunes'],['satus','The Common Hearth','snow'],
    ['city-of-blood','Darksteel Spires','bloodtide'],['lilium','The Dark Tower','stardust'],
    ['purlpurn','Amber Treehouses','autumn'],
  ]){
    const floor=fresh(slug).floors.find(f=>f.name===name);
    assert(floor.objects.some(o=>o.kind==='floor'&&o.style===style),name);
  }
  const chapel=fresh('lilium').floors.find(f=>f.name==='Chapel of Petals');
  assert(chapel.objects.some(o=>o.asset==='realm-lilium-oracle'&&o.motion==='fairies'&&lit(o)));
  assert(!chapel.objects.some(o=>o.asset==='realm-holy-helios'));
});

test('each address is distinct and keeps the entrances, clues, doors and vision barriers of the original',()=>{
  const keys=new Set(),styles=new Set();
  let rooms=0,fronts=0;
  for(const slug of Object.keys(steamLore)){
    if(siteFor(place(slug)).kind!=='city')continue;
    const plan=fresh(slug);
    const original=buildSteamMap(slug,place(slug),'steam-'+slug,{decorate:false});
    for(const [i,f] of plan.floors.entries()){
      if(!i)continue;
      const before=original.floors[i];
      const message=slug+' / '+f.name;
      assert(addressBrief(f),message);
      keys.add(f.addressKey);
      if(!f.name.includes(' · '))fronts++;
      const signature=f.objects.map(o=>[o.asset,o.style,o.x-plan.width/2,o.y-plan.height/2,o.light?.radius].join(',')).join('|');
      assert(!styles.has(signature),message);
      styles.add(signature);
      assert(f.objects.filter(o=>art.has(o.asset)).length>=10,message);
      for(const purpose of ['move','sight','light'])
        assert.deepEqual(barriers(f.objects,purpose),barriers(before.objects,purpose),message);
      const previous=ordered(before.objects,before), order=ordered(f.objects,f);
      for(const [j,o] of before.objects.entries()){
        const revised=f.objects[j];
        assert.equal(revised.kind,o.kind,message);
        assert.equal(revised.note,o.note,message);
        assert.deepEqual(revised.interaction,o.interaction,message);
        assert.equal(revised.steamLink,o.steamLink,message);
        if(o.toFloor)assert.equal(plan.floors.findIndex(l=>l.id===revised.toFloor),original.floors.findIndex(l=>l.id===o.toFloor));
        if((o.kind==='door'||o.toFloor||o.steamLink||o.interaction||o.kind==='prop'&&(o.name||o.note))&&hit(previous,o)===o)
          assert.equal(hit(order,revised),revised,message+' · '+(o.name||o.asset||o.kind));
      }
      const placed=f.objects.slice(0,before.objects.length).filter(solid);
      for(const a of f.objects.slice(before.objects.length)){
        if(a.onSurface||!solid(a))continue;
        for(const b of placed){
          assert(!overlap(bounds(a),bounds(b),guard(b)?.55:-.12),
            message+' · '+a.asset+' on '+(b.asset||b.kind));
        }
      }
      for(const room of roomsOf(f)){
        if(room.w<3.6||room.h<3.6||room.w*room.h<36||!room.name)continue;
        assert(f.objects.some(o=>isLightSource(o)&&lampPoints(o).length&&onPiece(room,o)),message+' · '+room.name);
        rooms++;
      }
    }
  }
  assert.equal(fronts,265);
  assert.equal(styles.size,365);
  assert.deepEqual(keys,new Set(addressKeys));
  assert(rooms>900);
});

test('commissioned landmarks tell the right story and do not send the plans to guests',()=>{
  const kana=fresh('kana');
  const station=kana.floors.find(f=>f.name==='Grand Terminus');
  assert(station.objects.some(o=>o.asset==='transit-station-time'&&o.motion==='clock'));
  assert(!station.objects.some(o=>['lion-throne','royal-canopy'].includes(o.asset)));
  const hangar=kana.floors.find(f=>f.name==='Aeroplane Works');
  assert(hangar.objects.some(o=>o.asset==='transit-biplane'&&o.w>4));
  const cathedral=fresh('holy-city').floors.find(f=>f.name==='Cathedral of the Sun');
  assert(cathedral.objects.some(o=>o.asset==='realm-holy-helios'&&o.motion==='spin'&&o.light.radius>=100));
  for (const p of [kana,fresh('holy-city')])for(const f of p.floors)
    for(const o of f.objects)if(o.asset)assert(catalog.has(o.asset),o.asset);
  for(const name of ['streets','rooms','scenes','depths','addresses','quarters','excursions','expansion','bays','palettes'])
    assert.equal(guestModule('/interiors/steam-dress-'+name+'.mjs'),null);
});
