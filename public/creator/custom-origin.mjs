import {skills,languages,tools,instruments,games} from './catalog.mjs';
import {gear,gearIndex} from './gear.mjs';
import {ancestryFor} from './ancestries.mjs';
import {heritageFor} from './heritage.mjs';

const craft=[...tools,...instruments,...games];
const simple=gear.filter(w=>w.group.startsWith('Simple')&&w.die).map(w=>w.name);
const martial=gear.filter(w=>w.group.startsWith('Martial')&&w.die).map(w=>w.name);
const common=[...simple,...craft],broad=[...simple,...martial,...craft];
const replacements={skills,languages,training:common,armor:broad};
const pretty=s=>s[0].toUpperCase()+s.slice(1);
// Replace grants individually. A replacement keeps its own proficiency type.
// A tool selected for a weapon can never accidentally add weapon training.
export function customizeHeritage(b,add){
  const rule=ancestryFor(b);
  const values={skills:[],weapons:[],armor:[],training:[],languages:[]};
  const fixed=heritageFor(b)?.language?.split(', ')||[];
  for(const kind of Object.keys(values)){
    const list=kind==='languages'?fixed:(rule?.[kind]||[]);
    if(!b.settings.customizeOrigin){values[kind]=list;continue;}
    for(const [i,base] of list.entries()){
      const key='species.swap.'+kind+i;
      const options=replacements[kind]||(simple.includes(base)?common:broad);
      add?.('Species',b.species,key,'Replace '+pretty(base),options.filter(n=>n!==base),1,false,true);
      const next=b.picks[key]?.[0];
      if(!next||!options.includes(next))values[kind].push(base);
      else if(kind==='skills'||kind==='languages')values[kind].push(next);
      else if(gearIndex.get(next)?.die)values.weapons.push(next);
      else values.training.push(next);
    }
  }
  return values;
}
