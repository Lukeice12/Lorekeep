// Optional feats from other campaign settings. Keep the choices and the
// grants dependent on those choices together. Character IDs are never used.
import {stats,skills,tools,instruments,games,artisanTools,languages,styles,metamagic,invocations,backgrounds} from './catalog.mjs';
import {signed} from '../dice-model.mjs';

const read=(b,k)=>b.picks[k]?.[0]||'';
const schools={
  'Adept of the Black Robes':['Enchantment','Necromancy'],
  'Adept of the Red Robes':['Illusion','Transmutation'],
  'Adept of the White Robes':['Abjuration','Divination'],
};
const moons={
  Nuitari:['Dissonant Whispers','False Life','Hex','Ray of Sickness'],
  Lunitari:['Color Spray','Disguise Self','Feather Fall','Longstrider'],
  Solinari:['Comprehend Languages','Detect Evil and Good','Protection from Evil and Good','Shield'],
};
const colleges={
  Lorehold:[['Light','Sacred Flame','Thaumaturgy'],['Cleric','Wizard']],
  Prismari:[['Fire Bolt','Prestidigitation','Ray of Frost'],['Bard','Sorcerer']],
  Quandrix:[['Druidcraft','Guidance','Mage Hand'],['Druid','Wizard']],
  Silverquill:[['Sacred Flame','Thaumaturgy','Vicious Mockery'],['Bard','Cleric']],
  Witherbloom:[['Chill Touch','Druidcraft','Spare the Dying'],['Druid','Wizard']],
};
const planes={
  'Chaotic Outer Plane':['Poison','Minor Illusion'],'Evil Outer Plane':['Necrotic','Chill Touch'],
  'Good Outer Plane':['Radiant','Sacred Flame'],'Lawful Outer Plane':['Force','Guidance'],'The Outlands':['Psychic','Mage Hand'],
};
const strikes={
  'Cloud Strike':['1d4','Thunder','wisdom','On a failed save become invisible to that creature until your next turn or until you attack or cast a spell.'],
  'Fire Strike':['1d10','Fire','','Add the extra fire damage to the hit.'],
  'Frost Strike':['1d6','Cold','constitution','On a failed save the target’s speed becomes 0 until your next turn.'],
  'Hill Strike':['1d6','Weapon','strength','On a failed save the creature falls Prone.'],
  'Stone Strike':['1d6','Force','strength','On a failed save push the creature 10 feet away.'],
  'Storm Strike':['1d6','Lightning','constitution','On a failed save the target has disadvantage on attacks until your next turn.'],
};
const runeNames={Cloud:'Fog Cloud',Death:'Inflict Wounds',Dragon:'Chromatic Orb',Enemy:'Disguise Self',Fire:'Burning Hands',
  Friend:'Speak with Animals',Frost:'Armor of Agathys',Hill:'Goodberry',Journey:'Longstrider',King:'Command',
  Mountain:'Entangle',Stone:'Sanctuary',Storm:'Thunderwave'};
