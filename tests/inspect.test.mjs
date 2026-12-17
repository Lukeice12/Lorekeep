import test from 'node:test';
import assert from 'node:assert/strict';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {mapBeyondFields,mergeSheet,rememberProgress} from '../public/characters.mjs';
import {mergeBeyond} from '../public/beyond-sync.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {walletView,loadInfo} from '../public/coin-view.mjs';
import {adjustWallet,units,copper,payCoins,purse,validWallet,reconcileBags} from '../public/coin-model.mjs';
import {paladin} from './hero-custom-fixture.mjs';
import {infoView} from '../public/hero-info.mjs';
import {draftFrom} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {customize} from '../lib/sheet-custom.mjs';
import {heroSheet} from '../public/hero-sheet.mjs';

test('Making change spends only the requested value for every small denomination mixture',()=>{
  for (let i=0;i<243;i++) {
    const coins=Object.fromEntries(units.map((k,n)=>[k,Math.floor(i/3**n)%3]));
    const cp=copper(coins);
    for(const n of [0,1,7,10,49,50,73,99,100,103,1099,cp-1,cp].filter(v=>v>=0&&v<=cp)) {
      const after=payCoins(coins,n);
      assert.equal(copper(after),cp-n);
      assert.ok(Object.values(after).every(v=>v>=0&&Number.isInteger(v)));
      assert.equal(copper(coins),cp);
    }
    assert.throws(()=>payCoins(coins,cp+1));
  }
});
test('Container balances are included once, moves conserve value, deleting a bag releases its money and equipment',()=>{
  const sheet=mapBeyondCharacter({name:'Test',preferences:{ignoreCoinWeight:false},currencies:{gp:2},
    inventory:[{id:2,definition:{name:'Satchel',isContainer:true,weight:1},currency:{gp:6,sp:5}},
      {id:3,containerEntityId:2,definition:{name:'Token',weight:0.25},quantity:2},
      {id:4,definition:{name:'Purse',isContainer:true,weight:0.5}}]});
  const [a,b,c]=sheet.details.inventory.map(r=>r.meta.ref);
  assert.equal(loadInfo(sheet).weight,2.26);
  assert.equal(sheet.details.inventory[1].meta.container,a);
  assert.deepEqual(sheet.details.coins,{gp:8,sp:5});
  assert.equal(purse(sheet.details).gp,2);
  adjustWallet(sheet,{op:'move',from:a,to:c,amount:{sp:5,gp:2}});
  assert.equal(copper(purse(sheet.details,c)),250);
  assert.equal(copper(purse(sheet.details)),200);
  assert.equal(copper(sheet.details.coins),850);
  assert.equal(validWallet(sheet.details),true);
  assert.throws(()=>adjustWallet(sheet,{op:'remove',from:a,amount:{gp:8}}));
  assert.equal(copper(sheet.details.coins),850);
  customize(sheet,{action:'custom',list:'inventory',row:0,pin:false,value:null});
  assert.equal(sheet.details.inventory[0].meta.ref,b);
  assert.equal(sheet.details.inventory[0].meta.container,undefined);
  assert.equal(copper(purse(sheet.details)),600);
  assert.equal(copper(sheet.details.coins),850);
  sheet.details.coins={cp:2};
  reconcileBags(sheet.details);
  assert.equal(copper(purse(sheet.details)),2);
  assert.equal(detailError(sheet.details),'');
  assert.ok(detailError({wallet:{containers:true,bags:{unknown:{pp:7}}}}));
  assert.ok(detailError({wallet:{__proto__:[],containers:false}}));
});
test('Notes, traits, imported weight, charges, homebrew and spell metadata survive refresh and managing a linked identity',()=>{
  const raw={...paladin(),gender:'Nonbinary',alignmentId:5,lifestyleId:6,age:28,weight:159,
    traits:{personalityTraits:'Patient',ideals:'Duty',bonds:'The sea',flaws:'Vain',appearance:'A ring'},
    notes:{personalPossessions:'Stone',otherHoldings:'House',allies:'Guild',enemies:'Drake',organizations:'Guild hall',
      backstory:'One\r\nTwo\n'+'old friends '.repeat(590),otherNotes:'<img onerror=alert(1)>',private:'DO NOT COPY'},
    creatures:[{name:'Comet',definition:{name:'Owl',armorClass:11}}],conditions:[{id:3},{id:4,level:2}],
    preferences:{ignoreCoinWeight:true,enableContainerCurrency:false},customItems:[{id:901,name:'Moon key',description:'<p>Grants <b>safe</b> passage</p>',notes:'Made in winter',weight:2,cost:4}],
  };
  raw.inventory.push({id:41,quantity:1,definition:{name:'Lost wand',weight:1,cost:100,rarity:'Rare',canAttune:true},limitedUse:{maxUses:5,numberUsed:1}});
  raw.classSpells[0].spells[0].definition.componentsDescription='Dust';
  const received=mapBeyondCharacter(raw);
  assert.equal(detailError(received.details),'');
  assert.deepEqual(received.details.conditions,['Deafened']);
  assert.equal(received.details.backstory,raw.notes.backstory.trim().replace('\r\n','\n'));
  assert.equal(received.details.inventory.at(-1).meta.description,'Grants safe passage');
  assert.equal(received.details.inventory.at(-2).meta.chargeMax,5);
  const wand=received.details.inventory.at(-2);
  assert.equal(wand.meta.chargesUsed,1);
  assert.ok(detailError({inventory:[{...wand,meta:{...wand.meta,chargesUsed:6}}]}));
  assert.ok(detailError({inventory:[{name:'Fake',meta:{chargesUsed:1}}]}));
  assert.equal(received.details.spellbook[0].meta.material,'Dust');
  assert.equal(received.details.weight,'159');
  assert.equal(received.details.age,'28');
  assert.equal(received.details.companions[0].name,'Comet');
  assert.doesNotMatch(JSON.stringify(received),/DO NOT COPY/);
  const old=mergeBeyond({},received,'545').next;
  old.details.inventory.at(-2).meta.chargesUsed=2;
  old.details.enemies='Local rival';
  raw.notes.enemies='Other rival';raw.notes.allies='New partner';
  const fresh=mergeBeyond(old,mapBeyondCharacter(raw),'545').next;
  const draft=draftFrom(fresh);
  assert.equal(draft.enemies,'Local rival');
  assert.equal(draft.organizations,'Guild hall');
  assert.equal(draft.gender,'Nonbinary');
  assert.equal(draft.story.allies,'New partner');
  assert.equal(draft.lifestyle,'Comfortable');
  const rebuilt=projectBuild(draft,fresh);
  assert.equal(rebuilt.details.inventory.find(i=>i.name==='Lost wand').meta.chargesUsed,2);
  for(const k of ['enemies','gender','age','allies','backstory','notes','organizations','lifestyle','personalPossessions','otherHoldings'])
    assert.equal(rebuilt.details[k],fresh.details[k],k);
  assert.equal(rebuilt.details.wallet.ignoreWeight,true);
  assert.doesNotMatch(heroSheet(rebuilt,{tab:'notes'}),/<img/);
  assert.doesNotMatch(infoView({sheet:rebuilt},{kind:'info',value:'notes'}).body,/<img/);
  assert.match(walletView(rebuilt,{}),/Comfortable/);
});
test('PDF text widgets preserve multiline personal fields and merge coins without copying public or DM notes',()=>{
  const incoming=mapBeyondFields([['Backstory','A\nB'],['Backstory 2','Part two'],['Allies & Organizations','Guard'],
    ['PersonalityTraits','Patient'],['Other Notes','Old note'],['GP','2,148'],['SP','0'],['EP','-5'],['characterage','27'],
    ['DM Notes','Hidden'],['Current HP','1'],['Character Name','Rain']]);
  assert.deepEqual(incoming,{name:'Rain',details:{backstory:'A\nB\nPart two',allies:'Guard',traits:'Patient',notes:'Old note',age:'27',coins:{gp:2148,sp:0}}});
  const before={name:'Rain',details:{enemies:'Foe',coins:{pp:2}},notes:'Campaign'};
  const after=mergeSheet(before,incoming);
  assert.equal(after.details.coins.pp,2);
  assert.equal(after.details.enemies,'Foe');
  assert.equal(after.notes,'Campaign');
  rememberProgress(after,before);
  assert.equal(after.progression,undefined);
});

