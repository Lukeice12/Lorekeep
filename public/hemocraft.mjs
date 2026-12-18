import {mutationPlan} from './mutagen-state.mjs';
import {pactPool} from './rest-rules.mjs';

// A displayed damage die never spends HP. Only the explicit cost action
// (or a curse's combined invoke-and-amplify action) authorizes self-damage.
const rowOf=(sheet,name)=>(sheet.details?.features||[]).find(f=>f.name===name&&f.meta?.managed&&!f.meta.customized);
const hunter=sheet=>sheet.build?.classes?.find(c=>c.name==='Blood Hunter');
const ready=f=>f&&(!f.max||(f.uses||0)<f.max);
export function hemocraft(sheet,row){
  const f=sheet.details?.features?.[row],m=f?.meta;
  if(!m?.managed||m.customized||!['Rite activation','Curse amplification','Blood curse'].includes(m.category))return;
  const c=hunter(sheet);
  if(!c)return;
  const die='1d'+(c.level>=17?10:c.level>=11?8:c.level>=5?6:4);
  const rite=m.category==='Rite activation',curse=m.category==='Blood curse';
  const souleater=curse?f.name==='Blood Curse of the Souleater':f.name==='Amplify · Souleater';
  if(souleater&&(c.level<18||c.subclass!=='Order of the Profane Soul')||rite&&c.level<2)return;
  const cost=curse?rowOf(sheet,souleater?'Amplify · Souleater':'Amplify Blood Curse'):f;
  const main=curse?rowOf(sheet,'Blood Maledict'):null;
  const pool=curse&&!ready(main)&&mutationPlan(sheet)?.effects.maledict?
    rowOf(sheet,'Vermillion · Extra Maledict'):main;
  const normal=curse&&pool?.max&&ready(pool);
  const canPay=!!(ready(cost)&&cost.meta.damage===die&&cost.meta.damageType==='Necrotic'&&(!curse||normal));
  const options=[];
  if(curse)options.push({op:'invoke',label:'Invoke · 1 Maledict',enabled:!!normal});
  const label=curse?'Invoke + amplify · 1 Maledict + ':rite&&m.base?'Activate · ':'Pay cost · ';
  options.push({op:'pay',label:label+die+' damage',enabled:canPay});
  return {options,die,cost,pool,souleater,curse,rite,active:rite&&!!f.max&&!!f.uses};
}

export function weaponRites(sheet,item){
  if(!hunter(sheet)||!item)return [];
  const label=item.name.trim().slice(0,72);
  if(!label)return [];
  let from=1;
  for(const other of sheet.details?.inventory||[]){
    if(item===other||item.meta?.ref&&item.meta.ref===other.meta?.ref)break;
    if(other.name.trim().slice(0,72).toLowerCase()===label.toLowerCase())from+=other.quantity??1;
  }
  const names=new Set();
  for(let n=from;n<from+Math.min(item.quantity??1,100);n++)names.add(label+(n>1?' #'+n:''));
  return (sheet.details?.features||[]).flatMap((f,row)=>{
    const m=f.meta;
    if(m?.category!=='Rite activation'||!names.has(m.base))return [];
    const rite=hemocraft(sheet,row);
    const effect=rowOf(sheet,m.properties);
    return rite&&effect?.meta?.category==='Rite damage'?[{...rite,row,effect,label:m.base}]:[];
  });
}

// An arcana grant is its own spell row. A separate copy learned normally
// retains its ordinary spellcasting rules even if the name is identical.
export function patronGrant(sheet,row){
  const spell=sheet.details?.spellbook?.[row],m=spell?.meta,c=hunter(sheet);
  if(!m?.managed||!m.granted||m.customized)return;
  const invocation=['Sculptor of Flesh','Bewitching Whispers','Dreadful Word','Mire the Mind','Minions of Chaos','Sign of Ill Omen','Thief of Five Fates'].includes(m.source)&&
    sheet.build?.classes?.some(c=>c.name==='Warlock'&&c.edition===2014)&&sheet.build?.picks?.['Warlock.invocations']?.includes(m.source);
  const pact=!!invocation||m.source==='Revealed Arcana';
  if(!invocation&&(c?.subclass!=='Order of the Profane Soul'||!pact&&m.source!=='Unsealed Arcana'||c.level<(pact?7:15)))return;
  const feature=rowOf(sheet,m.source),slot=pact?pactPool(sheet):null;
  const available=!!(feature?.max&&ready(feature));
  const enabled=!!(available&&(!pact||slot&&slot.level>=spell.level&&slot.used<slot.max));
  return {feature,slot,pact,available,enabled};
}
