import {diceFinishes} from './sheet-style.mjs';
import { h, icon } from './shared.mjs';

import { castDice, parseDice, d20, signed } from './dice-model.mjs';

function sheetButton(e, formula, title, display, extra = '') {
  return '<button type="button" class="sheet-throw" data-do="sheetRoll" data-id="'+h(formula)+
    '" data-person="'+h(e.name)+'" data-roll-title="'+h(title)+'" title="'+h(title+' · '+formula)+
    '" aria-label="'+h(title+' · '+formula)+'" '+extra+'>'+display+'</button>';
}
export function abilityRolls(e, scores) {
  if (!e.scores?.some?.(n => n != null)) return '';
  return '<div class="scores sheet-checks">'+scores.map((name,i) => {
    const score = e.scores[i], mod = Math.floor((score-10)/2);
    const value = '<small>'+h(name.slice(0,3).toUpperCase())+'</small><b>'+h(score ?? '—')+'</b>';
    return score == null ? '<div>'+value+'</div>' :
      sheetButton(e,d20(mod),name+' check',value+'<em>'+signed(mod)+'</em>');
  }).join('')+'</div>';
}
export function attackRolls(e) {
  const entries = e.attacks || [];
  const initiative = e.initiativeBonus;
  return '<section class="sheet-actions"><div class="row wrap"><h3>Actions</h3>' +
    (initiative != null ? sheetButton(e,d20(initiative),'Initiative',icon('Dices',15)+' Initiative '+h(signed(initiative))) : '') +
    '<button type="button" data-do="dice" class="subtle">'+icon('Dices',16)+' Dice tray</button></div>' +
    (entries.length ? '<div class="sheet-attacks"><div class="attack-head"><span>Attack</span><span>Hit / DC</span><span>Damage</span></div>'+
      entries.map(a => '<div class="sheet-attack"><div><b>'+h(a.name)+'</b>'+
        (a.range ? '<small>'+h(a.range)+'</small>' : '')+
        (Number.isInteger(a.hit) && a.dc != null ? '<small>Save DC '+h(a.dc)+'</small>' : '')+'</div>'+
        (Number.isInteger(a.hit) ? sheetButton(e,d20(a.hit),a.name+' · To hit',h(signed(a.hit)),
          a.damage ? 'data-follow="'+h(a.damage)+'" data-weapon="'+h(a.name)+'"' : '') :
          '<span class="attack-dc">'+(a.dc != null ? 'DC '+h(a.dc) : '—')+'</span>')+
        (a.damage ? sheetButton(e,a.damage,a.name+' · Damage',h(a.damage)) : '<span>—</span>')+
        (a.notes ? '<small class="attack-note">'+h(a.notes)+'</small>' : '')+'</div>').join('')+'</div>' :
      '<small>Edit the sheet or import a Beyond PDF to add attacks.</small>')+'</section>';
}
export function sheetThrow(button, event) {
  const d = button.dataset;
  return { formula:d.id, title:d.rollTitle, person:d.person, damage:d.follow, weapon:d.weapon,
    mode:event?.shiftKey ? 'advantage' : event?.altKey ? 'disadvantage' :
      ['advantage','disadvantage'].includes(d.rollMode)?d.rollMode:'normal' };
}

