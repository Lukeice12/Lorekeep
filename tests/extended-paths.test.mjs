import test from 'node:test';
import assert from 'node:assert/strict';
import {subclassAt} from '../public/creator/classic.mjs';
import {availableSpells,descriptors,featuresOf,pathFor,subclassesFor,spellsFor} from '../public/creator/choices.mjs';
import {blankDraft,setRules,draftFrom,addClass,changeEdition,suggest,selectSpecies} from '../public/creator/draft.mjs';
import {derive} from '../public/creator/mechanics.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {builderError} from '../public/creator/review.mjs';
import {pathSource,visibleChoices} from '../public/creator/source-list.mjs';
import {describeEntry,indexLibrary,searchLibrary} from '../public/creator/library-index.mjs';
import {possibleActions} from '../public/creator/library-actions.mjs';
import {mapBeyondCharacter} from '../lib/beyond-map.mjs';
import {detailError} from '../public/sheet-details.mjs';

const xanathar='Xanathar’s Guide to Everything',tasha='Tasha’s Cauldron of Everything';
const versions=[
  ['Barbarian','Path of the Zealot',xanathar],
  ['Bard','College of Glamour',xanathar],
  ['Druid','Circle of Stars',tasha,'Circle of the Stars'],
  ['Fighter','Psi Warrior',tasha],
  ['Monk','Way of Mercy',tasha,'Warrior of Mercy'],
  ['Paladin','Oath of Glory',tasha],
  ['Ranger','Fey Wanderer',tasha],
  ['Ranger','Gloom Stalker',xanathar],
  ['Rogue','Soulknife',tasha],
  ['Sorcerer','Aberrant Mind',tasha,'Aberrant Sorcery'],
  ['Sorcerer','Clockwork Soul',tasha,'Clockwork Sorcery'],
  ['Warlock','The Celestial',xanathar,'Celestial Patron'],
];
const library=[...indexLibrary().values()];
const paths=source=>searchLibrary(library,{kind:'Subclass',year:'14',sources:['extended14'],source});
function build(name,subclass,level,earlier=true){
  const b=blankDraft();b.name='Marin';
  if(earlier)setRules(b,'2014');
  addClass(b,name,level).subclass=subclass;suggest(b);
  return b;
}
const sheet=(...args)=>projectBuild(build(...args));
const power=(s,name)=>s.details.features.find(f=>f.name===name);
const spell=(s,name)=>s.details.spellbook.find(x=>x.name===name);
const field=(b,key)=>descriptors(b).find(d=>d.key===key);
const grants=b=>derive(b).grants.filter(g=>g.source===b.classes[0].subclass).map(g=>g.name);
const available=(b,name)=>availableSpells(b,b.classes[0]).some(s=>s.name===name);

test('All 61 paths in the two supplements build and reopen at each feature and spell milestone',()=>{
  assert.equal(paths(xanathar).length,31);
  assert.equal(paths(tasha).length,30);
  for(const entry of [...paths(xanathar),...paths(tasha)]){
    const {name:subclass,base:name}=entry;
    const c={name,subclass,level:20,edition:2014},rule=pathFor(c);
    assert(subclassesFor(name,c).includes(subclass),subclass);
    assert.equal(pathSource(c,subclass),'extended14',subclass);
    assert.equal(Math.min(...Object.keys(rule.levels)),subclassAt(c),subclass);
    const detail=describeEntry(entry);
    for(const s of detail.sections)assert(s.body||s.ref,subclass+' '+s.title);
    for(const n of [...Object.values(rule.spells||{}).flat(),...rule.expanded||[]])
      assert(spellsFor(c).some(s=>s.name===n),subclass+' '+n);
    const milestones=new Set([1,...Object.keys(rule.levels).map(Number),...Object.keys(rule.spells||{}).map(Number),20]);
    for(const level of milestones){
      const b=build(name,level<subclassAt(c)?'':subclass,level),context=subclass+' '+level;
      assert.equal(builderError(b),'',context);
      const earned=featuresOf(b.classes[0]).filter(f=>f.sub);
      assert.deepEqual(earned.map(f=>f.name),Object.entries(rule.levels).filter(([l])=>+l<=level).flatMap(([,a])=>a),context);
      const s=projectBuild(b),d=draftFrom(s);
      assert(!detailError(s.details),context);
      assert.equal(d.classes[0].subclass,b.classes[0].subclass,context);
      assert.equal(builderError(d,s),'',context);
      assert.deepEqual(grants(d),grants(b),context);
      for(const [l,names] of Object.entries(rule.spells||{}))for(const n of names)
        assert.equal(grants(b).includes(n),+l<=level,context+' '+n);
    }
  }
});

