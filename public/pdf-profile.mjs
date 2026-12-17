import {profile,storyLimit,normalText} from './sheet-profile.mjs';
import {denominations,maxCoin} from './coin-model.mjs';

// AcroForm field names vary by export year. Read the actual text fields,
// including explicit continuation boxes, never prose scraped off the page.
const aliases={
  background:['backgroundname','characterbackground','characterbackgroundname','personalbackground','originbackground'],alignment:['characteralignment'],
  gender:['sex','charactergender'],faith:['religion','deity'],age:['characterage'],height:['characterheight'],
  weight:['characterweight'],skin:['skincolor'],hair:['haircolor'],eyes:['eyecolor'],
  appearance:['characterappearance','characterdescription','physicaldescription'],traits:['personalitytraits','personalitytrait','characterpersonalitytraits'],
  ideals:['ideal','characterideals'],bonds:['bond','characterbonds'],flaws:['flaw','characterflaws'],
  allies:['alliesorganizations','alliesandorganizations','alliesorgs'],organizations:['organisations','organizationname','organizationsymbolname'],
  backstory:['characterbackstory','backgroundstory','characterhistory','personalhistory'],notes:['othernotes','additionalnotes','characternotes','other'],
  personalPossessions:['possessions','otherpossessions'],otherHoldings:['treasure','holdings'],
  proficiencies:['otherproficiencies','armorweaponsandtools','proficienciestraining'],languages:['knownlanguages','languagesspoken'],
  senses:[],defenses:['defences','resistancesimmunitiesvulnerabilities'],
  hitDice:['hdtotal','hitdicetotal'],spellDc:['spellsavedc','spellcastingdc'],spellAttack:['spellatkbonus','spellattackbonus'],
  xp:['experiencepoints','experience','xptotal'],
};
const labels={...profile,proficiencies:'Proficiencies',languages:'Languages',defenses:'Defenses',senses:'Senses',hitDice:'Hit Dice',
  spellDc:'Spell save DC',spellAttack:'Spell attack bonus',xp:'Experience points'};
export function pdfDetails(pairs) {
  const values=new Map();
  for (const [field,v] of pairs) {
    const key=field.split('.').at(-1).toLowerCase().replace(/[^a-z0-9]/g,'');
    if (!key||v==null||values.has(key)) continue;
    const value=normalText(String(v),32768);
    if (value) values.set(key,value);
  }
  const d={},coins={};
  for (const key of Object.keys(labels)) {
    const max=['languages','proficiencies','senses','defenses'].includes(key)?2000:storyLimit(key);
    const variants=[key.toLowerCase(),...aliases[key]||[]];
    const lookup=suffix=>variants.map(k=>values.get(k+suffix)).find(Boolean);
    let value=lookup('')||lookup('1');
    if (!value) continue;
    if (max>250) {
      const blocks=[value];
      for (const suffix of ['1','2','3','4','continued','cont']) {
        const extra=lookup(suffix);
        if (extra&&!blocks.includes(extra)) blocks.push(extra);
      }
      value=blocks.join('\n');
    }
    if (['spellDc','spellAttack','xp'].includes(key)) {
      const s=value.replace(/−/g,'-').replace(/,(\d{3})\b/g,'$1').replace(/\s*XP$/i,'');
      if (/^[+-]?\d{1,9}$/.test(s)&&Number(s)>=(key==='spellAttack'?-999:0)&&Number(s)<=(key==='xp'?maxCoin:999)) d[key]=Number(s);
    } else d[key]=normalText(value,max);
  }
  for (const [k,{name}] of Object.entries(denominations)) {
    const key=name.toLowerCase(),value=values.get(k)??values.get(key+'pieces')??values.get(key+'coins');
    const s=value?.replace(/,(\d{3})\b/g,'$1');
    if (/^\d{1,9}$/.test(s)) coins[k]=Number(s);
  }
  if (Object.keys(coins).length) d.coins=coins;
  return d;
}
export function pdfReviewFields(old,parsed) {
  const changes=[];
  const add=(key,title,before,value)=>{
    if (value!=null&&String(before??'')!==String(value)) changes.push({key:'detail.'+key,title,before:before??'',value});
  };
  for (const [key,label] of Object.entries(labels)) add(key,label,old?.[key],parsed?.[key]);
  for (const [key,def] of Object.entries(denominations)) add('coins.'+key,def.name,old?.coins?.[key],parsed?.coins?.[key]);
  return changes;
}
