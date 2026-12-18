import {enchantmentSummary} from '../enchantment.mjs';
import {workshop,recipeItems,readyPlan} from './workbench.mjs';
import {startingKit} from './classic-equipment.mjs';
import {classic} from './classic.mjs';
import {featureKey,rulePanel} from './rules.mjs';
import {h,icon} from '../shared.mjs';
import {block,button,grid,group,badge,select,numeric,field,toggle,hint,warn,filters,segment} from './controls.mjs';
import {core,backgrounds} from './catalog.mjs';
import {equipmentGroups,rarities,catalogItem,gearRule,queryArmory} from './armory.mjs';
import {itemRule,packContents,copper,costText,purchasePrice,scoreSummary} from './mechanics.mjs';
const number=n=>Number(n.toFixed(2));
const info=g=>[g.group,g.attackOnly?'No damage':g.die?g.die+' '+g.type:'',g.ac?(g.group==='Shield'?'+':'')+g.ac+' AC':'',
  g.stealth?'Stealth D':'',g.required?'STR '+g.required:'',g.mastery,g.traits].filter(Boolean).join(' · ');
function kit(ctx,section) {
  const b=ctx.b,forClass=section==='class';
  const base=forClass?core[b.classes[0]?.name]:backgrounds[b.background];
  const taken=forClass?b.sourceClass:b.sourceOrigin;
  if (!base||taken) return '';
  const name=forClass?b.classes[0].name:b.background;
  const preview=pack=>packContents(b,pack,section).map(i=>(i.quantity>1?i.quantity+' × ':'')+i.name+(i.equipped?' (equipped)':''));
  const legacy=forClass&&startingKit(b,ctx.r.trained,scoreSummary(b).map(v=>v.total));
  if(legacy){
    const choices=legacy.fields.map(f=>select('pick:'+f.key,f.title,f.values,f.current)).join('');
    const list=preview(legacy.pack);
    const wealth=legacy.dice+'d4'+(legacy.factor===10?' × 10':'')+' GP';
    return `<div class="cb-kit"><h4>${h(name)} · 2014</h4>
      <section>${grid(choices)}${rulePanel(featureKey(name,'Equipment',true),{fold:'Starting equipment rules'})}</section>
      <div><span>${hint(list.join(', '))}</span>${button('pack','Take equipment','class:0','cb-small','Package')}</div>
      ${!b.sourceOrigin&&b.settings.dice?`<div><span><b>Starting wealth · ${wealth}</b>${hint('Roll gold to buy your own gear. This replaces both starting packages.')}</span>
        ${button('pack','Roll starting gold','class:wealth','cb-small','Dices')}</div>`:''}</div>`;
  }
  return `<div class="cb-kit"><h4>${h(name)} · ${forClass?'Class':'Background'}</h4>
    ${base.packs.map((pack,i)=>{
      const list=preview(pack);
      return `<div><span><b>Option ${String.fromCharCode(i+65)} · ${pack[0]} GP</b>${hint(list.join(', '))}</span>${button('pack','Take equipment',section+':'+i,'cb-small','Package')}</div>`;
    }).join('')}
    ${base.gold===0||!forClass&&classic(b.classes[0])&&base.older?'':`<div><span><b>Gold only</b>${hint('Buy your own starting items below.')}</span>
    ${button('pack','Take '+(base.gold??50)+' GP',section+':gold','','Plus')}</div>`}</div>`;
}
export const armoryFilters=()=>({itemSearch:'',gearGroup:'',gearEdition:'all',gearKind:'',gearAttune:'',gearRarity:'',gearPage:0});
export function browseControls(ui){
  return `<div class="cb-gear-filters">${filters('item','Search equipment…',ui.itemSearch,
    select('view:gearEdition','Rules',[['24','2024'],['14','2014'],['all','Both editions']],ui.gearEdition,'cb-compact')+
    select('view:gearKind','Type',[['','Everything'],['magic','Magic items'],['ordinary','Mundane']],ui.gearKind,'cb-compact'))}
    <div class="cb-row">${select('view:gearGroup','Category',[['','All items'],...equipmentGroups],ui.gearGroup,'cb-compact')}
    ${select('view:gearRarity','Rarity',[['','Any rarity'],...rarities],ui.gearRarity,'cb-compact')}
    ${select('view:gearAttune','Attunement',[['','Either'],['yes','Required'],['no','None']],ui.gearAttune,'cb-compact')}
    ${button('gearClear','Reset filters','','cb-link','RotateCcw')}</div></div>`;
}
const names={Weapon:'Sword',Armor:'Shield',Shield:'Shield',Wand:'WandSparkles',Staff:'WandSparkles',Scroll:'ScrollText',Potion:'HeartPulse',
  Gemstone:'Gem',Mount:'Footprints',Ring:'Gem','Wondrous Item':'Sparkles',Ammunition:'Target',Services:'Coins','Waterborne Vehicle':'Ship','Land Vehicle':'Package'};
