import {slotPools} from './rest-rules.mjs';
import {authoredUses} from './authored-powers.mjs';
// UI and host resolve the same named control. Nothing in a character's
// description is ever evaluated or used as an instruction to spend a slot.
const fixed={
  'scarab-of-protection':[['Turn a failure into success',1,'','Necromancy or a harmful effect from an Undead']],
  'dagger-of-venom':[['Coat blade',1,'2d10','On hit · DC 15 Constitution · Poison']],
  'talisman-of-pure-good':[['Open a fissure',1,'','DC 20 Dexterity']],
  'talisman-of-ultimate-evil':[['Open a fissure',1,'','DC 20 Dexterity']],
  'pipes-of-haunting':[['Haunt',1,'','DC 15 Wisdom']],
  'figurine-of-wondrous-power-ivory-goats':[['Goat of Traveling',1,'','One hour']],
  'spider-staff':[['Spider Climb',1,'','Action · Must be on your class spell list'],['Web',2,'','Action · DC 15 · Must be on your class spell list']],
  'staff-of-defense':[['Mage Armor',1,'','Action · Must be on your class spell list'],['Shield',2,'','Action · Must be on your class spell list']],
  'niko-s-mace':[['Summon Celestial',1,'','+9 to hit']],
  'staff-of-charming':[['Charm Person',1],['Command',1],['Comprehend Languages',1],
    ['Reflect Enchantment',1,'','Reaction · After saving against an enchantment spell targeting only you']],
  'staff-of-fire':[['Burning Hands',1,'3d6'],['Fireball',3,'8d6'],['Wall of Fire',4,'5d8']],
  'staff-of-frost':[['Cone of Cold',5,'8d8'],['Fog Cloud',1],['Ice Storm',4],['Wall of Ice',4,'10d6']],
  'staff-of-power':[['Cone of Cold',5,'8d8'],['Fireball',5,'10d6','Level 5'],['Globe of Invulnerability',6],
    ['Hold Monster',5],['Levitate',2],['Lightning Bolt',5,'10d6','Level 5'],['Magic Missile',1,'1d4+1','Three darts'],
    ['Ray of Enfeeblement',1],['Wall of Force',5]],
  'staff-of-swarming-insects':[['Giant Insect',4],['Insect Plague',5,'4d10'],['Insect Cloud',1]],
  'staff-of-the-magi':[['Arcane Lock',0],['Conjure Elemental',7],['Detect Magic',0],['Dispel Magic',3],['Enlarge/Reduce',0],
    ['Fireball',7,'12d6','Level 7'],['Flaming Sphere',2,'2d6'],['Ice Storm',4],['Invisibility',2],['Knock',2],
    ['Light',0],['Lightning Bolt',7,'12d6','Level 7'],['Mage Hand',0],['Passwall',5],['Plane Shift',7],
    ['Protection from Evil and Good',0],['Telekinesis',5],['Wall of Fire',4,'5d8'],['Web',2]],
  'staff-of-withering':[['Wither on hit',1,'2d10','Necrotic · DC 15']],
  'rod-of-resurrection':[['Heal',1],['Resurrection',5]],
  'wand-of-binding':[['Hold Person',2,'','DC 17'],['Hold Monster',5,'','DC 17']],
  'wand-of-enemy-detection':[['Detect enemies',1]],
  'wand-of-magic-detection':[['Detect Magic',1]],
  'wand-of-paralysis':[['Paralyze',1,'','DC 15']],
  'wand-of-polymorph':[['Polymorph',1,'','DC 15']],
  'wand-of-secrets':[['Find secrets',1]],
  'wand-of-wonder':[['Roll for an effect',1,'1d100']],
  'ring-of-animal-influence':[['Animal Friendship',1],['Fear',1,'','Beasts'],['Speak with Animals',1]],
  'ring-of-three-wishes':[['Wish',1]],
  'ring-of-evasion':[['Succeed on a Dexterity save',1]],
  'trident-of-fish-command':[['Dominate Beast',1,'','Swimming Beast · DC 15']],
  'helm-of-teleportation':[['Teleport',1]],'medallion-of-thoughts':[['Detect Thoughts',1]],
  'sending-stones':[['Sending',1]],'gem-of-seeing':[['Truesight',1]],
  'mace-of-terror':[['Frighten',1]],'cubic-gate':[['Gate',1],['Plane Shift',1]],
  'winged-boots':[['Fly',1,'','30 ft. · 1 hour']],'robe-of-scintillating-colors':[['Display colors',1]],
  'gem-of-brightness':[['Blinding beam',1],['Blinding cone',5],['Light',0]]
};
// Items with a single shared pool that returns at dawn or dusk. Separate
// once-per-spell limits cannot safely be represented as fungible charges.
const daily = {
  'cape-of-the-mountebank': ['Dimension Door', '', 'While wearing the cape'],
  'circlet-of-blasting': ['Scorching Ray', '2d6', '+5 to hit · Three rays · Damage per hit'],
  'cloak-of-arachnida': ['Web', '', 'DC 13 · Double the normal area'],
  'cloak-of-the-bat': ['Polymorph', '', 'Self only · Bat form · Dim light or darkness'],
  'iron-bands': ['Throw bands', '', 'Target up to Huge within 60 ft. · Dexterity + proficiency'],
  'iron-bands-of-binding': ['Throw bands', '', 'Target up to Huge within 60 ft. · Dexterity + proficiency'],
  'rod-of-rulership': ['Command obedience', '', '120 ft. · DC 15 Wisdom · Up to 8 hours'],
  'rod-of-alertness': ['Protective Aura', '', 'Plant the rod · 60 ft. · +1 AC and saves for up to 10 minutes'],
  'bowl-of-commanding-water-elementals': ['Summon Water Elemental', '', 'Fill the bowl with water'],
  'brazier-of-commanding-fire-elementals': ['Summon Fire Elemental', '', 'A fire must burn in the brazier'],
  'censer-of-controlling-air-elementals': ['Summon Air Elemental', '', 'Burn incense in the censer'],
  'stone-of-controlling-earth-elementals': ['Summon Earth Elemental', '', 'The stone must touch the ground'],
};
function limited(id, legacy) {
  if (Object.hasOwn(daily, id)) {
    const [label, dice, note] = daily[id];
    return [[label, 1, dice, note]];
  }
  if (id === 'armor-of-invulnerability') return [['Metal Shell', 1, '', '10 minutes · Immunity to ' +
    (legacy ? 'nonmagical damage' : 'Bludgeoning, Piercing and Slashing')]];
  if (id === 'javelin-of-lightning') return [['Lightning Bolt', 1, '4d6', '120 ft. line · DC 13 Dexterity · ' +
    (legacy ? 'Make a separate attack on the last target, adding this damage on hit' : 'Include the target in the line instead of attacking')]];
  if (id === 'robe-of-stars') return [['Magic Missile', 1, '1d4+1', 'Level 5 · Seven darts · Per dart'],
    ['Enter or leave the Astral Plane', 0]];
  if (id === 'periapt-of-health' && !legacy) return [['Restore HP', 1, '2d4+2', 'Magic action · Wear the pendant']];
  if (id === 'helm-of-telepathy' && legacy) return [['Suggestion', 1, '', 'While focused on a creature with Detect Thoughts · DC 13'],
    ['Detect Thoughts', 0, '', 'DC 13']];
  if (id.endsWith('plate-armor-of-etherealness')) return [['Etherealness', 1, '', legacy ? 'Up to 10 minutes' : 'Ends when armor is removed or command repeated']];
  if (id.endsWith('-dragon-scale-mail')) return [['Locate dragon', 1, '', 'Nearest dragon of the same kind within 30 miles']];
  if (/^(?:(?:gray|rust|tan)-)?bag-of-tricks$/.test(id)) return [['Draw a creature', 1, '1d8', 'Use the bag’s color table']];
}
export function dailyLimit(id, legacy) {
  if (!limited(id, legacy)) return 0;
  return id === 'robe-of-stars' ? 6 : id.endsWith('bag-of-tricks') ? 3 : 1;
}
const healing=new Map([['healing','2d4+2'],['greater-healing','4d4+4'],['superior-healing','8d4+8'],['supreme-healing','10d4+20']]);
const healingPower=id=>{
  const m=id.match(/^potion-of-(?:(greater|superior|supreme)-)?healing(?:-(greater|superior|supreme))?$/);
  return m&&healing.get((m[1]||m[2]? (m[1]||m[2])+'-':'')+'healing');
};
const repeat=(max,make)=>Array.from({length:max},(_,i)=>make(i+1));
const ringSpells={
  air:[['Chain Lightning',3,'10d8'],['Gust of Wind',2],['Wind Wall',1,'3d8']],
  earth:[['Stone Shape',2],['Stoneskin',3],['Wall of Stone',3]],
  fire:[['Burning Hands',1,'3d6'],['Fireball',2,'8d6'],['Wall of Fire',3,'5d8']],
  water:[['Create or Destroy Water',1],['Ice Storm',2],['Wall of Ice',3,'10d6']]
};
const planarExtra={air:[['Feather Fall',0]],earth:[['Earthquake',5]],fire:[['Fire Storm',4,'7d10']],water:[['Tsunami',5,'6d10'],['Water Walk',2]]};
function ringPowers(id,legacy){
  const element=Object.keys(ringSpells).find(k=>id.includes('-'+k+'-')||id.endsWith('-'+k));
  return [...legacy?[['Dominate Monster',2,'','Linked elemental · DC 17']]:[],
    ...(element?[element]:Object.keys(ringSpells)).flatMap(plane=>[
      ...ringSpells[plane],...legacy?(plane==='water'?[['Control Water',3]]:[]):planarExtra[plane]
    ].map(([label,cost,dice])=>[label,cost,dice||'',plane+' · DC '+(legacy?17:18)]))];
}
function powers(id,legacy){
  const dailyPowers=limited(id,legacy);
  if(dailyPowers)return dailyPowers;
  if(id==='staff-of-power'&&legacy)return [...fixed[id],['Power Strike',1,'1d6','Force · Melee hit with the staff']];
  if(id==='wand-of-binding'&&legacy)return [...fixed[id],['Assisted Escape',1,'','Advantage to avoid paralysis or restraint, or to escape a grapple']];
  if(id==='wand-of-fear')return [['Command',1,'','Flee or grovel · DC 15'],[legacy?'Cone of Fear':'Fear',legacy?2:3,'','60 ft. cone · DC 15 Wisdom']];
  if(id==='wand-of-web')return [['Web',1,'',legacy?'DC 15':'DC 13']];
  if(id==='ring-of-shooting-stars')return [['Faerie Fire',1],[legacy?'Ball Lightning':'Lightning Spheres',2,'','Choose 1–4 spheres · DC 15 Dexterity'],
    ...repeat(3,n=>['Shooting Stars',n,'5d4',n+' mote'+(n>1?'s':'')+' · Per mote · '+(legacy?'Fire':'Radiant')+' · DC 15 Dexterity']),
    ['Dancing Lights',0,'',legacy?'Dim light or darkness':''],['Light',0,'',legacy?'Dim light or darkness':'']];
  if(id.startsWith('mind-sharpener'))return [['Maintain concentration',1,'','Reaction · After a failed save']];
  if(id.startsWith('armor-of-magical-strength-'))return [['Boost Strength roll',1,'','Add Intelligence modifier'],['Avoid falling prone',1,'','Reaction']];
  if(id.startsWith('radiant-weapon-')||id.startsWith('dazzling-weapon-'))return [['Blind attacker',1,'',legacy?'Reaction · Constitution save against spell DC':'Reaction · DC 15 Constitution']];
  if(id==='repulsion-shield')return [['Push attacker',1,'','Reaction · 15 ft.']];
  if(/^ring-of-(?:\w+-)?elemental-command/.test(id))return ringPowers(id,legacy);
  if(id.startsWith('hammer-of-thunderbolts'))return [['Hurl weapon',1,'','20/60 ft. · DC 17 Constitution']];
  if(id==='necklace-of-fireballs')return repeat(9,n=>['Fireball',n,Math.min(legacy?16:12,7+n)+'d6',
    n+' bead'+(n>1?'s':'')+' · DC 15 Dexterity · 60 ft.']);
  if(id==='eyes-of-charming')return repeat(legacy?1:3,n=>['Charm Person',n,'','Level '+n+' · DC 13']);
  if(id==='pipes-of-the-sewers')return repeat(3,n=>['Call rat swarms',n,'',n+' swarm'+(n>1?'s':'')]);
  if(id==='ioun-stone-greater-absorption'||id==='ioun-stone-absorption')
    return repeat(id.includes('greater')?8:4,n=>['Cancel spell',n,'','Level '+n+' · Reaction · Visible caster'+(legacy?' · Targets only you':'')]);
  if(id==='cube-of-force'&&legacy)return ['Gas and wind','Nonliving matter','Living matter','Spell effects','Everything']
    .map((kind,i)=>['Block '+kind.toLowerCase(),i+1,'','Face '+(i+1)]);
  if(['wand-of-fireballs','wand-of-lightning-bolts','wand-of-magic-missiles'].includes(id)){
    const missile=id==='wand-of-magic-missiles';
    return repeat(legacy?7:3,n=>[missile?'Magic Missile':id==='wand-of-fireballs'?'Fireball':'Lightning Bolt',
      n,missile?'1d4+1':(7+n)+'d6',missile?(n+2)+' darts · per dart':'Level '+(2+n)+' · DC 15']);
  }
  if(id==='staff-of-healing')return [...repeat(4,n=>['Cure Wounds',n,(legacy?n:n*2)+'d8','Add casting modifier']),
    ['Lesser Restoration',2],['Mass Cure Wounds',5,legacy?'3d8':'5d8','Add casting modifier']];
  if(id==='staff-of-striking')return repeat(3,n=>['Strike on hit',n,n+'d6','Force']);
  if(id==='ring-of-the-ram')return [...repeat(3,n=>['Ram',n,(n*2)+'d10','Force · +7 to hit · Push '+n*5+' ft.']),
    ...repeat(3,n=>['Break object',n,'1d20+'+n*5,'60 ft. · Unattended '+(legacy?'object':'nonmagical object')])];
  if(id==='staff-of-the-woodlands')return [['Animal Friendship',1],['Awaken',5],['Barkskin',2],['Locate Animals or Plants',2],
    ['Pass without Trace',legacy?0:2],['Speak with Animals',1],['Speak with Plants',3],['Wall of Thorns',6,'7d8'],['Tree Form',1]];
  if(id==='cube-of-force'&&!legacy)return [['Mage Armor',1],['Shield',1],['Tiny Hut',3],['Private Sanctum',4],['Resilient Sphere',4],['Wall of Force',5]];
  if(id.startsWith('luck-blade-'))return [['Wish',1]];
  if(id.startsWith('nine-lives-stealer-'))return [['Take a life',1,'',(legacy?'Critical hit':'Natural 20')+' · Under 100 HP · DC 15 Constitution · Spend only if slain']];
  if(id==='cloak-of-invisibility'&&!legacy)return [['Invisibility',1]];
  if(id==='dragon-orb'||id==='orb-of-dragonkind')return [['Cure Wounds',4,'','Level 9'],['Daylight',1],['Death Ward',2],['Scrying',3],['Detect Magic',0]];
  return Object.hasOwn(fixed,id)?fixed[id]:[];
}

