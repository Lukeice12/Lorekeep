import test from 'node:test';
import assert from 'node:assert/strict';
import {blankDraft,addClass,selectSpecies,selectBackground,suggest,draftFrom} from '../public/creator/draft.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {builderError} from '../public/creator/review.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {backgrounds,species,originFeats,skills} from '../public/creator/catalog.mjs';
import {ancestryRules} from '../public/creator/ancestries.mjs';
import {spellIndex,findSpell} from '../public/creator/spells.mjs';
import {tipFor} from '../public/creator/guide.mjs';
import {revisedFeat,revisedFeats} from '../public/creator/revised-feats.mjs';
import {revisedBackgrounds} from '../public/creator/revised-backgrounds.mjs';
import {descriptors,availableSpells} from '../public/creator/choices.mjs';

function build(name,level,race='Dwarf',background='Soldier',subclass='',setup=()=>{}) {
  const b=blankDraft();b.name='Catalog check';
  const c=addClass(b,name,level);
  if (subclass) c.subclass=subclass;
  selectSpecies(b,race);
  selectBackground(b,background);
  setup(b,c);
  suggest(b);
  return b;
}
function reopen(b) {
  const key=[b.species,b.background,b.classes[0].subclass,b.classes[0].name,b.classes[0].level].join(' · ');
  assert.equal(builderError(b,{}),'',key);
  const a=projectBuild(b),d=draftFrom(a);
  assert.equal(builderError(d,a),'',key);
  const second=projectBuild(d,a);
  for (const attr of ['ac','speed','maxHp','scores','proficiency','passive','initiativeBonus','attacks'])
    assert.deepEqual(second[attr],a[attr],key+' / '+attr);
  for (const attr of ['features','spellbook','saves','skills','senses','defenses','proficiencies','languages','coins'])
    assert.deepEqual(second.details[attr],a.details[attr],key+' / '+attr);
  return a;
}
test('Every background supplies trained skills, legal ability increases, equipment and an origin feat',()=>{
  assert.equal(Object.keys(backgrounds).filter(k=>!backgrounds[k].older&&!revisedBackgrounds[k]).length,16);
  assert.ok(Object.keys(backgrounds).length>=180);
  for (const [name,rule] of Object.entries(backgrounds)) {
    const b=build('Ranger',5,'Human',name);
    assert.ok(rule.skills.every(k=>skills.includes(k)),name);
    assert.equal(b.origin.reduce((a,n)=>a+n),3,name);
    assert.ok(b.picks['background.skills'].every(k=>skills.includes(k)),name);
    const feat=rule.feat||b.picks['background.feat']?.[0];
    assert.ok(originFeats.includes(feat)||additionalFeatRules[feat],name);
    assert.ok(derive(b).feats.includes(feat),name);
    for (const spell of rule.spells||[]) assert.ok(spellIndex.has(spell),name+' · '+spell);
    if (rule.feature) assert.ok(tipFor(rule.feature),rule.feature);
    assert.ok(b.sourceOrigin,name);
    reopen(b);
  }
  const farmer=build('Fighter',5,'Dwarf','Farmer');
  assert.equal(derive(farmer).health.added,15);
  assert.equal(farmer.coins.gp,34);
  assert.ok(farmer.items.some(i=>i.name==='Carpenter’s Tools'));
  assert.ok(projectBuild(build('Fighter',5,'Dwarf','Guide')).details.spellbook.some(s=>s.meta.source==='Magic Initiate'));
});
test('Every built-in species and variant has explanations and legal spells, and survives Manage',()=>{
  assert.ok(Object.keys(species).length>=100);
  for (const [race,traits] of Object.entries(species)) {
    for (const n of traits) assert.ok(tipFor(n).length>=20,n);
    for (const [name] of ancestryRules[race]?.spells||[]) assert.ok(spellIndex.has(name),race+' / '+name);
    reopen(build('Rogue',5,race));
  }
  const health=l=>projectBuild(build('Fighter',l,'Aasimar')).details.features;
  const shape=race=>projectBuild(build('Fighter',1,race)).details.features.find(f=>f.name==='Shape Self').meta;
  assert.match(shape('Plasmoid').description,/pseudopod/);
  assert.match(shape('Lorwyn Changeling').description,/beast forms/);
  assert.equal(shape('Lorwyn Changeling').source,'Lorwyn Changeling');
  assert.ok(!health(2).some(f=>f.name==='Celestial Revelation'));
  assert.ok(health(3).some(f=>f.name==='Celestial Revelation'));
  assert.equal(health(5).find(f=>f.name==='Healing Hands').meta.damage,'3d4');
  const g=build('Rogue',5,'Aarakocra');
  assert.match(projectBuild(g).speed,/Fly 30 ft/);
  g.items.find(i=>i.name==='Leather Armor').name='Half Plate Armor';
  assert.doesNotMatch(derive(g).speedText,/Fly/);
  assert.match(projectBuild(build('Rogue',4,'Aarakocra (2014)')).speed,/Fly 50 ft/);
  assert.equal(derive(build('Wizard',1,'Tortle')).ac,17);
  const simic=build('Fighter',5,'Simic Hybrid');
  assert.notDeepEqual(simic.picks['species.adaptation'],simic.picks['species.enhanced']);
  assert.ok(descriptors(simic).some(d=>d.key==='species.enhanced'));
});
test('Supplemental spells respect level and class lists and preserve an imported alternate name',()=>{
  const pal=build('Paladin',5);
  const options=availableSpells(pal,pal.classes[0]).map(s=>s.name);
  assert.ok(options.includes('Thunderous Smite'));
  assert.ok(!options.includes('Witch Bolt')&&!options.includes('Banishing Smite'));
  const b=build('Wizard',5);
  assert.equal(findSpell("Melf's Acid Arrow").name,'Acid Arrow');
  const c=b.classes[0];
  if (!c.book.includes('Acid Arrow')) c.book[c.book.length-1]='Acid Arrow';
  c.spells=['Acid Arrow'];
  const s=projectBuild(b);
  const row=s.details.spellbook.find(x=>x.name==='Acid Arrow');
  row.name="Melf's Acid Arrow";
  const updated=projectBuild(draftFrom(s),s).details.spellbook.filter(x=>findSpell(x.name)?.name==='Acid Arrow');
  assert.equal(updated.length,1);
  assert.equal(updated[0].name,row.name);
  assert.equal(updated[0].meta.damage,'4d4');
});