const runes=Object.fromEntries(Object.entries(runeNames).map(([name,s])=>[name+' · '+s,s]));
const mental=stats.slice(3);
const active=(table,key)=>Object.hasOwn(table,key)?table[key]:undefined;
const initiates=['Scion of the Outer Planes','Rune Shaper','Strixhaven Initiate','Initiate of High Sorcery','Divinely Favored','Gift of the Metallic Dragon'];
export function featFieldsFor(b,key,name,sub,list,{maneuvers,trained,pb,warlock}) {
  const value=k=>read(b,key+'.'+k);
  const from=(level,...classes)=>list(s=>s.level===level&&s.classes.some(c=>classes.includes(c)));
  if (initiates.includes(name)) sub('stat','Spellcasting ability',mental);
  if (Object.hasOwn(schools,name)) sub('spell','Level 2 spell',list(s=>s.level===2&&schools[name].includes(s.school)));
  switch(name) {
    case 'Rune Shaper':sub('runes','Inscribed runes',Object.keys(runes),Math.max(1,Math.floor(pb/2)));break;
    case 'Initiate of High Sorcery':
      sub('moon','Moon',Object.keys(moons));sub('cantrip','Wizard cantrip',from(0,'Wizard'));
      if (active(moons,value('moon'))) sub('spells','Lunar spells',moons[value('moon')],2);
      break;
    case 'Divinely Favored':{
      const alignment=b.story?.alignment||'';
      const fixed=alignment.includes('Good')?'Cleric':alignment.includes('Evil')?'Warlock':alignment.includes('Neutral')?'Druid':'';
      sub('cantrip','Cleric cantrip',from(0,'Cleric'));
      if (!fixed) sub('list','Alignment list',['Cleric','Druid','Warlock']);
      if (fixed||value('list')) sub('spell',(fixed||value('list'))+' level 1 spell',from(1,fixed||value('list')));
      break;
    }
    case 'Scion of the Outer Planes':sub('plane','Plane of influence',Object.keys(planes));break;
    case 'Planar Wanderer':sub('resistance','Current resistance',['Acid','Cold','Fire']);break;
    case 'Strike of the Giants':
      sub('strike','Giant strike',Object.keys(strikes));sub('stat','Save ability',['Strength','Constitution']);break;
    case 'Strixhaven Initiate':{
      const fixed=key==='background'&&backgrounds[b.background]?.college;
      if (!fixed) sub('college','College',Object.keys(colleges));
      const info=active(colleges,fixed||value('college'));
      if (info) {
        sub('cantrips','College cantrips',info[0],2);
        sub('spell','Level 1 · '+info[1].join(' or '),from(1,...info[1]));
      }
      break;
    }
    case 'Artificer Initiate':case 'Aberrant Dragonmark':{
      const cls=name==='Artificer Initiate'?'Artificer':'Sorcerer';
      sub('cantrip',cls+' cantrip',from(0,cls));sub('spell',cls+' level 1 spell',from(1,cls));
      if (cls==='Artificer') sub('tool','Artisan’s tool',artisanTools);
      break;
    }
    case 'Wood Elf Magic':sub('cantrip','Druid cantrip',from(0,'Druid'));break;
    case 'Prodigy':
      sub('skill','Skill proficiency',skills);sub('tool','Tool proficiency',[...tools,...instruments,...games]);
      sub('language','Language',languages);sub('expert','Expertise',trained());break;
    case 'Squat Nimbleness':sub('skill','Skill proficiency',['acrobatics','athletics']);break;
    case 'Linguist':sub('languages','Languages',languages,3);break;
    case 'Martial Adept':sub('maneuvers','Maneuvers',maneuvers,2);break;
    case 'Fighting Initiate':sub('style','Fighting style',styles);break;
    case 'Metamagic Adept':sub('metamagic','Metamagic options',metamagic,2);break;
    case 'Eldritch Adept':{
      const basic=['Armor of Shadows','Eldritch Mind','Fiendish Vigor','Mask of Many Faces','Misty Visions'];
      const options=new Set([...basic,...warlock().filter(n=>Object.hasOwn(invocations,n))]);
      sub('invocation','Eldritch invocation',[...options].filter(n=>!b.picks['Warlock.invocations']?.includes(n)));
      break;
    }
  }
}

export function extendedMagic(b,key,name,featList,grant) {
  const choices=k=>b.picks[key+'.'+k]||[];
  const value=k=>choices(k)[0];
  const parentStat=parent=>{
    const ref=featList.find(f=>f.name===parent)?.key;
    return Math.max(3,stats.indexOf(read(b,(ref||key)+'.stat')));
  };
  const stat=parentStat(name);
  if (Object.hasOwn(schools,name)) grant(name,parentStat('Initiate of High Sorcery'),[value('spell')],true);
  switch(name) {
    case 'Initiate of High Sorcery':grant(name,stat,[value('cantrip'),...choices('spells')],true);break;
    case 'Divinely Favored':grant(name,stat,[value('cantrip'),value('spell'),'Augury'],true);break;
    case 'Strixhaven Initiate':grant(name,stat,[...choices('cantrips'),value('spell')],true);break;
    case 'Strixhaven Mascot':grant(name,parentStat('Strixhaven Initiate'),['Find Familiar']);break;
    case 'Scion of the Outer Planes':grant(name,stat,[active(planes,value('plane'))?.[1]]);break;
    case 'Outlands Envoy':grant(name,parentStat('Scion of the Outer Planes'),['Misty Step','Tongues'],true);break;
    case 'Rune Shaper':grant(name,stat,['Comprehend Languages',...choices('runes').map(k=>active(runes,k))],true);break;
    case 'Artificer Initiate':case 'Aberrant Dragonmark':
      grant(name,name==='Artificer Initiate'?3:2,[value('cantrip'),value('spell')],true);break;
    case 'Drow High Magic':grant(name,5,['Detect Magic'],false,true);grant(name,5,['Levitate','Dispel Magic'],true);break;
    case 'Fey Teleportation':grant(name,3,['Misty Step'],true);break;
    case 'Wood Elf Magic':grant(name,4,[value('cantrip'),'Longstrider','Pass without Trace'],true);break;
    case 'Cartomancer':grant(name,3,['Prestidigitation']);break;
    case 'Mystic Conflux':grant(name,3,['Identify'],true);break;
    case 'Eldritch Adept':{
      if (b.classes.some(c=>c.name==='Warlock')) break;
      const invocation=value('invocation');
      const spell=active({'Armor of Shadows':'Mage Armor','Fiendish Vigor':'False Life','Mask of Many Faces':'Disguise Self','Misty Visions':'Silent Image'},invocation);
      if (spell) grant(invocation,5,[spell],false,true);
      break;
    }
    case 'Gift of the Metallic Dragon':grant(name,stat,['Cure Wounds'],true);break;
  }
}
export function otherResistances(b,feats) {
  const result=[];
  for(const {name,key} of feats) {
    if(name==='Scion of the Outer Planes') result.push(active(planes,read(b,key+'.plane'))?.[0]);
    if(name==='Planar Wanderer') result.push(read(b,key+'.resistance'));
    if(name==='Infernal Constitution') result.push('Cold','Poison');
    if(name==='Fury of the Frost Giant') result.push('Cold');
  }
  return result.filter(Boolean);
}

