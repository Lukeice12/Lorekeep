import {beastPool,formArmor} from './form-health.mjs';
import {passiveScore} from './feat-effects.mjs';
import {featureKey,spellKey,rulePanel} from './creator/rules.mjs';
import {classicSpellIndex} from './creator/classic.mjs';
import {h,icon} from './shared.mjs';
import {equipmentUses,storageLimit,storedLevels} from './item-powers.mjs';
import {enchantmentSummary} from './enchantment.mjs';
import {refreshLabel} from './authored-powers.mjs';
import {actionTimes,relatedRow} from './sheet-links.mjs';
import {roll,rollText,bloodControls,weaponRiteControls} from './hero-sheet.mjs';
import {abilities} from './table-share.mjs';
import {checks,modifier,ranks} from './sheet-details.mjs';
import {signed} from './dice-model.mjs';
import {canCast,castingOptions,quickSpellRoll,spellCastEffect} from './spell-casts.mjs';
import {rollMode,checkDetails,modeName} from './check-modes.mjs';
import {findSpell} from './creator/spells.mjs';
import {spellGuide} from './creator/spell-guide.mjs';
import {tipFor} from './creator/guide.mjs';
import {optionGroup,optionCost} from './creator/option-guide.mjs';
import {core,species,xpLevels} from './creator/catalog.mjs';
import {ancestryRules} from './creator/ancestries.mjs';
import {itemWeight,itemRule,bagLabel,rowWeight,loadInfo} from './coin-view.mjs';
import {price} from './coin-model.mjs';
import {profile,profileValue,profileText} from './sheet-profile.mjs';
import {sheetBackground} from './sheet-background.mjs';
import {abilityTips,combatActions,conditionTips,gearHint,masteryTips,propertyTips,skillTips} from './hero-reference.mjs';

