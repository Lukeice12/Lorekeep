import {fixedSchool} from './feats.mjs';
import {stats,skills,languages,instruments,backgrounds} from './catalog.mjs';
import {revisedFeat} from './revised-feats.mjs';

const read=(b,k)=>b.picks[k]||[];
const pick=(b,k)=>read(b,k)[0];
const mental=stats.slice(3);
const schools=['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation'];
const siberys=['Animal Shapes','Control Weather','Demiplane','Heroes’ Feast','Maze','Mind Blank','Plane Shift','Project Image','Regenerate','Symbol','Teleport','True Seeing'];
const schoolOf=(b,k)=>fixedSchool(k)||k==='background'&&backgrounds[b.background]?.school||pick(b,k+'.school');
const teaching=(b,origin)=>origin.filter(([,name])=>name==='Magic Initiate').map(([key])=>[key,schoolOf(b,key)]).filter(([,school])=>school);
const abilityOf=(b,key,rule)=>rule?.stat??Math.max(0,stats.indexOf(pick(b,key+'.stat')||pick(b,key+'.first')||'Intelligence'));
const markOf=entries=>entries.find(entry=>entry.rule.type==='Dragonmark');
export function markStat(b,entries) {
  const mark=markOf(entries);
  return mark&&stats[abilityOf(b,mark.key,mark.rule)];
}
export function revisedFields(b,key,name,sub,list,context) {
  const rule=revisedFeat(name);
  if (!rule?.fields) return;
  const one=field=>pick(b,key+'.'+field);
  const known=spell=>b.classes.some(c=>c.cantrips.includes(spell));
  for (const field of rule.fields) switch (field) {
    case 'stat':sub('stat','Spellcasting ability',mental);break;
    case 'envoy':sub('skill','Training',['insight','performance','persuasion']);break;
    case 'symbiote':sub('skill','Second mind',['arcana','deception','history','intimidation','insight','investigation','nature','religion','perception','persuasion']);break;
    case 'instrument':sub('instrument','Musical instrument',instruments);break;
    case 'language':case 'languages':sub('tongues','Languages',languages,field==='language'?1:2);break;
    case 'dragonLanguage':case 'feyLanguage':{
      const primary=field==='dragonLanguage'?'Draconic':'Sylvan';
      if (['languages','background.languages','species.language'].some(k=>read(b,k).includes(primary)))
        sub('tongues','Replacement for '+primary,languages.filter(l=>l!==primary));
      break;
    }
    case 'twoSkills':sub('talents','Proficiencies',skills,2);break;
    case 'expert':sub('expert','Expertise',context.trained());break;
    case 'element':sub('element','Familiar energy',['Acid','Cold','Fire','Lightning','Thunder']);break;
    case 'otherworldly':sub('element','Familiar resistance',['Necrotic','Poison','Psychic','Radiant','Thunder']);break;
    case 'dragonEnergy':sub('resistance','Damage resistance',['Acid','Cold','Fire','Lightning','Poison']);break;
    case 'infernal':sub('resistance','Damage resistance',['Fire','Poison']);break;
    case 'portal':case 'spellEnergy':sub('resistance','Damage resistance',['Necrotic','Psychic','Radiant',...field==='portal'?[]:['Thunder']]);break;
    case 'feyCantrip':sub('cantrip','Fey cantrip',list(s=>!s.level&&['Divination','Enchantment'].includes(s.school)));break;
    case 'undertaker':sub('cantrip','Necromancy cantrip',list(s=>!s.level&&s.school==='Necromancy'&&s.classes.some(n=>['Cleric','Wizard'].includes(n))));break;
    case 'frost':case 'light':{
      const cls=field==='frost'?'Wizard':'Cleric',spell=field==='frost'?'Ray of Frost':'Light';
      if (known(spell)) sub('cantrip',cls+' cantrip',list(s=>!s.level&&s.name!==spell&&s.classes.includes(cls)));
      break;
    }
    case 'wizard2':case 'warlock2':{
      const cls=field==='wizard2'?'Wizard':'Warlock';
      sub('cantrips',cls+' cantrips',list(s=>!s.level&&s.classes.includes(cls)),2);
      break;
    }
    case 'aberrant':
      sub('cantrip','Sorcerer cantrip',list(s=>!s.level&&s.classes.includes('Sorcerer')));
      sub('spell','Sorcerer spell',list(s=>s.level===1&&s.classes.includes('Sorcerer')));
      break;
    case 'connoisseur':{
      const sources=teaching(b,context.origins());
      if (sources.length>1) sub('list','Magic Initiate list',sources.map(([,school])=>school));
      const school=sources.length===1?sources[0][1]:one('list');
      if (school) for (const level of [1,2]) sub('spell'+level,school+' spell · level '+level,list(s=>s.level===level&&s.classes.includes(school)));
      break;
    }
    case 'genie':sub('wish','Current wish',list(s=>s.level===1&&s.classes.includes('Sorcerer')&&s.time==='Action'));break;
    case 'vampire':sub('spell','Enchantment or Illusion spell',list(s=>s.level===1&&['Enchantment','Illusion'].includes(s.school)));break;
    case 'siberys':sub('spell','Dragonmark or Sorcerer spell',list(s=>s.level>0&&s.level<=8&&(s.classes.includes('Sorcerer')||siberys.includes(s.name))));break;
    case 'masterSchool':{
      sub('school','Mastered school',schools);
      if (one('school')) {
        const match=s=>s.school===one('school');
        const choices=list(s=>s.level===1&&match(s)&&b.classes.some(c=>s.classes.includes(context.spellList(c))));
        sub('rote','Level 1 class spell',choices);
        sub('spell','Signature spell',list(s=>s.level>0&&s.level<=7&&match(s)&&s.name!==one('rote')));
      }
      break;
    }
  }
}

