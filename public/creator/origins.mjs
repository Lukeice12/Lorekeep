// Current backgrounds and older backgrounds converted to the 2024 origin
// rules. An older background supplies a freely chosen origin feat and ability
// increases. A legacy species must never add a second set of increases.
import {settingBackgrounds,settingTips} from './setting-backgrounds.mjs';
const modern=(stats,skills,feat,tool,pack,more={})=>({
  stats:[...stats].map(Number),skills:skills.split(','),feat,tool,packs:[pack],...more,
});
const older=(skills,tool,feature,pack,more={})=>({
  stats:[0,1,2,3,4,5],skills:skills?skills.split(','):[],tool,feature,packs:[pack],older:true,...more,
});
export const moreBackgrounds={
  ...settingBackgrounds,
  Faceless:older('deception,intimidation','Disguise Kit','Dual Personalities',[10,'Disguise Kit','Costume','Pouch'],{languages:1,source:'Baldur’s Gate • Descent into Avernus'}),
  Artisan:modern('013','investigation,persuasion','Crafter','Artisan’s Tools',[32,'Background Tool','2 Pouch','Traveler’s Clothes']),
  Charlatan:modern('125','deception,sleight of hand','Skilled','Forgery Kit',[15,'Forgery Kit','Costume','Fine Clothes']),
  Entertainer:modern('015','acrobatics,performance','Musician','Musical Instrument',[11,'Background Tool','2 Costume','Mirror','Perfume','Traveler’s Clothes']),
  Farmer:modern('024','animal handling,nature','Tough','Carpenter’s Tools',[30,'Sickle','Carpenter’s Tools','Healer’s Kit','Pot, Iron','Shovel','Traveler’s Clothes']),
  Guard:modern('034','athletics,perception','Alert','Gaming Set',[12,'Spear','Light Crossbow','20 Bolts','Gaming Set','Lantern, Hooded','Manacles','Quiver','Traveler’s Clothes']),
  Guide:modern('124','stealth,survival','Magic Initiate','Cartographer’s Tools',[3,'Shortbow','20 Arrows','Cartographer’s Tools','Bedroll','Quiver','Tent','Traveler’s Clothes'],{school:'Druid'}),
  Hermit:modern('245','medicine,religion','Healer','Herbalism Kit',[16,'Quarterstaff','Herbalism Kit','Bedroll','Book','Lamp','3 Oil','Traveler’s Clothes']),
  Merchant:modern('235','animal handling,persuasion','Lucky','Navigator’s Tools',[22,'Navigator’s Tools','2 Pouch','Traveler’s Clothes']),
  Noble:modern('035','history,persuasion','Skilled','Gaming Set',[29,'Gaming Set','Fine Clothes','Perfume']),
  Sailor:modern('014','acrobatics,perception','Tavern Brawler','Navigator’s Tools',[20,'Dagger','Navigator’s Tools','Rope','Traveler’s Clothes']),
  Scribe:modern('134','investigation,perception','Skilled','Calligrapher’s Supplies',[23,'Calligrapher’s Supplies','Fine Clothes','Lamp','3 Oil','12 Parchment']),
  Wayfarer:modern('145','insight,stealth','Lucky','Thieves’ Tools',[16,'2 Dagger','Thieves’ Tools','Background Game','Bedroll','2 Pouch','Traveler’s Clothes'],{game:true}),
  'Custom Background':older('','Any tool','',[50],{custom:true}),
  'Dimir Operative':older('deception,stealth','Disguise Kit','False Identity',[0,'Dimir Insignia','3 Small Knife','Common Clothes'],{languages:1,
    spells:['Encode Thoughts','Mage Hand','Disguise Self','Sleep','Detect Thoughts','Pass without Trace','Gaseous Form','Meld into Stone','Nondetection','Arcane Eye','Freedom of Movement','Modify Memory']}),
  'Acolyte (2014)':older('insight,religion','','Shelter of the Faithful',[15,'Amulet','Book','5 Incense','Robe','Common Clothes','Pouch'],{languages:2}),
  'Charlatan (2014)':older('deception,sleight of hand','Disguise Kit','False Identity',[15,'Fine Clothes','Disguise Kit','Tools of the Con','Pouch'],{tools:['Forgery Kit']}),
  'Criminal / Spy':older('deception,stealth','Gaming Set','Criminal Contact',[15,'Crowbar','Dark Common Clothes','Pouch'],{tools:['Thieves’ Tools']}),
  'Entertainer (2014)':older('acrobatics,performance','Musical Instrument','By Popular Demand',[15,'Background Tool','Admirer’s Favor','Costume','Pouch'],{tools:['Disguise Kit']}),
  Gladiator:older('acrobatics,performance','Musical Instrument','By Popular Demand',[15,'Trident','Admirer’s Favor','Costume','Pouch'],{tools:['Disguise Kit']}),
  'Folk Hero':older('animal handling,survival','Artisan’s Tools','Rustic Hospitality',[10,'Background Tool','Shovel','Pot, Iron','Common Clothes','Pouch'],{tools:['Land Vehicles']}),
  'Guild Artisan':older('insight,persuasion','Artisan’s Tools','Guild Membership',[15,'Background Tool','Letter of Introduction','Traveler’s Clothes','Pouch'],{languages:1}),
  'Guild Merchant':older('insight,persuasion','Navigator’s Tools','Guild Membership',[15,'Mule','Cart','Letter of Introduction','Traveler’s Clothes','Pouch'],{languages:1}),
  'Haunted One':older('','','Heart of Darkness',[0,'Monster Hunter’s Pack','Trinket','Common Clothes'],{
    source:'Curse of Strahd · Character Options',silver:1,languages:2,options:['arcana','investigation','religion','survival'],
    requiredLanguages:['Abyssal','Celestial','Deep Speech','Draconic','Infernal','Primordial','Sylvan','Undercommon']}),
  'Hermit (2014)':older('medicine,religion','Herbalism Kit','Discovery',[5,'Case, Map or Scroll','Blanket','Common Clothes','Herbalism Kit'],{languages:1}),
  'Noble (2014)':older('history,persuasion','Gaming Set','Position of Privilege',[25,'Fine Clothes','Signet Ring','Pedigree','Purse'],{languages:1}),
  Knight:older('history,persuasion','Gaming Set','Retainers',[25,'Fine Clothes','Signet Ring','Pedigree','Purse'],{languages:1}),
  Outlander:older('athletics,survival','Musical Instrument','Wanderer',[10,'Staff','Hunting Trap','Hunting Trophy','Traveler’s Clothes','Pouch'],{languages:1}),
  'Sage (2014)':older('arcana,history','','Researcher',[10,'Ink','Ink Pen','Small Knife','Unanswered Letter','Common Clothes','Pouch'],{languages:2}),
  'Sailor (2014)':older('athletics,perception','Navigator’s Tools','Ship’s Passage',[10,'Club','Rope','Lucky Charm','Common Clothes','Pouch'],{tools:['Water Vehicles']}),
  Pirate:older('athletics,perception','Navigator’s Tools','Bad Reputation',[10,'Club','Rope','Lucky Charm','Common Clothes','Pouch'],{tools:['Water Vehicles']}),
  'Soldier (2014)':older('athletics,intimidation','Gaming Set','Military Rank',[10,'Insignia of Rank','Battle Trophy','Gaming Set','Common Clothes','Pouch'],{tools:['Land Vehicles']}),
  Urchin:older('sleight of hand,stealth','Disguise Kit','City Secrets',[10,'Small Knife','Map','Pet Mouse','Keepsake','Common Clothes','Pouch'],{tools:['Thieves’ Tools']}),
};

