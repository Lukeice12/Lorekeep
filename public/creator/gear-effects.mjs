// Only apply continuous effects with a known value. A reaction, daily power,
// situational modifier or expenditure always stays under the player's control.
import {addEnchantment} from '../enchantment.mjs';
import {catalogItem,gearRule} from './armory.mjs';
const types={Black:'Acid',Blue:'Lightning',Brass:'Fire',Bronze:'Lightning',Copper:'Acid',Gold:'Fire',Green:'Poison',Red:'Fire',Silver:'Cold',White:'Cold'};
const boost=['Strength','Agility','Fortitude','Intellect','Insight','Leadership'];
const giant={Hill:21,'Frost or Stone':23,Frost:23,Stone:23,Fire:25,Cloud:27,Storm:29};
const index=i=>catalogItem(i.catalog||i.meta?.catalog);
export const charged=(c,i)=>!c.attune||i.attuned;
export function gearBenefits(items=[]){
  const mods={armor:0,saves:0,pb:0,checks:0,spellAttack:0,spellDc:0,darkvision:0,visionMin:0,
    floor:[0,0,0,0,0,0],increase:[0,0,0,0,0,0],skills:{},resist:[],immune:[],senses:[],swim:0};
  const seen=new Set();
  let wornBelt=false,wornGauntlets=false,giantStrength=0,hammer14=false,hammer24=false;
  for(const item of items){
    if(!item.quantity)continue;
    if(item.enchant||item.meta?.enchant)addEnchantment(mods,item,seen);
    const c=index(item);
    if(!c?.magic||c.consumable)continue;
    const name=c.name,key=name.startsWith('Luck Blade')?'Luck Blade':name;
    if(name.startsWith('Berserker ')&&item.attuned)mods.berserker=true;
    if(!item.equipped)continue;
    const belt=name.match(/^Belt of Giant Strength \((.+)\)$/)?.[1]||name.match(/^Belt of (.+) Giant Strength$/)?.[1];
    if(belt&&giant[belt])wornBelt=true;
    if(name==='Gauntlets of Ogre Power')wornGauntlets=true;
    if(!charged(c,item))continue;
    if(name.startsWith('Hammer of Thunderbolts')){
      if(c.year===14)hammer14=true;
      else hammer24=true;
    }
    if(seen.has(key))continue;
    seen.add(key);
    mods.armor+=c.armor;
    if(belt&&giant[belt])giantStrength=Math.max(giant[belt],giantStrength);
    if(/^Ioun Stone /.test(name)){
      const mode=name.slice(12,-1),i=boost.indexOf(mode);
      if(i!==-1)mods.increase[i]+=2;
    }
    const resistance=name.match(/^(?:Armor|Ring) of (\w+) Resistance/)?.[1]||
      (/Dragon Scale Mail$/.test(name)?types[name.split(' ')[0]]:'')||name.match(/^Armor of Vulnerability.* · (\w+)$/)?.[1]||name.match(/^Armor of Vulnerability \((\w+)\)$/)?.[1];
    if(resistance)mods.resist.push(resistance);
    if(/^Frost Brand/.test(name))mods.resist.push('Fire');
    if(/^(Wand of the War Mage|Enhanced Arcane Focus)/.test(name))mods.spellAttack+=+name.match(/\+(\d)/)?.[1]||0;
    if(/^Arcane Propulsion Armor/.test(name))mods.propulsion=true;
    if(/^Wraps of Unarmed Power/.test(name))mods.wraps=Math.max(mods.wraps||0,+name.match(/\+(\d)/)?.[1]||0);
    switch(key){
      case 'Gauntlets of Ogre Power':giantStrength=Math.max(giantStrength,19);break;
      case 'Thunderous Greatclub':mods.floor[0]=Math.max(mods.floor[0],20);break;
      case 'Amulet of Health':mods.floor[2]=Math.max(19,mods.floor[2]);break;
      case 'Headband of Intellect':mods.floor[3]=Math.max(19,mods.floor[3]);break;
      case 'Belt of Dwarvenkind':mods.increase[2]+=2;mods.visionMin=Math.max(mods.visionMin,60);mods.resist.push('Poison');break;
      case 'Staff of Defense':mods.armor++;break;
      case 'Scarab of Protection':if(c.year===24)mods.armor++;break;
      case 'Efreeti Chain Shirt':case 'Efreeti Chain Mail':mods.immune.push('Fire');break;
      case 'Ioun Stone (Mastery)':mods.pb++;break;
      case 'Ioun Stone (Protection)':mods.armor++;break;
      case 'Ring of Protection':case 'Cloak of Protection':mods.armor++;mods.saves++;break;
      case 'Stone of Good Luck (Luckstone)':case 'Stone of Good Luck':mods.checks++;mods.saves++;break;
      case 'Luck Blade':mods.saves++;break;
      case 'Robe of Stars':mods.saves++;break;
      case 'Cloak of Arachnida':mods.resist.push('Poison');mods.climb=true;break;
      case 'Shield of Missile Attraction':mods.resist.push('Ranged weapon damage');break;
      case 'Armor of Invulnerability':
        if(c.year===14)mods.resist.push('Nonmagical damage');
        else mods.resist.push('Bludgeoning','Piercing','Slashing');
        break;
      case 'Ring of Elemental Command (Air)':mods.resist.push('Lightning');mods.flyWalk=true;break;
      case 'Ring of Elemental Command (Earth)':mods.resist.push('Acid');break;
      case 'Ring of Elemental Command (Water)':mods.swim=Math.max(mods.swim,60);break;
      case 'Ring of Elemental Command (Fire)':mods.immune.push('Fire');break;
      case 'Ring of Fire Elemental Command':mods.resist.push('Fire');break;
      case 'Helm of Telepathy':if(c.year===24)mods.senses.push('Telepathy 30 ft.');break;
      case 'Periapt of Health':if(c.year===14)mods.immune.push('Disease');break;
      case 'Bracers of Defense':mods.bracers=true;break;
      case 'Bracers of Archery':mods.archery=true;break;
      case 'Robe of the Archmagi':case 'Robe of the Archmage':mods.robe=true;mods.spellAttack+=2;mods.spellDc+=2;break;
      case 'Staff of Power':mods.armor+=2;mods.saves+=2;mods.spellAttack+=2;break;
      case 'Staff of the Woodlands':case 'Staff of the Magi':case 'Talisman of Pure Good':case 'Talisman of Ultimate Evil':mods.spellAttack+=2;break;
      case 'Gloves of Thievery':mods.skills['sleight of hand']=5;break;
      case 'Gloves of Swimming and Climbing':mods.swimWalk=true;mods.climb=true;break;
      case 'Slippers of Spider Climbing':mods.climb=true;break;
      case 'Boots of Striding and Springing':mods.stride=true;break;
      case 'Ring of Warmth':if(c.year===14)mods.resist.push('Cold');break;
      case 'Boots of the Winterlands':case 'Staff of Frost':mods.resist.push('Cold');break;
      case 'Staff of Fire':mods.resist.push('Fire');break;
      case 'Brooch of Shielding':mods.resist.push('Force');break;
      case 'Periapt of Proof against Poison':mods.immune.push('Poison','Poisoned condition');break;
      case 'Ring of Swimming':case 'Cloak of the Manta Ray':mods.swim=Math.max(mods.swim,name==='Ring of Swimming'?40:60);break;
      case 'Goggles of Night':mods.darkvision+=60;break;
      case 'Robe of Eyes':mods.visionMin=Math.max(120,mods.visionMin);mods.senses.push(c.year===24?'Truesight 120 ft.':'See invisible creatures and objects and the Ethereal Plane within 120 ft.');break;
    }
  }
  // The earlier hammer requires both pieces to be worn. The revised one
  // increases the score granted by one attuned item. Never stack hammers.
  if(hammer14&&wornBelt&&wornGauntlets)mods.giantsBane=true;
  else if(hammer24&&giantStrength)giantStrength=Math.min(30,giantStrength+4);
  mods.floor[0]=Math.max(mods.floor[0],giantStrength);
  return mods;
}
export function gearScore(m,base,i){
  const score=Math.max(base,m.floor[i],Math.min(20,base+m.increase[i]));
  return i===0&&m.giantsBane?Math.max(score,Math.min(30,score+4)):score;
}
export function armorFromGear(m,armor,shield){
  return m.armor+(m.bracers&&!armor&&!shield?2:0);
}
export function equipmentChecks(rows,quiet=false){
  const effects=[];
  for(const row of rows){
    const c=index(row),item=row.meta?.ref;
    if(!c||!item||!row.equipped||!row.quantity)continue;
    const add=(name,condition,mode='advantage',attune=c.attune)=>effects.push({name,source:row.name,mode,item,...(attune?{attune:true}:{}),...(condition?{condition}:{})});
    const saves=condition=>['strength','dexterity','constitution','intelligence','wisdom','charisma'].forEach(stat=>add(stat,condition));
    if(gearRule(c).stealth&&!(quiet&&gearRule(c).group==='Medium Armor'))add('stealth',null,'disadvantage',false);
    if(!charged(c,row))continue;
    const legacy=c.year===14;
    if(['Sentinel Shield','Helm of Awareness','Rod of Alertness'].includes(c.name)||!legacy&&c.name==='Ioun Stone (Awareness)'){
      add('initiative');add('perception');
    }
    if(c.name.startsWith('Weapon of Warning'))add('initiative');
    if(c.name==='Boots of Elvenkind')add('stealth',legacy?'When moving quietly.':'');
    if(c.name==='Cloak of Elvenkind')add('stealth',legacy?'While the hood is up and you are hiding.':'');
    if(c.name==='Cloak of the Bat')add('stealth');
    if(c.name==='Eyes of Minute Seeing')add('investigation','When examining something within 1 ft.');
    if(c.name==='Robe of Eyes'||c.name==='Eyes of the Eagle')add('perception','Checks that rely on sight.');
    if(c.name==='Quarterstaff of the Acrobat')add('acrobatics','While holding the staff or pole.');
    if(c.name==='Belt of Dwarvenkind'){
      add('persuasion',legacy?'When interacting with dwarves.':'When interacting with dwarves or duergar.');
      saves(legacy?'Against poison if you are not a dwarf.':'To avoid or end Poisoned unless you are a dwarf or duergar.');
    }
    if(c.name==='Necklace of Adaptation')saves(legacy?'Against harmful gases or vapors.':'To avoid or end Poisoned.');
    if(c.name==='Periapt of Health'&&!legacy)saves('To avoid or end Poisoned.');
    if(c.name==='Dragonguard'||c.name.endsWith('Dragon Scale Mail'))saves(legacy&&c.name!=='Dragonguard'?
      'Against a dragon’s breath weapon or Frightful Presence.':'Against a dragon’s breath weapon.');
    if(c.name==='Ring of Spell Turning')saves(legacy?'Against spells targeting only you that have no area of effect.':'Against spells.');
    if(['Mantle of Spell Resistance','Scarab of Protection','Staff of the Magi'].includes(c.name))saves('Against spells.');
    if(['Spellguard Shield','Robe of the Archmagi','Robe of the Archmage'].includes(c.name)||c.name.startsWith('Holy Avenger '))saves('Against spells and other magical effects.');
  }
  return effects;
}
