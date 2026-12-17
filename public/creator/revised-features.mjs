import {signed} from '../dice-model.mjs';
import {allegiance,newShots,revised,vestigeDamage} from './revised-choices.mjs';

const uses=(max=1,recovery='long')=>({max:Math.max(1,max),recovery});
const short=n=>uses(n,'short');
const bonus={activation:'bonus'},reaction={activation:'reaction'},action={activation:'action'};
const roll=(damage,damageType)=>({damage,damageType});
const mod=(dice,amount)=>dice+(amount?signed(amount):'');
const shotDie=n=>n>=18?12:n>=15?10:n>=10?8:6;
const val=(b,key)=>b.picks[key]?.[0];

// These powers belong only to the named edition. Do not silently mix in
// counters or damage from a legacy path with a similarly named feature.
export function revisedPower(c,name,r,b) {
  if (!revised(c)) return;
  const n=c.level,[,dex,,int,wis,cha]=r.mods;
  const save=(ability,stat)=>({save:ability,dc:8+r.pb+stat});
  switch (name) {
    case 'Bladesong':return {...uses(int),...bonus,note:r.song?'Active · add '+Math.max(1,int)+' to saves to maintain concentration.':
      'Choose Active in Class without armor or shield. Arcane Recovery restores one use.'};
    case 'Song of Defense':return {...reaction,note:'Reduce damage by 5 × the slot level.'};
    case 'Song of Victory':return bonus;
    case 'Benign Transposition':return {...uses(int),...bonus,range:n>=6?'60 ft.':'30 ft.'};
    case 'Durable Summons':return roll(String(n*2),'Temporary HP');
    case 'Splintered Summons':return uses();
    case 'Hypnotic Presence':return {...uses(int),...action,...save('wisdom',int),range:'10 ft.'};
    case 'Split Enchantment':return uses(int);
    case 'Instinctive Charm':return {...reaction,...uses(),...save('wisdom',int),range:'30 ft.'};
    case 'Alter Memories':return {...action,...save('intelligence',int)};
    case 'Undead Thralls':return {note:'Summoned undead · HP +'+(int+Math.floor(n/2))+' · extra necrotic damage +'+Math.max(1,int)};
    case 'Harvest Undead':return {...roll(String(n),'Healing')};
    case 'Death’s Master':return {...uses(),...bonus,...roll(String(n),'Temporary HP')};
    case 'Empowered Transmutation':return uses(int);
    case 'Master Transmuter':return {...uses(),...action};
    case 'Blessing of Moonlight':return {...uses(),...roll('2d4','Healing'),range:'60 ft.'};
    case 'Eventide’s Splendor':return roll('1d6','Healing');
    case 'Spirits from Beyond':return {...action,...roll('1d'+(n>=15?12:n>=10?10:n>=5?8:6),'Spirit'),range:'30 ft.'};
    case 'Empowered Channeling':return roll('1d6','Damage or healing');
    case 'Mind Magic':return {...action,note:'Uses Channel Divinity.'};
    case 'Divine Foreknowledge':return {...uses(),...bonus};
    case 'Circle of Mortality':return roll(n>=11?'1d6':'1d4','Necrotic');
    case 'Path to the Grave':return {...bonus,range:'30 ft.',note:'Uses Channel Divinity.'};
    case 'Sentinel at Death’s Door':return {...uses(wis),...reaction,range:'60 ft.'};
    case 'Divine Reaper':return {...short(),...roll(String(2*n),'Healing'),range:'60 ft.'};
    case 'Modify Magic':return {...roll('2d8+'+n,'Temporary HP'),note:'Uses Channel Divinity. Choose this or the saving throw penalty.'};
    case 'Dispelling Recovery':return short();
    case 'Group Recovery':return {...short(),...roll('1d4+'+n,'Healing'),range:n>=18?'60 ft.':'30 ft.',note:'Up to '+Math.max(1,cha)+' allies · triggers on Second Wind.'};
    case 'Arcane Shot':return {...short(int),note:'Shot die d'+shotDie(n)+' · DC '+(8+r.pb+int)};
    case 'Masterful Shots':return reaction;
    case 'Elemental Smite':return {...roll('2d4','Fire'),note:'Efreeti option · uses Channel Divinity.'};
    case 'Elemental Rebuke':return {...reaction,...uses(cha),...save('dexterity',cha),...roll(mod('2d10',cha),val(b,'Paladin.ward')||'Elemental')};
    case 'Noble Scion':return {...bonus,...uses()};
    case 'Frigid Explorer':return roll(n>=11?'1d6':'1d4','Cold');
    case 'Hunter’s Rime':return roll('1d10+'+n,'Temporary HP');
    case 'Fortifying Soul':return {...uses(),...action,...roll('1d10+'+n,'Healing'),note:'Up to '+Math.max(1,wis)+' creatures.'};
    case 'Chilling Retribution':return {...uses(wis),...reaction,...save('wisdom',wis)};
    case 'Frozen Haunt':return {...uses(),...roll('2d4','Cold'),range:'15 ft.'};
    case 'Wrath of the Wild':return {...bonus,...save('wisdom',wis),range:'10 ft.',note:'Uses Favored Enemy.'};
    case 'Hungering Might':return roll(mod('1d10',wis),'Healing');
    case 'Ancient Might':return {...uses(),...roll(String(2*n),'HP restored')};
    case 'Bloodthirst':return {...uses(int),...reaction,range:'30 ft.',...n>=17?{shortRecover:1}:{}};
    case 'Strike Fear':return {...save('wisdom',dex),note:'Terrify · spend 1d6 Sneak Attack.'};
    case 'Aura of Malevolence':return {...roll(String(Math.max(1,int)),allegiance[val(b,'Rogue.allegiance')]?.[1]),range:'10 ft.'};
    case 'Wails from the Grave':return {...uses(dex),...roll(Math.ceil(n/4)+'d6','Necrotic'),range:'30 ft.'};
    case 'Tokens of the Departed':return {...uses(2),...reaction,range:'30 ft.'};
    case 'Ghost Walk':return {...uses(),...bonus};
    case 'Spellfire Burst':return {...roll(n>=14?'1d8':'1d4','Fire or radiant'),range:'30 ft.',note:'Radiant Fire · or choose Bolstering Flames.'};
    case 'Absorb Spells':return roll('1d4','Sorcery Points');
    case 'Crown of Spellfire':return uses();
    case 'Power of Shadow':return {...uses(),...roll(String(Math.max(1,cha+n)),'HP restored')};
    case 'Beasts of Ill Omen':return {...bonus,note:'Summon Beast · spend 3 Sorcery Points.'};
    case 'Shadow Walk':return {...bonus,range:'120 ft.'};
    case 'Umbral Form':return uses();
    case 'Form of Dread':return {...bonus,...uses(cha),...roll('1d10+'+n,'Temporary HP'),...save('wisdom',cha)};
    case 'Necrotic Husk':return {...short(),...roll(mod('2d10',cha),'Necrotic'),...save('constitution',cha),range:'30 ft.',note:'Return with '+(2*n)+' HP and gain 1 exhaustion.'};
    case 'Vestige Companion':return {note:'AC '+(13+cha)+' · HP '+(4+4*n)+' · '+n+'d6 Hit Dice · hover 30 ft.'};
    case 'Vestige Recovery':return {...uses(),...reaction,range:'30 ft.'};
    case 'Semblance of Life':return {...uses(),note:'Effective spell level '+Math.min(9,Math.floor(n/2))};
    case 'Reanimated Companion':return {note:'AC '+(10+int)+' · HP '+(5+5*n)+' · '+n+'d8 Hit Dice'};
    default:return {};
  }
}

