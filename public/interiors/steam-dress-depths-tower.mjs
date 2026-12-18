import { polar } from './reaches-drawing.mjs';
import { around, brass, flame, frost, light, pearl, rose, sides, violet } from './steam-dress-depths-kit.mjs';

function platform({ art, find, put }) {
  art({
    cobble:'blackpavers', tile:'sunmosaic', marble:'pavonazzo', brick:'yardsteel', night:'onyxhall',
    walnut:o => o.h > 20 ? 'marquetry' : 'walnut',
  }, {
    bench:'culture-steampunk-bench', chair:'realm-kana-seat', 'sun-banner':'realm-kana-standard',
    lantern:o => o.y === 6 ? 'glow-gas' : 'glow-foundry',
  });
  // The headlamps point away from the carriages. Passenger coaches on the
  // west track, a mail van and a loaded freight wagon on the east.
  for (const engine of find('locomotive')) {
    const s = Math.sign(engine.angle), x = engine.x;
    light(engine, brass, 73, 123, { cone:54, flicker:4 });
    put('fx-steam', x, engine.y + s*4.4, 1.65);
    put(s < 0 ? 'transit-coach' : 'transit-boxcar', x, engine.y - 12*s, 1.54, engine.angle);
    put(s < 0 ? 'transit-saloon' : 'transit-freight-car', x, engine.y - 23*s, 1.54, engine.angle);
    light(put('transit-semaphore', 30 + s*16, engine.y + s*9, 1.3), s < 0 ? pearl : rose, 37);
    put('transit-points', 30 + s*16, 16, 1.18, s*90);
    for (const y of [23,37]) light(put('glow-orbits', 30 + s*3, y, 1.08), brass, 56, 111);
    light(put('realm-kana-beacon', 30 + s*8, 47, 1.3), frost, 49);
  }
  for (const o of find('glow-foundry')) light(o, brass, 45, 98, {nightOnly:true});
  for (const x of [21.5, 38.5]) put('culture-steampunk-shelf', x, 14.6, 1.12);
  for (const y of [22, 30, 38]) put('transit-loaded-belt', 45.7, y, 1.25, 90);
  put('transit-manifest', 44.8, 42);
  put('transit-parcel', 46, 43.8, 1.4, -12);
  put('realm-kana-roundel', 30, 47.8, 1.33);
  light(find('station-clock')[0], frost, 49, 106, {flicker:0}).motion = 'clock';
  light(put('depth-clock-dial', 30, 10, 2.2), frost, 42, 91);
}

function cathedral({ art, find, put }) {
  art({gloom:'coalfield', brick:'copperhex', walnut:'chevronwood', stone:'riveted', ash:'ironmesh'},
    {lantern:'glow-foundry', mosaic:'depth-clock-dial'});
  light(find('depth-clock-dial')[0], flame, 74, 120, {flicker:13});
  find('clock-train')[0].motion = 'cogs';
  for (const o of find('glow-foundry')) light(o, o.y < 42 ? brass : flame, 36, 92);
  for (const o of find('forge')) light(o, flame, 38, 118);
  for (const o of find('grate')) o.motion = o.x > 36 ? 'steam' : 'off';
  for (const s of sides) {
    put('transit-hydraulic', 30 + 3*s, 12.5, 1.04, 90);
    put('transit-gears', 10 + 2.45*s, 30.5, .92);
    light(put('transit-panel', 50 + 2.9*s, 27.1), frost, 28);
    put('transit-tank-vessel', 50 + 2.7*s, 33.25, .93);
    light(put('transit-boiler', 30 + 6.9*s, 30, 1.03), flame, 40);
    light(put('transit-dynamo', 30, 30 + 7*s, 1.14), frost, 43, 107);
    // Outboard stacks stand below the flywheel in the open shaft.
    for (const t of sides) {
      const x = 30 + 16*s, y = 30 + 16*t;
      put('transit-refinery', x, y, 1.45).alpha = .77;
      light(put('transit-chimney', x + 3*s, y + 3*t, 1.38), flame, 43, 80, {flicker:21});
      put('transit-twin-lines', x - 3*s, y - 3*t, 1.65, 45*t*s);
    }
  }
  put('realm-kana-frozen-engine', 30, 6.4, .94);
}

