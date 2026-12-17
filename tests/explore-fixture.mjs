import { shape } from '../public/interiors/model.mjs';

export function exploreFixture() {
  const entry = (id, type) => ({
    id, type, name: id + ' the Brave', summary: 'A familiar face', tags: [],
    secret: 'SECRET biography', notes: 'SECRET plans', visible: true,
  });
  const entries = [entry('Scout', 'character'), entry('Guide', 'character'),
    { ...entry('Guard', 'npc'), ac: 24, maxHp: 37, actions: 'SECRET reaction' }];
  const token = (entryId, x, y) => shape('token', x, y, 1, 1, 0, { entryId, id: entryId + '-token' });
  const floor = {
    id: 'hall', name: 'Hall',
    objects: [
      shape('floor', 10, 7, 20, 14, 0, { style: 'stone', id: 'full-layout', layer: 'indoor' }),
      shape('wall', 10, 7, 14, 0.4, 90, { id: 'long-wall' }),
      shape('door', 10, 7, 2, 0.5, 90, { id: 'door', name: 'Gate' }),
      shape('prop', 13.5, 7.5, 1, 1, 0, { asset: 'chest', id: 'hidden-chest' }),
      shape('text', 14, 7, 1, 1, 0, { name: 'Vault', id: 'hidden-label' }),
      shape('prop', 5.5, 9.5, 2, 2, 0, { asset: 'stairs', id: 'down', name: 'Steps', toFloor: 'below' }),
      token('Scout', 8.5, 7.5), token('Guard', 12.5, 7.5), token('Guide', 17.5, 7.5),
    ],
  };
  const below = { id: 'below', name: 'Crypt', objects: [
    shape('prop', 5.5, 9.5, 2, 2, 0, { asset: 'stairs', id: 'up', toFloor: 'hall' }),
  ] };
  const plan = { name: 'Mountain pass', id: 'peak', width: 20, height: 14, floors: [floor, below] };
  const c = { entries, interiors: [plan] };
  return { c, plan, floor, below, entries, door: floor.objects[2],
    roster: new Map(entries.map((e) => [e.id, e])) };
}