import {styles} from '../public/creator/catalog.mjs';
import {additionalFeatRules,featRules,bonusKey,generalRules,boonRules} from '../public/creator/feats.mjs';
import {featRequirement} from '../public/creator/review.mjs';
import {purchasePrice} from '../public/creator/mechanics.mjs';
test('All 75 handbook feats plus campaign feats resolve their choices, effects and source references',()=>{
  const keys=[...originFeats,...styles,...Object.keys(generalRules),...Object.keys(boonRules)];
  assert.equal(new Set(keys.filter(k=>!revisedFeat(k))).size,75);
  assert.equal(new Set([...keys,...Object.keys(additionalFeatRules)]).size,keys.length+Object.keys(additionalFeatRules).length);
  for (const name of [...keys,...Object.keys(additionalFeatRules)]) {
    assert.ok(tipFor(name).length>20,name);
    const b=build('Fighter',15,'Deep Gnome',name==='Savage Attacker'?'Criminal':'Soldier','',(b)=>{
      addClass(b,'Cleric',5);
      if (additionalFeatRules[name]?.source||revisedFeat(name)) b.settings.featRules=false;
      b.method='manual';b.base.fill(14);
      if (name==='Ability Score Improvement') b.picks['Fighter.feat4']=[name];
      else b.picks['extra.feats']=[name];
      const other=styles.filter(s=>s!==name);
      b.picks['Fighter.style']=[other[0]];
      b.picks['Fighter.extraStyle']=[other[1]];
    });
    const data=reopen(b);
    if (name!=='Ability Score Improvement') assert.ok(data.details.features.some(f=>f.name===name),name);
    if (name==='Boon of Skill') assert.ok(skills.every(k=>data.details.skills[k].rank>0));
    if (name==='Svirfneblin Magic') assert.ok(data.details.spellbook.some(s=>s.name==='Nondetection'&&s.meta.atWill));
    if (name==='Fey Touched') assert.ok(data.details.spellbook.some(s=>s.name==='Misty Step'&&s.meta.freeRef));
    if (name==='War Caster') assert.ok(data.details.checkEffects?.some(e=>e.source==='War Caster')||JSON.stringify(data.details).includes('To maintain concentration.'));
    if (name==='Resilient') assert.equal(data.details.saves[b.picks[bonusKey(name)+'.first'][0].toLowerCase()].rank,1);
  }
  assert.ok(new Set([...originFeats,...styles,...Object.keys(featRules)]).size>=287);
});
test('Feat requirements are evaluated before a feat can grant its own increase and bonus feats can be removed',()=>{
  const b=build('Fighter',4,'Dwarf','Guard');
  b.base[5]=12;b.method='manual';b.picks['Fighter.feat4']=['Actor'];
  b.picks['Fighter.feat4.first']=['Charisma'];delete b.picks['Fighter.feat4.second'];
  assert.match(builderError(b,{}),/Actor requires CHA 13/);
  assert.match(featRequirement(b,derive(b),'War Caster'),/Spellcasting/);
  b.picks['Fighter.feat4']=['Elemental Adept'];
  assert.match(builderError(b,{}),/Spellcasting/);
  b.picks['Fighter.feat4']=['Speedy'];b.picks['Fighter.feat4.first']=['Dexterity'];
  b.base[5]=14;
  b.picks['extra.feats']=['Tough','Crafter'];
  const s=projectBuild(b);
  assert.equal(purchasePrice(225,derive(b).feats),180);
  const c=draftFrom(s);delete c.picks['extra.feats'];
  const t=projectBuild(c,s);
  assert.equal(s.maxHp-t.maxHp,8);
  assert.ok(!t.details.features.some(f=>f.name==='Tough'));
});

