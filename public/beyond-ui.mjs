import {input, h, check, btn, icon} from './shared.mjs';
import {attackFields, attacksFrom, bindAttackFields} from './attack-fields.mjs';
import {detailFields, detailsFrom, detailError} from './sheet-details.mjs';
import {attackError,attackLimit} from './sheet-attacks.mjs';
import {story,storyLimit,rowLimits} from './sheet-profile.mjs';
import {beyondId,beyondURL,mergeBeyond,syncDraft,readVitals,issues,vitals,numeric} from './beyond-sync.mjs';

export function beyondFields(e) {
  const active = e.beyondSync;
  return `<section class="beyond-connect stack">
    <div class="row wrap"><b>${icon('Link',16)} D&amp;D Beyond</b>
      <span class="push" data-link-state>${active ? active.paused ? 'Paused' : 'Auto-sync on' : 'Public sheets'}</span></div>
    <div class="beyond-input">${input('beyond','Sheet link or character ID',e.beyond,'autocomplete="off" maxlength="500" placeholder="Paste your character link…"')}
      <button type="button" data-load-beyond>${icon('RefreshCw',15)}${active?'Sync now':'Load sheet'}</button></div>
    <input type="hidden" name="linkState" value="${h(JSON.stringify(active||null))}">
    <input type="hidden" name="linkPortrait">
    <div class="row" data-beyond-avatar hidden><img alt="D&D Beyond portrait" width="48" height="48" style="border-radius:50%;object-fit:cover"><small>Beyond portrait · A picture you choose on the sheet takes priority.</small></div>
    <div class="stack" data-sync-options ${active?'':'hidden'}>
      ${check('autoBeyond','Sync from Beyond every 2 minutes',!active?.paused)}
      <small>Changes you make here stay in Lorekeep and take priority. ${active ? 'Clear the link to disconnect.' : ''}</small>
    </div>
    <small data-link-note role="status">${active?.issue ? h(issues[active.issue]) : active ? 'Use Sync now to review the latest values.' : 'Paste a public link to load stats, equipment, spells and personal notes for the assigned player and DMs. Save to start syncing.'}</small>
    <div class="beyond-review" hidden></div>
    <button type="button" data-reset-beyond hidden>Use Beyond values for edited fields</button>
  </section>`;
}
export function beyondStatus(e) {
  const sync=e.beyondSync;
  return `<section class="beyond-status"><div class="row wrap">
    ${btn('beyond',sync?'RefreshCw':'Link',sync?'Sync now':'Link D&D Beyond',e.id)}
    ${sync?`<small>${sync.paused?'Sync paused':sync.issue?'Sync interrupted':'Auto-sync on'}</small>`:''}</div>
    ${sync?`<small>${sync.issue ? h(issues[sync.issue]) : 'Last import · '+h(new Date(sync.at).toLocaleString())+' · Local edits stay here.'}</small>`:''}</section>`;
}
const names={hp:'Current HP',temporary:'Temporary HP',exhaustion:'Exhaustion',success:'Death save successes',failure:'Death save failures'};
export function vitalsFields(e,locked=false) {
  const values=e.vitals || readVitals(e);
  if (locked) return '<small>Use the combat tracker for current HP and death saves during combat.</small>';
  const box=k=>input('vital.'+k,names[k],values[k]??'','type="number" min="0" max="'+vitals[k]+'"');
  return `<div data-sheet-vitals class="stack"><div class="split">${box('hp')}${box('temporary')}</div>
    <details class="quick-fields" ${values.success||values.failure||values.exhaustion?'open':''}><summary>Death saves &amp; exhaustion</summary>
    <div class="split">${box('success')}${box('failure')}</div>${box('exhaustion')}</details></div>`;
}
export function vitalsFrom(v) {
  const result={};
  for (const key of Object.keys(vitals)) if (v['vital.'+key]) result[key]=Number(v['vital.'+key]);
  return result;
}
export function linkFrom(v) {
  return syncDraft(JSON.parse(v.linkState || 'null'),v.beyond,!!v.autoBeyond);
}
function draft(form) {
  const values=Object.fromEntries(new FormData(form));
  return {
    ...Object.fromEntries(['name','species','classLevel','speed'].map(k=>[k,values[k]?.trim()])),
    ...Object.fromEntries(Object.keys(numeric).filter(k=>values[k]).map(k=>[k,Number(values[k])])),
    scores:Array.from({length:6},(_,i)=>values['stat'+i]?Number(values['stat'+i]):null),
    attacks:attacksFrom(values),details:detailsFrom(values),vitals:vitalsFrom(values),
    playbook:Object.fromEntries(['spells','supplies','features'].map(k=>[k,values[k]||''])),
    beyondSync:JSON.parse(values.linkState || 'null'),
  };
}
function populate(form, sheet) {
  const error=detailError(sheet.details) || attackError(sheet.attacks);
  if (error) throw Error(error);
  const put=(name,value)=>{const field=form.elements.namedItem(name); if(field) field.value=value??'';};
  for (const key of ['name','species','classLevel','speed',...Object.keys(numeric)]) put(key,sheet[key]);
  sheet.scores.forEach((value,i)=>put('stat'+i,value));
  for (const [k,v] of Object.entries(sheet.playbook)) put(k,v);
  for (const key of Object.keys(vitals)) put('vital.'+key,sheet.vitals[key]);
  form.querySelector('[data-pdf-review]')?.remove();
  form.querySelector('[data-attack-editor]').outerHTML=attackFields(sheet);
  bindAttackFields(form);
  form.querySelector('[data-detail-editor]').outerHTML=detailFields(sheet);
  form.elements.species.dispatchEvent(new Event('input',{bubbles:true}));
  put('beyond',sheet.beyond);
  put('linkState',JSON.stringify(sheet.beyondSync));
  form.elements.autoBeyond.checked=!sheet.beyondSync.paused;
}
// An existing sheet can have a local backstory as well as edited HP and
// attacks. Resolve each story field without replacing the other local edits.
function reviewNotes(form,box,sheet) {
  const d=sheet.details||{},fields=Object.keys(story).filter(k=>d[k]);
  const limits=Object.keys(rowLimits).filter(k=>d[k]?.length>=rowLimits[k]);
  if (sheet.attacks?.length>=attackLimit) limits.push('attacks');
  const full=[...limits,...fields.filter(k=>d[k].length>=storyLimit(k)).map(k=>story[k])];
  const warning=full.length?`<small class="beyond-limit">At the sheet limit for ${h(full.join(', '))}. Check the last entries against Beyond.</small>`:'';
  box.hidden=false;
  const entry=(k,title)=>`<div class="beyond-story" data-story="${k}">
      <button type="button" data-show-note="${k}">${h(title)} ${icon('ArrowUpRight',13)}</button>
      <small data-note-label></small>
      <details hidden><summary>Compare</summary>
        <small>On this sheet</small><p data-local></p>
        <small>D&amp;D Beyond</small><p data-remote></p>
        <button type="button" data-copy-note="${k}"></button>
      </details></div>`;
  const background=d.background?entry('background','Background · '+d.background):
    '<small>Beyond supplied no background name. You can add one under Story.</small>';
  box.innerHTML=warning+background+(fields.length?`<details><summary data-note-summary></summary>
    <small>Select a section to review it under Story. Only this player and the DMs can read these fields.</small>
    ${fields.map(k=>entry(k,story[k])).join('')}</details>`:
    '<small>Beyond supplied no personal notes or traits. You can enter them under Story.</small>');
  const heading=box.querySelector('[data-note-summary]');
  const field=k=>form.elements.namedItem('detail.'+k);
  const count=()=>{
    if (!heading) return;
    const changed=fields.filter(k=>field(k).value!==d[k]).length;
    heading.textContent='Review notes & traits · '+fields.length+' from Beyond'+(changed?' · '+changed+' kept local':'');
  };
  for (const k of d.background?['background',...fields]:fields) {
    const row=box.querySelector('[data-story="'+k+'"]'),input=field(k);
    const preview=row.querySelector('details'),copy=row.querySelector('[data-copy-note]');
    let undo;
    const refresh=()=>{
      if (!row.isConnected||!input.isConnected) return;
      const local=input.value!==d[k];
      row.querySelector('[data-note-label]').textContent=local?'Kept local':'From Beyond';
      preview.hidden=!local&&undo==null;
      if (preview.open) {
        row.querySelector('[data-local]').textContent=input.value||'Empty';
        row.querySelector('[data-remote]').textContent=d[k];
      }
      copy.textContent=local?'Use this '+(k==='background'?'background':'note')+' from Beyond':'Undo replacement';
      count();
    };
    preview.ontoggle=refresh;
    row.querySelector('[data-show-note]').onclick=()=>{
      input.closest('details').open=true;
      input.focus({preventScroll:true});
      input.scrollIntoView({block:'center'});
    };
    copy.onclick=()=>{
      const previous=input.value;
      if (previous!==d[k]) {undo=previous;input.value=d[k];}
      else if (undo!=null) {input.value=undo;undo=undefined;}
      refresh();
    };
    input.addEventListener('input',()=>{undo=undefined;refresh();});
    refresh();
  }
}
export function bindBeyond(form,request,mode='') {
  form?.querySelector('.sheet-jumps')?.remove();
  const section=form?.querySelector('.beyond-connect');
  if (!section) return;
  const body=form.querySelector('.modal-body');
  // Keep the editable sections within reach even on sheets with hundreds of spells.
  const groups=['Stats','Skills','Attacks','Spells','Gear','Features','Story'];
  const jumps=document.createElement('div');
  jumps.className='sheet-jumps';
  jumps.innerHTML=groups.map(label=>'<button type="button">'+label+'</button>').join('');
  body.before(jumps);
  jumps.onclick=event=>{
    if (!event.target.matches('button')) return;
    const [skills,spells,gear,features,story]=form.querySelectorAll('[data-detail-editor] > details');
    const target=[null,skills,form.querySelector('[data-attack-editor]'),spells,gear,features,story][groups.indexOf(event.target.textContent)];
    if (!target) { body.scrollTop=0; return; }
    if (target.matches('details')) target.open=true;
    body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-10;
  };
  if (mode && section.closest('#specific')) body.prepend(section);
  if (!mode && form.elements.linkState.value !== 'null') {
    const box=document.createElement('details');
    box.className='sheet-link-fold';
    box.innerHTML='<summary>D&amp;D Beyond · Manage sync</summary>';
    section.before(box);
    box.append(section);
  }
  const link=form.elements.beyond, submit=form.querySelector('button[type=submit]');
  const note=section.querySelector('[data-link-note]'), load=section.querySelector('[data-load-beyond]');
  const reset=section.querySelector('[data-reset-beyond]'), label=section.querySelector('[data-link-state]');
  const options=section.querySelector('[data-sync-options]');
  const report=section.querySelector('.beyond-review');
  const clearReport=()=>{report.hidden=true;report.replaceChildren();};
  let timer, latest, pending=false;
  function refresh() {
    const s=linkFrom(Object.fromEntries(new FormData(form)));
    options.hidden=!s;
    label.textContent=s ? s.paused ? 'Sync paused' : 'Auto-sync on' : 'Public sheets';
  }
  function apply(response, replace=false) {
    if (!form.isConnected || beyondId(link.value)!==response.id) return;
    const source=draft(form);
    const {next,kept}=mergeBeyond(source,response.sheet,link.value,
      {replace,inCombat:!form.querySelector('[data-sheet-vitals]')});
    if (source.beyondSync?.id===response.id) next.beyondSync.paused=!form.elements.autoBeyond.checked;
    populate(form,next);
    const picture=response.sheet.beyondPortrait || '';
    form.elements.linkPortrait.value=picture;
    const preview=section.querySelector('[data-beyond-avatar]');
    preview.hidden=!picture;
    if (picture) preview.querySelector('img').src=picture;
    latest=response;
    reset.hidden=kept.length===0;
    refresh();
    const count=(n,label)=>n+' '+label+(n===1?'':'s');
    const contents=[count(next.attacks.length,'attack'),count(next.details.inventory?.length||0,'item'),
      count(next.details.spellbook?.length||0,'spell'),count(next.details.features?.length||0,'feature')];
    if (next.details.companions?.length) contents.push(count(next.details.companions.length,'companion'));
    note.textContent='Loaded '+response.sheet.name+' · '+contents.join(' · ')+'. '+
      (kept.length?'Kept '+count(kept.length,'local edit')+'. ':'')+'Review and save below.';
    reviewNotes(form,report,response.sheet);
    const error=form.querySelector('.form-error');
    if (error) error.hidden=true;
    load.lastChild.textContent='Sync now';
  }
  async function fetchSheet() {
    clearTimeout(timer);
    clearReport();
    const id=beyondId(link.value);
    if (!id) { note.textContent='Paste a D&D Beyond character link or numeric ID.'; link.focus();return; }
    if (pending || !form.isConnected || submit.disabled) return;
    pending=true;
    const file=form.elements.file;
    if(file) file.disabled=true;
    submit.disabled=load.disabled=link.readOnly=true;
    reset.hidden=true;
    note.textContent='Reading public sheet…';
    try { apply(await request('/api/beyond','POST',{id})); }
    catch (e) { note.textContent=e.message+' You can still edit manually or import a PDF.'; }
    finally {
      submit.disabled=load.disabled=link.readOnly=pending=false;
      if(file) file.disabled=false;
    }
  }
  form.elements.autoBeyond.onchange=refresh;
  load.onclick=fetchSheet;
  reset.onclick=()=>{try { apply(latest,true); } catch (e) {note.textContent=e.message;}};
  link.oninput=e=>{
    clearTimeout(timer);
    clearReport();
    reset.hidden=true;
    const id=beyondId(link.value);
    const previous=JSON.parse(form.elements.linkState.value);
    options.hidden=!previous || previous.id!==id;
    label.textContent=options.hidden?'Public sheets':form.elements.autoBeyond.checked?'Auto-sync on':'Sync paused';
    note.textContent=(!link.value && previous)?'Save to disconnect this sheet. Your character stays here.':'Load a public sheet and review before saving.';
    if (id && e.inputType==='insertFromPaste') void fetchSheet();
    else if (id && mode==='import' && link.value.includes('/')) timer=setTimeout(fetchSheet,250);
  };
  link.onkeydown=e=>{
    if (e.key==='Enter') {e.preventDefault();void fetchSheet();}
  };
  if (mode) {
    link.focus();
    link.scrollIntoView({block:'nearest'});
    if (mode==='refresh' && beyondURL(link.value)) void fetchSheet();
  }
}
