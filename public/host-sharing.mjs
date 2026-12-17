import { $, h, btn, icon, field, select, area, input, check, opt, asFile } from './shared.mjs';
import { abilities, meetsAbility } from './table-share.mjs';

const tool = (action,glyph,label,id='') => `<button type="button" data-room="${action}" data-id="${h(id)}">${icon(glyph,16)}${h(label)}</button>`;
const list = (rows, value='') => rows.map(e=>opt(e.id,e.name,value)).join('');
export function sharingPanel(info) {
  return `<section class="panel stack host-sharing"><div class="row wrap"><h2>${icon('UsersRound')} At the table</h2>
  ${tool('ready','CircleCheck',info.ready?'Restart ready check':'Ready check')}
  ${info.ready?tool('endReady','X','End check'):''}
  ${tool('reunite','UsersRound','Reunite party')}</div>
  <div id="ready-summary"></div>
  <div class="row wrap">${tool('handout','Send','Send handout')}${tool('materials','BookOpen','Handouts & notes')}
  ${tool('identity','Eye','NPC introductions')}${tool('revealGoals','ScrollText','Quest objectives')}</div>
  <small>Open a member to preview their live table or give them a separate scene. Edit languages and backgrounds in their character sheet.</small>
  </section>`;
}
export function readySummary(root,info) {
  const box=$('#ready-summary',root);
  if (!box) return;
  const players=info.members.filter(m=>m.role==='player');
  box.hidden=!info.ready;
  if (!info.ready) return;
  box.innerHTML=`<b>${h(info.ready.prompt)}</b><div class="row wrap">
   ${players.map(m=>`<span class="readiness" data-ready="${m.answer}">${h(m.name)} · ${m.answer===null?'Waiting':m.answer?'Ready':'Needs time'}</span>`).join('') || '<small>No invited players.</small>'}</div>`;
}
export function separateControls(member,options) {
  const selected=member.split===undefined ? 'follow' :
    String(options.findIndex(o=>JSON.stringify(o.value)===JSON.stringify(member.split)));
  return `<div class="stack" id="seat-scene">
    ${select('seatScene','Scene for this member',opt('follow','Follow the party',selected) +
      options.map((o,i)=>opt(String(i),o.name,selected)).join(''))}
    <div class="row wrap">${btn('roomSplit','Map','Set scene',member.id)}${btn('roomPreview','Eye','Preview as player',member.id)}</div>
    <small>Preview opens a live, read-only copy of their guest screen.</small>
  </div>`;
}