const line=(key,value)=>value==null||value===''?'':`<div><dt>${h(key)}</dt><dd>${h(value)}</dd></div>`;
const list=(...lines)=>lines.some(Boolean)?`<dl>${lines.join('')}</dl>`:'';
const text=v=>v?`<p>${h(v)}</p>`:'';
const first=s=>s?s[0].toUpperCase()+s.slice(1):'';
const yes=v=>v==null?'':v?'Yes':'No';
const title=t=>`<h3>${h(t)}</h3>`;
const section=(heading,body)=>body?`<section class="hd-section">${heading?title(heading):''}${body}</section>`:'';
const join=(...items)=>items.filter(v=>v!=null&&v!==false&&v!=='').join(' · ');
const cmd=(action,label,attrs='',cls='')=>`<button type="button" class="${cls}" data-hero="${action}" ${attrs}>${h(label)}</button>`;
const weight=v=>v!=null?Number(v.toFixed(3))+' lb.':'';
const sub=(t,v)=>v?`<p><b>${h(t)}</b> ${h(v)}</p>`:'';
const adjust=ctx=>ctx.preview?'':cmd('edit','Edit sheet');
const read=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:'';
const attr=(key,value)=>`data-${key}="${h(value)}"`;
function unarmed(ctx,m,dice) {
  const stat=(m.stat||m.ability||1)-1;
  const mod=modifier(ctx.e.scores?.[stat]),pb=ctx.e.proficiency;
  const dc=pb!=null&&mod!=null?8+mod+pb:null;
  const against=dc==null?'against 8 + proficiency + your ability modifier':'against DC '+dc+' (8 '+signed(pb)+' proficiency '+signed(mod)+' '+abilities[stat]+')';
  return section('Unarmed Strike',text('Punch, kick, head-butt or otherwise strike within reach. Choose the effect before you resolve the attack.')+
    sub('Damage.',(dice.hit!=null?'Roll '+(dice.hit?'1d20'+signed(dice.hit):'1d20'):'Make a melee attack roll')+
      ' against Armor Class. A hit deals '+(dice.damage||'1 + your Strength modifier')+' '+(m.damageType||'bludgeoning').toLowerCase()+' damage.')+
    sub('Grapple.','With a free hand, grab a target up to one size larger than you. It chooses a Strength or Dexterity save '+against+'. If it fails, it is Grappled. Use the same DC for escape.')+
    sub('Shove.','A creature up to one size larger must make the same save. On a failure, push it 5 feet away or knock it Prone. You choose the result.'));
}
function combatInfo(ctx,name,m,dice,isUnarmed) {
  const stat=m.stat||m.ability||(isUnarmed?1:null);
  const usesAttack=m.kind==='weapon'||dice.hit!=null;
  const type=isUnarmed?'Unarmed Strike':join(first(m.mode==='other'?'':m.mode),({spell:'Spell',weapon:'Weapon',action:'Attack'})[m.kind]||(dice.hit!=null?'Attack':''));
  const time=actionTimes[m.activation]||((isUnarmed||m.kind==='weapon')?'Action':'');
  const healing=m.damageType==='Healing';
  const facts=list(line('Action type',time==='Action'?'1 Action':time),line('Attack type',usesAttack||isUnarmed?type:''),
    line('To hit',dice.hit!=null?signed(dice.hit):''),line('Save',dice.dc!=null?join('DC '+dice.dc,first(m.save)):''),
    line(healing?'Healing':'Damage',dice.damage),line('Damage type',healing?'':m.damageType),
    line('Stat',abilities[stat-1]?.slice(0,3).toUpperCase()),
    line('Range / area',join((dice.range||m.range||'')+((isUnarmed||m.mode==='melee')&&(dice.range||m.range)&&!/reach/i.test(dice.range||m.range)?' Reach':''),m.area)),
    line('Proficient',yes(m.proficient??(isUnarmed?true:null))));
  const buttons=(dice.hit!=null?roll(ctx,name+' · To hit',dice.hit,dice.damage,name):'')+
    (dice.damage?roll(ctx,name+(healing?' · Healing':' · Damage'),dice.damage):'');
  return (buttons?`<div class="hd-rolls">${icon('Dices',16)}${buttons}</div>`:'')+section('',facts);
}
function useItemControls(ctx,row,link){
  if(ctx.preview)return '';
  const ops=equipmentUses(row,ctx.e),m=row.meta||{},capacity=storageLimit(row),filled=storedLevels(row);
  const store=capacity&&capacity>filled&&row.quantity!==0&&(!filled||m.storedSpells?.length)
    ?`<div class="hd-power"><button type="button" data-hero="gearStore" data-row="${link.row}"><span>Store a spell<small>${capacity-filled} levels free · Your slots or another caster</small></span><b>Add</b></button></div>`:'';
  if(!ops.length&&!store)return m.emptyMagic?section('Magic',text('No charges remain in this item.')):'';
  const actions=ops.map(({op,label,formula,cost,note,disabled,needsEquip},i)=>{
    const release=op.startsWith('release-'),spell=op.startsWith('power-')||release;
    const charge=release?'Cast':cost?cost+' charge'+(cost===1?'':'s'):spell?m.powers&&m.consumable?'Use one':'At will':'';
    const reason=disabled?(row.quantity===0?'None left':op!=='renew'&&m.canAttune&&!row.attuned?'Attune first':
      needsEquip&&!row.equipped?'Equip first':cost>m.chargeMax-(m.chargesUsed||0)?'Not enough charges':''):'';
    const extra=join(formula,note,reason);
    const ref=!m.powers&&spell&&ops[i+1]?.label!==label&&spellGuide.get(label);
    return `<div class="hd-power">
      <button type="button" data-hero="gearUse" data-row="${link.row}" data-value="${h(op)}" ${disabled?'disabled':''}>
        <span>${h(label)}${extra?`<small>${h(extra)}</small>`:''}</span><b>${h(charge||'Use')}</b></button>
      ${ref?`<details data-fold="rule-${h(op)}"><summary>${h(label)} details</summary>${text(ref)}</details>`:''}
      </div>`;
  }).join('');
  return section(capacity?'Stored spells · '+filled+' / '+capacity+' levels':m.chargeMax?'Use item · '+(m.chargeMax-(m.chargesUsed||0))+' / '+m.chargeMax:'Use item',`<div class="hd-powers">${store}${actions}</div>`+
    (capacity?'<small>Casting removes the spell from the item. The wearer spends no slot.</small>':m.powers?
      '<small>Roll the effect here and apply it at the table.'+(m.chargeMax?' '+h(refreshLabel(m.powers.refresh))+'. The table controls the timing.':'')+'</small>':
      ops.some(x=>x.op.startsWith('power-'))?'<small>These powers use the item’s charges. Your spell slots stay available.</small>':''));
}
function gearInfo(ctx,row,link) {
  const m=row.meta||{},g=itemRule(row),unit=itemWeight(row),count=row.quantity??1;
  const armor=m.armor??g?.ac,cost=m.costCp??(g?.price!=null?g.price/(g.size||1):null);
  const gearName=m.base||row.name;
  const traits=[m.properties,g?.traits].filter(Boolean).join(', ');
  const mastery=g?.mastery||Object.keys(masteryTips).find(k=>traits.split(', ').includes(k));
  const training=(ctx.d.proficiencies||'').toLowerCase();
  const trained=m.proficient??(training&&(armor||g?.die)?[gearName,g?.group,g?.group?.split(' ')[0]].some(t=>t&&training.includes(t.toLowerCase())):null);
  const parent=m.container?bagLabel(ctx.d,m.container):'Equipment';
  const attrs=attr('list','inventory')+' '+attr('row',link.row);
  const used=m.chargesUsed??0;
  const capacity=storageLimit(row);
  const controls=m.chargeMax&&!capacity?`<div class="hd-actions">
    ${used<m.chargeMax?cmd('toggle','Spend charge',attrs+' data-value="spendCharge"','hd-primary'):''}
    ${used?cmd('toggle','Restore charge',attrs+' data-value="restoreCharge"'):''}</div>`:'';
  const equipment=section('Equipment',list(line('In',parent),line('Created with',m.craft),line('Base item',m.base&&m.base!==row.name?m.base:''),
    line('Quantity',count),line('Proficient',m.kind==='weapon'?'':yes(trained)),
    line('Armor Class',armor!=null?(g?.group==='Shield'?'+':'')+armor:''),
    line('Strength',m.strength||g?.required),line('Stealth',g?.stealth?'Disadvantage':''),
    line('Weight',unit==null?'':join(weight(unit),count!==1?weight(rowWeight(row))+' total':'')),
    line(m.bundleSize>1?'Cost per '+m.bundleSize:'Cost',cost==null?'':price(Math.round(cost))),line('Capacity',weight(m.capacity)),
    line('Attunement',m.canAttune||row.attuned?(row.attuned?'Attuned':m.attunement||'Required'):''),
    line('Equipped benefits',enchantmentSummary(m.enchant)),
    line(capacity?'Stored levels':'Charges',capacity?storedLevels(row)+' / '+capacity:m.chargeMax?(m.chargeMax-(m.chargesUsed||0))+' / '+m.chargeMax:''),
    line('Properties',m.properties||g?.traits),line('Source',m.book||m.source||(g?'Basic rules':'')),line('Tags',m.tags)));
  const brief=gearHint(row,g);
  const help=Object.entries(propertyTips).filter(([k])=>traits.includes(k)).map(([k,v])=>sub(k+'.',v)).join('');
  const contents=m.isContainer?(ctx.d.inventory||[]).flatMap((i,n)=>i.meta?.container&&i.meta.container===m.ref?
    [cmd('inspect',i.name+(i.quantity>1?' × '+i.quantity:''),attr('list','inventory')+' '+attr('row',n))]:[]).join(''):'';
  return equipment+controls+section('',rollText(ctx,row.name,brief))+
    section('Contents',contents&&`<div class="hd-links">${contents}</div>`)+
    section(mastery?'Mastery · '+mastery:'',mastery?text(read(masteryTips,mastery))+(!m.mastery?'<small>Requires mastery with this weapon.</small>':''):'')+
    section('Weapon properties',help)+
    `<div class="hd-actions">
      ${m.canEquip!==false||row.equipped?cmd('toggle',row.equipped?'Unequip':'Equip',attrs+' data-value="equipped"','hd-primary'):''}
      ${m.canAttune||row.attuned||m.canEquip==null?cmd('toggle',row.attuned?'End attunement':'Attune',attrs+' data-value="attuned"'):''}
      ${m.isContainer&&ctx.d.wallet?.containers?cmd('wallet','Manage coin',attr('value',m.ref)):''}</div>`;
}
function spellInfo(ctx,row,link) {
  const m=row.meta||{},standard=findSpell(row.name);
  const known=m.legacy?classicSpellIndex.get(standard?.name)||standard:standard,lvl=row.level??known?.level;
  const rules=!m.customized&&spellKey(known?.name||row.name,m.legacy);
  const {pools:available,variants,grant,only}=castingOptions(ctx.e,link.row);
  const spell=m.description||rules&&m.legacy?'':known?.note||spellGuide.get(known?.name||row.name);
  const attrs=attr('row',link.row);
  const prepared=m.granted||m.alwaysPrepared;
  const desc=list(line('Level',lvl==null?'Custom':!lvl?'Cantrip':lvl),line('School',m.school||known?.school),
    line('Casting time',m.casting||known?.time||actionTimes[m.activation]),line('Components',m.components||known?.components),
    line('Materials',m.material),line('Duration',m.duration||known?.duration),
    line('Concentration',yes(m.concentration??known?.concentration)),line('Ritual',yes(m.ritual??known?.ritual)),
    line('Source',m.source||m.book||known?.classes.join(', ')),line('Reference',known?.source||(known?.page?'SRD 5.2.1 · p. '+known.page:'')),
    line('Also called',known?.alias&&(row.name===known.name?known.alias:known.name)),line('Prepared',only?'Ritual only':prepared?'Always':yes(row.prepared)));
  const scaling=available.filter(s=>(ctx.e.build?.settings||ctx.d.origins?.settings)?.scaling!==false||s.level===lvl||s.pact).map(p=>{
    const effect=spellCastEffect(ctx.e,row,p.level);
    const value=join(effect.formula,effect.note,(p.max-(p.used||0))+' / '+p.max+' slots');
    return line((p.pact?'Pact ':'Level ')+p.level,value);
  }).join('');
  const alternatives=variants.map(v=>line(v.label,join('Level '+v.level,v.formula,v.detail,v.note))).join('')+
    (grant?line(m.source,join(grant.pact?'Pact slot + daily use':'Daily use',grant.enabled?'Available':'Unavailable')):'');
  const actions=(lvl&&canCast(ctx.e,row)?cmd('cast','Cast spell',attrs,'hd-primary'):'')+
    (prepared||lvl===0?'':cmd('toggle',row.prepared?'Unprepare':'Prepare',attrs+' data-list="spellbook" data-value="prepared"'));
  return (actions?`<div class="hd-actions">${actions}</div>`:'')+section('Effect',(spell?rollText(ctx,row.name,spell):'')+rulePanel(rules,{fold:m.description?'Full reference rules':null}))+
    section('Spell details',desc)+section('Casting options',list(alternatives))+section('Slot levels',lvl&&scaling?list(scaling):'');
}
function featureOptions(ctx,item,link) {
  const choices=optionGroup(item.name);
  if (!choices) return '';
  const normalize=s=>s.trim().replaceAll("'",'’').toLowerCase();
  const selected=new Set([...(item.notes||'').split(/[,·\n]/),...(ctx.d.origins?.options||[])].map(normalize));
  const names=Object.keys(choices).filter(name=>selected.has(normalize(name)));
  if (!names.length) return '';
  const row=item.name==='Metamagic'?(ctx.d.features||[]).findIndex(f=>f.name==='Font of Magic'||f.name==='Sorcery Points'):link.row;
  const pool=ctx.d.features?.[row],left=(pool?.max||0)-(pool?.uses||0);
  const source=pool?.max&&row!==link.row?list(line(pool.name,left+' / '+pool.max+' remaining')):'';
  return section('Selected options',source+names.map(name=>{
    const cost=optionCost(name);
    const spend=cost&&pool?.max&&left>=cost.units?cmd('feature','Spend '+cost.label,
      attr('row',row)+' '+attr('index',pool.uses||0)+' '+attr('cost',cost.units),'hd-primary'):'';
    const related=featureLink(ctx,name);
    const spell=(ctx.d.spellbook||[]).map((s,i)=>s.meta?.source===name?
      cmd('inspect',s.name,attr('list','spellbook')+' '+attr('row',i)):'').join('');
    return `<details class="hd-option" data-fold="option-${h(name)}"><summary>${h(name)}${icon('ChevronDown',14)}</summary>
      ${cost?`<small>${h(cost.label)}</small>`:''}${text(choices[name])}
      ${related||spend||spell?`<div class="hd-links">${spend}${related}${spell}</div>`:''}</details>`;
  }).join(''));
}
function featureInfo(ctx,item,link) {
  const m=item.meta||{},used=item.uses??0;
  const rest=m.restValue!=null?'Reset to '+m.restValue+' on a Long Rest':
    ({short:'Short or Long Rest',long:'Long Rest',manual:'Manual'})[m.recovery];
  const rule=!m.customized&&featureKey(m.source,item.name,m.legacy,true);
  let help=m.legacy&&rule?'':tipFor(item.name,m.source)||read(combatActions,item.name);
  if (item.name.endsWith(' Subclass')) {
    const cls=item.name.slice(0,-9);
    const selected=(ctx.e.build?.classes||ctx.d.origins?.classes||[]).find(c=>c.name===cls)?.subclass;
    if (selected) help=[selected,tipFor(selected)||help].join('\n');
  }
  if (item.name.endsWith(' Ability Score Improvements')) {
    const origin=ctx.e.build?.origin||ctx.d.origins?.increases;
    const gains=origin?.flatMap((n,i)=>n?[abilities[i]+' '+signed(n)]:[]);
    if (gains?.length&&origin.reduce((s,n)=>s+n,0)===3) help=gains.join(' · ')+'\n'+help;
  }
  return section('Feature',list(line('Source',m.source||m.book),line('Remaining',item.max?(item.max-used)+' / '+item.max:''),line('Recovery',rest))+
    (help&&help!==item.notes&&help!==m.description?rollText(ctx,item.name,help):''))+
    (item.max?`<div class="hd-actions">${used<item.max?cmd('feature','Spend use',`data-row="${link.row}" data-index="${used}"`,'hd-primary'):''}
      ${used?cmd('feature','Restore use',`data-row="${link.row}" data-index="${used-1}"`):''}</div>`:'')+
    bloodControls(ctx,link.row,true)+featureOptions(ctx,item,link)+rulePanel(rule,{fold:m.description&&(!m.managed||m.description.length>330)?'Full reference rules':null});
}
function entryInfo(ctx,state) {
  const {list:group,row}=state;
  const link=relatedRow(ctx.e,group,row);
  if (!link) return;
  const {item,attack}=link,m=item.meta||{},dice=attack||m;
  const isUnarmed=m.kind==='unarmed'||/^unarmed strike$/i.test(item.name);
  const isSpell=link.list==='spellbook',isGear=link.list==='inventory',feature=link.list==='features';
  const category=isSpell?join(item.level==null?'Spell':item.level?'Level '+item.level:'Cantrip',m.school):
    isGear?join(m.category||itemRule(item)?.group||'Equipment',m.rarity,m.magic?'Magic':''):
    isUnarmed?'Melee attack':feature?m.source||'Feature or action':'Attack';
  const customize=cmd('custom','Customize',attr('list',group)+' '+attr('row',row),'hd-custom');
  const reference=isUnarmed?unarmed(ctx,m,dice):isGear?gearInfo(ctx,item,link):isSpell?spellInfo(ctx,item,link):
    feature?featureInfo(ctx,item,link):'';
  const notes=[...new Set([item.notes,attack?.notes!==item.notes&&!item.notes?.startsWith(attack?.notes)?attack?.notes:''].filter(Boolean))];
  const instant=isSpell?quickSpellRoll(ctx.e,item,dice):dice;
  const body=`<div class="hd-intro"><span>${h(category)}${m.legacy?' · Legacy':''}</span>${customize}</div>`+
    combatInfo(ctx,item.name,m,instant,isUnarmed)+(isSpell&&instant.castHint?text(instant.castHint):'')+(isGear?useItemControls(ctx,item,link):'')+
    (m.kind==='weapon'||isUnarmed?weaponRiteControls(ctx,item,true):'')+
    section('Description',rollText(ctx,item.name,m.description))+
    section('Notes',notes.filter(note=>!isSpell||note!==join(m.school,m.concentration&&'Concentration',m.ritual&&'Ritual',m.range))
      .map(note=>rollText(ctx,item.name,note)).join(''))+reference;
  return {title:item.name,body};
}

