import assert from 'node:assert/strict';
import test from 'node:test';
import {additionalFeatRules,bonusKey} from '../public/creator/feats.mjs';
import {featSource} from '../public/creator/source-list.mjs';
import {featRequirement,builderError} from '../public/creator/review.mjs';
import {descriptors,trainedWeapon} from '../public/creator/choices.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {blankDraft,setRules,draftFrom,addClass,suggest} from '../public/creator/draft.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {useDice,recoverSheet} from '../public/rest-rules.mjs';
import {passiveScore,attunementSlots} from '../public/feat-effects.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';

const book=Object.keys(additionalFeatRules).filter(n=>featSource(n)==='core14'||n==='Grappler (2014)');
const old=name=>name+' (2014)';
const feature=(sheet,n)=>sheet.details.features.find(f=>f.name===old(n));
function build(...names){
  const b=blankDraft();b.name='Pearl';setRules(b,'2014');
  addClass(b,'Fighter',5);b.settings.featRules=false;
  b.picks['extra.feats']=names.map(old);suggest(b);return b;
}
test('Every 2014 handbook feat builds with a distinct source and round-trips through Manage',()=>{
  assert.equal(book.length,42);
  for(const name of book){
    const b=build();
    b.picks['extra.feats']=[name];suggest(b);
    assert.equal(builderError(b),'',name);
    const sheet=projectBuild(b);
    const f=sheet.details.features.find(f=>f.name===name);
    assert.ok(f?.meta?.description?.length>20,name);
    assert.ok(!detailError(sheet.details),name);
    const again=projectBuild(draftFrom(sheet),sheet);
    assert.equal(again.details.features.filter(f=>f.name===name).length,1,name);
    assert.equal(again.maxHp,sheet.maxHp,name);
  }
});
test('Earlier bonuses use fixed values, apply once, and recover at the correct rest',()=>{
  const base=projectBuild(build());
  const s=projectBuild(build('Alert','Observant','Tough','Lucky','Durable','Resilient','Tavern Brawler'));
  assert.equal(s.initiativeBonus,base.initiativeBonus+5);
  assert.equal(s.passive,base.passive+5+Math.floor(s.scores[4]/2)-Math.floor(base.scores[4]/2));
  assert.equal(passiveScore(s,'investigation',2),17);
  assert.equal(passiveScore(s,'perception',0),s.passive);
  assert.ok(s.attacks.some(w=>w.name==='Unarmed Strike'&&w.damage.startsWith('1d4')));
  assert.equal(s.maxHp,base.maxHp+10+(Math.floor(s.scores[2]/2)-Math.floor(base.scores[2]/2))*5);
  assert.equal(feature(s,'Lucky').max,3);
  feature(s,'Lucky').uses=3;
  recoverSheet(s,false);assert.equal(feature(s,'Lucky').uses,3);
  recoverSheet(s,true);assert.equal(feature(s,'Lucky').uses,0);
  s.scores[2]=18;
  assert.equal(useDice(s,[{index:0,face:1}]).healing,8);
  assert.equal(useDice(s,[{index:0,face:9}]).healing,13);
  assert.equal(attunementSlots(0,true),4);
  assert.equal(attunementSlots(18,true),6);
});
test('Earlier spells use class abilities, eligibility, correct range and free casts, with a separate ritual book',()=>{
  const b=build('Magic Initiate','Spell Sniper','Ritual Caster');
  const put=(n,f,...values)=>b.picks[bonusKey(old(n))+'.'+f]=values;
  put('Magic Initiate','school','Bard');put('Magic Initiate','spell','Healing Word');
  put('Spell Sniper','school','Warlock');put('Spell Sniper','cantrips','Eldritch Blast');
  put('Ritual Caster','school','Wizard');put('Ritual Caster','rituals','Identify','Alarm');put('Ritual Caster','copied','Tiny Hut');
  const s=projectBuild(b);
  const spell=n=>s.details.spellbook.find(x=>x.name===n).meta;
  assert.equal(spell('Eldritch Blast').range,'240 feet');
  assert.equal(spell('Eldritch Blast').ability,6);
  assert.equal(spell('Identify').ability,4);
  assert.equal(spell('Tiny Hut').ritual,true);
  assert.ok(spell('Healing Word').legacy&&spell('Healing Word').freeRef);
  assert.equal(spell('Healing Word').ability,6);
  assert.ok(!descriptors(b).find(d=>d.key.endsWith('.copied')).options.includes('Contact Other Plane'));
  put('Spell Sniper','cantrips','Mage Hand');assert.match(builderError(b),/Attack cantrip/);
  const alone=build('Spell Sniper');alone.settings.featRules=true;
  assert.match(featRequirement(alone,derive(alone),old('Spell Sniper')),/ability to cast/);
});
test('Earlier training grants specific weapons and skills, with armor prerequisites',()=>{
  const b=build('Weapon Master','Skilled','Lightly Armored');
  b.classes[0].name='Wizard';
  b.picks[bonusKey(old('Weapon Master'))+'.weapons']=['Greatsword','Maul','Longbow','Battleaxe'];
  assert.equal(trainedWeapon(b,gearIndex.get('Maul')),true);
  assert.equal(trainedWeapon(b,gearIndex.get('Glaive')),false);
  b.settings.featRules=true;
  const r=derive(b);
  assert.ok(r.trained.armor.has('Light armor')&&!r.trained.armor.has('Shields'));
  assert.equal(featRequirement(b,r,old('Moderately Armored')),'');
  assert.equal(featRequirement(b,r,old('Heavily Armored')),'Medium armor training');
});
test('The legacy flag on a linked sheet selects the original feat and keeps its used charges',()=>{
  for(const source of [{isLegacy:true},{sources:[{sourceId:2}]}]){
    const sheet=mapBeyondCharacter({name:'Pearl',classes:[{level:5,definition:{name:'Fighter',isLegacy:true}}],
      feats:[{definition:{name:'Lucky',...source},limitedUse:{maxUses:3,numberUsed:1,resetType:2}}]});
    const b=draftFrom(sheet);
    assert.deepEqual(b.picks['Fighter.feat4'],[old('Lucky')]);
    const updated=projectBuild(b,sheet);
    assert.equal(feature(updated,'Lucky').max,3);
    assert.equal(feature(updated,'Lucky').uses,1);
    assert.equal(updated.details.features.filter(f=>f.name.startsWith('Lucky')).length,1);
  }
});
