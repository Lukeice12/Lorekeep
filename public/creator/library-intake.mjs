// An import from a character selects only that character’s reusable options.
// A pasted list is a local name/printing lookup, never an account export.
import {normalize,copiedEntry} from './library-index.mjs';
import {templateFrom} from './library-records.mjs';
import {equipmentMatch,readEquipmentNames} from './beyond-list.mjs';
import {draftFrom} from './draft.mjs';
import {importedPath} from './legacy-paths.mjs';
import {backgroundForBuilder} from '../sheet-background.mjs';
import {h,icon} from '../shared.mjs';
import {beyondId} from '../beyond-sync.mjs';

export const types=['Class','Subclass','Background','Species','Feat','Spell','Equipment'];
const titles=['Classes','Subclasses','Backgrounds','Species','Feats','Spells','Equipment'];
const category=new Map([...types,...titles].map((s,i)=>[normalize(s),types[i%types.length]]));
for(const [k,v] of [['magic items','Equipment'],['items','Equipment'],['weapons','Equipment'],['gear','Equipment'],
  ['ancestries','Species'],['races','Species'],['race','Species'],['cantrips','Spell']])category.set(k,v);
const clean=s=>s.replace(/\s*[\[(]?(?:legacy|2014(?: rules)?|2024(?: rules)?)[\])]?\s*$/i,'').trim();
const yearOf=s=>/\b(?:legacy|2014)\b/i.test(s)?14:/\b2024\b/.test(s)?24:0;
const lookups=new WeakMap();
function lookup(index){
  if(lookups.has(index))return lookups.get(index);
  const names=new Map();
  for(const entry of index.values()){
    const variants=new Set([entry.name,entry.alias]);
    if(entry.kind==='Subclass'){
      variants.add(entry.name.replace(/^(?:The |Way of (?:the )?|Oath of (?:the )?|Circle of (?:the )?|Path of (?:the )?|College of (?:the )?|School of |Order of (?:the )?)/,''));
      variants.add(entry.name.replace(/ Domain$/,''));
      variants.add(entry.base+' '+entry.name);
    }
    if(entry.name==='Criminal / Spy'){variants.add('Criminal');variants.add('Spy');}
    for(const text of variants)if(text){
      const k=normalize(clean(text));
      if(!k)continue;
      if(!names.has(k))names.set(k,new Set());
      names.get(k).add(entry);
    }
  }
  lookups.set(index,names);return names;
}
export function identifyOptions(index,{kind,name,year=0,base=''}){
  const key=normalize(clean(name));
  if(!key)return [];
  let matches=[...(lookup(index).get(key)||[])].filter(r=>(!kind||r.kind===kind)&&(!base||r.base===base));
  if(!matches.length&&kind==='Subclass'&&base){
    const token=importedPath(base,clean(name));
    matches=[...index.values()].filter(r=>r.kind===kind&&r.base===base&&importedPath(base,r.name)===token);
  }
  if(!matches.length&&(!kind||kind==='Equipment')){
    const years=year?[year]:[24,14];
    for(const y of years){
      const gear=equipmentMatch(clean(name),y);
      const entry=gear&&index.get('gear:'+gear.id);
      if(entry&&!matches.includes(entry))matches.push(entry);
    }
  }
  const exact=matches.filter(r=>r.year===year);
  if(year&&exact.length)return exact;
  const shared=matches.filter(r=>!r.year);
  if(year&&shared.length)return shared;
  return matches;
}

