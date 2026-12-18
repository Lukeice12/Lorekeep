import {blankDraft,addClass,suggest} from '../public/creator/draft.mjs';
import {projectBuild} from '../public/creator/project.mjs';
import {riteTargets} from '../public/creator/critical.mjs';
export function hunterSheet(level=18){
  const b=blankDraft();b.name='Marin';
  const c=addClass(b,'Blood Hunter',level);c.subclass='Order of the Profane Soul';suggest(b);
  const target=riteTargets(b,c).find(t=>b.items.some(i=>i.name===t.label&&i.equipped));
  b.picks['Blood Hunter.'+target.key]=[b.picks['Blood Hunter.rites'][0]];
  const pc=projectBuild(b);
  pc.id='a';pc.type='character';pc.resources={hp:pc.maxHp};
  return pc;
}
export const feature=(s,name)=>s.details.features.findIndex(f=>f.name===name);
export const activate=s=>s.details.features.findIndex(f=>f.meta?.category==='Rite activation'&&f.meta.base);
export const arcana=(s,kind)=>s.details.spellbook.findIndex(f=>f.meta?.source===kind+' Arcana');

export function mutant(level=18){
  const b=blankDraft();b.name='Marin';
  const c=addClass(b,'Blood Hunter',level);c.subclass='Order of the Mutant';
  const names=['Celerity','Potency','Sagacity','Alluring','Reconstruction','Vermillion','Aether','Rapidity'];
  b.picks['Blood Hunter.formulas']=names.slice(0,level>=18?8:4);
  names.slice(0,level>=15?3:1).forEach((n,i)=>b.picks['Blood Hunter.dose'+(i+1)]=[n]);suggest(b);
  const s=projectBuild(b);
  s.id='a';s.type='character';s.resources={hp:s.maxHp};
  return s;
}
