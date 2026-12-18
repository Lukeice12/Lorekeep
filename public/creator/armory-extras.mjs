// Optional equipment and concrete variants of open-rule families. A stable
// key per edition means an existing campaign never depends on display order.
// Adventure entries are table-facing mechanical notes, with their own sources.
import {addArtisanGear} from './artisan-gear.mjs';
import {stock as open,ruleText as openText} from './armory-data.mjs';
import {gearIndex} from './gear.mjs';
import {ranged,exandria,optionalGear} from './extra-gear.mjs';

export const stock=open.slice(),ruleText=openText.slice();
const slug=s=>s.normalize('NFKD').toLowerCase().replace(/\+/g,'plus-').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
const index=new Map(stock.map(row=>[row[0],row]));
const get=(year,name)=>index.get(year+'-'+slug(name));
function revise(year,name,change){
  const original=get(year,name),row=original.slice();
  change(row);
  stock[stock.indexOf(original)]=row;
  index.set(row[0],row);
}
const adapt='Table reference';
function add(year,name,{category='Gear',base='',weight,price=null,size=1,rarity='',need='',text,source=adapt}){
  const key=year+'-'+slug(name);
  if(index.has(key))throw Error('Duplicate equipment '+key);
  const row=[key,name,category,year,base,weight??gearIndex.get(base)?.weight??0,price,size,rarity,need,ruleText.push(text)-1,source];
  index.set(key,row);
  stock.push(row);
}
function variant(year,name,family,{from=year,heading='',source,base,weight,...changes}={}){
  const old=get(from,family);
  if(!old)throw Error('Missing equipment family '+family+' '+from);
  const text=ruleText[old[10]];
  add(year,name,{category:old[2],base:base??old[4],weight:weight??(base?gearIndex.get(base)?.weight:old[5]),
    price:old[6],size:old[7],rarity:old[8],need:old[9],text:heading?heading+'\n\n'+text:text,
    source:source??(from===year?(old[11]||''):'Table adaptation · SRD '+(from===14?'5.1':'5.2.1')),...changes});
}
const arcanist='Requires Attunement by a Spellcaster',attune='Requires Attunement';
const mine='Lost Mine of Phandelver';
for(const [name,base,rarity,category,need,weight,text] of [
  ['Hew','Battleaxe','Uncommon','Weapon','',4,
    '+1 bonus to attack and damage rolls. On a hit against a plant or an object made of wood, use the maximum result for the weapon’s damage dice.'],
  ['Lightbringer','Mace','Uncommon','Weapon','',4,
    '+1 bonus to attack and damage rolls. Speak the command to light the head like a torch. While lit, a hit on an Undead deals 1d6 extra Radiant damage.'],
  ['Dragonguard','Breastplate','Rare','Armor','',20,
    '+1 bonus to Armor Class. Roll saving throws against a dragon’s breath weapon with Advantage.'],
  ['Spider Staff','Quarterstaff','Rare','Staff',attune,6,
    'A hit with this quarterstaff deals an extra 1d6 Poison damage. It has 10 charges and recovers 1d6 + 4 at dusk. As an action, cast Spider Climb (1) or Web (2, DC 15) if the spell is on your class list. When you use its last charge, roll a d20. A 1 destroys the staff.'],
  ['Staff of Defense','Quarterstaff','Rare','Staff',attune,3,
    'Holding this quarterstaff adds 1 to AC. It has 10 charges and recovers 1d6 + 4 at dawn. As an action, cast Mage Armor (1) or Shield (2) if the spell is on your class list. Roll a d20 on spending the last charge. A 1 destroys the staff.']
])add(14,name,{base,category,rarity,need,weight,text,source:mine});
add(14,'Ersatz Eye',{category:'Wondrous Item',rarity:'Common',source:'Xanathar’s Guide to Everything',
  text:'Fit this prosthesis in an empty eye socket to see through it normally. Only the wearer can remove it.'});
