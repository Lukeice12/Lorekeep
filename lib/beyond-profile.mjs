// Named sheet fields only. URLs, character/account IDs, campaign fields,
// ownership, sharing permissions and presentation HTML never become metadata.
import {alignments,sizes,storyLimit,normalText,conditionNames,rowLimits} from '../public/sheet-profile.mjs';
import {units,addCoins,lifestyles,maxCoin,validCoins} from '../public/coin-model.mjs';
import {gearIndex} from '../public/creator/gear.mjs';
import {findSpell} from '../public/creator/spells.mjs';
import {tipFor} from '../public/creator/guide.mjs';

const rows=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
const pick=(v,min=0,max=99999)=>Number.isSafeInteger(v)&&v>=min&&v<=max?v:undefined;
const amount=v=>typeof v==='string'&&/^\d{1,9}$/.test(v)?Number(v):pick(v,0,maxCoin);
const rawText=v=>Number.isFinite(v)&&v>=0?String(v):normalText(v);
const defined=obj=>Object.fromEntries(Object.entries(obj).filter(([,v])=>v!==undefined&&v!==''));
const numeric=(v,n=99999)=>Number.isFinite(v)&&v>=0&&v<=n?v:undefined;
const info=(v,n=120)=>typeof v==='string'&&!/[<>]|https?:\/\/|javascript:|data:/i.test(v)?normalText(v,n).replace(/\s+/g,' '):'';
export function description(v,n=6000) {
  if (typeof v!=='string') return '';
  // Convert a linked character's rich text to inert paragraphs. Keep the
  // human label of rollable text, without importing the command behind it.
  return normalText(v.slice(0,n*8)
    .replace(/<(script|style|iframe)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
    .replace(/<(?:br\b[^>]*|\/(?:p|li|div|h\d))\s*\/?>/gi,'\n').replace(/<[^<>]*>/g,'')
    .replace(/\[rollable\]([^;[\]]*?);[\s\S]*?\[\/rollable\]/gi,'$1')
    .replace(/\[(spell|action|condition|item|skill|monster|sense|rules|magicitem|weaponproperty|wprop|variantrule|feat)\]([^;[\]]+);[^\]]*\[\/\1\]/gi,'$2')
    .replace(/\[\/?(?:spell|action|condition|item|skill|monster|sense|rules|magicitem|rollable|weaponproperty|wprop|variantrule|feat)\]/gi,'')
    .replace(/(?:https?:\/\/|www\.|javascript:|data:)[^\s<>"']+/gi,'')
    .replace(/&(?:nbsp|amp|lt|gt|quot|apos|#39|#x27);/gi,k=>({'&nbsp;':' ','&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'"})[k.toLowerCase()])
    .replace(/\n{3,}/g,'\n\n'),n);
}
// Use local play notes for catalog entries. For an unfamiliar entry on a
// specific character, retain its own explanation alongside its mechanics.
// No account library, endpoint, remote identifier or HTML is persisted.
export function explanation(def,kind,source) {
  if (def?.isHomebrew===true) return description(def.description||def.snippet);
  if (!def?.name||typeof def.name!=='string'||!Number.isSafeInteger(def.id)||def.id<1) return '';
  const known=kind==='item'?gearIndex.has(def.name)&&!def.magic:
    kind==='spell'?findSpell(def.name):tipFor(def.name,source);
  const brief=typeof def.snippet==='string'&&!def.snippet.includes('{{')?description(def.snippet,800):'';
  if (known) return kind==='feature'?brief:'';
  const full=typeof def.description==='string'&&!def.description.includes('{{')?description(def.description):'';
  return full||brief;
}
export function characterProfile(data) {
  const d={};
  for (const k of ['gender','faith','hair','eyes','skin','height','age','weight']) {
    const s=rawText(data[k]);
    if (s) d[k]=s;
  }
  const assign=(k,...values)=>{
    for (const value of values) {
      const selected=Array.isArray(value)?value.filter(v=>typeof v==='string').slice(0,100).join('\n'):value;
      const text=normalText(selected,storyLimit(k));
      if (text) {d[k]=text;break;}
    }
  };
  for (const k of ['organizations','allies','enemies','personalPossessions','otherHoldings'])
    assign(k,data.notes?.[k]);
  assign('backstory',data.notes?.backstory,data.notes?.backStory,data.backstory,data.backStory);
  assign('notes',data.notes?.otherNotes,data.notes?.other);
  // Only personal selections belong on the sheet. Lists on the background
  // definition are suggestions for a player who hasn't chosen a trait yet.
  const t=data.traits;
  for (const k of ['ideals','bonds','flaws']) assign(k,t?.[k],t?.[k.slice(0,-1)],data[k]);
  assign('appearance',t?.appearance,data.appearance,data.notes?.appearance);
  assign('traits',t?.personalityTraits,t?.personalityTrait,t?.traits,data.personalityTraits,typeof t==='string'?t:null);
  const alignment=info(data.alignment?.name??data.alignment)||alignments[pick(data.alignmentId,1,10)-1];
  if (alignment) d.alignment=alignment;
  const lifestyle=info(data.lifestyle?.name??data.lifestyle)||Object.keys(lifestyles)[pick(data.lifestyleId,2,8)-2];
  if (lifestyle) d.lifestyle=lifestyle;
  const size=info(data.race?.size?.name??data.race?.size)||sizes[pick(data.race?.sizeId,2,7)-2];
  if (size) d.size=size;
  if (Array.isArray(data.conditions)) d.conditions=[...new Set(rows(data.conditions)
    .map(c=>conditionNames.includes(c.name)?c.name:conditionNames[pick(c.id,1,15)-1]).filter(x=>x&&x!=='Exhaustion'))];
  const creatureIds=new Set();
  if (Array.isArray(data.creatures)) d.companions=rows(data.creatures).slice(0,rowLimits.companions).map(c=>{
    const f=c.definition||{};
    const name=info(c.name||c.customName||f.name);
    const cap=pick(c.maxHitPoints??f.averageHitPoints??f.hitPoints,1,999999);
    const removed=pick(c.removedHitPoints,0,999999);
    const hp=pick(c.currentHitPoints??c.hitPoints??(cap&&removed!=null?Math.max(0,cap-removed):cap),0,999999);
    const ac=pick(c.armorClass??f.armorClass,0,999);
    const edition=f.isLegacy===true?'2014':f.isLegacy===false?'2024':undefined;
    const ref=Number.isSafeInteger(c.id)&&c.id>0&&!creatureIds.has(c.id)?'beyond-'+c.id:undefined;
    creatureIds.add(c.id);
    return defined({name,edition,ref,maxHp:cap?String(cap):undefined,kind:info(c.group?.name||c.creatureGroup?.name||c.type),species:info(f.name),
      size:info(f.size?.name??f.size,40)||sizes[pick(f.sizeId,2,7)-2],speed:Number.isInteger(f.speed)?f.speed+' ft.':info(f.speed),
      hp:hp==null?'':String(hp),armor:ac==null?'':String(ac),notes:description(c.notes??c.description,2000)});
  }).filter(c=>c.name);
  return d;
}
export function bagsAndCurrency(data,items,inventory) {
  const getCoins=v=>defined(Object.fromEntries(units.map(k=>[k,amount(v?.[k])])));
  let coins=getCoins(data.currencies);
  const wallet={};
  if (typeof data.preferences?.ignoreCoinWeight==='boolean') wallet.ignoreWeight=data.preferences.ignoreCoinWeight;
  if (typeof data.preferences?.enableContainerCurrency==='boolean') wallet.containers=data.preferences.enableContainerCurrency;
  const bags=new Map();
  items.forEach((item,i)=>{
    if (!inventory[i].meta.isContainer||item.id==null) return;
    const ref=inventory[i].meta.ref;
    bags.set(String(item.id),ref);
    const bag=getCoins(item.currency??item.currencies);
    if (!Object.values(bag).some(Boolean)||!validCoins(addCoins(coins,bag))) return;
    wallet.containers=true;
    (wallet.bags??={})[ref]=bag;
    coins=addCoins(coins,bag);
  });
  items.forEach((item,i)=>{
    const parent=bags.get(String(item.containerEntityId));
    if (parent&&parent!==inventory[i].meta.ref) inventory[i].meta.container=parent;
  });
  return {coins,wallet};
}
export function itemInfo(item,edit,limit) {
  const def=item.definition||item,custom=!item.definition||def.isHomebrew;
  const cost=numeric(edit.cost??def.cost,9999999.99),weight=numeric(edit.weight??def.weight);
  const bundle=pick(def.bundleSize,1,99999)||1;
  return defined({
    weight:weight==null?undefined:weight/bundle,
    costCp:cost==null?undefined:Math.round(cost*100/bundle),
    isContainer:def.isContainer===true||undefined,capacity:pick(def.capacityWeight,1,999999),
    canAttune:def.canAttune===true||undefined,attunement:info(def.attunementDescription,300),
    canEquip:typeof def.canEquip==='boolean'?def.canEquip:undefined,magic:def.magic===true||undefined,
    consumable:def.isConsumable===true||undefined,legacy:def.isLegacy===true||undefined,
    rarity:info(def.rarity,60),category:info(def.filterType||def.type||(custom?'Custom item':''),100),
    armor:pick(def.armorClass,0,999),strength:pick(def.strengthRequirement,1,99),
    tags:Array.isArray(def.tags)?def.tags.map(x=>info(x,50)).filter(Boolean).join(', ').slice(0,250).toWellFormed():'',
    properties:rows(def.properties).map(p=>info(p.name,60)).filter(Boolean).join(', ').slice(0,400).toWellFormed(),
    chargeMax:limit.max||undefined,chargesUsed:limit.max?(limit.uses??pick(item.chargesUsed,0,limit.max)??0):undefined,
    description:custom?description(def.description):explanation(def,'item'),
  });
}
export function spellInfo(def,spell,source) {
  const a=def.activation||spell.activation||{};
  const type=['','Action','No Action','Bonus Action','Reaction','Second','Minute','Hour','Day','Special'][a.activationType];
  const count=pick(a.activationTime,1,999);
  const casting=type&&count&&count>1?count+' '+type+'s':type||'';
  const area=[pick(def.range?.aoeValue,1,99999)?def.range.aoeValue+' ft.':'',info(def.range?.aoeType,60)].filter(Boolean).join(' ');
  return defined({material:info(def.componentsDescription,400),area,casting,source:info(source),
    legacy:def.isLegacy===true||undefined,alwaysPrepared:spell.alwaysPrepared===true||undefined,
    castAt:pick(spell.castAtLevel,1,9),description:explanation(def,'spell')});
}
