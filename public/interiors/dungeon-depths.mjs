// Coordinates are in grid squares. Keep stone, water and planking in the
// author's drawing order, even where an indoor tile forms part of a cave.
function caveTools(api) {
  const terrain = (piece) => Object.assign(piece, { layer: 'terrain' });
  const cut = (style, ...points) => terrain(api.poly(style, points));
  const run = (style, width, ...points) => terrain(api.trail(style, width, points));
  const deck = (...args) => terrain(api.surface(...args));
  // Successive shelves have their own rock faces. Keep the requested radii
  // as outer bounds so a shore can sit right against the edge of a map.
  const hollow = (style, x, y, rx, ry) => {
    const points = Array.from({ length: 44 }, (_, i) => {
      const a = (i * Math.PI) / 22;
      const r = 0.9 + 0.052 * Math.sin(5 * a + x) + 0.03 * Math.cos(9 * a + y) + 0.018 * Math.sin(15 * a);
      return [x + rx * r * Math.cos(a), y + ry * r * Math.sin(a)];
    });
    return cut(style, ...points);
  };
  const items = (...list) => list.forEach((row) => api.put(...row));
  const group = (asset, ...list) => list.forEach((row) => api.put(asset, ...row));
  const point = (name, note, ...row) => Object.assign(api.put(...row), { name, note });
  const person = (face, name, x, y, role, summary) => api.npc(face, name, x, y, false, role, summary);
  return { ...api, cut, run, deck, hollow, items, group, point, person };
}

// Each passage is authored once, including alternate routes that skip a level.
// The landing stays at the same position in both directions.
function dungeon({ key, name, description, tags, w, h, passages, levels }) {
  return {
    key: 'depths-' + key,
    category: 'Dungeons',
    theme: 'Caverns',
    name,
    description,
    tags: 'cavern cave underground dungeon ' + tags,
    w,
    h,
    floors: levels.length,
    build(api) {
      const tools = caveTools(api);
      for (const [index, [title, note, draw]] of levels.entries()) {
        const floor = api.level(title);
        draw(tools);
        Object.assign(floor.objects[0], { name: title, note });
        for (const [from, to, asset, x, y, angle = 0] of passages) {
          if (index !== from && index !== to) continue;
          const other = index === from ? to : from;
          const landing = api.stair(asset, x, y, angle, other);
          landing.name = (other > index ? 'Down to ' : 'Up to ') + levels[other][0];
        }
      }
    },
  };
}

