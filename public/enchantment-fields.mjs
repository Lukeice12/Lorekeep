import {h} from './shared.mjs';
import {enchants,distances,abilities,damageTypes,validEnchantment,enchantmentSummary} from './enchantment.mjs';

export function enchantmentFields(m={}){
  const e=m.enchant||{};
  const bonus=(k,label,max)=>`<label>${h(label)}<input type="number" step="1" min="0" max="${max}"
    name="enchant-${k}" placeholder="—" value="${h(e[k]??'')}"></label>`;
  const type=(k,label)=>`<label>${label}<select name="enchant-${k}"><option value="">None</option>${
    damageTypes.map(v=>`<option${e[k]===v?' selected':''}>${v}</option>`).join('')}</select></label>`;
  const fields=(title,body)=>`<fieldset><legend>${title}</legend><div class="enchant-grid">${body}</div></fieldset>`;
  return `<details class="enchant-fields" data-enchantment>
    <summary>While equipped${m.enchant?' · '+h(enchantmentSummary(e)):' · Add magic bonuses'}</summary>
    <p>These bonuses apply once per item name. Items requiring attunement also need a bond. Blank fields have no effect.</p>
    ${fields('Bonuses',Object.entries(enchants).map(([k,[name,max]])=>bonus(k,name+(k==='speed'?' (ft.)':''),max)).join(''))}
    ${fields('Minimum ability scores',Object.entries(abilities).map(([k,name])=>bonus(k,name,30)).join(''))}
    ${fields('Movement and vision (ft.)',Object.entries(distances).map(([k,name])=>bonus(k,name,240)).join(''))}
    ${fields('Defenses',type('resist','Resistance')+type('immune','Immunity'))}
  </details>`;
}
export function readEnchantment(form,m){
  const parent=form.querySelector('[data-enchantment]');
  if(!parent)return;
  const result={};
  for(const el of parent.querySelectorAll('[name^="enchant-"]')){
    const name=el.name.slice(8);
    if(!el.value||el.value==='0')continue;
    result[name]=el.type==='number'?Number(el.value):el.value;
  }
  if(!Object.keys(result).length){delete m.enchant;return;}
  if(!validEnchantment(result))throw Error('Check the values under While equipped.');
  m.enchant=result;
  m.magic=true;
  m.canEquip=true;
}
