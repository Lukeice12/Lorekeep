// Synthetic service response. Use unrelated IDs, no live character or account data.
export function paladin() {
  const stat=(value,i)=>({id:i+1,value});
  const inventory=[1,2].map(n=>({id:100+n,entityTypeId:420,equipped:n===2,quantity:1,definition:{
    id:25,name:'Greatsword',categoryId:2,attackType:1,type:'Greatsword',damageType:'Slashing',
    damage:{diceString:'2d6'},properties:['Heavy','Two-Handed','Graze'].map(name=>({name}))}}));
  const effect=(name,i)=>({definition:{id:500+i,name,level:i===2?2:1,school:'Enchantment',
    activation:{activationType:i===1?3:1},requiresSavingThrow:true,saveDcAbilityId:5,range:{rangeValue:60}},prepared:true});
  return {
    id:701,name:'Rowan Vale',classes:[{id:1,level:5,hitDiceUsed:1,definition:{
      name:'Paladin',id:10,hitDice:10,spellCastingAbilityId:6,spellRules:{levelSpellSlots:[[],[2],[2],[3],[3],[4,2]]}},
      subclassDefinition:{id:12,name:'Oath of Devotion'},
      classFeatures:[{definition:{name:'Channel Divinity',id:301,classId:10,requiredLevel:3}},
        {definition:{name:'Extra Attack',id:302,classId:10,requiredLevel:5}},
        {definition:{name:'Future',id:303,classId:10,requiredLevel:7}}]}],
    race:{fullName:'Goliath',weightSpeeds:{normal:{walk:35}}},
    stats:[19,11,16,6,13,16].map(stat),overrideHitPoints:49,removedHitPoints:0,temporaryHitPoints:0,currentXp:6729,
    modifiers:{class:[...['martial-weapons','light-armor','medium-armor','heavy-armor','shields','simple-weapons','wisdom-saving-throws',
      'charisma-saving-throws','athletics','persuasion','intimidation','insight'].map(subType=>({type:'proficiency',subType})),
      ...['Common','Giant','Elvish'].map(subType=>({type:'language',subType})),
      {type:'set',subType:'extra-attacks',value:1}]},
    inventory,characterValues:[{typeId:1,value:18},{typeId:8,valueId:'102',valueTypeId:'420',value:'Lionheart'},
      {typeId:9,valueId:'102',valueTypeId:'420',value:'Speak the oath to awaken the blade (2d8+4 slashing, 1d8 fire).'},
      {typeId:8,valueId:'101',valueTypeId:'777',value:'Wrong entity'}],
    actions:{class:[
      {id:501,componentId:301,name:'Channel Divinity',activation:{activationType:1},limitedUse:{maxUses:2,numberUsed:0,resetType:2}},
      {id:502,componentId:300,componentTypeId:12168134,name:'Death Coil: Dice Pool',displayAsAttack:true,limitedUse:{maxUses:4},dice:{diceString:'1d8'}},
      {id:503,componentId:303,name:'Future action',displayAsAttack:true,fixedToHit:3}],
      race:[{id:5021,name:'Fire’s Burn (Fire Giant)',displayAsAttack:true,damageTypeId:7,dice:{diceString:'1d10'},
        activation:{activationType:1},limitedUse:{maxUses:0,useProficiencyBonus:true,numberUsed:0,resetType:2}},
        {id:5022,name:'Large Form',activation:{activationType:3},limitedUse:{maxUses:1,numberUsed:0}}]},
    customActions:['Create flowers','Remove doors and windows'].map((name,i)=>({id:String(601+i),name,statId:6,rangeId:2,
      spellRangeType:i?3:4,activationType:1,isProficient:false,actionType:2,displayAsAttack:true,
      description:i?'Open a passage through a door or window.':'Bring a handful of flowers into bloom.'})),
    classSpells:[{characterClassId:1,spells:['Command','Searing Smite','Zone of Truth'].map(effect)}],
    spellSlots:[{level:1,used:1},{level:2,used:0}],
  };
}
