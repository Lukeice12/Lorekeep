// Loaded on the first Extras interaction in this sheet. The server sends a
// role-specific reference index. Campaign NPCs never enter this component.
import {h,icon} from './shared.mjs';
import {portrait} from './interiors/people.mjs';
import {panel} from './hero-editor.mjs';
import {roll,rollText} from './hero-sheet.mjs';
import {signed} from './dice-model.mjs';
import {companionHp,shapeState,creatureKinds} from './companion-rules.mjs';
import {formView,creatureIndex,availableCreatures,companionStats,createCard,creatureCR,creatureRolls,editionOf,
  preferredYear,profileOf,shapeAvailability} from './companion-profiles.mjs';

const abilities=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
const words=values=>h(values.filter(Boolean).join(' · '));
const full=value=>value[0].toUpperCase()+value.slice(1);
const notes=(s,text)=>text?`<section class="hd-section"><h3>Notes</h3><p>${rollText({e:s},'Creature',text)}</p></section>`:'';
const label=p=>words([p.size,p.family,creatureCR(p),editionOf(p)]);
const tool=(op,row,text,primary=false)=>`<button type="button" class="${primary?'hd-primary':''}" data-hero="companionPlay" data-row="${row}" data-value="${op}">${text}</button>`;
const tag=(name,value)=>`<div><small>${h(name)}</small><b>${h(value)}</b></div>`;
function profileHeader(p){
  return `<div class="cp-title">${portrait(p)}<div><strong>${h(p.name)}</strong><small>${label(p)}</small></div></div>`;
}
function statBlock(sheet,p,kind,preview=false){
  const stats=companionStats(sheet,p,kind),ctx={e:sheet,preview};
  const check=(name,n)=>preview?`<span>${h(signed(n))}</span>`:roll(ctx,p.name+' · '+name,n);
  const matrix=stats.scores.map((n,i)=>`<div><b>${abilities[i].slice(0,3).toUpperCase()}</b>
    <strong>${n}</strong>${check(abilities[i]+' check',stats.checks[i])}${check(abilities[i]+' save',stats.saves[i])}</div>`).join('');
  const skills=Object.entries(stats.trained).map(([skill,v])=>`<span>${h(full(skill))} ${check(skill,v)}</span>`).join('');
  const features=p.features.map(([label,entries])=>`<section class="cp-rules"><h3>${h(label)}</h3>`+
    entries.map(([name,desc])=>{
      const {hit,dice=[]}=creatureRolls(desc,stats);
      const title=p.name+' · '+name;
      const buttons=(hit==null?'':roll(ctx,title+' to hit',hit,dice[0],name))+
        dice.map((v,i)=>roll(ctx,title+(i?' · '+(i+1):''),v)).join('');
      return `<div><b>${h(name)}</b>${!preview&&buttons?`<div class="cp-dice">${buttons}</div>`:''}<p>${h(desc)}</p></div>`;
    }).join('')+'</section>').join('');
  return `<div class="cp-stats">
    <div class="cp-scores"><div><b>Stat</b><strong>Score</strong><span>Check</span><span>Save</span></div>${matrix}</div>
    <div class="cp-checks"><span>Initiative ${check('Initiative',stats.initiative)}</span>${skills}<span>Passive Perception <b>${stats.passive}</b></span></div>
    ${p.info.map(([k,v])=>`<p><b>${h(k)}</b> ${h(v)}</p>`).join('')}
    ${stats.commands?`<p class="cp-callout">${h(stats.commands)}</p>`:''}
    ${stats.bonus?`<p class="cp-callout">Ranger proficiency (${signed(stats.bonus)}) is included in AC, trained checks, saves and attack and damage buttons.</p>`:''}
    ${features}
    <small class="cp-cite">${words([p.source||(p.page?'System Reference Document 5.2.1':!p.edition&&!p.homebrew?'System Reference Document 5.1':''),
      p.page?'Page '+p.page:'',!p.source&&!p.page?p.caption:''])}</small>
  </div>`;
}