function galleries({ art, find, put }) {
  art({shale:'stardust', walnut:'blackwood', ash:'riveted', boardwalk:'teakdeck'}, {lantern:'glow-storm'});
  for (const o of find('glow-storm')) light(o, o.y < 30 ? frost : brass, 39, 101);
  for (const [i,o] of find('station-clock').entries()) {
    light(o, [brass,rose,frost][i], 54, 118, {flicker:0}).motion = 'clock';
    put('fx-pendulum', o.x, o.y + 3.8, 1.7);
  }
  for (const s of sides) {
    const x = 30 + s*20;
    put('depth-escapement', x, 17.3, 1.36, s*90);
    put('transit-gears', x, 43.3, 1.27);
    put('realm-kana-standard', x + s*2.7, 29.8, 1.48, s*90);
    put('transit-windsock', 30 + s*13.4, 12.2, 1.22, -9);
    put('wild-sky-cloud-bank', 30 + s*9, 52.3, 1.9, 7*s);
    put('depth-chimes', 30 + s*7, 16, 1.23);
  }
  put('transit-glider', 39, 6, 1.18, 26).alpha = .72;
  put('fx-birds', 19, 6, 1.62, -16);
  put('fx-mist', 37, 51, 2.16);
}

function berth({ art, find, put }) {
  art({ash:'riveted', walnut:o => o.h > 1 ? 'herringbone' : 'goldleaf', night:'onyxhall'}, {
    'brass-plane':'realm-kana-ornithopter', 'sun-banner':'realm-kana-standard',
    lantern:'realm-kana-beacon', telescope:'city-academia-telescope',
  });
  for (const o of find('realm-kana-beacon')) light(o, o.x < 30 ? pearl : brass, 35, 112);
  for (const s of sides) {
    put('transit-threshold', 30 + s*23.65, 30, .67, s*90);
    put('transit-windsock', 30 + s*20, 25.3, 1.27, s < 0 ? 180 : 0);
    light(put('glow-search', 30 + s*21, 35.4, 1, s > 0 ? 200 : -20),
      '#ffdf9a', 94, 128, {cone:44});
    light(put('glow-gas', 30 + s*7, 16.4, 1.24), brass, 53);
    light(put('glow-foundry', 30 + s*4.9, 53.6), frost, 42);
    put('realm-kana-office', 30 + s*4.35, 9.2, .95);
  }
  put('transit-rotor', 21.8, 45.7, 1.07);
  put('transit-manifest', 37.7, 45.8, 1.2);
  put('transit-cargo', 24.7, 45.4, 1.4);
  put('transit-tea', 39.6, 35.6, 1.14);
  put('transit-parcel', 41.4, 35.6, 1.2, -16);
  put('transit-fuel', 26.3, 35.3, .92);
  light(put('transit-sky-liner', 9.4, 50.2, 1, -14),brass,47,83,{nightOnly:true});
  light(find('brass-plane')[0],brass,36,82,{nightOnly:true});
  light(put('glow-gas',30,42.85,1.21),brass,41);
  put('wild-sky-cloud-bank', 47, 8, 2.2, 4);
  put('fx-birds', 49, 11, 1.75);
  light(find('chart-table')[0], frost, 47, 95, {flicker:0});
}

