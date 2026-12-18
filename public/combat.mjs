import { h, icon, btn, empty, input, clamp, check } from './shared.mjs';
import { beyondLink } from './characters.mjs';
import { titleBar } from './records.mjs';
import { startTurn, reserveReady, undoEvent } from './battle.mjs';
import { walkAllowance } from './interiors/march.mjs';
import {displayHealth} from './form-health.mjs';
import { combatBriefs } from './encounter-brief.mjs';

export const statsForm = (
  a = {},
  add = true,
) => `${beyondLink(a)}${input('name', 'Name', a.name, 'required maxlength="300" autofocus')}
 <div class="split">${input('initiative', 'Initiative', a.initiative ?? '', 'type="number" step="any" required placeholder="Roll or enter"')}${input('ac', 'Armor class', a.ac ?? 10, 'type="number" min="0" max="999" required')}</div>
 <div class="split">${input('maxHp', 'Maximum HP', a.maxHp ?? 10, 'type="number" min="1" max="9999999" required')}${input('hp', 'Current HP', a.hp ?? '', 'type="number" min="0" max="9999999" placeholder="Full"')}</div>
 ${input('conditions', 'Conditions', a.conditions?.join(', '), 'placeholder="Stunned, prone…"')}
 ${check('concealed', 'Hide from shared initiative', a.concealed)}
 <details class="battle-resources"><summary>Resources &amp; death saves</summary>
 <div class="stack"><div class="split">${input('temporary', 'Temporary HP', a.temporary ?? 0, 'type="number" min="0" max="9999999"')}${input('exhaustion', 'Exhaustion', a.exhaustion ?? 0, 'type="number" min="0" max="6"')}</div>
 ${input('concentration', 'Concentration', a.focus || '', 'maxlength="120" placeholder="Spell or effect"')}
 <div class="split">${input('success', 'Death save successes', a.success ?? 0, 'type="number" min="0" max="3"')}${input('failure', 'Death save failures', a.failure ?? 0, 'type="number" min="0" max="3"')}</div></div></details>
 ${add ? '<p class="muted">New combatants are sorted by initiative. Select a name to set the current turn.</p>' : ''}`;