const opts=(values,selected)=>values.map(([key,label])=>`<option value="${h(key)}"${String(key)===String(selected)?' selected':''}>${h(label)}</option>`).join('');
function checkInfo(ctx,key) {
  const {e,d}=ctx,initiative=key==='initiative',skill=Object.hasOwn(checks.skills,key);
  if (!initiative&&!skill&&!Object.hasOwn(checks.saves,key)) return;
  const group=skill?'skills':'saves',row=d[group]?.[key]||{},mode=rollMode(d,key);
  const stat=initiative?1:row.stat??checks[group][key],score=e.scores?.[stat];
  const mod=modifier(score),value=initiative?e.initiativeBonus:modifier(score,e.proficiency,row);
  const label=first(key)+(skill||initiative?'':' save'),name=skill?label+' check':label;
  const choices=Object.entries(modeName);
  const quick=Number.isInteger(value)?choices.map(([v,t])=>roll(ctx,name,value,undefined,undefined,v,t)).join(''):'';
  const details=initiative?'Roll at the start of combat to set turn order. Initiative is usually a Dexterity check.':
    skill?skillTips[key]:('Resist an effect with '+first(key)+'. '+(abilityTips[first(key)]||''));
  const training=row.rank&&e.proficiency!=null?signed(Math.floor(e.proficiency*row.rank)):'';
  const field=(k,title)=>`<label>${title}<input type="number" name="${k}" value="${h(row[k]??'')}" min="-999" max="999" placeholder="—"></label>`;
  const controls=initiative?'':`<details data-fold="check"><summary>Customize ${icon('ChevronDown',14)}</summary>
    <div class="hd-check-grid">
      <label>Proficiency<select name="rank">${opts([['','Default'],...ranks],row.rank??'')}</select></label>
      <label>Ability<select name="stat">${opts([['','Default'],...abilities.map((n,i)=>[i,n])],row.stat??'')}</select></label>
      ${field('magic','Magic bonus')}${field('bonus','Misc. bonus')}${field('override','Override result')}
    </div><small>Leave the override empty to use the calculated modifier.</small></details>`;
  const sources=mode.sources.map(s=>{
    const inv=s.item&&(d.inventory||[]).findIndex(i=>i.meta?.ref===s.item);
    const feature=(d.features||[]).findIndex(f=>f.name===s.source);
    const source=inv>=0?cmd('inspect',s.source,attr('list','inventory')+' '+attr('row',inv)):
      feature>=0?cmd('inspect',s.source,attr('list','features')+' '+attr('row',feature)):h(s.source);
    return `<div class="hd-source" data-mode="${s.mode}"><b>${modeName[s.mode]}</b> ${source}<small>${h(s.condition||'Applies automatically.')}</small></div>`;
  }).join('');
  const body=`<div class="hd-intro"><span>${skill?'Skill check':initiative?'Start of combat':'Saving throw'}</span>
    ${roll(ctx,name,value,undefined,undefined,mode.mode)}</div>`+
    section('',text(details)+list(line(abilities[stat],mod==null?'':signed(mod)),
      line('Training',initiative?'':join(ranks.get(row.rank||0),training)),line('Magic bonus',row.magic?signed(row.magic):''),
      line('Misc. bonus',row.bonus?signed(row.bonus):''),line('Override',row.override==null?'':signed(row.override))))+
    section('Roll once',quick?`<div class="hd-links hd-check-quick">${quick}</div>`:'')+
    section('Roll effects',sources+(mode.sources.some(s=>s.condition)?'<small>Automatic skips conditional effects. Choose them when they apply.</small>':''))+
    `<form class="hd-check-form"><label>Default roll<select name="mode">${opts([['auto','Automatic · '+modeName[mode.automatic]],...choices],mode.selected||'auto')}</select></label>
      ${controls}<div class="hd-actions"><button type="submit" class="hd-primary">Save roll settings</button></div></form>`;
  return {title:label,body};
}
export function checkCommand(form,model,key) {
  const {sheet}=model,group=Object.hasOwn(checks.skills,key)?'skills':'saves';
  const values=Object.fromEntries(new FormData(form)),row=sheet.details?.[group]?.[key]||{};
  const action={action:'checkMode',name:key,value:values.mode};
  delete values.mode;
  const updated=Object.fromEntries(Object.entries(values).filter(([,v])=>v!=='').map(([k,v])=>[k,Number(v)]));
  if (key!=='initiative'&&JSON.stringify(Object.entries(updated).sort())!==JSON.stringify(Object.entries(row).sort())) action.adjust=updated;
  return action;
}

