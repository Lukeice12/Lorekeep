import { polar, regular } from './reaches-drawing.mjs';

const both = [-1,1];
const bearings = [0,90,180,270];
const facets = (n, offset = 0) => Array.from({length:n}, (_,i) => offset+i*360/n);

// Each successive rim belongs to the same vertical drop. The short parapet
// blocks movement while leaving sight lines across the well intact.
function throat(d, r) {
  for (const [style, inset] of [['marble',0],['water',.55],['deepwater',1.45],['night',2.2],['gloom',3.3]])
    d.inlay(d.oval(style, 30, 30, r-inset));
  const edge = regular(30, 30, r, 32);
  for (const [i,p] of edge.entries())
    Object.assign(d.wall(p, edge[(i+1)%edge.length], .3), { blocksSight:false, cover:'half' });
}

function ring(d) {
  const { put, key, inlay } = d;
  for (const [style,r] of [['water',29.5],['ice',27.3],['deepwater',26.8],['water',25.3]])
    d.oval(style,30,30,r);
  d.drum('The Sounding Ring', 'boardwalk', 30, 30, 24, [90], [], 32);
  d.span([30,54],[30,59],4);
  inlay(d.oval('night',30,30,21.5));
  inlay(d.oval('ash',30,30,20.8));
  throat(d, 14.5);
  for (const a of facets(16)) {
    d.light(...polar(30,30,15.2,a), 1.15);
    if (a !== 90) put('post',...polar(30,30,23.2,a),0,1.35);
  }
  for (const [i,a] of facets(8,22.5).entries()) {
    put('rope-coil',...polar(30,30,22,a), a,1.35);
    if (i%2) put('rowboat',...polar(30,30,27,a),a,1.45);
  }
  for (const s of both) {
    put('barrel', 30+s*4,51,0,1.3);
    put('chain', 30+s*3,11,0,1.4);
    put('rowboat', 30+s*4,56.5, 15*s, 1.35);
  }
  key(put('ship-wheel', 49,30,0,1.8), 'The sounding winch',
    'Wind the eastern spindle. The wire comes up bone dry with a sheet of chart paper tied to it. Tiny pinholes form a constellation no sailor recognises.');
  key(put('chart-table',11,30,90,1.5), 'A chart without a coast',
    'Students from Vernie have marked the same point on every chart. The depth is different each time. There is room in the brass sleeve for one more sheet.');
  key(put('scroll',11,30,20,1.6), 'Blank sounding sheet',
    'Feed the blank down the wire. It comes back pricked with stars, just like the first. Let the party keep either for the observatory below.');
  key(put('wet-net',20,45,20,1.25), 'A catch of air',
    'The net holds six silver bubbles. Each clings to a traveller’s face and holds breathable air through a submerged passage. The stairs themselves stay dry.');
}

function locks(d) {
  const { put, key } = d;
  d.drum('Pressure gallery', 'night', 30, 30, 25, [], facets(12), 24);
  d.inlay(d.oval('stone',30,30,22.5));
  throat(d, 11);
  for (const a of bearings) {
    const r = a+45;
    d.wall(polar(30,30,11,r),polar(30,30,25,r));
    d.gate(...polar(30,30,17.5,r),r,3.8,false);
    for (const s of both) {
      put('grate',...polar(30,30,21.8,a+20*s),a,1.8);
      put('column',...polar(30,30,13.3,a+32*s),0,1.6);
      put('orb',...polar(30,30,13.3,a+32*s),0,1.55);
      put('chain',...polar(30,30,14,a+10*s),a,1.4);
    }
    put('foundry-wheel', ...polar(30,30,23,a),a+90,1.35);
  }
  key(put('sluice-wheel',23,13, -20,1.35), 'Air',
    'Turn this wheel until the pipes stop singing. A line of air bubbles moves clockwise around the gallery. The next valve bears the mark of a wave.');
  key(put('sluice-wheel',46,23, 60,1.35), 'Water',
    'Wait for the bubbles. A little seawater wells through the grating and writes the shape of an open eye. The stair down is safe to use.');
  key(put('sluice-wheel',30,48,180,1.5), 'Relief',
    'If the party turns the wrong wheel, let water rise to their knees. This lever drains it immediately, leaving a luminous blue tide line.');
  key(put('opal-coffer',12,30,90,1.6), 'The sample chest',
    'A wave of cold loosens the lid. Inside are a wax pencil and a smoked glass plate etched with the arms of a magical school in Vernie.');
}

