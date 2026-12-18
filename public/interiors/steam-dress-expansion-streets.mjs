import { catalog, prop } from './model.mjs';
import { isRoof } from './large-towns.mjs';
import { onPiece } from './construction.mjs';
import { changeArt, craft, localArt } from './steam-dress-kit.mjs';
import { shine, dusk, beam } from './steam-dress-streets-light.mjs';

// Each town keeps its own planting, lanes, domestic and public rooflines,
// conveyances and watercraft as the player adds wards in any direction.
const towns = {
  kana:           ['orchardgrass','tramwood','tollhouse','steamhall','guild','steam-car','paddler'],
  graindonedain:  ['fernbank','leafpath','greenhouse','guild','tower-garden','carriage','canoe'],
  granda:         ['blossom','oysterpath','vineyard','bathhouse','sanctum','market','skiff'],
  ahenia:         ['orchardgrass','horsetrack','hayloft','tollhouse','guild','hay','dinghy'],
  akhmedella:     ['dune','dustroad','@shack','guild','imperial','market','barge'],
  holy:           ['blossom','shellbrick','canal','sanctum','bell-tower','carriage','@canal'],
  rain:           ['mossland','redsetts','canal','guild','bell-tower','cab','barge'],
  blood:          ['graveearth','blackpavers','tollhouse','corner-keep','crenel-tower','prison','dinghy'],
  leinum:         ['snowdunes','corduroy','@cabin','winter','tollhouse','@sledge','canoe'],
  xinagaom:       ['snowdunes','marshstones','winter','guild','imperial','wagon','skiff'],
  satus:          ['snow','milestone','@wind-shelter','winter','watchfire','supplies','canoe'],
  lilium:         ['blossom','oysterpath','greenhouse','conservatory','needle','carriage','skiff'],
  vernie:         ['lavender','redsetts','tollhouse','alchemist','@hall','stagecoach','dinghy'],
  purlpurn:       ['autumn','leafpath','vineyard','sawmill','tower-garden','ale','canoe'],
  nym:            ['snowdunes','corduroy','winter','canal','@ridge','goods','longboat'],
  zenopolitan:    ['fernbank','oysterpath','canal','vineyard','@palm','market','canoe'],
  dashnormantica: ['scree','tramwood','sawmill','steamhall','signal-post','steam-car','trawler'],
};

// Keyed to the props of the hand-drawn layouts. Preserve each named
// curiosity, its note, position and role, including the Dry Well and
// the Paper Fleet. The latter is a miniature in the duck pond.
const scenes = {
  market: {
    fountain:'city-nobles-fountain', 'market-stall':'city-market-stall', produce:'city-market-produce',
    bread:'trade-bakery-wares', spices:'city-market-spice', cloth:'city-market-cloth', basket:'city-market-basket',
    'fish-stall':'trade-fishmonger-wares', herbs:'trade-potions-wares',
  },
  commercial: {
    desk:'city-financial-desk', coins:'city-financial-coins', scales:'city-financial-scales',
    sack:'city-commerce-parcel', crate:'transit-iron-box', 'cask-rack':'city-commerce-bales',
  },
  residential: {
    well:'city-residential-well', bucket:'city-residential-bucket', garden:'city-residential-planter',
    basket:'home-laundry-basket', 'folded-towels':'home-mending', hedge:'city-residential-fence',
  },
  docks: {
    'ship-wheel':'transit-helm', 'rope-coil':'city-harbour-ropes', 'market-stall':'city-market-awning',
    'fish-stall':'city-harbour-catch', 'fish-rack':'city-harbour-traps', 'wet-net':'city-harbour-net',
    crate:'transit-cargo', barrel:'transit-barrel', brazier:'glow-beacon',
  },
  artisans: {
    forge:'city-industrial-forge', workbench:'city-industrial-workbench', geode:'transit-ore',
    'foundry-wheel':'transit-gears', woodpile:'city-industrial-timber', 'silk-bolts':'transit-cloth',
    barrel:'city-industrial-coal', urn:'city-nobles-vase',
  },
  gardens: {
    pavilion:'city-nobles-canopy', garden:'city-nobles-parterre', 'lotus-font':'city-nobles-birdbath',
    flowers:'city-nobles-planter',
  },
  temple: {
    statue:'city-nobles-statue', 'lotus-font':'city-religion-font', mosaic:'city-religion-mosaic',
    candles:'glow-votive', flowers:'city-religion-roses', bench:'city-religion-pew',
  },
  noble: {
    fountain:'city-nobles-fountain', hedge:'city-nobles-wall', bench:'city-nobles-bench',
    flowers:'city-nobles-planter', 'covered-wagon':'transit-royal-coach',
  },
  arcane: {
    astrolabe:'city-academia-orrery', telescope:'city-academia-telescope',
    'magic-circle':'city-academia-circle', 'ice-prism':'wild-glacier-prism', crystals:'wild-crystal-amethyst',
  },
  military: {
    tent:'city-military-tent', 'chart-table':'city-military-table', crate:'transit-ammo',
    'covered-wagon':'transit-munitions', cart:'transit-supplies', campfire:'glow-cookpot',
  },
  slums: {
    well:'city-residential-well', 'market-stall':'city-market-awning', crate:'city-slums-crate',
    cloth:'city-slums-patches', tent:'city-slums-lean-to', campfire:'city-slums-fire',
    'fish-stall':'city-harbour-catch', 'wet-net':'city-harbour-net', 'rope-coil':'city-harbour-ropes',
  },
  entertainment: {
    'velvet-dais':'city-entertainment-stage', 'mask-pair':'city-entertainment-mask',
    'royal-canopy':'city-entertainment-curtain', 'market-stall':'city-market-tent', drums:'city-entertainment-drums',
    bench:'city-entertainment-seats', piano:'home-piano', candelabra:'glow-fringe',
  },
};

