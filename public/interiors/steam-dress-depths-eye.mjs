import { polar } from './reaches-drawing.mjs';
import { around, brass, frost, light, pearl, rose, sea, sides, violet } from './steam-dress-depths-kit.mjs';

// Keep the dry masonry and the open shaft distinct, even with the lights out.
// The same eye contracts with the four different diameters of the descent.
function throat(put, diameter) {
  const sink = put('realm-vernie-sink', 30, 30, diameter/7.9);
  sink.motion = 'current';
  return sink;
}

function soundingRing({ art, find, put }) {
  art({
    deepwater:o => o.layer==='indoor' ? 'luminoussea' : 'deepwater',
    water:o => o.layer==='indoor' ? 'seaglass' : 'oceanfoam', boardwalk:'teakdeck', ash:'driftplank',
    night:'bluefret', marble:'pavonazzo',
  }, {lantern:'glow-pier', 'rope-coil':'transit-rope'});
  throat(put, 22.2);
  for (const [i,o] of find('glow-pier').entries()) light(o,i%2 ? pearl : brass,35,92,{flicker:4});
  for (const s of sides) {
    put('transit-capstan', 30 + s*7, 11.6, 1.32);
    light(put('glow-whale', 30 + s*2.35, 54.8, 1.24), brass, 34);
    put('realm-vernie-standard', 30 + s*9.3, 47.15, 1.45, -19*s);
    put('transit-bollard', 30 + s*6.6, 50.2);
    put('wild-beach-surf', 30 + s*20.8, 48, 1.26, 45*s);
    put('wild-beach-surf', 30 + s*18.6, 9.5, 1.26, -45*s);
    put('fx-current', 30 + s*26, 30, 1.67, 90*s);
  }
  put('transit-crane',47.1,21,1.22,72);
  put('transit-iron-box',50.4,25,1.2);
  put('transit-nets',47.5,37.7,1.54,28);
  put('city-harbour-cargo',44.3,42.7,1.3,-56);
  put('realm-vernie-office',13.5,20.8,1.3,-60);
  put('city-academia-star-chart',13.5,20.8,1.4,-61);
  put('transit-manifest',10.7,24.3,1.34,-10);
  put('city-harbour-ropes',12.15,38.7,1.43,18);
  light(put('realm-vernie-beacon',10.3,33.85,1.2),violet,51);
  light(put('glow-search',50.1,34,1.1,188),pearl,91,117,{cone:50});
}

function locks({ art, find, put }) {
  art({
    water:o=>o.layer==='ground'?'kelpforest':'water', stone:'riveted', night:'malachite',
    marble:'pavonazzo', deepwater:'luminoussea',
  }, {orb:'glow-tide'});
  throat(put,15.2);
  const colours = [sea,brass,violet,frost];
  for (const [i,o] of find('glow-tide').entries()) light(o, colours[Math.floor(i/2)], 48, 108);
  for (const [i,a] of [0,90,180,270].entries()) {
    for (const s of sides) {
      const bearing = a+30*s;
      put('transit-tank-vessel', ...around(21.3,bearing), 1.13, bearing+90);
      put('transit-meter', ...around(18.9,bearing), 1.19, bearing);
      if (s>0) put('fx-bubbles',...around(26.9,a+24),1.42);
    }
    light(find('foundry-wheel')[i],colours[i],44,110,{flicker:3});
    light(put('transit-panel', ...around(23.1,a-9.5), 1.15,a+90),colours[i],36,92);
    put('transit-pump', ...around(23.1,a+9.5), 1.11,a+90);
    put('wild-underwater-reef',...around(29,a+40),1.7,a+130);
  }
  for (const o of find('grate')) o.motion='bubbles';
  for (const [i,o] of find('sluice-wheel').entries()) light(o,[frost,sea,brass][i],32,104,{flicker:0});
}

function lecture({ art, find, put }) {
  art({deepwater:'luminoussea', marble:'pavonazzo', tile:'seaglass', walnut:'chevronwood', night:'bluefret'},
    {lantern:'realm-vernie-beacon', orb:'glow-coral', bookshelf:'city-academia-library', stool:'culture-gnomish-stool'});
  // The school’s five-point star appears on the standard, lamps and lectern dais.
  put('realm-vernie-roundel',30,20,1.36);
  light(put('city-academia-board',25.35,18.05,1.35),brass,43,91);
  put('city-academia-board',34.65,18.05,1.35);
  for (const s of sides) {
    put('realm-vernie-standard',30+s*9.4,35,1.43,s*90);
    light(put('glow-orbits',30+s*7.9,27.7,1.1),brass,60,101);
    light(put('glow-branches',30+s*3.35,13.4),brass,35);
    put('city-academia-potions',7.9,30+s*6.55,1.05,90);
    light(put('wild-underwater-plankton',30+s*7.5,47.5,1.31),sea,39,93).motion='bubbles';
    for (const t of sides) {
      const x=30+s*17.9, y=30+t*17.9;
      put('wild-underwater-reef', x,y,1.64,24*s*t);
      put('wild-underwater-stag-coral', x+2.7*s,y+2.14*t,1.18,13);
      light(put('wild-underwater-plankton',x-1.6*s,y-1.45*t,1.7), sea,45,91).motion='bubbles';
    }
  }
  for (const o of find('fish')) o.motion='bubbles';
  light(find('globe')[0],violet,47,105,{flicker:0}).motion='arcana';
  light(put('realm-vernie-apparatus',14.2,34.1,1.05),violet,36);
  light(put('glow-whale',51.7,26.4,1.33),brass,48);
  put('transit-parcel',47,24.2);
  put('city-harbour-ropes',52,33.45,1.32);
}