import {classes} from '../public/creator/catalog.mjs';
import {subclassesFor,pathFor,featuresOf,magicLimits,pactFor,step} from '../public/creator/choices.mjs';
import {patronSecrets} from '../public/creator/specialists.mjs';
import {slotPools} from '../public/rest-rules.mjs';
import {detailError} from '../public/sheet-details.mjs';
test('Every path is selectable with homebrew off, survives Manage and grants spells at the advertised levels',()=>{
  let paths=0;
  for (const name of classes) for (const path of subclassesFor(name)) {
    paths++;
    assert.ok(tipFor(path).length>20,path);
    for (const level of [3,5,9,13,17,20]) {
      const b=build(name,level,'Dwarf','Guard',path,b=>{b.settings.homebrew=false;});
      const c=b.classes[0],s=reopen(b);
      assert.equal(detailError(s.details),'',path);
      for (const f of featuresOf(c)) assert.ok(f.level<=level,path+' '+f.name);
      for (const f of s.details.features) {
        if (/Free cast|Ability Score Improvement/.test(f.name)) continue;
        const explanation=f.meta?.description||tipFor(f.name,f.meta?.source);
        assert.ok(explanation?.length>=18,path+' / '+f.name+' needs a play reminder');
      }
      for (const [at,names] of Object.entries(pathFor(c)?.spells||{})) for (const n of names) {
        assert.ok(spellIndex.has(n),path+' · '+n);
        if (+at<=level) assert.ok(s.details.spellbook.some(x=>x.meta.granted&&x.name===n),path+' · '+level+' · '+n);
      }
    }
  }
  assert.ok(paths>=159);
});
test('Third casters learn Wizard spells on their own progression, and Open Sea spells are additional',()=>{
  for (const [name,path] of [['Rogue','Arcane Trickster'],['Fighter','Eldritch Knight']]) {
    const b=build(name,7,'Elf','Sage',path),s=reopen(b);
    assert.deepEqual(slotPools(s).map(p=>p.max),[4,2]);
    assert.equal(s.details.spellAbility,'intelligence');
    assert.equal(magicLimits(b,b.classes[0]).prepared,5);
    assert.ok(availableSpells(b,b.classes[0]).every(s=>s.classes.includes('Wizard')&&s.level<=2));
    if (name==='Rogue') assert.ok(s.details.spellbook.some(x=>x.name==='Mage Hand'&&x.meta.granted));
  }
  const sea=build('Paladin',13,'Human','Sailor','Oath of the Open Sea');
  const list=reopen(sea).details.spellbook;
  assert.ok(list.some(x=>x.name==='Freedom of the Waves'&&x.meta.granted));
  assert.ok(!list.some(x=>x.name==='Freedom of the Winds'&&x.meta.granted));
  sea.classes[0].level=17;suggest(sea);
  assert.ok(reopen(sea).details.spellbook.some(x=>x.name==='Freedom of the Winds'&&x.meta.granted));
  assert.equal(sea.classes[0].spells.length,step(sea.classes[0],'prepared'));
});
test('Blood Hunter rites, curses, conditional checks and Lycan form track levels and revert without drift',()=>{
  const b=build('Blood Hunter',12,'Dwarf','Soldier','Order of the Lycan');
  assert.equal(b.picks['Blood Hunter.curses'].length,3);
  assert.equal(b.picks['Blood Hunter.rites'].length,2);
  assert.ok(!descriptors(b).find(d=>d.key==='Blood Hunter.rites').options.includes('Rite of the Dead'));
  const base=reopen(b);
  b.picks['Blood Hunter.form']=['Hybrid'];
  const hybrid=reopen(b);
  assert.equal(hybrid.ac,base.ac+1);
  assert.equal(hybrid.details.attacksPerAction,2);
  const fist=hybrid.attacks.find(a=>a.name==='Unarmed Strike');
  assert.match(fist.damage,/^1d8/);
  assert.equal(fist.hit,hybrid.proficiency+Math.floor((Math.max(...hybrid.scores.slice(0,2))-10)/2)+2);
  assert.ok(hybrid.details.rollSources.some(x=>x.source==='Feral Might'&&x.name==='strength'));
  assert.ok(hybrid.details.features.some(x=>x.name==='Blood Maledict'&&x.max===2&&x.meta.recovery==='short'));
  const prior=draftFrom(hybrid);prior.picks['Blood Hunter.form']=['Natural'];
  const final=projectBuild(prior,hybrid);
  assert.deepEqual(final.attacks,base.attacks);
  assert.deepEqual(final.details.saves,base.details.saves);
  assert.equal(final.details.defenses,base.details.defenses);
  assert.ok(!final.details.rollSources.some(x=>x.source==='Feral Might'));
  const ghost=build('Blood Hunter',19,'Dwarf','Guard','Order of the Ghostslayer');
  assert.equal(reopen(ghost).details.features.find(x=>x.name==='Blood Maledict').max,5);
  assert.ok(descriptors(ghost).find(d=>d.key==='Blood Hunter.rites').options.includes('Rite of the Dead'));
});
test('All Profane Soul patrons grant their two spells and Warlocks share one short-rest pool and cantrip limit',()=>{
  const path='Order of the Profane Soul';
  for (const [patron,pair] of Object.entries(patronSecrets)) {
    const b=build('Blood Hunter',15,'Dwarf','Guard',path,b=>{
      b.picks['Blood Hunter.ability']=['Wisdom'];b.picks['Blood Hunter.patron']=[patron];
    });
    const s=reopen(b);
    assert.equal(s.details.spellAbility,'wisdom');
    for (const name of pair) assert.ok(s.details.spellbook.some(x=>x.name===name&&x.meta.granted),patron+' '+name);
    assert.deepEqual(slotPools(s),[{level:3,max:2,used:0,pact:true}]);
  }
  for (const level of [3,5,7,9,12,16,19]) {
    const b=build('Blood Hunter',level,'Dwarf','Guard',path,b=>{
      b.settings.multiclass=false;addClass(b,'Warlock',20-level);
    });
    const s=reopen(b);
    const effective=20-level+Math.floor(level/3),c={name:'Warlock',level:effective};
    assert.deepEqual(slotPools(s),[{level:step(c,'pactLevel'),max:step(c,'pactCount'),used:0,pact:true}]);
    assert.equal(b.classes.flatMap(c=>c.cantrips).length,pactFor(b).cantrips);
  }
});
test('Artificer models, specialist powers, prepared spells and duplicate tools are playable after reopening',()=>{
  const make=(path,setup)=>build('Artificer',15,'Dwarf','Sage',path,setup);
  for (const [model,action] of [['Guardian','Thunder Pulse'],['Dreadnaught','Force Demolisher'],['Infiltrator','Lightning Launcher']]) {
    const b=make('Armorer',b=>{b.picks['Artificer.armor']=[model];}),s=reopen(b);
    assert.ok(s.attacks.some(a=>a.name===action&&a.hit===s.details.spellAttack),action);
    assert.equal(b.picks['Artificer.plans'].length,7);
    assert.equal(b.picks['Artificer.armorPlan'].length,1);
    assert.ok(s.details.features.some(x=>x.name==='Flash of Genius'&&x.meta.shortRecover===1));
    assert.equal(s.details.attacksPerAction,2);
    assert.ok(s.details.spellbook.some(x=>x.name==='Mending'&&x.meta.granted));
  }
  const cart=make('Cartographer');
  assert.ok(cart.picks['Artificer.replacements'].length);
  assert.ok(!cart.picks['Artificer.replacements'].includes(cart.picks['Artificer.tool'][0]));
  assert.ok(reopen(cart).details.spellbook.some(s=>s.name==='Faerie Fire'&&s.meta.freeRef));
  const alch=reopen(make('Alchemist'));
  assert.ok(alch.details.spellbook.some(s=>s.name==='Lesser Restoration'&&s.meta.freeRef));
  assert.ok(alch.details.features.some(f=>f.name==='Experimental Elixir'&&f.max===5));
  assert.ok(reopen(make('Artillerist')).attacks.some(a=>a.name==='Force Ballista'&&a.damage==='3d8'));
  assert.ok(reopen(make('Battle Smith')).attacks.some(a=>a.name==='Force-Empowered Rend'));
});