function creaturePage(book,{sheet,actor},row){
  const c=sheet.details?.companions?.[row];
  if(!c)return;
  const p=profileOf(book,sheet,c),kind=c.kind;
  const {hp,max}=companionHp(c,p),wild=kind==='Wild Shape',temp=wild&&c.formMode==='temporary';
  const pool=actor||sheet.resources||sheet.vitals||{},stats=p&&companionStats(sheet,p,kind);
  const shownHp=temp?(pool.hp??sheet.maxHp??'—')+' + '+(pool.temporary||0)+' temp':max?hp+' / '+max:c.hp||'—';
  let action='';
  if(wild){
    const {cost,error,rule}=shapeAvailability(sheet,p),left=shapeState(sheet).left;
    const message=c.active?(temp?'Use the character’s HP controls while transformed.':'The top of your sheet now tracks this form. Damage uses temporary HP first. Excess damage carries over to the Druid.'):
      error||((rule.unlimited?'Unlimited uses':left+' left · Costs '+cost)+(rule.temporary?' · Grants '+rule.temporary+' temporary HP':' · Separate form HP'));
    action=`<div class="cp-wild"><b>${c.active?'Active form':'Wild Shape'}</b><small>${h(message)}</small>
        ${c.active?tool('dismiss',row,'Leave form',true):!error?tool('assume',row,'Take form',true):''}</div>`;
  }
  const health=max&&!temp&&(!wild||c.active)?`<div class="cp-health">
    <input type="number" aria-label="Creature HP change" min="1" max="999999" step="1" inputmode="numeric" placeholder="HP" data-creature-amount>
    ${tool('heal',row,'Heal')+tool('damage',row,'Damage')}</div>`:'';
  const edit=c.active?'':`<button type="button" data-hero="companionEdit" data-row="${row}">${icon('Pencil',13)}Manage</button>`;
  return {title:c.name,body:`<div class="hd-intro"><b>${h(kind||'Companion')}</b>${edit}</div>
    ${p?profileHeader(p):`<p>${words([c.species,c.size])}</p>`}
    <div class="cp-values">${tag('Armor Class',c.armor||stats?.ac||'—')+tag(temp?'Character HP':'Hit Points',shownHp)}</div>
    ${health}${action}
    ${c.speed||p?.speed?`<p><b>Speed</b> ${h(c.speed||p.speed)}</p>`:''}
    ${notes(sheet,c.notes)}${p?statBlock(sheet,p,kind):''}`};
}

const options=(items,current)=>items.map(item=>{
  const [v,label]=Array.isArray(item)?item:[item,item];
  return `<option value="${h(v)}"${v===current?' selected':''}>${h(label)}</option>`;
}).join('');
const select=(key,name,list,value)=>`<label>${name}<select name="${key}">${options(list,value)}</select></label>`;
const field=(key,label,value,max=120,attrs='')=>`<label>${label}<input name="${key}" maxlength="${max}" value="${h(value??'')}" ${attrs}></label>`;
const box=c=>`<label>Notes<textarea name="notes" rows="3" maxlength="2000" placeholder="Commands, appearance or a special bond">${h(c.notes||'')}</textarea></label>`;
function editCard(book,model,send,row,kind){
  const old=model.sheet.details?.companions?.[row],c=old||{kind,hp:'1',maxHp:'1'};
  const p=profileOf(book,model.sheet,c);
  const {hp,max}=companionHp(c,p);
  const kinds=c.kind&&!creatureKinds.includes(c.kind)?[c.kind,...creatureKinds]:creatureKinds;
  const window=panel(old?'Manage creature':'Custom creature',`
    ${p?profileHeader(p):''}
    ${select('kind','Category',kinds,c.kind)}
    ${field('name','Name',c.name,120,'required autofocus')}
    <div class="hc-grid">${field('species','Creature type',c.species,120,c.profileKey?'readonly':'')}${field('size','Size',c.size,40)}
    ${field('armor','Armor Class',c.armor,20)}${field('speed','Speed',c.speed)}
    ${field('hp','Current HP',hp??c.hp,30,'inputmode="numeric"')+field('maxHp','Maximum HP',max||'',6,'inputmode="numeric"')}</div>
    ${box(c)}
    ${p?`<button type="button" data-creature-reset>Restore ${h(p.name)} stats</button>`:''}
    ${old?`<button type="button" data-creature-delete>Remove from sheet</button>
      <div class="hc-line" hidden data-creature-confirm>Remove ${h(c.name)}?
        <button type="button" class="hc-main">Yes, remove</button></div>`:''}`,old?'Save changes':'Add creature');
  const {form}=window;
  const reset=form.querySelector('[data-creature-reset]');
  if(reset)reset.onclick=()=>{
    const restored=createCard(model.sheet,p,form.elements.kind.value);
    for(const k of ['species','size','armor','speed','hp','maxHp'])form.elements[k].value=restored[k];
  };
  const remove=form.querySelector('[data-creature-delete]'),confirm=form.querySelector('[data-creature-confirm]');
  if(remove)remove.onclick=()=>{remove.hidden=true;confirm.hidden=false;confirm.querySelector('button').focus();};
  if(confirm)confirm.querySelector('button').onclick=()=>window.submit(()=>send({action:'companion',op:'remove',row},model,true));
  form.onsubmit=event=>{
    event.preventDefault();
    const value=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]).filter(([,v])=>v));
    if(c.profileKey)value.profileKey=c.profileKey;
    window.submit(()=>send({action:'companion',row,op:'save',value},model,true));
  };
}

