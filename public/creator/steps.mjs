import {included,presetName,selectedSources,sourceGroups} from './source-groups.mjs';
import {findBrew,brewPanels} from './brew-panels.mjs';
import {originSource} from './source-list.mjs';
import {rulePanel,featureKey} from './rules.mjs';
import {earlierOrigin,heritageFor} from './heritage.mjs';
import {catalogBrowser} from './catalog-browser.mjs';
import {h,icon} from '../shared.mjs';
import {backgroundForBuilder} from '../sheet-background.mjs';
import {signed} from '../dice-model.mjs';
import {slotPools} from '../rest-rules.mjs';
import {attribution,earlier,changes} from './attribution.mjs';
import {block,button,row,grid,group,badge,select,numeric,optional,field,toggle,descriptorsView,hint,segment,warn,chips,statLine} from './controls.mjs';
import {stats,letters,label,core,backgrounds,species,standardArray,pointCost,xpLevel} from './catalog.mjs';
import {pick} from './choices.mjs';
import {pointsUsed} from './mechanics.mjs';
import {tipFor} from './guide.mjs';
import {projectBuild} from './project.mjs';
import {ancestryRules,ancestryFor,availableSizes} from './ancestries.mjs';

export function settingsView({b,r,sheet}) {
  const s=b.settings;
  const check=(key,title,desc)=>toggle('settings.'+key,title,s[key],desc);
  const choice=(key,title,opts)=>select('settings.'+key,title,opts,s[key]);
  const sourceMode=presetName(s.sources),active=selectedSources(s.sources);
  return block('Character preferences',
    grid(choice('rules','Origins and new classes',[['2024','2024 rules'],['2014','2014 rules']])+
      choice('advancement','Advancement',[['milestone','Milestone'],['xp','Experience points']])+
      choice('hp','Hit point type',[['fixed','Fixed'],['rolled','Manual / rolled']])+
      choice('recovery','Hit Dice on a long rest',[['all','All · 2024'],['half','Up to half · 2014']])+
      choice('display','Ability score display',[['modifier','Modifiers on top'],['score','Scores on top']]))+
    (s.advancement==='xp'?row(numeric('xp','Experience points',b.xp,0,999999999)+badge('Eligible for level '+xpLevel(b.xp),'ready')+
      (xpLevel(b.xp)>r.level&&b.classes.length===1?button('applyXP','Apply level','','cb-link','ArrowUp'):'')).replace('cb-row ','cb-row cb-xp '):'')+
    hint('This sets ability increases, default Hit Dice recovery and the edition for new classes. Change an existing class on the Class tab. Artificer and Blood Hunter have their own progression.'),badge((s.rules||'2024')+' rules','ready'))+
    block('Sources and choices',
      select('settings.sources','Show in the builder',[['all','All Lorekeep sources'],['starter','Basic rules, starter adventures and free options'],
        ['open','Open rules only · 2014 and 2024'],['selected','Choose sources…']],sourceMode)+
      hint('Filters apply when browsing. Choices you have already made, including imports and granted spells, stay on the sheet.')+
      (sourceMode==='selected'?group('sources','Choose sources',active.length+' of '+Object.keys(sourceGroups).length+' enabled',
        grid(Object.entries(sourceGroups).map(([key,title])=>toggle('source:'+key,title,active.includes(key))).join('')),true):'')+
      check('homebrew','Homebrew and other sources','Enter custom options and keep material imported with a linked character.')+
      check('customizeOrigin','Customize your origin','Reassign origin ability increases and change inherited skills, languages and training.')+
      check('optionalFeatures','Optional class features','Choose optional abilities and replacements on 2014 classes.')+
      check('optional','Optional choices','Show suggestions for unfilled choices and starting equipment.')+
      check('multiclass','Multiclass requirements','Require the primary ability scores for every class you take.')+
      check('featRules','Feat prerequisites','Check level, ability and class requirements.'))+
    block('At the table',
      check('dice','Dice rolling','Offer in-app rolls for abilities and hit points. Manual entry remains available.')+
      check('showUnarmed','Show Unarmed Strike','Include your unarmed attack in the Actions list.')+
      check('scaling','Show level-scaled spells','Show higher-level casting options when spending slots.')+
      check('showUnprepared','Show unprepared spells','Include inactive entries when browsing the sheet’s spellbook.')+
      choice('weight','Encumbrance',[['standard','Use carrying capacity'],['variant','Variant encumbrance'],['off','Ignore carried weight']])+
      check('ignoreCoins','Ignore coin weight','Exclude currency from equipment weight.'))+
    block('Access and sync',
      hint('The assigned player and campaign DMs can manage this character. Your private sheet is never published as a public link.')+
      (sheet?.beyondSync?hint('Your Beyond link stays connected. Changes made here are local to Lorekeep and are shared with your DMs.'):''),'','cb-access')+
    group('license','Rules and attribution','SRD 5.2.1 and 5.1',hint(attribution)+hint(earlier)+hint(changes));
}

