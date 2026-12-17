import {catalogBrowser} from './catalog-browser.mjs';
import {ruleForFeat} from './feats.mjs';
import {revisedPower} from './revised-features.mjs';
import {h,icon} from '../shared.mjs';
import {signed} from '../dice-model.mjs';
import {block,button,row,grid,group,glyphs,badge,select,numeric,optional,descriptor,descriptorsView,hint,segment,warn,chips,multiple,filters} from './controls.mjs';
import {classes,core,stats,label,xpLevels} from './catalog.mjs';
import {featuresOf,magicLimits,availableSpells,skillLimit,masteryLimit,expertiseLimit,expertiseOptions,masteryOptions,activeSubclass,levelOf,many,savantProgress} from './choices.mjs';
import {spellProblems} from './draft.mjs';
import {meetsRequirements,requirements,featRequirement} from './review.mjs';
import {styleRules,generalRules,boonRules,additionalFeatRules,repeatable} from './feats.mjs';
import {originFeats} from './catalog.mjs';
import {castingStat,subclassesFor,knownSubclass,savantSchool,pathFor} from './choices.mjs';
import {gearIndex} from './gear.mjs';
import {tipFor} from './guide.mjs';
import {spellGuide} from './spell-guide.mjs';
import {featureStats,otherPower} from './features.mjs';
import {spells,spellSource} from './spells.mjs';
import {expandedMagic} from './legacy-paths.mjs';
import {spellFormula} from './project.mjs';

const classPitch={Artificer:'Magical inventions, tools and enchanted gear','Blood Hunter':'Hemocraft, curses and weapon rites',
  Barbarian:'Resilient front-line fighter',Bard:'Inspiration and versatile spells',Cleric:'Divine magic and healing',Druid:'Nature magic and Wild Shape',
  Fighter:'Weapon techniques and tactics',Monk:'Unarmed combat and mobility',Paladin:'Oaths, auras and divine strikes',Ranger:'Tracking, hunting and magic',
  Rogue:'Expertise and precision attacks',Sorcerer:'Innate magic and Metamagic',Warlock:'Eldritch pacts and invocations',Wizard:'A growing book of arcane spells'};
const schoolIcon=school=>({Evocation:'Flame',Abjuration:'Shield',Divination:'Eye',Enchantment:'Sparkles',Conjuration:'Moon',
  Necromancy:'FlameKindling',Illusion:'WandSparkles',Transmutation:'RefreshCw'})[school]||'BookOpen';
