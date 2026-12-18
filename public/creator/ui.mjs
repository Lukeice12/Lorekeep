import {applyInBuilder} from './library-actions.mjs';
import {selectedSources,toggleSource} from './source-groups.mjs';
import {allocateOrigin} from './heritage.mjs';
import {backgrounds as originBooks} from './catalog.mjs';
import {workshop,craftItem,removeCreation} from './workbench.mjs';
import {revealRules} from './rules.mjs';
import {mountCatalog} from './catalog-browser.mjs';
import {h,icon} from '../shared.mjs';
import {checks,modifier} from '../sheet-details.mjs';
import {rollMode} from '../check-modes.mjs';
import {slotPools} from '../rest-rules.mjs';
import {editPortrait} from '../hero-editor.mjs';
import {mark} from '../beyond-sync.mjs';
import {portrait} from '../interiors/people.mjs';
import {castDice,signed} from '../dice-model.mjs';
import {core,stats,label,standardArray,suggested,xpLevel} from './catalog.mjs';
import {descriptors,totalLevel,many,magicLimits} from './choices.mjs';
import {bonusKey} from './feats.mjs';
import {derive,itemRule,buy,newItem,takePack} from './mechanics.mjs';
import {draftFrom,buildMark,rollStat,addClass,removeClass,changeEdition,setRules,selectSpecies,selectBackground,pruneChoices,suggest} from './draft.mjs';
import {inspectDraft} from './review.mjs';
import {catalogItem,entryFor} from './armory.mjs';
import {projectBuild} from './project.mjs';
import {button,sections,steps,row,field,badge,hint,statLine,glyphs} from './controls.mjs';
import {settingsView,backgroundView,speciesView,abilitiesView,reviewView} from './steps.mjs';
import {classView,spellList} from './class-view.mjs';
import {equipmentView,storeList,armoryFilters,equipmentPrice,bundleCount,updateBundles} from './equipment.mjs';

