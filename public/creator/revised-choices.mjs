import {core,languages,artisanTools,stats,grantLists} from './catalog.mjs';
import {extraSubclasses} from './subclasses.mjs';
import {revisedPaths} from './revised-paths.mjs';

export const revised=c=>!!c&&c.level>=3&&Object.hasOwn(revisedPaths[c.name]||{},c.subclass);
export const songWeapon=g=>g?.group==='Martial Melee'&&!/Heavy|Two-Handed/.test(g.traits);
export const allegiance={
  Bane:['Minor Illusion','Psychic'],Bhaal:['Blade Ward','Poison'],Myrkul:['Chill Touch','Necrotic']
};
export const vestigeDamage={Celestial:'Radiant',Fiend:'Fire',Undead:'Necrotic'};
export const vestigeSpells=domain=>domain==='Life Domain'?grantLists.Cleric:
  ['Light Domain','Trickery Domain','War Domain'].includes(domain)?extraSubclasses.Cleric[domain].spells:{};
export const newShots={
  'Banishing Shot':[1,'Psychic','charisma','Banish the target until the end of its next turn on a failed save.'],
  'Beguiling Shot':[2,'Psychic','wisdom','On a failed save, charm the target on behalf of a nearby ally.'],
  'Bursting Shot':[2,'Force','','The target and all creatures within 10 feet of it take this extra damage.'],
  'Enfeebling Shot':[2,'Necrotic','constitution','A failed save poisons the target. While poisoned, each hit deals one shot die less damage.'],
  'Grasping Shot':[1,'Slashing','strength','A failed save restrains the target for up to a minute. A creature can use an action to break the binding.'],
  'Piercing Shot':[2,'Piercing','dexterity','Send the shot through multiple targets in a line.'],
  'Seeking Shot':[2,'Force','dexterity','Seek a creature you have seen recently. The bolt curves around obstacles.'],
  'Shadow Shot':[1,'Psychic','wisdom','Blind the target until the end of its next turn on a failed save.']
};
const elements=['Acid','Cold','Fire','Lightning','Thunder'];
const read=(b,k)=>b.picks[k]||[];
const key=(b,k)=>read(b,k)[0];
const trained=(b,skill)=>b.classes.some(c=>c.skills.includes(skill))||read(b,'background.skills').includes(skill)||
  ['species.skill','human.skill','elf.skill'].some(k=>read(b,k).includes(skill))||
  Object.entries(b.picks).some(([k,p])=>k.endsWith('.skilled')&&p.includes(skill));
