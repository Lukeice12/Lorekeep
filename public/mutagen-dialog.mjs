import {h,opt} from './shared.mjs';
import {panel} from './hero-editor.mjs';
import {mutagens,mutagenHealing} from './creator/mutagens.mjs';
import {mutationPlan} from './mutagen-state.mjs';

export function mutagenDialog(model,send){
  const sheet=model.sheet,plan=mutationPlan(sheet);
  if(!plan)throw Error('Choose your formulas under Manage → Class first.');
  const {known,state,effects,metabolism,exchange,canSuppress,canExchange}=plan;
  const {active,spent,prepared,suppressed}=state;
  const available=known.filter(n=>!active.includes(n));
  const pool=model.actor||sheet.resources||sheet.vitals||{},max=pool.maxHp??sheet.maxHp;
  const heal=mutagenHealing(effects,pool.hp??max,max);
  const uses=f=>f?.max?(f.max-(f.uses||0))+' / '+f.max:'';
  function button(op,label,index=-1,disabled=false,main=false){
    return `<button type="button" class="${main?'hc-main':''}" data-mutate="${op}" data-row="${index}" ${disabled?'disabled':''}>${h(label)}</button>`;
  }
  function formula(name,ignored=false){
    const rule=mutagens[name];
    return `<p>${h(rule.benefit)}</p><p class="mt-side"><b>${ignored?'Suspended · 1 minute':'Side effect'}</b> ${h(rule.sideEffect)}</p>`;
  }
  function current(name,i){
    const ignored=suppressed===name;
    return `<fieldset class="mt-current">
      <legend>${h(name)} · ${h(mutagens[name].duration)}</legend>
      ${formula(name,ignored)}
      ${name==='Reconstruction'?button('heal',heal?'Start of turn · Heal '+heal+' HP':'Heal at turn start · Requires 1 HP to below half',i,!heal,true):''}
      ${ignored?button('resume','End suppression',i):metabolism?button('suppress','Suppress side effect · '+uses(metabolism),i,!canSuppress):''}
      ${mutagens[name].duration==='1 hour'?button('expire','Mark hour elapsed',i):''}
      ${exchange&&available.length?`<div class="mt-row"><label>Replace with
        <select data-exchange>${available.map(n=>opt(n,n,available[0])).join('')}</select>
        </label>${button('swap','Swap · '+uses(exchange),i,!canExchange)}</div>`:''}
    </fieldset>`;
  }
  function dose(name,i){
    const used=spent.includes(i);
    return `<div class="mt-dose"><div class="mt-row"><label>Dose ${i+1}
      <select data-dose="${i}" ${spent.length?'disabled':''}>${['',...known].map(n=>opt(n,n||'Empty',name)).join('')}</select>
      </label>${button('consume',used?'Spent':active.includes(name)?'Active':'Drink',i,used||!name||active.includes(name),true)}</div>
      <div class="mt-rule">${name?formula(name):''}</div></div>`;
  }
  const win=panel('Mutagencraft',`<p>Drink a dose as a bonus action. Your next rest ends active formulas and replaces unused doses.</p>
    ${active.length?active.map(current).join('')+button('flush','Flush all mutagens · 1 action'):''}
    <fieldset class="mt-prepared"><legend>Prepared doses · ${prepared.length-spent.length} left</legend>
      ${prepared.map(dose).join('')}
      ${spent.length?'':button('prepare','Prepare doses',-1,true,true)}
    </fieldset>
    <p>${spent.length?'You can prepare another batch after your next rest.':'Choose your batch after a rest. Save a permanent plan under Manage → Class.'}
      Durations use game time. Mark a minute or hour elapsed when it passes at the table.</p>`,'');
  const choices=()=>[...win.form.querySelectorAll('[data-dose]')].map(n=>n.value);
  win.form.onchange=e=>{
    if(!e.target.matches('[data-dose]'))return;
    const value=e.target.value;
    e.target.closest('.mt-dose').querySelector('.mt-rule').innerHTML=value?formula(value):'';
    const changed=choices().some((n,i)=>n!==prepared[i]);
    win.form.querySelector('[data-mutate=prepare]').disabled=!changed;
    for(const btn of win.form.querySelectorAll('[data-mutate=consume]'))btn.disabled=changed||!prepared[btn.dataset.row];
  };
  win.form.onclick=e=>{
    const button=e.target.closest('[data-mutate]');
    if(!button||button.disabled)return;
    const op=button.dataset.mutate,action={action:'mutagen',op,row:Number(button.dataset.row)};
    if(op==='prepare')action.value=choices();
    if(op==='swap')action.value=button.closest('fieldset').querySelector('[data-exchange]').value;
    win.submit(()=>send(action,model,true));
  };
}
