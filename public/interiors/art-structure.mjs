import { enclosures } from './art-structure-walls.mjs';
import { crossings } from './art-structure-crossings.mjs';
import { rooflines } from './art-structure-roofs.mjs';

// The catalogue remains a set of small recipes. New walls and portals use
// actual builder geometry. Bridges, landings and towers keep their physical
// metadata after a placement, copy, resize or floor transfer.
export const structureArt = [...enclosures, ...crossings, ...rooflines];