const exits = [{x:64,y:4},{x:64,y:92},{x:4,y:48},{x:124,y:48}];

// Two deep-water berths off the ends of the piers. The wheel is at the
// centre of the plan and mirrors and turns with the authored waterfront.
function moorShips(street,wheel,s) {
  const ship=({kana:'paddler',dashnormantica:'freighter',nym:'longboat',granda:'galley',
    zenopolitan:'trawler',holy:'galleon',blood:'corsair',rain:'paddler'})[s.region] || 'sloop';
  const turn=wheel.angle===180?-1:1, mirror=wheel.flip?-1:1;
  for (const [asset,x,y,width,angle] of [[ship,20.4,69,12.4,90],['barge',45.5,90,12,-8]]) {
    const name='transit-'+asset;
    const o=prop(name,64+(x-64)*turn*mirror,48+(y-48)*turn,wheel.angle+angle*mirror,
      width/catalog.get(name).w);
    if (wheel.flip) o.flip=true;
    street.objects.push(dusk(o,s.warm,8,72));
  }
}

export function dressExpansionStreet(street, key, s) {
  const [ground, lane, home, guild, civic, coach, boat] = towns[s.region];
  const art = (prefix,k) => k.startsWith('@') ? localArt(s,k.slice(1)) : prefix+k;
  const roofs = {
    pine:home, thatch:key==='residential'?'hayloft':home, clay:key==='gardens'?'vineyard':home,
    guild, keep:civic, court:key==='slums'?'tollhouse':key==='temple'?'sanctum':'tower-garden',
    forge:key==='artisans'?'steamhall':'sawmill',
    spire:key==='docks'?'watchfire':key==='arcane'?'needle':'bell-tower',
    dome:key==='gardens'?'conservatory':key==='arcane'?'alchemist':key==='temple'?'bathhouse':civic,
  };
  const pave = {
    grass:ground, meadow:ground, oldroad:lane, trail:lane, cobble:lane,
    flagstone:s.stone, tile:s.hall, marble:s.region==='holy'?'pavonazzo':s.stone,
    boardwalk:['nym','rain','satus'].includes(s.region)?'driftplank':'teakdeck',
    walnut:'blackwood', oak:s.floor,
  };
  const props = {
    tree:s.tree, pine:s.tree, shrub:s.fern, plant:s.fern, column:s.column,
    'lily-pads':'wild-swamp-pads', reeds:'wild-swamp-rushes', 'tavern-sign':'city-nightlife-sign',
    'sun-banner':localArt(s,'standard'), 'stag-banner':localArt(s,'standard'),
    'covered-wagon':art('transit-',coach), cart:'transit-wagon', rowboat:art('transit-',boat),
    bench:craft(s,'bench'), 'picnic-table':craft(s,'table'), 'ale-flight':s.drink,
    'tea-service':'home-tea-caddy', feast:s.meal, pie:s.meal, brazier:s.flame,
    ...scenes[key],
  };
  const focus=street.objects.find(o=>o.kind==='prop' && !isRoof(o) && o.note);
  for (const o of street.objects) {
    if (o.kind==='floor') {
      // Through streets retain their road designation for group arrivals.
      if (pave[o.style] && (o.layer==='ground'||!exits.some(p=>onPiece(o,p)))) o.style=pave[o.style];
      continue;
    }
    if (o.kind!=='prop') continue;
    const source=o.asset;
    if (isRoof(o)) {
      const cathedral=key==='temple' && source==='roof-dome' && o.w===25;
      const design=cathedral ? (s.region==='holy'?'@basilica':civic) : roofs[source.slice(5)];
      if (design) {
        o.asset=art('roof-build-',design);
        o.structure='roof';
        o.elevation=catalog.get(o.asset).elevation;
        if (s.region==='holy') o.finish='marble';
        if (cathedral) shine(o,s.warm,17,94,{flicker:1});
        else if (catalog.get(o.asset).light) dusk(o,s.cool,10,57);
      }
      if (s.region==='rain' && ['roof-tavern','roof-guild'].includes(source)) o.motion='rain';
      if (s.region==='purlpurn' && source==='roof-court') o.motion='leaves';
      continue;
    }
    if (source==='lantern') {
      const square=Math.abs(o.x-64)<20 && Math.abs(o.y-48)<24;
      const dock=key==='docks' && Math.abs(o.y-48)>20;
      changeArt(o,square?localArt(s,'beacon'):dock?'glow-pier':s.lamp);
      dusk(o,square||dock?s.cool:s.warm,square?9:10,square?72:85);
    } else if (key==='military' && source==='column' && o.w>6) {
      changeArt(o,'city-military-watch');
    } else if (key==='market' && source==='market-stall' && Math.abs(o.x-64)>29) {
      changeArt(o,'city-market-tent');
    } else if (props[source]) {
      // Transport art has its long axis along x, unlike the old carts
      // and dinghies. Fit the new piece in the original rotated box.
      if (source==='rowboat'||source==='covered-wagon'||source==='cart') {
        o.angle+=o.flip?-90:90;
        [o.w,o.h]=[o.h,o.w];
      }
      changeArt(o,props[source]);
    }
    if (o===focus) {
      if (key==='artisans') shine(o,'#ff9342',18,117).motion='embers';
      else if (key==='arcane') shine(o,s.cool,17,110,{flicker:1}).motion='runes';
      else if (key==='residential'||key==='market') shine(o,s.cool,key==='market'?13:8,88).motion='ripple';
      else if (key==='gardens') dusk(o,s.warm,14,92).motion=s.region==='lilium'?'fairies':'fireflies';
      else if (key==='slums') dusk(o,s.cool,7,60).motion='mist';
      else dusk(o,s.warm,key==='entertainment'?16:12,104);
    } else if (source==='brazier') {
      if (key==='docks') beam(o,s.cool,31,34,132).light.direction=173;
      else if (key==='entertainment') {
        // Aim the four spotlights at the masks, including mirrored stages.
        const tilt=Math.atan2(focus.y-o.y,focus.x-o.x)*180/Math.PI-o.angle;
        beam(o,Math.abs(focus.x-o.x)>8?s.cool:s.warm,19,40,103).light.direction=((o.flip?180-tilt:tilt)+720)%360;
      } else dusk(o,s.warm,key==='military'?13:8,85);
    } else if (source==='campfire') shine(o,'#ff9848',9,98);
    else if (source==='candles') shine(o,s.warm,3,68);
    else if (source==='lotus-font'||source==='fountain') dusk(o,s.cool,10,81).motion='ripple';
    else if (source==='sluice-wheel') dusk(o,s.cool,9,77).motion='cogs';
    else if (source==='orb') dusk(changeArt(o,localArt(s,'beacon')),s.warm,8,83);
    else if (source==='magic-circle') dusk(o,s.cool,11,88);
    else if (source==='ice-prism') shine(o,s.cool,12,95).motion='crystal';
    else if (source==='royal-canopy') o.motion='curtain';
    else if (source==='market-stall') dusk(o,s.warm,5,62);
  }
  if (key==='docks') moorShips(street,focus,s);
}
