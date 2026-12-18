// The class edition is independent of importing a sheet. "legacy" on a
// draft means preserve imported edits, while edition controls game rules.
import {olderArtificer,artisanLevels,artisanStep} from './earlier-artificer.mjs';
import {spellIndex} from './spells.mjs';
import {oldHandbook,oldReprints} from './classic-supplement.mjs';
import {classicClasses,classicPaths,classicSubs,classicTables,classicSpellRows} from './classic-data.mjs';

export const supportsClassic=name=>name==='Artificer'||Object.hasOwn(classicPaths,name);
export const classic=c=>c?.edition===2014&&supportsClassic(c.name);
export const classicAt=name=>({Cleric:1,Sorcerer:1,Warlock:1,Wizard:2,Druid:2})[name]||3;
export const subclassAt=c=>classic(c)?classicAt(c.name):3;
export const basePath=c=>olderArtificer(c)?'Alchemist':classic(c)?classicPaths[c.name]:undefined;
export const classicLevel=(b,name)=>b.classes.find(c=>c.name===name&&classic(c))?.level||0;
export const modernLevel=(b,name)=>b.classes.find(c=>c.name===name&&!classic(c))?.level||0;
export const classicStep=(c,key)=>olderArtificer(c)?artisanStep(c.level,key):classicTables[c.name]?.[key]?.[c.level-1]||0;
// The standalone Profane Soul uses the earlier spells-known model as well.
export const classicKnown=c=>c?.name==='Blood Hunter'&&c.level>=3&&c.subclass==='Order of the Profane Soul'||
  classic(c)&&(['Bard','Ranger','Sorcerer','Warlock'].includes(c.name)||c.name==='Rogue'&&c.subclass==='Arcane Trickster'||c.name==='Fighter'&&c.subclass==='Eldritch Knight');
export const classicSpellIndex=new Map(classicSpellRows.map(([name,level,school,classes,time,range,components,duration,ritual,attack,save,roll,type])=>
  [name,{name,level,school,classes,time,range,components,duration,ritual:!!ritual,attack,save,roll,type,
    concentration:duration.startsWith('Concentration'),source:'SRD 5.1 · 2014',legacy:true}]));
