import test from 'node:test';
import assert from 'node:assert/strict';
import {blankDraft,setRules,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {castingOptions,quickSpellRoll,spellCastEffect} from '../public/spell-casts.mjs';
import {heroSheet} from '../public/hero-sheet.mjs';
import {infoView} from '../public/hero-info.mjs';

function build(old,level=5){
  const b=blankDraft();b.name='Merit';if(old)setRules(b,'2014');
  addClass(b,'Cleric',level).subclass='Life Domain';suggest(b);
  return projectBuild(b);
}
const cure=s=>s.details.spellbook.find(r=>r.name==='Cure Wounds');
const printed=(name,level,damage,legacy=false,damageType='Healing')=>({
  name,level,prepared:true,meta:{kind:'spell',managed:true,source:'Druid',ability:5,damageType,damage,legacy}
});
const cast=(sheet,spell,level=spell.level,slot=true)=>spellCastEffect(sheet,spell,level,slot);
const panel=(sheet,spell)=>infoView({sheet},{kind:'inspect',list:'spellbook',row:sheet.details.spellbook.indexOf(spell)}).body;

test('2014 and 2024 Life Clerics use actual casting level for base rolls, upcasts, the sheet and the details panel',()=>{
  for(const old of [true,false]){
    const s=build(old),spell=cure(s),before=structuredClone(spell);
    assert.equal(Math.floor((s.scores[4]-10)/2),4);
    const expected=old?['1d8+7','2d8+8','3d8+9']:['2d8+7','4d8+8','6d8+9'];
    for(let n=1;n<=3;n++){
      const effect=cast(s,spell,n);
      assert.equal(effect.formula,expected[n-1]);
      assert.match(effect.note,new RegExp('Disciple of Life .*'+(2+n)+' HP'));
      assert.doesNotMatch(effect.note,/Blessed Healer/);
      assert.equal(effect.note.includes('casting turn'),!old);
      assert(panel(s,spell).includes(expected[n-1]+' · Disciple of Life'));
    }
    assert.equal(quickSpellRoll(s,spell,spell.meta).damage,expected[0]);
    assert(heroSheet(s,{tab:'spells'}).includes('data-id="'+expected[0]+'"'));
    assert.deepEqual(spell,before);
    s.build.classes[0].level=old?1:2;
    assert.equal(cast(s,spell).formula,old?expected[0]:spell.meta.damage);
    s.build.classes[0].subclass='Light Domain';
    assert.equal(cast(s,spell).formula,spell.meta.damage);
  }
});

test('Cleric edition governs non-Cleric healing, free casts and the separate once-per-cast Blessed Healer recovery',()=>{
  for(const old of [true,false]){
    const s=build(old,6),spell=printed('Cure Wounds',1,'1d8+4',true);
    s.scores[4]=18;
    s.details.spellbook=[spell];
    spell.meta.freeRef='clean-cast';
    s.details.features.push({name:'Free cast',max:1,meta:{ref:spell.meta.freeRef}});
    const free=castingOptions(s,0).variants.find(v=>v.id==='free');
    assert.equal(free.formula,old?'1d8+7':'1d8+4');
    assert.equal(free.note.includes('Blessed Healer'),old);
    assert.equal(cast(s,spell,2).formula,'2d8+8');
    assert.match(quickSpellRoll(s,spell,spell.meta).castHint,/Choose Cast/);
    const mass=cast(s,printed('Mass Healing Word',3,'2d4+4'),4);
    assert.equal(mass.formula,'3d4+10');
    assert.match(mass.note,/per healed creature/);
    assert.match(mass.note,/Blessed Healer.*someone else.*6 HP once/);
    const fixed=cast(s,printed('Heal',6,'70'),8);
    assert.equal(fixed.formula,'100');
    assert.equal(cast(s,printed('Mass Heal',9,'700',true)).formula,'700');
    assert.match(cast(s,printed('Mass Heal',9,'700',true)).note,/11 HP per healed creature/);
  }
});

test('Ongoing healing, split damage, fixed healing and Supreme Healing use the right die or target',()=>{
  for(const old of [true,false]){
    const s=build(old,17),spell=cure(s);
    s.scores[4]=18;spell.meta.damage=old?'1d8+4':'2d8+4';
    assert.equal(cast(s,spell,2).formula,old?'24':'40');
    assert.equal(cast(s,spell,1,false).formula,old?'15':'20');
    assert.match(cast(s,spell).note,/Supreme Healing/);
    assert.equal(cast(s,printed('Prayer of Healing',2,'2d8'),3).formula,'29');
    const aura=cast(s,printed('Aura of Vitality',3,'2d6'));
    assert.equal(aura.formula,'17');
    assert.match(aura.note,old?/Per healing pulse/:/Later turns · 12 HP/);
    const fruit=cast(s,printed('Goodberry',1,'1',true));
    assert.equal(fruit.formula,old?'4':'1');
    if(!old)assert.match(fruit.note,/4 HP per berry this turn, 1 HP later/);
    const regen=cast(s,printed('Regenerate',7,'4d8+15'));
    assert.equal(regen.formula,'56');
    assert.match(regen.note,old?/Later turns · 10 HP/:/Later turns · 1 HP/);
    const split=cast(s,printed('Life Transference',3,'4d8',false,'Necrotic'),4);
    assert.equal(split.formula,'5d8');
    assert.match(split.note,/healing only/);
    assert.doesNotMatch(split.note,/Supreme Healing/);
    assert.equal(cast(s,printed('False Life',1,'2d4+4',false,'Temporary HP')).formula,'2d4+4');
    assert.equal(cast(s,printed('Aid',2,'5')).formula,'5');
  }
});

test('Fixed imports, overrides, unrelated names and custom spells never receive a duplicate class bonus',()=>{
  const s=build(false,17);
  for(const meta of [{managed:false,ref:'spell-123',damage:'2d8+8'},{customized:true,damage:'3d8+8'},
    {damage:'25'},{damage:'2d8+12'},{damageType:'Temporary HP'}]){
    const row=structuredClone(cure(s));
    Object.assign(row.meta,meta);
    assert.equal(cast(s,row).formula,row.meta.damage);
    assert.equal(cast(s,row).note,'');
    assert.equal(quickSpellRoll(s,row,row.meta),row.meta);
  }
  const imported=printed('Heal',6,'83');imported.meta={...imported.meta,managed:false,ref:'spell-7'};
  assert.equal(cast(s,imported,9).formula,'83');
  assert.equal(cast(s,printed('My home remedy',1,'1d8+4')).formula,'1d8+4');
  const fire=printed('Fireball',3,'8d6',false,'Fire');
  assert.equal(cast(s,fire,4).formula,'9d6');
});

test('Alchemical Savant and Enhanced Bond describe their conditions without silently assuming a focus or spirit',()=>{
  const s=build(false,5),spell=cure(s);
  s.build.classes=[{name:'Artificer',level:5,subclass:'Alchemist'},{name:'Druid',level:6,subclass:'Circle of Wildfire'}];
  s.scores[3]=16;
  const effect=cast(s,spell,2);
  assert.equal(effect.formula,'4d8+4');
  assert.match(effect.note,/Alchemical Savant.*Supplies.*one healing roll \(4d8\+7\)/);
  assert.match(effect.note,/Enhanced Bond.*Spirit summoned.*1d8/);
  assert.equal(cast(s,printed('Heal',6,'70')).note,'');
  s.build.classes[0].level=4;s.build.classes[1].level=5;
  assert.equal(cast(s,spell).note,'');
});
