import test from 'node:test';
import assert from 'node:assert/strict';
import {blankDraft,setRules,draftFrom,addClass,suggest,selectSpecies,selectBackground} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError,inspectDraft} from '../public/creator/review.mjs';
import {detailError} from '../public/sheet-details.mjs';
import {descriptors} from '../public/creator/choices.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {species,backgrounds,giants,draconic,standardLanguages} from '../public/creator/catalog.mjs';
import {originSource,visibleChoices} from '../public/creator/source-list.mjs';
import {included} from '../public/creator/source-groups.mjs';
import {speciesView,backgroundView} from '../public/creator/steps.mjs';
import {recoverSheet} from '../public/rest-rules.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';

const starter=(kind,rows)=>Object.keys(rows).filter(n=>included('starter',originSource(kind,n)));
const races=starter('species',species),origins=starter('background',backgrounds);
const custom={name:'Lightkeeper',summary:'I keep the lamps burning.',feature:'Safe Anchorage',
  benefit:'Local crews provide a berth.',equipment:'Sextant'};
function make(race,bg='Folk Hero',year=2014,level=5,picks={},name='Fighter'){
  const b=blankDraft();
  b.name='Marin';setRules(b,String(year));b.settings.sources='starter';b.settings.homebrew=false;
  addClass(b,name,level);selectSpecies(b,race);selectBackground(b,bg);
  if(bg==='Custom Background')b.customBackground={...custom};
  Object.assign(b.picks,picks);suggest(b);
  return b;
}
const definition=(b,key)=>descriptors(b).find(d=>d.key===key);
const feature=(s,name)=>s.details.features.find(f=>f.name===name);
const spell=(s,name)=>s.details.spellbook?.find(g=>g.name===name);
const usage=(s,name)=>s.details.features.find(f=>f.meta?.ref===spell(s,name)?.meta.freeRef);
function check(b){
  const where=[b.settings.rules,b.species,b.background,b.classes[0].level].join(' · ');
  assert.equal(builderError(b),'',where);
  const s=projectBuild(b);
  assert.equal(detailError(s.details),'',where);
  const back=draftFrom(s);
  assert.equal(builderError(back,s),'',where);
  assert.equal(back.species,b.species,where);
  assert.equal(back.background,b.background,where);
  assert.deepEqual(back.picks,b.picks,where);
  const again=projectBuild(back,s);
  for(const key of ['features','spellbook','skills','languages','defenses','senses','coins'])
    assert.deepEqual(again.details[key],s.details[key],where+' · '+key);
  assert.deepEqual(again.scores,s.scores,where);
  return s;
}
function rests(s,f,max,recovery){
  assert.ok(f);assert.equal(f.max,max,f.name);assert.equal(f.meta.recovery,recovery,f.name);
  f.uses=max;
  recoverSheet(s,false);assert.equal(f.uses,recovery==='short'?0:max,f.name);
  recoverSheet(s,true);assert.equal(f.uses,recovery==='manual'?max:0,f.name);
}

const earlier={
  'Dragonborn (2014)':'200001','Hill Dwarf':'002010','Mountain Dwarf':'202000',
  'High Elf':'020100','Wood Elf':'020010','Eladrin Elf':'020100','Rock Gnome':'001200',
  'Half-Orc':'201000','Lightfoot Halfling':'020001','Stout Halfling':'021000','Human (2014)':'111111',
  'Tiefling (2014)':'000102','Variant Aasimar':'000012','Aarakocra (2014)':'020010',
  'Deep Gnome (2014)':'010200','Air Genasi (2014)':'012000','Earth Genasi (2014)':'102000',
  'Fire Genasi (2014)':'002100','Water Genasi (2014)':'002010','Goliath (2014)':'201000'
};
test('Starter origins expose nine revised, fifteen earlier and seven Elemental Evil species plus eleven backgrounds and Custom',()=>{
  assert.deepEqual(new Set(races),new Set(['Dragonborn','Dwarf','Elf','Gnome','Goliath','Halfling','Human','Orc','Tiefling',
    'Half-Elf','Variant Human',...Object.keys(earlier)]));
  assert.deepEqual(new Set(origins),new Set(['Acolyte','Criminal','Sage','Soldier','Acolyte (2014)','Criminal / Spy','Folk Hero',
    'Haunted One','Noble (2014)','Sage (2014)','Soldier (2014)','Custom Background']));
  for(const name of races){
    const b=make(name);
    assert.ok(speciesView({b,r:derive(b),ui:{},defs:descriptors(b)}).includes(name),name);
  }
  for(const name of origins){
    const b=make('Human (2014)',name);
    assert.ok(backgroundView({b,r:derive(b),ui:{},defs:descriptors(b)}).includes(name==='Custom Background'?custom.name:name),name);
  }
});

