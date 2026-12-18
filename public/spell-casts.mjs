import {castEffect} from './creator/scaling.mjs';
import {classicSpellIndex} from './creator/classic.mjs';
import {findSpell} from './creator/spells.mjs';
import {parseDice,signed} from './dice-model.mjs';
import {modifier} from './sheet-details.mjs';
import {patronGrant} from './hemocraft.mjs';
import {slotPools} from './rest-rules.mjs';

// Apply class effects at casting time. A stored spell keeps its base dice,
// so changing a slot or the method of casting cannot compound the modifier.
const perTarget=new Set(['Mass Cure Wounds','Mass Healing Word','Prayer of Healing']);
const pulses=new Set(['Aura of Vitality','Healing Spirit']);
function originalHealing(sheet,spell){
  const m=spell.meta,known=(m.legacy&&classicSpellIndex.get(spell.name))||findSpell(spell.name);
  if(known?.level!==spell.level)return false;
  if(['Goodberry','Mass Heal'].includes(spell.name)&&!known.roll)return !m.damage;
  if(m.damageType!=='Healing'||known.type!=='Healing'||!known.roll)return false;
  if(!known.roll.endsWith('+'))return m.damage===known.roll;
  const ability=modifier(sheet.scores?.[m.ability-1]);
  return ability!=null&&m.damage===known.roll.slice(0,-1)+(ability?signed(ability):'');
}
function healingAmount(dice,bonus,maximize){
  const {count,sides,mod}=dice;
  if(!count||maximize)return String(count*sides+mod+bonus);
  return count+'d'+sides+(mod+bonus?signed(mod+bonus):'');
}
export function spellCastEffect(sheet,spell,level,slot=true,override){
  const m=spell.meta||{},name=spell.name;
  const base=castEffect(spell,level);
  if(override)return {formula:override,note:base.note};
  // An imported flat amount or a custom formula may already include bonuses.
  // In particular, scaling.mjs normally rebuilds Heal from a standard 70 HP.
  if(name==='Heal'&&m.damage&&m.damage!=='70')return {formula:m.damage,note:''};
  const classes=sheet.build?.classes;
  if(!m.managed||m.customized||!classes?.length||!spell.level||level<spell.level||level>9)return base;
  const path=(cls,sub)=>classes.find(c=>c.name===cls&&c.subclass===sub);
  const cleric=path('Cleric','Life Domain'),old=cleric?.edition===2014;
  const life=cleric?.level>=(old?1:3);
  const alchemist=path('Artificer','Alchemist')?.level>=5;
  const wildfire=path('Druid','Circle of Wildfire')?.level>=6;
  if(!life&&!alchemist&&!wildfire)return base;
  const disciple=life&&(old||slot),bonus=disciple?2+level:0;
  const notes=[base.note];
  // These spells roll damage, or use the target's Hit Dice. The healing
  // bonus belongs to the separate recovery, never to the damage roll.
  const split=['Life Transference','Wither and Bloom','Vampiric Touch','Enervation','Arcane Vigor'].includes(name)||
    name==='Conjure Celestial'&&!m.legacy;
  const self=['Vampiric Touch','Enervation','Arcane Vigor'].includes(name);
  if(!split&&!originalHealing(sheet,spell))return base;
  let formula=base.formula;
  if(disciple){
    const when=old?'':' on the casting turn';
    const who=perTarget.has(name)||name==='Mass Heal'?' per healed creature':'';
    notes.push('Disciple of Life +'+bonus+' HP'+who+when+(split?' for healing only':''));
    if(cleric.level>=6&&!self)
      notes.push('Blessed Healer · If you heal someone else, you regain '+bonus+' HP once');
  }
  if(name==='Mass Heal'){
    formula='700';
    notes.push('Divide the 700 HP first, then apply any bonus to each recipient');
  }else if(name==='Goodberry'){
    // The earlier ruling applies per berry. Revised berries can easily be
    // consumed on a later turn, when the slotted casting bonus has expired.
    formula=String(1+(old?bonus:0));
    notes.push(!old&&bonus?(1+bonus)+' HP per berry this turn, 1 HP later':'Per berry');
  }else if(!split){
    const dice=parseDice(formula);
    const supreme=life&&cleric.level>=17&&!!dice.count;
    formula=healingAmount(dice,bonus,supreme);
    if(supreme)notes.push('Supreme Healing · Maximum healing dice');
    if(pulses.has(name))notes.push(!old&&bonus?'Later turns · '+healingAmount(dice,0,supreme)+' HP':'Per healing pulse');
    if(name==='Regenerate')notes.push('Later turns · '+(1+(old?bonus:0))+' HP at the start of each turn');
    // Equipment used as a focus and a summoned spirit are choices at the
    // table. Show the conditional amount without assuming either is active.
    if(dice.count&&alchemist){
      const extra=Math.max(1,modifier(sheet.scores?.[3])??1);
      notes.push('Alchemical Savant · With Alchemist’s Supplies as focus, add '+extra+' to one healing roll ('+healingAmount(dice,bonus+extra,supreme)+')');
    }
    if(dice.count&&wildfire)notes.push('Enhanced Bond · With your Wildfire Spirit summoned, you can add 1d8 to one healing roll');
  }
  return {formula,note:notes.filter(Boolean).join(' · ')};
}