const ferry = dungeon({
  key: 'brineglass',
  name: 'Brineglass Ferry',
  description: 'Twin quays, a drowned fleet and a living salt reef beneath an underground lake.',
  tags: 'water flooded lake river smuggler boats ferry salt crystal tidal reef passage',
  w: 58,
  h: 40,
  passages: [
    [0, 1, 'stairs', 51, 8, 90],
    [0, 1, 'ladder', 39, 33],
    [1, 2, 'spiral-stairs', 9, 16],
  ],
  levels: [
    [
      'The Ticket Pools',
      'Start on the west quay. A ferry has returned full of passengers who cannot recall their own names. The collector fled east. The high bridge is dry, and the south shoal rises between ferry calls.',
      ({ hollow, run, deck, room, door, items, group, point, person }) => {
        hollow('pebbles', 10, 20, 10, 9);
        run('gravel', 5, [0, 20], [9, 20], [17, 15], [17, 8], [28, 8], [40, 8], [48, 9]);
        run('gravel', 5, [9, 22], [8, 30], [15, 34], [27, 31], [40, 32], [51, 30], [48, 18], [45, 10]);
        hollow('shale', 15, 8, 10, 7);
        hollow('beach', 16, 32, 10, 7);
        hollow('pebbles', 45, 19, 12, 10);
        hollow('shale', 45, 32, 11, 7);
        run('pebbles', 6, [15, 19], [31, 20], [45, 19]);
        run('water', 10, [27, 0], [27, 9], [32, 17], [26, 30], [29, 37], [29, 40]);
        hollow('water', 28, 20, 13, 10);
        hollow('deepwater', 29, 20, 9, 8);
        run('deepwater', 4.5, [27, 0], [27, 9], [32, 17], [26, 30], [29, 37], [29, 40]);
        run('pebbles', 2.8, [20, 32], [24, 31], [28, 32], [31, 31], [35, 32]);
        deck(11, 17.5, 12, 4, 'boardwalk');
        deck(35, 17, 10, 5, 'boardwalk');
        deck(20, 6.6, 15, 2.8, 'boardwalk');
        for (const y of [6.8, 9.2]) group('post', [20.4, y], [24, y], [31, y], [34.6, y]);
        for (const x of [16, 22.5, 35.5, 41]) group('post', [x, 17.7], [x, 21.3]);
        room(42, 3, 13, 10, 'ash');
        door(42, 8, 90, 2.4);
        door(47, 13);
        items(
          ['writing-desk', 45.7, 5.2],
          ['chair', 45.7, 6.7, 180],
          ['lantern', 46.7, 5.2],
          ['bookcase', 53.8, 5, 90],
          ['chest', 53, 11.6],
          ['rug', 47.8, 9.2, 0, 1.15],
          ['cart', 10, 8, -24],
          ['crate', 13, 5.6],
          ['crate', 14.2, 5.6],
          ['luggage', 13.8, 6.8, 12],
          ['bench', 6, 16, -24],
          ['bench', 7, 24, 20],
          ['brazier', 5, 20],
          ['table', 12.2, 15],
          ['stool', 10.1, 15],
          ['lantern', 13.2, 15],
          ['rope', 21, 18.4],
          ['rowboat', 24.5, 19.3, 6, 1.3],
          ['rowboat', 33.6, 20, -8],
          ['barrel', 39, 18.1],
          ['barrel', 40.2, 18.1],
          ['fish-stall', 46, 22.8],
          ['basket', 48.1, 22.6],
          ['bucket', 49.5, 22.6],
          ['reeds', 19.3, 29],
          ['reeds', 32.5, 33.5],
          ['boulder', 24.6, 30.1, 15, 0.75],
          ['campfire', 47.8, 32],
          ['bedroll', 50.2, 32, 20],
          ['bedroll', 46, 34.8, 100],
          ['tent', 43.5, 30],
          ['sack', 42.8, 33.4],
          ['rope', 40.4, 33],
          ['scales', 15, 31.7],
          ['table', 15, 31.7],
          ['tub', 12.5, 33.6],
          ['sack', 17.5, 33],
        );
        group('crystals', [18, 5, 23, 1.7], [20, 6], [12, 29, -23], [14, 35, 10, 1.25], [52, 18, 0, 1.6]);
        group('lantern', [20.4, 6.8], [34.6, 9.2], [35.5, 17.7], [16, 21.3]);
        point(
          'The ticket punch',
          'Every ticket bears a thumbprint in blue salt. Wet one and a name rises briefly in the skin of the water.',
          'book',
          11.8,
          15,
        );
        point(
          'A twice-paid fare',
          'A child’s bag holds two tickets for Evin Moss. The second is stamped RETURN EMPTY and bears the collector’s initials.',
          'luggage',
          15.8,
          8,
          -18,
        );
        point(
          'The collector’s manifest',
          'Under the lamp, the ink points to a spiral stair west of the drowned fleet. It lists twelve fares sold to the reef.',
          'scroll',
          45.1,
          5.2,
        );
        point(
          'Salt sample',
          'These grains dissolve when a ferry calls. A chalk fish on the east bank marks a ladder down behind the tents.',
          'crystals',
          18,
          30.3,
          25,
          1.4,
        );
        person(
          5,
          'Orren Fluke',
          15,
          19.5,
          'Ferry master',
          'Keeps a chipped blue whistle tucked in his beard.',
        );
        person(13, 'Nera Holt', 46, 20, 'Fish seller', 'Knows the rhythm of the shoal by the price of eels.');
      },
    ],
    [
      'The Inverted Fleet',
      'Six boats drift beneath their own reflections. The collector is marooned on the central spit. Walk around the north rim to reach the western spiral or cross the fleet to learn what she sold.',
      ({ hollow, cut, run, deck, group, items, point, person }) => {
        hollow('pebbles', 48, 9, 9, 7);
        run('shale', 5.5, [49, 8], [33, 5], [21, 6], [12, 9], [8, 17], [10, 26], [18, 32]);
        run('gravel', 5, [51, 9], [53, 20], [49, 32], [38, 34], [25, 36], [15, 32]);
        hollow('beach', 10, 16, 8.5, 8);
        hollow('shale', 16, 30, 10, 7);
        hollow('pebbles', 40, 32, 9, 7);
        hollow('water', 30, 20, 22, 16);
        hollow('deepwater', 30, 20, 18.5, 13.5);
        cut(
          'beach',
          [18, 19],
          [22, 17],
          [26, 17.5],
          [28, 13],
          [32, 14],
          [34, 18],
          [40, 21],
          [36, 22],
          [33, 26],
          [26, 25],
          [24, 22],
          [20, 22],
        );
        deck(10, 18.5, 8, 2.8, 'boardwalk');
        deck(43, 19, 10, 3.2, 'boardwalk');
        items(
          ['bridge', 18.3, 20, 0, 1.45],
          ['bridge', 40.5, 20.7, 0, 1.8],
          ['rowboat', 21, 12, 62, 1.2],
          ['rowboat', 25.3, 10.7, 55],
          ['rowboat', 34, 10.7, 19, 1.18],
          ['rowboat', 40, 15, 118],
          ['rowboat', 23.8, 27.1, -70],
          ['post', 25, 19],
          ['rope', 25, 20],
          ['post', 34.7, 21.6],
          ['tent', 30, 18.2, -15],
          ['bucket', 32.7, 21.5],
          ['lantern', 28, 19.8],
          ['crate', 46.1, 8],
          ['crate', 47.2, 8],
          ['barrel', 45.4, 6.7],
          ['rope', 53, 10],
          ['brazier', 51.8, 19],
          ['chest', 43.5, 34],
          ['bedroll', 41.3, 35.5, 80],
          ['drums', 15, 31.5],
          ['campfire', 11.5, 29],
          ['chain', 8, 19],
          ['lantern', 8.2, 13.6],
          ['woodpile', 50.5, 26.5, 80],
        );
        group(
          'crystals',
          [34, 4.6, -23, 1.5],
          [35.6, 5.5],
          [7, 11.6, 0, 1.7],
          [5.4, 14],
          [10, 32, 18, 1.6],
          [47, 31],
        );
        group('boulder', [20, 6], [23, 5, 50, 0.8], [14, 23, 40, 1.2], [48, 15], [25, 35, 20, 1.4]);
        point(
          'The sixth boat',
          'The hull is empty, but twelve figures sit in its reflection. A hand below the water points west whenever someone says “home”.',
          'rowboat',
          36.3,
          27.5,
          -50,
          1.35,
        );
        point(
          'A soaked purse',
          'The collector traded twelve names to buy one back. The purse contains her son’s name in a sealed glass bead.',
          'strongbox',
          29.5,
          22,
        );
        point(
          'Fare board',
          'A message on the back reads “A name given freely can pay for many.” The salt has eaten away the last word of the original price.',
          'scroll',
          46.6,
          8,
        );
        point(
          'The answering stones',
          'Play one beat for each passenger and the reflection of the spiral stair lights up all the way down. The reef will hear the party coming.',
          'crystals',
          16,
          29,
          -20,
          1.6,
        );
        person(
          7,
          'Lessa Moss',
          31,
          21,
          'Fare collector',
          'Pulls the cord of an empty purse through her fingers as she speaks.',
        );
      },
    ],
    [
      'The Salt Lung',
      'The reef exhales a dozen voices. It wants a memory of the surface. It will accept a freely offered name or a story the teller agrees to forget. A stolen pearl releases the names too, but wakes the tide.',
      ({ hollow, run, cut, group, items, point }) => {
        hollow('shale', 10, 16, 8, 10);
        run(
          'pebbles',
          5,
          [10, 16],
          [20, 11],
          [33, 8],
          [47, 8],
          [51, 18],
          [47, 31],
          [33, 34],
          [20, 30],
          [10, 20],
        );
        hollow('beach', 25, 9, 9, 7);
        hollow('pebbles', 46, 13, 10, 11);
        hollow('beach', 41, 31, 11, 8);
        hollow('shale', 20, 29, 12, 9);
        hollow('water', 31, 20, 20, 13);
        hollow('deepwater', 33, 20, 15, 10);
        cut(
          'pebbles',
          [19, 17],
          [24, 18],
          [26, 14],
          [31, 13],
          [36, 16],
          [38, 21],
          [35, 26],
          [28, 25],
          [24, 22],
          [19, 22],
        );
        run('beach', 3.2, [10, 19], [21, 20], [30, 20]);
        run('pebbles', 2.8, [33, 25], [35, 28], [41, 31]);
        run('beach', 2.5, [34, 17], [41, 15], [47, 11]);
        group(
          'crystals',
          [7, 11, 90, 1.7],
          [5.3, 13.2],
          [20, 7, 17, 1.7],
          [23, 5, -23, 2],
          [26, 7, 0, 1.3],
          [48, 7.5, 0, 2],
          [50, 10, 45, 1.4],
          [46, 10],
          [31, 15.7, 20, 1.8],
          [27.4, 16.9, 25, 1.25],
          [26.3, 21.9],
          [30, 23, 10, 1.5],
          [34.5, 21.7, 0, 1.5],
          [43.5, 34, -35, 1.6],
          [22, 33, -16, 1.4],
          [13, 28, 0, 2],
        );
        items(
          ['magic-circle', 30.6, 19.6, 0, 1.38],
          ['boulder', 30.6, 19.6],
          ['boulder', 39, 26, 12, 1.3],
          ['boulder', 19.5, 16],
          ['rubble', 51, 19, 80],
          ['rubble', 42, 8],
          ['nest', 46.2, 32],
          ['nest', 47.2, 30.7, -15],
          ['luggage', 20.7, 29, 12],
          ['rowboat', 17.3, 29.6, -12],
          ['rope', 18.7, 31.8],
          ['lantern', 11, 17],
          ['brazier', 44, 13],
          ['bones', 49, 16],
        );
        point(
          'Pearl of the departing tide',
          'A gift made here returns all twelve names, including the giver’s if they offered it. The reef will speak that name at every low tide.',
          'orb',
          30.6,
          19.6,
          0,
          1.4,
        );
        point(
          'A listening shell',
          'Anything whispered here comes back in the collector’s son’s voice. He wants his mother to come home, even if he has to choose a new name.',
          'crystals',
          26.6,
          8.8,
          28,
          1.8,
        );
        point(
          'Castaway’s journal',
          'The last entry describes the flood. If the pearl is taken, give the party three rounds to reach the western spiral. The north shelf stays dry one round longer.',
          'book',
          20,
          30.3,
          -12,
        );
        point(
          'Glass fry',
          'Tiny transparent fish are hatching in the salt. Guide them to the lake and the reef carries the party back to the quays in one breath.',
          'nest',
          44,
          31,
          12,
          1.25,
        );
      },
    ],
  ],
});

