import {visibleChoices} from './source-list.mjs';
import {coinIcon} from '../coin-view.mjs';
import {h,icon} from '../shared.mjs';
import {signed} from '../dice-model.mjs';
import {pick,many} from './choices.mjs';
import {stats,letters,label,skills} from './catalog.mjs';
import {optionTips,optionCost} from './option-guide.mjs';

export const glyphs={Artificer:'Hammer','Blood Hunter':'Droplets',Barbarian:'Swords',Bard:'Music',Cleric:'Cross',Druid:'Trees',Fighter:'ShieldHalf',Monk:'Hand',
  Paladin:'ShieldCheck',Ranger:'Target',Rogue:'Feather',Sorcerer:'Flame',Warlock:'Moon',Wizard:'WandSparkles'};
export const sections=['Settings','Class','Background','Species','Abilities','Equipment','Review'];
export const steps=['Settings','1. Class','2. Background','3. Species','4. Abilities','5. Equipment','What’s next'];
export const pretty=k=>skills.includes(k)?label(k):k;
export function button(action,text,value='',cls='',glyph='',tip='',disabled=false) {
  return `<button type="button" class="${h(cls)}" data-cb="${action}" data-value="${h(value)}"${tip?` title="${h(tip)}" aria-label="${h(tip)}"`:''}${disabled?' disabled':''}>${glyph?icon(glyph,16):''}${text?`<span>${h(text)}</span>`:''}</button>`;
}
export const badge=(text,cls='')=>`<span class="cb-badge ${cls}">${h(text)}</span>`;
export const hint=(text,cls='')=>text?`<p class="cb-note ${cls}">${h(text)}</p>`:'';
export const block=(title,body,aside='',cls='')=>`<section class="cb-card ${cls}"><div class="cb-heading"><h3>${h(title)}</h3>${aside}</div>${body}</section>`;
export const row=(body,cls='')=>`<div class="cb-row ${cls}">${body}</div>`;
export const grid=(body,cls='')=>`<div class="cb-grid ${cls}">${body}</div>`;
export const group=(id,title,sub,body,opened=false,cls='')=>`<details data-panel="${h(id)}" class="cb-group ${cls}"${opened?' open':''}>
  <summary><span>${h(title)}${sub?`<small>${h(sub)}</small>`:''}</span>${icon('ChevronDown',16)}</summary>
  <div class="cb-inside">${body}</div></details>`;
const tag=(name,value)=>`name="${h(name)}" data-field="${h(name)}" value="${h(value)}"`;
export function field(name,title,value,opts={}) {
  const attrs=tag(name,value)+' aria-label="'+h(title)+'"'+(opts.placeholder?' placeholder="'+h(opts.placeholder)+'"':'');
  const input=opts.area?`<textarea ${attrs} maxlength="${opts.max??4000}" rows="${opts.area}">${h(value)}</textarea>`:
    opts.number?`<input ${attrs} type="number" step="${opts.step||1}" min="${opts.min??-999}" max="${opts.max??999}" inputmode="${opts.min>=0?'numeric':'decimal'}"${opts.nullable?' data-null':''}>`:
    `<input ${attrs} type="text" maxlength="${opts.max??120}" autocomplete="off">`;
  return `<label class="cb-field ${opts.cls||''}"><span>${/^coins\.(pp|gp|ep|sp|cp)$/.test(name)?coinIcon(name.slice(6),14):''}${h(title)}</span>${input}</label>`;
}
export const numeric=(key,title,value,min=-999,max=999,nullable=false)=>field(key,title,value,{number:true,min,max,nullable});
export const options=(values,current)=>values.map(v=>{
  const [key,name,off]=Array.isArray(v)?v:[v,pretty(v)];
  return `<option value="${h(key)}"${String(key)===String(current)?' selected':''}${off?' disabled':''}>${h(name)}</option>`;
}).join('');
export const select=(key,title,values,current,cls='')=>`<label class="cb-field ${cls}"><span>${h(title)}</span><select name="${h(key)}" data-field="${h(key)}" aria-label="${h(title)}">${options(values,current)}</select></label>`;
export const toggle=(key,title,value,note='')=>`<label class="cb-toggle"><span>${h(title)}${note?`<small>${h(note)}</small>`:''}</span><input type="checkbox" name="${h(key)}" data-field="${h(key)}"${value?' checked':''}></label>`;
export const segment=(action,value,choices)=>`<div class="cb-segment">${choices.map(([key,name])=>button(action,name,key,value===key?'on':'')).join('')}</div>`;
export const warn=(msg)=>msg?`<p class="cb-warn">${icon('Info',15)}<span>${h(msg)}</span></p>`:'';
export const chips=(values,cls='')=>row(values.map(s=>badge(s,cls)).join(''),'cb-tags');
export const optional=(values,current,placeholder='Choose…',custom=false)=>[['',placeholder],...values,
  ...(current&&!values.includes(current)?[[current,current]]:[]),...(custom?[['__custom','Custom…']]:[])];
