import { settings } from './decor-index.mjs';
import { quarter, W, H } from './realm-maps-drawing.mjs';
import { industry } from './realm-maps-industry.mjs';
import { gardens } from './realm-maps-gardens.mjs';
import { coast } from './realm-maps-coast.mjs';
import { winter } from './realm-maps-winter.mjs';

const aliases={'holy-city':'holy','city-of-rain':'rain','city-of-blood':'blood'};
const plans=[...industry,...gardens,...coast,...winter];
export function realmQuarterKey(slug){
  const setting=aliases[slug]||slug;
  return plans.some(p=>p.setting===setting)?'realm-quarter-'+setting:undefined;
}

export const realmMaps=plans.map(site=>({
  key:realmQuarterKey(site.setting),category:'Cities',w:W,h:H,addresses:3,floors:4,
  name:settings[site.setting]+' · '+site.title,description:site.description,
  tags:[site.setting,site.culture,'city steam neighbourhood district street shops'].join(' '),
  build:api=>quarter(site,api),
}));