add(24,"Niko's Mace",{base:'Mace',category:'Weapon',rarity:'Very Rare',need:arcanist,source:'Uni and the Hunt for the Lost Horn',
  text:'This mace has 6 charges and recovers 1d6 at dawn. Spend 1 charge to cast Summon Celestial. The summoned creature has +9 to hit.'});
add(24,"Master's Amulet",{category:'Wondrous Item',rarity:'Rare',source:'Basic Rules · Shield Guardian',
  text:'Wear the amulet to command its Shield Guardian. Away from its wearer it has AC 10 and 10 HP, with immunity to Poison and Psychic damage. Destruction incapacitates the guardian until linked to a replacement (one week and 1,000 GP).'});
add(24,'Lolth’s Sting',{category:'Poison',price:20000,source:'Basic Rules',
  text:'Injury poison. A failed DC 13 Constitution save poisons the target for one hour. Failure by at least 5 also renders it unconscious until damaged or roused as an action.'});
add(24,'Efreeti Chain Shirt',{category:'Armor',base:'Chain Shirt',rarity:'Legendary',need:attune,source:'Basic Rules',
  text:'+3 bonus to AC. You understand and speak Primordial, are immune to Fire damage, and can walk on molten rock as if it were solid.'});
variant(24,'Spell Scroll of Fireball','Spell Scroll (Level 3)',{heading:'Fireball · 3rd level · 150 ft. · 20 ft. radius · DC 15 Dexterity · 8d6 Fire damage, half on a success.'});
add(24,"Monster Hunter's Pack",{category:'Equipment Pack',price:3300,weight:49,source:'Curse of Strahd · Character Options',
  text:'Chest with crowbar, hammer, 3 wooden stakes, holy symbol, holy water, manacles, steel mirror, oil, tinderbox and 3 torches.'});

for(const [name,,weight,price,die,type,traits] of optionalGear){
  const ex=exandria.some(r=>r[0]===name);
  const armor=name==='Spiked Armor',source=ex?'Critical Role · Exandria':armor?'Sword Coast Adventurer’s Guide':'Optional weapon profiles';
  const text=armor?'Medium armor. AC 14 + Dexterity modifier (maximum +2). Disadvantage on Stealth.':
    die+' '+type+' damage. '+traits+'.'+(ex?' Track reloads and misfires separately. Use the named ammunition for this weapon.':'');
  for(const year of ex||armor?[24]:[24,14])add(year,name,{category:armor?'Armor':'Weapon',base:name,weight,price,text,source});
}
for(const [name,size,each] of [
  ['Bad News Bullets',5,200],['Blunderbuss Bullets',5,100],['Hand Mortar Ammunition',1,1000],
  ['Musket (Exandria) Bullets',20,25],['Palm Pistol Bullets',20,10],['Pepperbox Bullets',20,20],['Pistol (Exandria) Bullets',20,20]
])add(24,name,{category:'Ammunition',size,price:each*size,source:'Critical Role · Exandria',
  text:'Spend one piece per attack. '+each+' CP each, sold in lots of '+size+'.'});
add(24,'Energy Cell',{category:'Ammunition',weight:0.5,text:'Power supply for a compatible futuristic weapon. A depleted cell requires special equipment to recharge.'});
for(const [name,weight,price] of [['Bullets, Modern',0.1,null],['Bullets, Renaissance',0.2,300]])add(14,name,{
  category:'Ammunition',weight,size:10,price,text:'Ten rounds. Each attack consumes one round.'});
for(const name of ['Musket','Pistol'])variant(14,name,name,{from:24,text:'Ranged martial weapon. Loading, ammunition'+(name==='Musket'?', two-handed':'')+'.'});

