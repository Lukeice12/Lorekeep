import {gear} from './gear.mjs';

// Each form keeps the weapon's reach, damage die, weight and proficiency.
// These are short local play notes. Infusions have no purchase price.
export function addArtisanGear(add,get){
  const weapons=gear.filter(w=>w.die&&w.mastery&&!/Antimatter|Laser|Automatic|Hunting|Revolver|Shotgun/.test(w.name));
  const armors=gear.filter(g=>g.ac&&g.name!=='Shield'&&g.name!=='Spiked Armor');
  for(const year of [14,24]){
    const older=year===14;
    const source=older?'Tasha’s Cauldron of Everything · Infusions':'Eberron • Forge of the Artificer';
    const make=(name,text,attune=false,base='',category='Wondrous Item',rarity='Uncommon',book=source)=>{
      if(get(year,name))return;
      add(year,name,{category,base,rarity,source:book,need:attune?'Requires Attunement':'',text});
    };
    const manual=older?'Dungeon Master’s Guide (2014)':'2024 Dungeon Master’s Guide';
    make('Alchemy Jug','Once each day, select one liquid. The jug can yield up to 8 oz. acid, ½ oz. basic poison, 4 gal. beer, 1 gal. honey, 2 gal. mayonnaise, 1 qt. oil, 2 gal. vinegar, 8 gal. fresh water, 12 gal. salt water or 1 gal. wine.',false,'','Wondrous Item','Uncommon',manual);
    make('Cap of Water Breathing','While submerged, use an action to form a bubble of breathable air around your head. It ends on surfacing or removing the cap.',false,'','Wondrous Item','Uncommon',manual);
    make('Sending Stones','Use one stone to send a message to the bearer of its partner. Once the pair is used, it becomes available again at dawn.',false,'','Wondrous Item','Uncommon',manual);
    make('Gloves of Thievery','While worn, the gloves are invisible. Add 5 to Sleight of Hand and Dexterity checks with thieves’ tools to open locks.',false,'','Wondrous Item','Uncommon',manual);
    if(older){
      make('Arcane Propulsion Arm','A prosthetic arm can be thrown as a magic melee weapon for 1d8 Force damage with a 20/60 ft. range. It reattaches after the attack.',true,'','Wondrous Item','Very Rare','Eberron · Rising from the Last War');
      make('Helm of Awareness','Roll Initiative with Advantage. You are alert to surprise while conscious.',true);
      make('Homunculus Servant','Use a gem or crystal worth 100 GP as a heart. Issue a bonus-action command on your turn. Its HP and Force Strike use the Artificer’s level, Intelligence and proficiency.');
      for(const value of [1,2])make('Enhanced Arcane Focus (+'+value+')','Add +'+value+' to spell attacks while holding this focus. Spell attacks ignore half cover.',true);
      for(const g of armors){
        make('Armor of Magical Strength ('+g.name+')','The armor has 6 charges. Spend one to add Intelligence to a Strength check or save, or react to avoid falling Prone. It regains 1d6 charges at dawn.',true,g.name,'Armor');
        make('Arcane Propulsion Armor ('+g.name+')','Gain 5 ft. of speed and replacement limbs. Each gauntlet serves as a thrown 20/60 ft. weapon that returns on impact and deals 1d8 Force.',true,g.name,'Armor','Rare');
        make('Mind Sharpener ('+g.name+')','The armor has 4 charges. React to a failed concentration save to succeed instead. It regains 1d4 charges at dawn.',false,g.name,'Armor');
      }
      make('Mind Sharpener (Robes)','This item has 4 charges. Use a reaction when you fail a concentration save to turn it into a success. It regains 1d4 charges at dawn.');
    }else{
      make('Manifold Tool','As a Magic action, change this implement into a set of artisan’s tools. You are proficient with its chosen form while holding it.',true,'','Wondrous Item','Common');
      make('Mind Sharpener','This ring has 4 charges. When you fail a concentration save, spend a charge and your reaction to succeed. It regains 1d4 charges at dawn.',true,'','Ring');
      make('Helm of Awareness','Wear the helm to roll Initiative with Advantage.',true);
      for(const value of [1,2,3])make('Wraps of Unarmed Power (+'+value+')','Add +'+value+' to unarmed attack rolls and damage. You can use Force for the strike’s damage.',false,'','Wondrous Item',['','Uncommon','Rare','Very Rare'][value],manual);
    }
    make('Boots of the Winding Path','Use a bonus action to teleport to a visible, unoccupied space within 15 feet that you occupied earlier this turn.',true);
    make('Spell-Refueling Ring','Use an action while wearing the ring to regain one spent slot of level 1, 2 or 3. Recharge at dawn.',true,'','Ring');
    make('Repulsion Shield','Gain a +1 bonus to Armor Class in addition to the shield. The shield has 4 charges. Use a reaction after a nearby melee hit to push the attacker up to 15 ft. away.'+
      (older?'':' Affects Large or smaller attackers.')+' It regains 1d4 charges at dawn.',older,'Shield','Shield');
    for(const g of weapons){
      const suffix=' ('+g.name+')',bonus='This weapon grants a +1 bonus to attack and damage rolls. ';
      if(g.traits.includes('Ammunition'))make('Repeating Shot'+suffix,bonus+'Ignore Loading. If fired empty, the weapon supplies its own temporary ammunition.',true,g.name,'Weapon');
      if(g.traits.includes('Thrown'))make('Returning Weapon'+suffix,bonus+'The weapon returns to your hand after a thrown attack.',false,g.name,'Weapon');
      make((older?'Radiant Weapon':'Dazzling Weapon')+suffix,bonus+'Switch the light on or off as a bonus action. It has 4 charges. After an attack hits you, use your reaction and one charge to try to blind the attacker until the end of its next turn. Constitution save against '+
        (older?'your spell DC.':'DC 15.')+' It regains 1d4 charges at dawn.',true,g.name,'Weapon','Rare');
    }
  }
}
