import {h,icon} from '../shared.mjs';
import {block,button,grid,group,badge,select,numeric,field,toggle,hint,warn,filters,segment} from './controls.mjs';
import {core,backgrounds} from './catalog.mjs';
import {gear} from './gear.mjs';
import {itemRule,packContents,copper,costText,purchasePrice} from './mechanics.mjs';
const number=n=>Number(n.toFixed(2));
const info=g=>[g.group,g.die?g.die+' '+g.type:'',g.ac?(g.group==='Shield'?'+':'')+g.ac+' AC':'',
  g.stealth?'Stealth D':'',g.required?'STR '+g.required:'',g.mastery,g.traits].filter(Boolean).join(' · ');
function kit(ctx,section) {
  const b=ctx.b,forClass=section==='class';
  const base=forClass?core[b.classes[0]?.name]:backgrounds[b.background];
  const taken=forClass?b.sourceClass:b.sourceOrigin;
  if (!base||taken) return '';
  const name=forClass?b.classes[0].name:b.background;
  return `<div class="cb-kit"><h4>${h(name)} · ${forClass?'Class':'Background'}</h4>
    ${base.packs.map((pack,i)=>{
      const list=packContents(b,pack).map(item=>(item.quantity>1?item.quantity+' × ':'')+item.name);
      return `<div><span><b>Option ${String.fromCharCode(i+65)} · ${pack[0]} GP</b>${hint(list.join(', '))}</span>${button('pack','Take equipment',section+':'+i,'cb-small','Package')}</div>`;
    }).join('')}
    ${base.gold===0?'':`<div><span><b>Gold only</b>${hint('Buy your own starting items below.')}</span>
    ${button('pack','Take '+(base.gold??50)+' GP',section+':gold','','Plus')}</div>`}</div>`;
}
const groups=['Weapons','Armor','Gear','Tools','Ammunition','Focus','Gaming','Instrument'];
export function storeList(ctx) {
  const {ui,b}=ctx,q=ui.itemSearch.trim().toLowerCase(),funds=copper(b.coins);
  const items=gear.filter(g=>(!q||(g.name+' '+info(g)).toLowerCase().replaceAll('’',"'").includes(q.replaceAll('’',"'")))&&
    (!ui.gearGroup||ui.gearGroup===(g.die?'Weapons':g.ac?'Armor':g.group)));
  const cost=g=>purchasePrice(g.price,ctx.r.feats);
  return (ctx.r.feats.includes('Crafter')?hint('Crafter · prices include your 20% discount.'):'')+(items.map(g=>`<div class="cb-stock">
    <i>${icon(g.die?'Sword':g.ac?'Shield':'Package',18)}</i>
    <div><b>${h(g.name)}${g.size>1?' × '+g.size:''}</b><small>${h(info(g))} · ${number(g.weight*g.size)} lb.</small></div>
    ${button('buy',costText(cost(g)),g.name,'cb-small','','Buy '+g.name+' for '+costText(cost(g)),funds<cost(g))}
    ${button('addItem','',g.name,'cb-icon','Plus','Add '+g.name+' without paying')}
    </div>`).join('')||hint('No matches. Choose another category or add your own item.'));
}
function inventory(ctx) {
  const {b,sheet}=ctx;
  return b.items.map((item,i)=>{
    const g=itemRule(item,sheet);
    const status=g?.die?['Wield','Wielding']:g?.ac?['Wear','Wearing']:['Use','In use'];
    const extra=[g?.group,(item.weight??g?.weight)!=null?number(item.quantity*(item.weight??g?.weight))+' lb.':'',item.attuned?'Attuned':''].filter(Boolean).join(' · ');
    return `<div class="cb-own">
      <details data-panel="gear-${i}"><summary>${icon('ChevronRight',15)}<span><b>${h(item.name||'Unnamed item')}</b><small>${h(extra||'Custom item')}</small></span></summary>
        ${g?hint(info(g)):''}
        ${field('item:'+i+':name','Item name',item.name)}
        ${grid(numeric('item:'+i+':quantity','Quantity',item.quantity,0,999999)+field('item:'+i+':weight','Weight per item (lb.)',item.weight,{number:true,min:0,max:99999,nullable:true,step:'any',placeholder:g?.weight??'Unknown'}))}
        ${toggle('item:'+i+':attuned','Attuned',item.attuned)}
        ${field('item:'+i+':notes','Notes',item.notes,{area:2,max:1000})}
        ${button('removeItem','Remove item',i,'cb-danger','Trash2')}
        </details>
      <span class="cb-qty">× ${item.quantity}</span>
      ${button('wear',status[Number(item.equipped)],i,item.equipped?'cb-selected':'cb-small',item.equipped?'Check':'',status[Number(item.equipped)]+' '+item.name)}
    </div>`;
  }).join('')||hint('Your inventory is empty. Choose starting equipment or open Add items.');
}
export function equipmentView(ctx) {
  const {ui,b,r}=ctx;
  const kits=kit(ctx,'class')+kit(ctx,'background');
  const custom=ui.customItem?`<div class="cb-new-item">
    ${field('view:customName','Custom item name',ui.customName)}
    ${button('customItem','Add to inventory','','cb-primary','Plus')}</div>`:'';
  return (kits?block('Starting equipment',kits,hint('Choose once per source.')):'')+
    block('Currency',grid(Object.keys({pp:1,gp:1,ep:1,sp:1,cp:1}).map(k=>numeric('coins.'+k,k.toUpperCase(),b.coins[k]||0,0,999999999)).join(''),'cb-coins')+
      hint('Purchases spend your character’s coins. Adding an item with + costs nothing. Campaign treasury balances stay separate.'),badge(costText(copper(b.coins))))+
    block('Equipment',
      segment('gearView',ui.gearView,[['owned','Inventory ('+b.items.length+')'],['browse','Add items']])+
      (b.settings.weight!=='off'?hint('Total weight '+number(r.weight)+' / '+r.capacity+' lb. · '+b.items.filter(i=>i.attuned).length+' attuned'+(r.penalty?' · Speed −'+r.penalty+' ft.':'')):'')+
      (r.worn.some(g=>g.traits?.includes('Two-Handed'))&&r.shield?warn('Stow your shield before using a two-handed weapon.'):'')+
      (ui.gearView==='owned'?`<div class="cb-owned">${inventory(ctx)}</div>`:
        filters('item','Search equipment…',ui.itemSearch,select('view:gearGroup','Category',[['','All items'],...groups],ui.gearGroup,'cb-compact'))+
        `<div data-results="item">${storeList(ctx)}</div>`),
      b.settings.homebrew?button('toggleCustom',ui.customItem?'Cancel':'Custom item','','cb-link','Plus')+custom:'');
}