test('Printed names, import aliases, source filters and library actions distinguish both editions',()=>{
  for(const [name,old,source,modern=old] of versions){
    const b=build(name,old,10),c=b.classes[0],fresh={name,level:10,subclass:modern};
    assert.equal(pathSource(c,old),'extended14',old);
    assert.equal(pathSource(fresh,modern),'core24',modern);
    const earlier=paths(source).find(e=>e.base===name&&e.name===old);
    const revised=searchLibrary(library,{kind:'Subclass',sources:['core24'],year:'24'}).find(e=>e.name===modern);
    assert(earlier&&revised,old);
    assert.match(possibleActions(b,revised)[0].reason,/matching edition/,old);
    const imported=mapBeyondCharacter({name:'Marin',classes:[{level:10,definition:{name,isLegacy:true},subclassDefinition:{name:modern+' (Legacy)'}}]});
    assert.equal(draftFrom(imported).classes[0].subclass,old,modern);
    changeEdition(b,c,'2024');
    assert.equal(c.subclass,modern,old);
    assert.match(possibleActions(b,earlier)[0].reason,/matching edition/,old);
    changeEdition(b,c,'2014');assert.equal(c.subclass,old);
    const s=sheet(name,old,20);
    for(const f of featuresOf({...c,level:20}).filter(f=>f.sub)){
      const row=power(s,f.name);
      assert(row?.meta.legacy&&row.meta.description,old+' '+f.name);
    }
  }
});

test('Xanathar’s rage, performance and ambush use the original actions, damage, defenses and recovery',()=>{
  const b=build('Barbarian','Path of the Zealot',14);b.picks['Barbarian.fury']=['Necrotic'];
  const s=projectBuild(b);
  assert.equal(power(s,'Divine Fury').meta.damageType,'Necrotic');
  assert.equal(power(s,'Divine Fury').meta.damage,'1d6+7');
  assert(!power(s,'Warrior of the Gods').max&&power(s,'Rage Beyond Death')&&!power(s,'Rage of the Gods'));
  assert(power(sheet('Barbarian','Path of the Zealot',14,false),'Rage of the Gods'));
  const bard=sheet('Bard','College of Glamour',14);
  assert.equal(power(bard,'Enthralling Performance').meta.recovery,'short');
  assert.equal(power(bard,'Unbreakable Majesty').meta.recovery,'short');
  assert.equal(power(bard,'Mantle of Inspiration').meta.damage,'11');
  assert(!spell(bard,'Command')?.meta.granted&&!power(bard,'Beguiling Magic'));
  const ranger=blankDraft();ranger.name='Marin';setRules(ranger,'2014');
  addClass(ranger,'Ranger',11).subclass='Gloom Stalker';
  selectSpecies(ranger,'High Elf');suggest(ranger);
  assert(derive(ranger).senses.includes('Darkvision 90 ft.'));
  assert.equal(power(projectBuild(ranger),'Dread Ambusher').meta.damage,'1d8');
  assert(!power(projectBuild(ranger),'Dread Ambusher').max);
  assert.equal(projectBuild(ranger).details.saves.wisdom.rank,1);
  assert.equal(power(sheet('Ranger','Gloom Stalker',11,false),'Dread Ambusher').meta.damageType,'Psychic');
});

