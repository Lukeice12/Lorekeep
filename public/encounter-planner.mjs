import { $, h, id, input, icon, roll } from './shared.mjs';
import { index, newCopy, crText } from './bestiary-library.mjs';
import { estimateEncounter, suggestEncounters, partyBudget } from './encounter-budget.mjs';
import { upsertFighter } from './combat.mjs';
import { portrait } from './interiors/people.mjs';

export function encounterPlanner({dialog,commit,campaign}) {
  const roster=new Map();
  const party=campaign().entries.filter(e=>e.type==='character');
  const initial=partyBudget(campaign());
  const current=()=>Array.from(roster,([key,count])=>({key,count}));
  const readBudget=()=>Number($('[name=budget]',form).value);
  dialog('Build an encounter',
    '<small>'+party.length+' party members'+(party.length?' · '+party.slice(0,10).map(p=>h(p.name)+' '+h(p.classLevel||'')).join(', '):'')+'</small>'+
    (party.length?'<details class="budget-party"><summary>Party readiness · '+initial.target+' XP suggested</summary>'+
      '<div class="stack">'+input('reserves','Remaining spells and abilities (%)',100,'type="number" min="0" max="100" required')+
      '<div data-budget-party></div><button type="button" data-adjust-budget>Use suggestion</button>'+
      '<small>A rough estimate from level, current and temporary HP, exhaustion and remaining abilities. Members at zero HP add no XP. Unknown levels default to 2.</small></div></details>':'')+
    '<div class="split">'+input('budget','Target XP',initial.target,'type="number" required min="1" max="1000000"')+
    input('creature','Search by name or family','','placeholder="Wolf, dragon, undead…"')+'</div>'+
    '<div class="encounter-roster stack" aria-live="polite"></div><div class="stack encounter-choices"></div>'+
    input('enemyInit','Group initiative from Discord · optional','','type="number" step="any" placeholder="Roll individually if blank"')+
    '<small>Raw XP is a guide. Terrain and party resources matter. Adds up to 20 private creatures to current initiative.</small>',v=>{
      const pick=estimateEncounter(current(),Number(v.budget));
      return commit(c=>{
        for(const row of pick.creatures) for(let i=0;i<row.count;i++) {
          const p=index.get(row.key), e=newCopy(p,c.entries);
          c.entries.push(e);
          upsertFighter(c.combat,{id:id(),entryId:e.id,name:e.name,ac:e.ac,hp:e.maxHp,maxHp:e.maxHp,
            conditions:[],initiative:v.enemyInit===''?roll('1d20').total+Math.floor((p.scores[1]-10)/2):Number(v.enemyInit)});
        }
      },'Added '+pick.count+' to initiative');
    },'Add to combat');
  const form=$('#form');
  function updateParty(apply=false) {
    if (!party.length) return;
    const input=form.elements.reserves;
    if (!input.checkValidity()) return;
    const {members,target}=partyBudget(campaign(),+input.value);
    $('.budget-party summary',form).textContent='Party readiness · '+target+' XP suggested';
    $('[data-budget-party]',form).innerHTML=members.map(p=>'<div class="row spread"><small>'+h(p.name)+' · Level '+p.level+(p.assumed?' (estimated)':'')+'</small><b>'+p.xp+' XP</b></div>').join('');
    if (apply) form.elements.budget.value=target;
  }
  const control=(name,delta,label,k)=>'<button type="button" class="ico" data-delta="'+delta+'" aria-label="'+h(label)+'" title="'+h(label)+'" data-pick="'+h(k)+'">'+icon(name,16)+'</button>';
  function rows(){
    const area=$('.encounter-roster',form), choices=$('.encounter-choices',form);
    choices.replaceChildren();
    $('[type=submit]',form).disabled=true;
    try {
      const budget=readBudget();
      const list=roster.size?estimateEncounter(current(),budget):{totalXp:0,count:0,remaining:budget,creatures:[]};
      const found=suggestEncounters({budget:Math.max(1,budget),query:$('[name=creature]',form).value,maxCreatures:Math.max(1,Math.min(8,20-list.count)),limit:10});
      area.innerHTML='<div class="row spread wrap"><strong>'+list.totalXp+' / '+budget+' XP</strong><small>'+list.count+' creatures · '+(list.remaining<0?-list.remaining+' over target':list.remaining+' XP left')+'</small></div>'+
        list.creatures.map(x=>'<div class="row">'+control('Minus',-1,'Remove '+x.name,x.key)+'<b>'+x.count+' × '+h(x.name)+'</b><small>'+x.totalXp+' XP</small></div>').join('');
      $('[type=submit]',form).disabled=!list.count;
      if(list.count===20) return;
      choices.innerHTML='<small class="caps">Bestiary matches</small>'+(found.map(x=>{
        const count=Math.max(1,Math.min(x.count,Math.floor(list.remaining/x.xp)));
        return '<div class="row">'+portrait(index.get(x.key))+'<div style="flex:1"><b>'+h(x.name)+'</b><br><small>CR '+h(crText(x.cr))+' · '+x.xp+' XP</small></div>'+
          (count>1?'<button type="button" data-pick="'+h(x.key)+'" data-delta="'+count+'">+ '+count+'</button>':'')+
          control('Plus',1,'Add '+x.name,x.key)+'</div>';
      }).join('') || '<small>No creatures under this target. Try a broader search or higher XP.</small>');
    } catch (e) { area.textContent=e.message; }
  }
  form.oninput=event=>{ if(event.target.name==='reserves') updateParty(); else if(event.target.name!=='enemyInit') rows(); };
  form.onclick=event=>{
    if(event.target.closest('[data-adjust-budget]')) {updateParty(true);rows();return;}
    const button=event.target.closest('[data-pick]');
    if(!button) return;
    const {pick,delta}=button.dataset;
    const count=(roster.get(pick)||0)+Number(delta);
    if(count) roster.set(pick,count);else roster.delete(pick);
    rows();
  };
  updateParty();rows();
}
