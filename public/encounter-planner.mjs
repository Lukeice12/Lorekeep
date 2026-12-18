import { $, h, id, input, icon, roll } from './shared.mjs';
import { newCopy, crText, editionOf, initiativeFor } from './bestiary-library.mjs';
import { campaignCreatures, customSource } from './bestiary-homebrew.mjs';
import { estimateEncounter, suggestEncounters, partyBudget, encounterProfile, guardTemplates } from './encounter-budget.mjs';
import { upsertFighter } from './combat.mjs';
import { portrait } from './interiors/people.mjs';
import { noteBattle } from './battle.mjs';
import { privateBrief, previewNotes } from './encounter-brief.mjs';
import { bindBrowser, browserFields, encounterTabs } from './encounter-browser.mjs';

export function encounterPlanner({dialog,commit,campaign}) {
  const roster=new Map();
  const authored=campaignCreatures(campaign());
  const resolve=key=>encounterProfile(key,authored);
  const origin=p=>p.definition ? customSource+' · AC '+p.ac+' · '+p.maxHp+' HP' : editionOf(p);
  const party=campaign().entries.filter(e=>e.type==='character');
  const initial=partyBudget(campaign());
  let scene,autoBudget=!party.length;
  const current=()=>Array.from(roster,([key,count])=>({key,count}));
  const readBudget=()=>Number($('[name=budget]',form).value);
  dialog('Build an encounter',
    encounterTabs()+'<div class="plan-target">'+
    input('budget','Target XP',initial.target,'type="number" required min="1" max="1000000"')+
    (party.length?'<details class="budget-party"><summary>Party readiness · '+initial.target+' XP suggested</summary>'+
      '<div class="stack">'+input('reserves','Remaining spells and abilities (%)',100,'type="number" min="0" max="100" required')+
      '<div data-budget-party></div><button type="button" data-adjust-budget>Use suggestion</button>'+
      '<small>A rough estimate from level, current and temporary HP, exhaustion and remaining abilities. Members at zero HP add no XP. Unknown levels default to 2.</small></div></details>':
      '<small>No party yet. Staging sets a target for four at the suggested level. Edit the target to keep your own.</small>')+'</div>'+
    browserFields()+'<section class="plan-editor stack"><div class="scene-staged" hidden></div>'+
    '<div class="encounter-roster stack" aria-live="polite"></div>'+
    '<div class="split">'+input('creature','Search by name or family','','placeholder="Wolf, dragon, undead…"')+
    '<label class="field"><span>Creature rules</span><select name="edition"><option value="">All rules</option>'+
    (authored.length?'<option>'+customSource+'</option>':'')+'<option>2024</option><option>2014</option><option>House rules</option></select></label></div>'+
    '<div class="stack encounter-choices"></div>'+
    input('enemyInit','Group initiative from Discord · optional','','type="number" step="any" placeholder="Roll individually if blank"')+
    '<small>Raw XP is a guide. Terrain and party resources matter. Adds up to 20 private creatures to current initiative. Undo keeps the new private entries in the codex.</small></section>',v=>{
      if (editor.hidden) return;
      const pick=estimateEncounter(current(),Number(v.budget),authored);
      const guard=guardTemplates(pick.creatures,authored);
      return commit(c=>{
        guard?.(c);
        let lead;
        for(const row of pick.creatures) for(let i=0;i<row.count;i++) {
          const p=resolve(row.key), e=newCopy(p,c.entries);
          lead??=e;
          c.entries.push(e);
          upsertFighter(c.combat,{id:id(),entryId:e.id,name:e.name,ac:e.ac,hp:e.maxHp,maxHp:e.maxHp,
            conditions:[],initiative:v.enemyInit===''?roll('1d20').total+initiativeFor(p):Number(v.enemyInit)});
        }
        if (scene) {
          lead.secret=privateBrief(scene);
          c.combat.title ||= scene.title;
          noteBattle(c,'Added '+scene.title+' · '+pick.count+' private '+(pick.count===1?'creature':'creatures'));
        }
      },'Added '+pick.count+' to initiative',null,guard);
    },'Add to combat',{cls:'encounter-planner'});
  const form=$('#form');
  const editor=$('.plan-editor',form),browser=$('.scene-browser',form),submit=$('[type=submit]',form);
  const browse=bindBrowser(form,initial.members,pack=>{
    scene=pack;
    roster.clear();
    for (const {ref,count} of pack.roster) roster.set(ref,count);
    if (autoBudget) {
      form.elements.budget.value=partyBudget({entries:Array.from({length:4},()=>({type:'character',classLevel:'Level '+pack.level}))}).target;
    }
    form.elements.creature.value='';
    form.elements.edition.value='';
    setMode('edit');
    $('.scene-staged summary',form)?.focus({preventScroll:true});
  },()=>roster.size>0);
  function setMode(mode){
    const browsing=mode==='browse';
    for(const button of form.querySelectorAll('[data-plan-mode]'))button.setAttribute('aria-pressed',String(button.dataset.planMode===mode));
    editor.hidden=browsing;
    browser.hidden=!browsing;
    submit.hidden=browsing;
    submit.disabled=browsing;
    if (browsing) {
      browse();
      form.elements.packQuery.focus({preventScroll:true});
    } else rows();
    $('.modal-body',form).scrollTop=0;
  }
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
    submit.disabled=true;
    const staged=$('.scene-staged',form);
    if(staged.dataset.scene!==(scene?.id||'')) {
      staged.dataset.scene=scene?.id||'';
      staged.hidden=!scene;
      staged.innerHTML=scene?'<div class="row spread wrap"><small class="caps">Level '+scene.level+' · '+h(scene.region)+'</small>'+
        '<button type="button" class="subtle" data-unlink>Remove notes</button></div><details><summary>'+h(scene.title)+'</summary>'+
        previewNotes(scene)+'</details><small>DM notes will appear in combat and in the first creature’s Secrets.</small>':'';
    }
    try {
      const budget=readBudget();
      const list=roster.size?estimateEncounter(current(),budget,authored):{totalXp:0,count:0,remaining:budget,creatures:[]};
      const found=suggestEncounters({budget:Math.max(1,budget),query:$('[name=creature]',form).value,edition:$('[name=edition]',form).value,maxCreatures:Math.max(1,Math.min(8,20-list.count)),limit:10},authored);
      area.innerHTML='<div class="row spread wrap"><strong>'+list.totalXp+' / '+budget+' XP</strong><small'+(list.remaining<0?' class="scene-over"':'')+'>'+list.count+' '+(list.count===1?'creature':'creatures')+' · '+(list.remaining<0?-list.remaining+' XP over target':list.remaining+' XP left')+'</small></div>'+
        list.creatures.map(x=>'<div class="row">'+control('Minus',-1,'Remove '+x.name,x.key)+'<div class="grow"><b>'+x.count+' × '+h(x.name)+'</b><small>'+x.totalXp+' XP · '+origin(resolve(x.key))+'</small></div>'+
          (list.count<20?control('Plus',1,'Add '+x.name,x.key):'')+'</div>').join('');
      submit.disabled=!list.count;
      if(list.count===20) return;
      choices.innerHTML='<small class="caps">Bestiary matches</small>'+(found.map(x=>{
        const count=x.xp?Math.max(1,Math.min(x.count,Math.floor(list.remaining/x.xp))):1;
        const p=resolve(x.key);
        return '<div class="row">'+portrait(p)+'<div style="flex:1"><b>'+h(x.name)+'</b><br><small>CR '+h(crText(x.cr))+' · '+x.xp+' XP · '+origin(p)+'</small></div>'+
          (count>1?'<button type="button" data-pick="'+h(x.key)+'" data-delta="'+count+'">+ '+count+'</button>':'')+
          control('Plus',1,'Add '+x.name+' · '+origin(p),x.key)+'</div>';
      }).join('') || '<small>No creatures under this target. Try a broader search or higher XP.</small>');
    } catch (e) { area.textContent=e.message; }
  }
  form.oninput=event=>{
    if(browser.contains(event.target))return;
    if(event.target.name==='budget')autoBudget=false;
    if(event.target.name==='reserves') updateParty();
    else if(event.target.name!=='enemyInit') editor.hidden?browse():rows();
  };
  form.onkeydown=event=>{
    if(event.key==='Enter'&&event.target.matches('input:not([type=checkbox])')&&
      (editor.hidden||event.target.name==='creature'))event.preventDefault();
  };
  form.onclick=event=>{
    const mode=event.target.closest('[data-plan-mode]');
    if(mode){setMode(mode.dataset.planMode);return;}
    if(event.target.closest('[data-adjust-budget]')) {updateParty(true);editor.hidden?browse():rows();return;}
    if(event.target.closest('[data-unlink]')){scene=undefined;rows();return;}
    const button=event.target.closest('[data-pick]');
    if(!button) return;
    const {pick,delta}=button.dataset;
    const count=(roster.get(pick)||0)+Number(delta);
    if(count) roster.set(pick,count);else roster.delete(pick);
    if(!roster.size)scene=undefined;
    rows();
  };
  updateParty();rows();
}