const colliery = dungeon({
  key: 'twelve-chimes',
  name: 'Twelve Chimes Colliery',
  description:
    'Follow the night shift through cart tunnels, a bell foundry and the wheels of a buried clock.',
  tags: 'coal mine mining dwarven forge foundry workshop train carts time mystery rescue bell',
  w: 66,
  h: 44,
  passages: [
    [0, 1, 'stairs', 56, 32, 90],
    [0, 2, 'ladder', 12, 9],
    [1, 2, 'stairs', 8, 29],
    [2, 3, 'spiral-stairs', 52, 9],
    [2, 3, 'ladder', 31, 36, 90],
  ],
  levels: [
    [
      'Last Shift Yard',
      'The day crew is waiting at the west gate. Nobody has come up since the midnight bell rang thirteen times. Fresh cart tracks lead to the southeast steps. The survey shaft in the bunkhouse skips the foundry.',
      ({ deck, hollow, run, room, door, group, items, point, person }) => {
        deck(0, 17.5, 62, 8, 'gravel');
        deck(8, 9, 6, 26, 'gravel');
        deck(10, 31, 46, 5, 'gravel');
        deck(28, 8, 5, 25, 'shale');
        deck(30, 6, 22, 5, 'shale');
        deck(48, 9, 6, 13, 'gravel');
        deck(53, 20, 6, 14, 'gravel');
        hollow('pebbles', 30, 9, 9, 7.5);
        hollow('shale', 56, 33, 9, 9);
        hollow('ashland', 13, 33, 10, 9);
        hollow('gravel', 34, 34, 9, 8);
        run('track', 2.8, [0, 21.5], [56, 21.5], [59, 21.5]);
        run('track', 2.6, [20, 21.5], [30.5, 21.5], [30.5, 33], [39, 33], [55, 33]);
        room(4, 3, 14, 11, 'ash');
        door(11, 14, 0, 2.3);
        room(43, 3, 17, 11, 'oak');
        door(51, 14, 0, 2);
        door(43, 8.5, 90, 2);
        for (const x of [3, 8, 15, 22, 27, 34, 40, 46, 60]) group('post', [x, 18.1], [x, 24.9]);
        for (const x of [5.6, 8, 10.4, 12.8, 15.2]) group('cot', [x, 5.2]);
        group(
          'lantern',
          [8, 18.1],
          [22, 24.9],
          [34, 18.1],
          [46, 24.9],
          [60, 18.1],
          [16.5, 11.6],
          [48.5, 5.5],
        );
        items(
          ['trough', 6.4, 12.6],
          ['woodpile', 16.8, 9, 90],
          ['chest', 6, 8.3],
          ['post', 9.6, 8.4],
          ['long-table', 48, 5.5],
          ['scales', 46.5, 5.5],
          ['high-chair', 48, 7.3, 180],
          ['bookcase', 53, 4],
          ['bookcase', 55.6, 4],
          ['desk', 57.5, 10.5, 90],
          ['chair', 56.1, 10.5, 90],
          ['rug', 53, 9],
          ['brazier', 44.6, 12.2],
          ['cart', 17, 21.5, -90],
          ['cart', 40, 21.5, -90],
          ['cart', 44, 21.5, -90],
          ['barrel', 23, 8],
          ['crate', 24.2, 8.1],
          ['barrel', 24.2, 9.4],
          ['workbench', 29, 5],
          ['grindstone', 32, 5],
          ['bucket', 31, 10.3],
          ['grate', 30, 27],
          ['anvil', 9, 32],
          ['forge', 12, 28.8],
          ['bellows', 13.9, 28.8],
          ['woodpile', 8.3, 36.3],
          ['workbench', 12.7, 37.5],
          ['cart', 23, 33.6, 85],
          ['cask-rack', 34, 38.6],
          ['sack', 36.5, 38.8],
          ['sack', 37.5, 38],
          ['bench', 39.5, 35.6],
          ['rubble', 50.6, 36.3, 20],
          ['boulder', 55, 38.2, 26, 1.5],
          ['rubble', 59, 36.8],
          ['brazier', 53.5, 29.5],
          ['brazier', 58.5, 29.5],
        );
        point(
          'Two clocks on one page',
          'The pay clerk recorded noon and midnight in the same hand, at the same instant. The next line is already dated tomorrow.',
          'book',
          57.5,
          10.5,
          90,
        );
        point(
          'A brass time check',
          'The brass disc is stamped with a rising sun. It gets warmer towards the day wheel, two levels below.',
          'coins',
          48,
          5.5,
        );
        point(
          'Surveyor’s blanket',
          'The miner has stitched a cross section of the shaft into its lining. The ladder ends on the west lip of the clock works.',
          'bedroll',
          15.2,
          11.7,
          90,
        );
        point(
          'The empty coal skip',
          'This cart rolls back a handspan every time a bell sounds below. The thirteenth stroke leaves it pointing towards the east steps.',
          'cart',
          49,
          33,
          90,
        );
        person(
          10,
          'Dalla Firkin',
          13,
          32,
          'Day forewoman',
          'Carries a slate with twelve chalk tally marks and a smudged thirteenth.',
        );
      },
    ],
    [
      'Bellmakers’ Walk',
      'Molten bronze hangs in the air above three casting beds. A bellmaker moves between the drops. She will trade her tuning pattern for proof the day crew is still waiting.',
      ({ deck, hollow, run, cut, items, group, point, person }) => {
        hollow('gravel', 55, 32, 10, 9);
        run('shale', 6, [56, 33], [56, 10], [44, 8], [31, 10], [14, 8], [8, 15], [8, 29]);
        run('gravel', 6, [7, 28], [14, 36], [29, 34], [39, 36], [54, 32]);
        deck(9, 17, 47, 7, 'flagstone');
        hollow('ashland', 13, 15, 11, 12);
        hollow('gravel', 9, 30, 8, 9);
        hollow('clay', 49, 11, 12, 9);
        cut(
          'ashland',
          [24, 5],
          [35, 3],
          [39, 7],
          [37, 15],
          [42, 19],
          [39, 27],
          [42, 38],
          [33, 41],
          [28, 38],
          [26, 28],
          [21, 21],
          [25, 16],
        );
        run('lava', 7.4, [30, 0], [30, 10], [34, 17], [30, 29], [35, 38], [35, 44]);
        run('lava', 3, [31, 22], [28, 24], [24, 24], [20, 28]);
        deck(24, 7, 14, 3.2, 'stone');
        deck(24, 18, 19, 5, 'stone');
        deck(26, 33.1, 15, 3.4, 'stone');
        for (const x of [25, 28, 31, 34, 37, 40]) group('railing', [x, 18.1], [x, 22.9]);
        for (const [x, y] of [
          [43, 9],
          [49, 7.6],
          [54, 12.5],
        ]) {
          deck(x - 2, y - 2, 4, 4, 'brick');
          group('forge', [x, y - 0.6]);
          group('tub', [x, y + 1.1]);
        }
        items(
          ['workbench', 47.8, 14.3],
          ['bellows', 44.8, 14.3],
          ['anvil', 50.6, 14.3],
          ['cask-rack', 14.5, 8],
          ['bucket', 17, 8],
          ['brazier', 8.5, 11],
          ['long-table', 12, 14.5],
          ['bench', 12, 16],
          ['bench', 12, 13],
          ['bread', 10.5, 14.5],
          ['tankard', 13.7, 14.5],
          ['stove', 6.2, 15],
          ['woodpile', 6, 17.3],
          ['cart', 20.5, 20.5, -90],
          ['rubble', 21, 33.5],
          ['chain', 8, 32],
          ['post', 5.4, 28],
          ['post', 10.6, 28],
          ['crate', 12, 33],
          ['crate', 13.2, 33],
          ['barrel', 13, 34.3],
          ['brazier', 25.3, 8.6],
          ['brazier', 36.7, 8.6],
          ['brazier', 28, 35],
          ['brazier', 40, 35],
          ['cart', 47, 20.6, 90],
          ['grate', 56, 22],
          ['grate', 56, 25],
          ['grindstone', 52, 35.6],
          ['workbench', 56, 37],
          ['sack', 58.7, 37],
          ['lantern', 59, 31],
        );
        point(
          'A diagram in chalk',
          'A sun, a moon, then a blank space. The blank is a whole beat of silence. The bellmaker hums the first two notes if asked.',
          'scroll',
          47.8,
          14.3,
        );
        point(
          'Midnight meal',
          'Steam rises in little steps. Cover the cup and a minute passes for its owner. The trick lets one stranded worker speak for a moment.',
          'tankard',
          12,
          14.5,
        );
        point(
          'A singing mould',
          'The eastern mould sings a high note and the western one a low note. Strike the high note first to send a message down the shaft.',
          'anvil',
          39,
          12,
        );
        point(
          'Clockmaker’s crate',
          'A spare moon disc lies under a layer of coal. It fits the night wheel one storey below.',
          'strongbox',
          10.2,
          35,
        );
        person(
          11,
          'Perrin Oat',
          46.6,
          11.4,
          'Bell tuner',
          'A bright-eyed craftswoman who can match a note with a whistle.',
        );
      },
    ],
    [
      'The Stilled Seam',
      'Twelve miners stand frozen mid-stride in the dark seam. Each wheel turns only while its partner is held still. Set the day wheel first, then the night wheel, to free a path through time.',
      ({ hollow, deck, run, group, items, point, person }) => {
        hollow('shale', 11, 10, 9, 8);
        run(
          'gravel',
          5,
          [12, 9],
          [22, 7],
          [32, 8],
          [44, 6],
          [53, 9],
          [58, 21],
          [52, 33],
          [32, 36],
          [14, 36],
          [7, 29],
          [11, 11],
        );
        run('ashland', 8, [10, 22], [54, 22]);
        deck(29.5, 7, 7, 30, 'flagstone');
        hollow('pebbles', 53, 10, 11, 9);
        hollow('gravel', 11, 30, 10, 9);
        hollow('shale', 47, 31, 11, 10);
        hollow('ashland', 33, 21, 18, 12);
        hollow('sandstone', 22, 21, 7.5, 7.5);
        hollow('night', 44, 21, 7.5, 7.5);
        deck(26, 19.5, 14, 3, 'boardwalk');
        for (const x of [22, 44]) {
          group('mosaic', [x, 21, 0, 2.55]);
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            group('post', [x + 5.2 * Math.cos(a), 21 + 5.2 * Math.sin(a), i * 45, 1.1]);
          }
        }
        items(
          ['pit', 33, 14.6, 0, 2.2],
          ['pit', 33, 27.1, 0, 2.2],
          ['railing', 33, 19.5],
          ['railing', 33, 22.5],
          ['lantern', 30, 19.5],
          ['lantern', 36, 22.5],
          ['cart', 23, 7.5, -90],
          ['cart', 38, 7.4, 90],
          ['chain', 9, 8],
          ['workbench', 7.8, 11.2, 90],
          ['post', 10.5, 9],
          ['post', 13.5, 9],
          ['rubble', 10, 14.4],
          ['web', 7, 6, 45],
          ['crate', 5.5, 32],
          ['crate', 6.8, 32],
          ['campfire', 12.6, 29],
          ['stool', 12.6, 31],
          ['bucket', 10.2, 27],
          ['bedroll', 16, 29, 15],
          ['bedroll', 15.5, 33, 66],
          ['boulder', 47, 7, 0, 1.4],
          ['brazier', 54.5, 9],
          ['grate', 57, 14],
          ['chain', 50, 11.5],
          ['writing-desk', 47, 33],
          ['chair', 47, 34.6, 180],
          ['lantern', 48.1, 33],
          ['brazier', 29, 34],
          ['brazier', 33, 34],
          ['rope', 29, 36.5],
        );
        group(
          'crystals',
          [18, 12.3, 0, 1.1],
          [20, 8.6, 18, 1.5],
          [46, 12],
          [53.8, 24.3, 0, 1.5],
          [50, 36],
          [51.7, 34.7],
        );
        point(
          'Day wheel',
          'A check stamped with the sun fits the hub. A hand held in lamplight also casts the right shape. The miners draw breath together.',
          'astrolabe',
          22,
          21,
          0,
          1.7,
        );
        point(
          'Night wheel',
          'Fit the moon disc or shade the hub with both hands. The miners can now move while the clock below stays silent.',
          'astrolabe',
          44,
          21,
          0,
          1.7,
        );
        point(
          'Shift register',
          'A drawing shows a hidden maintenance descent beside the two southern braziers. It leads straight to the pendulum.',
          'book',
          46.3,
          33,
        );
        point(
          'The last lunch pail',
          'There are thirteen portions. The missing worker is the timekeeper, trapped in the thirteenth chime below.',
          'basket',
          15,
          26,
        );
        person(
          14,
          'Jory Slack',
          14.8,
          21,
          'Frozen runner',
          'A courier with one foot lifted and a coal-black hand outstretched.',
        );
      },
    ],
    [
      'The Thirteenth Bell',
      'The timekeeper hid a whole shift between two beats to spare the workers a cave-in. Play high, low, then pause to release her. If the wheels above remain unset, someone must stay to keep the extra beat.',
      ({ hollow, run, deck, items, group, point, person }) => {
        hollow('gravel', 52, 9, 11, 8);
        run(
          'shale',
          5,
          [52, 9],
          [37, 6],
          [22, 7],
          [11, 12],
          [7, 22],
          [15, 34],
          [32, 36],
          [49, 35],
          [58, 26],
          [54, 10],
        );
        run('flagstone', 5.5, [11, 20], [24, 22], [37, 21], [52, 12]);
        deck(29, 19, 6, 20, 'brickroad');
        hollow('gravel', 11, 23, 9, 12);
        hollow('shale', 52, 29, 11, 10);
        hollow('ashland', 32, 20, 16, 14);
        hollow('flagstone', 32, 20, 11, 10);
        group('pit', [19.9, 15, -45, 2.2], [21, 27, 45, 2.2], [43, 27, -45, 2.2], [43, 14, 45, 2.2]);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          group('brazier', [32 + 8.2 * Math.sin(a), 20 - 8.2 * Math.cos(a), 0, i % 3 ? 0.9 : 1.45]);
        }
        group('mosaic', [32, 20, 0, 3.4]);
        group('chain', [32, 24], [32, 25.6], [32, 27.2], [32, 28.8], [32, 30.4]);
        items(
          ['platform', 32, 20, 0, 1.4],
          ['post', 29.5, 19],
          ['post', 34.5, 19],
          ['grindstone', 32, 32.2, 90, 1.55],
          ['rope', 33.4, 36.3],
          ['boulder', 47, 6.3, 0, 1.5],
          ['boulder', 49.3, 5.6],
          ['rubble', 54.6, 6.2],
          ['lantern', 51, 11],
          ['lantern', 11.4, 18.3],
          ['lantern', 51, 28],
          ['anvil', 9.3, 25.5],
          ['bellows', 10.5, 27.3],
          ['workbench', 7, 21, 90],
          ['workbench', 53, 32],
          ['cot', 57.4, 29],
          ['basket', 56, 30.6],
          ['woodpile', 49, 32],
          ['boulder', 27, 7, 14, 1.3],
          ['rubble', 25.2, 6.3],
          ['grate', 32, 6.5],
        );
        point(
          'Brass bell cage',
          'A tiny silhouette walks inside the bell. If the party offers a new rhythm, the timekeeper counts them in with three taps.',
          'astrolabe',
          32,
          20,
          0,
          1.8,
        );
        point(
          'High chime',
          'Its answering note comes from the far side of the clock. Hold it for a count of one.',
          'drums',
          11,
          21,
        );
        point(
          'Low chime',
          'After the high note, let this one die away naturally. The cage opens in the silence that follows.',
          'drums',
          52,
          30,
        );
        point(
          'The spare beat',
          'A wind-up bird can keep the extra beat in place of a volunteer. Its key is the timekeeper’s brass earring, which she will gladly give up.',
          'strongbox',
          53,
          32,
        );
        person(
          3,
          'Elka Sedge',
          32,
          17.5,
          'Timekeeper',
          'Counts on her fingers, starting again at twelve with a look of alarm.',
        );
      },
    ],
  ],
});