// Resolve each option to its own profile. This lets a +2 variant preserve
// range, damage type, weight and mastery when it is equipped or renamed.
const longNames={'Pistol, Automatic':'Semiautomatic Pistol','Rifle, Hunting':'Hunting Rifle','Rifle, Automatic':'Automatic Rifle'};
for(const [base] of [...ranged,['Boomerang'],['Yklwa']]){
  for(const year of [14,24]){
    for(const n of [1,2,3])variant(year,base+' (+'+n+')','Longsword (+'+n+')',{base,source:'Variant · SRD weapon bonus'});
    const name=year===24?longNames[base]||base:base;
    variant(year,'Vicious '+name,year===24?'Vicious Longsword':'Vicious Weapon (Longsword)',{base,source:'Variant · Vicious Weapon'});
    if(year===24)for(const family of ['Dragon Slayer','Giant Slayer','Nine Lives Stealer','Holy Avenger'])
      variant(year,family+' '+name,family+' (Longsword)',{base,source:'Variant · '+family});
  }
}
for(const base of ['Pistol','Musket'])variant(14,'Vicious '+base,'Vicious Weapon (Longsword)',{base});
variant(24,'Vicious Weapon','Vicious Longsword',{base:'',weight:0,heading:'Choose the variant for your base weapon to get its attack and damage on the sheet.'});
for(const family of ['Dragon Slayer','Flame Tongue','Frost Brand','Defender','Holy Avenger','Luck Blade','Sword of Life Stealing','Sword of Wounding']){
  const name=family.startsWith('Sword of')?family.replace('Sword','Scimitar'):family+' Scimitar';
  variant(14,name,family+' (Longsword)',{base:'Scimitar'});
}
for(const [name,base,weight] of [['Arrows','Arrows',0.05],['Blowgun Needles','Needles',0.02],['Crossbow Bolts','Bolts',0.075],
  ['Sling Bullets','Sling bullets',0.075],['Energy Cells','',0.5],['Firearm Bullets','Firearm bullets',0.2]]){
  for(const n of [1,2,3])variant(24,name+' (+'+n+')','Ammunition (+'+n+')',{base,weight});
}
for(const [name,weight] of [['Arrow',0.05],['Bolt',0.075],['Sling Bullet',0.075],['Firearm Bullet',0.2],['Needle',0.02]])
  add(24,name+' of Slaying',{weight,category:'Ammunition',rarity:'Very Rare',source:'SRD 5.2.1 · Ammunition of Slaying',
    text:'Record the chosen creature type in Notes. On a hit against it, the target makes a DC 17 Constitution save, taking an additional 6d10 Force damage or half that on a success. The ammunition then loses its magic.'});
for(const type of ['Bludgeoning','Piercing','Slashing']){
  variant(24,'Armor of Vulnerability ('+type+')','Armor of Vulnerability (Plate Armor) · '+type,{heading:'Plate armor variant. Choose another named base when appropriate.'});
}
for(const year of [14,24]){
  for(const [gem,element] of [['Blue Sapphire','Air'],['Emerald','Water'],['Red Corundum','Fire'],['Yellow Diamond','Earth']]){
    variant(year,'Elemental Gem ('+gem+')','Elemental Gem',{heading:element+' Elemental · '+gem});
    variant(year,year===14?'Ring of '+element+' Elemental Command':'Ring of Elemental Command ('+element+')',
      'Ring of Elemental Command',{heading:'Linked plane · '+element});
  }
  for(const color of ['Gray','Rust','Tan'])variant(year,color+' Bag of Tricks','Bag of Tricks',{heading:'Roll on the '+color+' table.'});
  for(const [a,b,capacity,speed] of [[3,5,200,80],[4,6,400,60],[5,7,600,40],[6,9,800,30]])
    variant(year,'Carpet of Flying ('+a+' ft. x '+b+' ft.)','Carpet of Flying',{heading:'Capacity '+capacity+' lb. · Fly '+speed+' ft.'});
  for(const [material,days,gp] of [['Clay',30,'65,000'],['Flesh',60,'50,000'],['Iron',120,'100,000'],['Stone',90,'80,000']])
    variant(year,'Manual of '+material+' Golems','Manual of Golems',{heading:material+' Golem · '+days+' days · '+gp+' GP'});
}
for(const [metal,n,requirement] of [['Silver',2,'no requirement'],['Brass',3,'all simple weapons'],['Bronze',4,'all medium armor'],['Iron',5,'all martial weapons']])
  variant(24,'Horn of Valhalla ('+metal+')','Horn of Valhalla',{heading:metal+' · '+n+' spirits · '+requirement});
