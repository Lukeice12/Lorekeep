import {hasFeature} from './feat-effects.mjs';
// Resource rules shared by the rest preview, private actions and the party rest.
// Preserve free-form Hit Dice on older sheets unless we can read every group.
const dice={barbarian:12,bard:8,cleric:8,druid:8,fighter:10,monk:8,paladin:10,ranger:10,
  rogue:8,sorcerer:6,warlock:8,wizard:6,artificer:8,'blood hunter':10};
export function classDice(sheet) {
  const groups=[];
  for (const part of (sheet.classLevel||'').split(/[\/,;+]/)) {
    const m=/\b(barbarian|bard|cleric|druid|fighter|monk|paladin|ranger|rogue|sorcerer|warlock|wizard|artificer|blood hunter)\b[\w ()'’.-]*?\b(\d{1,2})\s*$/i.exec(part);
    if (!m || +m[2]<1 || +m[2]>20) continue;
    groups.push({name:m[1],max:+m[2],left:+m[2],sides:dice[m[1].toLowerCase()]});
  }
  return groups;
}
export function hitPools(sheet) {
  const defaults=classDice(sheet);
  const text=sheet.details?.hitDice?.trim();
  if (!text) return defaults;
  const result=[];
  for (const part of text.split(/[,;+]/)) {
    const m=/^\s*(?:(\d{1,2})\s*\/\s*)?(\d{1,2})\s*d(6|8|10|12)\s*$/i.exec(part);
    if (!m || !+m[2] || +m[2]>20 || +m[1]>+m[2]) return [];
    const known=defaults[result.length];
    result.push({name:known?.sides===+m[3]?known.name:'',max:+m[2],left:+(m[1]??m[2]),sides:+m[3]});
  }
  return result.length<=20 ? result : [];
}
export const diceText=groups=>groups.map(g=>g.left+'/'+g.max+' d'+g.sides).join(', ');
export const conMod=sheet=>Math.floor(((sheet.scores?.[2]??10)-10)/2);
export const minimumHealing=sheet=>hasFeature(sheet.details,'Durable (2014)')?Math.max(2,2*conMod(sheet)):1;
export function useDice(sheet,rolls) {
  if (!Array.isArray(rolls) || rolls.length>20) throw Error('Choose up to 20 available Hit Dice.');
  const groups=hitPools(sheet), parts=[];
  const floor=minimumHealing(sheet);
  let healing=0;
  for (const roll of rolls) {
    if (!roll || typeof roll!=='object' || Object.keys(roll).some(k=>k!=='index'&&k!=='face') ||
      !Number.isInteger(roll.index) || !Number.isInteger(roll.face)) throw Error('Check each Hit Die.');
    const {index,face}=roll,g=groups[index];
    if (!g || g.left<=0) throw Error('No more dice in this pool. Reopen the rest to check your Hit Dice.');
    if (face<1||face>g.sides) throw Error('Enter the result of a d'+g.sides+' before modifiers.');
    const amount=Math.max(floor,face+conMod(sheet));
    healing+=amount;
    parts.push({index,sides:g.sides,face,amount});
    g.left--;
  }
  return {groups,parts,healing};
}
// Keep the historic combined slot totals for compatibility. Separate the two
// pools for casting, direct clicks and rests, even at the same spell level.
export function pactPool(sheet) {
  const d=sheet.details||{};
  let pact=d.pact;
  if (!pact && /^warlock\s+\d+$/i.test(sheet.classLevel||'')) {
    const level=Number(Object.keys(d.slots||{}).find(k=>d.slots[k]?.max));
    if (level && level<=5) pact={level,...d.slots[level]};
  }
  if (!pact?.max) return;
  const total=d.slots?.[pact.level];
  if (!total?.max) return;
  const max=Math.min(pact.max,total.max);
  const used=Math.min(total.used||0,max,Math.max(pact.used||0,(total.used||0)-(total.max-max)));
  return {level:pact.level,max,used};
}
export function slotPools(sheet) {
  const pact=pactPool(sheet), rows=[];
  for (const [k,pool] of Object.entries(sheet.details?.slots||{})) {
    const level=+k, mixed=level===pact?.level;
    if (!mixed) rows.push({level,...pool});
    else if (pool.max>pact.max) rows.push({level,max:pool.max-pact.max,used:(pool.used||0)-pact.used});
  }
  if (pact) rows.push({...pact,pact:true});
  return rows;
}
export function slotValue(sheet,level,pact=false) {
  return slotPools(sheet).find(s=>s.level===level&&!!s.pact===pact);
}
export function spendSlot(sheet,level,pact,value) {
  const pool=slotValue(sheet,level,pact);
  if (!pool || (!pool.max && value!==0) || !Number.isInteger(value)||value<0||value>pool.max) throw Error('Check the available spell slots.');
  const total=sheet.details.slots[level];
  total.used=(total.used||0)+value-(pool.used||0);
  if (pact && sheet.details.pact) sheet.details.pact.used=value;
}
export function recoverUses(feature,long) {
  const m=feature.meta||{}, used=feature.uses||0;
  // Some resources accumulate in play and reset to a fixed balance at
  // dawn. A negative recovery means the unused surplus is lost.
  if (long&&m.restValue!=null&&feature.max) return used-Math.max(0,feature.max-m.restValue);
  if (!long&&m.shortMinimum&&feature.max) return Math.max(0,used-Math.max(0,feature.max-m.shortMinimum));
  if (m.recovery==='short' || (long && m.recovery==='long')) return used;
  if (!long && m.recovery==='long' && m.shortRecover) return Math.min(used,m.shortRecover);
  return 0;
}
export function restSummary(sheet,long,recovery=sheet.details?.hitRecovery) {
  const dice=hitPools(sheet);
  // A character may opt into the legacy half-recovery rule.
  let recover=long?(recovery==='half'?
    Math.max(1,Math.floor(dice.reduce((n,g)=>n+g.max,0)/2)):Infinity):0;
  let regained=0;
  for (const pool of [...dice].sort((a,b)=>b.sides-a.sides)) {
    const n=Math.min(pool.max-pool.left,recover);
    pool.left+=n;
    recover-=n;
    regained+=n;
  }
  const slots=slotPools(sheet).filter(s=>s.used&&(long||s.pact));
  const features=(sheet.details?.features||[]).flatMap((f,i)=>{
    const amount=recoverUses(f,long);
    return amount?[{index:i,name:f.name,amount}]:[];
  });
  return {dice,regained,slots,features};
}
export function recoverSheet(sheet,long,recovery) {
  const {dice,regained,slots,features}=restSummary(sheet,long,recovery);
  if (regained) (sheet.details??={}).hitDice=diceText(dice);
  if (sheet.details?.mutagens)delete sheet.details.mutagens;
  if (long) for(const card of sheet.details?.companions||[]) delete card.active;
  if (long&&resourceful(sheet)) (sheet.details??={}).inspiration=true;
  for (const s of slots) spendSlot(sheet,s.level,!!s.pact,0);
  for (const f of features) sheet.details.features[f.index].uses-=f.amount;
}

// Recovery choices are deliberately separate from automatic recovery. A
// Wizard can rest several times and save Arcane Recovery for the last one.
export function recoveryOptions(sheet) {
  const features=sheet.details?.features||[];
  const levels=new Map(classDice(sheet).map(g=>[g.name.toLowerCase(),g.max]));
  const rows=[];
  const spells=slotPools(sheet).filter(s=>!s.pact&&s.level<=5&&s.used>0);
  for (const [id,label,cls,min] of [['arcane','Arcane Recovery','wizard',1],
      ['natural','Natural Recovery','druid',6],['sorcery','Sorcerous Restoration','sorcerer',5]]) {
    const level=levels.get(cls)||0;
    const index=features.findIndex(f=>f.name===label&&f.max>(f.uses||0));
    const earlier=features[index]?.meta?.legacy||sheet.build?.classes?.some(c=>c.name.toLowerCase()===cls&&c.edition===2014);
    if (level<(earlier&&id==='natural'?2:earlier&&id==='sorcery'?20:min)||index<0) continue;
    if (id==='sorcery') {
      const pool=features.findIndex(f=>['Font of Magic','Sorcery Points'].includes(f.name)&&f.uses>0);
      if (pool>=0) rows.push({id,label,index,pool,limit:Math.min(features[pool].uses,earlier?4:Math.floor(level/2))});
      continue;
    }
    const limit=Math.ceil(level/2);
    const eligible=spells.filter(s=>s.level<=limit);
    if (eligible.length) rows.push({id,label,index,limit,eligible});
  }
  return rows;
}
export function recoveryPlan(sheet,choices={}) {
  if (!choices||Object.getPrototypeOf(choices)!==Object.prototype||Object.keys(choices).length>3)
    throw Error('Choose an available rest benefit.');
  const available=recoveryOptions(sheet),slots={},effects=[],spent=[];
  for (const [id,choice] of Object.entries(choices)) {
    const rule=available.find(r=>r.id===id);
    if (!rule) throw Error('That recovery feature is unavailable.');
    if (rule.pool!=null) {
      if (!Number.isSafeInteger(choice)||choice<1||choice>rule.limit) throw Error('Check the number of Sorcery Points.');
      effects.push({pool:rule.pool,amount:choice,label:'Sorcery Points +'+choice});
    } else {
      if (!choice||Object.getPrototypeOf(choice)!==Object.prototype||!Object.keys(choice).length) throw Error('Choose a spent spell slot.');
      let cost=0;
      for (const [key,n] of Object.entries(choice)) {
        const slot=rule.eligible.find(s=>String(s.level)===key);
        if (!slot||!Number.isSafeInteger(n)||n<1||(slots[key]||0)+n>slot.used) throw Error('Choose only spent spell slots, once each.');
        cost+=n*slot.level;
        slots[key]=(slots[key]||0)+n;
      }
      if (cost>rule.limit) throw Error(rule.label+' can restore up to '+rule.limit+' combined spell levels.');
    }
    spent.push(rule);
  }
  return {effects,slots,spent};
}
export function recoverOptional(sheet,choices) {
  const {effects,slots,spent}=recoveryPlan(sheet,choices);
  const features=sheet.details?.features;
  for (const [k,n] of Object.entries(slots)) spendSlot(sheet,+k,false,slotValue(sheet,+k).used-n);
  for (const {pool,amount} of effects) features[pool].uses-=amount;
  for (const {index} of spent) features[index].uses=(features[index].uses||0)+1;
}
export function tireless(sheet) {
  const ranger=sheet.build?.classes?.find(c=>c.name==='Ranger')||sheet.details?.origins?.classes?.find(c=>c.name==='Ranger');
  if(ranger?.edition===2014)return !!sheet.details?.features?.some(f=>f.name==='Tireless');
  return classDice(sheet).some(c=>c.name.toLowerCase()==='ranger'&&c.max>=10);
}
export function resourceful(sheet) {
  return sheet.details?.features?.some(f=>f.name==='Resourceful')||sheet.build?.species==='Human';
}
