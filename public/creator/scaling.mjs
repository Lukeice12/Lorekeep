// Increased dice for a single target, attack or pulse. Imported, untracked legacy formulas stay as supplied.
// The main roll never includes a second damage type, a conditional smite
// die or every possible hit of a repeated attack. SRD 5.2.1, pp. 107–175.
import {canonicalSpell} from './spells.mjs';
const one = [
  'Cacophonic Shield','Conjure Constructs','Laeral’s Silver Lance','Sylune’s Viper','Backlash','Spellfire Storm',
  'Searing Orb','Astral Flood','Bolster from Death','Conjure Vermin','Void Star','Festering Blast','Grave Ground','Transfix',
  'Frost Fingers','Magnify Gravity','Healing Spirit','Rime’s Binding Ice','Spray of Cards',
  'Wither and Bloom','Ashardalon’s Stride','Life Transference','Pulse Wave','Thunder Step','Gravity Sinkhole','Enervation',
  'Wall of Light','Gravity Fissure','Branding Smite',
  'Arms of Hadar','Hail of Thorns','Thunderous Smite','Witch Bolt','Wrathful Smite','Blinding Smite',
  'Conjure Barrage','Lightning Arrow','Staggering Smite','Jallarzi’s Storm of Radiance',
  'Absorb Elements','Aganazzar’s Scorcher','Catapult','Dust Devil','Earth Tremor','Erupting Earth',
  'Snilloc’s Snowball Swarm','Storm Sphere',
  'Acid Arrow','Blight','Burning Hands','Call Lightning','Chromatic Orb','Cloudkill','Cone of Cold',
  'Conjure Animals','Conjure Celestial','Conjure Elemental','Conjure Fey','Conjure Minor Elementals',
  'Conjure Woodland Beings','Delayed Blast Fireball','Dissonant Whispers','Divine Smite','Dragon’s Breath',
  'Ensnaring Strike','Fireball','Flame Blade','Flame Strike','Flaming Sphere','Freezing Sphere',
  'Glyph of Warding','Guiding Bolt','Heat Metal','Hellish Rebuke','Ice Storm','Inflict Wounds',
  'Insect Plague','Lightning Bolt','Mass Cure Wounds','Mass Healing Word','Mind Spike','Moonbeam',
  'Phantasmal Killer','Prayer of Healing','Ray of Sickness','Searing Smite','Shatter','Shining Smite',
  'Spirit Guardians','Spiritual Weapon','Thunderwave','Vampiric Touch','Wall of Fire','Wall of Thorns',
];
const two=['Arcane Hand','Circle of Death','Cure Wounds','Healing Word','Vitriolic Sphere','Wall of Ice','Cloud of Daggers','Wardaway','Tasha’s Caustic Brew'];
const increases=new Map([...one.map(n=>[n,1]),...two.map(n=>[n,2]),['Disintegrate',3]]);
const moreTargets=new Set(['Animal Friendship','Banishment','Blindness/Deafness','Enhance Ability','Heroism','Longstrider',
  'Hold Person','Hold Monster','Invisibility','Fly','Command','Charm Person','Charm Monster']);
const revisedTargets=new Set(['Freedom of Movement','Gaseous Form','Hideous Laughter','Jump','Spider Climb']);
const spirits=new Set(['Summon Beast','Summon Fey','Summon Undead','Summon Shadowspawn','Summon Aberration',
  'Summon Construct','Summon Elemental','Summon Celestial','Summon Fiend']);