function garden({ art, find, put }) {
  art({marble:'pavonazzo', night:'bluefret', moss:'fernbank', snow:'snowdunes', ice:o => o.layer==='indoor'?'prismglass':'ice'},
    {'snow-fir':'wild-snow-spruce', lantern:o => o.y < 30 ? 'glow-tea' : 'glow-tide', orb:'realm-kana-beacon'});
  for (const o of find('realm-kana-beacon')) light(o, pearl, 35, 92);
  for (const o of find('glow-tea')) light(o, brass, 44, 115);
  for (const o of find('glow-tide')) light(o, frost, 44, 101);
  for (const s of sides) {
    const x = 30 + s*11.5;
    put('wild-sky-windpine', x - s*2, 18.8, .82);
    put('wild-glacier-frost-flower', x - s*2.5, 41.7, 1.4);
    put('wild-snow-drift', x + 2*s, 46, 1.3);
    put('fx-snow', x+s*1.1, 42.6, 1.46);
    put('fx-steam', x, 13.5, 1.82);
    put('wild-glacier-needles', 30 + s*17, 49, 1.42);
    put('wild-glacier-chips', 30 + s*16.5, 46.7, 1.26);
    put('wild-sky-plume', 30 + s*17, 11, 1.48);
    // The single heating line passes along the sill of both warm frames.
    for (let i=0; i<6; i++) put(i === 5 ? 'transit-outlet' : i === 2 ? 'transit-meter' : 'transit-pipe',
      30+s*(2*i+5), 10.1, 1, s < 0 ? 180 : 0);
    light(put('transit-boiler', 30 + s*5.7, 9.6, .85), brass, 39);
    light(put('depth-frost-focus', 30 + s*6.4, 50.3, 1.22), frost, 48);
  }
  light(find('lotus-font')[0], pearl, 52, 112, {flicker:0}).motion='ripple';
}

function mirrors({ art, find, put }) {
  art({shale:'stardust', night:'onyxhall', tile:'blackoctagon', boardwalk:'teakdeck', ash:'riveted',
    marble:o => o.x < 30 ? 'travertine' : 'aetherglass', oak:o => o.y > 30 ? 'rosebrick' : 'chevronwood'},
    {lantern:'glow-gas', orb:'realm-kana-beacon'});
  const hours = [rose,'#ffe58f','#ec96cd',frost];
  for (const [i,o] of find('moon-mirror').entries()) {
    const a=45 + i*90, [x,y]=around(22,a);
    // Four different colours of light, all aimed back at the heliostat.
    light(o,hours[i],133,132,{direction:90,cone:28,flicker:0});
    for (const lamp of find('realm-kana-beacon'))
      if (Math.hypot(lamp.x-x,lamp.y-y)<6) light(lamp,hours[i],48,112);
    put('depth-timeplate',...polar(x,y,2.4,a+180),1.35,a);
    put('depth-chimes',...polar(x,y,4.7,a),1.35,a+90);
  }
  for (const s of sides) {
    put('transit-gears', 30+6.6*s, 26.6, .9);
    put('wild-sky-cloud-bank', 30+19*s, 30, 1.84, 11*s);
    put('wild-sky-clouds', 30+4.4*s, 48.5, 1.6, -12*s);
  }
  light(find('astral-dial')[0], pearl, 52, 97, {flicker:0});
}

function crown({ art, find, put }) {
  art({walnut:'brassgear', sand:'goldleaf', night:o=>o.layer==='ground'?'stardust':'onyxhall',
    ice:o=>o.layer==='indoor'?'iceblock':'ice'}, {lantern:'glow-gas', orb:'realm-kana-beacon'});
  for (const o of find('glow-gas')) light(o,brass,47,105);
  for (const o of find('realm-kana-beacon')) light(o,frost,60,117);
  for (const [i,o] of find('clock-train').entries()) {
    o.motion='cogs';
    light(o,i%2 ? brass : frost,31,86,{flicker:0});
  }
  for (let i=0;i<12;i++) {
    const a=15+i*30;
    put('depth-timeplate',...around(15.6,a),1.42,a+90);
    if (i%3===0) {
      put('wild-sky-cloud-bank',...around(24,a),1.72,a-90);
      put('fx-mist',...around(21.1,a),1.37,a-90);
    }
  }
  for (const s of sides) for (const t of sides) {
    const x=30+22*s, y=30+22*t;
    light(put('wild-sky-starfall',x,y,1.3),frost,41,87);
    put('wild-sky-stars',x-4*s,y-1.6*t,1.1);
  }
  light(find('ice-prism')[0], frost, 76, 134, {flicker:3}).motion='snow';
  light(find('astral-dial')[0], brass, 53, 108, {flicker:0});
}

export const tower = [platform, cathedral, galleries, berth, garden, mirrors, crown];