function lecture(d) {
  const { put, gate, key, hall } = d;
  hall('The Glass Lecture', 'marble',18,16,42,40);
  hall('Chart library', 'walnut',18,5,42,16);
  hall('The demonstration tank', 'night',18,40,42,55);
  gate(30,16,0,3.4,false);
  gate(30,40,0,4);
  for (const s of both) {
    const x = 30+s*18.5;
    hall(s<0 ? 'The specimen room' : 'Cloakroom', 'tile', x-6.5,20,x+6.5,40);
    gate(30+s*12,30,90);
    for (const y of [23,30,37]) d.window(30+25*s,y,90,4);
    for (const y of [5,55]) d.window(30+6*s,y,0,7);
    for (const y of [24,28,32,36]) {
      const u = 30+s*(4.5+(y-24)/5);
      put('school-desk',u,y,s*16,1.4);
      put('stool',u,y+1.6);
      put(y%8 ? 'book' : 'chalk-slate',u,y,s*16);
    }
    for (const y of [7.4,11.5]) put('bookshelf',30+s*7,y,0,1.7);
    put('book-stack',30+s*3,8.5,0,1.3);
    put('wardrobe',48+s*3,22,0,1.3);
    put('bench',48+s*3,36,0,1.5);
    put('alchemy',11.5,30+s*6.5,0,1.65);
    put('potions',11.5,30+s*6.5);
    put('lantern',30+s*10,19,0,1.55);
    d.inlay(d.oval('water',30+s*7.5,47.5,3.3,5));
    for (const v of [-1,1]) put('fish',30+s*7.5,47.5+v*2,v*60,1.35);
    put('orb',30+s*3.5,53,0,1.35);
  }
  key(put('lectern',30,20,0,1.5), 'Last lesson',
    'A voice reads the chalk exercise when anyone sits down. “A star can be plotted by height or by depth. What would a constellation look like to a fish?”');
  key(put('globe',30,9,0,2.4), 'The hollow globe',
    'The sea is painted on the inside. Hold the punched chart against the globe to see the spiral below. Along its inner turn a shell has been circled twice.');
  key(put('moon-mirror',10,30,90,1.6), 'A glass negative',
    'Looking through the smoked plate or using the mirror brings out a second set of numbers behind the chart. The uppermost number is zero.');
  key(put('travel-pack',49,24.5,10,1.25), 'Examination satchel',
    'A bundle of greased slates survives inside. They take excellent rubbings, even in salt water. One already bears a sketch of a pipe organ.');
}

function spiral(d) {
  const { put, key, inlay } = d;
  // Extra arc at each end leaves enough deck behind both stair landings.
  const at = (i, offset = 0) => polar(30,30,20.5-.21*i+offset,90+9*i);
  const edge = s => Array.from({length:57}, (_,i) => at(i-3,s*3.4));
  const contour = [...edge(1), ...edge(-1).reverse()];
  inlay(d.poly('night', contour)).name = 'Nautilus Walk';
  inlay(d.poly('ash', [
    ...Array.from({length:57}, (_,i) => at(i-3,2.7)),
    ...Array.from({length:57}, (_,i) => at(53-i,-2.7)),
  ]));
  for (const [i,p] of contour.entries())
    Object.assign(d.wall(p, contour[(i+1)%contour.length],.25), {blocksSight:false,cover:'half'});
  throat(d, 5);
  for (let i=2;i<49;i+=3) {
    put('post', ...at(i,3),0,1.35);
    put('orb',...at(i,3),0,1.4);
    put('grate',...at(i,-2.35),9*i,1.2);
  }
  for (const [i,a] of facets(12).entries()) {
    put('boulder', ...polar(30,30,26,a),i*17,1.55);
    if (i%2) put('crystals',...polar(30,30,28,a+5),0,1.35);
  }
  key(put('rope-coil',...at(5,1.6),0,1.6), 'The sounding line',
    'The brass wire from the surface runs through this coil. Tap on it and a fainter copy of the signal comes back from directly beneath your feet.');
  key(put('wet-net',...at(17,-1),-13,1.4), 'The undertow',
    'Warn the party when the net lifts. The next pulse draws loose objects and unwary travellers ten feet along the walk. Holding a post is enough to resist it.');
  key(put('geode',...at(34,-1),22,1.65), 'The singing shell',
    'There is a shell inside this stone. Put it to an ear to hear three notes, low, high, low. The tune repeats each time a tide grate opens.');
  key(put('chest',...at(45,1.6),45,1.25), 'Bell keeper’s tools',
    'Take the little felt pads. They silence one pipe each, or can stop the grates from clattering for a few minutes.');
}