export function revisedChoices(b,c,more,cantripList) {
  if (!revised(c)) return;
  const n=c.level;
  switch (c.subclass) {
    case 'College of the Moon':
      more('Primal Lore','pathSkill','Primal skill',['animal handling','insight','medicine','nature','perception','survival']);
      more('Primal Lore','primal','Druid cantrip',cantripList('Druid'));
      break;
    case 'Knowledge Domain (2024)':
      more('Blessings of Knowledge','learning','Skills with expertise',['arcana','history','nature','religion'],2);
      more('Blessings of Knowledge','artisan','Artisan’s tool',artisanTools);
      if (n>=6&&core[b.classes[0].name].saves.includes(3)) more('Unfettered Mind','mindSave','Saving throw',stats.filter((s,i)=>!core[b.classes[0].name].saves.includes(i)));
      break;
    case 'Arcana Domain (2024)':
      if (trained(b,'arcana')) more('Student of Arcana','pathSkill','Replace Arcana',core.Cleric.skills);
      break;
    case 'Banneret (2024)':
      more('Knightly Envoy','pathSkill','Envoy skill',['insight','intimidation','performance','persuasion']);
      more('Knightly Envoy','language','Language after resting',languages,1,true);
      break;
    case 'Arcane Archer (2024)':{
      const count=['arcana','nature'].filter(v=>trained(b,v)).length;
      if (count) more('Arcane Archer Lore','pathSkill','Replace duplicate skills',core.Fighter.skills,count);
      more('Arcane Archer Lore','archerCantrip','Cantrip',['Druidcraft','Prestidigitation']);
      more('Arcane Shot','shots','Magic shots',Object.keys(newShots),2+[7,10,15,18].filter(l=>n>=l).length);
      break;
    }
    case 'Oath of the Noble Genies':
      more('Genie’s Splendor','pathSkill','Skill',['acrobatics','intimidation','performance','persuasion']);
      if (n>=7) more('Aura of Elemental Shielding','ward','Current resistance',elements);
      break;
    case 'Hollow Warden':
      more('Wrath of the Wild','wrath','Current form',['Inactive','Transformed']);
      break;
    case 'Scion of the Three':
      more('Dread Allegiance','allegiance','Patron',Object.keys(allegiance));
      break;
    case 'Bladesinger':
      more('Training in War and Song','pathSkill','Skill',['acrobatics','athletics','performance','persuasion']);
      more('Bladesong','song','Current state',['Inactive','Active']);
      break;
    case 'Reanimator':
      if (n>=5) more(n>=9?'Macabre Modifications':'Strange Modifications','modification','Companion modifications',
        ['Arcane Conduit','Ferocity',...n>=9?['Bloated','Gaunt','Moist']:[]],n>=9?2:1);
      break;
    case 'Vestige Patron':
      more('Vestige Companion','form','Companion form',Object.keys(vestigeDamage));
      more('Vestige Spells','domain','Cleric domain',['Life Domain','Light Domain','Trickery Domain','War Domain']);
      break;
    case 'Enchanter':
      more('Enchanting Conversationalist','pathSkill','Social skill',['deception','intimidation','persuasion']);
      break;
    case 'Transmuter':
      more('Transmuter’s Stone','benefits','Stone benefits',['Darkvision','Speed',...elements,'Poison',...n>=10?['Mighty Build','Tremorsense']:[]],n>=10?2:1);
      more('Transmuter’s Stone','bearer','Who carries the stone?',['Me','Another creature']);
      break;
  }
}
export function revisedSkills(b,trained) {
  for (const c of b.classes) if (revised(c)) {
    if (c.subclass==='Arcane Archer (2024)') trained.push('arcana','nature');
    if (c.subclass==='Arcana Domain (2024)') trained.push('arcana');
    if (c.subclass==='Knowledge Domain (2024)') trained.push(...read(b,'Cleric.learning'));
    if (c.subclass==='Phantom (2024)') trained.push(...read(b,'Rogue.whispers'));
    if (['College of the Moon','Arcana Domain (2024)','Banneret (2024)','Arcane Archer (2024)','Oath of the Noble Genies','Bladesinger','Enchanter'].includes(c.subclass))
      trained.push(...read(b,c.name+'.pathSkill'));
  }
}
export function revisedMagic(b,c,grant) {
  if (!revised(c)) return;
  const n=c.level;
  switch (c.subclass) {
    case 'College of the Moon': grant('Primal Lore',5,read(b,'Bard.primal')); break;
    case 'College of Spirits (2024)': if (n>=6) grant('Empowered Channeling',5,['Spirit Guardians'],true); break;
    case 'Phantom (2024)': if (n>=9) grant('Voice of Death',1,['Speak with Dead'],true); break;
    case 'Scion of the Three': grant('Dread Allegiance',3,[allegiance[key(b,'Rogue.allegiance')]?.[0]]); break;
    case 'Arcane Archer (2024)': grant('Arcane Archer Lore',3,read(b,'Fighter.archerCantrip')); break;
    case 'Vestige Patron':
      for (const [level,names] of Object.entries(vestigeSpells(key(b,'Warlock.domain')))) if (n>=+level) grant(c.subclass,5,names);
      break;
    case 'Necromancer': if (n>=6) grant('Undead Thralls',3,['Animate Dead'],true); break;
    case 'Transmuter':
      grant('Wondrous Alteration',3,['Alter Self'],true);
      if (n>=10) grant('Shape-Shifter',3,['Polymorph'],true);
      break;
  }
}