export function sharingDialog(action, info, c, host, run) {
  const {dialog,notify,report}=host;
  const players=info.members.filter(m=>m.role==='player');
  const heroes=c.entries.filter(e=>e.type==='character');
  if (action==='ready') {
    dialog('Ready check', input('prompt','Question',info.ready?.prompt || 'Ready to continue?','required maxlength="150"')+
      '<small>All players can respond. Starting again clears their earlier responses.</small>',
      ({prompt})=>run(action,{prompt}),'Ask the party');
  } else if (action==='handout') {
    dialog('Send handout',input('title','Title','','required maxlength="180"')+
      select('audience','Recipients',opt('member','One player')+opt('character','One character')+
       opt('language','Knows a language')+opt('background','Has a background')+
       opt('ability','Minimum ability score')+opt('party','All players'))+
      '<div data-audience></div>'+
      area('body','Text','','A letter, clue or translation…',6)+
      field('Image · optional, up to 3 MiB','<input type="file" name="image" accept="image/png,image/jpeg,image/webp">')+
      '<small>Only the selected recipients will see this handout. Language and background access follows the DM’s character records.</small>',
      async v=>{
        if (v.image?.size>3*1024*1024) throw Error('Choose an image up to 3 MiB.');
        const eligibility=v.audience==='ability'?{minimum:+v.minimum,
          qualified:heroes.filter(e=>meetsAbility(e,v.target,+v.minimum)).map(e=>e.id)}:{};
        await run(action,{title:v.title,body:v.body,image:await asFile(v.image),audience:v.audience,target:v.target||'',...eligibility});
      },'Send to players');
    const which=$('dialog [name=audience]');
    which.onchange=()=>{
      const k=which.value;
      if (k==='ability') {
        const box=$('dialog [data-audience]');
        box.innerHTML='<div class="split">'+select('target','Ability',abilities.map(s=>opt(s,s,'Wisdom')).join(''))+
          input('minimum','Minimum score',14,'type="number" min="1" max="99" required')+
          '</div><p data-qualified aria-live="polite"></p><small>Check the scores before sending. Only these characters can receive this clue, while their score meets the minimum.</small>';
        const review=()=>{
          const target=$('[name=target]',box).value, minimum=+$('[name=minimum]',box).value;
          const people=heroes.filter(e=>meetsAbility(e,target,minimum));
          $('[data-qualified]',box).textContent=people.length?
            people.map(e=>e.name+' ('+e.scores[abilities.indexOf(target)]+')').join(', '):'No eligible characters';
        };
        box.oninput=review;
        review();
        return;
      }
      $('dialog [data-audience]').oninput=null;
      const text={language:'Language',background:'Background'}[k];
      const choices=k==='language' ? heroes.flatMap(e=>e.knownLanguages?.split(/[,;\n]/)||[]) : heroes.map(e=>e.originStory||'');
      $('dialog [data-audience]').innerHTML=k==='party'?'<small>Includes unassigned players. Spectators cannot read handouts.</small>':
        text? input('target',text,'','list="audience-values" maxlength="250" required')+
          `<datalist id="audience-values">${[...new Set(choices.map(s=>s.trim()).filter(Boolean))].map(s=>opt(s,s)).join('')}</datalist>`:
          select('target',k==='member'?'Player':'Character',opt('','Choose…')+list(k==='member'?players:heroes));
    };
    which.onchange();
  } else if (action==='materials') {
    const s=c.sharing || {};
    const target=r=>r.audience==='party'?'All players':r.audience==='member'?players.find(m=>m.id===r.target)?.name || 'Removed player':
      r.audience==='ability'?r.target+' ≥ '+r.minimum+' · '+heroes.filter(e=>r.qualified.includes(e.id)).map(e=>e.name).join(', '):
      r.audience==='character'?heroes.find(e=>e.id===r.target)?.name || 'Former character':r.audience+' · '+r.target;
    dialog('Handouts & notes', `<h3>Delivered handouts</h3>${(s.handouts||[]).map(r=>`<section class="stack shared-post">
      <small>${h(target(r))}</small><b>${h(r.title)}</b>${r.image?`<img src="${h(r.image)}" alt="${h(r.title)}">`:''}
      <p class="prose">${h(r.body)}</p>${btn('withdrawHandout','EyeOff','Withdraw',r.id)}</section>`).join('')||'<small>No handouts yet.</small>'}
      <h3>Party notes</h3>${(s.journal||[]).map(r=>`<section class="stack shared-post">
      <small>${h(r.name)}</small><p class="prose">${h(r.body)}</p>${btn('moderate','Trash2','Remove note',r.id)}</section>`).join('') || '<small>No party notes yet.</small>'}`);
    for(const button of document.querySelectorAll('dialog [data-do=withdrawHandout],dialog [data-do=moderate]'))
      button.onclick=e=>{
        e.stopPropagation();
        run(button.dataset.do,{id:button.dataset.id}).catch(report);
      };
  } else if (action==='identity') {
    const npcs=c.entries.filter(e=>e.type==='npc');
    if (!npcs.length) return notify('Add an NPC to the codex first.');
    dialog('NPC introductions',select('npc','NPC',list(npcs))+'<div class="stack" data-identity></div>',
      ({npc,unknownAs,firstImpression},fd)=>run(action,{id:npc,unknownAs,firstImpression,introducedTo:fd.getAll('introduced')}),'Save introductions');
    const selector=$('dialog [name=npc]');
    selector.onchange=()=>{
      const npc=npcs.find(r=>r.id===selector.value);
      $('dialog [data-identity]').innerHTML=input('unknownAs','Name before introductions',npc.unknownAs,'maxlength="250" placeholder="The masked courier"')+
        area('firstImpression','Description before introductions',npc.firstImpression)+
        '<small>While the alias is set, the original name, portrait and shared description are hidden from anyone outside this list. Clear the alias to reveal the shared identity to everyone. The NPC must still be shared.</small>'+
        '<b>Characters who know the true identity</b>'+heroes.map(e=>`<label class="check"><input type="checkbox" name="introduced" value="${h(e.id)}" ${npc.introducedTo?.includes(e.id)?'checked':''}>${h(e.name)}</label>`).join('');
    };
    selector.onchange();
  } else if (action==='revealGoals') {
    const quests=c.entries.filter(e=>e.type==='quest' && e.visible && e.objectives?.length);
    if (!quests.length) return notify('Share a quest with objectives first.');
    dialog('Quest objectives',select('quest','Shared quest',list(quests))+
      '<small>Players see only checked objectives and their completion status.</small><div class="stack" data-goals></div>',
      (v)=>run(action,{id:v.quest,goals:quests.find(q=>q.id===v.quest).objectives.map((o,i)=>({text:o.text,revealed:!!v['goal'+i]}))}),'Update objectives');
    const selector=$('dialog [name=quest]');
    selector.onchange=()=>{
      $('dialog [data-goals]').innerHTML=quests.find(q=>q.id===selector.value).objectives
        .map((o,i)=>check('goal'+i,(o.done?'Complete · ':'')+o.text,o.revealed)).join('');
    };
    selector.onchange();
  }
}