// The city keeps the usual proficiencies and starting kit. Let the player
// choose the original background feature or its local alternative.
const gateOptions={
  Acolyte:['Religious Community'],Charlatan:['Long-Lost Heir'],Criminal:['Criminal Connections'],
  Entertainer:['Backstage Pass'],'Folk Hero':['Social Vengeance'],'Guild Artisan':['Professional Courtesy'],
  Hermit:['The Real City'],Noble:['Patriar'],Outlander:['Immigrant Experience'],Sage:['Rumor Monger'],
  Sailor:['Smuggler’s Sense'],Soldier:['City Guard','Loyalty Test'],Urchin:['Gateguide Connection'],
};
for (const [name,alternatives] of Object.entries(gateOptions)) {
  const bg=moreBackgrounds[name+' (2014)']||moreBackgrounds[name==='Criminal'?'Criminal / Spy':name];
  moreBackgrounds[name+' - Baldur’s Gate']={...bg,source:'Baldur’s Gate • Descent into Avernus',featureChoices:[...alternatives,bg.feature]};
}
export const backgroundTips={
  'Dual Personalities':'A disguise and distinct mannerisms let you travel as a second person. Track what witnesses know about each identity separately.',
  'Religious Community':'Tap local temple contacts to find shrines, worshipers and religious services in the city.',
  'Long-Lost Heir':'Use your knowledge of noble customs to present yourself as an heir to a forgotten or invented family.',
  'Criminal Connections':'Draw on local criminal contacts for business information, introductions or news of illicit work.',
  'Backstage Pass':'Identify staff entrances and work areas. Use your knowledge of stagecraft to approach a venue behind the scenes.',
  'Social Vengeance':'In a busy Lower or Outer City neighborhood, rally locals to cause lawful trouble for an aristocrat.',
  'Professional Courtesy':'Choose a home district. Ask its crews about their trades, boundaries and rivalries.',
  'The Real City':'Call on your knowledge of how people live outside the city’s famous landmarks and wealthy streets.',
  Patriar:'Your elite family’s standing opens city gates and doors in high society.',
  'Immigrant Experience':'Seek practical help through the communities of people who found a new home in the city.',
  'Rumor Monger':'Combine personal sources with local reporting to investigate a citizen’s secrets.',
  'Smuggler’s Sense':'Read the rhythm of the docks and inspections to recognize good opportunities for a discreet crossing.',
  'City Guard':'Use your current service in the Watch or Flaming Fist to approach colleagues and official posts.',
  'Loyalty Test':'Spot the signs of compromised guards and soldiers. A suspicion still needs evidence.',
  'Gateguide Connection':'Recognize the Gateguides’ torch signals to learn about nearby buildings and routes.',
  ...settingTips,
  'Shelter of the Faithful':'Ask your religious community for modest shelter, support or appropriate rites.',
  'False Identity':'Maintain an alternate identity, its documents and a convincing cover story.',
  'Criminal Contact':'Reach a trusted contact through your network of couriers and intermediaries.',
  'By Popular Demand':'Find venues for your act and earn lodging and meals through performance.',
  'Rustic Hospitality':'Common folk can offer a safe place to rest, recover or hide when it will not endanger them.',
  'Guild Membership':'Keep your dues current to call on guild hospitality and professional connections.',
  'Heart of Darkness':'People who recognize your ordeal may offer help or stand beside you against a frightening threat.',
  Discovery:'Record the insight you uncovered in isolation and agree with your DM how it fits the campaign.',
  'Position of Privilege':'Your status can open doors at court and help you request an audience.',
  Retainers:'Your household includes three loyal noncombatants who help with ordinary duties.',
  Wanderer:'Recall terrain and routes well. When the land supports it, you can forage for a small group.',
  Researcher:'If you lack an answer, you can often identify a person, archive or library to consult.',
  'Ship’s Passage':'Ask a former crew or another friendly vessel for passage in exchange for work on board.',
  'Bad Reputation':'Your reputation can dissuade ordinary onlookers from reporting minor incidents.',
  'Military Rank':'Use your former rank to request reasonable assistance or access from friendly soldiers.',
  'City Secrets':'Guide your party through city shortcuts at twice the normal travel pace outside combat.',
};