for(const type of ['Frost','Stone'])for(const kind of ['Belt','Potion'])
  variant(24,kind+' of '+type+' Giant Strength',kind+' of Giant Strength (Frost or Stone)');
for(const token of ['Anchor','Bird','Fan','Swan Boat','Tree','Whip'])
  variant(14,'Feather Token ('+token+')','Feather Token',{heading:'Single use · '+token});
add(14,'Ioun Stone (Fortitude)',{category:'Wondrous Item',rarity:'Very Rare',need:attune,
  text:'While this pink rhomboid orbits your head, your Constitution increases by 2, up to 20.'});
// The imported 2014 Absorption entry ends with the Fortitude paragraph.
// Retain the common rules for orbiting stones and correct just this entry.
revise(14,'Ioun Stone (Absorption)',row=>{
  const text=ruleText[row[10]].split('Fortitude (Very Rare).')[0].trim();
  row[10]=ruleText.push(text+'\n\nAbsorption. As a reaction, cancel a spell of level 4 or lower from a visible caster that targets only you. Spend one level of capacity for each spell level canceled. A spell must fit the remaining capacity. After 20 levels the stone loses its magic.')-1;
});
revise(14,'Hammer of Thunderbolts',row=>{
  row[9]='Giant’s Bane and throwing require attunement while wearing a Belt of Giant Strength and Gauntlets of Ogre Power.';
});
for(const year of [14,24])revise(year,'Rod of Lordly Might',row=>{
  row[4]='Mace';
  row[5]=gearIndex.get('Mace').weight;
});
add(14,'Cloak of Invisibility',{category:'Wondrous Item',rarity:'Legendary',need:attune,
  text:'Raise the hood as an action to become invisible along with your gear. Lower it as an action. Track up to two hours of invisibility in one-minute increments. Twelve uninterrupted hours of disuse restore an hour.'});

for(const [price,names] of [
  [10,'Azurite|Banded Agate|Blue quartz|Eye agate|Hematite|Lapis Lazuli|Malachite|Moss agate|Obsidian|Rhodochrosite|Tiger Eye|Turquoise'],
  [50,'Bloodstone|Carnelian|Chalcedony|Chrysoprase|Citrine|Jasper|Moonstone|Onyx|Quartz|Sardonyx|Star Rose Quartz|Zircon'],
  [100,'Amber|Amethyst|Chrysoberyl|Coral|Garnet|Jade|Jet|Pearl|Spinel|Tourmaline'],
  [500,'Alexandrite|Aquamarine|Black Pearl|Blue spinel|Peridot|Topaz'],
  [1000,'Black Opal|Blue Sapphire|Emerald|Fire Opal|Opal|Star Ruby|Star Sapphire|Yellow sapphire'],
  [5000,'Black Sapphire|Diamond|Jacinth|Ruby']
])for(const name of names.split('|'))add(14,name,{category:'Gemstone',price:price*100,source:'Treasure · Gemstones',
  text:'Gemstone with a standard value of '+price.toLocaleString('en-US')+' GP. Record an appraisal or the value of an individual stone in Notes.'});