export const legacySpells=Array.from(classicSpellIndex.values());
export const earlierCore=[...legacySpells,...oldHandbook];
for(const s of [...oldHandbook,...oldReprints])classicSpellIndex.set(s.name,s);
// The Artificer list predates the 2024 PHB and draws on several books.
for(const [name,s] of classicSpellIndex){
  const playable=spellIndex.get(name)?.classes.includes('Artificer')&&!['True Strike','Dragon’s Breath','Circle of Power'].includes(name);
  if(playable!==s.classes.includes('Artificer'))classicSpellIndex.set(name,{...s,
    classes:playable?[...s.classes,'Artificer']:s.classes.filter(n=>n!=='Artificer')});
}
export function forEdition(c,spell) {
  return classic(c)&&spell?classicSpellIndex.get(spell.name)||spell:spell;
}
export function legacyFeatures(c,all,other) {
  const older=olderArtificer(c);
  const main=older?artisanLevels:classicClasses[c.name],core=!older&&c.subclass===basePath(c);
  const own=core?classicSubs[c.subclass]:other?.levels;
  const result=[];
  for(let level=1;level<=(all?20:c.level);level++){
    for(let name of main[level]||[]){
      if(name==='Mystic Arcanum')name+=' (level '+((level+1)/2)+' spell)';
      if(name==='Lay on Hands')name='Lay On Hands';
      result.push({name,level});
    }
    // The basic Oath of Devotion lists its own counter. Adapted oaths
    // describe the effects but rely on the Paladin for the shared use.
    if(level===3&&c.name==='Paladin'&&own&&!own[level]?.includes('Channel Divinity'))
      result.push({name:'Channel Divinity',level});
    for(const name of own?.[level]||[])result.push({name,level,sub:true});
  }
  return result;
}
const cantrip=['Artificer','Bard','Cleric','Druid','Sorcerer','Warlock','Wizard'];
export function legacyLimits(c,max,stat,mod){
  const level=c.level,n=c.name;
  let prepared=classicStep(c,'prepared');
  if(n==='Bard')prepared-=2*[10,14,18].filter(l=>level>=l).length;
  if(['Cleric','Druid','Wizard'].includes(n))prepared=Math.max(1,level+mod);
  if(n==='Artificer'||n==='Paladin'&&level>=2)prepared=Math.max(1,Math.floor(level/2)+mod);
  const bonus=c.subclass==='Circle of the Land'&&level>=2?1:0;
  return {max,prepared,stat,cantrips:cantrip.includes(n)?classicStep(c,'cantrips')+bonus:0,book:n==='Wizard'?6+2*(level-1):0};
}
const fiend=['Burning Hands','Command','Blindness/Deafness','Scorching Ray','Fireball','Stinking Cloud','Fire Shield','Wall of Fire','Flame Strike','Hallow'];
export const fiendOptions=c=>c.subclass==='The Fiend'?fiend.slice(0,2*Math.ceil(c.level/2)):[];
const circle={
  Arctic:['Hold Person','Spike Growth','Sleet Storm','Slow','Freedom of Movement','Ice Storm','Commune with Nature','Cone of Cold'],
  Coast:['Mirror Image','Misty Step','Water Breathing','Water Walk','Control Water','Freedom of Movement','Conjure Elemental','Scrying'],
  Desert:['Blur','Silence','Create Food and Water','Protection from Energy','Blight','Hallucinatory Terrain','Insect Plague','Wall of Stone'],
  Forest:['Barkskin','Spider Climb','Call Lightning','Plant Growth','Divination','Freedom of Movement','Commune with Nature','Tree Stride'],
  Grassland:['Invisibility','Pass without Trace','Daylight','Haste','Divination','Freedom of Movement','Dream','Insect Plague'],
  Mountain:['Spider Climb','Spike Growth','Lightning Bolt','Meld into Stone','Stone Shape','Stoneskin','Passwall','Wall of Stone'],
  Swamp:['Acid Arrow','Darkness','Water Walk','Stinking Cloud','Freedom of Movement','Locate Creature','Insect Plague','Scrying']
};
const life=['Bless','Cure Wounds','Lesser Restoration','Spiritual Weapon','Beacon of Hope','Revivify','Death Ward','Guardian of Faith','Mass Cure Wounds','Raise Dead'];
const devotion=['Protection from Evil and Good','Sanctuary','Lesser Restoration','Zone of Truth','Beacon of Hope','Dispel Magic','Freedom of Movement','Guardian of Faith','Commune','Flame Strike'];
export function legacyGrants(c,b,stat,grant){
  if(c.level<subclassAt(c))return;
  const picks=k=>b.picks[c.name+'.'+k]||[];
  const sub=c.subclass;
  if(sub==='Life Domain')grant(sub,stat,life.slice(0,2*Math.ceil(c.level/2)));
  if(sub==='Oath of Devotion')grant(sub,stat,devotion.slice(0,2*Math.ceil(c.level/4)));
  if(sub==='Circle of the Land'){
    const land=picks('land')[0];
    if(Object.hasOwn(circle,land))grant(sub,stat,circle[land].slice(0,2*Math.floor((c.level-1)/2)));
  }
  if(sub==='College of Lore'&&c.level>=6)grant('Additional Magical Secrets',stat,picks('discoveries'));
  if(c.name==='Bard')for(const level of [10,14,18])if(c.level>=level)grant('Magical Secrets',stat,picks('secrets'+level));
}
export const classicLand=Object.keys(circle);
export const classicInvocations={
  'Agonizing Blast':1,'Armor of Shadows':1,'Ascendant Step':9,'Beast Speech':1,'Beguiling Influence':1,'Bewitching Whispers':7,
  'Book of Ancient Secrets':1,'Chains of Carceri':15,'Devil’s Sight':1,'Dreadful Word':7,'Eldritch Sight':1,'Eldritch Spear':1,
  'Eyes of the Rune Keeper':1,'Fiendish Vigor':1,'Gaze of Two Minds':1,'Lifedrinker':12,'Mask of Many Faces':1,'Master of Myriad Forms':15,
  'Minions of Chaos':9,'Mire the Mind':5,'Misty Visions':1,'One with Shadows':5,'Otherworldly Leap':9,'Repelling Blast':1,
  'Sculptor of Flesh':7,'Sign of Ill Omen':5,'Thief of Five Fates':1,'Thirsting Blade':5,'Visions of Distant Realms':15,
  'Voice of the Chain Master':1,'Whispers of the Grave':9,'Witch Sight':15
};
export function earlierInvocations(c,boon){
  const pact={'Book of Ancient Secrets':'Pact of the Tome','Chains of Carceri':'Pact of the Chain','Voice of the Chain Master':'Pact of the Chain',
    'Lifedrinker':'Pact of the Blade','Thirsting Blade':'Pact of the Blade'};
  return Object.keys(classicInvocations).filter(k=>c.level>=classicInvocations[k]&&(!pact[k]||pact[k]===boon)&&
    (!['Agonizing Blast','Repelling Blast','Eldritch Spear'].includes(k)||c.cantrips.includes('Eldritch Blast')));
}
export function classicWeapon(c,item,first){
  if(!first&&!['Barbarian','Fighter','Ranger','Paladin','Rogue','Bard'].includes(c.name))return false;
  const simple=item.group.startsWith('Simple');
  switch(c.name){
    case 'Sorcerer':case 'Wizard':return ['Dagger','Dart','Sling','Quarterstaff','Light Crossbow'].includes(item.name);
    case 'Druid':return ['Club','Dagger','Dart','Javelin','Mace','Quarterstaff','Scimitar','Sickle','Sling','Spear'].includes(item.name);
    case 'Rogue':case 'Bard':return first&&(simple||['Hand Crossbow','Longsword','Rapier','Shortsword'].includes(item.name));
    case 'Monk':return simple||item.name==='Shortsword';
    case 'Artificer':case 'Warlock':case 'Cleric':return simple;
    default:return true;
  }
}
