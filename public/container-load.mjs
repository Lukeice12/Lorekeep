// Storage limits from the 2014 and 2024 Basic Rules, Equipment and Magic
// Items. A pound limit applies to the contents, never to the empty vessel.
// Volume-only containers deliberately have no inferred weight limit.
import {coinCount,units} from './coin-model.mjs';

const holding={capacity:500,fixed:5,limit:'64 ft³',rift:true};
const common={
  backpack:{capacity:30,limit:'1 ft³'},sack:{capacity:30,limit:'1 ft³'},
  pouch:{capacity:6,limit:'⅕ ft³'},basket:{capacity:40,limit:'2 ft³'},
  chest:{limit:'12 ft³'},barrel:{limit:'40 gallons or 4 ft³ dry'},bucket:{limit:'½ ft³'},
  quiver:{count:'arrows',limit:'20 arrows'},
  'case-crossbow-bolt':{count:'bolts',limit:'20 bolts'},
  'case-map-or-scroll':{count:'paper',limit:'10 sheets of paper or 5 of parchment'},
  'alms-box':{},saddlebags:{},box:{},crate:{},
  'bag-of-holding':holding,
  'handy-haversack':{capacity:900,fixed:5,center:500,limit:'Center 500 lb. (64 ft³) · Two sides 200 lb. (25 ft³) each',rift:true},
  'portable-hole':{fixed:0,limit:'6 ft. across and 10 ft. deep',rift:true},
  'efficient-quiver':{fixed:2,count:'efficient',limit:'60 arrows or bolts · 18 javelins · 6 long weapons'},
  'bag-of-devouring':{limit:'1 ft³ of objects',danger:'Check with the DM before storing anything. This bag can consume its contents.'},
};
const earlier={
  'bag-of-holding':{...holding,fixed:15},
  'handy-haversack':{capacity:120,fixed:5,center:80,limit:'Center 80 lb. (8 ft³) · Two sides 20 lb. (2 ft³) each',rift:true},
  chest:{...common.chest,capacity:300},bucket:{limit:'3 gallons or ½ ft³ dry'},
};
const aliases={'hewards-handy-haversack':'handy-haversack','quiver-of-ehlonna':'efficient-quiver',
  'crossbow-bolt-case':'case-crossbow-bolt','map-or-scroll-case':'case-map-or-scroll'};
const slug=name=>(name||'').trim().toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function containerRule(id,name,legacy=false){
  // A stable catalog or base wins over an edited display name.
  let key=id?id.slice(3):slug(name);
  if(!id&&key.endsWith('-2014')){legacy=true;key=key.slice(0,-5);}
  if(!id&&key.endsWith('-2024')){legacy=false;key=key.slice(0,-5);}
  if(Object.hasOwn(aliases,key))key=aliases[key];
  if((id?id.startsWith('14-'):legacy)&&Object.hasOwn(earlier,key))return earlier[key];
  if(Object.hasOwn(common,key))return common[key];
}
export function containerMeta(rule){
  return rule?{isContainer:true,...rule.capacity?{capacity:rule.capacity}:{}}:{};
}

// Old catalog records used zero for magic items with no weight column.
// A positive imported or manually chosen weight still takes precedence.
export function storageWeight(weight,rule,meta){
  return rule?.fixed!=null&&(weight==null||weight===0&&(!meta?.customized||meta.catalog&&!meta.capacity))?rule.fixed:weight;
}

function countLimit(kind,children,quantity){
  let arrows=0,bolts=0,javelins=0,long=0,sheets=0,other=0;
  for(const item of children){
    const type=item.id?.slice(3)||slug(item.base);
    if(/^arrows?(?:-|$)/.test(type))arrows+=item.count;
    else if(/^(?:crossbow-)?bolts?(?:-|$)/.test(type))bolts+=item.count;
    else if(/^javelins?(?:-|$)/.test(type))javelins+=item.count;
    else if(/^(?:longbow|shortbow|bow|quarterstaff|spear|staff)(?:s?|-.+)$/.test(type))long+=item.count;
    else if(/^paper(?:-|$)/.test(type))sheets+=item.count;
    else if(/^parchment(?:-|$)/.test(type))sheets+=item.count*2;
    else other+=item.count;
  }
  if(kind==='arrows')return {over:arrows>20*quantity,usage:arrows+' / '+20*quantity+' arrows'};
  if(kind==='bolts')return {over:bolts>20*quantity,usage:bolts+' / '+20*quantity+' bolts'};
  if(kind==='paper')return {over:sheets>10*quantity};
  return {over:arrows+bolts>60*quantity||javelins>18*quantity||long>6*quantity,
    usage:(arrows+bolts)+' / '+60*quantity+' small · '+javelins+' / '+18*quantity+' medium · '+long+' / '+6*quantity+' long',
    other:!!(other||sheets)};
}
const rounded=n=>Math.round(n*1e6)/1e6;
export const carryFactor=(size,powerful)=>powerful?2:({Tiny:0.5,Large:2,Huge:4,Gargantuan:8})[size]||1;