const warren = dungeon({
  key: 'silkroot',
  name: 'Silkroot Warren',
  description:
    'Moth keepers tend dye pools, a silk bazaar and a grove growing inside the roots of a giant tree.',
  tags: 'fungus mushroom silk moth nest spider web roots forest fey underground garden market weaving',
  w: 48,
  h: 38,
  passages: [
    [0, 1, 'stairs', 39, 10, 90],
    [0, 1, 'ladder', 11, 29],
    [1, 2, 'spiral-stairs', 24, 19],
  ],
  levels: [
    [
      'The Dye Gardens',
      'Enter from the south among baskets of empty cocoons. Someone has sold the spring brood before it hatched. Follow red silk through the dye works or trace the moths’ footprints to the west ladder.',
      ({ hollow, run, deck, items, group, point, person }) => {
        hollow('mossland', 24, 30, 9.5, 7.5);
        run('trail', 4.5, [24, 38], [24, 29], [24, 14], [20, 7]);
        run(
          'mossland',
          4.8,
          [24, 28],
          [13, 30],
          [7, 23],
          [9, 15],
          [20, 7],
          [39, 10],
          [41, 22],
          [35, 29],
          [24, 28],
        );
        run('mossland', 4.4, [9, 16], [20, 20], [26, 18], [39, 12]);
        hollow('pine', 10, 27, 8.5, 9);
        hollow('mossland', 10, 12, 9, 8);
        hollow('pine', 23, 8, 8, 7);
        hollow('clay', 37, 10, 9.7, 9);
        hollow('gravel', 38, 26, 9, 9);
        hollow('meadow', 23, 20, 8, 7);
        hollow('swamp', 9, 11, 5.5, 4.5);
        hollow('water', 38, 26, 5, 5);
        deck(29, 8.5, 7, 4.5, 'boardwalk', -12);
        items(
          ['reeds', 6, 9],
          ['reeds', 11.6, 13.3],
          ['lily-pads', 8, 12],
          ['lily-pads', 10, 10],
          ['basket', 15, 11],
          ['bucket', 12.8, 15.1],
          ['garden', 21, 6, -20],
          ['garden', 24, 8, -20],
          ['cauldron', 33, 11],
          ['cauldron', 35.1, 10.6],
          ['tub', 37, 5.3],
          ['tub', 39, 5.3],
          ['workbench', 39, 14.5],
          ['cloth', 36, 14],
          ['spices', 34, 7],
          ['brazier', 41.5, 10],
          ['bench', 38, 31.7],
          ['basket', 42.8, 26.4],
          ['reeds', 36, 23],
          ['reeds', 40, 29],
          ['lily-pads', 39, 25],
          ['stump', 24, 20, 0, 2],
          ['shrub', 21, 17.4],
          ['shrub', 26, 21.8],
          ['tent', 20, 30, -15],
          ['campfire', 24, 31],
          ['bedroll', 26.5, 31.4, 25],
          ['basket', 23, 34],
          ['rope', 9.6, 29.5],
          ['nest', 8, 24.7],
          ['nest', 6.4, 26],
          ['nest', 7.8, 27.1],
          ['web', 5.3, 29],
          ['web', 8, 32, 90],
          ['lantern', 13, 30],
          ['lantern', 26.6, 18.6],
        );
        group(
          'mushrooms',
          [4.5, 14],
          [6.8, 15.5, 30, 1.4],
          [18.3, 6],
          [25.6, 4.5, 15, 1.6],
          [29, 21, 32, 1.3],
          [34, 24, 0, 1.2],
          [44, 28],
          [13, 25, 30, 1.6],
          [21, 22],
        );
        point(
          'The empty cocoons',
          'The silk unravels into tiny letters spelling the name of the buyer, Tull. The moths have eaten the price.',
          'basket',
          25.2,
          34,
        );
        point(
          'A red silk skein',
          'Dip this silk in the clear eastern pool and it leads to the buyer’s stall below. Green dye from the west pool instead reveals the brood’s flight path.',
          'cloth',
          39,
          14.5,
          0,
          0.73,
        );
        point(
          'The nurse tree',
          'Leave fruit in the hollow stump and three pale moths emerge. They can carry a whispered sentence to their mother below.',
          'fruit',
          24,
          20,
        );
        point(
          'A silver cocoon',
          'This cocoon hums in answer to a lullaby. Carry it down the ladder and the keeper at the bottom offers sanctuary.',
          'nest',
          11,
          25.5,
          -12,
          1.4,
        );
        person(
          4,
          'Cilla Fern',
          35,
          12.8,
          'Master dyer',
          'Her left sleeve is green, her right crimson. A white moth rides on her collar.',
        );
      },
    ],
    [
      'Molt Market',
      'A silk bazaar winds around the nursery stair. Tull is auctioning a deed to the entire next brood. The moths here eat promises. Offer a more tempting one to draw them away from the nursery.',
      ({ hollow, run, deck, room, door, group, items, point, person }) => {
        hollow('shale', 38, 10, 9, 8.5);
        run('mossland', 6, [39, 10], [24, 6], [11, 8], [7, 21], [11, 30], [28, 31], [39, 26], [39, 10]);
        run('boardwalk', 4, [8, 20], [24, 19], [40, 18]);
        run('boardwalk', 4, [24, 6], [24, 31]);
        hollow('mossland', 10, 10, 8.5, 8.5);
        hollow('gravel', 11, 28, 9, 8);
        hollow('mossland', 36, 27, 10, 9);
        hollow('oldroad', 24, 19, 10, 8);
        hollow('sandstone', 24, 19, 5.5, 5);
        deck(17, 3.5, 14, 6.5, 'boardwalk');
        deck(19, 28, 11, 6, 'boardwalk');
        room(32, 22, 10, 10, 'ash');
        door(37, 22, 0, 2.4);
        door(32, 29, 90);
        for (const [x, y, angle] of [
          [19.2, 5, 0],
          [24, 5, 0],
          [28.8, 5, 0],
          [20.8, 32.4, 180],
          [28.3, 32.4, 180],
        ]) {
          group('market-stall', [x, y, angle]);
          group('lantern', [x + 1.3, y]);
        }
        items(
          ['spices', 19.2, 6.7],
          ['cloth', 24, 6.7],
          ['produce', 28.8, 6.7],
          ['cloth', 28.3, 30.7],
          ['basket', 20.8, 30.6],
          ['basket', 19.4, 30.6],
          ['pavilion', 10, 8, 10, 1.3],
          ['rug', 10, 11.8],
          ['cushion', 8.8, 11.8],
          ['cushion', 11.5, 11.8],
          ['pot', 10, 11.8],
          ['spinning-wheel', 5.7, 10],
          ['hammock', 7, 26, -20],
          ['hammock', 8, 31, 26],
          ['campfire', 13.2, 26.2],
          ['basket', 14.5, 29.6],
          ['lantern', 9.8, 28.4],
          ['loom', 34, 24.4],
          ['loom', 34, 27],
          ['spinning-wheel', 40, 24.6],
          ['cloth', 40, 26.6],
          ['table', 38.6, 29.6],
          ['chair', 38.6, 31, 180],
          ['lantern', 39.6, 29.6],
          ['barrel', 36, 6],
          ['crate', 37.2, 6],
          ['crate', 36.2, 7.2],
          ['cart', 41.6, 11.8, 9],
          ['platform', 35, 11.6],
          ['lectern', 35, 11.6],
          ['bench', 34.5, 14.2],
        );
        group('brazier', [21, 16.3], [27, 16.3], [21, 21.7], [27, 21.7]);
        group(
          'mushrooms',
          [7.6, 15.2],
          [6.4, 23.3, 0, 1.4],
          [14, 32],
          [42.6, 23],
          [43.2, 26, 30, 1.5],
          [38, 15.3],
        );
        point(
          'Terms of sale',
          'Tull claims the brood was abandoned. His signature grants release if the mother can mark the deed before the final bid.',
          'scroll',
          35,
          11.6,
        );
        point(
          'The silk seal',
          'A spool bears a perfect impression of the mother’s wing. Press it to damp silk to make a mark the market will honour.',
          'cloth',
          38,
          29.6,
          0,
          0.7,
        );
        point(
          'The nurse’s supper',
          'A small song is stitched into the lid. Anyone who brings the silver cocoon can learn it without paying.',
          'basket',
          13,
          10.3,
        );
        point(
          'A tray of promises',
          'Write down an honest promise here. A cloud of little moths follows the paper until the promise is kept, then devours it in a blink.',
          'book',
          24,
          8.4,
        );
        person(
          13,
          'Tull Venn',
          36.8,
          11.6,
          'Silk broker',
          'Accepts bids in coin, service or written promises.',
        );
        person(
          6,
          'Winnie Thimble',
          9,
          14,
          'Brood keeper',
          'Feeds pale moths with a spoon dipped in pear juice.',
        );
      },
    ],
    [
      'The Pale Mulberry',
      'The stair opens inside a hollow root. Silk binds the mother moth to the western grove. A chorus from the east will wake her, but she can only fly once the brood has been released from the deed.',
      ({ hollow, run, cut, items, group, point }) => {
        hollow('gravel', 24, 19, 7, 6);
        run('pine', 5, [23, 20], [16, 28], [9, 25], [7, 14], [13, 7], [22, 10], [24, 19]);
        run('pine', 5, [24, 19], [31, 8], [41, 11], [42, 23], [35, 31], [27, 29], [24, 19]);
        run('trail', 3.8, [8, 18], [17, 18], [25, 21], [39, 18]);
        run('trail', 3.2, [15, 28], [23, 33], [36, 30]);
        hollow('mossland', 10, 18, 9.5, 13.5);
        hollow('meadow', 13, 9, 7, 6);
        hollow('mossland', 33, 9, 9, 7.5);
        hollow('mossland', 38, 20, 9, 11);
        hollow('meadow', 25, 31, 9, 6.5);
        cut('swamp', [29, 13], [32, 11], [35, 13], [36, 17], [34, 20], [32, 25], [30, 24], [31, 18]);
        items(
          ['bridge', 32.8, 19.5, -10, 1.8],
          ['tree', 9.5, 17.5, 0, 2],
          ['shrub', 7.2, 21.2, 0, 1.5],
          ['web', 6.6, 14.2, 10, 1.65],
          ['web', 12.6, 14.6, 90, 1.35],
          ['web', 10.6, 21, 180, 1.6],
          ['web', 5.5, 18.8, -90, 1.25],
          ['nest', 13, 11],
          ['nest', 15.2, 10.5],
          ['nest', 12.7, 8],
          ['nest', 10.6, 8.5],
          ['nest', 9.7, 10.3],
          ['stump', 17.8, 27],
          ['stump', 21, 30.7, 0, 1.5],
          ['stump', 25, 33.5],
          ['shrub', 27.8, 32],
          ['shrub', 19.7, 32.4],
          ['reeds', 34.3, 16.4],
          ['lily-pads', 32.1, 13.6],
          ['lily-pads', 32.3, 22],
          ['harp', 38, 15.6],
          ['harp', 41.2, 19.2, 90],
          ['harp', 38, 22.8, 180],
          ['bedroll', 31, 7, 45],
          ['lantern', 33, 8],
          ['lute', 34.4, 7.7, -25],
        );
        group(
          'mushrooms',
          [5.8, 23],
          [10, 25, 15, 1.6],
          [11.8, 24.8],
          [15.2, 17.5, -45, 1.4],
          [22, 16.5],
          [26, 21.5],
          [28, 9],
          [35.3, 5.6, 0, 1.7],
          [42.7, 22.7],
          [41, 25],
          [36.4, 25.2, 0, 1.6],
        );
        point(
          'The wing beneath the roots',
          'The mother can sign with a single brush of her wing. Bring the deed here, use the woven seal or persuade the broker to tear it up.',
          'web',
          12.8,
          18.7,
          135,
          1.5,
        );
        point(
          'The song grove',
          'Hum the keeper’s song or let a silver cocoon vibrate against a harp. All three instruments answer and the mother unfolds.',
          'nest',
          38.6,
          19.1,
          0,
          1.4,
        );
        point(
          'The witness clutch',
          'If asked who promised the brood away, these hatchlings arrange themselves into the letters T U L L. They were born listening.',
          'nest',
          15.7,
          7.7,
          6,
          1.45,
        );
        point(
          'First fruit',
          'Once released, the brood carry the party back to the surface through the trunk. Each traveller receives a pear that ripens the next time someone keeps a promise to them.',
          'fruit',
          21,
          30.7,
        );
      },
    ],
  ],
});

