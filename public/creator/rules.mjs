// Load the long-form CC BY references only when the sheet or builder
// actually opens a matching entry. Both editions work offline.
import {h} from '../shared.mjs';
import {features,magic} from './rule-index.mjs';
const clean=s=>String(s||'').trim().toLowerCase().replace(/[\W_]+/g,'');
const spells=new Map(magic.map(id=>[clean(id),id]));
const names=new Map();
const index=new Map();
for(const [year,source,name] of features){
  const id=[year,source,name].join('-');
  index.set(clean(id),id);
  const title=year+clean(name);
  if(names.has(title))names.set(title,null);
  else names.set(title,id);
}
const ancestors={'Mountain Dwarf':'Dwarf','Hill Dwarf':'Dwarf','Rock Gnome':'Gnome','Forest Gnome':'Gnome',
  'Wood Elf':'Elf','High Elf':'Elf','Drow':'Elf','Stout Halfling':'Halfling','Lightfoot Halfling':'Halfling'};
export const spellKey=(name,older=false)=>spells.get((older?'14':'24')+clean(name));
export function featureKey(source,name,older=false,fallback=false){
  const year=older?14:24;
  const parent=(source||'').replace(/ \((2014|2024)\)$/,'');
  const label=String(name||'').replace(/^.*? · /,'').replace(/ \((?:2014|2024)\)$/,'').replace(/ \((?:(?:one|two|three) uses?|level \d+ spell)\)$/,'');
  const find=s=>s&&index.get(clean(year+'-'+s+'-'+label));
  return find(parent)||find(Object.hasOwn(ancestors,parent)&&ancestors[parent])||
    (fallback&&(find('Feat')||names.get(year+clean(label))))||undefined;
}
export function rulePanel(id,options={}){
  if(!id)return '';
  const key=h(id);
  const card=`<article class="lk-rule" data-rule-ref="${key}" aria-busy="true"><small>Opening rules…</small></article>`;
  if(!options.fold)return card;
  return `<details data-fold="rule-${key}" data-panel="rule-${key}" class="lk-more"><summary>${h(options.fold)}</summary>${card}</details>`;
}
const prose=s=>s.split(/\n{2,}/).filter(Boolean).map(block=>{
  const lines=block.split('\n').map(l=>l.trim().replace(/^\||\|$/g,'').trim());
  const rows=lines.map(l=>l.split(/ +(?:·|\|) +/).map(x=>x.trim()));
  const width=rows[0].length;
  if(width>1&&lines.length>1&&rows.every(r=>r.length===width)){
    const markup=rows.map((r,i)=>{
      const tag=i?'td':'th';
      return '<tr>'+r.map(value=>`<${tag}>${h(value)}</${tag}>`).join('')+'</tr>';
    });
    return `<div class="lk-chart" tabindex="0"><table><thead>${markup[0]}</thead><tbody>${markup.slice(1).join('')}</tbody></table></div>`;
  }
  if(lines.length>1&&lines.every(l=>/^[-•] /.test(l)))return '<ul>'+lines.map(l=>'<li>'+h(l.slice(2))+'</li>').join('')+'</ul>';
  const emphasis=/^(Higher levels|Prerequisite|At Higher Levels|Using a Higher-Level Spell Slot|Cantrip Upgrade|Repeatable)(?:[.:]| ·) (.+)$/i;
  return '<p>'+lines.map(line=>{
    const lead=emphasis.exec(line);
    return lead?'<strong>'+h(lead[1])+'.</strong> '+h(lead[2]):h(line);
  }).join('<br>')+'</p>';
}).join('');
export function ruleHtml(bundle,id){
  const {spellText,featureText}=bundle;
  const [detail,material]=Object.hasOwn(spellText,id)?spellText[id]:[Object.hasOwn(featureText,id)?featureText[id]:''];
  if(!detail)return '';
  const year=id.startsWith('14-')?'2014 · SRD 5.1':'2024 · SRD 5.2.1';
  return `<header>${year}</header>${material?'<p><strong>Material</strong> · '+h(material)+'</p>':''}${prose(detail)}<small>Wizards of the Coast · CC BY 4.0</small>`;
}
export async function revealRules(root){
  if(!root)return;
  const targets=[...root.querySelectorAll('.lk-rule[aria-busy="true"]:not([data-loading])')].filter(e=>!e.closest('details:not([open])'));
  if(!targets.length)return;
  for(const el of targets)el.dataset.loading='1';
  try{
    const bundle=await import('./rules-text.mjs');
    for(const el of targets){
      if(!el.isConnected)continue;
      el.innerHTML=ruleHtml(bundle,el.dataset.ruleRef);
      el.removeAttribute('aria-busy');
    }
  }catch{
    for(const el of targets){
      el.textContent='The rules could not load. Reopen this entry to try again.';
      delete el.dataset.loading;
    }
  }
}
