import {parseDice} from './dice-model.mjs';

export const powerLimit=8;
const own=(v,keys)=>!!v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).every(key=>keys.includes(key));
const plain=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max&&v===v.trim()&&!/[<>\x00-\x1f\x7f]/.test(v);
const join=(...parts)=>parts.filter(Boolean).join(' · ');
export const refreshLabel=rule=>rule==='manual'?'Restore charges manually':'Restore charges at '+rule;

export function powerSummary(meta){
  if(!meta?.powers)return '';
  const {actions,refresh}=meta.powers;
  return join(...actions.map(a=>join(a.name,a.dice,a.effect,a.cost?a.cost+' charge'+(a.cost===1?'':'s'):!meta.consumable?'At will':'',
    a.equipped?'While equipped':'')),meta.consumable?'Spends one item per use':'',meta.chargeMax&&refreshLabel(refresh));
}

// Only declarative item actions cross the private library, table and sheet
// boundaries. The host always reads the cost and dice from the current row.
export function validPowers(p,meta){
  if(!['item','weapon'].includes(meta?.kind)||meta.catalog||meta.storedSpells||
    !own(p,['refresh','actions'])||!['dawn','dusk','manual'].includes(p.refresh)||
    !Array.isArray(p.actions)||!p.actions.length||p.actions.length>powerLimit)return false;
  const names=new Set(),max=meta.chargeMax??0;
  if(!Number.isInteger(max)||max<0||max>999)return false;
  for(const a of p.actions){
    if(!own(a,['name','dice','effect','cost','equipped'])||!plain(a.name,80)||names.has(a.name.toLowerCase())||
      !plain(a.dice,16)||('effect' in a&&!plain(a.effect,100))||!Number.isInteger(a.cost)||a.cost<0||a.cost>max||
      typeof a.equipped!=='boolean'||(a.equipped&&meta.canEquip===false))return false;
    try{
      const d=parseDice(a.dice);
      if(!d.count||d.formula!==a.dice)return false;
    }catch{return false;}
    names.add(a.name.toLowerCase());
  }
  return true;
}

export function authoredUses(row){
  const m=row.meta;
  if(!validPowers(m?.powers,m))return [];
  const {actions,refresh}=m.powers,spent=m.chargesUsed??0,available=(row.quantity??1)>0;
  const options=actions.map((a,i)=>({
    op:'power-'+i,label:a.name,formula:a.dice,cost:a.cost,needsEquip:a.equipped,
    effect:a.effect||'',note:join(a.effect,m.consumable&&'Spends one item'),
    disabled:!available||!!(m.canAttune&&!row.attuned)||a.equipped&&!row.equipped||a.cost>(m.chargeMax??0)-spent
  }));
  if(spent)options.push({op:'renew',label:refreshLabel(refresh),formula:'',cost:0,
    note:'Recover all '+spent+' spent',disabled:!available});
  return options;
}
