// Increased dice for a single target, attack or pulse of a 2024 spell.
// The main roll never includes a second damage type, a conditional smite
// die or every possible hit of a repeated attack. SRD 5.2.1, pp. 107–175.
import {canonicalSpell} from './spells.mjs';
const one = [
  'Cacophonic Shield','Conjure Constructs','Laeral’s Silver Lance','Sylune’s Viper','Backlash','Spellfire Storm',
  'Searing Orb','Astral Flood','Bolster from Death','Conjure Vermin','Void Star','Festering Blast','Grave Ground','Transfix',
  'Frost Fingers','Magnify Gravity','Tasha’s Caustic Brew','Healing Spirit','Rime’s Binding Ice','Spray of Cards',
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
const two=['Arcane Hand','Circle of Death','Cure Wounds','Healing Word','Vitriolic Sphere','Wall of Ice','Cloud of Daggers','Wardaway'];
const increases=new Map([...one.map(n=>[n,1]),...two.map(n=>[n,2]),['Disintegrate',3]]);
export function canScale(spell) {
  const m=spell.meta||{};
  return !m.customized&&!m.legacy&&(m.managed||m.ref?.startsWith('spell-'));
}
export function castEffect(spell,level) {
  const {meta:m={}}=spell,name=canonicalSpell(spell.name);
  const base=m.damage||'';
  if (!canScale(spell)||!spell.level||level<spell.level||level>9) return {formula:base,note:''};
  const extra=level-spell.level;
  let formula=base;
  if (increases.has(name)) formula=base.replace(/^(\d+)d/,(_,n)=>(+n+increases.get(name)*extra)+'d');
  if (name==='Heal') formula=String(70+10*extra);
  if (name==='Aid'&&base) formula=String(5+5*extra);
  if (name==='False Life') formula='2d4+'+(4+5*extra);
  if (name==='Armor of Agathys') formula=String(5*level);
  if (name==='Spirit Shroud') formula=(1+Math.floor(extra/2))+'d8';
  if (name==='Shadow Blade') formula=(level>=7?5:level>=5?4:level>=3?3:2)+'d8';
  if (name==='Elemental Weapon') formula=(level>=7?3:level>=5?2:1)+'d4';
  const note=({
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
    'Hold Person':(1+extra)+' targets','Hold Monster':(1+extra)+' targets',
    'Invisibility':(1+extra)+' targets','Fly':(1+extra)+' targets','Command':(1+extra)+' targets',
    'Charm Person':(1+extra)+' targets','Charm Monster':(1+extra)+' targets',
    'Counterspell':'Constitution save','Dispel Magic':'Automatic through level '+level,
  })[name]||'';
  return {formula,note};
}
