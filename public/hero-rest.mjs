import {beastPool} from './form-health.mjs';
import {h,icon} from './shared.mjs';
import {panel} from './hero-editor.mjs';
import {castDice, signed} from './dice-model.mjs';
import {conMod,minimumHealing,hitPools,restSummary,useDice,recoveryOptions,recoveryPlan,resourceful,tireless} from './rest-rules.mjs';

const options=(items,value)=>items.map(([v,label])=>`<option value="${v}"${v===value?' selected':''}>${h(label)}</option>`).join('');
const toggle=(key,name,on)=>`<button type="button" class="hr-toggle" data-toggle="${key}" role="checkbox" aria-checked="${on}"><i>${icon('Check',14)}</i>${name}</button>`;
const list=items=>`<ul class="hr-list">${items.map(i=>`<li>${h(i)}</li>`).join('')}</ul>`;

export function changeMax(model,send) {
  const {sheet,actor}=model;
  const base=actor ? sheet.maxHp : sheet.details?.restMax??sheet.maxHp;
  const p=panel('Maximum hit points',`<p>Normal maximum · ${h(base)} HP</p>
    <label>Temporary maximum<input name="hp" type="number" min="1" max="99999" value="${actor?.maxHp??sheet.maxHp}" required></label>
    <p>A lower maximum also reduces current HP if needed. You can clear the change when resting. For a permanent adjustment, use Manage HP in Class.</p>`,'Apply');
  p.form.onsubmit=e=>{e.preventDefault();p.submit(()=>send({action:'changeMax',value:Number(p.form.elements.hp.value)},model));};
}

