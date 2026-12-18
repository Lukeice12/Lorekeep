import { dressing } from './steam-dress-depths-kit.mjs';
import { tower } from './steam-dress-depths-tower.mjs';
import { eye } from './steam-dress-depths-eye.mjs';
import { scarMaps } from './steam-dress-depths-scar.mjs';
import { skyExcursions } from './steam-dress-depths-sky-excursions.mjs';
import { seaExcursions } from './steam-dress-depths-sea-excursions.mjs';

const designs = {
  'sky-tower': { 'steam-sky-tower':tower, ...skyExcursions },
  'drowned-eye': { 'steam-drowned-eye':eye, ...seaExcursions },
  'great-scar':scarMaps,
};

// Window, wall and rail drawings only. Keep the existing openings, half
// cover, sight lines and structural geometry exactly where they were drawn.
const architecture = {
  'sky-tower':['prism-window','dynamo-wall','gear-rail','arcane-door'],
  'drowned-eye':['ship-window','round-wall','dock-rail','sunken-door'],
  'great-scar':['amber-window','clay-wall','rope-line','fort-door'],
};
const levels = {
  'steam-sky-tower':[
    ['factory-window','factory-wall'], ['factory-window','dynamo-wall'],
    ['watch-window','truss-wall'], ['factory-window','factory-wall'],
    ['greenhouse-window','frost-wall'], ['prism-window','dynamo-wall'], ['frost-window','frost-wall'],
  ],
  'steam-drowned-eye':[
    ['ship-window','truss-wall'], ['ship-window','factory-wall'], ['violet-window','script-wall'],
    ['ship-window','round-wall'], ['lancet','temple-wall'], ['prism-window','script-wall'],
    ['prism-window','round-wall'],
  ],
};

function frame(f,slug,key,i) {
  const [glass,wall,rail,door] = architecture[slug];
  const [pane,masonry] = levels[key]?.[i] || [glass,wall];
  for (const o of f.objects) {
    if (o.asset || o.name || o.note || o.hidden || o.structure || o.toFloor || o.destination) continue;
    if (o.kind==='window' && o.w<=6) o.asset='build-'+pane;
    if (o.kind==='wall' && o.w>=1 && o.w<=9) o.asset='build-'+(o.blocksSight===false?rail:masonry);
    if (o.kind==='door' && !o.arch) o.asset='build-'+(key==='steam-drowned-eye'?'floodgate':door);
  }
}

export function dressSteamDepths(plan,slug,key) {
  const floors = designs[slug]?.[key];
  if (Array.isArray(floors)) plan.floors.forEach((f,i) => {
    frame(f,slug,key,i);
    floors[i](dressing(f));
  });
  return plan;
}
