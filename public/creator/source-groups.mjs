// A preference for browsing. Hiding a source never revokes existing items,
// imported choices or granted spells, and is not an entitlement check.
export const sourceGroups={
  basic24:'2024 Basic Rules',basic14:'2014 Basic Rules',free:'Free character options',adventures:'Adventure equipment',
  core24:'2024 core options',extended24:'2024 expanded options',core14:'2014 core options',extended14:'2014 expanded options',
  critical:'Critical Role',talDorei:'Tal’Dorei',drops:'Beyond Drops',warcraft:'Warcraft',partners:'Other sources'
};
const names=Object.keys(sourceGroups);
const presets={all:names,open:['basic24','basic14'],starter:['basic24','basic14','free','adventures','critical']};
export const presetName=s=>Array.isArray(s)?'selected':s||'all';
export const selectedSources=s=>Array.isArray(s)?s:presets[s]||names;
export const validSources=s=>typeof s==='string'&&Object.hasOwn(presets,s)||Array.isArray(s)&&s.length<=names.length&&
  s.every(n=>typeof n==='string'&&Object.hasOwn(sourceGroups,n))&&new Set(s).size===s.length;
export const included=(s,group)=>!s||s==='all'||selectedSources(s).includes(group);
export function toggleSource(s,k,checked){
  const active=new Set(selectedSources(s));
  if(checked)active.add(k);else active.delete(k);
  return names.filter(n=>active.has(n));
}
const freeSources=/Elemental Evil|Basic Rules|2014 basic rules|Curse of Strahd · Character Options|Uni and the Hunt/i;
export function bookGroup(book){
  if(!book)return;
  if(freeSources.test(book))return 'free';
  if(/Tal’Dorei/.test(book))return 'talDorei';
  if(/Critical Role/.test(book))return 'critical';
  if(/Beyond Drops/.test(book))return 'drops';
  if(/Warcraft|Blizzard/.test(book))return 'warcraft';
  if(/Lost Mine of Phandelver/.test(book))return 'adventures';
  if(/Forge of the Artificer|Heroes of Faerûn|Horrors Within|Arcana Unleashed|Lamordia|Astarion|Lorwyn/.test(book))return 'extended24';
  if(/2014 rules|Handbook \(2014\)|Dungeon Master’s Guide/.test(book))return 'core14';
  if(/Handbook \(2024\)/.test(book))return 'core24';
  return 'extended14';
}
export function equipmentSource(year,source){
  if(!source||/^(SRD |Variant · |Treasure · )/.test(source))return year===14?'basic14':'basic24';
  if(/^(Optional weapon|Table )/.test(source))return 'partners';
  return bookGroup(source);
}
