// Player-facing character ideas. Speeds are walking speeds and traits are optional house rules.
function ancestry(name, family, size, feet, summary, trait) {
  return { name, family, size, speed: `${feet} ft.`, summary, trait };
}

export const ancestries = [
  ancestry(
    'Human', 'Heartlands', 'Medium', 30,
    'At a crossroads inn, a human apprentice might trade a week of washing pots for a single lesson in glassblowing.',
    'After each long rest, choose a tool an ally showed you how to use. You have proficiency with it until your next long rest.',
  ),
  ancestry(
    'Elf', 'Heartlands', 'Medium', 30,
    'Elves keep a second calendar by the flowering of trees they planted as children. A single entry can span a human lifetime.',
    'Once per long rest, study a place for a minute. You can recall it in perfect visual detail until you study another place.',
  ),
  ancestry(
    'Dwarf', 'Heartlands', 'Medium', 25,
    'Dwarven masons leave one stone in every arch rough enough to carry the fingerprints of the whole crew.',
    'Once per short rest, tap a stone surface to learn the direction of the nearest hollow at least 3 feet wide within 15 feet.',
  ),
  ancestry(
    'Halfling', 'Heartlands', 'Small', 25,
    'Halfling travellers sew an extra pocket into each new coat for the first stranger who will need a little help on the road.',
    'Once per long rest, produce a mundane item worth up to 1 gp that fits in your pocket. It has no resale value.',
  ),
  ancestry(
    'Gnome', 'Heartlands', 'Small', 25,
    'Gnome fairs award a blue ribbon for the cleverest invention and a considerably larger one for the funniest failure.',
    'Once per short rest, spend a minute with a broken handheld device. It works for 10 minutes if all its nonmagical parts are present.',
  ),
  ancestry(
    'Half-Elf', 'Heartlands', 'Medium', 30,
    'A half-elf might know three versions of the same family ballad, each with a different villain and an equally convincing tune.',
    'Once per long rest, after listening to a conversation for a minute, understand the spoken language for an hour. You cannot speak it this way.',
  ),
  ancestry(
    'Half-Orc', 'Heartlands', 'Medium', 30,
    'In half-orc river crews, the best seat by the fire goes to the last person to let go of a towrope.',
    'Once per short rest, when an adjacent ally would be pushed or pulled, use your reaction to reduce that movement by up to 10 feet.',
  ),
  ancestry(
    'Orc', 'Heartlands', 'Medium', 30,
    'Orc runners mark each mile of a relay with a handprint in red clay. By dusk the road bears the names of whole families.',
    'Once per short rest, when you Dash, choose an ally within 5 feet. They can use their reaction to move up to 15 feet with you.',
  ),
  ancestry(
    'Goliath', 'Heartlands', 'Medium', 35,
    'Goliath guides shore up mountain paths with stones carried from home, each carved with a traveller’s first name.',
    'Once per short rest, brace yourself as a bonus action. Until your next turn you cannot be knocked prone, and your speed is 0.',
  ),
  ancestry(
    'High Elf', 'Heartlands', 'Medium', 30,
    'High elf libraries lend out tiny constellations of light. Each point marks a passage the last reader wanted to share.',
    'Once per long rest, touch a page to project a readable copy above your hand for an hour. You can show or hide it at will.',
  ),

  ancestry(
    'Goblin', 'Deep roads', 'Small', 30,
    'Goblin night markets open in the passageways between other markets. A chalk arrow at ankle height means fresh bread.',
    'Once per short rest, as a bonus action, move up to 10 feet through occupied spaces without provoking opportunity attacks. End in a free space.',
  ),
  ancestry(
    'Hobgoblin', 'Deep roads', 'Medium', 30,
    'Hobgoblin road crews can shift an entire camp without waking the sleepers. A dozen hand signs cover most of the work.',
    'Once per long rest, after rolling initiative, swap your result with a willing ally you can see before anyone takes a turn.',
  ),
  ancestry(
    'Bugbear', 'Deep roads', 'Medium', 30,
    'Bugbear climbers hang hammocks across the high shafts of old mines, well above the cold air that pools on the floor.',
    'Once per short rest, use your reaction to catch a willing falling creature of your size or smaller within 10 feet if you have a hand free and firm footing.',
  ),
  ancestry(
    'Drow', 'Deep roads', 'Medium', 30,
    'Drow couriers pass news along threads of silver silk. A fingertip on the line can pick out a familiar name miles below the sun.',
    'Once per short rest, touch a taut rope or thread to send a silent message of up to ten words to everyone touching it within 120 feet.',
  ),
  ancestry(
    'Deep Gnome', 'Deep roads', 'Small', 25,
    'Deep gnome surveyors sketch caves in the dark with little beads of wax. Each bead records a different echo.',
    'Once per short rest, click your tongue to learn the shape of the open space within 30 feet, including ledges and pits. Silence blocks the echo.',
  ),
  ancestry(
    'Duergar', 'Deep roads', 'Medium', 25,
    'Duergar foundries set their clocks by the changing weight of the mountain as its great water wheels fill and empty.',
    'Once per long rest, touch an unattended object weighing up to 300 pounds. It weighs a tenth as much for the next minute.',
  ),
  ancestry(
    'Kobold', 'Deep roads', 'Small', 30,
    'Kobold families measure a house by how many ways the youngest child can get out of it.',
    'Once per short rest, spend a minute searching a room to learn which wall, floor or ceiling has the strongest draft and its direction.',
  ),
  ancestry(
    'Flintling', 'Deep roads', 'Small', 25,
    'Flintlings grow a bright ridge of flint along each wrist. Their underground festivals begin with a round of sparkling applause.',
    'Once per short rest, clap as an action to leave a bright spark hanging in the air. It lights a 20-foot radius for 10 minutes, even underwater.',
  ),
  ancestry(
    'Geodekin', 'Deep roads', 'Medium', 25,
    'A geodekin’s stone shell cracks a little wider each year, revealing crystals that ring in sympathy with the rock around them.',
    'Once per long rest, spend a minute holding a natural stone. For an hour you sense its direction while it is within a mile of you.',
  ),

  ancestry(
    'Tabaxi', 'Beastfolk', 'Medium', 30,
    'A tabaxi rooftop courier knows a town by the feel of its roof tiles and the smell of every kitchen vent.',
    'Once per short rest, move up to 15 feet along a vertical surface as part of your movement. You fall if you finish without a handhold or footing.',
  ),
  ancestry(
    'Kenku', 'Beastfolk', 'Medium', 30,
    'Kenku storytellers punctuate their tales with the actual creak of the gallows or the exact chime of a long-lost bell.',
    'Once per short rest, replay up to six seconds of sound you heard in the past day at its original volume. Magical effects do not carry over.',
  ),
  ancestry(
    'Minotaur', 'Beastfolk', 'Medium', 30,
    'Minotaurs carve the turns of a favourite walk into the backs of their horns. Old friends can read the route at a glance.',
    'Once per long rest, name a spot you visited in the past day. For an hour you know how to retrace your steps there, even in darkness.',
  ),
  ancestry(
    'Centaur', 'Beastfolk', 'Medium', 40,
    'Centaur caravans carry news between grassland wells. The youngest foals learn the routes as skipping songs.',
    'Once per short rest, carry a willing Small or Medium ally on your back for 10 minutes without reducing your speed. They need a free hand to hold on.',
  ),
  ancestry(
    'Leonin', 'Beastfolk', 'Medium', 35,
    'Leonin sing in rolling, chest-deep chords. A chorus across the plain helps scattered travellers find each other in tall grass.',
    'Once per long rest, roar as a bonus action. Up to three frightened allies within 30 feet who hear you can immediately repeat a save against that fear.',
  ),
  ancestry(
    'Harengon', 'Beastfolk', 'Small', 30,
    'Harengon orchards rarely have gates. Most visitors need a ladder to get over the low stone walls the owners clear in one hop.',
    'Once per short rest, jump up to 15 feet horizontally or 8 feet vertically as a bonus action from a standing start. This costs no movement.',
  ),
  ancestry(
    'Aarakocra', 'Beastfolk', 'Medium', 30,
    'Aarakocra cliff towns hang their streets on long cables. On still mornings, neighbours take turns fanning a breeze for the laundry.',
    'Once per short rest, spread your wings as a reaction when you fall. Glide up to 30 feet horizontally and ignore the first 60 feet of that fall.',
  ),
  ancestry(
    'Owlin', 'Beastfolk', 'Small', 30,
    'Soft feathers around an owlin’s face funnel the faintest rustle to their ears. They can hear a mouse turn over in its nest.',
    'Once per short rest, listen as an action to pinpoint a sound you can hear within 60 feet, even if its source is invisible or behind a wall.',
  ),
  ancestry(
    'Houndfolk', 'Beastfolk', 'Medium', 30,
    'Houndfolk keep family albums of scented cloth in little stoppered jars. A single scrap can bring a childhood home rushing back.',
    'Once per long rest, smell a creature’s belongings to gain advantage for an hour on Survival checks to follow its scent.',
  ),
  ancestry(
    'Quillback', 'Beastfolk', 'Small', 25,
    'Quillbacks shed a handful of striped spines every spring. A letter written with a friend’s quill is considered especially lucky.',
    'Once per short rest, when a creature grapples you, shed a handful of quills as a reaction to escape that grapple and move 5 feet.',
  ),

  ancestry(
    'Satyr', 'Fey & forest', 'Medium', 35,
    'Satyr dances begin with a single hoof tapping under a table. By the last verse even the crockery keeps time.',
    'Once per short rest, start a dance as a bonus action. A prone ally within 30 feet who can hear you can stand up immediately for free.',
  ),
  ancestry(
    'Firbolg', 'Fey & forest', 'Medium', 30,
    'Firbolgs grow living doorways by training two saplings together. The trees remember every guest who brushes past.',
    'Once per long rest, touch a living tree and learn how many people passed beneath its branches in the past hour.',
  ),
  ancestry(
    'Changeling', 'Fey & forest', 'Medium', 30,
    'Changeling portrait painters ask sitters to bring three favourite faces and the story behind each one.',
    'Once per short rest, spend a minute reshaping your face, hair and voice. The disguise lasts an hour or until you dismiss it. Your clothes stay the same.',
  ),
  ancestry(
    'Fairy', 'Fey & forest', 'Small', 30,
    'Fairy wings pick up the colours of the last flower bed their owner slept in. A long winter leaves them clear as glass.',
    'Once per short rest, fly up to 20 feet as a bonus action. You descend gently to the ground at the end of your turn.',
  ),
  ancestry(
    'Wood Elf', 'Fey & forest', 'Medium', 35,
    'Wood elf guides braid routes into their hair, weaving in a different leaf at each fork in the trail.',
    'Once per long rest, guide up to five companions for an hour. Your group ignores difficult terrain caused by nonmagical undergrowth.',
  ),
  ancestry(
    'Eladrin', 'Fey & forest', 'Medium', 30,
    'An eladrin’s season can turn over the course of a meal. An unexpected letter might bring the first frost to the table.',
    'Once per long rest, as a bonus action, trade places with a willing ally you can see within 20 feet in a swirl of leaves.',
  ),
  ancestry(
    'Dryad', 'Fey & forest', 'Medium', 30,
    'A travelling dryad carries a cutting from home under the ribs. It puts out new leaves whenever familiar voices draw near.',
    'Once per long rest, plant a seed as an action to grow a sturdy vine up to 30 feet long on a nearby surface. It lasts an hour.',
  ),
  ancestry(
    'Mossling', 'Fey & forest', 'Small', 25,
    'Mosslings grow thick green coats that hold the morning dew. Songbirds often follow them through a dry summer.',
    'Once per long rest, spend 10 minutes absorbing dew or mist to produce enough clean drinking water for four people for a day.',
  ),
  ancestry(
    'Myconid', 'Fey & forest', 'Small', 25,
    'Myconid families tend a shared patch of soil where each new mushroom cap bears the patterns of a dozen relatives.',
    'Once per long rest, share spores with up to three willing creatures nearby. For 10 minutes you can exchange thoughts while within 60 feet of one another.',
  ),
  ancestry(
    'Briarheart', 'Fey & forest', 'Medium', 30,
    'Briarhearts grow a tangle of flowering thorns over their chests. Each blossom opens to the sound of a different name.',
    'Once per short rest, use an action to cover a 10-foot square of soil within 30 feet in brambles. It becomes difficult terrain for a minute.',
  ),

  ancestry(
    'Dragonborn', 'Scale & shell', 'Medium', 30,
    'Dragonborn glassworkers breathe slow ribbons of heat into sand, leaving a pattern as distinctive as a signature.',
    'Once per short rest, breathe a bank of steam into a 10-foot cube beside you as an action. It blocks sight until the start of your next turn.',
  ),
  ancestry(
    'Lizardfolk', 'Scale & shell', 'Medium', 30,
    'Lizardfolk sunning stones double as meeting places. The warmest rock is often where neighbours settle a difficult question.',
    'Once per short rest, spend a minute basking in sunlight or beside a fire to gain 1d6 temporary hit points for an hour.',
  ),
  ancestry(
    'Turtlefolk', 'Scale & shell', 'Medium', 25,
    'Turtlefolk trace their journeys in coloured wax along the ridges of their shells. Rain brings out the oldest routes.',
    'Once per short rest, use your reaction to shelter an adjacent ally behind your shell. Add 2 to their AC against one attack before the roll.',
  ),
  ancestry(
    'Yuan-ti', 'Scale & shell', 'Medium', 30,
    'A yuan-ti tea merchant can pick out a single unfamiliar leaf by tasting the steam above a cup.',
    'Once per short rest, taste the air over one meal or drink to learn whether it contains poison and which ingredient carries it.',
  ),
  ancestry(
    'Prismtail', 'Scale & shell', 'Small', 30,
    'Prismtails trade jokes in flashes of coloured scales. A blush can give away the punch line several seconds early.',
    'Once per short rest, match your scales to your surroundings for a minute. You have advantage on Stealth checks while you remain still.',
  ),
  ancestry(
    'Reedrunner', 'Scale & shell', 'Small', 35,
    'Reedrunners race across the surface of floodwater on wide fringed feet, leaving trails like the stitches of a quilt.',
    'Once per short rest, run across water or thin ice for one turn without sinking or breaking through. You need solid footing when you stop.',
  ),
  ancestry(
    'Snailfolk', 'Scale & shell', 'Small', 25,
    'Snailfolk grow spiral shells with a small chamber for keepsakes. A well-travelled elder rattles gently with every step.',
    'Once per long rest, leave a sticky trail up to 30 feet long. For 10 minutes anyone can climb its path up a wall without a check.',
  ),
  ancestry(
    'Moltscale', 'Scale & shell', 'Medium', 30,
    'Moltscales hang their old skins from the rafters as records of past growth. Children draw costumes on them in charcoal.',
    'Once per long rest, shed a translucent double as an action. It holds your pose for a minute and collapses if touched or moved.',
  ),
  ancestry(
    'Dunefin', 'Scale & shell', 'Medium', 30,
    'Dunefins fold their tall back crests flat before a sandstorm. The first crest to rise again points into the new wind.',
    'Once per short rest, burrow up to 15 feet through loose sand or snow as part of your movement. You must surface before your turn ends.',
  ),

  ancestry(
    'Aasimar', 'Planar', 'Medium', 30,
    'Aasimar shadows carry a thin line of dawn at their edges. In a crowded room the glow gathers around those in distress.',
    'Once per long rest, use a bonus action to light the shadow of a creature at 0 hit points within 30 feet. It becomes stable if it is still alive.',
  ),
  ancestry(
    'Tiefling', 'Planar', 'Medium', 30,
    'Tiefling notaries press their warm fingertips into sealing wax. A promise kept leaves the print smelling faintly of cinnamon.',
    'Once per long rest, seal one closed container by touch. For 24 hours, you feel a warm pulse the first time someone opens it, at any distance.',
  ),
  ancestry(
    'Air Genasi', 'Planar', 'Medium', 35,
    'An air genasi carries a small private breeze. It rifles through books, steals hats and falls very still when trouble approaches.',
    'Once per short rest, use an action to clear ordinary smoke, fog and dust from a 15-foot radius around you for a minute.',
  ),
  ancestry(
    'Earth Genasi', 'Planar', 'Medium', 30,
    'A map of fine mineral veins runs beneath an earth genasi’s skin, slowly taking on the colours of the local bedrock.',
    'Once per short rest, put an ear to bare ground as an action. Until your next turn you sense the location of moving creatures on that ground within 30 feet.',
  ),
  ancestry(
    'Fire Genasi', 'Planar', 'Medium', 30,
    'Fire genasi carry embers in the hollows of their palms. A friendly handshake can take the chill out of a whole winter evening.',
    'Once per short rest, touch up to four willing creatures as an action. They ignore the effects of cold weather for 8 hours.',
  ),
  ancestry(
    'Water Genasi', 'Planar', 'Medium', 30,
    'A water genasi’s hair floats as if submerged. When the tide turns, every strand drifts towards the nearest shore.',
    'Once per long rest, as an action, give yourself and one creature you touch the ability to breathe underwater for an hour.',
  ),
  ancestry(
    'Astral Elf', 'Planar', 'Medium', 30,
    'Astral elves embroider the night sky on the insides of their cloaks, adding a new star for each place they call home.',
    'Once per long rest, spend a minute looking at the sky to learn true north, the current time and the direction of a settlement you have visited on this plane.',
  ),
  ancestry(
    'Githyanki', 'Planar', 'Medium', 30,
    'Githyanki deckhands learn to work in drifting shipyards where the nearest floor might be overhead.',
    'Once per short rest, choose a surface underfoot as a bonus action. For one minute it acts as your floor, even if it tilts or turns upside down.',
  ),
  ancestry(
    'Githzerai', 'Planar', 'Medium', 30,
    'A githzerai mason can hold the shape of an entire room in thought, down to the last grain in the mortar.',
    'Once per long rest, use your reaction when you roll a save to maintain concentration. Treat a d20 roll below 10 as a 10.',
  ),
  ancestry(
    'Shadar-kai', 'Planar', 'Medium', 30,
    'Shadar-kai dancers teach their shadows the steps first. In the right light the two can perform a duet.',
    'Once per short rest, use a bonus action to send your shadow to a visible spot within 30 feet. Until your next turn you can see from that spot instead.',
  ),

  ancestry(
    'Triton', 'River & sea', 'Medium', 30,
    'Triton pilots read the temperature of currents with the fins along their jaws. A cold thread of water can lead them home.',
    'Once per short rest, lead up to four swimmers within 15 feet through a natural current. For 10 minutes it cannot carry any of you off course.',
  ),
  ancestry(
    'Merfolk', 'River & sea', 'Medium', 25,
    'On shore a merfolk tail parts into two finned legs. Children practise the change in tide pools before their first trip inland.',
    'Once per short rest, join your fins as a bonus action. For an hour you can breathe underwater and swim 40 feet per turn but cannot walk. End this early at will.',
  ),
  ancestry(
    'Sea Elf', 'River & sea', 'Medium', 30,
    'Sea elves tend gardens of singing coral. A single branch held to the ear carries the sound of the whole reef.',
    'Once per long rest, touch two shells. For an hour, speech into one can be heard from the other while they are within a mile of each other.',
  ),
  ancestry(
    'Selkie', 'River & sea', 'Medium', 30,
    'A selkie’s sealskin cloak remembers the shape of the sea. Even on a dry peg it stirs with the tide.',
    'Once per long rest, wrap yourself in your cloak to become a seal for 10 minutes. Keep your stats, swim at 50 feet per turn and lose the use of your hands and voice.',
  ),
  ancestry(
    'Locathah', 'River & sea', 'Medium', 30,
    'Locathah build floating villages above their spawning grounds. Long curtains of beads let them feel the movement of the water below.',
    'Once per short rest, dip a hand into water to sense the size and direction of the largest moving creature in it within 120 feet for a minute.',
  ),
  ancestry(
    'Grung', 'River & sea', 'Small', 25,
    'Grung string their homes high among the mangroves. Sticky fingertips leave little star-shaped prints on every window.',
    'Once per short rest, climb up to 20 feet across a slick wall or ceiling without a check. You need one free hand and must finish on a ledge or handhold.',
  ),
  ancestry(
    'Pearlkin', 'River & sea', 'Small', 25,
    'Pearlkin grow luminous beads beneath their tongues. A bead given to a friend is a promise to meet again.',
    'Once per long rest, give a willing creature a pearl. They can crush it within 24 hours to show you what they see for six seconds on the same plane.',
  ),
  ancestry(
    'Kelpborn', 'River & sea', 'Medium', 30,
    'Kelpborn weave their long green fronds into elaborate knots on land. In the surf they unfurl like a forest in the wind.',
    'Once per short rest, use an action to stretch a frond up to 20 feet and draw an unattended object weighing up to 10 pounds into your hand.',
  ),
  ancestry(
    'Lanternfin', 'River & sea', 'Small', 25,
    'Lanternfins carry constellations of blue lights down their sides. In the deep, children learn to spell by blinking them in sequence.',
    'Once per short rest, flash your lights as an action. For a minute you can see through murky water up to 60 feet as if it were clear.',
  ),

  ancestry(
    'Warforged', 'Spirit & craft', 'Medium', 30,
    'Warforged often replace a piece of their original casing with something made by a friend. Some wear a whole village’s handiwork.',
    'After each long rest, fit a set of handheld tools into your arm. Until your next long rest you can use them with one hand, even if they normally require two.',
  ),
  ancestry(
    'Reborn', 'Spirit & craft', 'Medium', 30,
    'The reborn wake with a second set of memories. Sometimes the hands remember a trade long before the mind recalls a name.',
    'Once per long rest, add 1d6 to an untrained skill check before learning the outcome. Describe the memory that guides you.',
  ),
  ancestry(
    'Dhampir', 'Spirit & craft', 'Medium', 30,
    'A dhampir hears the rhythm of a crowded room as a hundred overlapping heartbeats. Old friends have familiar melodies.',
    'Once per short rest, listen for a heartbeat as an action. Learn whether a creature within 15 feet is alive and whether it has less than half its hit points.',
  ),
  ancestry(
    'Hexblood', 'Spirit & craft', 'Medium', 30,
    'A hexblood’s crown grows around a childhood bargain. Each twist in the wood marks a clause that has yet to come due.',
    'Once per long rest, spend a minute examining an object you can touch to learn whether it bears a curse, without revealing what the curse does.',
  ),
  ancestry(
    'Bellbound', 'Spirit & craft', 'Medium', 30,
    'A little bronze bell hangs in the hollow chest of each bellbound. Their first breath rings out across the rooftops.',
    'Once per long rest, set a silent alarm before sleeping. For up to 8 hours, the first unfamiliar creature to come within 20 feet wakes you.',
  ),
  ancestry(
    'Kilnkin', 'Spirit & craft', 'Small', 25,
    'Kilnkin mend their porcelain bodies with bright seams of gold. A tiny chip from a first adventure is a point of pride.',
    'Once per long rest, spend 10 minutes filling your cracks with clay. Recover 1d6 hit points and leave a new mark on your skin.',
  ),
  ancestry(
    'Inkling', 'Spirit & craft', 'Small', 25,
    'Inklings step out of unfinished manuscripts with blank spaces where their endings should be. Their freckles move as they read.',
    'Once per short rest, write up to 30 words in invisible ink with your fingertip. For 24 hours the words appear only when someone speaks a password you choose.',
  ),
  ancestry(
    'Waxkin', 'Spirit & craft', 'Small', 25,
    'Waxkin keep a second wick tucked behind one ear. When they dream the little flame casts pictures on the ceiling.',
    'Once per long rest, spend a minute shaping a wax figure of a creature you have seen. For an hour it walks a route of up to 100 feet you trace for it, repeating the path.',
  ),
  ancestry(
    'Threadling', 'Spirit & craft', 'Small', 25,
    'Threadlings are sewn from favourite scraps of cloth. One might have a sail for a back and a wedding dress for a smile.',
    'Once per short rest, draw out up to 50 feet of thread as you move. For an hour you feel a tug whenever a creature crosses the thread.',
  ),
];