import {alignments,storyLimit} from '../sheet-profile.mjs';
import {lifestyles as expenses} from '../coin-model.mjs';
const lifestyles=Object.keys(expenses);
function browseOrigin(ctx,type,rows,selected) {
  const isSpecies=type==='species',id=isSpecies?'species':'backgrounds';
  const placeholder=isSpecies?'Search species, traits, vision or spells':'Search backgrounds, skills or feats';
  return group('browse-'+type,'Browse '+rows.length+' '+id,'Search and compare',
    catalogBrowser(ctx,id,placeholder,()=>rows.map(name=>{
      const rule=isSpecies?ancestryRules[name]:backgrounds[name];
      const source=rule?.source||(!isSpecies&&rule.older?'Legacy / custom':'Player’s Handbook (2024)');
      const sub=isSpecies?[...(rule?.traits||species[name]||[]),...(rule?.spells||[]).map(([s])=>s)]:
        [...rule.stats.map(i=>letters[i]),...rule.skills.map(label),rule.tool,rule.feat||rule.featChoices?.join(' / ')||'Origin feat',
          rule.school,rule.featureChoices?.join(' / ')||rule.feature];
      return {value:type+':'+name,name,source,text:sub.filter(Boolean).join(' · '),selected:selected===name};
    })));
}
export function backgroundView(ctx) {
  const {b,sheet}=ctx,bg=backgrounds[b.background];
  const older=earlierOrigin(b),showFeat=!older||bg?.feat||bg?.featChoices;
  const info=sheet?.details?.backgroundInfo;
  const imported=info&&info.name===sheet.details.background&&backgroundForBuilder(sheet)===b.background?
    group('linked-background',info.name,info.source||(info.custom?'Custom background':'Imported background'),
      chips([info.skills,info.tools,info.languages,info.feature,info.feat].filter(Boolean))+
      hint(info.summary)+hint(info.benefit)+hint(info.equipment),!!info.custom):'';
  const story=(key,title,area=0)=>field('story.'+key,title,b.story[key]||'',{area,max:storyLimit(key)});
  const personal=group('identity','Character details','Alignment · Faith · Lifestyle',grid(
    select('story.alignment','Alignment',optional(alignments,b.story.alignment,'Choose…',true),b.story.alignment)+
    select('lifestyle','Lifestyle',optional(lifestyles,b.lifestyle,'Choose…',true),b.lifestyle)+story('faith','Faith')))+
    group('physical','Physical characteristics','Hair · Skin · Eyes · Height · Weight · Age · Gender',
      grid(['hair','skin','eyes','height','weight','age'].map(k=>story(k,label(k))).join('')+field('gender','Gender',b.gender,{max:250}))+story('appearance','Appearance',3))+
    group('personal','Personal characteristics','Personality · Ideals · Bonds · Flaws',
      ['traits','ideals','bonds','flaws'].map(k=>story(k,k==='traits'?'Personality traits':label(k),3)).join(''))+
    group('notes','Notes','Organizations · Allies · Enemies · Backstory · Other',
      field('organizations','Organizations',b.organizations,{area:2,max:storyLimit('organizations')})+story('allies','Allies',2)+field('enemies','Enemies',b.enemies,{area:2,max:storyLimit('enemies')})+
      story('backstory','Backstory',5)+story('notes','Other notes',3))+
    group('holdings','Other possessions','Kept with your inventory',story('personalPossessions','Personal possessions',3)+
      story('otherHoldings','Other holdings',3));
  const custom=bg?.custom&&b.customBackground;
  const workshop=custom?group('write-background','Custom background',custom.name||'Choose your training and write your feature',
    field('customBackground.name','Background name',custom.name,{max:250,placeholder:'For example, Railway cartographer'})+
    field('customBackground.summary','Description',custom.summary,{max:4000,area:3})+
    field('customBackground.feature','Feature name',custom.feature,{max:120})+
    field('customBackground.benefit','What the feature does',custom.benefit,{max:4000,area:3})+
    field('customBackground.equipment','Equipment notes',custom.equipment,{max:2000,area:2})+
    hint('Choose gear in Equipment. The notes here describe the package without adding duplicate items.'),true):'';
  const benefit=bg?.featureChoices&&pick(b,'background.local')||bg?.feature;
  const groups=Object.keys(backgrounds).filter(n=>n===b.background||n==='Custom Background'&&b.settings.homebrew||
    included(b.settings.sources,originSource('background',n))).sort((a,v)=>(older?-1:1)*(Number(!!backgrounds[a].older)-Number(!!backgrounds[v].older))||a.localeCompare(v));
  const options=optional(groups,b.background,'Choose a background…',b.settings.homebrew);
  return block('Choose a background',select('background','Background',options,b.background)+browseOrigin(ctx,'background',groups,b.background)+
    brewPanels(b,'Background')+(workshop||imported)+
    rulePanel(featureKey('Background',b.background.replace(' (2014)',''),!!bg?.older),{fold:'Background rules and starting equipment'})+
    (bg?chips([...bg.skills.map(label),bg.tool,...(bg.tools||[]),showFeat&&(bg.feat||(bg.featChoices?'Choose a background feat':'Choose an origin feat'))+(bg.school?' · '+bg.school:''),benefit].filter(Boolean)):'')+
    (bg?.older?hint([bg.source,benefit&&tipFor(benefit),older?'Ability increases are in the Species step.':bg.feat?'Assign your three ability increases freely.':'Choose an origin feat and freely assign the 2024 background ability increases.'].filter(Boolean).join(' · ')):bg?.source?hint(bg.source):'')+
    (bg?.spells?.length?group('origin-magic','Expanded spell list','Added to eligible class choices',chips(bg.spells)):'')+
    (bg?.requiredLanguages?hint('Choose at least one of '+bg.requiredLanguages.join(', ')+'. The starting pack includes 1 sp.'):'')+
    (b.background?hint('If a class already trained you in a background skill, choose a replacement below.')+descriptorsView(ctx,'Background','Skills')+
      (showFeat?group('origin-feat',bg?.feat||(bg?.featChoices?'Background feat':'Origin feat'),bg?.school||'Granted feat',
        hint(tipFor(bg?.feat||pick(b,'background.feat')))+descriptorsView(ctx,'Background','Feat'),!bg?.feat||!!bg.older||!!bg.source||['Crafter','Musician','Skilled','Magic Initiate'].includes(bg.feat)):'')+
      (older?'':group('origin-boosts','Ability scores',b.origin.map((v,i)=>v?'+'+v+' '+letters[i]:'').filter(Boolean).join(' · ')||'Assign three points',
        hint('Increase one ability by 2 and a different ability by 1, or increase three abilities by 1 each.')+
        grid((b.settings.customizeOrigin?[0,1,2,3,4,5]:bg?.stats||[0,1,2,3,4,5]).map(i=>select('origin.'+i,stats[i],[[0,'—'],[1,'+1'],[2,'+2']],b.origin[i])).join(''),'cb-three'),true)) :''))+
    `<section class="cb-feature-list">${personal}</section>`;
}
const summaries={
  Dragonborn:'A draconic ancestry determines breath damage and resistance. Gain temporary flight at level 5.',
  Dwarf:'Poison resistance, long-range darkvision and one extra maximum HP at each level.',
  Elf:'Select a lineage, its magic ability and a skill from Keen Senses. Lineage magic expands at levels 3 and 5.',
  Gnome:'Mental saving throw advantage, darkvision and a choice of forest or rock magic.',
  Goliath:'Choose a giant power. Powerful Build helps with grapples and carrying capacity. Large Form unlocks at level 5.',
  Halfling:'Small adventurers with good fortune, courage, nimble movement and a talent for hiding.',
  Human:'Choose an extra skill and an origin feat. Regain Heroic Inspiration after a long rest.',
  Orc:'Adrenaline Rush, far-reaching darkvision and the ability to withstand a potentially fatal blow.',
  Tiefling:'A fiendish legacy provides resistance and innate magic at levels 1, 3 and 5.',
};
export function speciesView(ctx) {
  const {b,r}=ctx;
  const rule=ancestryFor(b),list=Object.keys(species).filter(n=>n===b.species||included(b.settings.sources,originSource('species',n))).sort((a,v)=>a.localeCompare(v));
  const race=heritageFor(b);
  const boosts=earlierOrigin(b)&&b.species?group('heritage','Species ability scores',
    b.origin.map((v,i)=>v?'+'+v+' '+letters[i]:'').filter(Boolean).join(' · ')||'Assign points',
    hint(race&&b.settings.customizeOrigin?'Assign these increases to different abilities · '+[...race.scores.filter(Boolean),...Array(race.flex).fill(1)].map(n=>'+'+n).join(', '):race?(race.flex?'Add 1 to '+race.flex+' other '+(race.flex===1?'ability':'different abilities')+'.':'These increases come from your species.'):'Increase one ability by 2 and a different ability by 1, or increase three abilities by 1 each.')+
      grid(stats.map((s,i)=>race&&!b.settings.customizeOrigin&&(race.scores[i]||!race.flex)?badge(letters[i]+' '+signed(race.scores[i])):select('origin.'+i,s,race&&!b.settings.customizeOrigin?[[0,'—'],[1,'+1']]:[[0,'—'],[1,'+1'],[2,'+2']],b.origin[i])).join(''),'cb-three'),true):'';
  const sizes=list.includes(b.species)?availableSizes(b.species):['Small','Medium','Large'];
  const traits=Object.hasOwn(species,b.species)?species[b.species]:[];
  const level=n=>rule?.at?.[n]||(['Draconic Flight','Large Form'].includes(n)?5:1);
  const brew=findBrew(b,'Species');
  const summary=brew?brew.description:rule?[rule.source,...(rule.skills||[]).map(label),...(rule.spells||[]).map(([n,l])=>n+(l>1?' (level '+l+')':''))].join(' · '):summaries[b.species];
  return block('Choose a species',grid(select('species','Species',optional(list,b.species,'Choose a species…',b.settings.homebrew),b.species)+
    select('size','Size',optional(sizes,b.size,'Choose…'),b.size))+browseOrigin(ctx,'species',list,b.species)+
    brewPanels(b,'Species')+(b.species?hint(brew?'':summary||'Add custom traits and set your walking speed here. More custom actions can be added from the sheet.')+
    chips(traits.map(n=>level(n)>r.level?n+' · Level '+level(n):n))+
    descriptorsView(ctx,'Species',b.species)+descriptorsView(ctx,'Species','Homebrew')+boosts+
    row(badge('Walk '+r.speedText)+chips([...r.senses,...r.defenses]))+
    (traits.some(n=>tipFor(n,b.species)||featureKey(b.species,n,!!race))?group('traits-'+b.species,'Species traits',traits.length+' traits',
      traits.map(n=>{
        const rule=featureKey(b.species,n,!!race),tip=tipFor(n,b.species);
        return (rule||tip)?`<div><b>${h(n)}</b>${rule?rulePanel(rule):hint(tip)}</div>`:'';
      }).join('')):'')+
    (list.includes(b.species)?'':numeric('speedBonus','Adjustment to '+(brew?.speed??30)+' ft. base speed',b.speedBonus)):''),
    b.species?badge('Level '+(r.level||1)):'')+
    block('Languages',hint('Common is included. Class and feature languages appear automatically.')+
      descriptorsView(ctx,'Species','Languages')+field('languages','Other languages',b.languages,{area:2,max:2000})+hint(r.trained.languages));
}
function abilityTile(ctx,name,i) {
  const {b,r}=ctx;
  const s=r.scoreRows[i];
  const base=b.method==='array'?select('base.'+i,name,standardArray,s.base,'cb-flat'):
    b.method==='points'?row(button('pointDown','',i,'cb-icon','Minus','Lower '+name,s.base<=8)+`<b>${s.base}</b>`+
      button('pointUp','',i,'cb-icon','Plus','Raise '+name,s.base>=15||pointsUsed(b)+pointCost[s.base-7]-pointCost[s.base-8]>27)):
    numeric('base.'+i,name,s.base,1,99);
  return `<div class="cb-ability"><b title="${name}">${letters[i]}</b>${base}<small>${b.method==='points'?pointCost[s.base-8]+' pts':'Base'}</small><strong>${s.total} <em>${signed(s.mod)}</em></strong></div>`;
}
export function abilitiesView(ctx) {
  const {b,r,ui}=ctx,points=b.method==='points',roll=b.method==='manual'&&b.settings.dice;
  const explain=points?'Spend up to 27 points before bonuses. A 14 costs 7 points and a 15 costs 9.':
    b.method==='array'?'Pick a score to swap it with another ability. Your background and feat bonuses apply afterward.':
    'Enter scores from your table or Discord.'+(roll?' Roll four d6 and drop the lowest for each ability.':'');
  return block('Ability scores',segment('method',b.method,[['array','Standard array'],['points','Point buy'],['manual','Manual / rolled']])+
    hint(explain)+
    `<div class="cb-abilities">${stats.map((n,i)=>abilityTile(ctx,n,i)).join('')}</div>`+
    row((points?button('resetPoints','Reset points','','cb-link','RefreshCw'):b.method==='array'&&b.classes.length?
      button('recommendArray','Suggested for '+b.classes[0].name,'','cb-link','WandSparkles'):'')+
      (roll?button('rollGroup','Roll six scores','','cb-primary','Dices')+button('clearRolls','Clear rolls','','cb-link'):''))
    +(roll?ui.rolled.map((rows,index)=>group('rolls-'+index,'Roll group '+(index+1),'4d6 · drop lowest',
      rows.map((g,i)=>`<div class="cb-roll-row"><span>${g.rolls.map((v,j)=>`<i class="${j===g.omit?'dropped':''}">${v}</i>`).join('')}</span>
        <b>${g.total}</b>${select('assign:'+index+':'+i,'Assign roll '+(i+1),[['','Assign…'],...stats.map((n,k)=>[k,n])],g.ability??'','cb-flat')}
        ${button('reroll','',index+':'+i,'cb-icon','Dices','Reroll score')}</div>`).join('')+
      button('applyRolls','Apply this group',index,'cb-link','Check'),index===0)).join(''):''),
    points?badge((27-pointsUsed(b))+' points left',pointsUsed(b)>27?'warn':'ready'):'')+
    block('Score breakdown',stats.map((name,i)=>{
      const s=r.scoreRows[i];
      return group('ability-'+i,name+' · '+s.total+' ('+signed(s.mod)+')',
        ['Base '+s.base,(earlierOrigin(b)?'Species ':'Background ')+signed(s.origin),'Features '+signed(s.earned),s.adjust?'Other '+signed(s.adjust):'',s.override?'Override '+s.override:''].filter(Boolean).join(' · '),
        grid(numeric('adjust.'+i,'Other modifier',s.adjust,-99,99)+numeric('override.'+i,'Override score',s.override,1,99,true))+
        hint('An override sets the final score. Clear the override to restore the calculated value.'));
    }).join(''))+
    group('bonuses','Other modifiers','AC · Speed · Initiative · Passive Perception · Proficiency · Spellcasting',
      hint('Existing sheet adjustments are carried forward. Use zero to remove a modifier.')+
      grid(Object.entries({acBonus:'Armor Class',speedBonus:'Speed (ft.)',initBonus:'Initiative',passiveBonus:'Passive Perception',proficiencyBonus:'Proficiency',
        castBonus:'Spell attacks',dcBonus:'Spell save DC'}).map(([k,v])=>numeric(k,v,b[k])).join('')));
}
function changesView(sheet,next) {
  const sections=[];
  for (const [k,title] of [['features','Features'],['spellbook','Spells'],['attacks','Attacks'],['inventory','Equipment']]) {
    const list=character=>(k==='attacks'?character.attacks:character.details?.[k])||[];
    const before=new Map(list(sheet).map(x=>[x.name,x])),after=new Map(list(next).map(x=>[x.name,x]));
    const added=[],removed=[],changed=[];
    for (const [name,row] of after) {
      const old=before.get(name);
      if (!old) added.push(name);
      else if (old.max!=null&&row.max!=null&&row.max!==old.max) changed.push(name+' · '+old.max+' → '+row.max);
      else if (k==='spellbook'&&!!row.prepared!==!!old.prepared) changed.push(name+' · '+(row.prepared?'Prepared':'Unprepared'));
      else if (k==='inventory'&&!!row.equipped!==!!old.equipped) changed.push(name+' · '+(row.equipped?'Equipped':'Stowed'));
    }
    for (const name of before.keys()) if (!after.has(name)) removed.push(name);
    if (added.length||removed.length||changed.length) sections.push(`<h4>${title}</h4>`+
      (added.length?hint('Added · '+added.join(', ')):'')+(changed.length?hint(changed.join('   ·   ')):'')+
      (removed.length?warn('Removed · '+removed.join(', ')):''));
  }
  const pools=s=>new Map(slotPools(s).map(p=>[(p.pact?'Pact level ':'Level ')+p.level,p.max]));
  const was=pools(sheet),now=pools(next);
  const slots=[...new Set([...was.keys(),...now.keys()])].filter(k=>was.get(k)!==now.get(k));
  if (slots.length) sections.push('<h4>Spell slots</h4>'+chips(slots.map(k=>k+' · '+(was.get(k)||0)+' → '+(now.get(k)||0))));
  return sections.length?group('review-changes','Changes to your sheet',sheet.classLevel===next.classLevel?'':sheet.classLevel+' → '+next.classLevel,
    sections.join(''),true,'cb-changes'):'';
}
export function reviewView(ctx) {
  const {b,r,sheet,issues}=ctx;
  let preview,problem;
  if (!issues.some(i=>i.block)) try {preview=projectBuild(b,sheet);} catch(e){problem=e.message;}
  const values=(title,old,next)=>`<div><small>${title}</small><strong>${old!=null&&old!==next?h(old)+' → ':''}${h(next)}</strong></div>`;
  const ready=!!preview;
  const prev=sheet?.details||{};
  return block(ready?'Ready for the table':'Review your character',
    hint([b.species,b.background,b.classes.map(c=>[c.subclass,c.name,c.level].filter(Boolean).join(' ')).join(' / ')].filter(Boolean).join(' · '))+
    statLine(r)+
    `<div class="cb-totals">${values('Max HP',sheet?.maxHp,r.health.max)}${values('Armor Class',sheet?.ac,r.ac)}
    ${values('Speed',sheet?.speed,r.speed+' ft.')}${values('Proficiency',sheet?.proficiency!=null?signed(sheet.proficiency):null,signed(r.pb))}
    ${values('Hit Dice',prev.hitDice,preview?.details.hitDice||'—')}${values('Initiative',sheet?.initiativeBonus!=null?signed(sheet.initiativeBonus):null,signed(r.initiative))}</div>`+
    (preview?hint(preview.attacks.length+' attacks · '+preview.details.features.length+' features · '+preview.details.spellbook.length+' spells · '+b.items.length+' items'):'')+
    (sheet?.beyondSync?hint('This will update your Lorekeep character only. Your D&D Beyond character remains unchanged.'):'')+
    (ctx.actor?warn('Current combat stats stay with the active combatant. Updated maximum HP and AC apply on the character sheet outside this encounter.'):'')+
    warn(problem)+
    (ready?row(button('commit',ctx.creating?'Create & view sheet':'Save & view sheet','','cb-primary','Check')+button('print','Print / Save PDF','','','Download')):''),
    badge('Level '+r.level))+
    (b.libraryCopies?.length?block('Added from library',b.libraryCopies.map((r,i)=>
      row(badge(r.name)+button('removeCopy','Remove',i,'cb-danger','X'))).join('')):'')+
    (preview&&!ctx.creating?changesView(sheet,preview):'')+
    (issues.length?block('Review choices',issues.map(issue=>button('step',issue.text,issue.section,issue.block?'cb-issue error':'cb-issue',issue.block?'BadgeInfo':'ChevronRight')).join('')):'')+
    (preview?group('review-content','On your sheet','Actions · Spells · Features · Equipment',
      ['attacks','spellbook','features','inventory'].map(k=>{
        const values=k==='attacks'?preview.attacks:preview.details[k];
        return values.length?`<h4>${label(k)}</h4>${chips(values.map(v=>v.name))}`:'';
      }).join('')):'');
}
