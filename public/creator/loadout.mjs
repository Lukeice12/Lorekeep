// Lazy-loaded by live sheets so a map-only tab never pays for the catalogs.
import {comparisonForm,compareReport} from './beyond-list.mjs';
import {h,icon} from '../shared.mjs';
import {goldText,copper,purse} from '../coin-model.mjs';
import {coinIcon} from '../coin-view.mjs';
import {chosenFeats} from './choices.mjs';
import {catalogItem} from './armory.mjs';
import {armoryFilters,browseControls,storeList,bundleCount,updateBundles} from './equipment.mjs';

export function browseEquipment(getModel,send) {
  const ui=armoryFilters(),dialog=document.createElement('dialog');
  const id=getModel().sheet.id;
  dialog.className='character-builder cb-library';
  dialog.setAttribute('aria-labelledby','gear-library-title');
  dialog.innerHTML=`<header><div>${icon('Backpack',23)}<div><h2 id="gear-library-title">Browse equipment</h2>
    <small data-gear-purse></small></div></div><button type="button" aria-label="Close equipment" data-gear-close>${icon('X',18)}</button></header>
    <div class="cb-library-body"><section data-gear-controls></section>${comparisonForm()}<div data-results="item"></div></div>
    <footer><span role="status" data-gear-status></span><button type="button" data-gear-close class="cb-primary">Done</button></footer>`;
  document.body.append(dialog);
  const el=sel=>dialog.querySelector(sel);
  const controls=el('[data-gear-controls]'),results=el('[data-results]'),status=el('[data-gear-status]'),body=el('.cb-library-body');
  function report(message='',error=false){
    status.classList.toggle('cb-library-warning',error);
    status.textContent=message||'Add an item for free or pay its listed price from your purse.';
  }
  function update(reset=true) {
    const {sheet}=getModel();
    if(!sheet||sheet.id!==id)return dialog.close();
    const coins=purse(sheet.details);
    el('[data-gear-purse]').innerHTML=`${h(sheet.name)} · ${coinIcon('gp',14)} ${h(goldText(copper(coins)))} GP in purse`;
    const opened=reset?[]:[...results.querySelectorAll('details[open]')].map(e=>e.dataset.panel);
    const top=body.scrollTop;
    results.innerHTML=storeList({b:{coins},r:{feats:sheet.build?chosenFeats(sheet.build):[]},ui});
    for(const panel of results.querySelectorAll('details'))if(opened.includes(panel.dataset.panel))panel.open=true;
    body.scrollTop=reset?0:top;
  }
  let pending=false;
  const reset=()=>{
    controls.innerHTML=browseControls(ui);
    report();update();el('input[type=search]').focus();
  };
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('cancel',e=>{if(pending)e.preventDefault();});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  results.oninput=e=>updateBundles(e.target);
  controls.oninput=e=>{
    if(!e.target.dataset.search)return;
    ui.itemSearch=e.target.value;ui.gearPage=0;update();
  };
  controls.onchange=e=>{
    if(!e.target.matches('select[data-field]'))return;
    ui[e.target.dataset.field.slice(5)]=e.target.value;
    ui.gearPage=0;update();
  };
  dialog.onclick=async e=>{
    e.stopPropagation();
    const button=e.target.closest('button');
    if(!button||pending)return;
    if(button.hasAttribute('data-gear-close'))return dialog.close();
    const {cb,value}=button.dataset;
    if(cb==='compareGear'||cb==='compareClear'){
      const input=el('[data-list-compare]'),panel=el('[data-list-report]');
      if(cb==='compareClear'){input.value='';panel.replaceChildren();return;}
      try {panel.innerHTML=compareReport(input.value);}catch(error){panel.textContent=error.message;}return;
    }
    if(cb==='compareJump'){
      const match=catalogItem(value);
      Object.assign(ui,armoryFilters(),{gearEdition:String(match.year),itemSearch:match.name});
      el('.cb-compare').open=false;reset();return;
    }
    if(cb==='gearPage'){ui.gearPage=+value;update();return;}
    if(cb==='gearClear'){Object.assign(ui,armoryFilters());reset();return;}
    if(!['buy','addItem'].includes(cb))return;
    const c=catalogItem(value),model=getModel();
    if(!c||model.sheet?.id!==id)return dialog.close();
    pending=true;dialog.setAttribute('aria-busy','true');report('Saving…');
    try{
      const quantity=bundleCount(results,value),count=c.size*quantity;
      await send({action:'armory',catalog:value,buy:cb==='buy',quantity},model,true);
      update(false);
      report((c.service?'Paid for ':cb==='buy'?'Bought ':'Added ')+(count>1?count+' × ':'')+c.name+'.');
    }catch(error){update(false);report(error.message,true);}
    finally{pending=false;dialog.removeAttribute('aria-busy');}
  };
  dialog.showModal();
  reset();
  return dialog;
}
