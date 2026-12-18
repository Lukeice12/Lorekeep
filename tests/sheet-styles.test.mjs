import test from 'node:test';
import assert from 'node:assert/strict';
import {palettes,frames,backdrops,diceFinishes,frameArt,defaultStyle,validStyle,styleOf,styleAttrs,firstSet,finishOf} from '../public/sheet-style.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {sheetExpected} from '../public/hero-actions.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {tableServer} from './table-fixture.mjs';

test('Saved style names stay at the same indices and matching sets have four distinct designs',()=>{
  const saved=[
    'Garnet|Clockwork|Crystal boughs|Caldera|Hearthfire|Sun court|Porcelain|Rainfall|Darksteel|Firefly|Winter lacquer|Broken blade|Moon crystal|Academy|Autumn court|Glacier|Sunlit reef|Ironworks|Thornwood|Black opal',
    'Plain|Astrolabe|Sunburst|Briar|Compass|Moon phases|Gearwork|Crystals|Vine|Laurel|Crown|Arcane seal|Pearls|Thorns|Starfall|Shield',
    'Citadel|Highlands|Star chart|Interlocking rings|Art deco|Tiled scales|Lattice|Fireflies|Dunes|Quilt|Branches|Rain|Plain',
    'Gem mix|Royal ruby|Deep sapphire|Jade glass|Amethyst|Molten gold|Frostfire|Blush opal|Darksteel|Fireflies|Bloodstone|Quicksilver|Moonshadow|Scrollwork|Wild amber|Whitecap|Abyss|Copperleaf|Forest mist|Aurora'
  ];
  assert.equal(firstSet,20);
  for(const [i,group] of [palettes,frames,backdrops,diceFinishes].entries()){
    const names=group.map(row=>Array.isArray(row)?row[0]:row);
    assert.equal(group.length,40);
    assert.equal(new Set(names).size,group.length);
    const old=saved[i].split('|');
    assert.deepEqual(names.slice(0,old.length),old);
  }
  assert.equal(new Set(frames.map((_,id)=>frameArt(id))).size,frames.length);
  for(const group of [palettes,diceFinishes])
    assert.equal(new Set(group.map(row=>row.slice(1).join())).size,group.length);
  for(let id=firstSet;id<palettes.length;id++){
    const cosmetics={palette:id,frame:id,backdrop:id,dice:id};
    assert.ok(validStyle(cosmetics));
    assert.equal(finishOf(id),diceFinishes[id]);
    assert.match(styleAttrs({details:{cosmetics}}),new RegExp('data-palette="'+id+'" data-dice-finish="'+id+'" data-backdrop="'+id+'"'));
  }
});

test('Sheet accents, portrait outlines and die numbers contrast with their base colors',()=>{
  function luminance(hex) {
    assert.match(hex,/^#[a-f0-9]{6}$/i);
    return [.2126,.7152,.0722].reduce((sum,weight,i)=>{
      const channel=parseInt(hex.slice(1+i*2,3+i*2),16)/255;
      return sum+weight*(channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);
    },0);
  }
  const ratio=(light,dark)=>(luminance(light)+.05)/(luminance(dark)+.05);
  for(const [name,night,body,ink,bright,trim] of palettes){
    luminance(body);
    assert(ratio('#fffdf9',ink)>=4.5,name);
    assert(ratio(bright,'#222431')>=4.5,name);
    assert(ratio(trim,night)>=4.5,name);
  }
  for(const [name,shadow,body,light,glint,ink,pattern] of diceFinishes.slice(1)){
    [shadow,light,glint].forEach(luminance);
    assert(ratio(ink,body)>=4.5,name);
    assert.match(pattern,/^[a-z]+$/);
  }
});

test('Each appearance option is a validated local ID without user markup or remote images',()=>{
  for(const [key,list] of Object.entries({palette:palettes,frame:frames,backdrop:backdrops,dice:diceFinishes})){
    for(let i=0;i<list.length;i++){
      const cosmetics={...defaultStyle,[key]:i};
      assert.ok(validStyle(cosmetics));assert.ok(!detailError({cosmetics}));
      assert.doesNotMatch(styleAttrs({details:{cosmetics}}),/url\(|http|javascript:/i);
      if(key==='frame'&&i>0)assert.match(frameArt(i),/^<svg.*look-ring/);
    }
    for(const value of [-1,0.5,list.length,'1','url(https://example.org)',{},null]){
      const cosmetics={...defaultStyle,[key]:value};
      assert.ok(!validStyle(cosmetics));assert.ok(detailError({cosmetics}));
      assert.equal(styleOf({details:{cosmetics}}),defaultStyle);
    }
  }
  assert.ok(!validStyle({...defaultStyle,src:'https://example.org'}));
  const sheet={name:'Nim',details:{cosmetics:{frame:5,palette:7,dice:10,backdrop:1}}};
  assert.deepEqual(mergeBeyond(sheet,{name:'Nim',details:{skills:{}}},'555').next.details.cosmetics,sheet.details.cosmetics);
});
test('Only the assigned sheet owner or DM can change appearance, including during hidden combat',async t=>{
  const table=await tableServer();t.after(table.close);await table.start({scene:null,combat:false,discord:''});
  const player=await table.joinSeat(await table.invite('Alice','a'));
  const other=await table.joinSeat(await table.invite('Bryn','b'));
  const play=(body,as=player)=>table.guest('/api/sheet/play',body,as.cookie);
  const own=(await table.guest('/api/table',null,player.cookie)).data.sheet;
  const action={action:'cosmetics',characterId:'a',value:{...defaultStyle,dice:4}};
  action.expected=sheetExpected(own,action,null);
  assert.equal((await play(action,other)).status,403);
  assert.equal((await play({...action,value:{...defaultStyle,dice:608}})).status,400);
  assert.equal((await play(action)).status,200);
  assert.equal((await play(action)).status,409);
  const fresh=(await table.guest('/api/table',null,player.cookie)).data.sheet;
  assert.equal(fresh.details.cosmetics.dice,4);
  assert.equal(fresh.vitals.hp,own.vitals.hp);
  assert.deepEqual(fresh.attacks,own.attacks);
});