const screens=[settingsView,classView,backgroundView,speciesView,abilitiesView,equipmentView,reviewView];
const names=['Ilya Moss','Nera Vale','Arlen Voss','Corin Alder','Briar Wren','Tamsin Reed','Dara Flint','Orrin Thorne','Mira Fen','Caden Pike','Jasper Grey','Selene Ward'];
// Keep the native input mounted while derived totals change. Replacing a
// number input loses its caret, decimal separator and any pending minus sign.
function refreshAround(screen,html,input) {
  const next=document.createElement('template');
  next.innerHTML=html;
  const ref=next.content.querySelector('[data-field="'+CSS.escape(input.dataset.field)+'"]');
  const path=[];
  for (let a=input,b=ref;a!==screen;a=a.parentNode,b=b.parentNode) {
    if (!b||a.nodeName!==b.nodeName) {screen.replaceChildren(next.content);return;}
    path.push([a,b]);
  }
  for (const [a,b] of path) {
    while (a.previousSibling) a.previousSibling.remove();
    while (a.nextSibling) a.nextSibling.remove();
    while (b.previousSibling) a.before(b.parentNode.firstChild);
    while (b.nextSibling) a.after(b.parentNode.lastChild);
  }
}
function summary({b,r,sheet,issues,ui}) {
  const values=[['Heart','Max HP',b.classes.length?r.health.max:'—'],['Shield','AC',r.ac],['Footprints','Speed',r.speed+' ft.'],['Star','Proficiency',signed(r.pb)]];
  const important=issues.filter(i=>i.block);
  const links=important.length?important:issues;
  return `<section class="cb-summary">
    <small>Character preview</small>
    <h3 data-title>${h(b.name.trim()||'New adventurer')}</h3>
    ${hint([b.species,b.background].filter(Boolean).join(' · ')||'Choose your origin')}
    <div class="cb-party">${b.classes.map(c=>`<span>${icon(glyphs[c.name],15)}${c.name}<b>${c.level}</b></span>`).join('')}</div>
    <div class="cb-preview-grid">${values.map(([g,name,val])=>`<div><small>${icon(g,13)}${name}</small><b>${val}</b></div>`).join('')}</div>
    ${statLine(r)}
    ${r.spellStat!=null?hint('Spell attack '+signed(r.spellAttack)+' · Save DC '+r.spellDc):''}
    ${r.slots.length?`<div class="cb-slot-pips">${r.slots.map((value,i)=>`<span title="Level ${i+1} · ${value} slots"><b>${i+1}</b>${'<i></i>'.repeat(value)}</span>`).join('')}</div>`:''}
    ${b.settings.optional&&b.classes.length?button('suggest','Fill open choices','','cb-suggest','Sparkles','Suggest choices for empty fields and take missing starting packs'):''}
    </section>
    <section class="cb-todo">
    <div class="cb-heading"><h4>${important.length?'Required':'Review'}</h4>${badge(links.length||'Ready',links.length?'':'ready')}</div>
    ${links.slice(0,4).map(i=>button('step',i.text,i.section,'cb-task',i.block?'BadgeInfo':'ChevronRight')).join('')||
      hint('Ready to review and save.')}
    ${links.length>4?button('step','View all choices','Review','cb-link'):''}
    </section>`;
}
function printPage(ctx) {
  const s=projectBuild(ctx.b,ctx.sheet),d=s.details;
  const slots=slotPools(s).map(p=>(p.pact?'Pact ':'')+'Level '+p.level+' · '+(p.max-p.used)+'/'+p.max).join('    ');
  const rows=list=>list.map(x=>{
    const hit=x.hit??x.meta?.hit;
    const facts=[hit!=null?signed(hit)+' to hit':'',x.damage??x.meta?.damage,x.range??x.meta?.range,x.level!=null?x.level?'Level '+x.level:'Cantrip':'',
      x.prepared&&x.level?'Prepared':'',x.quantity!=null?'×'+x.quantity:'',x.equipped?'Equipped':'',x.attuned?'Attuned':'',
      x.max!=null?(x.max-(x.uses||0))+'/'+x.max+' remaining':'',x.notes,x.meta?.description].filter(Boolean);
    return `<p><b>${h(x.name)}</b> ${h(facts.join(' · '))}</p>`;
  }).join('');
  const effects=new Set();
  const checksList=Object.entries({...d.saves,...d.skills}).map(([k,v])=>{
    const score=s.scores[v.stat??checks.saves[k]??checks.skills[k]];
    const mode=rollMode(d,k);
    const flag=mode.badge==='normal'?'':mode.badge==='advantage'?'A':'D';
    if (flag) effects.add(flag+(mode.conditional?'*':''));
    return `<span>${h(label(k))} <b>${signed(modifier(score,s.proficiency,v))}${flag?' '+flag+(mode.conditional?'*':''):''}</b></span>`;
  }).join('');
  const legend=[...effects].map(k=>k+' '+(k[0]==='A'?'advantage':'disadvantage')+(k.endsWith('*')?' when applicable':''));
  const story={...ctx.b.story,gender:ctx.b.gender,lifestyle:ctx.b.lifestyle,organizations:ctx.b.organizations,enemies:ctx.b.enemies};
  return `<h1>${h(s.name)}</h1>${hint([s.classLevel,s.species,d.background].join(' · '))}
    <h3>AC ${s.ac} · Max HP ${s.maxHp} · ${h(s.speed)} · Initiative ${signed(s.initiativeBonus)} · Proficiency ${signed(s.proficiency)}</h3>
    ${statLine(ctx.r)}
    ${hint([d.hitDice,d.proficiencies,d.languages,d.defenses,d.senses].filter(Boolean).join(' · '))}
    <h2>Saving throws & skills</h2><div class="cb-print-checks">${checksList}</div>${hint(legend.join(' · '))}
    <h2>Actions</h2>${rows(s.attacks)}<h2>Features</h2>${rows(d.features)}
    ${d.spellbook.length?`<h2>Spells</h2>${hint([d.spellAttack!=null?'Attack '+signed(d.spellAttack):'',d.spellDc!=null?'DC '+d.spellDc:'',slots].filter(Boolean).join(' · '))}${rows(d.spellbook)}`:''}
    <h2>Inventory</h2>${rows(d.inventory)}${hint(Object.entries(d.coins).map(([k,n])=>n+' '+k.toUpperCase()).join(' · '))}
    ${Object.values(story).some(Boolean)?'<h2>Background</h2>':''}${Object.entries(story).filter(([,v])=>v).map(([k,v])=>`<p><b>${h(label(k))}</b> ${h(v)}</p>`).join('')}`;
}