for(const year of [2014,2024])test('Starter '+year+' · suggest, save, reopen and reproject all 372 species and background pairs',()=>{
  for(const race of races)for(const bg of origins){
    const b=make(race,bg,year),s=check(b),r=derive(b),origin=backgrounds[bg],where=race+' · '+bg;
    assert.equal(s.details.background,origin.custom?custom.name:bg,where);
    if(year===2014&&Object.hasOwn(earlier,race))assert.equal(b.origin.join(''),earlier[race],where);
    else if(year===2014&&['Half-Elf','Variant Human'].includes(race)){
      assert.equal(b.origin.filter(v=>v===1).length,2,where);
      if(race==='Half-Elf')assert.equal(b.origin[5],2,where);
    }else{
      assert.equal(b.origin.reduce((n,x)=>n+x),3,where);
      if(year===2024)assert.ok(b.origin.every((v,i)=>!v||origin.stats.includes(i)),where);
    }
    const selected=[...b.classes[0].skills,...['background.skills','species.skill','human.skill','species.skilled','human.skilled','elf.skill'].flatMap(k=>b.picks[k]||[])];
    assert.equal(b.picks['background.skills'].length,2,where);
    assert.equal(new Set(selected).size,selected.length,where);
    for(const skill of selected)assert.ok(r.trained.skillSet.has(skill),where+' · '+skill);
    for(const lang of ['Common',...['languages','species.language','background.languages'].flatMap(k=>b.picks[k]||[])])
      assert.ok(s.details.languages.split(', ').includes(lang),where+' · '+lang);
    for(const name of species[race]){
      const f=feature(s,name==='Giant Ancestry'?b.picks['giant.power'][0]:name);
      assert.ok(f,where+' · '+name);
    }
    if(origin.feature)assert.ok(feature(s,origin.feature)?.meta.description,where);
    if(origin.custom)assert.equal(feature(s,custom.feature)?.meta.description,custom.benefit,where);
    const feat=origin.feat||b.picks['background.feat']?.[0];
    if(feat)assert.ok(r.feats.includes(feat),where+' · '+feat);
    for(const key of ['species.tool','background.tool'])for(const tool of b.picks[key]||[])
      assert.ok(s.details.proficiencies.includes(tool),where+' · '+tool);
  }
});

test('Earlier and revised dragonborn use different blast shapes, saves, progressions and rest limits',()=>{
  for(const [color,type] of Object.entries(draconic))for(const year of [2014,2024]){
    const earlier=year===2014;
    const b=make(earlier?'Dragonborn (2014)':'Dragonborn','Soldier (2014)',year,5,{'dragon.type':[color]}),s=check(b);
    const breath=feature(s,'Breath Weapon');
    assert.equal(breath.meta.damageType,type);
    assert.ok(s.details.defenses.includes(type+' resistance'));
    assert.equal(breath.meta.dc,8+derive(b).pb+derive(b).mods[2]);
    assert.equal(breath.meta.save,earlier&&['Cold','Poison'].includes(type)?'constitution':'dexterity');
    assert.equal(breath.meta.range,earlier?['Black','Blue','Brass','Bronze','Copper'].includes(color)?'30 ft. line':'15 ft. cone':'15 ft. cone / 30 ft. line');
    assert.match(breath.meta.description,earlier?/spend an action/i:/replace an attack/i);
    rests(s,breath,earlier?1:3,earlier?'short':'long');
    if(earlier)assert.ok(!feature(s,'Draconic Flight'));
    else rests(s,feature(s,'Draconic Flight'),1,'long');
  }
  for(const [year,levels,sides] of [[2014,[1,6,11,16],6],[2024,[1,5,11,17],10]]){
    for(const [i,lvl] of levels.entries()){
      const s=check(make(year===2014?'Dragonborn (2014)':'Dragonborn','Folk Hero',year,lvl));
      assert.equal(feature(s,'Breath Weapon').meta.damage,(i+(year===2014?2:1))+'d'+sides);
      if(lvl<5)assert.ok(!feature(s,'Draconic Flight'));
    }
  }
});