test('An empty disguised reward selector is not a power, but selected rewards, training and custom feats remain',()=>{
  const data=paladin();
  const names=['A pending reward','Weapon Mastery','Granted by a class','Regular feat','Homebrew','Already earned','Another unselected reward'];
  data.feats=names.map((name,i)=>({definition:{id:i+1,name,isHomebrew:i===4,
    categories:i===3?[]:[{tagName:'__DISGUISE_FEAT'}]}}));
  data.choices={feat:[1,2,3,4,5,7].map(componentId=>({componentId,optionIds:[1,2],optionValue:null}))};
  data.choices.feat.push({componentId:2,optionValue:0},{componentId:7,optionValue:''});
  data.options={feat:[{componentId:'3',definition:{name:'First blessing'}}]};
  const {features,origins}=mapBeyondCharacter(data).details;
  assert.deepEqual(features.map(f=>f.name).filter(name=>names.includes(name)),names.slice(1,6));
  assert.deepEqual(origins.feats,names.slice(1,6));
  assert.equal(data.feats.length,7);
});

test('Two passes through Manage keep imported action details and a single counter without spending spell choices on grants',()=>{
  const data=paladin();
  data.classes[0].classFeatures.push({definition:{id:551,name:'Core Paladin Traits',requiredLevel:1,classId:10}},
    {definition:{id:552,name:'Paladin Subclass',requiredLevel:3,classId:10}});
  data.actions.race[1].name='Activate Large Form';
  data.actions.race[1].limitedUse.numberUsed=1;
  data.race.racialTraits=[{definition:{id:554,name:'Large Form'}}];
  data.feats=[{definition:{id:556,name:'Soldier Ability Score Improvements'}}];
  data.modifiers.feat=[{type:'bonus',subType:'strength-score',value:2},{type:'bonus',subType:'charisma-score',value:1}];
  data.choices={feat:[]};
  const source=data.classSpells[0];
  source.spells.unshift({definition:{id:600,name:'Divine Smite',level:1},prepared:true,alwaysPrepared:true});
  source.alwaysPreparedSpells=[{definition:{id:601,name:'Aid',level:2,componentsDescription:'White cloth',
    modifiers:[{type:'bonus',subType:'hit-points',value:5}]}}];
  const initial=mapBeyondCharacter(data);
  const panel=(sheet,name)=>infoView({sheet},{kind:'inspect',list:'features',row:sheet.details.features.findIndex(f=>f.name===name)}).body;
  assert.match(panel(initial,'Core Paladin Traits'),/Hit Die · .*data-id="1d10"/);
  assert.match(panel(initial,'Paladin Subclass'),/Oath of Devotion/);
  assert.match(panel(initial,'Soldier Ability Score Improvements'),/Strength \+2 · Charisma \+1/);
  const draft=draftFrom(initial);
  assert.ok(!draft.classes[0].spells.includes('Divine Smite'));
  assert.ok(!draft.classes[0].spells.includes('Aid'));
  const first=projectBuild(draft,initial),second=projectBuild(draftFrom(first),first);
  for (const sheet of [first,second]) {
    const {features,spellbook}=sheet.details;
    const large=features.filter(f=>f.name==='Large Form'||f.name==='Activate Large Form');
    assert.equal(large.length,1);
    assert.equal(large[0].uses,1);
    assert.equal(large[0].meta.source,'Goliath');
    assert.equal(features.find(f=>f.name==='Channel Divinity').meta.activation,'action');
    assert.equal(spellbook.find(s=>s.name==='Divine Smite').meta.alwaysPrepared,true);
    const aid=spellbook.find(s=>s.name==='Aid');
    assert.equal(aid.meta.alwaysPrepared,true);
    assert.equal(aid.meta.material,'White cloth');
    assert.equal(aid.meta.damage,'5');
    assert.equal(detailError(sheet.details),'');
  }
  assert.deepEqual(first.details.features,second.details.features);
});