export function revisedFeatSkills(b,entries,out) {
  for (const {key,rule} of entries) {
    if (rule.skills) out.push(...rule.skills);
    if (rule.fields?.includes('twoSkills')) out.push(...read(b,key+'.talents'));
    if (rule.fields?.some(v=>v==='envoy'||v==='symbiote')) out.push(...read(b,key+'.skill'));
  }
}
export function revisedTraining(b,entries,{names,langs,expert}) {
  for (const {key,name,rule} of entries) {
    if (rule.language) langs.add(rule.language);
    if (rule.expert) expert.add(rule.expert);
    if (name==='Harper Agent') names.add(pick(b,key+'.instrument'));
    if (name==='Cult of the Dragon Initiate') langs.add('Draconic');
    if (name==='Fey Pact') langs.add('Sylvan');
    if (name==='Zhentarim Tactics') expert.add(pick(b,key+'.expert'));
    for (const l of read(b,key+'.tongues')) langs.add(l);
  }
}
export function revisedGrants(b,entries,origins,grant,{pb,level,highest}) {
  if (!entries.length) return;
  for (const {key,name,rule} of entries) {
    const readKey=k=>pick(b,key+'.'+k);
    const parent=rule.familiar?entries.find(d=>d.name==='Familiar Friend'):null;
    const stat=parent?abilityOf(b,parent.key,parent.rule):abilityOf(b,key,rule);
    const learned=[...rule.known||[]],free=[...rule.free||[]];
    if (rule.tiers) learned.push(...rule.tiers.slice(0,highest));
    if (level>=3&&rule.later) free.push(...rule.later);
    if (level>=5&&rule.level5) free.push(...rule.level5);
    if (rule.fields?.includes('frost')) learned.push(readKey('cantrip')||'Ray of Frost');
    if (rule.fields?.includes('light')) learned.push(readKey('cantrip')||'Light');
    if (rule.fields?.some(s=>['undertaker','feyCantrip','aberrant'].includes(s))) learned.push(readKey('cantrip'));
    if (rule.fields?.some(s=>s==='wizard2'||s==='warlock2')) learned.push(...read(b,key+'.cantrips'));
    if (rule.fields?.some(s=>['aberrant','siberys','vampire','masterSchool'].includes(s))) free.push(readKey('spell'));
    if (name==='Boon of Magic School Mastery') grant(name,stat,[readKey('rote')],false,true);
    if (name==='Inscription Adept') {
      if (pb>=3) free.push('Glyph of Warding');
      if (pb>=5) free.push('Symbol');
    }
    if (name==='Magic Connoisseur') {
      const pairs=teaching(b,origins);
      const chosen=pairs.length===1?pairs[0]:pairs.find(([,school])=>school===readKey('list'));
      if (chosen) grant(name,abilityOf(b,chosen[0]),[readKey('spell1'),readKey('spell2')],true);
    }
    if (name==='Potent Dragonmark') {
      const mark=markOf(entries);
      if (mark?.rule.expanded) grant(name,abilityOf(b,mark.key,mark.rule),mark.rule.expanded);
    }
    grant(name,stat,learned);
    grant(name,stat,free,true);
  }
}
export function revisedDefenses(b,entries,resist,immune) {
  for (const {key,rule} of entries) {
    if (rule.resist) resist.push(...rule.resist);
    if (rule.immune) immune.push(...rule.immune);
    if (rule.fields?.some(v=>['infernal','portal','spellEnergy','dragonEnergy'].includes(v))) resist.push(pick(b,key+'.resistance'));
  }
}
export function revisedAction(b,r,key,name,add) {
  const rule=revisedFeat(name);
  if (!rule) return;
  const parent=rule.familiar?r.revised.find(d=>d.name==='Familiar Friend'):null;
  const stat=parent?abilityOf(b,parent.key,parent.rule):abilityOf(b,key,rule);
  const result={},pb=r.pb,mod=r.mods[stat]||0,roll=rule.roll,notes=[rule.note];
  if (rule.expanded) notes.push('Expanded list · '+rule.expanded.join(', '));
  if (rule.tiers) notes.push('Spells by slot level · '+rule.tiers.join(', '));
  if (rule.uses) {
    result.max=Math.max(1,rule.uses==='pb'?pb:rule.uses==='stat'?mod:rule.uses);
    result.recovery=rule.rest||'long';
  }
  if (rule.activation) result.activation=rule.activation;
  if (rule.range) result.range=rule.range;
  if (rule.save) {result.save=rule.save;result.dc=8+pb+r.mods[rule.dcStat??stat];}
  if (rule.backlash) {result.save=rule.backlash;result.dc=13+pb;}
  if (roll) {
    const greater=r.feats.includes(name.startsWith('Aberrant Dragonmark')?'Greater Aberrant Mark':'Greater '+name);
    const scaled=roll==='intuition'?greater?'1d6':'1d4':roll.replace('pb',pb).replace('lv2',2*r.level);
    const [main,increase]=scaled.split('+');
    result.damage=increase?main.includes('d')?main+(mod>0?'+'+mod:mod<0?mod:''):String(Math.max(0,+main+mod)):main;
    result.damageType=rule.damage==='element'?pick(b,key+'.element')||'Elemental':rule.damage;
    if (name==='Aberrant Dragonmark (2024)'&&greater) result.recovery='short';
  }
  if (name==='Potent Dragonmark') notes.push('Mark spell slot · level '+Math.min(5,Math.ceil(r.level/2)));
  if (name==='Genie Magic') notes.push('Cast at level '+(r.level>=17?3:r.level>=11?2:1));
  if (name==='Tactical Combatant') add('Honed Instincts',{max:1,recovery:'short',damage:'1d6',damageType:'Check bonus',
    description:'Add this die to a failed ability check. Refresh it on initiative or after either rest.'},name);
  if (name==='Light Bringer') add('Sun’s Healing',{max:1,recovery:'short',activation:'bonus',
    description:'In sunlight, spend a Hit Die as a bonus action to restore HP equal to its roll.'},name);
  if (name==='Child of the Sea') notes.push('Hold breath · '+Math.max(1,2+r.mods[2])+' minutes');
  result.note=notes.filter(Boolean).join(' · ');
  return result;
}