export function multiple(id,title,values,current,count,display=pretty,allow=false) {
  const extra=current.filter(x=>!values.includes(x));
  const choice=(value,i)=>`<label class="cb-choice ${current.includes(value)?'checked':''} ${extra.includes(value)&&!allow?'invalid':''}">
    <input type="checkbox" data-choice="${h(id)}" value="${h(value)}" data-limit="${count}"${current.includes(value)?' checked':''}>
    <span>${h(display(value))}</span></label>`;
  return `<div class="cb-choices"><div class="cb-label">${h(title)}${badge(current.length+' / '+count,current.length>count?'warn':current.length===count?'ready':'')}</div>
    <div class="cb-choice-grid">${[...extra,...values].map(choice).join('')}</div>
    ${allow?button('extraPick','Custom choice',id,'cb-link','Plus'):''}</div>`;
}
export function descriptor(b,d) {
  d=visibleChoices(b,d);
  const fields=choiceFields(b,d);
  if (!/\.(?:maneuvers|shots|metamagic|invocations?|power)$/.test(d.key)) return fields;
  const options=d.options.filter(name=>Object.hasOwn(optionTips,name)||Object.hasOwn(optionTips,name.replace(/ \(.+\)$/,'')));
  if (!options.length) return fields;
  const selected=many(b,d.key);
  const rules=options.map(name=>{
    const tip=optionTips[name]||optionTips[name.replace(/ \(.+\)$/,'')],cost=optionCost(name);
    return `<div>${row(`<b>${h(name)}</b>`+(cost?badge(cost.label):'')+(selected.includes(name)?badge('Selected','ready'):''))}${hint(tip)}</div>`;
  }).join('');
  return fields+group('options-'+d.key,'Compare options',d.title+' · '+options.length,rules);
}
function choiceFields(b,d) {
  const {key,title,limit,options:values}=d;
  const custom=d.custom&&b.settings.homebrew;
  const chosen=many(b,key);
  if (limit===1) return select('pick:'+key,title,optional(values,chosen[0],'Choose…',custom),chosen[0]||'');
  if (values.length<=25) return multiple('pick:'+key,title,values,chosen,limit,pretty,custom);
  return `<div class="cb-choices"><div class="cb-label">${h(title)}${badge(chosen.length+' / '+limit)}</div>
    ${grid(Array.from({length:Math.max(limit,chosen.length)},(_,i)=>select('pickAt:'+key+':'+i,title+' '+(i+1),
      optional(values.filter(x=>x===chosen[i]||!chosen.includes(x)),chosen[i],'Choose…',custom),chosen[i]||'')).join(''))}</div>`;
}
export const descriptorsView=(ctx,section,feature)=>ctx.defs.filter(d=>d.section===section&&(!feature||d.feature===feature)).map(d=>descriptor(ctx.b,d)).join('');
export const statLine=r=>`<div class="cb-stats">${stats.map((s,i)=>`<div><small>${letters[i]}</small><b>${r.scores[i]}</b><span>${signed(r.mods[i])}</span></div>`).join('')}</div>`;
export function filters(view,placeholder,search,controls='') {
  return `<div class="cb-filters"><label>${icon('Search',16)}<input type="search" data-search="${view}" autocomplete="off" placeholder="${h(placeholder)}" aria-label="${h(placeholder)}" value="${h(search)}"></label>${controls}</div>`;
}
