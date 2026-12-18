import {enchantmentSummary} from '../enchantment.mjs';
import {powerSummary} from '../authored-powers.mjs';
import {originalNote} from './path-powers.mjs';
import {originalPath} from './original-paths.mjs';
// Built lazily, once per open rules library. Keep the table, sheet polling
// and detached dice windows free of a second copy of this search index.
import {olderArtificer,earlierNote} from './earlier-artificer.mjs';
import {classes,core,species,backgrounds,originFeats,stats,label} from './catalog.mjs';
import {spells,spellSources} from './spells.mjs';
import {spellGuide} from './spell-guide.mjs';
import {classicSpellIndex,basePath,supportsClassic,subclassAt,classicStep} from './classic.mjs';
import {featuresOf,subclassesFor,pathFor,baseClass} from './choices.mjs';
import {ruleForFeat,generalRules,boonRules,styleRules,additionalFeatRules,baseFeat,initiates} from './feats.mjs';
import {ancestryRules} from './ancestries.mjs';
import {stock} from './armory-extras.mjs';
import {catalogItem} from './armory.mjs';
import {sourceGroups,bookGroup,equipmentSource,included} from './source-groups.mjs';
import {originSource,featSource,pathSource,classSource,spellGroup,includeSpell} from './source-list.mjs';
import {brewSummary,partSummary} from './brew-guide.mjs';
import {recordId,rowKind,templateMeta,validRecord} from './library-records.mjs';
import {featureKey,spellKey} from './rules.mjs';
import {tipFor} from './guide.mjs';
export const kinds={Class:'Shield',Subclass:'ShieldCheck',Background:'ScrollText',Species:'Users',Feat:'Star',Spell:'WandSparkles',Equipment:'Backpack',Feature:'Swords'};
export const normalize=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9+]+/g,' ').trim();
const yearFor=group=>group.endsWith('24')?24:group.endsWith('14')?14:0;
const initCls=(name,year,subclass='')=>({...baseClass(name,20),...(year===14?{edition:2014}:{}),subclass});
const info=(parts)=>parts.filter(Boolean).join(' · ');
const spellLabel=s=>info([s.level?'Level '+s.level:'Cantrip',s.school,s.ritual?'Ritual':'',s.concentration?'Concentration':'']);
function prepare(row){
  row.tokens=normalize([row.name,row.alias,row.kind,row.detail,row.source,row.classes?.join(' '),row.year&&'20'+row.year,row.search].filter(Boolean).join(' '));
  delete row.search;
  return row;
}
export function copiedEntry(value){
  // A host can have a newer catalog than the installed guest client.
  if(!validRecord(value)||value.link)return;
  if(value.brew)return prepare({id:recordId(value),name:value.name,kind:value.brew,year:value.year||0,
    base:value.base,source:value.source||'Homebrew',detail:brewSummary(value),brew:value,
    search:'Homebrew '+value.description.slice(0,200)+' '+value.parts.map(partSummary).join(' ')});
  const {name,list,level}=value,m=templateMeta(value);
  return prepare({name,kind:rowKind[list],year:m.legacy?14:m.catalog?24:0,source:m.book||m.source||'From character',level,value,
    magic:!!m.magic,rarity:m.rarity,
    detail:list==='spellbook'?spellLabel({...m,level}):info([m.category||label(m.kind),m.rarity,m.damage,m.damageType,value.max&&value.max+' uses']),
    id:recordId(value),search:[m.properties,m.base,catalogItem(m.catalog)?.name,m.school,enchantmentSummary(m.enchant),powerSummary(m),m.description?.slice(0,160)].filter(Boolean).join(' ')});
}
export function indexLibrary(){
  const records=new Map();
  const add=entry=>{
    if(records.has(entry.id))throw Error('Two library entries use '+entry.id);
    entry.source||=sourceGroups[entry.group]||'Lorekeep';
    records.set(entry.id,prepare(entry));
  };
  for(const name of classes){
    for(const year of supportsClassic(name)?[24,14]:[24]){
      const c=initCls(name,year),infoClass=core[name],group=classSource(c);
      add({kind:'Class',name,year,group,id:'class:'+year+':'+name,classes:[name],
        detail:info(['d'+infoClass.die+' Hit Die',infoClass.saves.map(k=>stats[k]).join(' & '),infoClass.stat!=null&&stats[infoClass.stat]+' casting']),
        search:featuresOf(c).map(f=>f.name).join(' ')});
      for(const path of subclassesFor(name,c)){
        const owner=initCls(name,year,path);
        const primary=!!originalPath(owner)||olderArtificer(c)||path===(basePath(c)||infoClass.subclass);
        // A shared path is one record, valid for either compatible class.
        if(year===14&&!primary)continue;
        const rule=pathFor(owner),group=pathSource(c,path);
        const y=primary?year:yearFor(group);
        // Keep existing bookmark IDs, but never let the revised printing
        // silently apply its namesake's older benefits in a legacy class.
        const distinct=primary||year===24&&!!originalPath({...owner,edition:2014});
        const unlock=subclassAt(owner);
        add({kind:'Subclass',name:path,year:y,id:'subclass:'+(primary?year:'path')+':'+name+':'+path,group,
          classes:[name],base:name,primary:distinct,detail:name+(distinct?' · Level '+unlock:''),
          source:olderArtificer(c)?rule.source.replace(/ · 2014 rules$/,''):rule?.source,
          search:featuresOf(owner).filter(f=>f.sub).map(f=>f.name).join(' ')});
      }
    }
  }
  for(const [name,bg] of Object.entries(backgrounds)){
    const group=originSource('background',name);
    add({kind:'Background',name,id:'background:'+name,group,year:bg.custom?0:bg.older?14:24,source:bg.source,
      detail:info([bg.feat,bg.feature,...bg.skills.map(label)]),search:info([bg.school,bg.tool,...bg.tools||[],...bg.spells||[],...bg.featChoices||[]])});
  }
  for(const [name,traits] of Object.entries(species)){
    const group=originSource('species',name),rule=ancestryRules[name];
    add({kind:'Species',name,id:'species:'+name,group,year:yearFor(group)||(/2014/.test(name)?14:0),source:rule?.source,
      detail:info(traits.slice(0,3)),search:traits.join(' ')});
  }
  const groups=[['Origin',originFeats.flatMap(n=>n==='Magic Initiate'?initiates:[n])],['General',Object.keys(generalRules)],
    ['Fighting style',Object.keys(styleRules)],['Epic boon',Object.keys(boonRules)],['Expanded',Object.keys(additionalFeatRules)]];
  for(const [title,values] of groups)for(const name of values){
    const group=featSource(name),rule=ruleForFeat(name);
    add({kind:'Feat',name,id:'feat:'+name,year:yearFor(group),group,source:rule?.source,level:rule?.level,
      detail:info([rule?.type||title,rule?.level&&'Level '+rule.level,rule?.requires,rule?.race]),
      search:tipFor(baseFeat(name))});
  }
  const addSpell=(s,year)=>{
    const [source,...reprints]=spellSources(s),group=spellGroup(s);
    add({kind:'Spell',name:s.name,id:'spell:'+year+':'+s.name,year,group,source,spell:s,alias:s.alias,level:s.level,
      detail:spellLabel(s),classes:s.classes,search:info([s.range,s.time,s.type,s.save,s.attack,...reprints])});
  };
  for(const s of classicSpellIndex.values())addSpell(s,14);
  for(const s of spells)if(s.source!=='2014 basic rules'){
    // For a spell with only one printing, the same record can be picked
    // by any eligible class. Reprints keep both sets of mechanics.
    const group=bookGroup(s.source);
    const y=!s.source?24:s.source==='Elemental Evil Player’s Companion'?14:yearFor(group)||0;
    addSpell(s,classicSpellIndex.has(s.name)?24:y);
  }
  for(const [key,name,cat,year,base,,,,rarity,requirement,,source] of stock){
    const group=equipmentSource(year,source);
    add({kind:'Equipment',name,id:'gear:'+key,year,group,gear:key,magic:!!rarity,rarity,
      source:source||'SRD '+(year===14?'5.1':'5.2.1'),detail:info([cat,rarity,requirement&&'Attunement']),
      search:info([base,requirement,rarity&&'Magic',cat])});
  }
  return records;
}
export function searchLibrary(rows,{q='',kind='',year='',school='',source='',caster='',level='',rarity='',magic='',sources='all'}={}){
  const words=normalize(q).split(' ').filter(Boolean);
  return rows.filter(r=>(!kind||r.kind===kind)&&(!year||String(r.year)===year)&&(!school||r.spell?.school===school)&&
    (!source||r.source===source||r.spell&&spellSources(r.spell).includes(source))&&(!caster||r.classes?.includes(caster))&&(level===''||String(r.level)===String(level))&&
    (!rarity||r.rarity===rarity)&&(!magic||r.kind==='Equipment'&&!!r.magic===(magic==='yes'))&&
    (r.value||r.brew||(r.spell?includeSpell(sources,r.spell):included(sources,r.group)))&&words.every(w=>r.tokens.includes(w)));
}
// The same feature can appear on several different level rows. Show what
// changes at that level without repeating a long reference in every row.
function milestone(c,f,paths){
  const level=f.level;
  switch(f.name){
    case 'Ability Score Improvement':return 'Choose another eligible feat or ability increase for '+c.name+' level '+level+'.';
    case 'Improved Brutal Strike':return 'Brutal Strike now deals 2d10 extra damage and can apply two different effects.';
    case 'Brutal Critical':return 'Add '+(level===13?'two':'three')+' weapon damage dice on a melee critical hit.';
    case 'Expertise':return 'Select two more qualifying skills to benefit from Expertise.';
    case 'Bardic Inspiration':return 'Your Bardic Inspiration die is now a d'+classicStep({...c,level},'bardic')+'.';
    case 'Song of Rest':return 'The extra healing on a Short Rest increases to 1d'+(level===9?8:level===13?10:12)+'.';
    case 'Magical Secrets':return 'Choose two more spells or cantrips from any class. Both count as Bard spells for you.';
    case 'Channel Divinity':return 'You can now use Channel Divinity '+(level===6?'twice':'three times')+' between rests.';
    case 'Destroy Undead':return 'A failed Turn Undead save destroys undead up to CR '+({8:1,11:2,14:3,17:4})[level]+'.';
    case 'Divine Intervention':return 'Your call for aid now succeeds without a roll. After the intervention, wait seven days before invoking it again.';
    case 'Wild Shape':return level===4?'Choose beasts up to CR 1/2, including swimming forms. Flying forms are still unavailable.':'Choose beasts up to CR 1, including flying forms.';
    case 'Extra Attack':return 'Make '+(level===11?'three':'four')+' attacks when you take the Attack action on your turn.';
    case 'Indomitable':return 'You can now reroll a failed save '+(level===13?'twice':'three times')+' between Long Rests.';
    case 'Action Surge':return 'You now have two surges between rests. You can spend only one on any turn.';
    case 'Aura of Devotion':case 'Aura of Courage':case 'Aura of Protection':return 'The radius of this aura increases to 30 feet.';
    case 'Favored Enemy':return 'Choose an additional favored enemy, along with an associated language if the enemy speaks one.';
    case 'Natural Explorer':return 'Choose one more favored terrain for Natural Explorer.';
    case 'Metamagic':return 'Learn '+(c.edition===2014?'one more Metamagic option':'two more Metamagic options')+'.';
    case 'Improved Combat Superiority':return 'Your superiority dice are now d12s.';
    case 'Elemental Disciplines':return 'Learn another discipline. You can also exchange a discipline you know for another eligible one.';
    case 'Circle Spells':return 'The next pair for your chosen land is always prepared and does not count against your normal preparation limit.';
    case 'Oath Spells':return 'Keep these oath spells prepared in addition to your chosen spells.'+(paths?.spells?.[level]?' '+paths.spells[level].join(' and ')+'.':'');
  }
}
const entryFact=(r,k,v)=>{if(v!=null&&v!=='')r.facts.push([k,String(v)]);};
export function describeEntry(entry){
  const {name,year,kind,base,spell:s,value}=entry;
  const old=year===14;
  const r={facts:[],sections:[],text:'',ref:''};
  const fact=(k,v)=>entryFact(r,k,v);
  const section=(title,body,ref)=>r.sections.push({title,body,ref});
  if(entry.brew){
    const b=entry.brew;
    fact('Applies to',brewSummary(b));
    if(b.brew==='Background'){
      fact('Skills',b.skills.map(label).join(', '));fact('Tool',b.tool);fact('Feat',b.feat);fact('Starting gear',b.equipment);
    }
    for(const p of b.parts)section('Level '+p.level+' · '+partSummary(p),p.meta?.description);
    r.text=b.description;
  }else if(entry.gear){
    const g=catalogItem(entry.gear);
    fact('Category',g.category);
    fact('Rarity',g.rarity);fact('Base',g.base!==name?g.base:'');fact('Attunement',g.requirement);
    if(g.weight!=null)fact('Weight',g.weight+' lb each');
    fact('Value',g.price==null?'DM award':(g.price/100).toLocaleString('en-US',{maximumFractionDigits:2})+' GP');
    if(g.size>1)fact('Bundle',g.size);if(g.chargeMax)fact('Charges',g.chargeMax);
    r.text=g.description;
  }else if(value){
    const m=templateMeta(value);
    if(m.catalog)fact('Catalog item',catalogItem(m.catalog).name);
    for(const [k,v] of [['Type',entry.detail],['Timing',m.activation],['Range',m.range],['To hit',m.stat&&m.hit!=null?[stats[m.stat-1],m.proficient?'proficiency':'',m.bonus||''].filter(Boolean).join(' + '):m.hit],['Save',info([m.dc&&'DC '+m.dc,m.save])],
      ['Roll',info([m.damage,m.damageType])],['Maximum uses',value.max||m.chargeMax],['Recovery',m.recovery],['Components',m.components],['Duration',m.duration],
      ['Material',m.material],['Properties',m.properties],['Attunement',m.attunement],['Weight',m.weight==null?'':m.weight+' lb']])fact(k,v);
    fact('While equipped',enchantmentSummary(m.enchant));
    fact('Powers',powerSummary(m));
    if(m.canAttune&&!m.attunement)fact('Attunement','Required');
    r.text=m.description||'Reusable sheet entry. You can customize the copy after adding it.';
  }else if(s){
    fact('Classes',s.classes.join(', '));fact('Cast',s.time);fact('Range',s.range);fact('Components',s.components);
    fact('Duration',s.duration);fact('Attack',s.attack);fact('Save',s.save);
    fact('Roll',info([s.roll?.endsWith('+')?s.roll+'modifier':s.roll,s.type]));fact('Also called',s.alias);
    r.ref=spellKey(name,s.legacy);
    r.text=r.ref?'':s.note||spellGuide.get(name);
  }else if(kind==='Class'||kind==='Subclass'){
    const sub=kind==='Subclass',owner=sub?base:name;
    const c=initCls(owner,year,sub?name:''),rule=core[owner];
    if(!sub){
      fact('Hit Die','d'+rule.die);fact('Saving throws',rule.saves.map(k=>stats[k]).join(', '));
      fact('Skills · choose '+rule.count,rule.skills.map(label).join(', '));
      if(rule.stat!=null)fact('Casting ability',stats[rule.stat]);
      fact('Subclass at','Level '+subclassAt(c));
    }else fact('Class',owner);
    const paths=pathFor(c);
    if(sub&&paths?.spells)for(const [l,spells] of Object.entries(paths.spells))fact('Level '+l+' spells',spells.join(', '));
    if(sub&&paths?.expanded)fact('Additional spells to choose from',paths.expanded.join(', '));
    const seen=new Set();
    for(const f of featuresOf(c).filter(f=>!!f.sub===sub)){
      const key=featureKey(sub?name:owner,f.name,old);
      const note=seen.has(f.name)?milestone(c,f,paths):key?'':earlierNote(c,f.name)||originalNote(c,f.name)||tipFor(f.name,sub?name:owner)||milestone(c,f,paths);
      section('Level '+f.level+' · '+f.name,note,seen.has(f.name)?null:key);
      seen.add(f.name);
    }
    if(!r.sections.length)r.text=tipFor(name);
  }else if(kind==='Feat'){
    const data=ruleForFeat(name)||{};
    fact('Type',entry.detail);
    if(data.min)fact('Prerequisite',[...data.min].map(i=>stats[+i]+' 13').join(' or '));
    if(data.increase)fact('Ability choices',[...data.increase].map(i=>stats[+i]).join(', '));
    const title=baseFeat(name);
    r.text=tipFor(title)||data.tip;
    r.ref=featureKey('Feat',title,old);
  }else if(kind==='Background'){
    const b=backgrounds[name];
    fact('Skills',b.skills.map(label).join(', '));fact('Training',info([b.tool,...b.tools||[]]));
    fact('Feature',b.feature);fact('Feat',info([b.feat,b.school]));fact('Spells',b.spells?.join(', '));
    fact('Ability options',b.stats?.map(i=>stats[i]).join(', '));
    if(b.featChoices?.length){
      fact('Choose one feat',b.featChoices.join(', '));
      for(const title of b.featChoices)section(title,tipFor(title)||ruleForFeat(title)?.tip,featureKey('Feat',title,old));
    }
    r.text=b.custom?'Write a background with its own title, training, feature and equipment notes in the builder.':tipFor(b.feature||b.feat)||'';
    r.ref=featureKey('Background',name.replace(' (2014)',''),old);
    for(const [i,p] of (b.packs||[]).entries())if(p.length)fact('Kit '+(i+1),info([p[0]+' GP',...p.slice(1).map(s=>String(s).replace(/^\*/,''))]));
  }else if(kind==='Species'){
    const rule=ancestryRules[name];
    fact('Speed',(rule?.speed|| (name==='Goliath'?35:30))+' feet');
    const vision=rule?.vision||(['Dwarf','Orc'].includes(name)?120:['Dragonborn','Tiefling','Elf','Gnome'].includes(name)?60:0);
    if(vision)fact('Darkvision',vision+' feet'+(name==='Elf'?' · 120 for Drow':''));
    if(rule?.sizes)fact('Size',rule.sizes.join(' or '));
    for(const title of species[name])section(title,tipFor(title,name),featureKey(name,title,old));
  }
  return r;
}
