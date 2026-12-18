// 2014 origins grant ability increases through ancestry, independently of
// per-class editions. The numbers are STR, DEX, CON, INT, WIS, CHA in order.
const heritage={
  'Human (2014)':['111111'],'Variant Human':['000000','',2],
  'Dragonborn (2014)':['200001','Draconic'],'Hill Dwarf':['002010','Dwarvish'],'Mountain Dwarf':['202000','Dwarvish'],
  'High Elf':['020100','Elvish'],'Wood Elf':['020010','Elvish'],Drow:['020001','Elvish'],'Eladrin Elf':['020100','Elvish'],
  'Forest Gnome':['010200','Gnomish'],'Rock Gnome':['001200','Gnomish'],'Half-Elf':['000002','Elvish',2],
  'Half-Orc':['201000','Orc'],'Lightfoot Halfling':['020001','Halfling'],'Stout Halfling':['021000','Halfling'],
  'Tiefling (2014)':['000102','Infernal'],'Feral Tiefling':['020100','Infernal'],'Variant Aasimar':['000012','Celestial'],
  'Aarakocra (2014)':['020010','Auran, Aarakocra'],'Deep Gnome (2014)':['010200','Gnomish, Undercommon'],
  'Air Genasi (2014)':['012000','Primordial'],'Earth Genasi (2014)':['102000','Primordial'],
  'Fire Genasi (2014)':['002100','Primordial'],'Water Genasi (2014)':['002010','Primordial'],
  'Goliath (2014)':['201000','Giant'],Leonin:['102000','Leonin'],Verdan:['001002','Goblin'],
  Loxodon:['002010','Loxodon'],'Simic Hybrid':['002000','',1],Vedalken:['000210','Vedalken'],
  Locathah:['210000','Aquan'],Grung:['021000','Grung'],'Yuan-ti Pureblood':['000102','Abyssal, Draconic']
};
export const earlierOrigin=b=>b.settings.rules==='2014';
export function heritageFor(b) {
  if(!earlierOrigin(b)||!Object.hasOwn(heritage,b.species))return;
  const [scores,language,flex=0]=heritage[b.species];
  return {scores:[...scores].map(Number),language,flex};
}
export function allocateOrigin(b,bg) {
  const race=heritageFor(b);
  b.origin=race?.scores||Array(6).fill(0);
  const preferred=earlierOrigin(b)||b.settings.customizeOrigin?[0,1,2,3,4,5]:bg?.stats;
  if (!preferred) return;
  const order=[...preferred].sort((a,v)=>b.base[v]-b.base[a]);
  if(race){
    for(const i of order.filter(i=>!race.scores[i]).slice(0,race.flex))b.origin[i]++;
  }else if (order.length>=2){
    b.origin[order[0]]=2;b.origin[order[1]]=1;
  }
}
export function originProblem(b,bg){
  const race=heritageFor(b);
  const sum=b.origin.reduce((n,x)=>n+x,0);
  if(race&&b.settings.customizeOrigin){
    const target=[...race.scores.filter(Boolean),...Array(race.flex).fill(1)].sort();
    if(b.origin.filter(Boolean).sort().join()!==target.join())return 'Assign your species increases to different abilities · '+target.map(v=>'+'+v).join(', ')+'.';
  } else if(race){
    if(sum!==race.scores.reduce((a,x)=>a+x,0)+race.flex||b.origin.some((x,i)=>x!==race.scores[i]&&!(race.flex&&!race.scores[i]&&x===1)))
      return race.flex?'Assign +1 to '+race.flex+' other '+(race.flex===1?'ability':'different abilities')+'.':'Use the ability increases for '+b.species+'.';
  } else if(sum!==3||!b.settings.customizeOrigin&&!earlierOrigin(b)&&bg&&b.origin.some((n,i)=>n&&!bg.stats.includes(i)))
    return 'Assign +2 and +1, or three +1s, to '+(earlierOrigin(b)?'species':'background')+' abilities.';
  if(b.origin.some((n,i)=>n&&n+b.base[i]>20))return 'An origin bonus cannot raise an ability above 20.';
}