export function settingAction(b,r,key,name,add) {
  const stat=stats.indexOf(read(b,key+'.first'));
  const spell=stats.indexOf(read(b,key+'.stat'));
  const pb=r.pb, mod=r.mods[stat]||0, dc=8+pb+mod;
  const uses=(max=pb,recovery='long')=>({max:Math.max(1,max),recovery});
  const short=uses(1,'short'),once=uses(1);
  const reaction={activation:'reaction'},bonus={activation:'bonus'};
  const roll=(damage,damageType)=>({damage,damageType});
  const nearby={range:'30 ft.'},far={range:'60 ft.'};
  const extra=(title,props)=>add(title,{source:name,...props});
  switch (name) {
    case 'Martial Adept':
      for(const m of b.picks[key+'.maneuvers']||[]) extra(m,{note:'Expend a superiority die from Martial Adept or Combat Superiority.'});
      return {...short,...roll('1d6','Superiority')};
    case 'Metamagic Adept':return {...uses(2),note:'Sorcery Points for Metamagic only.'};
    case 'Cartomancer':return {...once,...bonus,note:'Hidden Ace'};
    case 'Linguist':return {note:'Cipher DC '+(pb+r.scores[3])};
    case 'Adept of the White Robes':return {...reaction,...nearby,...roll('1d6','Reduction'),note:'Per slot level. Add the initiating spellcasting modifier once.'};
    case 'Adept of the Red Robes':return {...uses(),note:'Magical Balance'};
    case 'Agent of Order':return {...uses(),...far,...roll('1d8','Force'),save:'wisdom',dc};
    case 'Baleful Scion':return {...uses(),...far,...roll('1d6+'+pb,'Necrotic')};
    case 'Cohort of Chaos':return roll('1d4','Chaotic flare');
    case 'Righteous Heritor':return {...reaction,...nearby,...uses(),...roll('1d10+'+pb,'Reduction')};
    case 'Strixhaven Mascot':return {...once,...far,note:'Use the free swap or spend a level 2 or higher slot.'};
    case 'Squire of Solamnia':return {...uses(),...roll('1d8','Weapon')};
    case 'Knight of the Crown':return {...uses(),...bonus,...nearby,...roll('1d8','Weapon')};
    case 'Knight of the Rose':return {...uses(),...bonus,...nearby,...roll('1d8'+(pb+mod?signed(pb+mod):''),'Temporary HP')};
    case 'Knight of the Sword':return {...uses(),save:'wisdom',dc};
    case 'Strike of the Giants':{
      const data=active(strikes,read(b,key+'.strike'));
      if (!data) return uses();
      const [damage,damageType,save,note]=data;
      return {...uses(),damage,damageType,...(save?{save,dc:8+pb+r.mods[spell>=0?spell:0]}:{}),note};
    }
    case 'Fury of the Frost Giant':return {...uses(),...reaction,...nearby,dc,save:'constitution',...roll('1d8+'+pb,'Cold')};
    case 'Guile of the Cloud Giant':return {...uses(),...reaction,...nearby};
    case 'Soul of the Storm Giant':return {...uses(),...bonus,dc,save:'strength',range:'10 ft.'};
    case 'Keenness of the Stone Giant':return {...uses(),...bonus,...far,dc,save:'strength',...roll('1d10','Force'),
      mode:'ranged',note:'Make a ranged spell attack at '+signed(mod+pb)+' before the save.'};
    case 'Vigor of the Hill Giant':return {...reaction,note:'Rest healing bonus '+signed(r.mods[2]+pb)};
    case 'Gift of the Gem Dragon':return {...uses(),...reaction,range:'10 ft.',dc,save:'strength',...roll('2d8','Force')};
    case 'Gift of the Chromatic Dragon':
      extra('Reactive Resistance',{...reaction,...uses(),note:'Resist one instance of acid, cold, fire, lightning or poison damage.'});
      return {...once,...bonus,...roll('1d4','Elemental'),note:'Chromatic Infusion'};
    case 'Gift of the Metallic Dragon':return {...reaction,...uses(),range:'5 ft.',note:'Protective Wings · +'+pb+' AC'};
    case 'Bountiful Luck':return {...reaction,...nearby};
    case 'Dragon Fear':return {...nearby,dc:8+pb+r.mods[5],save:'wisdom',note:'Spend a use of Breath Weapon.'};
    case 'Flames of Phlegethos':return {...roll('1d4','Fire'),range:'5 ft.'};
    case 'Orcish Fury':case 'Second Chance':case 'Fade Away':return {...short,...reaction};
    case 'Cruel':return {...uses(),...roll('1d6','Cruelty')};
    case 'Flash Recall':return {...short,...bonus};
    case 'Vital Sacrifice':return {...bonus,...roll('1d6','Necrotic cost')};
  }
}