const shapes = {
  4:'M16 3 30 27H2ZM16 3V19L2 27M16 19 30 27',
  6:'M3 9 16 2 29 9V23L16 30 3 23ZM3 9 16 16 29 9M16 16V30',
  8:'M16 2 29 13 27 22 16 30 5 22 3 13ZM16 2 5 22H27ZM3 13 5 22M29 13 27 22',
  10:'M16 2 30 15 26 23 16 30 6 23 2 15ZM16 2 9 19 16 30 23 19ZM2 15 9 19M23 19 30 15',
  12:'M16 2 25 5 30 14 28 23 20 30H12L4 23 2 14 7 5ZM16 8 24 14 21 23H11L8 14ZM16 8V2M24 14 30 14M21 23 24 27M11 23 8 27M8 14H2',
  20:'M16 2 29 9V23L16 30 3 23V9ZM3 9 16 7 29 9 24 22 16 30 8 22ZM16 7 8 22H24ZM16 7V2M8 22 3 23M24 22 29 23',
  100:'M10 4 20 13 16 23 10 28 3 22 1 13ZM10 4 6 17 10 28 15 17ZM1 13 6 17M15 17 20 13M15 8 21 3 31 13 28 22 21 28 18 25M21 3 26 17 21 28M26 17 31 13'
};
const dial = '<svg aria-hidden="true" class="tray-dial" viewBox="-110 -110 220 220" fill="none" stroke="currentColor">'+
  '<circle r="102"/><circle r="98"/><circle r="85"/><circle r="54"/><circle r="50"/>'+
  Array.from({length:24},(_,i)=>'<path transform="rotate('+i*15+')" d="M0 -98V-89'+
    (i%3===0?'M-4 -99 0 -107 4 -99 0 -92ZM-10 -52 0 -83 10 -52 0 -38ZM0 -83V-38':'')+'"/>').join('')+
  '<path d="M0 -85 60 60 -85 0 60 -60 0 85 -60 -60 85 0 -60 60Z"/></svg>';
const modes = ['normal','advantage','disadvantage'];
const label = r => [r.person,r.title].filter(Boolean).join(' · ') || 'Free roll';
const format = r => label(r)+' · '+r.formula+(r.mode==='normal'?'':' ('+r.mode+')')+' · '+r.breakdown+' = '+r.total;
let scopeId, records = [];
export function closeDice(clear = false) {
  document.getElementById('dice-tray')?.close();
  if (clear) { records=[]; scopeId=null; }
}