test('Star Map grants spells and attacks at level two and scales both counters with proficiency',()=>{
  const b=build('Druid','Circle of Stars',2),s=projectBuild(b);
  assert.deepEqual(grants(b),['Guidance','Guiding Bolt']);
  assert(!b.classes[0].cantrips.includes('Guidance'));
  assert.equal(power(s,'Guiding Bolt · Free cast').max,2);
  assert.equal(power(s,'Wild Shape').meta.recovery,'short');
  assert.match(power(s,'Starry Form · Archer').meta.damage,/^1d8/);
  const later=sheet('Druid','Circle of Stars',10);
  assert.equal(power(later,'Cosmic Omen').max,4);
  assert.match(power(later,'Starry Form · Chalice').meta.damage,/^2d8/);
  assert(!power(sheet('Druid','Circle of the Stars',2,false),'Star Map'));
});

test('Earlier monastery features grant training, use ki and roll the earlier Martial Arts die',()=>{
  const b=build('Monk','Way of Mercy',11),r=derive(b),s=projectBuild(b);
  assert.equal(r.ranks.insight,1);assert.equal(r.ranks.medicine,1);
  assert.match(r.trained.training,/Herbalism Kit/);
  assert(!power(s,'Flurry of Healing and Harm').max);
  assert.match(power(s,'Hand of Healing').meta.damage,/^1d8/);
  assert.match(power(sheet('Monk','Way of Mercy',17),'Hand of Ultimate Mercy').notes,/5 ki/);
  assert.match(power(sheet('Monk','Way of the Astral Self',3),'Arms of the Astral Self').meta.damage,/^2d4/);
  assert.match(power(sheet('Monk','Way of the Sun Soul',5),'Radiant Sun Bolt').meta.damage,/^1d6/);
});

test('Psi Warrior and Soulknife keep separate proficiency-based pools and class-based dice',()=>{
  const b=build('Fighter','Psi Warrior',7);b.settings.multiclass=false;
  addClass(b,'Rogue',13).subclass='Soulknife';suggest(b);
  const s=projectBuild(b);
  for(const [key,die] of [['Psionic Power','1d8'],['Rogue · Psionic Power','1d10']]){
    const row=power(s,key);
    assert.equal(row.max,12);assert.equal(row.meta.damage,die);
    assert.equal(row.meta.recovery,'long');assert(!row.meta.shortRecover);
  }
  for(const cls of ['Rogue','Fighter'])assert.equal(power(s,cls+' · Recover Psionic Energy').meta.recovery,'short');
  assert.equal(power(s,'Psi-Powered Leap').meta.recovery,'short');
  assert.equal(power(s,'Telekinetic Thrust').meta.save,'strength');
  assert.match(power(s,'Psychic Blades · Second blade').meta.damage,/^1d4/);
  assert(!power(s,'Psychic Blades').meta.mastery);
  assert(spell(sheet('Fighter','Psi Warrior',18),'Telekinesis').meta.freeRef);
  assert.equal(power(sheet('Rogue','Soulknife',17),'Rend Mind').meta.save,'wisdom');
});

test('Glory and Fey Wanderer grant the correct high-level spells, including later free casts',()=>{
  const oath=sheet('Paladin','Oath of Glory',17);
  assert(spell(oath,'Commune').meta.granted&&spell(oath,'Flame Strike').meta.granted);
  assert.equal(power(oath,'Aura of Alacrity').meta.range,'5 ft.');
  assert.equal(power(sheet('Paladin','Oath of Glory',18),'Aura of Alacrity').meta.range,'10 ft.');
  const early=build('Ranger','Fey Wanderer',9);
  assert(grants(early).includes('Dispel Magic')&&!grants(early).includes('Summon Fey'));
  assert.equal(derive(early).ranks[early.picks['Ranger.glamour'][0]],1);
  assert(spell(sheet('Ranger','Fey Wanderer',11),'Summon Fey').meta.freeRef);
  assert(!spell(sheet('Ranger','Fey Wanderer',14),'Misty Step').meta.freeRef);
  assert(spell(sheet('Ranger','Fey Wanderer',15),'Misty Step').meta.freeRef);
  assert(grants(build('Ranger','Fey Wanderer',9,false)).includes('Summon Fey'));
});

