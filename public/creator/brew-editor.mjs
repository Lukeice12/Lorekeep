import {h,icon} from '../shared.mjs';
import {actionTimes} from '../sheet-links.mjs';
import {parseDice} from '../dice-model.mjs';
import {enchantmentFields,readEnchantment} from '../enchantment-fields.mjs';
import {powerFields,editPowers,readPowers} from '../authored-power-fields.mjs';
import {powerSummary} from '../authored-powers.mjs';
import {classes,skills,stats,label,originFeats} from './catalog.mjs';
import {subclassAt} from './classic.mjs';
import {spellIndex,findSpell} from './spells.mjs';
import {gear} from './gear.mjs';
import {rarities} from './armory.mjs';
import {brewTypes,effectLabels,wordEffects} from './brew-rules.mjs';
import {brewSummary,brewProblem,trainingOptions,partSummary} from './brew-guide.mjs';
import {templateFrom,validRecord} from './library-records.mjs';

const types={
  Spell:['WandSparkles','School, casting, saves and dice'],
  Weapon:['Sword','Attack, damage and properties'],
  Equipment:['Backpack','Magic items, armor and gear'],
  Feature:['Swords','Action, limited uses and rest'],
  Subclass:['ShieldCheck','A path with level unlocks'],
  Species:['Users','Movement, traits and senses'],
  Background:['ScrollText','Training, gear and origin feat'],
  Feat:['Star','Prerequisites, bonuses and powers']
};
const rowTypes={Spell:['spellbook','spell'],Weapon:['inventory','weapon'],Equipment:['inventory','item'],Feature:['features','action']};
const statOptions=stats.map((s,i)=>[i+1,s]);
const saves=stats.map(s=>[s.toLowerCase(),s]);
const times=Object.entries(actionTimes),ability=[['','Manual'],...statOptions];
const reset=[['long','Long rest'],['short','Short or long rest'],['manual','Manual']];
const btn=(key,title,glyph='',extra='')=>`<button type="button" data-brew="${key}" ${extra}>${glyph?icon(glyph,16):''}${h(title)}</button>`;
const group=(...fields)=>'<div class="br-grid">'+fields.join('')+'</div>';
const text=(name,title,v='',max=120,placeholder='',extra='')=>`<label>${h(title)}<input name="${name}" maxlength="${max}" autocomplete="off" value="${h(v)}" placeholder="${h(placeholder)}" ${extra}></label>`;
const num=(name,title,value='',min=0,max=999,step='1')=>`<label>${h(title)}<input name="${name}" type="number" step="${step}" min="${min}" max="${max}" value="${h(value)}"></label>`;
const area=(name,title,v='',max=4000)=>`<label>${h(title)}<textarea name="${name}" maxlength="${max}" rows="3">${h(v)}</textarea></label>`;
const toggle=(name,title,active)=>`<label class="br-check"><input name="${name}" type="checkbox" ${active?'checked':''}>${h(title)}</label>`;
const pick=(name,title,choices,selected)=>`<label>${h(title)}<select name="${name}">${choices.map(v=>{
  const [key,caption]=Array.isArray(v)?v:[v,v];
  return `<option value="${h(key)}" ${String(selected)===String(key)?'selected':''}>${h(caption)}</option>`;
}).join('')}</select></label>`;
const skillNames=skills.map(n=>[n,label(n)]);
const datalist=(id,list)=>`<datalist id="${id}">${list.map(k=>`<option value="${h(k)}"></option>`).join('')}</datalist>`;
const rollFields=m=>group(text('damage','Dice or fixed amount',m.damage,16,'1d8+2'),text('damageType','Damage type or healing',m.damageType,60,'Fire, Healing…'),text('range','Range or reach',m.range,80,'Sight, 5 ft.…'));
const heading=s=>'<h4>'+h(s)+'</h4>';
const partNames={feature:'Feature or action',effect:'Bonus or training',spell:'Granted spell'};
const partField=(k,value)=>{
  const choices={skill:skillNames,expert:skillNames,armor:['Light armor','Medium armor','Heavy armor','Shields'],
    weapon:['Simple weapons','Martial weapons',...gear.filter(g=>g.die).map(g=>g.name)]}[k];
  if(choices)return pick('value',effectLabels[k],choices,value);
  if(wordEffects.includes(k))return text('value',effectLabels[k],value,80,{resist:'Cold',sense:'Tremorsense 30 ft.',language:'Sylvan',tool:'Navigator’s tools'}[k]);
  const distance=['fly','climb','swim','vision'].includes(k);
  return num('value',distance?'Distance (ft.)':'Modifier',value??(distance?30:1),distance?1:-100,distance||k==='hp'?999:100);
};
function partBody(p){
  if(p.kind==='effect'){
    const k=p.what||'hp';
    return group(pick('what','Effect',Object.entries(effectLabels),k),'<div data-effect>'+partField(k,p.value)+'</div>');
  }
  if(p.kind==='spell')return text('name','Spell',p.name,120,'Start typing a spell name','list="br-spells" required')+
    group(pick('stat','Casting ability',stats.map((s,i)=>[i,s]),p.stat??3),
      pick('cast','Casting rule',[['slot','Always prepared'],['free','One free cast per long rest'],['atWill','At will']],p.cast));
  const m=p.meta||{};
  return text('name','Feature name',p.name,120,'Ember step','required')+
    area('description','What it does',m.description)+
    group(pick('activation','Timing',[['','Passive'],...times],m.activation),
      pick('roll','Roll type',[['','Effect only'],['melee','Melee attack'],['ranged','Ranged attack'],...saves.map(([s,t])=>[s,t+' save'])],m.mode||m.save),
      pick('stat','Your ability',statOptions,m.stat||1))+
    rollFields(m)+
    group(pick('limit','Uses',[['','Unlimited'],['fixed','Fixed'],['pb','Proficiency bonus'],['ability','Ability modifier']],typeof p.max==='string'?p.max:p.max?'fixed':''),
      '<div data-fixed>'+num('max','Maximum',Number.isInteger(p.max)&&p.max?p.max:1,1)+'</div>',
      '<div data-recovery>'+pick('recovery','Recover on',reset,m.recovery)+'</div>');
}
function partCard(p){
  return `<fieldset data-grant="${p.kind}"><legend>${h(partNames[p.kind])}</legend>
    <div class="br-part-head">${num('level','Unlock at level',p.level,1,20)}
      <div>${btn('duplicate','Duplicate','Copy')+btn('remove','Remove','X')}</div></div>
    ${partBody(p)}</fieldset>`;
}
function bodyFields(type,v){
  if(type==='Species')return group(pick('size','Size',['Small','Medium','Large'],v?.size||'Medium'),num('speed','Walking speed (ft.)',v?.speed??30));
  if(type==='Subclass')return group(pick('base','Parent class',classes,v?.base||'Fighter'),pick('year','Class rules',[[24,'2024'],[14,'2014']],v?.year??24))+'<p data-unlock></p>';
  if(type==='Feat')return num('min','Minimum character level',v?.min||1,1,20);
  if(type==='Background')return group(...[0,1].map(n=>pick('skill'+n,'Skill '+(n+1),[['','Choose in builder'],...skillNames],v?.skills?.[n])))+
    group(pick('tool','Tool or instrument',[['','Choose in builder'],...trainingOptions],v?.tool),
      pick('feat','Origin feat · revised rules',[['','Choose in builder'],...originFeats],v?.feat))+
    area('equipment','Starting gear notes',v?.equipment,2000);
  const m=v?.meta||{},w=type==='Weapon',s=type==='Spell';
  let fields='';
  if(s)fields+=group(num('level','Level · 0 for cantrip',v?.level??0,0,9),text('school','School',m.school,60,'Illusion'),text('components','Components',m.components,100,'V, S, M'))+
    group(text('duration','Duration',m.duration,100,'Instantaneous'),text('area','Area',m.area,90,'20 ft. sphere'))+
    text('material','Material',m.material,400)+group(toggle('ritual','Ritual',m.ritual),toggle('concentration','Concentration',m.concentration));
  if(type==='Equipment'||w)fields+=
    group(text('base','Base item',m.base,120,'e.g. Longsword','list="br-gear"'),text('category','Category',m.category,100,w?'Melee weapon':'Wondrous item'),
      pick('rarity','Rarity',[['','None'],...rarities,...m.rarity&&!rarities.includes(m.rarity)?[m.rarity]:[]],m.rarity))+
    group(num('weight','Unit weight (lb.)',m.weight,0,99999,'any'),num('costGp','Unit price (gp)',m.costCp==null?'':m.costCp/100,0,9999999.99,'.01'),num('chargeMax','Charges',m.chargeMax))+
    group(toggle('magic','Magic item',m.magic),toggle('canAttune','Attunement',m.canAttune),toggle('consumable','Consumable',m.consumable),
      toggle('isContainer','Container',m.isContainer))+
    group(text('attunement','Attunement requirement',m.attunement,300),text('properties','Properties',m.properties,400))+
    enchantmentFields(m)+powerFields(m);
  if(type==='Feature')fields+=group(num('max','Maximum uses · 0 for unlimited',v?.max||0),pick('recovery','Recover on',reset,m.recovery));
  return fields+heading('Rolls and effects')+
    group(pick('activation',s?'Casting time':'Timing',[['','None'],...times],m.activation||(type==='Equipment'?'':'action')),
      pick('mode','Attack type',[['other','Other'],['melee','Melee'],['ranged','Ranged']],m.mode||(w?'melee':'other')))+
    rollFields(m)+group(pick('stat','Calculate to hit',ability,m.stat||(w?1:'')),num('bonus','Bonus',m.bonus,-999),
      num('hit','Fixed to hit',m.stat?'':m.hit,-999))+
    group(toggle('proficient','Proficient',m.proficient??w),pick('save','Target save',[['','No save'],...saves],m.save),num('dc','Save DC',m.dc,1));
}
function readFields(container){
  return Object.fromEntries([...container.querySelectorAll('input,select,textarea')].map(e=>[e.name,e.type==='checkbox'?e.checked:e.value.trim()]));
}
function damageOf(value){
  if(!value)return '';
  const d=parseDice(value);return d.count?d.formula:String(d.mod);
}
function pickText(m,f,keys){
  for(const key of keys)if(f[key])m[key]=f[key];else delete m[key];
}
function readPart(el){
  const f=readFields(el),kind=el.dataset.grant,level=Number(f.level);
  if(kind==='effect')return {kind,level,what:f.what,value:wordEffects.includes(f.what)?f.value:Number(f.value)};
  if(kind==='spell')return {kind,level,name:findSpell(f.name)?.name||f.name,stat:Number(f.stat),cast:f.cast};
  const max=f.limit==='fixed'?Number(f.max):f.limit||0;
  const meta={};
  pickText(meta,f,['description','activation','damageType','range']);
  if(max)meta.recovery=f.recovery;
  if(f.roll||max==='ability')meta.stat=Number(f.stat);
  if(f.roll)meta[['melee','ranged'].includes(f.roll)?'mode':'save']=f.roll;
  if(f.damage)meta.damage=damageOf(f.damage);
  return {kind,level,name:f.name,meta,max};
}
function readRecord(type,form,v){
  const f=readFields(form.querySelector('[data-main]'));
  if(!f.name)throw Error('Give the option a name.');
  if(brewTypes.includes(type)){
    const parts=[...form.querySelectorAll('[data-grant]')].map(readPart).sort((a,b)=>a.level-b.level);
    const labels=new Set([f.name.toLowerCase()]);
    for(const p of parts)if(p.kind==='feature'){
      if(!p.name)throw Error('Name each granted feature before saving.');
      if(labels.has(p.name.toLowerCase()))throw Error('“'+p.name+'” is already used. Give each feature a distinct name.');
      labels.add(p.name.toLowerCase());
      if(!p.meta.description&&!p.meta.mode&&!p.meta.save&&!p.meta.damage&&!p.max)throw Error('Describe '+p.name+' or give it a roll or limited uses.');
    }
    const record={brew:type,name:f.name,source:f.source,description:f.description,parts};
    if(type==='Species')Object.assign(record,{speed:Number(f.speed),size:f.size});
    if(type==='Subclass')Object.assign(record,{year:Number(f.year),base:f.base});
    if(type==='Feat')record.min=Number(f.min);
    if(type==='Background')Object.assign(record,{skills:[f.skill0,f.skill1].filter(Boolean),tool:f.tool,feat:f.feat,equipment:f.equipment});
    const message=brewProblem(record);
    if(message)throw Error(message);
    return record;
  }
  const [list,kind]=rowTypes[type],m={...v?.meta,kind,book:f.source||'Homebrew'};
  pickText(m,f,['description','activation','mode','damageType','range','save']);
  if(list==='inventory'){
    pickText(m,f,['base','category','attunement','properties','rarity']);
    for(const k of ['magic','canAttune','consumable','isContainer'])if(f[k])m[k]=true;else delete m[k];
    if(f.weight)m.weight=Number(f.weight);else delete m.weight;
    if(f.costGp)m.costCp=Math.round(Number(f.costGp)*100);else delete m.costCp;
    if(+f.chargeMax)m.chargeMax=Number(f.chargeMax);else delete m.chargeMax;
    readEnchantment(form,m);
    readPowers(form,m);
  }
  if(list==='spellbook'){
    pickText(m,f,['school','components','duration','material','area']);
    for(const k of ['concentration','ritual'])if(f[k])m[k]=true;else delete m[k];
  }
  if(list==='features')m.recovery=f.recovery;
  if(f.damage)m.damage=damageOf(f.damage);else delete m.damage;
  if(f.dc)m.dc=Number(f.dc);else delete m.dc;
  if(f.stat){
    // The preview has no character stats. Resolve this placeholder on the
    // receiving sheet with its own scores, proficiency and spell ability.
    m.hit=0;m.stat=Number(f.stat);m.bonus=Number(f.bonus);m.proficient=!!f.proficient;
    if(list==='spellbook')m.ability=m.stat;
  }else{
    for(const key of ['stat','bonus','proficient','ability'])delete m[key];
    if(f.hit)m.hit=Number(f.hit);else delete m.hit;
  }
  const record=templateFrom(list,{name:f.name,level:Number(f.level),max:Number(f.max),meta:m});
  if(!record||!validRecord(record))throw Error('Check the values, dice and lengths on your new rule.');
  return record;
}