test('Elves keep their chosen skills, innate ability, lineage progressions and updated cantrip after a rest',()=>{
  const spells={Drow:['Dancing Lights','Faerie Fire','Darkness'],'High Elf':['Prestidigitation','Detect Magic','Misty Step'],
    'Wood Elf':['Druidcraft','Longstrider','Pass without Trace']};
  for(const [lineage,names] of Object.entries(spells))for(const level of [1,3,5]){
    const b=make('Elf','Soldier',2024,level,{'elf.lineage':[lineage],'elf.stat':['Wisdom'],'elf.skill':['survival']}),s=check(b);
    assert.equal(s.speed,lineage==='Wood Elf'?'35 ft.':'30 ft.');
    assert.equal(s.details.senses,lineage==='Drow'?'Darkvision 120 ft.':'Darkvision 60 ft.');
    assert.match(s.details.defenses,/Magical sleep immunity/);
    assert.equal(s.details.rollSources.filter(x=>x.source==='Fey Ancestry'&&x.condition).length,6);
    assert.equal(s.details.skills.survival.rank,1);
    assert.deepEqual(s.details.spellbook.map(g=>g.name),names.slice(0,(level+1)/2));
    for(const g of s.details.spellbook){
      assert.equal(g.meta.ability,5);
      if(g.level)rests(s,usage(s,g.name),1,'long');
    }
    if(lineage==='High Elf'){
      assert.ok(definition(b,'elf.cantrip').options.includes('Ray of Frost'));
      b.picks['elf.cantrip']=['Ray of Frost'];
      const next=projectBuild(b,s);
      assert.ok(!spell(next,'Prestidigitation'));
      assert.equal(spell(next,'Ray of Frost').meta.ability,5);
    }
  }
  for(const name of ['Wood Elf','High Elf','Eladrin Elf']){
    const b=make(name,'Sage (2014)',2014,1,name==='High Elf'?{'species.cantrip':['Ray of Frost']}:{}),s=check(b);
    assert.equal(s.details.skills.perception.rank,1);assert.ok(s.details.proficiencies.includes('Longbow'));
    assert.match(s.details.defenses,/Magical sleep immunity/);
    if(name==='High Elf'){
      assert.equal(spell(s,'Ray of Frost').meta.ability,4);
      assert.equal(s.details.languages.split(', ').length,5);
    }
    if(name==='Wood Elf')assert.equal(s.speed,'35 ft.');
    if(name==='Eladrin Elf'){
      assert.equal(usage(s,'Misty Step').name,'Fey Step');
      assert.ok(!feature(s,'Misty Step · Free cast'));
      rests(s,feature(s,'Fey Step'),1,'short');
    }
  }
  const b=make('High Elf');b.settings.customizeOrigin=true;
  b.picks['species.swap.skills0']=['medicine'];
  const s=check(b);
  assert.equal(s.details.skills.medicine.rank,1);assert.equal(s.details.skills.perception.rank,0);
  assert.equal(feature(s,'Keen Senses').notes,'Medicine');
});

