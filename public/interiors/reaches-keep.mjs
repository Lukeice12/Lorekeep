import { floor, makePlan } from './model.mjs';
import { drawing, polar, regular } from './reaches-drawing.mjs';

// The same three storeys can stand alone or sit in the coordinate system of
// the capital. The public door is the only one on the south face.
export function glassKeep(locationId, name = 'The Glass Keep', width = 56, height = 40) {
  const {plan} = makePlan('blank', name, width, height, locationId, false);
  const x = width / 2, y = height / 2;
  const court = plan.floors[0], crown = floor('The aurora gallery'), vault = floor('The mirror vaults');
  court.name = 'Hall of the four crossings';
  plan.floors.push(crown, vault);
  for (const f of plan.floors) f.addressKey = 'reach-glass-keep';
  const hall = drawing(court), high = drawing(crown), low = drawing(vault);
  function stairs(from, to, target, u, v, title) {
    Object.assign(from.put('spiral-stairs', x + u, y + v, 0, 1.25), {toFloor:target.id, name:title});
    Object.assign(to.put('spiral-stairs', x + u, y + v, 180, 1.25),
      {toFloor:court.id, name:'Return to the hall'});
  }
  hall.room('Hall of the four crossings', 'marble', x, y, 20, 30);
  hall.door(x, y + 15, 0, 4);
  hall.put('court-carpet', x, y + 2, 0, 1.6).h = 21;
  hall.put('mosaic', x, y + 5, 0, 2.45);
  hall.put('velvet-dais', x, y - 10.7, 0, 1.6);
  hall.put('royal-canopy', x, y - 13, 0, 1.5);
  hall.put('lion-throne', x, y - 10.8, 0, 1.25);
  for (const s of [-1, 1]) {
    const u = x + s * 17;
    hall.room(s < 0 ? 'Council of spans' : 'The winter chapel', 'night', u, y - 7, 14, 14);
    hall.room(s < 0 ? 'Feasting hall' : 'The seal room', 'ash', u, y + 7, 14, 14);
    for (const v of [-5, 5]) {
      hall.door(x + s * 10, y + v, 90, 2.5);
      hall.window(x + s * 24, y + v, 90, 3);
    }
    hall.door(u, y, 0, 2).arch = true;
    hall.window(x + s * 6, y - 15, 0, 4);
    hall.window(x + s * 6, y + 15, 0, 4);
    hall.window(u, y - 14, 0, 4);
    hall.window(u, y + 14, 0, 4);
    for (const v of [-11, -4, 3, 10]) {
      hall.put('column', x + s * 6, y + v, 0, 1.5);
      hall.put(v < 0 ? 'orb' : 'lantern', x + s * 6, y + v, 0, 1.6);
    }
    hall.put('ice-prism', x + s * 3.8, y - 9.5, 0, .9);
    hall.put('stag-banner', x + s * 8.4, y - 13, 0, 1.4);
    hall.put('brazier', x + s * 3.5, y + 13, 0, 1.3);
    hall.put('fireplace', x + s * 22.9, y + 4, s * 90, 1.25);
    hall.put('chandelier', u, y + 10);
  }
  hall.put('round-rug', x - 16.5, y - 6, 0, 2.7);
  hall.put('chart-table', x - 16.5, y - 6, 0, 1.35);
  for (let i = 0; i < 8; i++) hall.put('high-chair', ...polar(x - 16.5, y - 6, 3.1, i*45), i*45-90);
  hall.put('bookshelf', x - 15, y - 13, 0, 1.4);
  hall.put('globe', x - 11.6, y - 12);
  hall.put('moon-mirror', x + 17, y - 11, 0, 1.6);
  hall.put('altar', x + 17, y - 8.6, 0, 1.2);
  for (const s of [-1, 1]) {
    hall.put('ice-prism', x + 17 + s * 4, y - 11);
    hall.put('pew', x + 17 + s * 2.8, y - 5);
    hall.put('pew', x + 17 + s * 2.8, y - 2.6);
    hall.put('bench', x - 16 + s * 2.2, y + 7, 90, 2);
  }
  hall.put('long-table', x - 16, y + 7, 90, 1.65);
  for (const [i, food] of ['bread','feast','fruit'].entries()) hall.put(food, x - 16, y + 5 + i*2);
  hall.put('cask-rack', x - 21, y + 12);
  hall.put('rug', x + 16, y + 6, 0, 1.9);
  hall.put('writing-desk', x + 16, y + 6, 0, 1.5);
  hall.put('royal-decree', x + 16, y + 6);
  hall.put('chair', x + 16, y + 7.8);
  hall.put('safe-deposit', x + 11.6, y + 10, 90);
  hall.put('bookshelf', x + 15, y + 13, 180);
  stairs(hall, high, crown, -21, -10, 'Climb to the aurora gallery');
  stairs(hall, low, vault, 21, 10, 'Descend to the mirror vaults');

  high.room('Stargazers’ walk', 'night', x - 11, y - 6, 26, 14);
  high.room('Royal apartments', 'walnut', x + 10, y - 6, 16, 14);
  high.room('The glass orrery', 'marble', x, y + 8, 18, 14);
  high.door(x + 2, y - 6, 90);
  high.door(x - 4, y + 1);
  high.door(x + 5, y + 1);
  for (const u of [-15, -9, -3, 6, 14]) high.window(x + u, y - 13, 0, 3);
  for (const u of [-14, -8, -2]) {
    high.put('telescope', x + u, y - 10, u*2, 1.35);
    high.put('writing-desk', x + u, y - 5);
    high.put('stool', x + u, y - 3.5);
    high.put('book', x + u, y - 5);
  }
  high.put('globe', x - 21, y - 4, 0, 1.6);
  high.put('rug', x + 10, y - 5, 0, 2);
  high.put('canopy-bed', x + 10, y - 10, 0, 1.4);
  for (const s of [-1, 1]) {
    high.put('nightstand', x + 10 + s * 2.9, y - 11);
    high.put('armchair', x + 10 + s * 2, y - 4, s * 90);
    high.window(x + s * 5, y + 15, 0, 4);
    high.put('ice-prism', x + s * 6.5, y + 8);
  }
  high.put('tea-table', x + 10, y - 4);
  high.put('teapot', x + 10, y - 4);
  high.put('fireplace', x + 16.9, y - 5, 90);
  high.put('vanity', x + 4, y - 11);
  high.put('astral-dial', x, y + 8.5, 0, 3.1);
  high.put('astrolabe', x, y + 8.5, 0, 2);
  for (let i = 0; i < 8; i++) high.put('orb', ...polar(x, y + 8.5, 4, i*45), 0, 1.1);

  low.room('The glass causeway', 'night', x, y + 9, 48, 8);
  low.room('Vault of echoes', 'stone', x, y - 4, 18, 18);
  for (const s of [-1,1]) {
    const u = x + 16*s;
    low.room(s < 0 ? 'Tithe archive' : 'Coronation jewels', 'tile', u, y - 2, 14, 14);
    low.door(u, y + 5, 0, 2.4);
    for (const v of [-4,0]) {
      low.put('safe-deposit', u - 5*s, y + v, 90);
      low.put('safe-deposit', u + 5*s, y + v, 90);
    }
    low.put('opal-carpet', u, y - 3, 0, 1.65);
    low.put(s < 0 ? 'desk' : 'sun-casket', u, y - 3, 0, 1.35);
    low.put(s < 0 ? 'letters' : 'crown', u, y - 3);
    low.put('brazier', u - s*3, y - 7);
    low.put('brazier', u + s*3, y - 7);
    for (const v of [3, 7, 12, 17]) low.put('lantern', x + s * v, y + 6, 0, 1.3);
  }
  low.door(x, y + 5, 0, 3);
  const star = regular(x, y - 4, 7.6, 16).map((p,i) => i%2 ? polar(x,y-4,4.6,i*22.5) : p);
  low.poly('ice', star).layer = 'indoor';
  low.put('ice-prism', x, y - 4, 0, 1.6);
  for (let i = 0; i < 7; i++) low.put('moon-mirror',
    ...polar(x, y - 4, 6.8, 135 + i*45), 225 + i*45);
  low.put('mine-cart', x - 21, y + 9);
  low.put('crate', x - 18, y + 11);
  return plan;
}
