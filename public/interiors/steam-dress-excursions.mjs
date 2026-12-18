import { catalog, mapSize, prop } from './model.mjs';
import { isLightSource, lightSettings } from './light-sources.mjs';
import { industry } from './steam-dress-excursions-industry.mjs';
import { gardens } from './steam-dress-excursions-gardens.mjs';
import { winter } from './steam-dress-excursions-winter.mjs';
import { harbours } from './steam-dress-excursions-harbours.mjs';

// The same base template may appear outside the atlas. Resolve the art
// direction by both its Steam location and template key, never a user title.
const destinations = {...industry, ...gardens, ...winter, ...harbours};
const localFurniture = new Set(['bed','chair','stool','bench','table','desk','bar','rug','screen','chest','hearth']);
const household = {
  'double-bed':'home-bed-wealthy', 'canopy-bed':'home-bed-royal', crib:'home-crib',
  armchair:'home-chair-wealthy', 'high-chair':'home-chair-noble', sofa:'home-sofa-wealthy',
  vanity:'home-dressing-table', dresser:'home-drawers', wardrobe:'home-wardrobe-comfortable',
  bath:'home-bath-comfortable', nightstand:'home-bedside', stove:'home-potbelly', oven:'home-stone-oven',
  'kitchen-counter':'home-counter-working', pantry:'home-open-pantry', bookcase:'home-bookcase',
  'card-table':'home-poker', cards:'home-hand', 'tavern-board':'home-tavern-board',
  'bedroll':'field-bedroll', 'travel-pack':'field-pack', woodpile:'field-firewood', tent:'field-traveller-tent',
  candle:'glow-finger', candles:'glow-wake', candelabra:'glow-branches', brazier:'glow-iron',
  fireplace:'glow-hearth', campfire:'glow-cookpot', forge:'glow-smith', 'floor-lamp':'glow-fringe',
  chandelier:'glow-ball',
};
function fitting(asset, design, culture, index) {
  const special = design.fittings[asset];
  if (special) return Array.isArray(special) ? special[index % special.length] : special;
  if (asset === 'lantern') return design.lamp;
  if (localFurniture.has(asset)) return 'culture-' + culture + '-' + asset;
  if (asset === 'tankard') return 'culture-' + culture + '-vessel';
  return household[asset] || asset;
}

function illuminate(o, design, featured, beam) {
  if (!isLightSource(o)) return;
  const base = lightSettings(o);
  const type = catalog.get(o.asset).light || o.asset;
  const flame = ['forge','candle','candles','brazier','hearth','fireplace','bonfire','oven','campfire'].includes(type);
  // A dim pool at a table, brighter at an entrance. Keep repeated lamps,
  // crystals and embers local so their bounced light doesn't bleach the floor.
  const length = Math.max(o.w,o.h);
  const reach = featured ? Math.min(60, 19 + 10*length) : Math.min(34, 12 + 6*length);
  const radius = Math.round(Math.min(reach, Math.max(base.radius, featured ? 24 : 12)));
  o.light = {
    radius, color: flame ? base.color : design.accent,
    brightness: featured ? 103 : Math.min(86,base.brightness),
    bounce: featured ? 46 : 24, flicker: flame ? Math.min(21,base.flicker) : 3,
    ...beam,
  };
}

// The tall side rooms in the two-storey estates have a working island in
// the centre. Add a second activity at the far wall, clear of the doorway.
const wings = {
  Dormitory:['home-bunk','home-bunk','glow-drip','home-boots'],
  Library:['city-academia-library','trade-books-work','glow-orbits','home-spectacles'],
  Kitchen:['home-range','home-bread-rack','glow-coal','home-dough-trough'],
  Workshop:['trade-blacksmith-display','transit-lathe','glow-mine','city-industrial-toolbox'],
  Records:['trade-scrolls-display','trade-books-work','glow-gas','field-scrolls'],
  Treasury:['city-financial-vault','city-financial-scales','glow-crescent','city-financial-coffer'],
  Council:['city-financial-council','city-financial-judge','glow-banquet','city-financial-ballot'],
  Laboratory:['trade-alchemy-display','trade-alchemy-work','glow-elixir','city-academia-potions'],
  Salon:['home-salon-booth','home-piano','glow-swan','city-nobles-vase'],
  Orangery:['wild-jungle-banana','wild-jungle-fig','glow-fleur','wild-jungle-bromeliad'],
  Chapel:['city-religion-reliquary','city-religion-confessional','glow-chapel','city-religion-incense'],
  Linen:['home-towel-stand','home-laundry-basket','glow-pearl','home-washboard'],
  'Changing rooms':['home-closet','home-valet','glow-tea','home-towel-stand'],
};
function wingDetails(room) {
  const zone = wings[room.name];
  if (!zone || room.w < 10 || room.h < 20) return [];
  const [left,right,lamp,tool] = zone, dx = room.w*.24;
  const y = room.y - room.h/2 + 3.8;
  return [[left,room.x-dx,y,.9], [right,room.x+dx,y,.9], [lamp,room.x,y+1,.8],
    [tool,room.x+dx,room.y+room.h/2-3.5]];
}

export function dressSteamExcursion(plan, slug, key) {
  const site = destinations[slug];
  if (!site?.maps || !Object.hasOwn(site.maps, key)) return plan;
  const [w,h] = mapSize(key), dx = Math.floor((plan.width-w)/2), dy = Math.floor((plan.height-h)/2);
  for (const [i,level] of plan.floors.entries()) {
    const design = site.maps[key][i];
    if (!design) continue;
    const counts = new Map(), extras = [];
    for (const o of level.objects) {
      if (o.kind === 'room') extras.push(...wingDetails(o));
      if ((o.kind === 'floor' || o.kind === 'room') && !o.route && design.surfaces[o.style])
        o.style = design.surfaces[o.style];
      if (o.kind !== 'prop' || o.name || o.note || o.toFloor || o.interaction || o.hidden ||
          o.steamLink || o.destination || o.structure) continue;
      const n = counts.get(o.asset) || 0;
      counts.set(o.asset,n+1);
      const asset = fitting(o.asset, design, site.culture, n);
      if (asset !== o.asset) {
        // Hulls and carts in the transport pack are drawn across the sheet.
        // Match their bow or hitch to the original long axis without moving it.
        if (['rowboat','covered-wagon'].includes(o.asset)) {
          [o.w,o.h] = [o.h,o.w];
          o.angle += 90;
        }
        // Keep small, round props such as flowers and serving dishes inside
        // their original space without stretching them across the entire table.
        const meta = catalog.get(asset);
        const ratio = o.w * meta.h / (o.h * meta.w);
        if (ratio > 1.65 && o.asset !== 'bar') o.w /= ratio;
        if (ratio < .6) o.h *= ratio;
        o.asset = asset;
      }
      if (['runner','round-rug','peacock-divan','cushion','chaise','curtain','mat'].includes(o.asset))
        o.fabric = site.fabric;
      if (['column','post','railing','long-table','round-table','side-table','writing-desk'].includes(o.asset))
        o.finish = site.finish;
      illuminate(o,design,false);
    }
    const add = ([asset,x,y,scale,angle,beam],ox,oy) => {
      const o = prop(asset,x+ox,y+oy,angle,scale);
      illuminate(o,design,true,beam);
      level.objects.push(o);
    };
    for (const piece of extras) add(piece,0,0);
    for (const piece of design.pieces) add(piece,dx,dy);
  }
  return plan;
}
