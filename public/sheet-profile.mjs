// Visible only to a sheet owner and the campaign DMs. Never project these
// into an entry's public description, handout languages or DM-only notes.
export const identity={
  background:'Personal background',alignment:'Alignment',faith:'Faith',size:'Size',gender:'Gender',
  age:'Age',height:'Height',weight:'Weight',eyes:'Eyes',hair:'Hair',skin:'Skin',lifestyle:'Lifestyle',
};
export const traits={appearance:'Appearance',traits:'Personality traits',ideals:'Ideals',bonds:'Bonds',flaws:'Flaws'};
export const journal={organizations:'Organizations',allies:'Allies',enemies:'Enemies',backstory:'Backstory',notes:'Other notes'};
export const possessions={personalPossessions:'Personal possessions',otherHoldings:'Other holdings'};
export const story={...traits,...journal,...possessions};
export const profile={...identity,...story};
// A linked background has its own rules and selected training. Keep them
// separate from personal writing and the DM's handout access fields.
export const backgroundLimits={
  name:250,source:160,summary:4000,feature:250,feat:250,benefit:4000,
  abilities:120,skills:1000,tools:1000,languages:1000,equipment:2000,
};
export const profileValue=(sheet,key)=>sheet.details?.[key]??sheet.build?.[key]??sheet.build?.story?.[key];
export function profileText(sheet,key) {
  const value=profileValue(sheet,key);
  return key==='weight'&&sheet.beyondSync&&/^\d+(?:\.\d+)?$/.test(value)?value+' lb.':value;
}
export const storyLimit=k=>['notes','backstory'].includes(k)?32768:Object.hasOwn(story,k)?12000:250;
export const detailLimit=480000;
export const rowLimits={inventory:150,features:100,spellbook:200,companions:40};
export const alignments=['Lawful Good','Neutral Good','Chaotic Good','Lawful Neutral','Neutral','Chaotic Neutral','Lawful Evil','Neutral Evil','Chaotic Evil','Unaligned'];
export const sizes=['Tiny','Small','Medium','Large','Huge','Gargantuan'];
export function normalText(value,max=250) {
  if (typeof value!=='string') return '';
  const text=value.replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'').trim();
  return (max>250?text:text.replace(/\s+/g,' ')).slice(0,max).trimEnd().toWellFormed();
}
export const companionFields={name:120,kind:120,species:120,size:40,armor:20,hp:30,speed:120,notes:2000,
  profileKey:90,maxHp:12,active:8,formMode:12,ref:48,edition:4};
export const conditionNames=['Blinded','Charmed','Deafened','Exhaustion','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious'];
