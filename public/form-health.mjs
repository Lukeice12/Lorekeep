// Form HP lives on exactly one creature card. Keep normal HP on the
// character or actor, including during a transformation and on map changes.
export const formOf=sheet=>sheet?.details?.companions?.find(c=>c.kind==='Wild Shape'&&c.active==='form');
export function beastPool(sheet){
  const c=formOf(sheet);
  if(c?.formMode!=='beast'||!/^[1-9]\d{0,5}$/.test(c.hp)||!/^[1-9]\d{0,5}$/.test(c.maxHp)||+c.hp>+c.maxHp)return;
  return {card:c,hp:+c.hp,maxHp:+c.maxHp};
}
export function formMark(sheet,absolute=false){
  const form=formOf(sheet);
  if(form)return [form.ref,form.profileKey,form.formMode,form.maxHp,absolute?form.hp:null];
}
export function formArmor(sheet,base){
  const form=formOf(sheet);
  // A combatant may carry a temporary DM override.
  return form&&/^[1-9]\d?$/.test(form.armor)&&(base==null||base===sheet.ac)?Number(form.armor):base;
}
export function setBeastHp(pool,value){
  pool.card.hp=String(Math.max(0,Math.min(pool.maxHp,value)));
  if(value<=0)delete pool.card.active;
}
export const activeActor = (combat, id) => {
  if (!id || !combat?.combatants) return;
  const current = combat.combatants[combat.turn];
  return current?.entryId === id ? current : combat.combatants.find(a => a.entryId === id);
};
export function actorSheet(c,actor){
  if(actor&&activeActor(c.combat,actor.entryId)===actor)
    return c.entries.find(s=>s.id===actor.entryId&&s.type==='character');
}
export function displayHealth(c,actor){
  const sheet=actorSheet(c,actor),pool=beastPool(sheet),form=formOf(sheet);
  return {hp:pool?.hp??actor.hp,maxHp:pool?.maxHp??actor.maxHp,ac:formArmor(sheet,actor.ac),form:form?.name,beast:!!pool};
}
