import {included,equipmentSource} from './source-groups.mjs';
// Item instances store a stable catalog ID. A renamed blade still has its base
// weapon, and two copies can have different charge counts and attunement.
import {stock,ruleText} from './armory-extras.mjs';
import {equipmentMatch} from './gear-match.mjs';
import {gearIndex} from './gear.mjs';
import {dailyLimit} from '../item-powers.mjs';
import {containerMeta,containerRule} from '../container-load.mjs';

export const rarities=['Common','Uncommon','Rare','Very Rare','Legendary','Artifact'];
export const equipmentGroups=['Weapons','Armor','Ammunition','Wondrous Item','Potion','Scroll','Ring','Wand','Rod','Staff',
  'Gear','Gemstones','Tools','Focus','Gaming','Instrument','Poisons','Mounts','Vehicles','Trade goods','Services'];
const groupFor=(category,base)=>({
  Weapon:'Weapons',Gemstone:'Gemstones',Shield:'Armor',Poison:'Poisons',Mount:'Mounts','Land Vehicle':'Vehicles','Waterborne Vehicle':'Vehicles',
  'Trade Good':'Trade goods','Equipment Pack':'Gear','Spellcasting Focus':'Focus',
})[category]||category;
const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/['’]/g,'').replace(/[^a-z0-9+]+/g,' ').trim();
const index=new Map(),plain=new Map();
const aliases=[
  [/^Dancing /,'Dancing Sword'],[/^Demon /,'Demon Armor'],[/^Berserker /,'Berserker Axe'],[/^Vorpal /,'Vorpal Sword'],
  [/^Vicious /,'Vicious Weapon'],[/ of (Sharpness|Wounding|Life Stealing)$/,'Sword'],[/^Wand of the War Mage/,'War Mage'],
  [/^(Ring|Armor|Potion) of [A-Za-z]+ Resistance/,'of Resistance'],[/^Ammunition of .* Slaying/,'Ammunition of Slaying'],
  [/^Elven Chain/,'Elven Chain'],[/^Potion of \w+ Healing/,'Potion of Healing'],
];
function weaponBonus(name,base,text) {
  if(!gearIndex.get(base)?.die&&base!=='Net')return 0;
  if(/^Hammer of Thunderbolts/.test(name))return 1;
  return +(name.match(/\(\+([123])\)$/)?.[1]||text.match(/\+([123]) bonus (?:to|on) (?:your )?(?:weapon )?attack (?:and damage )?rolls/i)?.[1]||
    text.match(/\+([123]) (?:magic )?weapon/i)?.[1]||0);
}
function armorBonus(name,base,text) {
  if(!gearIndex.get(base)?.ac||name==='Arrow-Catching Shield')return 0;
  if(/^(?:Demon |Elven Chain|Glamoured )/.test(name))return 1;
  if(/^(?:Dwarven (Half )?Plate|Shield of the Cavalier)/.test(name))return 2;
  return +(name.match(/\(\+([123])\)$/)?.[1]||text.match(/\+([123]) bonus to (?:your )?(?:AC\b|Armor Class)/i)?.[1]||0);
}
const charges=(name,text)=>({
  'Staff of Defense':10,'Spider Staff':10,"Niko's Mace":6,'Staff of Charming':10,
  'Pipes of Haunting':3,'Pipes of the Sewers':3,'Eyes of Charming':3,'Figurine of Wondrous Power (Ivory Goats)':24,
  'Winged Boots':/charges/i.test(text)?4:0,'Ring of Three Wishes':3,'Ring of Spell Storing':5,
  'Ioun Stone (Absorption)':20,'Ioun Stone (Greater Absorption)':text.includes('50 levels')?50:20,
  'Ioun Stone (Reserve)':3,'Pearl of Power':1,'Spell-Refueling Ring':1,'Sending Stones':1,'Dagger of Venom':1,
}[name]??(/^(?:Luck Blade|Nine Lives Stealer|Figurine of Wondrous Power)/.test(name)?0:
  +(text.match(/\b(?:has|holds|with|contains|stores) (\d+) charges?\b/i)?.[1]||0)));
export function catalogItem(id) {
  const pos=index.get(id);
  if(pos==null)return;
  const [,name,category,year,base,listedWeight,price,size,rarity,requirement,txt,source]=stock[pos];
  const weight=containerRule(id)?.fixed??listedWeight;
  const g=gearIndex.get(base);
  const text=ruleText[txt]|| (g?.die?g.die+' '+g.type+' damage. '+g.traits+'.':
    name==='Spellbook'?'A book for recording known Wizard spells, including those you have not prepared.':
    'A spellcasting focus can stand in for material components without a listed cost that the spell does not consume.');
  const magic=!!rarity,attune=!!requirement;
  const net=base==='Net'&&year===14;
  const chargeMax=magic?dailyLimit(id.slice(3),year===14)||charges(name,text):0;
  const weapon=weaponBonus(name,base,text),armor=armorBonus(name,base,text);
  const consumable=['Potion','Scroll','Ammunition','Poisons'].includes(groupFor(category))||/^(Bead of Nourishment|Elemental Gem|Feather Token|Manual of .+ Golems)/.test(name);
  return {id,name,base,price,size,weight,year,category,rarity,magic,attune,requirement,chargeMax,description:text,
    group:groupFor(category),weapon,armor,consumable,
    service:category==='Services',canEquip:!!(net||g?.die||g?.ac||attune||magic&&!consumable),
    source:source|| (year===14?'SRD 5.1 · 2014':'SRD 5.2.1 · 2024')};
}
for(const [i,[id,name,,,base,,,,rarity]] of stock.entries()) {
  index.set(id,i);
  if(id.startsWith('24-')&&(!rarity||gearIndex.has(name)))plain.set(name,id);
}
export const catalogByName=name=>catalogItem(plain.get(name));
export const hasCatalog=id=>index.has(id);
export function gearRule(c,active=true) {
  const base=gearIndex.get(c.base);
  const rule={...(base||{name:c.name,group:c.group}),weight:c.weight,price:c.price,size:c.size,catalog:c.id,
    magic:c.magic,enchantment:active||c.id==='14-hammer-of-thunderbolts'?c.weapon:0,armorBonus:active?c.armor:0};
  if(c.year===14){
    delete rule.mastery;
    if(c.base==='Trident')Object.assign(rule,{die:'1d6',traits:'Thrown, Versatile (1d8)'});
    if(c.base==='Lance')Object.assign(rule,{die:'1d12',traits:'Reach, Special'});
    if(c.base==='War Pick')rule.traits='';
  }
  if(c.year===14&&c.base==='Net')Object.assign(rule,{group:'Martial Ranged',traits:'Thrown, Special',ranged:true,range:'5/15 ft.',die:'0',attackOnly:true,type:''});
  if(c.name.startsWith('Mithral Armor'))Object.assign(rule,{stealth:false,required:0});
  if(active&&c.name.startsWith('Repeating Shot'))rule.traits=rule.traits.replace(/,? Loading/,'')+' · Self-loading';
  if(active&&c.name.startsWith('Returning Weapon'))rule.traits+=' · Returns after a throw';
  if(active&&c.name.startsWith('Energy Bow'))rule.type='Force';
  if(active&&c.name==='Sun Blade'){rule.type='Radiant';rule.traits+=' · Finesse';}
  if(active&&c.name==='Dwarven Thrower'){rule.traits+=' · Thrown · Returns';rule.range='5 ft. / 20/60 ft.';}
  if(active&&c.name.startsWith('Hammer of Thunderbolts')){rule.traits+=' · Thrown (1 charge)'+(c.year===24?' · Returns':'');rule.range='5 ft. / 20/60 ft.';}
  if(active&&c.name==='Quarterstaff of the Acrobat'){rule.traits+=' · Thrown · Returns';rule.range='5 ft. / 30/120 ft.';}
  if(active&&c.name.startsWith('Elven Chain'))rule.trained=true;
  return rule;
}
export function catalogMeta(c){
  const g=gearRule(c);
  const container=containerRule(c.id,c.name,c.year===14);
  return {catalog:c.id,kind:g.die?'weapon':'item',managed:true,source:c.source,legacy:c.year===14,
    ...(c.base&&c.base!==c.name?{base:c.base}:{}),category:c.category,weight:c.weight,magic:c.magic,consumable:c.consumable,
    canAttune:c.attune,canEquip:c.canEquip,...(c.price!=null?{costCp:c.price}:{}),...(c.size>1?{bundleSize:c.size}:{}),...containerMeta(container),
    ...(c.rarity?{rarity:c.rarity}:{}),...(c.requirement?{attunement:c.requirement}:{}),
    ...(g.traits?{properties:g.traits}:{}),...(g.ac?{armor:g.ac+c.armor}:{}),...(g.required?{strength:g.required}:{}),
    ...(c.chargeMax?{chargeMax:c.chargeMax,chargesUsed:0}:{}),
    ...(c.description?{description:c.description.length>6000?c.description.slice(0,5940)+'… (full table in Browse equipment)':c.description}:{})};
}
export function entryFor(c) {
  return {catalog:c.id,from:-1,name:c.name,quantity:c.size,equipped:false,attuned:false,notes:'',weight:null};
}
let search;
export function queryArmory({itemSearch='',sources,gearGroup='',gearEdition='',gearRarity='',gearKind='',gearAttune='',gearPage=0},limit=24) {
  const exact=itemSearch.trim()?equipmentMatch(itemSearch,Number(gearEdition))?.id:'';
  const words=normalize(itemSearch).split(' ').filter(Boolean);
  if(!search)search=stock.map(([,name,cat,year,base,,,,rarity,requirement,,source])=>{
    const g=gearIndex.get(base);
    return normalize([name,cat,base,g?.traits,g?.mastery,g?.group,g?.type,g?.die,rarity,requirement,source,
      ...aliases.filter(([re])=>re.test(name)).map(([,s])=>s)].filter(Boolean).join(' '));
  });
  const result=[];
  for(const [i,[id,,cat,year,base,,,,rarity,need]] of stock.entries()) {
    if(sources&&sources!=='all'&&!included(sources,equipmentSource(year,stock[i][11])))continue;
    if(gearEdition&&gearEdition!=='all'&&year!==+gearEdition)continue;
    if(gearKind==='magic'&&!rarity||gearKind==='ordinary'&&rarity||gearGroup&&gearGroup!==groupFor(cat,base)||
        gearAttune==='yes'&&!need||gearAttune==='no'&&need||gearRarity&&rarity!==gearRarity)continue;
    if(id===exact)result.unshift(id);
    else if(words.every(w=>search[i].includes(w)))result.push(id);
  }
  const pages=Math.max(1,Math.ceil(result.length/limit)),page=Math.min(pages-1,Math.max(0,+gearPage||0));
  return {items:result.slice(page*limit,(page+1)*limit).map(catalogItem),count:result.length,pages,page};
}
export const libraryCounts={
  all:stock.length,magic:stock.filter(x=>x[8]).length,
  revised:stock.filter(x=>x[3]===24).length,legacy:stock.filter(x=>x[3]===14).length
};
