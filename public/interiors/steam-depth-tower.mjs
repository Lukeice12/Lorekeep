import { polar, regular } from './reaches-drawing.mjs';

const both = [-1, 1];
const compass = [0, 90, 180, 270];
const diagonals = [45, 135, 225, 315];

function platform(d) {
  const { hall, gate, put, inlay, key } = d;
  hall('South concourse', 'tile', 19, 44, 41, 56);
  hall('The ticket hall', 'marble', 19, 16, 41, 44);
  hall('Lift house', 'night', 19, 4, 41, 16);
  gate(30, 44, 0, 5);
  gate(30, 16, 0, 4, false);
  Object.assign(put('portico', 30, 52, 0, 1.8), { name:'Return to Kana', steamLink:'kana' });
  inlay(d.rect('walnut', 30, 30, 5, 27));
  put('mosaic', 30, 30, 0, 3.4);
  key(put('station-clock', 30, 30, 0, 1.7), 'Departures',
    'The minute hand ticks only when a train passes outside. The little brass hand behind it counts down with every footstep overhead.');
  for (const s of both) {
    const x = 30 + s*18;
    hall(s < 0 ? 'Left luggage' : 'The mail train', 'brick', x-7, 8, x+7, 47);
    for (const y of [21, 39]) gate(30+s*11, y, 90, 3.5);
    for (const y of [14, 24, 34, 43]) d.window(30+s*25, y, 90, 4);
    const rail = x+s*2;
    d.rect('gravel', rail, 30, 6, 60);
    inlay(d.rect('stone', rail, 27.5, 5.5, 39));
    for (let y=1; y<59.75; y+=1.55) inlay(d.rect('walnut', rail, y, 4.5, .47));
    for (const i of both) inlay(d.rect('ash', rail+i*1.35, 30, .32, 60));
    for (const y of [8,47]) d.window(rail, y, 0, 4.7);
    put('locomotive', rail, 25+s*6, 90*s, 1.28);
    for (const y of [13, 26, 34, 44]) d.light(30+s*13.8, y, 1.65);
    for (const y of [20, 26, 34, 40]) {
      put('bench', 30+s*6.2, y, s*90, 1.6);
      put('column', 30+s*8.9, y + (y < 30 ? -1.6 : 1.6), 0, 1.4);
    }
    for (const y of [4,56]) d.window(30+6*s, y, 0, 4);
    put('sun-banner', 30+s*4.5, 52, 0, 1.4);
    put('floor-lamp', 30+s*8.8, 53.8, 0, 1.45);
    put('writing-desk', 30+s*6.8, 10, 0, 1.4);
    put('chair', 30+s*6.8, 12);
    put('lantern', 30+s*9, 6, 0, 1.35);
  }
  for (let i=0; i<5; i++) put(i%2 ? 'crate' : 'luggage', 15.5, 28+i*1.55, i*13);
  key(put('letters', 23, 10), 'Unclaimed fares',
    'Give the party a ticket from the Rime Pocket. The date is tomorrow. The destination reads “Platform Zero”, and a seven-pointed hole has been punched through the fare.');
  key(put('loose-keys', 37, 10), 'Baggage check',
    'The smallest key opens the flat case in the left luggage bay. Its false bottom holds a strip of wax paper and a brass rubbing of a broken clock hand.');
  key(put('luggage', 14.5, 43, -8, 1.4), 'The flat case',
    'This one is cold enough to frost the handle. Warm breath brings out an inscription on its lid. “Measure the wind above the last train.”');
}

function engines(d) {
  const { drum, put, key } = d;
  drum('The great flywheel', 'brick', 30, 30, 11, compass, diagonals);
  put('mosaic', 30, 30, 45, 4.6);
  key(put('clock-train', 30, 30, 0, 2.5), 'A tooth out of time',
    'One tooth has a star-shaped hollow. Pressing the punched ticket over it makes the wheel stutter, and the next blast of steam misses the eastern walk.');
  for (const [i, a] of compass.entries()) {
    const [x,y] = polar(30, 30, 20, a);
    drum(['Cage landing','The stokehold','Pattern shop','Brake house'][i],
      i%2 ? 'stone' : 'walnut', x, y, 6, [(a+180)%360], [a, a+45, a-45]);
    d.span(polar(30,30,11,a), polar(30,30,14,a), 3.8, 'ash');
    for (const s of both) {
      d.light(...polar(x,y,4.2,a+90*s), 1.25);
      put('grate', ...polar(30,30,8.5,a+s*16), a, 1.2);
    }
    put('foundry-wheel', ...polar(30,30,8.6,a+45), a-45, 1.35);
  }
  for (const s of both) {
    put('forge', 30+3*s, 53.5, 180, 1.3);
    put('bellows', 30+3*s, 51);
    put('anvil', 10+2*s, 33.5);
    put('chain', 30+3*s, 7, 0, 1.45);
  }
  key(put('workbench', 10, 28, 0, 1.6), 'Spare patterns',
    'A thin steel blank fits the tooth on the great wheel. It works in place of a ticket, but bends after a single use.');
  key(put('sluice-wheel', 30, 49, 0, 1.4), 'Boiler feed',
    'One full turn sends a plume through the eastern grates. A second vents it harmlessly into the flues for ten minutes.');
  key(put('chalk-slate', 10, 28, -10, 1.3), 'Shift chalk',
    'The tally has a line for every furnace. A seventh line, in different chalk, records cold arriving from above.');
}