export function hpView({b,r}) {
  const hp=r.health;
  const rows=hp.rolls.filter(g=>!g.first);
  const numbers=grid(numeric('hpBonus','HP modifier',b.hpBonus,-99999,99999)+numeric('hpOverride','Override HP',b.hpOverride,1,99999,true));
  const rolls=b.settings.hp==='rolled'&&rows.length?`<div class="cb-hp-rolls">${rows.map(d=>row(
    numeric('roll:'+d.key,d.name+' '+d.level+' · d'+d.die,b.hitRolls[d.key],1,d.die,true)+
    (b.settings.dice?button('hpDie','',''+d.key,'cb-icon','Dices','Roll d'+d.die):''))).join('')}</div>`:'';
  return `<section class="cb-card cb-hit">
    <div class="cb-heading"><h3>Manage HP</h3>${button('hp','Done','','cb-link','Check')}</div>
    ${row(badge('Maximum · '+hp.max+' HP','ready')+badge('Dice · '+hp.raw)+badge('CON '+signed(hp.con))+
      (hp.added?badge('Features '+signed(hp.added)):'')+badge('Other '+signed(b.hpBonus)))}
    ${select('settings.hp','Hit point progression',[['fixed','Fixed per level'],['rolled','Manual / rolled']],b.settings.hp)}
    ${rolls}${numbers}
    ${hint('Fixed '+hp.fixed+' HP · Average '+hp.average+' HP · Highest possible '+hp.possible+' HP')}
    ${hint('The first character level uses a full die. Later levels add the fixed value or the result you enter. An override replaces the calculated maximum.')}
  </section>`;
}
function classMenu({b,r}) {
  const multi=!!b.classes.length;
  return block(multi?'Add another class':'Choose your class',
    (multi?hint('Your first class sets your starting saving throws. Later classes grant their multiclass training. You can have up to 20 levels in total.'):'')+
    `<div class="cb-class-list">${classes.filter(n=>!levelOf(b,n)).map(n=>{
      const c=core[n],eligible=!multi||!b.settings.multiclass||meetsRequirements(n,r.scores)&&b.classes.every(x=>meetsRequirements(x.name,r.scores));
      return `<button type="button" class="cb-class-tile" data-cb="chooseClass" data-value="${n}"${eligible?'':' disabled'}>
        <i>${icon(glyphs[n],23)}</i><span><b>${n}</b><small>${h(classPitch[n])}</small>
        <em>d${c.die} · ${requirements(n).replaceAll(' 13',multi?' 13':'')}${eligible?'':' · Requirements unmet'}</em></span></button>`;
    }).join('')}</div>`,
    multi?button('classMenu','Cancel','','cb-link'):'');
}
function coreTraits(ctx,c) {
  const {b,ui}=ctx,n=c.name,info=core[n],max=skillLimit(b,c);
  const caption=c===b.classes[0]?'Starting class · '+info.saves.map(k=>stats[k]).join(' and ')+' saves':'Additional class';
  const picks=(max?multiple('class:'+n+':skills','Skill proficiencies',info.skills,c.skills,max):'')+
    descriptorsView(ctx,n,'Core');
  return group(n+'-core','Core '+n+' Traits',caption,
    chips(['d'+info.die+' Hit Die',info.stat!=null?stats[info.stat]+' spellcasting':'',...Object.entries({L:'Light armor',M:'Medium armor',H:'Heavy armor',S:'Shields'}).filter(([k])=>info.armor.includes(k)).map(([,s])=>s)].filter(Boolean))+picks,
    !b.legacy&&c.skills.length<max);
}
function featureView(ctx,c,f,future) {
  const {b,r,defs}=ctx,n=c.name,name=f.name,info=core[n];
  const subclass=name===n+' Subclass';
  const attach=['Ability Score Improvement','Epic Boon'].includes(name);
  const byLevel=attach?'.feat'+f.level:'';
  const first=(c.name==='Sorcerer'&&name==='Metamagic'&&f.level>2)||(n==='Bard'&&name==='Expertise'&&f.level>2);
  const choices=defs.filter(d=>d.section===n&&d.feature===name&&(!byLevel||d.key===n+byLevel||d.key.startsWith(n+byLevel+'.')));
  const extra=(f.sub?revisedPower(c,otherPower(name),r,b):null)??featureStats(c,otherPower(name),r);
  let title=name,body=hint(tipFor(name,f.sub?c.subclass:n)||tipFor(otherPower(name),f.sub?c.subclass:n));
  const selected=[];
  let pending=0;
  if (!future) {
    if (subclass) {
      body=select('subclass:'+n,'Subclass',optional(subclassesFor(n),c.subclass,'Choose a subclass…',b.settings.homebrew),c.subclass);
      if (c.subclass) selected.push(c.subclass);else pending++;
      if (c.subclass&&!knownSubclass(c)) body+=hint('This custom subclass keeps its name and any abilities already on the sheet. Use Manage custom to add its special actions or spells.');
      else if (c.subclass) body+=hint([pathFor(c)?.source,tipFor(c.subclass)].filter(Boolean).join(' · '));
    } else if (name==='Expanded Spell List') {
      body+=chips(expandedMagic(c,b));
    } else if (n==='Wizard'&&name.endsWith(' Savant')) {
      const {earned,open}=savantProgress(c);
      selected.push(...earned);pending+=open.length;
      body+=chips(earned)+hint(open.length?'Next free choice · Wizard '+savantSchool(c)+' spell of level '+open[0]+' or lower.':'All free choices are in your spellbook.')+
        button('savant','Manage '+savantSchool(c)+' spells',n,'cb-link','WandSparkles');
    } else if (name==='Weapon Mastery') {
      const count=masteryLimit(c);
      body+=multiple('class:'+n+':masteries','Mastered weapons',masteryOptions(b),c.masteries,count,k=>k+' ('+(gearIndex.get(k)?.mastery||'—')+')');
      selected.push(...c.masteries);pending+=Math.max(0,count-c.masteries.length);
    } else if (name==='Expertise'||name==='Scholar'||name==='Deft Explorer') {
      const count=expertiseLimit(c),available=expertiseOptions(b,c);
      if (count) {
        body+=available.length?multiple('class:'+n+':expertise','Expertise',available,c.expertise,count):hint('First choose a qualifying skill proficiency under Core '+n+' Traits.');
        selected.push(...c.expertise.map(label));pending+=Math.max(0,count-c.expertise.length);
      }
    }
    if (!first) for (const d of choices) {
      body+=descriptor(b,d);
      const values=many(b,d.key);
      if (attach&&d.key===n+byLevel||/\.((extraS|s)tyle)$/.test(d.key)) {
        const name=values[0];
        if (name) body+=hint(tipFor(name));
        if (attach) {
          const reason=featRequirement(b,r,name,d.key);
          if (reason) body+=warn('Requires '+reason+'.');
        }
      }
      selected.push(...values.map(v=>v[0].toUpperCase()+v.slice(1)));
      if (!d.optional) pending+=Math.max(0,d.limit-values.length);
    }
    if (name==='Spellcasting'||name==='Pact Magic') body+=button('magic','Manage '+n+' spells',n,'cb-link','WandSparkles');
    if (name.endsWith(' Spells')) body+=chips(r.grants.filter(g=>g.source===c.subclass).map(s=>s.name));
    if (extra.note) body+=hint(extra.note);
    if (extra.max) selected.push(extra.max+' '+(name==='Lay On Hands'?'HP':'uses'));
  }
  const cap=[pending?pending+(pending===1?' choice':' choices')+' left':'','Level '+f.level,
    f.sub?c.subclass:'',...selected.slice(0,4),selected.length>4?'+'+(selected.length-4):''].filter(Boolean).join(' · ');
  return group([n,name,f.level].join('-'),title,cap,body||hint(future?'Available at level '+f.level+'.':c.subclass||n),false,pending?'cb-pending':'');
}
function features(ctx,c) {
  const all=featuresOf(c,true),unlocked=all.filter(f=>f.level<=c.level),later=all.filter(f=>f.level>c.level);
  return `<div class="cb-feature-list">${coreTraits(ctx,c)}${unlocked.map(f=>featureView(ctx,c,f,false)).join('')}
    ${later.length?group('future-'+c.name,'Available at higher levels ('+later.length+')','',later.map(f=>featureView(ctx,c,f,true)).join(''),false,'cb-future'):''}</div>`;
}
function spellLine(ctx,c,s,grant,available,bad) {
  const {b,r}=ctx;
  const name=s.name,stat=grant?.stat??castingStat(c,b)??r.spellStat??3;
  const lists=c.spells.includes(name),can=c.cantrips.includes(name),learned=c.book.includes(name),wizard=c.name==='Wizard';
  const action=(key,title,on,off)=>button('spell',title,c.name+':'+key+':'+name,on?'cb-selected':'cb-small',on?'Check':'',title+' '+name,off);
  let controls='';
  if (bad) controls=button('dropSpell','Remove',c.name+':'+name,'cb-danger');
  else if (available&&(!grant||![c.name,c.subclass].includes(grant.source)||lists||can||wizard)) {
    if (!s.level) controls=action('cantrips',can?'Learned':'Learn',can,!can&&c.cantrips.length>=magicLimits(b,c).cantrips);
    else {
      if (wizard) controls=action('book',learned?'In book':'Learn',learned,false);
      if (!wizard||learned) controls+=action('spells',lists?'Prepared':'Prepare',lists,!lists&&c.spells.length>=magicLimits(b,c).prepared);
    }
  }
  const summary=[s.level?'Level '+s.level:'Cantrip',s.school,s.concentration?'Concentration':'',s.ritual?'Ritual':'',grant?.source].filter(Boolean).join(' · ');
  const info=[s.time,s.range,s.components,s.duration].filter(Boolean).join(' · ');
  const formula=spellFormula(s,r.level,r.mods[stat],b,c.name);
  const roll=[s.attack?label(s.attack)+' attack '+signed(r.mods[stat]+r.pb+b.castBonus):'',
    s.save?s.save.slice(0,3).toUpperCase()+' DC '+(8+r.mods[stat]+r.pb+b.dcBonus):'',formula?formula+' '+(s.type||''):''].filter(Boolean).join(' · ');
  return `<div class="cb-spell ${bad?'invalid':''}">
    <details data-panel="${h('spell-'+c.name+'-'+name)}"><summary>${icon(schoolIcon(s.school),18)}<span><b>${h(name)}</b><small>${h(summary)}</small></span></summary>
    ${hint(info)}${hint(spellGuide.get(name))}${hint(roll)}${s.alias?hint('Also called '+s.alias):''}${hint(s.source||'SRD 5.2.1 · p. '+s.page)}</details>
    <div>${grant?badge('Granted','ready'):''}${controls}</div></div>`;
}
export function spellList(ctx,c) {
  const {b,r,ui}=ctx,query=ui.spellSearch.trim().toLowerCase().replaceAll("'",'’');
  const valid=new Set(availableSpells(b,c).map(s=>s.name));
  const bad=new Set(Object.values(spellProblems(b,c)).flat());
  const grants=new Map(r.grants.filter(g=>g.source===c.subclass||g.stat===castingStat(c,b)||b.classes.length===1).map(g=>[g.name,g]));
  const list=spells.filter(s=>{
    if (bad.has(s.name)) return true;
    if (!valid.has(s.name)&&!grants.has(s.name)) return false;
    if (ui.magicView==='ready'&&!c.spells.includes(s.name)&&!c.cantrips.includes(s.name)&&!grants.has(s.name)) return false;
    if (ui.magicView==='book'&&!c.book.includes(s.name)) return false;
    if (ui.magicView==='savant'&&(!s.level||s.school!==savantSchool(c)||!valid.has(s.name))) return false;
    if (ui.magicView==='granted'&&!grants.has(s.name)) return false;
    if (ui.magicView==='available'&&!valid.has(s.name)) return false;
    return (!ui.spellSource||spellSource(s)===ui.spellSource)&&(ui.spellLevel===''||String(s.level)===ui.spellLevel)&&(!query||
      [s.name,s.alias,spellSource(s),s.school,s.time,s.type,s.range,s.ritual?'ritual':'',s.concentration?'concentration':'',query.length>3?spellGuide.get(s.name):''].join(' ').toLowerCase().includes(query));

  }).sort((a,v)=>Number(bad.has(v.name))-Number(bad.has(a.name))||a.level-v.level||a.name.localeCompare(v.name));
  return list.map(s=>spellLine(ctx,c,s,grants.get(s.name),valid.has(s.name),bad.has(s.name))).join('')||
    hint('No spells match this filter. Clear the search or choose a different level.');
}
function magic(ctx,c) {
  const {b,r,ui}=ctx,{max,prepared,cantrips,book}=magicLimits(b,c);
  const stat=castingStat(c,b)??r.grants.find(g=>g.source===c.subclass)?.stat??r.spellStat??3;
  const choices=max||cantrips?[['available','Add spells'],['ready','Prepared'],['granted','Granted']]:[['granted','Granted']];
  if (book) choices.push(['book','Spellbook']);
  const {earned,open}=savantProgress(c),free=earned.length+open.length;
  if (free) choices.push(['savant',savantSchool(c)]);
  const maxLevel=Math.max(max,...r.grants.map(g=>spells.find(s=>s.name===g.name)?.level||0));
  const level=Array.from({length:maxLevel+1},(_,i)=>[String(i),i?'Level '+i:'Cantrips']);
  const permissions=new Set([...availableSpells(b,c).map(s=>s.name),...r.grants.map(g=>g.name)]);
  const sources=[...new Set(spells.filter(s=>permissions.has(s.name)).map(spellSource))].sort();
  if (!sources.includes(ui.spellSource)) ui.spellSource='';
  if (!choices.some(([key])=>key===ui.magicView)) ui.magicView=choices[0][0];
  const counts=chips([cantrips?'Cantrips '+c.cantrips.length+' / '+cantrips:'',prepared?'Prepared '+c.spells.length+' / '+prepared:'',
    book?'Book '+c.book.length+' / '+(book+free)+' free':'',free?'Savant '+earned.length+' / '+free:'',stats[stat], 'Attack '+signed(r.mods[stat]+r.pb+b.castBonus),'DC '+(8+r.mods[stat]+r.pb+b.dcBonus)].filter(Boolean));
  return `<div class="cb-magic">${counts}
    ${hint(book?'Learn spells in your book first, then prepare from that list. You can add extra copied spells.':'Click a selected spell to remove it. Granted spells are available without spending a choice.')}
    ${segment('magicView',ui.magicView,choices)}
    ${ui.magicView==='savant'?hint(open.length?'Choose a level '+open[0]+' spell or lower to fill the next free '+savantSchool(c)+' choice.':'All free '+savantSchool(c)+' choices are in your spellbook.')+chips(earned):''}
    ${filters('spell','Search spells, schools, rituals…',ui.spellSearch,
      select('view:spellLevel','Level',[['','All levels'],...level],ui.spellLevel,'cb-compact')+
      (sources.length>1?select('view:spellSource','Source',[['','All sources'],...sources],ui.spellSource,'cb-compact cb-source'):''))}
    <div data-results="spell">${spellList(ctx,c)}</div></div>`;
}
function classCard(ctx,c,index) {
  const {b,r,ui}=ctx,n=c.name,info=core[n],main=ui.expanded===n;
  const max=20-r.level+c.level;
  const level=Array.from({length:max},(_,i)=>[i+1,i+1]);
  const canCast=castingStat(c,b)!=null||!!(r.grants.length&&b.classes.length===1)||r.grants.some(g=>g.source===c.subclass);
  const view=canCast&&ui.magic===n?'magic':'features';
  const over=c.spells.length>magicLimits(b,c).prepared||c.cantrips.length>magicLimits(b,c).cantrips||
    c.masteries.length>masteryLimit(c)||c.expertise.length>expertiseLimit(c)||c.skills.length>skillLimit(b,c)||
    Object.values(spellProblems(b,c)).flat().length||ctx.defs.some(d=>d.section===n&&many(b,d.key).length>d.limit);
  return `<section class="cb-class-card cb-card">
   <div class="cb-class-head">
    <button type="button" class="cb-class-name" data-cb="expand" data-value="${n}" aria-expanded="${main}">
     <i>${icon(glyphs[n],24)}</i><span><small>${h(c.level>=3&&c.subclass||'d'+info.die+' Hit Die')}</small><b>${n}</b></span>${icon(main?'ChevronUp':'ChevronDown',14)}</button>
    <div class="cb-level">${select('level:'+n,'Level',level,c.level,'cb-compact')}
      ${button('levelUp','',n,'cb-icon','Plus','Add a '+n+' level',c.level===max)}
      ${button('removeClass','',n,'cb-icon cb-danger','Trash2','Remove '+n)}</div>
   </div>
   ${main?`${over?row(warn('Review your choices for this level.')+button('prune','Remove invalid choices',n,'cb-link')):''}
    <div class="cb-class-tabs">${button('features','Class features',n,view==='features'?'active':'','BookOpen')}
    ${canCast?button('magic','Spells',n,view==='magic'?'active':'','WandSparkles'):''}</div>
    ${view==='features'?features(ctx,c):magic(ctx,c)}`:''}</section>`;
}
function featManager(ctx) {
  const {b,r}=ctx,chosen=many(b,'extra.feats');
  const groups=[['Origin',originFeats],['General',Object.keys(generalRules).slice(1)],
    ['Fighting style',Object.keys(styleRules)],['Epic boon',Object.keys(boonRules)],['Expanded',Object.keys(additionalFeatRules)]];
  const current=chosen.map(name=>`<div class="cb-bonus-choice">
    ${row(badge(name,'ready')+button('bonusFeat','Remove',name,'cb-link','X'))}
    ${hint(tipFor(name))}${descriptorsView(ctx,'Feats',name)}</div>`).join('');
  const available=catalogBrowser(ctx,'feats','Search feats or effects',()=>groups.flatMap(([label,rows])=>rows.filter(n=>!chosen.includes(n)).map(name=>{
    const already=r.feats.includes(name)&&!repeatable.has(name);
    const req=already?'Already granted':featRequirement(b,r,name);
    const rule=ruleForFeat(name);
    const detail=[tipFor(name),rule?.expanded?.join(', '),rule?.tiers?.join(', ')].filter(Boolean).join(' · ');
    return {name,value:name,source:rule?.source||'Player’s Handbook (2024)',kind:rule?.type||label,text:detail,
      request:req?already?req:'Requires '+req:'',disabled:!!req||chosen.length>=30};
  })));
  return group('manage-feats','Manage feats',chosen.length?chosen.length+' additional · '+r.feats.length+' total':'View all or add a bonus feat',
    hint('Level-up feats belong under Ability Score Improvement or Epic Boon. Add extra feats here for rewards from your DM.')+
    chips(r.feats.filter(n=>!chosen.includes(n)))+current+available);
}
export function classView(ctx) {
  const {b,r,ui}=ctx;
  const max=r.level===20;
  const title=`<div class="cb-level-summary"><div><small>Character level</small><b>${r.level||'—'}</b>
    <span>${b.settings.advancement==='xp'?b.xp.toLocaleString()+' XP'+(max?'':' / '+xpLevels[r.level].toLocaleString()):'Milestone advancement'}</span></div>
    <div><small>Max hit points</small><b>${r.health.max}</b><span>${b.classes.map(c=>c.level+'d'+core[c.name].die).join(' + ')}</span></div>
    ${button('hp','Manage HP','','cb-small','Heart')}</div>`;
  return (b.classes.length?title+featManager(ctx):'')+(ui.hp&&b.classes.length?hpView(ctx):'')+
    b.classes.map((c,i)=>classCard(ctx,c,i)).join('')+
    (!b.classes.length||ui.addClass?classMenu(ctx):!max?button('classMenu','Add another class','','cb-add','Plus'):'');
}
