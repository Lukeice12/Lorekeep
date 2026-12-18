import {h,icon} from '../shared.mjs';
import {indexLibrary,searchLibrary,describeEntry,copiedEntry,normalize,kinds} from './library-index.mjs';
import {intakeDialog,sheetSelections} from './library-intake.mjs';
import {templatesOf,recordId,validRecord} from './library-records.mjs';
import {proposalPreview} from './library-proposals.mjs';
import {possibleActions,applyInBuilder} from './library-actions.mjs';
import {classes} from './catalog.mjs';
import {rarities} from './armory.mjs';
import {rulePanel,revealRules} from './rules.mjs';
import {draftFrom} from './draft.mjs';

const sections={all:['All options','BookOpen'],mine:['Saved','Star'],table:['Shared at table','Users'],sheet:['From sheet','ScrollText']};
const names={Class:'Classes',Subclass:'Subclasses',Background:'Backgrounds',Species:'Species',Feat:'Feats',Spell:'Spells',Equipment:'Equipment',Feature:'Features',Unavailable:'Unavailable'};
const button=(act,caption,glyph='',value='',css='',disabled=false)=>`<button type="button" class="${css}" data-lib="${act}" data-key="${h(value)}"${disabled?' disabled':''}>
  ${glyph?icon(glyph,16):''}${h(caption)}</button>`;