test('Tiefling lineages and earlier infernal and celestial magic keep their own spell levels and resources',()=>{
  for(const [lineage,type,names] of [['Abyssal','Poison',['Poison Spray','Ray of Sickness','Hold Person']],
    ['Chthonic','Necrotic',['Chill Touch','False Life','Ray of Enfeeblement']],['Infernal','Fire',['Fire Bolt','Hellish Rebuke','Darkness']]]){
    const s=check(make('Tiefling','Criminal',2024,5,{'tiefling.lineage':[lineage],'tiefling.stat':['Charisma']}));
    assert.ok(s.details.defenses.includes(type+' resistance'));
    for(const name of [...names,'Thaumaturgy']){
      const g=spell(s,name);
      assert.equal(g.meta.ability,6);assert.ok(!g.meta.castAt);
      if(g.level)rests(s,usage(s,name),1,'long');
    }
  }
  for(const [race,names] of [['Tiefling (2014)',['Thaumaturgy','Hellish Rebuke','Darkness']],['Variant Aasimar',['Light','Lesser Restoration','Daylight']]])
    for(const level of [1,3,5]){
      const b=make(race,'Folk Hero',2014,level),s=check(b);
      assert.deepEqual(s.details.spellbook.map(g=>g.name),names.slice(0,(level+1)/2));
      for(const row of s.details.spellbook){
        assert.equal(row.meta.ability,6);
        if(row.level)rests(s,usage(s,row.name),1,'long');
      }
      if(spell(s,'Hellish Rebuke')){
        const cast=usage(s,'Hellish Rebuke'),g=spell(s,'Hellish Rebuke');
        assert.equal(g.level,1);assert.equal(g.meta.castAt,2);
        assert.equal(cast.meta.castAt,2);assert.equal(cast.meta.damage,'3d10');
        assert.equal(cast.meta.activation,'reaction');assert.equal(cast.meta.save,'dexterity');
        assert.equal(cast.meta.dc,g.meta.dc);
        selectSpecies(b,'Tiefling');b.picks['tiefling.lineage']=['Infernal'];suggest(b);
        assert.equal(spell(projectBuild(b,s),'Hellish Rebuke').meta.castAt,undefined);
      }else if(race==='Variant Aasimar')assert.match(s.details.defenses,/Radiant.*Necrotic|Necrotic.*Radiant/);
    }
});

test('Elemental Evil genasi use Constitution, their original spell levels, and only the applicable component exemptions',()=>{
  for(const [type,cantrip,magic] of [['Air',null,'Levitate'],['Earth',null,'Pass without Trace'],
    ['Fire','Produce Flame','Burning Hands'],['Water','Shape Water','Create or Destroy Water']])
    for(const level of [1,2,3,5]){
      const b=make(type+' Genasi (2014)','Noble (2014)',2014,level),s=check(b);
      assert.ok(s.details.languages.includes('Primordial'));
      if(cantrip)assert.equal(spell(s,cantrip).meta.ability,3);
      if(type==='Water'){assert.match(s.speed,/Swim 30 ft./);assert.match(s.details.defenses,/Acid resistance/);}
      if(type==='Fire'){assert.match(s.details.senses,/60 ft./);assert.match(s.details.defenses,/Fire resistance/);}
      if(cantrip&&level<3){assert.ok(!spell(s,magic));continue;}
      const g=spell(s,magic);
      assert.equal(g.meta.ability,3);
      rests(s,usage(s,magic),1,'long');
      if(!cantrip)assert.equal(g.meta.components,'V, S');
      if(type==='Air'){
        assert.equal(g.meta.range,'60 feet');assert.equal(g.meta.save,'constitution');
        assert.equal(g.meta.dc,8+derive(b).mods[2]+derive(b).pb);
      }
      if(type==='Water'){
        assert.equal(g.level,1);assert.equal(g.meta.castAt,2);assert.equal(usage(s,magic).meta.castAt,2);
        assert.match(g.notes,/20 gallons/);assert.match(g.meta.components,/M/);
      }
      if(type==='Fire'){assert.equal(g.level,1);assert.equal(g.meta.castAt,undefined);}
    }
});