test('Psionic and Clockwork spells can be exchanged within the older level and school restrictions',()=>{
  for(const [sub,key,original,swap] of [['Aberrant Mind','psionic','Arms of Hadar','Charm Person'],['Clockwork Soul','clockwork','Alarm','Armor of Agathys']]){
    const b=build('Sorcerer',sub,1),c=b.classes[0],k='Sorcerer.'+key+'1-0';
    const d=field(b,k);
    assert(d.optional&&d.options.includes(swap));
    assert(!d.options.includes('Witch Bolt')&&!d.options.includes('Detect Thoughts'));
    b.picks[k]=[swap];
    assert.equal(builderError(b),'');
    assert(!grants(b).includes(original)&&grants(b).includes(swap));
    b.settings.sources=[];assert.deepEqual(visibleChoices(b,d).options,[swap]);
    const s=projectBuild(b);
    assert(spell(s,swap).meta.granted&&!spell(s,original));
    assert.deepEqual(draftFrom(s).picks[k],[swap]);
    const next='Sorcerer.'+key+'1-1';
    b.picks[next]=[field(b,next).options.find(v=>v!==swap&&!grants(b).includes(v))];
    assert.match(builderError(b),/one available subclass spell/);
    c.level=2;assert.equal(builderError(b),'');
    b.picks[next]=['Fireball'];assert(builderError(b));
    changeEdition(b,c,'2024');assert(!field(b,k));
  }
  const b=build('Sorcerer','Aberrant Mind',6);
  assert(derive(b).defenses.includes('Psychic resistance'));
  assert.equal(power(sheet('Sorcerer','Clockwork Soul',1),'Restore Balance').max,2);
});

test('Expanded patron spells remain choices. Cantrips, arcanum eligibility and delayed class grants persist',()=>{
  const b=build('Warlock','The Celestial',1);
  assert.deepEqual(grants(b),['Light','Sacred Flame']);
  assert(available(b,'Cure Wounds')&&!available(b,'Flaming Sphere'));
  assert(available(build('Warlock','The Celestial',3),'Flaming Sphere'));
  assert(available(build('Warlock','The Celestial',9),'Flame Strike'));
  assert(!spell(projectBuild(b),'Cure Wounds')?.meta.granted);
  assert.equal(power(projectBuild(b),'Healing Light').max,2);
  assert(derive(build('Warlock','The Celestial',6)).defenses.includes('Radiant resistance'));
  assert(spell(sheet('Warlock','Celestial Patron',3,false),'Cure Wounds').meta.granted);
  assert(field(build('Warlock','The Genie',17),'Warlock.arcanum9').options.includes('Wish'));
  assert(!grants(build('Sorcerer','Shadow Magic',2)).includes('Darkness'));
  assert(grants(build('Sorcerer','Shadow Magic',3)).includes('Darkness'));
  const soul=build('Sorcerer','Divine Soul',3);
  assert(field(soul,'Sorcerer.divineSpell').options.includes('Lesser Restoration'));
  assert(!field(soul,'Sorcerer.divineSpell').options.includes('Revivify'));
  soul.picks['Sorcerer.divineSpell']=['Lesser Restoration'];
  assert(spell(projectBuild(soul),'Lesser Restoration').meta.granted);
  const cantrip=spell(sheet('Cleric','Grave Domain',1),'Spare the Dying');
  assert(cantrip.meta.granted);assert.equal(cantrip.meta.range,'30 feet');assert.equal(cantrip.meta.activation,'bonus');
});
