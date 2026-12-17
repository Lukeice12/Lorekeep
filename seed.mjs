// An optional illustrated atlas. Never mix sample records into a user's new campaign.
export function makeSeed() {
  const places = [
    ['whitepeak', 'Whitepeak Pass', 'mountain', 23, 16, 'A high trail between two snowfields.'],
    ['mirror', 'Mirror Lake', 'temple', 67, 22, 'Stone steps descend into the clear water.'],
    ['windmere', 'Windmere', 'town', 22, 42, 'Red roofs and orchards above a sheltered cove.'],
    ['alder', 'Alderhold', 'castle', 55, 43, 'A walled city where the two river roads meet.'],
    ['spire', 'The Broken Spire', 'ruins', 86, 36, 'The last standing tower of an old hill fort.'],
    ['watch', 'Greywatch', 'tower', 20, 67, 'A lighthouse overlooking the western approach.'],
    ['haven', 'Saltwick', 'anchor', 72, 68, 'A small fishing port on the eastern estuary.'],
    ['pines', 'Hushwood', 'trees', 88, 59, 'A deep pine forest surrounding a spring.'],
  ];
  return {
    id: 'example',
    name: 'Starter Atlas',
    region: 'The Amber Coast',
    map: '/art/coast.png',
    maps: [],
    entries: places.map(([id, name, icon, x, y, summary]) => ({
      id,
      type: 'location',
      name,
      icon,
      x,
      y,
      summary,
      visible: true,
      tags: [],
      notes: '',
      secret: '',
    })),
    links: [],
    combat: { round: 1, turn: 0, combatants: [] },
    notes: '',
  };
}