// One forest for display and load. A builder item points into the prior
// inventory by index. Only the prior stable refs carry storage relationships.
export function inventoryLoad(items,{prior,coins,wallet,ignoreCoins,legacy,weightOf}){
  const byRef=new Map(),roots=[];
  const entries=items.map((item,index)=>{
    const meta=item.meta||prior?.[item.from]?.meta;
    const id=item.catalog||meta?.catalog,base=meta?.base||item.name;
    const rule=containerRule(id,base,meta?.legacy??legacy);
    const unit=storageWeight(weightOf(item),rule,meta);
    const count=item.quantity??1,weight=(unit??0)*count;
    const ref=meta?.isContainer&&meta.ref;
    const capacity=meta?.capacity??rule?.capacity;
    const row={index,ref,id,base,count,unit,weight,rule,capacity:capacity?capacity*count:undefined,
      parentRef:meta?.container,children:[],contents:0,coinWeight:0,unknown:unit==null&&count>0?1:0,insideUnknown:0};
    if(ref&&count>0&&!byRef.has(ref))byRef.set(ref,row);
    return row;
  });
  const left=ignoreCoins?{}:{...coins};
  for(const row of entries){
    row.parent=byRef.get(row.parentRef);
    if(ignoreCoins||!wallet?.containers||byRef.get(row.ref)!==row)continue;
    const stored=wallet.bags?.[row.ref];
    if(!stored)continue;
    // Draft edits can reduce a denomination or remove a bag before the
    // saved allocations are reconciled. Use the same inventory-order limit.
    let amount=0;
    for(const k of units)if(stored[k]&&left[k]){
      const n=Math.min(left[k],stored[k]);
      left[k]-=n;amount+=n;
    }
    row.contents=row.coinWeight=amount/50;
  }
  // Imported circular links cannot be resolved by trusting any one parent.
  // Show every member at the root and account for each row and coin once.
  const state=new Uint8Array(entries.length);
  for(const start of entries){
    if(state[start.index])continue;
    const path=[];
    let next=start;
    while(next&&!state[next.index]){
      state[next.index]=1;path.push(next);next=next.parent;
    }
    if(next&&state[next.index]===1)for(let i=path.indexOf(next);i<path.length;i++){
      path[i].parent=undefined;path[i].cycle=true;
    }
    for(const row of path)state[row.index]=2;
  }
  for(const row of entries){
    (row.parent?.children||roots).push(row);
    row.parent=undefined;
  }
  function sum(row,outer){
    const {rule,count}=row,fixed=rule?.fixed!=null&&row.ref&&count>0;
    if(fixed&&outer&&(rule.rift||outer.rift))row.nested=true;
    for(const child of row.children){
      sum(child,fixed?rule:outer);
      row.contents+=child.carried;
      row.coinWeight+=child.carriedCoins;
      row.insideUnknown+=child.unknown;
    }
    row.contents=rounded(row.contents);
    row.carried=row.weight+(fixed?0:row.contents);
    row.carriedCoins=fixed?0:row.coinWeight;
    if(!fixed)row.unknown+=row.insideUnknown;
    if(!row.ref)return;
    const counter=rule?.count&&countLimit(rule.count,row.children,count);
    row.usage=counter?.usage;
    row.unclassified=counter?.other;
    row.oversize=!!rule?.center&&row.children.some(c=>(c.count===1?c.carried:c.unit)>rule.center);
    row.over=!!(row.oversize||counter?.over||row.capacity!=null&&row.contents>row.capacity);
  }
  let weight=coinCount(left)/50,coinWeight=weight,unknown=0;
  for(const root of roots){
    sum(root);
    weight+=root.carried;coinWeight+=root.carriedCoins;unknown+=root.unknown;
  }
  return {weight:rounded(weight),coinWeight:rounded(coinWeight),unknown,roots,entries};
}