// A quick roll is for the base spell level. If a slot-free method changes
// the result, let the player choose it in Cast before displaying a total.
export function quickSpellRoll(sheet,spell,dice){
  const m=spell.meta||{};
  if(!m.managed||m.customized||m.damageType!=='Healing'||m.damage!==dice?.damage)return dice;
  const effect=spellCastEffect(sheet,spell,spell.level);
  if(effect.formula===m.damage)return dice;
  if(pulses.has(spell.name)||m.freeRef||m.atWill)
    return {...dice,damage:undefined,castHint:'Choose Cast for healing by level and casting method'};
  return {...dice,damage:effect.formula,castHint:'Level '+spell.level+' · '+effect.note};
}

// A spell in a ritual book is available for that purpose even if the
// character cannot spend a normal slot on it. Class learning takes priority
// when the same title also appears in a book or a granted list.
export function ritualAccess(sheet,spell){
  const m=spell?.meta;
  if(!m?.ritual||!spell.level)return {ritual:false,only:false};
  const b=sheet.build,c=b?.classes?.find(c=>c.name===m.source);
  const wizard=(b?.classes||sheet.details?.origins?.classes||[]).find(c=>c.name==='Wizard');
  const book=!!wizard?.book?.includes(spell.name);
  const old=c?c.edition===2014:b?b.settings?.rules==='2014':!!m.legacy;
  const secrets=b?.picks?.['Warlock.invocations']?.includes('Book of Ancient Secrets');
  const only=['Ritual Caster (2014)','Book of Ancient Secrets','Spirit Seeker','Spirit Walker'].includes(m.source)||
    old&&m.source==='Pact of the Tome'&&secrets||
    old&&m.source==='Pact of the Chain'&&spell.name==='Find Familiar';
  const prepared=!!(spell.prepared||m.granted||m.alwaysPrepared);
  const legacyRitual=['Bard','Cleric','Druid','Wizard','Artificer'].includes(m.source)||
    m.source==='Warlock'&&secrets||m.source==='Ritual Caster'||
    !b&&sheet.details?.features?.some(f=>/Ritual Casting|Ritual Adept/.test(f.name));
  const ritual=!!(book||only||prepared&&(!old||legacyRitual));
  return {ritual,only:!!(only||book&&!prepared),book};
}
export function canCast(sheet,spell){
  const m=spell.meta||{};
  return !!(spell.level&&(!m.managed||spell.prepared||m.granted||m.alwaysPrepared||ritualAccess(sheet,spell).ritual));
}
export function castingOptions(sheet,row){
  const spell=sheet.details?.spellbook?.[row],m=spell?.meta||{};
  if(!spell?.level)return {pools:[],variants:[]};
  const grant=patronGrant(sheet,row);
  const {ritual,only,book}=ritualAccess(sheet,spell);
  const features=sheet.details?.features||[],variants=[];
  const scaling=(sheet.build?.settings||sheet.details?.origins?.settings)?.scaling!==false;
  const pools=grant||only||!canCast(sheet,spell)?[]:slotPools(sheet).filter(s=>s.level>=spell.level&&s.max&&(s.level===spell.level||scaling||s.pact));
  function add(id,label,caption,feature,bonusTime=false){
    const level=id==='free'?feature?.meta?.castAt||m.castAt||spell.level:spell.level;
    const effect=spellCastEffect(sheet,spell,level,false,id==='free'&&feature?.meta?.castAt&&feature.meta.damage);
    const formula=effect.formula;
    const left=feature?Math.max(0,feature.max-(feature.uses||0)):null;
    const spend=feature?{action:'feature',row:features.indexOf(feature),name:feature.name,value:(feature.uses||0)+1}:null;
    const detail=[caption,feature&&left+' / '+feature.max+' available',bonusTime?'10 extra minutes':''].filter(Boolean).join(' · ');
    variants.push({id,label,level,formula,note:effect.note,detail,spend,enabled:left!==0});
  }
  if(!grant){
    const free=m.freeRef&&features.find(f=>f.meta?.ref===m.freeRef);
    if(free?.max)add('free','Cast without a slot',free.notes||free.name,free);
    if(m.atWill)add('will','Cast at will','No slot or use to spend');
    if(ritual){
      add('ritual','Cast as a ritual',book?'Read from spellbook':'No spell slot',null,true);
      for(const f of features){
        if(!f.max||!f.meta?.managed||f.meta.customized)continue;
        if(f.name==='Ritual Caster'||f.name==='Awakened Spellbook'&&book)
          add(f.name==='Ritual Caster'?'quick':'scribe','Quick ritual',f.name+' · Normal casting time',f);
      }
    }
  }
  return {pools,variants,scaling,grant,only};
}