// Scalloped banks under the suspended decks leave the compass silhouette clear.
function clouds(d, phase) {
  for (let i=0; i<8; i++) {
    const [x, y] = polar(30, 30, i%2 ? 24 : 22, phase+45*i);
    d.oval('ice', x, y+.7, 6.3, 3.2);
    for (const j of [-1,0,1]) d.oval('snow', x+j*3, y-Math.cos(i+j), 3.2, j ? 1.9 : 3.3);
  }
}

function pendulums(d) {
  const { put, hall, key } = d;
  clouds(d, 18);
  for (const s of both) {
    const x = 30 + s*20;
    hall(s < 0 ? 'Windward gallery' : 'The weighing room', 'walnut', x-5, 11, x+5, 49);
    for (const y of [16,44]) d.gate(x-5*s, y, 90, 3.6);
    for (const y of [18,25,35,42]) {
      d.window(x+5*s, y, 90, 4);
      put('post', x+3*s, y, 0, 1.4);
      put('lantern', x+3*s, y, 0, 1.5);
    }
    for (const y of [13,47]) put('chain',x+s*2,y,0,1.8);
    for (const y of [22,38]) put('clock-train',x-s*2,y,90*s,1.2);
    for (const y of [25,35]) d.window(x-s*5, y, 90, 3.6);
  }
  const top = d.span([15,16],[45,16],5,'ash');
  const low = d.span([15,44],[45,44],4,'boardwalk');
  key(top, 'The fast walk',
    'The north bridge carries the minute weights. Each time its bell sounds, anyone still moving slides five feet towards the east end.');
  key(low, 'The long second',
    'Footsteps here are silent. Dropped objects arrive at the clouds a full minute before they leave the bridge.');
  for (const s of both) for (const x of [19,25,35,41]) d.light(x, 30+s*14+s*1.55, 1.2);
  for (let i=0;i<3;i++) {
    const x = 22+i*8, y = [31,36,26][i];
    for (let v=19.5;v<y-2;v+=1.25) put('chain', x, v, 90, 1.15);
    put('station-clock', x, y, 0, 1.65);
  }
  key(put('scales', 10, 38, 0, 1.5), 'The empty pan',
    'Weigh the ticket here. The other pan fills with fresh snow. Keeping a pinch in a sealed jar gives a reliable compass towards the tower summit.');
  key(put('rope-coil', 50, 23.5, -12, 1.4), 'Rescue line',
    'A hundred and fifty feet of knotted silk will reach either bridge. There is a brass clip at both ends.');
}