export function openBuilder({sheet=null,actor=null,campaignId,player=false,request,after,current=()=>true,spells=false,section,fromLibrary}) {
  if (document.querySelector('.character-builder:not(.lk-library)[open]')) return;
  const dialog=document.createElement('dialog');
  dialog.className='character-builder';
  dialog.setAttribute('aria-label','Character builder');
  const expected=buildMark(sheet||{});
  let b=draftFrom(sheet),saving=false,active,lastChange='',prompt,portraitDraft;
  const initial=JSON.stringify(b),undo=[],redo=[];
  const ui={step:sheet?1:0,expanded:b.classes[0]?.name||'',magic:'',hp:false,addClass:false,
    spellSearch:'',spellLevel:'',spellSource:'',magicView:'available',gearView:'owned',...armoryFilters(),
    customItem:false,customName:'',rolled:[],nameIdeas:false};
  const destination=['settings','class','background','species','abilities','equipment'].indexOf(section);
  if (sheet&&destination>=0) ui.step=destination;
  if (spells) {
    const caster=b.classes.find(c=>magicLimits(b,c).prepared||magicLimits(b,c).cantrips);
    if (caster) ui.magic=ui.expanded=caster.name;
  }
  const find=s=>dialog.querySelector(s);
  document.body.append(dialog);
  dialog.innerHTML=`<div class="cb-shell"><header class="cb-top"><div class="cb-brand">${icon('BookOpen',21)}
    <div><b>Character builder</b><span>${sheet?'Manage character':'New character'}</span></div></div>
    <nav aria-label="Character steps"></nav><div class="cb-actions">
    ${button('library','Library','','cb-library-trigger','BookOpen','Browse rules and saved options')+button('undo','','','cb-icon','ArrowLeft','Undo last builder change')+button('redo','','','cb-icon','ArrowRight','Redo builder change')+
      button('close','','','cb-icon','X','Close character builder')}</div></header>
    <div class="cb-scroll"><div class="cb-layout"><div class="cb-main">
      <div class="cb-profile"><button type="button" class="cb-avatar" data-cb="picture" data-value="" aria-label="Change character portrait" title="Change portrait">
        <span>${sheet?portrait(sheet):icon('UserRound',31)}</span>${icon('ImagePlus',12)}</button>
        ${field('name','Character name',b.name,{max:250,placeholder:'Name your adventurer'})}
        ${button('names','Name ideas','','cb-link','Sparkles')}</div>
      <div class="cb-ideas" hidden></div><div class="cb-screen"></div></div>
      <aside class="cb-aside"></aside>
    </div></div>
    <div class="cb-error" role="alert" hidden></div><footer class="cb-bottom"></footer>
    <div class="cb-confirm" hidden></div></div><article class="cb-print"></article>`;
  const profile=find('[data-field=name]'),screen=find('.cb-screen'),scroller=find('.cb-scroll'),aside=find('.cb-aside'),nav=find('nav'),actions=find('.cb-bottom');
  const alert=find('.cb-error'),confirm=find('.cb-confirm');
  const close=()=>{if (dialog.open) dialog.close();dialog.remove();};
  function warn(message='') {alert.textContent=message;alert.hidden=!message;}
  function snapshot() {
    const r=derive(b,sheet||{});
    return {b,r,sheet:sheet||{},actor,ui,defs:descriptors(b),issues:inspectDraft(b,sheet||{},r),creating:!sheet};
  }
  function updateSummary() {
    active=snapshot();
    aside.innerHTML=summary(active);
    find('[data-cb=undo]').disabled=!undo.length;
    find('[data-cb=redo]').disabled=!redo.length;
    const issues=active.issues.filter(i=>i.block);
    nav.innerHTML=steps.map((text,i)=>`<button type="button" data-cb="step" data-value="${sections[i]}" ${i===ui.step?'aria-current="step"':''}>
      ${i===0?icon('Settings',14):''}${h(text)}${i===6?icon('ChevronRight',14):''}</button>`).join('');
    const last=ui.step===6;
    actions.innerHTML=button(ui.step?'prev':'close',ui.step?'Back':'Cancel','','cb-link',ui.step?'ChevronLeft':'')+
      `<span class="cb-state">${h(sheet?'Changes stay in Lorekeep':'Private until assigned or shared')}</span>`+
      (last?button('commit',sheet?'Save character':'Create character','','cb-primary','Check','',!!issues.length):
        (sheet?button('step','Review & save','Review','cb-light'):'')+button('next','Next · '+steps[ui.step+1].replace(/^\d\. /,''),'','cb-primary','ChevronRight'));
    return active;
  }
  function render(reset=false,focus='',editing=null) {
    const top=scroller.scrollTop;
    const open=reset?new Map():new Map([...screen.querySelectorAll('details[data-panel]')].map(e=>[e.dataset.panel,e.open]));
    if (profile.value!==b.name) profile.value=b.name;
    const ctx=updateSummary();
    ui.catalogViews?.clear();
    const body=screens[ui.step](ctx);
    if (editing) refreshAround(screen,body,editing);
    else screen.innerHTML=body;
    for (const el of screen.querySelectorAll('details[data-panel]')) if (open.has(el.dataset.panel)) el.open=open.get(el.dataset.panel);
    for (const panel of screen.querySelectorAll('details[open][data-panel]')) mountCatalog(ui,panel);
    revealRules(screen);
    if (focus) [...screen.querySelectorAll('[data-field]')].find(e=>e.dataset.field===focus)?.focus({preventScroll:true});
    scroller.scrollTop=reset?0:top;
    if (reset) nav.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'center'});
  }
  function change(fn,group='') {
    const before=JSON.stringify(b);
    fn();
    if (before!==JSON.stringify(b)) {
      if (!group||group!==lastChange) {
        undo.push(before);
        if (undo.length>24) undo.shift();
      }
      lastChange=group;
      redo.length=0;
    }
  }
  function ask(title,body,done,input=false,accept='Continue') {
    prompt={done,input};
    confirm.hidden=false;
    for (const el of confirm.parentElement.children) if (el!==confirm) el.inert=true;
    confirm.innerHTML=`<div role="alertdialog" aria-modal="true" aria-label="${h(title)}"><h3>${h(title)}</h3>
      ${hint(body)}${input?field('custom','Name','',{max:120}):''}
      ${row(button('dismiss','Cancel')+button('accept',accept,'','cb-primary'))}</div>`;
    confirm.querySelector(input?'input':'button')?.focus();
  }
  function dismiss() {
    prompt=null;confirm.hidden=true;confirm.replaceChildren();
    for (const el of confirm.parentElement.children) el.inert=false;
  }
  function cancel() {
    if (prompt) return dismiss();
    if (saving) return;
    if (initial===JSON.stringify(b)&&portraitDraft===undefined) return close();
    ask('Discard changes?','The current sheet will stay as it was when you opened the builder.',close,false,'Discard');
  }
  function go(step) {
    lastChange='';
    ui.step=Math.max(0,Math.min(steps.length-1,step));
    render(true);
    if (!ui.step&&!b.name) profile.focus();
  }
  function resetMagic() {ui.magicView='available';ui.spellSearch='';ui.spellLevel='';ui.spellSource='';}
  const cls=name=>b.classes.find(c=>c.name===name);
  function setField(key,value) {
    const [type,name,index]=key.split(':');
    if(key==='settings.customizeOrigin'){
      b.settings.customizeOrigin=value;
      if(!value){
        for(const k of Object.keys(b.picks))if(k.startsWith('species.swap.'))delete b.picks[k];
        if(!b.legacy)allocateOrigin(b,originBooks[b.background]);
      }
      return;
    }
    if(key==='settings.sources'||type==='source'){
      const prior=b.settings.sources;
      b.settings.sources=type==='source'?toggleSource(prior,name,value):value==='selected'?[...selectedSources(prior)]:value;
      ui.gearPage=0;ui.spellSource='';return;
    }
    if (type==='edition') {changeEdition(b,cls(name),value);ui.expanded=name;ui.spellLevel='';return;}
    if (key==='settings.rules') {setRules(b,value);return;}
    if (type==='level') {cls(name).level=+value;ui.expanded=name;ui.spellLevel='';return;}
    if (type==='subclass') {cls(name).subclass=value;return;}
    if (type==='assign') {
      const group=ui.rolled[name];
      if (value!=='') for (const r of group) if (r.ability===+value) delete r.ability;
      group[index].ability=value===''?null:+value;
      if (value!=='') b.base[+value]=group[index].total;
      return;
    }
    if (type==='view') {ui[name]=value;if(name.startsWith('gear'))ui.gearPage=0;return;}
    if (type==='roll') {if (value) b.hitRolls[name]=value;else delete b.hitRolls[name];return;}
    if (type==='item') {b.items[+name][index]=value;return;}
    if (type==='pick') {b.picks[name]=value?[value]:[];return;}
    if (type==='pickAt') {
      const values=b.picks[name]??=[];
      values[+index]=value;b.picks[name]=values.filter(Boolean);return;
    }
    if (key==='species') {selectSpecies(b,value);return;}
    if (key==='background') {selectBackground(b,value);return;}
    const [field,prop]=key.split('.');
    if (field==='base'&&b.method==='array') {
      const other=b.base.indexOf(+value);
      if (other>=0) b.base[other]=b.base[+prop];
      b.base[+prop]=+value;return;
    }
    if (['base','origin','override','adjust'].includes(field)&&value!==null) value=+value;
    if (prop!=null) b[field][prop]=value;
    else b[field]=value;
  }
  const parse=el=>el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''&&el.hasAttribute('data-null')?null:Number(el.value)):el.value;
  function custom(key) {
    ask('Custom choice','Use the name from your game. You can describe extra effects in your notes and on the sheet.',
      value=>{
        if (Object.hasOwn(Object.prototype,value)) throw Error('Use another name for this choice.');
        change(()=>setField(key,value));render();
      },true,'Add choice');
  }
  function inputMessage(e) {
    const el=e.target,key=el.dataset.field;
    if (saving||prompt) return;
    if(updateBundles(el))return;
    if (el.dataset.search) {
      const which=el.dataset.search;
      ui[which+'Search']=el.value;
      if(which==='item')ui.gearPage=0;
      find('[data-results="'+which+'"]').innerHTML=which==='item'?storeList(active):spellList(active,cls(ui.magic));
      return;
    }
    if (!key||el.tagName==='SELECT'||el.type==='checkbox') return;
    warn();
    change(()=>setField(key,parse(el)),key);
    if (el.type==='number'&&!el.validity.badInput) render(false,'',el);
    else updateSummary();
  }
  function changed(e) {
    if (saving||prompt) return;
    const el=e.target,id=el.dataset.choice,key=el.dataset.field;
    warn();
    if (id) {
      const [type,name,prop]=id.split(':');
      const list=type==='class'?cls(name)[prop]:many(b,name);
      if (el.checked&&list.length>=+el.dataset.limit) {
        el.checked=false;warn('Choose up to '+el.dataset.limit+'. Clear one selection to replace it.');return;
      }
      change(()=>{
        const values=el.checked?[...list,el.value]:list.filter(v=>v!==el.value);
        if (type==='class') cls(name)[prop]=values;else b.picks[name]=values;
      });
      render();return;
    }
    if (!key||el.tagName!=='SELECT'&&el.type!=='checkbox') return;
    const v=parse(el);
    if (v==='__custom') {render();custom(key);return;}
    const set=()=>{change(()=>setField(key,v));render(false,key);};
    if (key.startsWith('edition:')) {
      ask('Switch class rules?','This updates the feature list and removes choices unique to the previous edition. Review remaining spells and skills before saving. Undo is available here.',set,false,'Switch rules');return;
    }
    if (key.startsWith('level:')&&+v<cls(key.split(':')[1]).level) {
      render();
      ask('Lower the class level?','Higher features and their resources will leave the sheet when saved. You can check affected spells and undo changes here.',set,false,'Lower level');
    } else set();
  }
  function pickList(id) {
    const [_,name]=id.split(':');
    ask('Custom choice','Enter the option to add.',value=>{
      change(()=>{const list=(b.picks[name]??=[]);if (!list.includes(value)) list.push(value);});
      render();
    },true,'Add');
  }
  async function commit() {
    if (saving||!current()) return warn('This character is no longer available.');
    const issue=inspectDraft(b,sheet||{}).find(i=>i.block);
    if (issue) {go(sections.indexOf(issue.section));warn(issue.text);return;}
    projectBuild(b,sheet||{});
    dialog.setAttribute('aria-busy','true');saving=true;
    try {
      const picture=portraitDraft===undefined?{}:{portrait:{value:portraitDraft,expected:mark(sheet?.sheetPortrait)}};
      const result=await request('/api/sheet/build','POST',{...(player?{}:{campaignId}),characterId:sheet?.id||'',expected,draft:b,...picture});
      close();
      await after(result.id);
    } catch (e) {
      if (!dialog.isConnected) throw e;
      warn(e.message||'Unable to save. Check the connection to your table.');
    } finally {saving=false;dialog.removeAttribute('aria-busy');}
  }
  function useLibraryEntry(entry,slot) {
    if(!current()||!dialog.isConnected)throw Error('The active character changed. Reopen Manage.');
    let focus;
    change(()=>{focus=applyInBuilder(b,ui,entry,slot);});
    lastChange='';
    render(true);
    if(focus){
      const panel=find('[data-panel="'+focus+'"]');
      if(panel){panel.open=true;panel.scrollIntoView({block:'nearest'});}
    }
  }
  function action(key,v) {
    const [a,k,...rest]=v.split(':'),c=cls(a);
    switch (key) {
      case 'close':return cancel();
      case 'library':return import('./library.mjs').then(({openLibrary})=>{
        if(!dialog.isConnected||!current())return;
        return openLibrary({sheet,builder:b,campaignId,player,request,current:()=>dialog.isConnected&&current(),onUse:useLibraryEntry});
      });
      case 'removeBrew':{
        const rule=b.brews?.[+v];if(!rule)return;
        return ask('Remove '+rule.name+'?','This removes its grants when you save the character. Saved library copies are unchanged.',()=>{
          change(()=>{
            b.brews.splice(+v,1);
            if(!b.brews.length)delete b.brews;
            if(rule.brew==='Species')selectSpecies(b,'');
            if(rule.brew==='Background')selectBackground(b,'');
            if(rule.brew==='Subclass'&&cls(rule.base)?.subclass===rule.name)cls(rule.base).subclass='';
          });
          render();
        },false,'Remove');
      }
      case 'removeCopy':change(()=>{
        b.libraryCopies.splice(+v,1);
        if(!b.libraryCopies.length)delete b.libraryCopies;
      });break;
      case 'bonusFeat':change(()=>{
        const chosen=many(b,'extra.feats');
        if (chosen.includes(v)) {
          b.picks['extra.feats']=chosen.filter(n=>n!==v);
          for (const k of Object.keys(b.picks)) if (k.startsWith(bonusKey(v)+'.')) delete b.picks[k];
        } else if (chosen.length<30) b.picks['extra.feats']=[...chosen,v];
      });break;
      case 'origin-option':{
        const panel=find('[data-panel="browse-'+a+'"]');
        if (panel) panel.open=false;
        if (b[a]!==k) change(()=>setField(a,k),a);
        render();return;
      }
      case 'picture':{
        const preview={...sheet,name:b.name.trim()||'New adventurer'};
        if (portraitDraft!==undefined) preview.sheetPortrait=portraitDraft;
        return editPortrait({sheet:preview},({value})=>{
          if (!current()||!dialog.isConnected) return;
          portraitDraft=value===(sheet?.sheetPortrait??null)?undefined:value;
          find('.cb-avatar>span').innerHTML=portrait({...preview,sheetPortrait:value});
        });
      }
      case 'accept':{
        const {done,input}=prompt,result=confirm.querySelector('input')?.value.trim();
        if (input&&!result) {confirm.querySelector('input')?.focus();return;}
        dismiss();return done(result);
      }
      case 'dismiss':return dismiss();
      case 'undo':case 'redo':{
        const [from,to]=key==='undo'?[undo,redo]:[redo,undo];
        if (!from.length) return;
        to.push(JSON.stringify(b));b=JSON.parse(from.pop());lastChange='';
        if (!cls(ui.expanded)) ui.expanded=b.classes[0]?.name;
        ui.addClass=false;ui.magic='';ui.hp=false;render();return;
      }
      case 'step':return go(sections.indexOf(v));
      case 'next':return go(ui.step+1);
      case 'prev':return go(ui.step-1);
      case 'commit':return commit();
      case 'print':find('.cb-print').innerHTML=printPage(active);return window.print();
      case 'names':{
        const list=find('.cb-ideas');
        list.hidden=!list.hidden;
        if (!list.hidden) list.innerHTML=names.map(n=>button('useName',n,n,'cb-small')).join('');
        return;
      }
      case 'useName':change(()=>{b.name=v;});find('.cb-ideas').hidden=true;break;
      case 'hp':ui.hp=!ui.hp;break;
      case 'hpDie':{
        const die=active.r.health.rolls.find(g=>g.key===v);
        change(()=>{b.hitRolls[v]=castDice('1d'+die.die).total;});break;
      }
      case 'classMenu':ui.addClass=!ui.addClass;break;
      case 'chooseClass':change(()=>addClass(b,v));ui.expanded=v;ui.addClass=false;ui.magic='';break;
      case 'removeClass':return ask('Remove '+v+'?','This will remove the class and its selections from this draft. Your saved sheet stays unchanged until you save.',
        ()=>{change(()=>removeClass(b,b.classes.indexOf(c)));ui.expanded=b.classes[0]?.name||'';ui.magic='';ui.addClass=false;render(true);},false,'Remove class');
      case 'levelUp':if (totalLevel(b)<20) change(()=>c.level++);ui.expanded=v;break;
      case 'applyXP':if (b.classes.length===1) change(()=>{b.classes[0].level=xpLevel(b.xp);});break;
      case 'prune':change(()=>pruneChoices(b,c));break;
      case 'expand':ui.expanded=ui.expanded===v?'':v;break;
      case 'features':ui.magic='';break;
      case 'magic':ui.magic=v;ui.expanded=v;resetMagic();break;
      case 'savant':ui.magic=v;ui.expanded=v;resetMagic();ui.magicView='savant';break;
      case 'magicView':ui.magicView=v;ui.spellLevel='';ui.spellSource='';break;
      case 'extraPick':return pickList(v);
      case 'spell':change(()=>{
        const name=rest.join(':');
        if (c[k].includes(name)) {
          c[k]=c[k].filter(n=>n!==name);
          if (k==='book') c.spells=c.spells.filter(n=>n!==name);
        } else c[k].push(name);
      });break;
      case 'dropSpell':change(()=>{for (const list of ['spells','cantrips','book']) c[list]=c[list].filter(n=>n!==[k,...rest].join(':'));});break;
      case 'suggest':change(()=>suggest(b));break;
      case 'method':if (b.method!==v) change(()=>{
        b.method=v;
        if (v==='array') b.base=[...(suggested[b.classes[0]?.name]||standardArray)];
        if (v==='points') b.base=Array(6).fill(8);
      });break;
      case 'resetPoints':change(()=>{b.base=Array(6).fill(8);});break;
      case 'recommendArray':change(()=>{b.base=[...suggested[b.classes[0].name]];});break;
      case 'pointDown':case 'pointUp':change(()=>b.base[+v]+=key==='pointUp'?1:-1);break;
      case 'rollGroup':ui.rolled.unshift(Array.from({length:6},rollStat));ui.rolled.length=Math.min(8,ui.rolled.length);break;
      case 'clearRolls':ui.rolled=[];break;
      case 'reroll':ui.rolled[+a][+k]=rollStat();break;
      case 'applyRolls':change(()=>{
        const group=ui.rolled[+v],indices=stats.map((_,i)=>i).filter(i=>!group.some(g=>g.ability===i));
        for (const g of group) {g.ability??=indices.shift();b.base[g.ability]=g.total;}
      });break;
      case 'craft':{
        const shop=workshop(b);
        const plan=shop.options.includes(ui.craftPlan)?ui.craftPlan:shop.options[0];
        let created;
        change(()=>{created=craftItem(b,plan,v);});
        ui.gearView='owned';
        warn('Made '+created.name+'. Equip it in Inventory.');
        break;
      }
      case 'detachCraft':change(()=>{
        const item=b.items[+v];
        removeCreation(b,+v);
        delete item.craft;b.items.splice(+v,0,item);
      });break;
      case 'gearView':ui.gearView=v;break;
      case 'pack':change(()=>takePack(b,a,k));break;
      case 'gearClear':Object.assign(ui,armoryFilters());break;
      case 'gearPage':
        ui.gearPage=+v;render();find('.cb-gear-filters')?.scrollIntoView({block:'start'});return;
      case 'buy':case 'addItem':{
        const c=catalogItem(v);
        if(!c||key==='addItem'&&c.service)throw Error('Choose an item.');
        change(()=>{
          const price=equipmentPrice(c,active.r.feats),amount=bundleCount(screen,c.id);
          const prior=!c.canEquip&&!c.chargeMax&&b.items.find(x=>x.catalog===v&&x.name===c.name&&x.from===-1&&!x.equipped&&!x.attuned&&!x.notes);
          if(!prior&&!c.service&&b.items.length>=150)throw Error('There’s no room. Remove an item first.');
          if(key==='buy'&&(price==null||!buy(b.coins,price*amount)))throw Error('Not enough coins.');
          if(!c.service){
            const quantity=c.size*amount;
            if((prior?.quantity||0)+quantity>999999)throw Error('Reduce the quantity to keep this stack below one million.');
            if(prior)prior.quantity+=quantity;else b.items.push({...entryFor(c),quantity});
          }
        });
        warn(c.service?'Paid for '+c.name+'.':'Added '+c.name+' to inventory.');break;
      }
      case 'toggleCustom':ui.customItem=!ui.customItem;break;
      case 'customItem':if (!ui.customName.trim()) return warn('Give your item a name.');
        change(()=>b.items.push(newItem(ui.customName.trim())));ui.customItem=false;ui.customName='';ui.gearView='owned';break;
      case 'wear':change(()=>{
        const i=b.items[+v],g=itemRule(i,sheet);
        if (!i.equipped&&g?.ac) for (const other of b.items) {
          const rule=itemRule(other,sheet);
          if (rule?.ac&&(rule.group==='Shield')===(g.group==='Shield')) other.equipped=false;
        }
        i.equipped=!i.equipped;
      });break;
      case 'removeItem':change(()=>removeCreation(b,+v));break;
      default:return;
    }
    render();
    if (key==='chooseClass') [...screen.querySelectorAll('.cb-class-card')].at(-1)?.scrollIntoView({block:'start'});
    if (key==='classMenu'&&ui.addClass) screen.querySelector('.cb-class-list')?.parentElement.scrollIntoView({block:'start'});
    if ((key==='magic'||key==='savant')&&ui.magic) find('.cb-class-tabs')?.scrollIntoView({block:'nearest'});
  }
  const safe=fn=>async e=>{try {await fn(e);} catch (err) {warn(err.message);}};
  screen.addEventListener('toggle',safe(e=>{
    if (e.target.matches('details[data-panel]')) mountCatalog(ui,e.target);
    if(e.target.open)revealRules(e.target);
  }),true);
  dialog.addEventListener('input',safe(inputMessage));
  dialog.addEventListener('change',safe(changed));
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if (prompt&&e.key==='Enter'&&e.target.matches('input')) {e.preventDefault();confirm.querySelector('[data-cb=accept]').click();}
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();cancel();});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.addEventListener('click',safe(e=>{
    const button=e.target.closest('button[data-cb]');
    if (!button||button.disabled||saving) return;
    e.stopPropagation();warn();
    return action(button.dataset.cb,button.dataset.value);
  }));
  try {if(fromLibrary)useLibraryEntry(fromLibrary.entry,fromLibrary.slot);else render(true);dialog.showModal();if (!sheet) profile.focus();else find('[aria-current]')?.focus({preventScroll:true});}
  catch (error) {close();throw error;}
  return dialog;
}
