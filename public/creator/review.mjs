import {stats,letters,label,core,classes,species,backgrounds,standardArray,xpLevel,xpLevels} from './catalog.mjs';
import {descriptors,skillLimit,expertiseLimit,masteryLimit,expertiseOptions,masteryOptions,magicLimits,
  activeSubclass,featLevels,pick,many,savantProgress} from './choices.mjs';
import {derive,pointsUsed} from './mechanics.mjs';
import {spellProblems} from './draft.mjs';
import {configError} from './schema.mjs';

export const meetsRequirements=(name,scores)=>core[name].requirements.split('|').some(group=>[...group].every(i=>scores[+i]>=13));
export const requirements=name=>core[name].requirements.split('|').map(set=>[...set].map(i=>letters[+i]+' 13').join(' and ')).join(' or ');
export function inspectDraft(b,source={},result=derive(b,source)) {
  const issues=[];
  const issue=(section,text,block=true)=>issues.push({section,text,block});
  if (!b.name.trim()) issue('Settings','Enter a character name.');
  if (!b.classes.length) issue('Class','Choose a starting class.');
  if (!b.background) issue('Background','Choose a background.',!b.legacy);
  if (!b.species) issue('Species','Choose a species.',!b.legacy);
  const knownBg=Object.hasOwn(backgrounds,b.background);
  if (!b.settings.homebrew) {
    if (b.background&&!knownBg) issue('Background','Enable homebrew in Settings to use this background.');
    if (b.species&&!Object.hasOwn(species,b.species)) issue('Species','Enable homebrew in Settings to use this species.');
  }
  if (b.settings.advancement==='xp'&&result.level>xpLevel(b.xp)) issue('Settings','Level '+result.level+' requires '+xpLevels[result.level-1]+' XP. Adjust XP or switch to milestone.');
  if (b.method==='points') {
    const cost=pointsUsed(b);
    if (cost>27) issue('Abilities','Use at most 27 points with base scores between 8 and 15.');
    if (cost<27) issue('Abilities',(27-cost)+' points remaining.',false);
  }
  if (b.method==='array'&&[...b.base].sort((a,b)=>b-a).join()!==standardArray.join()) issue('Abilities','Use each standard array score once.');
  if (result.scores.some(n=>n<1||n>99)) issue('Abilities','Final ability scores must be between 1 and 99.');
  if (result.pb<-99||result.pb>99||result.speed>999||result.ac<0||result.ac>999||result.health.max>99999||
    Math.abs(result.initiative)>999||result.passive<0||result.passive>999||Math.abs(result.spellAttack)>999||result.spellDc>999||result.spellDc<0)
    issue('Abilities','Check the manual adjustments. One or more totals are out of range.');
  const origin=b.origin.reduce((n,x)=>n+x,0);
  if (b.background&&origin!==3) issue('Background','Assign +2 and +1, or three +1s, to background abilities.',!b.legacy);
  if (origin>3||knownBg&&b.origin.some((n,i)=>n&&!backgrounds[b.background].stats.includes(i)))
    issue('Background','Use only the ability increases offered by your background.');
  if (!b.legacy&&b.origin.some((n,i)=>n&&n+b.base[i]>20)) issue('Background','An origin bonus cannot raise an ability above 20.');
  for (const [i,row] of result.scoreRows.entries()) for (const award of row.capped) {
    issue('Class',award.source+' level '+award.level+' · '+stats[i]+' has reached the cap of '+award.cap+'. Choose another ability.',!b.legacy);
  }
  for (const roll of result.health.rolls) {
    if (b.settings.hp!=='rolled'||roll.first) continue;
    if (roll.face>roll.die) issue('Class','Check the d'+roll.die+' at '+roll.name+' level '+roll.level+'.');
    if (!b.hitRolls[roll.key]) {
      issue('Class','Manage HP to roll Hit Dice or enter the missing results.',!b.hpOverride);
      break;
    }
  }
  const pickedSkills=[],pickedMasteries=[],pickedExpert=[];
  const count=(arr,max,what,allowed)=>{
    const invalid=arr.filter(x=>!allowed.includes(x));
    if (invalid.length) issue('Class',what+' no longer available · '+invalid.map(label).join(', ')+'.');
    if (arr.length>max) issue('Class',what+' · Remove '+(arr.length-max)+' excess choices.');
    if (arr.length<max) issue('Class',what+' · '+(max-arr.length)+' more available.',false);
  };
  const acquired=[];
  for (const c of b.classes) {
    const n=c.name;
    if (!classes.includes(n)) {issue('Class','Choose a supported class.');continue;}
    if (b.classes.length>1&&b.settings.multiclass&&!meetsRequirements(n,result.scores))
      issue('Class',n+' multiclass requires '+requirements(n)+'.');
    if (c.level>=3&&!c.subclass) issue('Class','Choose a '+n+' subclass.',!b.legacy);
    if (c.subclass&&c.level>=3&&!activeSubclass(c)&&!b.settings.homebrew) issue('Class','Enable homebrew for '+c.subclass+'.');
    count(c.skills,skillLimit(b,c),n+' skills',core[n].skills);
    count(c.expertise,expertiseLimit(c),n+' expertise',expertiseOptions(b,c));
    count(c.masteries,masteryLimit(c),n+' masteries',masteryOptions(b));
    pickedSkills.push(...c.skills);pickedMasteries.push(...c.masteries);pickedExpert.push(...c.expertise);
    const magic=magicLimits(b,c),bad=spellProblems(b,c);
    const blocked=[...new Set(Object.values(bad).flat())];
    if (blocked.length) issue('Class',n+' · Remove unavailable spells or restore the class level · '+blocked.join(', ')+'.');
    count(c.cantrips,magic.cantrips,n+' cantrips',c.cantrips);
    count(c.spells,magic.prepared,n+' prepared spells',c.spells);
    if (magic.book) {
      const {earned,open}=savantProgress(c);
      const remaining=magic.book+earned.length-c.book.length;
      if (remaining>0) issue('Class','Wizard · '+remaining+' more spells to learn from leveling.',false);
      if (open.length) issue('Class','Evocation Savant · '+open.length+' free choices left. Choose a level '+open[0]+' spell or lower.',false);
    }
    for (const l of featLevels(c)) {
      const key=n+'.feat'+l,feat=pick(b,key);
      if (feat==='Grappler'&&b.settings.featRules&&Math.max(result.scores[0],result.scores[1])<13) issue('Class','Grappler requires STR 13 or DEX 13.');
      if (feat&&feat!=='Ability Score Improvement'&&!['Skilled','Magic Initiate'].includes(feat)) acquired.push(feat);
    }
    if (pick(b,n+'.style')) acquired.push(pick(b,n+'.style'));
    if (n==='Fighter'&&activeSubclass(c)&&c.level>=7&&pick(b,'Fighter.extraStyle')) acquired.push(pick(b,'Fighter.extraStyle'));
  }
  for (const d of descriptors(b)) {
    const arr=many(b,d.key);
    const where=['Background','Species'].includes(d.section)?d.section:'Class';
    if (arr.length>d.limit||new Set(arr).size!==arr.length) issue(where,d.title+' · Choose up to '+d.limit+' different options.');
    if (arr.length<d.limit&&!d.optional) issue(where,d.title+' · '+(d.limit-arr.length)+' remaining.',false);
    if (!(d.custom&&b.settings.homebrew)&&arr.some(v=>!d.options.includes(v))) issue(where,d.title+' · Choose an available option.');
    if (['background.skills','human.skill','elf.skill','Barbarian.skill','Bard.bonus'].includes(d.key)||d.key.endsWith('.skilled')) pickedSkills.push(...arr);
    if (['human.feat','background.feat'].includes(d.key)&&arr[0]&&!['Skilled','Magic Initiate'].includes(arr[0])) acquired.push(arr[0]);
  }
  if (knownBg) acquired.push(backgrounds[b.background].feat);
  for (const [arr,what] of [[pickedSkills,'skill'],[pickedMasteries,'mastery'],[pickedExpert,'expertise'],[acquired,'feat']]) {
    const repeats=[...new Set(arr.filter((k,i)=>arr.indexOf(k)!==i))];
    if (repeats.length) issue('Class','Duplicate '+what+' · '+repeats.map(label).join(', ')+'. Choose a replacement.',what==='feat'&&b.settings.featRules&&!b.legacy);
  }
  if (b.items.some(i=>i.from>=0&&!source.details?.inventory?.[i.from])) issue('Equipment','An inventory item changed. Reopen Manage.');
  if (b.items.filter(i=>i.attuned).length>3) issue('Equipment','More than three items attuned. Check for a character exception.',false);
  if (result.worn.filter(g=>g.ac&&g.group!=='Shield').length>1) issue('Equipment','Wear just one suit of armor.');
  if (result.shield&&result.worn.some(g=>g.traits?.includes('Two-Handed'))) issue('Equipment','A shield occupies one hand. Stow it to use a two-handed weapon.',false);
  if (result.armor&&!result.armorTrained) issue('Equipment','You lack training with '+result.armor.name+'.',false);
  if (b.settings.weight!=='off'&&result.weight>result.capacity) issue('Equipment','Above carrying capacity by '+Math.ceil(result.weight-result.capacity)+' lb.',false);
  if (!b.sourceClass&&!b.items.length) issue('Equipment','Choose starting gear or gold before heading out.',false);
  return issues;
}
export function builderError(b,source) {
  const config=configError(b,true);
  if (config) return config;
  if (b.classes.some(c=>!classes.includes(c.name))) return 'Choose a supported class.';
  const issues=inspectDraft(b,source);
  return issues.find(x=>x.block)?.text||'';
}