test('The Aarakocra’s talons, flight and armor limit and the earlier Goliath’s capacity and endurance are active',()=>{
  const b=make('Aarakocra (2014)','Noble (2014)',2014,5,{},'Wizard'),s=check(b);
  assert.match(s.speed,/25 ft., Fly 50 ft./);
  assert.match(s.details.languages,/Auran, Aarakocra/);
  const talons=s.attacks.find(a=>a.name==='Unarmed Strike');
  assert.match(talons.damage,/^1d4/);assert.equal(talons.meta.damageType,'Slashing');
  const armored=make('Aarakocra (2014)');
  armored.items=armored.items.filter(item=>!item.equipped);
  armored.items.push({name:'Chain Mail',catalog:'Chain Mail',from:-1,quantity:1,equipped:true,attuned:false,notes:'',weight:55});
  assert.doesNotMatch(derive(armored).speedText,/Fly/);
  const giant=make('Goliath (2014)','Soldier (2014)'),sheet=check(giant),r=derive(giant);
  assert.equal(sheet.details.skills.athletics.rank,1);assert.equal(r.capacity,r.scores[0]*30);
  assert.match(sheet.details.defenses,/Cold resistance/);
  const stone=feature(sheet,'Stone’s Endurance');
  assert.equal(stone.meta.activation,'reaction');assert.equal(stone.meta.damage,'1d12+'+r.mods[2]);rests(sheet,stone,1,'short');
});

test('All six giant powers, Large Form, Stonecunning, Adrenaline Rush, Relentless Endurance and Resourceful recover independently',()=>{
  for(const [i,power] of giants.entries()){
    const b=make('Goliath','Sage',2024,5,{'giant.power':[power]}),s=check(b),f=feature(s,power);
    assert.equal(s.speed,'35 ft.');assert.equal(derive(b).capacity,s.scores[0]*30);
    assert.equal(s.details.features.filter(f=>giants.includes(f.name)).length,1);
    if(i===0)assert.equal(f.meta.range,'30 ft.');
    if(i===5)assert.equal(f.meta.range,'60 ft.');
    if([1,2,4,5].includes(i))assert.ok(f.meta.damage.startsWith(['','1d10','1d6','','1d12','1d8'][i]));
    if(i===3)assert.match(f.notes,/prone/);
    rests(s,f,3,'long');rests(s,feature(s,'Large Form'),1,'long');
  }
  assert.ok(!feature(check(make('Goliath','Folk Hero',2024,4)),'Large Form'));
  const dwarf=make('Dwarf','Soldier',2024,9),s=check(dwarf);
  assert.equal(derive(dwarf).health.added,9);assert.equal(s.details.senses,'Darkvision 120 ft.');
  rests(s,feature(s,'Stonecunning'),4,'long');
  for(const name of ['Orc','Half-Orc']){
    const orc=check(make(name,'Soldier',2024,9));
    if(name==='Orc')rests(orc,feature(orc,'Adrenaline Rush'),4,'short');
    rests(orc,feature(orc,'Relentless Endurance'),1,'long');
  }
  const human=check(make('Human','Criminal',2024,1));
  recoverSheet(human,false);assert.ok(!human.details.inspiration);
  recoverSheet(human,true);assert.equal(human.details.inspiration,true);
});

test('Deep gnome magic removes the at-will material cost, keeps three separate long-rest casts and limits camouflage',()=>{
  const b=make('Deep Gnome (2014)','Folk Hero',2014,4,{'Fighter.feat4':['Svirfneblin Magic']}),s=check(b);
  assert.equal(s.details.senses,'Darkvision 120 ft.');assert.match(s.details.languages,/Gnomish, Undercommon/);
  const bonus=s.details.rollSources.filter(x=>x.source==='Gnome Cunning');
  assert.equal(bonus.length,3);assert.ok(bonus.every(row=>/magic/i.test(row.condition)));
  assert.match(s.details.rollSources.find(x=>x.source==='Stone Camouflage').condition,/rocky/);
  const sense=spell(s,'Nondetection');
  assert.equal(sense.meta.atWill,true);assert.equal(sense.meta.range,'Self');assert.equal(sense.meta.components,'V, S');
  assert.equal(sense.meta.freeRef,undefined);
  for(const name of ['Blindness/Deafness','Blur','Disguise Self']){
    assert.equal(spell(s,name).meta.ability,4);rests(s,usage(s,name),1,'long');
  }
  const wizard=make('Human (2014)','Sage (2014)',2014,5,{},'Wizard');
  wizard.classes[0].book.push('Nondetection');
  const regular=spell(projectBuild(wizard),'Nondetection');
  assert.equal(regular.meta.range,'Touch');assert.match(regular.meta.components,/M/);assert.ok(!regular.meta.atWill);
});

