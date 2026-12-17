import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { tableServer, image, seedTable } from './table-fixture.mjs';
import { sheetEvents } from '../lib/sheet-events.mjs';
import { paladin } from './hero-custom-fixture.mjs';
import { mapBeyondCharacter } from '../lib/beyond-map.mjs';
import { createBeyondService } from '../lib/beyond.mjs';
import { checkUpload, portraitReader, portraitLimit } from '../lib/portraits.mjs';
import { mergeBeyond, syncValid } from '../public/beyond-sync.mjs';
import { refreshBonuses, relatedRow, reconcileLinks } from '../public/sheet-links.mjs';
import { sheetExpected } from '../public/hero-actions.mjs';
import { customize } from '../lib/sheet-custom.mjs';
import { detailError } from '../public/sheet-details.mjs';

const attackNames = ['Lionheart','Unarmed Strike','Fire’s Burn (Fire Giant)','Create flowers','Remove doors and windows'];
const named=(rows,name)=>rows.find(r=>r.name===name);
const project=()=>mapBeyondCharacter(paladin());
const character=store=>store.read().campaigns[0].entries[0];
const endpoint='/api/sheet/play';
const request=(e,change)=>({characterId:e.id,...change,expected:sheetExpected(e,change)});
const change=(list,row,value,pin)=>({action:'custom',list,row,value,pin});

test('Equipped customized weapon, active feature, unarmed and explicitly pinned custom spells match the Actions table',()=>{
  const raw=paladin();
  raw.classes[0].classFeatures.push({definition:{id:300,classId:71,name:'Unselected subclass',requiredLevel:3}});
  const sheet=mapBeyondCharacter(raw);
  assert.equal(detailError(sheet.details),'');
  assert.equal(sheet.details.attacksPerAction,2);
  assert.deepEqual(sheet.attacks.map(a=>a.name),attackNames);
  assert.deepEqual(sheet.attacks.map(a=>a.hit),[7,7,null,3,3]);
  assert.deepEqual(sheet.attacks.map(a=>a.damage),['2d6+4','5','1d10','','']);
  assert.deepEqual(sheet.attacks.map(a=>a.range),['5 ft.','5 ft.','','Sight','']);
  const gear=sheet.details.inventory;
  assert.deepEqual(gear.map(i=>i.name),['Greatsword','Lionheart']);
  assert.notEqual(gear[0].meta.ref,gear[1].meta.ref);
  assert.equal(relatedRow(sheet,'attacks',0).item,gear[1]);
  assert.equal(gear[1].meta.base,'Greatsword');
  assert.match(sheet.attacks[0].notes,/Martial, Heavy, Two-Handed, Graze.*Speak the oath/);
  assert.equal(gear[1].meta.mastery,true);
  assert.doesNotMatch(JSON.stringify(sheet),/Death Coil|Unselected subclass|Future action|Wrong entity/);
  const burn=relatedRow(sheet,'attacks',2).item;
  assert.deepEqual([burn.max,burn.uses,burn.meta.recovery],[3,0,'long']);
  assert.equal(relatedRow(sheet,'attacks',3).list,'spellbook');
  for (const name of ['Command','Searing Smite','Zone of Truth']) {
    assert.equal(named(sheet.details.spellbook,name).meta.dc,14);
    assert.equal(named(sheet.attacks,name),undefined);
  }
  raw.customActions[0].displayAsAttack=false;
  raw.classSpells[0].spells[0].displayAsAttack=true;
  const changed=mapBeyondCharacter(raw);
  assert.ok(named(changed.details.spellbook,'Create flowers'));
  assert.ok(!named(changed.attacks,'Create flowers'));
  assert.ok(named(changed.attacks,'Command'));
});