function berth(d) {
  const { put, hall, key, gate, inlay } = d;
  clouds(d, 4);
  hall('The Kite Berth', 'ash', 4, 20, 56, 40);
  hall('Flight office', 'walnut', 20, 7, 40, 20);
  hall('Afterdeck', 'night', 19, 40, 41, 56);
  for (const s of both) {
    gate(30+s*5, 20, 0, 3, false);
    gate(30+s*5, 40, 0, 3, false);
    for (const y of [20,40]) d.window(30+s*18,y,0,12);
    d.window(30+s*26, 30, 90, 9);
    d.window(30+s*5, 7, 0, 5);
    d.window(30+s*6, 56, 0, 4);
    put('telescope', 30+s*7, 10, s*25, 1.3);
    put('workbench', 30+s*7, 49, 90*s, 1.3);
    put('rope-coil', 30+s*7, 48, 0, 1.2);
    put('barrel', 30+s*8, 53);
    const stripe = 30+s*8;
    inlay(d.rect('night', 30, stripe, 48, .65));
    for (const x of [7,15,23,37,45,53]) d.light(x,stripe,1.4);
    for (const x of [18,42]) inlay(d.rect('walnut',x,30+s*5,6,.45));
    put('sun-banner', 30+s*9, 43, 0, 1.45);
  }
  for (let x=6; x<55; x+=4) inlay(d.rect('marble', x, 30, 2, .5));
  key(put('brass-plane', 44, 30, 90, 1.45), 'The post plane',
    'The empty cockpit smells of tea. Its course is set for a square of white roofs in Kana. Beneath the seat lies a packet of unsigned weather reports.');
  put('brass-plane', 21, 30, -90, .95);
  key(put('chart-table', 30, 13, 0, 1.7), 'Two different winds',
    'The lower pennant points west, the upper one east. Trace the arrows backwards on the chart. They meet at a glasshouse higher up the tower.');
  put('quill', 32, 13);
  put('desk', 34, 46, 0, 1.2);
  key(put('letters', 34, 46), 'Unsent mail',
    'One folded envelope contains a pressed white flower. Its ink changes from black to blue when held near one of the cold panes upstairs.');
  key(put('travel-pack', 23, 53, -8, 1.25), 'Cloud kit',
    'Two tinted goggles and a silk windsock. The red lens lets its wearer see a trail of pale handprints between the glasshouse and the mirrors.');
}

function glasshouse(d) {
  const { put, key, inlay } = d;
  clouds(d, 30);
  d.drum('A winter garden', 'marble', 30, 30, 25, [], [...compass, ...diagonals], 16);
  inlay(d.rect('night', 30, 30, 6, 48));
  inlay(d.rect('night', 30, 30, 48, 6));
  inlay(d.oval('ice', 30, 30, 8.5));
  for (const i of both) for (const j of both) {
    const x = 30+i*11.5, y = 30+j*11.5;
    const bed = d.hall(j < 0 ? 'Propagation house' : 'Cold frame', j<0 ? 'moss' : 'snow',
      x-6, y-6, x+6, y+6);
    d.gate(x-i*6,y,90);
    d.gate(x,y-j*6);
    d.window(x,y+j*6,0,5);
    d.window(x+i*6,y,90,5);
    put(j<0 ? 'tree' : 'snow-fir',x+i*1.6,y+j*1.7,0,1.6);
    put(j<0 ? 'garden' : 'crystals',x-i*3,y+j*3,90,1.15);
    put(j<0 ? 'flowers' : 'ice-prism',x+i*3,y-j*3,0,1.17);
    put('lantern',x-i*3.8,y-j*3.8,0,1.4);
    if (i<0 && j<0) key(bed, 'The warm frame',
      'Under the camellias hangs a line of brass house numbers from the Rime Pocket. None of the numbers repeat. The next hook holds a clean pair of shears.');
    if (i>0 && j>0) key(bed, 'A snow globe',
      'A wet fingertip on this pane draws the street below in perfect miniature. A single unmarked door opens in the frost when the pressed flower touches it.');
  }
  for (const a of diagonals) {
    put('column', ...polar(30,30,7,a),0,1.6);
    put('orb', ...polar(30,30,7,a),0,1.6);
  }
  key(put('lotus-font', 30, 30, 0, 1.65), 'The inside of a cloud',
    'The pool reflects people in winter clothes even when they are standing in sunshine. The water runs uphill towards a set of silver mirrors.');
  key(put('ice-prism', 10, 30, 0, 1.45), 'Suspended thaw',
    'A train whistle is trapped inside the prism. Touch it with bare hands to hear the note that steadying the mirror gallery will require.');
  put('moon-mirror', 50, 30, 90, 1.55);
}

function mirrors(d) {
  const { drum, put, key, span } = d;
  clouds(d, 10);
  drum('The heliostat', 'night', 30, 30, 10, [...diagonals,270], [0,90,180]);
  drum('North lift', 'tile', 30, 10, 5.5, [90], [225,270,315]);
  span([30,15.5],[30,20]);
  put('astral-dial', 30, 30, 0, 4.5);
  for (const s of both) {
    put('station-clock', 30+3*s, 8, 0, .85);
    put('lantern', 30+3*s, 12);
    put('astrolabe',30+s*7,30,0,1.6);
    put('orb',30,30+s*7,0,1.45);
  }
  for (const [i,a] of diagonals.entries()) {
    const [x,y] = polar(30,30,22,a);
    drum('Mirror carriage '+(i+1), i%2 ? 'marble' : 'oak', x, y, 6.5,
      [(a+180)%360], [a-45,a,a+45]);
    span(polar(30,30,10,a),polar(30,30,15.5,a),4,'ash');
    for (const s of both) put('orb',...polar(x,y,4.5,a+s*90),0,1.65);
    key(put('moon-mirror', ...polar(x,y,1.6,a), a+90, 1.75),
      ['Dawn glass','Noon glass','Evening glass','Midnight glass'][i], [
        'The first mirror shows empty tracks. Tilt it towards the centre until the train whistle rises a little in pitch.',
        'The second glass throws a bar of sunlight. Reflect it across the central dial to melt a rind of frost from the evening glass.',
        'The third reflects the ticket with its punch filled in. Trace the little star to set the midnight mirror vibrating.',
        'The last glass faces the wrong way. Turn it to the sky at the sound of the whistle. All four mirrors now show the same unmarked brass door.',
      ][i]);
  }
}