test('Rock gnomes track three devices across rests, Forest magic and earlier dwarf traits retain their own rules',()=>{
  for(const [year,race,key,hours] of [[2014,'Rock Gnome','Tinker',24],[2024,'Gnome','Clockwork Devices',8]]){
    const b=make(race,'Folk Hero',year,5,year===2024?{'gnome.lineage':['Rock Gnome']}:{});
    const s=check(b),t=feature(s,key);
    assert.equal(t.meta.duration,hours+' hours');rests(s,t,3,'manual');
    assert.equal(feature(projectBuild(draftFrom(s),s),key).uses,3);
    if(year===2014)assert.match(s.details.proficiencies,/Tinker’s Tools/);
    else assert.deepEqual(s.details.spellbook.map(s=>s.name),['Mending','Prestidigitation']);
  }
  const forest=check(make('Gnome','Soldier',2024,5,{'gnome.lineage':['Forest Gnome'],'gnome.stat':['Charisma']}));
  assert.equal(spell(forest,'Minor Illusion').meta.ability,6);
  rests(forest,usage(forest,'Speak with Animals'),3,'long');
  assert.ok(forest.details.rollSources.filter(row=>row.source==='Gnomish Cunning').every(row=>!row.condition));
  for(const race of ['Hill Dwarf','Mountain Dwarf']){
    const b=make(race,'Acolyte (2014)',2014,5,{'species.tool':['Mason’s Tools']},'Wizard'),s=check(b);
    assert.equal(s.speed,'25 ft.');assert.match(s.details.senses,/60 ft./);
    assert.match(s.details.proficiencies,/Mason’s Tools/);assert.match(s.details.proficiencies,/Battleaxe/);
    assert.match(s.details.defenses,/Poison resistance/);
    assert.equal(derive(b).health.added,race==='Hill Dwarf'?5:0);
    if(race==='Mountain Dwarf')assert.match(s.details.proficiencies,/Medium armor/);
  }
  for(const race of ['Halfling','Lightfoot Halfling','Stout Halfling']){
    const s=check(make(race,'Folk Hero',race==='Halfling'?2024:2014));
    assert.equal(s.details.rollSources.filter(x=>x.source==='Brave'&&x.condition).length,6);
    assert.equal(s.speed,race==='Halfling'?'30 ft.':'25 ft.');
    if(race==='Stout Halfling')assert.match(s.details.defenses,/Poison resistance/);
  }
});

test('Variant Human exposes usable Starter feats, distinct ability increases, skill, language and dependent picks',()=>{
  const base=make('Variant Human','Folk Hero',2014,1),choices=visibleChoices(base,definition(base,'species.feat')).options;
  assert.ok(choices.includes('Firearm Specialist')&&choices.includes('Grappler (2014)')&&choices.includes('Magic Initiate'));
  assert.ok(!choices.includes('Svirfneblin Magic'));
  for(const name of choices){
    const b=make('Variant Human','Folk Hero',2014,1,{'species.feat':[name],'species.skill':['investigation'],'species.language':['Sylvan']});
    const s=check(b);
    assert.ok(feature(s,name),name);assert.equal(feature(s,'Bonus Feat').notes,name);
    assert.equal(s.details.skills.investigation.rank,1);assert.match(s.details.languages,/Sylvan/);
    if(name==='Firearm Specialist'){assert.match(s.details.proficiencies,/Firearms/);rests(s,feature(s,name),1,'short');}
    if(name==='Magic Initiate'){assert.equal(s.details.spellbook.length,3);rests(s,usage(s,b.picks['species.spell'][0]),1,'long');}
    if(name==='Skilled')assert.equal(derive(b).trained.skillSet.size,8);
  }
  base.origin=[2,0,0,0,0,0];assert.match(builderError(base),/different abilities/);
  const half=make('Half-Elf','Noble (2014)',2014,1,{'species.skill':['investigation','medicine'],'species.language':['Sylvan']});
  const s=check(half);assert.equal(derive(half).trained.skillSet.size,6);assert.match(s.details.defenses,/Magical sleep immunity/);
  assert.equal(s.details.languages.split(', ').length,4);
  const human=make('Human','Criminal',2024);
  assert.deepEqual(definition(human,'languages').options,standardLanguages);
  human.picks.languages=['Sylvan','Giant'];
  assert.match(check(human).details.languages,/Sylvan/);
});

