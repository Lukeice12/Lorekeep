import {originalNote,monkActions,psionicActions} from './path-powers.mjs';
import {earlierFeatPower} from './older-feats.mjs';
import {baseFeat} from './feats.mjs';
import {earlierNote} from './earlier-artificer.mjs';
import {classic,classicLevel,modernLevel,fiendOptions,basePath,subclassAt} from './classic.mjs';
import {optionalPower} from './optional-classes.mjs';
import {classicPower} from './classic-powers.mjs';
import {heritageFor} from './heritage.mjs';
import {equipmentChecks} from './gear-effects.mjs';
import {mark} from '../beyond-sync.mjs';
import {signed} from '../dice-model.mjs';
import {core,stats,backgrounds,skills,species,giants,draconic,label} from './catalog.mjs';
import {pick,many,activeSubclass,featuresOf,levelOf,step,descriptors,featsOf,originChoices} from './choices.mjs';
import {gearIndex} from './gear.mjs';
import {tipFor} from './guide.mjs';
import {spellIndex} from './spells.mjs';
import {ancestryFor,gemElements,innateCast} from './ancestries.mjs';
import {customizeHeritage} from './custom-origin.mjs';
import {castingStat,pathLevel,invocationsOf,pactFor} from './choices.mjs';
import {featTiers} from './specialists.mjs';
import {criticalActions,criticalPower,criticalPaths,hunterStyles} from './critical.mjs';
import {revisedPower,revisedActions} from './revised-features.mjs';
import {earlierPower,additionalPowers} from './earlier-features.mjs';
import {revisedAction} from './revised-benefits.mjs';
import {settingAction} from './feat-benefits.mjs';
import {ruleForFeat} from './feats.mjs';
import {expandedMagic,earlierPaths} from './legacy-paths.mjs';

