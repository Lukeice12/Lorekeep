import {mark} from '../beyond-sync.mjs';
import {signed} from '../dice-model.mjs';
import {core,stats,skills,species,giants,draconic,label} from './catalog.mjs';
import {pick,many,activeSubclass,featuresOf,levelOf,step,descriptors,featsOf} from './choices.mjs';
import {gearIndex} from './gear.mjs';
import {tipFor} from './guide.mjs';
import {spellIndex} from './spells.mjs';

export const keyFor=s=>String(s||'').replace(/[’']/g,'').trim().toLowerCase();
export const refFor=(kind,name)=>'build-'+kind+'-'+mark(keyFor(name));
const compact=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''));
const use=(max,recovery='long',shortRecover)=>({max:Math.max(1,max),recovery,shortRecover});
const dmg=(damage,damageType,activation='other')=>({damage,damageType,activation});
const die=(n,mod)=>n+(mod?signed(mod):'');
export function featureStats(c,name,r) {
  const level=c.level, [,dex,,int,wis,cha]=r.mods;
  switch (name) {
    case 'Rage': return {...use(step(c,'rage'),'long',1),activation:'bonus',note:'Strength damage +'+step(c,'rageBonus')};
    case 'Intimidating Presence':case 'Divine Intervention':case 'Uncanny Metabolism':case 'Holy Nimbus':
    case 'Natural Recovery':case 'Sorcerous Restoration':case 'Dragon Wings':case 'Hurl Through Hell':case 'Magical Cunning':
    case 'Arcane Recovery':case 'Contact Patron':case 'Dragon Companion':return use(1);
    case 'Bardic Inspiration':return {...use(cha,level>=5?'short':'long'),activation:'bonus',note:'Inspiration die · 1d'+step(c,'bardic')};
    case 'Channel Divinity':return {...use(step(c,'divinity'),'long',1),note:c.name==='Paladin'?'Divine Sense':'Divine Spark · Turn Undead'};
    case 'Wild Shape':return {...use(step(c,'wild'),'long',1),activation:'bonus',note:'Maximum CR '+(level>=8?'1 · Fly speed allowed':level>=4?'½':'¼')};
    case 'Second Wind':return {...use(step(c,'wind'),'long',1),...dmg('1d10+'+level,'Healing','bonus')};
    case 'Action Surge':return use(level>=17?2:1,'short');
    case 'Indomitable':return use(level>=17?3:level>=13?2:1);
    case 'Martial Arts':return {note:'Martial Arts die · 1d'+step(c,'martial')};
    case 'Monk’s Focus':return {...use(level,'short'),note:'Focus DC '+(8+r.pb+wis)};
    case 'Deflect Attacks':return dmg(die('1d10',dex+level),'Reduction','reaction');
    case 'Wholeness of Body':return {...use(wis),...dmg(die('1d'+step(c,'martial'),wis),'Healing','bonus')};
    case 'Lay On Hands':return {...use(5*level),activation:'bonus'};
    case 'Aura of Protection':return {note:'+'+Math.max(1,cha)+' to saves · '+(level>=18?30:10)+' ft.'};
    case 'Favored Enemy':return {...use(step(c,'hunts')), ...dmg(level>=20?'1d10':'1d6','Force')};
    case 'Tireless':return {...use(wis),...dmg(die('1d8',wis),'Temporary HP','action')};
    case 'Nature’s Veil':return {...use(wis),activation:'bonus'};
    case 'Sneak Attack':return dmg(step(c,'sneak')+'d6','Weapon');
    case 'Stroke of Luck':return use(1,'short');
    case 'Innate Sorcery':return {...use(2),activation:'bonus'};
    case 'Font of Magic':return {...use(step(c,'sorcery')),note:'Sorcery Points'};
    case 'Dark One’s Own Luck':return {...use(cha),note:'Add 1d10'};
    case 'Brutal Strike':return dmg(level>=17?'2d10':'1d10','Weapon');
    case 'Radiant Strikes':return dmg('1d8','Radiant');
    case 'Uncanny Dodge':case 'Retaliation':case 'Cutting Words':case 'Countercharm':case 'Slow Fall':return {activation:'reaction'};
    case 'Cunning Action':case 'Steady Aim':case 'Fast Hands':case 'Instinctive Pounce':return {activation:'bonus'};
    default:return {};
  }
}
function speciesFeatures(b,r,add) {
  const prof=r.pb;
  for (const name of Object.hasOwn(species,b.species)?species[b.species]:[]) {
    let extra={};
    if (['Draconic Flight','Large Form'].includes(name)&&r.level<5) continue;
    switch (name) {
      case 'Draconic Flight':case 'Large Form':extra={...use(1),activation:'bonus'};break;
      case 'Giant Ancestry':{
        const power=pick(b,'giant.power');
        if (power) {
          const index=giants.indexOf(power);
          const effect=[{activation:'bonus',range:'30 ft.',note:'Teleport to a visible, unoccupied space.'},
            dmg('1d10','Fire'),dmg('1d6','Cold'),{note:'Knock a Large or smaller creature prone on a hit.'},
            dmg(die('1d12',r.mods[2]),'Reduction','reaction'),dmg('1d8','Thunder','reaction')][index];
          add(power,{...use(prof),...effect});
        }
        continue;
      }
      case 'Breath Weapon':extra={...use(prof),...dmg((1+[5,11,17].filter(l=>r.level>=l).length)+'d10',draconic[pick(b,'dragon.type')],'action'),
        range:'15 ft. cone / 30 ft. line',save:'dexterity',dc:8+prof+r.mods[2]};break;
      case 'Draconic Ancestry':extra.note=pick(b,'dragon.type');break;
      case 'Keen Senses':extra.note=label(pick(b,'elf.skill'));break;
      case 'Elven Lineage':extra.note=pick(b,'elf.lineage');break;
      case 'Fiendish Legacy':extra.note=pick(b,'tiefling.lineage');break;
      case 'Gnomish Lineage':extra.note=pick(b,'gnome.lineage');break;
      case 'Skillful':extra.note=label(pick(b,'human.skill'));break;
      case 'Versatile':extra.note=pick(b,'human.feat');break;
      case 'Stonecunning':extra={...use(prof),activation:'bonus',note:'Tremorsense 60 ft. on stone'};break;
      case 'Adrenaline Rush':extra={...use(prof,'short'),activation:'bonus',note:'Dash and gain '+prof+' temporary HP.'};break;
      case 'Relentless Endurance':extra=use(1);break;
      case 'Powerful Build':extra.note='Double carrying capacity. Advantage when escaping a grapple.';break;
      case 'Darkvision':extra.note=r.senses[0];break;
      case 'Resourceful':extra.note='Gain Heroic Inspiration after a long rest.';break;
      case 'Dwarven Toughness':extra.note='+'+r.level+' maximum HP';break;
    }
    add(name,extra);
  }
  if (!Object.hasOwn(species,b.species)) for (const name of many(b,'species.traits')) add(name);
}
export const otherPower=feature=>feature.replace(/ \((?:one use|two uses|three uses)\)$/,'');
export function generatedFeatures(b,r) {
  const all=[],free=new Map(),seen=new Set(),defs=descriptors(b);
  function add(name,extra={},source='') {
    if (!name) return;
    const key=keyFor(name);
    if (seen.has(key)) return all.find(f=>keyFor(f.name)===key);
    seen.add(key);
    const {max,note,...props}=extra;
    const meta=compact({kind:'action',managed:true,ref:refFor('feature',source+name),description:tipFor(name),...props});
    const row=compact({name,notes:note?.slice(0,1000),max,uses:max?0:undefined,meta});
    all.push(row);
    return row;
  }
  for (const c of b.classes) {
    const n=c.name;
    for (const f of featuresOf(c)) {
      if (f.name==='Subclass feature'||f.name.endsWith(' Subclass')) {
        if (c.subclass) add(c.subclass);
        continue;
      }
      if (/^(Ability Score Improvement|Epic Boon|Mystic Arcanum)/.test(f.name)) continue;
      const name=otherPower(f.name),extra=featureStats(c,name,r);
      const notes=defs.filter(d=>d.section===n&&d.feature===f.name).map(d=>many(b,d.key).map(v=>skills.includes(v)?label(v):v).join(', '));
      if (name==='Weapon Mastery') notes.push(c.masteries.map(w=>w+' · '+gearIndex.get(w)?.mastery).join(', '));
      if (name==='Expertise'||name==='Scholar') notes.push(c.expertise.map(label).join(', '));
      if (name==='Spellcasting'||name==='Pact Magic') notes.push(stats[core[n].stat]);
      if (name.endsWith(' Spells')) notes.push(r.grants.filter(g=>g.source===c.subclass).map(s=>s.name).join(', '));
      extra.note=[extra.note,...notes].filter(Boolean).join(' · ');
      const dupe=seen.has(keyFor(name))&&['Channel Divinity','Spellcasting','Fighting Style','Weapon Mastery'].includes(name);
      add(dupe?n+' · '+name:name,extra,n);
    }
  }
  for (const feat of r.feats) add(feat);
  for (const f of featsOf(b)) if (f.name==='Ability Score Improvement') add(f.c.name+' · Ability Score Improvement '+f.level,
    {note:pick(b,f.key+'.first')+' +1 · '+pick(b,f.key+'.second')+' +1'});
  speciesFeatures(b,r,add);
  for (const g of r.grants) if (g.free) {
    const row=add(g.name+' · Free cast', {...use(g.source==='Forest Gnome'?r.pb:1,g.source==='Signature Spells'?'short':'long'),note:g.source});
    free.set(g.name,row);
  }
  const favored=all.find(f=>f.name==='Favored Enemy');
  if (favored) free.set('Hunter’s Mark',favored);
  const land=b.classes.find(c=>c.name==='Druid'&&activeSubclass(c)&&c.level>=6);
  if (land) {
    const shared=add('Natural Recovery · Free cast',{...use(1),note:'Circle of the Land'});
    for (const g of r.grants) if (g.source===land.subclass&&spellIndex.get(g.name)?.level) free.set(g.name,shared);
  }
  return {all,free};
}
export function checkEffects(b,r,items,sheet) {
  const result=[];
  const add=(name,mode,source,condition,item)=>result.push(compact({name,mode,source,condition,item}));
  const adv=(name,source,condition)=>add(name,'advantage',source,condition);
  if (b.species==='Goliath') for (const k of ['acrobatics','athletics']) adv(k,'Powerful Build','To end the Grappled condition.');
  if (b.species==='Gnome') for (const k of ['intelligence','wisdom','charisma']) adv(k,'Gnomish Cunning');
  if (b.species==='Dwarf') adv('constitution','Dwarven Resilience','To avoid or end the Poisoned condition.');
  if (b.species==='Elf') adv('wisdom','Fey Ancestry','To avoid or end the Charmed condition.');
  if (b.species==='Halfling') adv('wisdom','Brave','To avoid or end the Frightened condition.');
  if (levelOf(b,'Barbarian')>=7) adv('initiative','Feral Instinct');
  if (levelOf(b,'Barbarian')>=2) adv('dexterity','Danger Sense','While not incapacitated.');
  if (levelOf(b,'Barbarian')) for (const k of ['athletics','strength']) adv(k,'Rage','While raging.');
  if (b.classes.some(c=>c.name==='Fighter'&&activeSubclass(c))) for (const k of ['initiative','athletics']) adv(k,'Remarkable Athlete');
  if (many(b,'Warlock.invocations').includes('Eldritch Mind')&&levelOf(b,'Warlock')) adv('constitution','Eldritch Mind','To maintain concentration.');
  for (const [i,row] of items.entries()) {
    const rule=gearIndex.get(row.meta?.base||row.name);
    if (rule?.stealth) add('stealth','disadvantage',row.name,undefined,row.meta.ref);
  }
  const abilityKeys=['strength','dexterity','constitution','athletics','stealth','acrobatics','sleight of hand','initiative'];
  if (r.penalty===20) for (const key of abilityKeys) add(key,'disadvantage','Heavy encumbrance');
  if (r.armor&&!r.armorTrained) for (const key of abilityKeys.filter(n=>n!=='constitution')) add(key,'disadvantage','Untrained armor');
  const native=new Set(['Powerful Build','Gnomish Cunning','Dwarven Resilience','Fey Ancestry','Brave','Feral Instinct',
    'Danger Sense','Rage','Remarkable Athlete','Eldritch Mind','Heavy encumbrance','Untrained armor']);
  for (const s of sheet.details?.rollSources||[]) {
    if (native.has(s.source)||s.item&&!items.some(i=>i.meta?.ref===s.item)) continue;
    if (!result.some(e=>e.name===s.name&&e.mode===s.mode&&(e.source===s.source||e.item&&e.item===s.item))) result.push(s);
  }
  return result;
}
