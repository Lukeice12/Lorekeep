import {h,icon} from './shared.mjs';
import {coinBags,coinSettings,denominations,copper,purse,price,units,goldText,lifestyles,coinCount,maxCoin} from './coin-model.mjs';
import {gearIndex} from './creator/gear.mjs';
import {carryFactor,containerRule,storageWeight,inventoryLoad} from './container-load.mjs';

// Each metal has a distinct silhouette as well as a colour. Flat facets
// keep the mint marks legible in a 14 px field label on either theme.
const faces={
  pp:['M12 1 22 12 12 23 2 12Z','#626574','#bdc3cf','#f6f7ff','M12 6 17 12 12 18 7 12Z'],
  gp:['M3 2H21L18 9V15L21 22H3L6 15V9Z','#99500b','#e89d20','#ffe492','M8 6H16L14 12 16 18H8L10 12Z'],
  ep:['M6 3H18L23 12 18 21H6L1 12Z','#435b71','#89a6b8','#d7ecfb','M8 7H16L19 12 16 17H8L5 12Z'],
  sp:['M12 1 23 21H1Z','#645e5d','#b2b1ad','#f4f3e9','M12 8 17 18H7Z'],
  cp:['M6 2H18L22 6V18L18 22H6L2 18V6Z','#863d29','#c37656','#ffbf9b','M8 8H16V16H8Z'],
};
export function coinIcon(unit,size=17) {
  const [path,shadow,base,light,stamp]=faces[unit];
  return `<svg class="hs-coin" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">
    <path d="${path}" fill="${shadow}" stroke="${shadow}" stroke-linejoin="round" stroke-width="1.5"/>
    <path d="${path}" fill="${base}" transform="translate(1 0) scale(.91 .9)"/>
    <path d="${path}" stroke="${light}" fill="none" stroke-width="1.7" stroke-dasharray="17 36 20 80" transform="translate(1.7 1.4) scale(.85 .82)"/>
    <path d="${stamp}" fill="${shadow}" opacity=".72"/><path d="${stamp}" fill="${base}" transform="translate(1 2.8) scale(.91 .84)"/>
    <path d="M10 10 14 9 12 13Z" fill="${light}"/></svg>`;
}
const count=n=>(n||0).toLocaleString('en-US');
const pounds=n=>n.toLocaleString('en-US',{maximumFractionDigits:3})+' lb.';
const gold=coins=>`${goldText(copper(coins))} ${coinIcon('gp',16)}<span class="hc-unit">gp</span>`;
export const itemRule=row=>gearIndex.get(row.meta?.base||row.name)||gearIndex.get(row.name.replaceAll("'",'’'));
const listedWeight=row=>row.meta?.weight??itemRule(row)?.weight;
export const itemWeight=row=>storageWeight(listedWeight(row),containerRule(row.meta?.catalog,row.meta?.base||row.name,row.meta?.legacy),row.meta);
export const rowWeight=row=>(itemWeight(row)||0)*(row.quantity??1);
export function inventorySummary(e){
  const d=e.details||{};
  return inventoryLoad(d.inventory||[],{coins:d.coins,wallet:d.wallet,ignoreCoins:coinSettings(e).ignoreWeight,
    legacy:e.build?.settings?.rules==='2014',weightOf:listedWeight});
}
export function loadInfo(e,{weight,coinWeight,unknown}=inventorySummary(e)) {
  const d=e.details||{};
  const large=/^(?:Goliath|Firbolg|Bugbear|Orc \(Legacy\))/i.test(e.species||'')||d.features?.some(f=>f.name==='Powerful Build');
  const factor=carryFactor(d.size,large);
  const capacity=e.scores?.[0]?e.scores[0]*15*factor:null;
  const mode=(e.build?.settings||e.details?.origins?.settings)?.weight;
  const variant=mode==='variant';
  const load=capacity?weight/capacity:0;
  const status=mode==='off'?'Weight tracking off':!capacity?'Carried':
    load>1?'Over capacity':variant&&load>2/3?'Heavily encumbered':variant&&load>1/3?'Encumbered':'Unencumbered';
  return {weight,capacity,status,coinWeight,unknown};
}
export function wealth(ctx,summary) {
  const {weight,capacity,status,unknown}=loadInfo(ctx.e,summary);
  const coins=ctx.d.coins;
  const values=units.map(k=>`<span title="${denominations[k].name}">${coinIcon(k)}<b>${count(coins?.[k])}</b> ${k.toUpperCase()}</span>`).join('');
  return `<div class="hs-pack-head">
    <button class="hs-load" type="button" ${ctx.preview?'disabled':'data-hero="info" data-value="Encumbrance"'}>
      <small>Weight carried</small><b>${pounds(weight)}${unknown?'+':''}</b>
      <span>${status}${capacity?' · '+pounds(capacity)+' max':''}</span></button>
    <button class="hs-balance" type="button" ${ctx.preview?'disabled':'data-hero="wallet"'} aria-label="Manage coin, ${goldText(copper(coins))} gold pieces">
      <span class="hs-wallet-title"><small>Manage coin</small><strong>${gold(coins)}</strong>${icon('ChevronRight',15)}</span>
      <span class="hs-money">${values}</span></button></div>`;
}
export function bagLabel(d,key) {
  const bags=coinBags(d),i=bags.findIndex(b=>b.meta.ref===key);
  if (i===-1) return 'Equipment';
  const name=bags[i].name;
  return name+(bags.filter(b=>b.name===name).length>1?' #'+(1+bags.slice(0,i).filter(b=>b.name===name).length):'');
}
const options=(values,current)=>values.map(([k,label])=>`<option value="${h(k)}" ${k===current?'selected':''}>${h(label)}</option>`).join('');
const check=(key,title,on,hint)=>`<label class="hd-check"><input type="checkbox" name="${key}" ${on?'checked':''}><span>${title}<small>${hint}</small></span></label>`;
export function walletView(e,state) {
  const d=e.details||{},cfg=coinSettings(e),bags=coinBags(d);
  const sources=[['','My coin'],...(cfg.containers?bags.map(b=>[b.meta.ref,bagLabel(d,b.meta.ref)]):[])];
  if (!sources.some(([key])=>key===state.from)) state.from='';
  const balance=purse(d,state.from),other=sources.filter(([k])=>k!==state.from);
  const chosen=d.lifestyle??e.build?.lifestyle??'';
  const life=Object.hasOwn(lifestyles,chosen)?lifestyles[chosen]:null;
  const menu=[['','Choose a lifestyle'],...Object.entries(lifestyles).map(([k,[cost]])=>[k,k+' ('+price(cost)+')'])];
  const canMove=other.length>0;
  return `<div class="hd-wallet">
    <details class="hd-coin-settings" data-fold="settings"><summary>${icon('Settings2',15)}Settings</summary>
      ${check('ignoreWeight','Ignore coin weight',cfg.ignoreWeight,'50 coins weigh 1 lb.')}
      ${check('containers','Keep coins in containers',cfg.containers,'Turning this off returns every coin to your purse.')}
    </details>
    <div class="hd-section"><h3>${canMove?'Coin location':'My coin'}</h3>
      ${canMove?`<select name="from" aria-label="Coin location">${options(sources,state.from)}</select>
        <div class="hd-total"><span>All locations</span><strong>${gold(d.coins)}</strong></div>`:''}
      <details class="hd-breakdown" data-fold="balance" open>
        <summary><b>Total in gp</b><strong>${gold(balance)}</strong>${icon('ChevronDown',15)}</summary>
        ${units.map(k=>`<div>${coinIcon(k,20)}<span>${denominations[k].name} (${k})<small>${denominations[k].exchange}</small></span>
          <b>${count(balance[k])}</b></div>`).join('')}
      </details>
      ${cfg.ignoreWeight?'':`<small>Coin weight · ${pounds(coinCount(balance)/50)}</small>`}
    </div>
    <section class="hd-section">
      <h3>Adjust coin</h3>
      <div class="hd-amounts">${units.map(k=>`<label><span>${coinIcon(k,14)}${k.toUpperCase()}</span>
        <input aria-label="${denominations[k].name} adjustment" type="number" step="1" min="0" max="${maxCoin}" inputmode="numeric" name="${k}" placeholder="0"></label>`).join('')}</div>
      <div class="hd-coin-actions">
        <button type="button" data-coin="add" class="hd-add">+ Add</button>
        <button type="button" data-coin="remove" class="hd-remove">− Remove</button>
        <button type="button" data-coin="clear">× Clear</button>
      </div>
      ${check('makeChange','Make change',false,'Remove by value and return the difference.')}
      ${canMove?`<div class="hd-move"><select name="to" aria-label="Move coin to">${options(other,state.to)}</select>
         <button type="button" data-coin="move">Move to</button></div>`:cfg.containers?'<small>Add a container such as a backpack to split your money.</small>':''}
    </section>
    <section class="hd-section"><h3>Lifestyle expenses</h3>
      <select aria-label="Lifestyle" name="lifestyle">${options(menu,chosen)}</select>
      ${life?`<details data-fold="lifestyle"><summary>${h(chosen)} details ${icon('ChevronDown',14)}</summary>
        <p>${h(life[1])}</p><small>${price(life[0])} per day. Only the Pay button spends money.</small></details>
        ${life[0]?`<div class="hd-expense"><label>Days<input aria-label="Days of expenses" name="days" type="number" min="1" max="365" value="1" inputmode="numeric"></label>
          <button type="button" data-coin="expense" data-rate="${life[0]}">Pay ${price(life[0])}</button></div>`:''}`:''}
    </section>
    <small>Changes stay on this character in Lorekeep. Campaign funds are separate.</small></div>`;
}
export function bindWallet(root,state,redraw,send,report) {
  const input=k=>root.querySelector('[name="'+k+'"]');
  const amount=()=>Object.fromEntries(units.flatMap(k=>input(k).value?[[k,input(k).valueAsNumber]]:[]));
  const clear=()=>{for(const k of units) input(k).value='';};
  const submit=async v=>{
    try {
      if (root.getAttribute('aria-busy')==='true') return;
      root.setAttribute('aria-busy','true');
      report('');
      await send({action:'wallet',value:v});
      if (['add','remove','pay','move'].includes(v.op)) clear();
      report(v.op==='move'?'Coins moved.':v.op==='expense'?'Expenses paid.':v.op==='settings'?'Settings saved.':v.op==='lifestyle'?'Lifestyle saved.':'Coins updated.',false);
    } catch (e) {report(e.message);}
    finally {root.removeAttribute('aria-busy');}
  };
  if (input('from')) input('from').onchange=e=>{state.from=e.target.value;state.to='';redraw();};
  if (input('to')) input('to').onchange=e=>{state.to=e.target.value;};
  for (const k of ['ignoreWeight','containers']) input(k).onchange=()=>submit({op:'settings',
    ignoreWeight:input('ignoreWeight').checked,containers:input('containers').checked});
  input('lifestyle').onchange=e=>submit({op:'lifestyle',name:e.target.value});
  if (input('days')) input('days').oninput=e=>{
    const button=root.querySelector('[data-coin=expense]');
    button.textContent=e.target.validity.valid&&e.target.value?'Pay '+price(+button.dataset.rate*e.target.valueAsNumber):'Pay';
  };
  for (const button of root.querySelectorAll('[data-coin]')) button.onclick=()=>{
    let op=button.dataset.coin;
    if (op==='clear') {clear();report('');input('pp').focus();return;}
    if (op==='expense') {
      if (!input('days').value||!input('days').reportValidity()) return report('Choose 1 to 365 days.');
      return submit({op,from:state.from,days:input('days').valueAsNumber});
    }
    if (units.some(k=>!input(k).reportValidity())) return;
    if (!copper(amount())) return report('Enter a coin amount first.');
    if (op==='remove'&&input('makeChange').checked) op='pay';
    submit({op,from:state.from,amount:amount(),...(op==='move'?{to:input('to').value}:{})});
  };
}
