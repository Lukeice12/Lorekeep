import {mutagens,mutagenLoadout,mutagenEffects,mutagenHealing} from './creator/mutagens.mjs';

const formula=name=>typeof name==='string'&&Object.hasOwn(mutagens,name);
const unique=(list,valid)=>Array.isArray(list)&&list.length<=3&&list.every(valid)&&new Set(list).size===list.length;
export function validMutations(data){
  return !!data&&Object.getPrototypeOf(data)===Object.prototype&&Object.keys(data).length===4&&
    Object.keys(data).every(k=>['prepared','spent','active','suppressed'].includes(k))&&
    Array.isArray(data.prepared)&&data.prepared.length>0&&data.prepared.length<=3&&
    data.prepared.every(n=>n===''||formula(n))&&
    unique(data.spent,i=>Number.isSafeInteger(i)&&i>=0&&i<data.prepared.length)&&
    unique(data.active,formula)&&data.active.length<=data.spent.length&&
    (data.suppressed===''||data.active.includes(data.suppressed));
}
const available=f=>!!(f?.max&&(f.uses||0)<f.max);
export function mutationPlan(sheet){
  const {level,known,prepared:defaults}=mutagenLoadout(sheet.build);
  if(!level||!known.length)return;
  const d=sheet.details;
  const power=name=>d?.features?.find(f=>f.name===name&&f.meta?.managed&&!f.meta.customized);
  const doses=power('Mutagencraft'),metabolism=power('Strange Metabolism'),exchange=power('Exalted Mutation');
  if(!doses?.max)return;
  const last=d.mutagens;
  const prepared=defaults.map((n,i)=>last?.prepared?.[i]===''?'':known.includes(last?.prepared?.[i])?last.prepared[i]:n);
  // A manually checked pip still spends a dose. An explicit correction can
  // refund one, but can never manufacture an extra simultaneous effect.
  const spent=(last?.spent||[]).filter(i=>i<prepared.length).slice(0,doses.uses||0);
  for(let i=0;i<prepared.length&&spent.length<doses.uses;i++)if(!spent.includes(i))spent.push(i);
  const active=(last?.active||[]).filter(n=>known.includes(n)).slice(0,spent.length);
  const suppressed=level>=7&&active.includes(last?.suppressed)?last.suppressed:'';
  const state={prepared,spent,active,suppressed};
  const effects=mutagenEffects(level,active,suppressed,sheet.proficiency);
  return {level,known,state,effects,doses,metabolism,exchange,canSuppress:level>=7&&available(metabolism)&&!suppressed,
    canExchange:level>=18&&available(exchange)};
}
export function normalizeMutations(sheet){
  if(!sheet.details?.mutagens)return;
  const plan=mutationPlan(sheet);
  if(plan)sheet.details.mutagens=plan.state;
  else delete sheet.details.mutagens;
}
export function mutationAction(sheet,{op,row,value},pool){
  const plan=mutationPlan(sheet);
  if(!plan)throw Error('Choose a Blood Hunter of the Order of the Mutant first.');
  const {state,effects,doses,known}=plan;
  const {active,spent,prepared}=state;
  const invalid=()=>{throw Error('That mutagen is unavailable. Check your doses and active formulas.');};
  const affected=active[row];
  const consume=f=>{if(!available(f))invalid();f.uses=(f.uses||0)+1;};
  let message;
  switch(op){
    case 'prepare':
      if(spent.length||row!==-1||!Array.isArray(value)||value.length!==prepared.length||
        !value.every(n=>n===''||known.includes(n)))invalid();
      state.prepared=value.slice();message='Doses prepared until your next rest';break;
    case 'consume':{
      const name=prepared[row];
      if(!name||spent.includes(row)||active.includes(name))invalid();
      consume(doses);spent.push(row);active.push(name);
      message=name+' active';break;
    }
    case 'flush':
      if(!active.length)invalid();
      state.active=[];state.suppressed='';message='All mutagens flushed';break;
    case 'expire':
      if(!affected||mutagens[affected].duration!=='1 hour')invalid();
      if(state.suppressed===affected)state.suppressed='';
      active.splice(row,1);message=affected+' expired';break;
    case 'suppress':
      if(!affected||!plan.canSuppress)invalid();
      consume(plan.metabolism);state.suppressed=affected;message=affected+' · Side effect suspended for 1 minute';break;
    case 'resume':
      if(!state.suppressed)invalid();
      state.suppressed='';message='Side effect restored';break;
    case 'swap':
      if(!affected||!plan.canExchange||!known.includes(value)||active.includes(value))invalid();
      consume(plan.exchange);
      if(state.suppressed===affected)state.suppressed='';
      active[row]=value;message=affected+' replaced with '+value;break;
    case 'heal':{
      const max=pool?.maxHp??sheet.maxHp;
      const amount=mutagenHealing(effects,pool?.hp??max,max);
      if(!amount)invalid();
      return {message:'Reconstruction · Restored '+amount+' HP',amount};
    }
    default:invalid();
  }
  sheet.details.mutagens=state;
  return {message};
}