export function revisedActions(c,b,r,add) {
  if (!revised(c)) return;
  const source=c.subclass,n=c.level,[,,,int,,cha]=r.mods;
  const power=(name,meta)=>add(name,{source,...meta},source);
  switch (source) {
    case 'Spellfire Sorcery':
      power('Bolstering Flames',{...roll(mod('1d4',cha+(n>=14?n:0)),'Temporary HP'),range:'30 ft.',
        description:'Instead of Radiant Fire, direct the same burst to shield yourself or a creature you can see.'});
      break;
    case 'Arcana Domain (2024)':
      power('Modify Magic · Saving throw',{...roll('1d6','Penalty'),description:'Spend Channel Divinity when casting and subtract the result from a target’s first saving throw against the spell.'});
      break;
    case 'Arcane Archer (2024)':
      for (const name of b.picks['Fighter.shots']||[]) {
        if (!Object.hasOwn(newShots,name)) continue;
        const [count,type,save,description]=newShots[name];
        power(name,{...roll(count+'d'+shotDie(n),type),description,note:'Uses Arcane Shot.',...save?{save,dc:8+r.pb+int}:{}});
      }
      break;
    case 'Reanimator':{
      const mods=n>=5?b.picks['Artificer.modification']||[]:[];
      const swipe=mods.includes('Ferocity')?'1d6':'1d4';
      power('Jolt to Life',{...uses(int),...roll((n>=17?4:n>=11?3:2)+'d4','Lightning'),save:'dexterity',dc:8+r.pb+int,
        note:'Spare the Dying restores '+n+' HP.',description:'When you cast Spare the Dying, heal the target and shock selected creatures within 10 feet of it. A Dexterity save halves the damage.'});
      power('Dreadful Swipe',{...roll(mod(swipe,int),'Necrotic'),...action,range:'5 ft.',stat:4,mode:'melee',hit:r.pb+int,proficient:true,
        description:'The companion strikes with your spell attack modifier. On a hit, the target cannot make opportunity attacks until your next turn.'+
          (mods.includes('Bloated')?' Push a Large or smaller target up to 10 feet.':'')});
      power('Death Burst',{...roll(n>=9?'4d4':'2d4','Necrotic'),save:'dexterity',dc:8+r.pb+int,range:'10 ft.',description:'At death the companion erupts, damaging creatures around it. A successful Dexterity save halves this damage.'});
      if (mods.includes('Moist')) power('Acid Splashback',{...roll(String(Math.max(0,int)),'Acid'),range:'10 ft.',description:'When a nearby attacker lands a hit on your companion, it takes acid damage.'});
      break;
    }
    case 'Vestige Patron':{
      const form=val(b,'Warlock.form'),damage=vestigeDamage[form];
      if (!damage) break;
      power('Vestige · Strike',{...action,...roll(mod('1d6',3+cha),damage),range:'5 or 60 ft.',stat:6,mode:'ranged',hit:r.pb+cha,proficient:true,
        description:'Command your vestige to strike with your spell attack modifier. Its form determines the damage type.'});
      const pool={...uses(1,n>=6?'short':'long'),...bonus,note:n>=6?'Divine Power · Magical Cunning can restore this use.':'Divine Power'};
      if (form==='Celestial') power('Healing Touch',{...pool,...roll(mod('2d8',cha),'Healing'),range:'Touch',description:'Restore HP to another creature and end one instance of Blinded, Deafened or Poisoned.'});
      if (form==='Fiend') power('Fiendish Swap',{...pool,range:'60 ft.',description:'The vestige teleports, swapping places with you.'});
      if (form==='Undead') power('Cursed Invocation',{...pool,range:'30 ft.',description:'A creature you can see has disadvantage on attacks against you and the vestige for one minute.'});
      break;
    }
  }
}
