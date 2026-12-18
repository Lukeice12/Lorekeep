// Critical Role's public Blood Hunter, Order of the Mutant.
// https://www.dndbeyond.com/classes/357975-blood-hunter
// Unlocks and scaling use Blood Hunter levels. Reconstruction uses the
// character's proficiency bonus, which can include levels in other classes.
const rest='Until rest',hour='1 hour';
const formula=(level,benefit,sideEffect,apply,penalty,duration=rest)=>({
  info:Object.freeze({level,duration,benefit,sideEffect}),apply,penalty
});
const check=(good,bad)=>formula(3,
  'Roll '+good+' checks with advantage.','Roll '+bad+' checks with disadvantage.',
  e=>e.checkAdvantage.push(good.toLowerCase()),e=>e.checkDisadvantage.push(bad.toLowerCase()));
const armor=(type,weakness)=>formula(3,
  'Resist '+type.toLowerCase()+' damage.','You are vulnerable to '+weakness.toLowerCase()+' damage.',
  e=>e.resist.push(type),e=>e.vulnerable.push(weakness));
const score=(ability,i,save)=>formula(3,
  'Raise '+ability+' and its maximum by 3. The increase becomes 4 at Blood Hunter level 11 and 5 at level 18.',
  'Roll '+save+' saves with disadvantage.',
  (e,level)=>{e.scores[i]=e.caps[i]=level>=18?5:level>=11?4:3;},
  e=>e.saveDisadvantage.push(save.toLowerCase()));

const rules={
  Aether:formula(11,'Gain a 20-foot flying speed for 1 hour.',
    'During that hour, roll Strength and Dexterity checks with disadvantage.',
    e=>e.fly=20,e=>e.checkDisadvantage.push('strength','dexterity'),hour),
  Alluring:formula(3,'Roll Charisma checks with advantage.','Roll initiative with disadvantage.',
    e=>e.checkAdvantage.push('charisma'),e=>e.initiativeDisadvantage=true),
  Celerity:score('Dexterity',1,'Wisdom'),
  Conversant:check('Intelligence','Wisdom'),
  Cruelty:formula(11,'When you take the Attack action, you can spend a bonus action to make another weapon attack.',
    'Roll Intelligence, Wisdom and Charisma saves with disadvantage.',
    e=>e.bonusAttack=true,e=>e.saveDisadvantage.push('intelligence','wisdom','charisma')),
  Deftness:check('Dexterity','Wisdom'),
  Embers:armor('Fire','Cold'),
  Gelid:armor('Cold','Fire'),
  Impermeable:armor('Piercing','Slashing'),
  Mobility:formula(3,'You cannot be grappled or restrained. From Blood Hunter level 11, you also cannot be paralyzed.',
    'Roll Strength checks with disadvantage.',
    (e,level)=>{e.immune.push('Grappled','Restrained');if(level>=11)e.immune.push('Paralyzed');},
    e=>e.checkDisadvantage.push('strength')),
  Nighteye:formula(3,'Gain 60 feet of darkvision, or extend your existing range by 60 feet.',
    'If you or your target are in direct sunlight, roll attacks and sight-based Wisdom (Perception) checks with disadvantage.',
    e=>e.darkvision=60,e=>e.sunlight=true),
  Percipient:check('Wisdom','Charisma'),
  Potency:score('Strength',0,'Dexterity'),
  Precision:formula(11,'A natural 19 or 20 is a critical hit with a weapon.','Roll Strength saves with disadvantage.',
    e=>e.critical=19,e=>e.saveDisadvantage.push('strength')),
  Rapidity:formula(3,'Add 10 feet to your speed. This becomes 15 feet at Blood Hunter level 15.',
    'Roll Intelligence checks with disadvantage.',
    (e,level)=>e.speed+=level>=15?15:10,e=>e.checkDisadvantage.push('intelligence')),
  Reconstruction:formula(7,'For 1 hour, check your HP at the start of each turn. If you have at least 1 HP and are below half your maximum, heal your proficiency bonus in HP.',
    'During that hour, subtract 10 feet from your speed.',
    (e,level,pb)=>e.healing=pb,e=>e.speed-=10,hour),
  Sagacity:score('Intelligence',3,'Charisma'),
  Shielded:armor('Slashing','Bludgeoning'),
  Unbreakable:armor('Bludgeoning','Piercing'),
  Vermillion:formula(3,'While this formula is active, you have one extra use of Blood Maledict.',
    'Roll death saves with disadvantage.',
    e=>e.maledict=1,e=>e.deathDisadvantage=true),
};

export const mutagens=Object.freeze(Object.fromEntries(Object.entries(rules).map(([name,rule])=>[name,rule.info])));
export const formulaeAt=level=>Object.keys(mutagens).filter(name=>level>=mutagens[name].level);
export const formulaCount=level=>level>=18?8:level>=15?7:level>=11?6:level>=7?5:level>=3?4:0;
export const doseLimit=level=>level>=15?3:level>=7?2:level>=3?1:0;
const names=input=>typeof input==='string'?[input]:Array.isArray(input)||input instanceof Set?[...input]:[];
const valid=(level,input)=>[...new Set(names(input).filter(n=>typeof n==='string'&&Object.hasOwn(mutagens,n)&&level>=mutagens[n].level))];

// The build is a preparation plan. Preserve empty slots and duplicate doses
// so a live sheet can track consumption by index separately from the plan.
export function mutagenLoadout(b){
  const hunter=b?.classes?.find(c=>c.name==='Blood Hunter'&&c.subclass==='Order of the Mutant');
  const level=hunter?.level>=3?hunter.level:0;
  const get=key=>b?.picks?.['Blood Hunter.'+key];
  const known=valid(level,get('formulas')).slice(0,formulaCount(level));
  const prepared=Array.from({length:doseLimit(level)},(_,i)=>{
    const pick=get('dose'+(i+1))?.[0];
    return known.includes(pick)?pick:'';
  });
  return {level,known,prepared};
}

// Call with the currently active formula names, after the sheet has resolved
// consumption, expiration, swaps and rest. Repeated doses do not stack.
// Keep opposing roll modes and damage modifiers separate for the final roll.
export function mutagenEffects(level,active,suppressed=[],proficiency){
  const chosen=valid(level,active);
  const ignored=level>=7?valid(level,suppressed).filter(name=>chosen.includes(name)).slice(0,1):[];
  const pb=Number.isInteger(proficiency)?Math.max(0,proficiency):2+Math.floor((level-1)/4);
  const e={
    active:chosen,suppressed:ignored,scores:Array(6).fill(0),caps:Array(6).fill(0),
    speed:0,fly:0,darkvision:0,resist:[],vulnerable:[],immune:[],
    checkAdvantage:[],checkDisadvantage:[],saveDisadvantage:[],initiativeDisadvantage:false,
    sunlight:false,deathDisadvantage:false,critical:20,bonusAttack:false,healing:0,maledict:0
  };
  for(const name of chosen){
    const rule=rules[name];
    rule.apply(e,level,pb);
    if(!ignored.includes(name))rule.penalty(e,level,pb);
  }
  for(const key of ['checkAdvantage','checkDisadvantage','saveDisadvantage'])e[key]=[...new Set(e[key])];
  return e;
}

export function mutagenHealing(effects,hp,maxHp){
  return effects?.healing>0&&hp>=1&&2*hp<maxHp?Math.min(effects.healing,maxHp-hp):0;
}
