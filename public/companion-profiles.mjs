// Static rules only. No campaign NPCs, private world notes or combat state
// enter a player's creature browser.
const crText=cr=>({0.125:'1/8',0.25:'1/4',0.5:'1/2'})[cr]??String(cr);
export const editionOf=e=>e.edition||(e.homebrew?'House rules':'2014');
const initiativeFor=p=>p.initiativeBonus??Math.floor((p.scores[1]-10)/2);
import {formOf} from './form-health.mjs';
import {classInfo,shapeState,eligibleForm,smallBeast} from './companion-rules.mjs';
import {summonedProfiles} from './companion-summons.mjs';
import {checks,modifier} from './sheet-details.mjs';
import {parseDice,signed} from './dice-model.mjs';
const key=name=>(name||'').trim().toLowerCase().replace(/[\W_]+/g,'');
export function creatureIndex(profiles){
  const catalog=profiles.filter(c=>c.group!=='Races');
  const byName=new Map(),index=new Map();
  for(const c of catalog){
    index.set(c.key,c);
    const k=key(c.name);
    if(!byName.has(k))byName.set(k,[]);
    byName.get(k).push(c);
  }
  return {catalog,byName,index};
}
export const preferredYear=sheet=>sheet.build?.settings?.rules==='2014'||
  (sheet.build?.classes||sheet.details?.origins?.classes||[])[0]?.edition===2014||sheet.details?.hitRecovery==='half'?'2014':'2024';
export function profileOf({byName,index},sheet,row){
  if(!row)return;
  if(row.profileKey){
    if(!index.has(row.profileKey)&&row.profileKey.startsWith('spirit-'))return summonedProfiles(sheet,Number(row.profileKey.split('-').at(-1))).find(p=>p.key===row.profileKey);
    const p=index.get(row.profileKey);
    if(p?.group!=='Races')return p;
    return;
  }
  // An unmatched custom creature remains fully editable.
  const options=byName.get(key(row.species||row.name))||[];
  const fits=p=>(!row.armor||+row.armor===p.ac)&&(!row.maxHp||+row.maxHp===p.maxHp);
  const preferred=row.edition||preferredYear(sheet);
  return options.find(p=>editionOf(p)===preferred&&fits(p))||options.find(fits)||
    options.find(p=>editionOf(p)===preferred)||options[0];
}
const familiar14=new Set(['Bat','Cat','Crab','Frog','Hawk','Lizard','Octopus','Owl','Poisonous Snake','Quipper','Rat','Raven','Sea Horse','Spider','Weasel']);
const pact14=new Set(['Imp','Pseudodragon','Quasit','Sprite']);
const pact24=new Set([...pact14,'Skeleton','Slaad Tadpole','Sphinx of Wonder','Venomous Snake']);
export const chain=sheet=>sheet.details?.features?.some(f=>f.name==='Pact of the Chain'||f.name==='Pact Boon'&&f.notes?.includes('Pact of the Chain'))||
  sheet.build?.picks?.['Warlock.invocations']?.includes('Pact of the Chain')||sheet.build?.picks?.['Warlock.boon']?.includes('Pact of the Chain');
const eligibleFamiliar=(p,pact)=>editionOf(p)==='2014'?familiar14.has(p.name)||pact&&pact14.has(p.name):
  p.family==='Beast'&&p.cr===0||pact&&pact24.has(p.name);
