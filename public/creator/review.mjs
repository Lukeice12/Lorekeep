import {matchesEnchantment} from '../enchantment.mjs';
import {attunementSlots} from '../feat-effects.mjs';
import {fixedSchool} from './feats.mjs';
import {classic,subclassAt,classicKnown} from './classic.mjs';
import {earlierOrigin,originProblem} from './heritage.mjs';
import {customizeHeritage} from './custom-origin.mjs';
import {stats,letters,label,core,classes,species,backgrounds,standardArray,xpLevel,xpLevels} from './catalog.mjs';
import {descriptors,skillLimit,expertiseLimit,masteryLimit,expertiseOptions,masteryOptions,magicLimits,
  activeSubclass,featLevels,pick,many,savantProgress} from './choices.mjs';
import {derive,pointsUsed,scoreSummary} from './mechanics.mjs';
import {featsOf,featOptions,originChoices,knownSubclass,savantSchool} from './choices.mjs';
import {ruleForFeat,repeatable} from './feats.mjs';
import {styles,originFeats} from './catalog.mjs';
import {spellProblems} from './draft.mjs';
import {catalogItem} from './armory.mjs';
import {configError} from './schema.mjs';
import {selectedBrews} from './brew-rules.mjs';
import {brewProblem} from './brew-guide.mjs';
import {exchangeError} from './original-paths.mjs';