function choir(d) {
  const { put, hall, key } = d;
  hall('Choir of Wrecks', 'night',12,16,48,44);
  hall('The loft', 'walnut',20,5,40,16);
  hall('Pipe chamber', 'marble',20,44,40,55);
  d.gate(30,16,0,4);
  d.gate(30,44,0,4);
  d.inlay(d.rect('tile',30,30,7,27));
  put('astral-dial',30,30,0,3.7);
  for (const s of both) {
    const x = 30+s*22;
    hall('Tidal chapel','moss',x-4,21,x+4,39);
    d.gate(30+s*18,30,90);
    for (const y of [24,30,36]) d.window(30+s*26,y,90,4);
    for (const y of [5,55]) d.window(30+s*5,y,0,5);
    for (const y of [19,26,34,41]) {
      put('column',30+s*14,y,0,2.2);
      put('orb',30+s*14,y,0,1.4);
      put('pew',30+s*7,y,180,1.65);
    }
    for (const y of [22.5,37.5]) put('pew',30+s*7,y,180,1.65);
    put('rowboat',x,25,0,1.6);
    put('candles',x,25,0,1.4);
    put('harp',30+s*6,49,10*s,1.7);
    put('statue',30+s*6,10,0,1.65);
    put('candelabra',30+s*6,13,0,1.3);
  }
  key(put('organ',30,51,180,2.2), 'Wave organ',
    'Air from the shaft is sounding every pipe at once. Play low, high, low or damp all but those notes. The last chord leaves a single star above the altar.');
  key(put('altar',30,30,0,1.5), 'A compass for the dark',
    'The star here will fasten to the tip of a wax pencil. It throws light only on the uninked side of a sounding chart.');
  key(put('offering',8,35,0,1.8), 'The first offering',
    'A pearl the size of an eye has been carved into a little whistle. It plays the first and last note of the organ’s refrain.');
  key(put('drums',52,35,0,1.55), 'The answering drum',
    'Tap the stretched sailcloth while the whistle sounds. The note that rings back is the high note in the middle.');
}

function meridians(d) {
  const { put, drum, key } = d;
  const arms = [270,30,150];
  drum('The survey vault', 'tile',30,30,10,arms,[90,210,330],12);
  put('summoning-seal',30,30,0,3.8);
  for (const [i,a] of arms.entries()) {
    const [x,y] = polar(30,30,20,a);
    drum(['Lead','Lens','Line'][i],i ? 'night' : 'marble',x,y,6.6,[(a+180)%360],[a-30,a,a+30],12);
    d.span(polar(30,30,10,a),polar(30,30,13.4,a),3.7,'ash');
    for (const s of both) {
      put('column',...polar(x,y,4.7,a+s*60),0,1.45);
      put('orb',...polar(x,y,4.7,a+s*60),0,1.55);
    }
    put('crystals', ...polar(30,30,8,a+60),0,1.55);
    put('chart-table', ...polar(30,30,6.5,a+30),a+120,1.15);
    put('scroll', ...polar(30,30,6.5,a+30),a+120,1.15);
    key(put(['scales','telescope','ship-wheel'][i],...polar(x,y,i ? 1 : 3.8,a),a+90,i ? 2 : 1.5),
      ['Lead weight','Inverted lens','Reel of wire'][i], [
        'The plumb weight hangs up, perfectly still. Releasing it against the ceiling leaves a silver dot on the glass.',
        'Focus on the silver dot. The lens shows a brass wire vanishing into a star. With no dot to sight by, a moving light works too.',
        'Wind the reel in reverse to turn the star chart right side up. This makes the unmarked side legible in the chamber below.',
      ][i]);
  }
  key(put('astrolabe',30,24,0,1.5), 'A compass without north',
    'This instrument measures distance from the surface of the sea. Here its needle has already gone a full turn past the last mark.');
}