const manage=(value,label)=>cmd('builder',label,attr('value',value));
const classRows=({e,d})=>(e.classLevel||'').split('/').filter(s=>s.trim()).map(part=>{
  const [,name,level]=part.trim().match(/^(.*?)\s+(\d{1,2})$/)||['',part.trim(),''];
  const row=(e.build?.classes||d.origins?.classes||[]).find(c=>c.name===name);
  return {name,level,subclass:row?.subclass,rule:read(core,name)};
});
const featureLink=(ctx,n)=>{
  const index=(ctx.d.features||[]).findIndex(f=>f.name===n);
  return index<0?'':cmd('inspect',n,attr('list','features')+' '+attr('row',index));
};
function classInfo(ctx) {
  const parts=classRows(ctx).map(({name,level,subclass,rule})=>{
    const features=(ctx.d.features||[]).map((f,i)=>f.meta?.source&&[name,subclass].includes(f.meta.source)?
      cmd('inspect',f.name,attr('list','features')+' '+attr('row',i)):'').join('');
    const facts=list(line('Subclass',subclass),line('Hit Die',rule?'d'+rule.die:''),
      line('Starting saves',rule?rule.saves.map(i=>abilities[i]).join(', '):''),
      line('Spellcasting',rule?.stat!=null?abilities[rule.stat]:''));
    return section(name+(level?' · Level '+level:''),facts+
      (subclass?text(tipFor(subclass)):'')+(features?`<div class="hd-links">${features}</div>`:''));
  });
  return parts.join('')+manage('class','Manage classes & levels');
}
function speciesInfo(ctx) {
  const {d,e}=ctx,rule=read(ancestryRules,e.species),traits=read(species,e.species)||[];
  const names=new Set(traits);
  const selected=(d.features||[]).filter(f=>f.meta?.source===e.species&&!names.has(f.name));
  const details=list(line('Species',e.species),line('Source',rule?.source),line('Size',d.size||e.build?.size),
    line('Speed',e.speed),line('Senses',d.senses),line('Defenses',d.defenses));
  const traitRows=[...traits,...selected.map(f=>f.name)].map(n=>{
    const link=featureLink(ctx,n),level=rule?.at?.[n]||(['Draconic Flight','Large Form'].includes(n)?5:1);
    const info=tipFor(n,e.species);
    if (!link&&!info) return '';
    return `<div class="hd-trait">${link||`<b>${h(n)}</b>`}${level>1?`<small>Level ${level}</small>`:''}${text(info)}</div>`;
  }).join('');
  return details+section('Species traits',traitRows)+manage('species','Manage species');
}
function backgroundInfo(ctx) {
  const b=sheetBackground(ctx.e);
  const benefits=[...new Set([b.feat,b.feature].filter(Boolean))].map(name=>{
    const help=name===(b.feature||b.feat)&&b.benefit||tipFor(name);
    return section(name,text(help)+featureLink(ctx,name));
  }).join('');
  return list(line('Background',b.name),line('Source',b.source),...b.facts.map(([key,v])=>line(key,v)))+
    text(b.summary)+benefits+(!b.feature&&!b.feat?text(b.benefit):'')+
    section('Starting equipment',text(b.equipment))+
    section('Expanded spell list',text(b.spells?.join(', ')))+manage('background','Manage background');
}
function topicInfo(ctx,key) {
  const {e,d}=ctx,idx=abilities.indexOf(key);
  const score=e.scores?.[idx],ability=abilityTips[key],mod=modifier(score);
  const known=Object.hasOwn(combatActions,key);
  const ref=list(line('Character',e.name));
  let subtitle=known?'Combat action':'Character details',body='',label=key;
  let control=known?'':adjust(ctx);
  if (idx>=0) {
    subtitle='Ability score';
    const save=d.saves?.[key.toLowerCase()],saving=modifier(score,e.proficiency,save);
    body=list(line('Score',score),line('Modifier',mod==null?'':signed(mod)),line('Saving throw',saving==null?'':signed(saving)))+
      text(ability)+(mod==null?'':`<div class="hd-rolls">Check ${roll(ctx,key+' check',mod)}${saving!=null?'Save '+roll(ctx,key+' save',saving,undefined,undefined,rollMode(d,key.toLowerCase()).mode):''}</div>`)+
      section('Skills',Object.entries(checks.skills).map(([skill,base])=>{
        const item=d.skills?.[skill],value=modifier(score,e.proficiency,item);
        return (item?.stat??base)===idx?`<div class="hd-trait">${cmd('checkMode',first(skill)+(value!=null?' '+signed(value):''),attr('value',skill))}${text(skillTips[skill])}</div>`:'';
      }).join(''));
    control=manage('abilities','Manage abilities');
  } else if (known) {
    body=text(combatActions[key]);
    const attack=(e.attacks||[]).findIndex(a=>a.meta?.kind==='unarmed'||a.name==='Unarmed Strike');
    if (['Grapple','Shove'].includes(key)&&attack>=0) body+=cmd('inspect','Unarmed Strike',`data-list="attacks" data-row="${attack}"`);
    if (key==='Attack'||key==='Opportunity attack') body+=section('Attacks',`<div class="hd-links">${(e.attacks||[]).map((a,i)=>cmd('inspect',a.name,`data-list="attacks" data-row="${i}"`)).join('')}</div>`);
  } else if (key.startsWith('Passive ')) {
    const name=key.slice(8).toLowerCase(),row=d.skills?.[name],stat=row?.stat??checks.skills[name];
    const bonus=modifier(e.scores?.[stat],e.proficiency,row),mode=rollMode(d,name).mode;
    const base=passiveScore(e,name,bonus);
    const extra=mode==='advantage'?5:mode==='disadvantage'?-5:0;
    body=list(line(key,base==null?'':base+extra),line('Ability',abilities[stat]),line('Modifier',bonus==null?'':signed(bonus)),
      line('Roll mode',modeName[mode]))+text(skillTips[name])+
      text('A passive check is usually 10 plus your check modifier. Add 5 for advantage or subtract 5 for disadvantage. A manual passive value can replace the base.');
  } else switch (key) {
    case 'Species':body=speciesInfo(ctx);label=e.species;subtitle='Species';control='';break;
    case 'Classes':body=classInfo(ctx);label=e.classLevel||'Classes';subtitle='Character classes';control='';break;
    case 'background':body=backgroundInfo(ctx);label=profileValue(e,'background')||'Background';subtitle='Personal background';control='';break;
    case 'Campaign background':body=text(e.originStory);break;
    case 'Campaign languages':body=text(e.knownLanguages);break;
    case 'Hit points': {
      const pool=ctx.actor||e.resources||e.vitals||{},max=pool.maxHp??e.maxHp;
      const beast=beastPool(e);
      body=(beast?section('Wild Shape',list(line(beast.card.name,beast.hp+' / '+beast.maxHp+' HP'))+
        text('Damage goes through temporary HP and this form first. Any excess carries over. Your Druid retains the following hit points.')):'')+
        list(line('Current',pool.hp??max),line('Maximum',max),line('Temporary',pool.temporary??0),line('Hit Dice',d.hitDice),
        line('Death saves',(pool.success||0)+' successes · '+(pool.failure||0)+' failures'))+
        text('Damage consumes temporary HP first. Temporary HP do not stack, and healing cannot restore them.')+
        section('At 0 HP',text('At the start of your turn, roll a d20. A 10 or higher is a success. Three successes stabilize you. Three failures mean death. A natural 1 counts as two failures and a natural 20 restores 1 HP.'))+
        cmd('info','Using Hit Dice',attr('value','Hit dice'));
      break;
    }
    case 'Proficiency':
      label='Proficiency bonus';body=list(line('Bonus',e.proficiency==null?'':signed(e.proficiency)),line('Level',e.classLevel))+
      text('Add this bonus to attacks, skills, saves and tools in which you are proficient. Expertise doubles it for a qualifying check. The bonus increases at total character levels 5, 9, 13 and 17.');break;
    case 'Speed':
      body=list(line('Speed',e.speed))+text('Divide movement before, between and after attacks. Each foot of difficult terrain costs one extra foot. Standing from Prone costs half your Speed.')+cmd('info','Dash','data-value="Dash"');break;
    case 'Armor Class':
      body=list(line('Current AC',formArmor(e,ctx.actor?.ac??e.ac)),line('Dexterity',modifier(e.scores?.[1])!=null?signed(modifier(e.scores[1])):''))+
      text('An attack total meeting or beating your AC hits. Start with one armor calculation, then apply shields, cover and other compatible bonuses.')+
      section('Equipped',`<div class="hd-links">${(d.inventory||[]).map((r,i)=>r.equipped?cmd('inspect',r.name,`data-list="inventory" data-row="${i}"`):'').join('')}</div>`);break;
    case 'Defenses':
      body=text(d.defenses||'No defenses recorded.')+sub('Resistance.','Halve matching damage, rounding down.')+
        sub('Immunity.','Ignore the specified damage or condition.')+sub('Vulnerability.','Double matching damage. Multiple instances of the same kind do not stack.');break;
    case 'Conditions': {
      const pool=ctx.actor||e.resources||e.vitals||{};
      const current=[...new Set([...(pool.conditions||[]),...(d.conditions||[]),...(pool.exhaustion?['Exhaustion']:[])])];
      body=list(line('Current',current.join(', ')||'None'),line('Concentration',pool.focus),line('Exhaustion',pool.exhaustion||''))+
        Object.entries(conditionTips).sort(([a],[b])=>Number(current.includes(b))-Number(current.includes(a))).map(([k,v])=>
          `<details ${current.includes(k)?'open':''}><summary>${h(k)}${icon('ChevronDown',14)}</summary>${text(v)}</details>`).join('');
      break;
    }
    case 'Senses':
      body=text(d.senses||'No special senses recorded.')+sub('Darkvision.','Treat dim light as bright and darkness as dim within range. In darkness you see only shades of gray.')+
        sub('Blindsight.','Perceive nearby creatures without sight unless they have total cover.')+sub('Tremorsense.','Detect vibrations through a shared surface. This is not sight.')+
        sub('Truesight.','Within range, see through darkness and visual illusions, see invisible creatures and perceive the Ethereal Plane.');break;
    case 'Armor, weapons & tools':
      body=text(d.proficiencies||'No training recorded.')+text('Weapon training adds proficiency to attacks. Armor training lets you move and cast normally in that armor. A trained tool can add proficiency to a related ability check.');break;
    case 'Languages':
      body=text(d.languages||e.knownLanguages||'No languages recorded.')+text('Your DM manages access to campaign handouts separately from the languages listed here.');break;
    case 'Hit dice':
      body=text(d.hitDice||'No Hit Dice recorded.')+text('Spend Hit Dice during a Short Rest to heal. Add your Constitution modifier to each die, with a minimum of 0 healing per die. Your Long Rest settings determine how many spent dice return.');break;
    case 'Experience': {
      const level=classRows(ctx).reduce((s,c)=>s+Number(c.level),0);
      const xp=(e.build?.settings||d.origins?.settings)?.advancement==='xp';
      body=list(line('XP',d.xp?.toLocaleString('en-US')??0),line('Class',e.classLevel),line('Advancement',xp?'Experience':'Milestone'),
        line('Next level',level>0&&level<20?(xp?xpLevels[level].toLocaleString('en-US')+' XP':'Set by the DM'):'') )+
        text('Use Manage to choose your next class level, make feature choices and calculate the new sheet.')+
        manage('class','Manage classes & levels');
      control=manage('settings','Settings');break;
    }
    case 'Encumbrance': {
      const load=loadInfo(e);
      body=list(line('Carried',weight(load.weight)),line('Capacity',weight(load.capacity)),line('Coins',weight(load.coinWeight)),line('Status',load.status))+
        text('Standard carrying capacity for a Small or Medium creature is 15 times Strength in pounds. Size and some traits can change this. Fifty coins weigh a pound.')+
        (load.unknown?text(load.unknown+' entries have no recorded weight. Add weights under Customize to include them in the total.'):'')+
        section('Heaviest items',list(...(d.inventory||[]).slice().sort((a,b)=>rowWeight(b)-rowWeight(a)).slice(0,8).map(i=>line(i.name,weight(rowWeight(i))))))+
        cmd('wallet','Manage coin');break;
    }
    case 'Spellcasting':
      body=list(line('Ability',first(d.spellAbility)),line('Attack',d.spellAttack==null?'':signed(d.spellAttack)),line('Save DC',d.spellDc))+
        text('A spell attack usually adds your casting ability modifier and proficiency to a d20 roll. Spell save DC is usually 8 plus those two modifiers. Some spells on a multiclass character use a different ability.')+
        cmd('builder','Manage spells','data-value="spells"');break;
    default: {
      if (!Object.hasOwn(profile,key)) return;
      label=profile[key];subtitle='Background & notes';
      body=text(profileText(e,key))||text('No '+label.toLowerCase()+' recorded.');
      if (key==='lifestyle') body+=cmd('wallet','Manage coin & expenses');
      break;
    }
  }
  return {title:label,body:`<div class="hd-intro"><span>${h(subtitle)}</span>${control}</div>`+section('',body||ref)};
}
export function infoView(model,state) {
  const e=model.shown||model.sheet;
  const ctx={e,d:checkDetails(e),actor:model.actor};
  if (state.kind==='inspect') return entryInfo(ctx,state);
  if (state.kind==='checkMode') return checkInfo(ctx,state.value);
  if (state.kind==='companion') {
    const c=ctx.d.companions?.[state.row];
    if (!c) return;
    return {title:c.name,body:section('Companion',list(line('Type',c.kind),line('Creature',c.species),line('Size',c.size),
      line('Armor Class',c.armor),line('HP',c.hp),line('Speed',c.speed))+text(c.notes))};
  }
  return topicInfo(ctx,state.value);
}
