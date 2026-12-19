import { town, polar, sides } from './steam-city-drawing.mjs';
import { bounds } from './model.mjs';
import { country, countryside, hinterland, plantOutskirts, common, railway, waterfront, yard, tradingYard } from './frontier-land.mjs';
import { frontierRooms } from './frontier-rooms.mjs';

const names = {
  law:'Sheriff’s Office & Jail', court:'County Courthouse', post:'Post & Telegraph',
  bank:'Savings Bank', store:'General Store', forge:'Blacksmith & Farrier', livery:'Livery Stable',
  chapel:'Frontier Chapel', guns:'Gunsmith', doctor:'Doctor’s Surgery', bakery:'Bread & Biscuits',
  harness:'Saddle & Harness', hotel:'Stagecoach Hotel',
};
const signs = {
  law:'west-sheriff-sign', bank:'west-bank-sign', saloon:'west-saloon-sign', hotel:'home-key-rack',
  store:'trade-general-sign', guns:'trade-hunting-sign', post:'city-commerce-sign', harness:'trade-leatherworker-sign',
  bakery:'trade-bakery-sign', doctor:'home-sun-sign', textiles:'trade-tailor-sign', trade:'trade-general-sign',
  fish:'trade-fishmonger-sign', salt:'trade-general-sign', gold:'west-gold-pan',
};
const porch = {
  law:'west-wanted', bank:'city-financial-scales', court:'city-commerce-directory', post:'city-residential-mailbox',
  saloon:'west-hitching-rail', hotel:'west-hitching-rail', forge:'anvil', guns:'west-rifle-rack',
  livery:'trough', horses:'trough', cattle:'field-hay-bale', station:'luggage', chapel:'city-religion-roses',
  logging:'woodpile', silver:'transit-ore', gold:'west-gold-pan', copper:'transit-ore', oil:'barrel',
  ferry:'rope-coil', fish:'city-harbour-net', orchard:'home-apple-basket', grain:'field-grain-sacks',
  house:'city-residential-mailbox', store:'field-handcart', doctor:'bench', harness:'west-hitching-rail',
};
const outbuildings = new Set(['livery','cattle','horses','grain','orchard','ferry','logging','coal','oil']);

function roofStyle(a, site, role) {
  if (outbuildings.has(role)) return 'west-barn';
  if (role === 'house') return site.theme === 'snow' ? 'frost' : a.pick(['clay','build-tollhouse','pine','slate']);
  if (role === 'chapel') return 'build-bell-tower';
  if (role === 'court') return 'court';
  if (role === 'station') return 'clock';
  if (['silver','copper','forge','stone'].includes(role)) return 'forge';
  return 'west-storefront';
}

function civicOffice(name) {
  if (/bank|savings|exchange|trust|treasury|customs|bond|toll/i.test(name)) return 'bank';
  if (/post|telegraph|mail|express/i.test(name)) return 'post';
  if (/court|hall|assembly|council|capitol|county house|registry|magistrate|claims/i.test(name)) return 'court';
  return 'law';
}

function directory(a, site) {
  const [office, lodging, industry] = site.landmarks;
  const civic = civicOffice(office);
  const standard = role => ({ role, name:names[role] });
  const trade = { role:site.specialty, name:industry, listed:true };
  const businesses = ['store','livery','forge','law','chapel','hotel','doctor','post','bank','guns','harness','bakery','court']
    .filter(k => k !== civic).map(standard);
  // The trade building, the public office and the saloon all face Main.
  const principal = [
    { role:civic, name:office, listed:true },
    { role:'saloon', name:lodging, listed:true },
    trade,
  ];
  if (site.station) principal.unshift({ role:'station', name:site.station, listed:true });
  const count = site.capital ? 16 : site.hub ? 12 : 8;
  if (principal.length + businesses.length < count) businesses.push({ name:'2 Market Square', role:'house' });
  const extra = businesses.splice(0, count - principal.length);
  for (let i = extra.length - 1; i > 0; i--) {
    const j = Math.floor(a.random() * (i + 1));
    [extra[i], extra[j]] = [extra[j], extra[i]];
  }
  const back = businesses.slice(0, site.capital ? 1 : site.hub ? 2 : 1);
  if (!site.hub && businesses[1]?.role === 'hotel') back.push(businesses[1]);
  const cottages = site.capital ? 4 : site.hub ? 3 : 2;
  const street = a.pick(['Cottonwood Row','Wagon Lane','Saddle Street','Church Lane','Coach Road']);
  for (let i = 0; i < cottages; i++)
    back.push({ name:(1 + i * 2) + ' ' + street, role:'house' });
  return { main:[...principal, ...extra], back, street };
}

