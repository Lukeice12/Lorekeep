import {h,icon} from './shared.mjs';
import {coinBags} from './coin-model.mjs';
import {bagLabel} from './coin-view.mjs';
import {actionTimes,asAttack,collections,relatedRow,hasRoll,calculatedHit} from './sheet-links.mjs';
import {attackDamage} from './sheet-attacks.mjs';
import {portrait} from './interiors/people.mjs';
import {slotPools} from './rest-rules.mjs';
import {castEffect,canScale} from './creator/scaling.mjs';

const names={weapon:'Weapon',item:'Item',spell:'Spell',action:'Action',unarmed:'Unarmed strike',attack:'Attack'};
const kinds={weapon:'inventory',item:'inventory',spell:'spellbook',action:'features'};
const glyph={weapon:'Sword',item:'Backpack',spell:'WandSparkles',action:'Swords'};
const stats=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
export function panel(title,body,save='Save changes') {
  document.querySelector('.hc-dialog')?.close();
  const dialog=document.createElement('dialog');
  dialog.className='hc-dialog';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<form>
    <div class="hc-head"><div><small>Character sheet</small><h2>${h(title)}</h2></div>
      <button type="button" class="hc-x" data-cancel aria-label="Close">${icon('X')}</button></div>
    <div class="hc-body">${body}</div>
    <div class="hc-error" hidden role="alert"></div>
    ${save?`<div class="hc-foot"><button type="button" data-cancel>Cancel</button><button type="submit" class="hc-main">${h(save)}</button></div>`:''}
  </form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form');
  const error=form.querySelector('.hc-error');
  function report(message) {error.textContent=message;error.hidden=!message;}
  dialog.onclose=()=>dialog.remove();
  for (const b of form.querySelectorAll('[data-cancel]')) b.onclick=()=>dialog.close();
  form.onsubmit=e=>e.preventDefault();
  dialog.showModal();
  return {dialog,form,report,async submit(save){
    if (form.ariaBusy==='true') return;
    form.ariaBusy='true';
    report('');
    try {
      await save();
      if (dialog.open) dialog.close();
    } catch (error) {
      report(error.message);
    } finally {form.ariaBusy='false';}
  }};
}
function text(k,title,v='',max=120,placeholder='') {
  return `<label>${title}<input name="${k}" value="${h(v)}" maxlength="${max}" placeholder="${h(placeholder)}"${k==='name'?' required':''}></label>`;
}
function num(k,title,v='',min=0,max=999,placeholder='') {
  return `<label>${title}<input type="number" step="1" min="${min}" max="${max}" name="${k}" value="${h(v)}" placeholder="${h(placeholder)}"></label>`;
}
function check(k,title,v) {
  return `<label class="hc-check"><input type="checkbox" name="${k}" ${v?'checked':''}>${title}</label>`;
}
function choice(k,title,v,options) {
  return `<label>${title}<select name="${k}">${Object.entries(options).map(([key,name])=>
    `<option value="${h(key)}" ${String(v??'')===key?'selected':''}>${h(name)}</option>`).join('')}</select></label>`;
}
function area(k,title,v,max,placeholder) {
  return `<label>${title}<textarea rows="3" maxlength="${max}" name="${k}" placeholder="${h(placeholder)}">${h(v)}</textarea></label>`;
}
const pair=(...fields)=>'<div class="hc-grid">'+fields.join('')+'</div>';
const line=(...fields)=>'<div class="hc-line">'+fields.join('')+'</div>';

