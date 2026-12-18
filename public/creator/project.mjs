import {normalizeMutations} from '../mutagen-state.mjs';
import {potentDomain} from './original-paths.mjs';
import {includeCopies} from './library-records.mjs';
import {opted} from './optional-classes.mjs';
import {classic,modernLevel,classicLevel,classicSpellIndex} from './classic.mjs';
import {core,stats,skills} from './catalog.mjs';
import {levelOf,pick,many,step,trainedWeapon,featsOf} from './choices.mjs';
import {spellIndex,canonicalSpell} from './spells.mjs';
import {ancestryFor,innateCast} from './ancestries.mjs';
import {castingStat,pathLevel,pactFor,invocationsOf} from './choices.mjs';
import {hemocraftStat,featTiers} from './specialists.mjs';
import {generatedFeatures,refFor,keyFor,checkEffects,otherPower} from './features.mjs';
import {derive,itemRule,lookup,statMod} from './mechanics.mjs';
import {catalogItem,catalogMeta,entryFor} from './armory.mjs';
import {containerMeta,containerRule,storageWeight} from '../container-load.mjs';
import {gearBenefits,equipmentChecks} from './gear-effects.mjs';
import {draftFrom,normalizeChoices,carriedItems} from './draft.mjs';
import {savedBuild,storyKeys} from './schema.mjs';
import {builderError} from './review.mjs';
import {detailError,checks} from '../sheet-details.mjs';
import {backgroundForBuilder} from '../sheet-background.mjs';
import {attackError} from '../sheet-attacks.mjs';
import {signed} from '../dice-model.mjs';
import {asAttack,hasRoll,refreshBonuses} from '../sheet-links.mjs';
import {reconcileBags} from '../coin-model.mjs';
import {hitPools,diceText,slotPools} from '../rest-rules.mjs';

const compact=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''));
const dice=(d,n=0)=>!d?'':d.includes('d')?d+(n?signed(n):''):String(Math.max(0,+d+n));
const joined=(...values)=>[...new Set(values.flat().filter(Boolean))].join(' · ');
const mode=time=>time==='Action'?'action':time==='Bonus Action'?'bonus':time==='Reaction'?'reaction':'other';
const textParts=s=>String(s||'').split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);
const manual=(r)=>r.meta?.customized||!r.meta?.catalog&&r.meta?.ref?.startsWith('local-');