function browse(book,model,send,defaultKind,player){
  const sheet=model.sheet,{choices,rule}=shapeState(sheet);
  const year=preferredYear(sheet),pageSize=24;
  let page=0,selected,results=[],lastDefault='';
  const window=panel('Add creature',`<div class="cp-tools">
      ${select('kind','Category',creatureKinds,defaultKind)}
      <label>Find a creature<input type="search" autocapitalize="off" name="query" placeholder="Try owl or darkvision" autocomplete="off"></label>
      <button type="button" data-creature-custom>${icon('Plus',15)}Custom</button></div>
    <div class="cp-filters">
      ${select('year','Rules',[['','All editions'],'2024','2014','House rules'],year)}
      ${select('move','Movement',[['','Any'],...['climb','burrow','fly','hover','swim','walk'].map(m=>[m,full(m)])])}
      ${select('cr','Max CR',[['','Any CR'],['0','0'],['0.125','⅛'],['0.25','¼'],['0.5','½'],...[1,2,3,4,5,6,8,10,12,15,20,25,30].map(String)])}
      ${select('slot','Spell level',[['','Base'],...'23456789'.split('')])}
    </div>
    <div class="cp-toggle"><label class="hc-check"><input name="all" type="checkbox">Show all available creatures</label>
      <label class="hc-check"><input name="known" type="checkbox">Known forms only</label></div>
    <div class="cp-columns"><div class="cp-browse">
      <div class="cp-count"><b aria-live="polite"></b><span></span></div>
      <div class="cp-list" aria-label="Creature results"></div>
      <small class="cp-guide"></small>
    </div><div class="cp-preview" aria-label="Creature preview">
      <button type="button" class="cp-back">${icon('ChevronLeft',15)}Results</button>
      <div class="cp-summary"></div>
      <div class="cp-fields">${field('name','Creature name','',120,'required')}${box({})}</div>
      <div class="cp-details"></div>
    </div></div>`,'Add creature');
  const {form,dialog}=window,$=s=>form.querySelector(s),f=form.elements;
  dialog.classList.add('hc-creatures');
  const list=$('.cp-list'),preview=$('.cp-preview'),title=$('.cp-summary'),rules=$('.cp-details'),submit=$('[type=submit]');
  const back=()=>{dialog.classList.remove('cp-ready');submit.disabled=!selected;};
  function show(p,explicit){
    selected=p;
    const narrow=matchMedia('(max-width:740px)').matches;
    if(explicit&&narrow)dialog.classList.add('cp-ready');
    submit.disabled=!p;
    for(const button of list.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.key===p?.key));
    $('.cp-fields').hidden=!p;f.namedItem('name').disabled=!p;
    preview.scrollTop=0;
    if(!p){
      title.innerHTML='<p>Choose a creature to see its stats.</p>';
      rules.replaceChildren();
      return;
    }
    const name=f.namedItem('name');
    if(!name.value||name.value===lastDefault)name.value=p.name;
    lastDefault=p.name;
    const stats=companionStats(sheet,p,f.kind.value);
    title.innerHTML=profileHeader(p)+`<div class="cp-values">${tag('Armor Class',stats.ac)+tag('Hit Points',stats.temporary?stats.temporary+' temp':stats.maxHp)}</div>
      <p><b>Speed</b> ${h(p.speed)}</p>`;
    rules.innerHTML=statBlock(sheet,p,f.kind.value,true);
    if(explicit&&narrow)$('.cp-back').focus({preventScroll:true});
  }
  function search(restart=true){
    if(restart){page=0;back();}
    const kind=f.kind.value,wild=kind==='Wild Shape';
    f.known.closest('label').hidden=!wild||!choices.length;
    f.slot.closest('label').hidden=!['Summon','Mount','Companion','Other'].includes(kind)&&!f.all.checked;
    results=availableCreatures(book,sheet,{kind,year:f.year.value,query:f.query.value.trim(),move:f.move.value,cr:f.cr.value,
      slot:f.slot.value,all:f.all.checked,known:wild&&choices.length&&f.known.checked});
    const pages=Math.max(1,Math.ceil(results.length/pageSize));page=Math.max(0,Math.min(pages-1,page));
    $('.cp-count b').textContent=results.length+' '+(results.length===1?'creature':'creatures');
    $('.cp-count span').innerHTML=pages>1?`<button type="button" aria-label="Previous results" data-page="-1" ${page?'':'disabled'}>${icon('ChevronLeft',14)}</button>
      ${page+1} / ${pages}<button type="button" aria-label="Next results" data-page="1" ${page+1>=pages?'disabled':''}>${icon('ChevronRight',14)}</button>`:'';
    const visible=results.slice(page*pageSize,page*pageSize+pageSize);
    list.innerHTML=visible.map(p=>`<button type="button" data-key="${h(p.key)}" aria-pressed="false">${portrait(p)}
      <span><b>${h(p.name)}</b><small>${label(p)}</small></span>${icon('ChevronRight',14)}</button>`).join('')||
      `<p>No matching creatures.</p><button type="button" data-clear>Clear filters</button>`;
    $('.cp-guide').textContent=wild?rule.n<2?'Wild Shape starts at Druid level 2.':('Druid '+rule.n+' · CR '+rule.max+' or lower'+(rule.fly?'':' · No flying')+(rule.swim?'':' · No swimming')):
      player?'Your DM can add other creatures. Only you and the DMs can see these cards.':'Only the character owner and DMs can see these cards.';
    list.scrollTop=0;
    show(visible.find(p=>p.key===selected?.key)||visible[0],false);
  }
  form.addEventListener('input',event=>{
    if(event.target===f.query)search();
  });
  form.addEventListener('change',event=>{
    const target=event.target;
    if(!target.matches('select,input[type="checkbox"]'))return;
    if(target===f.kind){
      f.all.checked=f.known.checked=false;
      if(f.kind.value==='Wild Shape')f.year.value=rule.earlier?'2014':'2024';
    }
    if(target===f.all&&f.all.checked)f.known.checked=false;
    if(target===f.known&&f.known.checked)f.all.checked=false;
    search();
  });
  form.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if(d.key)show(results.find(p=>p.key===d.key),true);
    if(d.page){page+=Number(d.page);search(false);}
    if(d.clear!=null){
      for(const field of ['query','year','move','cr','slot'])f[field].value='';
      f.all.checked=f.known.checked=false;search();
    }
    if(d.creatureCustom!=null){
      dialog.close();editCard(book,model,send,-1,f.kind.value);
    }
    if(button.matches('.cp-back')){back();list.querySelector('[aria-pressed=true]')?.focus();}
  });
  form.onsubmit=event=>{
    event.preventDefault();
    if(!selected)return;
    if(matchMedia('(max-width:740px)').matches&&!dialog.classList.contains('cp-ready'))return show(selected,true);
    const value=createCard(sheet,selected,f.kind.value,f.namedItem('name').value.trim(),f.notes.value.trim());
    delete value.formMode;
    window.submit(()=>send({action:'companion',op:'save',row:-1,value},model,true));
  };
  search();f.query.focus({preventScroll:true});
}
export function companionView(profiles,player){
  const book=creatureIndex(profiles);
  return {show:sheet=>formView(sheet,book),detail:(model,row)=>creaturePage(book,model,row),
    edit:(model,send,row,kind)=>row===-1?browse(book,model,send,kind,player):editCard(book,model,send,row)};
}
