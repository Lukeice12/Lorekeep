import assert from 'node:assert/strict';
import test from 'node:test';
import {sheetLibrary} from '../lib/sheet-library.mjs';
import {tableServer} from './table-fixture.mjs';
import {validRecord,validCopies,freshCopy,recordId} from '../public/creator/library-records.mjs';
import {copiedEntry,describeEntry,searchLibrary} from '../public/creator/library-index.mjs';
import {applyInBuilder,possibleActions} from '../public/creator/library-actions.mjs';
import {blankDraft,addClass,suggest,draftFrom,selectSpecies,selectBackground,setRules} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {configError} from '../public/creator/schema.mjs';
import {recoverSheet} from '../public/rest-rules.mjs';
import {builderError} from '../public/creator/review.mjs';
import {brewProblem} from '../public/creator/brew-guide.mjs';
import {validBrew,brewBonuses} from '../public/creator/brew-rules.mjs';

const bonus=(what,value,level=1)=>({kind:'effect',level,what,value});
const rule=(kind,parts=[],more={})=>({brew:kind,name:'Example '+kind,source:'Ghostlight',description:'The bells toll.',parts,...more});
const mist={kind:'spell',name:'Misty Step',level:3,stat:3,cast:'free'};
const lance={kind:'feature',name:'Frost lance',level:3,max:'pb',meta:{description:'Send a lance of frost.',damage:'2d6',damageType:'Cold',mode:'ranged',stat:4,recovery:'short',activation:'action'}};
const race=rule('Species',[bonus('vision',90),bonus('resist','Cold'),bonus('fly',35),bonus('skill','survival'),mist],{size:'Small',speed:40});
const origin=rule('Background',[bonus('tool','Whistles')],{skills:['stealth','survival'],tool:'',feat:'Alert',equipment:'Compass and badge.'});
const feat=rule('Feat',[bonus('str',1),bonus('hpLevel',1),bonus('ac',1),bonus('expert','survival')],{min:4});
const path=rule('Subclass',[lance,bonus('initiative',1,5),bonus('speed',5,7)],{base:'Fighter',year:24});
const rules=[race,origin,feat,path];
function build(level=5,earlier=false){
  const b=blankDraft();b.name='Marin';
  if(earlier)setRules(b,'2014');
  addClass(b,'Fighter',level);suggest(b);
  return b;
}
const apply=(b,v)=>applyInBuilder(b,{},copiedEntry(v));
const power=(s,name)=>s.details.features.find(x=>x.name===name);
test('The four types store, search, preview, project and reopen with matching skills, actions, spell grants and HP',()=>{
  const b=build();
  for(const v of rules){
    assert(validBrew(v));assert(validRecord(v));assert(!validCopies([v]));assert.throws(()=>freshCopy(v,{}),/reusable/);
    const entry=copiedEntry(v);
    assert.deepEqual(searchLibrary([entry],{q:'Ghostlight',kind:v.brew}),[entry]);
    assert.deepEqual(searchLibrary([entry],{q:'Homebrew'}),[entry]);
    assert.equal(describeEntry(entry).sections.length,v.parts.length);
    apply(b,v);
    assert(!possibleActions(b,entry)[0].apply);
  }
  assert.equal(builderError(b,{}),'');
  const s=projectBuild(b),d=draftFrom(s),again=projectBuild(d,s);
  assert.equal(configError(s.build),'');
  assert.equal(s.species,race.name);assert.equal(s.details.background,origin.name);
  assert.equal(s.details.backgroundInfo.equipment,origin.equipment);
  assert.equal(s.speed,'40 ft., Fly 35 ft.');assert.match(s.details.senses,/90/);
  assert.match(s.details.defenses,/Cold resistance/);assert.match(s.details.proficiencies,/Whistles/);
  assert.equal(s.details.skills.survival.rank,2);
  assert.equal(power(s,'Frost lance').max,3);
  assert.equal(s.attacks.find(a=>a.name==='Frost lance').hit,s.proficiency+Math.floor((s.scores[3]-10)/2));
  const spell=s.details.spellbook.find(x=>x.name==='Misty Step');
  assert.ok(spell.meta.freeRef);
  assert.ok(s.details.features.some(x=>x.meta?.ref===spell.meta.freeRef&&x.max===1));
  assert.deepEqual(again.details.features,s.details.features);assert.deepEqual(again.details.spellbook,s.details.spellbook);
  assert.equal(again.speed,s.speed);assert.deepEqual(again.attacks,s.attacks);assert.equal(again.maxHp,s.maxHp);
  assert.deepEqual(again.build.brews,rules);
});
test('Advancing and switching paths respect class level, counters, rest and distinct versions',()=>{
  const b=build();apply(b,path);
  const first=projectBuild(b);
  const f=power(first,lance.name);f.uses=2;
  const d=draftFrom(first);d.classes[0].level=9;suggest(d);
  const advanced=projectBuild(d,first);
  assert.equal(power(advanced,lance.name).uses,2);
  assert.equal(power(advanced,lance.name).max,4);assert.equal(advanced.speed,'35 ft.');
  recoverSheet(advanced,false);assert.equal(power(advanced,lance.name).uses,0);
  d.classes[0].subclass='Champion';
  const after=projectBuild(d,advanced);
  assert(!power(after,lance.name));assert(!after.build.brews);assert.equal(after.speed,'30 ft.');
  const old=build(7,true);
  assert.throws(()=>apply(old,path),/2024/);
  apply(old,{...path,year:14});assert.equal(projectBuild(old).build.brews[0].year,14);
  assert.throws(()=>apply(build(2),path),/level 3/);
  assert.throws(()=>apply(build(3),feat),/level 4/);
  const off=build();off.settings.homebrew=false;assert.throws(()=>apply(off,path),/Enable/);
});
test('Removing grants reverses their numeric effects without editing manual scores, bonuses or other rules',()=>{
  const b=build();b.acBonus=2;b.hpBonus=9;b.adjust[0]=1;
  const original=projectBuild(b);
  apply(b,feat);
  const next=projectBuild(b,original);
  assert.equal(next.ac,original.ac+1);assert.equal(next.maxHp,original.maxHp+5);
  assert.equal(next.scores[0],original.scores[0]+1);
  const d=draftFrom(next);d.brews=[];const after=projectBuild(d,next);
  for(const key of ['ac','maxHp','scores'])assert.deepEqual(after[key],original[key]);
  apply(b,race);apply(b,origin);selectSpecies(b,'Elf');selectBackground(b,'Soldier');
  assert.deepEqual(b.brews,[feat]);
  assert.equal(brewBonuses(b).fly,undefined);
});
test('Malformed grants, reserved names, illegal dice, raw metadata and unsatisfied dependencies cannot be applied',()=>{
  const b=build();
  for(const v of [{...path,name:'constructor'},{...path,id:'GM'},{...path,parts:[{...lance,level:0}]},
    {...path,parts:[{...lance,meta:{...lance.meta,ref:'bad'}}]},
    {...path,parts:[{...lance,meta:{...lance.meta,damage:'alert()'}}]},
    {...path,parts:[lance,lance]},{...path,parts:[bonus('__proto__',8)]},
    {...race,speed:-2},{...origin,skills:['stealth','stealth']},{...feat,min:21}]){
    assert(!validRecord(v));assert.equal(copiedEntry(v),undefined);
    assert.match(configError({...b,brews:[v]},true),/homebrew/);
  }
  for(const v of [{...path,base:'Unknown'},{...path,parts:[{...lance,level:1}]},{...race,name:'Elf'},
    {...path,parts:[{...mist,name:'Unknown'}]},{...feat,parts:[bonus('skill','Fictional')]}]){
    assert(brewProblem(v));assert.throws(()=>apply(b,v));
    assert(builderError({...b,brews:[v],...(v.brew==='Species'?{species:v.name}:{})},{})||v.brew==='Subclass');
  }
});
test('Replacing a private rule requires a fresh revision and leaves the published snapshot alone',async t=>{
  const room=await tableServer();t.after(room.close);
  const request=command=>sheetLibrary(room.store,{campaignId:room.campaignId,...command});
  const add=shared=>request({action:'add',shared,version:0,entries:[path]});
  add(false);add(true);
  const key=recordId(path);
  const renamed={...path,name:'Night oath'};
  const edit={action:'replace',version:1,shared:false,keys:[key],entries:[renamed]};
  assert.throws(()=>request({...edit,shared:true}),/personal/);
  assert.throws(()=>request({...edit,entries:[{...renamed,secret:'any'}]}),/personal/);
  const result=request(edit);
  assert.deepEqual(result.mine.entries,[renamed]);assert.deepEqual(result.table.entries,[path]);
  assert.throws(()=>request(edit),/changed/);
});

test('Save DCs and ability-based pools stay independent of attack rolls when projected and reopened',()=>{
  const b=build();
  const spell={kind:'feature',name:'Iron fog',level:3,max:'ability',meta:{stat:1,damage:'2d6',damageType:'Cold',recovery:'short',activation:'action',save:'wisdom'}};
  const pool={kind:'feature',name:'Winter surges',level:3,max:'ability',meta:{stat:1,recovery:'short'}};
  apply(b,{...path,parts:[spell,pool,lance]});
  const first=projectBuild(b);
  for(const s of [first,projectBuild(draftFrom(first),first)]){
    const mod=Math.floor((s.scores[0]-10)/2),fog=power(s,spell.name),cold=power(s,pool.name);
    assert.equal(fog.meta.dc,8+s.proficiency+mod);assert.equal(fog.max,Math.max(1,mod));
    assert.equal(fog.meta.hit,undefined);assert.equal(cold.meta.hit,undefined);
    assert.equal(cold.max,Math.max(1,mod));assert(Number.isInteger(power(s,lance.name).meta.hit));
    assert(!s.attacks.some(r=>r.name===pool.name));
  }
});
