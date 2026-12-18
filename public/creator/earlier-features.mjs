import {classicStep,subclassAt} from './classic.mjs';
import {earlierPaths} from './legacy-paths.mjs';
import {signed} from '../dice-model.mjs';

const uses=(max=1,recovery='long')=>({max:Math.max(1,max),recovery});
const short=n=>uses(n,'short');
const bonus={activation:'bonus'},reaction={activation:'reaction'},action={activation:'action'};
const roll=(damage,damageType)=>({damage,damageType});
const mod=(dice,amount)=>dice+(amount?signed(amount):'');
const supported=c=>c.level>=subclassAt(c)&&Object.hasOwn(earlierPaths[c.name]||{},c.subclass);

// Keep conditional boosts separate. Spending a common pool (e.g. Channel
// Divinity) belongs to its parent feature, even if several powers use it.
export function earlierPower(c,name,r) {
  if (!supported(c)) return;
  const n=c.level,[str,dex,con,int,wis,cha]=r.mods,pb=r.pb;
  const dc=8+pb+({Wizard:int,Cleric:wis,Druid:wis,Monk:wis,Barbarian:con,Warlock:cha,Paladin:cha,Sorcerer:cha,Bard:cha,Fighter:int}[c.name]??wis);
  const channel={note:'Uses Channel Divinity.'};
  const martial=c.edition===2014?classicStep(c,'martial'):n>=17?12:n>=11?10:n>=5?8:6;
  switch (name) {
    case 'Wizardly Quill':return bonus;
    case 'Awakened Spellbook':return {...uses(),note:'Track the quick ritual here.'};
    case 'Manifest Mind':return {...uses(),...bonus,range:'60 ft.',note:'After the free summon, spend a spell slot to summon it again.'};
    case 'Master Scrivener':return {...uses(),note:'One temporary scroll from a Long Rest.'};
    case 'One with the Word':return {...uses(),...reaction,...roll('3d6','Spell levels lost')};
    case 'Blood Channeling':return {...roll('1d10','Necrotic'),note:'Per 50 gp of material cost, minimum one die.'};
    case 'Sanguine Burst':return {note:'Reroll up to '+Math.max(int,1)+' dice.'};
    case 'Bond of Mutual Suffering':return {...short(n>=14?2:1),...reaction};
    case 'Glyph of Hemorrhaging':return {...short(),...roll('1d6','Necrotic'),save:'constitution',dc};
    case 'Thicker than Water':return roll(String(pb),'Healing');
    case 'Thunderous Blows':return {dc:8+str+pb,save:'strength',note:'Push up to '+(n>=10?10:5)+' feet. Only Huge or larger targets save.'};
    case 'Demolishing Might':return roll('1d8','Against constructs');
    case 'Hurricane Strike':return {...reaction,dc:8+str+pb,save:'strength'};
    case 'Poetry in Misery':return {...reaction,range:'30 ft.'};
    case 'Sorrowful Fate':return {...short(),...roll('1d'+(n>=15?12:n>=10?10:n>=5?8:6),'Psychic'),note:'Spend one Bardic Inspiration.'};
    case 'Tale of Hubris':return {...reaction,range:'60 ft.',note:'Spend Bardic Inspiration. Weapon critical on '+(n>=14?'17–20':'18–20')+'.'};
    case 'Impending Misfortune':return {...short(),note:'Also recharges at 0 HP.'};
    case 'Nimbus of Pathos':return {...uses(),...action,range:'Touch',...roll('1d10','Radiant')};
    case 'Crimson Bond':return {...channel,...action,dc,save:'constitution',...roll('2d6','Necrotic cost')};
    case 'Blood Puppet':return {...channel,...action,range:'60 ft.',save:'wisdom',dc};
    case 'Sanguine Recall':return {...uses(),...action,...roll('1d8','Necrotic cost'),note:'Up to '+Math.ceil(n/2)+' total slot levels. Roll once per level recovered.'};
    case 'Vascular Corruption Aura':return {...uses(),...action,range:'30 ft.',...roll('3d6','Necrotic')};
    case 'Clarity of Catha':return {...uses(pb),...reaction,range:'30 ft.'};
    case 'Blessing of the Full Moon':return {...channel,...action,range:'30 ft.'};
    case 'Mind of Two Moons':return channel;
    case 'Eclipse of Ill Omen':return {...uses(),...bonus,range:'60 ft.'};
    case 'Defile Ground':return {...short(),...bonus,range:'60 ft.',...roll('1d'+(n>=14?8:n>=10?6:4),'Necrotic')};
    case 'Call of the Shadowseeds':return {...uses(pb),...reaction,note:'Sapling · AC '+(10+pb)+' · '+2*n+' HP · '+(n>=14?'two claws':'one claw')};
    case 'Incarnation of Corruption':return {...bonus,...roll(String(pb),'Temporary HP')};
    case 'Essence Runes':return {...uses(n),restValue:0,note:'Restore a use to charge a rune. A Long Rest clears all charges.'};
    case 'Glyphs of Aegis':return {...reaction,...roll(n>=14?'1d8':'1d6','Damage reduction'),note:'Roll once per charged rune spent.'};
    case 'Sigilic Augmentation':return {...uses(),...reaction,note:'Only the saving throw option expends this use.'};
    case 'Manifest Inscriptions':return {...action,range:'60 ft.'};
    case 'Runic Torrent':return {...short(),dc,save:'strength',note:'Spend 2 charged runes.'};
    case 'Arcane Exemplar':return {...uses(),...bonus};
    case 'Chronal Shift':return {...uses(2),...reaction,range:'30 ft.'};
    case 'Momentary Stasis':return {...uses(int),...action,range:'60 ft.',dc,save:'constitution'};
    case 'Arcane Abeyance':return short();
    case 'Convergent Future':return {...reaction,range:'60 ft.',note:'Gain one level of Exhaustion.'};
    case 'Violent Attraction':return {...uses(int),...reaction,...roll('1d10','Weapon'),note:'Use 2d10 for falling damage instead.'};
    case 'Event Horizon':return {...uses(),...action,dc,save:'strength',...roll('2d10','Force'),range:'30 ft.'};
    case 'Bladesong':return {...uses(pb),...bonus,note:r.song?'Active · add '+Math.max(1,int)+' to saves to maintain concentration.':'Choose Active in Class with light or no armor and no shield.'};
    case 'Arcane Deflection':return {...reaction,note:'+2 AC against a hit or +4 on a failed save.'};
    case 'Power Surge':return {...uses(int),restValue:1,shortMinimum:1,...roll(String(Math.floor(n/2)),'Force'),note:'Gain a surge when you end magic. A Short Rest restores one if empty.'};
    case 'Deflecting Shroud':return roll(String(Math.floor(n/2)),'Force');
    case 'Benign Transportation':return {...uses(),...action,range:'30 ft.',note:'Also restored by casting a leveled Conjuration spell.'};
    case 'Shapechanger':return {...short(),...action};
    case 'Manifest Echo':return {...bonus,range:'15 ft.',note:'AC '+(14+pb)+' · 1 HP · fly or move 30 ft. on your turn.'};
    case 'Unleash Incarnation':case 'Reclaim Potential':return uses(con);
    case 'Shadow Martyr':return {...short(),...reaction};
    case 'Arcane Shot':return {...short(2),note:'Arcane Shot DC '+dc};
    case 'Curving Shot':case 'Battlerager Charge':case 'Unsettling Words':case 'Tempestuous Magic':
    case 'Master of Tactics':return bonus;
    case 'Unerring Eye':return {...uses(wis),...action};
    case 'Rallying Cry':return {...roll(String(n),'Healing'),note:'Alongside Second Wind.'};
    case 'Unwavering Mark':return {...uses(str),...bonus,note:'Track the special attack only · +'+Math.floor(n/2)+' damage.'};
    case 'Warding Maneuver':return {...uses(con),...reaction,...roll('1d8','AC')};
    case 'Fighting Spirit':return {...uses(3),...bonus,...roll(String(n>=15?15:n>=10?10:5),'Temporary HP')};
    case 'Strength Before Death':return {...uses(),...reaction};
    case 'Giant’s Might':return {...uses(pb),...bonus,...roll(n>=18?'1d10':n>=10?'1d8':'1d6','Weapon')};
    case 'Runic Shield':return {...uses(pb),...reaction,range:'60 ft.'};
    case 'Spirit Shield':return {...reaction,...roll((n>=14?4:n>=10?3:2)+'d6','Reduction'),range:'30 ft.'};
    case 'Consult the Spirits':case 'Magic Awareness':case 'Bolstering Magic':
      return {...(name==='Consult the Spirits'?short():uses(pb)),...action};
    case 'Infectious Fury':return {...uses(pb),...roll('2d12','Psychic'),save:'wisdom',dc};
    case 'Call the Hunt':return {...uses(pb),...roll('1d6','Weapon')};
    case 'Elemental Cleaver':return roll(n>=14?'2d6':'1d6','Elemental');
    case 'Mighty Impel':return {...bonus,save:'strength',dc,range:'30 ft.'};
    case 'Wild Surge':return roll('1d8','Surge table');
    case 'Ancestral Protectors':return {note:'First creature you hit each turn while raging.'};
    case 'Performance of Creation':case 'Universal Speech':case 'Spirit Session':case 'Shadow Lore':
      return {...uses(),...action};
    case 'Animating Performance':return {...uses(),...action,range:'30 ft.',note:'Animated object · AC 16 · '+(10+5*n)+' HP'};
    case 'Infectious Inspiration':return {...uses(cha),...reaction};
    case 'Psychic Blades':return {...roll((n>=15?8:n>=10?5:n>=5?3:2)+'d6','Psychic'),note:'Spend one Bardic Inspiration on a weapon hit.'};
    case 'Mantle of Whispers':return {...short(),...reaction,range:'30 ft.'};
    case 'Tales from Beyond':return {...bonus,...roll('1d'+(n>=15?12:n>=10?10:n>=5?8:6),'Spirit tale')};
    case 'Arcane Abjuration':case 'Path to the Grave':case 'Charm Animals and Plants':case 'Order’s Demand':case 'Knowledge of the Ages':
    case 'Artisan’s Blessing':case 'Read Thoughts':case 'Conquering Presence':case 'Control Undead':case 'Dreadful Aspect':
    case 'Watcher’s Will':case 'Abjure the Extraplanar':return {...channel,...(name==='Artisan’s Blessing'?{}:action)};
    case 'Touch of Death':return c.name==='Cleric'?{...channel,...roll(String(5+2*n),'Necrotic')}:{note:'Temporary HP on a nearby defeat · '+Math.max(0,n+wis)};
    case 'Eyes of the Grave':case 'Embodiment of the Law':case 'Eyes of Night':case 'Hunter’s Sense':
      return {...uses(name==='Eyes of Night'?1:wis),...action};
    case 'Sentinel at Death’s Door':return {...uses(wis),...reaction,range:'30 ft.'};
    case 'Keeper of Souls':return {range:'60 ft.',note:'Restore HP equal to the fallen enemy’s Hit Dice count.'};
    case 'Emboldening Bond':return {...uses(pb),...action,...roll('1d4','Bonus'),note:pb+' bonded creatures for 10 minutes.'};
    case 'Balm of Peace':return {...channel,...action,...roll(mod('2d6',wis),'Healing')};
    case 'Wrath of the Storm':return {...uses(wis),...reaction,...roll('2d8','Lightning or thunder'),save:'dexterity',dc};
    case 'Twilight Sanctuary':return {...channel,...action,...roll('1d6+'+n,'Temporary HP'),range:'30 ft.'};
    case 'Steps of Night':case 'Writhing Tide':case 'Elemental Gift':case 'Form of Dread':return {...uses(pb),...bonus,
      ...(name==='Form of Dread'?roll('1d10+'+n,'Temporary HP'):{})};
    case 'Balm of the Summer Court':return {...uses(n),...bonus,...roll('1d6','Healing'),range:'120 ft.',note:'Spend up to '+Math.floor(n/2)+' dice at once.'};
    case 'Hidden Paths':return {...uses(wis),...bonus};
    case 'Master Duelist':case 'Ethereal Step':return short();
    case 'Walker in Dreams':case 'Blazing Revival':case 'Defy Death':
    case 'Spirit Projection':case 'Accursed Specter':case 'Unearthly Recovery':case 'Visions of the Past':return uses();
    case 'Cauterizing Flames':return {...uses(pb),...reaction,...roll(mod('2d10',wis),'Healing or fire')};
    case 'Spirit Totem':return {...short(),...bonus,range:'60 ft.'};
    case 'Halo of Spores':return {...reaction,...roll('1d'+(n>=14?10:n>=10?8:n>=6?6:4),'Necrotic'),range:'10 ft.',dc,save:'constitution'};
    case 'Symbiotic Entity':return {...action,...roll(String(4*n),'Temporary HP'),note:'Spend one Wild Shape.'};
    case 'Fungal Infestation':return {...uses(wis),...reaction,range:'10 ft.'};
    case 'Arms of the Astral Self':return {...bonus,...roll('2d'+martial,'Force'),dc,save:'dexterity',range:'10 ft.'};
    case 'Touch of the Long Death':return {...action,...roll('2d10','Necrotic'),dc,save:'constitution',note:'Per Focus Point, up to 10 points.'};
    case 'Radiant Sun Bolt':return {...action,...roll(mod('1d'+martial,dex),'Radiant'),mode:'ranged',stat:2,hit:pb+dex,proficient:true,range:'30 ft.'};
    case 'Searing Sunburst':return {...action,...roll('2d6','Radiant'),dc,save:'constitution',range:'150 ft.'};
    case 'Sun Shield':return {...reaction,...roll(String(Math.max(0,5+wis)),'Radiant')};
    case 'Champion Challenge':case 'Emissary of Peace':return {...channel,...bonus};
    case 'Turn the Tide':return {...channel,...bonus,...roll(mod('1d6',cha),'Healing')};
    case 'Rebuke the Violent':return {...channel,...reaction,save:'wisdom',dc};
    case 'Vigilant Rebuke':return {...reaction,...roll(mod('2d8',cha),'Force')};
    case 'Scornful Rebuke':return roll(String(Math.max(1,cha)),'Psychic');
    case 'Protective Spirit':return roll('1d6+'+Math.floor(n/2),'Healing');
    case 'Invincible Conqueror':case 'Exalted Champion':case 'Dread Lord':case 'Mortal Bulwark':return uses();
    case 'Drake Companion':return {...uses(),...action,note:'AC '+(14+pb)+' · '+(5+5*n)+' HP · command as a bonus action.'};
    case 'Drake’s Breath':return {...uses(),...action,...roll(n>=15?'10d6':'8d6','Elemental'),range:'30 ft. cone',save:'dexterity',dc};
    case 'Detect Portal':return {...short(),...action,range:'1 mile'};
    case 'Planar Warrior':return {...bonus,...roll(n>=11?'2d8':'1d8','Force'),range:'30 ft.'};
    case 'Slayer’s Prey':return {...bonus,...roll('1d6','Weapon'),range:'60 ft.'};
    case 'Magic-User’s Nemesis':return {...short(),...reaction,save:'wisdom',dc,range:'60 ft.'};
    case 'Gathered Swarm':return roll(n>=11?'1d8':'1d6','Piercing');
    case 'Swarming Dispersal':return {...uses(pb),...reaction};
    case 'Eye for Weakness':return roll('3d6','Weapon');
    case 'Wails from the Grave':return {...uses(pb),...roll(Math.ceil(n/4)+'d6','Necrotic'),range:'30 ft.'};
    case 'Ghost Walk':return {...uses(),...bonus};
    case 'Skirmisher':case 'Misdirection':case 'Spectral Defense':case 'Slayer’s Counter':case 'Dampen Elements':
    case 'Divine Allegiance':case 'Aura of the Guardian':case 'Instinctive Charm':case 'Unstable Backlash':return reaction;
    case 'Favored by the Gods':return {...short(),...roll('2d4','Bonus')};
    case 'Lunar Boons':return uses(pb);
    case 'Strength of the Grave':return {...uses(),note:'Charisma save DC 5 + damage taken.'};
    case 'Storm’s Fury':return {...reaction,...roll(String(n),'Lightning'),dc,save:'strength'};
    case 'Tentacle of the Deep':return {...uses(pb),...bonus,...roll(n>=10?'2d8':'1d8','Cold'),stat:6,mode:'melee',hit:pb+cha,proficient:true,range:'10 ft.'};
    case 'Guardian Coil':return {...reaction,...roll(n>=10?'2d8':'1d8','Reduction'),range:'10 ft.'};
    case 'Fathomless Plunge':return {...short(),...action};
    case 'Indestructible Life':return {...short(),...bonus,...roll('1d8+'+n,'Healing')};
    case 'Hexblade’s Curse':return {...short(),...bonus,range:'30 ft.',note:'Add '+pb+' damage to each hit against the target.'};
    case 'Limited Wish':return {...uses(1,'manual'),...roll('1d4','Long rests'),...action};
    case 'Armor of Hexes':return {...reaction,...roll('1d6','Avoid a hit')};
    case 'Necrotic Husk':return {...uses(),...reaction,...roll('2d10+'+n,'Necrotic')};
  }
}
export function additionalPowers(c,b,r,add) {
  if (!supported(c)) return;
  const source=c.subclass,n=c.level;
  const powers=(name,meta={})=>add(name,{source,...meta},source);
  switch (source) {
    case 'Order of Scribes':
      if (n>=6) powers('Cast through Manifest Mind',{...uses(r.pb),note:'Cast a Wizard spell from the mind’s space on your turn.'});
      break;
    case 'Circle of the Blighted':
      if (n>=6) powers('Blighted Sapling · Claws',{...action,...roll(mod('2d4',r.pb),'Piercing'),
        range:'5 ft.',stat:5,mode:'melee',hit:r.pb+r.mods[4],proficient:true,note:'Use your spell attack modifier for this companion.'});
      break;
    case 'Rune Knight':
      for (const name of b.picks['Fighter.runes']||[]) powers(name,{...short(n>=15?2:1),note:'Rune save DC '+(8+r.pb+r.mods[2])});
      break;
    case 'Arcane Archer':
      for (const name of b.picks['Fighter.arrows']||[]) powers(name,{note:'Arcane Shot · DC '+(8+r.pb+r.mods[3])});
      break;
    case 'Path of the Storm Herald':{
      const terrain=b.picks['Barbarian.terrain']?.[0];
      if (terrain==='Sea') powers('Storm Aura · Sea',{...bonus,...roll(Math.max(1,Math.floor(n/5))+'d6','Lightning'),save:'dexterity',dc:8+r.pb+r.mods[2]});
      if (terrain==='Desert'||terrain==='Tundra') powers('Storm Aura · '+terrain,{...bonus,...roll(String(2+Math.floor(n/5)),terrain==='Desert'?'Fire':'Temporary HP')});
      break;
    }
    case 'Path of the Beast':{
      const part=b.picks['Barbarian.beastAttack']?.[0];
      if (part) powers('Bestial '+part,{...action,...roll(mod(part==='Claws'?'1d6':'1d8',r.mods[0]),part==='Claws'?'Slashing':'Piercing'),
        range:part==='Tail'?'10 ft.':'5 ft.',stat:1,mode:'melee',hit:r.pb+r.mods[0],proficient:true,note:'Only during rage.'});
      break;
    }
    case 'Circle of Wildfire':powers('Flame Seed',{...bonus,...roll('1d6+'+r.pb,'Fire'),stat:5,mode:'ranged',range:'60 ft.',hit:r.pb+r.mods[4],proficient:true});break;
    case 'Drakewarden':powers('Drake · Bite',{...bonus,...roll('1d6+'+r.pb,'Piercing'),stat:5,mode:'melee',range:'5 ft.',hit:3+r.pb,bonus:3-r.mods[4],proficient:true,
      note:n>=7?'Also roll '+(n>=15?2:1)+'d6 for the drake’s essence.':'Command your drake.'});break;
  }
}