const tag=text=>`<span class="lk-tag">${h(text)}</span>`;
const detailText=(value)=>value?`<p class="lk-prose">${h(value)}</p>`:'';
const rowKey=entry=>entry.proposal?.id||entry.id;
const entryBody=info=>`${info.facts.length?`<dl>${info.facts.map(([k,v])=>`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>`:''}
  ${detailText(info.text)}${rulePanel(info.ref)}
  ${info.sections.map(({title,body,ref})=>body||ref?
    `<details><summary>${h(title)}</summary>${detailText(body)}${rulePanel(ref)}</details>`:`<div class="lk-trait">${h(title)}</div>`).join('')}`;
const option=(key,value,current)=>`<option value="${h(key)}"${String(key)===String(current)?' selected':''}>${h(value)}</option>`;
const format=n=>n.toLocaleString('en-US');
const pageSize=36;
const defaultFilters=()=>({q:'',kind:'',year:'',source:'',caster:'',level:'',school:'',rarity:'',magic:'',sources:'all'});
const box=(v='')=>v?`<div class="lk-tip">${h(v)}</div>`:'';
const placeholder={
  mine:'Choose Save in All options or From sheet to build your personal list.',
  table:'A DM can share individual rules, spells and equipment with this campaign.',
  sheet:'Link or create a character, then save an item, spell or feature here. Your notes stay on the original sheet.'
};
export {applyInBuilder};

// Do not lose an older bookmark or a copy from a different catalog. Its
// original record stays in the export, and its owner can still remove it.
export function shelfEntry(record,index){
  const found=record.link?index.get(record.link):copiedEntry(record);
  if(found)return found;
  const name=record.link||record.name;
  return {id:recordId(record),kind:'Unavailable',unavailable:true,name,
    detail:'Unavailable in this version',tokens:normalize(name+' unavailable')};
}
export function readLibraryFile(data,index){
  if(data?.format!=='lorekeep.library.v1'||!Array.isArray(data.entries)||!data.entries.length||data.entries.length>5000)
    throw Error('Choose a Lorekeep library file with 1 to 5,000 entries.');
  const entries=[],skipped=[];
  data.entries.forEach((v,i)=>{
    const valid=validRecord(v);
    if(valid&&(!v.link||index.has(v.link)))return entries.push(v);
    const name=typeof v?.link==='string'?v.link:typeof v?.name==='string'?v.name:'';
    skipped.push({row:i+1,name:name.slice(0,210),reason:valid?'Bookmark unavailable':'Invalid or unsupported entry'});
  });
  return {entries,skipped};
}
function reviewImport(parent,{entries,skipped}){
  const review=document.createElement('dialog');
  review.className='character-builder lk-intake';
  review.setAttribute('aria-label','Review library import');
  review.innerHTML=`<header><div><small>Private library</small><h3>Review library import</h3></div></header>
    <div class="li-content">
      <p>${format(entries.length)} available · ${format(skipped.length)} skipped. Keep the original file to recover missing rules in a compatible version.</p>
      <div class="li-unresolved">${skipped.map(v=>`<p class="lk-tip">${v.row}. ${h(v.name)} · ${h(v.reason)}</p>`).join('')}</div>
    </div>
    <footer><button type="button" value="cancel">${entries.length?'Cancel':'Close'}</button>
      ${entries.length?'<button type="button" class="cb-primary" value="import">Import available entries</button>':''}</footer>`;
  parent.append(review);
  review.onkeydown=e=>e.stopPropagation();
  review.onclick=e=>{e.stopPropagation();if(e.target.matches('button'))review.close(e.target.value);};
  return new Promise(resolve=>{
    review.onclose=()=>{review.remove();resolve(review.returnValue==='import');};
    review.showModal();
  });
}

export function openLibrary({request,campaignId,player=false,sheet,builder,standalone=false,current=()=>true,onUse}){
  if(document.querySelector('dialog.lk-library[open]'))return;
  const index=indexLibrary(),full=[...index.values()];
  const own=templatesOf(sheet).map(copiedEntry);
  const picks=sheetSelections(sheet,index);
  // From sheet keeps concrete copies as well as direct links to the build.
  own.unshift(...picks.matched.filter(e=>['Class','Subclass','Background','Species','Feat'].includes(e.kind)));
  const draft=builder||draftFrom(sheet);
  const scope=player?{}:{campaignId};
  let tab='all',filters=defaultFilters(),page=0,selected='',matches=[],busy=false,loading=true;
  let shelves,detail,awaitingShare=false,advanced=false,refreshId=0;
  let cache={mine:[],table:[],inbox:[]},savedIds={mine:new Set(),table:new Set()};
  const dialog=document.createElement('dialog');
  dialog.className='character-builder lk-library';
  dialog.setAttribute('aria-label','Rules library');
  dialog.innerHTML=`<header class="lk-top"><div>${icon('BookOpen',23)}<div><b>Rules library</b><small>${h(draft.name||'New character')}</small></div></div>
    <div>${button('brew','Create','Plus','','lk-new')+button('beyond','D&D Beyond','Link','','lk-intake-trigger')+button('reload','Refresh','RefreshCw','','lk-dim')}${button('close','Close','X','','lk-close')}</div></header>
    <div class="lk-panes">
      <nav aria-label="Library sections"></nav>
      <section class="lk-picker">
        <div class="lk-find"><label>${icon('Search',18)}<input type="search" placeholder="Search names, effects or sources" aria-label="Search library" maxlength="160" autocomplete="off"></label>
          ${button('filter','Filters','Settings2')}</div>
        <div class="lk-selectors"></div><div class="lk-intro"></div>
        <div class="lk-results" aria-label="Library results"></div><div class="lk-pages"></div>
      </section>
      <section class="lk-reader" aria-label="Option details"></section>
    </div>
    <footer><span role="status" aria-live="polite"></span><div class="lk-io"></div></footer>
    <input type="file" accept=".json,application/json" hidden>`;
  document.body.append(dialog);
  const el=sel=>dialog.querySelector(sel);
  const nav=el('nav'),q=el('input[type=search]'),reader=el('.lk-reader'),results=el('.lk-results'),status=el('[role=status]');
  const check=()=>dialog.open&&dialog.isConnected&&current();
  const tell=(text,bad=false)=>{status.textContent=text;status.classList.toggle('error',bad);};
  function setShelves(next){
    shelves=next;
    for(const k of ['mine','table']){
      cache[k]=next[k].entries.map(v=>shelfEntry(v,index));
      savedIds[k]=new Set(cache[k].map(e=>e.id));
    }
    cache.inbox=(next.inbox?.entries||[]).map(proposal=>({...shelfEntry(proposal.entry,index),proposal}));
  }
  const list=k=>k==='all'?full:k==='sheet'?own:cache[k];
  const has=(k,id)=>savedIds[k].has(id);
  const selectedRecord=entry=>entry.brew||entry.value||{link:entry.id};
  function menu(){
    const inventory=list(tab);
    const tabs=Object.entries(sections).filter(([id])=>!standalone||id!=='sheet');
    if(shelves?.inbox)tabs.push(['inbox',[(shelves.canShare?'For review':'Sent to DMs')+(cache.inbox.length?' ('+cache.inbox.length+')':''),'ScrollText']]);
    nav.innerHTML=`<div class="lk-tabs">${tabs.map(([id,[title,glyph]])=>button('tab',title,glyph,id,id===tab?'active':'')).join('')}</div>
      <div class="lk-types"><small>Browse</small>${['',...Object.keys(names)].map(k=>{
        const count=k?inventory.filter(row=>row.kind===k).length:inventory.length;
        return k&&count===0?'':`<button type="button" data-lib="kind" data-key="${h(k)}" class="${filters.kind===k?'active':''}">${icon(kinds[k]||'Layers',15)}
          <span>${h(names[k]||'Everything')}</span><em>${format(count)}</em></button>`;
      }).join('')}</div>`;
    for(const node of nav.querySelectorAll('button'))node.setAttribute('aria-pressed',String(node.classList.contains('active')));
    el('.lk-io').innerHTML=tab==='mine'?button('import','Import','Upload')+button('export','Export','Download','','',!shelves?.mine.entries.length):
      tab==='table'&&shelves?.canShare?button('exportTable','Export shared','Download','','',!shelves.table.entries.length):'';
  }
  function filterPanel(){
    const {kind}=filters;
    const field=(k,title,values)=>`<select aria-label="${h(title)}" data-filter="${k}">${option('',title,filters[k])}${values.map(v=>Array.isArray(v)?option(v[0],v[1],filters[k]):option(v,v,filters[k])).join('')}</select>`;
    const sources=[...new Set(list(tab).filter(e=>!kind||e.kind===kind).map(e=>e.source).filter(Boolean))].sort();
    const scopes=[['all','All options'],['starter','Starter & free options'],['open','Open rules']];
    if(Array.isArray(draft.settings.sources))scopes.push(['selected','My source selection']);
    el('.lk-selectors').innerHTML=!advanced?'':[
      field('year','Both editions',[[24,'2024'],[14,'2014']]),
      field('source','All books',sources),
      tab==='all'?field('sources','Source group',scopes):'',
      !kind||['Class','Subclass','Spell'].includes(kind)?field('caster','Any class',classes):'',
      kind==='Spell'?field('level','Any level',Array.from({length:10},(_,i)=>[i,i?'Level '+i:'Cantrips']))+
        field('school','All schools',['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation']):'',
      kind==='Equipment'?field('magic','All equipment',[['yes','Magic items'],['no','Nonmagical']])+field('rarity','All rarities',rarities):'',
      button('clear','Clear filters','X','','cb-link')
    ].join('');
    const filter=el('[data-lib=filter]');
    const count=Object.keys(filters).filter(k=>k!=='q'&&k!=='kind'&&filters[k]!==defaultFilters()[k]).length;
    filter.setAttribute('aria-expanded',String(advanced));
    filter.innerHTML=icon('Settings2',15)+'Filters'+(count?' ('+count+')':'');
  }
  function show(entry,focus=false,keep=false){
    const previous=reader.scrollTop;
    detail=entry;
    selected=entry?rowKey(entry):'';
    for(const b of results.querySelectorAll('button[data-key]'))b.setAttribute('aria-pressed',String(b.dataset.key===selected));
    if(!entry){
      reader.innerHTML=`<div class="lk-blank">${icon('BookOpen',34)}<b>Pick an entry</b><p>Read its rules or add it to your character.</p></div>`;
      dialog.classList.remove('lk-detail-open');return;
    }
    const pending=entry.proposal;
    const info=entry.unavailable?{facts:[],sections:[],text:pending?'This entry cannot be opened here. You can still remove the proposal.':tab==='mine'?
      'This rule cannot be opened here. Export your saved list to keep a copy before removing it.':
      'This rule cannot be opened here. A DM can stop sharing it.'}:describeEntry(entry);
    const id=entry.id,isMine=has('mine',id),shared=has('table',id);
    const controls=[];
    if(pending){
      if(shelves.canShare){
        if(!entry.unavailable)controls.push(button('saveProposal',isMine?'Already saved':'Save privately','Star','','',isMine),
          button('shareProposal',shared?'Already shared':'Share at table','Users','','',shared));
        controls.push(button('decline','Decline','X'));
      }else controls.push(button('withdraw','Withdraw','X'));
    }else if(entry.unavailable){
      if(tab==='mine')controls.push(button('unsave','Remove from Saved','X'));
      else if(shelves?.canShare)controls.push(button('unshare','Stop sharing','Users'));
    }else{
      if(shelves)controls.push(button(isMine?'unsave':'save',isMine?'Saved':'Save','Star','',isMine?'cb-selected':''));
      if(shelves?.canShare)controls.push(button(shared?'unshare':'share',shared?'Stop sharing':'Share at table','Users','','cb-small'));
      if(tab==='mine'&&shelves?.inbox&&!shelves.canShare){
        const sent=cache.inbox.some(v=>v.id===id);
        controls.push(button('propose',sent?'Sent to DMs':'Send to DMs','ArrowUpRight','','',sent));
      }
    }
    const reusable=entry.brew||entry.value&&!entry.value.meta.catalog;
    if(!pending&&shelves&&reusable){
      if(isMine)controls.push(button('editBrew','Edit saved','Pencil'));
      controls.push(button('copyBrew','Make a copy','Copy'));
    }
    const direct=!builder&&!standalone&&(entry.value||entry.gear);
    const choices=entry.unavailable||pending?[]:possibleActions(draft,entry);
    const commands=choices.filter(a=>a.apply).length?choices.map((a,i)=>a.apply?button('use',
        standalone?'New character · '+a.label:!builder&&!direct?'Manage · '+a.label:a.label,'Plus',i,'cb-primary'):'').join(''):box(choices[0]?.reason);
    reader.innerHTML=`<div class="lk-detail-head">${button('back','Back to results','ArrowLeft','','lk-back cb-link')}
        <div class="lk-tags">${tag(entry.kind)}${entry.year?tag('20'+entry.year):''}${entry.brew||entry.value?.meta.book==='Homebrew'?tag('Homebrew'):entry.value?tag('Sheet copy'):''}${shared?tag('Shared'):''}</div>
        ${pending?`<div class="lk-review-source">${shelves.canShare?'Proposed by '+h(pending.name):'Awaiting DM review'} · ${h(shelves.inbox.campaign)}</div>`:''}
        <h2 tabindex="-1">${h(entry.name)}</h2><p>${h(entry.detail)}</p><small>${h(entry.source)}</small>
        <div class="lk-buttons">${controls.join('')}</div></div>
      <div class="lk-detail-body">
        ${awaitingShare===id?`<div class="lk-confirm"><b>Share ${h(entry.name)} with the campaign?</b>
          <p>Every player can read this entry and keep copies on their sheets. Review the description first.</p>
          <div class="lk-buttons">${button('publish','Share this entry','Users','','cb-primary')}${button('noShare','Cancel')}</div></div>`:''}
        ${commands?`<div class="lk-apply">${commands}</div>`:''}
        ${entry.brew?box('This rule is copied into Manage. Review the build and save to apply its level grants.'):''}
        ${entry.value?box('This copy starts unused. Personal notes, current charges, quantities and character links are left behind.'):''}
        ${entryBody(info)}
      </div>`;
    revealRules(reader);
    reader.scrollTop=keep?previous:0;
    if(focus){
      dialog.classList.add('lk-detail-open');
      if(matchMedia('(max-width:760px)').matches)reader.querySelector('h2').focus({preventScroll:true});
    }
  }
  function update(reset=true,retain=false){
    if(reset)page=0;
    const source=filters.sources==='selected'?draft.settings.sources:filters.sources||'all';
    matches=searchLibrary(list(tab),{...filters,sources:source});
    const term=normalize(filters.q);
    if(term){
      const rank=v=>{const t=normalize(v.name);return t===term?0:t.startsWith(term)?1:t.includes(term)?2:3;};
      matches=matches.map(row=>({row,rank:rank(row)})).sort((a,b)=>a.rank-b.rank).map(v=>v.row);
    }
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));page=Math.min(pages-1,Math.max(0,page));
    const visible=matches.slice(page*pageSize,(page+1)*pageSize);
    const more=tab==='inbox'?button('reload','Refresh','RefreshCw','','cb-link'):!matches.some(e=>!e.unavailable)?'':tab!=='mine'?button('saveMatches','Save results','Star','','cb-link',!shelves):
      shelves?.canShare?button('shareMatches','Choose to share','Users','','cb-link'):'';
    el('.lk-intro').innerHTML=`<b>${format(matches.length)} ${matches.length===1?'result':'results'}</b>${more}`;
    el('.lk-pages').innerHTML=pages>1?button('prev','Previous','ChevronLeft','','cb-link',page===0)+
      `<span>${page+1} / ${pages}</span>`+button('next','Next','ChevronRight','','cb-link',page===pages-1):'';
    const currentScroll=results.scrollTop;
    const empty=tab==='inbox'?(shelves?.canShare?'Players can send individual saved entries here for review.':'Choose an entry in Saved and select Send to DMs. Pending proposals appear here.'):placeholder[tab];
    results.innerHTML=visible.map(e=>`<button type="button" data-lib="row" data-key="${h(rowKey(e))}">
      <i>${icon(kinds[e.kind]||'BookOpen',19)}</i><span><b>${h(e.name)}</b><small>${h(infoLine(e))}</small></span>
      ${has('mine',e.id)?icon('Star',14):''}${e.year?`<em>20${e.year}</em>`:''}</button>`).join('')||
      `<div class="lk-blank">${icon('Search',25)}<b>${loading&&['mine','table'].includes(tab)?'Opening library…':'No matching entries'}</b>
      <p>${h(!list(tab).length?empty:'Try another name or remove a filter.')}</p>${button('reset','Show all','RefreshCw','','cb-link')}</div>`;
    results.scrollTop=retain?currentScroll:0;
    if(!retain)awaitingShare=false;
    show(retain&&visible.find(e=>rowKey(e)===selected)||visible[0],false,retain);
  }
  const infoLine=e=>[e.proposal&&shelves.canShare&&'From '+e.proposal.name,e.kind,e.detail||e.source].filter(Boolean).join(' · ');
  function refreshView(){menu();filterPanel();update(false,true);}
  function reset(nextTab,kind='',search=''){
    tab=nextTab;filters={...defaultFilters(),kind,q:search};q.value=search;
    dialog.classList.remove('lk-detail-open');menu();filterPanel();update();
    nav.querySelector('[data-lib=kind].active')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  const read=()=>request('/api/sheet/library','POST',{...scope,action:'read',inbox:true});
  async function reload(){
    if(!check()||busy)return;
    loading=true;
    const token=++refreshId;
    try{
      const data=await read();
      if(token!==refreshId)return;
      setShelves(data);
      if(check())tell(shelves.canShare?'Saved entries are private until you share a copy.':'Saved entries are private to your seat.');
    }catch(error){tell('Browse rules offline. Saved entries unavailable. '+error.message,true);}
    finally{if(token===refreshId){loading=false;if(check())refreshView();}}
  }
  async function submit(command){
    if(!shelves||loading)throw Error('Refresh the library before saving.');
    try{
      setShelves(await request('/api/sheet/library','POST',{...scope,...command}));
    }catch(error){
      try{setShelves(await read());}catch{}
      throw error;
    }finally{
      awaitingShare=false;if(check())refreshView();
    }
  }
  function change(action,shared,payload){
    const version=(shared?shelves?.table:shelves?.mine)?.version;
    return submit({action,version,shared,inbox:true,...payload});
  }
  async function review(action,entry){
    if(!shelves?.inbox||loading)throw Error('Refresh the library before reviewing.');
    const before=shelves,record=entry.proposal?.entry||selectedRecord(entry);
    const body=entry.unavailable?'':entryBody(describeEntry(entry));
    if(!await proposalPreview(dialog,action,before.inbox,entry,record,body)||!check())return;
    if(shelves!==before||entry!==detail)throw Error('Review the current entry again.');
    const confirm=before.inbox.context;
    if(action==='propose'){
      await submit({action,confirm,key:entry.id,version:before.mine.version});
      tell('Sent this entry to the campaign’s DMs. You can withdraw it in Sent to DMs.');
    }else{
      const proposal=entry.proposal.id;
      if(action==='decline'||action==='withdraw'){
        await submit({action,confirm,proposal});
        tell(action==='decline'?'Proposal declined.':'Proposal withdrawn.');
      }else{
        const shared=action==='shareProposal';
        await submit({action:'approve',confirm,proposal,shared,version:(shared?before.table:before.mine).version});
        tell(shared?'Shared at this table. Proposal closed.':'Saved to your private library. Proposal closed.');
      }
      if(check())back();
    }
  }
  async function add(shared,entries){
    await change('add',shared,{entries});
    tell(shared?'Shared at this table.':entries.length===1?'Saved to your library.':'Saved '+entries.length+' entries to your library.');
  }
  function download(shared=false){
    if(shared&&!shelves?.canShare)return;
    const contents=JSON.stringify({format:'lorekeep.library.v1',entries:(shared?shelves.table:shelves.mine).entries});
    const url=URL.createObjectURL(new Blob([contents],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download=shared?'Lorekeep-shared-rules.json':'Lorekeep-library.json';dialog.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    tell(shared?'Exported this campaign’s shared rules.':'Exported your saved options. This file may include private descriptions.');
  }
  async function ingest(file){
    if(!file)return;
    if(file.size>5*1024*1024)throw Error('Choose a Lorekeep library file under 5 MB.');
    let data;
    try{data=JSON.parse(await file.text());}catch{throw Error('Choose a valid Lorekeep library file.');}
    if(!check())return;
    const report=readLibraryFile(data,index);
    if(report.skipped.length&&!await reviewImport(dialog,report))return;
    if(check()&&report.entries.length)await add(false,report.entries);
  }
  async function run(fn){
    if(!check()||busy)return;
    busy=true;dialog.setAttribute('aria-busy','true');
    try{await fn();}catch(err){tell(err.message||'Unable to complete that action.',true);}
    finally{busy=false;dialog.removeAttribute('aria-busy');}
  }
  function back(){
    dialog.classList.remove('lk-detail-open');
    [...results.querySelectorAll('button')].find(btn=>btn.dataset.key===selected)?.focus({preventScroll:true});
  }
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('toggle',e=>{if(e.target.open)revealRules(e.target);},true);
  dialog.addEventListener('cancel',e=>{
    if(dialog.classList.contains('lk-detail-open')&&matchMedia('(max-width:760px)').matches){e.preventDefault();back();}
  });
  dialog.addEventListener('input',e=>{if(e.target===q){filters.q=q.value;update();}});
  dialog.addEventListener('change',e=>{
    const f=e.target.dataset.filter;
    if(f){filters[f]=e.target.value;filterPanel();update();}
    if(e.target.type==='file'){const file=e.target.files[0];e.target.value='';run(()=>ingest(file));}
  });
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button[data-lib]');
    if(!b||b.disabled)return;
    e.stopPropagation();
    const {lib:act,key}=b.dataset;
    if(act==='close')return dialog.close();
    if(act==='reload')return reload();
    if(busy||!check())return;
    if(act==='row'){awaitingShare=false;return show(matches.find(v=>rowKey(v)===key),true);}
    if(act==='tab'){reset(key);if(key==='inbox')reload();return;}
    if(act==='kind')return reset(tab,key,q.value);
    if(act==='reset')return reset('all');
    if(act==='back')return back();
    if(act==='prev'||act==='next'){page+=act==='prev'?-1:1;return update(false);}
    if(act==='filter'){advanced=!advanced;return filterPanel();}
    if(act==='clear')return reset(tab,filters.kind);
    if(act==='beyond'||tab!=='inbox'&&(act==='saveMatches'||act==='shareMatches'&&shelves?.canShare)){
      if(!shelves||loading)return tell('Refresh the library before collecting options.',true);
      const share=act==='shareMatches',target=share?'table':'mine';
      return intakeDialog({parent:dialog,index,saved:savedIds[target],share,request,active:check,review:act!=='beyond'?matches.filter(e=>!e.unavailable):null,
        commit:async entries=>{await add(share,entries);if(check())reset(target);}});
    }
    if(['brew','editBrew','copyBrew'].includes(act)){
      if(!shelves||loading)return tell('Refresh the library before creating a rule.',true);
      const edit=act==='editBrew',entry=act==='brew'?null:detail;
      const original=entry&&(entry.brew||entry.value);
      const before=shelves.mine.version;
      return run(async()=>{
        const {brewEditor}=await import('./brew-editor.mjs');
        if(!check())return;
        brewEditor({parent:dialog,active:check,edit,original,commit:async value=>{
          if(!check())throw Error('Reopen the library before saving.');
          if(edit&&before!==shelves.mine.version)throw Error('This saved list changed. Reopen the entry to edit the latest copy.');
          const id=recordId(value);
          if(!edit&&has('mine',id))throw Error('You already saved this version. Change the name or a rule first.');
          if(edit)await change('replace',false,{keys:[entry.id],entries:[value]});else await add(false,[value]);
          if(!check())return;
          const row=cache.mine.find(v=>v.id===id);
          if(!row)return;
          reset('mine',row.kind,row.name);
          const ix=matches.indexOf(row);
          if(ix>=0){page=Math.floor(ix/pageSize);update(false);}
          show(row,true);
          tell(edit?'Saved rule updated. Existing sheets and shared copies are unchanged.':'Created '+row.name+' in Saved.');
        }});
      });
    }
    if(act==='import')return el('input[type=file]').click();
    if(act==='export')return download();
    if(act==='exportTable')return download(true);
    const entry=detail;
    if(!entry)return;
    if(act==='propose'&&tab==='mine'&&!shelves?.canShare||entry.proposal&&['decline','withdraw','shareProposal','saveProposal'].includes(act))
      return run(()=>review(act,entry));
    if(entry.proposal)return;
    return run(async()=>{
      if(act==='use'){
        const finished=await onUse(entry,+key);
        if(finished!==false)dialog.close();else tell(entry.name+' added to your sheet.');
      }else if(act==='save'||act==='publish')await add(act==='publish',[selectedRecord(entry)]);
      else if(act==='share'||act==='noShare'){awaitingShare=act==='share'?entry.id:false;show(entry);}
      else if(act==='unsave'||act==='unshare'){
        const shared=act==='unshare';
        await change('remove',shared,{keys:[entry.id]});
        tell(shared?'Sharing stopped. Copies already added to sheets are unchanged.':'Removed from your saved list.');
      }
    });
  });
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  try{dialog.showModal();reset('all');q.focus();reload();}catch(e){dialog.remove();throw e;}
  return dialog;
}