test('2014 Haunted One needs one qualifying language, keeps one silver and preserves earlier saved language pairs',()=>{
  const b=make('High Elf','Haunted One',2014,1,{'background.languages':['Giant','Infernal'],'background.skills':['investigation','survival']});
  const s=check(b);
  assert.equal(s.details.coins.sp,1);
  assert.ok(s.details.inventory.some(i=>i.name==='Monster Hunter’s Pack'));
  assert.ok(feature(s,'Heart of Darkness'));
  assert.deepEqual(new Set(definition(b,'background.skills').options),new Set(['arcana','investigation','religion','survival']));
  assert.ok(!definition(b,'background.languages').options.includes('Common Sign Language'));
  assert.match(backgroundView({b,r:derive(b),ui:{},defs:descriptors(b)}),/exotic language/);
  suggest(b);assert.equal(b.coins.sp,1);
  b.picks['background.languages']=['Giant','Dwarvish'];
  assert.match(builderError(b),/Haunted One needs/);
  s.build.picks['background.languages']=['Giant','Dwarvish'];
  const old=draftFrom(s);
  assert.equal(builderError(old,s),'');
  assert.ok(inspectDraft(old,s).some(v=>!v.block&&v.text.includes('Haunted One needs')));
  old.picks['background.languages']=['Draconic','Elvish'];
  assert.ok(inspectDraft(old,s).some(v=>v.text.includes('Already fluent in Elvish')));
  old.picks['background.skills']=['arcana','stealth'];
  assert.match(builderError(old,s),/Background skills/);
});

test('Background skills and training do not disappear into an inherited or class proficiency',()=>{
  for(const [race,skill] of [['Half-Orc','intimidation'],['Goliath (2014)','athletics']]){
    const b=make(race,'Soldier (2014)'),s=check(b);
    assert.equal(s.details.skills[skill].rank,1);assert.ok(!b.picks['background.skills'].includes(skill));
    assert.equal(derive(b).trained.skillSet.size,5);
    assert.match(s.details.proficiencies,/Land Vehicles/);
    b.picks['background.skills']=['athletics','intimidation'];
    assert.ok(inspectDraft(b).some(v=>v.text.includes('Duplicate skill')));
    suggest(b);assert.equal(derive(b).trained.skillSet.size,5);
  }
  const thief=make('Human (2014)','Criminal / Spy',2014,1,{'background.replacement':['Flute']},'Rogue'),s=check(thief);
  const options=definition(thief,'background.replacement').options;
  assert.ok(!options.includes('Thieves’ Tools')&&!options.includes(thief.picks['background.tool'][0]));
  assert.match(s.details.proficiencies,/Thieves’ Tools/);assert.match(s.details.proficiencies,/Flute/);
  const hunter=make('Human (2014)','Folk Hero',2014,1,{},'Blood Hunter'),h=check(hunter);
  assert.notEqual(hunter.picks['background.tool'][0],'Alchemist’s Supplies');
  assert.match(h.details.proficiencies,/Alchemist’s Supplies/);
  assert.ok(h.details.proficiencies.includes(hunter.picks['background.tool'][0]));
});

