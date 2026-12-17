// Original house profiles. Keep the same editable fields as the SRD catalogue.
const hitDie = { Tiny: 4, Small: 6, Medium: 8, Large: 10 };
const experience = { 0: 10, 0.125: 25, 0.25: 50, 0.5: 100, 1: 200 };
const ability = { Athletics: 0, Acrobatics: 1, Stealth: 1, Investigation: 3, Perception: 4, Survival: 4, Performance: 5 };
const modifier = (score) => Math.floor((score - 10) / 2);
const signed = (n) => (n >= 0 ? '+' : '') + n;

function animal({
  name, face, summary, size = 'Tiny', cr = 0, ac, dice = 1, speeds, scores,
  trained = [], senses, traits, actions,
}) {
  const die = hitDie[size];
  const bonus = dice * modifier(scores[2]);
  // Every profile here is CR 1 or lower, with a proficiency bonus of 2.
  const skills = trained.map((skill) => skill + ' ' + signed(modifier(scores[ability[skill]]) + 2));
  return {
    key: name.toLowerCase().replaceAll(' ', '-'),
    name,
    group: 'Animals',
    family: 'Beast',
    size,
    alignment: 'unaligned',
    cr,
    xp: experience[cr],
    ac,
    maxHp: Math.max(1, Math.floor(dice * (die + 1) / 2) + bonus),
    hpRoll: dice + 'd' + die + (bonus ? signed(bonus) : ''),
    speed: Object.entries(speeds).map(([mode, feet]) => (mode === 'walk' ? '' : mode + ' ') + feet + ' ft.').join(', '),
    movement: Object.keys(speeds),
    scores,
    passive: 10 + modifier(scores[4]) + (trained.includes('Perception') ? 2 : 0),
    skills: skills.join(' · '),
    info: senses ? [['Senses', senses]] : [],
    features: [['Traits', traits], ['Actions', actions]],
    face,
    summary,
    homebrew: true,
  };
}

