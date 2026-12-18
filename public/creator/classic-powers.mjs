import {originalPower} from './path-powers.mjs';
import {classicStep} from './classic.mjs';

// Overrides for rules with the same name but different costs, timing or dice.
export function classicPower(c,name,r) {
  const path=originalPower(c,name,r);
  if(path)return {...path};
  const level=c.level,[,dex,,int,wis,cha]=r.mods;
  const uses=(max,recovery='long')=>({max:Math.max(1,max),recovery});
  const rc=(value)=>({damage:value,damageType:'Healing'});
  const ability=(save,mod)=>({save,dc:8+r.pb+mod});
  const add=mod=>mod>0?'+'+mod:mod===0?'':String(mod);
  switch(name){
    case 'Infuse Item':return {note:classicStep(c,'infusions')+' known · '+classicStep(c,'items')+' active items'};
    case 'Magical Tinkering':return {note:Math.max(1,int)+' active objects',activation:'action'};
    case 'Flash of Genius':return {...uses(int),activation:'reaction',range:'30 ft.',note:'Add '+add(int)+' to a check or saving throw.'};
    case 'Experimental Elixir':return {...uses(1+Number(level>=6)+Number(level>=15)),damage:'1d6',damageType:'Elixir effect',
      note:'1 healing · 2 swiftness · 3 resilience · 4 boldness · 5 flight · 6 transformation'};
    case 'Chemical Mastery':return {note:'Free castings appear in the spellbook.'};
    case 'Explosive Cannon':return {damage:'3d8',damageType:'Force',activation:'action',range:'20 ft. radius',...ability('dexterity',int)};
    case 'Steel Defender':return {note:'AC '+(level>=15?17:15)+' · '+(2+int+5*level)+' HP · '+level+'d8 Hit Dice'};
    case 'Rage':return {...(level<20?uses(classicStep(c,'rage')):{}),activation:'bonus',
      note:'Strength damage +'+classicStep(c,'rageBonus')+(level===20?' · Unlimited rages':'')};
    case 'Brutal Critical':return {note:(level>=17?3:level>=13?2:1)+' additional weapon dice on a melee critical hit.'};
    case 'Frenzy':return {activation:'bonus',note:'While frenzied, make a bonus melee attack on turns after the first. Gain one exhaustion level when Rage ends.'};
    case 'Intimidating Presence':return {activation:'action',range:'30 ft.',...ability('wisdom',cha)};
    case 'Bardic Inspiration':return {...uses(cha,level>=5?'short':'long'),activation:'bonus',range:'60 ft.',damage:'1d'+classicStep(c,'bardic'),damageType:'Inspiration'};
    case 'Song of Rest':return {damage:'1d'+(level>=17?12:level>=13?10:level>=9?8:6),damageType:'Healing',note:'Extra healing during a short rest when spending Hit Dice.'};
    case 'Countercharm':return {activation:'action',range:'30 ft.'};
    case 'Channel Divinity':return {...uses(classicStep(c,'divinity'),'short'),note:c.name==='Paladin'?(c.subclass==='Oath of Devotion'?'Sacred Weapon or Turn the Unholy':'Use an oath option'):'Turn Undead or a domain option'};
    case 'Channel Divinity: Preserve Life':return {activation:'action',range:'30 ft.',note:'Spend Channel Divinity. Divide '+(5*level)+' HP among creatures, up to half their maximum HP each.'};
    case 'Destroy Undead':return {note:'Maximum CR '+(level>=17?4:level>=14?3:level>=11?2:level>=8?1:'½')};
    case 'Divine Strike':return {damage:level>=14?'2d8':'1d8',damageType:'Radiant'};
    case 'Divine Intervention':return {...uses(1),activation:'action',...(level===20?{note:'Automatic success. Wait 7 days after a success.'}:
      {damage:'1d100',damageType:'Intervention',note:'Success on '+level+' or less. Wait 7 days after a success.'})};
    case 'Wild Shape':return {...(level<20?uses(2,'short'):{}),activation:'action',
      note:(level===20?'Unlimited · ':'')+'Maximum CR '+(level>=8?'1':level>=4?'½ · no flying speed':'¼ · no swimming or flying speed')};
    case 'Second Wind':return {...uses(1,'short'),...rc('1d10+'+level),activation:'bonus'};
    case 'Action Surge':return {...uses(level>=17?2:1,'short'),note:'Take one extra action on your turn, once per turn.'};
    case 'Remarkable Athlete':return {note:'Add '+Math.ceil(r.pb/2)+' to untrained STR, DEX and CON checks, including initiative.'};
    case 'Ki':return {...uses(level,'short'),note:'Ki save DC '+(8+r.pb+wis)};
    case 'Deflect Missiles':return {activation:'reaction',damage:'1d10'+add(dex+level),damageType:'Reduction'};
    case 'Slow Fall':return {activation:'reaction',damage:String(5*level),damageType:'Reduction'};
    case 'Wholeness of Body':return {...uses(1),...rc(String(level*3)),activation:'action'};
    case 'Quivering Palm':return {activation:'action',damage:'10d10',damageType:'Necrotic',...ability('constitution',wis),note:'Requires 3 ki. On a failed save, the creature drops to 0 HP.'};
    case 'Divine Sense':return {...uses(1+cha),activation:'action',range:'60 ft.'};
    case 'Lay On Hands':return {...uses(5*level),activation:'action',range:'Touch',note:'Spend points to heal or 5 points per disease or poison.'};
    case 'Divine Smite':return {damage:'2d8',damageType:'Radiant',note:'On a melee weapon hit, spend a slot. Add 1d8 per level above first (5d8 maximum) and 1d8 against a fiend or undead.'};
    case 'Improved Divine Smite':return {damage:'1d8',damageType:'Radiant'};
    case 'Cleansing Touch':return {...uses(cha),activation:'action',range:'Touch'};
    case 'Holy Nimbus':return {...uses(1),activation:'action',range:'30 ft.',damage:'10',damageType:'Radiant'};
    case 'Favored Enemy':case 'Feral Senses':case 'Foe Slayer':return {};
    case 'Primeval Awareness':return {activation:'action',note:'Spend a slot to sense selected creature types nearby.'};
    case 'Dragon Wings':return {activation:'bonus',note:'Flight speed equals your current walking speed.'};
    case 'Draconic Resilience':return {note:'+'+level+' maximum HP. Unarmored AC equals 13 + DEX.'};
    case 'Draconic Presence':return {activation:'action',range:'60 ft.',...ability('wisdom',cha),note:'Spend 5 sorcery points.'};
    case 'Sorcerous Restoration':return {...uses(1,'short'),note:'Recover 4 sorcery points on a short rest.'};
    case 'Dark One’s Blessing':return {damage:String(Math.max(1,level+cha)),damageType:'Temporary HP'};
    case 'Dark One’s Own Luck':return {...uses(1,'short'),damage:'1d10',damageType:'Bonus'};
    case 'Hurl Through Hell':return {...uses(1),damage:'10d10',damageType:'Psychic',note:'No damage to fiends.'};
    case 'Eldritch Master':return {...uses(1),note:'Spend a minute to recover all expended pact slots.'};
    case 'Natural Recovery':case 'Arcane Recovery':return {...uses(1),note:'Recover up to '+Math.ceil(level/2)+' combined slot levels during a short rest. Only slots of level 5 or lower.'};
    case 'Empowered Evocation':return {note:'Apply '+add(int)+' to one damage roll of a Wizard evocation spell.'};
  }
}
