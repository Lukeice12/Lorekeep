// Rebuild with node scripts/prepare-armory.mjs [Open5e v2 JSON cache folder].
// Only CC BY SRD records enter this catalog. Personal libraries live in game data.
// Magic item identifiers remain stable when new variants are added or a price changes.
import {readFileSync, writeFileSync} from 'node:fs';
import {openRules as input} from './open-rules.mjs';
import assert from 'node:assert/strict';
import {coreGear as gear,gearIndex} from '../public/creator/gear.mjs';
const {list,supplement}=JSON.parse(readFileSync(new URL('./armory-supplement.json',import.meta.url)));
const magic=await input('magicitems'), supplies=await input('items'), services=await input('services');
assert(magic.length>=1250&&supplies.length>=430&&services.length>=25,'Incomplete SRD input');
const clean=s=>(s||'').replace(/[\u0000-\u0008\u000b-\u001f]/g,'').replace(/\\([*|_~])/g,'$1').replace(/\*{1,3}|_+/g,'')
  .replace(/\n?\s*\|[\s|:-]+\|\s*\n/g,'\n').replace(/^\s*\|(.+)\|\s*$/gm,(_,s)=>s.trim().replace(/\s*\|\s*/g,' · ')).replace(/ +\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
const norm=s=>s.toLowerCase().replace(/[^a-z0-9+]/g,'');
const slug=s=>s.normalize('NFKD').toLowerCase().replace(/\+/g,'plus-').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
const ordinary=new Map(gear.map(g=>[norm(g.name),g.name]));
function findBase(s) {
  if(!s)return '';
  s=s.replace(/^Crossbow, (.*)/,'$1 Crossbow').replace(/^(Arcane Focus|Holy Symbol|Druidic Focus|Musical Instrument|Gaming Set), /,'').replace(/ \([\d,.]+( GP)?\)$/,'');
  const key=norm(s);
  return ordinary.get(key)||ordinary.get(key+'armor')||({'crossbowbolts':'Bolts','bulletsfirearm':'Firearm bullets','bulletssling':'Sling bullets','blowgunneedles':'Needles','sprigofmistletoe':'Sprig of mistletoe','yewwand':'Yew wand'})[key]||'';
}
const rows=[],names=new Set(),texts=new Map();
function add({id,name,category,year=24,base='',weight,price=null,size=1,rarity='',need='',text=''}) {
  name=name.trim().replace('Obsidian Stead','Obsidian Steed');
  const unique=year+'|'+name.toLowerCase();
  assert(!names.has(unique),unique);
  names.add(unique);
  assert(!base||gearIndex.has(base),name+' missing '+base);
  const description=clean(text);
  if(!texts.has(description))texts.set(description,texts.size);
  const key=id||year+'-'+slug(name);
  assert(/^[a-z0-9_-]{1,80}$/.test(key),key);
  assert(!rarity||description,name+' needs rules');
  const mass=weight??gearIndex.get(base)?.weight??(category==='Potion'?0.5:0);
  assert(mass>=0&&mass<=99999&&Number.isInteger(size)&&size>0,name);
  rows.push([key,name,category,year,base,mass,price,size,rarity,need,texts.get(description)]);
}
const nameMap={'Scimitar of Speed':'Scimitar','Trident of Fish Command':'Trident','Dagger of Venom':'Dagger','Dwarven Thrower':'Warhammer','Javelin of Lightning':'Javelin','Sun Blade':'Longsword','Armor of Invulnerability':'Plate Armor','Dragon Scale Mail':'Scale Mail','Glamoured Studded Leather':'Studded Leather Armor','Mithral Armor (Half-Plate)':'Half Plate Armor'};
const resist=['Acid','Cold','Fire','Force','Lightning','Necrotic','Poison','Psychic','Radiant','Thunder'];
const scales={Black:'Acid',Blue:'Lightning',Brass:'Fire',Bronze:'Lightning',Copper:'Acid',Gold:'Fire',Green:'Poison',Red:'Fire',Silver:'Cold',White:'Cold'};
function variants(record){
  const name=record.name;
  if(/^(?:Armor|Ring|Potion) of Resistance\b/.test(name)){
    for(const element of resist) add({...record,name:name.replace('of Resistance','of '+element+' Resistance'),text:'Damage type · '+element+'\n\n'+record.text});
  } else if(name==='Dragon Scale Mail'){
    for(const [color,element] of Object.entries(scales)) add({...record,name:color+' '+name,text:'Dragon · '+color+' · '+element+' resistance\n\n'+record.text});
  } else if(/^Armor of Vulnerability/.test(name)){
    for(const element of ['Bludgeoning','Piercing','Slashing']) add({...record,name:name+' · '+element,text:'Resistance · '+element+'\n\n'+record.text});
  } else add(record);
}
for(const i of magic) {
  const name=i.name,year=i.document.key==='srd-2024'?24:14;
  let category=i.category.name,base=findBase(i.armor?.name||i.weapon?.name)||nameMap[name]||'';
  if(name.startsWith('Mace of '))base='Mace';
  if(category==='Staff')base='Quarterstaff';
  if(category==='Shield'||category==='Armor'&&/Shield/.test(name))base='Shield';
  if(/^(?:Ammunition|Arrow of Slaying)/.test(name)){category='Ammunition';base='';}
  if(base==='Half Plate Armor'&&name.startsWith('Mithral'))category='Armor';
  let need=i.requires_attunement?i.attunement_detail||'Requires Attunement':'';
  if(/^Holy Avenger/.test(name))need='Requires Attunement by a Paladin';
  const record={name,base,category,year,rarity:i.rarity.name,need,text:i.desc,
    weight:gearIndex.get(base)?.weight||Number(i.weight)||(category==='Potion'?0.5:0)};
  if(year===24){
    if(['Defender','Holy Avenger'].includes(name))continue; // unnecessary untyped duplicates
    if(/^(Defender|Flame Tongue) /.test(name)&&gearIndex.get(base)?.ranged)continue;
    if(name==='Dragon Slayer'){
      for(const g of gear.filter(g=>g.die&&g.name!=='Double-Bladed Scimitar'))
        add({...record,name:name+' ('+g.name+')',weight:g.weight,base:g.name});
      continue;
    }
  }
  variants(record);
}
// Supplement records absent from the upstream 5.2 dataset with the revised 5.2.1 text.
for(const [name,[header,...blocks]] of Object.entries(supplement)){
  const category=header.split(/ [(]|,/)[0],text=blocks.join('\n\n');
  const rarity=header.match(/, (Uncommon|Common|Very Rare|Rare|Legendary)/)?.[1];
  const need=header.match(/\((Requires Attunement[^)]*)\)/)?.[1]||'';
  if(name==='Ioun Stone'){
    const parts=text.split(/\n\n(?=[A-Za-z ]+ \((?:Very Rare|Rare|Legendary)\)\.)/),intro=parts.shift();
    assert.equal(parts.length,14);
    for(const stone of parts){
      const [,type,rarity]=stone.match(/^([A-Za-z ]+) \(([^)]+)\)/);
      add({name:name+' ('+type+')',category,rarity,need,text:stone+'\n\n'+intro});
    }
  } else if(name==='Potion of Giant Strength'){
    for(const [type,score,rarity] of [['Hill',21,'Uncommon'],['Frost or Stone',23,'Rare'],['Fire',25,'Rare'],['Cloud',27,'Very Rare'],['Storm',29,'Legendary']])
      add({name:name+' ('+type+')',category,rarity,text:'Strength '+score+' for 1 hour.\n\n'+text});
  } else if(name==='Potions of Healing'){
    for(const [tier,dice,rarity] of [['','2d4+2','Common'],['Greater ','4d4+4','Uncommon'],['Superior ','8d4+8','Rare'],['Supreme ','10d4+20','Very Rare']])
      add({name:'Potion of '+tier+'Healing',category,price:tier?null:5000,rarity,text:'Regain '+dice+' HP. Use a Bonus Action to drink this potion or administer it to a creature within 5 feet.\n\n'+text});
  } else if(name==='Spell Scroll'){
    for(const [level,dc] of [13,13,13,15,15,17,17,18,18,19].entries()){
      const rarity=['Common','Uncommon','Rare','Very Rare','Legendary'][level<2?0:level<4?1:level<6?2:level<9?3:4];
      add({name:'Spell Scroll ('+(level?'Level '+level:'Cantrip')+')',category,price:[3000,5000][level]??null,rarity,text:'Save DC '+dc+' · Attack +'+(dc-8)+'\n\n'+text});
    }
  } else if(name==='Energy Bow'){
    for(const base of ['Longbow','Shortbow'])add({name:name+' ('+base+')',base,category,rarity,need,text});
  } else {
    const base=header.match(/^(?:Armor|Weapon) \(([^)]+)\)/)?.[1]||'';
    add({name,category,rarity,need,text,base});
  }
}
const descriptions=new Map(),extras=[];
for(const i of supplies){
  const year=i.document.key==='srd-2024'?24:14;
  let name=i.name,category=i.category.name;
  if(['Ioun Stone','Potion of Giant Strength','Potions of Healing','Potion of Healing','Spell Scroll'].includes(name))continue;
  const base=findBase(name)||({'Gaming Set, Dice':'Dice Set','Gaming Set, Dragonchess':'Dragonchess Set','Gaming Set, Playing Cards':'Playing Card Set','Gaming Set, Three-Dragon Ante':'Three-Dragon Ante Set','Clothes, Fine':'Fine Clothes',"Clothes, Traveler's":'Traveler’s Clothes'})[name]||'';
  if(year===24&&base) {descriptions.set(base,i.desc);continue;}
  if(year===14&&names.has(year+'|'+name.toLowerCase()))continue;
  if(['Weapon','Armor'].includes(category)&&!base)category='Gear';
  if(category==='Adventuring Gear')category='Gear';
  const size=category==='Ammunition'?Number(name.match(/\((\d+)\)/)?.[1]||1):1;
  const cost=i.cost==null?null:Math.round(Number(i.cost)*100);
  if(size>1)name=name.replace(/ \(\d+\)$/,'');
  extras.push({name,category,year,base,weight:+i.weight/size,price:cost||null,size,text:i.desc});
}
for(const g of gear){
  if(names.has('24|'+g.name.toLowerCase()))continue;
  const category=g.die?'Weapon':g.ac?'Armor':g.group;
  add({name:g.name,base:g.name,price:g.price,size:g.size,category,text:descriptions.get(g.name)||''});
}
for(const row of extras)if(!names.has(row.year+'|'+row.name.toLowerCase()))add(row);
for(const i of services){
  add({name:i.name,price:Math.round(Number(i.cost)*100),category:'Services',text:[i.detail,i.desc].filter(Boolean).join('\n')});
}
const family={
  'Ammunition of Slaying':'Ammunition of Dragon Slaying','Berserker Axe':'Berserker Greataxe','Dancing Sword':'Dancing Longsword','Demon Armor':'Demon Plate Armor','Potions of Healing':'Potion of Healing','Sword of Life Stealing':'Longsword of Life Stealing',
  'Sword of Wounding':'Longsword of Wounding','Sword of Sharpness':'Longsword of Sharpness','Vicious Weapon':'Vicious Longsword','Vorpal Sword':'Vorpal Longsword',
  'Ammunition':'Ammunition (+1)','Armor':'Plate Armor (+1)','Weapon':'Longsword (+1)','Shield':'Shield (+1)',
  'Armor of Resistance':'Armor of Fire Resistance','Potion of Resistance':'Potion of Fire Resistance','Ring of Resistance':'Ring of Fire Resistance',
};
const covered=list.map(s=>{
  const label=s.split(', +')[0],alias=family[label]||label;
  const match=rows.find(([id,name,category,year,base,weight,price,size,rarity])=>year===24&&rarity&&norm(name).includes(norm(alias)));
  return [s,match?.[0]];
});
assert.deepEqual(covered.filter(([,id])=>!id),[],'Every SRD 5.2.1 magic item heading must have a playable entry');
assert.equal(new Set(covered.map(([s])=>s)).size,258);
const ids=new Set();
for(const [id,name,cat,year,base,weight,price,size,rarity] of rows){
  assert(!ids.has(id),'Duplicate '+id);ids.add(id);
  if(rarity&&['Armor','Weapon','Shield'].includes(cat))assert(base,name+' needs a base');
}
rows.sort((a,b)=>a[1].localeCompare(b[1],'en-US')||b[3]-a[3]);
function table(key,entries){return 'export const '+key+'=[\n'+entries.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n';}
writeFileSync(new URL('../public/creator/armory-data.mjs',import.meta.url),
  '// SRDs 5.2.1 and 5.1 via Open5e. CC BY 4.0, Wizards of the Coast LLC. See attribution.mjs and SRD.md.\n'+
  '// Generated by scripts/prepare-armory.mjs. Columns: ID, name, category, year, base, pounds, copper, pack size, rarity, attunement, text index.\n'+
  table('stock',rows)+table('ruleText',[...texts.keys()]));
console.log(covered.length+' revised magic item families accounted for',rows.length+' entries',texts.size+' unique descriptions');
for(const edition of [24,14]){
  const records=rows.filter(r=>r[3]===edition);
  console.log(edition,records.length,records.filter(r=>r[8]).length,'magic');
}
