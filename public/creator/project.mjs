import {core,stats,skills} from './catalog.mjs';
import {levelOf,pick,many,step,trainedWeapon,featsOf} from './choices.mjs';
import {spellIndex,canonicalSpell} from './spells.mjs';
import {ancestryFor} from './ancestries.mjs';
import {castingStat,pathLevel,pactFor,invocationsOf} from './choices.mjs';
import {hemocraftStat,featTiers} from './specialists.mjs';
import {generatedFeatures,refFor,keyFor,checkEffects,otherPower} from './features.mjs';
import {derive,itemRule,lookup,statMod} from './mechanics.mjs';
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
const manual=(r)=>r.meta?.customized||r.meta?.ref?.startsWith('local-');

function equippedRows(b,r,sheet) {
  const sources=sheet.details?.inventory||[],seen=new Set(sources.map(i=>i.meta?.ref));
  return b.items.map((item,index)=>{
    const prior=sources[item.from],g=itemRule(item,sheet);
    const row={...prior,name:item.name.trim(),quantity:item.quantity,equipped:item.equipped,attuned:item.attuned,notes:item.notes};
    const m=row.meta={...prior?.meta};
    if (!m.ref) {
      let n=index;
      do { m.ref=refFor('gear',item.name+' '+n++); } while (seen.has(m.ref));
      seen.add(m.ref);
    }
    if (!m.kind) m.kind='item';
    if (m.isContainer==null&&/^(backpack|pouch|sack|chest|bag of holding|barrel|basket|quiver|case, .+|crate|box)$/i.test(item.name)) m.isContainer=true;
    if (item.weight!=null) m.weight=item.weight;
    else delete m.weight;
    if (prior?.name!==row.name&&prior) {m.base??=prior.name;m.customized=true;}
    if (!g?.die || manual(row)&&m.kind!=='weapon') return row;
    const monk=levelOf(b,'Monk')&&!r.armor&&!r.shield&&!g.ranged&&(g.group.startsWith('Simple')||g.traits.includes('Light'));
    const finesse=g.traits.includes('Finesse')||g.name==='Double-Bladed Scimitar'&&r.feats.includes('Revenant Blade');
    const physical=(monk||finesse)&&r.mods[1]>r.mods[0]?1:g.ranged&&!g.traits.includes('Finesse')?1:0;
    const song=r.song&&pathLevel(b,'Bladesinger')&&trainedWeapon(b,g);
    const stat=pathLevel(b,'The Hexblade')&&pick(b,'Warlock.hex')===g.name?5:
      (song||pathLevel(b,'Battle Smith')&&m.magic)&&r.mods[3]>r.mods[physical]?3:physical;
    const ability=r.mods[stat],proficient=trainedWeapon(b,g);
    const mastery=b.classes.some(c=>c.masteries.includes(g.name))||featsOf(b).some(f=>f.name==='Weapon Master'&&pick(b,f.key+'.mastery')===g.name);
    const archery=g.ranged&&r.feats.includes('Archery')?2:0;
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
      proficient,stat:stat+1,bonus:archery,hit:ability+(proficient?r.pb:0)+archery,damage:dice(die,ability+dueling+(g.ranged?0:featTiers(r.form,3,11,18))),damageType:g.type,
      mastery,autoEquip:true});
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
  const stat=(active||dance||r.form)&&r.mods[1]>r.mods[0]?1:0,mod=r.mods[stat];
  const [size=0,type='Bludgeoning']=ancestryFor(b)?.natural||(r.feats.includes('Dragon Hide')?[4,'Slashing']:[]);
  const style=r.feats.includes('Unarmed Fighting')?(r.shield||r.worn.some(w=>w.die)?6:8):0;
  const claw=r.form>=11?8:r.form?6:0,feral=featTiers(r.form,3,11,18),toHit=featTiers(r.form,7,11,18);
  const sides=Math.max(size,style,claw,active?step(monk,'martial'):0,dance?step(dance,'bardic'):0,r.feats.includes('Tavern Brawler')?4:0);
  return {name:'Unarmed Strike',hit:mod+r.pb+toHit,dc:null,range:'5 ft.',notes:r.form?'Predatory Strikes · Hybrid form':'',
    damage:sides?dice('1d'+sides,mod+feral):String(Math.max(1,1+mod)),
    meta:{ref:'unarmed',managed:true,kind:'unarmed',mode:'melee',activation:'action',damageType:claw&&sides===claw?'Bludgeoning':type,stat:stat+1,proficient:true,...(toHit?{bonus:toHit}:{})}};
}
// A direct Equip click needs to update armor, movement, checks and monk
// attacks without rebuilding spells, changing HP or consuming resources.
export function updateEquipment(sheet,b,changedRef) {
  b.items=carriedItems(sheet);
  const updated=b.items.find(item=>sheet.details.inventory[item.from]?.meta?.ref===changedRef);
  const rule=updated?.equipped&&itemRule(updated,sheet);
  if (rule?.ac) for (const item of b.items) {
    const other=itemRule(item,sheet);
    if (item!==updated&&item.equipped&&other?.ac&&(other.group==='Shield')===(rule.group==='Shield')) {
      item.equipped=false;
      sheet.details.inventory[item.from].equipped=false;
    }
  }
  const r=derive(b,sheet);
  sheet.ac=r.ac;
  sheet.speed=r.speedText;
  sheet.details.rollSources=checkEffects(b,r,sheet.details.inventory,sheet);
  if (levelOf(b,'Monk')||pathLevel(b,'College of Dance')||r.feats.includes('Unarmed Fighting')||r.feats.includes('Dueling')) {
    const rows=equippedRows(b,r,sheet);
    for (const [i,item] of rows.entries()) {
      if (!item.meta?.managed||item.meta.kind!=='weapon'||manual(item)) continue;
      sheet.details.inventory[i]=item;
      const index=sheet.attacks?.findIndex(a=>a.meta?.ref===item.meta.ref);
      if (index>=0) sheet.attacks[index]=asAttack(item);
    }
    const fist=sheet.attacks?.findIndex(a=>a.meta?.kind==='unarmed'&&!manual(a));
    if (fist>=0) sheet.attacks[fist]=unarmed(b,r);
  }
}
function features(b,r,sheet) {
  const old=sheet.details?.features||[],generated=generatedFeatures(b,r);
  const remaining=new Set(old);
  const before=sheet.build?generatedFeatures(sheet.build,derive({...sheet.build,items:b.items,coins:b.coins},sheet)).all:[];
  const replace=new Set(before.map(f=>keyFor(f.name)));
  const rows=generated.all.map(f=>{
    const alt=f.name==='Lay On Hands'?'Lay On Hands: Healing Pool':f.name==='Large Form'?'Activate Large Form':'';
    const sameName=old.find(o=>keyFor(otherPower(o.name))===keyFor(f.name));
    const similar=old.find(o=>o.meta?.ref===f.meta.ref)||old.find(o=>alt&&o.name===alt)||sameName;
    if (!similar||!remaining.has(similar)) return f;
    remaining.delete(similar);
    if (manual(similar)) {
      if (similar.meta.ref) f.meta.ref=similar.meta.ref;
      return similar;
    }
    // The exported trait can sit beside a differently named action carrying
    // the actual counter. Fold its text into the playable row just once.
    if (alt&&sameName&&sameName!==similar&&!manual(sameName)&&!sameName.meta?.ref) {
      remaining.delete(sameName);
      f.meta={...sameName.meta,...f.meta};
    }
    if (similar.meta?.ref) f.meta.ref=similar.meta.ref;
    if (similar.meta?.source&&!f.meta.source) f.meta.source=similar.meta.source;
    if (similar.meta?.book) f.meta.book=similar.meta.book;
    if (similar.meta?.legacy) f.meta.legacy=true;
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
export function spellFormula(s,level,ability,b,source) {
  if (!s.roll) return '';
  const count=1+[5,11,17].filter(n=>level>=n).length;
  let roll=s.roll;
  if (['Guidance','Resistance'].includes(s.name)) return roll;
  if (s.level===0&&!['Eldritch Blast','Magic Stone'].includes(s.name)&&/^1d/.test(roll)) roll=count+roll.slice(1);
  if (s.name==='Hunter’s Mark'&&levelOf(b,'Ranger')>=20) roll='1d10';
  if (roll.endsWith('+')) return dice(roll.slice(0,-1),ability);
  if (source==='Warlock'&&!s.level&&invocationsOf(b).includes('Agonizing Blast')&&
      (pick(b,'Warlock.agonizing')||'Eldritch Blast')===s.name) return dice(roll,ability);
  if (!s.level&&((source==='Cleric'&&levelOf(b,'Cleric')>=7&&pick(b,'Cleric.strikes')==='Potent Spellcasting')||
      (source==='Druid'&&levelOf(b,'Druid')>=7&&pick(b,'Druid.fury')==='Potent Spellcasting'))) return dice(roll,ability);
  return roll;
}
function spellRows(b,r,sheet,free) {
  const old=sheet.details?.spellbook||[],remaining=new Set(old);
  const book=new Map();
  function add(name,source,stat,ready,grant=false) {
    const s=spellIndex.get(name);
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
    const power=r.mods[stat],hit=power+r.pb+b.castBonus;
    const damage=spellFormula(s,r.level,power,b,source)||prior?.meta?.damage;
    const inv=source==='Warlock'?invocationsOf(b):[];
    const range=name==='Guidance'&&pathLevel(b,'College of Spirits (2024)')?'60 feet':inv.includes('Eldritch Spear')&&pick(b,'Warlock.spear')===name?
      s.range?.replace(/^\d+/,distance=>String(+distance+30*levelOf(b,'Warlock'))):s.range;
    const meta=compact({material:prior?.meta?.material,area:prior?.meta?.area,description:prior?.meta?.description,book:prior?.meta?.book,
      legacy:prior?.meta?.legacy,castAt:prior?.meta?.castAt,
      alwaysPrepared:prior?.meta?.alwaysPrepared&&(grant||r.grants.some(g=>g.name===name))||undefined,
      casting:prior?.meta?.casting,source,ability:stat+1,ref:prior?.meta?.ref||refFor('spell',name),kind:'spell',managed:true,granted:grant,
      atWill:r.grants.some(g=>g.name===name&&g.atWill)||undefined,
      activation:name==='Spare the Dying'&&pathLevel(b,'Grave Domain (2024)')?'bonus':mode(s.time),school:s.school,range,components:s.components,duration:s.duration,concentration:s.concentration,ritual:s.ritual,
      damage,damageType:source==='Rimekin'&&name==='Flame Blade'?'Cold':s.type||prior?.meta?.damageType,
      hit:s.attack?hit:undefined,stat:s.attack?stat+1:undefined,bonus:s.attack?b.castBonus:undefined,
      proficient:s.attack?true:undefined,mode:s.attack,dc:s.save?8+power+r.pb+b.dcBonus:undefined,save:s.save,
      freeRef:free.get(name)?.meta.ref});
    const notes=joined(source,meta.atWill?'At will':'',inv.includes('Repelling Blast')&&pick(b,'Warlock.repelling')===name?'Repelling Blast':'',
      s.time!=='Action'&&s.time!=='Bonus Action'&&s.time!=='Reaction'?s.time:'',
      s.name==='Eldritch Blast'?((1+[5,11,17].filter(n=>r.level>=n).length)+' beam(s) · roll each separately'):extraRolls[s.name],prior?.meta?.customized?prior.notes:'');
    book.set(name,{name:prior?.name||name,level:s.level,prepared:ready,notes,meta});
  }
  for (const c of b.classes) {
    const stat=castingStat(c,b);
    for (const name of [...c.cantrips,...c.spells]) add(name,c.name,stat,true);
    for (const name of c.book) add(name,c.name,stat,false);
  }
  for (const g of r.grants) add(g.name,g.source,g.stat,true,true);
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
  const withFeat=config=>{
    const list=featsOf(config).filter(f=>f.name==='Resilient').map(f=>stats.indexOf(pick(config,f.key+'.first')));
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
  const dark=levelOf(b,'Blood Hunter')>=10?Math.max(1,r.mods[hemocraftStat(b)]):0;
  const oldDark=prior&&levelOf(prior,'Blood Hunter')>=10?Math.max(1,statMod(sheet.scores?.[hemocraftStat(prior)]||10)):0;
  const before=prior&&levelOf(prior,'Paladin')>=6?Math.max(1,statMod(sheet.scores?.[5]||10)):0;
  for (const [i,key] of stats.map(k=>k.toLowerCase()).entries()) {
    const old=sheet.details?.saves?.[key]||{};
    const bonus=(old.bonus||0)+aura-before+(i<3?dark-oldDark:0)+(i===2?fortitude:0);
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
    const bonus=(old.bonus||0)+adjustment(b,r.mods[4],r.mods[3])-(prior?adjustment(prior,statMod(sheet.scores?.[4]||10),statMod(sheet.scores?.[3]||10)):0);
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
  const r=derive(b,sheet);
  const prior=sheet.build||(sheet.classLevel?draftFrom(sheet):null);
  const previous=prior&&{...prior,items:b.items,coins:b.coins};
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
  refreshBonuses(out);
  const problem=detailError(out.details)||attackError(out.attacks);
  if (problem) throw Error(problem);
  return out;
}