function lantern(a, x, y, size = 1.65) {
  const o = a.light(x, y, size);
  o.light = { nightOnly:true, color:'#ffb95c', brightness:104 };
}

// Coordinates are taken at the outer edge of the porch. Local +y points
// toward the street, the same convention carryParty uses for the return.
function address(a, site, lot, x, y, angle, maxWidth) {
  const { role, name } = lot;
  const style = roofStyle(a, site, role);
  const w = Math.min(maxWidth, (lot.listed ? 17.5 : role === 'house' ? 11 : 13.5) + a.random() * 3);
  const aspect = style === 'west-storefront' ? 5.5 / 8 : style === 'build-bell-tower' ? 1 : .75;
  const h = w * aspect;
  const point = (u, v) => polar(...polar(x, y, u, angle), v, angle + 90);
  const porchWidth = w + .8;
  a.rect('boardwalk', ...point(0,-1.7), porchWidth, 3.8, angle);
  const center = point(0, -3.4 - h / 2);
  const inside = frontierRooms(a.plan, name, role, a.random);
  const roof = a.house('frontier-' + role, style, ...center, w, angle, name, inside);
  Object.assign(roof, { h, blocksMove:true, blocksSight:true });
  if (lot.listed) roof.frontierDoor = name;
  if (style === 'west-storefront') {
    roof.fabric = a.pick(['teal','red','moss','blue','leather']);
    const sign = signs[role];
    const upright = angle > 90 ? angle - 180 : angle;
    if (sign) a.put(sign, ...point(0, -3.4 - 1.5 * w / 8), upright, w / 8).layerId = 'roofs';
  }
  lantern(a, ...point(-w * .38, -1.6), 1.5);
  a.put(porch[role] || 'crate', ...point(.32 * w, -1.75), angle, 1.35);
  if (['saloon','hotel','livery','cattle','horses','harness'].includes(role)) {
    a.put('west-saddle-horse', ...point(w * .3, 1.5), angle - 7, 1.65);
    a.put('field-hoofprints', ...point(0, 3.5), angle + 5, 1.25);
  } else if (role === 'house') {
    a.put('field-rail-fence', ...point(-w * .33, .45), angle, 1.25);
    a.put('city-residential-planter', ...point(w * .33, .45), angle, 1.25);
  }
  return roof;
}

function mainStreet(a, site, x, y, directory, laneY) {
  const { plan, line, put, pick } = a;
  const perBlock = directory.main.length / 4;
  const railSide = pick(sides);
  const skew = pick([-7,-5,4,6,8]);
  const angles = pick([[0,skew],[skew,-skew],[skew,skew],[skew,0],[0,0]]);
  let station;
  // Two independently graded blocks meet at the well. Stations occupy the
  // first, level block on the railway side of the main crossing.
  const blocks = [railSide,-railSide].map((s, i) => {
    const angle = site.station && !i ? 0 : angles[i];
    const end = s < 0 ? x : plan.width - x;
    const along = (distance, across) => polar(...polar(x,y,s * distance,angle),across,angle + 90);
    const edge = y + s * end * Math.tan(angle * Math.PI / 180);
    const apron = Math.max(12, Math.abs(edge - y));
    const limit = end - 6;
    const span = (limit - apron) / perBlock;
    for (const [style, width] of [['dirt',16],['dustroad',11.5]]) {
      const last = x + s * end;
      const road = a.poly(style, [[x,y-width/2],[last,edge-width/2],[last,edge+width/2],[x,y+width/2]]);
      road.name = 'Main Street';
    }
    const north = [], south = [];
    for (const curb of sides) {
      line('boardwalk', 3.9, along(apron - 1, curb * 8.3), along(limit, curb * 8.3));
      for (let k = 0; k < perBlock; k++) {
        const distance = apron + (k + .5) * span;
        const slot = k * 4 + (curb > 0 ? 2 : 0) + i;
        const lot = directory.main[slot];
        const facing = angle + (curb > 0 ? 180 : 0);
        const roof = address(a, site, lot, ...along(distance, curb * 6.7), facing, span - 2.4);
        (curb > 0 ? south : north).push(roof);
        if (lot.role === 'station') station = roof;
      }
    }
    put('field-wheel-ruts', ...along(end - 8, 0), angle + 90, 2.35);
    put(i ? 'transit-stagecoach' : 'transit-prairie', ...along(end - 18, i ? 1 : -1), angle + (s > 0 ? 180 : 0), 1.75);
    put('field-fork-sign', ...along(11.5, 6), angle, 1.5);
    // Wheel tracks cut between roofs, joining both streets. Set the market
    // and camp back from the deepest eaves, with a lane for trading wagons.
    const alley = apron + span * Math.ceil(perBlock / 2);
    const bottom = Math.max(...south.map(o => bounds(o)[3])) + .75;
    const [u,v] = along(alley, 28);
    const cut = line('dirt', 2.25, along(alley, 7), [u,v], [u,laneY]);
    cut.name = i ? 'Stable alley' : 'Market alley';
    const stop = laneY - 5.3;
    const start = x + s * 10;
    const range = Math.abs(u - start) - 4.5;
    tradingYard(a, site, (u + start) / 2, (stop + bottom) / 2, range, stop - bottom, !i);
    if (site.hub) {
      const outside = s < 0 ? 4 : plan.width - 4;
      const gap = Math.abs(outside - u) - 5;
      tradingYard(a, site, (outside + u) / 2, (stop + bottom) / 2, gap, stop - bottom, !!i, true);
    }
    if (i) hinterland(a, site, x + s * (end / 2 + 3), site.station ? 8.2 : 1,
      end - 16, Math.min(...north.map(o => bounds(o)[1])) - .8, s);
    return { end, along };
  });
  if (site.station) railway(a, site, x, station);
  for (const { end, along } of blocks) {
    for (const s of sides) lantern(a, ...along(end - 4.1, s * 6.4));
  }
}