import {newItem} from '../public/creator/mechanics.mjs';
import {spells,canonicalSpell} from '../public/creator/spells.mjs';
import {castEffect} from '../public/creator/scaling.mjs';
import {parseDice} from '../public/dice-model.mjs';
import {spellGuide} from '../public/creator/spell-guide.mjs';

test('Expanded lists, always-prepared spells and school-specific magic follow the character’s actual path',()=>{
  const options=b=>availableSpells(b,b.classes[0]).map(s=>s.name);
  const wizard=path=>build('Wizard',17,'Gnome','Sage',path);
  for (const [path,time,gravity] of [['Evoker',false,false],['Chronurgy Magic',true,false],['Graviturgy Magic',false,true]]) {
    const b=wizard(path),names=options(b);
    assert.equal(names.includes('Time Ravage'),time);
    assert.equal(names.includes('Ravenous Void'),gravity);
    assert.equal(names.includes('Fortune’s Favor'),time||gravity);
    assert.equal(names.includes('Encode Thoughts'),false);
  }
  assert.ok(options(build('Wizard',1,'Dwarf','Dimir Operative')).includes('Encode Thoughts'));
  assert.ok(!options(build('Warlock',3,'Dwarf','Soldier','The Fathomless')).includes('Shield'));
  const hex=build('Warlock',3,'Dwarf','Soldier','The Hexblade',b=>b.picks['Warlock.hex']=['Longsword']);
  assert.ok(options(hex).includes('Shield'));
  assert.ok(!options(hex).includes('Blink'));
  assert.ok(!derive(hex).grants.some(s=>s.name==='Shield'));
  hex.items.push(newItem('Longsword',1,true));
  const weapon=reopen(hex).details.inventory.find(w=>w.name==='Longsword');
  assert.equal(weapon.meta.stat,6);
  assert.equal(weapon.meta.hit,derive(hex).mods[5]+derive(hex).pb);
  const divine=build('Sorcerer',3,'Dwarf','Soldier','Divine Soul',b=>b.picks['Sorcerer.affinity']=['Law']);
  assert.ok(options(divine).includes('Cure Wounds'));
  assert.ok(!options(divine).includes('Revivify'));
  assert.ok(reopen(divine).details.spellbook.some(s=>s.name==='Bless'&&s.meta?.granted&&s.meta.ability===6));
  const arcana=build('Cleric',17,'Dwarf','Soldier','Arcana Domain');
  const grants=derive(arcana).grants.filter(g=>g.source==='Arcane Mastery');
  assert.deepEqual(grants.map(g=>spellIndex.get(g.name).level),[6,7,8,9]);
  assert.ok(grants.every(g=>g.stat===4));
  const genie=build('Warlock',17,'Dwarf','Soldier','The Genie');
  assert.ok(descriptors(genie).some(d=>d.key==='Warlock.arcanum9'&&d.options.includes('Wish')));
});

test('Bladesong and Scout provide their derived defenses, movement, skills and attack count',()=>{
  const b=build('Wizard',6,'Human','Sage','Bladesinging');
  b.items=[];
  const base=derive(b);
  b.picks['Wizard.song']=['Active'];
  const song=derive(b);
  assert.equal(song.ac,base.ac+Math.max(1,base.mods[3]));
  assert.equal(song.speed,base.speed+10);
  assert.equal(reopen(b).details.attacksPerAction,2);
  b.items.push(newItem('Shield',1,true));
  assert.equal(derive(b).ac,base.ac+2);
  assert.equal(derive(b).speed,base.speed);
  const scout=build('Rogue',9,'Dwarf','Soldier','Scout');
  const hero=reopen(scout);
  for(const name of ['nature','survival']) assert.equal(hero.details.skills[name].rank,2);
  assert.equal(derive(scout).speed,40);
});

test('Every spell can be learned by an eligible character, saved, reopened and evaluated at legal slot levels',()=>{
  const casters=[...['Sorcerer','Cleric','Druid','Bard','Warlock','Ranger','Paladin','Artificer','Wizard'].map(n=>[n]),
    ['Wizard','Graviturgy Magic'],['Wizard','Chronurgy Magic'],['Wizard','','Dimir Operative']];
  const usable=new Map();
  for(const [name,path,bg] of casters) {
    const b=build(name,20,'Dwarf',bg||'Soldier',path);
    for(const s of availableSpells(b,b.classes[0])) {
      if(!usable.has(s.name)) usable.set(s.name,b);
    }
  }
  for(const spell of spells) {
    assert.ok(usable.has(spell.name),spell.name);
    const b=structuredClone(usable.get(spell.name)),c=b.classes[0],key=spell.level?'spells':'cantrips';
    if (!c[key].includes(spell.name)) c[key]=[spell.name];
    if (spell.level&&c.name==='Wizard'&&!c.book.includes(spell.name)) c.book.push(spell.name);
    assert.equal(builderError(b,{}),'',spell.name);
    const sheet=projectBuild(b);
    assert.equal(detailError(sheet.details),'',spell.name);
    const row=sheet.details.spellbook.find(s=>canonicalSpell(s.name)===spell.name);
    assert.ok(row?.prepared&&spellGuide.get(spell.name),spell.name);
    for(let i=spell.level;i<=(spell.level?9:0);i++) {
      const fx=castEffect(row,i);
      if(fx.formula) assert.doesNotThrow(()=>parseDice(fx.formula),spell.name+' / '+i);
    }
    const again=projectBuild(draftFrom(sheet),sheet);
    assert.deepEqual(again.details.spellbook,sheet.details.spellbook,spell.name);
  }
});