function slotNote(name,level,extra,legacy) {
  if(moreTargets.has(name)||!legacy&&revisedTargets.has(name))return (1+extra)+(extra?' targets':' target');
  if(!legacy&&name==='Find Steed')return 'AC '+(10+level)+' · '+(5+10*level)+' HP · 1d8+'+level+' slam'+(level>=4?' · fly 60 ft.':'');
  if(!legacy&&name==='Giant Insect')return 'AC '+(11+level)+' · '+(30+10*extra)+' HP · '+Math.floor(level/2)+' attacks';
  if(name==='Summon Dragon'||name==='Summon Draconic Spirit')return 'AC '+(14+level)+' · '+(50+10*extra)+' HP · '+Math.floor(level/2)+' Rend attacks plus breath';
  if(spirits.has(name)) {
    const attacks=Math.floor(level/2);
    return 'Level '+level+' spirit · '+attacks+(attacks===1?' attack':' attacks')+' per Multiattack';
  }
  if(legacy){
    if(['Sleep','Color Spray'].includes(name))return 'HP affected · start with the lowest current HP';
    if(name==='Counterspell')return 'Automatic through level '+level+' · otherwise spellcasting ability check against DC 10 + spell level';
    if(name==='Flame Strike')return '4d6 radiant separately'+(extra?' · add '+extra+'d6 to either fire or radiant':'');
    if(name==='Hunger of Hadar')return '2d6 acid at end of turn';
    if(name==='Conjure Celestial')return 'Celestial of CR '+(level===9?5:4)+' or lower';
    if(['Conjure Elemental','Conjure Fey'].includes(name))return 'CR '+level+' or lower';
    if(['Conjure Animals','Conjure Minor Elementals','Conjure Woodland Beings'].includes(name))
      return (1+Math.floor(extra/2))+' × the chosen group size';
    if(name==='Animate Objects')return (10+2*extra)+' objects at most · adjust for size';
    if(name==='Searing Smite')return 'Initial hit only · later turns deal 1d6 fire';
  }
  if(!legacy&&name==='Chromatic Orb')return 'Up to '+level+(level===1?' leap':' leaps')+' on matching dice';
  if(!legacy&&name==='Animate Objects'&&extra)return 'Extra Slam damage · '+extra+'d4 for Medium or smaller, '+extra+'d6 for Large, '+extra+'d12 for Huge';
  if(name==='Bestow Curse')return level===3?'Concentration up to 1 minute':level===4?'Concentration up to 10 minutes':
    (level===9?'Until dispelled':level>=7?'24 hours':'8 hours')+' · no concentration';
  if(name==='Major Image'&&level>=(legacy?6:4))return 'Until dispelled · no concentration';
  if(name==='Hunter’s Mark'||name==='Hex')return 'Concentration up to '+
    (level>=5?'24 hours':level>=3?'8 hours':!legacy&&name==='Hex'&&level===2?'4 hours':'1 hour');
  if(name==='Dominate Beast'||name==='Dominate Person'||name==='Dominate Monster')
    return 'Concentration up to '+(name==='Dominate Monster'?(extra?'8 hours':'1 hour'):
      ['1 minute','10 minutes','1 hour','8 hours'][Math.min(3,extra)]);
  if(name==='Magic Weapon')return '+'+(level>=6?3:level>=(legacy?4:3)?2:1)+' to attack and damage rolls';
  if(name==='Modify Memory')return 'Event within '+['24 hours','7 days','30 days','1 year','the target’s lifetime'][extra];
  if(name==='Planar Binding')return ['24 hours','10 days','30 days','180 days','366 days'][extra];
  if(name==='Mass Suggestion')return ['24 hours','10 days','30 days','366 days'][extra];
  if(name==='Geas')return level===9?'Until ended':level>=7?'1 year':'30 days';
  if(name==='Create Undead')return ['3 ghouls','4 ghouls','5 ghouls or 2 ghasts or wights','6 ghouls, 3 ghasts or wights, or 2 mummies'][extra];
  return '';
}
export function canScale(spell) {
  const m=spell.meta||{};
  return !m.customized&&(m.managed||!m.legacy&&m.ref?.startsWith('spell-'));
}
export function castEffect(spell,level) {
  const {meta:m={}}=spell,name=canonicalSpell(spell.name);
  const base=m.damage||'';
  if (!canScale(spell)||!spell.level||level<spell.level||level>9) return {formula:base,note:''};
  const extra=level-spell.level;
  let formula=base;
  let steps=increases.get(name)||0,interval=1;
  if (m.legacy) {
    if(['Cure Wounds','Healing Word'].includes(name))steps=1;
    if(['Spiritual Weapon','Flame Blade'].includes(name))interval=2;
    if(['Conjure Animals','Conjure Celestial','Conjure Elemental','Conjure Fey','Conjure Minor Elementals','Conjure Woodland Beings','Staggering Smite','Blinding Smite','Wrathful Smite','Thunderous Smite','Conjure Barrage','Flame Strike'].includes(name))steps=0;
  }
  if (steps) formula=base.replace(/^(\d+)d/,(_,n)=>(+n+steps*Math.floor(extra/interval))+'d');
  if (m.legacy&&name==='Hail of Thorns') formula=Math.min(6,level)+'d10';
  if (m.legacy&&name==='Sleep') formula=(5+2*extra)+'d8';
  if (m.legacy&&name==='Color Spray') formula=(6+2*extra)+'d10';
  if (name==='Heal') formula=String(70+10*extra);
  if (name==='Aid'&&base) formula=String(5+5*extra);
  if (name==='False Life') formula=(m.legacy?'1d4+':'2d4+')+(4+5*extra);
  if (name==='Armor of Agathys') formula=String(5*level);
  if (name==='Spirit Shroud') formula=(1+Math.floor(extra/2))+'d8';
  if (name==='Shadow Blade') formula=(level>=7?5:level>=5?4:level>=3?3:2)+'d8';
  if (name==='Elemental Weapon') formula=(level>=7?3:level>=5?2:1)+'d4';
  const note=slotNote(name,level,extra,m.legacy)||({
    'Animal Messenger':(24+48*extra)+' hours',
    'Animate Dead':'Raise '+(1+2*extra)+' or renew control of '+(4+2*extra),
    'Confusion':(10+5*extra)+' ft. radius','Fog Cloud':(20*level)+' ft. radius',
    'Create or Destroy Water':(10*level)+' gallons or a '+(30+5*extra)+' ft. cube',
    'Creation':(5+5*extra)+' ft. cube','Private Sanctum':(100+100*extra)+' ft. cube',
    'Etherealness':extra?3*extra+' creatures including yourself':'Self',
    'Globe of Invulnerability':'Blocks spells through level '+(level-1),
    'Magic Circle':(1+extra)+(extra?' hours':' hour'),
    'Life Transference':'Heal the target for twice the damage taken',
    'Healing Spirit':'Per heal · 1 + casting modifier uses, minimum 2',
    'Shadow Blade':'Add your weapon ability modifier on a hit',
    'Holy Weapon':'Per hit · 4d8 radiant separately on dismissal',
    'Infernal Calling':'Devil of CR '+(6+extra)+' or lower',
    'Summon Lesser Demons':(level>=8?3:level>=6?2:1)+' × the rolled group size',
    'Arcane Hand':'Grasping Hand crush · '+((m.legacy?2:4)+2*extra)+'d6 + casting modifier',
    'Spellfire Flare':level+' blasts · roll each separately','Insidious Rhythm':(1+extra)+' targets',
    'Sticks to Snakes':(4+2*extra)+' sticks','Chilling Fog':(20+10*extra)+' ft. radius',
    'Void Star':(3+extra)+'d12 at the end of the next turn',
    'Dueling Ground':(2+extra)+' duelists','Backlash':'Reduce damage by '+(4+extra)+'d6 plus casting modifier',
    'Sylune’s Viper':(15+5*extra)+' temporary HP','Bolster from Death':(15+5*extra)+' temporary HP',
    'Mordenkainen’s Lucubration':'Recover two slots up to level '+(level>=8?4:level>=6?3:2),
    'Cause Fear':(1+extra)+' targets','Chaos Bolt':'Plus '+(1+extra)+'d6 · use the two d8s for damage type',
    'Jim’s Magic Missile':(3+extra)+' missiles · roll each separately','Air Bubble':(1+2*extra)+' creatures',
    'Fortune’s Favor':(1+extra)+' creatures','Flock of Familiars':(3+extra)+' familiars at most',
    'Vortex Warp':(90+30*extra)+' feet','Tasha’s Mind Whip':(1+extra)+' targets',
    'Catnap':(3+extra)+' willing creatures','Tiny Servant':(1+2*extra)+' servants',
    'Intellect Fortress':(1+extra)+' targets','Galder’s Tower':(2+extra)+' floors',
    'Wither and Bloom':(1+extra)+' Hit Dice available for healing',
    'Danse Macabre':(5+2*extra)+' corpses','Summon Greater Demon':'CR '+(5+extra)+' or lower',
    'Crown of Stars':(7+2*extra)+' motes','Blade of Disaster':'Two attacks · roll each separately',
    'Homunculus Servant':(5+5*level)+' HP · '+level+'d4 Hit Dice',
    'Armor of Agathys':(5*level)+' temporary HP',
    'Arcane Vigor':'Spend up to '+level+' Hit Dice',
    'Cloud of Daggers':'Once per turn',
    'Cordon of Arrows':(4+2*extra)+' pieces of ammunition',
    'Witch Bolt':'1d12 on later turns',
    'Lightning Arrow':(2+extra)+'d8 lightning burst',
    'Destructive Wave':'5d6 radiant or necrotic separately',
    'Jallarzi’s Storm of Radiance':(2+extra)+'d10 thunder separately',
    'Hunger of Hadar':'2d6 acid at end of turn'+(extra?' · add '+extra+'d6 to cold or acid':''),
    'Elemental Weapon':'+'+(level>=7?3:level>=5?2:1)+' to attack rolls',
    'Catapult':(5+5*extra)+' lb. maximum',
    'Flame Arrows':(12+2*extra)+' pieces of ammunition',
    'Elemental Bane':(1+extra)+' targets',
    'Storm Sphere':(4+extra)+'d6 lightning on a separate attack',
    'Bones of the Earth':(6+2*extra)+' pillars',
    'Melf’s Minute Meteors':(6+2*extra)+' meteors, roll individually',
    'Acid Arrow':(2+extra)+'d4 acid later',
    'Flame Strike':(5+extra)+'d6 radiant separately',
    'Ice Storm':'4d6 cold separately','Ice Knife':(2+extra)+'d6 cold burst',
    'Vitriolic Sphere':'5d4 acid later','Divine Smite':'+1d8 against Undead or Fiends',
    'Magic Missile':(3+extra)+' darts, per dart','Scorching Ray':(3+extra)+' rays, per ray',
    'Chain Lightning':(4+extra)+' targets maximum','Conjure Celestial':(4+extra)+'d12 + spellcasting modifier for healing',
    'Wall of Ice':(5+extra)+'d6 when passing through','Flame Blade':'Per hit','Spiritual Weapon':'Per hit',
    'Aid':'+'+(5+5*extra)+' current and maximum HP each',
    'Bless':(3+extra)+' targets','Bane':(3+extra)+' targets',
    'Counterspell':'Constitution save','Dispel Magic':'Automatic through level '+level,
  })[name]||'';
  return {formula,note};
}
