// Register lazy drawing recipes, never expanded SVG markup. A campaign
// stores only each stable id and the few customizations the DM selects.
import { glowArt } from './art-glow.mjs';
import { culturalArt } from './art-cultures.mjs';
import { wildArt } from './art-wild.mjs';
import { depthsArt } from './art-depths.mjs';
import { structureArt } from './art-structure.mjs';
import { homeArt } from './art-homes.mjs';
import { fieldArt } from './art-field.mjs';
import { motionArt } from './decor-motion-art.mjs';
import { tradeArt } from './art-trades.mjs';
import { realmArt } from './art-realms.mjs';
import { transportArt } from './art-transport.mjs';
import { cityArt } from './art-city.mjs';
import { westernArt } from './art-western.mjs';
export const decorPacks = [
  glowArt,
  culturalArt,
  wildArt,
  depthsArt,
  structureArt,
  homeArt,
  fieldArt,
  motionArt,
  tradeArt,
  realmArt,
  transportArt,
  cityArt,
  westernArt,
];
