// An authored item's constant bonuses. No scripts, field paths, arbitrary
// expressions or URLs. A power that spends charges lives on a separate row.
export const enchants={
  armor:['Armor Class',5],hp:['Maximum HP',200],speed:['Walking speed',120],
  initiative:['Initiative',10],saves:['Saving throws',5],checks:['Skill checks',5],
  spellAttack:['Spell attacks',5],spellDc:['Spell save DC',5],
};
export const distances={vision:'Darkvision',fly:'Flying speed',swim:'Swimming speed',climb:'Climbing speed'};
export const abilities={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};
export const damageTypes=['Acid','Bludgeoning','Cold','Fire','Force','Lightning','Necrotic','Piercing','Poison','Psychic','Radiant','Slashing','Thunder'];
export function validEnchantment(e){
  if(!e||typeof e!=='object'||Object.getPrototypeOf(e)!==Object.prototype||!Object.keys(e).length)return false;
  return Object.entries(e).every(([k,v])=>{
    if(k==='resist'||k==='immune')return damageTypes.includes(v);
    if(!Number.isSafeInteger(v)||v<1)return false;
    if(Object.hasOwn(enchants,k))return v<=enchants[k][1];
    if(Object.hasOwn(distances,k))return v<=240;
    return Object.hasOwn(abilities,k)&&v<=30;
  });
}
export function enchantmentSummary(e){
  if(!validEnchantment(e))return '';
  return [
    ...Object.entries(enchants).map(([k,[label]])=>e[k]&&'+'+e[k]+' '+label+(k==='speed'?' (ft.)':'')),
    ...Object.entries(abilities).map(([k,label])=>e[k]&&label+' at least '+e[k]),
    ...Object.entries(distances).map(([k,label])=>e[k]&&label+' '+e[k]+' ft.'),
    e.resist&&e.resist+' resistance',e.immune&&e.immune+' immunity',
  ].filter(Boolean).join(' · ');
}
// Inventory drafts carry just the bonuses and their activation condition.
// The saved item remains the authority when committing a build.
export function draftEnchantment(row){
  const m=row?.meta;
  return m?.enchant?{enchant:{...m.enchant},bond:!!m.canAttune}:{};
}
export function matchesEnchantment(item,source){
  const {enchant,bond}=draftEnchantment(source);
  if(!enchant)return !item.enchant&&item.bond==null;
  return item.bond===bond&&!!item.enchant&&Object.keys(item.enchant).length===Object.keys(enchant).length&&
    Object.entries(enchant).every(([k,v])=>item.enchant[k]===v);
}
export function addEnchantment(mods,item,seen){
  const e=item.enchant||item.meta?.enchant;
  if(!e||!item.equipped||!item.quantity||(item.bond||item.meta?.canAttune)&&!item.attuned)return;
  // Identical items count once, irrespective of how a stack was split.
  const key='brew:'+item.name.trim().toLowerCase();
  if(seen.has(key))return;
  seen.add(key);
  for(const k of Object.keys(enchants))if(e[k]){
    const target=k==='checks'?'skillBonus':k;
    mods[target]=(mods[target]||0)+e[k];
  }
  for(const k of Object.keys(distances))if(e[k]){
    const target=k==='vision'?'visionMin':k==='climb'?'climbFeet':k;
    mods[target]=Math.max(mods[target]||0,e[k]);
  }
  Object.keys(abilities).forEach((k,i)=>{if(e[k])mods.floor[i]=Math.max(mods.floor[i],e[k]);});
  if(e.resist)mods.resist.push(e.resist);
  if(e.immune)mods.immune.push(e.immune);
}
