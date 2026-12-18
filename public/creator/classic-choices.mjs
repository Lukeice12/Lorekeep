import {formChoices,shapeRule} from '../companion-rules.mjs';
import {instruments,tools,skills,languages,metamagic,draconic} from './catalog.mjs';
import {extraStyles,opted,invocationChoices,optionalSpell} from './optional-classes.mjs';
import {classicSpellIndex,classicLand,basePath} from './classic.mjs';
import {expandedMagic} from './legacy-paths.mjs';

// Selectors for choices that changed between the two core rule sets.
export function earlierFields(b,c,more,limits,invocations){
  const n=c.name,l=c.level,main=c===b.classes[0],sub=c.subclass===basePath(c);
  const chosen=k=>b.picks[n+'.'+k]?.[0];
  const spells=(f)=>[...classicSpellIndex.values()].filter(f).map(s=>s.name);
  const styles=['Archery','Defense','Dueling','Great Weapon Fighting','Protection','Two-Weapon Fighting',...extraStyles(b,c)];
  if(n==='Fighter'||l>=2&&['Ranger','Paladin'].includes(n)){
    const list=styles.filter(s=>n==='Ranger'?!['Great Weapon Fighting','Protection'].includes(s):
      n==='Paladin'?!['Archery','Two-Weapon Fighting'].includes(s):true);
    more('Fighting Style','style','Fighting style',list,1,true);
    if(opted(b,c,'Fighting Style Options')&&['Blessed Warrior','Druidic Warrior'].includes(chosen('style')))
      more('Fighting Style','cantrips','Style cantrips',spells(s=>!s.level&&s.classes.includes(n==='Paladin'?'Cleric':'Druid')),2);
    if(n==='Fighter'&&sub&&l>=10)more('Additional Fighting Style','extraStyle','Second style',styles.filter(s=>s!==chosen('style')),1,true);
  }
  if(n==='Bard'){
    more('Core','instruments','Musical instruments',instruments,main?3:1);
    const candidates=spells(s=>s.level<=limits.max&&!c.spells.includes(s.name)&&!c.cantrips.includes(s.name));
    if(sub&&l>=3)more('Bonus Proficiencies','bonus','Additional proficiencies',skills,3);
    if(sub&&l>=6)more('Additional Magical Secrets','discoveries','Additional spells',candidates,2);
    for(const level of [10,14,18])if(l>=level){
      const cap=Math.ceil(level/2);
      const opts=spells(s=>s.level<=cap&&candidates.includes(s.name));
      more('Magical Secrets','secrets'+level,'Level '+level+' spells',opts,2);
    }
  }
  if(n==='Druid'){
    if(sub&&l>=3)more('Circle Spells','land','Circle terrain',classicLand);
    if(l>=2)more('Wild Shape','forms','Observed forms',formChoices(c),shapeRule(c).known,true,true);
  }
  if(n==='Monk'&&main)more('Core','tool','Tool or instrument',[...tools.slice(0,17),...instruments]);
  if(n==='Ranger'){
    if(!opted(b,c,'Favored Foe')){
      more('Favored Enemy','enemies','Favored enemies',['Aberrations','Beasts','Celestials','Constructs','Dragons','Elementals','Fey','Fiends',
        'Giants','Monstrosities','Oozes','Plants','Undead','Two humanoid peoples'],1+Number(l>=6)+Number(l>=14),true);
      if(b.picks['Ranger.enemies']?.includes('Two humanoid peoples'))more('Favored Enemy','peoples','Humanoid peoples',
        ['Goblins','Gnolls','Hobgoblins','Kobolds','Orcs','Yuan-ti'],2,true);
      more('Favored Enemy','languages','Languages of your favored enemies',languages,1+Number(l>=6)+Number(l>=14),true,true);
    }
    if(!opted(b,c,'Deft Explorer'))more('Natural Explorer','terrains','Favored terrain',[...classicLand,'Underdark'],1+Number(l>=6)+Number(l>=10));
    if(sub&&l>=3)more('Hunter’s Prey','prey','Hunter’s Prey',['Colossus Slayer','Giant Killer','Horde Breaker']);
    if(sub&&l>=7)more('Defensive Tactics','defense','Defensive Tactics',['Escape the Horde','Multiattack Defense','Steel Will']);
    if(sub&&l>=11)more('Multiattack','multi','Multiattack',['Volley','Whirlwind Attack']);
    if(sub&&l>=15)more('Superior Hunter’s Defense','superior','Superior defense',['Evasion','Stand Against the Tide','Uncanny Dodge']);
  }
  if(n==='Sorcerer'){
    if(l>=3)more('Metamagic','metamagic','Metamagic',metamagic.filter(x=>opted(b,c,'Metamagic Options')||!/Seeking|Transmuted/.test(x)),2+Number(l>=10)+Number(l>=17));
    if(sub)more('Dragon Ancestor','dragon','Draconic ancestry',Object.keys(draconic));
  }
  if(n==='Warlock'){
    if(l>=3)more('Pact Boon','boon','Pact Boon',['Pact of the Chain','Pact of the Blade','Pact of the Tome',...(opted(b,c,'Pact Boon Option')?['Pact of the Talisman']:[])]);
    more('Eldritch Invocations','invocations','Invocations',invocationChoices(b,c),invocations);
    if(l>=3&&chosen('boon')==='Pact of the Tome'){
      more('Pact Boon','tome','Book of Shadows cantrips',spells(s=>!s.level),3);
      if(b.picks['Warlock.invocations']?.includes('Book of Ancient Secrets')){
        more('Eldritch Invocations','rituals','Book rituals',spells(s=>s.level===1&&s.ritual),2);
        const initial=b.picks['Warlock.rituals']||[];
        const others=spells(s=>s.ritual&&s.level<=Math.ceil(l/2)&&!initial.includes(s.name));
        more('Eldritch Invocations','inscribed','Copied rituals',others,Math.min(30,others.length),false,true);
      }
    }
    const expanded=expandedMagic(c,b);
    for(const level of [6,7,8,9])if(l>=level*2-1)
      more('Mystic Arcanum (level '+level+' spell)','arcanum'+level,'Level '+level+' arcanum',spells(s=>s.level===level&&(s.classes.includes(n)||optionalSpell(b,c,s.name)||expanded.includes(s.name))));
    if(sub&&l>=10)more('Fiendish Resilience','resist','Resistance',['Acid','Bludgeoning','Cold','Fire','Force','Lightning','Necrotic','Piercing','Poison','Psychic','Radiant','Slashing','Thunder']);
  }
  if(n==='Wizard'){
    const book=level=>c.book.filter(name=>classicSpellIndex.get(name)?.level===level);
    if(l>=18)for(const level of [1,2])more('Spell Mastery','mastery'+level,'Level '+level+' spell',book(level));
    if(l>=20)more('Signature Spells','signature','Signature spells',book(3),2);
  }
}