for(const year of [14,24])for(const [name,text] of [
  ['Arcane Focus','An orb, crystal, rod, wand or staff for arcane spellcasting.'],
  ['Druidic Focus','A sprig, totem, wooden staff or a yew wand for primal spellcasting.'],
  ['Holy Symbol','An amulet, emblem or reliquary for divine spellcasting.']
])add(year,name,{category:'Focus',text:text+' Choose a specific form for a listed price and weight.'});
for(const [name,weight,price,size,text] of [
  ['Alms Box',0,null,1,'A small collection box, often carried with a priest’s supplies.'],
  ['Barding',0,null,1,'Armor for a mount. Choose the armor type. Its price is four times the usual price and its weight is doubled.'],
  ['Bit and Bridle',1,200,1,'Tack used to guide a riding animal.'],
  ['Block of Incense',0,null,1,'Aromatic incense for rituals.'],
  ['Boots',0,null,1,'A pair of plain boots.'],
  ['Censer',0,null,1,'A vessel for incense.'],
  ['Helm',0,null,1,'A nonmagical helmet. This does not grant a separate AC bonus.'],
  ['Little Bag of Sand',0,null,1,'Sand to dry ink in a scholar’s kit.'],
  ['Saddle, Pack',15,500,1,'A frame for cargo on a pack animal.'],
  ['Saddlebags',8,400,1,'A matched pair of bags for a saddle.'],
  ['Small Knife',0,null,1,'A small cutting tool included in a scholar’s pack.'],
  ['Stake (Wooden)',0,null,3,'A set of three plain wooden stakes.'],
  ['Vestments',0,null,1,'Clothing used for religious services.'],
  ['Bomb',1,15000,1,'As an action, choose a point within 60 feet. Each creature within 5 feet makes a DC 12 Dexterity save or takes 3d6 Fire damage.'],
  ['Dynamite (Stick)',1,null,1,'At the chosen point, creatures within 5 feet make a DC 12 Dexterity save, taking 3d6 Bludgeoning damage on a failure or half on a success.'],
  ['Grenade Launcher',7,null,1,'Optional ranged gear. In the encounter, use the grenade’s effect at a point within 120 feet.'],
  ['Grenade, Fragmentation',1,null,1,'Creatures in a 20-foot radius make a DC 15 Dexterity save, taking 5d6 Piercing damage on a failure or half on a success.'],
  ['Grenade, Smoke',2,null,1,'Creates heavy obscurement in a 20-foot radius. Wind shortens the duration.'],
  ['Gunpowder, Keg',20,25000,1,'Hazard. Creatures within 10 feet make a DC 12 Dexterity save against 7d6 Fire damage, half on a success.'],
  ['Gunpowder, Powder Horn',2,3500,1,'Hazard. Creatures within 10 feet make a DC 12 Dexterity save against 3d6 Fire damage, half on a success.']
])add(14,name,{weight,price,size,text});
for(const [name,price,weight,text] of [
  ['Burglar',1600,47.5,'Backpack, 1,000 ball bearings, string, bell, 5 candles, crowbar, hammer, 10 pitons, hooded lantern, 2 oil flasks, 5 rations, tinderbox, waterskin and 50 feet of hempen rope.'],
  ['Diplomat',3900,36,'Chest, 2 map cases, fine clothes, ink and pen, lamp, 2 oil flasks, 5 sheets of paper, perfume, sealing wax and soap.'],
  ['Dungeoneer',1200,61.5,'Backpack, crowbar, hammer, 10 pitons, 10 torches, tinderbox, 10 rations, waterskin and 50 feet of hempen rope.'],
  ['Entertainer',4000,38,'Backpack, bedroll, 2 costumes, 5 candles, 5 rations, waterskin and disguise kit.'],
  ['Explorer',1000,59,'Backpack, bedroll, mess kit, tinderbox, 10 torches, 10 rations, waterskin and 50 feet of hempen rope.'],
  ['Priest',1900,24,'Backpack, blanket, 10 candles, tinderbox, alms box, 2 blocks of incense, censer, vestments, 2 rations and waterskin.'],
  ['Scholar',4000,10,'Backpack, book of lore, ink and pen, 10 sheets of parchment, small bag of sand and a small knife.']
])add(14,name+'’s Pack',{category:'Equipment Pack',price,weight,text,source:'Basic Rules · 2014'});
for(const [name,match=name] of [['Camel'],['Mastiff'],['Pony'],['Warhorse'],['Draft Horse','Horse (Draft)'],['Riding Horse','Horse (Riding)'],['Donkey (or Mule)','Mule'],['Elephant'],
  ['Feed (per day)'],['Saddle, Exotic','Saddle (Exotic)'],['Saddle, Military','Saddle (Military)'],['Saddle, Riding','Saddle (Riding)']])
  variant(14,name,match,{from:24});