test('Revised backgrounds award origin feats, skill and tool training, and Custom respects each edition',()=>{
  for(const [bg,feat,tools] of [['Acolyte','Magic Initiate','Calligrapher’s Supplies'],['Sage','Magic Initiate','Calligrapher’s Supplies'],
    ['Criminal','Alert','Thieves’ Tools'],['Soldier','Savage Attacker','Dice Set']]){
    const b=make('Orc',bg,2024,1,feat==='Magic Initiate'?{'background.stat':['Wisdom']}:{}),s=check(b);
    assert.ok(feature(s,feat));assert.ok(s.details.proficiencies.includes(tools));
    if(feat==='Magic Initiate'){
      assert.equal(s.details.spellbook.length,3);
      assert.ok(s.details.spellbook.every(g=>g.meta.ability===5));
      rests(s,usage(s,b.picks['background.spell'][0]),1,'long');
    }
  }
  for(const year of [2014,2024]){
    const b=make('Human (2014)','Custom Background',year,1,year===2014?
      {'background.extra':['Flute','Infernal']}:{'background.tool':['Flute'],'background.feat':['Skilled']});
    const s=check(b);
    assert.equal(s.details.background,custom.name);
    assert.deepEqual(draftFrom(s).customBackground,custom);
    assert.match(s.details.proficiencies,/Flute/);
    assert.equal(feature(s,custom.feature).meta.description,custom.benefit);
    if(year===2014){assert.match(s.details.languages,/Infernal/);assert.ok(!definition(b,'background.feat'));}
    else assert.equal(derive(b).trained.skillSet.size,7);
  }
});

test('A raw import restores explicit Variant Human and Elf options without spending a class spell choice',()=>{
  function imported(race,feats,options,spellName){
    const sheet=mapBeyondCharacter({
      name:'Marin',classes:[{level:1,definition:{name:'Wizard',isLegacy:race!=='Elf'}}],
      background:{definition:{name:'Haunted One',featureName:'Heart of Darkness'}},race:{fullName:race},
      feats:feats.map(name=>({definition:{name}})),options:{race:options.map(name=>({definition:{name}}))},
      spells:{race:spellName?[{definition:{name:spellName,level:0},prepared:true}]:[]},
      modifiers:{race:[{type:'proficiency',subType:'medicine'},{type:'language',subType:'sylvan',friendlySubtypeName:'Sylvan'}],
        background:['arcana','investigation'].map(subType=>({type:'proficiency',subType}))}
    });
    const b=draftFrom(sheet),s=projectBuild(b,sheet);
    assert.equal(detailError(s.details),'');
    assert.deepEqual(draftFrom(s).picks,b.picks);
    return {b,s};
  }
  for(const name of ['Skilled','Firearm Specialist']){
    const {b,s}=imported('Variant Human',[name],['Skillful: Medicine','Extra Language: Sylvan']);
    assert.deepEqual(b.picks['species.feat'],[name]);assert.ok(!b.picks['background.feat']);
    assert.ok(!b.picks['extra.feats']?.includes(name));
    assert.deepEqual(b.picks['species.skill'],['medicine']);assert.deepEqual(b.picks['species.language'],['Sylvan']);
    assert.equal(s.details.features.filter(f=>f.name===name).length,1);
  }
  const old=imported('High Elf',[],['Extra Language: Sylvan'],'Ray of Frost');
  assert.deepEqual(old.b.picks['species.cantrip'],['Ray of Frost']);
  assert.ok(!old.b.classes[0].cantrips.includes('Ray of Frost'));
  assert.equal(spell(old.s,'Ray of Frost').meta.ability,4);
  const revised=imported('Elf',[],['Elven Lineage: High Elf','Wisdom','Keen Senses: Insight'],'Ray of Frost');
  assert.deepEqual(revised.b.picks['elf.lineage'],['High Elf']);assert.deepEqual(revised.b.picks['elf.stat'],['Wisdom']);
  assert.deepEqual(revised.b.picks['elf.skill'],['insight']);assert.deepEqual(revised.b.picks['elf.cantrip'],['Ray of Frost']);
  assert.ok(!revised.b.classes[0].cantrips.includes('Ray of Frost'));
  assert.equal(spell(revised.s,'Ray of Frost').meta.ability,5);
});
