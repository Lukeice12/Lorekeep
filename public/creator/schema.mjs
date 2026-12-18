import {validEnchantment} from '../enchantment.mjs';
import {validBrews,selectedBrews} from './brew-rules.mjs';
import {validCopies} from './library-records.mjs';
import {validSources} from './source-groups.mjs';
// The configuration lives on the private character. The host derives sheet
// values from the same configuration as the preview. It never accepts an
// entry, an owner, a portrait URL, or arbitrary inventory metadata here.
import {storyLimit,backgroundLimits} from '../sheet-profile.mjs';
const object=v=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const subset=(v,keys)=>object(v)&&Object.keys(v).every(k=>keys.includes(k));
const exact=(v,keys)=>subset(v,keys)&&Object.keys(v).length===keys.length;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const text=(s,n=120,multi=false)=>typeof s==='string'&&s.length<=n&&
  !(multi?/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(s);
const names=(v,n=24)=>Array.isArray(v)&&v.length<=n&&v.every(s=>text(s)&&s.trim());
const six=(v,lo,hi,nullable=false)=>Array.isArray(v)&&v.length===6&&v.every(n=>nullable&&n===null||integer(n,lo,hi));
const key=k=>/^(?:Blood Hunter\.|[a-zA-Z])[a-zA-Z0-9.-]{0,62}$/.test(k)&&!Object.hasOwn(Object.prototype,k);
const classKeys=['name','level','subclass','skills','masteries','expertise','spells','cantrips','book'];
// Keep validation independent of larger rule tables on guest pages.
const classes=['Artificer','Blood Hunter','Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard'];
export const defaultSettings={
  rules:'2024',sources:'all',customizeOrigin:false,optionalFeatures:false,advancement:'milestone',hp:'fixed',homebrew:true,optional:true,dice:true,multiclass:true,featRules:true,
  scaling:true,weight:'standard',ignoreCoins:false,display:'modifier',recovery:'all',showUnprepared:true,showUnarmed:true,
};
const enums={rules:['2024','2014'],advancement:['milestone','xp'],hp:['fixed','rolled'],weight:['standard','variant','off'],
  display:['modifier','score'],recovery:['all','half']};
const configKeys=['version','settings','classes','picks','method','base','origin','adjust','override','hitRolls','hpBonus',
  'hpOverride','acBonus','speedBonus','initBonus','passiveBonus','castBonus','dcBonus','proficiencyBonus',
  'background','species','size','sourceClass','sourceOrigin','legacy','languages','lifestyle','gender','enemies','organizations'];
export const storyKeys=['alignment','faith','age','height','weight','eyes','skin','hair','appearance','traits','ideals',
  'bonds','flaws','allies','backstory','notes','personalPossessions','otherHoldings'];
const draftKeys=['name','items','coins','story','xp'];
export function savedBuild(draft) {
  const config=Object.fromEntries(configKeys.map(k=>[k,draft[k]]));
  const brews=selectedBrews(draft);
  if(brews.length)config.brews=brews;
  return structuredClone(config);
}
const classKeysFor=(c,keys)=>Object.hasOwn(c||{},'edition')?[...keys,'edition']:keys;
const editionValid=c=>!Object.hasOwn(c,'edition')||c.edition===2014&&classes.includes(c.name)&&c.name!=='Blood Hunter';
export function configError(b,draft=false) {
  const copies=draft&&b&&Object.hasOwn(b,'libraryCopies');
  if(copies&&!validCopies(b.libraryCopies))return 'Check the options you added from the library.';
  const custom=draft&&b&&Object.hasOwn(b,'customBackground');
  const brewing=b&&Object.hasOwn(b,'brews');
  if(brewing&&!validBrews(b.brews))return 'Check the homebrew options included with this character.';
  const keys=brewing?[...configKeys,'brews']:configKeys;
  if (!exact(b,draft?[...keys,...draftKeys,...copies?['libraryCopies']:[],...custom?['customBackground']:[]]:keys)||b.version!==1) return 'Reopen this character in the current builder.';
  // Saved builds predate the visibility switch (0.1.7) and class editions (0.1.11).
  if (!subset(b.settings,Object.keys(defaultSettings)) || !Object.keys(defaultSettings).every(k=>['rules','showUnarmed','sources','customizeOrigin','optionalFeatures'].includes(k)||Object.hasOwn(b.settings,k)) ||
    !Object.entries(b.settings).every(([k,v])=>
    k==='sources'?validSources(v):Object.hasOwn(enums,k)?enums[k].includes(v):typeof v==='boolean')) return 'Check character settings.';
  if (!Array.isArray(b.classes)||!b.classes.length||b.classes.length>classes.length||
    b.classes.some(c=>!exact(c,classKeysFor(c,classKeys))||!classes.includes(c.name)||!editionValid(c)||!integer(c.level,1,20)||!text(c.subclass)||
      !names(c.skills,18)||!names(c.expertise,18)||!names(c.masteries,12)||!names(c.spells,100)||!names(c.cantrips,40)||!names(c.book,200)||
      classKeys.slice(3).some(k=>new Set(c[k]).size!==c[k].length))||
    new Set(b.classes.map(c=>c.name)).size!==b.classes.length||b.classes.reduce((a,c)=>a+c.level,0)>20)
    return 'Choose distinct classes with a combined level from 1 to 20.';
  if (!object(b.picks)||Object.keys(b.picks).length>300||Object.entries(b.picks).some(([k,v])=>!key(k)||!names(v,30)))
    return 'Check the character choices.';
  if (!['array','points','manual'].includes(b.method)||!six(b.base,1,99)||!six(b.origin,0,2)||!six(b.adjust,-99,99)||!six(b.override,1,99,true))
    return 'Enter valid base scores, bonuses and overrides.';
  if (!object(b.hitRolls)||Object.keys(b.hitRolls).length>240||Object.entries(b.hitRolls).some(([k,v])=>!key(k)||!integer(v,1,12))||
      !integer(b.hpBonus,-99999,99999)||!(b.hpOverride===null||integer(b.hpOverride,1,99999)))
    return 'Check hit point rolls and modifiers.';
  if (['acBonus','speedBonus','initBonus','passiveBonus','castBonus','dcBonus','proficiencyBonus'].some(k=>!integer(b[k],-999,999)))
    return 'Use whole numbers for character bonuses.';
  if (!['species','size','background','lifestyle','gender'].every(k=>text(b[k],250))||
      [b.species,b.background].some(k=>Object.hasOwn(Object.prototype,k))||
      !['enemies','organizations'].every(k=>text(b[k],storyLimit(k),true))||!text(b.languages,2000,true)||
      !['sourceClass','sourceOrigin','legacy'].every(k=>typeof b[k]==='boolean'))
    return 'Check character identity and starting options.';
  if (JSON.stringify(b.brews||[]).length>85000||JSON.stringify(savedBuild(b)).length>90000) return 'Shorten the saved character options.';
  if (!draft) return '';
  if (custom&&(b.background!=='Custom Background'||!exact(b.customBackground,['name','feature','summary','benefit','equipment'])||
      Object.entries(b.customBackground).some(([k,v])=>!text(v,Math.min(backgroundLimits[k],k==='feature'?120:Infinity),backgroundLimits[k]>250))))
    return 'Check the title, feature and details of the custom background.';
  if (!text(b.name,250)||!b.name.trim()) return 'Enter a character name.';
  if (!integer(b.xp,0,999999999)||!subset(b.coins,['cp','sp','ep','gp','pp'])||
      Object.values(b.coins).some(v=>!integer(v,0,999999999))) return 'Enter non-negative whole numbers for coins and XP.';
  if (!subset(b.story,storyKeys)||Object.entries(b.story).some(([k,v])=>!text(v,storyLimit(k),storyLimit(k)>250)))
    return 'Check the length of the background details.';
  if (!Array.isArray(b.items)||b.items.length>150||b.items.some(i=>!exact(i,['from','name','quantity','equipped','attuned','notes','weight',...(i?.catalog?['catalog']:[]),...(i?.craft?['craft']:[]),...(i?.enchant?['enchant','bond']:[])])||
    ('enchant' in i&&(!validEnchantment(i.enchant)||i.catalog||typeof i.bond!=='boolean'||i.from<0))||
    ('craft' in i&&(!i.catalog||!text(i.craft,120)||!i.craft.trim()))||
    ('catalog' in i&&(!text(i.catalog,80)||!/^(14|24)-[a-z0-9-]+$/.test(i.catalog)))||
    !integer(i.from,-1,149)||!text(i.name,120)||!i.name.trim()||!integer(i.quantity,0,999999)||!text(i.notes,1000,true)||
    typeof i.equipped!=='boolean'||typeof i.attuned!=='boolean'||(i.weight!==null&&
      (!Number.isFinite(i.weight)||i.weight<0||i.weight>99999)))) return 'Check item names, quantities and weights. Keep at most 150 items.';
  const indices=b.items.filter(i=>i.from>=0).map(i=>i.from);
  if (new Set(indices).size!==indices.length) return 'Each inventory item must be listed only once.';
  return '';
}
// Only named, normalized game choices from a linked character are retained.
// No IDs, campaign fields, descriptions or account settings are needed.
// These switches control this character's rules and sheet only.
export function validOrigins(o) {
  const settings=object(o)&&Object.hasOwn(o,'settings');
  if (settings&&(!subset(o.settings,['advancement','display','weight','showUnarmed','scaling','multiclass','featRules'])||
      !Object.entries(o.settings).every(([k,v])=>Object.hasOwn(enums,k)?enums[k].includes(v):typeof v==='boolean'))) return false;
  return exact(o,['base','override','increases','classes','skills','background','options','feats',...(settings?['settings']:[])])&&
    six(o.base,1,99,true)&&six(o.override,1,99,true)&&six(o.increases,0,2)&&
    names(o.skills,18)&&names(o.background,18)&&names(o.options,60)&&names(o.feats,60)&&
    Array.isArray(o.classes)&&o.classes.length<=classes.length&&o.classes.every(c=>exact(c,classKeysFor(c,['name','subclass','spells','book']))&&editionValid(c)&&
      text(c.name)&&text(c.subclass)&&names(c.spells,200)&&names(c.book,200))&&JSON.stringify(o).length<=30000;
}