const sound = dungeon({
  key: 'stillwinter',
  name: 'Stillwinter Sound',
  description: 'An expedition camp straddles a blue crevasse above the fossil of a singing whale.',
  tags: 'frozen glacier ice snow winter expedition camp fossil bones whale music exploration rescue',
  w: 52,
  h: 36,
  passages: [
    [0, 1, 'stairs', 42, 8],
    [0, 1, 'ladder', 12, 27, 90],
  ],
  levels: [
    [
      'Blue Day Camp',
      'Come in through the west icefall. A note from below has frozen the expedition’s voices in blue ice. Find the missing singer before the next note reaches camp at dusk.',
      ({ hollow, run, cut, deck, items, group, point, person }) => {
        hollow('snow', 11, 13, 10, 10);
        run('tundra', 5, [0, 15], [12, 15], [17, 7], [30, 6], [43, 9]);
        cut(
          'ice',
          [4, 17],
          [9, 14],
          [16, 16],
          [20, 10],
          [28, 12],
          [33, 7],
          [44, 9],
          [48, 16],
          [44, 21],
          [43, 31],
          [33, 33],
          [29, 29],
          [22, 32],
          [14, 30],
          [7, 32],
          [3, 26],
          [6, 22],
        );
        hollow('snow', 40, 9, 10, 8);
        hollow('snow', 39, 26, 11, 8);
        hollow('snow', 12, 27, 9, 7.5);
        cut(
          'water',
          [17, 2],
          [22, 4],
          [23, 10],
          [31, 14],
          [28, 19],
          [33, 25],
          [29, 34],
          [24, 35],
          [27, 26],
          [22, 22],
          [24, 16],
          [18, 12],
          [19, 8],
        );
        cut(
          'deepwater',
          [19, 4],
          [21, 5],
          [22, 11],
          [29, 15],
          [26, 19],
          [31, 26],
          [26, 34],
          [28, 26],
          [24, 22],
          [25.5, 15.7],
          [20, 11],
        );
        deck(16.5, 5.3, 9, 2.8, 'boardwalk');
        deck(22, 25, 14, 3.2, 'boardwalk');
        for (const x of [17, 25]) group('post', [x, 5.5], [x, 7.9]);
        for (const x of [22.5, 26, 32, 35.5]) group('post', [x, 25.2], [x, 28]);
        items(
          ['tent', 7.5, 9.6, -23],
          ['tent', 12, 8.6, 12],
          ['tent', 15.5, 11.6, 58],
          ['campfire', 10.4, 13.4],
          ['woodpile', 7.6, 13],
          ['hide', 12.5, 15, 20],
          ['pot', 10.4, 13.4],
          ['writing-desk', 9.3, 17.4],
          ['stool', 7.2, 17.4],
          ['lantern', 10.3, 17.4],
          ['barrel', 4.8, 15.9],
          ['crate', 5, 17.2],
          ['crate', 5.9, 16.3],
          ['rope', 16.6, 7],
          ['bridge', 26.2, 17.6, 8, 2.3],
          ['lantern', 22.5, 25.2],
          ['lantern', 35.5, 28],
          ['boulder', 8, 24.7, 45, 1.6],
          ['rubble', 10, 23.8],
          ['rope', 13.9, 28.5],
          ['brazier', 10, 29.7],
          ['bedroll', 40, 26, -10],
          ['bedroll', 42.6, 25.6, 22],
          ['tent', 39.5, 30, 180],
          ['campfire', 37.6, 25],
          ['sack', 45, 27],
          ['luggage', 43, 29.6, -30],
          ['platform', 37.4, 8],
          ['telescope', 37.4, 8, -30],
          ['barrel', 46, 9],
          ['lantern', 44.1, 8],
        );
        group(
          'crystals',
          [18.5, 15.5, 30, 1.5],
          [20.4, 17.2],
          [17.5, 23.1, -30, 1.7],
          [14.3, 31],
          [32, 12, 39],
          [35, 10.4, 0, 1.5],
          [40, 4],
          [44, 5],
          [46, 15, -20, 1.6],
          [34, 30.2],
        );
        point(
          'The missing verse',
          'A line of music ends in three blank bars. The singer pencilled an arrow from the last bar to a drawing of a whale’s tail.',
          'scroll',
          8.8,
          17.4,
        );
        point(
          'Voices on ice',
          'Warm the smallest shard in a glove. A burst of voices cries “Give it a way out!” before the shard melts.',
          'crystals',
          31.7,
          19,
          -20,
          1.8,
        );
        point(
          'A blue mitten',
          'It fits the singer’s hand. Tracks below the ladder head east along the edge of a great rib cage.',
          'luggage',
          16,
          27,
          -8,
        );
        point(
          'The listening post',
          'The expedition hears one long note and two short ones through this instrument. The reply from under the glacier is always reversed.',
          'drums',
          38.2,
          11,
        );
        person(
          1,
          'Vika Rime',
          13.4,
          17.4,
          'Glacier guide',
          'Draws directions in the frost with one finger. She has a silver whistle around her neck.',
        );
      },
    ],
    [
      'The Whale in the Ice',
      'An ancient whale is trying to swim its last journey in a dream. The singer is caught in the song beside its skull. Send a reply from the tail or show the whale a reflection of the open sea.',
      ({ hollow, cut, run, group, items, point, person }) => {
        hollow('snow', 42, 8, 8, 7);
        run(
          'tundra',
          4.5,
          [43, 8],
          [28, 5],
          [15, 7],
          [6, 13],
          [7, 23],
          [12, 28],
          [26, 32],
          [42, 29],
          [47, 22],
          [43, 8],
        );
        hollow('ice', 11, 27, 9, 7);
        hollow('ice', 40, 26, 10, 8);
        hollow('water', 26, 18, 22, 14);
        hollow('deepwater', 26, 18, 19, 12);
        // The forked tail points west. The skull and both flippers are
        // continuous with the spine, with a second route around the ice.
        cut(
          'ice',
          [4, 11],
          [10, 13],
          [14, 17],
          [19, 15],
          [24, 12],
          [30, 11],
          [35, 12],
          [40, 13],
          [44, 16],
          [44, 20],
          [40, 23],
          [33, 24],
          [28, 24],
          [23, 22],
          [19, 20],
          [14, 19],
          [10, 24],
          [4, 26],
          [7, 20],
          [10, 18],
          [7, 16],
        );
        cut('ice', [27, 13], [23, 10], [20, 6], [27, 8], [33, 13]);
        cut('ice', [26, 22], [23, 26], [21, 31], [27, 28], [33, 23]);
        run('snow', 2, [10, 18], [24, 18.5], [32, 18], [39, 18]);
        for (let i = 0; i < 6; i++) {
          const x = 20 + i * 2.35;
          const d = 2.2 + Math.sin(i * 0.52) * 2.3;
          for (const side of [-1, 1]) {
            group('bones', [x, 18 + side * d * 0.66, side * (65 + i * 4), 1.15]);
            group('boulder', [x + 0.35, 18 + side * d, 25 * side, 0.66]);
          }
        }
        items(
          ['boulder', 37.8, 15.6, 16, 1.65],
          ['boulder', 37.8, 20.5, -12, 1.65],
          ['bones', 40.3, 16.8, 35, 1.35],
          ['bones', 40.3, 19.3, -35, 1.35],
          ['bridge', 41.5, 12, 95, 1.75],
          ['bridge', 42.3, 23.2, 85, 1.7],
          ['brazier', 45, 8],
          ['rope', 41.2, 6],
          ['lantern', 12.5, 28.5],
          ['lantern', 35.6, 19.5],
          ['rubble', 43.2, 28],
          ['rubble', 13.7, 8, -25],
          ['lute', 34, 18.6, 45],
          ['bedroll', 39.4, 29.6, -75],
          ['chest', 42.7, 30],
          ['campfire', 41, 27.1],
        );
        group(
          'crystals',
          [25, 9, 27, 1.7],
          [17, 6.7],
          [14, 23.9, 12, 1.4],
          [24.6, 26.8, -15],
          [45, 15],
          [8, 29.7, 30, 1.5],
        );
        point(
          'The tail fork',
          'Play two short notes and one long here. The singer can finish the verse once the skeleton begins to hum.',
          'crystals',
          11,
          18,
          0,
          1.7,
        );
        point(
          'Whale’s eye',
          'A picture of the sea, even one traced in condensation, opens the eye. The whale slips out through its own reflection and the glacier falls silent.',
          'orb',
          37.8,
          15.6,
          0,
          1.35,
        );
        point(
          'The singer’s case',
          'The silver lining reflects whatever the holder misses most. The singer misses the harbour at home.',
          'luggage',
          36.5,
          31,
        );
        point(
          'The last breath',
          'When the whale departs, the ice holds a single warm breath. Catch it in a bottle to return one lost voice, even one taken long ago.',
          'crystals',
          42.4,
          18.1,
          -15,
        );
        person(
          11,
          'Malo Drift',
          35.4,
          16.7,
          'Expedition singer',
          'His lips move soundlessly while a long low note rolls through the chamber.',
        );
      },
    ],
  ],
});

