import {instruments} from './catalog.mjs';
import {gear,gearIndex} from './gear.mjs';
import {trainedWeapon} from './choices.mjs';
import {classic} from './classic.mjs';

// Each field is a real choice, with mutually exclusive bundles and
// proficiency checks. Unset fields preview the first eligible loadout.
const melee=type=>gear.filter(g=>g.group===type+' Melee'&&g.mastery).map(g=>g.name);
const simpleMelee=melee('Simple'),martialMelee=melee('Martial');
const simple=[...simpleMelee,'Dart','Light Crossbow','Shortbow','Sling'];
const martial=[...martialMelee,'Blowgun','Hand Crossbow','Heavy Crossbow','Longbow','Net'];
const dungeoneer='Dungeoneer’s Pack',explorer='Explorer’s Pack',scholar='Scholar’s Pack',priest='Priest’s Pack';
const crossbow='Light Crossbow with 20 bolts',bow='Shortbow with quiver and 20 arrows';
export const wealthDice=name=>({dice:({Barbarian:2,Druid:2,Rogue:4,Sorcerer:3,Wizard:4,Warlock:4})[name]||5,factor:name==='Monk'?1:10});
export function startingKit(b,trained,scores=b.base){
  const c=b.classes[0];
  if(!classic(c))return;
  const n=c.name,fields=[],pack=[0];
  const [strength,dexterity]=scores,style=b.picks[n+'.style']?.[0];
  const choose=(key,title,values,defaultName)=>{
    const id='kit.'+n+'.'+key,value=b.picks[id]?.[0];
    const current=values.includes(value)?value:defaultName&&values.includes(defaultName)?defaultName:values[0];
    fields.push({key:id,title,values,current});
    return current;
  };
  const wear=(name)=>pack.push('*'+name);
  const ranged=()=>{
    const choice=choose('ranged','Ranged or backup weapon',[crossbow,...simple]);
    if(choice===crossbow)pack.push('*Light Crossbow','20 Bolts');else wear(choice);
  };
  const twoMartial=()=>{
    const main=style==='Great Weapon Fighting'?'Greatsword':style==='Two-Weapon Fighting'?'Scimitar':dexterity>strength?'Rapier':'Longsword';
    wear(choose('martial','Martial weapon',martial,main));
    const second=choose('second','Shield or another martial weapon',['Shield',...martial],style==='Two-Weapon Fighting'?'Shortsword':'Shield');
    wear(second);
  };
  const packType=(...values)=>pack.push(choose('pack','Travel pack',values));
  const symbol=()=>pack.push(choose('holy','Holy symbol',['Amulet','Emblem','Reliquary']));
  const focus=()=>pack.push(choose('arcane','Component pouch or arcane focus',['Component Pouch','Crystal','Orb','Rod','Staff','Wand']));
  switch(n){
    case 'Artificer':
      wear(choose('first','First simple weapon',simple,'Dagger'));
      pack.push(choose('second','Second simple weapon',simple,'Mace'),'Light Crossbow','20 Bolts');
      wear(choose('armor','Starting armor',['Studded Leather Armor','Scale Mail'],dexterity<18&&strength>=9?'Scale Mail':'Studded Leather Armor'));
      pack.push('Thieves’ Tools',dungeoneer);break;
    case 'Barbarian':{
      wear(choose('main','Martial melee weapon',martialMelee,'Greataxe'));
      const backup=choose('backup','Handaxes or simple weapon',['Two handaxes',...simple]);
      if(backup==='Two handaxes')pack.push('*2 Handaxe');else wear(backup);
      pack.push(explorer,'4 Javelin');break;
    }
    case 'Bard':
      wear(choose('weapon','Weapon',['Rapier','Longsword',...simple]));
      packType('Diplomat’s Pack','Entertainer’s Pack');
      pack.push(choose('instrument','Musical instrument',instruments,b.picks['Bard.instruments']?.[0]||'Lute'),'*Leather Armor','*Dagger');break;
    case 'Cleric':
      wear(choose('main','Melee weapon',trainedWeapon(b,gearIndex.get('Warhammer'))?['Mace','Warhammer']:['Mace']));
      wear(choose('armor','Armor',['Scale Mail','Leather Armor',...trained.armor.has('Heavy armor')?['Chain Mail']:[]],
        strength>=13&&dexterity<14?'Chain Mail':dexterity>=20?'Leather Armor':'Scale Mail'));
      ranged();packType(priest,explorer);wear('Shield');symbol();break;
    case 'Druid':
      {
        const other=choose('shield','Wooden shield or simple weapon',['Shield',...simple]);
        pack.push(other==='Shield'?'*Shield':other);
      }
      wear(choose('main','Melee weapon',['Scimitar',...simpleMelee]));
      pack.push('*Leather Armor',explorer,choose('focus','Druidic focus',['Sprig of mistletoe','Wooden staff','Yew wand']));break;
    case 'Fighter':{
      const light='Leather Armor with Longbow and 20 arrows';
      const armor=choose('armor','Armor and ranged gear',['Chain Mail',light],style==='Archery'||strength<13?light:'Chain Mail');
      if(armor==='Chain Mail')wear(armor);else pack.push('*Leather Armor','Longbow','20 Arrows');
      twoMartial();
      if(choose('backup','Backup weapons',[crossbow,'Two handaxes'])===crossbow)pack.push('*Light Crossbow','20 Bolts');else pack.push('*2 Handaxe');
      packType(dungeoneer,explorer);break;
    }
    case 'Monk':
      wear(choose('main','Weapon',['Shortsword',...simple]));
      packType(dungeoneer,explorer);pack.push('10 Dart');break;
    case 'Paladin':{
      twoMartial();
      const spare=choose('backup','Javelins or simple melee weapon',['Five javelins',...simpleMelee]);
      if(spare==='Five javelins')pack.push('5 Javelin');else wear(spare);
      packType(priest,explorer);wear('Chain Mail');symbol();break;
    }
    case 'Ranger':
      wear(choose('armor','Armor',['Scale Mail','Leather Armor'],dexterity>=20?'Leather Armor':'Scale Mail'));
      if(choose('pair','Melee weapons',['Two shortswords','Two simple melee weapons'])==='Two shortswords')pack.push('*2 Shortsword');
      else for(const i of [1,2])wear(choose('main'+i,'Simple melee weapon '+i,simpleMelee));
      packType(dungeoneer,explorer);pack.push('*Longbow','Quiver','20 Arrows');break;
    case 'Rogue':
      wear(choose('main','Melee weapon',['Rapier','Shortsword']));
      if(choose('second','Second weapon',[bow,'Shortsword'])===bow)pack.push('*Shortbow','Quiver','20 Arrows');else wear('Shortsword');
      packType('Burglar’s Pack',dungeoneer,explorer);pack.push('*Leather Armor','2 Dagger','Thieves’ Tools');break;
    case 'Sorcerer':ranged();focus();packType(dungeoneer,explorer);pack.push('*2 Dagger');break;
    case 'Warlock':
      ranged();focus();packType(scholar,dungeoneer);wear('Leather Armor');
      wear(choose('simple','Additional simple weapon',simple));pack.push('2 Dagger');break;
    case 'Wizard':
      wear(choose('main','Weapon',['Quarterstaff','Dagger'],dexterity>strength?'Dagger':'Quarterstaff'));focus();packType(scholar,explorer);pack.push('Spellbook');break;
  }
  return {pack,fields,...wealthDice(n)};
}