export const domestic = [
  animal({
    name: 'Cow', face: 160, size: 'Large', cr: 0.25, ac: 10, dice: 2,
    summary: 'A brass bell sounds softly as this placid grazer nudges open a pasture gate.',
    speeds: { walk: 30 }, scores: [16, 10, 14, 2, 11, 6], trained: ['Athletics'],
    traits: [['Hold the Line', 'The cow has advantage on checks and saves against being moved while another cow or calf is within 5 feet.']],
    actions: [['Shoulder Check', 'The cow makes a melee attack against a creature within 5 feet (+5 to hit). A hit deals 6 (1d6 + 3) bludgeoning damage and pushes a Medium or smaller target 5 feet.']],
  }),
  animal({
    name: 'Sheep', face: 161, size: 'Medium', ac: 10,
    summary: 'Burrs and scraps of coloured wool tell the story of a journey through the hedges.',
    speeds: { walk: 30 }, scores: [10, 10, 12, 2, 11, 5], trained: ['Perception'],
    traits: [['Flock Instinct', 'The sheep has advantage on saves against fear while it can see at least two other sheep within 30 feet.']],
    actions: [['Follow the Bell', 'The sheep moves up to 20 feet towards a shepherd or flock it can hear, ignoring difficult terrain from grass and brambles.']],
  }),
  animal({
    name: 'Pig', face: 162, size: 'Medium', cr: 0.125, ac: 11, dice: 2,
    summary: 'A muddy snout turns over fistfuls of soil in search of treasure.',
    speeds: { walk: 30 }, scores: [13, 12, 13, 3, 12, 6], trained: ['Perception', 'Survival'],
    traits: [['Truffle Nose', 'The pig can smell buried food through a foot of loose soil and has advantage on checks to locate it.']],
    actions: [
      ['Root Around', 'The pig churns an adjacent 5-foot square of soft ground, uncovering objects buried up to 6 inches deep. The square becomes difficult terrain until levelled.'],
      ['Barge', 'After moving at least 10 feet straight ahead, the pig can make a melee attack against a creature within 5 feet (+3 to hit). A hit deals 3 (1d4 + 1) bludgeoning damage.'],
    ],
  }),
  animal({
    name: 'Chicken', face: 163, ac: 11,
    summary: 'A bright-eyed hen scratches little half-moons into the dust.',
    speeds: { walk: 25, fly: 10 }, scores: [3, 12, 9, 2, 12, 5], trained: ['Perception'],
    traits: [['Flustered Flight', 'The chicken must land at the end of each turn. If it can spread its wings, it ignores the first 20 feet of a fall.']],
    actions: [['Dust Bath', 'On dry, loose ground the chicken raises a cloud that lightly obscures its 5-foot square until the start of its next turn.']],
  }),
  animal({
    name: 'Goose', face: 164, size: 'Small', cr: 0.125, ac: 12, dice: 2,
    summary: 'A long white neck rises above the reeds to inspect the new arrivals.',
    speeds: { walk: 20, fly: 40, swim: 25 }, scores: [8, 14, 12, 2, 13, 7], trained: ['Perception'],
    traits: [['Yard Watch', 'The goose has advantage on Perception checks to notice movement within 30 feet of its nest or a familiar gate.']],
    actions: [
      ['Hissing Rush', 'One creature within 5 feet that can see the goose must pass a DC 10 Wisdom save or back away 5 feet if it can safely do so. Success grants immunity to this display for a day.'],
      ['Pinch', 'The goose makes a melee attack against a creature within 5 feet (+4 to hit). A hit deals 2 piercing damage.'],
    ],
  }),
  animal({
    name: 'Donkey', face: 165, size: 'Medium', cr: 0.125, ac: 11, dice: 2,
    summary: 'With ears tilted forward, this patient pack animal tests each stone before committing its weight.',
    speeds: { walk: 35 }, scores: [14, 12, 13, 3, 13, 6], trained: ['Athletics', 'Perception'],
    traits: [['Mountain Porter', 'The donkey can carry 300 pounds and crosses loose scree at its normal speed.']],
    actions: [
      ['Plant Hooves', 'Until the start of its next turn the donkey has advantage on saves and checks against falling prone or being pulled, and its speed is 0.'],
      ['Kick', 'The donkey makes a melee attack against a creature within 5 feet (+4 to hit). A hit deals 4 (1d4 + 2) bludgeoning damage.'],
    ],
  }),
  animal({
    name: 'Hare', face: 166, ac: 14,
    summary: 'A twitch of the ears is all the warning before a brown streak cuts across the furrows.',
    speeds: { walk: 45 }, scores: [3, 18, 10, 2, 13, 5], trained: ['Perception', 'Stealth'],
    traits: [['Long Bound', 'The hare can clear a 10-foot gap or a 4-foot fence without a running start. Each foot jumped costs a foot of movement.']],
    actions: [['Double Back', 'The hare moves up to 15 feet without provoking opportunity attacks, changing direction at least once along the way.']],
  }),
  animal({
    name: 'Hedgehog', face: 167, ac: 12,
    summary: 'A small pointed nose snuffles through the leaves beneath a coat of russet spines.',
    speeds: { walk: 15 }, scores: [2, 11, 11, 2, 12, 5], trained: ['Stealth'],
    traits: [['Night Forager', 'The hedgehog has advantage on Perception checks to locate insects and other Tiny creatures by sound.']],
    actions: [['Curl Up', 'The hedgehog rolls into a ball. Its AC becomes 16 and its speed becomes 0 until it uncurls as a bonus action.']],
  }),
  animal({
    name: 'Squirrel', face: 168, ac: 14,
    summary: 'A flickering tail traces a path between branches high over the road.',
    speeds: { walk: 30, climb: 35 }, scores: [2, 18, 8, 2, 12, 6], trained: ['Acrobatics', 'Stealth'],
    traits: [['Canopy Path', 'The squirrel can run along narrow branches and taut lines without a balance check unless the surface is slippery.']],
    actions: [['Stash', 'The squirrel hides a nut-sized object in nearby foliage or loose earth. A searching creature must pass a DC 13 Investigation check to find it.']],
  }),
  animal({
    name: 'Raccoon', face: 169, ac: 13, dice: 2,
    summary: 'Two nimble paws test the lid of a basket left beside the campfire.',
    speeds: { walk: 25, climb: 25 }, scores: [5, 16, 11, 4, 12, 7], trained: ['Investigation', 'Stealth'], senses: 'darkvision 30 ft.',
    traits: [['Moonlit Scavenger', 'The raccoon has advantage on Investigation checks to find concealed food in packs, cupboards and bins.']],
    actions: [['Fiddle', 'The raccoon opens an unlocked latch, unhooks a loop or removes a loose stopper within reach. A knot requires a DC 12 Dexterity check.']],
  }),
  animal({
    name: 'Skunk', face: 170, ac: 11, dice: 2,
    summary: 'A striped tail lifts slowly as the little animal stamps its forefeet.',
    speeds: { walk: 25 }, scores: [4, 12, 11, 2, 13, 6], trained: ['Perception'],
    traits: [['Familiar Scent', 'The skunk can follow the trail of a creature marked by its spray for an hour without a check unless water breaks the trail.']],
    actions: [['Sour Spray (1/day)', 'One creature within 10 feet must pass a DC 10 Dexterity save or be marked for an hour. Creatures relying on scent have advantage on checks to detect the marked target.']],
  }),
  animal({
    name: 'Ferret', face: 171, ac: 13,
    summary: 'A narrow face pokes out of a sleeve, whiskers quivering with curiosity.',
    speeds: { walk: 30, climb: 15 }, scores: [3, 16, 10, 3, 12, 6], trained: ['Acrobatics', 'Stealth'],
    traits: [['Tunnel Scout', 'The ferret can squeeze through a gap as narrow as 2 inches at half speed.']],
    actions: [['Retrieve', 'The ferret picks up a loose object weighing up to half a pound and carries it up to 15 feet towards a familiar creature.']],
  }),
  animal({
    name: 'Beaver', face: 172, size: 'Small', cr: 0.125, ac: 11, dice: 2,
    summary: 'Wood chips shine pale against the mud where a new dam crosses the brook.',
    speeds: { walk: 20, swim: 30 }, scores: [12, 12, 14, 2, 12, 5], trained: ['Athletics'],
    traits: [['Lodge Builder', 'The beaver holds its breath for 15 minutes and can drag a floating log weighing up to 200 pounds at its swimming speed.']],
    actions: [
      ['Tail Signal', 'The beaver slaps the water. Other beavers within 120 feet that hear the splash can use their reaction to dive up to 10 feet.'],
      ['Gnaw', 'The beaver makes a melee attack against a creature or object within 5 feet (+3 to hit). A hit deals 3 (1d4 + 1) piercing damage, doubled against ordinary wood.'],
    ],
  }),
  animal({
    name: 'Otter', face: 173, size: 'Small', ac: 13,
    summary: 'A sleek swimmer rolls onto its back with a favourite pebble tucked under one foreleg.',
    speeds: { walk: 25, swim: 40 }, scores: [6, 16, 11, 3, 13, 8], trained: ['Acrobatics', 'Perception'],
    traits: [['River Whiskers', 'The otter can hold its breath for 5 minutes and has advantage on checks to feel movement in murky water.']],
    actions: [['Shell Cracker', 'Using a stone, the otter breaks open a nonmagical shell or nut within reach without damaging the contents.']],
  }),
  animal({
    name: 'Seal', face: 174, size: 'Medium', cr: 0.125, ac: 12, dice: 2,
    summary: 'A glossy head bobs among the breakers, watching the fishing boats come home.',
    speeds: { walk: 10, swim: 40 }, scores: [12, 14, 14, 3, 12, 7], trained: ['Perception'],
    traits: [['Cold Diver', 'The seal holds its breath for 20 minutes and ignores the effects of ordinary cold water.']],
    actions: [
      ['Haul Out', 'The seal moves up to 15 feet from the water onto a bank, low deck or ice floe up to 3 feet above the surface.'],
      ['Snap', 'The seal makes a melee attack against a creature within 5 feet (+3 to hit). A hit deals 3 (1d4 + 1) piercing damage.'],
    ],
  }),
  animal({
    name: 'Dolphin', face: 175, size: 'Medium', cr: 0.25, ac: 13, dice: 3,
    summary: 'A silver flank flashes in the bow wave before a chorus of whistles answers from below.',
    speeds: { swim: 60 }, scores: [14, 16, 13, 5, 14, 9], trained: ['Perception'], senses: 'blindsight 60 ft. underwater',
    traits: [['Echo Map', 'The dolphin holds its breath for 15 minutes. Its blindsight depends on hearing its own clicks and fails in magical silence.']],
    actions: [
      ['Lift to Air', 'The dolphin carries a willing or unconscious creature of Medium size or smaller within 5 feet up to 30 feet towards the surface.'],
      ['Bow Wave', 'After swimming at least 15 feet, the dolphin makes a melee attack against a creature within 5 feet (+4 to hit). A hit deals 6 (1d8 + 2) bludgeoning damage.'],
    ],
  }),
  animal({
    name: 'Leopard', face: 181, size: 'Medium', cr: 1, ac: 14, dice: 5,
    summary: 'A pale tail curls below a sunlit branch, the only hint of the spotted cat above.',
    speeds: { walk: 45, climb: 35 }, scores: [15, 18, 13, 3, 14, 7], trained: ['Perception', 'Stealth'], senses: 'darkvision 60 ft.',
    traits: [['Dappled Cover', 'The leopard can attempt to hide while lightly obscured by leaves or tall grass.']],
    actions: [['Ambush', 'The leopard makes a melee attack against a creature within 5 feet (+6 to hit). A hit deals 8 (1d8 + 4) piercing damage, plus 3 (1d6) if the leopard was hidden from the target.']],
  }),
  animal({
    name: 'Parrot', face: 184, ac: 12,
    summary: 'The green bird on the rigging knows all the verses the captain leaves out.',
    speeds: { walk: 10, climb: 10, fly: 40 }, scores: [3, 14, 9, 4, 12, 9], trained: ['Perception', 'Performance'],
    traits: [['Favourite Phrase', 'The parrot remembers up to three short phrases or sounds after hearing each one repeated for a minute.']],
    actions: [['Borrowed Voice', 'The parrot copies a remembered sound. A listener who passes a DC 11 Insight check recognises the imitation.']],
  }),
  animal({
    name: 'Dove', face: 185, ac: 12,
    summary: 'A soft coo travels down the chimney from a nest under the eaves.',
    speeds: { walk: 10, fly: 50 }, scores: [2, 14, 8, 2, 13, 6], trained: ['Survival'],
    traits: [['Homeward Pull', 'Under open skies the dove always knows the direction of its familiar loft within 20 miles.']],
    actions: [['Carry Word', 'The dove takes a rolled note weighing up to an ounce and flies towards its loft at its flying speed. It keeps returning home until it arrives or is detained.']],
  }),
  animal({
    name: 'Rooster', face: 186, ac: 12, dice: 2,
    summary: 'The lord of the midden surveys a kingdom of straw from the highest fence post.',
    speeds: { walk: 25, fly: 10 }, scores: [5, 14, 10, 2, 14, 8], trained: ['Perception'],
    traits: [['Dawn Clock', 'The rooster wakes at sunrise even underground unless magically asleep. It must land at the end of any turn spent flying.']],
    actions: [['Wake the Yard', 'A ringing crow wakes creatures sleeping naturally within 90 feet that can hear the rooster.']],
  }),
  animal({
    name: 'Peacock', face: 187, size: 'Small', ac: 12,
    summary: 'A jewelled fan rattles in the garden path, daring anyone to walk past.',
    speeds: { walk: 25, fly: 25 }, scores: [5, 14, 10, 2, 11, 12], trained: ['Performance'],
    traits: [['Watchful Plumage', 'The peacock has advantage on Performance checks in bright light and disadvantage on Stealth checks while its tail is spread.']],
    actions: [['Fan Dance', 'One creature within 15 feet that sees the display must pass a DC 11 Wisdom save or have disadvantage on its next sight-based Perception check before the end of its next turn.']],
  }),
  animal({
    name: 'Swan', face: 188, size: 'Small', cr: 0.125, ac: 12, dice: 2,
    summary: 'A white shape glides between the lilies with a line of grey cygnets in tow.',
    speeds: { walk: 15, fly: 50, swim: 30 }, scores: [10, 14, 12, 2, 13, 9], trained: ['Perception'],
    traits: [['Safe Passage', 'Up to three willing Tiny creatures can ride on the swimming swan’s back without slowing it.']],
    actions: [['Wing Buffet', 'The swan makes a melee attack against a creature within 5 feet (+2 to hit). A hit deals 2 (1d4) bludgeoning damage and pushes a Small or smaller target 5 feet away.']],
  }),
  animal({
    name: 'Penguin', face: 189, size: 'Small', ac: 12,
    summary: 'A solemn figure at the ice edge suddenly tips forward and vanishes into the blue.',
    speeds: { walk: 15, swim: 40 }, scores: [6, 14, 12, 2, 12, 7], trained: ['Acrobatics'],
    traits: [['Ice Colony', 'The penguin holds its breath for 10 minutes and has advantage on saves to avoid slipping on ice.']],
    actions: [['Belly Slide', 'The penguin slides up to 30 feet in a straight line across smooth ice or snow, stopping at the first obstacle.']],
  }),
  animal({
    name: 'Honey Bee', face: 190, ac: 13,
    summary: 'Golden dust clings to the legs of a worker weaving from blossom to blossom.',
    speeds: { walk: 5, fly: 30 }, scores: [1, 16, 8, 1, 11, 2], trained: ['Survival'],
    traits: [['Flower Trail', 'The bee has advantage on Survival checks to locate flowering plants within a mile of its hive.']],
    actions: [['Waggle Dance', 'The bee shows nearby hive mates the direction and approximate distance to one flower patch or water source it visited today.']],
  }),
  animal({
    name: 'Ladybug', face: 191, ac: 12,
    summary: 'A speck of scarlet works its way along the underside of a curling leaf.',
    speeds: { walk: 5, climb: 5, fly: 20 }, scores: [1, 14, 8, 1, 10, 3], trained: ['Stealth'],
    traits: [['Leaf Walker', 'The ladybug can cling upside down to plants and move across them without a check, even in a strong breeze.']],
    actions: [['Tuck and Drop', 'The ladybug releases its grip and drops up to 20 feet without taking damage or provoking opportunity attacks.']],
  }),
  animal({
    name: 'Gecko', face: 192, ac: 13,
    summary: 'A translucent little lizard chases moths across the ceiling above a lamp.',
    speeds: { walk: 20, climb: 25 }, scores: [2, 16, 8, 1, 12, 3], trained: ['Stealth'], senses: 'darkvision 30 ft.',
    traits: [['Sticky Toes', 'The gecko can climb dry glass and cross smooth ceilings at its climbing speed without making a check.']],
    actions: [['Shed Tail (1/day)', 'The gecko escapes one grapple and leaves a twitching tail behind. It can immediately move up to 10 feet without provoking opportunity attacks.']],
  }),
  animal({
    name: 'Tortoise', face: 193, size: 'Small', ac: 15, dice: 2,
    summary: 'Grass seeds sprout from a patch of earth lodged in this old traveller’s shell.',
    speeds: { walk: 10 }, scores: [8, 6, 14, 2, 11, 5], trained: ['Survival'],
    traits: [['Patient Trek', 'The tortoise can go a week without food and has advantage on saves against exhaustion from heat.']],
    actions: [['Shelter in Place', 'The tortoise withdraws until its next turn. It cannot move and takes 2 less damage from each hit, to a minimum of 0.']],
  }),
  animal({
    name: 'Chameleon', face: 194, ac: 12,
    summary: 'One eye watches the path while the other follows a fly around a twig.',
    speeds: { walk: 10, climb: 15 }, scores: [2, 14, 9, 1, 14, 4], trained: ['Perception', 'Stealth'],
    traits: [['Shifting Colours', 'After a turn spent motionless among leaves, the chameleon has advantage on Stealth checks until it moves.']],
    actions: [['Tongue Flick', 'The chameleon draws a loose object weighing up to an ounce within 5 feet into its mouth. It can release the object freely.']],
  }),
  animal({
    name: 'Panda', face: 195, size: 'Medium', cr: 0.5, ac: 12, dice: 4,
    summary: 'A round black ear pokes above a swaying curtain of bamboo.',
    speeds: { walk: 25, climb: 20 }, scores: [15, 10, 15, 2, 12, 7], trained: ['Athletics', 'Perception'],
    traits: [['Bamboo Paths', 'The panda can move through dense stalks at full speed and has advantage on checks to climb flexible trunks.']],
    actions: [['Heavy Paw', 'The panda makes a melee attack against a creature within 5 feet (+4 to hit). A hit deals 7 (2d4 + 2) bludgeoning damage. The panda can knock the target prone instead of dealing damage if it is Medium or smaller.']],
  }),
  animal({
    name: 'Red Fox', face: 54, size: 'Small', ac: 13, dice: 2,
    summary: 'A white-tipped brush slips through a gap beneath the orchard fence.',
    speeds: { walk: 40 }, scores: [6, 16, 10, 3, 14, 7], trained: ['Perception', 'Stealth', 'Survival'], senses: 'darkvision 30 ft.',
    traits: [['Under the Snow', 'The fox can pinpoint a moving creature beneath up to a foot of snow or fallen leaves within 10 feet if it can hear.']],
    actions: [['False Trail', 'The fox doubles back along its own tracks for up to 20 feet. The next check made to follow those tracks by sight has disadvantage.']],
  }),
  animal({
    name: 'Duck', face: 63, ac: 12,
    summary: 'A green head dips below the pond, leaving a ridiculous little tail in the air.',
    speeds: { walk: 15, fly: 45, swim: 25 }, scores: [3, 14, 10, 2, 12, 5], trained: ['Perception'],
    traits: [['Waterproof Down', 'The duck can take flight directly from water and can move through floating plants without slowing down.']],
    actions: [['Dabble', 'The duck searches the bottom of a 5-foot square of water up to 2 feet deep and brings a loose, visible, coin-sized object to the surface.']],
  }),
  animal({
    name: 'Sheepdog', face: 68, size: 'Medium', cr: 0.125, ac: 13, dice: 2,
    summary: 'A low whistle sends this keen-eyed dog racing in a wide arc around the flock.',
    speeds: { walk: 40 }, scores: [11, 16, 12, 4, 14, 8], trained: ['Perception', 'Survival'],
    traits: [['Find the Stray', 'The dog has advantage on Survival checks to track an animal or person it has spent at least a day with.']],
    actions: [
      ['Round Up', 'The dog guides up to three willing beasts within 15 feet. Each can use its reaction to move up to 15 feet towards a spot the dog can see.'],
      ['Heel Nip', 'The dog makes a melee attack against a creature within 5 feet (+5 to hit). A hit deals 2 piercing damage and reduces the target’s walking speed by 5 feet until the start of the dog’s next turn.'],
    ],
  }),
];