export function parseOptions(text,kind='',year=0){
  if(typeof text!=='string'||text.length>500000)throw Error('Use up to 500,000 characters at once.');
  if((!kind||kind==='Equipment')&&/^ADD\s*$/im.test(text))return readEquipmentNames(text).map(([name,y])=>({name,kind:'Equipment',year:y||year}));
  const result=[];
  let group=kind;
  for(let raw of text.replace(/\r/g,'').split('\n')){
    raw=raw.trim().replace(/^\s*(?:[-*•]|\d+[.)])\s+/,'');
    if(!raw)continue;
    const heading=category.get(normalize(raw));
    if(heading&&(/[:\]]$/.test(raw)||titles.includes(raw))){group=heading;continue;}
    const pieces=raw.split(/\s*(?:\t|\|)\s*/).filter(Boolean);
    let type=group;
    if(pieces.length>1&&category.has(normalize(pieces[0])))type=category.get(normalize(pieces.shift()));
    const name=clean(pieces[0]||'');
    if(!name||name.length>160||/[\x00-\x1f]/.test(name)||result.length>=5000)throw Error('Use one option per line, up to 5,000 names.');
    result.push({name,kind:type,year:yearOf(raw)||year});
  }
  if(!result.length)throw Error('Paste a list of names to check first.');
  return result;
}
export function compareOptions(index,lines){
  const matched=new Map(),unresolved=[];
  for(const line of lines){
    const choices=identifyOptions(index,line);
    if(choices.length===1&&(!line.year||!choices[0].year||choices[0].year===line.year)){
      matched.set(choices[0].id,choices[0]);continue;
    }
    unresolved.push({...line,choices});
  }
  return {matched:[...matched.values()],unresolved,total:lines.length};
}
export function sheetSelections(sheet,index){
  if(!sheet)return {matched:[],unresolved:[],total:0};
  const draft=draftFrom(sheet),d=sheet.details||{},years=new Set(draft.classes.map(c=>c.edition===2014?14:24));
  const preferred=years.size===1?[...years][0]:0;
  const choices=[],add=(kind,name,year=preferred,base='')=>{
    if(name)choices.push({kind,name,year:yearOf(name)||year,base});
  };
  for(const c of draft.classes){
    const year=c.edition===2014?14:24;
    add('Class',c.name,year);
    add('Subclass',c.subclass,year,c.name);
  }
  for(const c of d.origins?.classes||[])if(!draft.classes.some(r=>r.name===c.name)){
    add('Class',c.name,c.edition===2014?14:24);
    add('Subclass',c.subclass,c.edition===2014?14:24,c.name);
  }
  // A revised class may have a legacy origin or a different printing.
  // Stable builder keys (including an edition suffix) take precedence.
  const fixed=[];
  for(const [kind,name] of [['Species',sheet.species],['Background',backgroundForBuilder(sheet)]]){
    const row=name&&index.get(kind.toLowerCase()+':'+name);
    if(row)fixed.push(row);else add(kind,name);
  }
  const feats=new Set([...(d.origins?.feats||[]),...Object.entries(sheet.build?.picks||{})
    .filter(([k])=>/\.(?:feat\d*|feats|style|extraStyle)$/.test(k)).flatMap(([,v])=>v)]);
  for(const n of feats)add('Feat',n);
  const report=compareOptions(index,choices);
  const records=new Map([...report.matched,...fixed].map(row=>[row.id,row]));
  for(const v of draft.brews||[]){
    const entry=copiedEntry(v);
    if(entry)records.set(entry.id,entry);
  }
  for(const list of ['inventory','spellbook','features'])for(const row of d[list]||[]){
    const record=templateFrom(list,row);
    if(!record)continue;
    let entry;
    if(list==='inventory'&&record.meta.catalog&&!row.meta?.customized){
      const official=index.get('gear:'+record.meta.catalog);
      if(official&&normalize(official.name)===normalize(row.name))entry=official;
    }
    if(list==='spellbook'&&!row.meta?.customized){
      const year=row.meta?.legacy?14:preferred;
      const candidates=identifyOptions(index,{kind:'Spell',name:row.name,year});
      if(candidates.length===1&&(!year||!candidates[0].year||year===candidates[0].year))entry=candidates[0];
    }
    // A personal version of a spell or weapon retains its own name.
    entry||=copiedEntry(record);
    if(entry)records.set(entry.id,entry);
  }
  report.matched=[...records.values()];
  report.total=report.matched.length+report.unresolved.length;
  return report;
}

