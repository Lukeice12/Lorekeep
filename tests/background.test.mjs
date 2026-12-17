import test from 'node:test';
import assert from 'node:assert/strict';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {sheetFor} from '../lib/players.mjs';
import {mapBeyondFields,mergeSheet} from '../public/characters.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {draftFrom,selectBackground} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {detailError,detailsFrom} from '../public/sheet-details.mjs';
import {sheetBackground} from '../public/sheet-background.mjs';
import {heroSheet} from '../public/hero-sheet.mjs';
import {infoView} from '../public/hero-info.mjs';
import {paladin} from './hero-custom-fixture.mjs';

const origin=sheet=>heroSheet(sheet,{tab:'background'});
const drawer=sheet=>infoView({sheet},{kind:'info',value:'background'}).body;
const example=()=>{
  const data=paladin();
  data.background={definition:{id:123,name:'Soldier',primaryAbilities:[1,2,3],sources:[{sourceId:145,pageNumber:185}],
    shortDescription:'<p>Guarded a caravan.</p>',equipmentDescription:'<b>Pack</b> &amp; spear',
    featureName:'Savage Attacker',featureIsFeat:true,skillProficienciesDescription:'Athletics, Intimidation',
    toolProficienciesDescription:'Gaming Set',personalityTraits:['DO NOT PICK'],flaws:['DO NOT PICK']}};
  data.feats=[{definition:{id:700,name:'Soldier Ability Score Improvements'}},
    {definition:{id:701,name:'Savage Attacker'}},{definition:{id:990,name:'Athlete'}}];
  data.modifiers.background=['insight','intimidation','dice-set'].map(subType=>({type:'proficiency',subType}));
  data.modifiers.feat=[{type:'bonus',componentId:700,subType:'strength-score',value:2},
    {type:'bonus',componentId:700,subType:'constitution-score',value:1},
    {type:'bonus',componentId:990,subType:'dexterity-score',value:1}];
  data.notes={backstory:'From the port.\r\nTo the hills.',dmNotes:'DM SECRET'};
  data.traits={personalityTraits:'Quiet',ideals:'Respect',bonds:'My home',flaws:'Always late',appearance:'A blue hat'};
  return data;
};

test('The sheet and drawer use chosen origin increases and proficiencies independently of level-up feats',()=>{
  const sheet=mapBeyondCharacter(example());
  assert.equal(detailError(sheet.details),'');
  assert.deepEqual(sheet.details.origins.increases,[2,0,1,0,0,0]);
  for(const view of [origin(sheet),drawer(sheet)]) {
    for(const value of ['Soldier','PHB-2024','Strength +2','Constitution +1','Insight, Intimidation','Dice Set','Savage Attacker','Guarded a caravan.'])
      assert.ok(view.includes(value),value);
    assert.doesNotMatch(view,/Dexterity \+1|Athletics, Intimidation|DO NOT PICK|DM SECRET/);
  }
  assert.match(drawer(sheet),/Pack &amp; spear/);
  assert.match(origin(sheet),/From the port\.\nTo the hills\./);
  assert.match(origin(sheet),/Quiet[\s\S]*Respect[\s\S]*My home[\s\S]*Always late[\s\S]*A blue hat/);
  const managed=projectBuild(draftFrom(sheet),sheet);
  for(const key of ['background','backgroundInfo','traits','appearance','ideals','bonds','flaws','backstory'])
    assert.deepEqual(managed.details[key],sheet.details[key],key);
  assert.match(origin(managed),/Insight, Intimidation/);
  assert.equal(detailError(managed.details),'');
});