import {applySheetAction} from '../public/hero-actions.mjs';
test('Resources which build up in play retain their balance on a level change and reset to the correct number at rest',()=>{
  for(const [cls,path,key,start] of [['Sorcerer','Runechild','Essence Runes',0],['Wizard','War Magic','Power Surge',1]]) {
    const b=build(cls,7,'Dwarf','Soldier',path),initial=reopen(b);
    const available=s=>{const f=s.details.features.find(f=>f.name===key);return f.max-f.uses;};
    const row=initial.details.features.findIndex(f=>f.name===key);
    assert.equal(available(initial),start);
    applySheetAction({},initial,{action:'feature',row,name:key,value:initial.details.features[row].max-2});
    const next=draftFrom(initial);
    next.classes[0].level++;
    const advanced=projectBuild(next,initial);
    Object.assign(advanced,{type:'character',resources:{hp:10}});
    assert.equal(available(advanced),2);
    applySheetAction({},advanced,{action:'shortRest',amount:0});
    assert.equal(available(advanced),2);
    applySheetAction({},advanced,{action:'longRest'});
    assert.equal(available(advanced),start);
    const f=advanced.details.features.find(f=>f.name===key);
    f.uses=f.max;
    applySheetAction({},advanced,{action:'shortRest',amount:0});
    assert.equal(available(advanced),start);
  }
  const blighted=reopen(build('Druid',14,'Dwarf','Hermit','Circle of the Blighted'));
  assert.ok(blighted.details.features.some(f=>f.name==='Defile Ground'&&f.meta?.damage==='1d8'));
  assert.match(blighted.details.defenses,/Necrotic/i);
  const scribe=reopen(build('Wizard',14,'Dwarf','Hermit','Order of Scribes'));
  assert.ok(scribe.details.rollSources.some(s=>s.name==='arcana'&&s.mode==='advantage'&&s.source==='One with the Word'));
  assert.equal(scribe.details.features.find(f=>f.name==='Cast through Manifest Mind').max,scribe.proficiency);
});

test('Setting feats honor their prerequisites, grant their selections and survive the private saved build',()=>{
  const ready=(cls,bg,feat,setup=()=>{})=>build(cls,9,'Dwarf',bg,'',(b,c)=>{
    b.picks['extra.feats']=[feat];setup(b,c);
  });
  const locked=ready('Fighter','Soldier','Fury of the Frost Giant');
  assert.match(builderError(locked,{}),/Strike of the Giants/);
  const giant=ready('Rogue','Giant Foundling','Fury of the Frost Giant',b=>{
    b.picks['background.strike']=['Frost Strike'];b.picks['background.stat']=['Constitution'];
  });
  const frost=reopen(giant);
  const strike=frost.details.features.find(f=>f.name==='Strike of the Giants');
  assert.equal(strike.meta.damage,'1d6');
  assert.equal(strike.meta.damageType,'Cold');
  assert.equal(strike.max,frost.proficiency);
  assert.match(frost.details.defenses,/Cold resistance/i);
  giant.picks['background.strike']=['Fire Strike'];
  assert.match(builderError(giant,{}),/Frost Strike/);
  const lunar=ready('Cleric','Mage of High Sorcery','Adept of the White Robes',b=>{
    b.picks['background.moon']=['Solinari'];b.picks['background.stat']=['Wisdom'];
    b.picks['background.spells']=['Shield','Comprehend Languages'];
    b.picks[bonusKey('Adept of the White Robes')+'.spell']=['See Invisibility'];
  });
  const spellbook=reopen(lunar).details.spellbook;
  for (const n of ['Shield','Comprehend Languages','See Invisibility'])
    assert.ok(spellbook.some(s=>s.name===n&&s.meta?.ability===5&&s.meta.freeRef),n);
  const planar=ready('Wizard','Gate Warden','Righteous Heritor',b=>b.picks['background.plane']=['Good Outer Plane']);
  assert.match(reopen(planar).details.defenses,/Radiant resistance/);
  assert.ok(derive(planar).grants.some(g=>g.name==='Sacred Flame'));
  const school=build('Bard',5,'Dwarf','Quandrix Student');
  assert.ok(availableSpells(school,school.classes[0]).some(s=>s.name==='Vortex Warp'));
  assert.ok(school.picks['background.cantrips'].every(n=>['Druidcraft','Guidance','Mage Hand'].includes(n)));
  const firearm=build('Wizard',5,'Dwarf','Whitestone Rifle Corps');
  assert.ok(derive(firearm).trained.weapon.has('Firearms'));
  assert.ok(firearm.items.some(i=>i.name==='Musket'));
  const adept=ready('Wizard','Soldier','Eldritch Adept');
  assert.ok(reopen(adept).details.spellbook.some(s=>s.name==='Mage Armor'&&s.meta.atWill));
  const elf=build('Wizard',5,'Elf','Sage','',b=>{b.picks['elf.lineage']=['Drow'];b.picks['extra.feats']=['Drow High Magic'];});
  assert.ok(derive(elf).grants.some(g=>g.name==='Detect Magic'&&g.atWill));
  assert.match(builderError(ready('Wizard','Sage','Drow High Magic'),{}),/requires Drow/);
});

