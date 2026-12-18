// Character-bound creature cards. The card key captures the casting level.
// Numbers based on the caster are re-evaluated when a sheet is reopened.
import {classInfo} from './companion-rules.mjs';
import {signed} from './dice-model.mjs';

const abilities=['strength','dexterity','constitution','intelligence','wisdom','charisma'];
const clampLevel=(n,min)=>Number.isInteger(n)?Math.max(min,Math.min(n,9)):min;
const add=(n,dice)=>dice+(n?signed(n):'');
const mod=(sheet,i)=>Math.floor(((sheet.scores?.[i]??10)-10)/2);
const movement=s=>['walk',...['climb','fly','swim','hover'].filter(m=>s.toLowerCase().includes(m))];
const attacks=count=>['Multiattack','Make '+count+' attacks.'];
function profile(id,name,caption,base,scores,info,actions,options={}){
  const [family,size,ac,maxHp,speed,face,page]=base;
  const {traits,bonus,...other}=options;
  return {key:'spirit-'+id,name,caption,edition:'2024',summon:true,family,size,ac,maxHp,speed,face,page,
    group:'Summons',alignment:'',movement:movement(speed),scores,skills:'',passive:10+Math.floor((scores[4]-10)/2),
    info,features:[['Traits',traits],['Actions',actions],['Bonus Actions',bonus]].filter(([,v])=>v?.length),...other};
}
const sight=ft=>['Senses','Darkvision '+ft+' ft.'];
const langs=['Languages','Understands your languages'];
function primal(sheet){
  const ranger=classInfo(sheet,'Ranger'),level=ranger?.level||1,pb=sheet.proficiency||2;
  const wis=mod(sheet,4),attack=sheet.details?.spellAbility==='wisdom'?sheet.details?.spellAttack??wis+pb:wis+pb;
  const dc=sheet.details?.spellAbility==='wisdom'?sheet.details?.spellDc??8+attack:8+attack;
  return ['Land','Sea','Sky'].map((type,i)=>{
    const sky=i===2,sea=i===1;
    const damage=sky?'Slashing':sea?'Bludgeoning or Piercing':'Bludgeoning, Piercing or Slashing';
    const extra=sky?'':sea?' The target is Grappled until it escapes (DC '+dc+').':
      ' After a 20 ft. straight run at the target, add 1d6 of the same type and knock it Prone if Large or smaller.';
    const strike='Melee Attack Roll: '+signed(attack)+', reach 5 ft. Hit: '+add((sky?3:2)+wis,sky?'1d4':sea?'1d6':'1d8')+' '+damage+'.'+extra;
    const actions=[['Beast’s Strike',strike]];
    if(level>=11&&ranger.subclass==='Beast Master')actions.unshift(['Bestial Fury','When commanded to strike, the beast can strike twice.']);
    return profile('primal-'+type.toLowerCase(),'Beast of the '+type,'Primal Companion · Ranger '+level,
      ['Beast',sky?'Small':'Medium',13+wis,(sky?4:5)*(level+1),['40 ft., Climb 40 ft.','5 ft., Swim 60 ft.','10 ft., Fly 60 ft.'][i],[52,83,58][i]],
      sky?[6,16,13,8,14,11]:[14,14,15,8,14,11],[sight(sea?90:60),langs,['Hit Dice',level+(sky?'d6':'d8')]],actions,
      {primal:true,checkBonus:pb,passive:12+pb,initiativeBonus:(sky?3:2)+pb,traits:[
        ['Primal Bond','Add '+signed(pb)+' to all ability checks and saving throws. Included in the rolls here.'],
        ...sky?[['Flyby','Flying out of reach provokes no Opportunity Attack.']]:sea?[['Amphibious','Can breathe in water and air.']]:[]]});
  });
}
function steeds(level,hit,dc){
  const bonuses=[
    ['Healing Touch','Restore 2d8+'+level+' HP to a creature within 5 ft.'],
    ['Fey Step','Teleport with the rider to a free space up to 60 ft. away.'],
    ['Fell Glare','One visible creature within 60 ft. makes a Wisdom save (DC '+dc+'). On failure, it is Frightened until the end of your next turn.']];
  return ['Celestial','Fey','Fiend'].map((type,i)=>profile('steed-'+type.toLowerCase()+'-'+level,
    'Otherworldly Steed · '+type,'Find Steed · Level '+level,
    [type,'Large',10+level,5+10*level,'60 ft.'+(level>=4?', Fly 60 ft.':''),57,131],[18,12,14,6,12,8],
    [['Languages','Telepathy with you up to 1 mile'],['Hit Dice',level+'d10']],
    [['Otherworldly Slam','Melee Attack Roll: '+hit+', reach 5 ft. Hit: 1d8+'+level+' '+['Radiant','Psychic','Necrotic'][i]+'.']],
    {mount:true,traits:[['Life Bond','Within 5 ft., the steed regains as many HP as you regain from a level 1+ spell.']],
      bonus:[[bonuses[i][0]+' (1/Long Rest)',bonuses[i][1]]]}));
}
function insects(level,hit,dc){
  return ['Centipede','Spider','Wasp'].map(type=>profile('insect-'+type.toLowerCase()+'-'+level,
    'Giant Insect · '+type,'Giant Insect · Level '+level,
    ['Beast','Large',11+level,30+10*(level-4),'40 ft., Climb 40 ft.'+(type==='Wasp'?', Fly 40 ft.':''),type==='Spider'?80:149,136],
    [17,13,15,4,14,3],[sight(60),langs],
    [attacks(Math.floor(level/2)),['Poison Jab','Melee Attack Roll: '+hit+', reach 10 ft. Hit: 1d6+'+(level+3)+' Piercing plus 1d4 Poison.'],
      ...type==='Spider'?[['Web Bolt','Ranged Attack Roll: '+hit+', range 60 ft. Hit: 1d10+'+(level+3)+' Bludgeoning. Speed falls to 0 until the insect’s next turn starts.']]:[]],
    {traits:[['Spider Climb','Walk across ceilings and difficult climbing surfaces without a check.']],
      bonus:type==='Centipede'?[['Venomous Spew','A visible creature within 10 ft. must pass a DC '+dc+' Constitution save or be Poisoned until the insect’s next turn starts.']]:[]}));
}
function dragon(level,hit,dc){
  return profile('dragon-'+level,'Draconic Spirit','Summon Dragon · Level '+level,
    ['Dragon','Large',14+level,level*10,'30 ft., Fly 60 ft., Swim 30 ft.',114,166],[19,14,17,10,14,14],
    [['Resistances','Acid, Cold, Fire, Lightning, Poison'],['Immunities','Charmed, Frightened, Poisoned'],
      ['Senses','Blindsight 30 ft., Darkvision 60 ft.'],['Languages','Draconic, understands your languages']],
    [['Multiattack','Use Rend '+Math.floor(level/2)+' times and Breath Weapon once.'],
      ['Rend','Melee Attack Roll: '+hit+', reach 10 ft. Hit: 1d6+'+(level+4)+' Piercing.'],
      ['Breath Weapon','30 ft. cone, Dexterity save DC '+dc+'. Deal 2d6 of a type it resists, chosen on casting. A success halves the damage.']],
    {traits:[['Shared Resistances','While the spell lasts, you gain one resistance from this spirit when you summon it.']]});
}
function objects(level,hit,casting){
  return ['Tiny','Small','Medium','Large','Huge'].map((size,i)=>{
    const big=i>2,dice=String((big?2:1)+level-5)+'d'+(i===4?12:big?6:4);
    return profile('object-'+size.toLowerCase()+'-'+level,'Animated Object · '+size,'Animate Objects · Level '+level,
      ['Construct',size,15,i===4?40:big?20:10,'30 ft.',42,109],[16,10,10,3,3,1],
      [['Immunities','Poison, Psychic, Charmed, Exhaustion, Frightened, Paralyzed, Poisoned'],['Senses','Blindsight 30 ft.'],langs],
      [['Slam','Melee Attack Roll: '+hit+', reach 5 ft. Hit: '+add(3+(big?casting:0),dice)+' Force.']]);
  });
}
export function summonedProfiles(sheet,slot){
  const d=sheet.details||{},pb=sheet.proficiency||2;
  const i=abilities.indexOf(d.spellAbility?.toLowerCase());
  const casting=i<0?(d.spellAttack??pb)-pb:mod(sheet,i);
  const hit=signed(d.spellAttack??casting+pb),dc=d.spellDc??(8+casting+pb);
  const level=Number(slot);
  return [...primal(sheet),...steeds(clampLevel(level,2),hit,dc),...insects(clampLevel(level,4),hit,dc),
    dragon(clampLevel(level,5),hit,dc),...objects(clampLevel(level,5),hit,casting),
    profile('ebony-fly','Giant Fly','Figurine of Wondrous Power · Ebony Fly',
      ['Beast','Large',11,19,'30 ft., Fly 60 ft.',149,222],[14,13,13,2,10,3],[sight(60)],[],
      {mount:true,cr:0,traits:[['Mount','The figurine takes this form for up to 12 hours. It cannot attack.']]}),
    profile('avatar-death','Avatar of Death','Deck of Many Things · Skull',
      ['Undead','Medium',20,Math.max(1,Math.floor((sheet.maxHp||1)/2)),'60 ft., Fly 60 ft. (hover)',97,232],
      [16,16,16,16,16,16],[['Immunities','Necrotic, Poison, Charmed, Exhaustion, Frightened, Paralyzed, Petrified, Poisoned, Unconscious'],
        ['Senses','Truesight 60 ft.'],['Languages','All your languages']],
      [attacks(Math.ceil(pb/2)),['Reaping Scythe','Automatic hit, reach 5 ft. Hit: 1d8+3 Slashing plus 1d8 Necrotic.']],
      {traits:[['Incorporeal Movement','Pass through creatures and objects as difficult terrain. Ending inside an object deals 1d10 Force to the avatar.']]})];
}