export const keyFor=s=>String(s||'').replace(/[’']/g,'').trim().toLowerCase();
export const refFor=(kind,name)=>'build-'+kind+'-'+mark(keyFor(name));
const compact=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''));
const use=(max,recovery='long',shortRecover)=>({max:Math.max(1,max),recovery,shortRecover});
const dmg=(damage,damageType,activation='other')=>({damage,damageType,activation});
const die=(n,mod)=>n+(mod?signed(mod):'');
export function featureStats(c,name,r,b) {
  const critical=criticalPower(c,name,r,b);
  if(critical)return critical;
  if (classic(c)) { const power=classicPower(c,name,r);if(power)return power; }
  const level=c.level, [,dex,,int,wis,cha]=r.mods;
  const psi=level>=17?12:level>=11?10:level>=5?8:6;
  const martial='1d'+step(c,'martial');
  switch (name) {
    case 'Tinker’s Magic':return {...use(int),activation:'action'};
    case 'Replicate Magic Item':return {note:step(c,'plans')+' plans · '+step(c,'items')+' active items'};
    case 'Flash of Genius':return {...use(int,level>=20&&r.attuned?'short':'long',level>=14&&!(level>=20&&r.attuned)?1:undefined),
      activation:'reaction',range:'30 ft.',note:'Add '+signed(int)+' to a failed check or save.'};
    case 'Spell-Storing Item':return {...use(2*Math.max(1,int)),activation:'action'};
    case 'Experimental Elixir':return {...use(2+featTiers(level,5,9,15)),...dmg('1d6','Elixir effect'),note:'Spend a spell slot to brew another.'};
    case 'Chemical Mastery':return dmg('2d8','Force');
    case 'Armor Model':return {note:r.model?'Active while wearing your arcane armor.':'Equip armor to activate the model.'};
    case 'Eldritch Cannon':return {...use(1),activation:'action',range:'5 ft.',note:'AC 18 · '+(5*level)+' HP · spend a spell slot to build another.'};
    case 'Arcane Firearm':return dmg('1d8','Spell damage');
    case 'Explosive Cannon':return {...dmg('3d10','Force','reaction'),range:'20 ft. radius',save:'dexterity',dc:8+r.pb+int};
    case 'Steel Defender':return {note:'AC '+(12+int)+' · '+(5+5*level)+' HP · '+level+'d8 Hit Dice'};
    case 'Arcane Jolt':return {...use(int),...dmg(level>=15?'4d6':'2d6','Force or healing')};
    case 'Improved Defender':return dmg(die('1d4',int),'Force','reaction');
    case 'Vitality of the Tree':return dmg(step(c,'rageBonus')+'d6','Temporary HP');
    case 'Branches of the Tree':return {activation:'reaction',range:'30 ft.',save:'strength',dc:8+r.pb+r.mods[0]};
    case 'Divine Fury':return dmg(die('1d6',Math.floor(level/2)),'Radiant or necrotic');
    case 'Warrior of the Gods':return {...use(4+[6,12,17].filter(l=>level>=l).length),...dmg('1d12','Healing','bonus'),note:'Spend one use per die.'};
    case 'Zealous Presence':case 'Rage of the Gods':case 'Mantle of Majesty':case 'Unbreakable Majesty':case 'Trance of Order':
    case 'Living Legend':case 'Avenging Angel':case 'Elder Champion':return {...use(1),activation:'bonus'};
    case 'Inspiring Movement':case 'Projected Ward':case 'Guided Strike':case 'Soul of Vengeance':case 'Shadowy Dodge':
    case 'Misty Escape':case 'Beguiling Twist':case 'Bend Luck':return {activation:'reaction'};
    case 'Beguiling Magic':case 'Illusory Self':case 'Clairvoyant Combatant':return use(1,'short');
    case 'Radiance of the Dawn':return {...dmg('2d10+'+level,'Radiant','action'),range:'30 ft.',save:'constitution',dc:8+r.pb+wis,note:'Spend Channel Divinity.'};
    case 'Warding Flare':return {...use(wis,level>=6?'short':'long'),activation:'reaction',range:'30 ft.'};
    case 'Corona of Light':return {...use(wis),activation:'action'};
    case 'War Priest':return {...use(wis,'short'),activation:'bonus'};
    case 'Circle Forms':return {note:'Beasts up to CR '+Math.floor(level/3)+' · AC at least '+(13+wis)+' · '+(3*level)+' temporary HP'};
    case 'Moonlight Step':return {...use(wis),activation:'bonus',range:'30 ft.'};
    case 'Wrath of the Sea':return {...dmg(Math.max(1,wis)+'d6','Cold','bonus'),range:(level>=6?10:5)+' ft.',save:'constitution',dc:8+r.pb+wis,note:'Spend Wild Shape to activate.'};
    case 'Cosmic Omen':return {...use(wis),...dmg('1d6','Weal or woe','reaction'),range:'30 ft.'};
    case 'Combat Superiority':return {...use(4+(level>=7?1:0)+(level>=15?1:0),'short'),...dmg('1d'+(level>=18?12:level>=10?10:8),'Superiority die'),
      note:'Maneuver DC '+(8+r.pb+Math.max(r.mods[0],dex))};
    case 'Psionic Power':return {...use(4+2*[5,9,13,17].filter(l=>level>=l).length,'long',1),...dmg('1d'+psi,'Psionic Energy die')};
    case 'Protective Field':return {...dmg(die('1d'+psi,int),'Reduction','reaction'),range:'30 ft.'};
    case 'Psionic Strike':return {...dmg(die('1d'+psi,int),'Force'),range:'30 ft.'};
    case 'Psychic Blades':return c.name==='Bard'?earlierPower(c,name,r):{...dmg(die('1d6',Math.max(dex,r.mods[0])),'Psychic','action'),range:'5 ft. or 60/120 ft.',
      mode:'melee',hit:r.pb+Math.max(dex,r.mods[0]),proficient:true,stat:dex>=r.mods[0]?2:1,mastery:true};
    case 'Hand of Harm':return dmg(die(martial,wis),'Necrotic');
    case 'Hand of Healing':return {...dmg(die(martial,wis),'Healing','action'),range:'Touch'};
    case 'Flurry of Healing and Harm':return use(wis);
    case 'Hand of Ultimate Mercy':return {...use(1),...dmg(die('4d10',wis),'Healing','action')};
    case 'Elemental Burst':return {...dmg('3d'+step(c,'martial'),'Elemental','action'),range:'120 ft.',save:'dexterity',dc:8+r.pb+wis};
    case 'Inspiring Smite':return {...dmg('2d8+'+level,'Temporary HP'),range:'30 ft.',note:'Spend Channel Divinity.'};
    case 'Glorious Defense':return {...use(cha),activation:'reaction',range:'10 ft.'};
    case 'Vow of Enmity':case 'Peerless Athlete':return {note:'Spend Channel Divinity.'};
    case 'Dread Ambusher':return {...use(wis),...dmg(level>=11?'2d8':'2d6','Psychic'),note:'Track Dreadful Strike uses.'};
    case 'Dreadful Strikes':return dmg(level>=11?'1d6':'1d4','Psychic');
    case 'Envenom Weapons':return dmg('2d6','Poison');
    case 'Telekinetic Movement':return {...use(1,'short'),activation:'action',range:'30 ft.'};
    case 'Warping Implosion':return {...use(1),...dmg('3d10','Force','action'),save:'strength',dc:8+r.pb+cha};
    case 'Restore Balance':return {...use(cha),activation:'reaction',range:'60 ft.'};
    case 'Wild Magic Surge':return dmg('1d100','Surge table');
    case 'Healing Light':return {...use(level+1),...dmg('1d6','Healing','bonus'),range:'60 ft.',note:'Up to '+Math.max(1,cha)+' dice per bonus action. Spend one use per die.'};
    case 'Arcane Ward':return {...use(level*2+int),note:'Ward HP · restore 2 per slot level of Abjuration magic.'};
    case 'Portent':return {...use(level>=14?3:2),...dmg('1d20','Foretelling')};
    case 'The Third Eye':return {...use(1,'short'),activation:'bonus'};
    case 'Spell Thief':case 'Undying Sentinel':case 'Psychic Veil':case 'Rend Mind':case 'Bulwark of Force':case 'Searing Vengeance':
    case 'Know Your Enemy':case 'Clockwork Cavalcade':case 'Tamed Surge':case 'Beguiling Defenses':return use(1);
    case 'Rage': return {...use(step(c,'rage'),'long',1),activation:'bonus',note:'Strength damage +'+step(c,'rageBonus')};
    case 'Intimidating Presence':case 'Divine Intervention':case 'Uncanny Metabolism':case 'Holy Nimbus':
    case 'Natural Recovery':case 'Sorcerous Restoration':case 'Dragon Wings':case 'Hurl Through Hell':case 'Magical Cunning':
    case 'Arcane Recovery':case 'Contact Patron':case 'Dragon Companion':return use(1);
    case 'Bardic Inspiration':return {...use(cha,level>=5?'short':'long'),activation:'bonus',note:'Inspiration die · 1d'+step(c,'bardic')};
    case 'Channel Divinity':return {...use(step(c,'divinity'),'long',1),note:c.name==='Paladin'?'Divine Sense':'Divine Spark · Turn Undead'};
    case 'Wild Shape':return {...use(step(c,'wild'),'long',1),activation:'bonus',note:'Maximum CR '+
      (c.subclass==='Circle of the Moon'&&level>=3?Math.floor(level/3):level>=8?'1':level>=4?'½':'¼')+(level>=8?' · Fly speed allowed':'')};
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
    default:return earlierPower(c,name,r)||{};
  }
}
function speciesFeatures(b,r,add) {
  const prof=r.pb,race=ancestryFor(b);
  for (const name of Object.hasOwn(species,b.species)?species[b.species]:[]) {
    let extra={};
    if (r.level<(race?.at?.[name]||0)) continue;
    if (['Draconic Flight','Large Form'].includes(name)&&r.level<5) continue;
    switch (name) {
      case 'Draconic Flight':case 'Large Form':extra={...use(1),activation:'bonus',duration:'10 minutes',
        note:name==='Draconic Flight'?'Fly '+r.speed+' ft.':'Speed +10 ft. and advantage on Strength checks while Large.'};break;
      case 'Giant Ancestry':{
        const power=pick(b,'giant.power');
        if (power) {
          const index=giants.indexOf(power);
          const effect=[{activation:'bonus',range:'30 ft.',note:'Teleport to a visible, unoccupied space.'},
            dmg('1d10','Fire'),dmg('1d6','Cold'),{note:'Knock a Large or smaller creature prone on a hit.'},
            dmg(die('1d12',r.mods[2]),'Reduction','reaction'),{...dmg('1d8','Thunder','reaction'),range:'60 ft.'}][index];
          add(power,{source:b.species,...use(prof),...effect});
        }
        continue;
      }
      case 'Breath Weapon':extra={...use(prof),...dmg((1+[5,11,17].filter(l=>r.level>=l).length)+'d10',draconic[pick(b,'dragon.type')],'action'),
        range:'15 ft. cone / 30 ft. line',save:'dexterity',dc:8+prof+r.mods[2]};break;
      case 'Draconic Ancestry':extra.note=pick(b,'dragon.type');break;
      case 'Damage Resistance':extra.note=draconic[pick(b,'dragon.type')];break;
      case 'Extra Language':extra.note=pick(b,'species.language');break;
      case 'Tool Proficiency':extra.note=pick(b,'species.tool');break;
      case 'Stonecunning (2014)':case 'Artificer’s Lore':
        extra.note='Relevant Intelligence (History) checks use double proficiency · '+signed(2*prof+r.mods[3])+' before other modifiers.';break;
      case 'Tinker':extra={...use(3,'manual'),duration:'24 hours',note:'Mark each active device. Restore a space when a device expires or is dismantled.'};break;
      case 'Keen Senses':extra.note=label(pick(b,'elf.skill'));break;
      case 'Elven Lineage':{
        const lineage=pick(b,race?'species.lineage':'elf.lineage');
        extra.note=[lineage,...r.grants.filter(g=>g.source===lineage).map(g=>g.name)].filter(Boolean).join(' · ');
        break;
      }
      case 'Draconic Resistance':extra.note=(b.species==='Gem Dragonborn'?gemElements:draconic)[pick(b,'dragon.type')];break;
      case 'Chromatic Warding':extra={...use(1),activation:'action',note:draconic[pick(b,'dragon.type')]+' immunity for 1 minute.'};break;
      case 'Gem Flight':extra={...use(1),activation:'bonus'};break;
      case 'Metallic Breath Weapon':extra={...use(1),activation:'action',range:'15 ft. cone',dc:8+prof+r.mods[2],
        note:'Constitution against Enervating Breath or Strength against Repulsion Breath.'};break;
      case 'Faerie Realm':extra.note=pick(b,'species.lineage');break;
      case 'Fey Gift (Khoravar)':extra.note=pick(b,'species.cantrip');break;
      case 'Inner Magic':extra={...use(prof),activation:'bonus',note:pick(b,'species.inner')};break;
      case 'Howl':extra={...use(prof),activation:'bonus',range:'15 ft.',save:'wisdom',dc:8+prof+r.mods[2]};break;
      case 'Shape Self':extra.activation='action';break;
      case 'Werewolf Instincts':case 'Delightful Imitator':case 'Wanderer’s Instincts':extra.note=label(pick(b,'species.skill'));break;
      case 'Fiendish Legacy':case 'Gnomish Lineage':{
        const lineage=pick(b,name==='Fiendish Legacy'?'tiefling.lineage':'gnome.lineage');
        extra.note=[lineage,...r.grants.filter(g=>g.source===lineage&&g.name!=='Thaumaturgy').map(g=>g.name)].filter(Boolean).join(' · ');
        break;
      }
      case 'Skillful':extra.note=label(pick(b,'human.skill'));break;
      case 'Versatile':extra.note=pick(b,'human.feat');break;
      case 'Stonecunning':extra={...use(prof),activation:'bonus',note:'Tremorsense 60 ft. on stone'};break;
      case 'Adrenaline Rush':extra={...use(prof,'short'),activation:'bonus',note:'Dash and gain '+prof+' temporary HP.'};break;
      case 'Relentless Endurance':extra=use(1);break;
      case 'Powerful Build':extra.note='Double carrying capacity. Advantage when escaping a grapple.';break;
      case 'Darkvision':extra.note=r.senses.find(x=>x.startsWith('Darkvision '));break;
      case 'Resourceful':extra.note='Gain Heroic Inspiration after a long rest.';break;
      case 'Dwarven Toughness':extra.note='+'+r.level+' maximum HP';break;
      case 'Healing Hands':extra={...use(1),...dmg(prof+'d4','Healing','action'),range:'Touch'};break;
      case 'Celestial Revelation':extra={...use(1),activation:'bonus',note:'Choose Heavenly Wings, Inner Radiance or Necrotic Shroud. Once a turn add '+prof+' radiant or necrotic damage for 1 minute.'};break;
      case 'Stone’s Endurance':extra={...use(1,'short'),...dmg(die('1d12',r.mods[2]),'Reduction','reaction')};break;
      case 'Fey Step':extra={...use(race?.shortStep?1:prof,race?.shortStep?'short':'long'),activation:'bonus',range:'30 ft.',note:pick(b,'species.season')};break;
      case 'Starlight Step':case 'Blessing of the Raven Queen':extra={...use(prof),activation:'bonus',range:'30 ft.'};break;
      case 'Hidden Step':case 'Draconic Cry':case 'Shifting':case 'Rabbit Hop':case 'Fey Gift':case 'Taunt':
        extra={...use(prof),activation:'bonus'};
        if (name==='Shifting') extra.note=pick(b,'species.shift')+' · '+(2*prof)+' temporary HP';
        if (name==='Rabbit Hop') extra.range=prof*5+' ft.';
        break;
      case 'Fortune from the Many':case 'Svirfneblin Camouflage':case 'Built for Success':case 'Kenku Recall':case 'Knowledge from a Past Life':case 'Astral Spark':
        extra=use(prof);break;
      case 'Fury of the Small':extra={...use(prof),...dmg(String(prof),'Extra')};break;
      case 'Vampiric Bite':extra={...use(prof),...dmg(die('1d4',r.mods[2]),'Piercing','action'),hit:r.mods[2]+prof,
        mode:'melee',stat:3,proficient:true,range:'5 ft.',note:'Track empowered bites only.'};break;
      case 'Surprise Attack':extra=dmg('2d6','Extra');break;
      case 'Hadozee Dodge':extra={...use(prof),...dmg(die('1d6',prof),'Reduction','reaction')};break;
      case 'Daunting Roar':extra={...use(1,'short'),activation:'bonus',range:'10 ft.',save:'wisdom',dc:8+prof+r.mods[2]};break;
      case 'Hungry Jaws':extra={...use(prof),activation:'bonus',note:'Gain '+prof+' temporary HP on a hit.'};break;
      case 'Flight':extra.note=r.speedText.split(', ').find(x=>x.startsWith('Fly '))||'Requires light armor or no armor.';break;
      case 'Bonus Feat':extra.note=pick(b,'species.feat');break;
      case 'Kobold Legacy':extra.note=pick(b,'species.legacy');break;
      case 'Animal Enhancement':extra.note=[pick(b,'species.adaptation'),pick(b,'species.enhanced')].filter(Boolean).join(' · ');break;
      case 'Cantrip':case 'Astral Fire':extra.note=pick(b,'species.cantrip');break;
      case 'Skill Versatility':case 'Changeling Instincts':case 'Natural Affinity':case 'Nature’s Intuition':case 'Bestial Instincts':
        extra.note=many(b,'species.skill').map(label).join(', ');break;
    }
    if (name==='Powerful Build'&&race) extra.note='Double carrying capacity and the weight you can push, drag or lift.';
    if (name==='Fey Step'&&race?.shortStep) extra.note='Misty Step · Shares this use with the spellbook.';
    if (name==='Gnomish Lineage'&&pick(b,'gnome.lineage')==='Rock Gnome')
      add('Clockwork Devices',{...use(3,'manual'),activation:'bonus',duration:'8 hours',
        description:'Spend 10 minutes casting Prestidigitation to build a Tiny device (AC 5, 1 HP). Set one effect when building it. Anyone can activate it by touch as a bonus action. Use an action to dismantle one.',
        note:'Mark each active device and restore the space when it expires or is dismantled.'},'Rock Gnome');
    if (name==='Skillful'&&race) extra.note=label(pick(b,'species.skill'));
    if (name==='Keen Senses'&&race) extra.note=label(race.choices?pick(b,'species.skill'):customizeHeritage(b).skills[0]||'perception');
    if (name==='Skill Versatility'&&race?.toolCount) extra.note=pick(b,'species.tool');
    if (name==='Breath Weapon'&&race?.colors) {
      extra.range=b.species==='Chromatic Dragonborn'?'30 ft. line':'15 ft. cone';
      if (b.species==='Gem Dragonborn') extra.damageType=gemElements[pick(b,'dragon.type')];
    }
    if (name==='Breath Weapon'&&race?.dragon) {
      const color=pick(b,'dragon.type'),d=2+[6,11,16].filter(l=>r.level>=l).length;
      extra={...use(1,'short'),...dmg(d+'d6',draconic[color],'action'),range:['Black','Blue','Brass','Bronze','Copper'].includes(color)?'30 ft. line':'15 ft. cone',
        save:['Cold','Poison'].includes(draconic[color])?'constitution':'dexterity',dc:8+prof+r.mods[2]};
    }
    if (heritageFor(b)||race?.source==='2014 rules'||race?.source==='Elemental Evil (2015)') {
      extra.legacy=true;extra.description=tipFor(name,b.species);
      if(name==='Stonecunning')extra={legacy:true,note:'Double proficiency bonus on History checks about the origin of stonework.'};
    }
    add(name,{source:b.species,...extra});
  }
  if (!Object.hasOwn(species,b.species)) for (const name of many(b,'species.traits')) add(name);
}
export const otherPower=feature=>feature.replace(/ \((?:one use|two uses|three uses)\)$/,'');
import {brewFeatures} from './brew-rules.mjs';
export function generatedFeatures(b,r) {
  const all=[],free=new Map(),seen=new Set(),defs=descriptors(b);
  function add(name,extra={},source='') {
    if (!name) return;
    const key=keyFor(name);
    if (seen.has(key)) return all.find(f=>keyFor(f.name)===key);
    seen.add(key);
    const {max,note,...props}=extra;
    const meta=compact({kind:'action',managed:true,source,ref:refFor('feature',source+name),description:props.legacy?undefined:tipFor(name,props.source||source),...props});
    const row=compact({name,notes:note?.slice(0,1000),max,uses:max?Math.max(0,max-(meta.restValue??max)):undefined,meta});
    all.push(row);
    return row;
  }
  for (const c of b.classes) {
    const n=c.name,earlier=classic(c),local=new Set();
    for (const f of featuresOf(c,false,b)) {
      if(earlier&&local.has(f.name))continue;
      local.add(f.name);
      if (f.name==='Subclass feature'||f.name.endsWith(' Subclass')) {
        if (c.subclass) add(c.subclass,earlier?{legacy:true,source:c.name}:{});
        continue;
      }
      if (/^(Ability Score Improvement|Epic Boon|Mystic Arcanum)/.test(f.name)) continue;
      const name=f.optional?f.name:otherPower(f.name),extra=f.optional?
        {...optionalPower(c,name,r),description:f.description}:{...((f.sub&&!earlier?revisedPower(c,name,r,b):null)??featureStats(c,name,r,b))};
      if(earlier)extra.legacy=true;
      if(earlier&&name==='Divine Fury'&&pick(b,'Barbarian.fury'))extra.damageType=pick(b,'Barbarian.fury');
      const help=earlierNote(c,name)||originalNote(c,name)||
        (earlier&&f.sub&&(criticalPaths.includes(c.subclass)||Object.hasOwn(earlierPaths[n]||{},c.subclass))&&tipFor(name,c.subclass));
      if(help)extra.description=help;
      const notes=defs.filter(d=>d.section===n&&d.feature===f.name&&!d.key.startsWith('Blood Hunter.rite-')).map(d=>many(b,d.key).map(v=>skills.includes(v)?label(v):v).join(', '));
      if (name==='Weapon Mastery') notes.push(c.masteries.map(w=>w+' · '+gearIndex.get(w)?.mastery).join(', '));
      if (name==='Expertise'||name==='Scholar') notes.push(c.expertise.map(label).join(', '));
      if (name==='Spellcasting'||name==='Pact Magic') notes.push(stats[castingStat(c,b)]);
      if (name==='Revealed Arcana'||name==='Unsealed Arcana') notes.push(...r.grants.filter(g=>g.source===name).map(g=>g.name));
      if(name==='Channel Divinity'&&c.subclass==='Oath of the Open Sea')notes.push('Marine Layer','Fury of the Tides');
      if((name==='Ki'||name==='Monk’s Focus')&&c.subclass==='Way of the Cobalt Soul'){
        if(c.level>=6)notes.push('Extort Truth');
        if(c.level>=11)notes.push('Mind of Mercury');
        if(c.level>=17)notes.push('Debilitating Barrage');
      }
      if (name==='Expanded Spell List') notes.push((earlier&&c.subclass==='The Fiend'?fiendOptions(c):expandedMagic(c,b)).join(', '));
      if (name.endsWith(' Spells')||earlier&&['Clockwork Magic','Fey Wanderer Magic','Gloom Stalker Magic','Star Map','Bonus Cantrips'].includes(name))
        notes.push(r.grants.filter(g=>g.source===c.subclass).map(s=>s.name).join(', '));
      extra.note=[extra.note,...notes].filter(Boolean).join(' · ');
      // Earlier multiclass rules grant additional effects, with only the
      // larger use count shared between a Cleric and Paladin in either order.
      if(earlier&&name==='Channel Divinity'){
        const shared=all.find(f=>f.name===name&&f.meta.legacy);
        if(shared){
          shared.max=Math.max(shared.max,extra.max);
          shared.notes=[shared.notes,extra.note].filter(Boolean).join(' · ');
          continue;
        }
      }
      const dupe=seen.has(keyFor(name))&&['Channel Divinity','Spellcasting','Fighting Style','Weapon Mastery','Psionic Power'].includes(name);
      if (f.sub) extra.source=c.subclass;
      add(dupe?n+' · '+name:name,extra,n);
    }
    criticalActions(c,b,r,add);
    if (c.level>=subclassAt(c)&&(!earlier||c.subclass!==basePath(c))) {
      additionalPowers(c,b,r,add);
      if(earlier)psionicActions(c,r,add);
      if(earlier)monkActions(c,b,r,add);
      if(!earlier)revisedActions(c,b,r,add);
    }
  }
  const invocations=invocationsOf(b);
  if (invocations.includes('Gift of the Protectors')) add('Gift of the Protectors',{...use(1),note:'Up to '+Math.max(1,r.mods[5])+' names'},'Eldritch Invocations');
  if(classicLevel(b,'Fighter')&&r.feats.includes('Superior Technique'))
    add('Superior Technique',{...use(1,'short'),...dmg('1d6','Superiority'),note:pick(b,'Fighter.technique'),legacy:true},'Fighting Style');
  if (classicLevel(b,'Warlock')) {
    if(invocations.includes('Pact of the Talisman'))add('Pact of the Talisman',{...use(r.pb),...dmg('1d4','Ability check'),legacy:true,note:'Add to a failed check by the wearer.'},'Pact Boon');
    if(invocations.includes('Protection of the Talisman'))add('Protection of the Talisman',{...use(r.pb),...dmg('1d4','Saving throw'),legacy:true},'Eldritch Invocations');
    if(invocations.includes('Bond of the Talisman'))add('Bond of the Talisman',{...use(r.pb),activation:'action',legacy:true},'Eldritch Invocations');
    if(invocations.includes('Rebuke of the Talisman'))add('Rebuke of the Talisman',{...dmg(String(r.pb),'Psychic','reaction'),legacy:true,range:'30 ft.'},'Eldritch Invocations');
    if(invocations.includes('Lifedrinker'))add('Lifedrinker',{...dmg(String(Math.max(1,r.mods[5])),'Necrotic'),legacy:true},'Eldritch Invocations');
    for(const n of ['Sculptor of Flesh','Bewitching Whispers','Dreadful Word','Mire the Mind','Minions of Chaos','Sign of Ill Omen','Thief of Five Fates'])
      if(invocations.includes(n))add(n,{...use(1),legacy:true,note:'Requires a Pact Magic slot.'},'Eldritch Invocations');
  } else if (invocations.includes('Lifedrinker')) add('Lifedrinker',dmg('1d6','Necrotic, Psychic or Radiant'),'Eldritch Invocations');
  if (invocations.includes('Eldritch Smite')&&pactFor(b)) add('Eldritch Smite',dmg((1+pactFor(b).level)+'d8','Force'),'Eldritch Invocations');
  const artificer=levelOf(b,'Artificer'),int=r.mods[3],oldArt=classicLevel(b,'Artificer');
  if (artificer) {
    const attack=(damage,type,range,mode='melee',activation='action')=>({...dmg(damage,type,activation),mode,stat:4,hit:r.pb+int,proficient:true,range});
    if (r.model==='Dreadnaught') {
      add('Force Demolisher',attack(die(artificer>=15?'2d6':'1d10',int),'Force','10 ft.'));
      add('Giant Stature',{...use(int),activation:'bonus'});
    }
    if (r.model==='Guardian') {
      add(oldArt?'Thunder Gauntlets':'Thunder Pulse',attack(die(!oldArt&&artificer>=15?'1d10':'1d8',int),'Thunder','5 ft.'));
      add('Defensive Field',{...(oldArt?use(r.pb):{}),...dmg(String(artificer),'Temporary HP','bonus')});
      if (artificer>=15) add('Perfected Guardian',{...use(oldArt?r.pb:int),activation:'reaction',range:'30 ft.',save:'strength',dc:8+r.pb+int});
    }
    if (r.model==='Infiltrator') {
      add('Lightning Launcher',attack(die(!oldArt&&artificer>=15?'2d6':'1d6',int),'Lightning','90/300 ft.','ranged'));
      add('Lightning Launcher · Extra damage',dmg('1d6','Lightning'));
      if (artificer>=15) add('Perfected Infiltrator',oldArt?dmg('1d6','Lightning'):{...use(int),activation:'bonus'});
    }
    if (pathLevel(b,'Battle Smith')) {
      add('Force-Empowered Rend',{...attack(die('1d8',oldArt?r.pb:2+int),'Force','5 ft.','melee','bonus'),bonus:0});
      add('Steel Defender · Repair',{...use(3),...dmg(die('2d8',oldArt?r.pb:int),'Healing','bonus')});
    }
    if (pathLevel(b,'Alchemist')) {
      add('Elixir · Healing',dmg(die(oldArt?'2d4':(2+featTiers(artificer,9,15))+'d8',int),'Healing',oldArt?'action':'bonus'));
      if(oldArt>=9)add('Elixir · Restorative Reagents',dmg(die('2d6',int),'Temporary HP'));
    }
    const infusions=[...many(b,'Artificer.infused'),...many(b,'Artificer.armorInfused')];
    if(oldArt>=2&&infusions.includes('Homunculus Servant')){
      add('Homunculus · Force Strike',{...attack(die('1d4',r.pb),'Force','30 ft.','ranged','bonus'),
        note:'AC 13 · '+Math.max(1,1+artificer+int)+' HP · '+artificer+'d4 Hit Dice · Fly 30 ft.'});
    }
    if (pathLevel(b,'Artillerist')) {
      const blast=artificer>=9?'3d8':'2d8';
      add('Force Ballista',attack(blast,'Force','120 ft.','ranged','bonus'));
      add('Flamethrower',{...dmg(blast,'Fire','bonus'),save:'dexterity',dc:8+r.pb+int,range:'15 ft. cone'});
      add('Protector',{...dmg(die(!oldArt&&artificer>=9?'2d8':'1d8',int),'Temporary HP','bonus'),range:'10 ft.'});
    }
  }
  const stars=pathLevel(b,'Circle of Stars')||pathLevel(b,'Circle of the Stars');
  if (stars) {
    const dice=(stars>=10?2:1)+'d8',older=classicLevel(b,'Druid');
    const source=older?'Circle of Stars':'Circle of the Stars';
    const note=description=>older?{legacy:true,description}:{};
    add('Starry Form · Archer',{...note('Make a ranged spell attack on entering this form and as a bonus action on subsequent turns.'),
      ...dmg(die(dice,r.mods[4]),'Radiant','bonus'),mode:'ranged',stat:5,hit:r.pb+r.mods[4],proficient:true,range:'60 ft.'},source);
    add('Starry Form · Chalice',{...note('When you spend a spell slot to restore HP, heal yourself or a creature within 30 feet.'),
      ...dmg(die(dice,r.mods[4]),'Healing'),range:'30 ft.'},source);
    add('Starry Form · Dragon',note('Treat d20 rolls below 10 as 10 on Intelligence and Wisdom checks and Constitution saves to maintain concentration.'+
      (stars>=10?' You can hover and fly 20 feet.':'')),source);
  }
  const awarded=featsOf(b);
  for (const feat of r.feats) {
    if (feat==='Ability Score Improvement') continue;
    const keys=new Set([...awarded.filter(f=>f.name===feat).map(f=>f.key),...originChoices(b).filter(([,n])=>n===feat).map(([k])=>k)]);
    for (const active of r.revised||[]) if (active.name===feat) keys.add(active.key);
    const notes=defs.filter(d=>[...keys].some(k=>d.key.startsWith(k+'.'))&&!['background.skills','background.tool','background.languages','background.game','background.focus','background.symbol','background.extra','background.feat'].includes(d.key))
      .flatMap(d=>many(b,d.key)).map(n=>skills.includes(n)?label(n):n);
    const ability=stats.indexOf(pick(b,[...keys][0]+'.first')),mod=r.mods[ability]||0;
    const extra=earlierFeatPower(feat,r)||({
      Lucky:use(r.pb),Tough:{note:'+'+(r.level*2)+' maximum HP'},'Mage Slayer':use(1,'short'),
      'Firearm Specialist':{...use(1,'short'),activation:'reaction',note:'Track misfire rerolls only.'},
      'Boon of Fortitude':{note:'+40 maximum HP'},'Boon of Recovery':use(1),
      'Inspiring Leader':dmg(String(Math.max(0,r.level+mod)),'Temporary HP'),
      'Ritual Caster':{...use(1),note:'Track the quick ritual only.'},
      Chef:{...dmg('1d8','Healing'),note:'Treats grant '+r.pb+' temporary HP.'},
      Charger:dmg('1d8','Extra'),Interception:dmg(die('1d10',r.pb),'Reduction','reaction'),
      Poisoner:{...dmg('2d8','Poison','bonus'),save:'constitution',dc:8+mod+r.pb},
      'Defensive Duelist':{activation:'reaction',note:'+'+r.pb+' melee AC'},
      Protection:{activation:'reaction'},'Polearm Master':dmg(die('1d4',r.mods[0]),'Bludgeoning','bonus'),
      Telekinetic:{activation:'bonus',save:'strength',dc:8+mod+r.pb,range:'30 ft.'},
    })[feat]||revisedAction(b,r,[...keys][0],feat,add)||settingAction(b,r,[...keys][0],feat,add)||{};
    if(feat==='Grappler (2014)')Object.assign(extra,{legacy:true,activation:'action',description:ruleForFeat(feat).tip});
    if(baseFeat(feat)!==feat)extra.description=tipFor(baseFeat(feat));
    if(levelOf(b,'Blood Hunter')>=2&&pick(b,'Blood Hunter.style')===feat&&Object.hasOwn(hunterStyles,feat))
      Object.assign(extra,{description:hunterStyles[feat],source:'Blood Hunter'});
    add(feat,{source:ruleForFeat(feat)?.source,...extra,note:[extra.note,...notes].filter(Boolean).join(' · ')});
  }
  const background=backgrounds[b.background];
  if(background?.custom&&b.customBackground?.feature?.trim())add(b.customBackground.feature.trim(),
    {note:b.customBackground.benefit.trim(),description:b.customBackground.benefit.trim(),source:b.customBackground.name.trim().slice(0,120)||b.background},'Background');
  const benefit=background?.featureChoices&&pick(b,'background.local')||background?.feature;
  if (benefit) add(benefit,{source:b.background,note:[b.background,pick(b,'background.tribe'),pick(b,'background.district'),pick(b,'background.service'),
    ...(background.spells||[])].filter(Boolean).join(' · ')});
  for (const f of featsOf(b)) if (f.name==='Ability Score Improvement') add(f.bonus?'Bonus · Ability Score Improvement':f.c.name+' · Ability Score Improvement '+f.level,
    {note:pick(b,f.key+'.first')+' +1 · '+pick(b,f.key+'.second')+' +1'});
  speciesFeatures(b,r,add);
  brewFeatures(b,r,add);
  for (const g of r.grants) if (g.free) {
    const innate=g.source===b.species&&innateCast(g.source,g.name);
    if(innate?.pool){
      const feature=all.find(f=>f.name===innate.pool&&f.meta.source===b.species);
      if(feature){free.set(g.name,feature);continue;}
    }
    if(g.source==='Unsealed Arcana'){
      const feature=all.find(f=>f.name===g.source);
      if(feature){free.set(g.name,feature);continue;}
    }
    const casts=g.edition===2014&&g.name==='Guiding Bolt'&&['Circle of Stars','Circle of the Stars'].includes(g.source)||
      g.source==='Forest Gnome'||g.source==='Mark of Healing'&&g.name==='Cure Wounds'&&r.feats.includes('Greater Mark of Healing')?r.pb:g.source==='Restorative Reagents'||g.source==='Cartographer'&&g.name==='Faerie Fire'?
      Math.max(1,r.mods[3]):g.source==='Circle of the Stars'||g.source==='Fey Wanderer'&&g.name==='Misty Step'?
      Math.max(1,r.mods[4]):g.source==='Archfey Patron'?Math.max(1,r.mods[5]):1;
    const extra=innate?.castAt?{castAt:innate.castAt,...(innate.damage?{...dmg(innate.damage,innate.damageType,innate.activation),
      save:innate.save,dc:8+r.pb+r.mods[g.stat]+b.dcBonus+r.effects.spellDc}:{})}:{};
    const row=add(g.name+' · Free cast', {...use(casts,['Signature Spells','Fey Teleportation','Aberrant Dragonmark','Aberrant Dragonmark (2024)','Voice of Death'].includes(g.source)?'short':'long'),
      ...extra,note:[g.source,innate?.note].filter(Boolean).join(' · ')});
    free.set(g.name,row);
  }
  if (r.worn?.some(w=>w.name==='Double-Bladed Scimitar')) {
    const stat=r.feats.includes('Revenant Blade')&&r.mods[1]>r.mods[0]?1:0;
    const proficient=r.trained.weapon.has('Martial weapons');
    add('Scimitar · Return strike',{...dmg(die('1d4',r.mods[stat]),'Slashing','bonus'),proficient,mode:'melee',range:'5 ft.',
      stat:stat+1,hit:r.mods[stat]+(proficient?r.pb:0),description:'After attacking with both hands on this weapon as part of your Attack action, make a bonus-action melee attack with its other blade.'},'Double-Bladed Scimitar');
  }
  const favored=all.find(f=>f.name==='Favored Enemy');
  if (favored&&modernLevel(b,'Ranger')) free.set('Hunter’s Mark',favored);
  const land=b.classes.find(c=>!classic(c)&&c.name==='Druid'&&activeSubclass(c)&&c.level>=6);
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
  if(r.feats.includes('War Caster (2014)'))adv('constitution','War Caster (2014)','To maintain concentration after taking damage.');
  if(r.feats.includes('Mage Slayer (2014)'))for(const k of stats)adv(k.toLowerCase(),'Mage Slayer (2014)','Against a spell cast within 5 feet.');
  if(r.feats.includes('Actor (2014)'))for(const k of ['deception','performance'])adv(k,'Actor (2014)','When impersonating someone.');
  if (r.feats.includes('War Caster')) adv('constitution','War Caster','To maintain concentration.');
  if (r.feats.includes('Actor')) for (const n of ['deception','performance']) adv(n,'Actor','When impersonating someone.');
  if (r.feats.includes('Skulker')) adv('stealth','Skulker','When hiding in combat.');
  if (r.feats.includes('Dungeon Delver')) for (const k of ['investigation','perception']) adv(k,'Dungeon Delver','To find hidden doors.');
  if (r.feats.includes('Squat Nimbleness')) for (const k of ['athletics','acrobatics']) adv(k,'Squat Nimbleness','To escape a grapple.');
  if (r.feats.includes('Infernal Constitution')) adv('constitution','Infernal Constitution','To avoid poison.');
  if (b.species==='Goliath') for (const k of ['acrobatics','athletics']) adv(k,'Powerful Build','To end the Grappled condition.');
  if (b.species==='Gnome') for (const k of ['intelligence','wisdom','charisma']) adv(k,'Gnomish Cunning');
  if (b.species==='Dwarf') adv('constitution','Dwarven Resilience','To avoid or end the Poisoned condition.');
  if (b.species==='Elf') for(const stat of stats)adv(stat.toLowerCase(),'Fey Ancestry','To avoid or end the Charmed condition.');
  if (b.species==='Halfling') for(const stat of stats)adv(stat.toLowerCase(),'Brave','To avoid or end the Frightened condition.');
  const traits=ancestryFor(b)?.traits||[];
  if (b.species==='Duskling') {
    const power=pick(b,'species.inner');
    if (power==='Ardor') {
      adv('wisdom','Inner Magic · Ardor','To avoid or end the Frightened condition.');
      for (const n of ['deception','intimidation','performance','persuasion']) adv(n,'Inner Magic · Ardor');
    }
    if (power==='Vigor') for (const n of ['athletics','acrobatics']) adv(n,'Inner Magic · Vigor');
  }
  for (const feature of traits) {
    if (feature==='Brave'||feature==='Fearless'||feature==='Fey Ancestry') for(const stat of stats)
      adv(stat.toLowerCase(),feature,feature==='Fey Ancestry'?'Against being charmed.':'Against being frightened.');
    if (['Poison Resilience','Dwarven Resilience','Stout Resilience','Constructed Resilience','Mechanical Nature'].includes(feature)) adv('constitution',feature,'Against poison.');
    if (['Gnome Cunning','Gnomish Magic Resistance','Vedalken Dispassion'].includes(feature))
      for (const k of ['intelligence','wisdom','charisma']) adv(k,feature,feature==='Vedalken Dispassion'?undefined:'Against magic.');
    if (feature==='Magic Resistance') for (const k of stats) adv(k.toLowerCase(),feature,'Against spells.');
    if (feature==='Dual Mind') adv('wisdom',feature);
    if (feature==='Stone Camouflage') adv('stealth',feature,'While hiding in rocky terrain.');
    if (feature==='Hippo Build') for (const k of ['athletics','strength']) adv(k,feature);
    if (feature==='Keen Smell') for (const k of ['perception','survival','investigation']) adv(k,feature,'When using smell.');
  }
  if (levelOf(b,'Barbarian')>=7) adv('initiative','Feral Instinct');
  const hunter=levelOf(b,'Blood Hunter');
  if (hunter) {
    adv('survival','Hunter’s Bane','To track Fey, Fiends or Undead.');
    for (const k of ['arcana','history','investigation','nature','religion']) adv(k,'Hunter’s Bane','To recall facts about Fey, Fiends or Undead.');
    if (hunter>=9) adv('history','Grim Psychometry','When investigating an evil place or object.');
    if (hunter>=14) for (const s of stats) adv(s.toLowerCase(),'Hardened Soul','Against being charmed or frightened.');
    if (pathLevel(b,'Order of the Lycan')) adv('perception','Heightened Senses','When relying on hearing or smell.');
    if (r.form) for (const k of ['strength','athletics']) adv(k,'Feral Might');
    if (r.form>=15) adv('wisdom','Brand of the Voracious','To control bloodlust in hybrid form.');
  }
  if (r.model==='Infiltrator') adv('stealth','Dampening Field');
  if (r.song) adv('acrobatics','Bladesong');
  if (pathLevel(b,'Order of Scribes')>=14) adv('arcana','One with the Word','While carrying your Awakened Spellbook.');
  if (r.feats.includes('Order’s Resilience')) adv('strength','Order’s Resilience','Within 5 feet of an ally while both can act.');
  if (r.feats.includes('Vampire Hunter')) for (const k of ['acrobatics','athletics']) adv(k,'Vampire Hunter','To escape a grapple or nonmagical restraints.');
  if (r.feats.includes('Arathi Heritage')) for (const k of stats) adv(k.toLowerCase(),'Arathi Heritage','Against charm.');
  if (r.feats.includes('Transmuted Anatomy')) for (const k of stats) adv(k.toLowerCase(),'Transmuted Anatomy','Against forced shape-shifting.');
  if (r.feats.includes('Child of the Sun')) for (const k of stats) adv(k.toLowerCase(),'Child of the Sun','Against being blinded.');
  if (r.feats.includes('Sharp Eye')) for (const k of ['perception','insight','investigation','history','nature','survival','animal handling','arcana','medicine','religion']) adv(k,'Sharp Eye','Spend a use on Search or Study.');
  if (r.benefits?.includes('Mighty Build')) adv('strength','Mighty Build');
  if (pathLevel(b,'Phantom')>=9||pathLevel(b,'Phantom (2024)')>=9) adv('constitution','Tokens of the Departed','While carrying a soul trinket.');
  if (pathLevel(b,'Inquisitive')>=9) for (const k of ['investigation','perception']) adv(k,'Steady Eye','After moving at most half your speed this turn.');
  if (pathLevel(b,'Scout')>=13) adv('initiative','Ambush Master');
  if (pathLevel(b,'Oath of the Crown')>=15) for (const k of stats) adv(k.toLowerCase(),'Unyielding Saint','Against effects that paralyze or stun.');
  if (pathLevel(b,'Path of the Totem Warrior')>=6&&pick(b,'Barbarian.aspectBeast')==='Bear') adv('athletics','Aspect of the Beast','When pushing, pulling, lifting or breaking objects.');
  if (!classicLevel(b,'Rogue')&&pathLevel(b,'Assassin')) adv('initiative','Assassinate');
  if (pathLevel(b,'College of Dance')) adv('performance','Dazzling Footwork','When dancing without armor or a shield.');
  if (pathLevel(b,'Fey Wanderer')>=7) adv('wisdom','Beguiling Twist','Against being charmed or frightened.');
  if (pathLevel(b,'Aberrant Sorcery')>=6||pathLevel(b,'Aberrant Mind')>=6) adv('wisdom','Psychic Defenses','Against being charmed or frightened.');
  if (pathLevel(b,'Abjurer')>=14||pathLevel(b,'School of Abjuration')>=14) for (const stat of stats) adv(stat.toLowerCase(),'Spell Resistance','Against spells.');
  if (levelOf(b,'Barbarian')>=2) adv('dexterity','Danger Sense','While not incapacitated.');
  if (levelOf(b,'Barbarian')) for (const k of ['athletics','strength']) adv(k,'Rage','While raging.');
  if (b.classes.some(c=>!classic(c)&&c.name==='Fighter'&&activeSubclass(c))) for (const k of ['initiative','athletics']) adv(k,'Remarkable Athlete');
  if(classicLevel(b,'Barbarian')>=7)adv('initiative','Feral Instinct');
  if (invocationsOf(b).includes('Eldritch Mind')) adv('constitution','Eldritch Mind','To maintain concentration.');
  const quiet=r.feats.includes('Medium Armor Master (2014)');
  result.push(...equipmentChecks(items,quiet));
  for (const [i,row] of items.entries()) {
    if(row.meta?.catalog)continue;
    const rule=gearIndex.get(row.meta?.base||row.name);
    if (rule?.stealth&&!(quiet&&rule.group==='Medium Armor')) add('stealth','disadvantage',row.name,undefined,row.meta.ref);
  }
  const abilityKeys=['strength','dexterity','constitution','athletics','stealth','acrobatics','sleight of hand','initiative'];
  if (r.penalty===20) for (const key of abilityKeys) add(key,'disadvantage','Heavy encumbrance');
  if (r.armor&&!r.armorTrained) for (const key of abilityKeys.filter(n=>n!=='constitution')) add(key,'disadvantage','Untrained armor');
  const native=new Set(['Powerful Build','Gnomish Cunning','Dwarven Resilience','Fey Ancestry','Brave','Feral Instinct',
    'War Caster','Actor','Skulker','Fearless','Poison Resilience','Stout Resilience','Constructed Resilience','Mechanical Nature',
    'Gnome Cunning','Gnomish Magic Resistance','Vedalken Dispassion','Magic Resistance','Dual Mind','Stone Camouflage','Hippo Build',
    'Keen Smell','Assassinate','Dazzling Footwork','Beguiling Twist','Psychic Defenses','Spell Resistance',
    'Danger Sense','Rage','Remarkable Athlete','Eldritch Mind','Heavy encumbrance','Untrained armor',
    'Hunter’s Bane','Grim Psychometry','Hardened Soul','Heightened Senses','Feral Might','Dampening Field',
    'Order’s Resilience','Vampire Hunter','Arathi Heritage','Transmuted Anatomy','Child of the Sun','Sharp Eye',
    'Bladesong','Mighty Build','Tokens of the Departed','Steady Eye','Ambush Master','Unyielding Saint','Aspect of the Beast']);
  for (const s of sheet.details?.rollSources||[]) {
    if (native.has(s.source)||s.item&&!items.some(i=>i.meta?.ref===s.item&&(!i.meta.catalog||!i.meta.managed))) continue;
    if (!result.some(e=>e.name===s.name&&e.mode===s.mode&&(e.source===s.source||e.item&&e.item===s.item))) result.push(s);
  }
  return result;
}
