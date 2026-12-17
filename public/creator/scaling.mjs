// Increased dice for a single target, attack or pulse of a 2024 spell.
// The main roll never includes a second damage type, a conditional smite
// die or every possible hit of a repeated attack. SRD 5.2.1, pp. 107–175.
const one = [
  'Acid Arrow','Blight','Burning Hands','Call Lightning','Chromatic Orb','Cloudkill','Cone of Cold',
  'Conjure Animals','Conjure Celestial','Conjure Elemental','Conjure Fey','Conjure Minor Elementals',
  'Conjure Woodland Beings','Delayed Blast Fireball','Dissonant Whispers','Divine Smite','Dragon’s Breath',
  'Ensnaring Strike','Fireball','Flame Blade','Flame Strike','Flaming Sphere','Freezing Sphere',
  'Glyph of Warding','Guiding Bolt','Heat Metal','Hellish Rebuke','Ice Storm','Inflict Wounds',
  'Insect Plague','Lightning Bolt','Mass Cure Wounds','Mass Healing Word','Mind Spike','Moonbeam',
  'Phantasmal Killer','Prayer of Healing','Ray of Sickness','Searing Smite','Shatter','Shining Smite',
  'Spirit Guardians','Spiritual Weapon','Thunderwave','Vampiric Touch','Wall of Fire','Wall of Thorns',
];
const two=['Arcane Hand','Circle of Death','Cure Wounds','Healing Word','Vitriolic Sphere','Wall of Ice'];
const increases=new Map([...one.map(n=>[n,1]),...two.map(n=>[n,2]),['Disintegrate',3]]);
export function castEffect(spell,level) {
  const {name,meta:m={}}=spell;
  const base=m.damage||'';
  if (!m.managed||m.customized||!spell.level||level<spell.level||level>9) return {formula:base,note:''};
  const extra=level-spell.level;
  let formula=base;
  if (increases.has(name)) formula=base.replace(/^(\d+)d/,(_,n)=>(+n+increases.get(name)*extra)+'d');
  if (name==='Heal') formula=String(70+10*extra);
  if (name==='False Life') formula='2d4+'+(4+5*extra);
  const note=({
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
