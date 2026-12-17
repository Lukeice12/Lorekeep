import { h, icon, input, select, field, opt, check } from './shared.mjs';
import { request } from './store.mjs';
import { clipboard } from './hosting.mjs';
import { portrait } from './interiors/people.mjs';
import { upsertFighter } from './combat.mjs';
import {
  rollKinds,
  saves,
  skills,
  commandFor,
  parseAvrae,
  createRollGroup, rollGroups, proposedEffect, applyRollEffect,
  recordRoll,
  reviewRoll,
  applyInitiative,
} from './rolls.mjs';

const control = (key, glyph, label, id = '', cls = '') =>
  `<button type="button" class="${cls}" data-roll="${key}" data-key="${h(id)}">${icon(glyph, 16)}${h(label)}</button>`;
const when = (ms) =>
  new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
const options = (list, selected) =>
  list.map((s) => opt(s, s.charAt(0).toUpperCase() + s.slice(1), selected)).join('');
const participant = (party, key) => party.find((p) => p.id === key);
const label = (r) => rollKinds[r.kind] + (['check', 'save'].includes(r.kind) ? ' · ' + r.arg : '');
const pending = (r) => ['Requested', 'Submitted'].includes(r.status);
function applyButton(r,battle) {
  if (r.status!=='Accepted' || r.applied) return '';
  if (r.encounterId && r.encounterId!==battle.encounterId) return '<small>Past encounter</small>';
  if (r.kind==='initiative') return control('apply','ArrowRight','Apply initiative',r.id,'gold');
  if (r.encounterId && battle.combatants.some(a=>a.entryId===r.characterId))
    return control('effect','ArrowRight','Review effect',r.id,'gold');
  return '';
}
function row(record, party, battle) {
  const r = record,
    p = participant(party, r.characterId);
  const mark = r.dc != null && r.result ? (r.result.total >= r.dc ? 'Pass' : 'Fail') : '';
  return `<section class="roll-card">
   <div class="roll-top"><div class="roll-id">${portrait(p || {})}<div><small>${h(p?.name || r.name + ' · former character')}</small>
      <h3>${h(label(r))}</h3></div></div>
    <div class="roll-status"><span class="caps">${r.status}</span><small>${h(when(r.reviewed ?? r.result?.at ?? r.at))}</small></div></div>
    ${r.encounter ? '<small>'+h(r.encounter)+' · '+h(r.encounterId.slice(0,6))+'</small>' : ''}
    ${r.prompt ? `<p>${h(r.prompt)}</p>` : ''}
    <div class="roll-reply">
      <div class="grow"><code>${h(r.command)}</code>
      ${r.dc != null ? `<small>${icon('Lock', 13)} DC ${r.dc} ${mark ? ' · ' + mark : ''}</small>` : ''}</div>
      ${r.result ? `<small>${r.result.source}</small><strong>${r.result.total}</strong>` : ''}
    </div>
    <div class="roll-buttons">${
      r.status === 'Requested'
        ? control('enter', 'Dice5', 'Enter result', r.id, 'gold') +
          control('copy', 'Copy', 'Copy', r.id) +
          control('cancel', 'X', 'Cancel', r.id, 'subtle')
        : r.status === 'Submitted'
          ? control('accept', 'Check', 'Accept', r.id, 'gold') +
            control('decline', 'X', 'Decline', r.id, 'danger')
          : (r.applied ? `<small>${icon('Check', 14)} ${r.effect?h([r.effect.damage+' damage',r.effect.condition,r.effect.concentration && 'Concentration '+r.effect.concentration].filter(Boolean).join(' · ')):'Added to combat'}</small>` : p ? applyButton(r,battle) : '') +
            (p ? control('again', 'RotateCw', 'Ask again', r.id, 'subtle') : '')
    }
    </div>
   </section>`;
}
function waitingList(list,history) {
  return rollGroups(list).filter(g=>history ? g.accepted.length : g.waiting.length || g.review.length).map(g=>{
    const r=g.sample, outcomes=g.accepted.map(row=>row.name+' '+row.result.total+
      (row.dc===null?'':row.result.total>=row.dc?' ✓':' ×'));
    return '<section class="roll-waiting"><div class="row wrap spread"><strong>'+h(label(r))+' · '+g.rows.length+' party members</strong>'+
      '<small>'+h([r.encounter,r.dc!==null && 'Private DC '+r.dc,when(r.at)].filter(Boolean).join(' · '))+'</small></div>'+
      (r.prompt?'<p>'+h(r.prompt)+'</p>':'')+
      (g.waiting.length?'<p><b>Waiting for</b> '+h(g.waiting.join(', '))+'</p>':'')+
      (g.review.length?'<p><b>Review</b> '+h(g.review.join(', '))+'</p>':'')+
      (outcomes.length?'<small>Accepted · '+h(outcomes.join(' · '))+'</small>':'')+'</section>';
  }).join('');
}
export function mountRolls(page, host) {
  const { campaign, dialog, commit, confirmAction, report, notify, ui, remote } = host;
  const c = campaign();
  if (ui.player) {
    page.replaceChildren();
    return;
  }
  const party = c.entries.filter((e) => e.type === 'character');
  const list = c.rolls || [],
    submitted = list.filter((r) => r.status === 'Submitted');
  const requested = list.filter((r) => r.status === 'Requested');
  if (ui.rolls?.campaign !== c.id) ui.rolls = { campaign: c.id, history: false, filter: '' };
  const state = ui.rolls;
  if (state.filter && !participant(party, state.filter)) state.filter = '';
  const get = (key) => list.find((r) => r.id === key);
  const names = (selected) => party.map((p) => opt(p.id, p.name, selected)).join('');
  const start = (title, body, onSave = null, submit = 'Save') => {
    dialog(title, body, onSave, submit, { cls: 'roll-dialog' });
    const form = document.querySelector('.roll-dialog form');
    form.querySelector('.modal-body').addEventListener('click', dispatch);
    return form;
  };
  function dispatch(ev) {
    const button = ev.target.closest('[data-roll]');
    if (!button || button.disabled || ui.player) return;
    Promise.resolve()
      .then(() => actions[button.dataset.roll](button.dataset.key, button))
      .catch(report);
  }
  function draw() {
    const visible = (state.history ? list.filter((r) => !pending(r)) : [...submitted, ...requested]).filter(
      (r) => !state.filter || r.characterId === state.filter,
    );
    const prime = party.length
      ? control('request', 'Plus', 'Request roll', '', 'gold')
      : control('character', 'UserRoundPlus', 'Add character', '', 'gold');
    page.innerHTML = `<article class="wide roll-hall">
      <div class="page-title"><h1>Discord rolls</h1><div class="row wrap">${prime}</div></div>
      <section class="roll-banner">
       <div class="roll-emblem">${icon('Dices', 33)}</div>
       <div class="grow"><small class="caps">At the table</small><h2>${submitted.length} to review · ${requested.length} requested</h2>
       <p>Players copy a command, roll in Discord and submit the total here. Accept each total, then review initiative, damage or effects in History.</p></div>
       ${remote ? '' : control('read', 'MessageCircle', 'Read dice channel')}
      </section>
      <div class="roll-controls"><div class="roll-buttons" role="group" aria-label="Roll status">
        ${control('open', 'Bell', 'Open · ' + (requested.length + submitted.length), '', !state.history ? 'on' : '')}
        ${control('history', 'History', 'History · ' + (list.length - requested.length - submitted.length), '', state.history ? 'on' : '')}
      </div>
      <select aria-label="Filter by character" name="rollFilter">${opt('', 'All characters', state.filter)}${names(state.filter)}</select></div>
      ${state.filter ? '' : waitingList(list,state.history)}
      ${
        visible.length
          ? `<div class="roll-cards">${visible.map((r) => row(r, party,c.combat)).join('')}</div>`
          : `<section class="empty"><div class="roll-emblem">${icon(state.history ? 'History' : 'Dice5', 27)}</div>
         <h2>${!party.length ? 'Bring the party together' : state.history ? 'No matching decisions' : 'No open requests'}</h2>
         <p>${!party.length ? 'Add a character, then assign it to a player in Play together.' : state.history ? 'Accepted, declined and cancelled rolls will appear here.' : 'Request initiative for the party or a skill check for one adventurer. Enter a total yourself if they are playing in person.'}</p>
         ${control('table', 'UsersRound', 'Play together')}</section>`
      }
    </article>`;
    page.querySelector('.roll-hall').addEventListener('click', dispatch);
    const filter = page.querySelector('[name=rollFilter]');
    filter.onchange = () => {
      state.filter = filter.value;
      draw();
    };
  }
  function ask(initial = {}) {
    const selected = initial.characterId || state.filter || party[0].id;
    const form = start(
      'Request a roll',
      select(
        'characterId',
        'Character',
        names(selected) + (party.length > 1 ? opt('', 'Everyone in the party', selected)+opt('*','Choose a group…',selected) : ''),
      ) +
        '<div class="roll-targets" hidden>'+party.map((p,i)=>check('target'+i,p.name,true)).join('')+'</div>'+
        select(
          'kind',
          'Roll',
          Object.entries(rollKinds)
            .map(([v, n]) => opt(v, n, initial.kind || 'initiative'))
            .join(''),
        ) +
        '<div class="roll-parameter"></div><div class="roll-sample" aria-live="polite"></div>' +
        input(
          'prompt',
          'Message for the player',
          initial.prompt,
          'maxlength="240" placeholder="Keep watch at the eastern gate"',
        ) +
        input('dc', 'Private DC · optional', initial.dc ?? '', 'type="number" min="1" max="999"') +
        '<details class="roll-plan" hidden><summary>Plan damage or a condition · DM only</summary><div class="stack">'+
          '<div class="split">'+input('damage','Damage on failure',initial.plan?.damage||0,'type="number" min="0" max="9999999"')+
          select('onPass','Damage on success',options(['none','half','full'],initial.plan?.onPass||'none'))+'</div>'+
          '<div class="split">'+input('condition','Condition on failure',initial.plan?.condition,'maxlength="120" placeholder="Restrained"')+
          input('rounds','Rounds · 0 for ongoing',initial.plan?.rounds??1,'type="number" min="0" max="999"')+'</div>'+
          '<small>Requires a private DC. Review the proposed values after accepting each result.</small></div></details>'+
        '<small>Each request appears on the assigned character’s Discord tab. Lorekeep never posts to Discord.</small>',
      (v) =>
        commit((draft) => {
          const targets = v.characterId==='*'?party.filter((_,i)=>v['target'+i]).map(p=>p.id):
            v.characterId ? [v.characterId] : party.map((p) => p.id);
          if (c.combat.combatants.length && ['save','check'].includes(v.kind) && (+v.damage || v.condition))
            v.plan={damage:+v.damage,onPass:v.onPass,condition:v.condition,rounds:+v.rounds};
          createRollGroup(draft,targets,v);
          state.history = false;
          state.filter = '';
        }, 'Requested at the table'),
      'Request roll',
    );
    const parameter = form.querySelector('.roll-parameter');
    function preview() {
      const v = Object.fromEntries(new FormData(form));
      const pc = participant(party, v.characterId);
      form.querySelector('.roll-targets').hidden=v.characterId!=='*';
      form.querySelector('.roll-plan').hidden=!(c.combat.combatants.length && ['check','save'].includes(v.kind));
      const sample = form.querySelector('.roll-sample');
      try {
        sample.textContent =
          v.kind === 'initiative' && !pc
            ? 'Each command uses the character’s initiative modifier.'
            : commandFor(v.kind, v.kind === 'initiative' ? String(pc?.initiativeBonus ?? 0) : v.arg.trim());
      } catch {
        sample.textContent = 'Enter a valid roll, such as 2d6+3.';
      }
    }
    function reconfigure() {
      const kind = form.elements.kind.value,
        value = kind === initial.kind ? initial.arg : '';
      parameter.innerHTML =
        kind === 'check'
          ? select('arg', 'Skill', options(skills, value || 'perception'))
          : kind === 'save'
            ? select('arg', 'Ability', options(saves, value || 'dexterity'))
            : kind === 'roll'
              ? input('arg', 'Dice expression', value || '1d20', 'required maxlength="40"')
              : '';
      preview();
    }
    form.elements.kind.onchange = reconfigure;
    form.oninput = preview;
    reconfigure();
  }
  function enter(key) {
    const r = get(key);
    const form = start(
      'Enter result',
      `<small class="caps">${h(r.name)} · ${h(label(r))}</small>
       <code>${h(r.command)}</code>
       ${field('Paste Avrae reply · optional', '<textarea rows="3" maxlength="12000" name="reply" placeholder="1d20 (15) + 2 = 17"></textarea>')}
       ${input('total', 'Final total', '', 'type="number" min="-9999999" max="9999999" required')}
       <small class="roll-hint">Only the final number and its source are saved. Review before accepting.</small>`,
      (v) =>
        commit(
          (draft) =>
            recordRoll(draft, key, +v.total, parseAvrae(v.reply) === +v.total ? 'Pasted result' : 'DM'),
          'Result ready for review',
        ),
      'Save for review',
    );
    form.elements.reply.oninput = () => {
      const n = parseAvrae(form.elements.reply.value);
      form.elements.total.value = n ?? '';
      form.querySelector('.roll-hint').textContent =
        n == null ? 'No single total found. Enter the number yourself.' : 'Check the total before saving.';
    };
  }
  function readChannel() {
    if (remote) return;
    const form = start(
      'Read the dice channel',
      `<p>Check the 25 most recent messages in the host’s configured channel for replies from the selected dice bot.</p>
      <small>No messages are sent. Match the timestamp and total in Discord before assigning a result. The host setup is in DISCORD.md.</small>
      ${control('fetch', 'RefreshCw', 'Read latest', '', 'gold')}<div class="roll-imports" role="status"></div>`,
    );
    actions.fetch = async (_, button) => {
      if (remote || !form.isConnected) return;
      const box = form.querySelector('.roll-imports');
      button.disabled = true;
      box.textContent = 'Checking the dice channel…';
      try {
        const { results } = await request('/api/discord/rolls', 'POST', { action: 'read' });
        if (!form.isConnected) return;
        box.innerHTML =
          results
            .map((r) => {
              const used = list.some((x) => x.result?.messageId === r.id);
              return `<div class="roll-reply"><div class="grow"><b>${h(when(r.at))}</b>
             <small>${h(r.dice || 'Bot total')} · …${h(r.id.slice(-6))}</small></div>
             <strong>${r.total}</strong>${
               used
                 ? '<small>Logged</small>'
                 : requested.length
                   ? control('match', 'Link', 'Match', r.id)
                   : '<small>No open request</small>'
             }</div>`;
            })
            .join('') ||
          '<p>No single totals found. Check the dice bot ID, channel permissions and Message Content intent.</p>';
        actions.match = (key) => {
          const hit = results.find((r) => r.id === key);
          start(
            'Match a Discord roll',
            `<p>${h(when(hit.at))} · <b>${hit.total}</b></p>
            ${select('requestId', 'Open request', opt('', 'Choose a request', '') + requested.map((r) => opt(r.id, [r.name,label(r),r.encounter,when(r.at)].filter(Boolean).join(' · '), '')).join(''))}
            <small>Check the player and roll in Discord. The total and message ID will be stored for review.</small>`,
            (v) =>
              commit((draft) => {
                if (!v.requestId) throw Error('Choose an open request.');
                recordRoll(draft, v.requestId, hit.total, 'Discord bot', hit.id);
                state.history = false;
                state.filter = '';
              }, 'Result ready for review'),
            'Save for review',
          );
        };
      } catch (error) {
        if (form.isConnected) box.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
  }
  const actions = {
    request: () => ask(),
    character: () => host.editEntry(null, { type: 'character' }),
    table: () => host.go('players'),
    open: () => {
      state.history = false;
      draw();
    },
    history: () => {
      state.history = true;
      draw();
    },
    read: readChannel,
    enter,
    again: (key) => ask(get(key)),
    copy: async (key) => {
      const cmd = get(key).command;
      if (await clipboard(cmd)) notify('Copied for Discord');
      else
        start('Copy command', input('command', 'Select and copy', cmd, 'readonly')).elements.command.select();
    },
    cancel: (key) =>
      confirmAction(
        'Cancel request?',
        'Remove this request from the player’s Discord tab and keep a record in history.',
        () => commit((d) => reviewRoll(d, key, 'Cancelled'), 'Request cancelled'),
        'Cancel request',
      ),
    decline: (key) =>
      confirmAction(
        'Decline this roll?',
        'Keep the result in history. You can ask for another roll there.',
        () => commit((d) => reviewRoll(d, key, 'Declined'), 'Result declined'),
        'Decline',
      ),
    accept: (key) =>
      commit((draft) => {
        reviewRoll(draft, key, 'Accepted');
        if (get(key).kind === 'initiative' || (get(key).encounterId && submitted.length===1 && !requested.length)) state.history = true;
      }, 'Result accepted'),
    effect: key => {
      const r=get(key), a=c.combat.combatants.find(f=>f.entryId===r.characterId), plan=proposedEffect(r);
      const focus=a.focusChecks?.[0]?.requestId===key;
      const pass=r.dc!=null && r.result.total>=r.dc;
      start('Review combat effect',
        '<p><b>'+h(a.name)+'</b> · '+h(label(r))+' · '+r.result.total+
          (r.dc===null?'':' against DC '+r.dc+' · '+(pass?'Pass':'Fail'))+'</p>'+
        '<small>'+a.hp+' / '+a.maxHp+' HP · '+(a.temporary||0)+' temporary HP. Changes are applied only after your approval.</small>'+
        (focus?select('concentration','Concentration',options(['passed','failed'],pass?'passed':'failed')):'')+
        input('damage','Damage',plan.damage,'type="number" min="0" max="9999999" required')+
        '<div class="split">'+input('condition','Condition',plan.condition,'maxlength="120"')+
        input('rounds','Rounds · 0 for ongoing',plan.rounds,'type="number" min="0" max="999" required')+'</div>',
        v=>commit(draft=>applyRollEffect(draft,key,{damage:+v.damage,condition:v.condition,rounds:+v.rounds,
          concentration:v.concentration || ''}),'Combat effect approved'),'Approve effect');
    },
    apply: (key) => {
      const r = get(key);
      const current = c.combat.combatants.find((x) => x.entryId === r.characterId);
      start(
        'Apply initiative',
        `<p>${current ? 'Update' : 'Add'} <b>${h(participant(party, r.characterId)?.name || r.name)}</b> ${current ? 'in' : 'to'} the combat tracker with initiative <b>${r.result.total}</b>.</p>
      <small>${current ? 'Current hit points and conditions will be kept.' : 'The new turn uses the character’s saved resources.'}</small>`,
        () => commit((draft) => applyInitiative(draft, key, upsertFighter), 'Initiative applied'),
        'Apply to combat',
      );
    },
  };
  draw();
}
