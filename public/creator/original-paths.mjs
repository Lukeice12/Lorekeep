import {rangerForms} from '../companion-rules.mjs';
// An older path can also be played on a newer chassis. The shared adaptation
// starts at third level. This schedule retains the original award levels.
const handbook='Player’s Handbook (2014)';
const xanathar='Xanathar’s Guide to Everything',tasha='Tasha’s Cauldron of Everything';
const old=(levels,rules={})=>({levels,source:handbook,...rules});
const spells=(names,levels=[1,3,5,7,9])=>Object.fromEntries(levels.map((l,i)=>[l,names.split('|').slice(i*2,2*i+2)]));
const domain=(name,a,b,c,d,e,names,extra={})=>old({1:[name+' Domain Spells',...a],2:b,6:c,8:d,17:e},{spells:spells(names),...extra});
const patron=(a,b,c,d,names,extra={})=>old({1:['Expanded Spell List',...a],6:[b],10:[c],14:[d]},{expanded:names.split('|'),...extra});
const oath=(a,b,c,d,names)=>old({3:['Oath Spells',...a],7:[b],15:[c],20:[d]},{spells:spells(names,[3,5,9,13,17])});
const school=(s,a,b,c,d)=>old({2:[s+' Savant',a],6:[b],10:[c],14:[d]},{school:s});
export const originalPaths={
  Barbarian:{
    'Path of the Zealot':old({3:['Divine Fury','Warrior of the Gods'],6:['Fanatical Focus'],10:['Zealous Presence'],14:['Rage Beyond Death']},{source:xanathar}),
  },
  Bard:{
    'College of Valor':old({3:['Bonus Proficiencies','Combat Inspiration'],6:['Extra Attack'],14:['Battle Magic']}),
    'College of Glamour':old({3:['Mantle of Inspiration','Enthralling Performance'],6:['Mantle of Majesty'],14:['Unbreakable Majesty']},{source:xanathar}),
  },
  Cleric:{
    'Light Domain':domain('Light',['Bonus Cantrip','Warding Flare'],['Radiance of the Dawn'],['Improved Flare'],['Potent Spellcasting'],['Corona of Light'],
      'Burning Hands|Faerie Fire|Flaming Sphere|Scorching Ray|Daylight|Fireball|Guardian of Faith|Wall of Fire|Flame Strike|Scrying',{cantrip:'Light'}),
    'Trickery Domain':domain('Trickery',['Blessing of the Trickster'],['Invoke Duplicity'],['Cloak of Shadows'],['Divine Strike'],['Improved Duplicity'],
      'Charm Person|Disguise Self|Mirror Image|Pass without Trace|Blink|Dispel Magic|Dimension Door|Polymorph|Dominate Person|Modify Memory'),
    'War Domain':domain('War',['Bonus Proficiencies','War Priest'],['Guided Strike'],['War God’s Blessing'],['Divine Strike'],['Avatar of Battle'],
      'Divine Favor|Shield of Faith|Magic Weapon|Spiritual Weapon|Crusader’s Mantle|Spirit Guardians|Freedom of Movement|Stoneskin|Flame Strike|Hold Monster'),
  },
  Druid:{
    'Circle of the Moon':old({2:['Combat Wild Shape','Circle Forms'],6:['Primal Strike'],10:['Elemental Wild Shape'],14:['Thousand Forms']}),
    'Circle of Stars':old({2:['Star Map','Starry Form'],6:['Cosmic Omen'],10:['Twinkling Constellations'],14:['Full of Stars']},
      {source:tasha,spells:{2:['Guidance','Guiding Bolt']}}),
  },
  Fighter:{
    'Battle Master':old({3:['Combat Superiority','Student of War'],7:['Know Your Enemy'],10:['Improved Combat Superiority'],15:['Relentless'],18:['Improved Combat Superiority']}),
    'Eldritch Knight':old({3:['Spellcasting','Weapon Bond'],7:['War Magic'],10:['Eldritch Strike'],15:['Arcane Charge'],18:['Improved War Magic']},{third:true,schools:['Abjuration','Evocation']}),
    'Psi Warrior':old({3:['Psionic Power','Protective Field','Psionic Strike','Telekinetic Movement'],7:['Telekinetic Adept','Psi-Powered Leap','Telekinetic Thrust'],
      10:['Guarded Mind'],15:['Bulwark of Force'],18:['Telekinetic Master']},{source:tasha,spells:{18:['Telekinesis']}}),
  },
  Monk:{
    'Way of Mercy':old({3:['Implements of Mercy','Hand of Healing','Hand of Harm'],6:['Physician’s Touch'],11:['Flurry of Healing and Harm'],17:['Hand of Ultimate Mercy']},{source:tasha}),
    'Way of Shadow':old({3:['Shadow Arts'],6:['Shadow Step'],11:['Cloak of Shadows'],17:['Opportunist']},{spells:{3:['Minor Illusion']}}),
    'Way of the Four Elements':old({3:['Disciple of the Elements'],6:['Elemental Disciplines'],11:['Elemental Disciplines'],17:['Elemental Disciplines']}),
  },
  Paladin:{
    'Oath of Glory':old({3:['Oath of Glory Spells','Peerless Athlete','Inspiring Smite'],7:['Aura of Alacrity'],15:['Glorious Defense'],20:['Living Legend']},
      {source:tasha,spells:spells('Guiding Bolt|Heroism|Enhance Ability|Magic Weapon|Haste|Protection from Energy|Compulsion|Freedom of Movement|Commune|Flame Strike',[3,5,9,13,17])}),
    'Oath of the Ancients':oath(['Nature’s Wrath','Turn the Faithless'],'Aura of Warding','Undying Sentinel','Elder Champion',
      'Ensnaring Strike|Speak with Animals|Moonbeam|Misty Step|Plant Growth|Protection from Energy|Ice Storm|Stoneskin|Commune with Nature|Tree Stride'),
    'Oath of Vengeance':oath(['Abjure Enemy','Vow of Enmity'],'Relentless Avenger','Soul of Vengeance','Avenging Angel',
      'Bane|Hunter’s Mark|Hold Person|Misty Step|Haste|Protection from Energy|Banishment|Dimension Door|Hold Monster|Scrying')
  },
  Ranger:{
    'Beast Master':old({3:['Ranger’s Companion'],7:['Exceptional Training'],11:['Bestial Fury'],15:['Share Spells']}),
    'Fey Wanderer':old({3:['Dreadful Strikes','Fey Wanderer Magic','Otherworldly Glamour'],7:['Beguiling Twist'],11:['Fey Reinforcements'],15:['Misty Wanderer']},
      {source:tasha,spells:{3:['Charm Person'],5:['Misty Step'],9:['Dispel Magic'],11:['Summon Fey'],13:['Dimension Door'],17:['Mislead']}}),
    'Gloom Stalker':old({3:['Gloom Stalker Magic','Dread Ambusher','Umbral Sight'],7:['Iron Mind'],11:['Stalker’s Flurry'],15:['Shadowy Dodge']},
      {source:xanathar,spells:{3:['Disguise Self'],5:['Rope Trick'],9:['Fear'],13:['Greater Invisibility'],17:['Seeming']}}),
  },
  Rogue:{
    'Soulknife':old({3:['Psionic Power','Psi-Bolstered Knack','Psychic Whispers','Psychic Blades'],9:['Soul Blades','Homing Strikes','Psychic Teleportation'],
      13:['Psychic Veil'],17:['Rend Mind']},{source:tasha}),
    'Assassin':old({3:['Bonus Proficiencies','Assassinate'],9:['Infiltration Expertise'],13:['Impostor'],17:['Death Strike']}),
    'Arcane Trickster':old({3:['Spellcasting','Mage Hand Legerdemain'],9:['Magical Ambush'],13:['Versatile Trickster'],17:['Spell Thief']},
      {third:true,schools:['Enchantment','Illusion'],spells:{3:['Mage Hand']}}),
  },
  Sorcerer:{
    'Wild Magic':old({1:['Wild Magic Surge','Tides of Chaos'],6:['Bend Luck'],14:['Controlled Chaos'],18:['Spell Bombardment']}),
    'Aberrant Mind':old({1:['Psionic Spells','Telepathic Speech'],6:['Psionic Sorcery','Psychic Defenses'],14:['Revelation in Flesh'],18:['Warping Implosion']},
      {source:tasha,swap:{prefix:'psionic',schools:['Divination','Enchantment']},spells:{1:['Arms of Hadar','Dissonant Whispers','Mind Sliver'],3:['Calm Emotions','Detect Thoughts'],
        5:['Hunger of Hadar','Sending'],7:['Black Tentacles','Summon Aberration'],9:['Telekinesis','Telepathic Bond']}}),
    'Clockwork Soul':old({1:['Clockwork Magic','Restore Balance'],6:['Bastion of Law'],14:['Trance of Order'],18:['Clockwork Cavalcade']},
      {source:tasha,swap:{prefix:'clockwork',schools:['Abjuration','Transmutation']},spells:spells('Alarm|Protection from Evil and Good|Aid|Lesser Restoration|Dispel Magic|Protection from Energy|Freedom of Movement|Summon Construct|Greater Restoration|Wall of Force')}),
  },
  Warlock:{
    'The Celestial':patron(['Bonus Cantrips','Healing Light'],'Radiant Soul','Celestial Resilience','Searing Vengeance',
      'Cure Wounds|Guiding Bolt|Flaming Sphere|Lesser Restoration|Daylight|Revivify|Guardian of Faith|Wall of Fire|Flame Strike|Greater Restoration',
      {source:xanathar,spells:{1:['Light','Sacred Flame']}}),
    'The Archfey':patron(['Fey Presence'],'Misty Escape','Beguiling Defenses','Dark Delirium',
      'Faerie Fire|Sleep|Calm Emotions|Phantasmal Force|Blink|Plant Growth|Dominate Beast|Greater Invisibility|Dominate Person|Seeming'),
    'The Great Old One':patron(['Awakened Mind'],'Entropic Ward','Thought Shield','Create Thrall',
      'Dissonant Whispers|Hideous Laughter|Detect Thoughts|Phantasmal Force|Clairvoyance|Sending|Dominate Beast|Black Tentacles|Dominate Person|Telekinesis'),
  },
  Wizard:{
    'School of Abjuration':school('Abjuration','Arcane Ward','Projected Ward','Improved Abjuration','Spell Resistance'),
    'School of Divination':school('Divination','Portent','Expert Divination','The Third Eye','Greater Portent'),
    'School of Illusion':school('Illusion','Improved Minor Illusion','Malleable Illusions','Illusory Self','Illusory Reality'),
  }
};
export const oldAliases={
  'Circle of the Stars':'Circle of Stars','Warrior of Mercy':'Way of Mercy','Celestial Patron':'The Celestial',
  'Aberrant Sorcery':'Aberrant Mind','Clockwork Sorcery':'Clockwork Soul',
  'Warrior of Shadow':'Way of Shadow','Warrior of the Elements':'Way of the Four Elements',
  'Wild Magic Sorcery':'Wild Magic','Archfey Patron':'The Archfey','Great Old One Patron':'The Great Old One',
  Abjurer:'School of Abjuration',Illusionist:'School of Illusion',Diviner:'School of Divination',
};
export function translatePath(name,earlier){
  if(earlier)return Object.hasOwn(oldAliases,name)?oldAliases[name]:name;
  return Object.keys(oldAliases).find(n=>oldAliases[n]===name)||name;
}
export function originalPath(c){
  if(c?.edition!==2014||!Object.hasOwn(originalPaths,c.name))return;
  const name=translatePath(c.subclass,true),rules=originalPaths[c.name];
  return Object.hasOwn(rules,name)?rules[name]:undefined;
}
export function olderNames(c,names){
  if(c?.edition!==2014)return names;
  const added=Object.hasOwn(originalPaths,c.name)?Object.keys(originalPaths[c.name]):[];
  return [...new Set([names[0],...added,...names.slice(1).map(n=>translatePath(n,true))])];
}
export const divineStrike={
  'Life Domain':'Radiant','Nature Domain':'Cold, fire or lightning','Tempest Domain':'Thunder',
  'Trickery Domain':'Poison','War Domain':'Weapon damage','Death Domain':'Necrotic','Forge Domain':'Fire',
  'Order Domain':'Psychic','Twilight Domain':'Radiant','Blood Domain':'Necrotic',
};
export const potentDomain=name=>['Light Domain','Knowledge Domain','Grave Domain','Arcana Domain','Peace Domain','Moon Domain'].includes(name);
const cache=new WeakMap();
// Reuse a compatible path's spell and feature data, restoring its actual
// early levels. Cleric domains split training (1) from Channel Divinity (2).
export function restoreSchedule(c,rule) {
  const special=originalPath(c);
  if(special)return special;
  if(!rule||c?.edition!==2014||!['Cleric','Druid','Wizard','Sorcerer','Warlock'].includes(c.name)||
     !rule.source||/2024|Forge of the Artificer|Heroes of Faerûn|Arcana Unleashed/.test(rule.source))return rule;
  if(cache.has(rule))return cache.get(rule);
  const levels={...rule.levels},spells={...rule.spells},start=['Wizard','Druid'].includes(c.name)?2:1;
  const first=(levels[3]||[]).slice();
  delete levels[3];
  if(c.name==='Cleric'){
    levels[2]=first.splice(-1);
    if(!levels[8])levels[8]=[potentDomain(c.subclass)?'Potent Spellcasting':'Divine Strike'];
  }
  levels[start]=first;
  if(spells[3]){
    if(c.name==='Cleric'){
      spells[1]=spells[3].slice(0,2);spells[3]=spells[3].slice(2);
      if(c.subclass==='Grave Domain')spells[1].push('Spare the Dying');
    }
    else if(c.name==='Druid'&&c.subclass==='Circle of Wildfire'){
      spells[2]=spells[3].slice(0,2);spells[3]=spells[3].slice(2);
    }else if(c.subclass==='Lunar Sorcery'){
      spells[1]=[...spells[3].slice(0,3),'Sacred Flame'];spells[3]=spells[3].slice(3,6);
    }else if(c.subclass==='Circle of Spores'){
      spells[2]=['Chill Touch'];spells[3]=spells[3].slice(1);
    }else if(!['Circle of the Shepherd','Shadow Magic'].includes(c.subclass)){
      spells[start]=spells[3];delete spells[3];
    }
  }
  const corrected={...rule,levels,...(rule.spells?{spells}:{})};
  cache.set(rule,corrected);
  return corrected;
}
export const crossSchoolLimit=level=>[3,8,14,20].filter(g=>level>=g).length;
export function thirdSchool(c){
  const path=originalPath(c);
  if(!path?.schools||c.level<3)return;
  return {schools:path.schools,limit:crossSchoolLimit(c.level)};
}
export const thirdChoices=(c,spells)=>{
  const rule=thirdSchool(c);
  if(!rule)return spells;
  // Prefer one unrestricted spell and fill the remaining picks from the two
  // specialist schools. Never remove an existing choice during suggestions.
  let free=rule.limit-c.spells.filter(n=>spells.some(s=>s.name===n&&!rule.schools.includes(s.school))).length;
  return spells.filter(s=>!s.level||c.spells.includes(s.name)||rule.schools.includes(s.school)||free-->0);
};
export const disciplines={
  'Fangs of the Fire Snake':[3,1,'For this turn, extend unarmed reach by 10 feet and use fire damage. Spend another point on a hit for an extra 1d10 fire.','1d10','Fire'],
  'Fist of Four Thunders':[3,2,'Cast Thunderwave.','','','Thunderwave'],
  'Fist of Unbroken Air':[3,2,'Strike with air at up to 30 feet. A failed save also allows a push of up to 20 feet and a knockdown. Add 1d10 per extra ki spent.','3d10','Bludgeoning',null,'strength'],
  'Rush of the Gale Spirits':[3,2,'Cast Gust of Wind.','','','Gust of Wind'],
  'Shape the Flowing River':[3,1,'Reshape a cube of water or ice up to 30 feet on a side, within 120 feet.'],
  'Sweeping Cinder Strike':[3,2,'Cast Burning Hands.','','','Burning Hands'],
  'Water Whip':[3,2,'Draw a target up to 25 feet closer or knock them down on a failed save. Range 30 feet. Add 1d10 per extra ki.','3d10','Bludgeoning',null,'dexterity'],
  'Clench of the North Wind':[6,3,'Cast Hold Person.','','','Hold Person'],
  'Gong of the Summit':[6,3,'Cast Shatter.','','','Shatter'],
  'Flames of the Phoenix':[11,4,'Cast Fireball.','','','Fireball'],
  'Mist Stance':[11,4,'Cast Gaseous Form on yourself.','','','Gaseous Form'],
  'Ride the Wind':[11,4,'Cast Fly on yourself.','','','Fly'],
  'Breath of Winter':[17,6,'Cast Cone of Cold.','','','Cone of Cold'],
  'Eternal Mountain Defense':[17,5,'Cast Stoneskin on yourself.','','','Stoneskin'],
  'River of Hungry Flame':[17,5,'Cast Wall of Fire.','','','Wall of Fire'],
  'Wave of Rolling Earth':[17,6,'Cast Wall of Stone.','','','Wall of Stone'],
};
// One optional replacement belongs to a particular award, including Mind
// Sliver. Keep the two origins' picks independent when switching subclass.
export function pathAwards(c,b,rule){
  return Object.entries(rule?.spells||{}).flatMap(([at,names])=>c.level<+at?[]:names.map((original,i)=>{
    const key=rule.swap&&rule.swap.prefix+at+'-'+i;
    const name=key&&b.picks[c.name+'.'+key]?.[0]||original;
    return {original,at:+at,name,key};
  }));
}
export function exchangeError(c,b){
  const rule=originalPath(c);
  if(!rule?.swap)return;
  const awards=pathAwards(c,b,rule);
  if(new Set(awards.map(a=>a.name)).size!==awards.length)
    return 'Choose distinct spells for '+rule.levels[1][0]+'.';
  // Each level can fund one exchange. A later award cannot consume an
  // earlier opportunity, even if the build has unused swaps in total.
  const changes=awards.filter(a=>a.name!==a.original).sort((a,b)=>b.at-a.at);
  if(changes.some(({at},i)=>at>c.level-i))return 'Exchange at most one available subclass spell per Sorcerer level.';
}
export function originalSelections(c,more,b,spells){
  const rule=originalPath(c),sub=translatePath(c.subclass,true);
  if(c.level>=3&&sub==='Path of the Zealot')more('Divine Fury','fury','Divine damage',['Radiant','Necrotic']);
  if(c.level>=6&&sub==='Circle of Stars')more('Cosmic Omen','omen','Omen after a long rest',['Weal','Woe'],1,false,true);
  if(rule?.swap){
    const options=spells.filter(s=>rule.swap.schools.includes(s.school)&&s.classes.some(n=>['Sorcerer','Warlock','Wizard'].includes(n))&&
      !c.spells.includes(s.name)&&!c.cantrips.includes(s.name));
    for(const {original,key} of pathAwards(c,b,rule)){
      const level=spells.find(s=>s.name===original)?.level;
      more(rule.levels[1][0],key,'Optional replacement for '+original,
        options.filter(s=>s.level===level&&s.name!==original).map(s=>s.name),1,false,true);
    }
  }
  if(c.level>=3&&c.subclass==='Beast Master')more('Ranger’s Companion','companion','Beast up to Medium, CR ¼ or less',rangerForms,1,true);
  if(c.level>=3&&translatePath(c.subclass,true)==='Way of the Four Elements'){
    const options=Object.keys(disciplines).filter(n=>disciplines[n][0]<=c.level);
    more('Disciple of the Elements','disciplines','Additional disciplines',options,1+[6,11,17].filter(l=>l<=c.level).length);
  }
  if(c.level>=10&&translatePath(c.subclass,true)==='School of Divination')
    more('The Third Eye','eye','Sight',['Darkvision','Ethereal Sight','Greater Comprehension','See Invisibility'],1,false,true);
}