const rainworks = dungeon({
  key: 'copper-rain',
  name: 'Copper Rainworks',
  description: 'Copper terraces descend past flooded ore galleries to a storm that rains upwards.',
  tags: 'copper mine mining aqueduct cistern water storm weather elemental volcano lava pump drought',
  w: 62,
  h: 42,
  passages: [
    [0, 1, 'stairs', 54, 21, 90],
    [1, 2, 'ladder', 10, 10],
    [1, 2, 'stairs', 31, 34],
  ],
  levels: [
    [
      'The Catchment Steps',
      'The west portal opens onto terraced copper workings. Rain is falling on the ceiling while the farms above dry out. The north and south water crews blame each other. Both kept a copy of the water charter.',
      ({ deck, cut, run, hollow, room, door, group, items, point, person }) => {
        hollow('clay', 10, 21, 10, 11);
        run('track', 4, [0, 21], [14, 21], [24, 21]);
        cut(
          'sandstone',
          [12, 4],
          [39, 4],
          [46, 9],
          [54, 9],
          [57, 14],
          [57, 33],
          [42, 33],
          [38, 38],
          [15, 38],
          [10, 32],
          [10, 11],
        );
        deck(15, 7, 32, 28, 'clay');
        deck(18, 9, 26, 24, 'brickroad');
        run('water', 3.2, [28, 0], [28, 12], [35, 18], [35, 24], [28, 30], [28, 42]);
        for (const y of [13, 29]) {
          cut('water', [19, y], [23, y - 4.5], [34, y - 4.5], [39, y], [35, y + 4.5], [23, y + 4.5]);
          cut('deepwater', [22, y], [24, y - 2.5], [33, y - 2.5], [36, y], [33, y + 2.5], [24, y + 2.5]);
          group('grate', [21, y], [37, y]);
          group('tub', [41, y - 1], [41, y + 1]);
          group('post', [18, y - 3], [18, y + 3], [43, y - 3], [43, y + 3]);
        }
        deck(12, 18.5, 43, 5, 'flagstone');
        deck(24, 4.8, 8, 2.5, 'boardwalk');
        deck(24, 34.7, 8, 2.5, 'boardwalk');
        hollow('gravel', 53, 21, 8.5, 8);
        room(5, 3, 10, 9, 'oak');
        door(15, 7, 90, 2);
        door(10, 12);
        room(5, 30, 10, 9, 'ash');
        door(15, 35, 90, 2);
        door(10, 30);
        for (const x of [18, 24, 30, 36, 42, 48]) group('post', [x, 18.9], [x, 23.1]);
        items(
          ['desk', 8, 5],
          ['chair', 8, 6.4, 180],
          ['lantern', 7.2, 5],
          ['bookcase', 12, 4],
          ['chest', 6.2, 10],
          ['round-rug', 11.6, 8.4],
          ['bench', 13.8, 9, 90],
          ['cot', 6.5, 33],
          ['cot', 8.6, 33],
          ['table', 10, 36.3],
          ['stool', 7.7, 36.3],
          ['stove', 13.4, 31.7],
          ['pot', 13.4, 31.7],
          ['bread', 10.8, 36.3],
          ['cart', 7, 18.3, -75],
          ['cart', 18, 21, 90],
          ['barrel', 8, 24.7],
          ['barrel', 9.2, 25.2],
          ['woodpile', 13.4, 16],
          ['cask-rack', 16.4, 26.8, 90],
          ['trough', 20.8, 6.2],
          ['trough', 20.8, 35.8],
          ['rope', 32.6, 6],
          ['bucket', 32.6, 36],
          ['workbench', 49, 11],
          ['grindstone', 51.4, 11],
          ['anvil', 53.8, 12],
          ['brazier', 47.8, 14],
          ['workbench', 49, 31],
          ['forge', 53, 31],
          ['bellows', 55, 31],
          ['brazier', 47.8, 28],
          ['column', 52.3, 18.5],
          ['column', 52.3, 23.5],
          ['chain', 56.4, 21],
          ['rubble', 57.1, 24.4],
        );
        group('lantern', [18, 18.9], [30, 23.1], [42, 18.9], [52.3, 18.5], [52.3, 23.5]);
        point(
          'Northern charter',
          'The mine may take the first rain of each month to cool the ore. A red seal promises the second rain to the farms.',
          'scroll',
          8.4,
          5,
        );
        point(
          'Southern charter',
          'The farmers forgave one missed rain after a fire. The date on that exception has been rubbed away.',
          'book',
          9.2,
          36.3,
        );
        point(
          'Third tally board',
          'A dry strip of copper bears the tally of a third claimant. A cloud with a face is owed every third rain.',
          'scales',
          49,
          11,
        );
        point(
          'A drop that will not fall',
          'Hold a bowl upside down here and it fills with rain. Below, a thirsty voice will answer through this water.',
          'bucket',
          39.5,
          21,
        );
        person(
          2,
          'Cairn Noll',
          14,
          21,
          'Catchment captain',
          'Wears a blue sash with a different copper badge for every year of service.',
        );
        person(
          0,
          'Benna Hull',
          11.6,
          33.6,
          'South crew cook',
          'Can stretch a bucket of rain into dinner for an entire shift.',
        );
      },
    ],
    [
      'The Thunder Galleries',
      'Floodwater has stranded an ore barge at the junction. Thunder answers from below whenever someone calls for a share of the rain. The north shaft reaches the upper vents. The south stair descends beside the storm.',
      ({ hollow, run, deck, items, group, point, person }) => {
        hollow('shale', 53, 21, 8.5, 10);
        run(
          'clay',
          6,
          [53, 21],
          [50, 8],
          [31, 8],
          [12, 6],
          [7, 14],
          [9, 29],
          [16, 34],
          [32, 34],
          [51, 34],
          [53, 21],
        );
        run('shale', 6, [8, 20], [28, 20], [37, 23], [52, 21]);
        run('gravel', 5, [20, 7], [19, 20], [26, 33]);
        run('gravel', 5, [42, 8], [41, 28], [47, 34]);
        hollow('pebbles', 10, 10, 8.5, 8);
        hollow('gravel', 12, 30, 10, 9);
        hollow('clay', 31, 33, 10, 8);
        hollow('shale', 48, 9, 10, 8);
        hollow('pebbles', 47, 32, 10, 8);
        run('water', 7, [31, 0], [31, 9], [27, 16], [31, 24], [39, 30], [39, 42]);
        run('deepwater', 3, [31, 0], [31, 9], [27, 16], [31, 24], [39, 30], [39, 42]);
        hollow('water', 31, 20, 12, 9.5);
        hollow('deepwater', 31, 20, 8.5, 6.5);
        deck(17, 18.4, 10, 3.2, 'boardwalk');
        deck(36, 20, 9, 3, 'boardwalk');
        deck(25.5, 6.5, 11, 3, 'boardwalk');
        deck(33, 32.5, 12, 3, 'boardwalk');
        for (const x of [26, 30, 34]) group('post', [x, 6.7], [x, 9.3]);
        for (const x of [34, 39, 44]) group('post', [x, 32.7], [x, 35.3]);
        items(
          ['rowboat', 30.3, 20.6, 98, 1.65],
          ['bridge', 27.1, 20, 8, 0.72],
          ['crate', 30.3, 20.6],
          ['barrel', 28.9, 20.4],
          ['post', 26.6, 18.7],
          ['post', 36.4, 22.7],
          ['rope', 25.5, 20.9],
          ['rope', 37.5, 21.1],
          ['cart', 47, 21.6, -85],
          ['brazier', 55, 17],
          ['brazier', 55, 25],
          ['grate', 58, 21],
          ['tent', 49, 6],
          ['bedroll', 52, 8, 30],
          ['campfire', 47.8, 10.4],
          ['pot', 47.8, 10.4],
          ['stool', 46, 10.4],
          ['basket', 44.8, 12.2],
          ['bucket', 44.5, 8.5],
          ['cart', 19.5, 12],
          ['rubble', 13.5, 6],
          ['post', 8.5, 10],
          ['post', 11.5, 10],
          ['boulder', 6, 7.5, -20, 1.5],
          ['lantern', 10, 12.4],
          ['grindstone', 6.7, 29],
          ['workbench', 11, 26],
          ['forge', 15, 28],
          ['tub', 15, 30],
          ['anvil', 11, 30],
          ['chain', 13, 32],
          ['woodpile', 9, 34],
          ['brazier', 28.7, 34],
          ['brazier', 33.3, 34],
          ['well', 49, 31],
          ['trough', 49, 34],
          ['barrel', 46.5, 31],
          ['bucket', 50.8, 31],
        );
        group(
          'crystals',
          [7.6, 13.2, 20, 1.6],
          [12.4, 8],
          [14.2, 9.2, 0, 1.4],
          [17.6, 32.4],
          [26, 36, -20, 1.6],
          [27.7, 37.5],
          [53.8, 33.3, 0, 1.6],
          [52.8, 29.8],
        );
        point(
          'The third share',
          'The empty jar on the barge contains a miniature thundercloud. It calls itself Pip. It offers to carry a message to the storm below.',
          'orb',
          31.7,
          20.8,
          0,
          1.2,
        );
        point(
          'Sounding pipe',
          'Turn a bowl of upward rain over the well. The storm asks for its own share so its young can grow large enough to fly.',
          'tub',
          52,
          33,
        );
        point(
          'A forged year',
          'A copper stamp lies beside the date scraped from the south charter. The captain has claimed the same exception for seven years.',
          'strongbox',
          11,
          26,
        );
        point(
          'An abandoned cutting',
          'A cool draft carries the scent of fields. A little cloud released down this shaft can find the surface unaided.',
          'pit',
          9.5,
          6.7,
          0,
          1.35,
        );
        person(
          5,
          'Vennel Pike',
          22,
          20,
          'Ore lighterman',
          'Holds a long conversation with a jar on the barge across the gap.',
        );
      },
    ],
    [
      'The Upward Storm',
      'A young storm turns above the hot spring, holding back seven years of rain. Grant the mine, the fields and the clouds one share each. Giving it all to a single claimant sends a flood up that passage.',
      ({ hollow, run, cut, deck, group, items, point, person }) => {
        hollow('gravel', 11, 10, 9.5, 8.5);
        run(
          'ashland',
          6,
          [10, 10],
          [26, 5],
          [42, 7],
          [54, 14],
          [53, 28],
          [43, 35],
          [30, 34],
          [10, 31],
          [8, 16],
          [10, 10],
        );
        hollow('clay', 13, 30, 10, 9);
        hollow('shale', 51, 20, 10, 14);
        hollow('clay', 31, 34, 9, 7);
        cut('lava', [20, 12], [25, 8], [39, 10], [47, 16], [46, 25], [39, 32], [26, 30], [15, 25], [12, 18]);
        hollow('ashland', 30, 20, 15, 12);
        hollow('water', 30, 20, 12, 9);
        hollow('deepwater', 30, 20, 8.5, 6.4);
        run('flagstone', 3.6, [10, 10], [19, 13], [30, 20]);
        run('flagstone', 3.6, [13, 30], [25, 23], [30, 20]);
        run('flagstone', 3.6, [30, 20], [51, 20]);
        deck(29.3, 19, 3.4, 14, 'flagstone');
        hollow('sandstone', 30, 20, 5.3, 5);
        items(
          ['magic-circle', 30, 20, 0, 1.8],
          ['fountain', 30, 20, 0, 1.2],
          ['column', 26, 19.9],
          ['column', 32, 17],
          ['column', 32, 23],
          ['grate', 31, 27],
          ['brazier', 28.5, 32.5],
          ['brazier', 33.5, 32.5],
          ['boulder', 31, 38, 0, 1.5],
          ['forge', 9.8, 32.6],
          ['anvil', 10, 30],
          ['bellows', 11.7, 32.6],
          ['cart', 16, 34.6, -75],
          ['crystals', 14, 36],
          ['rubble', 8, 26],
          ['woodpile', 6.4, 31.5, 90],
          ['garden', 50.5, 16],
          ['garden', 54, 16],
          ['garden', 50.5, 24],
          ['garden', 54, 24],
          ['bucket', 55.8, 19],
          ['trough', 53, 27],
          ['shrub', 56.6, 23],
          ['shrub', 49, 13.6],
          ['tent', 8, 6.5],
          ['lantern', 12, 9.5],
          ['chain', 8.6, 11],
          ['rope', 13, 7],
          ['grate', 28, 5.6],
          ['grate', 34, 5.7],
          ['rubble', 23, 5.7],
          ['boulder', 41, 7, -20, 1.6],
        );
        group(
          'crystals',
          [10.5, 16.7, 0, 1.3],
          [7, 20.5, 30, 1.65],
          [8.6, 22],
          [45.6, 9],
          [48, 10.6, 30, 1.75],
          [45.5, 32.8],
          [41, 35.5, -15, 1.6],
          [26, 35.8, 30, 1.5],
        );
        point(
          'The storm’s nursery',
          'A cloudlet brought home nestles in the basin. Its parent will accept an oral agreement if both charters have been lost.',
          'orb',
          30,
          20,
          0,
          1.4,
        );
        point(
          'The copper bowl',
          'One share here cools the mine for a full month. Give it more and the workers have to abandon the lower galleries.',
          'tub',
          13.2,
          29.7,
        );
        point(
          'The furrow bowl',
          'One share here sends a warm shower over the fields. A second washes the seed away. The model garden shows the result first.',
          'tub',
          52.3,
          20,
        );
        point(
          'The open bowl',
          'The little cloud flutters above this empty bowl. Tip its share into the air and seven small storms fly up the ladder, one for each lost year.',
          'tub',
          14,
          11.4,
        );
        person(
          8,
          'Tal Bree',
          48.5,
          21.5,
          'Weather reader',
          'Watches the tiny garden for signs of the weather in the valley overhead.',
        );
      },
    ],
  ],
});

export const depths = [ferry, colliery, warren, sound, rainworks];