export function manageCustom(model,save) {
  const {sheet}=model;
  const entries=[];
  for (const list of Object.keys(collections)) {
    const rows=list==='attacks'?sheet.attacks:sheet.details?.[list];
    for (const [row,item] of (rows||[]).entries()) {
      if (list==='attacks' && relatedRow(sheet,list,row).list!=='attacks') continue;
      const kind=item.meta?.kind||collections[list];
      entries.push({name:item.name,kind,list,row,custom:!!item.meta?.customized||!item.meta?.ref});
    }
  }
  entries.sort((a,b)=>Number(b.custom)-Number(a.custom)||a.name.localeCompare(b.name));
  const {dialog,form}=panel('Manage custom',`<p>New entries and edits stay in Lorekeep and are shared with your DMs.</p>
    <div class="hc-add">${Object.keys(kinds).map(key=>`<button type="button" data-new="${key}">${icon(glyph[key])}Add ${names[key].toLowerCase()}</button>`).join('')}</div>
    <label>Customize an existing entry<input type="search" placeholder="Search items, spells and actions" name="search"></label>
    <div class="hc-picker">${entries.map((entry,i)=>`<button type="button" data-entry="${i}"><strong>${h(entry.name)}</strong>
      <span>${h(names[entry.kind])}${entry.custom?' · Custom':''}</span>${icon('ChevronRight',15)}</button>`).join('')}</div>
    <p class="hc-empty" ${entries.length?'hidden':''}>No matching entries.</p>`,'');
  const input=form.elements.search;
  input.oninput=()=>{
    const query=input.value.toLowerCase().trim();
    let matches=0;
    for (const b of form.querySelectorAll('[data-entry]')) {
      b.hidden=!b.textContent.toLowerCase().includes(query);
      if (!b.hidden) matches++;
    }
    form.querySelector('.hc-empty').hidden=!!matches;
  };
  form.onclick=e=>{
    const b=e.target.closest('[data-new],[data-entry]');
    if (!b) return;
    dialog.close();
    const kind=b.dataset.new;
    const entry=entries[b.dataset.entry];
    editCustom(model,save,kind?kinds[kind]:entry.list,kind?-1:entry.row,kind);
  };
}
export function editCustom(model,save,source,index,newKind) {
  const {sheet}=model;
  const link=relatedRow(sheet,source,index);
  const add=index===-1;
  if (!add&&!link) throw Error('This entry changed. Reopen it before editing.');
  const {item={},attack,list=source,row=index}=link||{};
  const m=item.meta||{};
  const kind=newKind||m.kind||collections[list];
  const loose=list==='attacks',weapon=kind==='weapon',gear=list==='inventory',spell=list==='spellbook',feature=list==='features';
  const pin=!!attack||newKind==='weapon';
  const base=m.base || (m.ref?.startsWith('gear-') ? item.name : '');
  const roll=attack||m;
  const fields=`${base?`<div class="hc-base">${icon(weapon?'Sword':'Backpack',16)}Base item · ${h(base)}</div>`:''}
    ${text('name',names[kind]+' name',item.name,120,weapon?'Name your weapon':spell?'Name your spell':'Name')}
    ${gear ? line(num('quantity','Quantity',item.quantity??1,0,999999),check('equipped','Equipped',item.equipped??weapon),check('attuned','Attuned',item.attuned)) : ''}
    ${gear ? text('base','Base item',base,120,'e.g. Greatsword')+
      pair(`<label>Unit weight (lb.)<input type="number" step="any" min="0" max="99999" name="weight" value="${h(m.weight??'')}" placeholder="Use base weight"></label>`,
        `<label>Unit cost (gp)<input type="number" step=".01" min="0" max="9999999.99" name="costGp" value="${m.costCp==null?'':m.costCp/100}" placeholder="Use base cost"></label>`)+
      pair(choice('container','Location',m.container,{'':'Equipment',...Object.fromEntries(coinBags(sheet.details).filter(b=>b.meta.ref!==m.ref).map(b=>[b.meta.ref,bagLabel(sheet.details,b.meta.ref)]))}),
        check('isContainer','Use as container',m.isContainer))+
      pair(num('chargeMax','Maximum charges',m.chargeMax,0,999,'No charges'),num('chargesUsed','Charges spent',m.chargesUsed,0,999,'0')) : ''}
    ${spell ? line(num('level','Spell level',item.level,0,9,'0 for cantrip'),check('prepared','Prepared',item.prepared),check('concentration','Concentration',m.concentration),check('ritual','Ritual',m.ritual)) : ''}
    ${spell ? pair(text('school','School',m.school,60),text('components','Components',m.components,100,'V, S, M'))+text('duration','Duration',m.duration,100,'Instantaneous') : ''}
    ${pair(choice('activation',spell?'Casting time':'Activation',m.activation||(kind==='item'?'other':'action'),actionTimes),
      text('range','Range or reach',roll.range,80,'5 ft., Self, Sight…'))}
    <fieldset><legend>Attack &amp; rolls</legend>
      ${!loose?check('pin','Show in Attacks',pin):''}
      ${pair(choice('mode','Attack type',m.mode||(weapon?'melee':spell?'ranged':'other'),{melee:'Melee',ranged:'Ranged',other:'Other'}),
        text('damageType','Damage type',m.damageType,60,'e.g. Fire'))}
      ${pair(num('hit','To hit',roll.hit??'',-999,999,'e.g. +7'),num('dc','Save DC',roll.dc??'',1,999,'Optional'))}
      <div class="hc-math">
        ${choice('stat','Calculate to hit',m.stat,{'':'Manual',...Object.fromEntries(stats.map((s,i)=>[i+1,s]))})}
        ${check('proficient','Proficient',m.proficient)}
        ${num('bonus','Bonus',m.bonus??'',-999,999,'0')}
      </div>
      ${pair(text('damage','Damage or healing',roll.damage,24,'2d6+4 or 5'),choice('save','Saving throw',m.save,{'':'None',...Object.fromEntries(stats.map(s=>[s.toLowerCase(),s]))}))}
      ${weapon?check('mastery','Weapon mastery',m.mastery):''}
    </fieldset>
    ${feature?`<fieldset><legend>Limited use</legend>${pair(num('max','Maximum uses',item.max),num('uses','Uses spent',item.uses))}
      ${choice('recovery','Recover on',m.recovery||'manual',{manual:'Manual',short:'Short or long rest',long:'Long rest'})}</fieldset>`:''}
    ${area('notes','Notes',item.notes,loose?400:1000,'Properties, special rules or flavor')}
    ${!loose?area('description','Description',m.description,6000,'Describe how it works') : ''}
    ${add?'':`<div class="hc-remove"><button type="button" data-remove>Remove ${names[kind].toLowerCase()}</button>
      <button type="button" data-confirm hidden>Confirm removal</button></div>`}
    <p>Changes save to Lorekeep only. Your DMs see the updated sheet.</p>`;
  const win=panel((add?'Add custom ':'Edit ')+names[kind].toLowerCase(),fields,add?'Add '+names[kind].toLowerCase():'Save changes');
  const {form}=win, f=form.elements;
  function calculate() {
    const n=Number(f.stat.value);
    f.hit.readOnly=!!n;
    f.proficient.disabled=f.bonus.disabled=!n;
    if (!n) return;
    const hit=calculatedHit(sheet,{stat:n,proficient:f.proficient.checked,bonus:Number(f.bonus.value)});
    f.hit.value=hit??'';
    f.hit.placeholder=hit==null?'Check stats and bonus':'';
  }
  for (const key of ['stat','proficient','bonus']) f[key].oninput=calculate;
  calculate();
  if (f.equipped && weapon) f.equipped.onchange=()=>{f.pin.checked=f.equipped.checked;};
  const command=(value,pin)=>save({action:'custom',list,row,pin,value},model);
  if (!add) {
    const remove=form.querySelector('[data-remove]'),confirm=form.querySelector('[data-confirm]');
    remove.onclick=()=>{remove.hidden=true;confirm.hidden=false;confirm.focus();};
    confirm.onclick=()=>win.submit(()=>command(null,false));
  }
  form.onsubmit=e=>{
    e.preventDefault();
    win.submit(async()=>{
      const v=Object.fromEntries(new FormData(form));
      const name=v.name.trim(),notes=v.notes.trim();
      if (!name) throw Error('Give the entry a name.');
      if (v.stat && !v.hit) throw Error('Set the ability and proficiency on the sheet or choose Manual.');
      const damage=attackDamage(v.damage.trim());
      if (v.damage.trim() && !damage) throw Error('Enter damage dice such as 2d6+4 or a fixed value such as 5.');
      const meta={...m,customized:true};
      if (!loose) meta.kind=kind;
      if (gear) {
        if (v.isContainer) meta.isContainer=true;else delete meta.isContainer;
        if (v.container) meta.container=v.container;else delete meta.container;
        if (v.weight) meta.weight=Number(v.weight);else delete meta.weight;
        if (v.costGp) meta.costCp=Math.round(Number(v.costGp)*100);else delete meta.costCp;
        const max=Number(v.chargeMax),spent=Number(v.chargesUsed);
        if (spent>max) throw Error('Charges spent cannot exceed maximum charges.');
        if (max) {meta.chargeMax=max;meta.chargesUsed=spent;}
        else {delete meta.chargeMax;delete meta.chargesUsed;}
      }
      for (const k of ['mode','activation','damageType','base','description','duration','components','school','save','recovery']) {
        if (v[k]?.trim()) meta[k]=v[k].trim();
        else if (k in v) delete meta[k];
      }
      for (const k of ['mastery','proficient','concentration','ritual']) {
        if (k==='proficient'&&f.proficient.disabled&&m.proficient!=null&&!m.stat) continue;
        if (v[k]) meta[k]=true;
        else delete meta[k];
      }
      for (const k of ['stat','bonus']) {
        if (v[k]) meta[k]=Number(v[k]);
        else delete meta[k];
      }
      const value={name,meta};
      if (notes) value.notes=notes;
      for (const k of ['quantity','level','uses','max']) if (v[k]) value[k]=Number(v[k]);
      for (const k of ['equipped','attuned','prepared']) if (f.namedItem(k)) value[k]=!!v[k];
      if (value.max!=null && (value.uses??0)>value.max) throw Error('Uses spent cannot exceed maximum uses.');
      if (weapon) meta.autoEquip=!!v.equipped===!!v.pin;
      const rolls={range:v.range.trim(),damage,hit:v.hit?Number(v.hit):null,dc:v.dc?Number(v.dc):null};
      if (loose) Object.assign(value,rolls,{notes:notes.replace(/\s+/g,' ')});
      else for (const [k,v] of Object.entries(rolls)) {
        if (v==null||v==='') delete meta[k];
        else meta[k]=v;
      }
      if ((v.pin||loose)&&!hasRoll(rolls)) throw Error('Add a hit bonus, save DC or damage to show this in Attacks.');
      await command(value,!!v.pin||loose);
    });
  };
  if (add) form.querySelector('[name=name]').focus();
}

