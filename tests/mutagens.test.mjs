import test from 'node:test';
import assert from 'node:assert/strict';
import {mutagens,formulaeAt,formulaCount,doseLimit,mutagenLoadout,mutagenEffects,mutagenHealing} from '../public/creator/mutagens.mjs';
import {formulaeAt as builderFormulae} from '../public/creator/specialists.mjs';
import {doseCount} from '../public/creator/critical.mjs';
import {blankDraft,setRules,draftFrom,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {descriptors} from '../public/creator/choices.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {recoverSheet} from '../public/rest-rules.mjs';

const first=['Alluring','Celerity','Conversant','Deftness','Embers','Gelid','Impermeable','Mobility',
  'Nighteye','Percipient','Potency','Rapidity','Sagacity','Shielded','Unbreakable','Vermillion'];
const advanced=['Aether','Cruelty','Precision'];
const hunter='Blood Hunter',mutant='Order of the Mutant';
const feature=(sheet,name)=>sheet.details.features.find(f=>f.name===name);
function build(level,formulas=[],prepared=[],year=2024){
  const b=blankDraft();b.name='Marin';setRules(b,String(year));b.settings.homebrew=false;b.settings.sources='starter';
  const c=addClass(b,hunter,level);
  if(level>=3)c.subclass=mutant;
  if(formulas.length)b.picks['Blood Hunter.formulas']=[...formulas];
  for(const [i,n] of prepared.entries())if(n)b.picks['Blood Hunter.dose'+(i+1)]=[n];
  suggest(b);
  return b;
}
function reopen(b){
  assert.equal(builderError(b,{}),'');
  const sheet=projectBuild(b);
  assert.equal(detailError(sheet.details),'');
  const back=draftFrom(sheet);
  assert.equal(builderError(back,sheet),'');
  assert.deepEqual(mutagenLoadout(back),mutagenLoadout(b));
  assert.deepEqual(projectBuild(back,sheet).details.features,sheet.details.features);
  return sheet;
}

test('All twenty formulas, known limits and created doses agree with the builder at every level',()=>{
  assert.equal(Object.keys(mutagens).length,20);assert.deepEqual(structuredClone(mutagens),mutagens);
  for(let level=1;level<=20;level++){
    const expected=level<3?[]:[...first,...level>=7?['Reconstruction']:[],...level>=11?advanced:[]].sort();
    const known=level<3?0:4+[7,11,15,18].filter(n=>n<=level).length;
    const doses=[3,7,15].filter(n=>n<=level).length;
    assert.deepEqual(formulaeAt(level),expected);
    assert.deepEqual(builderFormulae(level),expected);
    assert.equal(formulaCount(level),known);assert.equal(doseLimit(level),doses);assert.equal(doseCount({level}),doses);
    const b=build(level),fields=descriptors(b),choice=fields.find(d=>d.key==='Blood Hunter.formulas');
    assert.equal(choice?.limit??0,known);assert.deepEqual(choice?.options||[],expected);
    assert.equal(fields.filter(d=>d.key.startsWith('Blood Hunter.dose')).length,doses);
    assert.equal(mutagenLoadout(b).known.length,known);
  }
  for(const [name,rule] of Object.entries(mutagens)){
    assert.equal(rule.level,advanced.includes(name)?11:name==='Reconstruction'?7:3);
    assert.equal(rule.duration,['Reconstruction','Aether'].includes(name)?'1 hour':'Until rest');
    assert.ok(rule.benefit&&rule.sideEffect);
    assert.deepEqual(mutagenEffects(rule.level-1,[name]).active,[]);
    assert.deepEqual(mutagenEffects(rule.level,[name]).active,[name]);
  }
});

test('Preparation preserves repeated and empty slots and rejects stale choices after a level or path change',()=>{
  const b=build(15,['Aether','Celerity','Reconstruction','Vermillion'],['Celerity','','Celerity']);
  const before=structuredClone(b);
  assert.deepEqual(mutagenLoadout(b).prepared,['Celerity','','Celerity']);
  assert.deepEqual(before,b);
  const c=b.classes[0];
  c.level=7;
  b.picks['Blood Hunter.formulas']=['Celerity','Celerity','Aether','Reconstruction','invalid','Vermillion','Embers','Gelid','Alluring'];
  b.picks['Blood Hunter.dose2']=['Aether'];
  assert.deepEqual(mutagenLoadout(b),{level:7,known:['Celerity','Reconstruction','Vermillion','Embers','Gelid'],prepared:['Celerity','']});
  c.level=3;
  assert.deepEqual(mutagenLoadout(b),{level:3,known:['Celerity','Vermillion','Embers','Gelid'],prepared:['Celerity']});
  c.subclass='Order of the Ghostslayer';
  const none={level:0,known:[],prepared:[]};
  assert.deepEqual(mutagenLoadout(b),none);assert.deepEqual(mutagenLoadout(),none);
  assert.deepEqual(mutagenLoadout({classes:[{name:'Fighter',level:20,subclass:mutant}]}),none);
});

test('Celerity, Potency and Sagacity change the matching score and its maximum only once per formula',()=>{
  for(const [name,index,save] of [['Celerity',1,'wisdom'],['Potency',0,'dexterity'],['Sagacity',3,'charisma']]){
    for(const level of [3,10,11,17,18,20]){
      const e=mutagenEffects(level,[name,name,'unknown','constructor','__proto__',null]);
      const scores=Array(6).fill(0);scores[index]=level>=18?5:level>=11?4:3;
      assert.deepEqual(e.scores,scores);assert.deepEqual(e.caps,scores);
      assert.deepEqual(e.active,[name]);assert.deepEqual(e.saveDisadvantage,[save]);
    }
  }
  const combined=mutagenEffects(18,new Set(['Sagacity','Potency','Celerity']));
  assert.deepEqual(combined.scores,[5,5,0,5,0,0]);assert.deepEqual(combined.caps,combined.scores);
});

test('Alluring, Conversant, Deftness, Percipient and Aether separate checks, initiative and saves',()=>{
  const allure=mutagenEffects(3,'Alluring');
  assert.deepEqual(allure.checkAdvantage,['charisma']);assert.ok(allure.initiativeDisadvantage);
  assert.deepEqual(allure.checkDisadvantage,[]);assert.deepEqual(allure.saveDisadvantage,[]);
  for(const [name,adv,dis] of [['Conversant','intelligence','wisdom'],['Deftness','dexterity','wisdom'],['Percipient','wisdom','charisma']]){
    const e=mutagenEffects(3,[name]);
    assert.deepEqual(e.checkAdvantage,[adv]);assert.deepEqual(e.checkDisadvantage,[dis]);
    assert.deepEqual(e.saveDisadvantage,[]);
  }
  const mixed=mutagenEffects(15,['Aether','Deftness','Conversant']);
  assert.equal(mixed.fly,20);
  assert.deepEqual(mixed.checkAdvantage,['dexterity','intelligence']);
  assert.deepEqual(mixed.checkDisadvantage,['strength','dexterity','wisdom']);
});

test('Embers, Gelid, Impermeable, Shielded and Unbreakable keep resistance and vulnerability distinct',()=>{
  for(const [name,resist,weak] of [['Embers','Fire','Cold'],['Gelid','Cold','Fire'],['Impermeable','Piercing','Slashing'],
    ['Shielded','Slashing','Bludgeoning'],['Unbreakable','Bludgeoning','Piercing']]){
    const e=mutagenEffects(7,[name]);
    assert.deepEqual(e.resist,[resist]);assert.deepEqual(e.vulnerable,[weak]);
    const quiet=mutagenEffects(7,[name],name);
    assert.deepEqual(quiet.resist,[resist]);assert.deepEqual(quiet.vulnerable,[]);
  }
  const opposite=mutagenEffects(7,['Embers','Gelid']);
  assert.deepEqual(opposite.resist,['Fire','Cold']);assert.deepEqual(opposite.vulnerable,['Cold','Fire']);
});

test('Mobility, Nighteye, Rapidity, Precision, Cruelty and Vermillion supply conditional effects at the right level',()=>{
  assert.deepEqual(mutagenEffects(10,'Mobility').immune,['Grappled','Restrained']);
  const mobile=mutagenEffects(11,'Mobility');
  assert.deepEqual(mobile.immune,['Grappled','Restrained','Paralyzed']);
  assert.deepEqual(mobile.checkDisadvantage,['strength']);
  const vision=mutagenEffects(3,'Nighteye');
  assert.equal(vision.darkvision,60);assert.ok(vision.sunlight);assert.deepEqual(vision.checkDisadvantage,[]);
  assert.equal(mutagenEffects(14,'Rapidity').speed,10);
  const fast=mutagenEffects(15,'Rapidity');
  assert.equal(fast.speed,15);assert.deepEqual(fast.checkDisadvantage,['intelligence']);
  const combat=mutagenEffects(11,['Precision','Cruelty']);
  assert.equal(combat.critical,19);assert.ok(combat.bonusAttack);
  assert.deepEqual(combat.saveDisadvantage,['strength','intelligence','wisdom','charisma']);
  const curse=mutagenEffects(3,'Vermillion');
  assert.equal(curse.maledict,1);assert.ok(curse.deathDisadvantage);
});

test('Reconstruction uses total proficiency and heals living targets only at the start of a turn below half HP',()=>{
  const e=mutagenEffects(7,'Reconstruction',[],5);
  assert.equal(e.healing,5);assert.equal(e.speed,-10);
  for(const [hp,max,heal] of [[0,31,0],[1,31,5],[15,31,5],[16,31,0],[15,30,0],[14,30,5],[1,3,2]])
    assert.equal(mutagenHealing(e,hp,max),heal);
  assert.equal(mutagenHealing(mutagenEffects(6,'Reconstruction'),4,30),0);
  assert.equal(mutagenEffects(7,'Reconstruction').healing,3);
  assert.equal(mutagenEffects(15,['Rapidity','Reconstruction']).speed,5);
  assert.equal(mutagenEffects(15,['Rapidity','Reconstruction'],'Reconstruction').speed,15);
});

test('Strange Metabolism can suppress one active drawback without removing any benefit',()=>{
  assert.ok(mutagenEffects(6,'Alluring','Alluring').initiativeDisadvantage);
  const e=mutagenEffects(15,['Alluring','Celerity','Sagacity'],new Set(['Embers','Celerity','Sagacity']));
  assert.deepEqual(e.suppressed,['Celerity']);assert.deepEqual(e.saveDisadvantage,['charisma']);
  assert.deepEqual(e.scores,[0,4,0,4,0,0]);assert.equal(e.initiativeDisadvantage,true);
  for(const name of formulaeAt(20)){
    const plain=mutagenEffects(20,[name]),quiet=mutagenEffects(20,[name],[name]);
    assert.deepEqual(quiet.suppressed,[name]);
    for(const key of ['scores','caps','fly','darkvision','resist','immune','checkAdvantage','critical','bonusAttack','healing','maledict'])
      assert.deepEqual(quiet[key],plain[key],name+' · '+key);
    assert.equal(quiet.speed,name==='Reconstruction'?0:plain.speed);
    for(const key of ['vulnerable','checkDisadvantage','saveDisadvantage'])assert.deepEqual(quiet[key],[],name);
    for(const key of ['sunlight','deathDisadvantage','initiativeDisadvantage'])assert.equal(quiet[key],false,name);
  }
});

test('Each formula projects a single known action, correct duration and prepared count in both rulesets',()=>{
  for(const year of [2014,2024])for(const name of formulaeAt(20)){
    const rule=mutagens[name],b=build(rule.level,[name],[name],year),sheet=reopen(b);
    const f=feature(sheet,'Mutagen · '+name);
    assert.ok(f,name);assert.equal(f.meta.source,'Mutagencraft');
    assert.equal(f.meta.category,'Mutagen');assert.equal(f.meta.activation,'bonus');
    assert.equal(f.meta.duration,rule.duration);assert.equal(f.meta.description,rule.benefit+' '+rule.sideEffect);
    assert.match(f.notes,/Prepared ×1/);
    const known=sheet.details.features.filter(row=>row.meta?.category==='Mutagen');
    assert.equal(known.length,formulaCount(rule.level));
    assert.equal(known.filter(row=>row.notes.includes('Known formula')).length,known.length-1);
    if(name==='Reconstruction'){
      assert.equal(f.meta.damage,String(derive(b).pb));assert.equal(f.meta.damageType,'Healing');
    }
    const empty=structuredClone(b);
    delete empty.picks['Blood Hunter.dose1'];
    const unprepared=projectBuild(empty);
    assert.deepEqual(sheet.scores,unprepared.scores);
    for(const key of ['speed','ac','maxHp','initiativeBonus'])assert.deepEqual(sheet[key],unprepared[key]);
    for(const key of ['senses','defenses','rollSources','saves','skills'])assert.deepEqual(sheet.details[key],unprepared.details[key]);
  }
});

test('Preparation and long-rest resources keep distinct recovery and do not duplicate or refund a dose on reopen',()=>{
  for(const level of [3,6,7,10,11,14,15,17,18,20]){
    const doses=doseLimit(level),b=build(level,['Vermillion','Celerity'],Array(doses).fill('Vermillion'));
    const s=reopen(b),craft=feature(s,'Mutagencraft'),extra=feature(s,'Vermillion · Extra Maledict');
    assert.equal(craft.max,doses);assert.equal(craft.meta.recovery,'short');
    assert.equal(extra.max,1);assert.equal(extra.meta.recovery,'short');
    assert.equal(feature(s,'Flush Mutagens').meta.activation,'action');
    assert.match(feature(s,'Mutagen · Vermillion').notes,new RegExp('Prepared ×'+doses));
    assert.equal(s.details.features.filter(f=>f.name==='Vermillion · Extra Maledict').length,1);
    const metabolism=feature(s,'Strange Metabolism'),exalted=feature(s,'Exalted Mutation');
    assert.equal(!!metabolism,level>=7);assert.equal(!!exalted,level>=18);
    if(metabolism){
      assert.equal(metabolism.max,1);assert.equal(metabolism.meta.duration,'1 minute');
      assert.equal(metabolism.meta.recovery,'long');metabolism.uses=1;
    }
    if(exalted){
      const r=derive(b);
      assert.equal(exalted.max,Math.max(1,r.mods[r.bloodStat]));
      assert.equal(exalted.meta.recovery,'long');exalted.uses=exalted.max;
    }
    craft.uses=doses;extra.uses=1;
    const saved=projectBuild(draftFrom(s),s);
    assert.equal(feature(saved,'Mutagencraft').uses,doses);
    assert.equal(feature(saved,'Vermillion · Extra Maledict').uses,1);
    recoverSheet(saved,false);
    assert.equal(feature(saved,'Mutagencraft').uses,0);
    assert.equal(feature(saved,'Vermillion · Extra Maledict').uses,0);
    if(metabolism)assert.equal(feature(saved,'Strange Metabolism').uses,1);
    if(exalted)assert.equal(feature(saved,'Exalted Mutation').uses,exalted.max);
    recoverSheet(saved,true);
    if(metabolism)assert.equal(feature(saved,'Strange Metabolism').uses,0);
    if(exalted)assert.equal(feature(saved,'Exalted Mutation').uses,0);
    const future=build(level,['Vermillion','Celerity'],['Celerity']);
    assert.equal(!!feature(projectBuild(future),'Vermillion · Extra Maledict'),level>=18);
  }
});

test('Multiclass level improves Reconstruction without unlocking higher-tier formulas or score increases',()=>{
  const b=build(7,['Reconstruction','Celerity'],['Reconstruction','Celerity']);
  addClass(b,'Fighter',5);suggest(b);
  const s=reopen(b),{level,known,prepared}=mutagenLoadout(s.build);
  assert.equal(level,7);assert.equal(known.length,5);assert.equal(prepared.length,2);
  assert.equal(s.proficiency,4);assert.equal(feature(s,'Mutagen · Reconstruction').meta.damage,'4');
  const effects=mutagenEffects(level,prepared,[],s.proficiency);
  assert.equal(effects.healing,4);assert.equal(effects.scores[1],3);
  assert.ok(!descriptors(b).find(d=>d.key==='Blood Hunter.formulas').options.includes('Cruelty'));
});
