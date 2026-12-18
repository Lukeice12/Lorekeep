// node scripts/prepare-classic.mjs [Open5e v2 JSON cache folder]
// Spell access follows the *class spell lists* in SRD 5.1, pp. 105–113.
// Open5e also includes subclass exceptions in its class relationships.
import {openRules} from './open-rules.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const access=JSON.parse(readFileSync(new URL('./classic-spell-lists.json',import.meta.url)));
const spells=await openRules('spells'),classes=await openRules('classes'),species=await openRules('species');
const feats=await openRules('feats'),backgrounds=await openRules('backgrounds');
const key=s=>s.trim().replaceAll("'",'’').replace(/[‐–]/g,'-');
const title=s=>s?s[0].toUpperCase()+s.slice(1):'';
const clean=s=>(s||'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\\([*|_~])/g,'$1')
  .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/^#+\s*/gm,'').replace(/_{1,3}|\*{1,3}/g,'')
  .replace(/^ *\|?[\s|:-]{5,}\|? *$/gm,'').replace(/^ *\|(.+)\| *$/gm,(_,s)=>s.trim().replace(/\s*\|\s*/g,' · '))
  .replace(/ +\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
const year=x=>x.document.key==='srd-2014'?14:24;
const out=(name,body)=>writeFileSync(new URL('../public/creator/'+name+'.mjs',import.meta.url),
  '// Derived from the 5.1 and 5.2.1 SRDs under CC BY 4.0. See SRD.md and creator/attribution.mjs.\n'+
  '// Regenerate with scripts/prepare-classic.mjs.\n'+body+'\n');
const mapLines=o=>'{\n'+Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}';
const classic=spells.filter(s=>year(s)===14);
assert.equal(classic.length,319);assert.equal(spells.length,658);
assert.equal(new Set(Object.values(access).flat()).size,classic.length);
const attackMelee=['Contagion','Dispel Evil and Good','Flame Blade','Inflict Wounds','Plane Shift','Shocking Grasp','Spiritual Weapon','Vampiric Touch','Arcane Hand','Arcane Sword'];
const heal=new Set(['Cure Wounds','Healing Word','Mass Cure Wounds','Mass Healing Word','Prayer of Healing','Regenerate','Goodberry','Heal','Mass Heal']);
const fixed={Bane:'1d4',Bless:'1d4',Aid:'5','Hunter’s Mark':'1d6','False Life':'1d4+4',Guidance:'1d4',Resistance:'1d4',
  Regenerate:'4d8+15',Goodberry:'1',Heal:'70','Mass Heal':'700'};
function spellProfile(x){
  const name=key(x.name),who=Object.keys(access).filter(n=>access[n].includes(x.name));
  assert(who.length,name+' has no class');
  let roll=fixed[name]||x.damage_roll.replace(/\s+/g,'');
  if(['Cure Wounds','Healing Word','Mass Cure Wounds','Mass Healing Word','Prayer of Healing','Spiritual Weapon'].includes(name))roll+='+';
  const type=heal.has(name)?'Healing':name==='False Life'?'Temporary HP':name==='Hunter’s Mark'?'Weapon damage':title(x.damage_types[0]);
  const attack=attackMelee.includes(name)?'melee':x.attack_roll?'ranged':'';
  const save=name==='Inflict Wounds'?'':x.saving_throw_ability||'';
  const actions={action:'Action','bonus-action':'Bonus Action',reaction:'Reaction'};
  const time=actions[x.casting_time]||x.casting_time.replace(/^(\d+)/,'$1 ');
  const components=[x.verbal?'V':'',x.somatic?'S':'',x.material?'M':''].filter(Boolean).join(', ');
  const duration=x.concentration?'Concentration, up to '+x.duration:title(x.duration);
  // Three Open5e school fields disagree with the original 2014 spell index.
  const school=({'Mass Cure Wounds':'Evocation','Mass Heal':'Evocation',Revivify:'Necromancy'})[name]||x.school.name;
  return [name,x.level,school,who,time,x.range_text||title(x.target_type),components,duration,Number(x.ritual),attack,save,roll,type];
}
const spellRows=classic.map(spellProfile).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],'en'));
const spellText={},featureText={},ruleIndex=[],classRows={},subRows={},tables={},paths={};
for(const x of spells){
  const k=year(x)+'-'+key(x.name);
  const desc=clean(x.desc),higher=clean(x.higher_level),material=clean(x.material_specified);
  const detail=[x.reaction_condition?clean(x.reaction_condition):'',desc,higher&&!desc.includes(higher)?'Higher levels. '+higher:''].filter(Boolean).join('\n\n');
  assert(detail.length>10&&!(k in spellText),k);
  spellText[k]=[detail,material];
}
const choices=new Set(['Primal Path','Bard College','Divine Domain','Druid Circle','Martial Archetype','Monastic Tradition',
  'Sacred Oath','Ranger Archetype','Roguish Archetype','Sorcerous Origin','Otherworldly Patron','Arcane Tradition']);