// Re-encode user-selected photos before upload. This removes metadata and
// keeps even a large phone photo small enough for remote tables.
export async function pictureFile(file) {
  if (!file || !['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>16*1024*1024)
    throw Error('Choose a PNG, JPEG or WebP under 16 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>{throw Error('Unable to open this picture.');});
  try {
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/webp',.92);
  } finally {bitmap.close();}
}
export function editPortrait(model,save) {
  const {sheet}=model;
  const original={...sheet,sheetPortrait:null};
  const win=panel('Character portrait',`<div class="hc-portrait">${portrait(sheet)}</div>
    <div class="hc-photo-caption">${h(sheet.name)}</div>
    <label class="hc-upload">${icon('FileUp',18)}Choose a picture from this PC
      <input type="file" name="picture" accept="image/png,image/jpeg,image/webp"></label>
    <p>PNG, JPEG or WebP, up to 16 MB. Lorekeep stores a smaller copy for your sheet. It stays in place when Beyond syncs.</p>
    ${sheet.beyondPortrait && !sheet.portrait ? `<button type="button" class="hc-reset" data-revert>${portrait(original)}Use D&amp;D Beyond portrait</button>` :
      `<button type="button" class="hc-reset" data-revert>${portrait(original)}Use default portrait</button>`}`,'Save portrait');
  const {form}=win,submit=form.querySelector('[type=submit]'),box=form.querySelector('.hc-portrait');
  let value,seq=0;
  submit.disabled=true;
  const picker=form.elements.picture;
  picker.onchange=async()=>{
    const file=picker.files[0];
    if (!file) return;
    const token=++seq;
    submit.disabled=true;
    win.report('');
    try {
      const result=await pictureFile(file);
      if (token!==seq || !form.isConnected) return;
      value=result;
      box.innerHTML=portrait({sheetPortrait:value});
      submit.disabled=false;
    } catch (error) {win.report(error.message);}
  };
  form.querySelector('[data-revert]').onclick=()=>{
    ++seq; value=null; picker.value=''; win.report('');
    box.innerHTML=portrait(original);
    submit.disabled=!sheet.sheetPortrait;
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if (!submit.disabled) win.submit(()=>save({action:'portrait',value},model));
  };
}
export function castSpell(model,save,row,roll) {
  const {sheet}=model,spell=sheet.details?.spellbook?.[row];
  if (!spell?.level) return;
  const features=sheet.details.features||[],m=spell.meta||{};
  const index=m.freeRef?features.findIndex(f=>f.meta?.ref===m.freeRef):-1;
  const free=features[index],left=free?.max-(free?.uses||0);
  const scaling=(sheet.build?.settings||sheet.details?.origins?.settings)?.scaling!==false;
  const pools=slotPools(sheet).filter(s=>s.level>=spell.level&&s.max&&(s.level===spell.level||scaling||s.pact));
  const win=panel('Cast '+spell.name,`<p>Choose how to cast this spell.${m.damage&&roll?' Select the dice button to spend the slot and roll the effect.':''}</p>
    ${free?`<div class="hc-cast"><button type="button" data-free-cast ${left>0?'':'disabled'}>Cast without a slot<span>${h(free.notes||free.name)} · ${left} / ${free.max} available</span></button></div>`:''}
    ${m.atWill?'<p>At will at its base level. No slot or use to spend.</p>':''}
    <div class="hc-cast">${pools.map(s=>{
      const left=s.max-(s.used??0);
      const {formula,note}=castEffect(spell,s.level);
      const attrs=(s.pact?'data-pact ':'')+(!left?'disabled':'');
      const which=(s.pact?'Pact · ':'')+'Level '+s.level;
      return `<div class="hc-spend"><button type="button" data-cast="${s.level}" ${attrs}>${which}<span>${left} / ${s.max} available</span></button>
        ${roll&&formula.includes('d')?`<button type="button" class="hc-roll-cast" data-cast-roll="${s.level}" ${attrs}
         aria-label="Cast with ${which} and roll ${h(formula)}">${icon('Dices',15)}${h(formula)}</button>`:''}
        ${note||formula&&!formula.includes('d')?`<small>${h([formula&&!formula.includes('d')?formula+' '+(m.damageType||''):'',note].filter(Boolean).join(' · '))}</small>`:''}</div>`;
    }).join('') || (free||m.atWill?'':scaling?'<p>No suitable slots. Set spell slot maximums under Edit sheet → Spells.</p>':'<p>Enable higher-level casting in Manage → Settings to see higher-level slots.</p>')}</div>
    ${m.damage?`<p>Base effect · ${h(m.damage)} ${h(m.damageType||'')}. ${!canScale(spell)?'Adjust higher-level dice manually for this spell.':''}</p>`:''}`,'');
  win.form.onclick=e=>{
    if (e.target.closest('[data-free-cast]')&&left>0)
      return win.submit(()=>save({action:'feature',row:index,name:free.name,value:(free.uses||0)+1},model));
    const button=e.target.closest('[data-cast],[data-cast-roll]');
    if (!button) return;
    const level=Number(button.dataset.cast??button.dataset.castRoll);
    const pact=button.hasAttribute('data-pact');
    const slot=pools.find(s=>s.level===level&&!!s.pact===pact);
    win.submit(async()=>{
      await save({action:pact?'pact':'slot',level,value:(slot.used??0)+1},model);
      if (button.dataset.castRoll&&win.dialog.open) {
        win.dialog.close();
        roll({formula:castEffect(spell,level).formula,person:sheet.name,title:spell.name+' · Level '+level,mode:'normal'});
      }
    });
  };
}
export function quickChange(model,save,list,row,flag) {
  const {item,attack}=relatedRow(model.sheet,list,row);
  const value={...item,meta:{kind:collections[list],...item.meta}};
  if (list==='inventory'&&['spendCharge','restoreCharge'].includes(flag)) {
    const spent=(item.meta?.chargesUsed||0)+(flag==='spendCharge'?1:-1);
    if (!item.meta?.chargeMax||spent<0||spent>item.meta.chargeMax) throw Error('These charges have changed. Reopen this item.');
    value.meta.chargesUsed=spent;
  } else value[flag]=!item[flag];
  let pin=!!attack;
  if (flag==='equipped'&&value.meta.kind==='weapon'&&value.meta.autoEquip) pin=value.equipped&&hasRoll(asAttack(value));
  return save({action:'custom',list,row,pin,value},model);
}