test('All catalog equipment has a play reference, including ordinary gear',async()=>{
  const {gear}=await import('../public/creator/gear.mjs');
  const {gearHint}=await import('../public/hero-reference.mjs');
  for(const g of gear) assert.ok(gearHint(g,g),g.name);
});

test('Linked entries outside the catalog retain safe context without importing scripts or roll commands',()=>{
  const raw=paladin();
  raw.inventory.push({id:990,quantity:1,definition:{id:123,name:'Star pocket',magic:true,description:
    '<p>A silver clasp.</p><script>doNotSave()</script><p>Roll [rollable]2d8;{"action":"doNotSave"}[/rollable].</p>'}});
  raw.classSpells[0].spells.push({definition:{id:976,name:'Tame the Rain',level:2,description:'<p>[spell]Fog Cloud;120[/spell] fades.</p>'}});
  raw.classes[0].classFeatures.push({definition:{name:'Mist Tongue',id:9876,requiredLevel:3,description:'<p>Listen to clouds.</p>'}});
  raw.conditions=[{name:'Exhaustion',level:3},{id:12}];
  const initial=mapBeyondCharacter(raw);
  assert.equal(detailError(initial.details),'');
  assert.equal(initial.vitals.exhaustion,3);
  assert.deepEqual(initial.details.conditions,['Prone']);
  const check=sheet=>{
    for (const [k,name,words] of [['inventory','Star pocket','A silver clasp.'],['spellbook','Tame the Rain','Fog Cloud fades.'],['features','Mist Tongue','Listen to clouds.']]) {
      const row=sheet.details[k].findIndex(x=>x.name===name);
      const panel=infoView({sheet},{kind:'inspect',list:k,row});
      assert.ok(panel?.body.includes(words),name);
      assert.doesNotMatch(panel.body,/doNotSave|script>|data:|\[rollable\]|;120/);
    }
    assert.equal(sheet.details.inventory.find(x=>x.name==='Star pocket').meta.description,'A silver clasp.\nRoll 2d8.');
  };
  check(initial);
  const a=projectBuild(draftFrom(initial),initial);
  check(a);
  check(projectBuild(draftFrom(a),a));
});
test('Import sheet preferences without account settings and respect hidden unarmed attacks until enabled',()=>{
  const raw=paladin();
  raw.preferences={progressionType:2,abilityScoreDisplayType:1,encumbranceType:2,showUnarmedStrike:false,showScaledSpells:false,
    enforceFeatRules:false,enforceMulticlassRules:false,sharingType:'private-data',privacyType:'private-data',enableDarkMode:true};
  raw.currentXp=6500;
  const s=mapBeyondCharacter(raw);
  assert.equal(detailError(s.details),'');
  assert.doesNotMatch(JSON.stringify(s),/private-data|enableDarkMode/);
  assert.deepEqual(s.details.origins.settings,{advancement:'xp',display:'score',weight:'variant',showUnarmed:false,scaling:false,multiclass:false,featRules:false});
  assert.match(heroSheet(s),/data-order="score"/);
  assert.ok(!s.attacks.some(a=>a.name==='Unarmed Strike'));
  const b=draftFrom(s);
  assert.equal(b.settings.showUnarmed,false);
  assert.equal(b.settings.featRules,false);
  const a=projectBuild(b,s);
  assert.ok(!a.attacks.some(t=>t.name==='Unarmed Strike'));
  const back=draftFrom(a);
  back.settings.showUnarmed=true;
  const shown=structuredClone(projectBuild(back,a));
  assert.equal(shown.attacks.filter(t=>t.name==='Unarmed Strike').length,1);
  delete shown.build.settings.showUnarmed;
  assert.equal(draftFrom(shown).settings.showUnarmed,false);
  delete shown.details.origins.settings;
  assert.equal(draftFrom(shown).settings.showUnarmed,true);
  s.details.origins.settings.sharingType=true;
  assert.ok(detailError(s.details));
});
