// Read the live sheet, including characters whose class builder has never run.
export const hasFeature=(details,name)=>!!details?.features?.some(f=>f.name===name||
  f.meta?.legacy&&name===f.name+' (2014)');
export const attunementSlots=(artificer,mystic)=>Math.max(mystic?4:3,3+[10,14,18].filter(n=>n<=artificer).length);

export function passiveScore(sheet,key,modifier){
  // Passive Perception is already part of the sheet and may be overridden.
  if(key==='perception'&&sheet.passive!=null)return sheet.passive;
  if(modifier==null)return null;
  const bonus=(key==='investigation'||key==='perception')&&hasFeature(sheet.details,'Observant (2014)')?5:0;
  return 10+modifier+bonus;
}