test('A legacy link upgrades without doubling the swords or retaining obsolete class resources and save spells',()=>{
  const fresh=project();
  const loose=(name,hit=3,damage='')=>({name,hit,dc:null,range:'',notes:'',damage});
  const older={
    name:fresh.name,attacks:[loose('Greatsword',7,'2d6+4'),loose('Greatsword',7,'2d6+4'),
      ...attackNames.slice(3).map(n=>loose(n)),...['Command','Searing Smite','Zone of Truth'].map(n=>({...loose(n),hit:null,dc:14}))],
    details:{inventory:[{name:'Greatsword',quantity:1,equipped:false},{name:'Greatsword',quantity:1,equipped:true}],
      features:[{name:'Death Coil: Dice Pool',uses:0,max:4},{name:'Channel Divinity',max:2,uses:0}]}};
  const sheet=mergeBeyond({},older,'701',{now:10}).next;
  sheet.attacks.push(loose('Locally added strike',8,'1d6+2'));
  sheet.details.inventory.push({name:'Parcel'});
  const before=structuredClone(sheet);
  const {next}=mergeBeyond(sheet,fresh,'701',{now:20});
  assert.deepEqual(sheet,before);
  assert.deepEqual(next.attacks.map(a=>a.name),[...attackNames,'Locally added strike']);
  assert.deepEqual(next.details.inventory.map(a=>a.name),['Greatsword','Lionheart','Parcel']);
  assert.equal(relatedRow(next,'attacks',0).row,1);
  assert.doesNotMatch(JSON.stringify(next.details.features),/Death Coil/);
  assert.equal(syncValid(next.beyondSync,next.beyond),true);
  assert.deepEqual(mergeBeyond(next,project(),'701',{now:30}).next,next);
});

test('A custom action follows score and proficiency changes, while manual bonuses and complete notes survive edits',()=>{
  const initial=mergeBeyond({},project(),'701').next;
  const entry=relatedRow(initial,'attacks',3);
  assert.equal(entry.item.meta.stat,6);
  const spell=structuredClone(entry.item);
  spell.notes='A'.repeat(720);
  Object.assign(spell.meta,{proficient:true,bonus:1});
  customize(initial,change('spellbook',entry.row,spell,true));
  assert.equal(initial.attacks[3].hit,7);
  const before=structuredClone(initial);
  const remote=paladin();
  remote.stats[5].value=18;
  const {next}=mergeBeyond(initial,mapBeyondCharacter(remote),'701');
  assert.deepEqual(initial,before);
  assert.equal(next.attacks[3].hit,8);
  assert.equal(next.attacks[4].hit,4);
  const draft=structuredClone(next);
  draft.attacks[4].hit=12;
  reconcileLinks(next,draft);
  draft.proficiency=4;
  refreshBonuses(draft);
  assert.equal(draft.attacks[3].hit,9);
  assert.equal(draft.attacks[4].hit,12);
  assert.equal(relatedRow(draft,'attacks',4).item.meta.stat,undefined);
  assert.equal(relatedRow(draft,'attacks',3).item.notes.length,720);
  assert.equal(draft.attacks[3].notes.length,400);
  const link=relatedRow(draft,'attacks',3);
  customize(draft,change(link.list,link.row,link.item,false));
  const later=mergeBeyond(draft,mapBeyondCharacter(remote),'701').next;
  assert.equal(named(later.attacks,spell.name),undefined);
  assert.equal(named(later.details.spellbook,spell.name).notes,spell.notes);
});

test('Avatar reads are confined to supported Beyond routes, bounded, and tolerate mislabeled PNGs',async()=>{
  const bytes=Buffer.from(image.split(',')[1],'base64');
  const url='https://www.dndbeyond.com/avatars/222/6/portrait.jpeg';
  const calls=[];
  const fetchImpl=async (u,opts)=>{
    calls.push([u,opts]);
    return new Response(bytes,{headers:{'content-type':'image/jpeg'}});
  };
  const read=portraitReader({fetchImpl});
  for (const avatarUrl of ['https://other.invalid/avatars/222/6/portrait.jpeg',url.replace('https','http'),
    url.replace('/avatars/','/profiles/'),url.replace('portrait.jpeg','art.svg'),url.replace('www.','hello@www.')])
    assert.equal(await read({avatarUrl}),undefined);
  assert.equal(calls.length,0);
  assert.equal(await read({decorations:{avatarUrl:url+'?width=128&token=secret&width=other'}}),image);
  assert.equal(await read({avatarUrl:url+'?width=128'}),image);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],url+'?width=128');
  assert.equal(calls[0][1].credentials,'omit');
  assert.equal(calls[0][1].redirect,'error');
  for (const res of [
    new Response(bytes,{headers:{'content-type':'text/html'}}),
    new Response(bytes,{headers:{'content-type':'image/png','content-length':String(portraitLimit+1)}}),
    new Response('<svg/>',{headers:{'content-type':'image/png'}}),
    new Response(Buffer.concat([bytes,Buffer.alloc(portraitLimit)]),{headers:{'content-type':'image/png'}}),
    new Response(bytes,{status:302,headers:{'content-type':'image/png'}})
  ]) assert.equal(await portraitReader({fetchImpl:async()=>res})({avatarUrl:url}),undefined);
  assert.equal(await portraitReader({fetchImpl:async()=>{throw Error('offline');}})({avatarUrl:url}),undefined);
  assert.throws(()=>checkUpload('data:image/svg+xml;base64,PHN2Zy8+'));
  assert.throws(()=>checkUpload('/api/assets/'+'e'.repeat(64)+'.jpg'));
});

