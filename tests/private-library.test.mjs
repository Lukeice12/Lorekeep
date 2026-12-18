import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {tableServer} from './table-fixture.mjs';
import {openShelves} from '../lib/sheet-library.mjs';
import {validRecord,templateFrom,recordId,templatesOf,freshCopy} from '../public/creator/library-records.mjs';
import {indexLibrary,describeEntry,searchLibrary,copiedEntry} from '../public/creator/library-index.mjs';
import {catalogItem,catalogMeta,entryFor,libraryCounts} from '../public/creator/armory.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {possibleActions,applyInBuilder} from '../public/creator/library-actions.mjs';
import {draftFrom,blankDraft,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {configError} from '../public/creator/schema.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';

const records=indexLibrary(),options=[...records.values()];
const build=(name,n=5)=>{
  const b=blankDraft();
  b.name='Elin';
  addClass(b,name,n);suggest(b);
  return b;
};
const magic={name:'Spinning Tile',list:'spellbook',level:2,meta:{kind:'spell',hit:4,stat:4,proficient:true,
  damage:'1d8',description:'Throw a tile.',activation:'action',damageType:'Force'}};
const route='/api/sheet/library';
test('The searchable library has a legal bookmark and a readable entry for every class, path, item, spell, origin and feat',()=>{
  assert.equal(records.size,options.length);assert(records.size>=4223);
  for(const entry of options){
    assert(validRecord({link:entry.id}),entry.id);
    const d=describeEntry(entry);
    assert(d.sections.length||d.ref||d.text,entry.id);
    for(const s of d.sections)assert(s.body||s.ref,entry.id+' · '+s.title);
  }
  const mist=describeEntry(records.get('background:Mist Wanderer'));
  assert.ok(mist.sections.find(s=>s.title==='Mist Walker'));
  assert(searchLibrary(options,{q:'Gathered Whispers',kind:'Background'}).some(r=>r.name==='Spirit Medium'));
  assert.match(describeEntry(records.get('class:14:Bard')).sections.find(s=>s.title==='Level 10 · Bardic Inspiration').body,/d10/);
  assert.equal(searchLibrary(options,{kind:'Equipment',magic:'yes'}).length,libraryCounts.magic);
  assert.ok(libraryCounts.magic>=2062);
  assert(searchLibrary(options,{q:'mithral armor',year:'14'}).length);
  assert.equal(searchLibrary(options,{q:'Witch Bolt',kind:'Spell',caster:'Wizard',level:'1',year:'14'})[0].spell.range,'30 feet');
  assert.equal(searchLibrary(options,{q:'Witch Bolt',kind:'Spell',caster:'Wizard',level:'1',year:'24'})[0].spell.range,'60 feet');
  assert.equal(searchLibrary(options,{kind:'Species',sources:'starter'}).length,31);
  assert.equal(searchLibrary(options,{kind:'Feat',sources:'starter'}).length,23);
  assert.equal(searchLibrary(options,{kind:'Class',sources:'starter'}).length,25);
  assert.equal(searchLibrary(options,{kind:'Class',year:'14'}).length,13);
  assert.equal(searchLibrary(options,{kind:'Equipment',q:'Hew'}).find(e=>e.name==='Hew').source,'Lost Mine of Phandelver');
});
test('The library stages usable choices through normal class, edition, feat and spell restrictions',()=>{
  const b=blankDraft(),ui={};b.name='Eda';
  const take=id=>applyInBuilder(b,ui,records.get(id));
  take('class:14:Paladin');
  assert.equal(b.settings.rules,'2014');assert.equal(b.classes[0].edition,2014);
  const old=records.get('subclass:14:Paladin:Oath of Devotion');
  assert.match(possibleActions(b,old)[0].reason,/level 3/);
  b.classes[0].level=5;
  take(old.id);take('background:Soldier (2014)');take('species:Variant Human');take('feat:Firearm Specialist');
  take('spell:14:Wrathful Smite');
  assert.equal(ui.magic,'Paladin');
  assert.throws(()=>take('spell:24:Thunderous Smite'),/No eligible/);
  assert.throws(()=>take('class:24:Paladin'),/Already/);
  const staff=options.find(r=>r.name==='Staff of Defense');
  take(staff.id);
  suggest(b);
  const s=projectBuild(b);
  assert.equal(s.details.inventory.find(r=>r.name===staff.name).meta.chargeMax,10);
  assert(s.details.features.some(f=>f.name==='Firearm Specialist'));
  assert(s.details.spellbook.find(s=>s.name==='Wrathful Smite').meta.legacy);
});
test('A copy starts fresh without a portrait, active inventory links, private notes, player identity or charges used',()=>{
  const original=mapBeyondCharacter(paladin());
  const custom=original.details.spellbook.find(r=>r.name==='Create flowers');
  custom.notes='PRIVATE NOTE';custom.meta.freeRef='feature-old';
  const spell=templateFrom('spellbook',custom);
  assert(!JSON.stringify(spell).includes('PRIVATE NOTE'));
  assert(!Object.hasOwn(spell.meta,'freeRef'));
  assert(templatesOf(original).some(e=>e.name==='Create flowers'));
  const weapon=templateFrom('inventory',{name:'Oak flute',notes:'private code',equipped:true,quantity:8,attuned:true,
    meta:{ref:'item-old',kind:'weapon',chargeMax:9,chargesUsed:5,container:'bag-old',description:'Sound travels twice as far.'}});
  assert.deepEqual(weapon,{name:'Oak flute',list:'inventory',meta:{kind:'weapon',chargeMax:9,description:'Sound travels twice as far.'}});
  const values=freshCopy(weapon,{});
  assert.equal(values.value.quantity,1);assert.equal(values.value.equipped,false);assert.equal(values.value.attuned,false);
  const b=build('Wizard');
  const repeated=templateFrom('features',{name:'Subtle step',max:2,uses:1,meta:{kind:'action',recovery:'short'}});
  for(const v of [magic,spell,weapon,repeated])applyInBuilder(b,{},copiedEntry(v));
  const result=projectBuild(b);
  const copy=result.details.spellbook.find(r=>r.name===magic.name);
  assert.equal(copy.meta.hit,result.details.spellAttack);
  assert(copy.meta.ref.startsWith('local-'));
  assert(result.attacks.some(r=>r.meta?.ref===copy.meta.ref));
  assert.equal(result.details.features.find(r=>r.name===repeated.name).uses,0);
  assert(!Object.hasOwn(result.build,'libraryCopies'));
  const reopened=projectBuild(draftFrom(result),result);
  for(const v of [magic,spell,weapon,repeated])assert.equal(reopened.details[v.list].filter(r=>r.name===v.name).length,1);
  for(const problem of [{...magic,notes:'field'},{...magic,list:['spellbook']},{...magic,meta:{...magic.meta,ref:'item-old'}},
    {...magic,meta:{...magic.meta,damage:'3x'}},{...magic,level:10},{link:'https://example.org/'},{...magic,meta:{kind:'item'}}]){
    assert.equal(validRecord(problem),false);
    assert.match(configError({...b,libraryCopies:[problem]},true),/library/);
  }
  assert.notEqual(recordId(repeated),recordId({...repeated,max:3}));
});
test('Copied catalog gear uses the recipient’s sheet and the catalog, with no imported stats or personal links',()=>{
  const raw=paladin();
  raw.inventory.push({id:320,entityTypeId:420,equipped:true,isAttuned:true,quantity:1,
    definition:{id:1234,name:'Ring of Protection',magic:true,canAttune:true}});
  raw.characterValues.push({typeId:8,valueId:'320',valueTypeId:'420',value:'Winter band'});
  const donor=mapBeyondCharacter(raw);
  const original=donor.details.inventory.at(-1);
  const ring=templateFrom('inventory',original);
  assert.deepEqual(ring,{list:'inventory',name:'Winter band',meta:{kind:'item',catalog:'24-ring-of-protection'}});
  const card=describeEntry(copiedEntry(ring));
  assert(card.facts.some(([name,v])=>name==='Catalog item'&&v==='Ring of Protection'));
  assert.equal(card.text,catalogItem(ring.meta.catalog).description);
  assert.equal(searchLibrary([copiedEntry(ring)],{q:'Ring of Protection',year:'24',magic:'yes'}).length,1);
  assert.notEqual(recordId(ring),recordId({...ring,meta:{...ring.meta,catalog:'14-ring-of-protection'}}));
  const direct=mapBeyondCharacter(paladin());
  customize(direct,{action:'custom',row:-1,...freshCopy(ring,direct)});
  const b=build('Wizard');
  const sword=templateFrom('inventory',donor.details.inventory.find(item=>item.name==='Lionheart'));
  const standard=projectBuild({...b,items:[...b.items,entryFor(catalogItem(sword.meta.catalog))]}).details.inventory.at(-1);
  for(const copy of [sword,ring])applyInBuilder(b,{},copiedEntry(copy));
  const built=projectBuild(b);
  const weapon=built.details.inventory.find(item=>item.name==='Lionheart');
  assert.equal(weapon.meta.hit,standard.meta.hit);
  assert.equal(weapon.meta.damage,standard.meta.damage);
  assert(!JSON.stringify(weapon).includes('Speak the oath'));
  for(const sheet of [direct,built]){
    const row=sheet.details.inventory.length-1,copy=sheet.details.inventory[row];
    assert.equal(copy.name,ring.name);
    assert.notEqual(copy.meta.ref,original.meta.ref);
    assert(!copy.attuned&&!copy.equipped&&copy.meta.canAttune);
    const ac=sheet.ac,save=sheet.details.saves?.strength?.bonus||0;
    const toggle=attuned=>customize(sheet,{action:'custom',list:'inventory',row,pin:false,value:{...copy,equipped:true,attuned}});
    toggle(false);assert.equal(sheet.ac,ac);
    toggle(true);assert.equal(sheet.ac,ac+1);assert.equal(sheet.details.saves.strength.bonus,save+1);
    toggle(false);assert.equal(sheet.ac,ac);assert.equal(sheet.details.saves.strength.bonus||0,save);
  }
  const wand=templateFrom('inventory',{name:'Emberstick',meta:{...catalogMeta(catalogItem('14-wand-of-fireballs')),
    chargesUsed:5,chargeMax:999,description:'Private addition',craft:'Old plan',container:'bag-old'}});
  assert.equal(freshCopy(wand,{}).value.meta.chargesUsed,0);
  assert.equal(freshCopy(wand,{}).value.meta.chargeMax,7);
  assert(!JSON.stringify(wand).includes('Private addition'));
  for(const overrides of [{catalog:'24-unknown'},{catalog:'24-lifestyle-aristocratic'},{kind:'weapon'},
    {chargeMax:999},{canAttune:false},{damage:'6d8'},{description:'Override'}]){
    const fake={...ring,meta:{...ring.meta,...overrides}};
    assert.equal(validRecord(fake),false);
    assert.equal(copiedEntry(fake),undefined);
    assert.match(configError({...b,libraryCopies:[fake]},true),/library/);
    assert.throws(()=>freshCopy(fake,{}),/reusable/);
  }
  assert(!validRecord({...magic,meta:{kind:'spell',catalog:ring.meta.catalog}}));
});
test('Saved lists are isolated by seat and campaign, with DM-only publishing and versioned writes',async t=>{
  const room=await tableServer();t.after(()=>room.close());await room.start();
  const alice=await room.joinSeat(await room.invite('Alice','a'));
  const bob=await room.joinSeat(await room.invite('Bob','b'));
  const otherDM=await room.joinSeat(await room.invite('Second DM','','dm'));
  const observer=await room.joinSeat(await room.invite('Observer','','spectator'));
  const {campaignId}=room;
  const host=command=>room.send(room.base,route,{campaignId,...command});
  const read={action:'read'};
  const guest=(member,command=read)=>room.guest(route,command,member.cookie);
  const add=(shared,...entries)=>({action:'add',shared,version:0,entries});
  const rev=room.store.revision();
  const r=await host(add(false,magic));
  assert.equal(r.status,200);assert.equal(r.data.mine.entries[0].name,magic.name);
  assert.equal((await guest(observer)).status,403);
  assert.equal((await guest(alice,{...read,campaignId})).status,403);
  assert.equal((await guest(alice,{...read,owner:bob.id})).status,400);
  assert.equal((await guest(alice,add(true,magic))).status,403);
  assert.equal((await guest(alice,add(false,{...magic,owner:'Bob'}))).status,400);
  const invalidGear={list:'inventory',name:'A ring',meta:{kind:'item',catalog:'24-ring-of-protection',canAttune:false}};
  assert.equal((await host(add(true,invalidGear))).status,400);
  const other={...magic,name:'Lion bracelet'};
  const saved=await guest(alice,add(false,other,other));
  assert.equal(saved.data.mine.entries.length,1);assert(!saved.raw.includes(magic.name));
  assert(!saved.data.canShare);
  assert.equal((await guest(alice,add(false,magic))).status,409);
  assert(!JSON.stringify(room.store.read()).includes(other.name));
  const bobView=await guest(bob);
  assert.equal(bobView.data.mine.entries.length,0);assert(!bobView.raw.includes(other.name));
  assert.equal((await guest(otherDM,{...read,campaignId:'other'})).status,403);
  assert.equal((await guest(otherDM,{...read,campaignId})).data.mine.entries.length,0);
  const shared=await guest(otherDM,{...add(true,magic),campaignId});
  assert.equal(shared.status,200);
  assert.equal((await guest(bob)).data.table.entries[0].name,magic.name);
  assert.equal((await host(add(true,other))).status,409);
  const remove={action:'remove',shared:true,version:1,keys:[recordId(magic)]};
  assert.equal((await guest(bob,remove)).status,403);
  assert.equal((await host(remove)).data.table.entries.length,0);
  assert.equal((await guest(alice)).data.mine.entries[0].name,other.name);
  assert.equal(room.store.revision(),rev);
});
test('The private store rejects stale writers even across separate store handles',()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const first=openShelves(db),second=openShelves(db);
    first.save('seat',0,[magic]);
    assert.deepEqual(second.read('seat'),{version:1,entries:[magic]});
    assert.throws(()=>second.save('seat',0,[]),/changed/);
    second.save('seat',1,[]);
    assert.throws(()=>first.save('seat',1,[magic]),/changed/);
    assert.deepEqual(first.read('seat'),{version:2,entries:[]});
  }finally{db.close();}
});