function crown(d) {
  const { put, key, inlay } = d;
  clouds(d, 25);
  d.drum('Clock above the clouds', 'walnut', 30, 30, 20, [],
    Array.from({length:24}, (_,i)=>15*i), 24);
  for (const [style,r] of [['sand',18.8],['night',17.9],['marble',12.5],['night',11.9]])
    inlay(d.oval(style, 30, 30, r));
  for (let i=0;i<12;i++) {
    const a = i*30;
    inlay(d.rect('sand',...polar(30,30,15.4,a),3.7,i%3 ? .45 : 1.1,a));
    put('column',...polar(30,30,18.3,a),0,1.3);
    put(i%3 ? 'lantern' : 'orb',...polar(30,30,18.3,a),0,1.6);
    if (i%2) put('clock-train', ...polar(30,30,9,a), a, 1.25);
  }
  inlay(d.poly('ice', regular(30,30,11.8,14,-90).map((p,i) => i%2 ? polar(30,30,4.5,i*360/14-90) : p)));
  put('astral-dial',30,30,0,2.4);
  key(put('ice-prism',30,20,0,1.45), 'The Seventh Hand',
    'A length of glass scratches departure dates in the mist. It stops at the party’s ticket. Let the characters choose whether to let the hand pass, hold it still or write a different date.');
  key(put('lectern',20,30,90,1.5), 'The passenger book',
    'Passing the date turns one page. Give the party a name from their own past and a seat number. This train has yet to depart.');
  key(put('station-clock',40,30,0,1.3), 'One borrowed minute',
    'Holding the hand costs a minute on every watch in the party. For that minute the frost on one window in the Rime Pocket thaws. Ask what they look for.');
  key(put('sun-casket',30,40,0,1.6), 'The amended ticket',
    'A changed date opens this box. Inside is a return ticket and a perfectly dry white flower. The ticket gives a time, but the space for the point of origin is blank.');
}

export function buildTower(deck, passage) {
  const levels = [
    [platform, 'Platform Zero', 'cobble', 'Begin at the south portico. Trains steam in on either side, but the only departure board points up. The north lift runs on the tick of a clock.'],
    [engines, 'The steam cathedral', 'gloom', 'The lift opens into the north brake house. A deep breath of steam sweeps the east bridge every third turn. Show the grates hissing before the first blast.'],
    [pendulums, 'Pendulum galleries', 'shale', 'The last roofs of Kana vanish below the cloud bank. Two walks lead west across the shaft. Three suspended clocks disagree by the length of one train journey.'],
    [berth, 'The Kite Berth', 'ice', 'An empty mail plane tugs at its lines above the clouds. A warm gust from the north office keeps lifting one corner of the chart. The next lift waits aft.'],
    [glasshouse, 'The winter garden', 'snow', 'Four glasshouses share a single warm pipe. Steam fogs the two northern panes while snow drifts inside the other two. One window looks down into the Rime Pocket.'],
    [mirrors, 'Mirrors of the four hours', 'shale', 'From the north landing the stair is in plain view. Working the mirrors in daylight order lets the party glimpse the door ahead. A whistle or a hummed imitation steadies the glass.'],
    [crown, 'The Seventh Hand', 'night', 'The sky has turned black in full daylight. Above an ocean of clouds, six brass wheels turn a hand of clear ice. Everything stands still for the space of one decision.'],
  ].map(([draw, ...data]) => {
    const d = deck(...data);
    draw(d);
    return d;
  });
  const landings = [[30,10,'stairs'],[50,30],[10,30,'stairs',90],[30,50],[30,10,'stairs'],[30,30]];
  landings.forEach((args, i) => passage(levels[i], levels[i+1], ...args));
}