async function session(t) {
  const provider={fetchCharacter:async()=>paladin(),readPortrait:async()=>image};
  const table=await tableServer(undefined,undefined,provider);
  t.after(table.close);
  const state=table.store.read(), pc=state.campaigns[0].entries[0];
  const copy=mergeBeyond({},project(),'701').next;
  Object.assign(pc,copy,{resources:copy.vitals});
  delete pc.vitals;
  table.store.write(state);
  const sync=createBeyondService(table.store,()=>{},provider);
  t.after(()=>sync.close());
  const {origin}=await table.start();
  const join=async (role,id='')=>table.joinSeat(await table.invite(role,id,role));
  const owner=await join('player','a'),other=await join('player','b');
  const dm=await join('dm'), spectator=await join('spectator');
  const view=async seat=>(await table.guest('/api/table',null,seat.cookie)).data.sheet;
  const post=async (cmd,seat=owner,endpointName=endpoint)=>table.guest(endpointName,cmd,seat.cookie);
  return {...table,origin,owner,other,dm,spectator,view,post,sync};
}

test('Row edits are scoped to one character, check concurrent changes, and reject forged links and unsupported fields',async t=>{
  const {post,owner,view,other,spectator,dm,campaignId,store}=await session(t);
  const hero=await view(owner);
  assert.ok(hero.attacks[0].meta.ref);
  const spell={name:'Ink',meta:{kind:'spell',hit:4,activation:'action',range:'Touch'}};
  const add=change('spellbook',-1,spell,true);
  const cmd=request(hero,add);
  const initial=store.revision();
  for (const seat of [other,spectator]) assert.equal((await post(cmd,seat)).status,403);
  assert.equal((await post({...cmd,characterId:'b'})).status,403);
  for (const value of [
    {...spell,secret:'GM'},
    {...spell,meta:{kind:'weapon',hit:10}},
    {...spell,meta:{...spell.meta,ref:hero.attacks[0].meta.ref}},
    {...spell,meta:{kind:'spell',hit:1,target:'b'}},
    {...spell,meta:{kind:'spell',damage:'bad roll'}},
    {...spell,meta:{kind:'spell'}}
  ]) assert.equal((await post({...cmd,value})).status,400);
  assert.equal(store.revision(),initial);
  assert.equal((await post(cmd)).status,200);
  const updated=await view(owner), row=updated.details.spellbook.length-1;
  const added=updated.details.spellbook[row];
  assert.match(added.meta.ref,/^local-/);
  assert.deepEqual(added.meta.ref,updated.attacks.at(-1).meta.ref);
  const edit=request(updated,change('spellbook',row,{...added,name:'Amber ink'},true));
  const remove=request(updated,change('spellbook',row,null,false));
  assert.equal((await post({...edit,campaignId},dm)).status,200);
  assert.equal((await post(remove)).status,409);
  assert.equal((await view(owner)).attacks.at(-1).name,'Amber ink');
  assert.equal(character(store).secret,'PRIVATE LORE');
  assert.doesNotMatch(JSON.stringify(await view(other)),/Amber ink|PRIVATE LORE/);
  const current=await view(owner);
  assert.equal((await post(request(current,change('spellbook',row,null,false)))).status,200);
  assert.doesNotMatch(JSON.stringify(await view(owner)),/Amber ink/);
});