test('Personal selections never come from the background suggestion tables, including on custom origins',()=>{
  const data={name:'Nim',background:{hasCustomBackground:true,definition:{name:'Acolyte'},
    customBackground:{name:'Soldier',description:'<p>Ferryman</p><script>SECRET</script><img src="https://invalid/SECRET">',
      characteristicsBackground:{personalityTraits:['SECRET'],bonds:['SECRET']},
      featuresBackground:{definition:{name:'Old fisher',featureName:'Home waters',
        featureDescription:'<p>Cross the bay.</p><p>Know the tides.</p>',languagesDescription:'Elvish',id:33}}}}};
  const sheet=mapBeyondCharacter(data);
  assert.deepEqual(sheet.details,{background:'Soldier',backgroundInfo:{custom:true,name:'Soldier',summary:'Ferryman',
    feature:'Home waters',benefit:'Cross the bay.\nKnow the tides.',languages:'Elvish'}});
  assert.equal(detailError(sheet.details),'');
  for(const s of [origin(sheet),drawer(sheet)]) assert.doesNotMatch(s,/SECRET|Savage Attacker|Acolyte|<script|https:/);
  assert.match(drawer(sheet),/Home waters/);
  assert.match(origin(sheet),/Add personality traits/);
  const t=mapBeyondCharacter({...data,traits:{personalityTraits:['Brave','Cautious'],ideal:'Duty',bond:'Village',flaw:'Impatient'},
    notes:{backStory:'Island child'},appearance:'One earring'});
  assert.equal(t.details.traits,'Brave\nCautious');
  assert.match(origin(t),/Duty[\s\S]*Village[\s\S]*Impatient[\s\S]*One earring[\s\S]*Island child/);
});

test('Alternate names, incomplete custom flags and older editions retain the intended origin',()=>{
  for (const background of ['Sailor',{name:'Sailor'},{definition:{name:'Sailor'}},
      {hasCustomBackground:true,customBackground:{name:null},definition:{name:'Sailor'}},
      {customBackground:{name:'Sailor'}}])
    assert.equal(mapBeyondCharacter({name:'Sam',background}).details.background,'Sailor');
  const old=mapBeyondCharacter({name:'Jo',background:{definition:{name:'Soldier',featureName:'Military Rank',
    featureDescription:'A veteran badge.',sources:[{sourceId:2,pageNumber:140}]}}});
  assert.match(origin(old),/Military Rank/);
  assert.match(drawer(old),/A veteran badge/);
  assert.doesNotMatch(drawer(old),/Savage Attacker/);
  const local={name:'Lee',build:{background:'Soldier',story:{traits:'Curious',backstory:'Once a cook.'}}};
  assert.match(origin(local),/Savage Attacker/);
  assert.match(origin(local),/Curious/);
  assert.match(heroSheet(local,{tab:'notes'}),/Once a cook/);
  assert.match(origin({name:'New'}),/Add background/);
  assert.doesNotMatch(origin({name:'New'}),/undefined|\[object Object\]/);
});

test('Managing an older or custom namesake twice does not add the modern background feat',()=>{
  const legacy={definition:{name:'Soldier',featureName:'Military Rank',sources:[{sourceId:2,pageNumber:140}]}};
  const custom={hasCustomBackground:true,customBackground:{name:'Soldier',description:'The flying corps',
    featuresBackground:{featureName:'Pilot badge',featureDescription:'Show your badge to get a flight.'}}};
  for (const [bg,key,feature] of [[legacy,'Soldier (2014)','Military Rank'],[custom,'Soldier (custom)','Pilot badge']]) {
    const data=paladin();
    data.background=bg;
    data.modifiers.background=['insight','deception','dice-set'].map(subType=>({type:'proficiency',subType}));
    let before=mapBeyondCharacter(data);
    for(let i=0;i<2;i++){
      const b=draftFrom(before);
      assert.equal(b.background,key);
      assert.deepEqual(b.picks['background.tool'],['Dice Set']);
      if (!i) b.classes[0].level++;
      const managed=projectBuild(b,before);
      assert.equal(managed.details.background,'Soldier');
      assert.equal(sheetBackground(managed).feature,feature);
      assert.ok(!managed.details.features.some(f=>f.name==='Savage Attacker'));
      assert.doesNotMatch(drawer(managed),/Savage Attacker/);
      before=managed;
    }
    const b=draftFrom(before);
    selectBackground(b,'Soldier');
    const switched=projectBuild(b,before);
    assert.equal(sheetBackground(switched).feat,'Savage Attacker');
    assert.equal(switched.details.backgroundInfo,undefined);
  }
});