export function openDice({scope, initial={}, share, useTotal}={}) {
  if (document.getElementById('dice-tray')?.open) return;
  if (scopeId !== scope) { records=[]; scopeId=scope; }
  const tray=document.createElement('dialog');
  tray.id='dice-tray';
  tray.setAttribute('aria-label','Dice tray');
  tray.innerHTML = '<div class="tray-header"><div class="row">'+icon('Dices',24)+'<h2>Dice tray</h2></div>'+
    '<small>'+icon('Lock',13)+' Private roll</small><label class="tray-finish" title="Dice finish">'+icon('Sparkles',14)+
    '<select aria-label="Dice finish">'+diceFinishes.map(([name],i)=>'<option value="'+i+'">'+h(name)+'</option>').join('')+'</select></label><button type="button" aria-label="Close dice tray" class="ico subtle" data-do="close">'+icon('X')+'</button></div>'+
    '<div class="tray-grid"><section class="tray-play"><div class="tray-felt">'+dial+
    '<canvas aria-hidden="true"></canvas><div class="tray-stamp"></div></div>'+
    '<div class="tray-score" aria-live="polite" aria-atomic="true"></div>'+
    '<div class="tray-tools" hidden><button type="button" class="tray-damage" hidden></button>'+
    (useTotal?'<button type="button" class="gold" data-use>Use total</button>':'')+
    (share?'<button type="button" data-share>'+icon('UsersRound',15)+' Share with party</button>':'')+
    '<button type="button" data-copy>'+icon('Copy',15)+' Copy result</button></div></section>'+
    '<section class="tray-side"><div class="tray-faces">'+Object.entries(shapes).map(([s,path])=>
    '<button type="button" data-do="die" data-id="'+s+'" title="Roll 1d'+s+'"><svg viewBox="0 0 32 32" width="31" height="31" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.25" aria-hidden="true"><path d="'+path+'"/></svg>d'+s+'</button>').join('')+'</div>'+
    '<form><label for="tray-formula" class="caps">Dice formula</label>'+
    '<div class="tray-expression"><button type="button" data-count="-1" aria-label="Remove one die">−</button>'+
    '<input id="tray-formula" name="formula" autocomplete="off" maxlength="40" aria-label="Dice formula" spellcheck="false">'+
    '<button type="button" data-count="1" aria-label="Add one die">+</button></div>'+
    '<div class="tray-modes">'+modes.map(m=>'<button type="button" data-mode="'+m+'">'+m[0].toUpperCase()+m.slice(1)+'</button>').join('')+'</div>'+
    '<button type="submit" class="gold tray-roll">'+icon('Dices')+' Roll dice</button></form>'+
    '<div class="tray-warning" role="alert"></div><div class="tray-history"><div class="row spread"><small class="caps">Recent rolls</small><button type="button" class="subtle" data-clear>Clear</button></div><div id="past"></div></div></section></div>';
  document.body.append(tray);
  const $ = sel => tray.querySelector(sel);
  const canvas=$('canvas'), score=$('.tray-score'), field=$('[name=formula]'), tools=$('.tray-tools'), error=$('[role=alert]');
  // A healing or charge roll already affected the saved sheet. Animate its
  // actual faces exactly once. Later rerolls are ordinary standalone rolls.
  const {resolvedRoll,...start}=initial;
  let mode=initial.mode||'normal', context=start, result, cleanup, serial=0;
  const physics = import('./dice-physics.mjs');
  const finish=$('.tray-finish select'),sheet=document.querySelector('.hero-stage .hero-sheet[data-dice-finish]');
  let fallback=0;
  try {fallback=Number(localStorage.getItem('lorekeep-dice-finish'));}catch{}
  const skin=sheet?Number(sheet.dataset.diceFinish):fallback;
  finish.value=String(Number.isInteger(skin)&&diceFinishes[skin]?skin:0);
  let faces=[];
  finish.onchange=()=>{
    if(!sheet)try{localStorage.setItem('lorekeep-dice-finish',finish.value);}catch{}
    // Repaint the same faces. Changing appearance cannot reroll, share or
    // repeat a charge/healing action that already changed the sheet.
    if(!finish.disabled&&faces.length)draw(faces,()=>{},true);
  };
  const log = () => {
    $('[data-clear]').hidden = !records.length;
    $('#past').innerHTML = records.length ? records.map((r,i)=>
      '<button type="button" data-again="'+i+'" title="Roll again · '+h(format(r))+'"><span><b>'+h(r.title || 'Free roll')+'</b><small>'+
      h([r.person,r.formula,r.mode==='normal'?'':r.mode].filter(Boolean).join(' · '))+'</small></span><strong>'+r.total+'</strong></button>').join('') :
      '<small>Your rolls will appear here for this session.</small>';
  };
  function controls() {
    let p;
    try { p=parseDice(field.value); } catch {}
    const canChoose=p?.sides===20 && p.count===1;
    if (!canChoose) mode='normal';
    $('.tray-modes').hidden=!canChoose;
    for (const b of tray.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
    for (const b of tray.querySelectorAll('[data-count]')) b.disabled=!p?.count || p.count+Number(b.dataset.count)<1 || p.count+Number(b.dataset.count)>100;
    for (const b of tray.querySelectorAll('[data-do=die]')) b.classList.toggle('chosen',p?.sides===+b.dataset.id);
  }
  function reveal(r) {
    records.unshift(r);
    records.length=Math.min(20,records.length);
    result=r;
    score.innerHTML='<div class="roll"><strong>'+r.total+'</strong><div><b>'+h(label(r))+'</b><span>'+h(r.formula)+
      (r.mode==='normal'?'':' · '+r.mode)+' &nbsp;·&nbsp; '+h(r.breakdown)+'</span></div>'+
      (r.natural===20||r.natural===1?'<em class="natural-'+r.natural+'">Natural '+r.natural+'</em>':'')+'</div>';
    $('.tray-damage').hidden=!r.damage;
    $('.tray-damage').textContent=r.damage?'Damage · '+r.damage:'';
    if ($('[data-share]')) { $('[data-share]').disabled=false; $('[data-share]').textContent='Share with party'; }
    $('[data-copy]').textContent='Copy result';
    tools.hidden=false;
    log();
  }
  function draw(dice, done, preview=false) {
    const turn=++serial;
    faces=dice;
    finish.disabled=!preview;
    cleanup?.();
    cleanup=null;
    let settled=false;
    const onSettle=()=>{ if (turn===serial && tray.open && !settled) { settled=true;finish.disabled=false;done(); } };
    physics.then(({throwDice})=>{
      if (!tray.open || turn!==serial) return;
      cleanup=throwDice(canvas,dice,{reducedMotion:preview||matchMedia('(prefers-reduced-motion: reduce)').matches,onSettle,finish:Number(finish.value)});
    }).catch(onSettle);
  }
  function cast(settled) {
    error.textContent='';
    let r;
    try {
      if(settled){
        const {values}=settled;
        let i=0;
        r={...context,...castDice(field.value,mode,n=>{
          const v=values?.[i++];
          if(!Number.isInteger(v)||v<1||v>n)throw Error('Invalid saved die result.');
          return v;
        })};
      }else r={...context,...castDice(field.value,mode)};
    }
    catch (e) { error.textContent=e.message; return; }
    field.value=r.formula;
    controls();
    result=null;
    tools.hidden=true;
    $('.tray-stamp').classList.remove('fixed');
    const limited=r.values.length>20;
    $('.tray-stamp').textContent=limited?'First 20 of '+r.values.length+' dice':'';
    score.innerHTML='<b>'+h(label(r))+'</b><span>'+h(r.formula)+' · Rolling…</span>';
    if (!r.count) {
      ++serial; cleanup?.(); cleanup=null;faces=[];finish.disabled=false;
      canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);
      $('.tray-stamp').classList.add('fixed');
      $('.tray-stamp').innerHTML='<b>'+r.total+'</b>Fixed amount';
      reveal(r);
      return;
    }
    draw(r.values.slice(0,20).map(value=>({sides:r.sides,value})),()=>reveal(r));
  }
  function choose(entry) {
    context=entry;
    field.value=entry.formula;
    mode=entry.mode || 'normal';
    controls();
    cast();
  }
  tray.onclose=()=>{ ++serial; cleanup?.(); tray.remove(); };
  tray.onkeydown=e=>e.stopPropagation();
  $('form').onsubmit=e=>{e.preventDefault();cast();};
  field.oninput=()=>{context={};error.textContent='';controls();};
  tray.onclick=async e=>{
    e.stopPropagation();
    const button=e.target.closest('button');
    if (!button) { if(e.target===tray) tray.close(); return; }
    const d=button.dataset;
    if(d.do==='close') return tray.close();
    if(d.do==='die') return choose({formula:'1d'+d.id});
    if(d.mode) { mode=d.mode; controls(); return; }
    if(d.count) {
      const p=parseDice(field.value);
      field.value=(p.count+Number(d.count))+'d'+p.sides+(p.mod?signed(p.mod):'');
      field.oninput();
      return;
    }
    if('clear' in d) { records=[]; log(); return; }
    if('again' in d) return choose(records[+d.again]);
    const r=result;
    if(!r) return;
    if(button.classList.contains('tray-damage')) return choose({formula:r.damage,title:r.weapon+' · Damage',person:r.person});
    if('use' in d && useTotal) { useTotal(r.total); tray.close(); return; }
    if('copy' in d) {
      try { await navigator.clipboard.writeText(format(r)); if(result===r) button.textContent='Copied'; }
      catch { error.textContent=format(r); }
    }
    if('share' in d && share) {
      button.disabled=true;
      try { await share(format(r)); if(result===r) button.textContent='Shared with party'; }
      catch (err) { if(result===r) {button.disabled=false;error.textContent=err.message;} }
    }
  };
  tray.showModal();
  field.value=initial.formula||'1d20';
  controls(); log();
  if (initial.formula) cast(resolvedRoll);
  else {
    score.innerHTML='<b>Choose a die to roll</b><span>Or enter a formula like 2d6+4.</span>';
    draw([4,6,8,10,12,20].map(sides=>({sides,value:sides})),()=>{},true);
  }
}
