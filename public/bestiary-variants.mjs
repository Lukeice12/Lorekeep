// Original optional profiles. Portraits use the closest existing family art.
// These are separate records so preparing an encounter never edits its base animal.
const bodies = {
 wolf:[52,'Beast','Medium',13,15,12,4,13,7,'40'],
 bear:[53,'Beast','Large',19,11,16,3,13,7,'40,climb 20'],
 elk:[56,'Beast','Large',17,12,13,3,12,7,'50'],
 horse:[57,'Beast','Large',17,14,14,3,12,8,'60'],
 hawk:[58,'Beast','Tiny',5,17,10,3,15,7,'10,fly 60'],
 owl:[59,'Beast','Tiny',4,15,10,4,16,8,'5,fly 50'],
 raven:[60,'Beast','Tiny',4,15,10,6,14,10,'10,fly 50'],
 bat:[61,'Beast','Tiny',3,16,10,3,13,6,'5,fly 40'],
 tiger:[65,'Beast','Large',17,15,14,4,14,8,'40,climb 20'],
 cat:[67,'Beast','Tiny',5,16,10,4,13,9,'40,climb 30'],
 hound:[68,'Beast','Medium',14,14,12,5,14,10,'40'],
 goat:[74,'Beast','Medium',14,15,13,3,12,5,'40,climb 20'],
 snake:[76,'Beast','Small',10,16,11,3,12,5,'30,swim 30'],
 crocodile:[77,'Beast','Large',17,11,15,3,12,5,'25,swim 40'],
 spider:[80,'Beast','Medium',12,16,12,3,12,4,'30,climb 30'],
 crab:[84,'Beast','Small',13,12,15,3,11,5,'20,swim 30'],
 drake:[88,'Dragon','Small',11,16,13,10,13,14,'25,fly 50'],
 wyvern:[89,'Dragon','Large',18,14,16,6,13,9,'25,fly 60'],
 shade:[96,'Undead','Medium',8,17,13,11,14,15,'fly 40'],
 imp:[108,'Fiend','Tiny',7,17,13,13,12,15,'20,fly 40'],
 griffon:[113,'Monstrosity','Large',18,15,16,6,14,9,'30,fly 70'],
 owlbeast:[115,'Monstrosity','Large',20,13,16,5,13,8,'40'],
 mimic:[117,'Monstrosity','Medium',16,13,16,7,13,9,'20,climb 20'],
 earth:[127,'Elemental','Large',20,10,18,6,12,6,'30,burrow 25'],
 tree:[121,'Plant','Huge',22,9,18,12,16,14,'25'],
 flame:[124,'Elemental','Medium',10,17,13,9,12,9,'45'],
 water:[125,'Elemental','Large',18,14,16,7,14,8,'30,swim 60'],
 fey:[26,'Fey','Tiny',4,17,10,14,14,15,'15,fly 40'],
 unicorn:[134,'Celestial','Large',18,16,16,11,17,16,'60'],
 golem:[120,'Construct','Large',20,11,18,5,12,5,'30'],
};
const xp={0:10,.125:25,.25:50,.5:100,1:200,2:450,3:700,4:1100,5:1800,6:2300,7:2900};
const dice={0:1,.125:2,.25:3,.5:4,1:5,2:7,3:9,4:11,5:13,6:15,7:17};
const habitats={
 Regional:[
  ['Glass Dune Fox','wolf',.25,'Dunes','Burrows into warm sand to escape the midday sun.','Sandstep','Ignores difficult terrain caused by loose sand.','Bite','Small'],
  ['Saltmarsh Stalker','crocodile',2,'Tidal flats','A crust of salt hides its outline in the shallows.','Still water','While motionless in salt water, it has advantage on Stealth checks.','Snap'],
  ['Mistwood Elk','elk',1,'Cloud forest','Pale antlers break the fog long before its body appears.','Fog listener','Can locate a moving creature within 20 feet in natural fog.','Gore'],
  ['Slate Ridge Ibex','goat',.5,'Cliffs','Broad hooves cling to the steep slate outside mountain forts.','Scree dancer','Has advantage on checks to stay upright on stone.','Ram'],
  ['Cinderwing Hawk','hawk',.125,'Volcanic slopes','Its ash grey feathers store the warmth of rising air.','Thermal lift','Gains 15 feet of flying speed in rising hot air.','Talons'],
  ['Pearl Reef Crab','crab',.25,'Coral reef','Its shell carries a garden of small stinging corals.','Reef shelter','Gains 2 AC when it retreats between coral outcrops.','Pincer'],
  ['Brineglass Mimic','mimic',3,'Flooded ruins','It resembles a cracked window beneath a sheet of water.','False surface','Appears to be ordinary glass until disturbed.','Adhesive lash'],
  ['Basalt Orchard Keeper','tree',6,'Ash orchards','Roots of black stone stir after a forest fire.','Buried spring','Once per dawn it can extinguish ordinary fire within 20 feet.','Root sweep'],
  ['Lantern Bog Wisp','flame',1,'Marsh','Reed cutters follow the light and lose the path.','Borrowed glow','Can mimic the colour of the nearest light it can see.','Cold spark','Small'],
  ['Aurora Gryphon','griffon',4,'Ice shelf','Green ribbons ripple along the underside of its wings.','Polar sight','Falling snow does not obscure its sight within 60 feet.','Beak'],
  ['Chasm Choir','shade',3,'Underground cities','A chorus of echoes follows the empty stairwells.','Resonance','Can speak through any hollow pillar within 60 feet.','Discordant note'],
  ['Copper Canal Warden','golem',5,'Canal city','Green patina marks the high water line on its legs.','Lock keeper','Can raise or lower the water of one adjoining lock by 5 feet.','Bronze fist'],
 ],
 Age:[
  ['Willow Wolf Pup','wolf',0,'Forest den','It practises its howl whenever the wind changes.','Family scent','Finds its pack by scent from a mile downwind.','Nip','Small'],
  ['Old Grey Packleader','wolf',2,'Pine forest','A weathered survivor keeps watch from the highest rock.','Rallying call','Once per rest a nearby wolf can use its reaction to move half speed.','Bite','Large'],
  ['Honey Bear Cub','bear',.125,'Bramble patches','It turns over logs and follows bees to their hive.','Curious nose','Has advantage when finding hidden food.','Paw','Small'],
  ['Elder Cave Bear','bear',4,'Limestone caves','Mineral stains stripe the fur of this ancient sleeper.','Unyielding','Once per rest it can remain standing when knocked prone.','Claw','Huge'],
  ['Shoreline Hatchling','crocodile',.125,'Estuaries','It floats among the drifting reeds with only its eyes exposed.','Hatchling call','Its distress call carries 300 feet across calm water.','Snap','Small'],
  ['Crowned Marsh Elder','crocodile',5,'Ruined waterways','The tips of its scales resemble submerged battlements.','Patient hunter','After a motionless round it has advantage on its next grapple.','Crushing bite','Huge'],
  ['Cloud Drake Hatchling','drake',.25,'High nests','It sneezes little rings of vapour when excited.','Cloud puff','Once per rest it lightly obscures its square for a round.','Nip','Tiny'],
  ['Elder Cloud Drake','wyvern',6,'Storm peaks','A crown of luminous vapour circles its horns.','Wind shield','Once per round it can impose disadvantage on one ranged attack against it.','Wing buffet','Huge'],
  ['Owlbear Nestling','owlbeast',.5,'Hollow trees','The downy cub follows the first large creature it sees.','Scramble','Can climb 10 feet as a bonus action when frightened.','Peck','Small'],
  ['Silverback Owlbear','owlbeast',5,'Old growth','A mantle of pale feathers marks a lifetime of winters.','Den guardian','Gains 5 temporary HP when a nestling within sight takes damage, once per round.','Rake'],
  ['Sapling Steward','tree',.5,'Sacred grove','A new voice in the grove learns words from birds.','Take root','While rooted it needs no food and has advantage against forced movement.','Twig slap','Small'],
  ['First Grove Patriarch','tree',7,'Primeval forest','An entire clearing grows within the reach of its roots.','Canopy','Allies directly beneath its crown gain half cover.','Bough sweep'],
 ],
 Corrupted:[
  ['Briarbound Wolf','wolf',1,'Thorn scrub','Black thorns grow through its winter coat.','Barbs','A creature grappling it takes 2 piercing damage at the start of its turn.','Bite'],
  ['Hollow Antler Stag','elk',2,'Blighted woods','A chime sounds inside each hollow antler.','Unnatural echo','Other animals within 30 feet cannot gain advantage from hearing.','Antlers'],
  ['Glass-Eyed Tiger','tiger',3,'Abandoned shrines','Splinters of mirror glint beneath its eyelids.','Reflections','Once per rest it vanishes from sight until it moves or attacks.','Claw'],
  ['Coalheart Hound','hound',1,'Burnt villages','A soft red glow marks each breath.','Soot trail','Creatures tracking it across ash have disadvantage.','Ember bite'],
  ['Nightbloom Serpent','snake',.5,'Night gardens','The petals along its spine open only in darkness.','Dream pollen','On a hit the target must pass a DC 11 Constitution save or lose reactions until its next turn.','Fangs'],
  ['Rotweb Spider','spider',1,'Mould caves','Its brittle webs smell of wet cellar wood.','Spores','A destroyed web obscures a 5-foot square for one round.','Bite'],
  ['Ashen Unicorn','unicorn',5,'Desecrated groves','The flowers around its hoofprints crumble to grey dust.','Withering presence','Healing received within 10 feet is reduced by 2, to a minimum of 1.','Horn'],
  ['Drowned Gryphon','griffon',4,'Cliff wrecks','Salt water streams from its wings even in dry air.','Undertow','A hit can pull a swimming target 10 feet closer.','Beak'],
  ['Candlewax Sentinel','golem',3,'Silent chapels','Rows of melted faces cover its shoulders.','Softening','Fire damage reduces its AC by 2 until the end of its next turn.','Wax hammer'],
  ['Starved Hearth Spirit','flame',2,'Cold hearths','It feeds on the final warmth of abandoned homes.','Heat theft','Can extinguish one ordinary flame within 30 feet as a bonus action.','Cinder touch'],
  ['Mirrorblight Sprite','fey',1,'Mirror halls','Its reflection moves an instant before it does.','Borrowed face','Can copy the appearance of a Tiny creature reflected beside it for one minute.','Silver thorn'],
  ['Inkfall Elemental','water',4,'Ruined libraries','Loose script drifts through its inky body.','Lost words','A hit obscures writing carried by the target until washed clean.','Ink surge'],
 ],
 Mount:[
  ['Steppe Courier','horse',.5,'Grasslands','The rider carries dispatches between distant border posts.','Long stride','Can travel one extra hour each day before a forced march.','Hooves'],
  ['Pack Ibex','goat',.5,'Mountain track','Saddle panniers hang low along its flanks.','Pack frame','Counts as one size larger for carrying capacity.','Ram','Large'],
  ['Tideback Crocodile','crocodile',2,'River ferry','A wide harness keeps the rider clear of the water.','Surface rider','Can swim while carrying a willing rider at full speed.','Snap'],
  ['Snowfield Elk','elk',1,'Tundra','Tracks in fresh snow lead back to a winter caravan.','Snow shoes','Does not treat nonmagical snow as difficult terrain.','Gore'],
  ['Longroad Draft Mare','horse',1,'Trade route','A gentle mare pulls loaded carts up steep roads.','Steady pull','Has advantage on checks to keep a wagon under control.','Kick'],
  ['Cliffside Weaver','spider',2,'Canyon walls','A silk cradle keeps its rider secure on vertical walls.','Silk saddle','A strapped-in rider stays seated during ordinary climbs.','Fangs','Large'],
  ['Skybridge Gryphon','griffon',3,'Aerial ports','Its rider guides it using pressure behind the wings.','Bank','Can turn sharply to avoid an obstacle without reducing flying speed.','Talons'],
  ['Pilgrim Stoneback','earth',4,'Mountain temples','Stone steps on its shoulders lead to a travelling shrine.','Living stair','A willing passenger can mount using only 5 feet of movement.','Stomp'],
  ['Tidal Courser','water',3,'Coastal archipelago','A crest of sea foam forms a saddle at low tide.','Air bell','One rider can breathe underwater for ten minutes per rest.','Wave'],
  ['Lantern Wyvern','wyvern',4,'Twilight passes','Night couriers hang paper lanterns beneath its saddle.','Wayfinder','Can retrace its last day of flight through natural fog.','Tail sweep'],
  ['Waystone Guardian','golem',5,'Lost roads','Its back supports a small, balanced wooden howdah.','Level seat','Passengers have advantage on checks against falling from the saddle.','Stone fist'],
  ['Moon Orchard Steed','unicorn',4,'Moonlit orchards','Its silver mane glows at the approach of dawn.','Quiet journey','Suppresses the sound of its hoofbeats when walking.','Horn'],
 ],
 Companion:[
  ['Ledger Raven','raven',0,'Counting houses','It collects scraps of paper and hoards receipts.','Perfect imitation','Can repeat one short phrase heard in the past day.','Peck'],
  ['Bell Tower Owl','owl',0,'Clock towers','The bells never wake it during the day.','Silent wings','Has advantage on Stealth checks in flight.','Talons'],
  ['Apothecary Cat','cat',0,'Herb shops','It patrols the shelves and sniffs at uncorked bottles.','Herbal nose','Can distinguish two familiar herbs by smell.','Scratch'],
  ['Cavern Guide Bat','bat',0,'Mine tunnels','It returns to a familiar whistle.','Echo guide','Can sense solid obstacles within 30 feet while able to hear.','Nip'],
  ['Ferry Hound','hound',.25,'Fishing villages','It waits on the quay with a coil of rope.','Retrieve','Can carry a light line to a swimming friend up to 30 feet away.','Bite'],
  ['Mosaic Crab','crab',.125,'Harbour markets','It sorts pebbles into colourful rows.','Tiny porter','Can lift a key or coin and carry it through narrow cracks.','Pinch','Tiny'],
  ['Bookmark Drake','drake',.25,'Libraries','It sleeps between the covers of oversized books.','Bookmark','Can recall the last page its bonded reader opened.','Nip','Tiny'],
  ['Kettle Imp','imp',.5,'Travelling kitchens','It hides inside an empty kettle while travelling.','Temper water','Can warm a cup of water to a pleasant temperature in one round.','Hot splash'],
  ['Mapcase Mimic','mimic',.5,'Survey camps','It protects its favourite owner’s rolled maps.','Recognise owner','Refuses to open for other creatures unless given a password.','Clasp','Small'],
  ['Needle Sprite','fey',.25,'Weavers’ halls','Its nests are woven from bright scraps of wool.','Mend','Can repair a small tear in ordinary cloth once per hour.','Sting'],
  ['Brook Spirit','water',.5,'Freshwater pools','A playful current follows a chosen traveller.','Fresh water','Once each day it can cleanse a flask of muddy water.','Splash','Small'],
  ['Lantern Coal','flame',.25,'Merchant camps','A glowing coal hops from hearth to hearth.','Gentle light','Sheds dim light in a 10-foot radius at its companion’s request.','Spark','Tiny'],
 ],
};
const mod=n=>Math.floor((n-10)/2);
const sign=n=>n<0?String(n):'+'+n;
export const variants=Object.entries(habitats).flatMap(([variant,rows])=>rows.map(([name,body,cr,region,summary,trait,ability,attack,override])=>{
  const [face,family,base,str,dex,con,int,wis,cha,travel]=bodies[body];
  const size=override||base;
  const shift=['Tiny','Small','Medium','Large','Huge'].indexOf(size)-['Tiny','Small','Medium','Large','Huge'].indexOf(base);
  const scores=[Math.max(3,str+shift*4),dex,Math.max(8,con+shift*2),int,wis,cha];
  const hitDie={Tiny:4,Small:6,Medium:8,Large:10,Huge:12}[size];
  const count=dice[cr],bonus=count*mod(scores[2]),prof=cr>=5?3:2,passive=10+mod(wis)+prof;
  const speeds=travel.split(','),movement=speeds.map(s=>s.includes(' ')?s.split(' ')[0]:'walk');
  const stat=Math.max(mod(scores[0]),mod(dex)),roll=cr===0?0:cr<=.25?1:cr<=1?2:cr<=3?3:4;
  const damage=roll?Math.floor(roll*3.5)+stat:1;
  return {key:name.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-'),name,group:family==='Beast'?'Animals':'Monsters',
    family,face,size,cr,xp:xp[cr],homebrew:true,variant,alignment:'unaligned',scores,summary,
    speed:speeds.map(s=>s+' ft.').join(', '),movement,ac:Math.min(19,11+Math.max(0,mod(dex))+Math.floor(cr/2)),
    maxHp:Math.max(1,Math.floor(count*(hitDie+1)/2)+bonus),hpRoll:count+'d'+hitDie+(bonus?sign(bonus):''),
    passive,skills:'Perception '+sign(passive-10),info:[['Variant',variant],['Habitat',region]],
    features:[['Traits',[[trait,ability]]],['Actions',[[attack,sign(prof+stat)+' to hit, reach 5 ft., one target. Hit for '+damage+
      (roll?' ('+roll+'d6'+sign(stat)+')':'')+' '+(body==='flame'?'fire':body==='shade'?'psychic':/Bite|Fang|Nip|Horn|Peck|Sting|Snap/i.test(attack)?'piercing':'bludgeoning')+' damage.']]]]};
}));