test('Old links gain origin details on sync and later refreshes keep player edits and handout permissions',()=>{
  const data=example();
  const sheet=mapBeyondCharacter(data);
  const old=structuredClone(sheet);
  for (const k of ['backgroundInfo','traits','backstory']) delete old.details[k];
  const existing=mergeBeyond({originStory:'Captain',knownLanguages:'Giant'},old,'701').next;
  assert.match(origin(existing),/Savage Attacker/);
  const current=mergeBeyond(existing,sheet,'701').next;
  assert.equal(current.details.traits,'Quiet');
  assert.deepEqual(current.details.backgroundInfo,sheet.details.backgroundInfo);
  current.details.traits='Locally changed';
  current.details.backstory='A tale here.';
  data.traits.personalityTraits='Changed on Beyond';
  data.traits.ideals='Honesty';
  data.background.definition.shortDescription='A new story';
  const remote=mapBeyondCharacter(data),next=mergeBeyond(current,remote,'701').next;
  assert.match(origin(next),/Locally changed/);
  assert.equal(next.details.backstory,'A tale here.');
  assert.equal(next.details.ideals,'Honesty');
  assert.equal(next.details.backgroundInfo.summary,'A new story');
  assert.equal(next.originStory,'Captain');
  assert.equal(next.knownLanguages,'Giant');
  assert.deepEqual(mergeBeyond(next,remote,'701').next.details,next.details);
  const changed={...next,details:{...next.details,background:'Sage'}};
  assert.doesNotMatch(drawer(changed),/A new story|Dice Set|Savage Attacker|Insight, Intimidation/);
  assert.match(drawer(changed),/Magic Initiate/);
});

test('Origin metadata survives a form round trip, stays private to the assigned player and rejects arbitrary keys',()=>{
  const sheet=mapBeyondCharacter(example());
  const info=sheet.details.backgroundInfo,form=detailsFrom({'detail.background':'Soldier','detail.backgroundInfo':JSON.stringify(info)});
  assert.deepEqual(form.backgroundInfo,info);
  for (const bad of [false,null,[],{}, {name:'  '},{name:'N',custom:1},{name:'N',notes:'private'},
      {name:'N',summary:'x'.repeat(4001)},{name:'N',skills:['A']},{name:'N',feature:'A\nB'}])
    assert.ok(detailError({backgroundInfo:bad}));
  const campaign={entries:[{...sheet,type:'character',id:'a'},{type:'character',id:'b',name:'Bob'}]};
  const seen=sheetFor(campaign,{role:'player',characterId:'a'});
  assert.deepEqual(seen.details,sheet.details);
  assert.equal(seen.originStory,undefined);
  assert.equal(sheetFor(campaign,{role:'spectator',characterId:'a'}),null);
  assert.doesNotMatch(JSON.stringify(sheetFor(campaign,{role:'player',characterId:'b'})),/Guarded a caravan|Quiet|My home/);
  const tricky={name:'P',details:{background:'<svg onload="bad">',backgroundInfo:{name:'<svg onload="bad">',summary:'<script>bad</script>',feature:'<img src=x>'}}};
  assert.doesNotMatch(origin(tricky)+drawer(tricky),/<script|<svg onload|<img src/);
  assert.equal(sheetBackground({details:{background:'constructor'}}).facts.length,0);
});

test('Fillable PDF origins, personal fields and continuations appear on Background and Notes',()=>{
  const sheet=mergeSheet({name:'Robin',originStory:'Tunnel access'},mapBeyondFields([
    ['Sheet.Character Background Name','Sailor'],['Personality Traits','Patient'],['Personality Traits 2','Polite'],
    ['Ideal','Fairness'],['Character Bonds','The ship'],['Flaw','Clumsy'],['Physical Description','Blue coat'],
    ['Character History','Part one'],['Character History Continued','Part two'],['DM Notes','SECRET']]));
  assert.equal(sheet.details.background,'Sailor');
  assert.equal(sheet.originStory,'Tunnel access');
  assert.match(origin(sheet),/Patient\nPolite[\s\S]*Fairness[\s\S]*The ship[\s\S]*Clumsy[\s\S]*Blue coat[\s\S]*Part one\nPart two/);
  assert.match(heroSheet(sheet,{tab:'notes'}),/Part one\nPart two/);
  assert.doesNotMatch(JSON.stringify(sheet),/SECRET/);
});