function sky(d) {
  const { put, inlay, key } = d;
  d.drum('The Inverted Sky','marble',30,30,24,[],facets(16), 32);
  for (const [style,r] of [['night',22.5],['ice',20],['deepwater',19.4],['night',18.5]])
    inlay(d.oval(style,30,30,r));
  for (const a of facets(8,22.5)) {
    put('column',...polar(30,30,21.2,a),0,1.85);
    put('orb',...polar(30,30,21.2,a),0,1.5);
  }
  // These stars are movable points on the glass, joined by individual inlays.
  const figures = [
    [[14,29],[17,22],[22,23],[24,17],[29,14],[32,19]],
    [[36,16],[42,22],[39,28],[45,31],[40,36],[44,39]],
    [[16,35],[22,40],[29,39],[32,45],[36,41],[34,37]],
  ];
  for (const points of figures) {
    for (let i=1;i<points.length;i++) inlay(d.line('ice',.27,points[i-1],points[i]));
    for (const p of points) put('orb',...p,0,1.25);
  }
  put('astral-dial',30,30,0,4.8);
  key(put('moon-mirror',30,9,0,1.65), 'Beyond the floor',
    'Hold the punched chart against the glass ceiling. The stars shine through from below. The second set of soundings begins at zero under your feet, then falls away for miles.');
  key(put('writing-desk',9,30,90,1.3), 'The final examination',
    'A blank field in the register asks “What did you measure?” The ink refuses to dry until the party chooses between sky and sea, or names a third possibility.');
  key(put('opal-coffer',51,30,90,1.6), 'A portable horizon',
    'When the ink dries, this box opens. Offer a small lens that shows the night sky through any depth of water. Its constellations follow the answer in the register.');
  key(put('rope-coil',30,51,0,1.75), 'The return line',
    'Send a chart back up the sounding line. It rises at once. For the climb home the party can follow a steady thread of silver light through every darkened level.');
}

export function buildEye(deck, passage) {
  const levels = [
    [ring, 'The Sounding Ring', 'deepwater', 'The ocean ends at a perfect circle. Start on the south jetty beside the two boats. Across the shaft a spiral stair runs straight down through a wall of green water.'],
    [locks, 'The pressure locks', 'water', 'The ceiling is the sea itself. A ring of four dry locks surrounds the same open drop. The brass handles read air, water and relief, in that order.'],
    [lecture, 'The Glass Lecture', 'deepwater', 'A school in Vernie sent an entire classroom below the waves. The slate boards are clean, the books are dry, and a shoal passes directly above the desks.'],
    [spiral, 'Nautilus Walk', 'deepwater', 'Follow the curving deck clockwise from the outer stair. Show the grates breathing in time with the tide. At each pulse the lamps blink one after another towards the inner stair.'],
    [choir, 'Choir of Wrecks', 'water', 'Water seeps from the votive boats, yet the air is dry enough to sing in. The organ at the south end replies to any tune the party tries.'],
    [meridians, 'Three soundings', 'deepwater', 'Three instruments measure the same star from different angles. A pair of hands at each makes the work swift. A lone surveyor can set them one at a time.'],
    [sky, 'The Inverted Sky', 'gloom', 'The last stair ends on a dome of glass. Underfoot, cold blue stars swim in the black. If the party lost the chart, let them prick a fresh one using the points on the glass.'],
  ].map(([draw, ...data]) => {
    const d = deck(...data);
    draw(d);
    return d;
  });
  const landings = [[30,11],[49,30,'stairs',90],[30,49],[20,30,'stairs',90],[30,11],[30,30]];
  landings.forEach((args, i) => passage(levels[i], levels[i+1], ...args));
}