test('Draconic breath, realm, skill and magic choices affect the saved sheet at the correct level',()=>{
  const make=(who,picks={},level=5)=>reopen(build('Rogue',level,who,'Soldier','',b=>Object.assign(b.picks,picks)));
  const gem=make('Gem Dragonborn',{'dragon.type':['Topaz']},11);
  const breath=gem.details.features.find(f=>f.name==='Breath Weapon');
  assert.equal(breath.meta.damageType,'Necrotic');
  assert.equal(breath.meta.damage,'3d10');
  assert.match(gem.details.defenses,/Necrotic resistance/);
  assert.equal(breath.max,gem.proficiency);
  assert.equal(breath.meta.range,'15 ft. cone');
  assert.ok(gem.details.features.some(f=>f.name==='Gem Flight'&&f.max===1));
  assert.ok(!make('Metallic Dragonborn',{},4).details.features.some(f=>f.name==='Metallic Breath Weapon'));
  assert.ok(make('Metallic Dragonborn').details.features.some(f=>f.name==='Metallic Breath Weapon'));
  assert.equal(make('Chromatic Dragonborn').details.features.find(f=>f.name==='Breath Weapon').meta.range,'30 ft. line');
  const shadow=make('Lorwyn-Shadowmoor Elf',{'species.lineage':['Shadowmoor Elf']});
  assert.match(shadow.details.senses,/120 ft/);
  for (const n of ['Starry Wisp','Heroism','Gentle Repose']) assert.ok(shadow.details.spellbook.some(s=>s.name===n),n);
  assert.match(make('Faerie',{'species.lineage':['Shadowmoor']}).details.senses,/120 ft/);
  const cold=make('Rimekin');
  assert.equal(cold.details.spellbook.find(s=>s.name==='Flame Blade').meta.damageType,'Cold');
  const khoravar=make('Khoravar',{'species.versatility':['Tool']});
  assert.ok(khoravar.details.spellbook.some(s=>s.name==='Friends'));
  assert.match(make('Duskling',{'species.inner':['Mobility']}).speed,/Swim 40 ft.*Climb 40 ft/);
  assert.ok(make('Duskling',{'species.inner':['Vigor']}).details.rollSources.some(x=>x.name==='athletics'&&x.mode==='advantage'));
  const lupin=make('Lupin');
  assert.equal(lupin.attacks.find(a=>a.name==='Unarmed Strike').meta.damageType,'Slashing');
  assert.equal(lupin.details.features.find(f=>f.name==='Howl').meta.save,'wisdom');
});

import {revisedPaths} from '../public/creator/revised-paths.mjs';
import {revisedTips} from '../public/creator/revised-guide.mjs';
import {newShots} from '../public/creator/revised-choices.mjs';
test('Revised paths keep the matching rules, choices and calculations and never upgrade legacy names on save',()=>{
  for (const [cls,paths] of Object.entries(revisedPaths)) for (const [name,rule] of Object.entries(paths)) {
    assert.ok(subclassesFor(cls).includes(name));
    for (const feature of Object.values(rule.levels).flat()) {
      const expected=revisedTips[name]?.[feature];
      assert.ok(expected?.length>20,name+' '+feature);
      assert.equal(tipFor(feature,name),expected);
    }
  }
  const old=build('Fighter',10,'Human','Sailor','Arcane Archer');
  const modern=build('Fighter',10,'Human','Sailor','Arcane Archer (2024)');
  const a=reopen(old),m=reopen(modern);
  assert.equal(draftFrom(a).classes[0].subclass,'Arcane Archer');
  assert.equal(draftFrom(m).classes[0].subclass,'Arcane Archer (2024)');
  assert.equal(a.details.features.find(f=>f.name==='Arcane Shot').max,2);
  assert.ok(a.details.features.every(f=>!Object.hasOwn(newShots,f.name)));
  const shots=m.details.features.filter(f=>Object.hasOwn(newShots,f.name));
  assert.equal(shots.length,4);
  assert.ok(shots.every(f=>f.meta.damage.endsWith('d8')&&f.meta.description));
  const monk=build('Monk',13,'Human','Hermit','Warrior of the Mystic Arts');
  assert.equal(magicLimits(monk,monk.classes[0]).stat,4);
  assert.equal(magicLimits(monk,monk.classes[0]).max,3);
  assert.ok(availableSpells(monk,monk.classes[0]).every(s=>s.classes.includes('Sorcerer')));
  assert.equal(reopen(monk).details.spellAbility,'wisdom');
  const knowledge=build('Cleric',6,'Human','Guide','Knowledge Domain (2024)');
  const d=reopen(knowledge).details;
  assert.equal(d.saves.intelligence.rank,1);
  assert.ok(knowledge.picks['Cleric.learning'].every(s=>d.skills[s].rank===2));
  assert.match(String(d.senses),/Telepathy 60/);
  const blade=build('Wizard',6,'Elf','Sage','Bladesinger');
  blade.items=[newItem('Longsword',1,true)];
  const regular=derive(blade);
  blade.picks['Wizard.song']=['Active'];
  const singer=reopen(blade);
  assert.equal(singer.ac,regular.ac+Math.max(1,regular.mods[3]));
  assert.equal(singer.details.attacksPerAction,2);
  assert.equal(singer.details.inventory.find(i=>i.name==='Longsword').meta.stat,4);
  blade.items.push(newItem('Leather Armor',1,true));
  assert.ok(!derive(blade).song);
  const self=build('Wizard',10,'Elf','Sage','Transmuter');
  self.picks['Wizard.benefits']=['Speed','Tremorsense'];
  const mine=reopen(self);
  self.picks['Wizard.bearer']=['Another creature'];
  const theirs=reopen(self);
  assert.equal(parseInt(mine.speed,10),parseInt(theirs.speed,10)+10);
  assert.match(String(mine.details.senses),/Tremorsense 30/);
  assert.doesNotMatch(String(theirs.details.senses),/Tremorsense/);
});
test('Companions, per-domain grants and spell overrides follow the active selections',()=>{
  const wl=build('Warlock',9,'Human','Guard','Vestige Patron');
  for (const [form,damage,ability] of [['Fiend','Fire','Fiendish Swap'],['Celestial','Radiant','Healing Touch'],['Undead','Necrotic','Cursed Invocation']]) {
    wl.picks['Warlock.form']=[form];
    const d=reopen(wl).details;
    assert.equal(d.features.find(f=>f.name==='Vestige · Strike').meta.damageType,damage);
    assert.equal(d.features.find(f=>f.name===ability).meta.recovery,'short');
    assert.match(String(d.defenses),new RegExp(damage));
  }
  for(const domain of ['Life Domain','Light Domain','Trickery Domain','War Domain']) {
    wl.picks['Warlock.domain']=[domain];
    const s=reopen(wl);
    const picks=derive(wl).grants.filter(g=>g.source==='Vestige Patron');
    assert.equal(picks.length,10,domain);
    assert.ok(picks.every(g=>s.details.spellbook.some(x=>x.meta.granted&&x.name===g.name)));
  }
  const art=build('Artificer',9,'Dwarf','Guard','Reanimator');
  for(const [a,b,die] of [['Bloated','Moist','d4'],['Ferocity','Arcane Conduit','d6'],['Gaunt','Ferocity','d6']]) {
    art.picks['Artificer.modification']=[a,b];
    const features=reopen(art).details.features;
    assert.equal(features.find(f=>f.name==='Death Burst').meta.damage,'4d4');
    assert.ok(features.find(f=>f.name==='Dreadful Swipe').meta.damage.startsWith('1'+die));
    assert.equal(features.some(f=>f.name==='Acid Splashback'),b==='Moist');
  }
  const bard=reopen(build('Bard',6,'Dwarf','Guard','College of Spirits (2024)'));
  assert.equal(bard.details.spellbook.find(s=>s.name==='Guidance').meta.range,'60 feet');
  assert.ok(bard.details.spellbook.find(s=>s.name==='Spirit Guardians').meta.freeRef);
  const grave=reopen(build('Cleric',5,'Dwarf','Guard','Grave Domain (2024)'));
  assert.equal(grave.details.spellbook.find(s=>s.name==='Spare the Dying').meta.activation,'bonus');
});