function equippedRows(b,r,sheet) {
  const sources=sheet.details?.inventory||[],seen=new Set(sources.map(i=>i.meta?.ref));
  return b.items.map((item,index)=>{
    const prior=sources[item.from],g=itemRule(item,sheet);
    const row={...prior,name:item.name.trim(),quantity:item.quantity,equipped:item.equipped,attuned:item.attuned,notes:item.notes};
    const catalog=catalogItem(item.catalog);
    const m=row.meta={...(catalog?catalogMeta(catalog):{}),...prior?.meta};
    if (!m.ref) {
      let n=index;
      do { m.ref=refFor('gear',item.name+' '+n++); } while (seen.has(m.ref));
      seen.add(m.ref);
    }
    if(item.craft)m.craft=item.craft;else delete m.craft;
    if (!m.kind) m.kind='item';
    const storage=containerRule(m.catalog,m.base||prior?.name||item.name,m.legacy??(b.settings.rules==='2014'));
    if (m.isContainer==null&&!m.customized)Object.assign(m,containerMeta(storage));
    if (item.weight!=null) m.weight=item.weight;
    else if(catalog)m.weight=catalog.weight;
    else delete m.weight;
    if(storage?.fixed!=null)m.weight=storageWeight(m.weight,storage,m);
    if (prior?.name!==row.name&&prior) {m.base??=prior.name;if(!catalog)m.customized=true;}
    if (!g?.die || manual(row)&&m.kind!=='weapon') return row;
    const monkRule=b.classes.find(c=>c.name==='Monk');
    const monk=monkRule&&!r.armor&&!r.shield&&(classic(monkRule)?
      (!g.ranged&&g.group.startsWith('Simple')&&!/Heavy|Two-Handed/.test(g.traits)||g.name==='Shortsword'||
        opted(b,monkRule,'Dedicated Weapon')&&pick(b,'Monk.dedicated')===g.name):!g.ranged&&(g.group.startsWith('Simple')||g.traits.includes('Light')));
    const finesse=g.traits.includes('Finesse')||g.name==='Double-Bladed Scimitar'&&r.feats.includes('Revenant Blade');
    const physical=(monk||finesse)&&r.mods[1]>r.mods[0]?1:g.ranged&&!g.traits.includes('Finesse')?1:0;
    const song=r.song&&pathLevel(b,'Bladesinger')&&trainedWeapon(b,g);
    const stat=pathLevel(b,'The Hexblade')&&pick(b,'Warlock.hex')===g.name?5:
      (song||pathLevel(b,'Battle Smith')&&m.magic)&&r.mods[3]>r.mods[physical]?3:physical;
    const bow=r.effects.archery&&['Longbow','Shortbow'].includes(g.name);
    const ability=r.mods[stat],proficient=bow||trainedWeapon(b,g);
    const mastery=b.classes.some(c=>c.masteries.includes(g.name))||featsOf(b).some(f=>f.name==='Weapon Master'&&pick(b,f.key+'.mastery')===g.name);
    const archery=g.ranged&&r.feats.includes('Archery')?2:0;
    const enchantment=g.enchantment||0;
    const priorAbility=statMod(sheet.scores?.[stat]??10);
    const existing=prior&&m.kind==='weapon'&&!m.managed;
    // Keep imported and hand-edited dice, magic, and notes. Rebase a normal
    // ability calculation by its delta rather than rebuilding the weapon.
    if (manual(row)||existing) {
      if (m.stat==null && m.hit!=null) m.hit+=ability-priorAbility+(proficient?r.pb-(sheet.proficiency??r.pb):0);
      if (m.damage&&/^\d+d\d+([+-]\d+)?$/.test(m.damage)&&ability!==priorAbility) {
        const [base,mod]=m.damage.split(/(?=[+-])/);
        if (base===g.die) m.damage=dice(base,Number(mod||0)+ability-priorAbility);
      }
      if (mastery) m.mastery=true;
      return row;
    }
    const martial=monk?step(b.classes.find(c=>c.name==='Monk'),'martial'):0;
    const die=martial>Number(g.die.split('d')[1])?'1d'+martial:g.die;
    const dueling=r.feats.includes('Dueling')&&!g.ranged&&!g.traits.includes('Two-Handed')&&item.equipped&&
      r.worn.filter(w=>w.die).length===1?2:0;
    Object.assign(m,{kind:'weapon',managed:true,activation:'action',mode:g.ranged?'ranged':'melee',range:g.range,
      proficient,stat:stat+1,bonus:archery+enchantment,hit:ability+(proficient?r.pb:0)+archery+enchantment,damage:dice(die,ability+dueling+enchantment+(bow?2:0)+(g.ranged?0:featTiers(r.form,3,11,18))),damageType:g.type,
      mastery,autoEquip:true});
    if(g.attackOnly){delete m.damage;delete m.damageType;}
    const note=joined(g.group,g.traits,mastery?g.mastery:'',r.feats.includes('Great Weapon Fighting')&&
      /Two-Handed|Versatile/.test(g.traits)?'Great Weapon Fighting':'');
    if (!item.notes || prior?.meta?.managed&&!prior.meta.customized&&prior.notes===item.notes&&
        /^(Simple|Martial) (Melee|Ranged)/.test(item.notes)) row.notes=note;
    return row;
  });
}
function unarmed(b,r) {
  const monk=b.classes.find(c=>c.name==='Monk'),active=monk&&!r.armor&&!r.shield;
  const dance=pathLevel(b,'College of Dance')&&!r.armor&&!r.shield?b.classes.find(c=>c.name==='Bard'):null;
  const stat=(active||dance||r.form)&&r.mods[1]>r.mods[0]?1:0,mod=r.mods[stat],wraps=r.effects.wraps||0;
  const [size=0,type='Bludgeoning']=ancestryFor(b)?.natural||(r.feats.includes('Dragon Hide')?[4,'Slashing']:[]);
  const style=r.feats.includes('Unarmed Fighting')?(r.shield||r.worn.some(w=>w.die)?6:8):0;
  const claw=r.form>=11?8:r.form?6:0,feral=featTiers(r.form,3,11,18),toHit=featTiers(r.form,7,11,18);
  const sides=Math.max(size,style,claw,active?step(monk,'martial'):0,dance?step(dance,'bardic'):0,r.feats.includes('Tavern Brawler')||r.feats.includes('Tavern Brawler (2014)')?4:0);
  return {name:'Unarmed Strike',hit:mod+r.pb+toHit+wraps,dc:null,range:'5 ft.',notes:r.form?'Predatory Strikes · Hybrid form':'',
    damage:sides?dice('1d'+sides,mod+feral+wraps):String(Math.max(1,1+mod+wraps)),
    meta:{ref:'unarmed',managed:true,kind:'unarmed',mode:'melee',activation:'action',damageType:claw&&sides===claw?pick(b,'Blood Hunter.claws')||'Bludgeoning':type,stat:stat+1,proficient:true,...(toHit+wraps?{bonus:toHit+wraps}:{})}};
}
// An Equip or Attune click must not rebuild spell lists, change notes or
// refill counters. Compute the difference on the live record. Imported sheets
// already include effects of Beyond gear, so apply only the difference between
// the two loadouts. Preserve unmodified scores until the last bonus leaves.
export function updateEquipment(sheet,b,changedRef,prior=derive(b,sheet),temporary) {
  const d=sheet.details,old=b.items;
  b.items=carriedItems(sheet);
  const updated=changedRef&&b.items.find(item=>d.inventory[item.from]?.meta?.ref===changedRef);
  const rule=updated?.equipped&&itemRule(updated,sheet);
  if (rule?.ac) for (const item of b.items) {
    const other=itemRule(item,sheet);
    if (item!==updated&&item.equipped&&other?.ac&&(other.group==='Shield')===(rule.group==='Shield')) {
      item.equipped=false;
      d.inventory[item.from].equipped=false;
    }
  }
  const r=derive(b,sheet,temporary),before=prior.effects,after=r.effects;
  const built=!!sheet.build;
  const change=(object,k,diff,minimum=-999)=>{
    if(diff&&Number.isInteger(object[k]))object[k]=Math.max(minimum,object[k]+diff);
  };
  if(built){
    sheet.ac=r.ac;
    sheet.speed=r.speedText;
  }else{
    change(sheet,'ac',r.ac-prior.ac,0);
    if(r.speed!==prior.speed&&typeof sheet.speed==='string')sheet.speed=sheet.speed.replace(/^\d+/,String(r.speed));
    const extra=r.speedText.split(', ').slice(1),was=prior.speedText.split(', ').slice(1);
    if(sheet.speed&&(extra.length||was.length)){
      const custom=sheet.speed.split(', ').filter(v=>!was.includes(v));
      sheet.speed=[...new Set([...custom,...extra])].join(', ');
    }
  }
  const mergeList=(key,current,previous)=>{
    const original=textParts(d[key]).filter(k=>!previous.includes(k));
    const next=[...new Set([...original,...current.filter(k=>built||!previous.includes(k)||textParts(d[key]).includes(k))])].join(', ');
    if(next||d[key]!=null)d[key]=next;
  };
  if(r.defenses.join()!==prior.defenses.join())mergeList('defenses',r.defenses,prior.defenses);
  if(r.senses.join()!==prior.senses.join())mergeList('senses',r.senses,prior.senses);
  if(!built&&sheet.scores){
    if(after.floor.some(Boolean)||after.increase.some(Boolean))d.gearScores??=sheet.scores.slice();
    else delete d.gearScores;
  }
  const scoresChanged=r.scores.some((score,i)=>score!==prior.scores[i]);
  const beforeScores=sheet.scores;
  if(scoresChanged&&sheet.scores)sheet.scores=r.scores;
  change(sheet,'proficiency',r.pb-prior.pb,1);
  change(sheet,'passive',r.passive-prior.passive,0);
  change(sheet,'initiativeBonus',r.initiative-prior.initiative);
  const hp=r.health.max-prior.health.max;
  if(hp&&sheet.maxHp){
    const was=sheet.maxHp;
    change(sheet,'maxHp',hp,1);
    change(d,'restMax',hp,1);
    if(sheet.resources?.hp)sheet.resources.hp=Math.min(sheet.maxHp,Math.max(1,sheet.resources.hp+sheet.maxHp-was));
  }
  function bonus(list,key,delta){
    if(!delta)return;
    const checks=d[list]??={},row=checks[key]??={rank:0};
    row.bonus=(row.bonus||0)+delta;
  }
  if(built&&b.classes.length){
    Object.assign(d,checksFor(b,r,{...sheet,scores:beforeScores},{...b,items:old,ranks:prior.ranks}));
  }else{
    for(const key of Object.keys(checks.saves))bonus('saves',key,after.saves-before.saves);
    for(const key of skills)bonus('skills',key,after.checks-before.checks+(after.skillBonus||0)-(before.skillBonus||0)+(after.skills[key]||0)-(before.skills[key]||0));
  }
  const castDiff=after.spellAttack-before.spellAttack,dcDiff=after.spellDc-before.spellDc;
  change(d,'spellAttack',r.spellAttack==null?castDiff:r.spellAttack-prior.spellAttack);
  change(d,'spellDc',r.spellDc==null?dcDiff:r.spellDc-prior.spellDc);
  for(const entry of d.spellbook||[]){
    const m=entry.meta;
    if(!m||m.customized)continue;
    if(m.hit!=null&&castDiff){
      if(m.stat)m.bonus=(m.bonus||0)+castDiff;
      else m.hit+=castDiff;
    }
    const attr=m.ability||m.stat;
    const diff=dcDiff+(attr?r.mods[attr-1]-prior.mods[attr-1]+r.pb-prior.pb:0);
    if(m.dc!=null&&diff)m.dc+=diff;
    if(m.ref&&(diff||castDiff)){
      const a=sheet.attacks?.findIndex(a=>a.meta?.ref===m.ref);
      if(a>=0)sheet.attacks[a]=asAttack(entry);
    }
  }
  if(built)d.rollSources=checkEffects(b,r,d.inventory,sheet);
  else {
    const refs=new Set(d.inventory.filter(row=>row.meta?.catalog&&row.meta.managed).map(row=>row.meta.ref));
    const kept=(d.rollSources||[]).filter(s=>!s.item||!refs.has(s.item)&&d.inventory.some(i=>i.meta?.ref===s.item));
    const next=[...kept,...equipmentChecks(d.inventory).filter(e=>!kept.some(s=>s.item===e.item&&s.name===e.name&&s.mode===e.mode))].slice(0,120);
    if(next.length||d.rollSources)d.rollSources=next;
  }
  // Beyond supplies computed weapon rolls, sometimes with a custom magic
  // bonus and name. Shift the ability component without guessing the base
  // weapon or overwriting its die, its notes, or a hand-entered fixed hit.
  const wrapDelta=(after.wraps||0)-(before.wraps||0);
  if(scoresChanged||r.pb!==prior.pb||wrapDelta){
    for(const entry of d.inventory||[]){
      const m=entry.meta;
      if(m?.kind!=='weapon'||!m.ability||m.stat||m.managed||!m.ref?.startsWith('gear-'))continue;
      const diff=r.mods[m.ability-1]-prior.mods[m.ability-1];
      if(m.hit!=null)m.hit+=diff+(m.proficient?r.pb-prior.pb:0);
      if(diff&&m.damage&&/^\d+d\d+([+-]\d+)?$/.test(m.damage)){
        const [base,mod]=m.damage.split(/(?=[+-])/);
        m.damage=dice(base,Number(mod||0)+diff);
      }
      const index=sheet.attacks?.findIndex(a=>a.meta?.ref===m.ref);
      if(index>=0)sheet.attacks[index]=asAttack(entry);
    }
    const fist=sheet.attacks?.find(a=>a.meta?.ref==='unarmed'&&a.meta.ability===1&&!a.meta.customized);
    if(fist){
      const diff=r.mods[0]-prior.mods[0]+wrapDelta;
      if(fist.hit!=null)fist.hit+=diff+r.pb-prior.pb;
      if(/^\d+$/.test(fist.damage)){
        const boost=Number(fist.damage)-Math.max(1,1+prior.mods[0]);
        fist.damage=String(Math.max(1,1+r.mods[0]+boost+wrapDelta));
      }
    }
  }
  const rows=equippedRows(b,r,sheet);
  for (const [i,item] of rows.entries()) {
    if ((!built&&!item.meta?.catalog)||!item.meta?.managed||item.meta.kind!=='weapon'||manual(item)) continue;
    d.inventory[i]=item;
    const index=sheet.attacks?.findIndex(a=>a.meta?.ref===item.meta.ref);
    if (index>=0) sheet.attacks[index]=asAttack(item);
  }
  const fist=sheet.attacks?.findIndex(a=>a.meta?.kind==='unarmed'&&!manual(a));
  if (built&&fist>=0) sheet.attacks[fist]=unarmed(b,r);
  const blade=r=>r.worn?.some(w=>w.name==='Double-Bladed Scimitar');
  if(built&&b.classes.length&&(scoresChanged||castDiff||dcDiff||prior.pb!==r.pb||
      prior.attuned!==r.attuned||blade(r)||blade(prior)))refreshEquipmentPowers(sheet,b,old,prior,r,temporary);
  refreshBonuses(sheet);
  return r;
}
// Recompute only managed powers affected by a change in equipment. Retain
// resource use, custom notes, manual pins and independently edited rows.
function refreshEquipmentPowers(sheet,b,old,prior,r,temporary){
  const before=generatedFeatures({...b,items:old},prior).all;
  const after=generatedFeatures(b,r).all;
  const byRef=rows=>new Map(rows.map(f=>[f.meta.ref,f]));
  const known=byRef(before),updated=byRef(after);
  const d=sheet.details,features=d.features??=[];
  const blade=f=>f?.meta?.source==='Double-Bladed Scimitar';
  for(let i=features.length-1;i>=0;i--){
    const entry=features[i],m=entry.meta;
    if(!m?.managed||manual(entry))continue;
    const was=known.get(m.ref),now=updated.get(m.ref);
    const pin=sheet.attacks?.findIndex(a=>a.meta?.ref===m.ref)??-1;
    if(!now&&blade(was)){
      if(pin>=0)sheet.attacks.splice(pin,1);
      features.splice(i,1);
      continue;
    }
    if(!was||!now)continue;
    for(const k of ['hit','damage','stat','ability','dc','recovery','shortRecover','shortMinimum']){
      if(was.meta[k]===now.meta[k]||m[k]!==was.meta[k])continue;
      if(now.meta[k]==null)delete m[k];else m[k]=now.meta[k];
    }
    if(entry.notes===was.notes&&was.notes!==now.notes){
      if(now.notes)entry.notes=now.notes;else delete entry.notes;
    }
    if(!temporary&&entry.max===was.max&&now.max!=null&&now.max!==was.max){
      entry.max=now.max;
      entry.uses=Math.min(entry.uses||0,now.max);
    }
    if(pin>=0)sheet.attacks[pin]=asAttack(entry);
  }
  for(const entry of after.filter(blade)){
    if(features.some(f=>f.meta?.ref===entry.meta.ref||f.name===entry.name))continue;
    features.push(entry);
    if(!sheet.attacks?.some(a=>a.meta?.ref===entry.meta.ref))(sheet.attacks??=[]).push(asAttack(entry));
  }
}
function features(b,r,sheet) {
  const old=sheet.details?.features||[],generated=generatedFeatures(b,r);
  const stored=pick(b,'Artificer.stored');
  const artificer=b.classes.find(c=>c.name==='Artificer'&&c.level>=11);
  const device=artificer&&stored&&generated.all.find(f=>f.name==='Spell-Storing Item');
  if(device){
    const s=classic(artificer)&&classicSpellIndex.get(stored)||spellIndex.get(stored);
    if(s&&s.level>=1&&s.level<=(classic(artificer)?2:3)){
      const formula=spellFormula(s,r.level,r.mods[3],b,'Artificer'),m=device.meta;
      if(formula)m.damage=formula;
      if(s.type)m.damageType=s.type;
      if(s.save)Object.assign(m,{save:s.save,dc:8+r.mods[3]+r.pb+b.dcBonus+r.effects.spellDc});
      if(s.attack)Object.assign(m,{mode:s.attack,stat:4,proficient:true,bonus:b.castBonus+r.effects.spellAttack,
        hit:r.mods[3]+r.pb+b.castBonus+r.effects.spellAttack});
      if(s.range)m.range=s.range;
      device.notes=[stored,'Level '+s.level,s.concentration?'Concentration':'',s.duration,'Use the item’s counter instead of a slot.'].filter(Boolean).join(' · ');
    }
  }
  const remaining=new Set(old);
  const before=sheet.build?generatedFeatures(sheet.build,derive({...sheet.build,items:b.items,coins:b.coins},sheet)).all:[];
  const replace=new Set(before.map(f=>keyFor(f.name)));
  const rows=generated.all.map(f=>{
    const alt=f.name==='Lay On Hands'?'Lay On Hands: Healing Pool':f.name==='Large Form'?'Activate Large Form':'';
    const sameName=old.find(o=>keyFor(otherPower(o.name))===keyFor(f.name))||
      old.find(o=>o.meta?.legacy&&!o.meta.managed&&o.name+' (2014)'===f.name);
    const priorPool=!sameName?.max&&(f.name==='Adept Marksman'?old.find(o=>/^(?:Grit|Grit Points)$/i.test(o.name)&&o.max):
      f.name==='Unsealed Arcana'?old.find(o=>o.meta?.managed&&o.notes==='Unsealed Arcana'&&o.name.endsWith(' · Free cast')):null);
    const similar=priorPool||old.find(o=>o.meta?.ref===f.meta.ref)||old.find(o=>alt&&o.name===alt)||sameName;
    if (!similar||!remaining.has(similar)) return f;
    remaining.delete(similar);
    if (manual(similar)) {
      if (similar.meta.ref) f.meta.ref=similar.meta.ref;
      return similar;
    }
    // The exported trait can sit beside a differently named action carrying
    // the actual counter. Fold its text into the playable row just once.
    if ((alt||priorPool)&&sameName&&sameName!==similar&&!manual(sameName)&&!sameName.meta?.ref) {
      remaining.delete(sameName);
      f.meta={...sameName.meta,...f.meta};
    }
    if (similar.meta?.ref) f.meta.ref=similar.meta.ref;
    if (similar.meta?.source&&!f.meta.source) f.meta.source=similar.meta.source;
    if (similar.meta?.book) f.meta.book=similar.meta.book;
    if (similar.meta?.legacy&&!similar.meta?.managed) f.meta.legacy=true;
    const imported=similar.meta?.ref&&!similar.meta.ref.startsWith('build-');
    if (similar.meta?.description&&(imported||!similar.meta.managed)) f.meta.description=similar.meta.description;
    if (f.max!=null) {
      const old=similar.uses||0;
      f.uses=f.meta.restValue!=null&&similar.max!=null?Math.max(0,f.max-(similar.max-old)):Math.min(f.max,old);
    }
    if (similar.meta&&(!similar.meta.managed||imported)) {
      f.meta={...similar.meta,...f.meta};
      if (!f.notes&&similar.notes) f.notes=similar.notes;
      if (similar.max!=null&&f.max==null) {f.max=similar.max;f.uses=similar.uses??0;}
    }
    return f;
  });
  const retained=[...remaining].filter(f=>manual(f)||(!f.meta?.managed&&!replace.has(keyFor(f.name))&&
    !(f.name==='Lay On Hands'&&rows.some(x=>x.name===f.name))));
  return {rows:[...rows,...retained],free:generated.free};
}
const extraRolls={'Eldritch Blast':'per beam','Magic Missile':'per dart','Scorching Ray':'per ray','Ice Knife':'initial hit',
  'Chaos Bolt':'Plus 1d6 · use the d8s for damage type','Jim’s Magic Missile':'per dart','Blade of Disaster':'per attack',
  'Flame Strike':'plus 5d6 radiant','Ice Storm':'plus 4d6 cold','Meteor Swarm':'plus 20d6 bludgeoning','Acid Arrow':'plus 2d4 acid next turn'};