const columns={'Cantrips Known':'cantrips','Spells Known':'prepared','Invocations Known':'invocations','Rages':'rage',
  'Rage Damage':'rageBonus','Ki Points':'focus','Martial Arts':'martial','Sorcery Points':'sorcery','Sneak Attack':'sneak',
  'Slot Level':'pactLevel','Spell Slots':'pactCount','Unarmored Movement':'movement'};
function record(year,source,name,text){
  if(!text||text==='[Column data]')return;
  const spellings={'Unarmoed Movement':'Unarmored Movement','Studdied Attacks':'Studied Attacks','Magic Cunning':'Magical Cunning','Cleric Subclasses':'Cleric Subclass'};
  name=Object.hasOwn(spellings,name)?spellings[name]:name;
  const id=year+'-'+key(source)+'-'+key(name);
  if(!Object.hasOwn(featureText,id))ruleIndex.push([year,key(source),key(name)]);
  featureText[id]=clean(text);
}
for(const c of classes){
  const source=key(c.name),parent=c.subclass_of?.name;
  if(year(c)===14&&parent)paths[parent]=source;
  for(const f of c.features){
    const legacyChoice=choices.has(f.name);
    const name=legacyChoice?source+' Subclass':key(f.name).replace(' (table)','');
    record(year(c),source,name,f.desc);
    if(year(c)!==14)continue;
    if(columns[f.name]&&f.data_for_class_table?.length){
      const arr=Array(20).fill(0);
      for(const row of f.data_for_class_table){
        const column=row.column_value.replace(/^1d(?=\d)/,'').match(/\d+/)?.[0];
        arr[row.level-1]=Number(column)||0;
      }
      (tables[source]??={})[columns[f.name]]=arr;
    }
    const add=(l,label)=>{const levels=(parent?subRows:classRows)[source]??={};(levels[l]??=[]).push(label);};
    let levels=f.gained_at.map(g=>g.level);
    if(name==='Ability Score Improvement')levels=[4,8,12,16,19,...(source==='Fighter'?[6,14]:source==='Rogue'?[10]:[])];
    if(name==='Timeless Body'&&source==='Druid')levels=[18];
    for(const level of levels)add(level,name);
  }
}
for(const x of species)for(const trait of x.traits||[])record(year(x),x.name,trait.name,trait.desc);
for(const [list,label] of [[feats,'Feat'],[backgrounds,'Background']])for(const entry of list){
  const benefits=entry.benefits.map(b=>[b.name,b.desc].filter(Boolean).join(' · '));
  record(year(entry),label,entry.name,[entry.desc,entry.prerequisite?'Prerequisite · '+entry.prerequisite:'',...benefits].filter(Boolean).join('\n\n'));
}
assert.equal(Object.keys(paths).length,12);
assert.equal(Object.keys(classRows).length,12);
assert.equal(Object.keys(subRows).length,12);
// Normalize three display names and a sparse table before emitting profiles.
tables.Monk.movement=Array.from({length:20},(_,i)=>i<1?0:10+Math.floor((i-1)/4)*5);
tables.Rogue.sneak=Array.from({length:20},(_,i)=>1+Math.floor(i/2));
tables.Cleric.divinity=Array.from({length:20},(_,i)=>i<1?0:i<5?1:i<17?2:3);
tables.Paladin={divinity:Array.from({length:20},(_,i)=>i>=2?1:0)};
tables.Druid.wild=Array.from({length:20},(_,i)=>i<1||i===19?0:2);
tables.Fighter={wind:Array(20).fill(1)};
tables.Bard.bardic=Array.from({length:20},(_,i)=>i<4?6:i<9?8:i<14?10:12);
tables.Barbarian.rage[19]=0;
out('classic-data',[
  'export const classicPaths='+JSON.stringify(paths)+';',
  'export const classicClasses='+mapLines(classRows)+';',
  'export const classicSubs='+mapLines(subRows)+';',
  'export const classicTables='+mapLines(tables)+';',
  'export const classicSpellRows=[\n'+spellRows.map(s=>JSON.stringify(s)).join(',\n')+'\n];'
].join('\n'));
out('rule-index','export const features=[\n'+ruleIndex.map(row=>JSON.stringify(row)).join(',\n')+'\n];\nexport const magic='+JSON.stringify(Object.keys(spellText))+';');
out('rules-text','export const spellText='+mapLines(spellText)+';\nexport const featureText='+mapLines(featureText)+';');
console.log(Object.keys(paths).length+' legacy classes, '+spellRows.length+' class-linked spells, '+Object.keys(spellText).length+' spell and '+Object.keys(featureText).length+' feature references.');
