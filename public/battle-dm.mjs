import { btn, check, h, id, input, opt, select } from './shared.mjs';
import { upsertFighter, removeFighter } from './combat.mjs';
import { createRoll } from './rolls.mjs';
import { addCondition, queueReserve, releaseReserve, resolveFocus, loadPreset, savePreset,
  undoBattle, undoEvent, spendBoss, noteBattle } from './battle.mjs';
import { walkAllowance } from './interiors/march.mjs';

const numeric=(key,title,value,min=0,max=999)=>input(key,title,value,'type="number" min="'+min+'" max="'+max+'" required');
const byId=(rows,k)=>rows?.find(r=>r.id===k);
const actorFor=(c,key)=>{
  const a=byId(c.combat.combatants,key);
  if (!a) throw Error('This combatant is no longer in initiative.');
  return a;
};
function newReserve(e,initiative) {
  if (!e?.maxHp) throw Error('Set maximum HP on this character first.');
  const r=e.resources || {};
  return {id:id(),entryId:e.id,initiative,name:e.name,ac:e.ac??10,maxHp:e.maxHp,hp:r.hp??e.maxHp,
    temporary:r.temporary??0,exhaustion:r.exhaustion??0,conditions:r.conditions?.slice()||[],
    success:r.success??0,failure:r.failure??0,focus:r.focus||''};
}
export function battleActions({campaign,ui,dialog,commit,confirmAction,go,notify}) {
  const change=(key,fn)=>commit(c=>fn(c,actorFor(c,key)));
  const toggle=field=>key=>change(key,(c,a)=>{
    const flag='spent'+field;
    a[flag]=!a[flag];
    noteBattle(c,a.name+' · '+field.toLowerCase()+(a[flag]?' spent':' restored'));
  });
  const bossUse=(field,label)=>key=>change(key,(c,a)=>{
    spendBoss(c.combat,a,field);
    noteBattle(c,a.name+' · '+label+(field==='lair'?' · '+a.boss.lair:''));
  });
  function visibility(key) {
    const c=campaign(),actor=actorFor(c,key), e=byId(c.entries,actor.entryId);
    const hiding=!actor.concealed, npc=e?.type==='npc';
    const copy=hiding?'Hide this turn in shared initiative. The player-facing codex keeps its existing visibility.':
      'Show this turn when the linked record and floor are visible to the party. Fog and hidden map layers still apply.';
    dialog((hiding?'Conceal ':'Reveal ')+actor.name,'<p>'+copy+'</p>'+
      (npc && hiding?check('mask','Also hide the map token',true):'')+
      (!hiding && npc && !e.visible?check('publish','Share '+e.name+' and its public summary with the party',false)+
        '<small>The record is currently private. Publishing it will also make it available outside this encounter.</small>':''),
      v=>change(key,(draft,a)=>{
        a.concealed=hiding;
        a.maskToken=hiding && npc && !!v.mask;
        if (!hiding && npc && v.publish) byId(draft.entries,a.entryId).visible=true;
      }),hiding?'Conceal':'Reveal');
  }
  function rules() {
    const b=campaign().combat;
    dialog('Encounter settings',
      input('title','Encounter name',b.title||'','maxlength="100" placeholder="The clocktower ambush"')+
      check('strictTurn','Allow only the current combatant to move',b.strictTurn)+
      check('strictMovement','Enforce remaining movement across drags',b.strictMovement)+
      '<small>Each square costs 5 ft, or 10 ft on rough ground. Limiting movement saves each combatant’s current speed for this fight. Adjust it in Effects. The host checks both direct moves and requests. Each allowance refreshes at the start of a round.</small>'+
      check('dmOverride','Allow one free DM drag or approved move',b.dmOverride)+
      '<small>The override ends on use or a turn change. It never gives players extra movement.</small>',
      v=>commit(c=>{
        const b=c.combat;
        b.title=v.title;
        b.strictTurn=!!v.strictTurn;b.strictMovement=!!v.strictMovement;
        b.dmOverride=!!v.dmOverride && (b.strictTurn || b.strictMovement);
        noteBattle(c,'Encounter settings changed');
      }),'Save settings');
  }
  function effect(key) {
    const c=campaign(),a=actorFor(c,key);
    const {spent,speed}=walkAllowance(a,byId(c.entries,a.entryId),c.combat.round);
    dialog('Effects · '+a.name,
      (a.conditions.length?'<strong>Conditions</strong>'+a.conditions.map((name,i)=>{
        const until=a.timed?.find(t=>t.name===name)?.until;
        return check('keep'+i,name+(until?' · until round '+until:''),true);
      }).join('')+'<small>Uncheck a condition to end it.</small>':'')+
      '<div class="split">'+input('condition','Add or refresh a condition','','maxlength="120" placeholder="Blinded"')+
      numeric('rounds','Rounds · 0 for ongoing',1)+'</div><small>One round expires when round '+(c.combat.round+1)+' starts.</small>'+
      '<div class="split">'+numeric('speed','Speed in feet',speed)+numeric('spent','Feet used this round',spent,0,99999)+'</div>'+
      check('ignoreTerrain','Ignore difficult terrain',a.ignoreTerrain)+
      input('spell','Concentration',a.focus||'','maxlength="120" placeholder="Spell or effect"'),
      v=>change(key,(draft,f)=>{
        f.conditions=f.conditions.filter((_,i)=>v['keep'+i]);
        if(v.condition) addCondition(draft.combat,f,v.condition,+v.rounds);
        if (+v.speed!==speed || f.walkSpeed!==undefined) f.walkSpeed=+v.speed;
        f.feetMoved=+v.spent;f.walkRound=draft.combat.round;
        f.ignoreTerrain=!!v.ignoreTerrain;
        if (f.focus!==v.spell) delete f.focusChecks;
        f.focus=v.spell;
        noteBattle(draft,f.name+' · '+[f.conditions.join(', '),f.focus && 'concentrating on '+f.focus,
          f.feetMoved+' / '+v.speed+' ft spent'].filter(Boolean).join(' · '));
      }),'Save effects');
  }
  function boss(key) {
    const a=actorFor(campaign(),key), b=a.boss, phases=b?.phases||[];
    dialog('Boss · '+a.name,
      '<div class="split">'+numeric('legendary','Legendary actions per turn',b?.maxLegendary??3,0,99)+
      numeric('resistances','Legendary resistances',b?.maxResistances??3,0,99)+'</div>'+
      input('lair','Lair action · once per round',b?.lair,'maxlength="300" placeholder="At initiative 20, raise the water"')+
      '<strong>Phase triggers</strong>'+
      phases.map((p,i)=>check('keep'+i,p.label+' · '+p.hp+' HP'+(p.active?' · triggered':''),true)).join('')+
      '<div class="split">'+input('label','New phase','','maxlength="180" placeholder="Open the iron gates"')+
      numeric('hp','At or below HP',Math.floor(a.maxHp/2),0,9999999)+'</div>'+
      '<small>Crossing a threshold prompts you to trigger that phase. Legendary actions refresh at the start of this creature’s turn.</small>'+
      (b?check('refill','Refill uses and reset phase triggers',false)+check('remove','Remove boss features',false):''),
      v=>change(key,(draft,f)=>{
        if (v.remove) delete f.boss;
        else {
          const kept=phases.filter((_,i)=>v['keep'+i]).map(p=>({...p,active:v.refill?false:p.active}));
          if (v.label) kept.push({id:id(),hp:+v.hp,label:v.label,active:false});
          if (kept.length>20) throw Error('Use up to 20 phases.');
          const left=(field,max)=>v.refill || !b ? max : Math.max(0,max-(b['max'+field.charAt(0).toUpperCase()+field.slice(1)]-b[field]));
          f.boss={maxLegendary:+v.legendary,legendary:left('legendary',+v.legendary),
            maxResistances:+v.resistances,resistances:left('resistances',+v.resistances),
            lair:v.lair,lairRound:v.refill?0:b?.lairRound||0,phases:kept};
        }
        noteBattle(draft,f.name+' · Boss features '+(v.remove?'removed':'updated'));
      }),'Save boss');
  }
  function reserve() {
    const c=campaign(), b=c.combat;
    const ids=new Set([...b.combatants,...(b.reserves||[]).map(r=>r.fighter)].map(a=>a.entryId));
    const npc=c.entries.filter(e=>e.type==='npc' && !ids.has(e.id));
    const eligible=b.combatants.filter(a=>byId(c.entries,a.entryId)?.type!=='character');
    if (!npc.length && !eligible.length) return dialog('Reinforcements',
      '<p>Add an NPC to the codex or build an encounter. You can move an enemy from initiative into reserve.</p>');
    const choices=[...npc.map(e=>({label:e.name,entry:e})),...eligible.map(a=>({label:a.name+' · from initiative',actor:a}))];
    dialog('Hold a reinforcement',
      select('reserve','Combatant',choices.map((r,i)=>opt(String(i),r.label,'0')).join(''))+
      numeric('initiative','Initiative',choices[0].actor?.initiative??10,-999,999)+
      select('trigger','Cue',opt('round','Start of round','round')+opt('manual','Manual event','')+
        (b.combatants.length?opt('hp','Combatant reaches an HP threshold',''):''))+
      '<div data-trigger-round>'+numeric('round','Arrival round',b.round+1,1,999999)+'</div>'+
      '<div data-trigger-hp class="split" hidden>'+select('target','Watch',b.combatants.map(a=>opt(a.id,a.name,'')).join(''))+
      numeric('hp','At or below HP',0,0,9999999)+'</div>'+
      input('cue','DM reminder','','maxlength="180" placeholder="When the alarm bell rings"')+
      '<small>Tokens in reserve stay off the shared floor. Bring them in when the cue appears, or earlier at your discretion.</small>',
      v=>commit(draft=>{
        const picked=choices[+v.reserve];
        const actor=picked.actor?actorFor(draft,picked.actor.id):newReserve(byId(draft.entries,picked.entry.id),+v.initiative);
        const row=queueReserve(draft.combat,{...actor,initiative:+v.initiative},v);
        if (picked.actor) removeFighter(draft.combat,actor.id);
        noteBattle(draft,'Held in reserve · '+row.fighter.name);
      }),'Hold in reserve');
    const form=document.querySelector('#form');
    form.elements.trigger.onchange=()=>{
      for(const field of ['round','hp']) form.querySelector('[data-trigger-'+field+']').hidden=form.elements.trigger.value!==field;
    };
    form.elements.reserve.onchange=()=>form.elements.initiative.value=choices[+form.elements.reserve.value].actor?.initiative??10;
  }
  function release(key) {
    const c=campaign(), r=byId(c.combat.reserves,key), e=byId(c.entries,r.fighter.entryId);
    dialog('Bring in '+r.fighter.name+'?',
      '<p>Add this combatant at initiative '+r.fighter.initiative+'. The current turn is preserved.</p>'+
      (e?.type==='npc' && !e.visible ? check('publish','Share '+e.name+' and its public summary with the party',false)+
        '<small>Private NPCs remain absent from the shared floor and initiative unless you share their record.</small>':''),
      v=>commit(draft=>{
        const a=releaseReserve(draft.combat,key,upsertFighter);
        if(v.publish && e?.type==='npc') byId(draft.entries,e.id).visible=true;
        noteBattle(draft,'Reinforcement · '+a.name);
      }),'Bring in');
  }
  function presets() {
    const c=campaign(),items=c.battlePresets||[];
    dialog('Encounter presets',
      (c.combat.combatants.length || c.combat.reserves?.length?btn('battleSavePreset','Plus','Save current setup','','gold'):'')+
      (items.length?items.map(p=>'<div class="line row spread wrap"><div><strong>'+h(p.name)+'</strong><small>'+
        h([p.combat.combatants.length+' combatants',p.scene?.name,p.night?'Night':'Day'].filter(Boolean).join(' · '))+
        '</small></div><div class="row">'+btn('battleLoadPreset','ArrowRight','Load',p.id)+btn('battleDeletePreset','X','',p.id,'danger','Delete preset')+
        '</div></div>').join(''):'<p>Save an encounter to replay it later with the same cast, positions and lighting.</p>'));
  }
  function save() {
    const c=campaign(), floors=(c.interiors||[]).flatMap(p=>p.floors.map(f=>({bid:p.id,fid:f.id,title:p.name+' · '+f.name})));
    const selected=floors.findIndex(f=>f.bid===ui.builder?.bid && f.fid===ui.builder?.fid);
    dialog('Save encounter setup',
      input('name','Preset name',c.combat.title||'','required maxlength="100" autofocus')+
      select('scene','Include floor',opt('','Initiative only',selected<0?'':null)+floors.map((s,i)=>opt(String(i),s.title,String(selected))).join(''))+
      '<small>Includes HP, effects, boss counters, reserves and day or night. A selected floor includes cast positions, carried light, lamp switches and areas.</small>',
      v=>commit(draft=>{
        const s=v.scene!=='' && floors[+v.scene];
        savePreset(draft,v.name,s?.bid,s?.fid);
      },'Encounter preset saved'),'Save preset');
  }
  function undo(key) {
    const event=undoEvent(campaign());
    if(event?.id!==key) return notify('Review the latest change first.');
    confirmAction('Undo this battle change?',event.label+' · Any linked HP, conditions, turn, area or roll application in this change will also be restored. New codex entries stay in your library.',
      ()=>commit(c=>undoBattle(c,key),'Battle change undone'),'Undo change');
  }
  function history() {
    const c=campaign(), latest=undoEvent(c);
    dialog('Combat history',
      (latest?btn('battleUndo','RotateCcw','Undo latest change',latest.id):'')+
      ((c.battleLog||[]).map(r=>'<div class="battle-record'+(r.undone?' reversed':'')+'"><small>'+
        h(new Date(r.at).toLocaleString())+' · '+h(r.encounter)+' · Round '+r.round+(r.undone?' · Undone':'')+'</small><p>'+h(r.label)+'</p></div>').join('')||
        '<p>Turns, damage and effects will appear here as you play.</p>'));
  }
  const focus=passed=>key=>change(key,(c,a)=>{
    resolveFocus(a,passed);
    noteBattle(c,a.name+(passed?' maintained':' lost')+' concentration');
  });
  const actions={
    battleRules:rules, battlePresets:presets, battleSavePreset:save, battleHistory:history, battleUndo:undo,
    battleAction:toggle('Action'),battleBonus:toggle('Bonus'),battleReaction:toggle('Reaction'),
    battleEffect:effect,battleBoss:boss,battleVisibility:visibility,battleReserve:reserve,battleRelease:release,
    battleHold:focus(true),battleDrop:focus(false),
    battleRequestSave:key=>commit(c=>{
      const a=actorFor(c,key), save=a.focusChecks?.[0];
      if (!save || save.requestId) throw Error('Review the pending save first.');
      save.requestId=createRoll(c,{characterId:a.entryId,kind:'save',arg:'constitution',dc:save.dc,prompt:'Concentration check'});
      noteBattle(c,a.name+' · Requested a concentration save');
    },'Requested a Constitution save'),
    battleCancelReserve:key=>confirmAction('Remove reinforcement?','Return this character to the codex. Any normally visible token will be shown again.',
      ()=>commit(c=>{ c.combat.reserves=c.combat.reserves.filter(r=>r.id!==key);noteBattle(c,'Removed reinforcement'); }),'Remove'),
    battleLegendary:bossUse('legendary','Legendary action'),battleResistance:bossUse('resistances','Legendary resistance'),
    battleLair:bossUse('lair','Lair action'),battlePhase:key=>commit(c=>{
      const a=c.combat.combatants.find(f=>byId(f.boss?.phases,key));
      const phase=byId(a?.boss?.phases,key);
      if (!phase || phase.active || a.hp>phase.hp) throw Error('This phase is unavailable.');
      phase.active=true;
      noteBattle(c,a.name+' · '+phase.label);
    }),
    battleLoadPreset:key=>confirmAction('Load '+byId(campaign().battlePresets,key).name+'?',
      'Replace initiative, current HP, effects and lighting. Any saved floor positions and areas will replace their current values. A fresh encounter begins for Discord rolls.',
      ()=>commit(c=>loadPreset(c,key),'Encounter loaded',()=>go('combat')),'Load encounter'),
    battleDeletePreset:key=>confirmAction('Delete preset?','This removes the saved setup and leaves the current encounter unchanged.',
      ()=>commit(c=>{c.battlePresets=c.battlePresets.filter(p=>p.id!==key);},'Preset deleted'),'Delete preset'),
  };
  return Object.fromEntries(Object.entries(actions).map(([name,fn])=>[name,(...args)=>{
    if (!ui.player) return fn(...args);
  }]));
}
