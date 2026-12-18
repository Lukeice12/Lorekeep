import {h,icon} from './shared.mjs';
import {parseDice} from './dice-model.mjs';
import {powerLimit,validPowers} from './authored-powers.mjs';

function card(a,i){
  const key='power-'+i+'-';
  return `<fieldset data-power="${i}"><legend>Item power</legend>
    <div class="br-grid">
      <label>Power name<input name="${key}name" required maxlength="80" placeholder="Winter’s breath" value="${h(a.name)}"></label>
      <label>Dice<input name="${key}dice" required maxlength="16" placeholder="2d6+3" value="${h(a.dice)}"></label>
      <label>Charge cost<input name="${key}cost" type="number" step="1" min="0" max="999" required value="${a.cost}"></label>
    </div>
    <label>Damage type or effect (optional)<input name="${key}effect" maxlength="100" placeholder="Cold · 15 ft. cone" value="${h(a.effect)}"></label>
    <div class="br-part-head">
      <label class="br-check"><input name="${key}equipped" type="checkbox" ${a.equipped?'checked':''}>Require equipped</label>
      <button type="button" data-brew="remove-power">${icon('X',15)}Remove power</button>
    </div></fieldset>`;
}

export function powerFields(m){
  const {refresh='manual',actions=[]}=m.powers||{};
  return `<div class="br-caption"><h4>Item powers</h4><small>Up to ${powerLimit} actions per item</small></div>
    <div data-power-options ${actions.length?'':'hidden'}>
      <label>Charge recovery<select name="power-refresh">
        ${[['manual','Manual'],['dawn','At dawn'],['dusk','At dusk']].map(([key,title])=>
          '<option value="'+key+'"'+(key===refresh?' selected':'')+'>'+title+'</option>').join('')}
      </select></label>
      <small>Powers share the Charges above. A cost of 0 spends no charges. Use the item panel to restore spent charges at the chosen time.
        Each roll on a consumable also spends one item. Apply the result at the table.</small>
    </div>
    <div data-power-list>${actions.map(card).join('')}</div>
    <div class="br-add"><button type="button" data-brew="add-power" ${actions.length===powerLimit?'disabled':''}>${icon('Plus',16)}Add power</button></div>`;
}

export function editPowers(form,button,type){
  const list=form.querySelector('[data-power-list]'),add=form.querySelector('[data-brew="add-power"]');
  let focus=add;
  if(button===add){
    if(list.children.length>=powerLimit)return;
    let i=0;
    while(list.querySelector('[data-power="'+i+'"]'))i++;
    const cost=Number(form.elements.chargeMax.value)>0?1:0;
    list.insertAdjacentHTML('beforeend',card({cost,equipped:type==='Weapon'},i));
    focus=list.lastElementChild.querySelector('input');
  }else button.closest('[data-power]').remove();
  form.querySelector('[data-power-options]').hidden=!list.children.length;
  add.disabled=list.children.length>=powerLimit;
  focus.focus();
}

export function readPowers(form,m){
  const actions=[];
  for(const node of form.querySelectorAll('[data-power]')){
    const input=key=>form.elements['power-'+node.dataset.power+'-'+key];
    const name=input('name').value.trim(),effect=input('effect').value.trim(),cost=input('cost').valueAsNumber;
    if(!name)throw Error('Name each item power.');
    if(actions.some(a=>a.name.toLowerCase()===name.toLowerCase()))throw Error('Give each item power a distinct name.');
    let roll;
    try{roll=parseDice(input('dice').value);}catch{}
    if(!roll?.count)throw Error('Enter dice for '+name+', such as 2d6 or 1d8+3.');
    if(!Number.isInteger(cost)||cost<0||cost>(m.chargeMax||0))
      throw Error('Set Charges to cover the cost of '+name+' or lower the cost. Use 0 for no charge cost.');
    actions.push({name,dice:roll.formula,cost,equipped:input('equipped').checked,...(effect?{effect}:{})});
  }
  if(!actions.length){delete m.powers;return;}
  m.powers={refresh:form.elements['power-refresh'].value,actions};
  m.magic=true;
  if(actions.some(a=>a.equipped))m.canEquip=true;
  if(!validPowers(m.powers,m))throw Error('Check the item powers. Use plain names and effects without angle brackets.');
}
