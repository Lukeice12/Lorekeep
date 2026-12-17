import { towns } from './settlements-towns.mjs';
import { name, furnish } from './settlements-pieces.mjs';

const interiors = [
  {
    key: 'sunspoke-sanctuary', name: 'Sunspoke Sanctuary', category: 'Interiors', w: 34, h: 26, floors: 2,
    description: 'A sunlit temple with a processional nave, vestries and a connected burial crypt.',
    build({ level, room, surface, door, window, put, npc, stair }) {
      level('Sanctuary');
      name(room(9, 3, 16, 20, 'marble'), 'Nave of the Rising Sun');
      name(room(2, 5, 7, 8, 'tile'), 'Vestry');
      name(room(25, 5, 7, 8, 'walnut'), 'Reliquary');
      name(room(2, 15, 7, 5, 'stone'), 'Pilgrims’ chapel');
      name(room(25, 15, 7, 5, 'stone'), 'Stair to the crypt');
      surface(12, 3.5, 10, 4.5, 'tile');
      surface(14.75, 8, 4.5, 14.5, 'sand');
      surface(14, 23, 6, 2, 'stone');
      door(17, 23, 0, 3.2);
      for (const x of [9, 25]) {
        door(x, 9.5, 90, 2);
        door(x, 17.5, 90, 2);
        window(x, 21.4, 90, 1.7);
      }
      for (const x of [12, 17, 22]) window(x, 3, 0, 2.2);
      furnish(put, [
        ['altar', 17, 5.2, 0, 1.35, 'Altar of First Light'], ['candelabra', 17, 5.2], ['lectern', 20.8, 6.6],
        ['statue', 12, 4.9], ['statue', 22, 4.9], ['font', 17, 20.1], ['mosaic', 17, 9.8, 0, 1.19],
        ['wardrobe', 5.4, 6.2], ['dresser', 4.1, 11.6], ['washbasin', 7.3, 11.6],
        ['bookcase', 28.5, 6.2], ['chest', 30.3, 9.2], ['side-table', 28, 11.4], ['urn', 29.7, 11.4],
        ['shrine', 5.5, 16], ['offering', 5.5, 16.3], ['bench', 5.5, 19.1], ['brazier', 26.4, 19],
      ]);
      for (const x of [12, 22]) {
        for (const y of [10.5, 12.5, 14.5, 16.5, 18.5]) put('pew', x, y);
        put('column', x, 8.5);
        put('column', x, 20.6);
      }
      stair('stairs', 29.5, 17.8, 90, 1);
      npc(9, 'Cantor Solenne', 17, 7.5);
      level('Crypt of the Dawnkeepers');
      name(room(7, 6, 20, 12, 'stone'), 'Crypt of the Dawnkeepers');
      name(room(27, 15, 5, 5, 'stone'), 'Stair landing');
      name(room(2, 10, 5, 8, 'moss'), 'Ossuary');
      door(27, 16, 90);
      door(7, 14, 90);
      stair('stairs', 29.5, 17.8, -90, 0);
      furnish(put, [
        ['sarcophagus', 11, 9.5], ['sarcophagus', 17, 9.5], ['sarcophagus', 23, 9.5],
        ['sarcophagus', 11, 15.4], ['sarcophagus', 17, 15.4], ['sarcophagus', 23, 15.4],
        ['brazier', 8.5, 12.7], ['brazier', 25.5, 12.7], ['mosaic', 17, 12.6],
        ['urn', 3.2, 11.4], ['urn', 4.3, 11.4], ['urn', 5.4, 11.4], ['bones', 3.6, 16.5], ['web', 5.5, 16.5],
      ]);
    },
  },
  {
    key: 'blue-poppy-apothecary', name: 'Blue Poppy Apothecary', category: 'Interiors', w: 29, h: 22,
    description: 'A potion shop with a consulting nook, a back-room still and a garden for medicinal herbs.',
    build({ level, room, surface, door, window, put, npc }) {
      level('Apothecary');
      name(room(2, 4, 13, 14, 'tile'), 'Sales floor');
      name(room(15, 4, 11, 8, 'ash'), 'Distilling room');
      name(room(15, 12, 6, 6, 'oak'), 'Consulting room');
      name(room(21, 12, 5, 6, 'brick'), 'Drying room');
      surface(15, 1, 11, 3, 'field');
      surface(7, 18, 3, 3, 'cobble');
      door(8.5, 18, 0, 2.4);
      door(15, 8.1, 90);
      door(15, 15.1, 90);
      door(23.5, 12);
      door(20.5, 4);
      window(5.5, 18, 0, 2.2);
      window(11.5, 18, 0, 2.2);
      window(17.5, 4);
      furnish(put, [
        ['bar', 8.4, 8.5], ['scales', 6.6, 8.5], ['potions', 8.2, 8.5], ['book', 10, 8.5],
        ['pantry', 5.2, 5.3], ['pantry', 8.5, 5.3], ['pantry', 11.8, 5.3],
        ['bookcase', 3.2, 10.1, 90], ['table', 5.8, 13.5], ['potions', 5.2, 13.4], ['herbs', 6.6, 13.5],
        ['plant', 3.4, 16.6], ['plant', 13.5, 16.4], ['mat', 8.5, 16.9], ['bench', 12.8, 12.5, 90],
        ['alchemy', 17.4, 6.2], ['potions', 18, 6.2], ['cauldron', 23.8, 7.1, 0, 1.13],
        ['bucket', 24.9, 8.8], ['sink', 24, 5.1], ['pantry', 17.1, 10.9], ['table', 21.3, 10.3, 0, 0.9],
        ['herbs', 20.7, 10.3], ['potions', 21.9, 10.3], ['desk', 18.5, 14], ['quill', 18.1, 14],
        ['chair', 18.5, 15.4], ['screen', 18.5, 17.1], ['wardrobe', 24.5, 16.9], ['herbs', 22.1, 15.6, 90],
        ['herbs', 24.5, 14.7], ['sack', 22, 16.8], ['garden', 17.1, 2.4], ['garden', 24, 2.4],
      ]);
      npc(4, 'Selka Feverfew', 8.4, 6.9);
    },
  },
  {
    key: 'soot-and-spoke-smithy', name: 'Soot & Spoke Smithy', category: 'Interiors', w: 32, h: 23,
    description: 'A working forge with a fitting counter, an open yard and a separate coal shed.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Forge and yard');
      name(room(4, 3, 13, 15, 'brick'), 'Forge floor');
      name(room(17, 3, 11, 8, 'ash'), 'Fitting room');
      name(room(23, 11, 5, 7, 'oak'), 'Coal store');
      surface(17, 11, 6, 7, 'gravel');
      surface(2, 18, 28, 4, 'dirt');
      wall(17, 18, 18.5, 18);
      wall(22, 18, 23, 18);
      door(10, 18, 0, 3);
      door(17, 7, 90, 2.1);
      door(20.2, 11, 0, 2.3);
      door(23, 15, 90);
      window(8, 3, 0, 2.3);
      window(13.5, 3, 0, 2.3);
      window(24.4, 3, 0, 2.3);
      furnish(put, [
        ['forge', 8.2, 5.6, 0, 1.36], ['bellows', 5.6, 5.9, 25], ['bucket', 11, 5.6],
        ['anvil', 9.1, 9.1, 22, 1.13], ['grindstone', 13.7, 7.9],
        ['workbench', 13.7, 11.1], ['woodpile', 5.8, 10.3, 90], ['workbench', 7.2, 13.5],
        ['stool', 7.2, 15.4], ['barrel', 15.4, 15.8], ['crate', 13.8, 15.8], ['bucket', 5.5, 16.6],
        ['long-table', 22.3, 5.4], ['scales', 20.8, 5.4], ['scroll', 23.4, 5.4], ['bench', 22.5, 9.2],
        ['screen', 25.7, 8.8, 90], ['mat', 26.6, 8.7, 90], ['luggage', 26.9, 4.4],
        ['sack', 24.1, 12.1], ['sack', 25.6, 12.1], ['sack', 26.7, 12.6], ['woodpile', 26.7, 16, 90],
        ['cart', 20, 14.5], ['trough', 12.2, 20.2], ['crate', 16.8, 19.8], ['bench', 24.7, 20.2],
        ['barrel', 27.1, 20.1], ['post', 4, 19.4], ['lantern', 4, 19.4],
      ]);
      npc(10, 'Thora Cinderspoke', 11.1, 9.4);
      npc(13, 'Edrin Farrier', 23.3, 7.4);
    },
  },
  {
    key: 'mothlight-theatre', name: 'The Mothlight Theatre', category: 'Interiors', w: 38, h: 30,
    description: 'A proscenium theatre with side aisles, dressing rooms, a scenery workshop and a box office.',
    build({ level, room, surface, door, window, put, npc }) {
      level('Theatre');
      name(room(8, 10, 22, 13, 'walnut'), 'Auditorium');
      name(room(8, 23, 22, 5, 'tile'), 'Foyer');
      name(room(8, 2, 22, 8, 'ash'), 'Stage and wings');
      name(room(2, 2, 6, 8, 'oak'), 'Dressing room');
      name(room(30, 2, 6, 8, 'oak'), 'Scene workshop');
      name(room(30, 23, 6, 5, 'oak'), 'Box office');
      surface(11, 3.5, 16, 6.25, 'oak');
      surface(17.7, 11, 2.6, 11.5, 'night');
      door(19, 10, 0, 10);
      door(8, 6.1, 90);
      door(30, 6.1, 90);
      door(30, 25.5, 90);
      door(19, 28, 0, 3.8);
      door(12.1, 23, 0, 2.2);
      door(25.9, 23, 0, 2.2);
      window(11.7, 28, 0, 1.8);
      window(26.3, 28, 0, 1.8);
      window(33, 28, 0, 1.8);
      furnish(put, [
        ['column', 12.7, 9.1], ['column', 25.3, 9.1], ['screen', 10.3, 6.4, 90], ['screen', 27.7, 6.4, 90],
        ['piano', 15, 6.2, -15], ['harp', 23.5, 5.7, 18], ['drums', 25.4, 4.1],
        ['lute', 17.3, 6.8, 20], ['candelabra', 18, 8.6], ['candelabra', 20, 8.6],
        ['plant', 9.2, 21.5], ['plant', 28.8, 21.5], ['chandelier', 19, 15.4],
        ['vanity', 4.6, 3.5], ['chair', 4.6, 5], ['screen', 4, 6.9], ['wardrobe', 4.5, 8.8],
        ['workbench', 33.2, 3.7], ['easel', 33, 6.6, -20], ['crate', 34.6, 8.7], ['woodpile', 31.7, 8.7],
        ['desk', 33, 25.1], ['quill', 32.6, 25.1], ['coins', 33.6, 25.1], ['strongbox', 34.7, 26.8],
        ['runner', 19, 25.6, 90, 1.7], ['bench', 10.5, 26.5], ['bench', 27.5, 27],
        ['floor-lamp', 14.2, 26.5], ['floor-lamp', 23.8, 26.5], ['flowers', 15.5, 24.2], ['flowers', 22.5, 24.2],
      ]);
      for (const y of [12.4, 14.5, 16.6, 18.7, 20.8])
        for (const x of [11.8, 13.4, 15, 16.6, 21.4, 23, 24.6, 26.2]) put('high-chair', x, y, 180);
      npc(11, 'Merris Mothwing', 20.2, 6.3);
      npc(13, 'Pym Tallticket', 33, 26.6);
    },
  },
  {
    key: 'hearthspring-baths', name: 'Hearthspring Baths', category: 'Interiors', w: 38, h: 28,
    description: 'Public baths with a lap pool, hot and cold rooms, changing rooms and a working boiler.',
    build({ level, room, surface, door, window, put, npc }) {
      level('Baths');
      name(room(11, 4, 16, 17, 'tile'), 'Great pool hall');
      name(room(11, 21, 16, 5, 'marble'), 'Reception');
      name(room(3, 4, 8, 8, 'brick'), 'Hot plunge');
      name(room(3, 12, 8, 9, 'sand'), 'West changing room');
      name(room(27, 4, 8, 8, 'night'), 'Cold plunge');
      name(room(27, 12, 8, 5, 'brick'), 'Boiler room');
      name(room(27, 17, 8, 9, 'sand'), 'East changing room');
      surface(14.2, 6, 9.6, 11, 'marble');
      surface(14.75, 6.55, 8.5, 9.9, 'water');
      surface(4.5, 5.5, 4.8, 3.3, 'water');
      surface(28.6, 5.5, 4.8, 3.3, 'water');
      for (const [x, y] of [[11, 9.8], [11, 18.9], [27, 9.8], [27, 14.5], [27, 19.2], [27, 23.4]])
        door(x, y, 90, 1.85);
      door(19, 21, 0, 3);
      door(19, 26, 0, 3);
      door(31, 12);
      door(7, 12);
      for (const x of [7, 15, 19, 23, 31]) window(x, 4, 0, 2.15);
      furnish(put, [
        ['railing', 16.4, 16.4, 0, 0.85], ['railing', 21.6, 16.4, 0, 0.85], ['stairs', 19, 16.9, 0, 0.78],
        ['bench', 12.5, 12, 90], ['bench', 25.5, 12, 90], ['palm', 12.7, 5.6], ['palm', 25.3, 5.6],
        ['plant', 12.7, 17.45], ['plant', 25.4, 17.4], ['chandelier', 19, 10.9, 0, 1.3],
        ['brazier', 4.2, 10.3], ['bucket', 9.7, 11.05], ['stairs', 7, 9, 0, 0.62], ['stairs', 31, 9, 0, 0.62],
        ['washbasin', 33.4, 10.5], ['forge', 30.1, 14.6, 0, 0.9, 'Copper bath boiler'],
        ['woodpile', 33.2, 13.1], ['bucket', 33.4, 16], ['grate', 31.9, 15.8, 0, 0.78],
        ['wardrobe', 5, 13.4], ['bench', 6.9, 15.6], ['screen', 5.4, 17.8, 90], ['bath', 8.1, 19.1],
        ['basket', 4.2, 19.5], ['wardrobe', 31.7, 18.1], ['bench', 33.3, 20.7, 90],
        ['screen', 31.9, 23.9, 90], ['basket', 33.9, 24.8], ['washbasin', 29, 24.6],
        ['desk', 14.1, 23.3, 90], ['coins', 14.1, 23.8], ['bench', 23.1, 24.3], ['plant', 25.2, 25],
      ]);
      npc(13, 'Ada Steamwell', 12.4, 23.5);
      npc(10, 'Boilerhand Kell', 32.4, 14.5);
    },
  },
  {
    key: 'ledgerhall-bank', name: 'Ledgerhall Bank', category: 'Interiors', w: 32, h: 26, floors: 2,
    description: 'A counting house with a public queue, a manager’s office and locked vaults below.',
    build({ level, room, surface, door, window, put, npc, stair }) {
      level('Counting house');
      name(room(3, 7, 18, 16, 'marble'), 'Public counting hall');
      name(room(3, 2, 18, 5, 'oak'), 'Bookkeeping office');
      name(room(21, 2, 8, 8, 'walnut'), 'Manager’s office');
      name(room(21, 10, 8, 7, 'tile'), 'Private interview room');
      name(room(21, 17, 8, 6, 'stone'), 'Guard post and vault stair');
      surface(10, 23, 4, 2, 'stone');
      door(12, 23, 0, 3);
      door(12, 7, 0, 2.2);
      door(21, 5.5, 90);
      door(21, 13.5, 90);
      door(21, 20, 90);
      window(7, 23, 0, 2.2);
      window(17, 23, 0, 2.2);
      window(25, 2, 0, 2.4);
      furnish(put, [
        ['bar', 8, 12.2, 0, 1.5], ['bar', 15.8, 12.2, 0, 1.5], ['scales', 8.3, 12.2], ['scales', 15.7, 12.2],
        ['scroll', 5.8, 12.2], ['coins', 10.3, 12.2], ['quill', 14, 12.2], ['book', 17.9, 12.2],
        ['railing', 12, 16.9, 90, 1.65], ['bench', 5.3, 19.4, 90], ['bench', 18.7, 19.4, 90],
        ['plant', 5.2, 21.7], ['plant', 18.8, 21.7], ['mosaic', 12, 20.8],
        ['desk', 7.1, 4], ['quill', 7.1, 4], ['chair', 7.1, 5.5], ['desk', 16.9, 4], ['book', 16.9, 4],
        ['chair', 16.9, 5.5], ['bookcase', 12, 2.9], ['bookcase', 4.1, 4.8, 90],
        ['desk', 25, 5.4], ['book', 25, 5.4], ['high-chair', 25, 3.9], ['chair', 25, 7.2], ['strongbox', 27.7, 8.6],
        ['sofa', 25, 11.5], ['tea-table', 25, 13.4], ['teapot', 25, 13.4], ['armchair', 25, 15.3, 180],
        ['desk', 24.3, 18.3], ['quill', 24.3, 18.3], ['brazier', 27.8, 18.3], ['bench', 23.3, 21.8],
      ]);
      stair('stairs', 27, 20.8, 90, 1);
      npc(13, 'Cashier Mira Kest', 8.2, 10.4);
      npc(2, 'Warden Dorel', 24.7, 20.3);
      level('Bank vaults');
      name(room(6, 8, 15, 4, 'stone'), 'Vault passage');
      name(room(13, 12, 8, 11, 'stone'), 'Guarded stair passage');
      name(room(6, 2, 7, 6, 'brick'), 'Deposit vault');
      name(room(13, 2, 8, 6, 'brick'), 'Bullion vault');
      name(room(6, 12, 7, 7, 'brick'), 'Document vault');
      name(room(21, 17, 8, 6, 'stone'), 'Vault stair');
      door(9.5, 8, 0, 2);
      door(17, 8, 0, 2);
      door(9.5, 12, 0, 2);
      door(17, 12, 0, 2);
      door(21, 20, 90, 2);
      stair('stairs', 27, 20.8, -90, 0);
      furnish(put, [
        ['chest', 8, 3.5], ['chest', 10, 3.5], ['chest', 11.5, 5], ['chest', 7.6, 6.1],
        ['treasure', 15.2, 4], ['treasure', 18.3, 4], ['strongbox', 19.5, 6.2], ['brazier', 15, 6.2],
        ['bookcase', 7.2, 15.2, 90], ['bookcase', 11.8, 15.2, 90], ['desk', 9.5, 17.4], ['scroll', 9.5, 17.4],
        ['brazier', 7.4, 10], ['brazier', 19.8, 10], ['bench', 19.8, 15.7, 90], ['chest', 14.2, 21.5],
        ['bench', 23.3, 21.8], ['brazier', 27.7, 18.4],
      ]);
    },
  },
  {
    key: 'tide-and-quill', name: 'Tide & Quill Surveyors', category: 'Interiors', w: 30, h: 23,
    description: 'A cartographers’ guild with drafting tables, a chart archive and a public commission counter.',
    build({ level, room, door, window, put, npc }) {
      level('Surveyors’ guild');
      name(room(3, 3, 14, 11, 'oak'), 'Drafting studio');
      name(room(17, 3, 10, 11, 'ash'), 'Chart archive');
      name(room(3, 14, 24, 6, 'tile'), 'Public commission hall');
      door(15, 20, 0, 3);
      door(10, 14, 0, 2.4);
      door(22, 14, 0, 2.4);
      door(17, 8.5, 90);
      for (const x of [7, 12, 20, 24]) window(x, 3, 0, 2);
      window(7, 20, 0, 2);
      window(23, 20, 0, 2);
      furnish(put, [
        ['writing-desk', 6.1, 6.2, 0, 1.05, 'Coastal chart in progress'], ['quill', 7.1, 6.2], ['chair', 6.1, 8],
        ['writing-desk', 13.1, 6.2, 0, 1.05, 'Overland survey in progress'], ['quill', 14.1, 6.2], ['chair', 13.1, 8],
        ['writing-desk', 6.1, 11.1], ['chair', 6.1, 12.7], ['globe', 14.6, 11.4], ['easel', 13.1, 11.4, 90],
        ['bookshelf', 19.5, 4.5], ['bookshelf', 24.4, 4.5], ['bookshelf', 25.6, 8.2, 90],
        ['bookshelf', 25.6, 11.9, 90], ['desk', 20.1, 10.4], ['scroll', 19.7, 10.4], ['chair', 20.1, 12],
        ['bar', 9, 16.6], ['scroll', 7.4, 16.6], ['coins', 9.1, 16.6], ['quill', 10.4, 16.6], ['bench', 8, 19],
        ['bench', 21.7, 19], ['plant', 4.3, 18.7], ['plant', 25.7, 18.7], ['mosaic', 15, 17.4],
        ['globe', 19.2, 16.4], ['floor-lamp', 24, 15.2], ['luggage', 25.2, 15.4],
      ]);
      npc(3, 'Surveyor Alia Sands', 10, 6.4);
      npc(5, 'Mate Valen Shoal', 19.3, 17.9);
    },
  },
  {
    key: 'spindle-and-hem', name: 'Spindle & Hem', category: 'Interiors', w: 30, h: 22,
    description: 'A tailor’s shop with a fitting alcove, a textile workshop, a dye room and a drying yard.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Tailor and dyeworks');
      name(room(3, 4, 11, 14, 'walnut'), 'Tailor’s shop');
      name(room(14, 4, 9, 9, 'ash'), 'Weaving studio');
      name(room(14, 13, 9, 5, 'tile'), 'Dye room');
      surface(23, 4, 5, 14, 'clay');
      surface(6, 18, 4, 3, 'cobble');
      wall(23, 4, 28, 4);
      wall(28, 4, 28, 18);
      wall(23, 18, 28, 18);
      door(8, 18, 0, 2.5);
      door(14, 9, 90, 2);
      door(14, 15.5, 90);
      door(18.5, 13, 0, 2);
      door(23, 15.5, 90);
      window(8, 4, 0, 2);
      window(18.5, 4, 0, 2.4);
      window(4.9, 18, 0, 1.5);
      window(11.1, 18, 0, 1.5);
      furnish(put, [
        ['bar', 8.7, 8.2], ['cloth', 4.6, 9.3, 90, 0.63], ['scales', 10, 8.2, 0, 0.75],
        ['wardrobe', 5.4, 5.3], ['wardrobe', 11.3, 5.3], ['rug', 8.5, 13.5, 90, 1.2],
        ['screen', 4.7, 12.6, 90], ['vanity', 5, 15.3, 90], ['mat', 6.5, 14.5, 90], ['bench', 11.1, 16.5],
        ['cloth', 12, 12.2], ['plant', 12.6, 14.2], ['loom', 16.3, 6.4], ['loom', 20.6, 6.4],
        ['workbench', 20.9, 9.8, 90], ['spinning-wheel', 16.1, 11.3], ['stool', 16.1, 10],
        ['cloth', 18.4, 8.2, 90, 0.53], ['basket', 21.2, 11.9], ['sink', 16.4, 16.9],
        ['tub', 21.5, 14.2], ['tub', 21.4, 16.8], ['cauldron', 19.1, 16.8, 0, 0.89],
        ['post', 24.1, 5.1], ['post', 26.9, 5.1], ['railing', 25.5, 5.1, 0, 0.7], ['cloth', 25.5, 6.4],
        ['post', 24.1, 9.2], ['post', 26.9, 9.2], ['railing', 25.5, 9.2, 0, 0.7], ['cloth', 25.5, 10.5],
        ['well', 25.6, 13.6], ['bucket', 26.9, 15.4], ['basket', 26.8, 16.8],
      ]);
      npc(10, 'Dressmaker Irsa Plum', 8.7, 6.7);
      npc(13, 'Raine Indigo', 17.9, 15.5);
    },
  },
  {
    key: 'starwell-observatory', name: 'Starwell Observatory', category: 'Interiors', w: 32, h: 26, floors: 2,
    description: 'An arcane observatory with a meridian chamber, lens works and a linked stargazing roof.',
    build({ level, room, surface, door, window, put, npc, stair }) {
      level('Meridian hall');
      name(room(7, 3, 18, 15, 'night'), 'Meridian chamber');
      name(room(7, 18, 18, 5, 'tile'), 'Visitors’ lobby');
      name(room(2, 6, 5, 9, 'ash'), 'Lens works');
      name(room(25, 6, 5, 9, 'walnut'), 'Astronomers’ records');
      surface(14.5, 23, 3, 2, 'stone');
      surface(13, 3.7, 6, 13.5, 'stone');
      door(16, 23, 0, 2.5);
      door(16, 18, 0, 3);
      door(7, 11, 90);
      door(25, 11, 90);
      for (const x of [10, 16, 22]) window(x, 3, 0, 2.1);
      furnish(put, [
        ['mosaic', 16, 10.5, 0, 1.65], ['astrolabe', 16, 10.5, 8, 1.55, 'Grand meridian armillary'],
        ['column', 10, 6], ['column', 22, 6], ['column', 10, 15], ['column', 22, 15],
        ['telescope', 11, 10, 45], ['telescope', 21, 10, -45], ['brazier', 12.8, 5.5], ['brazier', 19.2, 5.5],
        ['workbench', 4.5, 7.6], ['crystals', 3.3, 9.5, 0, 0.7], ['grindstone', 4.6, 9.4], ['crate', 3.3, 13.5],
        ['bookcase', 27.4, 7.1], ['desk', 27.5, 13.6], ['scroll', 27.5, 13.6],
        ['bench', 11, 20.7], ['bench', 21, 20.7], ['plant', 8.6, 21.4], ['plant', 23.4, 21.4],
      ]);
      stair('spiral-stairs', 16, 5.8, 0, 1);
      npc(8, 'Astronomer Neris Morn', 17.8, 12.5);
      npc(10, 'Lio Lensgrinder', 5.2, 12.6);
      level('Roof terrace');
      surface(7, 3, 18, 15, 'stone');
      surface(9, 5, 14, 11, 'night');
      for (const y of [3.3, 17.7])
        for (const x of [9, 12.5, 16, 19.5, 23]) put('railing', x, y, 0, 1.16);
      for (const x of [7.3, 24.7]) {
        put('railing', x, 5.32, 90);
        for (const y of [8.7, 12.2, 15.7]) put('railing', x, y, 90, 1.15);
      }
      stair('spiral-stairs', 16, 5.8, 0, 0);
      furnish(put, [
        ['mosaic', 16, 12.5, 0, 1.45], ['telescope', 16, 12.5, 20, 1.5, 'Great northern refractor'],
        ['telescope', 10.6, 7.8, -47], ['telescope', 21.3, 7.8, 47], ['astrolabe', 21.3, 13.4],
        ['writing-desk', 10.6, 13.4, 90], ['bench', 13, 16.4], ['bench', 19, 16.4],
        ['brazier', 8.5, 16.4], ['brazier', 23.5, 16.4], ['lantern', 14, 9.4], ['lantern', 18, 9.4],
      ]);
    },
  },
  {
    key: 'orchard-bell-infirmary', name: 'Orchard Bell Infirmary', category: 'Interiors', w: 35, h: 26,
    description: 'A community infirmary with ward beds, an examination room, a dispensary and a recovery garden.',
    build({ level, room, surface, wall, door, window, put, npc }) {
      level('Infirmary');
      name(room(3, 16, 20, 7, 'tile'), 'Reception and triage');
      name(room(3, 3, 12, 13, 'ash'), 'Recovery ward');
      name(room(15, 3, 8, 7, 'tile'), 'Dispensary');
      name(room(15, 10, 8, 6, 'oak'), 'Examination room');
      surface(23, 3, 10, 20, 'grass');
      surface(23, 18, 6, 3, 'stone');
      surface(27, 7, 2, 14, 'sand');
      surface(8, 23, 4, 2, 'stone');
      wall(23, 3, 33, 3);
      wall(33, 3, 33, 23);
      wall(23, 23, 33, 23);
      door(10, 23, 0, 2.5);
      door(9, 16, 0, 2.5);
      door(19, 16, 0, 2);
      door(19, 10, 0, 1.8);
      door(23, 19.5, 90, 2.2);
      door(15, 8, 90);
      for (const x of [6.4, 11.6, 19]) window(x, 3, 0, 2.1);
      window(3, 9.5, 90, 2.2);
      window(23, 12.5, 90, 2.2);
      furnish(put, [
        ['desk', 7.6, 18.8], ['book', 7.6, 18.8], ['chair', 7.6, 17.3], ['bench', 4.3, 20.6, 90],
        ['bench', 19.9, 21.6], ['mat', 10, 21.8], ['washbasin', 15.2, 17.3], ['plant', 21.5, 17.4],
        ['pantry', 17.1, 4.2], ['pantry', 20.7, 4.2], ['alchemy', 19.5, 6.8], ['potions', 19.8, 6.8],
        ['herbs', 17, 6.7, 90], ['sink', 21.5, 8.6, 90], ['table', 20.8, 12.5, 90, 1.03, 'Examination couch'],
        ['screen', 16.7, 12.6, 90], ['washbasin', 16.7, 14.8], ['stool', 18.9, 12.7],
        ['hearth', 9, 4.3], ['washbasin', 9, 13.6], ['basket', 12.9, 14.6],
        ['tree', 25.1, 5.2], ['tree', 30.9, 6.3], ['tree', 30.9, 20.6], ['garden', 24.8, 8.6, 90],
        ['garden', 24.8, 12.1, 90], ['bench', 30.8, 10, 90], ['bench', 25.1, 15.8, 90],
        ['pond', 30.6, 15.2, 90], ['flowers', 30.8, 12.6], ['well', 28, 5.5],
      ]);
      for (const x of [5.4, 12.6]) {
        for (const y of [6.5, 10.5]) {
          put('bed', x, y, x < 9 ? -90 : 90);
          put('nightstand', x, y + 1.6);
        }
      }
      npc(9, 'Healer Nessa Bloom', 16.8, 17.9);
      npc(4, 'Pella Mosswort', 17.4, 8.7);
    },
  },
];

export const settlements = [...towns, ...interiors];