const cantripTier=level=>Number(level>=5)+Number(level>=11)+Number(level>=17);
export const spellRange=(s,level)=>!s.legacy&&s.name==='Spare the Dying'?(15*2**cantripTier(level))+' feet':s.range;
// Keep the attack's weapon dice separate. At levels 1–4 the two blade
// cantrips only have a secondary effect, so identify that roll explicitly.
export function weaponCantrip(s,level,ability) {
  if(s.level)return null;
  const tier=cantripTier(level);
  if(s.name==='Shillelagh')return {formula:dice(s.legacy?'1d8':['1d8','1d10','1d12','2d6'][tier],ability),
    type:s.legacy?'Bludgeoning':'Variable',note:'Weapon damage using your casting ability'};
  if(s.name==='True Strike'&&!s.legacy)return {formula:tier?tier+'d6':'',type:tier?'Radiant':'',
    note:tier?'Extra damage on a weapon hit':'Use your casting ability for the weapon attack'};
  if(s.name==='Booming Blade')return {formula:(tier||1)+'d8',type:'Thunder',
    note:tier?'Extra on hit · '+(tier+1)+'d8 thunder for willing movement of 5 feet or more':'Only on willing movement of 5 feet or more after a hit'};
  if(s.name==='Green-Flame Blade')return {formula:tier?tier+'d8':String(Math.max(0,ability)),type:'Fire',
    note:tier?'Extra on hit · '+dice(tier+'d8',ability)+' fire to a second creature':'Second creature only'};
  return null;
}
export function spellFormula(s,level,ability,b,source,weapon=weaponCantrip(s,level,ability)) {
  if(weapon)return weapon.formula;
  if (!s.roll) return '';
  const count=1+cantripTier(level);
  let roll=s.roll;
  if (['Guidance','Resistance'].includes(s.name)) return roll;
  if (s.level===0&&!['Eldritch Blast','Magic Stone'].includes(s.name)&&/^1d/.test(roll)) roll=count+roll.slice(1);
  if (s.name==='Hunter’s Mark'&&modernLevel(b,'Ranger')>=20) roll='1d10';
  if (roll.endsWith('+')) return dice(roll.slice(0,-1),ability);
  if (source==='Warlock'&&!s.level&&invocationsOf(b).includes('Agonizing Blast')&&
      (pick(b,'Warlock.agonizing')||'Eldritch Blast')===s.name) return dice(roll,ability);
  if(!s.level&&source==='Cleric'&&b.classes.some(c=>classic(c)&&c.name==='Cleric'&&c.level>=8&&potentDomain(c.subclass))&&
     !opted(b,'Cleric','Blessed Strikes'))return dice(roll,ability);
  if (!s.level&&((source==='Cleric'&&levelOf(b,'Cleric')>=7&&pick(b,'Cleric.strikes')==='Potent Spellcasting')||
      (source==='Druid'&&levelOf(b,'Druid')>=7&&pick(b,'Druid.fury')==='Potent Spellcasting'))) return dice(roll,ability);
  return roll;
}
function spellRows(b,r,sheet,free) {
  const old=sheet.details?.spellbook||[],remaining=new Set(old);
  const book=new Map();
  function add(name,source,stat,ready,grant=false,earlier=false) {
    const s=earlier&&classicSpellIndex.get(name)||spellIndex.get(name);
    if (!s) return;
    if (book.has(name)) {
      const row=book.get(name);
      if (grant) row.meta.granted=true;
      if (ready) row.prepared=true;
      return;
    }
    const prior=old.find(row=>canonicalSpell(row.name)===name&&row.level===s.level);
    if (prior) remaining.delete(prior);
    if (prior&&manual(prior)) {book.set(name,prior);return;}
    const power=r.mods[stat],castBonus=b.castBonus+r.effects.spellAttack,hit=power+r.pb+castBonus;
    const innate=grant&&(source===b.species||source==='Svirfneblin Magic')&&innateCast(source,name);
    const oldCast=prior?.meta?.managed&&innateCast(prior.meta.source,name)?.castAt;
    const preserve=prior&&(!prior.meta?.managed||!!prior.meta?.legacy===!!s.legacy);
    const weapon=weaponCantrip(s,r.level,power);
    const damage=spellFormula(s,r.level,power,b,source,weapon)||(preserve&&(!weapon||!prior.meta?.managed)?prior.meta?.damage:undefined);
    const inv=source==='Warlock'?invocationsOf(b):[];
    let range=s.legacy&&name==='Eldritch Blast'&&inv.includes('Eldritch Spear')?'300 feet':name==='Guidance'&&pathLevel(b,'College of Spirits (2024)')?'60 feet':inv.includes('Eldritch Spear')&&pick(b,'Warlock.spear')===name?
      s.range?.replace(/^\d+/,distance=>String(+distance+30*levelOf(b,'Warlock'))):spellRange(s,r.level);
    const grave=name==='Spare the Dying'&&classicLevel(b,'Cleric')&&pathLevel(b,'Grave Domain');
    if(grave)range='30 feet';
    if(s.attack&&r.feats.includes('Spell Sniper (2014)'))range=range?.replace(/^\d+/,n=>String(+n*2));
    else if(s.attack&&r.feats.includes('Spell Sniper')&&parseInt(range)>=10)range=range.replace(/^\d+/,n=>String(+n+60));
    const meta=compact({material:prior?.meta?.material,area:prior?.meta?.area,description:preserve&&prior.meta?.description||s.legacy&&s.note||undefined,book:prior?.meta?.book,
      legacy:s.legacy||(!prior?.meta?.managed&&prior?.meta?.legacy)||undefined,castAt:innate?.castAt||(oldCast?undefined:prior?.meta?.castAt),
      alwaysPrepared:prior?.meta?.alwaysPrepared&&(grant||r.grants.some(g=>g.name===name))||undefined,
      casting:prior?.meta?.casting,source,ability:stat+1,ref:prior?.meta?.ref||refFor('spell',name),kind:'spell',managed:true,granted:grant,
      atWill:r.grants.some(g=>g.name===name&&g.atWill)||undefined,
      activation:grave||name==='Spare the Dying'&&pathLevel(b,'Grave Domain (2024)')?'bonus':mode(s.time),school:s.school,range,components:s.components,duration:s.duration,concentration:s.concentration,ritual:s.ritual,
      damage,damageType:source==='Rimekin'&&name==='Flame Blade'?'Cold':weapon?weapon.type:s.type||(preserve?prior.meta?.damageType:undefined),
      hit:s.attack?hit:undefined,stat:s.attack?stat+1:undefined,bonus:s.attack?castBonus:undefined,
      proficient:s.attack?true:undefined,mode:s.attack,dc:s.save?8+power+r.pb+b.dcBonus+r.effects.spellDc:undefined,save:s.save,
      freeRef:free.get(name)?.meta.ref});
    if(innate?.range)meta.range=innate.range;
    if(innate?.noMaterial){
      delete meta.material;
      if(meta.components)meta.components=meta.components.split(/,\s*/).filter(x=>x!=='M').join(', ');
    }
    const notes=joined(source,innate?.note,meta.atWill?'At will':'',inv.includes('Repelling Blast')&&(s.legacy?name==='Eldritch Blast':pick(b,'Warlock.repelling')===name)?'Repelling Blast':'',
      s.time!=='Action'&&s.time!=='Bonus Action'&&s.time!=='Reaction'?s.time:'',
      weapon?.note||(s.name==='Eldritch Blast'?(1+cantripTier(r.level))+' beam(s) · roll each separately':
        s.name==='Toll the Dead'&&damage?damage.replace('d8','d12')+' instead against a wounded target':
        s.legacy&&s.name==='Flame Strike'?'plus 4d6 radiant':extraRolls[s.name]),prior?.meta?.customized?prior.notes:'');
    book.set(name,{name:prior?.name||name,level:s.level,prepared:ready,notes,meta});
  }
  for (const c of b.classes) {
    const stat=castingStat(c,b);
    for (const name of [...c.cantrips,...c.spells]) add(name,c.name,stat,true,false,classic(c));
    for (const name of c.book) add(name,c.name,stat,false,false,classic(c));
  }
  for (const g of r.grants) add(g.name,g.source,g.stat,true,true,g.edition===2014);
  const original=sheet.build?.classes.flatMap(c=>[...c.book,...c.cantrips,...c.spells])||
    sheet.details?.origins?.classes.flatMap(c=>[...c.spells,...c.book])||[];
  const legacy=[...remaining].filter(s=>manual(s)||!s.meta?.managed&&
    (s.meta?.alwaysPrepared||!lookup(s.name,spellIndex)||!original.includes(s.name)));
  return [...book.values(),...legacy];
}
function slots(b,r,sheet) {
  const prior=slotPools(sheet),slots={};
  for (const [i,max] of r.slots.entries()) {
    const old=prior.find(s=>!s.pact&&s.level===i+1);
    slots[i+1]={max,used:Math.min(max,old?.used||0)};
  }
  const pool=pactFor(b);
  let pact;
  if (pool) {
    const {level,max}=pool;
    pact={level,max,used:Math.min(max,prior.find(s=>s.pact)?.used||0)};
    const mixed=slots[level]??={max:0,used:0};
    mixed.max+=max;mixed.used+=pact.used;
  }
  return {slots,pact};
}
function checksFor(b,r,sheet,prior) {
  const saves={},skillsOut={};
  const oldGear=gearBenefits(prior?.items),gear=r.effects;
  const withFeat=config=>{
    const list=featsOf(config).filter(f=>f.name==='Resilient'||f.name==='Resilient (2014)').map(f=>stats.indexOf(pick(config,f.key+'.first')));
    if (pathLevel(config,'Gloom Stalker')>=7) list.push(core[config.classes[0].name].saves.includes(4)?stats.indexOf(pick(config,'Ranger.ironMind')):4);
    if (pathLevel(config,'Samurai')>=7) list.push(core[config.classes[0].name].saves.includes(4)?stats.indexOf(pick(config,'Fighter.courtSave')):4);
    if (pathLevel(config,'Knowledge Domain (2024)')>=6) list.push(core[config.classes[0].name].saves.includes(3)?stats.indexOf(pick(config,'Cleric.mindSave')):3);
    if (pathLevel(config,'School of Transmutation')>=6&&pick(config,'Wizard.stone')==='Constitution saves') list.push(2);
    return list;
  };
  const trained=[...core[b.classes[0].name].saves,...withFeat(b)];
  if (levelOf(b,'Monk')>=14) trained.push(0,1,2,3,4,5);
  if (levelOf(b,'Rogue')>=15) trained.push(4,5);
  const hunger=(config,wis)=>config&&pathLevel(config,'Hollow Warden')>=7?Math.max(1,wis):0;
  const fortitude=hunger(b,r.mods[4])-hunger(prior,statMod(sheet.scores?.[4]||10));
  const aura=levelOf(b,'Paladin')>=6?Math.max(1,r.mods[5]):0;
  const soul=config=>config&&classicLevel(config,'Artificer')===20?config.items.filter(i=>i.quantity&&i.attuned).length:0;
  const artifice=soul(b)-soul(prior);
  const dark=levelOf(b,'Blood Hunter')>=10?Math.max(1,r.mods[hemocraftStat(b)]):0;
  const oldDark=prior&&levelOf(prior,'Blood Hunter')>=10?Math.max(1,statMod(sheet.scores?.[hemocraftStat(prior)]||10)):0;
  const before=prior&&levelOf(prior,'Paladin')>=6?Math.max(1,statMod(sheet.scores?.[5]||10)):0;
  for (const [i,key] of stats.map(k=>k.toLowerCase()).entries()) {
    const old=sheet.details?.saves?.[key]||{};
    const bonus=(old.bonus||0)+gear.saves-oldGear.saves+artifice+aura-before+(i<3?dark-oldDark:0)+(i===2?fortitude:0);
    const priorTrained=prior?.classes.length&&(core[prior.classes[0].name].saves.includes(i)||withFeat(prior).includes(i)||
      levelOf(prior,'Monk')>=14||levelOf(prior,'Rogue')>=15&&[4,5].includes(i));
    const rank=old.rank!=null&&!!priorTrained===trained.includes(i)?old.rank:trained.includes(i)?1:0;
    saves[key]={...old,rank,...(bonus||old.bonus?{bonus}:{})};
  }
  for (const key of skills) {
    const old=sheet.details?.skills?.[key]||{};
    const newRank=r.ranks[key],priorRank=prior?.ranks?.[key];
    const rank=old.rank!=null&&priorRank===newRank?old.rank:newRank;
    const adjustment=(config,wis,int)=>(
      (pathLevel(config,'Enchanter')&&pick(config,'Wizard.pathSkill')===key?Math.max(1,int):0)+
      (pathLevel(config,'Fey Wanderer')&&['deception','intimidation','performance','persuasion'].includes(key)?Math.max(1,wis):0)+
      (pathLevel(config,'Samurai')>=7&&key==='persuasion'?wis:0)+
      (pick(config,'Cleric.order')==='Thaumaturge'&&levelOf(config,'Cleric')&&['arcana','religion'].includes(key)?Math.max(1,wis):0)+
      (pick(config,'Druid.order')==='Magician'&&levelOf(config,'Druid')&&['arcana','nature'].includes(key)?Math.max(1,wis):0));
    const bonus=(old.bonus||0)+gear.checks-oldGear.checks+(gear.skillBonus||0)-(oldGear.skillBonus||0)+(gear.skills[key]||0)-(oldGear.skills[key]||0)+adjustment(b,r.mods[4],r.mods[3])-(prior?adjustment(prior,statMod(sheet.scores?.[4]||10),statMod(sheet.scores?.[3]||10)):0);
    skillsOut[key]={...old,rank,...(bonus||old.bonus?{bonus}:{})};
  }
  return {saves,skills:skillsOut};
}
function attacks(b,r,sheet,details) {
  const rows=[],added=new Set();
  const linked=new Map(),oldSources=new Set(),existing=new Map();
  for (const key of ['inventory','features','spellbook']) {
    for (const row of sheet.details?.[key]||[]) if (row.meta?.ref) oldSources.add(row.meta.ref);
    for (const item of details[key]) if (item.meta?.ref) linked.set(item.meta.ref,item);
  }
  const add=attack=>{
    const key=attack.meta?.ref;
    if (!hasRoll(attack)||key&&added.has(key)) return;
    rows.push(attack);if (key) added.add(key);
  };
  for (const attack of sheet.attacks||[]) {
    const ref=attack.meta?.ref;
    if (ref) existing.set(ref,attack);
    if (ref==='unarmed'||attack.meta?.kind==='unarmed'||!ref&&keyFor(attack.name)==='unarmed strike') {
      if (b.settings.showUnarmed!==false||manual(attack)) add(manual(attack)?attack:unarmed(b,r));
      continue;
    }
    const item=linked.get(ref);
    if (!item) {if (!oldSources.has(ref)) add(attack);continue;}
    if (item.meta.kind==='weapon'&&item.meta.autoEquip&&(!item.equipped||!item.quantity)) continue;
    if (item.meta.kind==='spell'&&item.meta.managed&&!item.prepared) continue;
    add(asAttack(item));
  }
  for (const item of details.inventory) if (item.meta?.kind==='weapon'&&item.equipped&&item.quantity&&
    (item.meta.autoEquip||!oldSources.has(item.meta.ref))) add(asAttack(item));
  if (b.settings.showUnarmed!==false&&!rows.some(a=>a.meta?.kind==='unarmed'||keyFor(a.name)==='unarmed strike')) add(unarmed(b,r));
  for (const item of [...details.features,...details.spellbook]) {
    const m=item.meta;
    if (!m?.managed||oldSources.has(m.ref)&&!existing.has(m.ref)) continue;
    if (m.kind==='spell'&&m.hit!=null&&item.prepared||m.kind==='action'&&
        (m.hit!=null||giantAction(item.name)||item.name==='Breath Weapon'||item.name==='Flamethrower')) add(asAttack(item));
  }
  return rows;
}
const giantAction=name=>/^(Fire’s Burn|Frost’s Chill|Storm’s Thunder) \(/.test(name);
function hitDice(b,sheet) {
  const pools=hitPools(sheet),taken=new Set();
  return diceText(b.classes.map(c=>{
    const sides=core[c.name].die;
    const prior=pools.find(p=>!taken.has(p)&&keyFor(p.name)===keyFor(c.name))||
      pools.find(p=>!p.name&&!taken.has(p)&&p.sides===sides);
    if (prior) taken.add(prior);
    return {max:c.level,left:Math.max(0,c.level-(prior?prior.max-prior.left:0)),sides};
  }));
}

export function projectBuild(draft,sheet={}) {
  const error=builderError(draft,sheet);
  if (error) throw Error(error);
  const b=structuredClone(draft);
  normalizeChoices(b);
  // Use the ordinary equipment projection for copied catalog items, so a
  // weapon gets this character's attack and damage instead of the donor's.
  for(const copy of b.libraryCopies||[])if(copy.meta.catalog)
    b.items.push({...entryFor(catalogItem(copy.meta.catalog)),name:copy.name,quantity:1});
  const r=derive(b,sheet);
  const prior=sheet.build||(sheet.classLevel?draftFrom(sheet):null);
  const previous=prior&&{...prior,items:carriedItems(sheet),coins:b.coins};
  const was=previous&&derive(previous,sheet);
  if (previous) previous.ranks=was.ranks;
  const d=sheet.details||{},details={...d};
  const sameOrigin=d.background&&backgroundForBuilder(sheet)===b.background;
  // A deliberate switch from a custom or legacy namesake to a standard
  // option must also clear the old explanation of that name.
  if (!sameOrigin&&d.backgroundInfo?.name===b.background) delete details.backgroundInfo;
  const oldMax=sheet.maxHp,baseHp=r.health.max;
  const tempDelta=d.restMax?oldMax-d.restMax:0;
  const maxHp=Math.max(1,Math.min(99999,baseHp+tempDelta));
  if (d.restMax!=null) details.restMax=baseHp;
  const inventory=equippedRows(b,r,sheet);
  const generated=features(b,r,sheet), spellbook=spellRows(b,r,sheet,generated.free);
  const mergeList=(key,current,old)=>{
    const known=new Set(old.flatMap(textParts).map(keyFor));
    const extra=textParts(d[key]).filter(k=>!known.has(keyFor(k)));
    return [...new Set([...current,...extra])].filter(Boolean).join(', ');
  };
  Object.assign(details,{background:sameOrigin?d.background:b.background,size:b.size,xp:b.xp,coins:{...b.coins},inventory,spellbook,features:generated.rows,
    attacksPerAction:r.attackCount,hitDice:hitDice(b,sheet),hitRecovery:b.settings.recovery,
    rollSources:checkEffects(b,r,inventory,sheet),...slots(b,r,sheet),...checksFor(b,r,sheet,previous),
    proficiencies:mergeList('proficiencies',textParts(r.trained.training),textParts(was?.trained.training)),
    languages:r.trained.languages,defenses:mergeList('defenses',r.defenses,was?.defenses||[]),
    senses:mergeList('senses',r.senses,was?.senses||[])});
  if(b.background==='Custom Background'&&b.customBackground){
    const text=Object.entries(b.customBackground).map(([k,v])=>[k,v.trim()]).filter(([,v])=>v);
    details.backgroundInfo={custom:true,name:'Custom Background',...Object.fromEntries(text)};
    details.background=details.backgroundInfo.name;
  }
  delete details.gearScores;
  if (!details.pact) delete details.pact;
  for (const k of ['gender','organizations','enemies','lifestyle']) if (b[k]||d[k]!=null) details[k]=b[k];
  if (details.wallet) details.wallet={...details.wallet,ignoreWeight:b.settings.ignoreCoins};
  reconcileBags(details);
  for (const key of storyKeys) if (b.story[key]) details[key]=b.story[key];else delete details[key];
  if (r.spellStat!=null) Object.assign(details,{spellAbility:stats[r.spellStat].toLowerCase(),spellDc:r.spellDc,spellAttack:r.spellAttack});
  else if (!details.spellbook.length) for (const key of ['spellAbility','spellDc','spellAttack']) delete details[key];
  const out={name:b.name.trim(),classLevel:b.classes.map(c=>c.name+' '+c.level).join(' / '),species:b.species,scores:r.scores,
    ac:r.ac,maxHp,speed:r.speedText,initiativeBonus:r.initiative,passive:r.passive,proficiency:r.pb,
    build:savedBuild(b),details,attacks:attacks(b,r,sheet,details)};
  if(b.libraryCopies)includeCopies(out,b.libraryCopies.filter(copy=>!copy.meta.catalog));
  normalizeMutations(out);
  refreshBonuses(out);
  const problem=detailError(out.details)||attackError(out.attacks);
  if (problem) throw Error(problem);
  return out;
}