function regains(id,description,legacy) {
  const limit=dailyLimit(id,legacy);
  if(limit)return id==='robe-of-stars'?'1d6':String(limit);
  if(id==='spider-staff'||id==='staff-of-defense')return '1d6+4';
  if(id==='niko-s-mace')return '1d6';
  if(id==='eyes-of-charming')return '3';
  if(id==='figurine-of-wondrous-power-ivory-goats')return '24';
  if(['dagger-of-venom','pearl-of-power','spell-refueling-ring','sending-stones'].includes(id))return '1';
  return description.match(/\bregains? (\d{1,2}(?:d\d{1,2}(?:\s*\+\s*\d{1,2})?)?) (?:expended |spent )?charges?\b/i)?.[1]?.replace(/\s/g,'')||'';
}
function slug(s){return s?.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');}
export const storageLimit=row=>{
  if(row?.meta?.powers)return 0;
  const id=row?.meta?.catalog?.slice(3)||slug(row?.name);
  return id==='ring-of-spell-storing'?5:id==='ioun-stone-reserve'?3:0;
};
export const storedLevels=row=>row?.meta?.storedSpells?.reduce((sum,s)=>sum+s.level,0)??row?.meta?.chargesUsed??0;
export const storable=(spell,free)=>spell?.level>0&&spell.level<=free&&
  (spell.prepared!==false||spell.meta?.granted||spell.meta?.alwaysPrepared);
export function equipmentUses(row,sheet){
  if(row.meta?.powers)return authoredUses(row);
  const m=row.meta||{},id=m.catalog?.slice(3)||slug(row.name)||'',legacy=m.catalog?m.catalog.startsWith('14-'):!!m.legacy;
  const total=m.chargeMax||(m.catalog?dailyLimit(id,legacy):0),used=m.chargesUsed||0,remaining=total-used;
  const available=(row.quantity??1)>0;
  // Old copies of the 2014 hammer marked the whole item as unattuned.
  // Its +1 works without the bond, but hurling it still requires one.
  const canApply=!(m.canAttune||id==='hammer-of-thunderbolts'&&legacy)||row.attuned;
  const options=[];
  const add=(op,label,formula='',cost=0,note='',disabled=false)=>options.push({op,label,formula,cost,note,
    disabled:!!(!available||disabled||cost>remaining)});
  const store=storageLimit(row);
  if(store){
    if(used&&!m.storedSpells?.length)add('clearStorage','Clear old storage count','',0,'No spells recorded');
    for(const [i,s] of (m.storedSpells||[]).entries()){
      const detail=['Level '+s.level,s.damageType,s.hit!=null?'Hit '+(s.hit>=0?'+':'')+s.hit:'',s.dc!=null?'DC '+s.dc+' '+(s.save||''):''].filter(Boolean).join(' · ');
      add('release-'+i,s.name,s.damage,0,detail,!canApply);
    }
    return options;
  }
  if((id==='pearl-of-power'||id==='spell-refueling-ring')&&total){
    const pools=sheet?slotPools(sheet).filter(s=>s.level<=3&&s.max):[];
    if(!pools.length)add('restore','Recover a spell slot','',1,'No level 1–3 slots',true);
    for(const pool of pools) {
      const key='restore-'+pool.level+(pool.pact?'-pact':'');
      add(key,'Recover level '+pool.level+(pool.pact?' Pact':'')+' slot','',1,pool.used?'':'No slots spent',!canApply||!pool.used);
    }
  }
  if(id==='arcane-propulsion-arm'||id.startsWith('arcane-propulsion-armor-'))add('bonus','Propulsion strike','1d8',0,'Force · Add ability modifier · 20/60 ft.',!canApply);
  if(id==='lightbringer')add('bonus','Radiant damage','1d6',0,'While lit · Undead only');
  if(id==='spider-staff')add('bonus','Poison damage','1d6',0,'On hit',!canApply||!row.equipped);
  if(id==='hew'){
    const modifier=Number(m.damage?.match(/^1d(?:8|10)([+-]\d+)$/)?.[1]||0);
    add('bonus','Maximum hit',String(Math.max(0,8+modifier)),0,'Plant or wooden object · One-handed · Replaces damage roll');
    add('versatile','Maximum hit',String(Math.max(0,10+modifier)),0,'Plant or wooden object · Two-handed · Replaces damage roll');
  }
  if(id==='ring-of-warmth'&&!legacy)add('bonus','Reduce cold damage','2d8',0,'While wearing the ring',!canApply||!row.equipped);
  if(id.startsWith('vicious-'))add('bonus','Extra damage','2d6',0,legacy?'Natural 20 only':'On a hit against a creature',!canApply);
  if(id==='oathbow'||id.startsWith('oathbow-'))add('bonus','Piercing damage','3d6',0,'Against the sworn enemy only',!canApply);
  if(/(?:^sword-of-wounding-|^.+-of-wounding$)/.test(id))add('bonus','Wound',legacy?'1d4':'2d6',0,
    legacy?'Necrotic per wound at the start of the target’s turn':'Necrotic on hit · DC 15 Constitution against blocked healing',!canApply);
  if(/(?:^sword-of-life-stealing-|^.+-of-life-stealing$)/.test(id))add('bonus','Life stealing',legacy?'3d6':'15',0,
    'Natural 20 · Necrotic · Excludes Constructs and Undead',!canApply);
  if(/(?:^sword-of-sharpness-|^.+-of-sharpness$)/.test(id))add('bonus','Extra slashing damage',legacy?'4d6':'14',0,'Natural 20 against a creature',!canApply);
  const extra=[
    ['flame-tongue-','Fire','2d6','When lit'],['frost-brand-','Cold','1d6','On hit'],
    ['holy-avenger-','Radiant','2d10','Fiend or Undead'],['dragon-slayer-','Extra damage','3d6','Dragons only'],
    ['giant-slayer-','Extra damage','2d6','Giants only'],['sun-blade','Radiant','1d8','Undead only'],
    ['mace-of-disruption','Radiant','2d6','Fiend or Undead'],['dwarven-thrower','Extra damage','1d8','Thrown hit · twice against Giants']
  ].find(([prefix])=>id?.startsWith(prefix));
  if(extra)add('bonus',extra[1],extra[2],0,extra[3],!canApply);
  const heal=healingPower(id);
  if(heal)add('heal','Drink & heal',heal);
  const ammunition=id.match(/^ammunition-plus-([123])$/);
  if(m.consumable&&ammunition)add('consume','Record a hit','',0,
    '+'+ammunition[1]+' to attack and damage · Spend on a hit only');
  else if(m.consumable&&id.endsWith('-slaying'))add('consume','Slaying damage','6d10',0,
    'Matching target · DC 17 Constitution for half · '+(legacy?'Piercing':'Force'));
  else if(m.consumable||heal)add('consume',heal?'Give one dose':'Use one',id==='spell-scroll-of-fireball'?'8d6':'');
  if(!total&&!m.emptyMagic){
    if(id.startsWith('nine-lives-stealer-'))add('initialize','Roll charges','1d8+1');
    if(id.startsWith('luck-blade-'))add('initialize','Roll wishes',legacy?'1d4-1':'1d3');
    if(id==='necklace-of-fireballs')add('initialize','Roll beads','1d6+3');
  }
  if(total){
    const regain=used&&regains(id,m.description||'',legacy);
    if(regain)add('renew',id==='spider-staff'||id==='robe-of-stars'?'Recover at dusk':id==='figurine-of-wondrous-power-ivory-goats'?'Recover after 7 days':'Recover at dawn',regain);
    const mustWear=/^(?:armor-of-invulnerability|cloak-of-(?:arachnida|the-bat|invisibility)|robe-of-stars|periapt-of-health|cape-of-the-mountebank|circlet-of-blasting|helm-of-telepathy|winged-boots)$|(?:plate-armor-of-etherealness|-dragon-scale-mail)$/.test(id);
    const mustHold=id==='spider-staff'||id==='staff-of-defense'||id.startsWith('hammer-of-thunderbolts');
    const worn=pattern=>sheet?.details?.inventory?.some(i=>i.quantity&&i.equipped&&pattern.test(i.meta?.catalog||''));
    const needsSet=id==='hammer-of-thunderbolts'&&legacy&&sheet&&
      !(worn(/-(?:belt-of-giant-strength-|belt-of-\w+-giant-strength)/)&&worn(/-gauntlets-of-ogre-power$/));
    for(const [i,[name,cost,formula,note]] of powers(id,legacy).entries()){
      if(id==='necklace-of-fireballs'&&cost>total)continue;
      const needsEquipment=(mustWear||mustHold)&&!row.equipped;
      const reason=needsSet?'Wear the belt and gauntlets first':needsEquipment?'Equip first':'';
      add(id==='periapt-of-health'?'heal':'power-'+i,name,formula,cost,
        reason?[reason,note].filter(Boolean).join(' · '):note,!canApply||!!reason);
    }
  }
  return options;
}
