import test from 'node:test';
import assert from 'node:assert/strict';
import {traveler} from './character-file-fixture.mjs';
import {image,tableServer} from './table-fixture.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {makeCharacterFile,readCharacterFile,characterFileLimit} from '../public/character-file.mjs';
import {saveBuild} from '../lib/character-builder.mjs';
import {draftFrom,buildMark,blankDraft,setRules,addClass,suggest} from '../public/creator/draft.mjs';
import {classes} from '../public/creator/catalog.mjs';
import {supportsClassic} from '../public/creator/classic.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {relatedRow} from '../public/sheet-links.mjs';
import {portraitLimit,portraitBodyLimit} from '../lib/portraits.mjs';

const path='/api/sheet/build';
const command=characterFile=>({characterId:'',expected:buildMark({}),characterFile});
const roundtrip=(sheet,options)=>readCharacterFile(JSON.parse(JSON.stringify(makeCharacterFile(sheet,options))));
const quick=()=>makeCharacterFile({name:'Thorn',maxHp:13,details:{inventory:[{name:'Letter',quantity:1}]}});
test('A portable build can reopen in Manage for each class and edition at levels 1, 5, 11 and 20',()=>{
  for(const name of classes)for(const level of [1,5,11,20])for(const edition of ['2014','2024']){
    if(edition==='2014'&&!supportsClassic(name))continue;
    const b=blankDraft();b.name='Marin';setRules(b,edition);addClass(b,name,level);suggest(b);
    const original=projectBuild(b),copy=roundtrip(original),reopened=projectBuild(draftFrom(copy),copy);
    const label=name+' '+level+' '+edition;
    assert.deepEqual(copy.build.classes,original.build.classes,label);
    assert.deepEqual(reopened.scores,original.scores,label);
  }
});
test('Only sheet rules, appearance and personal money travel by default. Spent resources refresh without mutating the source.',()=>{
  const s=traveler();
  const privateTag='never-include-this';
  for(const key of ['id','player','summary','notes','secret','tags','knownLanguages','originStory','owner','campaignId','portrait',
    'beyond','beyondPortrait','beyondSync','library','libraryCopies','progression','approvals','vitals','resources','combat','sharing'])s[key]=privateTag;
  Object.assign(s.details,{mutagens:{prepared:['Celerity'],spent:[0],active:['Celerity'],suppressed:''},
    restMax:s.maxHp,rollChoices:{initiative:'advantage'},pact:{used:1,max:2,level:2}});
  s.maxHp+=15;
  s.details.features.push({name:'Pool',max:4,uses:1,meta:{kind:'action',restValue:2}},{name:'Focus',max:3,uses:3});
  s.details.inventory.push({name:'Ring',meta:{kind:'item',chargeMax:5,chargesUsed:2,storedSpells:[{name:'Private spell',level:2}]}});
  const original=structuredClone(s);
  const c=roundtrip(s);
  assert.deepEqual(s,original);
  assert.doesNotMatch(JSON.stringify(c),/never-include-this|Private|My journal|Quick notes|private-wolf|Celerity|sheetPortrait|rollChoices|inspiration|conditions|restMax|mutagens/);
  assert.equal(c.maxHp,s.details.restMax);assert.equal(c.details.pact.used,0);assert.equal(c.details.slots[1].used,0);
  assert.equal(c.details.hitDice,'5/5 d6');assert.equal(c.details.features.at(-2).uses,2);assert.equal(c.details.features.at(-1).uses,0);
  assert.equal(c.details.inventory.at(-1).meta.chargesUsed,0);
  assert.equal(c.details.appearance,s.details.appearance);assert.equal(c.face,s.face);
  assert.deepEqual(c.details.cosmetics,s.details.cosmetics);assert.deepEqual(c.details.coins,s.details.coins);
  assert.deepEqual(c.details.wallet,s.details.wallet);assert.deepEqual(c.details.inventory.slice(0,2),s.details.inventory.slice(0,2));
  assert.equal(c.details.background,'Sage');assert.equal(c.species,'Sea Folk');
  assert.equal(c.build.enemies,'');assert.equal(c.build.organizations,'');
  assert.equal(detailError(c.details),'');
});
test('Opt-in writing and portrait survive, with an editable selected homebrew build, spell roll and nested equipment after Manage',()=>{
  const s=traveler();
  s.build.brews.push({brew:'Subclass',base:'Bard',name:'Unused shelf entry',description:'Do not export.',year:24,parts:[],source:''});
  const c=roundtrip(s,{notes:true,portrait:true});
  assert.equal(c.build.brews.length,1);assert.equal(c.build.brews[0].name,'Sea Folk');
  assert.equal(c.details.notes,'My journal');assert.equal(c.build.enemies,s.build.enemies);
  assert.deepEqual(c.playbook,s.playbook);assert.equal(c.sheetPortrait,image);
  const b=draftFrom(c);
  assert.equal(b.story.backstory,s.details.backstory);assert.equal(b.organizations,s.build.organizations);
  assert.deepEqual(b.classes,c.build.classes);
  const reopened=projectBuild(b,c);
  assert.deepEqual(reopened.scores,c.scores);assert.equal(reopened.ac,c.ac);
  assert.deepEqual(reopened.details.wallet,c.details.wallet);
  assert.deepEqual(reopened.details.spellbook.find(r=>r.name==='Tidal spark'),s.details.spellbook.at(-1));
  assert.equal(relatedRow(reopened,'attacks',reopened.attacks.findIndex(a=>a.name==='Tidal spark')).item.meta.damage,'3d8');
  assert.equal(reopened.details.inventory[1].meta.container,reopened.details.inventory[0].meta.ref);
});
test('Quick sheets, partial abilities and Beyond exports stay editable without a live link or account information',()=>{
  const sparse={name:'Nim',classLevel:'Ranger 1',scores:[null,16,12,null,8,null]};
  assert.deepEqual(roundtrip(sparse),{...sparse,details:{}});
  const b=mapBeyondCharacter(paladin());
  const c=roundtrip({...b,beyond:'https://www.dndbeyond.com/characters/999999',beyondSync:{token:'never-export'}});
  assert.doesNotMatch(JSON.stringify(c),/dndbeyond|999999|never-export/);
  assert.equal(c.details.inventory[1].name,'Lionheart');
  assert.equal(relatedRow(c,'attacks',0).item.name,'Lionheart');
});
test('Validation refuses nested injection, active profiles and non-sheet fields regardless of the role or notes option',()=>{
  const good=makeCharacterFile(traveler());
  for(const change of [
    f=>f.format='campaign',f=>f.version=2,f=>f.notes='true',f=>f.campaignId='bad',f=>f.owner='bad',
    f=>f.character.secret='dm',f=>f.character.id='existing',f=>f.character.beyondSync={},
    f=>f.character.resources={hp:1},f=>f.character.profileKey='wolf',f=>f.character.name='',
    f=>f.character.maxHp=100000,f=>f.character.scores[3]=0,f=>f.character.face=170,
    f=>f.character.sheetPortrait='/api/assets/'+'0'.repeat(64)+'.jpg',
    f=>f.character.sheetPortrait='data:image/svg+xml;base64,AAAA',
    f=>f.character.sheetPortrait='data:image/jpeg;base64,AAAA',
    f=>f.character.details.companions=[{name:'Wolf',kind:'Wild Shape',active:'form',profileKey:'wolf'}],
    f=>f.character.details.mutagens={active:[]},f=>f.character.details.conditions=['Poisoned'],
    f=>f.character.details.wallet.bags.fake={gp:1},f=>f.character.details.coins.gp=-1,
    f=>f.character.details.inventory[1].meta.catalog='24-not-in-catalog',
    f=>f.character.details.inventory[0].meta.container='missing-bag',
    f=>f.character.details.inventory[0].meta.container=f.character.details.inventory[1].meta.ref,
    f=>f.character.details.inventory[1].meta.ref=f.character.details.inventory[0].meta.ref,
    f=>f.character.details.inventory[0].meta.image='/etc/secret',f=>f.character.details.spellbook[0].meta.token='bad',
    f=>f.character.attacks[0].meta={owner:'someone'},f=>f.character.details.notes='privacy bypass',
    f=>f.character.build.enemies='privacy bypass',f=>f.character.build.classes[0].level=21,
    f=>f.character.build.brews[0].approved=true,f=>f.character.build.libraryCopies=[],
    f=>f.character.build.picks=JSON.parse('{"__proto__":["oops"]}'),
    f=>f.character.build.brews.push({brew:'Subclass',base:'Bard',name:'Hidden',description:'Private',year:24,parts:[],source:''}),
  ]){
    const c=structuredClone(good);change(c);assert.throws(()=>readCharacterFile(c),Error,String(change));
  }
  const dirty=structuredClone(good);dirty.character.details.slots[1].used=1;
  assert.equal(readCharacterFile(dirty).details.slots[1].used,0);
  const deep=quick();let node=deep;
  for(let n=0;n<100;n++)node=node.extra={};
  assert.throws(()=>readCharacterFile(deep),/valid Lorekeep/);
});
test('Byte limits include multi-byte text and portraits. A permitted character fits inside the build route.',()=>{
  const oversize=quick();oversize.character.details.appearance='界'.repeat(characterFileLimit/3+1);
  assert.throws(()=>readCharacterFile(oversize),/3 MB/);
  assert.ok(characterFileLimit+1024<portraitBodyLimit+1024*1024);
  const picture=n=>'data:image/jpeg;base64,'+Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(n-3)]).toString('base64');
  const sheet={name:'Portrait',sheetPortrait:picture(portraitLimit)};
  assert.equal(roundtrip(sheet,{portrait:true}).sheetPortrait,sheet.sheetPortrait);
  sheet.sheetPortrait=picture(portraitLimit+1);
  assert.throws(()=>makeCharacterFile(sheet,{portrait:true}),/2 MB/);
  assert.equal(roundtrip(sheet).sheetPortrait,undefined);
});