function benefitMenu(sheet) {
  const counts=max=>Array.from({length:max+1},(_,i)=>`<option value="${i}">${i?'+'+i:'None'}</option>`).join('');
  return recoveryOptions(sheet).map(r=>`<fieldset><legend>${r.label}</legend>
    <p>${r.pool!=null?'Restore up to '+r.limit+' Sorcery Points.':'Choose spent slots totaling up to '+r.limit+' spell levels.'}
    Leave at None to save this feature for another short rest.</p>
    ${r.pool!=null?`<label>Sorcery Points<select data-benefit="sorcery">${counts(r.limit)}</select></label>`:
      r.eligible.map(s=>`<label>Level ${s.level} · ${s.used} spent<select data-benefit="${r.id}" data-rank="${s.level}">${counts(Math.min(s.used,Math.floor(r.limit/s.level)))}</select></label>`).join('')}</fieldset>`).join('');
}
export function reviewRest(model,long,apply) {
  const {sheet,actor}=model;
  const beast=!long&&beastPool(sheet);
  const pool=actor||sheet.resources||sheet.vitals||{}, max=beast?.maxHp??actor?.maxHp??sheet.maxHp, hp=beast?.hp??pool.hp??max;
  if (!max) throw Error('Set maximum HP before resting.');
  const base=beast?max:(actor?sheet.maxHp:sheet.details?.restMax)??max;
  const groups=hitPools(sheet), con=conMod(sheet);
  const state={autoHeal:true,resetMax:long&&base!==max};
  const rolls=[];
  const recovery=sheet.details?.hitRecovery||'all';
  const rest=long?'Long rest':'Short rest';
  const p=panel(rest,`<div class="hr-title"><b>${h(sheet.name)}</b><span>${long?'8 hours':'1 hour'}</span></div>
    <div class="hr-total" aria-live="polite"></div>
    ${beast?`<p>Healing will go to ${h(beast.card.name)}. Leave Wild Shape before resting to heal your Druid instead.</p>`:''}
    ${long?`<label>Hit Dice recovery<select name="recovery">${options([['all','All Hit Dice · 2024'],['half','Up to half · 2014']],recovery)}</select></label>`:
    `<div class="hr-pools">${groups.map((g,i)=>`<fieldset><legend>${h(g.name||'Hit Dice')} · 1d${g.sides}${con?signed(con):''}</legend>
      <div class="hr-dice" data-count="${i}"></div>
      <div class="hr-line"><button type="button" data-roll="${i}">${icon('Dices',16)}Roll d${g.sides}</button>
      <select aria-label="Enter d${g.sides} from Discord" data-face="${i}"><option value="">Enter die face…</option>
      ${Array.from({length:g.sides},(_,j)=>`<option>${j+1}</option>`).join('')}</select></div></fieldset>`).join('')||
      '<p>No Hit Dice found. Enter Hit Dice in Edit sheet or set a class in Manage.</p>'}
      ${minimumHealing(sheet)>1?`<p>Durable · each Hit Die restores at least ${minimumHealing(sheet)} HP.</p>`:''}
      <div class="hr-results"></div></div>
      ${groups.length?toggle('autoHeal','Apply healing from Hit Dice',true):''}
      <label>Other HP recovered<input name="heal" type="number" value="0" min="0" max="9999999" required></label>${benefitMenu(sheet)}`}
    ${max!==base?toggle('resetMax','Reset maximum HP to '+base,state.resetMax):''}
    <fieldset><legend>Rest benefits</legend><div class="hr-recover"></div></fieldset>
    <div class="hc-line"><button type="button" data-reset>Reset preview</button><small>No changes until you confirm.</small></div>`,'Finish '+rest.toLowerCase());
  p.dialog.classList.add('rest-review');
  const find=s=>p.form.querySelector(s);
  const benefits=()=>{
    const result={};
    for (const select of p.form.querySelectorAll('[data-benefit]')) {
      const {benefit,rank}=select.dataset;
      if (+select.value&&rank) (result[benefit]??={})[rank]=+select.value;
      else if (+select.value) result[benefit]=+select.value;
    }
    return result;
  };
  function paint() {
    const {parts,groups:remaining,healing}=useDice(sheet,rolls);
    const rec=restSummary(sheet,long,p.form.elements.recovery?.value);
    const ceiling=state.resetMax?base:max;
    const total=long?ceiling:Math.min(ceiling,hp+(state.autoHeal?healing:0)+Math.max(0,+p.form.elements.heal.value||0));
    const earned=rec.slots.map(s=>s.used+' '+(s.pact?'Pact Magic':'spell')+' slot'+(s.used===1?'':'s')+' · level '+s.level);
    const optional=[];
    let problem;
    if (!long) try {
      const plan=recoveryPlan(sheet,benefits());
      for (const rule of plan.spent) optional.push('Use '+rule.label);
      for (const [level,n] of Object.entries(plan.slots)) optional.push('Level '+level+' slots +'+n);
      for (const row of plan.effects) optional.push(row.label);
    } catch (e) {problem=e.message;}
    find('[type=submit]').disabled=!!problem||hp===0||pool.failure===3;
    const info=[...optional,long&&'Restore HP and clear temporary HP and death saves',
      long&&resourceful(sheet)&&!sheet.details?.inspiration&&'Gain Heroic Inspiration',
      (long||tireless(sheet))&&pool.exhaustion&&'Exhaustion −1',rec.regained&&'Regain '+rec.regained+' Hit '+(rec.regained===1?'Die':'Dice'),
      ...earned,...rec.features.map(f=>f.name+(f.amount>0?' +':' ')+f.amount),pool.focus&&'End concentration'].filter(Boolean);
    find('.hr-recover').innerHTML=problem?`<p role="alert">${h(problem)}</p>`:info.length?list(info):'<p>No spent resources to restore.</p>';
    find('.hr-total').innerHTML=`<span>Hit points</span><strong>${hp} → ${total} / ${ceiling}</strong>`;
    if (long) return;
    for (const [i,g] of remaining.entries()) {
      find('[data-count="'+i+'"]').innerHTML=`<span>${g.left} / ${g.max} available</span>`+
        Array.from({length:g.max},(_,j)=>`<i class="${j<g.left?'':j<groups[i].left?'hr-preview':'hr-used'}"></i>`).join('');
      find('[data-roll="'+i+'"]').disabled=find('[data-face="'+i+'"]').disabled=!g.left;
    }
    find('.hr-results').innerHTML=parts.map((r,i)=>`<div class="hr-line"><span>d${r.sides} · ${r.face} ${signed(con)} CON</span>
      <b>+${r.amount} HP</b><button type="button" data-undo="${i}" aria-label="Undo die ${i+1}">${icon('X',14)}</button></div>`).join('');
  }
  p.form.onclick=e=>{
    const b=e.target.closest('button');
    if (!b || p.form.ariaBusy==='true') return;
    const {roll,undo,toggle,reset}=b.dataset;
    if (roll!=null) rolls.push({index:+roll,face:castDice('1d'+groups[+roll].sides).total});
    else if (undo!=null) rolls.splice(+undo,1);
    else if (toggle) state[toggle]=!state[toggle];
    else if (reset!=null) {
      rolls.length=0;state.autoHeal=true;state.resetMax=long&&base!==max;
      p.form.reset();
    } else return;
    for (const t of p.form.querySelectorAll('[data-toggle]')) t.setAttribute('aria-checked',String(state[t.dataset.toggle]));
    paint();
  };
  p.form.oninput=paint;
  p.form.onchange=e=>{
    if (e.target.dataset.face!=null && e.target.value) {
      rolls.push({index:+e.target.dataset.face,face:+e.target.value});
      e.target.value='';
    }
    paint();
  };
  p.form.onsubmit=e=>{
    e.preventDefault();
    p.submit(()=>apply(long?{action:'longRest',recovery:p.form.elements.recovery.value,resetMax:state.resetMax}:
      {action:'shortRest',amount:+p.form.elements.heal.value,rolls,benefits:benefits(),...state}));
  };
  if (hp===0 || pool.failure===3) {
    p.report('Regain at least 1 HP before starting a rest.');
    find('[type=submit]').disabled=true;
  }
  paint();
}