export function brewEditor({parent,original,edit=false,active,commit}){
  if(parent.querySelector('.lk-brew[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='character-builder lk-intake lk-brew';
  dialog.setAttribute('aria-label',edit?'Edit homebrew':'Create homebrew');
  dialog.innerHTML=`<header><div><small>Private library · Homebrew</small><h3></h3></div>${btn('close','Close','X')}</header>
    <div class="li-content"><form autocomplete="off"></form></div>
    <footer><span role="status" aria-live="polite"></span><div>${btn('back','Back','ArrowLeft')+btn('save',edit?'Update saved rule':'Save to library','Star','class="cb-primary"')}</div></footer>`;
  parent.append(dialog);
  const el=s=>dialog.querySelector(s),form=el('form'),buttons=key=>el('[data-brew="'+key+'"]');
  const status=el('[role=status]'),valid=()=>dialog.open&&parent.open&&active();
  let type='',busy=false,dirty=false,discard='';
  function tell(message,bad=false){status.textContent=message;status.classList.toggle('error',bad);}
  function choose(){
    type='';dirty=false;
    buttons('save').hidden=buttons('back').hidden=true;
    el('h3').textContent='What are you creating?';
    form.innerHTML=`<div class="br-kinds">${Object.entries(types).map(([key,[glyph,about]])=>
      `<button type="button" data-brew="start" data-kind="${key}">${icon(glyph,23)}<span><b>${key}</b><small>${about}</small></span></button>`).join('')}</div>`;
    tell('New rules start in Saved. A DM can share them with the table.');
  }
  function changeType(selected,v){
    type=selected;dirty=false;
    buttons('save').hidden=false;buttons('back').hidden=!!v;
    const multi=brewTypes.includes(type),m=v?.meta||{};
    el('h3').textContent=(edit?'Edit ':v?'Copy ':'New ')+type.toLowerCase();
    form.innerHTML=`<div data-main>
      ${group(text('name',type+' name',v?.name,multi?100:120,'','required'),text('source','Source or collection',v?.source||m.book||'',100,'Homebrew'))}
      ${area('description','Description',v?.description||m.description||'',multi?4000:6000)}
      ${bodyFields(type,v)}
    </div>${multi?`<div class="br-caption">${heading('Level grants')}<small>Unlock by ${type==='Subclass'?'class':'character'} level</small></div>
      <div class="br-parts">${(v?.parts||[]).map(partCard).join('')}</div>
      <div class="br-add">${btn('feature','Feature','Plus')+btn('spell','Spell','Plus')+btn('effect','Bonus or training','Plus')}</div>
      <div data-spell-list></div>`:''}
      ${['Weapon','Equipment'].includes(type)?datalist('br-gear',gear.filter(g=>type!=='Weapon'||g.die).map(g=>g.name)):''}
      <section class="br-preview" aria-label="Rule preview"></section>`;
    sync();el('.li-content').scrollTop=0;el('[data-main] [name=name]').focus({preventScroll:true});
  }
  function earliest(){
    if(type==='Subclass'){
      const main=el('[data-main]'),base=main.querySelector('[name=base]').value,year=main.querySelector('[name=year]').value;
      return subclassAt({name:base,edition:year==='14'?2014:undefined});
    }
    return type==='Feat'?Number(el('[name=min]').value)||1:1;
  }
  function sync(){
    if(!type)return;
    const unlock=el('[data-unlock]');
    if(unlock)unlock.textContent='Path features begin at '+el('[data-main] [name=base]').value+' level '+earliest()+'.';
    const list=el('[data-spell-list]');
    if(list&&!list.firstChild&&el('[data-grant=spell]'))list.innerHTML=datalist('br-spells',[...spellIndex.keys()].sort());
    for(const box of form.querySelectorAll('[data-grant=feature]')){
      const value=box.querySelector('[name=limit]').value;
      box.querySelector('[data-fixed]').hidden=value!=='fixed';
      box.querySelector('[data-recovery]').hidden=!value;
    }
    const calc=el('[data-main] [name=stat]');
    if(calc){
      el('[name=hit]').disabled=!!calc.value;
      el('[name=bonus]').disabled=el('[name=proficient]').disabled=!calc.value;
    }
    preview();
  }
  function preview(){
    const node=el('.br-preview');if(!node)return;
    try{
      const v=readRecord(type,form,original);
      const m=v.meta;
      const title=v.brew?brewSummary(v):[v.level!=null?(v.level?'Level '+v.level:'Cantrip'):type,m.school||m.category,
        m.stat?stats[m.stat-1]+(m.proficient?' + proficiency':'')+' to hit':m.hit!=null?(m.hit>=0?'+':'')+m.hit+' to hit':'',
        m.dc?'DC '+m.dc:'',m.damage,m.damageType,m.range,m.chargeMax&&m.chargeMax+' charges',powerSummary(m),v.max&&v.max+' uses'].filter(Boolean).join(' · ');
      node.innerHTML=`<small>On the character</small><b>${h(v.name)}</b><span>${h(title)}</span>
        ${v.parts?.map(p=>`<div><em>Level ${Math.max(v.min||1,p.level)}</em>${h(partSummary(p))}</div>`).join('')||''}`;
      tell(edit?'Existing characters and shared copies stay unchanged.':'Only you can see your saved rule.');
    }catch(error){node.textContent=error.message;}
  }
  function insert(kind,existing){
    const grants=el('.br-parts');
    if(grants.children.length>=40)throw Error('Use up to 40 grants in a single rule.');
    const p=existing?readPart(existing):{kind,level:earliest()};
    grants.insertAdjacentHTML('beforeend',partCard(p));
    const box=grants.lastElementChild;
    dirty=true;sync();box.scrollIntoView({block:'nearest'});
    box.querySelector('[name=name],[name=what]').focus({preventScroll:true});
  }
  function leave(action){
    if(dirty&&discard!==action){
      discard=action;tell('You have unsaved changes. Choose '+(action==='back'?'Back':'Close')+' again to discard them.',true);
      return;
    }
    if(action==='back')choose();else dialog.close();
  }
  async function save(){
    if(!valid()||busy||!type||!form.reportValidity())return;
    busy=true;dialog.setAttribute('aria-busy','true');buttons('save').disabled=true;
    try{
      const value=readRecord(type,form,original);
      await commit(value);
      if(valid())dialog.close();
    }catch(error){if(valid())tell(error.message,true);}
    finally{busy=false;dialog.removeAttribute('aria-busy');buttons('save').disabled=false;}
  }
  form.onsubmit=e=>{e.preventDefault();save();};
  dialog.oninput=event=>{
    event.stopPropagation();dirty=true;discard='';
    if(event.target.nodeName!=='SELECT')preview();
  };
  dialog.onchange=e=>{
    e.stopPropagation();dirty=true;discard='';
    const t=e.target,part=t.closest('[data-grant]');
    if(t.name==='what')part.querySelector('[data-effect]').innerHTML=partField(t.value);
    sync();
  };
  dialog.onclick=e=>{
    e.stopPropagation();
    const b=e.target.closest('button[data-brew]');
    if(!b||busy)return;
    const key=b.dataset.brew;
    try{
      if(key==='close'||key==='back')return leave(key);
      discard='';
      if(key==='start')return changeType(b.dataset.kind);
      if(key==='save')return save();
      if(key==='add-power'||key==='remove-power'){editPowers(form,b,type);dirty=true;sync();return;}
      const p=b.closest('[data-grant]');
      if(key==='remove'){p.remove();dirty=true;sync();return;}
      if(key==='duplicate')return insert(p.dataset.grant,p);
      if(Object.hasOwn(partNames,key))insert(key);
    }catch(error){tell(error.message,true);}
  };
  dialog.oncancel=e=>{e.preventDefault();if(!busy)leave('close');};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
  if(original)changeType(original.brew||({weapon:'Weapon',item:'Equipment',spell:'Spell',action:'Feature'})[original.meta.kind],original);
  else choose();
}
