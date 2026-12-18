import test from 'node:test';
import assert from 'node:assert/strict';
import {blankDraft,setRules,draftFrom,addClass,suggest,normalizeChoices} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {derive,newItem} from '../public/creator/mechanics.mjs';
import {descriptors,featuresOf,pathFor,subclassesFor,magicLimits} from '../public/creator/choices.mjs';
import {patronSecrets,bloodCurses} from '../public/creator/specialists.mjs';
import {classView} from '../public/creator/class-view.mjs';
import {visibleChoices,pathSource,showClass} from '../public/creator/source-list.mjs';
import {optionGroup,optionCost} from '../public/creator/option-guide.mjs';
import {recoverSheet,slotPools} from '../public/rest-rules.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {infoView} from '../public/hero-info.mjs';

const hunter='Blood Hunter',ghost='Order of the Ghostslayer',lycan='Order of the Lycan',mutant='Order of the Mutant',
  profane='Order of the Profane Soul',sea='Oath of the Open Sea',cobalt='Way of the Cobalt Soul';
function build(name,subclass,level,year=2024,picks={}){
  const b=blankDraft();b.name='Marin';setRules(b,String(year));b.settings.homebrew=false;
  const c=addClass(b,name,level);
  if(level>=3)c.subclass=subclass;
  Object.assign(b.picks,picks);suggest(b);
  return b;
}
function reopen(b){
  const context=b.classes.map(c=>[c.name,c.edition,c.level,c.subclass].join(' ')).join('/');
  assert.equal(builderError(b,{}),'',context);
  const a=projectBuild(b),d=draftFrom(a);
  assert.equal(detailError(a.details),'',context);
  assert.equal(builderError(d,a),'',context);
  const again=projectBuild(d,a);
  for(const key of ['features','skills','saves','spellbook','defenses','languages'])
    assert.deepEqual(again.details[key],a.details[key],context+' '+key);
  assert.deepEqual(again.attacks,a.attacks,context);
  return a;
}
const power=(s,name)=>s.details.features.find(f=>f.name===name);
const field=(b,key)=>descriptors(b).find(d=>d.key===key);
const render=b=>classView({b,r:derive(b),ui:{expanded:b.classes[0].name},defs:descriptors(b)});
const panel=(sheet,name)=>infoView({sheet},{kind:'inspect',list:'features',
  row:sheet.details.features.findIndex(f=>f.name===name)}).body;
function restCheck(s,name,max,recovery){
  const f=power(s,name);
  assert.equal(f?.max,max,name);assert.equal(f.meta.recovery,recovery,name);
  f.uses=f.max;
  recoverSheet(s,false);assert.equal(f.uses,recovery==='short'?0:max-(f.meta.shortRecover||0),name);
  recoverSheet(s,true);assert.equal(f.uses,0,name);
}