import {gearIndex} from '../public/creator/gear.mjs';
test('Every setting background grants an existing feat and real tools, supplies and coins',()=>{
  for (const [name,bg] of Object.entries(revisedBackgrounds)) {
    const b=build('Rogue',1,'Dwarf',name);
    const r=derive(b),e=reopen(b);
    const options=bg.featChoices||[bg.feat];
    for (const feat of options) assert.ok(originFeats.includes(feat)||revisedFeat(feat),feat);
    assert.ok(options.some(feat=>r.feats.includes(feat)),name);
    assert.ok(r.trained.training.includes((b.picks['background.tool']||[])[0]||bg.tool),name);
    const items=e.details.inventory;
    assert.ok(items.length>0&&items.every(i=>i.meta?.base||gearIndex.has(i.name)),name);
  }
  const b=build('Bard',5,'Dwarf','Spellfire Initiate','',b=>{b.picks['background.focus']=['Wand'];});
  assert.ok(b.items.some(i=>i.name==='Wand'));
  assert.ok(reopen(b).details.spellbook.some(s=>s.name==='Sacred Flame'));
  const bg=build('Wizard',3,'Elf','Soldier - Baldur’s Gate');
  assert.ok(reopen(bg).details.features.some(f=>f.name==='City Guard'));
  bg.picks['background.local']=['Loyalty Test'];
  const c=reopen(bg);
  assert.ok(c.details.features.some(f=>f.name==='Loyalty Test'));
  assert.ok(c.details.features.every(f=>f.name!=='City Guard'));
});
test('Mark spells add class options without bypassing level requirements, extra grants and exclusive choices',()=>{
  const marked=l=>build('Wizard',l,'Dwarf','House Jorasco Heir');
  const low=marked(1),mid=marked(3);
  assert.ok(availableSpells(low,low.classes[0]).some(s=>s.name==='Healing Word'));
  assert.ok(!availableSpells(low,low.classes[0]).some(s=>s.name==='Prayer of Healing'));
  assert.ok(availableSpells(mid,mid.classes[0]).some(s=>s.name==='Prayer of Healing'));
  const one=reopen(low),three=reopen(mid);
  assert.ok(one.details.spellbook.some(s=>s.name==='Cure Wounds'&&s.meta.freeRef));
  assert.ok(!one.details.spellbook.some(s=>s.name==='Lesser Restoration'));
  assert.ok(three.details.spellbook.some(s=>s.name==='Lesser Restoration'&&s.meta.freeRef));
  const b=marked(9);
  assert.match(featRequirement(b,derive(b),'Mark of Making'),/other Dragonmark/);
  assert.match(featRequirement(b,derive(b),'Greater Mark of Warding'),/Mark of Warding/);
  assert.equal(featRequirement(b,derive(b),'Greater Mark of Healing'),'');
  b.picks['extra.feats']=['Greater Mark of Healing','Potent Dragonmark'];
  suggest(b);
  const c=reopen(b);
  assert.ok(c.details.features.some(f=>f.name==='Cure Wounds · Free cast'&&f.max===c.proficiency));
  assert.ok(c.details.features.some(f=>f.name==='Mark of Healing'&&f.meta.damage==='1d6'));
  assert.ok(c.details.features.some(f=>f.name==='Potent Dragonmark'&&f.meta.recovery==='short'&&/level 5/.test(f.notes)));
  for (const spell of revisedFeats['Mark of Healing'].expanded) assert.ok(c.details.spellbook.some(x=>x.meta.granted&&x.name===spell),spell);
  assert.deepEqual(b.picks[bonusKey('Potent Dragonmark')+'.first'],b.picks['background.stat']);
});
test('Real prerequisites, level-dependent grants and casting stats follow the source of a feat',()=>{
  const ranger=build('Ranger',5,'Dwarf','Familiar Trainer');
  assert.equal(featRequirement(ranger,derive(ranger),'Warlike Familiar'),'');
  const fighter=build('Fighter',7,'Dwarf','Soldier','Champion',b=>{
    b.picks['Fighter.style']=['Arcane Warrior'];
    b.picks['Fighter.style.stat']=['Wisdom'];
    b.picks['Fighter.extraStyle']=['Defense'];
  });
  const spells=reopen(fighter).details.spellbook;
  assert.equal(spells.filter(s=>s.meta.source==='Arcane Warrior'&&s.meta.ability===5).length,2);
  assert.match(featRequirement(fighter,derive(fighter),'Warlike Familiar'),/Familiar Friend/);
  assert.match(featRequirement(fighter,derive(fighter),'Abjuration Adept'),/Spellcasting/);
  const w=build('Wizard',5,'Dwarf','Sage','',b=>{b.picks['extra.feats']=['Abjuration Adept','Magic Connoisseur'];});
  const ready=reopen(w).details.spellbook;
  assert.ok(ready.some(s=>s.name==='Protection from Energy'&&s.meta.granted));
  assert.ok(!ready.some(s=>s.name==='Banishment'));
  for (const k of ['spell1','spell2']) {
    const n=w.picks[bonusKey('Magic Connoisseur')+'.'+k][0];
    assert.ok(spellIndex.get(n).classes.includes('Wizard'));
    assert.ok(ready.some(s=>s.name===n&&s.meta.freeRef));
  }
  const caster=build('Wizard',5,'Dwarf','Pact Seeker','',b=>{b.picks['background.feat']=['Upper Planes Pact'];});
  assert.equal(featRequirement(caster,derive(caster),'Elysium Diplomat'),'');
  assert.match(featRequirement(caster,derive(caster),'Shadow Pact'),/other Planar Pact/);
  assert.match(String(reopen(caster).details.defenses),/Radiant resistance/);
});
test('Revenant Blade gives the equipped scimitar its AC and Dexterity option and adds a bonus strike',()=>{
  const b=build('Fighter',5,'Elf','Guide','Champion',b=>{
    b.method='manual';b.base=[11,17,13,12,12,10];b.picks['extra.feats']=['Revenant Blade'];
  });
  b.items=[newItem('Double-Bladed Scimitar',1,true)];
  const sheet=reopen(b);
  assert.equal(sheet.details.inventory[0].meta.stat,2);
  assert.match(sheet.details.inventory[0].meta.damage,/^2d4\+/);
  const strike=sheet.details.features.find(f=>f.name==='Scimitar · Return strike');
  assert.ok(strike?.meta.activation==='bonus'&&strike.meta.damage.startsWith('1d4+'));
  b.items[0].equipped=false;
  const away=reopen(b);
  assert.equal(away.ac,sheet.ac-1);
  assert.ok(!away.details.features.some(f=>f.name==='Scimitar · Return strike'));
});

