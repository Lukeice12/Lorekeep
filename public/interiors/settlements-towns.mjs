import { name, furnish } from './settlements-pieces.mjs';

export const towns = [
  {
    key: 'saltglass-wharf', name: 'Saltglass Wharf', category: 'Towns', w: 51, h: 38,
    description: 'A tidal harbour with a customs house, boat sheds, fishmongers and two working piers.',
    build({ level, room, surface, poly, door, window, put, npc }) {
      level('Harbour and wharves');
      surface(1, 1, 49, 36, 'deepwater');
      poly('water', [[1, 17], [50, 17], [50, 26.8], [45, 27.2], [39, 25.9], [34, 26.2],
        [29, 27.3], [24, 26.1], [18, 26.8], [12, 26.1], [7, 26.6], [1, 25.8]]);
      surface(1, 1, 49, 17, 'stone');
      surface(1, 12, 49, 5, 'cobble');
      surface(1, 17, 49, 4, 'ash');
      surface(6, 21, 4, 13, 'ash');
      surface(25, 21, 4, 10, 'ash');
      surface(39, 21, 7, 4, 'ash');
      name(room(3, 3, 10, 8, 'oak'), 'Net and sail loft');
      name(room(17, 3, 12, 8, 'tile'), 'Customs house');
      name(room(35, 3, 12, 8, 'ash'), 'Cooper and chandlery');
      for (const x of [8, 23, 41]) {
        door(x, 11, 0, 2.4);
        window(x, 3, 0, 2.8);
      }
      furnish(put, [
        ['workbench', 6, 5], ['rope', 5.4, 5], ['cloth', 10.5, 5], ['crate', 4.5, 9.5],
        ['crate', 11.5, 8.5], ['desk', 21, 5.5], ['quill', 20.5, 5.5], ['scroll', 21.6, 5.5],
        ['strongbox', 27.1, 5], ['bookcase', 27.2, 8.4, 90], ['bench', 19.5, 9.2],
        ['cask-rack', 38.5, 5.2], ['workbench', 44, 5.2], ['lantern', 44, 5.2],
        ['barrel', 36.5, 9.4], ['barrel', 38, 9.4], ['keg', 45.4, 8.5],
        ['fish-stall', 4.7, 15], ['fish-stall', 15.3, 15, 180], ['market-stall', 34, 15.1],
        ['scales', 34, 15.4], ['cart', 46.5, 14.5, 90], ['crate', 18, 18.5],
        ['sack', 19.5, 19.2], ['crate', 20.8, 18.8], ['rope', 26, 19], ['barrel', 32, 19],
        ['post', 6.5, 22], ['post', 9.5, 22], ['post', 6.5, 33.4], ['post', 9.5, 33.4],
        ['post', 25.5, 23], ['post', 28.5, 23], ['post', 25.5, 30.4], ['post', 28.5, 30.4],
        ['post', 39.5, 24.5], ['post', 45.5, 24.5], ['lantern', 45.5, 24.5],
        ['rowboat', 12.1, 25.5, 8, 1.24, 'Net tender'], ['rowboat', 12, 31.7, -4, 1.05],
        ['rowboat', 22.8, 28.5, 7], ['rowboat', 34.2, 28.6, 109, 1.13],
        ['rowboat', 42.8, 27, 86, 1.18, 'Harbour pilot’s skiff'], ['rope', 7.5, 29],
        ['basket', 23.6, 18.8], ['trough', 32, 5, 90], ['crate', 31.5, 9],
      ]);
      npc(5, 'Anwen Glasswake', 23, 7.5);
      npc(13, 'Finnan Lowtide', 15, 13);
      npc(14, 'Sula Knots', 8, 27);
    },
  },
  {
    key: 'foxglove-crossroads', name: 'Foxglove Crossroads', category: 'Towns', w: 50, h: 37,
    description: 'A farming village with a green, hollow lanes, kitchen gardens and an open-sided barn.',
    build({ level, room, surface, trail, oval, wall, door, window, put, npc }) {
      level('Village and smallholdings');
      surface(1, 1, 48, 35, 'grass');
      oval('field', 31.7, 16.8, 8.2, 6.7);
      surface(33, 3, 14, 8, 'field');
      surface(4, 25, 12, 8, 'field');
      surface(32, 25, 14, 8, 'field');
      trail('dirt', 4.7, [[1.1, 17.4], [8, 17.1], [15, 17.1], [22.5, 17.4], [30, 18], [38, 17.9], [48.9, 17.2]]);
      trail('dirt', 4.5, [[21.1, 1.15], [21.7, 8], [22.5, 17.4], [22.2, 27], [21.3, 35.8]]);
      trail('dirt', 1.9, [[10.5, 12], [10.5, 13.5], [12, 17.1]]);
      trail('dirt', 1.9, [[21.7, 7], [24, 7], [27, 7]]);
      trail('dirt', 1.9, [[22, 27.1], [24, 28.5], [27, 29]]);
      name(room(4, 4, 11, 8, 'oak'), 'Foxglove bakehouse');
      name(room(27, 3, 6, 7, 'oak'), 'Herder’s cottage');
      name(room(27, 26, 5, 8, 'ash'), 'Keeper’s cottage');
      surface(5, 21, 10, 4, 'ash');
      wall(5, 25, 15, 25);
      wall(5, 21, 5, 25);
      wall(15, 21, 15, 25);
      door(10.5, 12, 0, 2.2);
      door(27, 7, 90);
      door(27, 29, 90);
      window(9, 4, 0, 2);
      window(30, 3);
      window(30, 26);
      furnish(put, [
        ['oven', 12.8, 5.9], ['pantry', 6.4, 5.6], ['kitchen-counter', 8.7, 8], ['bread', 8, 8],
        ['pie', 9.5, 8], ['stove', 12.8, 9], ['sack', 5.4, 10.5], ['bench', 6, 13.2],
        ['flowers', 12.9, 13.2], ['bed', 31, 5.1], ['hearth', 31, 8.5], ['mat', 28.1, 7],
        ['bed', 30.4, 28.1], ['desk', 29.5, 32.5], ['book', 29.5, 32.5], ['mat', 28.2, 29.3],
        ['well', 29.3, 15], ['tree', 35.5, 15], ['bench', 32.6, 17.9], ['picnic-table', 29, 20.6],
        ['pond', 38.5, 21], ['shrub', 41.5, 21.4], ['tree', 45.6, 23], ['flowers', 37, 17.7],
        ['post', 7.5, 21.3], ['post', 12.8, 21.3], ['hay', 6.7, 23.9], ['hay', 9.1, 23.9],
        ['trough', 12.8, 23.8], ['cart', 16.7, 23.1, 18], ['woodpile', 16.4, 6.7, 90],
        ['garden', 36, 5], ['garden', 40, 5], ['garden', 44, 5], ['garden', 36, 8.3],
        ['garden', 40, 8.3], ['garden', 44, 8.3], ['produce', 46.3, 13],
        ['hay', 35, 28], ['hay', 39, 28], ['hay', 43, 28], ['hay', 37, 31], ['hay', 41, 31],
        ['garden', 6.4, 28], ['garden', 10.1, 28], ['garden', 13.8, 28],
        ['garden', 6.4, 31], ['garden', 10.1, 31], ['garden', 13.8, 31], ['tree', 2.8, 29],
        ['tree', 17.1, 32.7], ['tree', 17, 3.2], ['shrine', 24, 33.7, 0, 1, 'Shrine of the Turning Year'],
        ['flowers', 25.1, 35.1], ['boulder', 47, 34.2], ['pine', 47.1, 18], ['pine', 2.8, 23],
      ]);
      npc(6, 'Perrin Oathearth', 7, 9.8);
      npc(10, 'Gwen Thatch', 12, 26.3);
      npc(9, 'Keeper Hawthorn', 31.5, 20.2);
    },
  },
  {
    key: 'lanternwake-fair', name: 'Lanternwake Fair', category: 'Towns', w: 49, h: 35,
    description: 'A village festival laid out around a dance green and a stage, with stalls and a games lane.',
    build({ level, room, surface, door, put, npc }) {
      level('Festival grounds');
      surface(1, 1, 47, 33, 'grass');
      surface(1, 15, 47, 5, 'dirt');
      surface(20, 18, 5, 16, 'dirt');
      surface(13, 3, 23, 12, 'field');
      surface(17, 3, 15, 4, 'oak');
      surface(19, 9, 11, 6, 'walnut');
      surface(6, 23, 12, 8, 'field');
      surface(33, 22, 12, 9, 'gravel');
      name(room(39, 3, 7, 8, 'oak'), 'Judges’ pavilion');
      door(42.5, 11, 0, 2.2);
      furnish(put, [
        ['drums', 28.5, 5], ['harp', 20, 4.8, 20], ['cushion', 24.5, 4.8], ['lute', 24.3, 4.7, 33],
        ['post', 17.5, 6.3], ['post', 31.5, 6.3], ['lantern', 17.5, 6.3], ['lantern', 31.5, 6.3],
        ['dance-floor', 24.5, 12, 0, 1.45], ['bench', 15, 10, 90], ['bench', 15, 13, 90],
        ['bench', 34, 10, 90], ['bench', 34, 13, 90], ['flowers', 17, 14.2], ['flowers', 32, 14.2],
        ['market-stall', 6.2, 6, 90, 1, 'Festival ribbons'], ['cloth', 8.4, 6, 90],
        ['market-stall', 6.2, 11, 90, 1, 'Hot pies'], ['table', 9.1, 11, 90, 0.8],
        ['pie', 9.1, 10.2], ['bread', 9.1, 11.5], ['market-stall', 6.2, 14.8, 180, 0.9],
        ['market-stall', 44.6, 15.9, 270], ['keg', 41.7, 15.3], ['keg', 40.3, 16.2],
        ['desk', 42.5, 5.5], ['quill', 43.1, 5.5], ['high-chair', 42.5, 4.1], ['bench', 42.5, 9],
        ['picnic-table', 9.3, 24.8], ['picnic-table', 14.8, 25.8, 90], ['picnic-table', 9.6, 28.8],
        ['feast', 9.3, 24.8], ['bread', 14.8, 25.3], ['cheese', 9, 28.8], ['bottles', 10.3, 28.8],
        ['card-table', 36, 24.8], ['card-table', 41.5, 24.8], ['dice', 36, 24.8], ['chess', 41.5, 24.8],
        ['stool', 36, 23.1], ['stool', 36, 26.5], ['stool', 41.5, 23.1], ['stool', 41.5, 26.5],
        ['bench', 38.7, 29.5], ['market-stall', 29, 25.6, 90, 1, 'Raffle booth'], ['cart', 30.5, 31.3, 70],
        ['tree', 3.1, 3.1], ['tree', 3.3, 29.4], ['tree', 45.5, 31.3], ['shrub', 46.5, 12.5],
        ['campfire', 27.6, 33], ['post', 19.4, 30.5], ['post', 25.6, 30.5], ['lantern', 19.4, 30.5],
        ['lantern', 25.6, 30.5], ['flowers', 4.5, 22], ['flowers', 45.7, 20.8],
      ]);
      npc(11, 'Merewick Larksong', 25.9, 5.2);
      npc(6, 'Anise Caraway', 8.9, 8.9);
      npc(13, 'Raffle-master Odo', 27, 25.6);
    },
  },
  {
    key: 'larkspan-locks', name: 'Larkspan Locks', category: 'Towns', w: 54, h: 37,
    description: 'A canal ward with two crossings, a stone lock, quay workshops and canalside gardens.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Canal ward');
      surface(1, 1, 52, 35, 'water');
      surface(1, 1, 18, 35, 'cobble');
      surface(30, 1, 23, 35, 'cobble');
      surface(19, 1, 1, 35, 'stone');
      surface(29, 1, 1, 35, 'stone');
      surface(20, 14, 1, 8, 'stone');
      surface(28, 14, 1, 8, 'stone');
      surface(18, 7, 13, 3, 'ash');
      surface(18, 28, 13, 4, 'stone');
      surface(1, 13, 15, 9, 'grass');
      surface(34, 13, 19, 8, 'grass');
      surface(2, 31, 12, 5, 'brick');
      surface(36, 29, 17, 4, 'brick');
      wall(20, 14, 23.3, 14);
      wall(25.7, 14, 29, 14);
      wall(20, 22, 23.3, 22);
      wall(25.7, 22, 29, 22);
      door(24.5, 14, 0, 2.4);
      door(24.5, 22, 0, 2.4);
      name(room(3, 3, 10, 8, 'oak'), 'Lockkeeper’s office');
      name(room(4, 24, 11, 6, 'ash'), 'Canvas shop');
      name(room(36, 3, 13, 7, 'tile'), 'Canal coffee house');
      name(room(39, 23, 10, 5, 'oak'), 'Bridge toll office');
      for (const [x, y] of [[9, 11], [10, 30], [43, 10], [44, 28]]) door(x, y, 0, 2.2);
      window(7, 3);
      window(46, 3);
      furnish(put, [
        ['desk', 6.2, 5], ['scroll', 6.2, 5], ['chair', 6.2, 6.6], ['bookcase', 11.1, 4.2],
        ['bench', 11, 9.2], ['barrel', 4.4, 9.3], ['brazier', 17.5, 11.5], ['brazier', 31.5, 11.5],
        ['post', 20.6, 15.4], ['post', 28.5, 15.4], ['chain', 20.6, 15.7], ['post', 20.6, 20.5],
        ['post', 28.5, 20.5], ['rope', 28.6, 20.5], ['rowboat', 24.4, 18.2, 12, 1, 'Lock punt'],
        ['rowboat', 23, 4.2, 20], ['rowboat', 25.9, 34, 90], ['rowboat', 25, 25.2, 90],
        ['railing', 22.5, 7.1, 0, 1.7], ['railing', 27.2, 9.9, 0, 1.4], ['brazier', 17.4, 33.2],
        ['brazier', 31.6, 33.2], ['tree', 5, 16.8], ['pond', 9.8, 17.9], ['bench', 9.8, 15.2],
        ['flowers', 13.5, 15.2], ['hedge', 10, 21], ['plant', 14.1, 20.6], ['loom', 6.4, 26.1],
        ['workbench', 11.8, 25.7], ['rope', 12.5, 25.7], ['cloth', 12.9, 28.5], ['crate', 5.1, 28.8],
        ['bar', 40, 5], ['teapot', 41, 5], ['sack', 37.4, 8.5], ['tea-table', 46, 5.3],
        ['chair', 47.7, 5.3, 90], ['tea-table', 46, 7.9], ['chair', 47.7, 7.9, 90],
        ['fountain', 43, 16.9], ['bench', 39.1, 17, 90], ['bench', 47, 17, 90], ['tree', 50, 15.3],
        ['tree', 36.4, 18.5], ['hedge', 49.5, 20], ['flowers', 38.3, 14.4],
        ['desk', 42, 24.3], ['coins', 42.7, 24.3], ['strongbox', 47.6, 24.2], ['bench', 46.9, 26.7],
        ['cart', 34.1, 27.2, 35], ['crate', 35.4, 22.1], ['barrel', 32.4, 22.1], ['barrel', 32.4, 23.6],
      ]);
      npc(5, 'Fen Rill', 10.3, 7.7);
      npc(13, 'Tavi Sedge', 43.2, 6.6);
      npc(2, 'Warden Vale', 44.1, 24.9);
    },
  },
  {
    key: 'red-cairn-gate', name: 'Red Cairn Gate', category: 'Towns', w: 48, h: 38,
    description: 'A walled city approach with a gate tunnel, watch posts, a wagon yard and a second route through the wicket.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Gate and outer approach');
      surface(1, 1, 46, 36, 'grass');
      surface(1, 1, 46, 19, 'cobble');
      surface(1, 20, 46, 3, 'stone');
      surface(19, 1, 10, 36, 'brick');
      surface(5, 26, 14, 9, 'gravel');
      surface(33, 25, 12, 10, 'dirt');
      surface(5, 15, 14, 5, 'gravel');
      surface(30, 15, 13, 5, 'gravel');
      surface(5, 19, 3, 6, 'cobble');
      name(room(12, 17, 7, 8, 'stone'), 'West gate tower');
      name(room(29, 17, 7, 8, 'stone'), 'East gate tower');
      name(room(4, 3, 12, 9, 'oak'), 'City watch ready room');
      name(room(33, 3, 11, 9, 'ash'), 'Freight inspector');
      for (const y of [20, 23]) {
        wall(1.3, y, 5, y);
        wall(8, y, 12, y);
        wall(36, y, 46.7, y);
      }
      door(6.5, 20, 0, 3);
      door(15.6, 17);
      door(32.4, 17);
      door(19, 21.5, 90, 1.9);
      door(29, 21.5, 90, 1.9);
      door(10, 12, 0, 2.5);
      door(38.5, 12, 0, 2.5);
      window(9, 3, 0, 2.7);
      window(38.5, 3, 0, 2.7);
      furnish(put, [
        ['statue', 20.2, 24.1, 180], ['statue', 27.8, 24.1, 180], ['post', 20.2, 19],
        ['post', 27.8, 19], ['lantern', 20.2, 19], ['lantern', 27.8, 19], ['brazier', 20.1, 27.2],
        ['brazier', 27.9, 27.2], ['bench', 14.9, 23.7], ['desk', 14.7, 19], ['scroll', 14.7, 19],
        ['chest', 17.3, 23.7], ['desk', 32.4, 19.2], ['book', 32.4, 19.2], ['barrel', 34.7, 23.6],
        ['long-table', 9.4, 7.9], ['book', 8.5, 7.9], ['candles', 10.5, 7.9],
        ['bench', 9.4, 6.2], ['bench', 9.4, 9.6], ['hearth', 7.3, 4.3], ['cot', 14.7, 5.3],
        ['chest', 14.5, 9], ['writing-desk', 36.3, 5.5], ['scales', 37.1, 5.5],
        ['crate', 42.3, 4.4], ['crate', 42.6, 6.1], ['strongbox', 42.6, 8.2], ['bench', 35.8, 10.5],
        ['cart', 11.8, 29.7, 90, 1.5, 'Freight waiting to clear customs'], ['sack', 7.7, 28],
        ['barrel', 8.5, 30.7], ['trough', 15.5, 32.6], ['hay', 8, 33.4], ['post', 17.5, 28.4],
        ['trough', 40.9, 30], ['cart', 36, 31.7, -22], ['hay', 41.8, 32.5], ['campfire', 44.3, 26.8],
        ['bench', 43.5, 29.1], ['tree', 3, 32.8], ['pine', 45.4, 33.7], ['tree', 3.4, 14.6],
        ['tree', 43.8, 16.5], ['well', 35, 14.7], ['shrub', 28.4, 34],
      ]);
      npc(2, 'Captain Varda Slate', 24.3, 17.9);
      npc(14, 'Bram of the Wicket', 6.4, 24.5);
      npc(13, 'Jory Wheelwright', 12.2, 32.5);
    },
  },
  {
    key: 'kestrels-rest', name: 'Kestrel’s Rest', category: 'Towns', w: 48, h: 40,
    description: 'A sandstone caravanserai with shaded quarters, stables, a receiving yard and a palm-fringed spring.',
    build({ level, room, surface, trail, oval, wall, door, window, put, npc }) {
      level('Caravanserai and spring');
      surface(1, 1, 46, 38, 'dune');
      surface(18, 1, 12, 38, 'sand');
      surface(5, 5, 38, 25, 'sand');
      surface(15, 11, 18, 17, 'tile');
      surface(20, 14, 8, 7, 'clay');
      oval('grass', 39.5, 34.1, 5.5, 3.8);
      trail('sand', 2.6, [[28.7, 32], [31.8, 33.2], [34, 32.7], [36.4, 32.4]]);
      name(room(5, 5, 10, 10, 'tile'), 'Brokers’ hall');
      name(room(5, 15, 10, 13, 'oak'), 'Travel quarters');
      name(room(33, 5, 10, 10, 'oak'), 'Caravan stores');
      name(room(33, 15, 10, 13, 'clay'), 'Stables');
      for (const [x, y] of [[15, 10], [15, 22], [33, 10], [33, 22]]) door(x, y, 90, 2.3);
      door(10, 15, 0, 2);
      door(38, 15, 0, 3);
      window(9, 5, 0, 2);
      window(39, 5, 0, 2);
      wall(15, 5, 20, 5);
      wall(28, 5, 33, 5);
      wall(15, 28, 19, 28);
      wall(29, 28, 33, 28);
      furnish(put, [
        ['bar', 10.5, 8], ['scales', 9.4, 8], ['scroll', 11.9, 8], ['strongbox', 6.5, 7],
        ['round-rug', 10.2, 11.5, 0, 1.3], ['tea-table', 10.2, 11.5], ['teapot', 10.2, 11.5],
        ['cushion', 10.2, 13], ['cushion', 10.2, 10.1], ['cushion', 8.5, 11.6], ['cushion', 11.9, 11.6],
        ['cot', 6.9, 18.4], ['cot', 6.9, 22.4], ['cot', 6.9, 25.9], ['wardrobe', 11.9, 26.8],
        ['chest', 9.2, 26.8], ['bench', 12, 17.2], ['rug', 11.4, 22.2, 90, 1.08],
        ['crate', 35.2, 6.5], ['crate', 36.6, 6.5], ['crate', 38.2, 6.5], ['spices', 40.4, 6.5],
        ['sack', 41.3, 8.3], ['sack', 41.3, 9.7], ['cloth', 40.7, 11.7], ['cart', 36.6, 12.5, 90],
        ['railing', 40, 19, 0, 1.7], ['railing', 40, 23.4, 0, 1.7], ['hay', 40.9, 17.5],
        ['hay', 40.9, 21.6], ['hay', 40.9, 25.9], ['trough', 37.2, 17.3], ['trough', 38.4, 26.4],
        ['sack', 34.5, 16.7], ['rope', 35.9, 24.6], ['well', 24, 17.5, 0, 1.1, 'Cistern of the Kestrel'],
        ['palm', 20.8, 15], ['palm', 27.2, 15], ['palm', 20.8, 20], ['palm', 27.2, 20],
        ['bench', 19.2, 17.5, 90], ['bench', 28.8, 17.5, 90], ['cart', 18.6, 24.7, 87],
        ['cart', 29.4, 24.7, 95], ['brazier', 19.6, 6.3], ['brazier', 28.4, 6.3],
        ['post', 19.3, 29], ['post', 28.7, 29], ['lantern', 19.3, 29], ['lantern', 28.7, 29],
        ['pond', 39, 34, -8, 1.4, 'Sweetwater Spring'], ['palm', 35.3, 32], ['palm', 42.6, 35],
        ['palm', 43.1, 31], ['boulder', 32.2, 34.5], ['shrub', 44.7, 34], ['boulder', 4.4, 34.5],
      ]);
      npc(13, 'Jesra Silkroad', 10.9, 6.3);
      npc(14, 'Saff the Farwalker', 11.5, 21.6);
      npc(10, 'Muja Reedrope', 35.2, 23.6);
    },
  },
  {
    key: 'coppervein-quarry', name: 'Coppervein Quarry', category: 'Towns', w: 55, h: 39,
    description: 'A quarry hamlet with a stepped excavation, a haul road, a cutting shed and a weigh house.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Quarry and works');
      surface(1, 1, 53, 37, 'field');
      surface(21, 4, 13, 30, 'gravel');
      surface(34, 8, 15, 24, 'stone');
      surface(39, 12, 13, 20, 'moss');
      surface(44, 17, 8, 13, 'clay');
      surface(1, 16, 23, 6, 'dirt');
      surface(22, 18, 17, 5, 'gravel');
      surface(39, 19, 7, 4, 'gravel');
      surface(8, 29, 18, 6, 'gravel');
      wall(34, 8, 49, 8);
      wall(34, 8, 34, 18);
      wall(34, 23, 34, 32);
      wall(34, 32, 52, 32);
      wall(39, 12, 49, 12);
      wall(39, 12, 39, 19);
      wall(39, 23, 39, 29);
      wall(39, 29, 44, 29);
      wall(44, 17, 51, 17);
      wall(44, 17, 44, 19);
      wall(44, 23, 44, 29);
      name(room(4, 4, 13, 10, 'ash'), 'Masons’ cutting shed');
      name(room(4, 24, 11, 9, 'oak'), 'Weigh house');
      door(10, 14, 0, 3);
      door(10, 24, 0, 2.4);
      window(8, 4, 0, 2);
      window(9, 33, 0, 2);
      furnish(put, [
        ['workbench', 7.5, 6.2], ['grindstone', 12.5, 6.2], ['anvil', 15, 7.4],
        ['workbench', 12.3, 10], ['crate', 5.8, 11.5], ['barrel', 15.2, 11.5], ['sack', 7.5, 11.5],
        ['writing-desk', 8.8, 27.5], ['scales', 8.1, 27.5], ['scroll', 9.5, 27.6],
        ['bookcase', 13, 28.2, 90], ['strongbox', 12.9, 31.2], ['bench', 7, 31.5],
        ['cart', 16.8, 19.5, 93], ['barrel', 17.3, 26.2], ['crate', 20.4, 25.3],
        ['cart', 27.3, 16.6, 83, 1.25, 'Stone haul wagon'], ['cart', 29.3, 28.1, 26],
        ['rubble', 26.1, 25.1], ['boulder', 31.1, 24.2], ['rubble', 24.1, 28.3],
        ['boulder', 26, 31.6], ['rubble', 18.7, 31.6], ['boulder', 20.8, 32.5],
        ['boulder', 25.7, 7.6], ['rubble', 27.9, 9.3], ['rubble', 31, 11.4], ['boulder', 24, 13.1],
        ['post', 35.5, 18.5], ['post', 35.5, 22.5], ['lantern', 35.5, 18.5], ['lantern', 35.5, 22.5],
        ['rubble', 36.4, 14], ['rubble', 36.6, 26.8], ['boulder', 47.4, 14.5],
        ['crystals', 49.4, 19.1, 10, 1.3, 'Exposed copper seam'], ['crystals', 50.1, 21.1, -8],
        ['rubble', 49.6, 23], ['boulder', 47.1, 26.7], ['rubble', 49.8, 28.5],
        ['ladder', 41.2, 16.1, 90], ['crate', 41.9, 25.7], ['rope', 42.5, 26.7],
        ['pine', 18.8, 2.5], ['pine', 20.5, 6], ['pine', 3.5, 35.9], ['pine', 51.2, 5.3],
        ['pine', 50.8, 35.2], ['pine', 47.3, 35.5], ['well', 18.5, 14.6], ['bench', 23.6, 34],
      ]);
      npc(10, 'Stonewright Petra', 10.2, 7.8);
      npc(13, 'Tolliver Weight', 10, 29.2);
      npc(14, 'Jessa Flint', 46.7, 23.3);
    },
  },
  {
    key: 'bellfounders-row', name: 'Bellfounders’ Row', category: 'Towns', w: 54, h: 37,
    description: 'A guild ward with limewashed courtyards, a bell foundry, shops and a public cloister garden.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Guild ward');
      surface(1, 1, 52, 35, 'stone');
      surface(1, 13, 52, 8, 'cobble');
      surface(22, 1, 7, 35, 'cobble');
      surface(3, 24, 17, 10, 'tile');
      surface(31, 23, 20, 12, 'grass');
      surface(31, 28, 20, 3, 'sand');
      surface(39, 23, 4, 12, 'sand');
      name(room(3, 3, 9, 9, 'oak'), 'Ropemaker');
      name(room(12, 3, 9, 9, 'tile'), 'Bellwright’s shop');
      name(room(31, 3, 11, 9, 'brick'), 'Bell foundry');
      name(room(42, 3, 9, 9, 'ash'), 'Mould and pattern store');
      for (const x of [7.7, 17, 36.5, 47]) {
        door(x, 12, 0, 2.1);
        window(x, 3, 0, 2.3);
      }
      door(42, 7.7, 90);
      wall(3, 24, 9, 24);
      wall(14, 24, 20, 24);
      wall(3, 24, 3, 34);
      wall(3, 34, 20, 34);
      wall(20, 24, 20, 28);
      wall(20, 31, 20, 34);
      wall(31, 23, 38.5, 23);
      wall(43.5, 23, 51, 23);
      wall(51, 23, 51, 35);
      wall(31, 35, 51, 35);
      furnish(put, [
        ['workbench', 6.4, 5.2], ['rope', 5.6, 5.2], ['rope', 7, 5.2], ['loom', 9.8, 8.1, 90],
        ['crate', 4.6, 9.3], ['sack', 10, 10.6], ['bar', 16.6, 6], ['strongbox', 19.4, 4.2],
        ['scales', 17.4, 6], ['statue', 19.2, 9.5], ['bench', 13.3, 8.4, 90],
        ['forge', 34.3, 5], ['bellows', 32.5, 5.3], ['grindstone', 38.8, 5], ['anvil', 36.8, 7.4],
        ['workbench', 33.4, 10], ['bucket', 39.7, 10], ['crate', 44, 4.5], ['crate', 45.5, 4.5],
        ['crate', 47, 4.5], ['workbench', 48.5, 6.5], ['crate', 49.5, 10.5], ['barrel', 44, 10.5],
        ['fountain', 25.6, 17, 0, 1.25, 'Four Founders Fountain'], ['bench', 25.6, 12.6],
        ['bench', 25.6, 21.4], ['cart', 45.8, 17, 90], ['market-stall', 12.8, 17, 90],
        ['scales', 13.3, 17], ['barrel', 31.2, 14.8], ['crate', 33, 15.5],
        ['picnic-table', 7, 27.5, 90], ['picnic-table', 16.4, 27.5, 90], ['picnic-table', 11.5, 31],
        ['bread', 7, 27.5], ['teapot', 16.4, 27.5], ['flowers', 5.5, 33], ['flowers', 17.5, 33],
        ['tree', 34.6, 25.8], ['tree', 47.5, 25.8], ['tree', 34.6, 32.8], ['tree', 47.5, 32.8],
        ['bench', 38.3, 32.7, 90], ['bench', 43.7, 32.7, 90], ['shrine', 41, 33.6, 0, 1, 'Wayside bell shrine'],
        ['statue', 41, 25, 180], ['flowers', 44.4, 28.1], ['flowers', 37.2, 28.1],
      ]);
      npc(10, 'Master Iona Bronze', 39.2, 7.6);
      npc(13, 'Corin Ropespin', 6.7, 7.4);
      npc(9, 'Brother Ferrin', 41.1, 30.9);
    },
  },
];