function nautilus({ art, find, put }) {
  art({deepwater:o=>o.layer==='ground'?'deepwater':'luminoussea', night:'malachite', ash:'driftplank'},
    {orb:'glow-tide', boulder:o=>o.x>32?'wild-underwater-sponge':'wild-underwater-stag-coral',
      crystals:'wild-underwater-plankton'});
  throat(put,4.2);
  for (const [i,o] of find('glow-tide').entries())
    light(o,[brass,pearl,sea,frost][Math.floor(i/4)],36,104,{flicker:15});
  for (const [i,o] of find('grate').entries()) if (i%2===0) o.motion='bubbles';
  for (const [i,o] of find('wild-underwater-plankton').entries()) {
    light(o,i%2 ? sea : violet,50,82);
    o.w=o.h=3.1;
    const a=30+i*60;
    put('wild-underwater-reef',...around(26.65,a-10),1.76,a+76);
    put('wild-underwater-kelp',...around(28,a-5),1.29,a+16);
    put('wild-underwater-fragments',...around(26,a-17),1.37,a);
  }
  put('depth-hull',39.8,46.6,1.37,-52);
  put('transit-anchor',42.3,42.96,1.2,36);
  light(find('geode')[0],pearl,45,123,{flicker:4}).motion='ripple';
}

function choir({ art, find, put }) {
  art({water:'deepwater', night:'onyxhall', tile:'waveceramic', marble:'pavonazzo', moss:'malachite', walnut:'blackwood'},
    {orb:'glow-coral', candles:'glow-wake', pew:'culture-celestial-bench'});
  for (const o of find('glow-coral')) light(o,sea,46,99);
  for (const s of sides) {
    for (const y of [20.4,39.6]) light(put('glow-sailor',30+s*2.1,y,1.16),brass,49,94);
    for (const y of [19.25,40.75]) put('realm-vernie-standard',30+s*10.6,y,1.52);
    put('depth-shell-altar',30+s*22,29.9,1.16,90*s);
    put('wild-underwater-cowries',30+s*22,37.9,1.3,8*s);
    light(put('glow-tide',30+s*8.6,52.4,1.3),frost,38,95);
    light(put('realm-vernie-beacon',30+s*3.2,7.8,1.37),violet,45);
    for (const t of sides) {
      const x=30+s*19.4, y=30+t*19.5;
      put('wild-underwater-reef',x,y,2.1,31*s*t);
      put('depth-hull',x+s*1.82,y+t*1.1,1.7,32*s*t);
      put('transit-mast',x-2.8*s,y+2*t,1.36,-32*s*t);
      put('wild-underwater-kelp',x-1.95*s,y-1.36*t,1.36,17);
      light(put('wild-underwater-plankton',x-2.3*s,y-3.1*t,1.45),sea,47,91);
    }
  }
  light(find('organ')[0],brass,56,110,{flicker:6}).motion='mist';
  light(find('altar')[0],pearl,48,105,{flicker:0}).motion='arcana';
}

function soundings({ art, find, put }) {
  art({deepwater:'luminoussea', tile:'bluefret', night:'onyxhall', marble:'pavonazzo', ash:'riveted'},
    {orb:'realm-vernie-beacon', crystals:'wild-crystal-sapphire'});
  for (const [i,a] of [270,30,150].entries()) {
    const [x,y]=around(20,a), hue=[brass,frost,violet][i];
    for (const s of sides) {
      put(['transit-iron-box','city-academia-telescope','transit-rope'][i], ...polar(x,y,4.6,a+104*s),1.22,a+90);
      light(find('realm-vernie-beacon')[2*i+(s+1)/2],hue,47,116);
    }
    put('realm-vernie-roundel',...polar(x,y,i?1:3.8,a),1.29,a+90);
    const [u,v]=around(23,a+58);
    put('wild-underwater-current',u,v,2.3,a);
    light(put('wild-underwater-pearl',u,v,1.14),hue,56,88).motion='bubbles';
    put('wild-underwater-kelp',...around(25,a+48),1.72,a+30);
    put('wild-underwater-reef',...around(22,a+72),1.63,a+168);
  }
  light(find('summoning-seal')[0],sea,47,92,{flicker:0}).motion='runes';
}

function invertedSky({ art, find, put }) {
  art({gloom:'deepwater', marble:'pavonazzo', deepwater:'luminoussea', night:o=>o.w>40?'waveceramic':'stardust'});
  // A separate family of pin lights for each of the three movable star charts.
  for (const [i,o] of find('orb').entries()) {
    if (i<8) {
      o.asset='realm-vernie-beacon';
      light(o,sea,52,105);
    } else {
      const n=i-8;
      light(o,[frost,pearl,violet][Math.floor(n/6)],n%5 ? 24 : 34,117,{flicker:3});
      if (n%6===0) o.motion='arcana';
    }
  }
  for (const s of sides) for (const t of sides) {
    const x=30+s*20.8, y=30+t*20.8;
    put('wild-underwater-current',x,y,1.85,35*s*t);
    light(put('wild-underwater-plankton',x,y,2.36),sea,49,85).motion='bubbles';
    put('wild-sky-stars',x+2.63*s,y-2.36*t,1.22);
  }
  light(find('moon-mirror')[0],pearl,56,111,{flicker:0});
  light(find('writing-desk')[0],brass,39);
  light(find('opal-coffer')[0],violet,40,107,{flicker:0});
  light(find('rope-coil')[0],pearl,46,92,{flicker:0});
  light(find('astral-dial')[0],frost,69,106,{flicker:0});
}

export const eye = [soundingRing, locks, lecture, nautilus, choir, soundings, invertedSky];