const metadata=c=>[c.year===14?'2014':'2024',c.category,c.rarity,c.attune?'Attunement':'',c.chargeMax?c.chargeMax+' charges':'',
    c.weight?number(c.weight*c.size)+' lb.':''].filter(Boolean).join(' · ');
export function bundleCount(root,id){
  const field=root.querySelector('[data-bundles="'+id+'"]');
  if(!field)return 1;
  if(!field.checkValidity())throw Error('Choose a whole number between 1 and 999.');
  return field.valueAsNumber;
}
export function updateBundles(input){
  if(!input.matches('[data-bundles]'))return false;
  const row=input.closest('.cb-gear-entry'),c=catalogItem(input.dataset.bundles);
  const buy=row.querySelector('[data-cb=buy]'),add=row.querySelector('[data-cb=addItem]');
  const valid=input.checkValidity(),n=valid?input.valueAsNumber:0,count=n*c.size;
  if(add){
    add.disabled=!valid;
    add.querySelector('span').textContent=valid&&n>1?'Add '+count:'Add';
    add.title='Add '+count+' × '+c.name+' without paying';
    add.setAttribute('aria-label',add.title);
  }
  if(buy){
    const price=Number(input.dataset.price)*n;
    buy.disabled=!valid||price>Number(input.dataset.funds);
    buy.querySelector('span').textContent=valid?costText(price):'—';
    buy.title='Buy '+count+' × '+c.name+' for '+costText(price);
    buy.setAttribute('aria-label',buy.title);
  }
  return true;
}
function rulePreview(c,price,funds) {
  const g=gearRule(c);
  const bonus=[c.weapon?'+'+c.weapon+' to hit and damage':'',c.armor?'+'+c.armor+' to AC':''].filter(Boolean);
  return `<div class="cb-gear-rules">${g.die||g.ac?hint([info(g),...bonus].join(' · ')):''}
    ${c.canEquip||c.chargeMax?'':`<label class="cb-bundles">${c.size>1?'Packs of '+c.size:'Quantity'}
      <input type="number" min="1" max="999" step="1" value="1" required data-bundles="${c.id}" data-price="${price??0}" data-funds="${funds}"
        aria-label="Quantity of ${h(c.name)}${c.size>1?' packs':''}"></label>`}
    ${c.requirement?hint(c.requirement):''}
    ${c.description?`<div>${h(c.description)}</div>`:''}
    <small>${h(c.source)}${c.base&&c.base!==c.name?' · '+h(c.base):''}</small></div>`;
}
export function equipmentPrice(c,feats){
  return c.price==null?null:c.service||c.magic?c.price:purchasePrice(c.price,feats);
}
export function storeList(ctx) {
  const {ui,b,r}=ctx,funds=copper(b.coins);
  const {items,page,count,pages}=queryArmory({...ui,sources:b.settings?.sources});
  const nav=`<div class="cb-gear-nav"><span role="status">${count.toLocaleString('en-US')} ${count===1?'match':'matches'}</span>
    ${pages>1?`<div>${button('gearPage','',page-1,'cb-icon','ChevronLeft','Previous equipment page',page===0)}
    <small>${page+1} / ${pages}</small>${button('gearPage','',page+1,'cb-icon','ChevronRight','Next equipment page',page+1===pages)}</div>`:''}</div>`;
  return nav+(r.feats.includes('Crafter')?hint('Crafter · mundane equipment prices include your 20% discount.'):'')+
    (items.map(c=>{
      const price=equipmentPrice(c,r.feats);
      return `<div class="cb-stock cb-gear-entry">
        <i>${icon(names[c.category]||'Package',18)}</i>
        <details data-panel="stock-${c.id}"><summary><span><b>${h(c.name)}${c.size>1?' × '+c.size:''}</b>
         <small>${h(metadata(c))}</small></span>${icon('ChevronDown',14)}</summary>${rulePreview(c,price,funds)}</details>
        <div class="cb-gear-buttons">
        ${price!=null?button('buy',costText(price),c.id,'cb-small','','Buy '+c.name+' for '+costText(price),funds<price):''}
        ${c.service?'':button('addItem','Add',c.id,'cb-small cb-gear-add','Plus','Add '+c.name+' without paying')}
        </div></div>`;
    }).join('')||hint('No matches. Try both editions, reset filters or create a custom item.'))+(pages>1&&items.length>6?nav.replace('role="status"','aria-hidden="true"'):'');
}
function inventory(ctx) {
  const {b,sheet}=ctx;
  return b.items.map((item,i)=>{
    const g=itemRule(item,sheet),c=catalogItem(item.catalog);
    const status=g?.die?['Wield','Wielding']:g?.ac?['Wear','Wearing']:['Use','In use'];
    const extra=[item.craft?'Artificer · '+item.craft:'',g?.group,(item.weight??g?.weight)!=null?number(item.quantity*(item.weight??g?.weight))+' lb.':'',item.attuned?'Attuned':''].filter(Boolean).join(' · ');
    return `<div class="cb-own">
      <details data-panel="gear-${i}"><summary>${icon('ChevronRight',15)}<span><b>${h(item.name||'Unnamed item')}</b><small>${h(extra||'Custom item')}</small></span></summary>
        ${c?rulePreview(c):g?hint(info(g)):''}
        ${item.enchant?hint('While equipped · '+enchantmentSummary(item.enchant)):''}
        ${field('item:'+i+':name','Item name',item.name)}
        ${grid(numeric('item:'+i+':quantity','Quantity',item.quantity,0,999999)+field('item:'+i+':weight','Weight per item (lb.)',item.weight,{number:true,min:0,max:99999,nullable:true,step:'any',placeholder:g?.weight??'Unknown'}))}
        ${!c||c.attune||item.attuned?toggle('item:'+i+':attuned','Attuned',item.attuned):''}
        ${(c?.attune||item.bond)&&item.equipped&&!item.attuned?hint('Attune to use the magical properties.'):''}
        ${field('item:'+i+':notes','Notes',item.notes,{area:2,max:1000})}
        ${item.craft?button('detachCraft','Keep as ordinary inventory',i,'cb-link','Unlink')+hint('Detaching keeps the item and releases your Artificer slot. Use this for permanent gear supplied by your DM.'):''}
        ${button('removeItem',item.craft?'End creation and remove':'Remove item',i,'cb-danger','Trash2')}
        </details>
      <span class="cb-qty">× ${item.quantity}</span>
      ${button('wear',status[Number(item.equipped)],i,item.equipped?'cb-selected':'cb-small',item.equipped?'Check':'',status[Number(item.equipped)]+' '+item.name)}
    </div>`;
  }).join('')||hint('Your inventory is empty. Choose starting equipment or open Add items.');
}
function bench({b,ui}){
  const shop=workshop(b);
  if(!shop)return '';
  const {options,active,capacity,old,c}=shop;
  const title=old?'Infusions':'Replicate Magic Item',count=badge(active.length+' / '+capacity+' active');
  if(!options.length)return block(title,hint('Choose '+(old?'infusions':'plans')+' in Class to make equipment here.'),count);
  const plan=options.includes(ui.craftPlan)?ui.craftPlan:options[0];
  const variants=recipeItems(c,plan);
  const selected=variants.includes(ui.craftForm)?ui.craftForm:variants[0],item=catalogItem(selected);
  const {error}=readyPlan(b,plan);
  const inactive=b.items.filter(i=>i.craft&&!active.includes(i.craft)).map(i=>i.name);
  return block(title,grid(select('view:craftPlan',old?'Infusion':'Plan',options,plan)+
      (variants.length?select('view:craftForm','Resulting item',variants.map(id=>[id,catalogItem(id).name]),selected):''))+
    (item?group('craft-preview','Preview '+item.name,metadata(item),rulePreview(item)):'')+
    (error?hint(error):button('craft','Make item',selected,'cb-primary cb-craft','Hammer'))+
    hint(old?'Make a separate enchanted copy. Keep the original stowed until you end the infusion.':'Make the item at the end of a long rest. Equip and attune below.')+
    (inactive.length?warn('Inactive creations still in inventory · '+inactive.join(', ')+'. Remove them or detach them if they are permanent.'):''),count);
}
export function equipmentView(ctx) {
  const {ui,b,r}=ctx;
  const kits=kit(ctx,'class')+kit(ctx,'background');
  const custom=ui.customItem?`<div class="cb-new-item">
    ${field('view:customName','Custom item name',ui.customName)}
    ${button('customItem','Add to inventory','','cb-primary','Plus')}</div>`:'';
  return (kits?block('Starting equipment',kits,hint('Choose once per source.')):'')+
    bench(ctx)+
    block('Currency',grid(Object.keys({pp:1,gp:1,ep:1,sp:1,cp:1}).map(k=>numeric('coins.'+k,k.toUpperCase(),b.coins[k]||0,0,999999999)).join(''),'cb-coins')+
      hint('Purchases spend your character’s coins. Adding an item with + costs nothing. Campaign treasury balances stay separate.'),badge(costText(copper(b.coins))))+
    block('Equipment',
      segment('gearView',ui.gearView,[['owned','Inventory ('+b.items.length+')'],['browse','Add items']])+
      (b.settings.weight!=='off'?hint('Total weight '+number(r.weight)+' / '+r.capacity+' lb. · '+b.items.filter(i=>i.attuned).length+' attuned'+(r.penalty?' · Speed −'+r.penalty+' ft.':'')):'')+
      (r.worn.some(g=>g.traits?.includes('Two-Handed'))&&r.shield?warn('Stow your shield before using a two-handed weapon.'):'')+
      (ui.gearView==='owned'?`<div class="cb-owned">${inventory(ctx)}</div>`:
        browseControls(ui)+
        `<div data-results="item">${storeList(ctx)}</div>`),
      b.settings.homebrew?button('toggleCustom',ui.customItem?'Cancel':'Custom item','','cb-link','Plus')+custom:'');
}