const sizes=['Tiny','Small','Medium','Large','Huge','Gargantuan'];
const subtype=p=>[p.source,p.caption,p.family,p.size,p.speed,p.alignment,p.skills,p.name,...p.features.flatMap(([,a])=>a.map(i=>i[0]))].join(' ').toLowerCase();
const searchTerms=new WeakMap();
function matches(p,tokens){
  if(!tokens.length)return true;
  if(!searchTerms.has(p))searchTerms.set(p,subtype(p));
  const terms=searchTerms.get(p);
  return tokens.every(word=>terms.includes(word));
}
export function availableCreatures({catalog},sheet,{kind,year='',query='',move='',cr='',all=false,known=false,slot}={}){
  const {rule,choices}=shapeState(sheet);
  const pact=chain(sheet),ranger=classInfo(sheet,'Ranger'),beast=sheet.build?.picks?.['Ranger.companion']?.[0];
  const size=Math.max(0,sizes.indexOf(sheet.details?.size||'Medium'));
  const tokens=query.toLowerCase().split(/\s+/).filter(Boolean);
  function eligible(p){
    if(all)return true;
    if(kind==='Wild Shape')return !p.summon&&eligibleForm(rule,p)&&(!known||choices.includes(p.name));
    if(kind==='Familiar')return !p.summon&&eligibleFamiliar(p,pact);
    if(kind==='Mount')return p.mount||p.variant==='Mount'||sizes.indexOf(p.size)>size&&['Beast','Celestial','Dragon','Monstrosity','Fey'].includes(p.family);
    if(kind==='Beast Companion')return !!p.primal||!p.summon&&p.family==='Beast'&&smallBeast(p.size,p.cr);
    if(kind==='Summon')return !!p.summon||['Celestial','Elemental','Fey','Fiend','Undead','Construct'].includes(p.family);
    if(kind==='Pet')return p.group==='Animals'||p.variant==='Companion';
    if(kind==='Sidekick')return p.cr!=null&&p.cr<=.5;
    if(kind==='Hireling')return p.family==='Humanoid';
    return true;
  }
  const prioritize=p=>p.name.toLowerCase()===query.trim().toLowerCase()?-5:
    kind==='Wild Shape'&&choices.includes(p.name)||kind==='Beast Companion'&&beast===p.name?-4:
    p.primal&&ranger?.subclass==='Beast Master'||p.summon&&['Mount','Summon'].includes(kind)?-3:
    p.name.toLowerCase().startsWith(query.toLowerCase())?-2:0;
  return [...summonedProfiles(sheet,slot),...catalog].filter(p=>(!year||editionOf(p)===year)&&(!move||p.movement.includes(move))&&
      (cr===''||p.cr!=null&&p.cr<=Number(cr))&&eligible(p)&&matches(p,tokens))
    .sort((a,b)=>prioritize(a)-prioritize(b)||a.name.localeCompare(b.name)||editionOf(b).localeCompare(editionOf(a)));
}
export function companionStats(sheet,p,kind){
  const ranger=classInfo(sheet,'Ranger'),{rule}=shapeState(sheet);
  const ability=i=>Math.floor(((sheet.scores?.[i]??10)-10)/2);
  const wild=kind==='Wild Shape',beast=kind==='Beast Companion'&&ranger?.edition===2014&&ranger.subclass==='Beast Master'&&ranger.level>=3&&!p.primal;
  const bonus=beast?sheet.proficiency||2:0;
  const scores=wild?[...p.scores.slice(0,3),...p.scores.slice(3).map((v,i)=>sheet.scores?.[i+3]??v)]:p.scores;
  const ac=wild&&rule.moon&&!rule.earlier?Math.max(p.ac,13+ability(4)):p.ac+bonus;
  const maxHp=beast?Math.max(p.maxHp,4*ranger.level):p.maxHp;
  const skills=bonus?p.skills.replace(/([+\-])(\d+)/g,(_,s,v)=>signed(Number(s+v)+bonus)):p.skills;
  const canAttack=kind!=='Familiar'||!!chain(sheet);
  const commands=kind==='Familiar'?(canAttack?'A pact familiar can attack when commanded using the applicable pact rule.':'A normal familiar cannot attack. It can Help, scout or deliver a touch spell.'):'';
  const mod=i=>Math.floor((scores[i]-10)/2),bond=p.checkBonus||0;
  const abilities=Object.keys(checks.saves),saves=scores.map((n,i)=>mod(i)+bond);
  const trained={};
  for(const entry of (skills||'').split(' · ')){
    const pair=entry.match(/^([^+\-]+?)\s*([+\-]\d+)$/);
    if(!pair)continue;
    const index=abilities.findIndex(a=>a.slice(0,3)===pair[1].toLowerCase());
    const skill=pair[1].toLowerCase(),i=index>=0?index:checks.skills[skill];
    if(i==null)continue;
    const changed=mod(i)-Math.floor((p.scores[i]-10)/2);
    const total=Number(pair[2])+changed;
    if(index>=0)saves[index]=total;
    else trained[skill]=total;
  }
  if(wild){
    for(const [name,index] of Object.entries(checks.saves)){
      const proficiency=sheet.details?.saves?.[name];
      if(proficiency?.rank)saves[index]=Math.max(saves[index],modifier(scores[index],sheet.proficiency,proficiency));
    }
    for(const [name,i] of Object.entries(checks.skills)){
      const proficiency=sheet.details?.skills?.[name];
      if(proficiency?.rank)trained[name]=Math.max(trained[name]??-Infinity,modifier(scores[proficiency.stat??i],sheet.proficiency,proficiency));
    }
    if(!rule.earlier&&rule.moon&&rule.n>=6)saves[2]+=ability(4);
  }
  const passive=wild?10+(trained.perception??mod(4)):p.passive+(bonus&&trained.perception!=null?bonus:0);
  return {scores,bonus,ac,maxHp,skills,canAttack,commands,saves,trained,passive,checks:scores.map((s,i)=>mod(i)+bond),
    initiative:initiativeFor(p),temporary:wild?rule.temporary:0};
}
// Temporary roll and display values only. Keep the saved sheet and every
// builder/refresh command on the character's own scores and equipment.
export function formView(sheet,book){
  const card=formOf(sheet);
  if(!card)return sheet;
  const p=profileOf(book,sheet,card);
  if(!p)return sheet;
  const stats=companionStats(sheet,p,card.kind),d=sheet.details;
  const saves={...d.saves},skills={...d.skills};
  for(const [key,i] of Object.entries(checks.saves)){
    const row=saves[key],value=stats.saves[i];
    if(value!==modifier(stats.scores[i],sheet.proficiency,row))
      saves[key]={...row,override:value};
  }
  for(const [key,value] of Object.entries(stats.trained))if(Object.hasOwn(checks.skills,key)){
    const row=skills[key],score=stats.scores[row?.stat??checks.skills[key]];
    if(value!==modifier(score,sheet.proficiency,row)||!row?.rank)
      skills[key]={...row,rank:Math.max(row?.rank||0,1),override:value};
  }
  const lines=p.features.filter(([section])=>/actions/i.test(section)).flatMap(([section,entries])=>
    entries.map(([name,desc])=>({name,desc,section,...creatureRolls(desc,stats)})));
  const senses=p.info?.find(([key])=>key==='Senses')?.[1]||'';
  return {...sheet,scores:stats.scores,passive:stats.passive,speed:p.speed,initiativeBonus:stats.initiative,
    details:{...d,skills,saves,senses},wildShape:{lines,ac:stats.ac,row:d.companions.indexOf(card),name:card.name}};
}
export function createCard(sheet,p,kind,name=p.name,notes=''){
  const stats=companionStats(sheet,p,kind);
  return {name,kind,species:p.name,size:p.size,armor:String(stats.ac),speed:p.speed,profileKey:p.key,
    hp:String(stats.maxHp),maxHp:String(stats.maxHp),...(notes?{notes}:{}),
    ...(kind==='Wild Shape'?{formMode:stats.temporary?'temporary':'beast'}:{})};
}
export function shapeAvailability(sheet,p){
  const {active,rule,counter,left,choices}=shapeState(sheet);
  const cost=p?.family==='Elemental'?2:1;
  let error;
  if(p?.summon||!eligibleForm(rule,p))error='Your Druid cannot take this form at the current level.';
  else if(active)error='Leave your current form first.';
  else if(!counter&&!rule.unlimited)error='Add Wild Shape to the sheet in Manage.';
  else if(left<cost)error='Not enough Wild Shape uses. Rest or restore a use.';
  else if(!rule.earlier&&choices.length>=rule.known&&!choices.includes(p.name))error='Change your known forms in Manage first.';
  return {cost,error,rule,counter};
}
export const creatureCR=p=>p.cr==null?p.caption||'Companion':'CR '+crText(p.cr);

// Read only known roll syntax. Never evaluate arbitrary stat-block text.
export function creatureRolls(desc,stats){
  const hit=desc.match(/\b(?:Attack(?: Roll)?|to hit)\s*:\s*([+\-]\s*\d+)/i);
  if(hit&&!stats.canAttack)return {};
  const bonus=stats.bonus||0;
  const dice=[];
  for(const match of desc.matchAll(/\b(\d{1,2})d(\d{1,3})(?:\s*([+\-])\s*(\d+))?(?!\d)/gi)){
    const mod=(match[3]?Number(match[3]+match[4]):0)+(hit&&!dice.length?bonus:0);
    const formula=match[1]+'d'+match[2]+(mod?signed(mod):'');
    try{if(parseDice(formula))dice.push(formula);}catch{}
  }
  if(hit&&!dice.length){
    const fixed=desc.match(/\bHit:\s*(\d+)\b/i);
    if(fixed)dice.push(String(Number(fixed[1])+bonus));
  }
  return {hit:hit?Number(hit[1].replace(/\s/g,''))+bonus:undefined,dice};
}