import {invocations,metamagic,giants} from '../public/creator/catalog.mjs';
import {infoView} from '../public/hero-info.mjs';
import {descriptor} from '../public/creator/controls.mjs';
import {optionGroup,optionCost} from '../public/creator/option-guide.mjs';

test('Selectable combat and magic options explain their costs in the builder and in the active feature',()=>{
  const featurePanel=(sheet,name)=>{
    const row=sheet.details.features.findIndex(f=>f.name===name);
    assert.ok(row!==-1,name);
    return infoView({sheet},{kind:'inspect',list:'features',row}).body;
  };
  for (const name of [...Object.keys(invocations),...metamagic,...giants])
    assert.ok(tipFor(name).length>20,name);
  assert.match(tipFor("Fire's Burn (Fire Giant)"),/1d10 fire/);
  const cases=[
    ['Fighter','Battle Master','Fighter.maneuvers','Combat Superiority',20],
    ['Fighter','Gunslinger','Fighter.shots','Adept Marksman',8],
    ['Sorcerer','Draconic Sorcery','Sorcerer.metamagic','Metamagic',10],
    ['Warlock','Fiend Patron','Warlock.invocations','Eldritch Invocations',28],
  ];
  for (const [cls,sub,key,name,n] of cases) {
    const b=build(cls,20,'Dwarf','Soldier',sub);
    const group=optionGroup(name),def=descriptors(b).find(d=>d.key===key);
    assert.equal(Object.keys(group).length,n);
    assert.match(descriptor(b,def),/Compare options/);
    const body=featurePanel(reopen(b),name);
    for(const choice of def.options) {
      assert.ok(group[choice],choice);
      if(name!=='Eldritch Invocations') assert.ok(optionCost(choice),choice);
    }
    for (const picked of b.picks[key]) assert.ok(body.includes('option-'+picked),picked);
    if (cls==='Sorcerer') assert.match(body,/Spend 2 Sorcery Points/);
  }
  const b=build('Druid',10,'Dwarf','Soldier','Circle of the Stars'),druid=reopen(b);
  assert.match(featurePanel(druid,'Starry Form · Dragon'),/hover/);
  assert.match(featurePanel(druid,'Starry Form · Archer'),/2d8/);
  assert.match(featurePanel(druid,'Starry Form · Chalice'),/spell slot/);
});

test('Warlock invocations grant the selected movement, perception, pact weapon rolls and one shared protection',()=>{
  const b=build('Warlock',20,'Human','Soldier','Fiend Patron',b=>{
    b.picks['Warlock.invocations']=['Pact of the Blade','Pact of the Tome','Gift of the Depths','Witch Sight',
      'Eldritch Smite','Gift of the Protectors','Lifedrinker','Devil’s Sight','Thirsting Blade','Devouring Blade'];
  });
  const a=reopen(b),f=name=>a.details.features.find(f=>f.name===name);
  assert.equal(f('Eldritch Smite').meta.damage,'6d8');
  assert.equal(f('Gift of the Protectors').max,1);
  assert.equal(f('Gift of the Protectors').meta.recovery,'long');
  assert.equal(f('Lifedrinker').meta.damage,'1d6');
  assert.equal(a.details.attacksPerAction,3);
  assert.match(a.speed,/Swim 30 ft/);
  assert.match(a.details.senses,/Truesight 30 ft/);
  assert.ok(a.details.spellbook.some(s=>s.name==='Water Breathing'&&s.meta.freeRef));
});