add(14,'Dragonchess Set',{category:'Gaming',price:100,weight:0.5,text:'Board and pieces for a game of strategy. Use the character’s gaming set proficiency.'});
add(14,'Three-Dragon Ante Set',{category:'Gaming',price:100,text:'Cards to play Three-Dragon Ante. Use the character’s gaming set proficiency.'});
add(14,'String',{price:null,text:'Ten feet of string. Common equipment in a burglar’s pack.'});
add(14,'Crossbow Bolts',{category:'Ammunition',weight:0.075,price:100,size:20,base:'Bolts',text:'Twenty bolts for crossbow attacks.'});
for(const [name,match=name] of [["Assassin’s Blood","Assassin's Blood"],['Burnt Othur Fumes'],['Carrion Crawler Mucus','Crawler Mucus'],['Essence of Ether'],
  ['Malice'],['Midnight Tears'],['Oil of Taggit'],['Pale Tincture'],['Purple Worm Poison'],['Serpent Venom'],['Torpor'],['Truth Serum'],['Wyvern Poison']])
  variant(24,name,match,{from:14,...({
    'Purple Worm Poison':{text:'Injury · DC 21 Constitution · 10d6 Poison damage, half on a success.'},
    'Torpor':{text:'Ingested · DC 15 Constitution · On failure, become Poisoned for 4d6 hours with Speed halved.'},
    'Wyvern Poison':{text:'Injury · DC 14 Constitution · 7d6 Poison damage, half on a success.'},
    'Truth Serum':{text:'Ingested · DC 11 Constitution · On failure, become Poisoned for an hour. You cannot deliberately communicate a lie during this time.'},
    'Midnight Tears':{text:'Ingested · At midnight, if still affected, make a DC 17 Constitution save against 9d6 Poison damage, half on a success. Ending the Poisoned condition neutralizes this poison.'}
  }[name]||{}),source:'Basic Rules · 2024'});
// The legacy export quotes arrows, needles and spikes per piece. The picker
// grants the packet. Match the cost, weight and count of the actual packet.
for(const [name,size,price] of [['Sling Bullets',20,4],['Blowgun Needles',50,100],['Potion of Healing',1,5000]])revise(14,name,row=>{
  row[6]=price;row[7]=size;
});
variant(14,'Arrows','Arrow (bow)',{size:20,price:100,base:'Arrows',text:'Twenty arrows for a shortbow or longbow.'});
variant(14,'Spikes, Iron (10)','Spike, Iron',{size:10,price:100,text:'Ten iron spikes. Each one weighs half a pound.'});
// Variant headings from the 5.1 reference which the upstream data only
// enumerates for the revised edition. Keep the 2014 effects and rarities.
const legacyBook='SRD 5.1 · 2014';
for(const bonus of [1,2,3]){
  const label=' (+'+bonus+')',rarity=['','Uncommon','Rare','Very Rare'][bonus];
  for(const g of gearIndex.values()){
    if(!g.ac||g.name==='Spiked Armor')continue;
    const shield=g.name==='Shield';
    const name=g.name+label;
    if(!get(14,name))add(14,name,{category:'Armor',base:g.name,rarity:shield?rarity:['','Rare','Very Rare','Legendary'][bonus],
      text:'Gain a +'+bonus+' bonus to Armor Class in addition to the '+(shield?'shield’s usual +2.':'base armor.'),source:legacyBook});
  }
  add(14,'Ammunition'+label,{category:'Ammunition',rarity,source:legacyBook,
    text:'Apply +'+bonus+' to both the attack and damage rolls made with this piece of ammunition. On a hit it becomes ordinary ammunition.'});
}
for(const base of ['Battleaxe','Greataxe','Handaxe'])add(14,'Berserker Axe ('+base+')',{
  category:'Weapon',base,rarity:'Rare',need:attune,source:legacyBook,
  text:'A +1 magic weapon. While attuned, increase maximum HP by your level. The curse makes other weapons harder to use. When a hostile creature hurts you while the axe is with you, make a DC 15 Wisdom save or go berserk and attack the nearest creature on your turns. The frenzy ends when no creature within 60 feet is visible or audible.'});
addArtisanGear(add,get);
stock.sort((a,b)=>b[3]-a[3]||a[1].localeCompare(b[1],'en',{sensitivity:'base'}));
