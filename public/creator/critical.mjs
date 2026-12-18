// Critical Role's free class and paths use their own progression in either ruleset.
// A chosen weapon is a plan. The short-rest counter records the actual activation.
import {mark} from '../beyond-sync.mjs';
import {catalogItem} from './armory.mjs';
import {gearIndex} from './gear.mjs';
import {mutagens,mutagenLoadout,doseLimit,formulaCount} from './mutagens.mjs';
import {bloodCurses,featTiers,lycanForm,rites,specialistProgress} from './specialists.mjs';

export const criticalPaths=['Gunslinger','Way of the Cobalt Soul','Oath of the Open Sea'];
export const hunterStyles={
  Archery:'Add 2 to attack rolls with ranged weapons.',
  Dueling:'Add 2 damage when wielding one melee weapon in one hand and no other weapon.',
  'Great Weapon Fighting':'When you wield a two-handed or versatile melee weapon in both hands, reroll each damage die showing 1 or 2 once. Keep the new result.',
  'Two-Weapon Fighting':'When fighting with two weapons, add your ability modifier to the second attack’s damage.',
};
const values=(b,k)=>b?.picks?.['Blood Hunter.'+k]||[];
const chosen=(b,k)=>values(b,k)[0];
const dice=c=>'1d'+specialistProgress['Blood Hunter'].hemocraft[c.level-1];
const pool=(max=1,recovery='long')=>({max:Math.max(1,max),recovery});
const effect=(damage,damageType,activation='other')=>({damage,damageType,activation});
const cost=(c,category)=>({...effect(dice(c),'Necrotic'),category});
const curseGrants={
  'Order of the Ghostslayer':[15,'Blood Curse of the Exorcist'],
  'Order of the Lycan':[18,'Blood Curse of the Howl'],
  'Order of the Mutant':[15,'Blood Curse of Corrosion'],
  'Order of the Profane Soul':[18,'Blood Curse of the Souleater'],
};
function bonusCurse(c) {
  const grant=curseGrants[c.subclass];
  return grant&&c.level>=grant[0]?grant[1]:'';
}
export const ritesAt=l=>Object.keys(rites).slice(0,l>=14?6:3).map(k=>'Rite of the '+k);
export function knownRites(b,c) {
  if(c.level<2)return [];
  const learned=values(b,'rites').filter(n=>ritesAt(c.level).includes(n)).slice(0,1+featTiers(c.level,7,14));
  if(c.level>=3&&c.subclass==='Order of the Ghostslayer')learned.push('Rite of the Dawn');
  return learned;
}
export function riteTargets(b,c) {
  const list=[],counts=new Map(),known=knownRites(b,c);
  if(!known.length)return list;
  function target(name){
    const base=name.trim().slice(0,72),id=base.toLowerCase(),n=(counts.get(id)||0)+1;
    counts.set(id,n);
    const label=base+(n>1?' #'+n:''),key='rite-'+mark([id,n]);
    const rite=chosen(b,key);
    list.push({key,label,rite:known.includes(rite)?rite:''});
    return !!rite;
  }
  if(lycanForm(b))target('Unarmed Strike');
  for(const item of b.items||[]){
    const rule=gearIndex.get(catalogItem(item.catalog)?.base||item.name);
    if(!rule?.die||rule.attackOnly)continue;
    // Keep two slots handy for paired weapons. Expand a stack on demand
    // so even a very large quantity leaves other weapons accessible.
    for(let i=0;i<item.quantity;i++)if(!target(item.name)&&i>=1)break;
  }
  return list;
}
export const doseCount=c=>doseLimit(c.level);
const cursePower=(name,die,dc,mod)=>{
  const change={
    'Blood Curse of Binding':{save:'strength',dc},
    'Blood Curse of Bloated Agony':{save:'constitution',dc,damage:'1d8',damageType:'Necrotic',note:'Save only when amplified.'},
    'Blood Curse of Corrosion':{save:'constitution',dc,damage:'4d6',damageType:'Necrotic',note:'Damage only when amplified.'},
    'Blood Curse of the Exorcist':{save:'wisdom',dc,damage:'3d6',damageType:'Psychic',note:'Damage and save only when amplified.'},
    'Blood Curse of Exposure':{activation:'reaction'},
    'Blood Curse of the Eyeless':effect(die,'Attack penalty','reaction'),
    'Blood Curse of the Fallen Puppet':{activation:'reaction',note:'Amplified attack +'+mod+'.'},
    'Blood Curse of the Howl':{activation:'action',save:'wisdom',dc,range:'30 ft. or 60 ft. amplified'},
    'Blood Curse of the Marked':effect(die,'Rite damage','bonus'),
    'Blood Curse of the Souleater':{activation:'reaction'},
  }[name];
  return {category:'Blood curse',range:'30 ft.',activation:'bonus',...change,
    note:['Spend 1 Blood Maledict.',change?.note].filter(Boolean).join(' ')};
};
function focus(b,die,mod,pb){
  const patron=chosen(b,'patron');
  const power={
    Archfey:{note:'A rite hit lights up the target. It loses the benefits of cover and invisibility through your next turn.'},
    Celestial:{...effect(die+'+'+mod,'Healing','bonus'),range:'60 ft.',note:'Spend 1 Blood Maledict to heal one creature you see.'},
    Fathomless:{note:'Breathe underwater. Once per turn a rite hit can slow the target by 10 ft. until your next turn starts.'},
    Fiend:{note:'On a 1 or 2 for extra Rite of the Flame damage, reroll that die and keep either result.'},
    Genie:{activation:'bonus',duration:mod+' rounds',note:'Spend 1 Blood Maledict to fly at 30 ft. for '+mod+' rounds.'},
    'Great Old One':{range:'10 ft.',note:'A critical hit frightens the target and creatures you choose within 10 ft. of it through your next turn.'},
    Hexblade:{...effect(String(pb),'Extra damage'),note:'After a successful curse, add this damage on your next hit against that target before the curse ends.'},
    Undead:{activation:'reaction',note:'Halve incoming necrotic damage. An active rite also changes your appearance to reflect your patron.'},
    Undying:{...effect(die,'Healing'),note:'Heal yourself when you bring a hostile creature of sufficient threat to 0 HP.'},
  };
  return Object.hasOwn(power,patron)?{...power[patron],note:patron+' · While a rite is active · '+power[patron].note}:{};
}
export function criticalPower(c,name,r,b){
  const level=c.level,[,dex,con,,wis,cha]=r.mods;
  if(c.name==='Blood Hunter'){
    const die=dice(c),bonus=r.mods[r.bloodStat],mod=Math.max(1,bonus),dc=8+r.pb+bonus;
    if(name.startsWith('Blood Curse of '))return cursePower(name,die,dc,mod);
    if(name.startsWith('Rite of the '))return {...effect(die,rites[name.split(' ').pop()]),category:'Rite damage',
      note:'On hit with an active rite.'+(name==='Rite of the Dawn'?' Roll twice against undead.':'')};
    switch(name){
      case 'Hunter’s Bane':return {note:'Hemocraft DC '+dc+' · '+die+' · '+(r.bloodStat===4?'Wisdom':'Intelligence')};
      case 'Blood Maledict':return {...pool(1+featTiers(level,6,13,17)+Number(level>=3&&c.subclass==='Order of the Ghostslayer'),'short'),
        note:['Amplify separately before the effect.',bonusCurse(c),
          level>=3&&c.subclass==='Order of the Profane Soul'&&['Celestial','Genie'].includes(chosen(b,'patron'))?'Rite Focus':''].filter(Boolean).join(' · ')};
      case 'Crimson Rite':return {...cost(c,'Rite activation'),activation:'bonus',note:'Use a weapon’s activation counter if assigned. Pay only once per activation.'};
      case 'Brand of Castigation':return {...pool(1,'short'),...effect(String((level>=13?2:1)*mod),'Psychic'),note:'Spend a use to apply the brand. Its damage can trigger repeatedly.'};
      case 'Dark Augmentation':return {note:'Speed +5 ft. · STR, DEX and CON saves +'+mod};
      case 'Brand of Tethering':return {...effect('4d6','Psychic'),save:'wisdom',dc};
      case 'Aether Walk':return {...pool(level>=15?2:1,'short'),...effect('1d10','Force'),duration:mod+' rounds',note:'Start of your turn · '+mod+' rounds · Damage only if you end a turn inside an object.'};
      case 'Brand of Sundering':return effect(die,'Rite damage');
      case 'Hybrid Transformation':return {...(level<18?pool(level>=11?2:1,'short'):{}),activation:'bonus',
        duration:level>=18?'Until reverted':'1 hour',note:(level>=18?'At will':'Up to 1 hour')+' · Change form in the class builder.'};
      case 'Advanced Transformation':return {...effect(String(Math.max(1,1+con)),'Healing'),note:'Hybrid only · Start of turn before bloodlust · From 1 HP to below half.'};
      case 'Mutagencraft':return {...pool(doseCount(c),'short'),activation:'bonus',note:'Spend 1 per prepared dose.',
        description:'After a short or long rest, prepare new doses from your formulas. Only you can benefit from them. Drink one as a bonus action. Your next rest ends ongoing effects and spoils unused doses.'};
      case 'Formulas':return {note:formulaCount(level)+' known · Replace one formula when learning a new one.'};
      case 'Strange Metabolism':return {...pool(),activation:'bonus',duration:'1 minute',
        note:'Ignore one active side effect. Its benefit continues.'};
      case 'Brand of Axiom':return {save:'wisdom',dc};
      case 'Exalted Mutation':return {...pool(mod),activation:'bonus',note:'Exchange one active mutagen for a known formula without spending a dose.'};
      case 'Pact Magic':return {note:'Learn Warlock spells. You may exchange one known spell when gaining a Blood Hunter level.'};
      case 'Rite Focus':return focus(b,die,mod,r.pb);
      case 'Mystic Frenzy':return {activation:'bonus'};
      case 'Revealed Arcana':return {...pool(),note:'Also spend a Pact Magic slot.'};
      case 'Unsealed Arcana':return {...pool(),note:'Cast without a spell slot.'};
    }
  }
  if(c.subclass==='Gunslinger'){
    if(name==='Adept Marksman')return {...pool(wis,'short'),note:'Grit points · Trick Shot DC '+(8+r.pb+dex)+' · Recover 1 on a firearm '+(level>=18?'19–20':'20')+' or a qualifying kill.'};
    if(name==='Rapid Repair')return {activation:'bonus',note:'Spend 1 grit.'};
    if(name==='Lightning Reload')return {activation:'bonus'};
  }
  if(c.subclass==='Way of the Cobalt Soul'){
    const spend=n=>'Spend '+n+(c.edition===2014?' ki':' Focus')+'.';
    if(name==='Extract Aspects')return {activation:'reaction',note:'Counterattack after an analyzed foe misses you.'};
    if(name==='Extort Truth')return {activation:'other',save:'charisma',dc:8+r.pb+wis,duration:'10 minutes',note:spend(1)};
    if(name==='Mind of Mercury')return {activation:'reaction',note:spend(1)};
    if(name==='Debilitating Barrage')return {activation:'other',duration:'1 minute',note:spend(3)};
  }
  if(c.subclass==='Oath of the Open Sea'){
    const channel={note:'Spend 1 Channel Divinity.'};
    if(name==='Marine Layer')return {...channel,activation:'action',range:'20 ft. radius',duration:'10 minutes'};
    if(name==='Fury of the Tides')return {...channel,...effect(String(Math.max(0,cha)),'Bludgeoning','bonus'),duration:'1 minute'};
    if(name==='Aura of Liberation')return {range:(level>=18?30:10)+' ft. radius',note:(level>=18?30:10)+' ft. radius'};
    if(name==='Stormy Waters')return {...effect('1d12','Bludgeoning','reaction'),save:'strength',dc:8+r.pb+cha+(b?.dcBonus||0)+(r.effects?.spellDc||0)};
    if(name==='Mythic Swashbuckler')return {...pool(),activation:'action',duration:'1 minute'};
  }
}
export function criticalActions(c,b,r,add){
  if(c.name==='Fighter'&&c.level>=3&&c.subclass==='Gunslinger'){
    for(const name of b.picks['Fighter.shots']||[]){
      const save=name==='Dazing Shot'?'constitution':['Disarming Shot','Forceful Shot','Winging Shot'].includes(name)?'strength':'';
      add(name,{category:'Trick shot',activation:'other',note:'Spend '+(name==='Violent Shot'?'1 or more':'1')+' grit before rolling.',
        ...(save?{save,dc:8+r.pb+r.mods[1]}:{})},'Adept Marksman');
    }
  }
  if(c.name!=='Blood Hunter')return;
  const die=dice(c);
  const amplify={...cost(c,'Curse amplification'),description:'Choose whether to amplify before the curse takes effect. Roll this cost only when amplifying.',
    note:'Take the roll as unavoidable necrotic damage before applying the curse.'};
  add('Amplify Blood Curse',amplify,'Blood Maledict');
  for(const name of values(b,'curses'))if(bloodCurses.includes(name))add(name,criticalPower(c,name,r,b),'Blood Maledict');
  if(bonusCurse(c)==='Blood Curse of the Souleater')add('Amplify · Souleater',{...amplify,...pool(),
    description:'Use this cost roll for Souleater. Also restore one expended Pact Magic slot.'},'Blood Maledict');
  for(const name of knownRites(b,c))add(name,criticalPower(c,name,r,b),'Crimson Rite');
  for(const {label,rite} of riteTargets(b,c))if(rite){
    add('Activate · '+rite+' · '+label,{...pool(1,'short'),...cost(c,'Rite activation'),base:label,properties:rite,
      activation:'bonus',description:'Hold the weapon and pay the roll as unavoidable necrotic damage. Mark the use while active. A rest ends the rite.',
      note:'One marked use means active · Add '+die+' '+rites[rite.split(' ').pop()]+' on each hit.'},'Crimson Rite');
  }
  if(r.form){
    add('Bloodlust',{save:'wisdom',dc:8,activation:'other',description:'Start below half HP after regeneration. Fail the save to rush the nearest creature and attack it. Break ties randomly. Concentration or an effect blocking concentration means automatic failure.'},'Hybrid Transformation');
    add('Predatory Strikes',{activation:'bonus',description:'After an Attack action that includes an unarmed strike, you can make another unarmed strike as a bonus action. Your strikes share one rite.'},'Hybrid Transformation');
  }
  if(c.level>=3&&c.subclass==='Order of the Mutant'){
    const {known,prepared}=mutagenLoadout(b);
    for(const name of known){
      const n=prepared.filter(x=>x===name).length,rule=mutagens[name];
      add('Mutagen · '+name,{category:'Mutagen',activation:'bonus',duration:rule.duration,
        description:rule.benefit+' '+rule.sideEffect,
        note:n?'Prepared ×'+n+' · Spend 1 Mutagencraft per dose.':'Known formula · Prepare at a rest.',
        ...(name==='Reconstruction'?effect(String(r.pb),'Healing','bonus'):{})},'Mutagencraft');
      if(name==='Vermillion'&&(n||c.level>=18))add('Vermillion · Extra Maledict',{...pool(1,'short'),
        description:'While Vermillion is active, spend this extra use on a blood curse. Death saves have disadvantage while it lasts.'},'Mutagencraft');
    }
    add('Flush Mutagens',{activation:'action',description:'End every active mutagen, including its side effect.'},'Mutagencraft');
  }
}