test('Portrait is fetched once per change, remains private and a PC override can be restored by a DM',async t=>{
  const {sync,view,owner,other,dm,spectator,post,store,guest,campaignId}=await session(t);
  await sync.scan();
  const revision=store.revision(), hero=await view(owner);
  const id=checkUpload(image);
  assert.equal(hero.beyondPortrait,id);
  await sync.scan();
  assert.equal(store.revision(),revision);
  for (const seat of [owner,dm]) assert.equal((await guest(id,null,seat.cookie)).status,200);
  for (const seat of [other,spectator]) assert.equal((await guest(id,null,seat.cookie)).status,404);
  assert.doesNotMatch(JSON.stringify(await view(other)),/api\/assets/);
  const pic='/api/sheet/portrait', set=value=>request(hero,{action:'portrait',value});
  assert.equal((await post(set(id),owner,pic)).status,400);
  assert.equal((await post(set('data:image/svg+xml;base64,PHN2Zy8+'),owner,pic)).status,400);
  assert.equal((await post(set(image),other,pic)).status,403);
  assert.equal((await post(set(image),owner,pic)).status,200);
  assert.equal((await post(set(null),owner,pic)).status,409);
  await sync.scan();
  const fresh=await view(owner);
  assert.equal(fresh.sheetPortrait,id);
  const restore={...request(fresh,{action:'portrait',value:null}),campaignId};
  assert.equal((await post(restore,dm,pic)).status,200);
  assert.equal(character(store).sheetPortrait,undefined);
  assert.equal(character(store).beyondPortrait,id);
});

test('A repeated feature cannot erase the attack it tracks or a homebrew action of the same name',()=>{
  const raw=paladin();
  const original=raw.actions.race[0];
  raw.race.racialTraits=[{definition:{name:original.name},limitedUse:{maxUses:3,numberUsed:1}}];
  raw.customActions.push({id:'extra',name:original.name,actionType:1,fixedToHit:8,displayAsAttack:true});
  const sheet=mapBeyondCharacter(raw);
  const links=sheet.attacks.flatMap((a,i)=>a.name===original.name?[relatedRow(sheet,'attacks',i)]:[]);
  assert.equal(links.length,2);
  assert.notEqual(links[0].row,links[1].row);
  assert.equal(links[0].item.meta.damage,'1d10');
  assert.equal(links[0].item.uses,0);
  assert.equal(links[1].item.meta.hit,8);
});

test('Sheet notifications contain no campaign data and cannot signal another character or hidden DM changes',t=>{
  let notify;
  const events=sheetEvents({onWrite(fn){notify=fn;return ()=>{};}});
  t.after(()=>events.close());
  const original=seedTable(),member={id:'seat',role:'player',characterId:'a',campaignId:original.id};
  const attach=(seat,once=false)=>{
    const wire=[];
    const res=Object.assign(new EventEmitter(),{
      writeHead(){},flushHeaders(){},write(m){wire.push(m);},
      end(m){if (m) wire.push(m);this.writableEnded=true;this.emit('close');}
    });
    events.connect(res,seat,once);
    wire.length=0;
    return wire;
  };
  const host=attach();
  const context=()=>({member,settings:{scene:null,combat:false,discord:''}});
  const player=attach(context),relay=attach(context,true);
  const draft=structuredClone(original);
  draft.entries[1].details={notes:'Another sheet'};
  draft.entries[0].secret='Concealed DM change';
  notify([original],[draft]);
  assert.deepEqual(host,['data: changed\n\n']);
  assert.deepEqual(player,[]);
  assert.deepEqual(relay,[]);
  const latest=structuredClone(draft);
  latest.entries[0].details={notes:'Visible note'};
  notify([draft],[latest]);
  assert.deepEqual(player,['data: changed\n\n']);
  assert.deepEqual(relay,['changed']);
  const removed=structuredClone(latest);
  removed.entries.shift();
  notify([latest],[removed]);
  assert.equal(player.length,2);
  assert.equal(relay.length,1);
});