const option=(id,label)=>`<option value="${h(id)}">${h(label)}</option>`;
const button=(key,label,glyph='',extra='')=>`<button type="button" data-intake="${key}" ${extra}>${glyph?icon(glyph,15):''}${h(label)}</button>`;
const summary=row=>{
  const year=row.year?'20'+row.year:'';
  return [row.kind,year&&(row.source||'').includes(year)?'':year,row.source].filter(Boolean).join(' · ');
};
const selection=row=>row.brew||row.value||{link:row.id};
export function intakeDialog({parent,index,saved,request,commit,active,review,share=false}){
  if(document.querySelector('dialog.lk-intake[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='character-builder lk-intake';
  const heading=share?'Share selected rules':review?'Save library results':'Bring options from D&D Beyond';
  dialog.setAttribute('aria-label',heading);
  dialog.innerHTML=`<header><div><small>${share?'Shared at table':'Private library'}</small><h3>${heading}</h3></div>
    ${button('close','Close','X')}</header>
    <div class="li-content">
      <section class="li-sources">
        <div class="li-switch">${button('link','Character link','Link')+button('names','List of names','List')}</div>
        <div data-pane="link"><p>Review a public character’s class choices, spells, equipment and features. Only the options you select go into Saved. This won’t change either character.</p>
          <label>Public character link or ID<input type="text" name="url" autocomplete="off" maxlength="1600" placeholder="https://www.dndbeyond.com/characters/…"></label>
          <small>Only the character ID is sent for lookup. No password, cookies, or account connection needed.</small></div>
        <div data-pane="names" hidden><p>Paste one option per line from a book or from a list you can view. The comparison runs in this window. Unrecognized names stay visible for review.</p>
          <div class="li-pair"><label>Option type<select name="kind">${option('','Detect by name')+types.map((k,i)=>option(k,titles[i])).join('')}</select></label>
          <label>Edition<select name="year">${option('','Ask if unclear')+option('24','2024')+option('14','2014')}</select></label></div>
          <label>Options<textarea name="names" rows="8" maxlength="500000" placeholder="Paladin (2024)&#10;Oath of Devotion (2024)&#10;Staff of Defense"></textarea></label>
          <small>Use a heading like “Spells” or “Equipment” to separate lists. Edition labels on each line take priority.</small></div>
        ${button('check','Review options','Search','class="cb-primary"')}</section>
      <section class="li-report" hidden><div class="li-results"></div><div class="li-unresolved"></div></section>
    </div><footer><div role="status" aria-live="polite"></div><div>${button('back','Back','ArrowLeft','hidden')+button('confirm','Save selected','Star','class="cb-primary" hidden')}</div></footer>`;
  parent.append(dialog);
  const el=s=>dialog.querySelector(s),field=n=>el('[name="'+n+'"]'),control=k=>el('[data-intake="'+k+'"]');
  const status=el('[role=status]'),results=el('.li-results'),unresolved=el('.li-unresolved');
  let mode='link',busy=false,report,selected=new Map(),page=0,fixes=new Map();
  const valid=()=>dialog.open&&parent.open&&active();
  const setStatus=(s,bad=false)=>{status.textContent=s;status.classList.toggle('error',bad);};
  const refresh=()=>{
    const chosen=new Map(selected);
    for(const r of fixes.values())if(r&&!saved.has(r.id))chosen.set(r.id,r);
    control('confirm').disabled=!chosen.size||busy;
    control('confirm').innerHTML=icon(share?'Users':'Star',15)+(share?'Share ':'Save ')+chosen.size.toLocaleString('en-US')+' selected';
    return [...chosen.values()];
  };
  function render(){
    const items=report.matched,total=items.length;
    const visible=items.slice(page*40,page*40+40);
    const already=items.filter(r=>saved.has(r.id)).length;
    const remaining=total-already;
    const missing=report.unresolved.filter(r=>!r.choices.length).length;
    results.innerHTML=`<div class="li-head"><div><h4>${total.toLocaleString('en-US')} matched</h4>
        <small>${already} already ${share?'shared':'saved'} · ${report.unresolved.length-missing} ${report.unresolved.length-missing===1?'needs':'need'} a choice · ${missing} unmatched</small></div>
      <div>${button('all','Select all','','class="cb-link"')+button('none','Clear','','class="cb-link"')}</div></div>
      ${total>40?`<div class="li-pager">${button('prev','Previous','ChevronLeft',page?'':'disabled')}${page+1} / ${Math.ceil(total/40)}
        ${button('next','Next','ChevronRight',(page+1)*40>=total?'disabled':'')}</div>`:''}
      <div class="li-entries">${visible.map(r=>`<label>
        <input type="checkbox" data-entry="${h(r.id)}" ${saved.has(r.id)?'disabled checked':selected.has(r.id)?'checked':''}>
        <span><b>${h(r.name)}</b><small>${h(summary(r))}</small></span>${saved.has(r.id)?icon('Star',15):''}</label>`).join('')}</div>`;
    unresolved.innerHTML=report.unresolved.length?`<details open><summary>Review ${report.unresolved.length} ${report.unresolved.length===1?'name':'names'}</summary><p>Choose an edition or leave the name out. Missing entries won’t be saved as empty rules.</p>
      ${report.unresolved.map(({name,year,choices},i)=>`<label>${h(name)}${year?' · 20'+year:''}
        ${choices.length?`<select data-fix="${i}">${option('','Skip')+choices.map(r=>option(r.id,r.name+' · '+summary(r))).join('')}</select>`:'<small>No match</small>'}</label>`).join('')}</details>`:'';
    for(const [i,row] of fixes)if(row)el('[data-fix="'+i+'"]').value=row.id;
    if(share)setStatus(remaining?'Everyone at the table can read the selected rules and keep copies, including their descriptions.':'All of these rules are already shared.');
    else setStatus(remaining||report.unresolved.length?'Saves to your private list. Nothing is shared automatically.':'These options are already in your saved list.');
    refresh();
  }
  function show(data){
    report=data;
    selected=share?new Map():new Map(data.matched.filter(r=>!saved.has(r.id)).map(r=>[r.id,r]));
    fixes.clear();page=0;
    el('.li-sources').hidden=true;el('.li-report').hidden=false;
    control('confirm').hidden=false;control('back').hidden=!!review;
    render();el('.li-content').scrollTop=0;
  }
  function source(section){
    mode=section;setStatus('');
    for(const key of ['link','names']){
      el('[data-pane="'+key+'"]').hidden=key!==mode;
      control(key).setAttribute('aria-pressed',String(key===mode));
    }
    el('.li-sources').hidden=false;el('.li-report').hidden=true;control('confirm').hidden=control('back').hidden=true;
    field(mode==='link'?'url':'names').focus();
  }
  async function check(){
    if(mode==='names')return show(compareOptions(index,parseOptions(field('names').value,field('kind').value,Number(field('year').value))));
    const id=beyondId(field('url').value);
    if(!id)throw Error('Paste a public D&D Beyond character link or numeric ID.');
    setStatus('Loading this character’s choices…');
    const data=await request('/api/beyond','POST',{id});
    if(!valid())return;
    if(data?.id!==id||!data?.sheet)throw Error('The character could not be read.');
    const result=sheetSelections(data.sheet,index);
    if(!result.total)throw Error('This character has no reusable options yet.');
    field('url').value='';show(result);
  }
  async function run(key){
    if(key==='close')return dialog.close();
    if(busy||!valid())return;
    if(['link','names'].includes(key))return source(key);
    if(key==='back')return source(mode);
    if(key==='prev'||key==='next'){
      page+=key==='next'?1:-1;render();el('.li-content').scrollTop=0;return;
    }
    if(key==='all'||key==='none'){
      selected.clear();
      if(key==='all')for(const v of report.matched)if(!saved.has(v.id))selected.set(v.id,v);
      if(key==='none')fixes.clear();render();return;
    }
    if(key!=='confirm'&&key!=='check')return;
    const entries=key==='confirm'?refresh().map(selection):[];
    if(key==='confirm'&&!entries.length)return;
    busy=true;dialog.setAttribute('aria-busy','true');
    try{
      if(key==='check')await check();
      else {await commit(entries);if(valid())dialog.close();}
    }catch(error){if(valid())setStatus(error.message,true);}
    finally{busy=false;dialog.removeAttribute('aria-busy');if(valid()&&report)refresh();}
  }
  dialog.onchange=e=>{
    const t=e.target,d=t.dataset;
    if(d.entry){
      const item=report.matched.find(r=>r.id===d.entry);
      if(item)t.checked?selected.set(item.id,item):selected.delete(item.id);
      refresh();
    }
    if(d.fix!=null){fixes.set(d.fix,index.get(t.value));refresh();}
  };
  dialog.onclick=e=>{e.stopPropagation();const b=e.target.closest('button[data-intake]');if(b&&!b.disabled)run(b.dataset.intake);};
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Enter'&&e.target===field('url')){e.preventDefault();run('check');}
  };
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
  if(review)show({matched:review,unresolved:[],total:review.length});else source('link');
  return dialog;
}