export const meetsRequirements=(name,scores)=>core[name].requirements.split('|').some(group=>[...group].every(i=>scores[+i]>=13));
export const requirements=name=>core[name].requirements.split('|').map(set=>[...set].map(i=>letters[+i]+' 13').join(' and ')).join(' or ');
export function featRequirement(b,result,name,key='') {
  if (!b.settings.featRules||!name) return '';
  const rule=ruleForFeat(name);
  if (rule?.level>result.level) return 'level '+rule.level;
  if (rule?.exclusive&&result.revised?.some(x=>x.rule.type===rule.type&&x.key!==key&&x.name!==name))
    return 'no other '+rule.type+' feat';
  if (rule?.anyMark&&!result.revised?.some(x=>x.rule.type==='Dragonmark')) return 'a Dragonmark feat';
  if (rule?.alt==='martial'&&!result.feats.includes('Purple Dragon Rook')&&
      ![...result.trained.weapon].some(w=>/martial|scimitar|sword|longbow|shortsword|rapier|firearms/i.test(w))) return 'Purple Dragon Rook or a martial weapon proficiency';
  if (rule?.alt==='magic'&&!result.feats.includes('Spellfire Spark')&&!b.classes.some(c=>magicLimits(b,c).stat!=null)) return 'Spellfire Spark, Spellcasting or Pact Magic';
  if (rule?.artistic&&!/Calligrapher|Cartographer|Painter/.test(result.trained.training)) return 'Calligrapher’s Supplies, Cartographer’s Tools or Painter’s Supplies';
  if (rule?.mastery&&!b.classes.some(c=>masteryLimit(c)>0)) return 'Weapon Mastery';
  if (rule?.allMin) {
    const scores=key?scoreSummary(b,key).map(s=>s.total):result.scores;
    if ([...rule.allMin].some(n=>scores[n]<13)) return [...rule.allMin].map(n=>letters[n]+' 13').join(' and ');
  }
  if (rule?.parent) {
    const [parent,field,choice]=rule.parent;
    if (!(!field&&result.feats.includes(parent))&&!featsOf(b).some(f=>f.name===parent&&(!field||pick(b,f.key+'.'+field)===choice)))
      return parent+(choice?' · '+choice:'');
  }
  if (rule?.race) {
    const species=b.species,lineage=species==='Elf'?pick(b,'elf.lineage'):species;
    const meets={
      Elf:/Elf|Drow|Eladrin|Shadar-kai/.test(species)&&!species.includes('Half-Elf'),Human:/Human/.test(species),
      Halfling:/Halfling/.test(species),Dragonborn:/Dragonborn/.test(species),Tiefling:/Tiefling/.test(species),
      Drow:lineage==='Drow',Gnome:/Gnome/.test(species),Dwarf:/Dwarf|Duergar/.test(species),
      'Dwarf or Small size':b.size==='Small'||/Dwarf|Duergar/.test(species),
      'Elf or Half-Elf':/Elf|Drow|Eladrin|Shadar-kai/.test(species),
      'Half-Elf, Half-Orc or Human':/Half-Elf|Half-Orc|Human/.test(species),
    };
    if (!(meets[rule.race]??(lineage===rule.race))) return rule.race;
  }
  if (rule?.min) {
    const scores=key?scoreSummary(b,key).map(s=>s.total):result.scores;
    if (![...rule.min].some(n=>scores[n]>=13)) return [...rule.min].map(n=>letters[n]+' 13').join(' or ');
  }
  const req=rule?.requires;
  if(req==='spell'){
    if(!b.classes.some(c=>magicLimits(b,c).stat!=null)&&!result.grants.some(g=>g.source!==name))return 'the ability to cast a spell';
  } else if (req==='magic'||req==='Rune Carver') {
    if (!b.classes.some(c=>magicLimits(b,c).stat!=null)&&!(req==='Rune Carver'&&b.background==='Rune Carver'))
      return req==='magic'?'Spellcasting or Pact Magic':'Spellcasting or the Rune Carver background';
  } else if (req==='High Sorcery') {
    if (!b.classes.some(c=>['Sorcerer','Wizard'].includes(c.name))&&b.background!=='Mage of High Sorcery')
      return 'Wizard, Sorcerer or the Mage of High Sorcery background';
  } else if (req==='Solamnia') {
    if (!b.classes.some(c=>['Fighter','Paladin'].includes(c.name))&&b.background!=='Knight of Solamnia')
      return 'Fighter, Paladin or the Knight of Solamnia background';
  } else if (req==='martial'||req==='giant') {
    const martial=[...result.trained.weapon].some(w=>/martial|scimitar|sword|longbow|shortsword|rapier|firearms/i.test(w));
    if (!martial&&!(req==='giant'&&b.background==='Giant Foundling')) return 'a martial weapon proficiency';
  } else if (req==='Deep Gnome') {
    if (!['Deep Gnome','Deep Gnome (2014)'].includes(b.species)) return 'Deep Gnome';
  } else if (req&&!result.trained.armor.has(req)) return req+' training';
  if (styles.includes(name)&&!featOptions(b,b.classes[0],result.level).includes(name)) return 'a Fighting Style feature';
  return '';
}
export function inspectDraft(b,source={},result=derive(b,source)) {
  const issues=[];
  const issue=(section,text,block=true)=>issues.push({section,text,block});
  if (!b.name.trim()) issue('Settings','Enter a character name.');
  if (!b.classes.length) issue('Class','Choose a starting class.');
  if (!b.background) issue('Background','Choose a background.',!b.legacy);
  if (!b.species) issue('Species','Choose a species.',!b.legacy);
  for(const v of selectedBrews(b)){
    const section=['Background','Species'].includes(v.brew)?v.brew:'Class';
    if(!b.settings.homebrew)issue(section,'Enable homebrew in Settings or remove '+v.name+'.');
    const invalid=brewProblem(v);
    if(invalid)issue(section,invalid);
    if(v.brew==='Feat'&&v.min>result.level)issue(section,v.name+' unlocks at character level '+v.min+'. Its effects are inactive.',false);
  }
  const knownBg=Object.hasOwn(backgrounds,b.background);
  const requiredLanguages=knownBg&&backgrounds[b.background].requiredLanguages;
  const languages=many(b,'background.languages');
  if(requiredLanguages&&languages.length>=2&&!languages.some(lang=>requiredLanguages.includes(lang))){
    const saved=source.build?.background===b.background&&source.build.picks?.['background.languages'];
    const unchanged=saved?.length===languages.length&&languages.every(n=>saved.includes(n));
    issue('Background',b.background+' needs at least one of these languages · '+requiredLanguages.join(', ')+'.',!b.legacy&&!unchanged);
  }
  const knownLanguages=new Set(['Common',...customizeHeritage(b).languages]);
  for(const key of ['languages','species.language','background.languages']){
    for(const lang of many(b,key)){
      if(knownLanguages.has(lang))issue(key==='background.languages'?'Background':'Species','Already fluent in '+lang+'. Choose another language.',false);
      knownLanguages.add(lang);
    }
  }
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
  const origin=originProblem(b,knownBg?backgrounds[b.background]:null);
  if (origin&&(earlierOrigin(b)?b.species:b.background))
    issue(earlierOrigin(b)?'Species':'Background',origin,!b.legacy);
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
  const pickedSkills=[...customizeHeritage(b).skills],pickedMasteries=[],pickedExpert=[];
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
    if (c.level>=subclassAt(c)&&!c.subclass) issue('Class','Choose a '+n+' subclass.',!b.legacy);
    if (c.subclass&&c.level>=subclassAt(c)&&!knownSubclass(c)&&!b.settings.homebrew) issue('Class','Enable homebrew for '+c.subclass+'.');
    count(c.skills,skillLimit(b,c),n+' skills',core[n].skills);
    count(c.expertise,expertiseLimit(c),n+' expertise',expertiseOptions(b,c));
    count(c.masteries,masteryLimit(c),n+' masteries',masteryOptions(b));
    if(n==='Blood Hunter'&&many(b,'Blood Hunter.rites').filter(x=>/^Rite of the (Dead|Oracle|Roar)$/.test(x)).length>1)
      issue('Class','Only the rite learned at Blood Hunter level 14 can be Dead, Oracle or Roar.',!b.legacy);
    pickedSkills.push(...c.skills);pickedMasteries.push(...c.masteries);pickedExpert.push(...c.expertise);
    const magic=magicLimits(b,c),bad=spellProblems(b,c);
    const invalidExchange=exchangeError(c,b);
    if(invalidExchange)issue('Class',invalidExchange);
    const blocked=[...new Set(Object.values(bad).flat())];
    if (blocked.length) issue('Class',n+' · Remove unavailable spells or restore the class level · '+blocked.join(', ')+'.');
    count(c.cantrips,magic.cantrips,n+' cantrips',c.cantrips);
    count(c.spells,magic.prepared,n+(classicKnown(c)?' known spells':' prepared spells'),c.spells);
    if (magic.book) {
      const {earned,open}=savantProgress(c);
      const remaining=magic.book+earned.length-c.book.length;
      if (remaining>0) issue('Class','Wizard · '+remaining+' more spells to learn from leveling.',false);
      if (open.length) issue('Class',savantSchool(c)+' Savant · '+open.length+' free choices left. Choose a level '+open[0]+' spell or lower.',false);
    }
    if (pick(b,n+'.style')) acquired.push(pick(b,n+'.style'));
    if (n==='Fighter'&&activeSubclass(c)&&c.level>=(classic(c)?10:7)&&pick(b,'Fighter.extraStyle')) acquired.push(pick(b,'Fighter.extraStyle'));
  }
  for (const {key,name,background} of featsOf(b)) {
    const req=background?'':featRequirement(b,result,name,key);
    if (req) issue('Class',name+' requires '+req+'.',!b.legacy);
    if (!name) continue;
    if (!repeatable.has(name)) acquired.push(name.replace(/ \(2014\)$/,''));
    if (name==='Boon of Magic School Mastery'&&pick(b,key+'.school')) acquired.push(name+' · '+pick(b,key+'.school'));
    if (['Elemental Adept','Elemental Adept (2014)'].includes(name)&&pick(b,key+'.element')) acquired.push(name+' · '+pick(b,key+'.element'));
    if (['Skill Expert','Squat Nimbleness','Prodigy'].includes(name)) pickedSkills.push(...many(b,key+'.skill'));
    if (['Skill Expert','Boon of Skill','Prodigy'].includes(name)) pickedExpert.push(...many(b,key+'.expert'));
    if (name==='Fighting Initiate'&&pick(b,key+'.style')) acquired.push(pick(b,key+'.style'));
  }
  for (const [prefix,name] of originChoices(b)) if (name==='Magic Initiate') {
    const school=fixedSchool(prefix)||(prefix==='background'&&backgrounds[b.background]?.school)||pick(b,prefix+'.school');
    if (school) acquired.push(name+' · '+school);
  }
  for (const d of descriptors(b)) {
    const arr=many(b,d.key);
    const where=['Background','Species'].includes(d.section)?d.section:'Class';
    if (arr.length>d.limit||new Set(arr).size!==arr.length) issue(where,d.title+' · Choose up to '+d.limit+' different options.');
    if (arr.length<d.limit&&!d.optional) issue(where,d.title+' · '+(d.limit-arr.length)+' remaining.',false);
    if (!(d.custom&&b.settings.homebrew)&&arr.some(v=>!d.options.includes(v))) issue(where,d.title+' · Choose an available option.');
    if (['background.skills','human.skill','species.skill','elf.skill','Barbarian.skill','Barbarian.primal','Bard.bonus'].includes(d.key)||d.key.endsWith('.skilled')) pickedSkills.push(...arr);
    if(d.key==='Ranger.canny')pickedExpert.push(...arr);
    if (['human.feat','species.feat','background.feat','warlock.feat'].includes(d.key)&&originFeats.includes(arr[0])&&!['Skilled','Magic Initiate'].includes(arr[0])) acquired.push(arr[0]);
  }
  if (b.classes.some(c=>classic(c)&&c.name==='Bard')) {
    const secrets=['discoveries','secrets10','secrets14','secrets18'].flatMap(k=>many(b,'Bard.'+k));
    if(new Set(secrets).size!==secrets.length)issue('Class','Choose different spells for each Magical Secrets award.');
  }
  if (knownBg&&originFeats.includes(backgrounds[b.background].feat)) acquired.push(backgrounds[b.background].feat);
  for (const [arr,what] of [[pickedSkills,'skill'],[pickedMasteries,'mastery'],[pickedExpert,'expertise'],[acquired,'feat']]) {
    const repeats=[...new Set(arr.filter((k,i)=>arr.indexOf(k)!==i))];
    if (repeats.length) issue('Class','Duplicate '+what+' · '+repeats.map(label).join(', ')+'. Choose a replacement.',what==='feat'&&b.settings.featRules&&!b.legacy);
  }
  if (b.items.some(i=>i.catalog&&(!catalogItem(i.catalog)||catalogItem(i.catalog).service))) issue('Equipment','An equipment reference is unavailable. Reopen Manage.');
  if (b.items.some(i=>i.from>=0&&!matchesEnchantment(i,source.details?.inventory?.[i.from]))) issue('Equipment','An equipped benefit changed. Reopen Manage.');
  if (b.items.some(i=>i.from>=0&&!source.details?.inventory?.[i.from])) issue('Equipment','An inventory item changed. Reopen Manage.');
  const artificer=b.classes.find(c=>c.name==='Artificer')?.level||0;
  const attunementLimit=attunementSlots(artificer,result.feats.includes('Mystic Conflux'));
  if (b.items.filter(i=>i.attuned).length>attunementLimit) issue('Equipment','More than '+attunementLimit+' items attuned. Check for a character exception.',false);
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