test('Host and co-DM create new private PCs. A player can claim one empty seat, including simultaneous submissions.',async t=>{
  const table=await tableServer();t.after(table.close);
  const {campaignId,store,send,base,guest}=table;
  await table.start({scene:null,combat:true,discord:''});
  const join=async(name,id='',role='player')=>table.joinSeat(await table.invite(name,id,role));
  const owner=await join('Alice','a'),empty=await join('Ben'),dm=await join('Co-DM','','dm'),watcher=await join('Watcher','','spectator');
  const hosted=(member,data)=>guest(path,data,member.cookie);
  const host=body=>send(base,path,{campaignId,...body});
  const campaign=()=>store.read().campaigns[0],source=campaign().entries,initial=store.revision();
  const file=makeCharacterFile(traveler(),{portrait:true,notes:true}),create=command(file);
  const overwrite={...create,characterId:'a',expected:buildMark(source[0])};
  for(const [member,data] of [[owner,create],[watcher,create],[empty,{...create,campaignId}],[empty,overwrite],[owner,overwrite],
    [dm,create],[dm,{...create,campaignId:'another'}],[dm,{...overwrite,campaignId}]]){
    assert.equal((await hosted(member,data)).status,403);
  }
  assert.equal((await host(overwrite)).status,403);
  assert.equal((await host({...create,draft:{}})).status,400);
  assert.equal((await host({...create,portrait:{value:null,expected:''}})).status,400);
  assert.equal((await hosted(empty,{...create,expected:'stale'})).status,409);
  for(const data of [
    {...file,owner:'self'},
    {...file,character:{...file.character,secret:'Hidden'}},
    {...file,character:{...file.character,details:{...file.character.details,companions:[{name:'Wolf',profileKey:'wolf'}]}}},
    {...file,character:{...file.character,details:{...file.character.details,mutagens:{active:['Celerity']}}}},
    {...file,character:{...file.character,sheetPortrait:'/api/assets/'+'e'.repeat(64)+'.jpg'}},
  ]){
    assert.equal((await hosted(empty,command(data))).status,400);
    assert.equal((await host(command(data))).status,400);
  }
  assert.equal(store.revision(),initial);
  const outcomes=await Promise.all([hosted(empty,create),hosted(empty,create)]);
  assert.deepEqual(outcomes.map(r=>r.status).sort(),[200,403]);
  const id=outcomes.find(r=>r.status===200).data.id;
  const mine=(await guest('/api/table',null,empty.cookie)).data.sheet;
  assert.equal(mine.id,id);assert.deepEqual(mine.build,file.character.build);
  assert.equal(mine.details.notes,'My journal');assert.equal(mine.vitals.hp,mine.maxHp);
  assert.doesNotMatch((await guest('/api/table',null,watcher.cookie)).raw,/My journal|Private friends|Tidal spark/);
  assert.equal((await hosted(empty,create)).status,403);
  const managed=draftFrom(mine);managed.name='Marin II';
  const save=await hosted(empty,{characterId:id,expected:buildMark(mine),draft:managed});
  assert.equal(save.status,200,save.raw);
  const a=await host(create),b=await hosted(dm,{...create,campaignId});
  assert.equal(a.status,200,a.raw);assert.equal(b.status,200,b.raw);
  assert.equal(new Set([id,a.data.id,b.data.id]).size,3);
  const rows=campaign().entries;
  assert.deepEqual(rows.slice(0,source.length),source);
  assert.equal(rows.length,source.length+3);
  for(const e of rows.slice(-3)){
    assert.equal(e.type,'character');assert.equal(e.visible,false);
    assert.equal(e.player,e.id===id?'Ben':'');assert.equal(e.name,e.id===id?'Marin II':'Marin');
    assert.equal(e.notes,'');assert.equal(e.secret,'');assert.deepEqual(e.tags,[]);
    assert.equal(e.resources.hp,e.maxHp);assert.equal(e.details.coins.gp,42);
    assert.equal(e.details.spellbook.find(s=>s.name==='Tidal spark').notes,'A typed spell.');
    assert.match(e.sheetPortrait,/^\/api\/assets\//);
  }
});
test('Stale remembered seat assignment and malformed input never reach storage',()=>{
  let writes=0;
  const store={write(){writes++;}};
  const state={campaigns:[{id:'one',entries:[],sharing:{seats:[{id:'p',characterId:'taken'}]}}]};
  const member={id:'p',role:'player',name:'Player',campaignId:'one',characterId:''};
  assert.throws(()=>saveBuild(store,state,command(quick()),member),e=>e.status===409);
  assert.throws(()=>saveBuild(store,state,{...command(null),campaignId:'one'}),e=>e.status===400);
  assert.equal(writes,0);
});
