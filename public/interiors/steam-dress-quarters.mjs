import { onPiece } from './construction.mjs';
import { isLightSource, lightSettings } from './light-sources.mjs';
import { prop } from './model.mjs';
import { accentLight, lightRooms, roomsOf } from './steam-dress-kit.mjs';
import { townStyle } from './steam-dress-palettes.mjs';
import { dressAvenue } from './steam-dress-quarters-streets.mjs';

// In street address order. Each display belongs to the trade of its hall.
// Rows give the asset, x, y, optional rotation and optional scale.
const halls = {
  kana: [['transit-points',34,36.5,-90], ['city-commerce-courier',42,28.5], ['transit-turbine',38,26.25,0,1]],
  rain: [['transit-meter',42,31.25], ['city-market-cloth',46,33.75], ['home-pastry-case',47.5,30.75,90,1]],
  blood: [['trade-armourer-display',37.75,29.25,0,1], ['trade-jeweller-work',26.25,36.5,-90], ['city-financial-scales',51.75,43,90]],
  dashnormantica: [['transit-mould',36,24.75], ['transit-ammo',30,35.75,-90], ['home-roasting-spit',51,19.75]],
  graindonedain: [['trade-scrolls-display',29.75,39.75,-90], ['city-academia-telescope',36.7,38,90], ['wild-elven-silverfern',54,36.75,90]],
  ahenia: [['home-skittles',53.25,33.75,90,0.9], ['city-market-scale',42.25,22.5], ['home-dough-trough',53.25,40.25,90]],
  lilium: [['wild-feywild-mirror',42,42.25,0,0.64], ['wild-feywild-wishstone',57.25,37.25,90,1], ['wild-crystal-geode',32.75,31.5,-90,0.5]],
  vernie: [['city-academia-orrery',42,20.5,0,0.8], ['city-academia-globe',46.5,25.5], ['transit-valve-wheel',29.75,35.75,-90]],
  purlpurn: [['home-apple-basket',32.25,21.5], ['home-stag-sign',44.75,31.25,90], ['city-entertainment-conductor',33.25,32.75,-90]],
  granda: [['wild-volcanic-glass',42,41.5], ['wild-volcanic-obsidian',46.5,24.25,0,1], ['wild-jungle-bromeliad',49.5,35.25,90,1]],
  akhmedella: [['trade-auction-wares',40.25,27.75], ['trade-tobacco-hookah',46.5,32.75], ['city-market-spice',51.75,39.25,180]],
  holy: [['city-religion-reliquary',35.25,30.25,-90], ['city-religion-incense',53.25,32,90], ['home-bread-rack',44.75,31.75,90]],
  zenopolitan: [['city-harbour-traps',42.25,30.75], ['city-harbour-scales',49.25,34,180,1], ['wild-jungle-monstera',41.75,23.25]],
  leinum: [['home-potbelly',49.25,36.25,90], ['trade-tailor-display',37.75,36.25], ['home-game-toy',46.5,26]],
  xinagaom: [['wild-feywild-petals',35.25,37.25,-90], ['city-academia-star-chart',53.25,37.5,90], ['trade-florist-display',45.25,29.25,90,1]],
  satus: [['field-bedroll',42,27.75], ['field-wreath',46.5,24.25], ['field-cook-supplies',32.25,40.25,-90,0.64]],
  nym: [['field-supplies',40.5,32.25,90], ['transit-station-time',51.25,33.25,90], ['city-harbour-ropes',46.5,26.25]],
};

// Venue rows start with the existing object to pick out in the room.
const venues = {
  roadside: [['home-pub-fire','home-churn',11.75,3]],
  city: [['home-piano','realm-rain-umbrella',15.25,7]],
  adventurer: [['trade-cartography-work','city-academia-globe',18,18.25,180], ['lute','home-sewing-box',13.75,15.75]],
  pirate: [['ship-wheel','trade-smuggler-wares',15.5,4]],
  elven: [['harp','wild-elven-starlight',14.5,18.5,0,0.9]],
  beastfolk: [['home-cabaret','city-entertainment-mask',8.25,20.5]],
  dwarven: [['transit-boiler','transit-valve-wheel',26.75,9.75,90]],
  orcish: [['wyrm-skull','field-shield',10.75,5.75]],
  tea: [['tea-service','wild-glacier-frost-flower',9.75,8]],
  hookah: [['lotus-font','city-nightlife-perfume',13.5,18.75,180]],
  steam: [['station-clock','transit-meter',19.25,14.2]],
  syndicate: [['city-financial-vault','city-nightlife-cache',24.25,6.75,0,1]],
  vampire: [['organ','wild-bloodlands-petals',16.9,16]],
  hotel: [['home-orchestra','city-entertainment-conductor',20.75,6.5,90], ['city-academia-telescope','wild-crystal-frond',26,7,-90,0.64]],
  seaside: [['pearl-bath','wild-beach-conch',13.25,15,0,0.77], ['home-breakfast','wild-jungle-orchid',7.4,22.45,0,0.56]],
};