export function upsertFighter(state, fighter) {
  const list = state.combatants;
  if (state.reserves?.some(r=>r.fighter.id===fighter.id || (fighter.entryId && r.fighter.entryId===fighter.entryId)))
    throw Error('This character is waiting in reinforcements. Bring them in from the combat tracker.');
  if (fighter.entryId && list.some(a => a.id !== fighter.id && a.entryId === fighter.entryId) &&
      !list.some(a => a.id === fighter.id && a.entryId === fighter.entryId))
    throw Error('This character is already in initiative. Edit the existing turn or create a separate character.');
  const current = list[state.turn]?.id;
  const i = list.findIndex((a) => a.id === fighter.id);
  if (i === -1) list.push(fighter);
  else {
    if (list[i].focus!==fighter.focus) delete fighter.focusChecks;
    if (fighter.timed) fighter.timed=fighter.timed.filter(t=>fighter.conditions.includes(t.name));
    list[i] = fighter;
  }
  list.sort((a, b) => b.initiative - a.initiative);
  state.turn =
    state.turn === 0 && state.round === 1 && i === -1
      ? 0
      : Math.max(
          0,
          list.findIndex((a) => a.id === current),
        );
}
export function removeFighter(state, k) {
  const list = state.combatants;
  const i = list.findIndex((a) => a.id === k);
  if (i < 0) return;
  list.splice(i, 1);
  if (i < state.turn) state.turn--;
  if (state.turn >= list.length) {
    state.turn = 0;
    if (list.length) state.round++;
  }
  if (!list.length) state.round = 1;
}
export function advance(state, dir) {
  const n = state.combatants.length;
  if (!n) return;
  const i = Math.max(0, (state.round - 1) * n + state.turn + dir);
  state.turn = i % n;
  state.round = 1 + Math.floor(i / n);
  if (dir>0) startTurn(state);
}
const battleButton=(cmd,glyph,label,actor,cls='')=>btn(cmd,glyph,label,actor.id,cls);
export function turnActions(actor) {
  return '<div class="row wrap turn-spend">'+['Action','Bonus','Reaction'].map(key=>{
    const spent=actor['spent'+key];
    return battleButton('battle'+key, spent?'Check':'Circle', key, actor, spent?'spent':'');
  }).join('')+'</div>';
}
function bossPanel(a, round) {
  const b=a.boss;
  if (!b) return '';
  return '<div class="boss-ledger"><div class="row wrap">'+
    (b.maxLegendary?(b.legendary?battleButton('battleLegendary','Sparkles','Legendary · '+b.legendary+' / '+b.maxLegendary,a):'<small>Legendary actions spent</small>'):'')+
    (b.maxResistances?(b.resistances?battleButton('battleResistance','Shield','Resist · '+b.resistances+' / '+b.maxResistances,a):'<small>Resistances spent</small>'):'')+
    (b.lair?(b.lairRound===round?'<small>Lair action spent</small>':battleButton('battleLair','Flag','Use lair action',a))+'<small>'+h(b.lair)+'</small>':'')+'</div>'+
    b.phases.map(p=>'<div class="row wrap"><small>'+h(p.label)+' · '+p.hp+' HP</small>'+
      (p.active?'<strong>Triggered</strong>':a.hp<=p.hp?btn('battlePhase','Sparkles','Trigger phase',p.id,'gold'):'')+'</div>').join('')+'</div>';
}
function fighterPanel(c,a,current) {
  const {round}=c.combat;
  const {left,speed}=walkAllowance(a,c.entries.find(e=>e.id===a.entryId),round);
  const focus=a.focusChecks?.[0];
  return '<div class="fighter-tools"><div class="row wrap spread"><div class="row wrap">'+
    (current?turnActions(a):battleButton('battleReaction',a.spentReaction?'Check':'Circle','Reaction',a,a.spentReaction?'spent':''))+
    '<small>'+left+' / '+speed+' ft</small></div><div class="row wrap">'+
    battleButton('battleEffect','Clock','Effects',a)+battleButton('battleBoss','Crown','Boss',a)+
    battleButton('battleVisibility',a.concealed?'Eye':'EyeOff',a.concealed?'Reveal':'Conceal',a)+'</div></div>'+
    (a.timed?.length?'<small>'+a.timed.map(t=>h(t.name)+' · until round '+t.until).join(' / ')+'</small>':'')+
    (focus?'<div class="focus-save row wrap"><strong>Concentration · DC '+focus.dc+'</strong><small>'+h(a.focus)+' · '+focus.damage+' damage'+(a.focusChecks.length>1?' · '+a.focusChecks.length+' checks':'')+'</small>'+
      battleButton('battleHold','Check','Passed',a)+battleButton('battleDrop','X','Failed',a,'danger')+
      (c.entries.some(e=>e.id===a.entryId && e.type==='character') && focus.dc<=999 ?
        (focus.requestId?btn('nav','Dices','Review save','rolls'):battleButton('battleRequestSave','Dices','Ask for save',a)):'')+'</div>':'')+
    bossPanel(a,round)+'</div>';
}
function battleHeader(c) {
  const b=c.combat, row=undoEvent(c);
  return '<div class="battle-menu"><div class="row wrap">'+btn('battleRules','Settings','Encounter settings')+
    btn('battlePresets','BookOpen','Presets'+(c.battlePresets?.length?' · '+c.battlePresets.length:''))+
    btn('battleReserve','UsersRound','Reinforcements')+btn('battleHistory','History','History')+
    (row?btn('battleUndo','RotateCcw','Undo last',row.id):'')+'</div>'+
    (b.strictTurn||b.strictMovement?'<small>'+[b.strictTurn&&'Turn order enforced',b.strictMovement&&'Movement limited',b.dmOverride&&'DM override ready'].filter(Boolean).join(' · ')+'</small>':'')+
    (b.reserves||[]).map(r=>'<div class="reserve-row row wrap spread" data-npc-fighter="'+h(r.fighter.id)+'"><div><strong>'+h(r.fighter.name)+'</strong><small>'+
      h([r.trigger==='round'?'Round '+r.round:r.trigger==='hp'?(b.combatants.find(a=>a.id===r.target)?.name || 'Missing combatant')+' at '+r.hp+' HP':'Manual',r.cue].filter(Boolean).join(' · '))+'</small></div><div class="row">'+
      btn('battleRelease','ArrowRight',reserveReady(b,r)?'Ready · bring in':'Bring in',r.id,reserveReady(b,r)?'gold':'')+
      btn('battleCancelReserve','X','',r.id,'subtle','Remove reinforcement')+'</div></div>').join('')+'</div>';
}
export function combat(c) {
  const { combatants: list, turn, round } = c.combat;
  const add = btn('fighter', 'Plus', 'Add combatant', '', 'gold');
  const party = c.entries.filter((e) => ['character', 'npc'].includes(e.type));
  return `<article class="wide combat-page">${titleBar('Combat tracker', btn('encounterPlan','Scale','Build encounter') + btn('nav', 'Ghost', 'Bestiary', 'bestiary') + btn('dice', 'Dices', 'Roll dice') + add)}
 ${battleHeader(c)}
 ${combatBriefs(c)}
 ${
   list.length
     ? `<div class="battle-top panel"><div><small class="caps">${c.combat.title?h(c.combat.title)+' · ':''}Round ${round} · Turn ${turn + 1} of ${list.length}</small><h2>${h(list[turn].name)}’s turn</h2></div>
 <div class="row">${btn('turn', 'ChevronLeft', '', 'prev', '', 'Previous turn')}${btn('turn', 'ChevronRight', 'Next turn', 'next', 'gold')}${btn('end', 'RotateCcw', '', '', 'danger', 'Clear encounter')}</div></div>
 <div class="fighters">
 ${list
   .map(
     (a, i) => {
       const shown=displayHealth(c,a);
       return `<section class="battle-entry" data-npc-fighter="${h(a.id)}"><div class="fighter ${i === turn ? 'current' : ''} ${a.hp <= 0 ? 'down' : ''}">
 <button class="fighter-id" data-do="setTurn" data-id="${a.id}" title="Set current turn"><b>${a.initiative}</b><div><h3>${h(a.name)} ${a.concealed ? icon('EyeOff',14) : ''}</h3><small>${h([shown.form&&'Wild Shape · '+shown.form,shown.beast&&'Druid '+a.hp+'/'+a.maxHp, a.conditions.join(' · '), a.temporary && '+' + a.temporary + ' temp HP',a.focus && 'Concentrating · ' + a.focus,a.exhaustion && 'Exhaustion ' + a.exhaustion, a.hp === 0 && 'Saves ' + (a.success || 0) + ' / ' + (a.failure || 0)].filter(Boolean).join(' · ') || 'No conditions')}</small></div></button>
 <div class="ac row">${icon('Shield', 15)} ${shown.ac}</div>
 <div class="hp"><div class="row">${icon('Heart', 14)} ${shown.hp} / ${shown.maxHp}</div><div><i style="width:${clamp((shown.hp / shown.maxHp) * 100, 0, 100)}%"></i></div></div>
 <div class="row adjust">${a.entryId && c.entries.some((e) => e.id === a.entryId && e.type === 'npc') ? btn('detail', 'BookOpen', '', a.entryId, 'subtle', 'Stats for ' + a.name) : ''}${beyondLink(c.entries.find((e) => e.id === a.entryId) || {})}${btn('hurt', 'Minus', '', a.id, 'danger', 'Damage ' + a.name)}${btn('heal', 'Plus', '', a.id, '', 'Heal ' + a.name)}${btn('fighter', 'Pencil', '', a.id, 'subtle', 'Edit ' + a.name)}${btn('dismiss', 'X', '', a.id, 'subtle', 'Remove ' + a.name)}</div>
 </div>${fighterPanel(c,a,i===turn)}</section>`;
     },
   )
   .join('')}</div>`
     : empty(
         'Swords',
         'Set up an encounter',
         'Add combatants, enter initiative and track hit points and conditions as you play.',
         add,
       )
 }
 ${party.length ? `<section class="panel"><h3>Add from the codex</h3><div class="row wrap">${party.map((e) => btn('combatFrom', 'Plus', e.name, e.id)).join('')}</div></section>` : ''}
 <div class="row wrap">${btn('partyRest','Clock','Short rest','short')}${btn('partyRest','Moon','Long rest','long')}${btn('nav','CalendarDays','Living world','world')}${btn('nav','Dices','Request rolls','rolls')}</div></article>`;
}