function backStreet(a, site, x, y, directory) {
  const { width:w } = a.plan;
  const { put, line, pick } = a;
  const { back, street } = directory;
  const side = pick(sides);
  const style = country[site.theme][2];
  const lotCount = Math.ceil(back.length / 2);
  // The old stock trail bends around the later town blocks. Front walks
  // meet the bend even where the lot line recedes from the road.
  const sweep = pick([0,2.5,4.5,6]);
  const turns = [[0,y-sweep],[9,y-sweep],[x-24,y+1],[x,y],[x+26,y],[w-12,y-sweep*.6],[w,y-sweep*.6]];
  line(style, 8, ...turns).name = street;
  line(site.theme === 'bayou' ? 'boardwalk' : 'track', 4.5, ...turns);
  for (const s of [side,-side]) {
    const end = s > 0 ? w - x : x;
    const pen = s !== side;
    const count = pen ? back.length : lotCount;
    const strip = end - (pen ? 36 : 13);
    const span = strip / count;
    for (let i = 0; i < count; i++) {
      const u = x + s * (8 + (i + .5) * span);
      const setback = 5 + a.random() * 3;
      line('boardwalk', 3, [u,y + 1 - sweep * .45], [u,y + setback + 2]);
      address(a, site, back.shift(), u, y + setback, 180, Math.min(16, span - 2));
    }
    if (pen) {
      const u = x + s * (end - 15);
      line('dirt', 5, [u,y - 2], [u,y + 7]);
      yard(a, site.specialty, u, y + 14, 180);
    } else {
      put('transit-wagon', x + s * (end - 12), y - sweep * (s < 0 ? .9 : .5), 0, 1.5);
    }
    put('field-signpost', x + s * 6.5, y + 5.5, 0, 1.85);
    lantern(a, x + s * 6, y - 5);
  }
}

// Nothing is instantiated by the atlas index. Generate one fresh street and
// its private rooms on demand, leaving all subsequent edits to the saved plan.
export function makeFrontierSettlement(site, locationId = '', name = site.name) {
  const w = site.capital ? 200 : site.hub ? 168 : 136;
  const water = ['delta','bayou'].includes(site.theme) || ['fish','ferry'].includes(site.specialty);
  const mainY = site.station ? 49 : 42;
  const laneY = mainY + (site.capital ? 48 : site.hub ? 45 : 42);
  const h = laneY + (water ? 46 : 29);
  const [base, , road] = country[site.theme];
  const a = town({ site, locationId, name }, w, h, base, site.name + ' streets');
  a.plan.atlasTemplate = site.key;
  const crossing = w / 2 + a.pick([-8,0,8]);
  const directoryRows = directory(a, site);
  countryside(a, site.theme);
  a.rect(road, crossing, h / 2, 10.5, h).name = 'Overland road';
  a.rect('track', crossing, h / 2, 5.5, h);
  a.oval('dirt', crossing, mainY, 17, 15);
  mainStreet(a, site, crossing, mainY, directoryRows, laneY);
  common(a, site, crossing, mainY);
  backStreet(a, site, crossing, laneY, directoryRows);
  if (water) waterfront(a, crossing, site);
  for (const s of sides) {
    a.put('west-telegraph', crossing + s * 6.7, mainY + s * 18, 0, 1.9);
    lantern(a, crossing - s * 6.7, mainY + s * 18);
  }
  plantOutskirts(a, site);
  return a.plan;
}
