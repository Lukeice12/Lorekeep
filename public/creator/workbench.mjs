import {catalogItem,entryFor} from './armory.mjs';
import {equipmentMatch} from './gear-match.mjs';
import {stock} from './armory-extras.mjs';
import {armorInfusion,olderArtificer,artisanStep} from './earlier-artificer.mjs';
import {specialistProgress} from './specialists.mjs';

export function workshop(b) {
  const c=b.classes.find(c=>c.name==='Artificer');
  if(!c||c.level<2)return;
  const old=olderArtificer(c),armorer=c.subclass==='Armorer'&&c.level>=9;
  const extra=armorer?(old?2:1):0;
  const known=old?['infusions']:['plans',...armorer?['armorPlan']:[]];
  const options=known.flatMap(k=>b.picks['Artificer.'+k]||[]);
  const primary=old?'Artificer.infused':'Artificer.crafted';
  const equipped=b.picks[primary]||[];
  const armor=old&&armorer?(b.picks['Artificer.armorInfused']||[]):[];
  const active=[...equipped,...armor];
  const max=old?artisanStep(c.level,'items'):specialistProgress.Artificer.items[c.level-1]+extra;
  return {old,c,extra,primary,equipped,armor,max,options,active,capacity:max+(old?extra:0)};
}

// Select concrete base items and variants. Never resolve a free-form name
// into an arbitrary price, bonus or charge count from the client.
const cache=new Map();
export function recipeItems(c,pick){
  if(!c||!pick)return [];
  const old=olderArtificer(c),year=old?14:24,level=c.level;
  const bonus=level>=10?2:1;
  const key=year+'-'+bonus+'-'+pick;
  if(cache.has(key))return cache.get(key);
  let name=pick.replace(/^Replicate · /,'');
  if(name==='Enhanced Defense')name='Defense +'+bonus;
  if(name==='Enhanced Weapon')name='Weapon +'+bonus;
  if(name==='Enhanced Arcane Focus')name+=' (+'+bonus+')';
  let filter;
  const plus=/^(Armor|Weapon|Defense) \+(\d)$/.exec(name);
  if(plus)filter=(n,cat,base)=>n.endsWith('(+'+plus[2]+')')&&
    (plus[1]==='Defense'?cat==='Armor'||cat==='Shield':cat===plus[1]&&base!=='Shield');
  else if(['Armor of Resistance','Resistant Armor'].includes(name))filter=n=>/^Armor of .+ Resistance \(/.test(n);
  else if(name==='Elven Chain')filter=n=>n.startsWith('Elven Chain');
  else if(name==='Flame Tongue')filter=n=>n.startsWith('Flame Tongue ');
  else if(/^Common /.test(name))filter=(n,cat,base,rarity)=>rarity==='Common'&&!['Potion','Scroll'].includes(cat);
  else if(/^(Rare|Uncommon) Wondrous Item$/.test(name))filter=(n,cat,base,rarity)=>cat==='Wondrous Item'&&name.startsWith(rarity+' ');
  else if(['Armor of Magical Strength','Arcane Propulsion Armor','Repeating Shot','Returning Weapon','Radiant Weapon','Dazzling Weapon','Weapon of Warning'].includes(name)||
    old&&name==='Mind Sharpener')filter=n=>n.startsWith(name+' (');
  const chosen=filter?stock.filter(([,n,cat,y,base,,,,rarity])=>rarity&&year===y&&filter(n,cat,base,rarity)).map(([id])=>id):
    [equipmentMatch(name,year)?.id].filter(Boolean);
  if(chosen.length){
    if(cache.size>=200)cache.clear();
    cache.set(key,chosen);
  }
  return chosen;
}
export function readyPlan(b,plan) {
  const shop=workshop(b);
  if(!shop||!shop.options.includes(plan))return {error:'Choose a known plan in Class.'};
  const owned=b.items.find(i=>i.craft===plan);
  if(owned)return {error:'In inventory · '+owned.name};
  if(b.items.length>=150)return {error:'Remove an item before adding another.'};
  if(!recipeItems(shop.c,plan).length)return {error:'Use Custom item for this table option.'};
  if(shop.active.includes(plan))return {field:null};
  if(shop.old&&shop.extra&&armorInfusion(plan)&&shop.armor.length<shop.extra)return {field:'Artificer.armorInfused'};
  if(shop.equipped.length<shop.max)return {field:shop.primary};
  return {error:'All eligible slots are occupied. Retire a creation or change the active list under Class.'};
}
export function craftItem(b,plan,id){
  const {field,error}=readyPlan(b,plan);
  if(error)throw Error(error);
  if(!recipeItems(workshop(b).c,plan).includes(id))throw Error('Choose a matching item.');
  const item={...entryFor(catalogItem(id)),craft:plan};
  if(field)(b.picks[field]??=[]).push(plan);
  b.items.push(item);
  return item;
}
export function removeCreation(b,index){
  const plan=b.items[index]?.craft;
  if(plan)for(const k of ['infused','crafted','armorInfused']){
    const key='Artificer.'+k;
    if(b.picks[key])b.picks[key]=b.picks[key].filter(n=>n!==plan);
  }
  b.items.splice(index,1);
}
