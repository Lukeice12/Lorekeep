import { prop } from './model.mjs';
import { isRoof } from './large-towns.mjs';
import { isLightSource, lightSettings } from './light-sources.mjs';
import { accentLight, localArt } from './steam-dress-kit.mjs';

// Two small scenes on the open margins of the painted street plans.
// Landmark, night colour, falloff in feet, optional motion, then props.
const avenues = {
  kana: ['realm-kana-sky-lift', '#8ee5ff', 73, null,
    ['transit-fuel',79,34,1.31,90], ['transit-tea',38.5,34,1.3]],
  rain: ['realm-rain-big-bell', '#ffd57b', 66, null,
    ['transit-dinghy',37,24.5,.86,84], ['city-residential-bench',58.5,38,1.15]],
  blood: ['realm-blood-sump', '#ff4758', 78, 'mist',
    ['city-nightlife-cache',8.5,43.5,1.17], ['city-nightlife-cards',16,44.5,1.3]],
  dashnormantica: ['realm-dashnormantica-turntable', '#ffa150', 74, null,
    ['transit-tank-vessel',31.5,37,1.38], ['city-industrial-pipes',37.5,38,1.45]],
  graindonedain: ['wild-elven-moonwell', '#86ffee', 53, 'ripple',
    ['wild-elven-star-lilies',15,39.5,1.5], ['transit-dinghy',41,36,1,10]],
  ahenia: ['realm-ahenia-fair', '#ffba56', 72, 'flag',
    ['city-market-tent',36,32,1.3], ['city-market-produce',35.5,38.5,1.2]],
  lilium: ['realm-lilium-oracle', '#dfb1ff', 61, null,
    ['wild-feywild-mirror',31,37,1.05], ['wild-feywild-pixies',51.5,40,1.25]],
  vernie: ['realm-vernie-sink', '#78afff', 98, null,
    ['city-academia-telescope',34,10.5,1.11,21], ['city-academia-orrery',57.5,10.5,1.04]],
  purlpurn: ['realm-purlpurn-cider', '#ffb153', 45, 'leaves',
    ['transit-canoe',44,25.5,1.25,25], ['wild-autumn-maple-leaves',21,44.5,1.36,-15]],
  granda: ['realm-granda-pool', '#65f5df', 52, null,
    ['wild-beach-tidepool',74.5,43,1.25], ['wild-beach-conch',62,46.5,1.2]],
  akhmedella: ['transit-market', '#ffc258', 61, 'dust',
    ['city-market-tent',56.5,28,1.2,90], ['city-market-spice',53.5,29.5,1.35,90]],
  holy: ['realm-holy-helios', '#ffdf86', 83, null,
    ['city-nobles-statue',26.5,18,1.3], ['city-nobles-statue',56,16.5,1.3]],
  zenopolitan: ['realm-zenopolitan-reef', '#50ffd3', 37, null,
    ['transit-dinghy',69,31,1,10], ['city-harbour-traps',33.5,52.5,1.55]],
  leinum: ['realm-leinum-swarm', '#c4ffab', 51, null,
    ['field-cookfire',65,45,1.23], ['field-log-seat',66.5,49.5,1.3]],
  xinagaom: ['realm-xinagaom-frost-drum', '#ffadad', 62, 'snow',
    ['wild-snow-holly',54,28,1.13], ['wild-feywild-petals',56,32,1.29]],
  satus: ['realm-satus-sword', '#bfdcff', 89, 'snow',
    ['field-cairn',28,18,1.5], ['field-cairn',56,18,1.5]],
  nym: ['realm-nym-winch', '#ffd57a', 51, null,
    ['wild-glacier-floes',39,58,1.04,2], ['wild-glacier-iceberg',39,45,.88]],
};

export function dressAvenue(f, s) {
  const [landmark,colour,range,effect,...objects] = avenues[s.region];
  for (const [asset,x,y,scale,angle=0] of objects) f.objects.push(prop(asset,x,y,angle,scale));
  const markers = localArt(s,'beacon');
  const dense = f.objects.filter(isLightSource).length > 32;
  for (const o of f.objects) {
    if (o.kind !== 'prop') continue;
    if (o.asset === landmark) {
      accentLight(o,range,colour,range > 55 ? 125 : 102,31);
      o.light.flicker = 4;
      if (effect) o.motion = effect;
    } else if (isRoof(o) && o.name) {
      // The occupied buildings keep a little light in their windows.
      // Include previews, which keep the names but omit the floor links.
      accentLight(o,Math.round(o.w*4.25),s.warm,72,17);
      o.light.nightOnly = true;
    } else if (o.asset === markers) {
      accentLight(o,dense ? 47 : 61,s.warm,116,43);
    } else if (o.asset === 'glow-search') {
      // Fan out from the four searchlights on the south of Kana's runway.
      accentLight(o,86,s.cool,122,6);
      Object.assign(o.light,{cone:29,direction:Math.round(270+(o.x-62.5)*2.6),nightOnly:true});
    } else if (isLightSource(o)) {
      const {radius,brightness,color} = lightSettings(o);
      const fixture = o.asset.startsWith('glow-') || o.asset.endsWith('-lantern');
      const span = fixture ? (dense ? 36 : 50) : (dense ? 24 : 38);
      accentLight(o,Math.min(span,Math.round(radius)),fixture ? s.cool : color,
        Math.min(dense ? 82 : 102,brightness),22);
    }
  }
}