const exhibits = {
  'realm-kana-frozen-engine': ['#a4efff',52,'mist'],
  'depth-clock-dial': ['#ffe18a',37,'clock'],
  'depth-dragon-mask': ['#ff4f46',38],
  'depth-bat-mask': ['#c595ff',33],
  'transit-lathe': ['#ffb452',31,'cogs'],
  'glow-grill': ['#ff8845',42,'embers'],
  'astral-dial': ['#a0dfff',44,'arcana'],
  'wild-elven-moonwell': ['#99f6de',41,'ripple'],
  'depth-moon-altar': ['#edc0ff',48,'runes'],
  'depth-gem-cache': ['#8bd9ff',37,'crystal'],
  'realm-vernie-apparatus': ['#94dcff',44],
  'depth-school-seal': ['#c29bff',40,'arcana'],
  'transit-coil': ['#73d6ff',46,'lightning'],
  'realm-granda-pool': ['#70e9df',43],
  'depth-centrifuge': ['#ff965c',36,'spin'],
  'lotus-font': ['#86ffee',36,'ripple'],
  'realm-holy-helios': ['#ffda80',56],
  'glow-crown': ['#ffdd9c',44],
  'glow-banquet': ['#ffe29a',52],
  'realm-leinum-swarm': ['#beffb5',51],
  'realm-xinagaom-frost-drum': ['#ffa2a9',41,'petals'],
  'glow-standing': ['#ffb456',46],
  'glow-cookpot': ['#ff985e',41,'steam'],
  'home-pub-fire': ['#ff9751',48,'flame'],
  'transit-boiler': ['#ffb45c',40,'steam'],
  'pearl-bath': ['#81edff',32,'steam'],
};

function furnish(f, s, focus, [asset,x,y,angle=0,scale=1.14]) {
  const rooms = roomsOf(f);
  const display = prop(asset,x,y,angle,scale);
  f.objects.push(display);
  // Keep the installed lights and the broad wash in the public rooms.
  // Reserve the local colour for smaller pools around the exhibits.
  const exhibit = exhibits[focus.asset];
  if (exhibit) {
    const [colour,radius,motion] = exhibit;
    accentLight(focus,radius,colour,107,42);
    if (motion) focus.motion = motion;
  }
  lightRooms(f,s,rooms,0,2);
  if (!exhibit) {
    // Books, instruments, beds and market goods need an external light.
    // Aim a nearby secondary fixture. Leave the main room light diffuse.
    const room = rooms.find(r => onPiece(r,focus)) ||
      f.objects.find(o => o.kind === 'floor' && onPiece(o,focus));
    const distance = o => Math.hypot(focus.x-o.x,focus.y-o.y);
    const fixtures = f.objects.filter(o => isLightSource(o) && o !== focus &&
      room && onPiece(room,o) && distance(o) < 11).sort((a,b) => distance(a)-distance(b));
    const lamp = fixtures.find(o => (o.light?.bounce ?? 0) < 65) || fixtures[0];
    if (lamp) {
      const angle = Math.atan2(focus.y-lamp.y,focus.x-lamp.x)*180/Math.PI-lamp.angle;
      const direction = ((lamp.flip ? 180-angle : angle)+720)%360;
      if (!rooms.includes(room)) {
        // The breakfast terrace has no ceiling to bounce light from.
        accentLight(lamp,40,s.warm,120,21);
        Object.assign(lamp.light,{cone:170,direction,shadow:35});
      } else if (lamp.light?.bounce >= 65) {
        // A bedside lantern or counting lamp must also light its room.
        Object.assign(lamp.light,{cone:230,direction});
      } else {
        accentLight(lamp,Math.round(distance(lamp)*5+17),s.cool,110,24);
        Object.assign(lamp.light,{cone:95,direction});
      }
    }
  }
  for (const o of f.objects) {
    if (!isLightSource(o) || o.light) continue;
    const {color,radius,brightness} = lightSettings(o);
    accentLight(o,Math.min(43,Math.round(radius)),color,Math.min(99,brightness),28);
  }
}

// The venue catalogue also serves other campaigns. Only the freshly made
// local copies inherit the city shore, snow line and planting.
const landscape={
  syndicate:{ground:{water:'bloodtide',oldroad:'blackpavers'}},
  tea:{ground:{blossom:'snowdunes',grass:'snow'},plants:{
    'wild-elven-birch':'wild-snow-birch','wild-forest-mossstone':'wild-snow-snowcap',
  }},
  beastfolk:{ground:{pine:'beach',needles:'fernbank',trail:'shellbrick',dirt:'beach'},plants:{
    'wild-pine-cedar':'wild-jungle-kapok','wild-autumn-apple':'wild-jungle-banana',
    'wild-pine-spruce':'wild-beach-coconut','wild-pine-spruce-young':'wild-beach-palm-sapling',
    'wild-pine-pine':'wild-jungle-fig','wild-forest-oak':'wild-beach-fan','wild-pine-juniper':'wild-jungle-monstera',
    'wild-pine-cones':'wild-beach-shells','wild-pine-needles':'wild-jungle-fronds',
    'wild-pine-spruce-stump':'wild-jungle-bromeliad','wild-pine-spruce-fallen':'wild-beach-driftwood',
    'wild-forest-bracken':'wild-jungle-fern',
  }},
};
function shore(f,key){
  const scene=landscape[key];
  if(!scene)return;
  for(const o of f.objects){
    if(o.kind==='floor'&&o.layer==='terrain'&&scene.ground[o.style])o.style=scene.ground[o.style];
    if(o.kind==='prop'&&!o.name&&!o.note&&!o.interaction&&scene.plants?.[o.asset])o.asset=scene.plants[o.asset];
  }
}

export function dressSteamQuarter(plan, slug, key) {
  const s = townStyle(slug);
  if (!s) return plan;
  if (key === 'realm-quarter-' + s.region) {
    const [street,...interiors] = plan.floors;
    dressAvenue(street,s);
    for (const [i,f] of interiors.entries()) {
      const focus = f.objects.find(o => o.kind === 'prop' && o.name);
      furnish(f,s,focus,halls[s.region][i]);
    }
  } else if (Object.hasOwn(venues,key)) {
    for (const [i,f] of plan.floors.entries()) {
      if(!i)shore(f,key);
      const [asset,...display] = venues[key][i];
      furnish(f,s,f.objects.find(o => o.asset === asset),display);
    }
  }
  return plan;
}
