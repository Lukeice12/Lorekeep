import {brewBonuses,scoreKeys} from './brew-rules.mjs';
import {stats,boons} from './catalog.mjs';
import {ruleForFeat} from './feats.mjs';
import {classicLevel,modernLevel} from './classic.mjs';
export const statMod=n=>Math.floor((n-10)/2);
const pick=(b,key)=>b.picks[key]?.[0]||'';
export function rawScores(b,all,before='') {
  const index=before?all.findIndex(f=>f.key===before):-1;
  const feats=index<0?all:all.slice(0,index);
  const added=brewBonuses(b);
  return stats.map((name,i)=>{
    const base=b.base[i],origin=b.origin[i];
    const capped=[];
    let natural=base+origin+(added[scoreKeys[i]]||0);
    for (const feat of feats) {
      const asi=feat.name==='Ability Score Improvement',boon=boons.includes(feat.name);
      if (!ruleForFeat(feat.name)?.increase) continue;
      const cap=boon?30:20;
      for (const field of asi?['first','second']:['first']) if (pick(b,feat.key+'.'+field)===name) {
        if (natural<cap) natural++;
        else {capped.push({source:feat.c.name,level:feat.level,cap});break;}
      }
    }
    if (!before&&((Math.max(classicLevel(b,'Barbarian'),modernLevel(b,'Barbarian'))===20&&[0,2].includes(i))||(modernLevel(b,'Monk')===20&&[1,4].includes(i)))) natural=Math.min(natural+4,classicLevel(b,'Barbarian')===20?24:25);
    const total=b.override[i]??(natural+b.adjust[i]);
    return {base,origin,earned:natural-base-origin,capped,adjust:b.adjust[i],override:b.override[i],total,mod:statMod(total)};
  });
}
