// Make a display copy for the two sheet windows. Keep the saved sheet,
// ordinary equipment math, builder and Beyond sync at their base values.
// Expiring an effect can never overwrite a later edit to an item or score.
import {mutationPlan} from '../mutagen-state.mjs';
import {mutagenEffects} from './mutagens.mjs';
import {derive} from './mechanics.mjs';
import {carriedItems} from './draft.mjs';
import {updateEquipment} from './project.mjs';
import {stats} from './catalog.mjs';
import {checks} from '../sheet-details.mjs';
import {netMode} from '../check-modes.mjs';

export function mutantView(sheet){
  if(!sheet.details?.mutagens?.active?.length)return sheet;
  const plan=mutationPlan(sheet);
  if(!plan?.effects.active.length)return sheet;
  const {effects,level}=plan;
  const out=structuredClone(sheet),d=out.details;
  const draft={...sheet.build,items:carriedItems(sheet),coins:d.coins||{}};
  const normal=derive(draft,out),r=updateEquipment(out,draft,undefined,normal,effects);
  // Preserve custom actor defenses and permanent modifiers. Adjust feature
  // DCs in place so row positions and accumulated uses stay unchanged.
  if(r.ac!==normal.ac&&Number.isInteger(sheet.ac))out.ac=sheet.ac+(r.ac-normal.ac);
  else out.ac=sheet.ac;
  const defense=[d.defenses,...effects.resist.map(n=>n+' resistance'),...effects.vulnerable.map(n=>n+' vulnerability'),
    ...effects.immune.map(n=>n+' immunity')].filter(Boolean).join(', ');
  if(defense)d.defenses=[...new Set(defense.split(', '))].join(', ');
  const sources=d.rollSources??=[],raw=new Map();
  for(const name of effects.active){
    const rules=mutagenEffects(level,[name],effects.suppressed,sheet.proficiency);
    const add=(name,mode,condition)=>sources.push({name,mode,source,...(condition?{condition}:{})});
    const source='Mutagen · '+name;
    for(const mode of ['advantage','disadvantage']){
      const attrs=mode==='advantage'?rules.checkAdvantage:rules.checkDisadvantage;
      for(const attr of attrs){
        const index=stats.findIndex(s=>s.toLowerCase()===attr);
        if(!raw.has(index))raw.set(index,[]);
        raw.get(index).push({mode});
        for(const [skill,i] of Object.entries(checks.skills))if((d.skills?.[skill]?.stat??i)===index)add(skill,mode);
        if(index===1)add('initiative',mode);
      }
    }
    for(const save of rules.saveDisadvantage)add(save,'disadvantage');
    if(rules.initiativeDisadvantage)add('initiative','disadvantage');
    if(rules.sunlight)add('perception','disadvantage','Sight in direct sunlight, including a target in sunlight.');
  }
  return {...out,mutation:{modes:stats.map((_,i)=>netMode(raw.get(i)||[])),critical:effects.critical,
    bonusAttack:effects.bonusAttack,sunlight:effects.sunlight,deathDisadvantage:effects.deathDisadvantage}};
}