test('All four orders build at every level with separate known, spent and bonus curses',()=>{
  assert.deepEqual(subclassesFor(hunter),[ghost,lycan,mutant,profane]);
  for(const [path,start,bonus] of [[ghost,15,'the Exorcist'],[lycan,18,'the Howl'],[mutant,15,'Corrosion'],[profane,18,'the Souleater']]){
    for(let l=1;l<=20;l++){
      const b=build(hunter,path,l),s=reopen(b),c=b.classes[0];
      const die='1d'+(l>=17?10:l>=11?8:l>=5?6:4),known=1+[6,10,14,18].filter(n=>l>=n).length;
      assert.equal(pathSource(c,path),'critical');
      assert.equal(field(b,'Blood Hunter.curses').limit,known);
      assert.equal(s.details.features.filter(f=>f.meta.category==='Blood curse').length,known+Number(l>=start));
      assert.equal(!!power(s,'Blood Curse of '+bonus),l>=start);
      assert.equal(power(s,'Amplify Blood Curse').meta.damage,die);
      assert.equal(power(s,'Blood Maledict').meta.damage,undefined);
      restCheck(s,'Blood Maledict',1+[6,13,17].filter(n=>l>=n).length+Number(path===ghost&&l>=3),'short');
      assert.equal(!!power(s,'Brand of Castigation'),l>=6);
      assert.equal(!!power(s,'Brand of Tethering'),l>=13);
      assert.equal(!!power(s,'Rite of the Dawn'),l>=3&&path===ghost);
      assert.equal(!!power(s,'Crimson Rite'),l>=2);
      if(l>=2){
        assert.equal(power(s,'Crimson Rite').meta.damage,die);
        assert.equal(field(b,'Blood Hunter.rites').limit,1+Number(l>=7)+Number(l>=14));
        assert.equal(field(b,'Blood Hunter.rites').options.length,l>=14?6:3);
      }
      for(const f of featuresOf(c).filter(f=>f.sub))assert(power(s,f.name),path+' '+f.name);
    }
  }
});
test('Hunter’s Bane applies the chosen hemocraft ability, keeps class saves, and each curse uses one shared pool',()=>{
  for(const stat of ['Wisdom','Intelligence']){
    const b=build(hunter,ghost,15,2024,{'Blood Hunter.ability':[stat]});
    b.override[3]=16;b.override[4]=8;
    const r=derive(b),dc=8+r.pb+(stat==='Intelligence'?3:-1);
    for(const curse of bloodCurses){
      b.picks['Blood Hunter.curses']=[curse,...bloodCurses.filter(n=>n!==curse).slice(0,3)];
      const s=reopen(b),f=power(s,curse);
      assert.match(power(s,'Hunter’s Bane').notes,new RegExp('DC '+dc));
      assert.equal(s.details.saves.dexterity.rank,1);assert.equal(s.details.saves.intelligence.rank,1);
      assert.equal(s.details.saves.constitution.bonus,stat==='Intelligence'?3:1);
      assert.deepEqual(s.details.rollSources.filter(x=>x.source==='Hunter’s Bane').map(x=>x.name).sort(),
        ['arcana','history','investigation','nature','religion','survival']);
      assert.equal(f.max,undefined);assert.equal(f.meta.category,'Blood curse');
      assert.equal(f.meta.activation,/Exposure|Eyeless|Puppet/.test(curse)?'reaction':'bonus');
      assert.match(optionGroup('Blood Maledict')[curse],/Amplify/);assert.equal(optionCost(curse).units,1);
      assert.match(power(s,'Blood Maledict').notes,/Blood Curse of the Exorcist/);
      if(f.meta.save)assert.equal(f.meta.dc,dc);
      assert.equal(power(s,'Brand of Tethering').meta.damage,'4d6');
      assert.equal(power(s,'Blood Curse of the Exorcist').meta.dc,dc);
    }
  }
});
test('Rite targets are optional, exclusive per weapon, tracked through reopening and cleared by a rest',()=>{
  const b=build(hunter,ghost,14);
  b.picks['Blood Hunter.rites']=['Rite of the Flame','Rite of the Storm','Rite of the Dead'];
  b.items.push(newItem('Dagger',2));
  const targets=descriptors(b).filter(d=>d.title.startsWith('Rite for Dagger'));
  assert.equal(targets.length,2);
  assert(targets.every(d=>d.optional&&d.limit===1&&d.options.includes('Rite of the Dawn')));
  b.picks[targets[0].key]=['Rite of the Dawn'];b.picks[targets[1].key]=['Rite of the Storm'];
  assert.match(render(b),/Rite for Dagger #2/);
  const s=reopen(b),active=s.details.features.filter(f=>f.meta.category==='Rite activation'&&f.meta.base);
  assert.equal(active.length,2);
  for(const f of active){
    assert.equal(f.max,1);assert.equal(f.uses,0);
    assert.equal(f.meta.activation,'bonus');assert.equal(f.meta.damageType,'Necrotic');
    assert.equal(f.meta.damage,'1d8');assert.equal(f.meta.recovery,'short');
    assert.equal(power(s,f.meta.properties).meta.category,'Rite damage');
    f.uses=1;
  }
  assert.equal(power(s,'Rite of the Storm').meta.damageType,'Lightning');
  assert.equal(power(s,'Rite of the Dawn').meta.damageType,'Radiant');
  const again=projectBuild(draftFrom(s),s);
  for(const f of active)assert.equal(power(again,f.name).uses,1);
  recoverSheet(again,false);
  for(const f of active)assert.equal(power(again,f.name).uses,0);
  b.items=b.items.filter(x=>x.name!=='Dagger');normalizeChoices(b);
  assert(targets.every(d=>!b.picks[d.key]));
  assert(!projectBuild(b,s).details.features.some(f=>f.meta.category==='Rite activation'&&f.meta.base));
  b.picks['Blood Hunter.rites']=['Rite of the Dead','Rite of the Roar','Rite of the Storm'];
  assert.match(builderError(b,{}),/level 14/);
});
test('Ghostslayer, Lycan and Mutant unlock form, preparation, saves and recoveries at their thresholds',()=>{
  for(const l of [3,7,11,15,18]){
    const g=reopen(build(hunter,ghost,l)),b=build(hunter,lycan,l,2024,{'Blood Hunter.form':['Hybrid'],'Blood Hunter.claws':['Slashing']});
    if(l>=7){
      restCheck(g,'Aether Walk',l>=15?2:1,'short');
      assert.equal(power(g,'Aether Walk').meta.activation,'other');
    }
    const hands=descriptors(b).find(d=>d.title==='Rite for Unarmed Strike');
    b.picks[hands.key]=['Rite of the Flame'];
    const s=reopen(b),fist=s.attacks.find(a=>a.name==='Unarmed Strike');
    assert.equal(fist.meta.damageType,'Slashing');assert(fist.damage.startsWith(l>=11?'1d8':'1d6'));
    assert.equal(power(s,'Bloodlust').meta.dc,8);
    assert.equal(s.details.rollSources.some(x=>x.source==='Brand of the Voracious'),l>=15);
    if(l<18)restCheck(s,'Hybrid Transformation',l>=11?2:1,'short');
    else assert.equal(power(s,'Hybrid Transformation').max,undefined);
    if(l>=11)assert.equal(power(s,'Advanced Transformation').meta.damage,String(Math.max(1,1+derive(b).mods[2])));
    b.picks['Blood Hunter.form']=['Natural'];normalizeChoices(b);
    const natural=projectBuild(b,s);
    assert(!power(natural,'Bloodlust'));assert(!natural.details.features.some(f=>f.meta.base==='Unarmed Strike'));
    const m=build(hunter,mutant,l),formulas=field(m,'Blood Hunter.formulas'),count=1+Number(l>=7)+Number(l>=15);
    assert.equal(formulas.limit,4+[7,11,15,18].filter(x=>x<=l).length);
    assert.equal(formulas.options.includes('Reconstruction'),l>=7);
    assert.equal(formulas.options.includes('Cruelty'),l>=11);
    const doses=descriptors(m).filter(d=>d.key.startsWith('Blood Hunter.dose'));
    assert.equal(doses.length,count);
    for(const d of doses){assert.deepEqual(d.options,m.picks['Blood Hunter.formulas']);m.picks[d.key]=['Celerity'];}
    const result=reopen(m);
    assert.match(power(result,'Mutagen · Celerity').notes,new RegExp('Prepared ×'+count));
    restCheck(result,'Mutagencraft',count,'short');
    if(l>=7)restCheck(result,'Strange Metabolism',1,'long');
    if(l>=11)assert.equal(power(result,'Brand of Axiom').meta.save,'wisdom');
    if(l>=18)restCheck(result,'Exalted Mutation',Math.max(1,derive(m).mods[3]),'long');
  }
});
test('All patrons get their own Rite Focus, a slotted Revealed Arcana and one free Unsealed Arcana pool',()=>{
  for(const [patron,pair] of Object.entries(patronSecrets)){
    for(const l of [3,6,7,14,15,18,19,20]){
      const b=build(hunter,profane,l,2024,{'Blood Hunter.patron':[patron],'Blood Hunter.ability':['Wisdom']});
      const s=reopen(b),focus=power(s,'Rite Focus');
      assert(focus.notes.includes(patron),patron);
      assert.equal(s.details.spellAbility,'wisdom');
      assert.deepEqual(slotPools(s),[{level:1+[7,13,19].filter(x=>l>=x).length,max:l>=6?2:1,used:0,pact:true}]);
      assert.equal(b.classes[0].spells.length,magicLimits(b,b.classes[0]).prepared);
      assert.equal(!!power(s,'Revealed Arcana'),l>=7);assert.equal(!!power(s,'Unsealed Arcana'),l>=15);
      const spell=name=>s.details.spellbook.find(x=>x.name===name);
      if(l>=7){
        restCheck(s,'Revealed Arcana',1,'long');assert(spell(pair[0]).meta.granted);
        assert.equal(spell(pair[0]).meta.freeRef,undefined);
      }
      if(l>=15){
        restCheck(s,'Unsealed Arcana',1,'long');
        assert.equal(spell(pair[1]).meta.freeRef,power(s,'Unsealed Arcana').meta.ref);
        assert(!power(s,pair[1]+' · Free cast'));
      }
      if(l>=18)restCheck(s,'Amplify · Souleater',1,'long');
      if(patron==='Celestial')assert.equal(focus.meta.damageType,'Healing');
      if(patron==='Undead')assert.equal(focus.meta.activation,'reaction');
    }
  }
});
test('Critical Role source choices, Gunslinger shot saves and Cobalt Soul study work in both rulesets',()=>{
  assert(showClass({sources:'starter'},hunter));assert(!showClass({sources:'open'},hunter));
  const b=build(hunter,ghost,2);b.settings.sources='starter';
  assert.deepEqual(visibleChoices(b,field(b,'Blood Hunter.style')).options,['Archery','Dueling','Great Weapon Fighting','Two-Weapon Fighting']);
  b.picks['Blood Hunter.style']=['Great Weapon Fighting'];
  assert.match(power(reopen(b),'Great Weapon Fighting').meta.description,/reroll/);
  for(const year of [2014,2024]){
    for(const l of [3,7,10,15,18]){
      const f=build('Fighter','Gunslinger',l,year,{'Fighter.shots':['Dazing Shot','Disarming Shot']});
      f.override[4]=16;
      const s=reopen(f),r=derive(f);
      assert.equal(pathSource(f.classes[0],'Gunslinger'),'critical');
      restCheck(s,'Adept Marksman',3,'short');
      assert.equal(s.details.features.filter(x=>x.meta.category==='Trick shot').length,2+[7,10,15,18].filter(n=>l>=n).length);
      assert.equal(power(s,'Dazing Shot').meta.save,'constitution');
      assert.equal(power(s,'Disarming Shot').meta.dc,8+r.pb+r.mods[1]);
      assert.equal(power(s,'Disarming Shot').meta.save,'strength');
      if(l>=10)assert.equal(power(s,'Rapid Repair').meta.activation,'bonus');
      assert.match(s.details.proficiencies,/Firearms/);
    }
    for(const l of [3,6,11,17]){
      const m=build('Monk',cobalt,l,year),s=reopen(m),resource=year===2014?'Ki':'Monk’s Focus';
      assert.equal(pathSource(m.classes[0],cobalt),'critical');
      assert.equal(power(s,'Extract Aspects').meta.activation,'reaction');
      if(l<6)continue;
      assert.equal(field(m,'Monk.languages').limit,[6,11,17].filter(n=>l>=n).length);
      assert.equal(power(s,'Extort Truth').meta.dc,8+s.proficiency+derive(m).mods[4]);
      assert.match(power(s,resource).notes,/Extort Truth/);
      assert.match(power(s,'Extort Truth').notes,year===2014?/ki/:/Focus/);
      if(l>=11)assert.equal(power(s,'Mind of Mercury').meta.activation,'reaction');
      if(l>=17){
        assert.match(power(s,resource).notes,/Debilitating Barrage/);
        assert.equal(optionCost('Debilitating Barrage').units,3);
      }
    }
  }
  const scholar=build('Monk',cobalt,6);
  scholar.picks['human.skill']=['religion'];scholar.picks['Monk.erudition']=['religion'];
  assert.equal(reopen(scholar).details.skills.religion.rank,2);
});
test('Open Sea grants its spell pairs, aura, reaction, capstone and correct shared channel recovery',()=>{
  for(const year of [2014,2024])for(const l of [3,5,7,9,13,15,17,18,20]){
    const b=build('Paladin',sea,l,year),c=b.classes[0],s=reopen(b);
    assert.equal(pathSource(c,sea),'critical');
    const expected=Object.entries(pathFor(c).spells).filter(([level])=>l>=level).flatMap(([,pair])=>pair);
    assert.deepEqual(s.details.spellbook.filter(x=>x.meta.source===sea).map(x=>x.name).sort(),expected.sort());
    assert.equal(power(s,'Marine Layer').meta.activation,'action');
    assert.equal(power(s,'Fury of the Tides').meta.activation,'bonus');
    assert.equal(power(s,'Fury of the Tides').max,undefined);
    const shared=power(s,'Channel Divinity');
    assert.match(shared.notes,/Marine Layer/);assert.match(shared.notes,/Fury of the Tides/);
    assert.equal(shared.meta.shortRecover,year===2014?undefined:1);
    restCheck(s,'Channel Divinity',year===2014?1:l>=11?3:2,year===2014?'short':'long');
    if(l>=7)assert.equal(power(s,'Aura of Liberation').meta.range,l>=18?'30 ft. radius':'10 ft. radius');
    if(l>=15){
      assert.equal(power(s,'Stormy Waters').meta.dc,s.details.spellDc);
      assert.equal(power(s,'Stormy Waters').meta.damage,'1d12');
    }
    if(l>=20){restCheck(s,'Mythic Swashbuckler',1,'long');assert.equal(power(s,'Mythic Swashbuckler').meta.activation,'action');}
  }
});
test('Every 2014 oath has one Channel Divinity pool, shared with an earlier Cleric in either order',()=>{
  for(const subclass of subclassesFor('Paladin',{name:'Paladin',edition:2014})){
    const b=build('Paladin',subclass,3,2014),s=reopen(b);
    assert.equal(featuresOf(b.classes[0]).filter(f=>f.name==='Channel Divinity').length,1,subclass);
    restCheck(s,'Channel Divinity',1,'short');
  }
  for(const clericFirst of [true,false])for(const l of [2,6,17]){
    const b=blankDraft();b.name='Marin';setRules(b,'2014');b.settings.multiclass=false;
    const order=[['Cleric','Life Domain',l],['Paladin',sea,3]];
    for(const [name,path,level] of clericFirst?order:order.reverse())addClass(b,name,level).subclass=path;
    suggest(b);const s=reopen(b);
    assert.equal(s.details.features.filter(f=>f.name.endsWith('Channel Divinity')).length,1);
    restCheck(s,'Channel Divinity',l>=6?2:1,'short');
    assert.match(power(s,'Channel Divinity').notes,/Marine Layer/);
    assert.match(power(s,'Channel Divinity').notes,/Turn Undead/);
  }
});
test('Beyond class labels and selected options resolve without inventing order-only choices',()=>{
  for(const [name,provided,path,labels,expected] of [
    [hunter,'Profane Soul (CR)',profane,['Hemocraft: Wisdom','Blood Curse of Binding','Rite of the Storm','The Fiend','Archery'],
      {'Blood Hunter.ability':'Wisdom','Blood Hunter.curses':'Blood Curse of Binding','Blood Hunter.rites':'Rite of the Storm','Blood Hunter.patron':'Fiend','Blood Hunter.style':'Archery'}],
    [hunter,'Ghostslayer',ghost,['Blood Curse of the Exorcist','Blood Curse of the Eyeless','Rite of the Dawn','Rite of the Flame'],
      {'Blood Hunter.curses':'Blood Curse of the Eyeless','Blood Hunter.rites':'Rite of the Flame'}],
    [hunter,'Lycan (CR)',lycan,['Hybrid Form'],{'Blood Hunter.form':'Hybrid'}],
    [hunter,'Order of the Mutant (CR)',mutant,['Formula: Cruelty'],{'Blood Hunter.formulas':'Cruelty'}],
    ['Fighter','Gunslinger (CR)','Gunslinger',['Trick Shot: Dazing Shot'],{'Fighter.shots':'Dazing Shot'}],
    ['Paladin','Open Sea (CR)',sea,[],{}],
    ['Monk','Cobalt Soul (CR)',cobalt,['Mystical Erudition: Religion'],{'Monk.erudition':'religion'}],
  ]){
    const s=mapBeyondCharacter({name:'Marin',classes:[{level:18,definition:{name,isLegacy:true},subclassDefinition:{name:provided}}],
      options:{class:labels.map(n=>({definition:{name:n}}))}});
    const b=draftFrom(s);
    assert.equal(b.classes[0].subclass,path);
    for(const [k,v]of Object.entries(expected))assert.deepEqual(b.picks[k],[v],provided+' '+k);
    const projected=projectBuild(b,s);
    assert.equal(detailError(projected.details),'',provided);
    assert.equal(draftFrom(projected).classes[0].subclass,path);
  }
});
test('Sheet options spend their shared pool and keep the correct fighting style reminder',()=>{
  const b=build(hunter,mutant,15);
  b.picks['Blood Hunter.formulas'][0]='Vermillion';b.picks['Blood Hunter.dose1']=['Vermillion'];
  b.picks['Blood Hunter.style']=['Great Weapon Fighting'];
  b.items.unshift(newItem('Dagger',999999));
  assert(field(b,'Blood Hunter.rites'));
  assert(descriptors(b).some(d=>d.title==='Rite for Longsword'));
  b.items.shift();
  const s=reopen(b);
  assert.match(panel(s,'Blood Maledict'),/option-Blood Curse of Corrosion/);
  assert.match(panel(s,'Blood Maledict'),/Spend 1 Blood Maledict/);
  assert.match(panel(s,'Mutagencraft'),/Spend 1 dose/);
  assert.doesNotMatch(panel(s,'Great Weapon Fighting'),/as 3s/);
  restCheck(s,'Vermillion · Extra Maledict',1,'short');
  const cleric=reopen(build('Paladin',sea,3,2014));
  assert.match(panel(cleric,'Channel Divinity'),/Spend 1 Channel Divinity/);
  const monk=reopen(build('Monk',cobalt,17));
  assert.match(panel(monk,'Monk’s Focus'),/Spend 3 points/);
  power(monk,'Monk’s Focus').uses=15;
  assert.doesNotMatch(panel(monk,'Monk’s Focus'),/Spend 3 points/);
  const pact=reopen(build(hunter,profane,3,2024,{'Blood Hunter.patron':['Celestial']}));
  assert.match(panel(pact,'Blood Maledict'),/option-Rite Focus/);
  const known=draftFrom(pact);
  assert.match(classView({b:known,r:derive(known),ui:{expanded:hunter,magic:hunter,magicView:'ready',spellSearch:'',spellLevel:''},
    defs:descriptors(known)}),/Known 2 \/ 2/);
});
test('Migrating previously spent Grit and free patron spell counters never refreshes them',()=>{
  const s=projectBuild(build(hunter,profane,15));
  const arcana=power(s,'Unsealed Arcana');
  delete arcana.max;delete arcana.uses;delete arcana.meta.recovery;
  s.details.features.push({name:'Slow · Free cast',notes:'Unsealed Arcana',max:1,uses:1,meta:{kind:'action',ref:'build-feature-test',managed:true,recovery:'long'}});
  const updated=projectBuild(draftFrom(s),s);
  assert.equal(power(updated,'Unsealed Arcana').uses,1);
  assert.equal(updated.details.spellbook.find(x=>x.name==='Slow').meta.freeRef,power(updated,'Unsealed Arcana').meta.ref);
  assert.equal(power(updated,'Slow · Free cast'),undefined);
  const gun=projectBuild(build('Fighter','Gunslinger',7));
  const grip=power(gun,'Adept Marksman');
  delete grip.max;delete grip.uses;
  gun.details.features.push({name:'Grit Points',max:1,uses:1,meta:{kind:'action',ref:'beyond-test',recovery:'short'}});
  const fixed=projectBuild(draftFrom(gun),gun);
  assert.equal(power(fixed,'Adept Marksman').uses,1);
  assert.equal(power(fixed,'Grit Points'),undefined);
  assert.equal(detailError(fixed.details),'');
});
